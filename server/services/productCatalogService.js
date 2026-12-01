import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { PRODUCT_CATALOG } from '../data/productCatalog.js';
import { logAudit } from './adminService.js';

/**
 * Aplica o cadastro descritivo/fiscal (modelo e NCM) a todos os produtos cujo slug está no catálogo.
 * Não mexe em nome, preço, estoque ou fotos.
 */
export async function applyProductCatalog(admin) {
  const updated = [];
  const missing = [];

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    for (const [slug, data] of Object.entries(PRODUCT_CATALOG)) {
      const p = (store.products || []).find((x) => x.slug === slug);
      if (!p) {
        missing.push(slug);
        continue;
      }
      Object.assign(p, { model: data.model, ncm: data.ncm });
      updated.push(slug);
    }
  } else {
    for (const [slug, data] of Object.entries(PRODUCT_CATALOG)) {
      const rows = await query(
        'UPDATE products SET model = $1, ncm = $2, updated_at = NOW() WHERE slug = $3 RETURNING slug',
        [data.model, data.ncm, slug]
      );
      if (rows.length) updated.push(slug);
      else missing.push(slug);
    }
  }

  await logAudit({
    admin,
    action: 'product_catalog_applied',
    entityType: 'product',
    entityId: 'catalog',
    afterData: { updated: updated.length, missing },
  });
  return { updated: updated.length, missing };
}
