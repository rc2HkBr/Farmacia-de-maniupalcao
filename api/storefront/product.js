import { getProductBySlug, submitProductQuestion, registerStockNotification, validateCartItems } from '../../server/db/catalogRepo.js';
import { sendJson, methodNotAllowed, getQuery, readJsonBody } from '../../server/utils/http.js';
import { brand } from '../../server/config/brand.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const { slug = '' } = getQuery(req);
    if (!slug) return sendJson(res, 400, { error: 'Informe o slug do produto.' });

    try {
      const product = await getProductBySlug(slug);
      if (!product) return sendJson(res, 404, { error: 'Produto não encontrado.' });
      return sendJson(res, 200, product, {
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=86400',
      });
    } catch (err) {
      console.error('[api/storefront/product GET]', err);
      return sendJson(res, 500, { error: 'Erro ao carregar produto.' });
    }
  }

  if (req.method === 'POST') {
    try {
      const body = readJsonBody(req);
      const action = body.action;

      if (action === 'ask_question') {
        const result = await submitProductQuestion({
          product_id: Number(body.product_id),
          customer_name: body.customer_name,
          customer_email: body.customer_email,
          question: body.question,
        });
        return sendJson(res, 201, {
          ok: true,
          message: `Sua dúvida foi enviada para a equipe ${brand.name} e aparecerá aqui assim que respondida.`,
          item: result,
        });
      }

      if (action === 'stock_notify') {
        const result = await registerStockNotification({
          variant_id: Number(body.variant_id),
          contact_type: body.contact_type,
          contact_value: body.contact_value,
        });
        return sendJson(res, 201, {
          ok: true,
          message: 'Aviso cadastrado! Chamaremos assim que essa variação retornar ao estoque.',
          item: result,
        });
      }

      if (action === 'validate_cart') {
        const validation = await validateCartItems(Array.isArray(body.items) ? body.items : []);
        return sendJson(res, 200, validation);
      }

      return sendJson(res, 400, { error: 'Ação inválida.' });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || 'Dados inválidos.' });
    }
  }

  return methodNotAllowed(res, ['GET', 'POST']);
}
