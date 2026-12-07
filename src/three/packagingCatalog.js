// Catálogo das embalagens 3D da Colatto: qual embalagem e qual rótulo cada
// produto usa. Sem three.js, para a página de produto saber se há modelo 3D
// sem carregar a biblioteca. A montagem fica em ./colattoPackaging.js.
export const ACCENT = {
  emagrecimento: '#c8742c',
  dermocosmeticos: '#c27b86',
  capilar: '#4f6d8f',
  imunidade: '#d69a1f',
  esportiva: '#2f6f9f',
  sono: '#5b5f94',
  florais: '#5e8f4e',
};

export const PRODUCTS = {
  'metabolismo-ativo': { pack: 'jar', name: 'Metabolismo Ativo', form: 'Cápsulas vegetais', size: '60 cápsulas', cat: 'emagrecimento' },
  'termogenico-verde': { pack: 'jar', name: 'Termogênico Verde', form: 'Cápsulas vegetais', size: '60 cápsulas', cat: 'emagrecimento' },
  'vitamina-d3-k2': { pack: 'jar', name: 'Vitamina D3 + K2', form: 'Cápsulas vegetais', size: '60 cápsulas', cat: 'imunidade' },
  'imunidade-zinco': { pack: 'jar', name: 'Imunidade Zinco + C', form: 'Cápsulas vegetais', size: '60 cápsulas', cat: 'imunidade' },
  'melatonina-magnesio': { pack: 'jar', name: 'Melatonina + Magnésio', form: 'Cápsulas vegetais', size: '60 cápsulas', cat: 'sono' },
  'relax-passiflora': { pack: 'jar', name: 'Relax Passiflora', form: 'Cápsulas vegetais', size: '60 cápsulas', cat: 'sono' },
  'floral-rescue': { pack: 'dropper', name: 'Floral Rescue', form: 'Solução oral', size: '30 ml', cat: 'florais' },
  'homeopatia-ansiedade': { pack: 'dropper', name: 'Homeopatia Calma', form: 'Solução oral', size: '30 ml', cat: 'florais' },
  'serum-vitamina-c': { pack: 'serum', name: 'Sérum Vitamina C 15%', form: 'Sérum facial', size: '30 ml', cat: 'dermocosmeticos' },
  'tonico-minoxidil': { pack: 'spray', name: 'Tônico Capilar Minoxidil 5%', form: 'Solução capilar', size: '60 ml', cat: 'capilar', rx: true },
  'shampoo-antiqueda': { pack: 'shampoo', name: 'Shampoo Antiqueda', form: 'Shampoo', size: '200 ml', cat: 'capilar' },
  'gel-creme-hialuronico': { pack: 'cream', name: 'Gel-Creme Hialurônico', form: 'Gel-creme facial', size: '50 g', cat: 'dermocosmeticos' },
  'creatina-beta-alanina': { pack: 'box', name: 'Creatina + Beta-Alanina', form: 'Sachês', size: '30 sachês', cat: 'esportiva' },
  'pre-treino-natural': { pack: 'box', name: 'Pré-Treino Natural', form: 'Sachês', size: '30 sachês', cat: 'esportiva' },
};

export function hasPackaging(slug) {
  return Object.prototype.hasOwnProperty.call(PRODUCTS, slug);
}
