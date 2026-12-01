import { createReturnRequest } from '../../server/services/postSale.js';
import { checkRateLimit, getClientIp } from '../../server/services/rateLimit.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `returns:${ip}`, limit: 10, windowSeconds: 300 });
  if (!rl.allowed) {
    return sendJson(res, 429, { error: 'Muitas solicitações seguidas. Aguarde alguns minutos.' });
  }

  try {
    const body = readJsonBody(req);
    const record = await createReturnRequest({
      orderNumber: body.order_number,
      cpf: body.cpf,
      requestType: body.request_type,
      reason: body.reason,
      photos: Array.isArray(body.photos) ? body.photos : [],
    });

    return sendJson(res, 201, {
      ok: true,
      protocol_number: record.protocol_number,
      message: `Solicitação aberta com sucesso! Protocolo ${record.protocol_number}. Responderemos no seu e-mail em até 1 dia útil.`,
    });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Erro ao abrir solicitação de troca.' });
  }
}
