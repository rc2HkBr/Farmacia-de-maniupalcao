/**
 * Cadastro descritivo e fiscal de cada fórmula/produto da vitrine (chave: slug).
 * - model: nome da linha farmacêutica — ex.: "Metabolismo & Controle", "Skincare Manipulado".
 * - ncm: código NCM de 8 dígitos usado na NF-e. CONFIRMAR com o contador antes da
 *   primeira emissão em produção; a conferência no painel bloqueia NCM vazio.
 */
export const PRODUCT_CATALOG = {
  'metabolismo-ativo': { model: 'Linha Metabólica Colatto', ncm: '21069030' },
  'termogenico-verde': { model: 'Linha Metabólica Colatto', ncm: '21069030' },
  'serum-vitamina-c': { model: 'Dermocosmético Colatto', ncm: '33049990' },
  'gel-creme-hialuronico': { model: 'Dermocosmético Colatto', ncm: '33049990' },
  'shampoo-antiqueda': { model: 'Capilar Magistral Colatto', ncm: '33051000' },
  'tonico-minoxidil': { model: 'Capilar Sob Prescrição', ncm: '30049099' },
  'vitamina-d3-k2': { model: 'Vitaminas & Imunidade', ncm: '21069030' },
  'imunidade-zinco': { model: 'Vitaminas & Imunidade', ncm: '21069030' },
  'creatina-beta-alanina': { model: 'Saúde Esportiva Colatto', ncm: '21069030' },
  'pre-treino-natural': { model: 'Saúde Esportiva Colatto', ncm: '21069030' },
  'melatonina-magnesio': { model: 'Sono & Equilíbrio', ncm: '21069030' },
  'relax-passiflora': { model: 'Fitoterápicos Colatto', ncm: '21069030' },
  'floral-rescue': { model: 'Florais & Integrativos', ncm: '22089000' },
  'homeopatia-ansiedade': { model: 'Homeopatia Colatto', ncm: '30049099' },
};
