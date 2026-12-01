import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { decryptSensitive } from '../utils/crypto.js';
import { logAudit } from './adminService.js';
import { buildNfePayload } from './fiscal/nfePayload.js';
import { emitNfe, consultNfe, cancelNfe } from './fiscal/focusNfe.js';

const DEFAULT_SETTINGS = {
  enabled: false,
  environment: 'homologacao',
  tax_regime: 'simples_nacional',
  cnpj: '',
  legal_name: '',
  state_registration: '',
  uf: 'MG',
  nfe_series: 1,
};

const onlyDigits = (v) => String(v || '').replace(/\D+/g, '');

function localStore() {
  return getLocalStore();
}

export async function getFiscalSettings() {
  if (!hasDatabaseUrl()) {
    return { ...DEFAULT_SETTINGS, ...(localStore().fiscal_settings || {}) };
  }
  const rows = await query('SELECT * FROM fiscal_settings WHERE id = 1');
  const r = rows[0];
  if (!r) return { ...DEFAULT_SETTINGS };
  return {
    enabled: Boolean(r.enabled),
    environment: r.environment,
    tax_regime: r.tax_regime,
    cnpj: r.cnpj,
    legal_name: r.legal_name,
    state_registration: r.state_registration,
    uf: r.uf,
    nfe_series: Number(r.nfe_series || 1),
  };
}

export async function saveFiscalSettings(input, admin) {
  const next = {
    enabled: Boolean(input.enabled),
    environment: input.environment === 'producao' ? 'producao' : 'homologacao',
    tax_regime: 'simples_nacional',
    cnpj: onlyDigits(input.cnpj),
    legal_name: String(input.legal_name || '').trim().slice(0, 150),
    state_registration: String(input.state_registration || '').trim().slice(0, 30),
    uf: String(input.uf || '').trim().toUpperCase().slice(0, 2),
    nfe_series: Math.max(1, Number(input.nfe_series || 1) | 0),
  };
  if (next.enabled && next.cnpj.length !== 14) {
    throw Object.assign(new Error('Informe um CNPJ válido (14 dígitos) antes de ativar a NF-e.'), { status: 400 });
  }
  if (!hasDatabaseUrl()) {
    localStore().fiscal_settings = next;
  } else {
    await query(
      `INSERT INTO fiscal_settings (id, enabled, environment, tax_regime, cnpj, legal_name, state_registration, uf, nfe_series, updated_at)
       VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, NOW())
       ON CONFLICT (id) DO UPDATE SET enabled = $1, environment = $2, tax_regime = $3, cnpj = $4,
         legal_name = $5, state_registration = $6, uf = $7, nfe_series = $8, updated_at = NOW()`,
      [next.enabled, next.environment, next.tax_regime, next.cnpj, next.legal_name, next.state_registration, next.uf, next.nfe_series]
    );
  }
  await logAudit({
    admin,
    action: 'fiscal_settings_saved',
    entityType: 'fiscal_settings',
    entityId: 1,
    afterData: { enabled: next.enabled, environment: next.environment, uf: next.uf },
  });
  return next;
}

/** Carrega pedido + itens (com NCM) + CPF já descriptografado, para montar a nota. */
async function loadOrderForNfe(orderId) {
  if (!hasDatabaseUrl()) {
    const store = localStore();
    const order = (store.orders || []).find((o) => Number(o.id) === Number(orderId));
    if (!order) return null;
    const items = (store.order_items || [])
      .filter((i) => Number(i.order_id) === Number(order.id))
      .map((i) => {
        const product = (store.products || []).find((p) => Number(p.id) === Number(i.product_id));
        return { ...i, ncm: product?.ncm || '' };
      });
    return { order: withCpf(order), items };
  }
  const rows = await query('SELECT * FROM orders WHERE id = $1', [orderId]);
  if (!rows.length) return null;
  const items = await query(
    `SELECT oi.*, p.ncm FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1 ORDER BY oi.id`,
    [orderId]
  );
  return { order: withCpf(rows[0]), items };
}

function withCpf(order) {
  let cpf = '';
  try {
    cpf = order.customer_cpf_encrypted ? decryptSensitive(order.customer_cpf_encrypted) : '';
  } catch {
    cpf = '';
  }
  return { ...order, customer_cpf: cpf };
}

async function saveOrderNfe(orderId, fields) {
  if (!hasDatabaseUrl()) {
    const order = (localStore().orders || []).find((o) => Number(o.id) === Number(orderId));
    if (order) Object.assign(order, fields);
    return;
  }
  await query(
    `UPDATE orders SET nfe_ref = $2, nfe_status = $3, nfe_error = $4, nfe_number = $5,
       nfe_series = $6, nfe_access_key = $7, nfe_danfe_url = $8, nfe_xml_url = $9, updated_at = NOW()
     WHERE id = $1`,
    [
      orderId,
      fields.nfe_ref,
      fields.nfe_status,
      fields.nfe_error,
      fields.nfe_number,
      fields.nfe_series,
      fields.nfe_access_key,
      fields.nfe_danfe_url,
      fields.nfe_xml_url,
    ]
  );
}

