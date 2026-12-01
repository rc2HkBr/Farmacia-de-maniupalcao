import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import { resetLocalStore } from '../server/db/client.js';
import {
  cancelPendingOrderByCustomer,
  createOrderAndPayment,
  getOrderStatusForPolling,
} from '../server/services/orders.js';
import {
  confirmInPersonPayment,
  deleteAdminOrder,
  updateAdminOrder,
} from '../server/services/adminService.js';
import { processMercadoPagoWebhook } from '../server/services/webhooks.js';

const BASE_CUSTOMER = {
  name: 'Maria Oliveira',
  cpf: '52998224725',
  email: 'maria@example.com',
  phone: '38999991111',
};

const UNAI_PICKUP = {
  cep: '38610-000',
  street: 'Rua Teste',
  number: '100',
  neighborhood: 'Centro',
  method: 'unai_retirada',
};

const UNAI_MOTOBOY = {
  cep: '38610-000',
  street: 'Rua Teste',
  number: '100',
  neighborhood: 'Centro',
  method: 'unai_motoboy',
};

test('Nutrishop — número CS-XXXXXXXX único, expiração em 10 min e cancelamento pelo cliente', async () => {
  const store = resetLocalStore();
  const initialQty = store.products[0].variants[0].stock_qty;

  const created = await createOrderAndPayment({
    order_number: 'CS-A1B2C3D4',
    items: [{ variant_id: 101, quantity: 1 }],
    customer: BASE_CUSTOMER,
    shipping: UNAI_MOTOBOY,
    payment: { method: 'pix' },
  });

  assert.equal(created.order_number, 'CS-A1B2C3D4');
  assert.equal(created.payment_mode, 'online');
  assert.equal(store.products[0].variants[0].stock_qty, initialQty - 1);

  // Mesmo número não pode ser gravado duas vezes
  await assert.rejects(
    () =>
      createOrderAndPayment({
        order_number: 'CS-A1B2C3D4',
        items: [{ variant_id: 101, quantity: 1 }],
        customer: BASE_CUSTOMER,
        shipping: UNAI_MOTOBOY,
        payment: { method: 'pix' },
      }),
    /já foi registrado/i
  );

  // Simula expiração de 10 minutos
  store.orders[0].expires_at = new Date(Date.now() - 1000).toISOString();
  const polled = await getOrderStatusForPolling('CS-A1B2C3D4');
  assert.equal(polled.payment_status, 'expired');
  assert.equal(polled.order_status, 'cancelado');
  assert.equal(store.products[0].variants[0].stock_qty, initialQty);
});

test('Nutrishop — admin nunca confirma pagamento online nem apaga pedido pago, mas confirma presencial', async () => {
  const store = resetLocalStore();
  const admin = { id: 1, email: 'kakui@gmail.com', ip: '127.0.0.1' };

  // Pedido online (Pix)
  const onlineOrder = await createOrderAndPayment({
    order_number: 'CS-11223344',
    items: [{ variant_id: 101, quantity: 1 }],
    customer: BASE_CUSTOMER,
    shipping: UNAI_MOTOBOY,
    payment: { method: 'pix' },
  });
  const onlineRow = store.orders.find((o) => o.order_number === onlineOrder.order_number);

  // Admin nunca confirma pagamento online
  await assert.rejects(
    () => confirmInPersonPayment({ orderId: onlineRow.id, status: 'approved', admin }),
    /webhook/i
  );

  // Pedido presencial: pix_pickup exige retirada
  await assert.rejects(
    () =>
      createOrderAndPayment({
        order_number: 'CS-55667788',
        items: [{ variant_id: 101, quantity: 1 }],
        customer: BASE_CUSTOMER,
        shipping: UNAI_MOTOBOY,
        payment: { method: 'pix_pickup' },
      }),
    /Retirada na Loja/i
  );

  const pickupOrder = await createOrderAndPayment({
    order_number: 'CS-55667788',
    items: [{ variant_id: 101, quantity: 1 }],
    customer: BASE_CUSTOMER,
    shipping: UNAI_PICKUP,
    payment: { method: 'pix_pickup' },
  });
  const pickupRow = store.orders.find((o) => o.order_number === pickupOrder.order_number);
  assert.equal(pickupRow.payment_mode, 'in_person');

  // Optimistic locking
  await assert.rejects(
    () => updateAdminOrder({ orderId: pickupRow.id, orderStatus: 'em_separacao', expectedVersion: 99, admin }),
    /Conflito de versão/i
  );

  // Admin confirma pagamento presencial
  const confirmed = await confirmInPersonPayment({
    orderId: pickupRow.id,
    status: 'approved',
    expectedVersion: pickupRow.version,
    admin,
  });
  assert.equal(confirmed.payment_status, 'approved');
  assert.ok(confirmed.paid_at);

  // Pedido pago não pode ser apagado
  await assert.rejects(() => deleteAdminOrder({ orderId: pickupRow.id, admin }), /pagos não podem ser apagados/i);

  // Pedido não pago pode ser apagado e devolve estoque
  const qtyBeforeDelete = store.products[0].variants[0].stock_qty;
  const deleted = await deleteAdminOrder({ orderId: onlineRow.id, admin });
  assert.equal(deleted.deleted, true);
  assert.equal(store.products[0].variants[0].stock_qty, qtyBeforeDelete + 1);
});

test('Nutrishop — webhook sinaliza paid_after_cancel se cliente cancelou antes', async () => {
  const store = resetLocalStore();
  process.env.MERCADOPAGO_WEBHOOK_SECRET = 'nutrishop-secret';

  const created = await createOrderAndPayment({
    order_number: 'CS-99AABBCC',
    items: [{ variant_id: 101, quantity: 1 }],
    customer: BASE_CUSTOMER,
    shipping: UNAI_MOTOBOY,
    payment: { method: 'pix' },
  });

  await cancelPendingOrderByCustomer('CS-99AABBCC');
  const orderRow = store.orders.find((o) => o.order_number === 'CS-99AABBCC');
  assert.equal(orderRow.order_status, 'cancelado');

  const dataId = orderRow.mp_payment_id;
  const reqId = 'req-cancel-1';
  const ts = '1732800123';
  const manifest = `id:${dataId};request-id:${reqId};ts:${ts};`;
  const v1 = crypto.createHmac('sha256', 'nutrishop-secret').update(manifest).digest('hex');

  await processMercadoPagoWebhook({
    headers: { 'x-signature': `ts=${ts},v1=${v1}`, 'x-request-id': reqId },
    body: {
      id: 'evt-after-cancel',
      type: 'payment',
      external_reference: 'CS-99AABBCC',
      data: { id: dataId, status: 'approved' },
    },
  });

  assert.equal(orderRow.paid_after_cancel, true);
  assert.notEqual(orderRow.payment_status, 'approved');
});

test('Nutrishop — CheckoutPage possui 3 etapas, Confira antes de enviar, Alterar e Lembrar dados', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const ckSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/CheckoutPage.jsx'), 'utf8');

  assert.match(ckSrc, /label: 'Seus dados'/);
  assert.match(ckSrc, /label: 'Entrega'/);
  assert.match(ckSrc, /label: 'Pagamento'/);
  assert.match(ckSrc, /label: 'Conferir'/);
  assert.match(ckSrc, /Alterar/);
  assert.match(ckSrc, /Lembrar meus dados neste aparelho/);
  assert.match(ckSrc, /cancel-order-btn/);
  assert.match(ckSrc, /pix_pickup/);
  assert.match(ckSrc, /card_machine_credit/);
});
