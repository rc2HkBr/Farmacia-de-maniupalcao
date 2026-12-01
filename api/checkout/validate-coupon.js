import { validateAndApplyCoupon } from '../../server/services/coupons.js';
import { validateCartItems } from '../../server/db/catalogRepo.js';
import { isUnaiCep } from '../../server/services/shipping.js';
import { checkRateLimit, getClientIp } from '../../server/services/rateLimit.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `coupon:${ip}`, limit: 20, windowSeconds: 60 });
  if (!rl.allowed) {
    return sendJson(res, 429, { valid: false, error: 'Muitas tentativas de cupom. Aguarde um instante.' });
  }

  try {
    const body = readJsonBody(req);
    const hydrated = await validateCartItems(Array.isArray(body.items) ? body.items : []);
    const result = await validateAndApplyCoupon({
      code: body.code,
      subtotalCents: hydrated.subtotal_cents,
      isUnai: isUnaiCep(body.cep || ''),
      cpfDigits: body.cpf || '',
    });

    if (!result.valid) {
      return sendJson(res, 400, { valid: false, error: result.error });
    }
    return sendJson(res, 200, result);
  } catch (err) {
    return sendJson(res, 400, { valid: false, error: err.message || 'Não foi possível validar o cupom.' });
  }
}
