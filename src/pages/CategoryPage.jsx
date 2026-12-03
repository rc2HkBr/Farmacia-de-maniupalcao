import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Label, ListBox, Select } from '@heroui/react';
import { apiClient } from '../api/client.js';
import { navigate } from '../router.js';
import { cartStore } from '../store/cart.js';
import { initSlidingTabs, showToast } from '../utils/format.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { CatalogPagination } from '../components/AnimatedPagination.jsx';
import { CatalogPageSkeleton, MatrixLoader, ProductCardSkeleton } from '../components/PageLoaders.jsx';
import { ShimmeringText } from '@animate-ui/react/primitives/texts/shimmering';
import { brand, brandHelpers } from '../config/brand.js';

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
  const [filtersOpen, setFiltersOpen] = useState(false);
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
    setFiltersOpen(false);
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
      ? `Manipulado em ${brand.address.city} - ${brand.address.uf}`
      : filters.q
        ? `Busca: "${filters.q}"`
        : 'Catálogo Completo';

  const colors = data.facets?.colors || [];
  const sizes = data.facets?.sizes || [];
  const pixBps = settings?.pix_discount_bps ?? 0;
  const allItems = data.items || [];
  const totalPages = Math.max(1, Math.ceil(allItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = allItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section className="container catalog-layout">
      <Button
        type="button"
        variant="outline"
        className="catalog-filters-toggle font-semibold"
        aria-expanded={filtersOpen}
        aria-controls="catalog-filters-panel"
        onPress={() => setFiltersOpen((open) => !open)}
      >
        {filtersOpen ? 'Fechar filtros' : 'Filtros'}
      </Button>

      <Card
        as="aside"
        id="catalog-filters-panel"
        className={`filters-panel rounded-none border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-none${filtersOpen ? ' is-open' : ''}`}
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
          {/* Filtros do formulário: uncontrolled (defaultSelectedKey + name), lidos por FormData no submit. */}
          <Select
            name="categoria"
            className="w-full"
            defaultSelectedKey={filters.categoria || ''}
          >
            <Label className="filter-group-title" style={{ display: 'block' }}>
              Categoria
            </Label>
            <Select.Trigger className="filter-select">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="" textValue="Todas as categorias">Todas as categorias</ListBox.Item>
                {categories.map((c) => (
                  <ListBox.Item key={c.slug} id={c.slug} textValue={c.name}>
                    {c.name}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>

          <Select
            name="modalidade"
            className="w-full"
            selectedKey={filters.modalidade || ''}
            onSelectionChange={(key) => {
              setPage(1);
              setFilters((prev) => ({ ...prev, modalidade: String(key ?? '') }));
            }}
          >
            <Label className="filter-group-title" style={{ display: 'block' }}>
              Disponibilidade
            </Label>
            <Select.Trigger className="filter-select">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="" textValue={`Todas (${brand.address.city} + Encomenda)`}>Todas ({brand.address.city} + Encomenda)</ListBox.Item>
                <ListBox.Item id="pronta_entrega_unai" textValue={`Manipulado em ${brand.address.city}`}>Manipulado em {brand.address.city}</ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>

          <Select name="genero" className="w-full" defaultSelectedKey={filters.genero || ''}>
            <Label className="filter-group-title" style={{ display: 'block' }}>
              Indicação
            </Label>
            <Select.Trigger className="filter-select">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="" textValue="Todas">Todas</ListBox.Item>
                <ListBox.Item id="unissex" textValue="Uso adulto">Uso adulto</ListBox.Item>
                <ListBox.Item id="feminino" textValue="Uso feminino">Uso feminino</ListBox.Item>
                <ListBox.Item id="masculino" textValue="Uso masculino">Uso masculino</ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>

          <Select name="tamanho" className="w-full" defaultSelectedKey={filters.tamanho || ''}>
            <Label className="filter-group-title" style={{ display: 'block' }}>
              Apresentação
            </Label>
            <Select.Trigger className="filter-select">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="" textValue="Todas as apresentações">Todas as apresentações</ListBox.Item>
                {sizes.map((s) => (
                  <ListBox.Item key={s} id={s} textValue={s}>
                    {s}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>

          <Select name="cor" className="w-full" defaultSelectedKey={filters.cor || ''}>
            <Label className="filter-group-title" style={{ display: 'block' }}>
              Embalagem
            </Label>
            <Select.Trigger className="filter-select">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="" textValue="Todas as embalagens">Todas as embalagens</ListBox.Item>
                {colors.map((c) => (
                  <ListBox.Item key={c.name} id={c.name} textValue={c.name}>
                    {c.name}
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>

          <Select name="max_price" className="w-full" defaultSelectedKey={String(filters.max_price || '')}>
            <Label className="filter-group-title" style={{ display: 'block' }}>
              Preço máximo
            </Label>
            <Select.Trigger className="filter-select">
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="" textValue="Sem limite">Sem limite</ListBox.Item>
                <ListBox.Item id="10000" textValue="Até R$ 100,00">Até R$ 100,00</ListBox.Item>
                <ListBox.Item id="20000" textValue="Até R$ 200,00">Até R$ 200,00</ListBox.Item>
                <ListBox.Item id="30000" textValue="Até R$ 300,00">Até R$ 300,00</ListBox.Item>
              </ListBox>
            </Select.Popover>
          </Select>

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
                Manipulado em {brand.address.city}
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Select
                id="catalog-sort"
                aria-label="Ordenar produtos"
                selectedKey={filters.ordenar}
                onSelectionChange={(key) => handleSortChange(String(key))}
                style={{ width: 'auto', minWidth: '190px' }}
              >
                <Label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Ordenar:</Label>
                <Select.Trigger className="filter-select">
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="relevancia" textValue="Relevância">Relevância</ListBox.Item>
                    <ListBox.Item id="lancamentos" textValue="Lançamentos">Lançamentos</ListBox.Item>
                    <ListBox.Item id="menor_preco" textValue="Menor preço">Menor preço</ListBox.Item>
                    <ListBox.Item id="maior_preco" textValue="Maior preço">Maior preço</ListBox.Item>
                    <ListBox.Item id="mais_vendidos" textValue="Mais vendidos">Mais vendidos</ListBox.Item>
                  </ListBox>
                </Select.Popover>
              </Select>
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
              {['suplementos', 'higiene-bucal', 'infantil'].includes(categorySlug) ? (
                <>
                  <h2 className="display-heading" style={{ fontSize: '1.4rem' }}>
                    Estamos cadastrando esta categoria
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 1.25rem' }}>
                    Os produtos de {brand.shortName} chegam em breve. Fale com a equipe para saber a
                    disponibilidade e reservar o seu.
                  </p>
                  <div className="ck-actions-center">
                    <Button
                      type="button"
                      variant="primary"
                      className="rounded-sm font-semibold"
                      onPress={() =>
                        window.open(
                          brandHelpers.whatsappLink(
                            `Olá! Quero saber sobre os produtos da categoria ${
                              categorySlug === 'higiene-bucal'
                                ? 'Higiene Bucal'
                                : categorySlug === 'infantil'
                                  ? 'Infantil & Bebê'
                                  : 'Suplementos'
                            }.`
                          ),
                          '_blank',
                          'noopener,noreferrer'
                        )
                      }
                    >
                      Falar com a equipe
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-sm font-semibold"
                      onPress={() => navigate('/catalogo')}
                    >
                      Ver todos os produtos
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="display-heading" style={{ fontSize: '1.4rem' }}>
                    Nenhum produto combinou com esses filtros
                  </h2>
                  <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 1.25rem' }}>
                    Tente ampliar a apresentação, embalagem ou disponibilidade para ver todo o catálogo da {brand.name}.
                  </p>
                  <Button
                    type="button"
                    variant="primary"
                    className="rounded-sm font-semibold self-center"
                    onPress={() => navigate('/catalogo')}
                  >
                    Ver todos os produtos
                  </Button>
                </>
              )}
            </Card>
          )}
        </div>
      </div>
    </section>
  );
}
