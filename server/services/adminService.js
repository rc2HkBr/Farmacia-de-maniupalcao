import { hasDatabaseUrl, query, getLocalStore, withTransaction } from '../db/client.js';
import { sendTransactionalEmail } from './email.js';
import { issueNfeForOrder } from './nfeProvider.js';
import { releaseReservedStock } from './orders.js';
import { expirePendingOrders } from './expiration.js';
import { calculatePriceFromMargin, slugify, formatCentsToBRL, formatCashLine } from '../utils/formatters.js';

export function isInPersonOrder(order) {
  if (!order) return false;
  if (order.payment_mode === 'in_person') return true;
  if (order.payment_mode === 'online') return false;
  return false;
}

export async function logAudit({ admin, action, entityType, entityId = '', beforeData = null, afterData = null }, execute = query) {
  const row = {
    admin_user_id: admin?.id || null,
    admin_email: admin?.email || 'system',
    action,
    entity_type: entityType,
    entity_id: String(entityId),
    before_data: structuredClone(beforeData),
    after_data: structuredClone(afterData),
    ip_address: admin?.ip || '',
    created_at: new Date().toISOString(),
  };

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.audit_logs) store.audit_logs = [];
    row.id = store.audit_logs.length + 1;
    store.audit_logs.unshift(row);
    return row;
  }

  const [saved] = await execute(
    `INSERT INTO audit_logs (admin_user_id, admin_email, action, entity_type, entity_id, before_data, after_data, ip_address)
     VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8) RETURNING *`,
    [row.admin_user_id, row.admin_email, row.action, row.entity_type, row.entity_id, JSON.stringify(beforeData), JSON.stringify(afterData), row.ip_address]
  );
  return saved;
}

export async function getAdminDashboardData() {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  let orders = [];
  let orderItems = [];
  let products = [];
  let returns = [];
  let suppliers = [];
  let prescriptions = [];
  let rawMaterials = [];

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    orders = store.orders || [];
    orderItems = store.order_items || [];
    products = store.products || [];
    returns = store.return_requests || [];
    suppliers = store.suppliers || [];
    prescriptions = store.prescriptions || [];
    rawMaterials = store.raw_materials || [];
  } else {
    [orders, orderItems, products, returns, suppliers, prescriptions, rawMaterials] = await Promise.all([
      query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 500'),
      query('SELECT * FROM order_items'),
      query('SELECT p.*, json_agg(pv.*) AS variants FROM products p LEFT JOIN product_variants pv ON pv.product_id = p.id GROUP BY p.id'),
      query('SELECT * FROM return_requests ORDER BY created_at DESC LIMIT 100').catch(() => []),
      query('SELECT * FROM suppliers ORDER BY id ASC'),
      query('SELECT id, status FROM prescriptions ORDER BY created_at DESC LIMIT 300').catch(() => []),
      query('SELECT * FROM raw_materials WHERE active = TRUE ORDER BY id ASC').catch(() => []),
    ]);
  }

  const approvedOrders = orders.filter((o) => o.payment_status === 'approved');
  const sumCents = (list) => list.reduce((acc, o) => acc + Number(o.total_cents || 0), 0);

  const salesTodayCents = sumCents(
    approvedOrders.filter((o) => now - new Date(o.created_at).getTime() <= dayMs)
  );
  const salesWeekCents = sumCents(
    approvedOrders.filter((o) => now - new Date(o.created_at).getTime() <= 7 * dayMs)
  );
  const salesMonthCents = sumCents(
    approvedOrders.filter((o) => now - new Date(o.created_at).getTime() <= 30 * dayMs)
  );

  const ticketAvgCents = approvedOrders.length
    ? Math.round(sumCents(approvedOrders) / approvedOrders.length)
    : 0;

  // Margem bruta estimada dos pedidos aprovados
  const approvedIds = new Set(approvedOrders.map((o) => o.id));
  let revenueItemsCents = 0;
  let costItemsCents = 0;
  for (const item of orderItems) {
    if (!approvedIds.has(item.order_id)) continue;
    revenueItemsCents += Number(item.total_cents || 0);
    costItemsCents += Number(item.unit_cost_cents || 0) * Number(item.quantity || 1);
  }
  const grossMarginCents = Math.max(0, revenueItemsCents - costItemsCents);

  // Comparativo Unaí vs Brasil
  const unaiOrders = approvedOrders.filter((o) => Boolean(o.is_unai));
  const brasilOrders = approvedOrders.filter((o) => !o.is_unai);

  const cancelledCount = orders.filter(
    (o) => o.order_status === 'cancelado' || o.payment_status === 'expired' || o.payment_status === 'cancelled'
  ).length;
  const cancellationRatePct = orders.length ? Number(((cancelledCount / orders.length) * 100).toFixed(1)) : 0;

  const statusBreakdown = {};
  for (const o of orders) {
    statusBreakdown[o.order_status] = (statusBreakdown[o.order_status] || 0) + 1;
  }

  // Alertas operacionais
  const lowStockAlerts = [];
  for (const p of products) {
    for (const v of p.variants || []) {
      if (!v) continue;
      if (v.stock_qty <= 2 || v.status === 'esgotado') {
        lowStockAlerts.push({
          sku: v.sku,
          product_name: p.name,
          color_name: v.color_name,
          size: v.size,
          stock_qty: Number(v.stock_qty),
          status: v.status,
          stock_mode: v.stock_mode,
        });
      }
    }
  }

  const awaitingDispatch = approvedOrders.filter((o) =>
    ['aprovado', 'pagamento_confirmado', 'em_conferencia_farmaceutica', 'pronto_para_retirada'].includes(o.order_status)
  );
  const inManipulation = orders.filter((o) =>
    ['em_conferencia_farmaceutica', 'em_manipulacao', 'controle_de_qualidade'].includes(o.order_status)
  );
  const pendingPrescriptions = prescriptions.filter((rx) =>
    ['recebida', 'em_analise'].includes(rx.status)
  );
  const lowRawMaterials = rawMaterials.filter(
    (rm) => rm.active !== false && Number(rm.stock_qty || 0) <= Number(rm.min_stock_qty || 0)
  );
  const pendingReturns = returns.filter((r) => r.status === 'aberta' || r.status === 'em_analise');

  return {
    metrics: {
      sales_today_cents: salesTodayCents,
      sales_week_cents: salesWeekCents,
      sales_month_cents: salesMonthCents,
      ticket_avg_cents: ticketAvgCents,
      gross_margin_cents: grossMarginCents,
      approved_orders_count: approvedOrders.length,
      total_orders_count: orders.length,
      cancellation_rate_pct: cancellationRatePct,
      status_breakdown: statusBreakdown,
      region_comparison: {
        unai: { count: unaiOrders.length, revenue_cents: sumCents(unaiOrders) },
        brasil: { count: brasilOrders.length, revenue_cents: sumCents(brasilOrders) },
      },
    },
    alerts: {
      low_stock_count: lowStockAlerts.length,
      low_stock: lowStockAlerts.slice(0, 15),
      awaiting_dispatch_count: awaitingDispatch.length,
      pending_returns_count: pendingReturns.length,
      pending_prescriptions_count: pendingPrescriptions.length,
      in_manipulation_count: inManipulation.length,
      low_raw_materials_count: lowRawMaterials.length,
      low_raw_materials: lowRawMaterials.slice(0, 10),
    },
    suppliers,
  };
}

