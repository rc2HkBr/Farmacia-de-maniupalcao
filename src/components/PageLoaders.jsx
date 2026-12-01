import React from 'react';
import { Card } from '@heroui/react';

const MATRIX_CORNERS = new Set([0, 3, 12, 15]);
const MATRIX_RING = [1, 2, 7, 11, 14, 13, 8, 4];
const MATRIX_INNER = new Set([5, 6, 9, 10]);
const MATRIX_TWINKLE = [7, 2, 11, 5, 14, 9, 0, 12, 3, 15, 6, 10, 13, 1, 8, 4];
const MATRIX_DEFAULT_CYCLE = 1200;

function computeDotProps(idx, variant, rounded, cycle) {
  if (rounded && MATRIX_CORNERS.has(idx)) {
    return { className: 'is-gap' };
  }
  if (variant === 'scan') {
    const col = idx % 4;
    return { style: { '--d': String(Math.round(col * (cycle / 10))) } };
  }
  if (variant === 'twinkle') {
    return { style: { '--d': String(Math.round(MATRIX_TWINKLE[idx] * (cycle / 16))) } };
  }
  if (variant === 'orbit') {
    const k = MATRIX_RING.indexOf(idx);
    if (k !== -1) {
      return { style: { '--d': String(Math.round(k * (cycle / 8))) } };
    }
    return { style: { animation: 'none' } };
  }
  if (variant === 'pulse') {
    const ring = MATRIX_INNER.has(idx) ? 0 : 1;
    return { style: { '--d': String(Math.round(ring * (cycle * 0.16))) } };
  }
  return {};
}

/** Inline 4x4 matrix dot loader matching transitions.dev. */
export function MatrixLoader({ variant = 'scan', rounded = false, label }) {
  return (
    <span className="inline-flex items-center gap-2" role="status" aria-live="polite">
      <span className="t-matrix" data-variant={variant} data-rounded={rounded ? 'true' : undefined} aria-hidden="true">
        {Array.from({ length: 16 }, (_, idx) => {
          const props = computeDotProps(idx, variant, rounded, MATRIX_DEFAULT_CYCLE);
          return <i key={idx} {...props} />;
        })}
      </span>
      {label ? <span>{label}</span> : null}
    </span>
  );
}

