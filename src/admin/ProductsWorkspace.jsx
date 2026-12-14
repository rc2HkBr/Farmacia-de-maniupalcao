import React, { useMemo, useState } from 'react';
import { Button } from '@heroui/react';

export const PRODUCT_VIEWS = [
  { id: 'catalogo', label: 'Catálogo', sub: 'Produtos cadastrados, categorias e modelos' },
  { id: 'estoque', label: 'Estoque', sub: 'Saldo de cada apresentação e insumos' },
  { id: 'fotos', label: 'Fotos', sub: 'Envio de fotos em lote, pelo SKU' },
  { id: 'modelos3d', label: 'Modelos 3D', sub: 'Modelo 3D (.glb) de cada produto, enviado ou trocado aqui' },
  { id: 'destaques', label: 'Destaques', sub: 'Produtos da vitrine da página inicial' },
];

/** Uma linha por variação (apresentação). Saldo editável e salvo na própria linha. */
function StockRow({ product, variant, onSave }) {
  const [qty, setQty] = useState(String(variant.stock_qty ?? 0));
  const saved = Number(variant.stock_qty ?? 0);
  const current = Number(qty || 0);
  const status = current <= 0 ? 'Esgotado' : current <= 5 ? 'Baixo' : 'Disponível';
  const tone = current <= 0 ? 'out' : current <= 5 ? 'low' : 'ok';
  return (
    <tr>
      <td data-label="Produto" className="pw-strong">
        {product.name}
        <span className="pw-sub">{[variant.size, variant.color_name].filter(Boolean).join(' · ') || 'Padrão'}</span>
      </td>
      <td data-label="SKU"><code>{variant.sku || '—'}</code></td>
      <td data-label="Saldo">
        <input
          type="number"
          inputMode="numeric"
          min="0"
          className="admin-input pw-qty"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          aria-label={`Saldo de ${product.name} ${variant.size || ''}`}
        />
      </td>
      <td data-label="Situação">
        <span className={`pw-status pw-status--${tone}`}>{status}</span>
      </td>
      <td className="pw-action">
        <Button
          type="button"
          size="sm"
          variant={qty !== String(saved) ? 'primary' : 'outline'}
          isDisabled={qty === String(saved)}
          onPress={() => onSave(product, variant, Math.max(0, Math.round(current)))}
        >
          Salvar
        </Button>
      </td>
    </tr>
  );
}

function StockView({ products, onSetStock }) {
  const [query, setQuery] = useState('');
  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products.flatMap((p) =>
      (p.variants || []).map((v) => ({ product: p, variant: v })).filter(({ product, variant }) => {
        if (!term) return true;
        return [product.name, variant.sku, variant.size, variant.color_name].filter(Boolean).join(' ').toLowerCase().includes(term);
      })
    );
  }, [products, query]);

  const lowCount = rows.filter(({ variant }) => Number(variant.stock_qty || 0) <= 5).length;

  return (
    <div className="pw-stock">
      <div className="pw-toolbar">
        <input
          type="search"
          className="admin-input pw-search"
          placeholder="Buscar por produto, SKU ou tamanho"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar no estoque"
        />
        <span className="pw-count">
          {rows.length} apresentação(ões){lowCount ? ` · ${lowCount} com pouco estoque` : ''}
        </span>
      </div>
      {rows.length ? (
        <div className="pw-table-wrap">
          <table className="pw-table">
            <thead>
              <tr>
                <th>Produto</th>
                <th>SKU</th>
                <th>Saldo</th>
                <th>Situação</th>
                <th aria-label="Ações" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ product, variant }) => (
                <StockRow key={`${product.id}-${variant.id}`} product={product} variant={variant} onSave={onSetStock} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="pw-empty">Nenhuma apresentação encontrada.</p>
      )}
    </div>
  );
}

/**
 * Produtos & Estoque em áreas separadas (como o admin da Nutrishop):
 * cada área mostra só o assunto dela. Os blocos chegam prontos pelas props.
 */
export function ProductsWorkspace({ view, onViewChange, productCount, products, onSetStock, catalog, newProduct, rawMaterials, photos, featured, models3d }) {
  const current = PRODUCT_VIEWS.find((v) => v.id === view) || PRODUCT_VIEWS[0];
  const variantCount = products.reduce((sum, p) => sum + (p.variants || []).length, 0);

  return (
    <div className="pw">
      <nav className="pw-nav" aria-label="Áreas de produtos">
        {PRODUCT_VIEWS.map((v) => (
          <Button
            key={v.id}
            size="sm"
            variant={view === v.id ? 'primary' : 'ghost'}
            aria-current={view === v.id ? 'page' : undefined}
            onPress={() => onViewChange(v.id)}
            className="pw-tab"
          >
            {v.label}
            <span className="pw-tab-count">
              {v.id === 'catalogo' ? productCount : v.id === 'estoque' ? variantCount : ''}
            </span>
          </Button>
        ))}
      </nav>

      <header className="pw-head">
        <h2>{current.label}</h2>
        <p>{current.sub}</p>
      </header>

      {view === 'catalogo' ? (
        <>
          <details className="pw-new" open={!productCount}>
            <summary>+ Cadastrar novo produto</summary>
            <div className="pw-new-body">{newProduct}</div>
          </details>
          {catalog}
        </>
      ) : null}

      {view === 'estoque' ? (
        <>
          <StockView products={products} onSetStock={onSetStock} />
          <div className="pw-raw">{rawMaterials}</div>
        </>
      ) : null}

      {view === 'modelos3d' ? models3d : null}
      {view === 'fotos' ? photos : null}
      {view === 'destaques' ? featured : null}
    </div>
  );
}