function fieldsFromFocus(prev, focus, ref) {
  return {
    nfe_ref: ref,
    nfe_status: focus.status || prev.nfe_status || '',
    nfe_error: focus.status === 'erro_autorizacao' || focus.status === 'denegado' ? focus.mensagem : '',
    nfe_number: focus.numero || prev.nfe_number || '',
    nfe_series: focus.serie || prev.nfe_series || '',
    nfe_access_key: focus.chave_nfe || prev.nfe_access_key || '',
    nfe_danfe_url: focus.danfe_url || prev.nfe_danfe_url || '',
    nfe_xml_url: focus.xml_url || prev.nfe_xml_url || '',
  };
}

export async function previewOrderNfe(orderId) {
  const settings = await getFiscalSettings();
  const loaded = await loadOrderForNfe(orderId);
  if (!loaded) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
  const { payload, errors } = buildNfePayload({ order: loaded.order, items: loaded.items, fiscal: settings });
  return {
    order_id: loaded.order.id,
    order_number: loaded.order.order_number,
    nfe_status: loaded.order.nfe_status || '',
    ready: errors.length === 0,
    errors,
    payload,
    environment: settings.environment,
  };
}

export async function emitOrderNfe(orderId, admin) {
  const settings = await getFiscalSettings();
  const loaded = await loadOrderForNfe(orderId);
  if (!loaded) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
  if (loaded.order.nfe_status === 'autorizado') {
    throw Object.assign(new Error('Este pedido já tem NF-e autorizada.'), { status: 409 });
  }
  const { payload, errors } = buildNfePayload({ order: loaded.order, items: loaded.items, fiscal: settings });
  if (errors.length) throw Object.assign(new Error(`Nota não emitida: ${errors.join(' ')}`), { status: 400, errors });

  const ref = `clothstore-order-${loaded.order.id}`;
  const focus = await emitNfe({
    ref,
    payload,
    environment: settings.environment,
    token: process.env.NFE_API_TOKEN?.trim(),
  });
  const fields = fieldsFromFocus(loaded.order, focus, ref);
  await saveOrderNfe(loaded.order.id, fields);
  await logAudit({ admin, action: 'nfe_emit', entityType: 'order', entityId: loaded.order.id, afterData: { status: fields.nfe_status, environment: settings.environment } });
  return { ...fields, environment: settings.environment };
}

export async function consultOrderNfe(orderId, admin) {
  const settings = await getFiscalSettings();
  const loaded = await loadOrderForNfe(orderId);
  if (!loaded) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
  const ref = loaded.order.nfe_ref || `clothstore-order-${loaded.order.id}`;
  const focus = await consultNfe({ ref, environment: settings.environment, token: process.env.NFE_API_TOKEN?.trim() });
  const fields = fieldsFromFocus(loaded.order, focus, ref);
  await saveOrderNfe(loaded.order.id, fields);
  await logAudit({ admin, action: 'nfe_consult', entityType: 'order', entityId: loaded.order.id, afterData: { status: fields.nfe_status } });
  return { ...fields, environment: settings.environment };
}

export async function cancelOrderNfe(orderId, justificativa, admin) {
  const settings = await getFiscalSettings();
  const loaded = await loadOrderForNfe(orderId);
  if (!loaded) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
  if (loaded.order.nfe_status !== 'autorizado') {
    throw Object.assign(new Error('Só é possível cancelar NF-e já autorizada.'), { status: 409 });
  }
  const ref = loaded.order.nfe_ref;
  const focus = await cancelNfe({
    ref,
    justificativa,
    environment: settings.environment,
    token: process.env.NFE_API_TOKEN?.trim(),
  });
  const fields = { ...fieldsFromFocus(loaded.order, focus, ref), nfe_status: focus.status || 'cancelamento_solicitado' };
  await saveOrderNfe(loaded.order.id, fields);
  await logAudit({ admin, action: 'nfe_cancel', entityType: 'order', entityId: loaded.order.id, afterData: { status: fields.nfe_status, justificativa } });
  return { ...fields, environment: settings.environment };
}

/** Pedidos pagos, para a aba de nota fiscal. */
export async function listOrdersForNfe() {
  if (!hasDatabaseUrl()) {
    return (localStore().orders || [])
      .filter((o) => o.payment_status === 'approved' && o.order_status !== 'cancelado')
      .slice(-100)
      .reverse()
      .map(summarize);
  }
  const rows = await query(
    `SELECT id, order_number, customer_name, total_cents, payment_method, order_status, created_at,
            nfe_status, nfe_number, nfe_error, nfe_danfe_url, nfe_xml_url, nfe_access_key
     FROM orders WHERE payment_status = 'approved' AND order_status <> 'cancelado'
     ORDER BY id DESC LIMIT 100`
  );
  return rows.map(summarize);
}

function summarize(o) {
  return {
    id: o.id,
    order_number: o.order_number,
    customer_name: o.customer_name,
    total_cents: o.total_cents,
    payment_method: o.payment_method,
    order_status: o.order_status,
    nfe_status: o.nfe_status || '',
    nfe_number: o.nfe_number || '',
    nfe_error: o.nfe_error || '',
    nfe_xml_url: o.nfe_xml_url || '',
    nfe_danfe_url: o.nfe_danfe_url || '',
    nfe_access_key: o.nfe_access_key || '',
  };
}
