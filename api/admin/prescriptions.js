import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import {
  listAdminPrescriptions,
  getAdminPrescription,
  updateAdminPrescription,
  getPrescriptionQueueCounts,
} from '../../server/services/prescriptions.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'prescriptions')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  if (req.method === 'GET') {
    try {
      const q = getQuery(req);
      const id = Number(q.id || 0);
      if (id) {
        const data = await getAdminPrescription(id, admin);
        return sendJson(res, 200, { ok: true, ...data });
      }
      const [data, counts] = await Promise.all([
        listAdminPrescriptions({ status: q.status || '', q: q.q || '' }),
        getPrescriptionQueueCounts(),
      ]);
      return sendJson(res, 200, { ok: true, ...data, queue_counts: counts });
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
  }

  if (req.method === 'PATCH' || req.method === 'POST') {
    try {
      const body = readJsonBody(req);
      const data = await updateAdminPrescription({
        id: Number(body.id || body.prescription_id),
        status: body.status,
        quoteItems: body.quote_items,
        quoteNotes: body.quote_notes,
        quoteValidUntil: body.quote_valid_until,
        manipulationDays: body.manipulation_days,
        adminNotes: body.admin_notes,
        admin,
      });
      return sendJson(res, 200, { ok: true, ...data });
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
}
