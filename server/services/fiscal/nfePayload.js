/**
 * Monta o JSON da NF-e (Focus NFe, API v2) a partir de um pedido.
 * Função pura: não faz chamadas de rede. Retorna { payload, errors }.
 *
 * Regime: Simples Nacional (CSOSN 102 = sem permissão de crédito, origem nacional).
 * Os códigos fiscais (NCM, CFOP, CSOSN, PIS/COFINS) devem ser conferidos com o contador
 * antes da primeira emissão em produção.
 */

const PAYMENT_CODES = {
  cash: '01', // dinheiro
  credit_card: '03', // cartão de crédito
  pix: '17', // pix
  boleto: '15', // boleto bancário
};

const onlyDigits = (v) => String(v || '').replace(/\D+/g, '');
const money = (cents) => (Number(cents || 0) / 100).toFixed(2);

export function validateFiscalConfig(fiscal = {}) {
  const errors = [];
  if (!fiscal.enabled) errors.push('Emissão de NF-e está desligada nas configurações.');
  if (onlyDigits(fiscal.cnpj).length !== 14) errors.push('CNPJ da empresa inválido (14 dígitos).');
  if (!String(fiscal.legal_name || '').trim()) errors.push('Razão social da empresa não informada.');
  if (fiscal.tax_regime !== 'simples_nacional') errors.push('Regime tributário suportado: Simples Nacional.');
  if (!/^[A-Z]{2}$/.test(String(fiscal.uf || ''))) errors.push('UF da empresa inválida.');
  return errors;
}

/**
 * order: { id, order_number, customer_name, customer_email, customer_phone,
 *          customer_cpf (texto puro, opcional), shipping_cep, shipping_street,
 *          shipping_number, shipping_complement, shipping_neighborhood,
 *          shipping_city, shipping_state, subtotal_cents, discount_cents,
 *          pix_discount_cents, shipping_cents, total_cents, payment_method, created_at }
 * items: [{ sku, product_name, color_name, size, quantity, unit_price_cents, ncm }]
 */
export function buildNfePayload({ order, items = [], fiscal = {} }) {
  const errors = validateFiscalConfig(fiscal);
  if (!order) return { payload: null, errors: [...errors, 'Pedido não encontrado.'] };

  if (!items.length) errors.push('Pedido sem itens.');
  items.forEach((item, idx) => {
    const n = idx + 1;
    if (onlyDigits(item.ncm).length !== 8) {
      errors.push(`Item ${n} (${item.sku}): NCM precisa ter 8 dígitos. Cadastre o NCM do produto.`);
    }
    if (!(Number(item.quantity) > 0)) errors.push(`Item ${n} (${item.sku}): quantidade inválida.`);
  });

  const destinationCep = onlyDigits(order.shipping_cep);
  if (destinationCep.length !== 8) errors.push('CEP de entrega inválido.');
  if (!order.shipping_street || !order.shipping_number || !order.shipping_neighborhood || !order.shipping_city) {
    errors.push('Endereço de entrega incompleto (rua, número, bairro e cidade).');
  }
  if (!/^[A-Z]{2}$/.test(String(order.shipping_state || ''))) errors.push('UF de entrega inválida.');

  if (errors.length) return { payload: null, errors };

  const interstate = String(order.shipping_state) !== String(fiscal.uf);
  const cfop = interstate ? '6102' : '5102';
  const cpf = onlyDigits(order.customer_cpf);

  const destinatario = {
    nome_destinatario: order.customer_name,
    ...(cpf.length === 11 ? { cpf_destinatario: cpf } : {}),
    email_destinatario: order.customer_email,
    cep_destinatario: destinationCep,
    logradouro_destinatario: order.shipping_street,
    numero_destinatario: String(order.shipping_number),
    complemento_destinatario: order.shipping_complement || '',
    bairro_destinatario: order.shipping_neighborhood,
    municipio_destinatario: order.shipping_city,
    uf_destinatario: order.shipping_state,
    indicador_inscricao_estadual_destinatario: '9', // não contribuinte
  };

  const itens = items.map((item, idx) => {
    const qty = Number(item.quantity);
    const unit = money(item.unit_price_cents);
    return {
      numero_item: String(idx + 1),
      codigo_produto: String(item.sku),
      descricao: `${item.product_name} ${item.color_name} ${item.size}`.trim(),
      codigo_ncm: onlyDigits(item.ncm),
      cfop,
      unidade_comercial: 'UN',
      quantidade_comercial: String(qty),
      valor_unitario_comercial: unit,
      valor_bruto: money(Number(item.unit_price_cents) * qty),
      unidade_tributavel: 'UN',
      quantidade_tributavel: String(qty),
      valor_unitario_tributavel: unit,
      icms_origem: '0',
      icms_situacao_tributaria: '102', // Simples Nacional: tributação pelo Simples
      pis_situacao_tributaria: '07', // operação isenta de PIS (Simples)
      cofins_situacao_tributaria: '07', // operação isenta de COFINS (Simples)
    };
  });

  const paymentCode = PAYMENT_CODES[order.payment_method];
  if (!paymentCode) errors.push(`Forma de pagamento sem código fiscal: ${order.payment_method}.`);

  const valorProdutos = items.reduce((s, i) => s + Number(i.unit_price_cents) * Number(i.quantity), 0);
  const desconto = Number(order.discount_cents || 0) + Number(order.pix_discount_cents || 0);
  const totalCents = Number(order.total_cents || 0);

  // Os totais precisam fechar: produtos - descontos + frete = total cobrado.
  const esperado = valorProdutos - desconto + Number(order.shipping_cents || 0);
  if (esperado !== totalCents) {
    errors.push(`Totais do pedido não fecham (esperado ${money(esperado)}, cobrado ${money(totalCents)}). Revisar antes de emitir.`);
  }

  if (errors.length) return { payload: null, errors };

  const payload = {
    natureza_operacao: 'Venda de mercadoria',
    data_emissao: new Date().toISOString(),
    tipo_documento: '1', // saída
    finalidade_emissao: '1', // normal
    presenca_comprador: '2', // operação não presencial, pela internet
    local_destino: interstate ? '2' : '1',
    modalidade_frete: order.shipping_cents > 0 ? '1' : '9', // 1: destinatário paga / 9: sem frete
    forma_pagamento: '0', // à vista
    formas_pagamento: [{ forma_pagamento: paymentCode, valor_pagamento: money(totalCents) }],
    serie: String(fiscal.nfe_series || 1),
    ...destinatario,
    itens,
    valor_produtos: money(valorProdutos),
    valor_frete: money(order.shipping_cents),
    valor_desconto: money(desconto),
    valor_total: money(totalCents),
  };

  return { payload, errors: [] };
}

export { PAYMENT_CODES };
