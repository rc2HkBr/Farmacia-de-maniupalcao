/**
 * Converte um produto do catálogo (clients/<slug>/seed.js) na config da
 * embalagem 3D: o tipo sai da forma farmacêutica e as cores da categoria.
 * Usado para renderizar as fotos dos produtos (renderStill).
 */

// cores do rótulo por categoria (paleta Vivi: creme, verde profundo e acentos)
const CATEGORY_ACCENT = {
  1: '#E87363', // Emagrecimento & Metabolismo — coral
  2: '#C77D8E', // Beleza & Skincare — rosé
  3: '#2F6B52', // Saúde Capilar — verde
  4: '#D9973B', // Imunidade & Vitaminas — âmbar
  5: '#E0763A', // Saúde Esportiva — laranja
  6: '#7C6FB0', // Sono & Bem-estar — lavanda
  7: '#5E8C61', // Florais & Homeopatia — folha
  8: '#E87363', // Protocolos
  9: '#E87363', // Suplementos
  10: '#2F6B52', // Melhor idade
  11: '#2F6B52', // Manipulação & Fórmulas
};

function kindFor(product) {
  const form = `${product.pharmaceutical_form || ''} ${product.name || ''}`.toLowerCase();
  if (/c[aá]psula/.test(form)) return 'capsules';
  if (/sach[eê]/.test(form)) return 'box';
  if (/gel|creme|pomada/.test(form)) return 'cream';
  if (/shampoo|condicionador/.test(form)) return 'bottle';
  if (/solu[cç][aã]o capilar|t[oô]nico|spray/.test(form)) return 'spray';
  if (/s[eé]rum|solu[cç][aã]o oral|gotas|floral|homeopat/.test(form)) return 'dropper';
  if (/p[oó]/.test(form)) return 'tub';
  return 'capsules';
}

function firstSize(product) {
  return product.variants?.[0]?.size || '';
}

export function packagingForProduct(product, overrides = {}) {
  const accent = CATEGORY_ACCENT[product.category_id] || '#E87363';
  const kind = kindFor(product);
  const label = { bg: '#fbf8f1', ink: '#1f3a2e', accent, muted: 'rgba(31,58,46,0.62)' };
  const base = {
    slug: product.slug,
    name: product.name,
    labelName: product.name,
    subtitle: product.pharmaceutical_form || '',
    size: firstSize(product),
    claims: (product.benefits || []).slice(0, 3).map((b) => (String(b).length > 26 ? `${String(b).slice(0, 25)}…` : String(b))),
    composition: product.active_ingredients || product.fabric_composition || '',
    usage: product.posology || 'Conforme orientação farmacêutica.',
    label,
  };
  const byKind = {
    capsules: { kind: 'capsules', body: '#f8f7f3', cap: '#9fd8c7', scatter: accent },
    tub: { kind: 'tub', body: '#f8f7f3', cap: '#f8f7f3' },
    box: { kind: 'box' },
    cream: { kind: 'cream', body: '#fbfaf7', cap: '#9fd8c7', fill: /gel/i.test(product.pharmaceutical_form || '') ? 'gel' : 'cream', fillColor: undefined },
    bottle: { kind: 'bottle', body: '#f4efe6', cap: '#2F6B52' },
    spray: { kind: 'bottle', closure: 'spray', glass: '#b8742a', cap: '#f4f4f2' },
    dropper:
      product.category_id === 7
        ? { kind: 'dropper', glass: '#b0701f', glassDepth: 1.8, liquid: '#c98a2b', collar: '#1f3a2e', bulb: '#1c1c1c' }
        : { kind: 'dropper', glass: '#c98a3a', glassDepth: 2.2, liquid: '#f0b347', collar: '#d8b56a', collarMetal: true, bulb: '#f2f2ef' },
  };
  return { ...base, ...byKind[kind], ...overrides };
}

/** Tom claro da cor da categoria, para o fundo do visualizador 3D. */
export function tintFor(hex, amount = 0.72, base = '#f7f1e8') {
  const parse = (h) => {
    const v = h.replace('#', '');
    return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
  };
  const a = parse(hex);
  const b = parse(base);
  const mix = a.map((c, i) => Math.round(c * (1 - amount) + b[i] * amount));
  return `#${mix.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
