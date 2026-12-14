import { getAllPublicProducts, getHomeData } from '../../server/db/catalogRepo.js';
import { methodNotAllowed } from '../../server/utils/http.js';
import { brand } from '../../server/config/brand.js';

export async function generateSitemapXml(baseUrl = process.env.PUBLIC_BASE_URL || brand.baseUrl) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const [{ categories }, products] = await Promise.all([getHomeData(), getAllPublicProducts()]);

  const staticPaths = [
    { path: '/', priority: '1.0' },
    { path: '/catalogo', priority: '0.9' },
    { path: '/enviar-receita', priority: '0.9' },
    { path: '/receita', priority: '0.7' },
    { path: '/rastrear', priority: '0.6' },
    { path: '/contato', priority: '0.6' },
    { path: '/trocas', priority: '0.6' },
    { path: '/politica-de-trocas', priority: '0.5' },
    { path: '/privacidade', priority: '0.4' },
    { path: '/termos', priority: '0.4' },
  ];

  const urls = [
    ...staticPaths.map((s) => `<url><loc>${cleanBase}${s.path}</loc><priority>${s.priority}</priority></url>`),
    ...categories.map((c) => `<url><loc>${cleanBase}/categoria/${c.slug}</loc><priority>0.8</priority></url>`),
    ...products.map((p) => `<url><loc>${cleanBase}/produto/${p.slug}</loc><priority>0.8</priority></url>`),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls.join('\n  ')}
</urlset>`;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  const baseUrl = process.env.PUBLIC_BASE_URL || `https://${req.headers?.host || 'localhost:5173'}`;
  const xml = await generateSitemapXml(baseUrl);
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.end(xml);
}
