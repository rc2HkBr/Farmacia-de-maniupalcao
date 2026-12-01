/**
 * Regras de negócio do PDV e da retaguarda (puras, sem rede nem banco).
 * Valores monetários sempre em centavos (inteiros).
 */

export const PAYMENT_METHODS = [
  { id: 'dinheiro', label: 'Dinheiro' },
  { id: 'credito', label: 'Cartão de crédito' },
  { id: 'debito', label: 'Cartão de débito' },
  { id: 'pix', label: 'PIX' },
  { id: 'fiado', label: 'Fiado / crediário' },
];

/** Procura por código de barras (EAN), código interno (SKU) ou nome. */
export function findProduct(catalog, query) {
  const term = String(query || '').trim();
  if (!term) return null;
  const digits = term.replace(/\D/g, '');
  const upper = term.toUpperCase();
  const byCode = catalog.find((p) => p.ean === term || (digits && p.ean === digits) || p.sku === upper);
  if (byCode) return byCode;
  const lower = term.toLowerCase();
  return catalog.find((p) => p.name.toLowerCase().includes(lower)) || null;
}

/** Adiciona (ou soma) um item na venda. Não deixa passar do estoque. */
export function addItem(cart, product, qty = 1) {
  const existing = cart.find((i) => i.sku === product.sku);
  const current = existing ? existing.qty : 0;
  if (current + qty > product.stock) {
    throw new Error(`Estoque insuficiente de ${product.name} (disponível: ${product.stock}).`);
  }
  if (existing) {
    return cart.map((i) => (i.sku === product.sku ? { ...i, qty: i.qty + qty } : i));
  }
  return [...cart, { sku: product.sku, name: product.name, unit_cents: product.price_cents, cost_cents: product.cost_cents, qty }];
}

export function cartTotals(cart, discountCents = 0) {
  const subtotal = cart.reduce((sum, i) => sum + i.unit_cents * i.qty, 0);
  const cost = cart.reduce((sum, i) => sum + i.cost_cents * i.qty, 0);
  const discount = Math.min(Math.max(0, Math.round(discountCents)), subtotal);
  const total = subtotal - discount;
  return { subtotal, discount, total, estimated_profit: total - cost };
}

/** Troco em dinheiro. Lança erro se o valor recebido não cobre a venda. */
export function cashChange(totalCents, receivedCents) {
  if (receivedCents < totalCents) {
    throw new Error('Valor recebido menor que o total da venda.');
  }
  return receivedCents - totalCents;
}

/** Preço de venda a partir do custo e da margem desejada (%). */
export function priceFromMargin(costCents, marginPct) {
  if (costCents < 0 || marginPct < 0 || marginPct >= 100) {
    throw new Error('Custo e margem inválidos (margem entre 0 e 99,9%).');
  }
  return Math.round(costCents / (1 - marginPct / 100));
}

/** Margem real (%) de um preço de venda sobre o custo. */
export function marginFromPrice(costCents, priceCents) {
  if (priceCents <= 0) throw new Error('Preço de venda precisa ser maior que zero.');
  return ((priceCents - costCents) / priceCents) * 100;
}

/**
 * Curva ABC pelo faturamento: A = até 80% acumulado, B = até 95%, C = o resto.
 * items: [{ sku, name, revenue_cents }]
 */
export function abcCurve(items) {
  const sorted = [...items].filter((i) => i.revenue_cents > 0).sort((a, b) => b.revenue_cents - a.revenue_cents);
  const total = sorted.reduce((s, i) => s + i.revenue_cents, 0);
  let acc = 0;
  return sorted.map((item) => {
    const before = total ? acc / total : 0;
    acc += item.revenue_cents;
    const cumulative = total ? acc / total : 0;
    let klass = 'C';
    if (before < 0.8) klass = 'A';
    else if (before < 0.95) klass = 'B';
    return { ...item, share: total ? item.revenue_cents / total : 0, cumulative, class: klass };
  });
}

/** Quebra de caixa: valor contado menos o esperado (negativo = faltou). */
export function cashDifference(expectedCents, countedCents) {
  return countedCents - expectedCents;
}
