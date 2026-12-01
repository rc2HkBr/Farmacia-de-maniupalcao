import { searchPublicProducts } from '../../server/db/catalogRepo.js';
import { sendJson, methodNotAllowed, getQuery } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  try {
    const { q = '', limit = '6' } = getQuery(req);
    const parsedLimit = Math.max(1, Math.min(12, Number(limit) || 6));
    const result = await searchPublicProducts(q, parsedLimit);

    return sendJson(res, 200, result, {
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=3600',
    });
  } catch (err) {
    console.error('[api/storefront/search]', err);
    return sendJson(res, 500, { error: 'Erro ao buscar peças.' });
  }
}
