import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import { resetLocalStore } from '../server/db/client.js';
import { createOrderAndPayment } from '../server/services/orders.js';
import { verifyMercadoPagoSignature, processMercadoPagoWebhook } from '../server/services/webhooks.js';
import { expirePendingOrders } from '../server/services/expiration.js';
import { checkRateLimit } from '../server/services/rateLimit.js';

process.env.DISABLE_EXTERNAL_VIACEP = 'true';

function signWebhook({ dataId, requestId, ts, secret }) {
  const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
  const v1 = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
  return `ts=${ts},v1=${v1}`;
}

test('Etapa 4 — Verificação HMAC de webhook Mercado Pago aceita assinatura válida e rejeita adulterada', () => {
  const secret = 'mp_webhook_secret_test_123';
  const ts = '1732800000';
  const reqId = 'req-abc-123';
  const dataId = '99887766';
  const validSig = signWebhook({ dataId, requestId: reqId, ts, secret });

  assert.equal(
    verifyMercadoPagoSignature({ xSignature: validSig, xRequestId: reqId, dataId, secret }),
    true
  );
  assert.equal(
    verifyMercadoPagoSignature({ xSignature: validSig, xRequestId: reqId, dataId: '00000000', secret }),
    false
  );
  assert.equal(
    verifyMercadoPagoSignature({ xSignature: 'ts=123,v1=deadbeef', xRequestId: reqId, dataId, secret }),
    false
  );
});

test('Etapa 4 — Webhook Mercado Pago atualiza pedido para aprovado e garante idempotência em reenvios', async () => {
  const store = resetLocalStore();
  process.env.MERCADOPAGO_WEBHOOK_SECRET = 'mp_secret_local';

  const created = await createOrderAndPayment({
    items: [{ variant_id: 101, quantity: 1 }],
    customer: { name: 'Ana Paula', cpf: '52998224725', email: 'ana@example.com', phone: '38999992222' },
    shipping: { cep: '38610-000', street: 'Rua A', number: '10', neighborhood: 'Centro', method: 'unai_motoboy' },
    payment: { method: 'pix' },
  });

  const savedOrder = store.orders.find((o) => o.order_number === created.order_number);
  const dataId = savedOrder.mp_payment_id;
  const reqId = 'req-id-01';
  const ts = '1732800500';
  const xSignature = signWebhook({ dataId, requestId: reqId, ts, secret: process.env.MERCADOPAGO_WEBHOOK_SECRET });

  const first = await processMercadoPagoWebhook({
    headers: { 'x-signature': xSignature, 'x-request-id': reqId },
    body: {
      id: 'evt-001',
      type: 'payment',
      external_reference: created.order_number,
      data: { id: dataId, status: 'approved' },
    },
  });

  assert.equal(first.ok, true);
  assert.equal(first.idempotent, false);
  assert.equal(savedOrder.payment_status, 'approved');
  assert.equal(savedOrder.order_status, 'aprovado');

  // Reenvio duplicado do mesmo event_id deve ser ignorado de forma idempotente
  const duplicate = await processMercadoPagoWebhook({
    headers: { 'x-signature': xSignature, 'x-request-id': reqId },
    body: {
      id: 'evt-001',
      type: 'payment',
      external_reference: created.order_number,
      data: { id: dataId, status: 'approved' },
    },
  });
  assert.equal(duplicate.ok, true);
  assert.equal(duplicate.idempotent, true);

  // E-mails registrados: order_received + payment_confirmed
  assert.equal(store.email_logs.filter((e) => e.order_id === savedOrder.id).length, 2);
});

test('Etapa 4 — Cron de expiração cancela Pix vencido após 35 min, libera estoque, estorna uso de cupom e envia e-mail', async () => {
  const store = resetLocalStore();
  const initialQty = store.products[0].variants[0].stock_qty;

  const created = await createOrderAndPayment({
    items: [{ variant_id: 101, quantity: 2 }],
    coupon_code: 'MANIPULA10',
    customer: { name: 'Pedro Souza', cpf: '52998224725', email: 'pedro@example.com', phone: '38999993333' },
    shipping: { cep: '38610-000', street: 'Rua B', number: '45', neighborhood: 'Centro', method: 'unai_motoboy' },
    payment: { method: 'pix' },
  });

  assert.equal(store.products[0].variants[0].stock_qty, initialQty - 2);
  assert.equal(store.coupons[0].uses_count, 1);

  // Avança relógio em 36 minutos
  const futureDate = new Date(Date.now() + 36 * 60 * 1000);
  const res = await expirePendingOrders(futureDate);

  assert.equal(res.expired_count, 1);
  assert.deepEqual(res.order_numbers, [created.order_number]);
  assert.equal(store.products[0].variants[0].stock_qty, initialQty);
  assert.equal(store.coupons[0].uses_count, 0);
  assert.equal(store.orders[0].payment_status, 'expired');
  assert.equal(store.orders[0].order_status, 'cancelado');
  assert.ok(store.email_logs.some((e) => e.template_key === 'order_expired'));
});

test('Etapa 4 — Rate limit bloqueia excesso de requisições dentro da janela', async () => {
  resetLocalStore();
  const key = 'test:login:1.2.3.4';
  const r1 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });
  const r2 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });
  const r3 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });

  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
});
