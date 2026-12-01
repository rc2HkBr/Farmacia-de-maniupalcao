import { trackOrderPublic } from '../../server/services/postSale.js';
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
    const result = await trackOrderPublic({
      orderNumber: params.pedido || params.order_number,
      identity: params.identidade || params.identity || params.cpf || params.email,
    });
    if (!result) {
      return sendJson(res, 404, { error: 'Pedido não encontrado para os dados informados.' });
    }
    return sendJson(res, 200, { order: result });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Dados inválidos para rastreio.' });
  }
}
