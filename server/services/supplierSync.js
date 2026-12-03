import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { calculatePriceFromMargin, slugify } from '../utils/formatters.js';
import { brand } from '../config/brand.js';

/**
 * Analisa texto CSV ou colagem de planilha (separador `,`, `;` ou `\t`).
 * Colunas esperadas: sku, produto, categoria, genero, cor, cor_hex, tamanho,
 * modalidade, estoque, custo_centavos, preco_centavos, codigo_fornecedor, peso_gramas
 */
export function parseSpreadsheetRows(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return { headers: [], rows: [], errors: [{ line: 1, message: 'Cole ao menos o cabeçalho e 1 linha de dados.' }] };
  }

  const headerLine = lines[0];
  const sep = headerLine.includes('\t') ? '\t' : headerLine.includes(';') ? ';' : ',';
  const headers = headerLine.split(sep).map((h) => h.trim().toLowerCase());

  const required = ['sku', 'produto', 'cor', 'tamanho', 'estoque', 'preco_centavos'];
  const missing = required.filter((req) => !headers.includes(req));
  if (missing.length) {
    return {
      headers,
      rows: [],
      errors: [{ line: 1, message: `Colunas obrigatórias ausentes: ${missing.join(', ')}` }],
    };
  }

  const parsedRows = [];
  const errors = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map((c) => c.trim());
    const rowObj = {};
    headers.forEach((h, idx) => {
      rowObj[h] = cols[idx] ?? '';
    });

    const lineNum = i + 1;
    const rowErrors = [];
    if (!rowObj.sku) rowErrors.push('SKU vazio');
    if (!rowObj.produto) rowErrors.push('Nome do produto vazio');
    if (!rowObj.cor) rowErrors.push('Cor vazia');
    if (!rowObj.tamanho) rowErrors.push('Tamanho vazio');

    const stockQty = Number(rowObj.estoque);
    if (!Number.isInteger(stockQty) || stockQty < 0) {
      rowErrors.push('Estoque deve ser inteiro >= 0');
    }

    const priceCents = Number(rowObj.preco_centavos);
    const costCents = Number(rowObj.custo_centavos || 0);
    if (!Number.isInteger(priceCents) || priceCents <= 0) {
      rowErrors.push('preco_centavos deve ser inteiro em centavos (> 0)');
    }

    const modalidade = rowObj.modalidade === 'pronta_entrega_unai' ? 'pronta_entrega_unai' : 'dropshipping';

    if (rowErrors.length) {
      errors.push({ line: lineNum, sku: rowObj.sku || '(sem SKU)', message: rowErrors.join('; ') });
    } else {
      parsedRows.push({
        line: lineNum,
        sku: rowObj.sku.toUpperCase(),
        product_name: rowObj.produto,
        product_slug: slugify(rowObj.produto),
        category_slug: slugify(rowObj.categoria || 'emagrecimento'),
        gender: ['masculino', 'feminino', 'unissex'].includes(rowObj.genero) ? rowObj.genero : 'unissex',
        color_name: rowObj.cor,
        color_hex: /^#[0-9a-fA-F]{6}$/.test(rowObj.cor_hex || '') ? rowObj.cor_hex : '#2F5D46',
        size: rowObj.tamanho,
        stock_mode: modalidade,
        stock_qty: stockQty,
        cost_cents: Number.isInteger(costCents) && costCents >= 0 ? costCents : 0,
        price_cents: priceCents,
        supplier_sku: rowObj.codigo_fornecedor || rowObj.sku.toUpperCase(),
        weight_grams: Math.max(100, Number(rowObj.peso_gramas) || 300),
      });
    }
  }

  return { headers, rows: parsedRows, errors };
}

export function previewSupplierCsvImport(rawText) {
  const parsed = parseSpreadsheetRows(rawText);
  return {
    total_lines: parsed.rows.length + parsed.errors.length,
    valid_count: parsed.rows.length,
    error_count: parsed.errors.length,
    valid_preview: parsed.rows.slice(0, 20),
    errors: parsed.errors,
  };
}

/**
 * Aplica importação/sincronização de planilha ou feed de fornecedor:
 * - Atualiza estoque e custo/preço de SKUs existentes
 * - Cria produto/variação se novo
 * - Opcionalmente marca como esgotado SKUs do fornecedor que sumiram do feed (sync completo)
 */
