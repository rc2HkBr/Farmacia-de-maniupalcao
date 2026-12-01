import { trackPublicOrder } from '../../server/services/postSale.js';
import { checkRateLimit, getClientIp } from '../../server/services/rateLimit.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return methodNotAllowed(res, ['GET', 'POST']);
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `track:${ip}`, limit: 25, windowSeconds: 60 });
  if (!rl.allowed) {
    return sendJson(res, 429, { error: 'Muitas consultas em sequência. Aguarde um minuto.' });
  }

  try {
    const params = req.method === 'POST' ? readJsonBody(req) : getQuery(req);
    const result = await trackPublicOrder({
      orderNumber: params.pedido || params.order_number || params.orderNumber,
      verification:
        params.verificacao ||
        params.verification ||
        params.identidade ||
        params.identity ||
        params.cpf ||
        params.email,
    });
    return sendJson(res, 200, { ok: true, order: result });
  } catch (err) {
    return sendJson(res, err.status || 400, { error: err.message || 'Dados inválidos para rastreio.' });
  }
}
