import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import {
  listAdminOrders,
  updateAdminOrder,
  confirmInPersonPayment,
  deleteAdminOrder,
} from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'orders')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  if (req.method === 'GET') {
    const q = getQuery(req);
    const data = await listAdminOrders({
      status: q.status || '',
      payment_status: q.payment_status || '',
      region: q.region || '',
      mode: q.mode || '',
    });
    return sendJson(res, 200, data);
  }

  if (req.method === 'DELETE') {
    try {
      const body = readJsonBody(req);
      const q = getQuery(req);
      const orderId = Number(body.order_id || q.order_id);
      const resData = await deleteAdminOrder({ orderId, admin });
      return sendJson(res, 200, resData);
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
  }

  if (req.method === 'PATCH' || req.method === 'POST') {
    try {
      const body = readJsonBody(req);
      if (body.action === 'confirm_in_person_payment') {
        const updated = await confirmInPersonPayment({
          orderId: Number(body.order_id),
          status: body.status || 'approved',
          expectedVersion: body.version != null ? Number(body.version) : null,
          admin,
        });
        return sendJson(res, 200, { ok: true, order: updated });
      }

      if (body.action === 'delete_order') {
        const resData = await deleteAdminOrder({ orderId: Number(body.order_id), admin });
        return sendJson(res, 200, resData);
      }

      const updated = await updateAdminOrder({
        orderId: Number(body.order_id),
        orderStatus: body.order_status,
        trackingCode: body.tracking_code,
        nfeNumber: body.nfe_number,
        nfeSeries: body.nfe_series,
        nfeAccessKey: body.nfe_access_key,
        nfeDanfeUrl: body.nfe_danfe_url,
        issueNfe: Boolean(body.issue_nfe),
        expectedVersion: body.version != null ? Number(body.version) : null,
        note: body.note || '',
        admin,
      });
      return sendJson(res, 200, { ok: true, order: updated });
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH', 'DELETE']);
}
