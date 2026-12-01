import {
  createPrescription,
  trackPrescription,
} from '../../server/services/prescriptions.js';
import { checkRateLimit, getClientIp } from '../../server/services/rateLimit.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  const ip = getClientIp(req);

  if (req.method === 'GET') {
    const rl = await checkRateLimit({ key: `rx-track:${ip}`, limit: 25, windowSeconds: 60 });
    if (!rl.allowed) {
      return sendJson(res, 429, { error: 'Muitas consultas seguidas. Aguarde um minuto.' });
    }
    try {
      const q = getQuery(req);
      const tracking = await trackPrescription({
        protocol: q.protocolo || q.protocol || '',
        contact: q.contato || q.contact || '',
        token: q.token || '',
      });
      return sendJson(res, 200, { ok: true, tracking });
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
  }

  if (req.method === 'POST') {
    const rl = await checkRateLimit({ key: `rx-submit:${ip}`, limit: 8, windowSeconds: 600 });
    if (!rl.allowed) {
      return sendJson(res, 429, { error: 'Muitos envios em sequência. Aguarde alguns minutos.' });
    }
    try {
      const body = readJsonBody(req);
      const result = await createPrescription({
        customer: body.customer || {},
        files: body.files || [],
        notes: body.notes || '',
        isControlled: body.is_controlled ?? body.isControlled ?? body.customer?.is_controlled,
      });
      return sendJson(res, 201, { ok: true, prescription: result });
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.message });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
