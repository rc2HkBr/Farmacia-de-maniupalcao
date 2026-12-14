import { canAccess, canSeeMargin } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { getAdminDashboardData } from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'dashboard')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  try {
    const data = await getAdminDashboardData();
    // Vendedor não vê margem bruta (dado de custo). Remove no servidor, não só na tela.
    if (!canSeeMargin(admin) && data?.metrics) {
      data.metrics.gross_margin_cents = null;
    }
    return sendJson(res, 200, data);
  } catch (err) {
    console.error('[api/admin/dashboard]', err);
    return sendJson(res, 500, { error: 'Erro ao carregar dashboard.' });
  }
}
