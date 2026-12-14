import React, { useMemo, useState } from 'react';
import { Button, Card } from '@heroui/react';

/** Remove acentos e põe em minúsculas, para a busca não depender de acento. */
function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Foto principal do produto (a de frente, se existir). */
function productPhoto(product) {
  const images = product.images || [];
  const img = images.find((i) => i.view_type === 'frente') || images[0];
  return img?.url_card || img?.url_thumb || img?.url_full || '';
}

/** SKUs das variações (códigos de estoque). */
function productSkus(product) {
  return (product.variants || []).map((v) => v.sku).filter(Boolean);
}

function stockOf(product) {
  return (product.variants || []).reduce((sum, v) => sum + Number(v.stock_qty || 0), 0);
}

function lowestPrice(product, formatBRL) {
  const prices = (product.variants || []).map((v) => Number(v.price_cents || 0));
  return prices.length ? formatBRL(Math.min(...prices)) : '—';
}

/**
 * Catálogo na aba Produtos: filtro por categoria, busca por nome, categoria, modelo (SKU) e forma,
 * e cada produto com a foto. Mantém os controles de área da loja e de ativar/desativar.
 */
export function ProductCatalogBrowser({
  products,
  categories,
  storeAreas,
  resolveStoreArea,
  onSetArea,
  onToggle,
  onSetModel,
  formatBRL,
}) {
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const categoryName = useMemo(
    () => new Map(categories.map((c) => [String(c.id), c.name])),
    [categories]
  );

  const countByCategory = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => {
      const key = String(p.category_id);
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [products]);

  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);

  const visible = products.filter((p) => {
    if (categoryId && String(p.category_id) !== categoryId) return false;
    if (!terms.length) return true;
    const haystack = normalize(
      [
        p.name,
        categoryName.get(String(p.category_id)),
        p.pharmaceutical_form,
        p.product_kind,
        p.short_description,
        p.model,
        p.ean,
        ...(p.variants || []).flatMap((v) => [v.sku, v.ean, v.supplier_sku, v.size]),
      ]
        .filter(Boolean)
        .join(' | ')
    );
    return terms.every((t) => haystack.includes(t));
  });

  return (
    <section className="pc-browser" aria-label="Catálogo de produtos">
      <div className="pc-toolbar">
        <input
          type="search"
          className="admin-input pc-search"
          placeholder="Buscar por nome, categoria, modelo (SKU) ou forma"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar produto por nome, categoria, modelo ou SKU"
        />
        <span className="pc-count">
          {visible.length} de {products.length} produto(s)
        </span>
      </div>

      <div className="pc-categories" role="group" aria-label="Filtrar por categoria">
        <Button
          size="sm"
          variant={categoryId === '' ? 'primary' : 'outline'}
          aria-pressed={categoryId === ''}
          onPress={() => setCategoryId('')}
        >
          Todas ({products.length})
        </Button>
        {categories.map((c) => {
          const key = String(c.id);
          return (
            <Button
              key={c.id}
              size="sm"
              variant={categoryId === key ? 'primary' : 'outline'}
              aria-pressed={categoryId === key}
              onPress={() => setCategoryId(key)}
            >
              {c.name} ({countByCategory.get(key) || 0})
            </Button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Card className="admin-panel rounded-none shadow-none">
          <div className="pc-empty">
            <strong>Nenhum produto encontrado.</strong>
            <span>Tente outro nome, modelo ou categoria.</span>
          </div>
        </Card>
      ) : (
        <div className="pc-grid">
          {visible.map((p) => {
            const photo = productPhoto(p);
            const skus = productSkus(p);
            const active = Boolean(p.active);
            return (
              <Card key={p.id} className={`pc-card rounded-none shadow-none${active ? '' : ' is-inactive'}`}>
                <div className="pc-photo">
                  {photo ? (
                    <img src={photo} alt={p.name} loading="lazy" />
                  ) : (
                    <span className="pc-photo-empty">Sem foto</span>
                  )}
                  {!active ? <span className="pc-badge">Inativo</span> : null}
                </div>
                <div className="pc-body">
                  <span className="pc-category">{categoryName.get(String(p.category_id)) || 'Sem categoria'}</span>
                  <strong className="pc-name">{p.name}</strong>
                  <label className="pc-model-field">
                    <span>Modelo</span>
                    <input
                      key={`${p.id}:${p.model || ''}`}
                      type="text"
                      defaultValue={p.model || ''}
                      placeholder="Digite o modelo"
                      aria-label={`Modelo de ${p.name}`}
                      onBlur={(e) => {
                        const value = e.target.value.trim();
                        if (value !== (p.model || '')) onSetModel(p, value);
                      }}
                    />
                  </label>
                  <span className="pc-skus" title="Códigos de estoque (SKU)">
                    SKU: {skus.length ? skus.join(' · ') : 'sem SKU'}
                  </span>
                  <div className="pc-metrics">
                    <span>Estoque <b>{stockOf(p)}</b></span>
                    <span>Preço <b>{lowestPrice(p, formatBRL)}</b></span>
                  </div>
                  <div className="pc-actions">
                    <select
                      className="admin-area-select"
                      aria-label={`Área da loja de ${p.name}`}
                      value={resolveStoreArea(p)}
                      onChange={(e) => onSetArea(p, e.target.value)}
                    >
                      {storeAreas.map((a) => (
                        <option key={a.id} value={a.id}>{a.label}</option>
                      ))}
                    </select>
                    <Button size="sm" variant={active ? 'outline' : 'primary'} onPress={() => onToggle(p)}>
                      {active ? 'Desativar' : 'Ativar'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
