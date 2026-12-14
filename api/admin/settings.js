import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { getAdminSettingsAndMarketing, updateAdminSettingsAction } from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'settings')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  if (req.method === 'GET') {
    const data = await getAdminSettingsAndMarketing();
    return sendJson(res, 200, data);
  }

  if (req.method === 'POST' || req.method === 'PATCH') {
    try {
      const body = readJsonBody(req);
      const updated = await updateAdminSettingsAction(body, admin);
      return sendJson(res, 200, { ok: true, ...updated });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
}
