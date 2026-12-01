import { createOrderAndPayment } from '../../server/services/orders.js';
import { checkRateLimit, getClientIp } from '../../server/services/rateLimit.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `checkout:${ip}`, limit: 15, windowSeconds: 60 });
  if (!rl.allowed) {
    return sendJson(res, 429, { ok: false, error: 'Muitas tentativas em sequência. Aguarde um minuto.' });
  }

  try {
    const body = readJsonBody(req);
    const order = await createOrderAndPayment(body);
    return sendJson(res, 201, { ok: true, order });
  } catch (err) {
    const status = err.code === 'PAYMENT_REJECTED' ? 402 : 400;
    return sendJson(res, status, {
      ok: false,
      code: err.code || 'CHECKOUT_ERROR',
      error: err.message || 'Erro ao finalizar pedido.',
    });
  }
}
