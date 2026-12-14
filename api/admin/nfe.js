import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import {
  getFiscalSettings,
  saveFiscalSettings,
  previewOrderNfe,
  emitOrderNfe,
  consultOrderNfe,
  cancelOrderNfe,
  listOrdersForNfe,
} from '../../server/services/fiscalService.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';

// Emissão de NF-e opcional. Tudo fica desligado até o admin ativar nas configurações.
export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'fiscal')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  try {
    if (req.method === 'GET') {
      const q = getQuery(req);
      if (q.action === 'preview') {
        return sendJson(res, 200, await previewOrderNfe(Number(q.order_id)));
      }
      const [settings, orders] = await Promise.all([getFiscalSettings(), listOrdersForNfe()]);
      return sendJson(res, 200, { settings, orders });
    }

    if (req.method === 'POST') {
      const body = readJsonBody(req);
      if (body.action === 'save_settings') {
        return sendJson(res, 200, { ok: true, settings: await saveFiscalSettings(body.settings || {}, admin) });
      }
      if (body.action === 'emit') {
        return sendJson(res, 200, { ok: true, nfe: await emitOrderNfe(Number(body.order_id), admin) });
      }
      if (body.action === 'consult') {
        return sendJson(res, 200, { ok: true, nfe: await consultOrderNfe(Number(body.order_id), admin) });
      }
      if (body.action === 'cancel') {
        return sendJson(res, 200, { ok: true, nfe: await cancelOrderNfe(Number(body.order_id), body.justificativa, admin) });
      }
      return sendJson(res, 400, { error: 'Ação desconhecida.' });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    return sendJson(res, err.status || 400, { ok: false, error: err.message, errors: err.errors || undefined });
  }
}
