import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from '../api/client.js';
import { cartStore } from '../store/cart.js';
import { formatBRL, showToast } from '../utils/format.js';
import { brand, brandHelpers, formatPhoneBR } from '../config/brand.js';
import { formatTime, resolveDutyNow, withDevDutyPreview } from '../utils/duty.js';
import { storeOpenStatus } from '../utils/storeHours.js';
import { DepartmentIcon } from '../components/MegaIcons.jsx';
import { HomePageSkeleton } from '../components/PageLoaders.jsx';
import { PreparationFlow } from '../components/PreparationFlow.jsx';

/**
 * Home "mega loja" (brand.layout === 'megastore'): banners, departamentos,
 * prateleiras com preço e botão de compra, plantão, avaliações e loja física.
 */

const WhatsIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="mega-ico">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
  </svg>
);

const Svg = ({ children }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mega-ico">
    {children}
  </svg>
);
const IcoTruck = () => <Svg><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z" /><circle cx="7" cy="18" r="1.6" /><circle cx="17.5" cy="18" r="1.6" /></Svg>;
const IcoStore = () => <Svg><path d="M4 9h16l-1-5H5L4 9Zm0 0v11h16V9M9 20v-6h6v6" /></Svg>;
const IcoCard = () => <Svg><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h4" /></Svg>;
const IcoFlask = () => <Svg><path d="M9 3h6M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" /><path d="M7.5 14h9" /></Svg>;
const IcoClock = () => <Svg><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>;
const IcoPin = () => <Svg><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></Svg>;
const IcoPhone = () => <Svg><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></Svg>;
const IcoArrow = ({ dir = 'right' }) => <Svg>{dir === 'right' ? <path d="m9 6 6 6-6 6" /> : <path d="m15 6-6 6 6 6" />}</Svg>;
const Stars = ({ value = 5 }) => (
  <span className="mega-stars" aria-label={`${value} de 5 estrelas`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <svg key={i} viewBox="0 0 24 24" aria-hidden="true" data-on={i <= Math.round(value) ? 'true' : 'false'}>
        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z" />
      </svg>
    ))}
  </span>
);

function firstAvailable(product) {
  return (product?.variants || []).find((v) => v.status === 'disponivel' && Number(v.stock_qty) > 0) || null;
}

function addToCart(product, variant) {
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
    product_kind: product.product_kind,
    prescription_required: Boolean(product.prescription_required),
    manipulation_days: Number(product.manipulation_days || 0),
    stock_mode: variant.stock_mode,
    stock_qty: variant.stock_qty,
    price_cents: variant.price_cents,
    lead_time_min_days: variant.lead_time_min_days,
    lead_time_max_days: variant.lead_time_max_days,
    thumb_url: product.images?.[0]?.url_thumb || '',
  });
}

