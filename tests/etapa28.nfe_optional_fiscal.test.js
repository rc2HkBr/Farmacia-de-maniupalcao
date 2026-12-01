import test from 'node:test';
import assert from 'node:assert/strict';

import { buildNfePayload, validateFiscalConfig } from '../server/services/fiscal/nfePayload.js';
import { emitNfe, consultNfe, cancelNfe, normalizeFocusResponse } from '../server/services/fiscal/focusNfe.js';

const fiscal = {
  enabled: true,
  environment: 'homologacao',
  tax_regime: 'simples_nacional',
  cnpj: '12.345.678/0001-90',
  legal_name: 'clothStore Comércio de Vestuário Ltda',
  uf: 'MG',
  nfe_series: 1,
};

const order = {
  id: 7,
  order_number: 'CS-7',
  customer_name: 'Maria Silva',
  customer_email: 'maria@example.com',
  customer_cpf: '123.456.789-09',
  shipping_cep: '38610-000',
  shipping_street: 'Rua Major Gote',
  shipping_number: '100',
  shipping_complement: '',
  shipping_neighborhood: 'Centro',
  shipping_city: 'Unaí',
  shipping_state: 'MG',
  subtotal_cents: 20000,
  discount_cents: 0,
  pix_discount_cents: 1000,
  shipping_cents: 1500,
  total_cents: 20500,
  payment_method: 'pix',
};

const items = [
  { sku: 'CS-CAM-BOX-TER-P', product_name: 'Camiseta Boxy', color_name: 'Terracota', size: 'P', quantity: 2, unit_price_cents: 10000, ncm: '61091000' },
];

test('configuração fiscal desligada ou incompleta bloqueia a emissão', () => {
  assert.ok(validateFiscalConfig({ ...fiscal, enabled: false }).some((e) => /desligada/.test(e)));
  assert.ok(validateFiscalConfig({ ...fiscal, cnpj: '123' }).some((e) => /CNPJ/.test(e)));
  const { payload, errors } = buildNfePayload({ order, items, fiscal: { ...fiscal, enabled: false } });
  assert.equal(payload, null);
  assert.ok(errors.length > 0);
});

test('monta payload do Simples Nacional com CFOP de venda dentro do estado', () => {
  const { payload, errors } = buildNfePayload({ order, items, fiscal });
  assert.deepEqual(errors, []);
  assert.equal(payload.itens[0].cfop, '5102');
  assert.equal(payload.itens[0].icms_situacao_tributaria, '102');
  assert.equal(payload.itens[0].codigo_ncm, '61091000');
  assert.equal(payload.cpf_destinatario, '12345678909');
  assert.equal(payload.formas_pagamento[0].forma_pagamento, '17'); // pix
  assert.equal(payload.valor_produtos, '200.00');
  assert.equal(payload.valor_desconto, '10.00');
  assert.equal(payload.valor_frete, '15.00');
  assert.equal(payload.valor_total, '205.00');
  assert.equal(payload.modalidade_frete, '1');
});

test('venda para outro estado usa CFOP 6102 e local de destino 2', () => {
  const other = { ...order, shipping_state: 'SP', shipping_city: 'São Paulo' };
  const { payload } = buildNfePayload({ order: other, items, fiscal });
  assert.equal(payload.itens[0].cfop, '6102');
  assert.equal(payload.local_destino, '2');
});

test('bloqueia item sem NCM e totais que não fecham', () => {
  const noNcm = buildNfePayload({ order, items: [{ ...items[0], ncm: '' }], fiscal });
  assert.ok(noNcm.errors.some((e) => /NCM/.test(e)));

  const broken = buildNfePayload({ order: { ...order, total_cents: 99999 }, items, fiscal });
  assert.ok(broken.errors.some((e) => /não fecham/.test(e)));
});

test('cliente da Focus usa Basic auth com o token e normaliza caminhos', async () => {
  const calls = [];
  const fakeFetch = async (url, opts) => {
    calls.push({ url, opts });
    return {
      status: 200,
      json: async () => ({
        status: 'autorizado',
        numero: '15',
        chave_nfe: '31...',
        caminho_xml_nota_fiscal: '/arquivos/abc.xml',
        caminho_danfe: '/arquivos/abc.pdf',
      }),
    };
  };
  const result = await emitNfe({ ref: 'clothstore-order-7', payload: { a: 1 }, environment: 'homologacao', token: 'TOKEN123', fetchImpl: fakeFetch });
  assert.equal(calls[0].url, 'https://homologacao.focusnfe.com.br/v2/nfe?ref=clothstore-order-7');
  assert.equal(calls[0].opts.method, 'POST');
  assert.equal(calls[0].opts.headers.Authorization, `Basic ${Buffer.from('TOKEN123:').toString('base64')}`);
  assert.equal(result.status, 'autorizado');
  assert.equal(result.xml_url, 'https://homologacao.focusnfe.com.br/arquivos/abc.xml');
});

test('cancelamento exige justificativa de 15+ caracteres e usa DELETE', async () => {
  await assert.rejects(() => cancelNfe({ ref: 'x', justificativa: 'curto', environment: 'producao', token: 't' }), /15 caracteres/);
  let method = '';
  await cancelNfe({
    ref: 'x',
    justificativa: 'Pedido cancelado pelo cliente antes do envio',
    environment: 'producao',
    token: 't',
    fetchImpl: async (u, o) => {
      method = o.method;
      return { status: 200, json: async () => ({ status: 'cancelado' }) };
    },
  });
  assert.equal(method, 'DELETE');
});

test('consulta retorna status do provedor', async () => {
  const r = await consultNfe({ ref: 'r', environment: 'homologacao', token: 't', fetchImpl: async () => ({ status: 200, json: async () => ({ status: 'erro_autorizacao', mensagem_sefaz: 'Rejeição 539' }) }) });
  assert.equal(r.status, 'erro_autorizacao');
  assert.equal(r.mensagem, 'Rejeição 539');
  assert.equal(normalizeFocusResponse('producao', {}).xml_url, '');
});
