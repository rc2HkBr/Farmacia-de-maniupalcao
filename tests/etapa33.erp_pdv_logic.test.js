import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findProduct, addItem, cartTotals, cashChange, priceFromMargin, marginFromPrice, abcCurve, cashDifference,
} from '../src/admin/erp/erpLogic.js';

const catalog = [
  { sku: 'CS-CAM-P', ean: '7891234560011', name: 'Camiseta Essential P', price_cents: 9990, cost_cents: 5400, stock: 3 },
  { sku: 'CS-BON-U', ean: '7891234560028', name: 'Boné Six Panel', price_cents: 7990, cost_cents: 3000, stock: 10 },
];

test('busca por EAN, SKU e nome', () => {
  assert.equal(findProduct(catalog, '7891234560028').sku, 'CS-BON-U');
  assert.equal(findProduct(catalog, 'cs-cam-p').sku, 'CS-CAM-P');
  assert.equal(findProduct(catalog, 'essential').sku, 'CS-CAM-P');
  assert.equal(findProduct(catalog, 'nada-aqui'), null);
});

test('não deixa vender além do estoque e soma itens iguais', () => {
  let cart = addItem([], catalog[0], 2);
  cart = addItem(cart, catalog[0], 1);
  assert.equal(cart[0].qty, 3);
  assert.throws(() => addItem(cart, catalog[0], 1), /Estoque insuficiente/);
});

test('totais, desconto e lucro estimado em centavos', () => {
  const cart = addItem(addItem([], catalog[0], 2), catalog[1], 1);
  const t = cartTotals(cart, 1000);
  assert.equal(t.subtotal, 9990 * 2 + 7990);
  assert.equal(t.total, t.subtotal - 1000);
  assert.equal(t.estimated_profit, t.total - (5400 * 2 + 3000));
});

test('troco e recebimento insuficiente', () => {
  assert.equal(cashChange(10000, 12000), 2000);
  assert.throws(() => cashChange(10000, 9000), /menor/);
});

test('margem: preço pelo custo e custo pela margem batem', () => {
  const price = priceFromMargin(5400, 40);
  assert.equal(price, 9000);
  assert.ok(Math.abs(marginFromPrice(5400, price) - 40) < 0.01);
  assert.throws(() => priceFromMargin(100, 100), /inválidos/);
});

test('curva ABC: A até 80%, B até 95%, C o restante', () => {
  const items = [
    { sku: 'a', revenue_cents: 8000 },
    { sku: 'b', revenue_cents: 1500 },
    { sku: 'c', revenue_cents: 500 },
  ];
  const curve = abcCurve(items);
  assert.deepEqual(curve.map((i) => i.class), ['A', 'B', 'C']);
  assert.equal(curve[2].cumulative, 1);
});

test('quebra de caixa: negativo quando falta dinheiro', () => {
  assert.equal(cashDifference(50000, 49800), -200);
  assert.equal(cashDifference(50000, 50000), 0);
});