function MegaProductCard({ product, maxNoInterest, pixBps, onAdded }) {
  const img = product.images?.[0] || {};
  const price = Number(product.min_price_cents || 0);
  const compareAt = Number(product.compare_at_price_cents || 0);
  const off = compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const variant = firstAvailable(product);
  const href = `/produto/${encodeURIComponent(product.slug)}`;
  const needsRx = Boolean(product.prescription_required);

  let tag = null;
  if (needsRx) tag = { text: 'Sob prescrição', tone: 'rx' };
  else if (product.sales_count >= 60) tag = { text: 'Mais vendido', tone: 'hot' };
  else if (product.is_new) tag = { text: 'Novidade', tone: 'new' };

  return (
    <article className="mega-card">
      <a href={href} className="mega-card__media" aria-label={`Ver ${product.name}`}>
        <img src={img.url_card || img.url_thumb || ''} alt={img.alt_text || product.name} loading="lazy" decoding="async" width="300" height="300" />
        {off > 0 ? <span className="mega-card__off">-{off}%</span> : null}
        {tag ? <span className={`mega-card__tag mega-card__tag--${tag.tone}`}>{tag.text}</span> : null}
      </a>
      <div className="mega-card__body">
        <span className="mega-card__cat">{product.category_name}</span>
        <h3 className="mega-card__name">
          <a href={href}>{product.name}</a>
        </h3>
        {variant?.size ? <span className="mega-card__size">{variant.size}</span> : null}
        <div className="mega-card__price">
          {off > 0 ? <s className="tabular-nums">{formatBRL(compareAt)}</s> : <span className="mega-card__from">a partir de</span>}
          <strong className="tabular-nums">{formatBRL(price)}</strong>
          <small className="tabular-nums">
            {pixBps > 0
              ? `${formatBRL(Math.round(price * (1 - pixBps / 10000)))} no Pix`
              : `ou ${maxNoInterest}x de ${formatBRL(Math.round(price / maxNoInterest))} sem juros`}
          </small>
        </div>
        {needsRx || !variant ? (
          <a href={href} className="mega-btn mega-btn--ghost mega-card__cta">
            {needsRx ? 'Ver como comprar' : 'Avise-me'}
          </a>
        ) : (
          <button
            type="button"
            className="mega-btn mega-btn--buy mega-card__cta"
            onClick={() => {
              addToCart(product, variant);
              showToast(`${product.name} na sacola`, { variant: 'success' });
              onAdded?.();
            }}
          >
            Adicionar
          </button>
        )}
      </div>
    </article>
  );
}

function Shelf({ id, eyebrow, title, href, linkLabel = 'Ver todos', products, cardProps }) {
  const trackRef = useRef(null);
  if (!products.length) return null;
  const scroll = (dir) => {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };
  return (
    <section className="mega-shelf container" aria-labelledby={`${id}-title`}>
      <header className="mega-head">
        <div>
          {eyebrow ? <span className="mega-eyebrow">{eyebrow}</span> : null}
          <h2 id={`${id}-title`} className="mega-title">{title}</h2>
        </div>
        <div className="mega-head__tools">
          {href ? <a href={href} className="mega-link">{linkLabel} →</a> : null}
          <button type="button" className="mega-arrow" aria-label="Anteriores" onClick={() => scroll(-1)}><IcoArrow dir="left" /></button>
          <button type="button" className="mega-arrow" aria-label="Próximos" onClick={() => scroll(1)}><IcoArrow /></button>
        </div>
      </header>
      <div className="mega-shelf__track" ref={trackRef}>
        {products.map((p) => (
          <MegaProductCard key={p.id} product={p} {...cardProps} />
        ))}
      </div>
    </section>
  );
}

function HeroCarousel({ slides }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (paused || slides.length < 2) return undefined;
    if (prefersReducedMotion) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), 6500);
    return () => clearInterval(id);
  }, [paused, prefersReducedMotion, slides.length]);

  return (
    <div
      className="mega-hero__carousel"
      role="region"
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.id}
          className={`mega-slide mega-slide--${s.tone}`}
          aria-hidden={i !== index}
          data-active={i === index ? 'true' : 'false'}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} de ${slides.length}`}
        >
          <div className="mega-slide__copy">
            <span className="mega-slide__kicker">{s.kicker}</span>
            <h2 className="mega-slide__title">
              {s.title} {s.em ? <em>{s.em}</em> : null}
            </h2>
            <p className="mega-slide__text">{s.text}</p>
            <div className="mega-slide__actions">
              <a href={s.cta.href} className="mega-btn mega-btn--light" tabIndex={i === index ? 0 : -1} {...(s.cta.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                {s.cta.icon}
                {s.cta.label}
              </a>
              {s.code ? <span className="mega-slide__code">Cupom <b>{s.code}</b></span> : null}
            </div>
          </div>
          <div className="mega-slide__media">
            {s.video && i === index ? (
              <>
                <video src={s.video} poster={s.image} autoPlay={!prefersReducedMotion} muted loop playsInline />
              </>
            ) : (
              <img src={s.image} alt={s.alt} loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : undefined} />
            )}
          </div>
        </div>
      ))}
      <div className="mega-hero__dots" role="tablist" aria-label="Escolher destaque">
        {slides.map((s, i) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Destaque ${i + 1}`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </div>
  );
}

