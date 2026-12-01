import {
  loginAdmin,
  authenticateAdminRequest,
  revokeAllAdminSessions,
  buildLogoutCookieHeader,
  setupAdminTotp,
  enableAdminTotp,
} from '../../server/services/adminAuth.js';
import { logAudit } from '../../server/services/adminService.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const admin = await authenticateAdminRequest(req);
    if (!admin) return sendJson(res, 401, { authenticated: false });
    return sendJson(res, 200, { authenticated: true, admin });
  }

  if (req.method === 'POST') {
    const body = readJsonBody(req);
    if (body.action === 'logout') {
      res.setHeader('Set-Cookie', buildLogoutCookieHeader());
      return sendJson(res, 200, { ok: true });
    }

    if (body.action === 'revoke_all') {
      const admin = await authenticateAdminRequest(req);
      if (!admin) return sendJson(res, 401, { error: 'Sessão inválida.' });
      await revokeAllAdminSessions(admin.id);
      await logAudit({ admin, action: 'revoke_all_sessions', entityType: 'admin_user', entityId: admin.id });
      res.setHeader('Set-Cookie', buildLogoutCookieHeader());
      return sendJson(res, 200, { ok: true, message: 'Todas as sessões foram encerradas.' });
    }

    if (body.action === 'setup_2fa') {
      const admin = await authenticateAdminRequest(req);
      if (!admin) return sendJson(res, 401, { error: 'Sessão inválida.' });
      try {
        const result = await setupAdminTotp(admin.id);
        return sendJson(res, 200, { ok: true, secret: result.secret, otpauth_url: result.otpauthUrl });
      } catch (err) {
        return sendJson(res, err.status || 400, { ok: false, error: err.message });
      }
    }

    if (body.action === 'enable_2fa') {
      const admin = await authenticateAdminRequest(req);
      if (!admin) return sendJson(res, 401, { error: 'Sessão inválida.' });
      try {
        const result = await enableAdminTotp(admin.id, body.totp_code);
        await logAudit({ admin, action: 'enable_2fa', entityType: 'admin_user', entityId: admin.id });
        return sendJson(res, 200, { ok: true, totp_enabled: result.totp_enabled });
      } catch (err) {
        return sendJson(res, err.status || 400, { ok: false, error: err.message });
      }
    }

    try {
      const result = await loginAdmin({
        email: body.email,
        password: body.password,
        totpCode: body.totp_code,
        req,
      });
      res.setHeader('Set-Cookie', result.cookieHeader);
      await logAudit({ admin: { ...result.admin, ip: '' }, action: 'admin_login', entityType: 'admin_user', entityId: result.admin.id });
      return sendJson(res, 200, { ok: true, admin: result.admin });
    } catch (err) {
      return sendJson(res, err.status || 401, { ok: false, error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
