import crypto from 'node:crypto';
import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { hashSensitive } from '../utils/crypto.js';
import { onlyDigits } from '../utils/formatters.js';
import { uploadMediaBuffer } from './storage.js';

const TIMELINE_STEPS = [
  { key: 'recebido', label: 'Pedido recebido' },
  { key: 'pagamento_confirmado', label: 'Pagamento confirmado' },
  { key: 'em_conferencia_farmaceutica', label: 'Em conferência farmacêutica' },
  { key: 'em_manipulacao', label: 'Em manipulação na bancada' },
  { key: 'controle_de_qualidade', label: 'Controle de qualidade' },
  { key: 'pronto_para_retirada', label: 'Pronto para retirada / Postado / Saiu para entrega' },
  { key: 'entregue', label: 'Entregue' },
];

function computeTimeline(order) {
  const statusOrder = {
    recebido: 0,
    aprovado: 1,
    pagamento_confirmado: 1,
    em_conferencia_farmaceutica: 2,
    pedido_fornecedor: 3,
    em_separacao: 3,
    em_manipulacao: 3,
    controle_de_qualidade: 4,
    pronto_para_retirada: 5,
    saiu_entrega_unai: 5,
    postado: 5,
    em_transito: 5,
    entregue: 6,
    cancelado: -1,
  };
  const currentIdx = statusOrder[order.order_status] ?? 0;

  return TIMELINE_STEPS.map((step, idx) => ({
    ...step,
    completed: currentIdx >= idx,
    current: currentIdx === idx,
  }));
}

async function findOrderVerified({ orderNumber, verification }) {
  const cleanNumber = String(orderNumber || '').trim().toUpperCase();
  const cleanVerify = String(verification || '').trim();
  if (!cleanNumber || !cleanVerify) {
    throw new Error('Informe o número do pedido e seu CPF ou e-mail.');
  }

  const isEmail = cleanVerify.includes('@');
  const cpfDigits = onlyDigits(cleanVerify);
  const cpfHash = !isEmail && cpfDigits.length === 11 ? hashSensitive(cpfDigits) : '';

  let order = null;
  let items = [];
  let history = [];

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    order = (store.orders || []).find((o) => o.order_number === cleanNumber);
    if (!order) return null;
    const matches = isEmail
      ? order.customer_email.toLowerCase() === cleanVerify.toLowerCase()
      : cpfHash && order.customer_cpf_hash === cpfHash;
    if (!matches) return null;
    items = (store.order_items || []).filter((i) => i.order_id === order.id);
    history = (store.order_status_history || []).filter((h) => h.order_id === order.id);
  } else {
    const rows = await query('SELECT * FROM orders WHERE order_number = $1 LIMIT 1', [cleanNumber]);
    if (!rows.length) return null;
    order = rows[0];
    const matches = isEmail
      ? order.customer_email.toLowerCase() === cleanVerify.toLowerCase()
      : cpfHash && order.customer_cpf_hash === cpfHash;
    if (!matches) return null;
    [items, history] = await Promise.all([
      query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC', [order.id]),
      query('SELECT to_status, note, created_at FROM order_status_history WHERE order_id = $1 ORDER BY created_at DESC', [order.id]),
    ]);
  }

  return { order, items, history };
}

export async function trackPublicOrder({ orderNumber, verification }) {
  const found = await findOrderVerified({ orderNumber, verification });
  if (!found) {
    throw Object.assign(new Error('Pedido não encontrado ou dados de verificação não conferem.'), { status: 404 });
  }

  const { order, items, history } = found;
  return {
    order_number: order.order_number,
    order_status: order.order_status,
    payment_status: order.payment_status,
    payment_method: order.payment_method,
    is_unai: Boolean(order.is_unai),
    shipping_carrier: order.shipping_carrier,
    shipping_city: order.shipping_city,
    shipping_state: order.shipping_state,
    shipping_deadline_min_days: Number(order.shipping_deadline_min_days),
    shipping_deadline_max_days: Number(order.shipping_deadline_max_days),
    tracking_code: order.tracking_code || '',
    tracking_url: order.tracking_url || '',
    nfe_number: order.nfe_number || '',
    nfe_danfe_url: order.nfe_danfe_url || '',
    total_cents: Number(order.total_cents),
    can_review: order.order_status === 'entregue',
    timeline: computeTimeline(order),
    history: history.map((h) => ({ status: h.to_status, note: h.note, created_at: h.created_at })),
    items: items.map((i) => ({
      product_id: i.product_id,
      product_name: i.product_name,
      color_name: i.color_name,
      size: i.size,
      quantity: Number(i.quantity),
      total_cents: Number(i.total_cents),
    })),
    created_at: order.created_at,
  };
}