export function MegaHome({ onOpenCart }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    apiClient
      .getHome((fresh) => active && setData(fresh))
      .then((res) => active && setData(res))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [attempt]);

  // Reavalia plantão e horário a cada minuto.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const catalog = useMemo(() => {
    const s = data?.sections || {};
    if (s.catalog?.length) return s.catalog;
    const seen = new Map();
    for (const list of Object.values(s)) {
      if (Array.isArray(list)) list.forEach((p) => p?.id && seen.set(p.id, p));
    }
    return [...seen.values()];
  }, [data]);

  if (error && !data) {
    return (
      <section className="container mega-error">
        <h1>Não foi possível carregar a vitrine.</h1>
        <p>{error}</p>
        <button type="button" className="mega-btn mega-btn--buy" onClick={() => { setError(''); setAttempt((a) => a + 1); }}>
          Tentar de novo
        </button>
      </section>
    );
  }
  if (!data) return <HomePageSkeleton />;

  const settings = data.settings || {};
  const pixBps = Number(settings.pix_discount_bps ?? 0);
  const maxNoInterest = Math.max(1, Math.min(3, Number(settings.max_installments ?? 3)));
  const cardProps = { pixBps, maxNoInterest, onAdded: onOpenCart };
  const categories = data.categories || [];
  const rep = brand.reputation || {};
  const inst = brand.copy.institutional || {};
  const social = brand.copy.social;
  const open = storeOpenStatus(brand.hours?.schema);
  const whatsOrder = brandHelpers.whatsappLink(`Olá! Vim pelo site da ${brand.name} e quero fazer um pedido.`);
  const mapsQuery = encodeURIComponent(`${brand.name}, ${brandHelpers.streetLine}, ${brand.address.city} - ${brand.address.uf}`);

  const bySales = [...catalog].sort((a, b) => Number(b.sales_count || 0) - Number(a.sales_count || 0));
  // Destaques escolhidos no admin (na ordem definida lá). Sem escolha, usa os mais vendidos.
  const featuredIds = Array.isArray(settings.home_featured_product_ids) ? settings.home_featured_product_ids : [];
  const featuredProducts = featuredIds.map((id) => catalog.find((p) => Number(p.id) === Number(id))).filter(Boolean);
  // Com poucos escolhidos, completa até 5 com os mais vendidos para a prateleira não ficar vazia.
  const SHELF_MIN = 5;
  const salesShelf = featuredProducts.length
    ? featuredProducts.length >= SHELF_MIN
      ? featuredProducts
      : [...featuredProducts, ...bySales.filter((p) => !featuredProducts.includes(p))].slice(0, SHELF_MIN)
    : bySales.slice(0, 10);
  const deals = catalog.filter((p) => Number(p.compare_at_price_cents) > Number(p.min_price_cents));
  const inCats = (...slugs) => catalog.filter((p) => slugs.includes(p.category_slug));
  const beauty = inCats('dermocosmeticos', 'queda-capilar');
  const wellness = inCats('imunidade-vitaminas', 'saude-esportiva', 'sono-ansiedade', 'emagrecimento');
  const natural = inCats('florais-homeopatia', 'sono-ansiedade');
  const dealsShelf = deals.length >= 3 ? deals : [...deals, ...bySales.filter((p) => !deals.includes(p))].slice(0, 8);

  const slides = [
    {
      id: 'receita',
      tone: 'green',
      kicker: `Manipulação em ${brand.address.city} desde ${brand.foundedYear}`,
      title: 'Sua receita manipulada',
      em: 'com orçamento no WhatsApp.',
      text: 'Mande a foto da receita. A farmacêutica confere e envia o valor. Você só paga se aprovar.',
      cta: { label: 'Enviar receita agora', href: '/enviar-receita' },
      image: '/assets/video/colatto-hero-preparo.webp',
      video: '/assets/video/colatto-hero-preparo.mp4',
      alt: `Preparo de fórmula na ${brand.name}`,
    },
    {
      id: 'cupom',
      tone: 'gold',
      kicker: 'Primeira compra no site',
      title: '10% OFF',
      em: 'para começar a se cuidar.',
      text: 'Válido na primeira compra acima de R$ 120. Use o cupom na sacola.',
      code: brand.copy.welcomeCoupon,
      cta: { label: 'Ver ofertas', href: '#ofertas' },
      image: '/assets/products/serum-vitamina-c-full.webp',
      alt: 'Sérum de vitamina C manipulado',
    },
    {
      id: 'entrega',
      tone: 'deep',
      kicker: `${brandHelpers.streetLine} · ${brand.address.district}`,
      title: 'Peça pelo WhatsApp',
      em: 'e receba em casa.',
      text: `Entrega em ${brand.address.city} ou retirada na loja, com estacionamento próprio.`,
      cta: { label: 'Pedir pelo WhatsApp', href: whatsOrder, external: true, icon: <WhatsIcon /> },
      image: '/assets/banners/colatto-fachada.webp',
      alt: `Fachada da ${brand.name}`,
    },
  ];

  const dutyStatus = resolveDutyNow(withDevDutyPreview(settings.duty));

  return (
    <div className="mega-home page-reveal">
      {/* HERO */}
      <section className="container mega-hero" aria-label="Destaques da farmácia">
        <HeroCarousel slides={slides} />
        <aside className="mega-hero__side">
          <a id="plantao" href="/plantao" className={`mega-side-card mega-side-card--duty ${dutyStatus.state === 'active' ? 'is-on' : ''}`}>
            <span className="mega-side-card__state">
              <span className="mega-dot" aria-hidden="true" />
              {dutyStatus.state === 'active' ? 'De plantão agora' : 'Plantão'}
            </span>
            <strong>
              {dutyStatus.state === 'active'
                ? dutyStatus.fullDay ? 'Aberto 24 horas hoje' : `Até ${formatTime(dutyStatus.shift.ends_at)}`
                : dutyStatus.state === 'later'
                  ? `Hoje a partir das ${formatTime(dutyStatus.shift.starts_at)}`
                  : 'Consultar plantão'}
            </strong>
            <small>Consulte datas e horários da Colatto.</small>
          </a>
          <a href={whatsOrder} target="_blank" rel="noopener noreferrer" className="mega-side-card mega-side-card--whats">
            <WhatsIcon />
            <strong>Peça pelo WhatsApp</strong>
            <small>Atendimento da farmácia, sem robô.</small>
          </a>
          <a href="/enviar-receita" className="mega-side-card mega-side-card--rx">
            <IcoFlask />
            <strong>Manipule sua receita</strong>
            <small>Orçamento em até 1 dia útil.</small>
          </a>
        </aside>
      </section>

      {/* BENEFÍCIOS */}
      <section className="container" aria-label="Vantagens">
        <ul className="mega-benefits">
          <li><IcoTruck /><span><strong>Entrega em {brand.address.city}</strong><small>Motoboy direto na sua casa</small></span></li>
          <li><IcoStore /><span><strong>Retire na loja</strong><small>Estacionamento próprio</small></span></li>
          <li><IcoCard /><span><strong>Até {maxNoInterest}x sem juros</strong><small>Pix, crédito ou débito</small></span></li>
          <li><IcoFlask /><span><strong>Farmacêutica no atendimento</strong><small>Tire dúvidas antes de comprar</small></span></li>
        </ul>
      </section>

      {/* DEPARTAMENTOS */}
      <section className="container mega-depts" aria-labelledby="mega-depts-title">
        <header className="mega-head">
          <h2 id="mega-depts-title" className="mega-title">Compre por departamento</h2>
          <a href="/catalogo" className="mega-link">Todos os produtos →</a>
        </header>
        <div className="mega-depts__grid">
          <a href="/enviar-receita" className="mega-dept-tile mega-dept-tile--rx">
            <span className="mega-dept-tile__icon"><DepartmentIcon slug="receita" /></span>
            <span>Manipular receita</span>
          </a>
          {categories.map((cat) => (
            <a key={cat.slug} href={`/categoria/${encodeURIComponent(cat.slug)}`} className="mega-dept-tile">
              <span className="mega-dept-tile__icon"><DepartmentIcon slug={cat.slug} /></span>
              <span>{cat.name}</span>
            </a>
          ))}
        </div>
      </section>

      <Shelf id="mais-vendidos" eyebrow={`Os favoritos de ${brand.address.city}`} title="Mais vendidos" href="/catalogo?ordenar=mais_vendidos" products={salesShelf} cardProps={cardProps} />

      {brand.copy.preparation?.steps?.length ? (
        <PreparationFlow preparation={brand.copy.preparation} compact aboutHref="/sobre#sobre-videos" />
      ) : null}

      {/* BANNERS DUPLOS */}
      <section className="container mega-duo" aria-label="Ofertas e serviços">
        <a href="/enviar-receita" className="mega-promo mega-promo--rx">
          <span className="mega-promo__kicker">Manipulação e homeopatia</span>
          <strong>Tem receita? A gente manipula.</strong>
          <small>Cápsulas, cremes, florais e homeopatia, conferidos pela farmacêutica.</small>
          <span className="mega-btn mega-btn--light">Enviar receita</span>
        </a>
        <a href="/catalogo" className="mega-promo mega-promo--local">
          <span className="mega-promo__kicker">Para quem mora em {brand.address.city}</span>
          <strong>R$ 5 OFF com o cupom {brand.copy.localCoupon}</strong>
          <small>Em compras acima de R$ 80 com entrega ou retirada em {brand.address.city}.</small>
          <span className="mega-btn mega-btn--dark">Aproveitar</span>
        </a>
      </section>

      <div id="ofertas" />
      <Shelf id="ofertas-shelf" eyebrow="Preço baixo" title="Ofertas da semana" href="/catalogo" products={dealsShelf} cardProps={cardProps} />
      <Shelf id="beleza" eyebrow="Dermocosméticos" title="Pele e cabelo" href="/categoria/dermocosmeticos" products={beauty} cardProps={cardProps} />
      <Shelf id="bem-estar" eyebrow="Suplementos e vitaminas" title="Saúde e bem-estar" href="/categoria/imunidade-vitaminas" products={wellness} cardProps={cardProps} />
      <Shelf id="natural" eyebrow="Florais e homeopatia" title="Cuidado natural" href="/categoria/florais-homeopatia" products={natural} cardProps={cardProps} />

      {/* REPUTAÇÃO */}
      {rep.reviews?.length ? (
        <section className="container mega-trust" aria-labelledby="mega-trust-title">
          <div className="mega-trust__score">
            <span className="mega-eyebrow">Avaliações no Google</span>
            <h2 id="mega-trust-title" className="mega-trust__num">
              {String(rep.googleRating).replace('.', ',')}
              <small>/5</small>
            </h2>
            <Stars value={rep.googleRating} />
            <p>{rep.googleReviewsCount} avaliações de clientes no Google Maps.</p>
            <a href={rep.googleUrl} target="_blank" rel="noopener noreferrer" className="mega-link">Ver no Google →</a>
            <ul className="mega-trust__awards">
              {inst.recognition ? (
                <li>
                  <a href={inst.recognition.source} target="_blank" rel="noopener noreferrer">
                    <strong>{inst.recognition.title}</strong>
                    <small>{inst.recognition.categories}</small>
                  </a>
                </li>
              ) : null}
              {inst.awardTitle ? (
                <li>
                  <a href={inst.award} target="_blank" rel="noopener noreferrer">
                    <strong>{inst.awardTitle}</strong>
                    <small>Farmácia de Manipulação</small>
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
          <div className="mega-trust__reviews">
            {rep.reviews.map((r) => (
              <figure key={r.author} className="mega-review">
                <Stars value={r.stars} />
                <blockquote>“{r.text}”</blockquote>
                <figcaption>
                  <span className="mega-review__avatar" aria-hidden="true">{r.author.charAt(0)}</span>
                  <span><strong>{r.author}</strong><small>Google · {r.when}</small></span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* LOJA FÍSICA */}
      <section className="container mega-store" aria-labelledby="mega-store-title">
        <div className="mega-store__photo">
          <img src={inst.storefrontPhoto || '/assets/banners/colatto-fachada.webp'} alt={`Fachada da ${brand.name} na ${brandHelpers.streetLine}`} loading="lazy" />
          <span className="mega-store__since">Desde {brand.foundedYear}</span>
        </div>
        <div className="mega-store__info">
          <span className="mega-eyebrow">Nossa loja</span>
          <h2 id="mega-store-title" className="mega-title">Venha nos visitar no Centro de {brand.address.city}</h2>
          <ul className="mega-store__list">
            <li><IcoPin /><span><strong>{brandHelpers.streetLine}, {brand.address.district}</strong><small>{brand.address.city}-{brand.address.uf} · CEP {brand.address.cep}</small></span></li>
            <li><IcoClock /><span><strong className={open.isOpen ? 'is-open' : ''}>{open.label}</strong><small>{brand.hours.full}</small></span></li>
            <li><IcoPhone /><span><strong>{brand.phones.join(' · ')}</strong><small>WhatsApp {formatPhoneBR(brand.whatsapp)}</small></span></li>
          </ul>
          <ul className="mega-chips" aria-label="Comodidades">
            {(brand.copy.about?.highlights || []).map((h) => <li key={h}>{h}</li>)}
          </ul>
          <div className="mega-store__actions">
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${mapsQuery}`} target="_blank" rel="noopener noreferrer" className="mega-btn mega-btn--buy">
              <IcoPin /> Como chegar
            </a>
            <a href={whatsOrder} target="_blank" rel="noopener noreferrer" className="mega-btn mega-btn--whats">
              <WhatsIcon /> Pedir pelo WhatsApp
            </a>
          </div>
        </div>
        <div className="mega-store__map">
          <iframe
            title={`Mapa: ${brand.name}`}
            src={`https://maps.google.com/maps?q=${mapsQuery}&z=16&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>

      {social?.items?.length ? (
        <section className="container mega-insta" aria-labelledby="mega-insta-title">
          <header className="mega-insta__header">
            <div>
              <h2 id="mega-insta-title" className="mega-title">Da Colatto no Instagram</h2>
              <p>Orientações da farmácia e histórias da Colatto em Unaí.</p>
            </div>
            <a href={social.profile} target="_blank" rel="noopener noreferrer" className="mega-insta__profile">
              {brand.instagram}
              <span aria-hidden="true">↗</span>
            </a>
          </header>
          <ul className="mega-insta__grid">
            {social.items.map((item) => (
              <li key={item.href}>
                <a href={item.href} target="_blank" rel="noopener noreferrer" className="mega-insta__post">
                  <img src={item.image} alt="" width="84" height="84" loading="lazy" />
                  <span className="mega-insta__copy">
                    <span className="mega-insta__tag">{item.tag}</span>
                    <strong>{item.title}</strong>
                  </span>
                  <span className="mega-insta__arrow" aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* CTA FINAL */}
      <section className="container mega-final" aria-label="Fale com a farmácia">
        <div>
          <strong>Não achou o que procura?</strong>
          <span>Temos muito mais na loja. Pergunte pelo WhatsApp e a equipe confere para você.</span>
        </div>
        <a href={whatsOrder} target="_blank" rel="noopener noreferrer" className="mega-btn mega-btn--whats mega-btn--lg">
          <WhatsIcon /> Falar com a farmácia
        </a>
      </section>
    </div>
  );
}

export default MegaHome;
