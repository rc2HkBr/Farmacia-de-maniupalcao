import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { attachPhotosBySku } from '../../server/services/productPhotos.js';
import { logAudit } from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

// Recebe URLs de fotos já enviadas (via /api/admin/upload) e vincula pelo SKU do nome do arquivo.
export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'products')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  try {
    const body = readJsonBody(req);
    const items = Array.isArray(body.items) ? body.items.slice(0, 200) : [];
    if (!items.length) return sendJson(res, 400, { error: 'Nenhuma foto enviada.' });

    const report = await attachPhotosBySku(items);
    const linked = report.filter((r) => r.status === 'vinculada' || r.status === 'substituida').length;
    await logAudit({
      admin,
      action: 'product_photos_bulk_link',
      entityType: 'product_image',
      entityId: 'bulk',
      afterData: { total: report.length, linked },
    });
    return sendJson(res, 200, { ok: true, total: report.length, linked, report });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
}
