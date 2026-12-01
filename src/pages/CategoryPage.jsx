import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card } from '@heroui/react';
import { apiClient } from '../api/client.js';
import { navigate } from '../router.js';
import { cartStore } from '../store/cart.js';
import { initSlidingTabs, showToast } from '../utils/format.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { CatalogPagination } from '../components/AnimatedPagination.jsx';
import { CatalogPageSkeleton, MatrixLoader, ProductCardSkeleton } from '../components/PageLoaders.jsx';
import { ShimmeringText } from '@animate-ui/react/primitives/texts/shimmering';

const PAGE_SIZE = 6;

function parsePageParam(search = '') {
  const raw = Number(new URLSearchParams(search).get('page') || 1);
  return Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
}

export function CategoryPage({ categorySlug = '', currentUrl = '', settings = {}, onOpenCart }) {
  const urlParams = new URLSearchParams(window.location.search);
  const initialFilters = {
    categoria: categorySlug || urlParams.get('categoria') || '',
    genero: urlParams.get('genero') || '',
    tamanho: urlParams.get('tamanho') || '',
    cor: urlParams.get('cor') || '',
    modalidade: urlParams.get('modalidade') || '',
    max_price: urlParams.get('max_price') || '',
    q: urlParams.get('q') || '',
    lancamento: urlParams.get('lancamento') || '',
    ordenar: urlParams.get('ordenar') || 'relevancia',
  };

  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(() => parsePageParam(window.location.search));
  const [data, setData] = useState(null);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState('');
  const tabsRef = useRef(null);
  const toolbarRef = useRef(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setPage(parsePageParam(window.location.search));
    setFilters({
      categoria: categorySlug || p.get('categoria') || '',
      genero: p.get('genero') || '',
      tamanho: p.get('tamanho') || '',
      cor: p.get('cor') || '',
      modalidade: p.get('modalidade') || '',
      max_price: p.get('max_price') || '',
      q: p.get('q') || '',
      lancamento: p.get('lancamento') || '',
      ordenar: p.get('ordenar') || 'relevancia',
    });
  }, [categorySlug, currentUrl]);

  useEffect(() => {
    let active = true;
    setIsFetching(true);
    apiClient
      .getProducts(filters)
      .then((res) => {
        if (active) {
          setError('');
          setData(res);
          setIsFetching(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setIsFetching(false);
        }
      });
    return () => {
      active = false;
    };
  }, [filters]);

  useEffect(() => {
    const bar = tabsRef.current;
    if (!bar) return;
    initSlidingTabs(bar, (nextMode) => {
      const nextParams = new URLSearchParams(window.location.search);
      if (nextMode) nextParams.set('modalidade', nextMode);
      else nextParams.delete('modalidade');
      nextParams.delete('page');
      const qs = nextParams.toString();
      window.history.replaceState(
        {},
        '',
        qs ? `${window.location.pathname}?${qs}` : window.location.pathname
      );
      setPage(1);
      setFilters((prev) => ({ ...prev, modalidade: nextMode }));
    });
  }, [Boolean(data)]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const nextParams = new URLSearchParams();
    for (const [k, v] of fd.entries()) {
      if (v && k !== 'categoria') nextParams.set(k, String(v));
    }
    if (filters.q) nextParams.set('q', filters.q);
    if (filters.ordenar && filters.ordenar !== 'relevancia') nextParams.set('ordenar', filters.ordenar);

    const catVal = String(fd.get('categoria') || '');
    const basePath = catVal ? `/categoria/${encodeURIComponent(catVal)}` : '/catalogo';
    const qs = nextParams.toString();
    navigate(qs ? `${basePath}?${qs}` : basePath);
  };

  const handleSortChange = (nextSort) => {
    const nextParams = new URLSearchParams(window.location.search);
    if (nextSort && nextSort !== 'relevancia') nextParams.set('ordenar', nextSort);
    else nextParams.delete('ordenar');
    nextParams.delete('page');
    const qs = nextParams.toString();
    window.history.replaceState({}, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
    setPage(1);
    setFilters((prev) => ({ ...prev, ordenar: nextSort }));
  };

  const buildPageHref = (targetPage) => {
    const nextParams = new URLSearchParams(window.location.search);
    if (targetPage > 1) nextParams.set('page', String(targetPage));
    else nextParams.delete('page');
    const qs = nextParams.toString();
    return qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  };

  const handlePageChange = (targetPage) => {
    const nextUrl = buildPageHref(targetPage);
    window.history.replaceState({}, '', nextUrl);
    setPage(targetPage);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    toolbarRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const handleQuickAdd = (product, variant) => {
    cartStore.addItem({
      variant_id: variant.id,
      product_id: product.id,
      category_id: product.category_id,
      category_slug: product.category_slug,
      slug: product.slug,
      sku: variant.sku,
      name: product.name,
      color_name: variant.color_name,
      color_hex: variant.color_hex,
      size: variant.size,
      stock_mode: variant.stock_mode,
      stock_qty: variant.stock_qty,
      price_cents: variant.price_cents,
      lead_time_min_days: variant.lead_time_min_days,
      lead_time_max_days: variant.lead_time_max_days,
      product_kind: product.product_kind,
      prescription_required: Boolean(product.prescription_required),
      manipulation_days: Number(product.manipulation_days || 0),
      thumb_url: product.images?.[0]?.url_thumb || '',
    });
    showToast(`${product.name} (${variant.size}) adicionado à sacola`, { variant: 'success' });
    onOpenCart?.();
  };

  if (error) {
    return (
      <div className="container" style={{ paddingBlock: '3rem' }}>
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Erro ao carregar catálogo</Alert.Title>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      </div>
    );
  }

  if (!data) {
    return (
      <CatalogPageSkeleton
        statusNode={
          <ShimmeringText
            text="Carregando catálogo..."
            duration={1}
            color="var(--text-secondary)"
            shimmeringColor="var(--foreground)"
          />
        }
      />
    );
  }

  const categories = data.categories || [];
  const activeCategory = categories.find((c) => c.slug === filters.categoria);
  const title = activeCategory
    ? activeCategory.name
    : filters.modalidade === 'pronta_entrega_unai'
      ? 'Manipulado em Unaí - MG'
      : filters.q
        ? `Busca: "${filters.q}"`
        : 'Catálogo Completo';

  const colors = data.facets?.colors || [];
  const sizes = data.facets?.sizes || [];
  const pixBps = settings?.pix_discount_bps ?? 500;
  const allItems = data.items || [];
  const totalPages = Math.max(1, Math.ceil(allItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = allItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section className="container catalog-layout">
      <Card
        as="aside"
        className="filters-panel rounded-none border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-none"
        aria-label="Filtros do catálogo"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="display-heading" style={{ fontSize: '1.25rem' }}>
            Filtros
          </h2>
          <a
            href="/catalogo"
            style={{ fontSize: '0.8rem', color: 'var(--accent-primary-hover)', textDecoration: 'underline' }}
          >
            Limpar
          </a>
        </div>

        <form
          id="catalog-filters-form"
          onSubmit={handleFilterSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div>
            <label className="filter-group-title" htmlFor="f-categoria" style={{ display: 'block' }}>
              Categoria
            </label>
            <select
              id="f-categoria"
              name="categoria"
              className="filter-select"
              defaultValue={filters.categoria}
            >
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="filter-group-title" htmlFor="f-modalidade" style={{ display: 'block' }}>
              Disponibilidade
            </label>
            <select
              id="f-modalidade"
              name="modalidade"
              className="filter-select"
              value={filters.modalidade}
              onChange={(e) => {
                setPage(1);
                setFilters((prev) => ({ ...prev, modalidade: e.target.value }));
              }}
            >
              <option value="">Todas (Unaí + Encomenda)</option>
              <option value="pronta_entrega_unai">Manipulado em Unaí</option>
            </select>
          </div>

          <div>
            <label className="filter-group-title" htmlFor="f-genero" style={{ display: 'block' }}>
              Indicação
            </label>
            <select id="f-genero" name="genero" className="filter-select" defaultValue={filters.genero}>
              <option value="">Todas</option>
              <option value="unissex">Uso adulto</option>
              <option value="feminino">Uso feminino</option>
              <option value="masculino">Uso masculino</option>
            </select>
          </div>

          <div>
            <label className="filter-group-title" htmlFor="f-tamanho" style={{ display: 'block' }}>
              Apresentação
            </label>
            <select id="f-tamanho" name="tamanho" className="filter-select" defaultValue={filters.tamanho}>
              <option value="">Todas as apresentações</option>
              {sizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="filter-group-title" htmlFor="f-cor" style={{ display: 'block' }}>
              Embalagem
            </label>
            <select id="f-cor" name="cor" className="filter-select" defaultValue={filters.cor}>
              <option value="">Todas as embalagens</option>
              {colors.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="filter-group-title" htmlFor="f-preco" style={{ display: 'block' }}>
              Preço máximo
            </label>
            <select id="f-preco" name="max_price" className="filter-select" defaultValue={filters.max_price}>
              <option value="">Sem limite</option>
              <option value="10000">Até R$ 100,00</option>
              <option value="20000">Até R$ 200,00</option>
              <option value="30000">Até R$ 300,00</option>
            </select>
          </div>

          <Button type="submit" variant="secondary" fullWidth className="btn-dark rounded-sm font-semibold">
            Aplicar filtros
          </Button>
        </form>
      </Card>

      <div>
        <div className="catalog-toolbar" ref={toolbarRef}>
          <div>
            <h1 className="display-heading" style={{ fontSize: 'clamp(1.75rem,3vw,2.4rem)' }}>
              {title}
            </h1>
            <p id="catalog-count-label" style={{ margin: '0.2rem 0 0', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              {isFetching ? (
                <MatrixLoader variant="scan" label="Atualizando catálogo…" />
              ) : (
                `${data.total} ${data.total === 1 ? 'produto encontrado' : 'produtos encontrados'}`
              )}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
            <div className="t-tabs" id="catalog-mode-tabs" role="tablist" aria-label="Filtrar disponibilidade" ref={tabsRef}>
              <span className="t-tabs-pill" aria-hidden="true" />
              <button
                type="button"
                className="t-tab"
                role="tab"
                data-tab-value=""
                aria-selected={filters.modalidade === ''}
              >
                Todas
              </button>
              <button
                type="button"
                className="t-tab"
                role="tab"
                data-tab-value="pronta_entrega_unai"
                aria-selected={filters.modalidade === 'pronta_entrega_unai'}
              >
                Manipulado em Unaí
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label htmlFor="catalog-sort" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Ordenar:
              </label>
              <select
                id="catalog-sort"
                className="filter-select"
                style={{ width: 'auto', minWidth: '190px' }}
                value={filters.ordenar}
                onChange={(e) => handleSortChange(e.target.value)}
              >
                <option value="relevancia">Relevância</option>
                <option value="lancamentos">Lançamentos</option>
                <option value="menor_preco">Menor preço</option>
                <option value="maior_preco">Maior preço</option>
                <option value="mais_vendidos">Mais vendidos</option>
              </select>
            </div>
          </div>
        </div>

        {/* Pílulas rápidas de filtro mobile (inspirado Dafiti Sports) */}
        <div className="quick-filter-pills" role="group" aria-label="Filtros rápidos">
          <button
            type="button"
            className={`quick-pill-btn ${!filters.modalidade && !filters.tamanho && !filters.max_price && !filters.lancamento ? 'is-active' : ''}`}
            onClick={() => {
              setPage(1);
              setFilters((prev) => ({ ...prev, modalidade: '', tamanho: '', max_price: '', lancamento: '' }));
            }}
          >
            Todos
          </button>
          <button
            type="button"
            className={`quick-pill-btn ${filters.lancamento === 'true' ? 'is-active' : ''}`}
            onClick={() => {
              setPage(1);
              setFilters((prev) => ({ ...prev, lancamento: prev.lancamento === 'true' ? '' : 'true' }));
            }}
          >
            Lançamentos
          </button>
          <button
            type="button"
            className={`quick-pill-btn ${filters.max_price === '15000' ? 'is-active' : ''}`}
            onClick={() => {
              setPage(1);
              setFilters((prev) => ({ ...prev, max_price: prev.max_price === '15000' ? '' : '15000' }));
            }}
          >
            Até R$ 150
          </button>
          {[
            { slug: 'emagrecimento', label: 'Metabolismo' },
            { slug: 'dermocosmeticos', label: 'Skincare' },
            { slug: 'queda-capilar', label: 'Capilar' },
            { slug: 'sono-ansiedade', label: 'Sono' },
          ].map((cat) => (
            <button
              key={cat.slug}
              type="button"
              className={`quick-pill-btn ${filters.categoria === cat.slug ? 'is-active' : ''}`}
              onClick={() => navigate(`/categoria/${cat.slug}`)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div id="catalog-grid-slot">
          {isFetching ? (
            <ProductCardSkeleton count={6} />
          ) : pageItems.length ? (
            <div className="page-reveal">
              <div className="product-grid">
                {pageItems.map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    pixDiscountBps={pixBps}
                    onQuickAdd={handleQuickAdd}
                    sharedTransitionName={`cover-${p.slug}`}
                  />
                ))}
              </div>
              {totalPages > 1 ? (
                <div style={{ marginTop: '2rem' }}>
                  <CatalogPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                    buildHref={buildPageHref}
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <Card className="p-10 rounded-none border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-none text-center">
              <h2 className="display-heading" style={{ fontSize: '1.4rem' }}>
                Nenhum produto combinou com esses filtros
              </h2>
              <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 1.25rem' }}>
                Tente ampliar a apresentação, embalagem ou disponibilidade para ver todo o catálogo da Farmácia Colatto.
              </p>
              <Button
                type="button"
                variant="primary"
                className="rounded-sm font-semibold self-center"
                onPress={() => navigate('/catalogo')}
              >
                Ver todos os produtos
              </Button>
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