export async function applySupplierCsvImport({
  rawText,
  supplierId = 2,
  syncType = 'csv',
  markMissingOutOfStock = false,
  adminEmail = `admin@${brand.domain}`,
}) {
  const parsed = parseSpreadsheetRows(rawText);
  if (parsed.errors.length > 0) {
    throw new Error(`Corrija os ${parsed.errors.length} erros da planilha antes de gravar.`);
  }

  let updatedRows = 0;
  let priceChangedCount = 0;
  let outOfStockCount = 0;
  const importedSkus = new Set(parsed.rows.map((r) => r.sku));

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    for (const row of parsed.rows) {
      let existingVariant = null;
      for (const p of store.products) {
        existingVariant = (p.variants || []).find((v) => v.sku === row.sku);
        if (existingVariant) break;
      }

      if (existingVariant) {
        if (existingVariant.price_cents !== row.price_cents) priceChangedCount += 1;
        existingVariant.stock_qty = row.stock_qty;
        existingVariant.cost_cents = row.cost_cents;
        existingVariant.price_cents = row.price_cents;
        existingVariant.supplier_sku = row.supplier_sku;
        existingVariant.stock_mode = row.stock_mode;
        existingVariant.status = row.stock_qty > 0 ? 'disponivel' : 'esgotado';
        if (row.stock_qty === 0) outOfStockCount += 1;
        updatedRows += 1;
      } else {
        let product = store.products.find((p) => p.slug === row.product_slug);
        if (!product) {
          const cat = store.categories.find((c) => c.slug === row.category_slug) || store.categories[0];
          const newProdId = Math.max(0, ...store.products.map((p) => p.id)) + 1;
          product = {
            id: newProdId,
            category_id: cat.id,
            supplier_id: supplierId,
            name: row.product_name,
            slug: row.product_slug,
            description: `${row.product_name} importado via planilha de fornecedor.`,
            gender: row.gender,
            tags: row.stock_mode === 'pronta_entrega_unai' ? [`Pronta Entrega ${brand.address.city}`] : ['Lançamento'],
            fabric_composition: '100% Algodão',
            care_instructions: 'Lavar em água fria e secar à sombra.',
            size_chart: [{ tamanho: row.size, referencia: 'Modelagem padrão nacional' }],
            weight_grams: row.weight_grams,
            height_cm: 4,
            width_cm: 24,
            length_cm: 30,
            pricing_mode: 'fixed',
            margin_bps: 6500,
            default_stock_mode: row.stock_mode,
            active: true,
            featured: false,
            is_new: true,
            sales_count: 0,
            variants: [],
          };
          store.products.push(product);
          // Reaproveita imagem base de categoria se não enviada
          const fallbackImg = store.product_images[0];
          store.product_images.push(
            {
              id: store.product_images.length + 1,
              product_id: newProdId,
              color_name: row.color_name,
              view_type: 'frente',
              url_thumb: fallbackImg.url_thumb,
              url_card: fallbackImg.url_card,
              url_full: fallbackImg.url_full,
              alt_text: `${row.product_name} — frente`,
              sort_order: 1,
            },
            {
              id: store.product_images.length + 2,
              product_id: newProdId,
              color_name: row.color_name,
              view_type: 'costas',
              url_thumb: fallbackImg.url_thumb,
              url_card: fallbackImg.url_card,
              url_full: fallbackImg.url_full,
              alt_text: `${row.product_name} — costas`,
              sort_order: 2,
            },
            {
              id: store.product_images.length + 3,
              product_id: newProdId,
              color_name: row.color_name,
              view_type: 'detalhe',
              url_thumb: fallbackImg.url_thumb,
              url_card: fallbackImg.url_card,
              url_full: fallbackImg.url_full,
              alt_text: `${row.product_name} — detalhe`,
              sort_order: 3,
            }
          );
        }
        const nextVarId = Math.max(1000, ...store.products.flatMap((p) => (p.variants || []).map((v) => v.id))) + 1;
        product.variants.push({
          id: nextVarId,
          sku: row.sku,
          supplier_sku: row.supplier_sku,
          color_name: row.color_name,
          color_hex: row.color_hex,
          size: row.size,
          stock_mode: row.stock_mode,
          stock_qty: row.stock_qty,
          status: row.stock_qty > 0 ? 'disponivel' : 'esgotado',
          cost_cents: row.cost_cents,
          price_cents: row.price_cents,
          lead_time_min_days: row.stock_mode === 'pronta_entrega_unai' ? 0 : 2,
          lead_time_max_days: row.stock_mode === 'pronta_entrega_unai' ? 1 : 5,
        });
        if (row.stock_qty === 0) outOfStockCount += 1;
        updatedRows += 1;
      }
    }

    if (markMissingOutOfStock) {
      for (const p of store.products) {
        if (Number(p.supplier_id) !== Number(supplierId)) continue;
        for (const v of p.variants || []) {
          if (!importedSkus.has(v.sku) && v.status !== 'esgotado') {
            v.stock_qty = 0;
            v.status = 'esgotado';
            outOfStockCount += 1;
          }
        }
      }
    }

    const sup = store.suppliers.find((s) => Number(s.id) === Number(supplierId));
    if (sup) sup.last_sync_at = new Date().toISOString();

    if (!store.supplier_sync_logs) store.supplier_sync_logs = [];
    const log = {
      id: store.supplier_sync_logs.length + 1,
      supplier_id: supplierId,
      sync_type: syncType,
      total_rows: parsed.rows.length,
      updated_rows: updatedRows,
      error_rows: 0,
      out_of_stock_count: outOfStockCount,
      price_changed_count: priceChangedCount,
      summary: { skus_count: importedSkus.size, markMissingOutOfStock },
      created_by: adminEmail,
      created_at: new Date().toISOString(),
    };
    store.supplier_sync_logs.push(log);
    return log;
  }

  // Persistência Postgres
  for (const row of parsed.rows) {
    const existing = await query('SELECT id, price_cents FROM product_variants WHERE sku = $1 LIMIT 1', [row.sku]);
    if (existing.length) {
      if (Number(existing[0].price_cents) !== row.price_cents) priceChangedCount += 1;
      const newStatus = row.stock_qty > 0 ? 'disponivel' : 'esgotado';
      if (row.stock_qty === 0) outOfStockCount += 1;
      await query(
        `UPDATE product_variants
         SET stock_qty = $1, cost_cents = $2, price_cents = $3, supplier_sku = $4, stock_mode = $5, status = $6, updated_at = NOW()
         WHERE id = $7`,
        [row.stock_qty, row.cost_cents, row.price_cents, row.supplier_sku, row.stock_mode, newStatus, existing[0].id]
      );
      updatedRows += 1;
    } else {
      const catRows = await query('SELECT id FROM categories WHERE slug = $1 LIMIT 1', [row.category_slug]);
      const catId = catRows[0]?.id || 1;
      let prodRows = await query('SELECT id FROM products WHERE slug = $1 LIMIT 1', [row.product_slug]);
      let productId = prodRows[0]?.id;
      if (!productId) {
        const [insProd] = await query(
          `INSERT INTO products (category_id, supplier_id, name, slug, description, gender, fabric_composition, care_instructions, weight_grams, height_cm, width_cm, length_cm, default_stock_mode)
           VALUES ($1, $2, $3, $4, $5, $6, '100% Algodão', 'Lavar a frio', $7, 4, 24, 30, $8)
           RETURNING id`,
          [catId, supplierId, row.product_name, row.product_slug, `${row.product_name} importado.`, row.gender, row.weight_grams, row.stock_mode]
        );
        productId = insProd.id;
      }
      const newStatus = row.stock_qty > 0 ? 'disponivel' : 'esgotado';
      if (row.stock_qty === 0) outOfStockCount += 1;
      await query(
        `INSERT INTO product_variants (product_id, sku, supplier_sku, color_name, color_hex, size, stock_mode, stock_qty, status, cost_cents, price_cents, lead_time_min_days, lead_time_max_days)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          productId, row.sku, row.supplier_sku, row.color_name, row.color_hex, row.size,
          row.stock_mode, row.stock_qty, newStatus, row.cost_cents, row.price_cents,
          row.stock_mode === 'pronta_entrega_unai' ? 0 : 2,
          row.stock_mode === 'pronta_entrega_unai' ? 1 : 5,
        ]
      );
      updatedRows += 1;
    }
  }

  if (markMissingOutOfStock) {
    const skuList = Array.from(importedSkus);
    const outRows = await query(
      `UPDATE product_variants pv
       SET stock_qty = 0, status = 'esgotado', updated_at = NOW()
       FROM products p
       WHERE pv.product_id = p.id AND p.supplier_id = $1 AND NOT (pv.sku = ANY($2)) AND pv.status <> 'esgotado'
       RETURNING pv.id`,
      [supplierId, skuList]
    );
    outOfStockCount += outRows.length;
  }

  await query('UPDATE suppliers SET last_sync_at = NOW() WHERE id = $1', [supplierId]);
  const [log] = await query(
    `INSERT INTO supplier_sync_logs (supplier_id, sync_type, total_rows, updated_rows, error_rows, out_of_stock_count, price_changed_count, summary, created_by)
     VALUES ($1,$2,$3,$4,0,$5,$6,$7::jsonb,$8)
     RETURNING *`,
    [supplierId, syncType, parsed.rows.length, updatedRows, outOfStockCount, priceChangedCount, JSON.stringify({ skus_count: importedSkus.size }), adminEmail]
  );
  return log;
}

/**
 * Ponto de extensão preparado para integração futura via API de fornecedor (REST/Webhook).
 */
export async function syncFromSupplierApi({ supplierCode, itemsFromApi = [], adminEmail = 'system:api-sync' }) {
  const header = 'sku,produto,categoria,genero,cor,cor_hex,tamanho,modalidade,estoque,custo_centavos,preco_centavos,codigo_fornecedor';
  const lines = itemsFromApi.map((item) => {
    const marginPrice = item.price_cents || calculatePriceFromMargin(item.cost_cents || 5000, item.margin_bps || 6500);
    return [
      item.sku,
      item.name,
      item.category_slug || 'emagrecimento',
      item.gender || 'unissex',
      item.color_name || 'Frasco',
      item.color_hex || '#2F5D46',
      item.size || '60 cápsulas',
      'dropshipping',
      item.stock_qty ?? 0,
      item.cost_cents ?? 0,
      marginPrice,
      item.supplier_sku || item.sku,
    ].join(',');
  });
  return applySupplierCsvImport({
    rawText: [header, ...lines].join('\n'),
    supplierId: supplierCode === 'MMS-MG' ? 3 : 2,
    syncType: 'api',
    markMissingOutOfStock: true,
    adminEmail,
  });
}