/** 3:4 editorial product card placeholder matching ProductCard geometry. */
export function ProductCardSkeleton({ count = 4 }) {
  return (
    <div className="product-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="skel-product-card">
          <div className="skel-box skel-product-media" />
          <div className="skel-product-body">
            <div className="skel-box skel-line-sm" style={{ width: '42%' }} />
            <div className="skel-box skel-line" style={{ width: '88%' }} />
            <div className="skel-box skel-line" style={{ width: '64%' }} />
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.25rem' }}>
              <div className="skel-box skel-line" style={{ width: '38%', height: '16px' }} />
              <div className="skel-box skel-line-sm" style={{ width: '32%' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.2rem' }}>
              <div className="skel-box skel-circle" style={{ width: '16px', height: '16px' }} />
              <div className="skel-box skel-circle" style={{ width: '16px', height: '16px' }} />
              <div className="skel-box skel-circle" style={{ width: '16px', height: '16px' }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Full-bleed hero + trust strip + product grid skeleton matching HomePage. */
export function HomePageSkeleton({ statusNode }) {
  return (
    <div aria-busy="true" aria-label="Carregando vitrine Farmácia Colatto">
      <section className="skel-hero-wrap">
        <div className="skel-hero-scrim" aria-hidden="true" />
        <div className="container hero-overlay-content" style={{ display: 'grid', gap: '0.9rem', maxWidth: '720px', marginInline: 0 }}>
          <div className="skel-status-pill" style={{ justifySelf: 'start', background: 'rgba(17,17,17,0.72)', borderColor: 'rgba(255,255,255,0.2)', color: '#F5E6DF' }}>
            <MatrixLoader variant="scan" />
            <span>{statusNode || 'Carregando vitrine Farmácia Colatto…'}</span>
          </div>
          <div className="skel-box" style={{ width: 'min(420px, 85%)', height: 'clamp(42px, 6vw, 68px)' }} />
          <div className="skel-box" style={{ width: 'min(340px, 70%)', height: '16px' }} />
          <div className="skel-box" style={{ width: '190px', height: '48px', marginTop: '0.35rem' }} />
        </div>
      </section>

      <section className="trust-strip" aria-hidden="true">
        <div className="container trust-grid">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="trust-item" style={{ gap: '0.4rem' }}>
              <div className="skel-box" style={{ width: '74%', height: '14px' }} />
              <div className="skel-box skel-line-sm" style={{ width: '88%' }} />
            </div>
          ))}
        </div>
      </section>

      <section className="container section-block" aria-hidden="true">
        <div className="section-head">
          <div className="skel-box skel-line-lg" style={{ width: '230px' }} />
          <div className="skel-box skel-line" style={{ width: '110px' }} />
        </div>
        <ProductCardSkeleton count={4} />
      </section>
    </div>
  );
}

/** Catalog sidebar + toolbar + product grid skeleton matching CategoryPage. */
export function CatalogPageSkeleton({ statusNode }) {
  return (
    <section className="container catalog-layout" aria-busy="true" aria-label="Carregando catálogo">
      <Card className="filters-panel rounded-none border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-none" aria-hidden="true">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
          <div className="skel-box skel-line-lg" style={{ width: '90px' }} />
          <div className="skel-box skel-line-sm" style={{ width: '50px' }} />
        </div>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} style={{ display: 'grid', gap: '0.4rem' }}>
              <div className="skel-box skel-line-sm" style={{ width: '48%' }} />
              <div className="skel-box" style={{ height: '38px', width: '100%' }} />
            </div>
          ))}
          <div className="skel-box" style={{ height: '40px', width: '100%' }} />
        </div>
      </Card>

      <div>
        <div className="catalog-toolbar" style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'grid', gap: '0.45rem' }}>
            <div className="skel-box skel-line-xl" style={{ width: '240px' }} />
            <div className="skel-status-pill" style={{ justifySelf: 'start' }}>
              <MatrixLoader variant="scan" />
              <span>{statusNode || 'Carregando catálogo…'}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }} aria-hidden="true">
            <div className="skel-box" style={{ width: '260px', height: '38px' }} />
            <div className="skel-box" style={{ width: '190px', height: '38px' }} />
          </div>
        </div>
        <ProductCardSkeleton count={6} />
      </div>
    </section>
  );
}

/** 2-column PDP skeleton matching ProductPage gallery + options column. */
export function ProductPageSkeleton({ statusNode }) {
  return (
    <section className="container product-page-grid" aria-busy="true" aria-label="Carregando detalhes do produto">
      <div className="gallery-wrap" aria-hidden="true">
        <div className="skel-box skel-line" style={{ width: '240px', marginBottom: '0.5rem' }} />
        <div className="skel-box" style={{ aspectRatio: '3 / 4', width: '100%' }} />
        <div className="gallery-thumbs">
          {Array.from({ length: 3 }, (_, idx) => (
            <div key={idx} className="skel-box" style={{ aspectRatio: '3 / 4', width: '100%' }} />
          ))}
        </div>
      </div>

      <div className="product-info-col">
        <div className="skel-status-pill" style={{ justifySelf: 'start', alignSelf: 'flex-start' }}>
          <MatrixLoader variant="orbit" />
          <span>{statusNode || 'Carregando produto…'}</span>
        </div>

        <div style={{ display: 'grid', gap: '0.55rem' }} aria-hidden="true">
          <div className="skel-box" style={{ width: '150px', height: '24px' }} />
          <div className="skel-box skel-line-xl" style={{ width: '84%' }} />
          <div className="skel-box skel-line-sm" style={{ width: '48%' }} />
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBlock: '0.9rem',
            display: 'grid',
            gap: '0.45rem',
          }}
          aria-hidden="true"
        >
          <div className="skel-box skel-line-xl" style={{ width: '44%', height: '28px' }} />
          <div className="skel-box skel-line" style={{ width: '62%' }} />
        </div>

        <div style={{ display: 'grid', gap: '0.5rem' }} aria-hidden="true">
          <div className="skel-box skel-line-sm" style={{ width: '90px' }} />
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <div className="skel-box" style={{ width: '96px', height: '36px' }} />
            <div className="skel-box" style={{ width: '96px', height: '36px' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gap: '0.5rem' }} aria-hidden="true">
          <div className="skel-box skel-line-sm" style={{ width: '110px' }} />
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="skel-box" style={{ width: '54px', height: '40px' }} />
            ))}
          </div>
        </div>

        <div className="skel-box" style={{ height: '50px', width: '100%' }} aria-hidden="true" />
        <div className="skel-box" style={{ height: '110px', width: '100%' }} aria-hidden="true" />
      </div>
    </section>
  );
}