export async function createReturnRequest({
  orderNumber,
  cpf,
  requestType,
  reason,
  photos = [],
}) {
  const cleanCpf = onlyDigits(cpf);
  if (cleanCpf.length !== 11) {
    throw new Error('Informe um CPF válido.');
  }
  const found = await findOrderVerified({ orderNumber, verification: cleanCpf });
  if (!found) {
    throw new Error('Pedido não localizado para este CPF.');
  }

  const { order, items } = found;
  if (order.payment_status !== 'approved') {
    throw new Error('Somente pedidos com pagamento confirmado podem solicitar troca ou devolução.');
  }
  if (
    ![
      'erro_manipulacao',
      'avaria_transporte',
      'lacre_violado',
      'arrependimento_7d',
      'troca_tamanho_cor',
      'defeito',
    ].includes(requestType)
  ) {
    throw new Error('Tipo de solicitação inválido.');
  }
  const cleanReason = String(reason || '').trim();
  if (cleanReason.length < 10) {
    throw new Error('Descreva o motivo com pelo menos 10 caracteres.');
  }

  if (photos.length > 3) {
    throw new Error('Envie no máximo 3 fotos por solicitação.');
  }

  const photoUrls = [];
  for (const photo of photos) {
    const dataUrl = String(photo.data_base64 || '');
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    const mimeType = match ? match[1] : photo.mime_type || 'image/jpeg';
    const rawBase64 = match ? match[2] : dataUrl;
    const buffer = Buffer.from(rawBase64, 'base64');
    const uploaded = await uploadMediaBuffer({
      buffer,
      mimeType,
      filename: photo.filename || 'evidencia.jpg',
      folder: 'returns',
    });
    photoUrls.push(uploaded.url);
  }

  const protocolNumber = `TRK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const cpfHash = hashSensitive(cleanCpf);

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.return_requests) store.return_requests = [];
    const rec = {
      id: store.return_requests.length + 1,
      protocol_number: protocolNumber,
      order_id: order.id,
      customer_cpf_hash: cpfHash,
      customer_email: order.customer_email,
      request_type: requestType,
      reason: cleanReason,
      items: items.map((i) => ({ sku: i.sku, product_name: i.product_name, quantity: i.quantity })),
      photo_urls: photoUrls,
      status: 'aberta',
      admin_notes: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    store.return_requests.push(rec);
    return rec;
  }

  const [saved] = await query(
    `INSERT INTO return_requests (protocol_number, order_id, customer_cpf_hash, customer_email, request_type, reason, items, photo_urls)
     VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8) RETURNING *`,
    [
      protocolNumber,
      order.id,
      cpfHash,
      order.customer_email,
      requestType,
      cleanReason,
      JSON.stringify(items.map((i) => ({ sku: i.sku, product_name: i.product_name, quantity: i.quantity }))),
      photoUrls,
    ]
  );
  return saved;
}

export async function submitVerifiedBuyerReview({
  orderNumber,
  verification,
  productId,
  rating,
  title = '',
  comment,
}) {
  const found = await findOrderVerified({ orderNumber, verification });
  if (!found) {
    throw new Error('Pedido não encontrado para este CPF/e-mail.');
  }
  const { order, items } = found;
  if (order.order_status !== 'entregue') {
    throw new Error('A avaliação só é liberada após a entrega do pedido.');
  }
  const boughtProduct = items.some((i) => Number(i.product_id) === Number(productId));
  if (!boughtProduct) {
    throw new Error('Este produto não faz parte do pedido informado.');
  }

  const stars = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  const cleanComment = String(comment || '').trim();
  if (cleanComment.length < 10) {
    throw new Error('Escreva sua avaliação com pelo menos 10 caracteres.');
  }

  const displayName = `${order.customer_name.split(' ')[0]} — ${order.shipping_city}/${order.shipping_state}`;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const rec = {
      id: (store.product_reviews?.length || 0) + 1,
      product_id: Number(productId),
      order_id: order.id,
      customer_name: displayName,
      rating: stars,
      title: String(title || '').trim(),
      comment: cleanComment,
      verified_purchase: true,
      approved: true,
      created_at: new Date().toISOString(),
    };
    store.product_reviews.push(rec);
    return rec;
  }

  const [saved] = await query(
    `INSERT INTO product_reviews (product_id, order_id, customer_name, rating, title, comment, verified_purchase, approved)
     VALUES ($1,$2,$3,$4,$5,$6,TRUE,TRUE) RETURNING *`,
    [Number(productId), order.id, displayName, stars, String(title || '').trim(), cleanComment]
  );
  return saved;
}

export async function createLgpdRequest({ email, cpf = '', requestType, details = '' }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Informe um e-mail válido.');
  }
  if (!['exclusao', 'acesso', 'revogacao_marketing'].includes(requestType)) {
    throw new Error('Tipo de solicitação LGPD inválido.');
  }

  const cleanCpf = onlyDigits(cpf);
  const cpfHash = cleanCpf.length === 11 ? hashSensitive(cleanCpf) : '';
  const protocolNumber = `LGPD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.lgpd_requests) store.lgpd_requests = [];

    if (requestType === 'revogacao_marketing') {
      for (const o of store.orders || []) {
        if (o.customer_email.toLowerCase() === cleanEmail) {
          o.marketing_opt_in = false;
        }
      }
    }

    const rec = {
      id: store.lgpd_requests.length + 1,
      protocol_number: protocolNumber,
      customer_email: cleanEmail,
      customer_cpf_hash: cpfHash,
      request_type: requestType,
      details: String(details || '').trim(),
      status: requestType === 'revogacao_marketing' ? 'concluida' : 'recebida',
      processed_by: requestType === 'revogacao_marketing' ? 'auto' : '',
      created_at: new Date().toISOString(),
      processed_at: requestType === 'revogacao_marketing' ? new Date().toISOString() : null,
    };
    store.lgpd_requests.push(rec);
    return rec;
  }

  if (requestType === 'revogacao_marketing') {
    await query('UPDATE orders SET marketing_opt_in = FALSE WHERE LOWER(customer_email) = $1', [cleanEmail]);
  }

  const [saved] = await query(
    `INSERT INTO lgpd_requests (protocol_number, customer_email, customer_cpf_hash, request_type, details, status, processed_by, processed_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7, CASE WHEN $6 = 'concluida' THEN NOW() ELSE NULL END)
     RETURNING *`,
    [
      protocolNumber,
      cleanEmail,
      cpfHash,
      requestType,
      String(details || '').trim(),
      requestType === 'revogacao_marketing' ? 'concluida' : 'recebida',
      requestType === 'revogacao_marketing' ? 'auto' : '',
    ]
  );
  return saved;
}
