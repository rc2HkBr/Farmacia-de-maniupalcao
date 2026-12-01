import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { resetLocalStore } from '../server/db/client.js';
import { createOrderAndPayment } from '../server/services/orders.js';
import { listAdminOrders } from '../server/services/adminService.js';
import { expirePendingOrders } from '../server/services/expiration.js';
import { buildCashPayment, formatCashLine, parseReaisToCents } from '../server/utils/formatters.js';

test('Pagamento em dinheiro — parseReaisToCents, buildCashPayment e formatCashLine', () => {
  assert.equal(parseReaisToCents('150'), 15000);
  assert.equal(parseReaisToCents('R$ 200,50'), 20050);
  assert.equal(parseReaisToCents('1.250,90'), 125090);

  const exact = buildCashPayment({ needChange: false }, 12690);
  assert.deepEqual(exact, { need_change: false, change_for_cents: 0, change_cents: 0 });
  assert.equal(formatCashLine(exact), 'Sem necessidade de troco');

  const withChange = buildCashPayment({ needChange: true, changeFor: '200,00' }, 12690);
  assert.deepEqual(withChange, { need_change: true, change_for_cents: 20000, change_cents: 7310 });
  assert.match(formatCashLine(withChange), /Troco para R\$\s*200,00 \(troco: R\$\s*73,10\)/);

  assert.throws(() => buildCashPayment({ needChange: true, changeFor: '100,00' }, 12690), /maior ou igual/i);
});

test('Pagamento em dinheiro — pedido local em Unaí calcula troco, reserva estoque, não expira e aparece no admin/romaneio', async () => {
  resetLocalStore();

  // Fora de Unaí não pode pagar em dinheiro
  await assert.rejects(
    () =>
      createOrderAndPayment({
        items: [{ variant_id: 101, quantity: 1 }],
        customer: { name: 'Fora Unai', cpf: '52998224725', email: 'sp@example.com', phone: '11999990000' },
        shipping: { cep: '01310-100', street: 'Av Paulista', number: '10', neighborhood: 'Bela Vista', method: 'correios_pac' },
        payment: { method: 'cash', need_change: false },
      }),
    /Unaí-MG/i
  );

  // Em Unaí-MG com troco para R$ 200,00
  const order = await createOrderAndPayment({
    items: [{ variant_id: 101, quantity: 1 }], // R$ 89,90 + R$ 7,00 Centro = R$ 96,90
    customer: { name: 'Cliente Dinheiro', cpf: '52998224725', email: 'dinheiro@example.com', phone: '38999990000' },
    shipping: { cep: '38610-000', street: 'Rua 1', number: '50', neighborhood: 'Centro', method: 'unai_motoboy' },
    payment: { method: 'cash', need_change: true, change_for: '200,00' },
  });

  assert.equal(order.payment_method, 'cash');
  assert.equal(order.payment_status, 'pending');
  assert.equal(order.expires_at, null);
  assert.equal(order.total_cents, 9690);
  assert.deepEqual(order.cash, { need_change: true, change_for_cents: 20000, change_cents: 10310 });
  assert.match(order.cash_line, /200,00/);

  // Não deve expirar no cron
  const expired = await expirePendingOrders(new Date(Date.now() + 10 * 24 * 60 * 60 * 1000));
  assert.equal(expired.expired_count, 0);

  // Admin & Romaneio Motoboy exibem dinheiro + troco
  const adminOrders = await listAdminOrders({});
  assert.equal(adminOrders.orders[0].payment_method, 'cash');
  assert.match(adminOrders.orders[0].cash_line, /103,10/);
  assert.equal(adminOrders.motoboy_manifest.length, 1);
  assert.match(adminOrders.motoboy_manifest[0].payment_note, /Cobrar R\$\s*96,90 em dinheiro/i);
});

test('Pagamento em dinheiro — CheckoutPage e AdminApp exibem bloco condicional de troco e WhatsApp', () => {
  const ckSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/CheckoutPage.jsx'), 'utf8');
  const adminSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/admin/AdminApp.jsx'), 'utf8');
  const mig003 = fs.readFileSync(
    path.resolve(process.cwd(), 'db/migrations/003_orders_coupons_and_shipping.sql'),
    'utf8'
  );

  assert.match(ckSrc, /value="cash"/);
  assert.match(ckSrc, /Preciso de troco/);
  assert.match(ckSrc, /draft\.cash_need_change \?/);
  assert.match(ckSrc, /Confirmar e Enviar no WhatsApp/);
  assert.match(ckSrc, /id="cash-whatsapp-btn"/);
  assert.match(adminSrc, /o\.payment_method === 'cash'/);
  assert.match(adminSrc, /formatCashLine/);
  assert.match(mig003, /'cash'/);
  assert.match(mig003, /cash_need_change/);
});
