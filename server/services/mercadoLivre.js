import crypto from 'node:crypto';
import { readIntegrationSecret, saveIntegrationValues } from './integrationSecrets.js';

const AUTH_URL = 'https://auth.mercadolivre.com.br/authorization';
const API_BASE = 'https://api.mercadolibre.com';
const PROVIDER = 'mercadolivre';

export function buildAuthorizationUrl({ clientId, redirectUri, state }) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
  });
  return `${AUTH_URL}?${params.toString()}`;
}

async function postToken(fetchImpl, body) {
  const res = await fetchImpl(`${API_BASE}/oauth/token`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(body).toString(),
  });
  const data = await res.json().catch(() => ({}));
  const okStatus = res.status >= 200 && res.status < 300;
  if (!okStatus || !data.access_token) {
    throw Object.assign(new Error(data.message || `Mercado Livre recusou a autorização (${res.status}).`), { status: 502 });
  }
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token || '',
    user_id: data.user_id ? String(data.user_id) : '',
    expires_at: new Date(Date.now() + Number(data.expires_in || 21600) * 1000).toISOString(),
  };
}

/** Troca o código recebido no retorno pelos tokens da conta. */
export async function exchangeAuthorizationCode({ code, clientId, clientSecret, redirectUri, fetchImpl = fetch }) {
  return postToken(fetchImpl, {
    grant_type: 'authorization_code',
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: redirectUri,
  });
}

/** Renova o access token. O refresh token é de uso único: o novo deve substituir o antigo. */
export async function refreshAccessToken({ clientId, clientSecret, refreshToken, fetchImpl = fetch }) {
  return postToken(fetchImpl, {
    grant_type: 'refresh_token',
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
  });
}

/** Cria o parâmetro state (anti-CSRF) e o guarda para conferir no retorno. */
export async function createOAuthState(admin) {
  const state = crypto.randomBytes(24).toString('hex');
  await saveIntegrationValues(PROVIDER, { oauth_state: state, oauth_state_at: new Date().toISOString() }, admin);
  return state;
}

export async function consumeOAuthState(received) {
  const expected = await readIntegrationSecret(PROVIDER, 'oauth_state');
  const at = await readIntegrationSecret(PROVIDER, 'oauth_state_at');
  if (!expected || !received) return false;
  const ageMs = Date.now() - new Date(at || 0).getTime();
  const valid = expected.length === received.length
    && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received))
    && ageMs < 10 * 60 * 1000;
  // Uso único: invalida o state depois de conferido.
  await saveIntegrationValues(PROVIDER, { oauth_state: crypto.randomBytes(8).toString('hex') }, null);
  return valid;
}

export async function storeTokens(tokens, admin) {
  return saveIntegrationValues(
    PROVIDER,
    {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      token_expires_at: tokens.expires_at,
      seller_id: tokens.user_id,
    },
    admin
  );
}

export async function getConnectionStatus() {
  const refresh = await readIntegrationSecret(PROVIDER, 'refresh_token');
  const expiresAt = await readIntegrationSecret(PROVIDER, 'token_expires_at');
  return { connected: Boolean(refresh), token_expires_at: expiresAt || '' };
}

/** Devolve um access token válido, renovando quando estiver perto de expirar. */
export async function getValidAccessToken({ clientId, clientSecret, fetchImpl = fetch, admin = null }) {
  const expiresAt = await readIntegrationSecret(PROVIDER, 'token_expires_at');
  const access = await readIntegrationSecret(PROVIDER, 'access_token');
  const refresh = await readIntegrationSecret(PROVIDER, 'refresh_token');
  if (!refresh) throw Object.assign(new Error('Conta do Mercado Livre não conectada.'), { status: 409 });

  const stillValid = access && expiresAt && new Date(expiresAt).getTime() - Date.now() > 5 * 60 * 1000;
  if (stillValid) return access;

  const fresh = await refreshAccessToken({ clientId, clientSecret, refreshToken: refresh, fetchImpl });
  await storeTokens(fresh, admin);
  return fresh.access_token;
}