export async function listAdminOrders(filters = {}) {
  await expirePendingOrders().catch(() => {});
  let orders = [];
  let items = [];
  let history = [];

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    orders = [...(store.orders || [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    items = store.order_items || [];
    history = store.order_status_history || [];
  } else {
    orders = await query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 300');
    items = await query('SELECT * FROM order_items ORDER BY id ASC');
    history = await query('SELECT * FROM order_status_history ORDER BY created_at DESC');
  }

  const itemsByOrder = new Map();
  for (const i of items) {
    if (!itemsByOrder.has(i.order_id)) itemsByOrder.set(i.order_id, []);
    itemsByOrder.get(i.order_id).push(i);
  }
  const histByOrder = new Map();
  for (const h of history) {
    if (!histByOrder.has(h.order_id)) histByOrder.set(h.order_id, []);
    histByOrder.get(h.order_id).push(h);
  }

  const enriched = orders
    .map((o) => {
      const oItems = itemsByOrder.get(o.id) || [];
      const hasDrop = oItems.some((i) => i.stock_mode === 'dropshipping');
      const hasUnai = oItems.some((i) => i.stock_mode === 'pronta_entrega_unai');
      const cash =
        o.payment_method === 'cash'
          ? {
              need_change: Boolean(o.cash_need_change),
              change_for_cents: Number(o.cash_change_for_cents || 0),
              change_cents: Number(o.cash_change_cents || 0),
            }
          : null;
      return {
        ...o,
        cash,
        cash_line: cash ? formatCashLine(cash) : '',
        items: oItems,
        history: histByOrder.get(o.id) || [],
        has_dropshipping: hasDrop,
        has_unai_ready: hasUnai,
        supplier_po_text: buildSupplierPoText(o, oItems),
      };
    })
    .filter((o) => {
      if (filters.status && o.order_status !== filters.status) return false;
      if (filters.payment_status && o.payment_status !== filters.payment_status) return false;
      if (filters.region === 'unai' && !o.is_unai) return false;
      if (filters.region === 'brasil' && o.is_unai) return false;
      if (filters.mode === 'dropshipping' && !o.has_dropshipping) return false;
      if (filters.mode === 'pronta_entrega_unai' && !o.has_unai_ready) return false;
      return true;
    });

  // Romaneio motoboy Unaí (pedidos pagos ou em dinheiro na entrega em Unaí)
  const motoboyManifest = enriched
    .filter(
      (o) =>
        o.is_unai &&
        (o.payment_status === 'approved' || o.payment_method === 'cash') &&
        (o.shipping_method === 'unai_motoboy' || o.shipping_method === 'unai_hub_recebimento') &&
        o.order_status !== 'entregue' &&
        o.order_status !== 'cancelado'
    )
    .map((o) => ({
      order_number: o.order_number,
      customer_name: o.customer_name,
      customer_phone: o.customer_phone,
      neighborhood: o.shipping_neighborhood,
      address: `${o.shipping_street}, ${o.shipping_number}${o.shipping_complement ? ` (${o.shipping_complement})` : ''}`,
      reference: o.shipping_reference || '',
      items_summary: o.items.map((i) => `${i.quantity}x ${i.product_name} (${i.color_name}/${i.size})`).join(', '),
      shipping_cents: Number(o.shipping_cents),
      payment_note:
        o.payment_method === 'cash'
          ? `Cobrar ${formatCentsToBRL(o.total_cents)} em dinheiro (${o.cash_line || 'Sem troco'})`
          : 'Pago online',
    }));

  return { orders: enriched, motoboy_manifest: motoboyManifest };
}

export function buildSupplierPoText(order, items = []) {
  const dropItems = items.filter((i) => i.stock_mode === 'dropshipping');
  const targetItems = dropItems.length ? dropItems : items;
  const lines = [
    `=== ORDEM DE MANIPULAÇÃO / SEPARAÇÃO Farmácia Colatto — ${order.order_number} ===`,
    `Paciente / Cliente: ${order.customer_name}`,
    order.prescription_protocol ? `Protocolo de Receita: ${order.prescription_protocol}` : '',
    `Endereço: ${order.shipping_street}, ${order.shipping_number}${order.shipping_complement ? `, ${order.shipping_complement}` : ''}`,
    `Bairro: ${order.shipping_neighborhood} — ${order.shipping_city}/${order.shipping_state} — CEP ${order.shipping_cep}`,
    `Telefone: ${order.customer_phone}`,
    '--- Fórmulas / Itens ---',
    ...targetItems.map(
      (i) => `• SKU: ${i.supplier_sku || i.sku} | ${i.product_name} | Emb.: ${i.color_name} | Apres.: ${i.size} | Qtd: ${i.quantity}`
    ),
  ].filter(Boolean);
  return lines.join('\n');
}

export async function updateAdminOrder({
  orderId,
  orderStatus,
  trackingCode,
  nfeNumber,
  nfeSeries,
  nfeAccessKey,
  nfeDanfeUrl,
  issueNfe,
  expectedVersion = null,
  note = '',
  admin,
}) {
  let order = null;
  let items = [];

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    order = (store.orders || []).find((o) => Number(o.id) === Number(orderId));
    if (!order) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
    if (expectedVersion != null && Number(order.version || 1) !== Number(expectedVersion)) {
      throw Object.assign(new Error('Conflito de versão: este pedido foi alterado por outro usuário.'), { status: 409 });
    }
    items = (store.order_items || []).filter((i) => i.order_id === order.id);

    const before = { order_status: order.order_status, tracking_code: order.tracking_code, nfe_number: order.nfe_number };

    if (orderStatus && orderStatus !== order.order_status) {
      const prev = order.order_status;
      order.order_status = orderStatus;
      if (orderStatus === 'pedido_fornecedor') order.supplier_po_sent_at = new Date().toISOString();
      if (orderStatus === 'cancelado' && order.stock_reserved) {
        await releaseReservedStock(items);
        order.stock_reserved = false;
      }
      store.order_status_history.push({
        id: store.order_status_history.length + 1,
        order_id: order.id,
        from_status: prev,
        to_status: orderStatus,
        note: note || `Status atualizado para ${orderStatus} pelo admin.`,
        actor: admin.email,
        created_at: new Date().toISOString(),
      });
    }

    if (trackingCode !== undefined) {
      order.tracking_code = String(trackingCode || '').trim().toUpperCase();
      order.tracking_url = order.tracking_code
        ? `https://rastreamento.correios.com.br/app/index.php?objetos=${encodeURIComponent(order.tracking_code)}`
        : '';
    }
    if (nfeNumber !== undefined) order.nfe_number = String(nfeNumber || '');
    if (nfeSeries !== undefined) order.nfe_series = String(nfeSeries || '');
    if (nfeAccessKey !== undefined) order.nfe_access_key = String(nfeAccessKey || '');
    if (nfeDanfeUrl !== undefined) order.nfe_danfe_url = String(nfeDanfeUrl || '');
    if (issueNfe) await issueNfeForOrder(order, items);

    order.version = Number(order.version || 1) + 1;
    order.updated_at = new Date().toISOString();

    if (orderStatus === 'postado' || orderStatus === 'saiu_entrega_unai') {
      await sendTransactionalEmail({ order, templateKey: 'order_dispatched' });
    }

    await logAudit({
      admin,
      action: 'update_order',
      entityType: 'order',
      entityId: order.order_number,
      beforeData: before,
      afterData: { order_status: order.order_status, tracking_code: order.tracking_code, nfe_number: order.nfe_number },
    });
    return order;
  }

  const rows = await query('SELECT * FROM orders WHERE id = $1 LIMIT 1', [orderId]);
  if (!rows.length) throw new Error('Pedido não encontrado.');
  order = rows[0];
  items = await query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);

  const nextStatus = orderStatus || order.order_status;
  const nextTracking = trackingCode !== undefined ? String(trackingCode || '').trim().toUpperCase() : order.tracking_code;
  const nextTrackingUrl = nextTracking
    ? `https://rastreamento.correios.com.br/app/index.php?objetos=${encodeURIComponent(nextTracking)}`
    : order.tracking_url;

  const [updated] = await query(
    `UPDATE orders SET
      order_status = $1,
      tracking_code = $2,
      tracking_url = $3,
      nfe_number = $4,
      nfe_series = $5,
      nfe_access_key = $6,
      nfe_danfe_url = $7,
      supplier_po_sent_at = CASE WHEN $1 = 'pedido_fornecedor' AND supplier_po_sent_at IS NULL THEN NOW() ELSE supplier_po_sent_at END,
      updated_at = NOW()
     WHERE id = $8 RETURNING *`,
    [
      nextStatus,
      nextTracking,
      nextTrackingUrl,
      nfeNumber ?? order.nfe_number,
      nfeSeries ?? order.nfe_series,
      nfeAccessKey ?? order.nfe_access_key,
      nfeDanfeUrl ?? order.nfe_danfe_url,
      order.id,
    ]
  );

  if (orderStatus && orderStatus !== order.order_status) {
    await query(
      `INSERT INTO order_status_history (order_id, from_status, to_status, note, actor)
       VALUES ($1, $2, $3, $4, $5)`,
      [order.id, order.order_status, orderStatus, note || `Status atualizado pelo admin.`, admin.email]
    );
  }
  if (issueNfe) await issueNfeForOrder(updated, items);
  if (orderStatus === 'postado' || orderStatus === 'saiu_entrega_unai') {
    await sendTransactionalEmail({ order: updated, templateKey: 'order_dispatched' });
  }

  await logAudit({
    admin,
    action: 'update_order',
    entityType: 'order',
    entityId: order.order_number,
    beforeData: { order_status: order.order_status, tracking_code: order.tracking_code },
    afterData: { order_status: updated.order_status, tracking_code: updated.tracking_code },
  });

  return updated;
}

