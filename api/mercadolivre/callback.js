import { readIntegrationSecret } from '../../server/services/integrationSecrets.js';
import {
  consumeOAuthState,
  exchangeAuthorizationCode,
  storeTokens,
} from '../../server/services/mercadoLivre.js';
import { sendJson, getQuery } from '../../server/utils/http.js';

// Retorno do Mercado Livre após o vendedor autorizar. Precisa estar cadastrado como
// URL de redirecionamento no aplicativo do Mercado Livre.
export default async function handler(req, res) {
  const q = getQuery(req);
  if (q.error) return sendJson(res, 400, { ok: false, error: `Autorização negada: ${q.error}` });
  if (!q.code || !q.state) return sendJson(res, 400, { ok: false, error: 'Retorno inválido do Mercado Livre.' });

  if (!(await consumeOAuthState(String(q.state)))) {
    return sendJson(res, 400, { ok: false, error: 'Autorização expirada ou inválida. Clique em Conectar de novo no painel.' });
  }

  try {
    const clientId = await readIntegrationSecret('mercadolivre', 'app_id');
    const clientSecret = await readIntegrationSecret('mercadolivre', 'client_secret');
    const redirectUri = await readIntegrationSecret('mercadolivre', 'redirect_uri');
    const tokens = await exchangeAuthorizationCode({ code: String(q.code), clientId, clientSecret, redirectUri });
    await storeTokens(tokens, null);
    res.setHeader('Location', '/admin#integrations');
    res.statusCode = 302;
    return res.end();
  } catch (err) {
    return sendJson(res, err.status || 502, { ok: false, error: err.message });
  }
}
