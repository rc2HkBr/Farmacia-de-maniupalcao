// As três áreas da Farmácia Colatto, mostradas no cabeçalho e escolhidas no cadastro do produto.
// Produtos naturais entram no catálogo dentro dessas áreas, sem área própria.
export const STORE_AREAS = [
  { id: 'farmacia', label: 'Farmácia' },
  { id: 'manipulacao', label: 'Manipulação' },
  { id: 'homeopatia', label: 'Homeopatia' },
];

export function storeAreaLabel(id) {
  return STORE_AREAS.find((a) => a.id === id)?.label || '';
}

export function storeAreaHref(id) {
  return `/catalogo?area=${id}`;
}

// Mesma regra do servidor: sem área escolhida, deduz pelo tipo do produto.
export function resolveStoreArea(product = {}) {
  if (STORE_AREAS.some((a) => a.id === product.store_area)) return product.store_area;
  const kind = product.product_kind || 'formula';
  if (kind === 'homeopatia' || kind === 'floral') return 'homeopatia';
  if (kind === 'formula' || kind === 'dermocosmetico') return 'manipulacao';
  return 'farmacia';
}
