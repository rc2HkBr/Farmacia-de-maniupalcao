import test from 'node:test';
import assert from 'node:assert/strict';

import { resetLocalStore } from '../server/db/client.js';
import { saveIntegrationValues, getIntegrationStatus } from '../server/services/integrationSecrets.js';
import { getMelhorEnvioToken, testMelhorEnvioConnection } from '../server/services/melhorEnvio.js';
import { calculateShippingQuote } from '../server/services/shipping.js';

process.env.DISABLE_EXTERNAL_VIACEP = 'true';

const ITEMS = [{ id: 1, name: 'Teste', price_cents: 9000, quantity: 1, weight_grams: 300, stock_mode: 'pronta_entrega_unai' }];

function mockFetch(handler) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  return () => { globalThis.fetch = original; };
}

test('token do Melhor Envio é guardado no painel e aparece só com os últimos dígitos', async () => {
  resetLocalStore();
  await saveIntegrationValues('melhorenvio', { token: 'segredo-teste-1234' }, null);
  const [field] = await getIntegrationStatus('melhorenvio');
  assert.equal(field.key, 'token');
  assert.equal(field.configured, true);
  assert.equal(field.last4, '1234');
  assert.equal(await getMelhorEnvioToken(), 'segredo-teste-1234');
});

test('teste de conexão chama /me com o token salvo', async () => {
  resetLocalStore();
  await saveIntegrationValues('melhorenvio', { token: 'tok-abc-9999' }, null);
  let seenAuth = '';
  const restore = mockFetch(async (url, opts) => {
    seenAuth = opts.headers.Authorization;
    assert.equal(url, 'https://melhorenvio.com.br/api/v2/me');
    return new Response(JSON.stringify({ firstname: 'Farmácia', lastname: 'Colatto', email: 'x@y.z' }), { status: 200 });
  });
  try {
    const res = await testMelhorEnvioConnection();
    assert.equal(res.ok, true);
    assert.equal(res.nickname, 'Farmácia Colatto');
    assert.equal(seenAuth, 'Bearer tok-abc-9999');
  } finally {
    restore();
  }
});

test('frete usa a cotação do Melhor Envio quando há token', async () => {
  resetLocalStore();
  await saveIntegrationValues('melhorenvio', { token: 'tok-frete-5555' }, null);
  const restore = mockFetch(async (url) => {
    assert.match(url, /melhorenvio\.com\.br\/api\/v2\/me\/shipment\/calculate$/);
    return new Response(JSON.stringify([
      { id: 1, name: 'PAC', price: '31.20', delivery_time: 5 },
      { id: 2, name: 'SEDEX', price: '52.90', delivery_range: { min: 1, max: 2 } },
      { id: 17, name: 'Mini Envios', price: '18.40', delivery_time: 6 },
      { id: 3, name: 'Jadlog', error: 'indisponível' },
    ]), { status: 200 });
  });
  try {
    const quote = await calculateShippingQuote({ cep: '30110-000', items: ITEMS });
    const correios = (quote.options || []).filter((o) => o.carrier === 'Correios');
    assert.ok(correios.length >= 3, 'esperava PAC, SEDEX e Mini Envios do Melhor Envio');
    assert.ok(correios.every((o) => o.source === 'melhor_envio'));
    assert.ok(correios.some((o) => o.code === 'correios_sedex' && o.price_cents === 5290));
  } finally {
    restore();
  }
});
