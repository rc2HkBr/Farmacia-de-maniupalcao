import { authenticateAdminRequest } from '../../server/services/adminAuth.js';
import { uploadMediaBuffer } from '../../server/services/storage.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  const admin = await authenticateAdminRequest(req);
  if (!admin) return sendJson(res, 401, { error: 'Não autorizado.' });

  try {
    const body = readJsonBody(req);
    const dataUrl = String(body.data_base64 || '');
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    const mimeType = match ? match[1] : body.mime_type || 'image/webp';
    const rawBase64 = match ? match[2] : dataUrl;
    const buffer = Buffer.from(rawBase64, 'base64');

    const result = await uploadMediaBuffer({
      buffer,
      mimeType,
      filename: body.filename || 'produto.webp',
      folder: body.folder || 'products',
    });
    return sendJson(res, 200, { ok: true, ...result });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
}
