import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { logAudit } from '../../server/services/adminService.js';
import {
  getOpenSession,
  openSession,
  closeSession,
  addMovement,
  searchVariants,
  recordSale,
} from '../../server/services/pdvService.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';

// Frente de caixa (PDV). Toda operação exige login de admin e fica registrada na auditoria.
export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'pdv')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });
  const operator = admin.email;

  try {
    if (req.method === 'GET') {
      const q = getQuery(req);
      if (q.action === 'search') return sendJson(res, 200, { items: await searchVariants(q.q) });
      return sendJson(res, 200, { session: await getOpenSession() });
    }

    if (req.method === 'POST') {
      const body = readJsonBody(req);
      if (body.action === 'open') {
        const session = await openSession({ fundCents: Number(body.fund_cents), operator });
        await logAudit({ admin, action: 'pdv_open', entityType: 'pdv_cash_session', entityId: session.id, afterData: { fund_cents: session.opening_cents } });
        return sendJson(res, 200, { ok: true, session });
      }
      if (body.action === 'close') {
        const session = await closeSession({ countedCents: Number(body.counted_cents), operator });
        await logAudit({ admin, action: 'pdv_close', entityType: 'pdv_cash_session', entityId: session.id, afterData: { expected: session.expected_cents, counted: session.counted_cents, difference: session.difference_cents } });
        return sendJson(res, 200, { ok: true, session });
      }
      if (body.action === 'movement') {
        const movement = await addMovement({
          kind: body.kind,
          amountCents: Number(body.amount_cents),
          reason: body.reason,
          operator,
        });
        await logAudit({ admin, action: `pdv_${body.kind}`, entityType: 'pdv_cash_movement', entityId: movement.id, afterData: { amount_cents: movement.amount_cents, reason: movement.reason } });
        return sendJson(res, 200, { ok: true, movement });
      }
      if (body.action === 'sale') {
        const sale = await recordSale({
          items: body.items,
          discountCents: Number(body.discount_cents || 0),
          payment: body.payment,
          receivedCents: Number(body.received_cents || 0),
          operator,
        });
        await logAudit({ admin, action: 'pdv_sale', entityType: 'pdv_sale', entityId: sale.id, afterData: { total_cents: sale.total_cents, payment: sale.payment_method, items: sale.items.length } });
        return sendJson(res, 200, { ok: true, sale });
      }
      return sendJson(res, 400, { error: 'Ação desconhecida.' });
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    return sendJson(res, err.status || 400, { ok: false, error: err.message });
  }
}
