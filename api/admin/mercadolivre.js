import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { readIntegrationSecret } from '../../server/services/integrationSecrets.js';
import { buildAuthorizationUrl, createOAuthState, getConnectionStatus } from '../../server/services/mercadoLivre.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';

// Conexão com a conta do Mercado Livre (painel admin).
export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'integrations')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  try {
    if (req.method === 'GET') {
      return sendJson(res, 200, await getConnectionStatus());
    }
    if (req.method === 'POST') {
      const body = readJsonBody(req);
      if (body.action !== 'connect_url') return sendJson(res, 400, { error: 'Ação desconhecida.' });
      const clientId = await readIntegrationSecret('mercadolivre', 'app_id');
      const redirectUri = await readIntegrationSecret('mercadolivre', 'redirect_uri');
      if (!clientId || !redirectUri) {
        return sendJson(res, 400, { error: 'Salve o App ID e a URL de redirecionamento antes de conectar.' });
      }
      const state = await createOAuthState(admin);
      return sendJson(res, 200, { url: buildAuthorizationUrl({ clientId, redirectUri, state }) });
    }
    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    return sendJson(res, err.status || 400, { ok: false, error: err.message });
  }
}
