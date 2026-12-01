import { trackPublicOrder } from '../../server/services/postSale.js';
import { checkRateLimit, getClientIp } from '../../server/services/rateLimit.js';
import { sendJson, methodNotAllowed, getQuery } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `track:${ip}`, limit: 25, windowSeconds: 60 });
  if (!rl.allowed) {
    return sendJson(res, 429, { error: 'Muitas consultas seguidas. Aguarde um minuto.' });
  }

  try {
    const q = getQuery(req);
    const tracking = await trackPublicOrder({
      orderNumber: q.pedido || '',
      verification: q.verificacao || q.cpf || q.email || '',
    });
    return sendJson(res, 200, { ok: true, tracking });
  } catch (err) {
    return sendJson(res, err.status || 400, { error: err.message });
  }
}
