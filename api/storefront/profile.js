import {
  authenticateCustomerRequest,
  buildCustomerLogoutCookieHeader,
  loginCustomerProfile,
  registerCustomerProfile,
  updateCustomerProfile,
} from '../../server/services/profileService.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const profile = await authenticateCustomerRequest(req);
    if (!profile) {
      return sendJson(res, 200, { authenticated: false, profile: null });
    }
    return sendJson(res, 200, { authenticated: true, profile });
  }

  if (req.method === 'POST' || req.method === 'PATCH') {
    const body = readJsonBody(req);

    if (body.action === 'logout') {
      res.setHeader('Set-Cookie', buildCustomerLogoutCookieHeader());
      return sendJson(res, 200, { ok: true });
    }

    if (body.action === 'register') {
      try {
        const result = await registerCustomerProfile({
          name: body.name,
          email: body.email,
          password: body.password,
          phone: body.phone || '',
          preferredTheme: body.preferred_theme || 'light',
          preferredPalette: body.preferred_palette || 'terracota',
        });
        res.setHeader('Set-Cookie', result.cookieHeader);
        return sendJson(res, 201, { ok: true, profile: result.profile });
      } catch (err) {
        return sendJson(res, err.status || 400, { ok: false, error: err.message });
      }
    }

    if (body.action === 'login') {
      try {
        const result = await loginCustomerProfile({
          email: body.email,
          password: body.password,
        });
        res.setHeader('Set-Cookie', result.cookieHeader);
        return sendJson(res, 200, { ok: true, profile: result.profile });
      } catch (err) {
        return sendJson(res, err.status || 401, { ok: false, error: err.message });
      }
    }

    if (body.action === 'update_preferences' || req.method === 'PATCH') {
      const current = await authenticateCustomerRequest(req);
      if (!current) {
        return sendJson(res, 401, { ok: false, error: 'Faça login no perfil para salvar suas preferências.' });
      }
      try {
        const updated = await updateCustomerProfile({
          customerId: current.id,
          name: body.name,
          phone: body.phone,
          preferredTheme: body.preferred_theme,
          preferredPalette: body.preferred_palette,
        });
        return sendJson(res, 200, { ok: true, profile: updated });
      } catch (err) {
        return sendJson(res, err.status || 400, { ok: false, error: err.message });
      }
    }

    return sendJson(res, 400, { error: 'Ação inválida.' });
  }

  return methodNotAllowed(res, ['GET', 'POST', 'PATCH']);
}
