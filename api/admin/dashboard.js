import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { getAdminDashboardData, listCatalogSales } from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed, getQuery } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });

  try {
    if (getQuery(req).view === 'abc') return sendJson(res, 200, { sales: await listCatalogSales() });
    const data = await getAdminDashboardData();
    return sendJson(res, 200, data);
  } catch (err) {
    console.error('[api/admin/dashboard]', err);
    return sendJson(res, 500, { error: 'Erro ao carregar dashboard.' });
  }
}
