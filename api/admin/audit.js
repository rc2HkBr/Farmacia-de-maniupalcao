import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { getAdminAuditAndLogs } from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'audit')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  const data = await getAdminAuditAndLogs();
  return sendJson(res, 200, data);
}
