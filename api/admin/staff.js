import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { assertCan } from '../../server/services/adminPermissions.js';
import { listPharmacists, createPharmacist, deactivatePharmacist } from '../../server/services/staffService.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

/** Equipe: só dono e mantenedor. Criam qualquer perfil. */
export default async function handler(req, res) {
  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });

  try {
    assertCan(admin, 'staff');

    if (req.method === 'GET') {
      return sendJson(res, 200, { ok: true, ...(await listPharmacists()) });
    }

    if (req.method === 'POST') {
      const body = readJsonBody(req);
      if (body.action === 'deactivate') {
        return sendJson(res, 200, { ok: true, ...(await deactivatePharmacist({ id: body.id, admin })) });
      }
      const data = await createPharmacist({ name: body.name, email: body.email, crf: body.crf, role: body.role, admin });
      return sendJson(res, 201, data);
    }

    return methodNotAllowed(res, ['GET', 'POST']);
  } catch (err) {
    return sendJson(res, err.status || 400, { error: err.message });
  }
}
