import { createLgpdRequest } from '../../server/services/postSale.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  try {
    const body = readJsonBody(req);
    const record = await createLgpdRequest({
      email: body.email,
      cpf: body.cpf || '',
      requestType: body.request_type,
      details: body.details || '',
    });
    return sendJson(res, 201, {
      ok: true,
      protocol_number: record.protocol_number,
      status: record.status,
      message: `Solicitação LGPD registrada sob protocolo ${record.protocol_number}.`,
    });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
}
