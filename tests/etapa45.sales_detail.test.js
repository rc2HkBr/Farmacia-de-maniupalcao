import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSalesDetail } from '../server/services/adminService.js';

const NOW = Date.UTC(2026, 11, 9, 12, 0, 0);
const DAY = 24 * 60 * 60 * 1000;

const order = (over) => ({
  order_number: 'C-1',
  customer_name: 'Cliente',
  total_cents: 1000,
  payment_method: 'pix',
  payment_mode: 'online',
  payment_status: 'approved',
  order_status: 'aprovado',
  created_at: new Date(NOW).toISOString(),
  ...over,
});

test('quanto entrou soma só pedidos pagos; a receber soma os abertos', () => {
  const detail = buildSalesDetail(
    [
      order({ total_cents: 5000 }),
      order({ order_number: 'C-2', total_cents: 2000, payment_status: 'pending', order_status: 'recebido' }),
      order({ order_number: 'C-3', total_cents: 9000, payment_status: 'expired', order_status: 'cancelado' }),
    ],
    NOW
  );
  assert.equal(detail.totals.entered_cents, 5000);
  assert.equal(detail.totals.to_collect_cents, 2000);
  assert.equal(detail.totals.sold_cents, 7000);
  assert.equal(detail.totals.cancelled_cents, 9000);
  assert.equal(detail.totals.paid_count, 1);
  assert.equal(detail.totals.open_count, 1);
});

test('separa forma de pagamento e origem (site ou loja) só para pagos', () => {
  const detail = buildSalesDetail(
    [
      order({ payment_method: 'pix', total_cents: 3000 }),
      order({ order_number: 'C-2', payment_method: 'cash', payment_mode: 'in_person', total_cents: 1500 }),
      order({ order_number: 'C-3', payment_method: 'pix', payment_status: 'pending', total_cents: 700 }),
    ],
    NOW
  );
  assert.equal(detail.by_method.pix.cents, 3000);
  assert.equal(detail.by_method.cash.cents, 1500);
  assert.equal(detail.by_mode.in_person.cents, 1500);
  assert.equal(detail.by_mode.online.cents, 3000);
});

test('últimos 14 dias: pago hoje cai no último dia; pago há 20 dias fica de fora', () => {
  const detail = buildSalesDetail(
    [
      order({ total_cents: 4000 }),
      order({ order_number: 'C-2', total_cents: 9999, created_at: new Date(NOW - 20 * DAY).toISOString() }),
    ],
    NOW
  );
  assert.equal(detail.by_day.length, 14);
  assert.equal(detail.by_day.at(-1).cents, 4000);
  assert.equal(detail.by_day.reduce((s, d) => s + d.cents, 0), 4000);
});

test('lista de atendimentos vem do mais novo para o mais antigo', () => {
  const detail = buildSalesDetail(
    [
      order({ order_number: 'antigo', created_at: new Date(NOW - 2 * DAY).toISOString() }),
      order({ order_number: 'novo' }),
    ],
    NOW
  );
  assert.deepEqual(detail.recent_orders.map((o) => o.order_number), ['novo', 'antigo']);
});

test('sem pedidos, tudo zera sem erro', () => {
  const detail = buildSalesDetail([], NOW);
  assert.equal(detail.totals.sold_cents, 0);
  assert.equal(detail.recent_orders.length, 0);
});