/**
 * Confirma pagamento presencial (somente dinheiro, maquininha ou Pix na retirada).
 * Regra 3: Nunca confirma pagamento online nem pedidos antigos sem payment_mode.
 */
export async function confirmInPersonPayment({ orderId, status = 'approved', expectedVersion = null, admin }) {
  const cleanStatus = ['pending', 'approved', 'cancelled'].includes(status) ? status : 'approved';
  const nowIso = new Date().toISOString();

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const order = (store.orders || []).find((o) => Number(o.id) === Number(orderId));
    if (!order) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
    if (!isInPersonOrder(order)) {
      throw Object.assign(new Error('Pagamento online só pode ser confirmado pelo webhook do Mercado Pago.'), { status: 403 });
    }
    if (expectedVersion != null && Number(order.version || 1) !== Number(expectedVersion)) {
      throw Object.assign(new Error('Conflito de versão: este pedido foi alterado por outro usuário.'), { status: 409 });
    }

    const before = { in_person_payment_status: order.in_person_payment_status, payment_status: order.payment_status };
    order.in_person_payment_status = cleanStatus;
    if (cleanStatus === 'approved') {
      order.payment_status = 'approved';
      order.paid_at = order.paid_at || nowIso;
    } else if (cleanStatus === 'cancelled') {
      order.payment_status = 'cancelled';
      order.paid_at = null;
    } else {
      order.payment_status = 'pending';
      order.paid_at = null;
    }
    order.version = Number(order.version || 1) + 1;
    order.updated_at = nowIso;

    store.order_status_history.push({
      id: store.order_status_history.length + 1,
      order_id: order.id,
      from_status: order.order_status,
      to_status: order.order_status,
      note: `Pagamento presencial alterado para "${cleanStatus}" pelo admin.`,
      actor: admin.email,
      created_at: nowIso,
    });

    await logAudit({
      admin,
      action: 'confirm_in_person_payment',
      entityType: 'order',
      entityId: order.order_number,
      beforeData: before,
      afterData: { in_person_payment_status: order.in_person_payment_status, payment_status: order.payment_status },
    });
    return order;
  }

  const rows = await query('SELECT * FROM orders WHERE id = $1 LIMIT 1', [orderId]);
  if (!rows.length) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
  const order = rows[0];
  if (!isInPersonOrder(order)) {
    throw Object.assign(new Error('Pagamento online só pode ser confirmado pelo webhook do Mercado Pago.'), { status: 403 });
  }
  const nextPayStatus = cleanStatus === 'approved' ? 'approved' : cleanStatus === 'cancelled' ? 'cancelled' : 'pending';
  const [updated] = await query(
    `UPDATE orders SET payment_status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [nextPayStatus, order.id]
  );
  await logAudit({
    admin,
    action: 'confirm_in_person_payment',
    entityType: 'order',
    entityId: order.order_number,
    beforeData: { payment_status: order.payment_status },
    afterData: { payment_status: updated.payment_status },
  });
  return updated;
}

/**
 * Remove pedido não pago e estorna estoque reservado.
 * Regra 7: Pedido pago não pode ser apagado.
 */
export async function deleteAdminOrder({ orderId, admin }) {
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const idx = (store.orders || []).findIndex((o) => Number(o.id) === Number(orderId));
    if (idx === -1) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
    const order = store.orders[idx];
    if (order.payment_status === 'approved') {
      throw Object.assign(new Error('Pedidos pagos não podem ser apagados.'), { status: 409 });
    }
    const items = (store.order_items || []).filter((i) => i.order_id === order.id);
    if (order.stock_reserved) {
      await releaseReservedStock(items);
    }
    store.orders.splice(idx, 1);
    store.order_items = (store.order_items || []).filter((i) => i.order_id !== order.id);
    await logAudit({
      admin,
      action: 'delete_order',
      entityType: 'order',
      entityId: order.order_number,
      beforeData: { order_status: order.order_status, payment_status: order.payment_status },
      afterData: null,
    });
    return { deleted: true, order_number: order.order_number };
  }

  const rows = await query('SELECT * FROM orders WHERE id = $1 LIMIT 1', [orderId]);
  if (!rows.length) throw Object.assign(new Error('Pedido não encontrado.'), { status: 404 });
  const order = rows[0];
  if (order.payment_status === 'approved') {
    throw Object.assign(new Error('Pedidos pagos não podem ser apagados.'), { status: 409 });
  }
  if (order.stock_reserved) {
    const items = await query('SELECT variant_id, quantity FROM order_items WHERE order_id = $1', [order.id]);
    await releaseReservedStock(items);
  }
  await query('DELETE FROM orders WHERE id = $1', [order.id]);
  await logAudit({
    admin,
    action: 'delete_order',
    entityType: 'order',
    entityId: order.order_number,
    beforeData: { order_status: order.order_status, payment_status: order.payment_status },
    afterData: null,
  });
  return { deleted: true, order_number: order.order_number };
}

export async function listCatalogSales() {
  if (hasDatabaseUrl()) {
    return query(`
      SELECT sku, MAX(name) AS name, SUM(gross_cents)::float8 AS revenue_cents
      FROM (
        SELECT i.sku, p.name, i.total_cents AS gross_cents
        FROM order_items i
        JOIN orders o ON o.id = i.order_id
        JOIN products p ON p.id = i.product_id
        WHERE o.payment_status = 'approved' AND o.order_status <> 'cancelado'
          AND o.created_at >= NOW() - INTERVAL '30 days'
        UNION ALL
        SELECT i.sku, p.name, i.line_total_cents
        FROM pdv_sale_items i
        JOIN pdv_sales s ON s.id = i.sale_id
        JOIN product_variants v ON v.id = i.variant_id
        JOIN products p ON p.id = v.product_id
        WHERE s.created_at >= NOW() - INTERVAL '30 days'
      ) sales
      GROUP BY sku
      ORDER BY revenue_cents DESC, sku
    `);
  }

  const store = getLocalStore();
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const orderIds = new Set(store.orders.filter((order) =>
    order.payment_status === 'approved' && order.order_status !== 'cancelado' &&
    new Date(order.created_at).getTime() >= cutoff
  ).map((order) => order.id));
  const sales = new Map();
  for (const item of store.order_items) {
    if (!orderIds.has(item.order_id) || !item.product_id) continue;
    const row = sales.get(item.sku) || { sku: item.sku, name: item.product_name, revenue_cents: 0 };
    row.revenue_cents += Number(item.total_cents);
    sales.set(item.sku, row);
  }
  return [...sales.values()];
}

export async function listAdminProducts() {
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    return {
      products: store.products.map((p) => ({
        ...p,
        images: store.product_images.filter((i) => i.product_id === p.id),
      })),
      categories: store.categories,
      suppliers: store.suppliers,
      raw_materials: store.raw_materials || [],
    };
  }

  const [products, variants, images, categories, suppliers, rawMaterials] = await Promise.all([
    query('SELECT * FROM products ORDER BY id DESC'),
    query('SELECT * FROM product_variants ORDER BY id ASC'),
    query('SELECT * FROM product_images ORDER BY sort_order ASC'),
    query('SELECT * FROM categories ORDER BY sort_order ASC'),
    query('SELECT * FROM suppliers ORDER BY id ASC'),
    query('SELECT * FROM raw_materials ORDER BY id ASC').catch(() => []),
  ]);

  const vMap = new Map();
  for (const v of variants) {
    if (!vMap.has(v.product_id)) vMap.set(v.product_id, []);
    vMap.get(v.product_id).push(v);
  }
  const iMap = new Map();
  for (const i of images) {
    if (!iMap.has(i.product_id)) iMap.set(i.product_id, []);
    iMap.get(i.product_id).push(i);
  }

  return {
    products: products.map((p) => ({
      ...p,
      variants: vMap.get(p.id) || [],
      images: iMap.get(p.id) || [],
    })),
    categories,
    suppliers,
    raw_materials: rawMaterials,
  };
}

export async function saveRawMaterial(payload, admin) {
  const name = String(payload.name || '').trim();
  const code = String(payload.code || '').trim().toUpperCase();
  if (name.length < 2 || code.length < 2) {
    throw new Error('Informe código e nome do insumo.');
  }
  const kind = ['ativo', 'excipiente', 'capsula', 'embalagem'].includes(payload.kind) ? payload.kind : 'ativo';
  const unit = ['g', 'mg', 'ml', 'un'].includes(payload.unit) ? payload.unit : 'g';
  const stockQty = Math.max(0, Math.round(Number(payload.stock_qty ?? 0)));
  const minStockQty = Math.max(0, Math.round(Number(payload.min_stock_qty ?? 100)));
  const supplierLot = String(payload.supplier_lot || '').trim().slice(0, 80);
  const expiresAt = payload.expires_at ? String(payload.expires_at).slice(0, 10) : null;
  const equivalenceFactor = Math.max(0.01, Number(payload.equivalence_factor || 1));
  const costPerUnitCents = Math.max(0, Math.round(Number(payload.cost_per_unit_cents || 0)));
  const active = payload.active !== undefined ? Boolean(payload.active) : true;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.raw_materials) store.raw_materials = [];
    const existing = payload.id
      ? store.raw_materials.find((x) => Number(x.id) === Number(payload.id))
      : store.raw_materials.find((x) => x.code === code);
    if (existing) {
      const before = { ...existing };
      Object.assign(existing, {
        code,
        name,
        kind,
        unit,
        stock_qty: stockQty,
        min_stock_qty: minStockQty,
        supplier_lot: supplierLot,
        expires_at: expiresAt,
        equivalence_factor: equivalenceFactor,
        cost_per_unit_cents: costPerUnitCents,
        active,
      });
      await logAudit({ admin, action: 'update_raw_material', entityType: 'raw_material', entityId: existing.code, beforeData: before, afterData: existing });
      return existing;
    }
    const created = {
      id: (store.raw_materials.at(-1)?.id || 0) + 1,
      code,
      name,
      kind,
      unit,
      stock_qty: stockQty,
      min_stock_qty: minStockQty,
      supplier_lot: supplierLot,
      expires_at: expiresAt,
      equivalence_factor: equivalenceFactor,
      cost_per_unit_cents: costPerUnitCents,
      active,
    };
    store.raw_materials.push(created);
    await logAudit({ admin, action: 'create_raw_material', entityType: 'raw_material', entityId: created.code, afterData: created });
    return created;
  }

  const [saved] = await query(
    `INSERT INTO raw_materials (code, name, kind, unit, stock_qty, min_stock_qty, supplier_lot, expires_at, equivalence_factor, cost_per_unit_cents, active)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
     ON CONFLICT (code) DO UPDATE SET
       name = EXCLUDED.name,
       kind = EXCLUDED.kind,
       unit = EXCLUDED.unit,
       stock_qty = EXCLUDED.stock_qty,
       min_stock_qty = EXCLUDED.min_stock_qty,
       supplier_lot = EXCLUDED.supplier_lot,
       expires_at = EXCLUDED.expires_at,
       equivalence_factor = EXCLUDED.equivalence_factor,
       cost_per_unit_cents = EXCLUDED.cost_per_unit_cents,
       active = EXCLUDED.active,
       updated_at = NOW()
     RETURNING *`,
    [code, name, kind, unit, stockQty, minStockQty, supplierLot, expiresAt, equivalenceFactor, costPerUnitCents, active]
  );
  await logAudit({ admin, action: 'save_raw_material', entityType: 'raw_material', entityId: saved.code, afterData: saved });
  return saved;
}

function productInteger(value, label, min = 0) {
  const number = Number(value);
  if (value === null || String(value).trim() === '' || !Number.isInteger(number) || number < min || number > 2147483647) {
    throw new Error(`${label}: informe um número inteiro a partir de ${min}.`);
  }
  return number;
}

function productFields(payload, creating) {
  const fields = {};
  for (const field of ['name', 'description', 'short_description', 'model', 'ncm',
    'pharmaceutical_form', 'dosage', 'active_ingredients', 'posology', 'contraindications']) {
    if (payload[field] !== undefined) fields[field] = String(payload[field] ?? '').trim();
  }
  if ((creating || 'name' in fields) && (fields.name?.length ?? 0) < 2) {
    throw new Error('Nome do produto é obrigatório.');
  }
  for (const field of ['active', 'featured', 'prescription_required']) {
    if (payload[field] !== undefined) fields[field] = payload[field] === true || payload[field] === 'true';
  }
  for (const [field, label, min] of [
    ['category_id', 'Categoria', 1], ['supplier_id', 'Fornecedor', 1],
    ['weight_grams', 'Peso', 1], ['manipulation_days', 'Prazo de manipulação', 0],
  ]) {
    if (payload[field] !== undefined) fields[field] = productInteger(payload[field], label, min);
  }
  if (payload.default_stock_mode !== undefined) {
    if (!['pronta_entrega_unai', 'dropshipping'].includes(payload.default_stock_mode)) {
      throw new Error('Modalidade de estoque inválida.');
    }
    fields.default_stock_mode = payload.default_stock_mode;
  }
  if ('active_ingredients' in fields) fields.fabric_composition = fields.active_ingredients;
  if ('posology' in fields) fields.care_instructions = fields.posology;
  return fields;
}

function variantFields(input, current = {}) {
  const fields = {};
  for (const [field, label, min] of [
    ['stock_qty', 'Estoque', 0], ['cost_cents', 'Custo', 0], ['price_cents', 'Preço', 1],
  ]) {
    if (input[field] !== undefined) fields[field] = productInteger(input[field], label, min);
  }
  if (input.stock_mode !== undefined) {
    if (!['pronta_entrega_unai', 'dropshipping'].includes(input.stock_mode)) {
      throw new Error('Modalidade de estoque inválida.');
    }
    fields.stock_mode = input.stock_mode;
  }
  if (input.status !== undefined && !['disponivel', 'esgotado', 'sob_consulta'].includes(input.status)) {
    throw new Error('Status da apresentação inválido.');
  }
  if ('stock_qty' in fields || input.status !== undefined) {
    const stock = fields.stock_qty ?? current.stock_qty;
    fields.status = stock <= 0 ? 'esgotado' : input.status ??
      (current.status === 'sob_consulta' ? 'sob_consulta' : 'disponivel');
  }
  return fields;
}

export async function saveAdminProduct(payload, admin) {
  const id = payload.id == null ? null : productInteger(payload.id, 'Produto', 1);
  const fields = productFields(payload, id === null);
  const action = id === null ? 'create_product' : 'update_product';
  if (payload.variants !== undefined && !Array.isArray(payload.variants)) {
    throw new Error('Lista de apresentações inválida.');
  }

  if (id === null) {
    const slug = slugify(payload.slug || fields.name);
    if (!slug) throw new Error('Informe um nome que permita gerar o endereço do produto.');
    const cost = productInteger(payload.cost_cents ?? 5000, 'Custo');
    const margin = productInteger(payload.margin_bps ?? 6500, 'Margem');
    const stockMode = fields.default_stock_mode ?? 'pronta_entrega_unai';
    const product = {
      category_id: 1,
      supplier_id: 1,
      slug,
      description: '',
      gender: payload.gender || 'unissex',
      fabric_composition: String(payload.fabric_composition ?? ''),
      care_instructions: String(payload.care_instructions ?? ''),
      weight_grams: 180,
      height_cm: productInteger(payload.height_cm ?? 10, 'Altura', 1),
      width_cm: productInteger(payload.width_cm ?? 6, 'Largura', 1),
      length_cm: productInteger(payload.length_cm ?? 6, 'Comprimento', 1),
      default_stock_mode: stockMode,
      pricing_mode: payload.pricing_mode || 'fixed',
      product_kind: payload.product_kind || 'formula',
      margin_bps: margin,
      active: true,
      featured: false,
      is_new: true,
      ...fields,
    };
    const variant = {
      size: String(payload.size || '60 cápsulas').trim(),
      color_name: String(payload.color_name || 'Frasco').trim(),
      color_hex: payload.color_hex || '#2F5D46',
      supplier_sku: payload.supplier_sku || '',
      ean: String(payload.ean || ''),
      stock_mode: stockMode,
      active: true,
      lead_time_min_days: stockMode === 'dropshipping' ? 2 : 1,
      lead_time_max_days: stockMode === 'dropshipping' ? 5 : 2,
      ...variantFields({
        stock_qty: payload.stock_qty ?? 5,
        cost_cents: cost,
        price_cents: payload.price_cents ?? Math.max(1, calculatePriceFromMargin(cost, margin)),
      }),
    };
    if (!variant.size || !variant.color_name) throw new Error('Informe a embalagem e a apresentação.');
    const variantFor = (productId) => ({
      ...variant, product_id: productId, sku: String(payload.sku || `FC-${productId}-60`).trim().toUpperCase(),
    });
    const photoFor = (productId) => ({
      product_id: productId, color_name: '', view_type: 'frente',
      url_thumb: payload.image_url, url_card: payload.image_url, url_full: payload.image_url,
      alt_text: product.name, sort_order: 1,
    });

    if (!hasDatabaseUrl()) {
      const store = getLocalStore();
      if (!store.categories.some((category) => Number(category.id) === product.category_id) ||
          !store.suppliers.some((supplier) => Number(supplier.id) === product.supplier_id)) {
        throw new Error('Categoria ou fornecedor inválido.');
      }
      const newId = Math.max(0, ...store.products.map((item) => Number(item.id))) + 1;
      const firstVariant = variantFor(newId);
      if (!firstVariant.sku) throw new Error('Informe o SKU.');
      if (store.products.some((item) => item.slug === slug)) throw new Error('Já existe um produto com esse endereço.');
      const variants = store.products.flatMap((item) => item.variants || []);
      if (variants.some((item) => item.sku === firstVariant.sku)) throw new Error('SKU já cadastrado.');
      firstVariant.id = Math.max(1000, ...variants.map((item) => Number(item.id))) + 1;
      const saved = { sales_count: 0, ...product, id: newId, variants: [firstVariant] };
      store.products.push(saved);
      if (payload.image_url) {
        const imageId = Math.max(0, ...store.product_images.map((item) => Number(item.id))) + 1;
        store.product_images.push({ ...photoFor(newId), id: imageId });
      }
      await logAudit({ admin, action, entityType: 'product', entityId: newId, afterData: saved });
      return saved;
    }

    return withTransaction(async (tx) => {
      const [saved] = await insertCatalogRow(tx, 'products', product);
      const firstVariant = variantFor(saved.id);
      if (!firstVariant.sku) throw new Error('Informe o SKU.');
      const [savedVariant] = await insertCatalogRow(tx, 'product_variants', firstVariant);
      if (payload.image_url) await insertCatalogRow(tx, 'product_images', photoFor(saved.id));
      saved.variants = [savedVariant];
      await logAudit({ admin, action, entityType: 'product', entityId: saved.id, afterData: saved }, tx);
      return saved;
    });
  }

  const getVariantUpdates = (variants) => {
    const edited = new Set();
    return (payload.variants || []).map((input) => {
      const variantId = productInteger(input.id, 'Apresentação', 1);
      const current = variants.find((variant) => Number(variant.id) === variantId);
      if (!current || edited.has(variantId)) throw new Error('Apresentação inválida para este produto.');
      edited.add(variantId);
      return { current, fields: variantFields(input, current) };
    });
  };

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const product = store.products.find((item) => Number(item.id) === id);
    if (!product) throw new Error('Produto não encontrado.');
    if (fields.category_id && !store.categories.some((item) => Number(item.id) === fields.category_id)) {
      throw new Error('Categoria inválida.');
    }
    if (fields.supplier_id && !store.suppliers.some((item) => Number(item.id) === fields.supplier_id)) {
      throw new Error('Fornecedor inválido.');
    }
    const updates = getVariantUpdates(product.variants || []);
    const before = structuredClone(product);
    Object.assign(product, fields);
    for (const update of updates) Object.assign(update.current, update.fields);
    await logAudit({ admin, action, entityType: 'product', entityId: id, beforeData: before, afterData: product });
    return product;
  }

  return withTransaction(async (tx) => {
    const [before] = await tx('SELECT * FROM products WHERE id = $1 FOR UPDATE', [id]);
    if (!before) throw new Error('Produto não encontrado.');
    before.variants = await tx('SELECT * FROM product_variants WHERE product_id = $1 ORDER BY id FOR UPDATE', [id]);
    const updates = getVariantUpdates(before.variants);
    const saved = await updateCatalogRow(tx, 'products', before, fields);
    const savedVariants = new Map();
    for (const update of updates) {
      const variant = await updateCatalogRow(tx, 'product_variants', update.current, update.fields);
      savedVariants.set(variant.id, variant);
    }
    const after = { ...saved, variants: before.variants.map((item) => savedVariants.get(item.id) ?? item) };
    await logAudit({ admin, action, entityType: 'product', entityId: id, beforeData: before, afterData: after }, tx);
    return after;
  });
}

// Tabelas e colunas vêm exclusivamente dos campos definidos neste serviço.
function insertCatalogRow(tx, table, row) {
  const columns = Object.keys(row);
  const placeholders = columns.map((_, index) => `$${index + 1}`);
  return tx(`INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`, Object.values(row));
}

async function updateCatalogRow(tx, table, current, fields) {
  const columns = Object.keys(fields);
  if (!columns.length) return current;
  const assignments = columns.map((column, index) => `${column} = $${index + 2}`);
  const [saved] = await tx(
    `UPDATE ${table} SET ${assignments.join(', ')}, updated_at = NOW() WHERE id = $1 RETURNING *`,
    [current.id, ...Object.values(fields)]
  );
  return saved;
}

export async function getAdminSettingsAndMarketing() {
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    return {
      settings: store.store_settings,
      neighborhoods: store.unai_neighborhoods,
      coupons: store.coupons,
      banners: store.banners,
      categories: store.categories,
      questions: store.product_questions || [],
      reviews: store.product_reviews || [],
      returns: store.return_requests || [],
    };
  }

  const [settings, neighborhoods, coupons, banners, categories, questions, reviews, returns] = await Promise.all([
    query('SELECT * FROM store_settings WHERE id = 1 LIMIT 1'),
    query('SELECT * FROM unai_neighborhoods ORDER BY id ASC'),
    query('SELECT * FROM coupons ORDER BY id DESC'),
    query('SELECT * FROM banners ORDER BY sort_order ASC'),
    query('SELECT * FROM categories ORDER BY sort_order ASC'),
    query('SELECT * FROM product_questions ORDER BY created_at DESC LIMIT 100'),
    query('SELECT * FROM product_reviews ORDER BY created_at DESC LIMIT 100'),
    query('SELECT * FROM return_requests ORDER BY created_at DESC LIMIT 100').catch(() => []),
  ]);

  return {
    settings: settings[0] || {},
    neighborhoods,
    coupons,
    banners,
    categories,
    questions,
    reviews,
    returns,
  };
}

export async function updateAdminSettingsAction(payload, admin) {
  const { action } = payload;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (action === 'update_store') {
      Object.assign(store.store_settings, payload.settings || {});
    } else if (action === 'update_neighborhood') {
      const nb = store.unai_neighborhoods.find((n) => Number(n.id) === Number(payload.id));
      if (nb) {
        if (payload.fee_cents !== undefined) nb.fee_cents = Math.max(0, Number(payload.fee_cents));
        if (payload.active !== undefined) nb.active = Boolean(payload.active);
      }
    } else if (action === 'create_coupon') {
      store.coupons.push({
        id: store.coupons.length + 1,
        code: String(payload.code || '').trim().toUpperCase(),
        discount_type: payload.discount_type === 'fixed' ? 'fixed' : 'percent',
        discount_value: Number(payload.discount_value || 1000),
        min_order_cents: Number(payload.min_order_cents || 0),
        max_uses: payload.max_uses ? Number(payload.max_uses) : null,
        uses_count: 0,
        max_uses_per_cpf: 1,
        unai_only: Boolean(payload.unai_only),
        first_purchase_only: Boolean(payload.first_purchase_only),
        expires_at: payload.expires_at || '2027-12-31T23:59:59Z',
        active: true,
      });
    } else if (action === 'answer_question') {
      const q = store.product_questions.find((x) => Number(x.id) === Number(payload.id));
      if (q) {
        q.answer = String(payload.answer || '').trim();
        q.approved = true;
        q.answered_at = new Date().toISOString();
      }
    } else if (action === 'update_return') {
      const r = (store.return_requests || []).find((x) => Number(x.id) === Number(payload.id));
      if (r) {
        r.status = payload.status || r.status;
        r.admin_notes = payload.admin_notes ?? r.admin_notes;
        r.updated_at = new Date().toISOString();
      }
    }
    await logAudit({ admin, action, entityType: 'settings', afterData: payload });
    return getAdminSettingsAndMarketing();
  }

  if (action === 'update_store' && payload.settings) {
    const s = payload.settings;
    await query(
      `UPDATE store_settings SET
        announcement_text = COALESCE($1, announcement_text),
        local_pickup_enabled = COALESCE($2, local_pickup_enabled),
        free_shipping_unai_cents = COALESCE($3, free_shipping_unai_cents),
        free_shipping_national_cents = COALESCE($4, free_shipping_national_cents),
        pix_discount_bps = COALESCE($5, pix_discount_bps),
        pharmacist_name = COALESCE($6, pharmacist_name),
        pharmacist_crf = COALESCE($7, pharmacist_crf),
        anvisa_notice = COALESCE($8, anvisa_notice),
        phone_primary = COALESCE($9, phone_primary),
        phone_secondary = COALESCE($10, phone_secondary),
        support_hours = COALESCE($11, support_hours),
        quote_validity_days = COALESCE($12, quote_validity_days),
        updated_at = NOW()
       WHERE id = 1`,
      [
        s.announcement_text ?? null,
        s.local_pickup_enabled ?? null,
        s.free_shipping_unai_cents ?? null,
        s.free_shipping_national_cents ?? null,
        s.pix_discount_bps ?? null,
        s.pharmacist_name ?? null,
        s.pharmacist_crf ?? null,
        s.anvisa_notice ?? null,
        s.phone_primary ?? null,
        s.phone_secondary ?? null,
        s.support_hours ?? null,
        s.quote_validity_days ?? null,
      ]
    );
  } else if (action === 'update_neighborhood') {
    await query(
      `UPDATE unai_neighborhoods SET fee_cents = COALESCE($1, fee_cents), active = COALESCE($2, active) WHERE id = $3`,
      [payload.fee_cents, payload.active, payload.id]
    );
  } else if (action === 'create_coupon') {
    await query(
      `INSERT INTO coupons (code, discount_type, discount_value, min_order_cents, max_uses, unai_only, first_purchase_only, expires_at, active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,TRUE)`,
      [
        String(payload.code || '').trim().toUpperCase(),
        payload.discount_type === 'fixed' ? 'fixed' : 'percent',
        Number(payload.discount_value || 1000),
        Number(payload.min_order_cents || 0),
        payload.max_uses ? Number(payload.max_uses) : null,
        Boolean(payload.unai_only),
        Boolean(payload.first_purchase_only),
        payload.expires_at || '2027-12-31T23:59:59Z',
      ]
    );
  } else if (action === 'answer_question') {
    await query(
      `UPDATE product_questions SET answer = $1, approved = TRUE, answered_at = NOW() WHERE id = $2`,
      [String(payload.answer || '').trim(), payload.id]
    );
  } else if (action === 'update_return') {
    await query(
      `UPDATE return_requests SET status = $1, admin_notes = $2, updated_at = NOW() WHERE id = $3`,
      [payload.status, payload.admin_notes || '', payload.id]
    );
  }

  await logAudit({ admin, action, entityType: 'settings', afterData: payload });
  return getAdminSettingsAndMarketing();
}

export async function getAdminAuditAndLogs() {
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    return {
      audit_logs: store.audit_logs || [],
      webhook_events: store.webhook_events || [],
      error_logs: store.error_logs || [],
      supplier_sync_logs: store.supplier_sync_logs || [],
      email_logs: store.email_logs || [],
    };
  }

  const [audit_logs, webhook_events, error_logs, supplier_sync_logs, email_logs] = await Promise.all([
    query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100'),
    query('SELECT id, provider, event_id, event_type, resource_id, signature_valid, processed, error_message, received_at FROM webhook_events ORDER BY received_at DESC LIMIT 100'),
    query('SELECT * FROM error_logs ORDER BY created_at DESC LIMIT 100'),
    query('SELECT * FROM supplier_sync_logs ORDER BY created_at DESC LIMIT 50'),
    query('SELECT * FROM email_logs ORDER BY sent_at DESC LIMIT 100'),
  ]);
  return { audit_logs, webhook_events, error_logs, supplier_sync_logs, email_logs };
}
