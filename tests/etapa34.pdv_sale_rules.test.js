import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSaleTotals, expectedCash } from '../server/services/pdvService.js';

const lines = [{ unit_price_cents: 9990, qty: 2 }, { unit_price_cents: 7990, qty: 1 }];

test('totais da venda vêm dos preços do banco, com desconto limitado ao subtotal', () => {
  const t = buildSaleTotals(lines, { discountCents: 1000, payment: 'pix' });
  assert.equal(t.subtotal, 9990 * 2 + 7990);
  assert.equal(t.total, t.subtotal - 1000);
  assert.equal(t.received, t.total);
  const capped = buildSaleTotals(lines, { discountCents: 999999, payment: 'pix' });
  assert.equal(capped.total, 0);
});

test('dinheiro exige valor suficiente e devolve o troco', () => {
  const t = buildSaleTotals(lines, { payment: 'dinheiro', receivedCents: 30000 });
  assert.equal(t.change, 30000 - t.total);
  assert.throws(() => buildSaleTotals(lines, { payment: 'dinheiro', receivedCents: 100 }), /menor/);
});

test('forma de pagamento e venda vazia são recusadas', () => {
  assert.throws(() => buildSaleTotals(lines, { payment: 'bitcoin' }), /inválida/);
  assert.throws(() => buildSaleTotals([], { payment: 'pix' }), /vazia/);
});

test('caixa esperado: fundo + dinheiro + suprimento - sangria', () => {
  assert.equal(expectedCash({ openingCents: 10000, cashSalesCents: 5000, supplyCents: 2000, withdrawalCents: 3000 }), 14000);
});
