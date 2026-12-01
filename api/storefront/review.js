import { submitVerifiedBuyerReview } from '../../server/services/postSale.js';
import { sendJson, methodNotAllowed, readJsonBody } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  try {
    const body = readJsonBody(req);
    const review = await submitVerifiedBuyerReview({
      orderNumber: body.order_number,
      verification: body.verification,
      productId: Number(body.product_id),
      rating: Number(body.rating),
      title: body.title || '',
      comment: body.comment,
    });
    return sendJson(res, 201, { ok: true, review, message: 'Avaliação verificada publicada com sucesso!' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
}
