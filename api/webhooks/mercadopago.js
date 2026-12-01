import { processMercadoPagoWebhook } from '../../server/services/webhooks.js';
import { sendJson, methodNotAllowed, readJsonBody, getQuery } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  try {
    const body = readJsonBody(req);
    const queryParams = getQuery(req);
    const result = await processMercadoPagoWebhook({
      headers: req.headers || {},
      queryParams,
      body,
    });
    return sendJson(res, 200, result);
  } catch (err) {
    const status = err.status || 400;
    return sendJson(res, status, { error: err.message || 'Erro ao processar webhook.' });
  }
}
