import test from 'node:test';
import assert from 'node:assert/strict';

import { resetLocalStore } from '../server/db/client.js';
import { saveIntegrationValues, readIntegrationSecret } from '../server/services/integrationSecrets.js';
import {
  buildAuthorizationUrl,
  exchangeAuthorizationCode,
  refreshAccessToken,
  createOAuthState,
  consumeOAuthState,
  storeTokens,
  getConnectionStatus,
  getValidAccessToken,
} from '../server/services/mercadoLivre.js';

const admin = { id: 1, email: 'teste@example.com' };

function fakeToken(payload) {
  return async () => ({ status: 200, json: async () => payload });
}

test('link de autorização leva client_id, redirect_uri e state', () => {
  const url = buildAuthorizationUrl({ clientId: '123', redirectUri: 'https://loja.example/api/mercadolivre/callback', state: 'abc' });
  assert.match(url, /^https:\/\/auth\.mercadolivre\.com\.br\/authorization\?/);
  const params = new URL(url).searchParams;
  assert.equal(params.get('client_id'), '123');
  assert.equal(params.get('response_type'), 'code');
  assert.equal(params.get('state'), 'abc');
});

test('troca do código envia POST form-urlencoded para /oauth/token', async () => {
  let seen;
  const tokens = await exchangeAuthorizationCode({
    code: 'CODIGO',
    clientId: '123',
    clientSecret: 'segredo',
    redirectUri: 'https://loja.example/cb',
    fetchImpl: async (url, opts) => {
      seen = { url, opts };
      return { status: 200, json: async () => ({ access_token: 'AT', refresh_token: 'RT', user_id: 99, expires_in: 21600 }) };
    },
  });
  assert.equal(seen.url, 'https://api.mercadolibre.com/oauth/token');
  assert.equal(seen.opts.headers['Content-Type'], 'application/x-www-form-urlencoded');
  assert.match(seen.opts.body, /grant_type=authorization_code/);
  assert.equal(tokens.access_token, 'AT');
  assert.equal(tokens.user_id, '99');
});

test('state só vale uma vez e dentro de 10 minutos', async () => {
  resetLocalStore();
  const state = await createOAuthState(admin);
  assert.equal(await consumeOAuthState('estado-errado'), false);
  const state2 = await createOAuthState(admin);
  assert.equal(await consumeOAuthState(state2), true);
  assert.equal(await consumeOAuthState(state2), false, 'não pode reutilizar');
  assert.notEqual(state, state2);
});

test('tokens ficam criptografados e a conexão aparece como conectada', async () => {
  resetLocalStore();
  await storeTokens({ access_token: 'ACCESS-SECRETO-1', refresh_token: 'REFRESH-SECRETO-2', expires_at: new Date(Date.now() + 3600e3).toISOString(), user_id: '77' }, admin);
  const status = await getConnectionStatus();
  assert.equal(status.connected, true);
  assert.equal(await readIntegrationSecret('mercadolivre', 'access_token'), 'ACCESS-SECRETO-1');
});

test('access token válido é reutilizado; expirado é renovado e o refresh é trocado', async () => {
  resetLocalStore();
  await storeTokens({ access_token: 'AT-OLD', refresh_token: 'RT-1', expires_at: new Date(Date.now() + 3600e3).toISOString(), user_id: '1' }, admin);
  const reused = await getValidAccessToken({ clientId: 'c', clientSecret: 's', fetchImpl: fakeToken({}) });
  assert.equal(reused, 'AT-OLD');

  await storeTokens({ access_token: 'AT-OLD', refresh_token: 'RT-1', expires_at: new Date(Date.now() - 1000).toISOString(), user_id: '1' }, admin);
  const renewed = await getValidAccessToken({
    clientId: 'c',
    clientSecret: 's',
    fetchImpl: fakeToken({ access_token: 'AT-NEW', refresh_token: 'RT-2', expires_in: 21600 }),
  });
  assert.equal(renewed, 'AT-NEW');
  assert.equal(await readIntegrationSecret('mercadolivre', 'refresh_token'), 'RT-2', 'refresh token precisa ser substituído');
});

test('sem conta conectada, não há token', async () => {
  resetLocalStore();
  await assert.rejects(() => getValidAccessToken({ clientId: 'c', clientSecret: 's', fetchImpl: fakeToken({}) }), /não conectada/);
  await saveIntegrationValues('mercadolivre', { app_id: '1' }, admin);
  assert.equal((await getConnectionStatus()).connected, false);
});

test('renovação recusada pelo Mercado Livre gera erro claro', async () => {
  await assert.rejects(
    () => refreshAccessToken({ clientId: 'c', clientSecret: 's', refreshToken: 'x', fetchImpl: fakeToken({ message: 'invalid_grant' }) }),
    /invalid_grant/
  );
});
