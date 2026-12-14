import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { deleteDutyShift, listDutyShifts, saveDutyShift } from '../../server/services/dutyShifts.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

/**
 * Escala de plantão (admin).
 *   GET                      → { shifts: [...] }  (de hoje em diante)
 *   POST { duty_date, starts_at, ends_at, note } → cria/atualiza o dia
 *   DELETE ?id=123           → remove
 */
export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'duty')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  try {
    if (req.method === 'GET') {
      return sendJson(res, 200, { shifts: await listDutyShifts() });
    }
    if (req.method === 'POST') {
      const shift = await saveDutyShift(readJsonBody(req), admin);
      return sendJson(res, 200, { ok: true, shift, shifts: await listDutyShifts() });
    }
    if (req.method === 'DELETE') {
      const id = req.query?.id ?? new URL(req.url, 'http://localhost').searchParams.get('id');
      await deleteDutyShift(id, admin);
      return sendJson(res, 200, { ok: true, shifts: await listDutyShifts() });
    }
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }

  return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
}
