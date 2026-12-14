import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { previewSupplierCsvImport, applySupplierCsvImport } from '../../server/services/supplierSync.js';
import { logAudit } from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'import')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  try {
    const body = readJsonBody(req);
    if (body.mode === 'preview') {
      const preview = previewSupplierCsvImport(body.raw_text || '');
      return sendJson(res, 200, preview);
    }

    const result = await applySupplierCsvImport({
      rawText: body.raw_text || '',
      supplierId: Number(body.supplier_id || 2),
      syncType: body.sync_type || 'csv',
      markMissingOutOfStock: Boolean(body.mark_missing_out_of_stock),
      adminEmail: admin.email,
    });
    await logAudit({
      admin,
      action: 'supplier_import',
      entityType: 'supplier',
      entityId: body.supplier_id || 2,
      afterData: result,
    });
    return sendJson(res, 200, { ok: true, log: result });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
}
