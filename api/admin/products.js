import { canAccess } from '../../server/services/adminPermissions.js';
import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { listAdminProducts, saveAdminProduct, saveRawMaterial } from '../../server/services/adminService.js';
import { applyProductCatalog } from '../../server/services/productCatalogService.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });
  if (!canAccess(admin, 'products')) return sendJson(res, 403, { error: 'Sem permissão para esta área.' });

  if (req.method === 'GET') {
    const data = await listAdminProducts();
    return sendJson(res, 200, data);
  }

  if (req.method === 'POST' || req.method === 'PATCH') {
    try {
      const body = readJsonBody(req);
      if (body.action === 'apply_catalog') {
        const result = await applyProductCatalog(admin);
        return sendJson(res, 200, { ok: true, ...result });
      }
      if (body.action === 'save_raw_material') {
        const material = await saveRawMaterial(body, admin);
        return sendJson(res, 200, { ok: true, raw_material: material });
      }
      const saved = await saveAdminProduct(body, admin);
      return sendJson(res, 200, { ok: true, product: saved });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
}