/** Centered card skeleton while verifying admin session cookie. */
export function AdminAuthSkeleton() {
  return (
    <main className="admin-login-wrap" aria-busy="true" aria-label="Verificando sessão administrativa">
      <Card className="admin-login-card rounded-none shadow-none">
        <div style={{ display: 'grid', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="brand-wordmark">
              cloth<span>Store</span>
            </div>
            <MatrixLoader variant="orbit" />
          </div>
          <div className="skel-status-pill" style={{ justifySelf: 'start' }}>
            <MatrixLoader variant="scan" />
            <span>Verificando sessão administrativa…</span>
          </div>
          <div className="skel-box" style={{ height: '38px', width: '100%' }} aria-hidden="true" />
          <div className="skel-box" style={{ height: '38px', width: '100%' }} aria-hidden="true" />
          <div className="skel-box" style={{ height: '42px', width: '100%' }} aria-hidden="true" />
        </div>
      </Card>
    </main>
  );
}

/** Admin dashboard/module skeleton matching KPI cards and data tables. */
export function AdminModuleSkeleton() {
  return (
    <div aria-busy="true" aria-label="Carregando módulo administrativo">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <div className="skel-box skel-line-lg" style={{ width: '240px', height: '28px' }} aria-hidden="true" />
        <div className="skel-status-pill">
          <MatrixLoader variant="scan" />
          <span>Carregando dados do módulo…</span>
        </div>
      </div>

      <div className="kpi-grid" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <Card key={i} className="kpi-card rounded-none shadow-none" style={{ display: 'grid', gap: '0.5rem' }}>
            <div className="skel-box skel-line-sm" style={{ width: '58%' }} />
            <div className="skel-box skel-line-xl" style={{ width: '74%', height: '30px' }} />
          </Card>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', gap: '1rem' }} aria-hidden="true">
        {Array.from({ length: 2 }, (_, idx) => (
          <Card key={idx} className="admin-panel rounded-none shadow-none" style={{ display: 'grid', gap: '0.75rem' }}>
            <div className="skel-box skel-line-lg" style={{ width: '48%' }} />
            {Array.from({ length: 4 }, (_, r) => (
              <div key={r} className="skel-box" style={{ height: '34px', width: '100%' }} />
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}

/** Tracking result placeholder shown while querying an order on TrackPage. */
export function TrackingResultSkeleton() {
  return (
    <Card
      className="mt-6 p-6 rounded-none border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-none"
      aria-busy="true"
      aria-label="Consultando rastreio do pedido"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
        <div style={{ display: 'grid', gap: '0.45rem' }}>
          <div className="skel-status-pill" style={{ justifySelf: 'start' }}>
            <MatrixLoader variant="pulse" />
            <span>Buscando histórico e código de rastreio…</span>
          </div>
          <div className="skel-box skel-line-lg" style={{ width: '210px' }} aria-hidden="true" />
        </div>
        <div style={{ display: 'grid', gap: '0.4rem', justifyItems: 'end' }} aria-hidden="true">
          <div className="skel-box" style={{ width: '96px', height: '24px' }} />
          <div className="skel-box skel-line" style={{ width: '80px' }} />
        </div>
      </div>

      <div style={{ display: 'grid', gap: '0.65rem', marginTop: '1rem' }} aria-hidden="true">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="skel-box" style={{ height: '44px', width: '100%' }} />
        ))}
      </div>
    </Card>
  );
}
