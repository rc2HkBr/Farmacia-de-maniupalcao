import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, Chip } from '@heroui/react';
import { apiClient } from '../api/client.js';
import { cartStore } from '../store/cart.js';
import { navigate } from '../router.js';
import { formatBRL, initAvatarGroupHover, showToast } from '../utils/format.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { PreparationFlow } from '../components/PreparationFlow.jsx';
import { MutedVideo } from '../components/MutedVideo.jsx';
import { HeroPackaging } from '../components/HeroPackaging.jsx';
import {
  EditorialFeature,
  FeaturedProducts,
  QualityDelivery,
  SocialHighlights,
} from '../components/PharmaSections.jsx';
import { AnimatedAccordion } from '../components/AnimatedAccordion.jsx';
import { HomePageSkeleton } from '../components/PageLoaders.jsx';
import { Link } from '../components/Link.jsx';
import { ShimmeringText } from '@animate-ui/react/primitives/texts/shimmering';
import { Shine } from '@animate-ui/react/primitives/effects/shine';
import { brand, brandHelpers } from '../config/brand.js';
import { getDutyMessage } from '../utils/duty.js';

const IconLeaf = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 4c-8 0-14 4-14 11a5 5 0 0 0 5 5c7 0 9-7 9-16Z" />
    <path d="M4 21c2-6 5-9 10-12" />
  </svg>
);
const IconFlask = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 3h6M10 3v6L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" />
    <path d="M7.5 14h9" />
  </svg>
);
const IconShield = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);
const IconTruck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 6h11v10H3zM14 9h4l3 3v4h-7z" />
    <circle cx="7" cy="18" r="1.6" />
    <circle cx="17.5" cy="18" r="1.6" />
  </svg>
);
const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12 4 4 10-10" />
  </svg>
);
const IconSpark = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
  </svg>
);

const GOALS = [
  { label: 'Emagrecer', hint: 'Metabolismo', href: '/categoria/emagrecimento', icon: <IconSpark /> },
  { label: 'Cuidar da pele', hint: 'Skincare', href: '/categoria/dermocosmeticos', icon: <IconLeaf /> },
  { label: 'Fortalecer os fios', hint: 'Capilar', href: '/categoria/queda-capilar', icon: <IconFlask /> },
  { label: 'Imunidade', hint: 'Vitaminas', href: '/categoria/imunidade-vitaminas', icon: <IconShield /> },
  { label: 'Dormir melhor', hint: 'Sono & humor', href: '/categoria/sono-ansiedade', icon: <IconLeaf /> },
];

const SERVICE_NOTES = [
  {
    title: 'Fórmula conferida por farmacêutica',
    text: 'Cada manipulação passa por dupla checagem de ativos, dose e compatibilidade antes de sair.',
  },
  {
    title: 'Orçamento em até 1 dia útil',
    text: 'Envie a receita pelo site, receba o valor pelo WhatsApp e aprove quando quiser.',
  },
  {
    title: `Retirada ou entrega em ${brand.address.city}`,
    text: `Retire na ${brandHelpers.streetLine}, ou receba em casa após a manipulação.`,
  },
];

const TESTIMONIAL_AVATAR_COLORS = [
  'var(--accent-primary)',
  'var(--accent-terracotta)',
  'var(--accent-amber)',
  'var(--text-secondary)',
  'var(--accent-electric-ink)',
];

const FAQ_ITEMS = [
  {
    id: 'faq-receita',
    title: 'Como envio minha receita e recebo o orçamento?',
    content:
      'Fotografe ou anexe o PDF da receita em /enviar-receita, informe seus dados e envie. Nossa farmacêutica confere a prescrição, monta o orçamento e responde pelo WhatsApp em até 1 dia útil. Você aprova antes de qualquer pagamento.',
  },
  {
    id: 'faq-manipulado',
    title: `As fórmulas são manipuladas em ${brand.address.city}?`,
    content:
      `Sim. A manipulação é feita na ${brand.name}, na ${brandHelpers.streetLine}, ${brand.address.district}, com controle de qualidade e registro de lote. Fórmulas prontas do catálogo também podem ser retiradas ou entregues em ${brand.address.city}.`,
  },
  ...(brand.copy.capsuleFaq ? [brand.copy.capsuleFaq] : []),
  {
    id: 'faq-pagamento',
    title: 'Quais formas de pagamento vocês aceitam?',
    content:
      'Pix, cartão de crédito, débito e dinheiro na retirada. O orçamento da receita é enviado pelo WhatsApp com as opções e a validade. Não cobramos nada antes da sua aprovação.',
  },
  {
    id: 'faq-retirada',
    title: 'Quando posso retirar ou receber meu pedido?',
    content:
      `A equipe informa o prazo de preparo e as opções de retirada ou entrega no orçamento. Se escolher retirar, aguarde a confirmação pelo WhatsApp e vá à farmácia na ${brandHelpers.streetLine}.`,
  },
  {
    id: 'faq-entrega',
    title: `Vocês entregam fora de ${brand.address.city}?`,
    content:
      brand.shipping?.localOnly
        ? `Entregamos somente em ${brand.address.city}, por motoboy, após a fórmula ficar pronta. Para outras cidades, fale com a equipe pelo WhatsApp para verificar a possibilidade.`
        : `Enviamos para todo o Brasil pelos Correios com rastreamento. O prazo de manipulação é somado ao prazo de transporte. Para ${brand.address.city}, a entrega é feita por motoboy após a fórmula ficar pronta.`,
  },
];

const pharmaPreparation = brand.copy.behindTheScenes
  ? {
      eyebrow: brand.copy.behindTheScenes.eyebrow,
      title: brand.copy.behindTheScenes.title,
      intro: brand.copy.behindTheScenes.text,
      steps: (brand.copy.behindTheScenes.items || []).map((item, index) => ({
        id: `preparo-${index + 1}`,
        number: String(index + 1).padStart(2, '0'),
        title: item.title,
        shortTitle: item.shortTitle,
        text: item.text,
        video: item.video,
        poster: item.poster,
      })),
      cta: { label: 'Enviar receita para orçamento', href: '/enviar-receita' },
      sound: true,
      note: 'Vídeos gravados na Pharma Flora, em Unaí-MG.',
    }
  : null;

function pickAvailableVariant(product) {
  return (
    (product?.variants || []).find((v) => v.status === 'disponivel' && Number(v.stock_qty) > 0) ||
    (product?.variants || [])[0] ||
    null
  );
}

export function HomePage({ onOpenCart }) {
  const compactHome = brand.slug === 'pharmaflora';
  const ProtocolPanel = compactHome || brand.copy.editorialHero ? 'details' : 'div';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [protocolSlots, setProtocolSlots] = useState([null, null, null]);
  const [catalogAttempt, setCatalogAttempt] = useState(0);
  const avatarGroupRef = useRef(null);

  useEffect(() => {
    let active = true;
    apiClient
      .getHome((fresh) => {
        if (active) setData(fresh);
      })
      .then((res) => {
        if (!active) return;
        setData(res);
        const pool = res.sections?.protocolFormulas || [];
        if (pool.length >= 3) {
          setProtocolSlots([pool[0]?.id || null, pool[1]?.id || null, pool[2]?.id || null]);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      });

    return () => {
      active = false;
    };
  }, [catalogAttempt]);

  useEffect(() => {
    if (!data) return;
    if (avatarGroupRef.current) initAvatarGroupHover(avatarGroupRef.current);
  }, [data]);

  const protocolFormulas = data?.sections?.protocolFormulas || [];
  const careTrio = data?.sections?.careTrio || [];
  const testimonials = brand.copy.testimonials || [];
  const protocolSelection = useMemo(() => {
    return protocolSlots.map((id) => protocolFormulas.find((p) => Number(p.id) === Number(id)) || null);
  }, [protocolSlots, protocolFormulas]);

  const protocolDistinct = new Set(protocolSelection.filter(Boolean).map((p) => Number(p.id))).size;

  const protocolTotalCents = useMemo(() => {
    return protocolSelection.reduce((sum, p) => {
      const v = pickAvailableVariant(p);
      return sum + Number(v?.price_cents || p?.min_price_cents || 0);
    }, 0);
  }, [protocolSelection]);

  const protocolDiscountCents =
    protocolDistinct === 3 ? Math.round(protocolTotalCents * 0.1) : 0;

  const addVariantToBag = (product, variant, toastMsg) => {
    if (!product || !variant) return;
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
    showToast(toastMsg || 'Produto adicionado à sacola!', { variant: 'success' });
  };

  const quickAddToCart = (product, variant) => {
    addVariantToBag(product, variant, 'Produto adicionado à sacola!');
    onOpenCart?.();
  };

  const handleProtocolChange = (slotIdx, productId) => {
    setProtocolSlots((prev) => prev.map((id, idx) => (idx === slotIdx ? Number(productId) : id)));
  };

  const handleAddProtocol = () => {
    if (protocolDistinct < 3) {
      showToast('Escolha 3 fórmulas diferentes para fechar o protocolo.', { variant: 'danger' });
      return;
    }
    for (const product of protocolSelection) {
      const variant = pickAvailableVariant(product);
      if (product && variant) {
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
    }
    showToast('Protocolo adicionado com 10% de desconto!', { variant: 'success' });
    onOpenCart?.();
  };

  const heroMedia = brand.copy.heroMedia;
  const editorialHero = brand.copy.editorialHero;
  const institutional = brand.copy.institutional;
  const dutyMessage = getDutyMessage(data?.settings?.duty);
  const dutyPillVisible = dutyMessage?.tone === 'active' || dutyMessage?.tone === 'today';

  const pixBps = Number(data?.settings?.pix_discount_bps ?? 0);
  const maxNoInterest = Math.min(3, Number(data?.settings?.max_installments ?? 3));
  const bestsellers = data?.sections?.bestsellers || [];
  const launches = data?.sections?.launches || [];
  const heroBanner = data?.banners?.[0] || {};
  const claimedSharedSlugs = new Set();
  const claimSharedName = (slug) => {
    if (!slug || claimedSharedSlugs.has(slug)) return undefined;
    claimedSharedSlugs.add(slug);
    return `cover-${slug}`;
  };

  return (
    <div className="page-reveal">
      <section className={`colatto-hero${compactHome ? ' pharma-home-hero' : ''}${editorialHero ? ' colatto-hero--editorial' : ''}`} aria-label={`${brand.name} — manipulação em ${brand.address.city}`}>
        <div className="container colatto-hero-inner">
          <div className="colatto-hero-copy">
            {dutyPillVisible && (
              <p className="duty-pill" role="status">
                <span className="duty-pill__dot" aria-hidden="true" />
                {dutyMessage.text}
              </p>
            )}
            <p className="colatto-kicker">
              {editorialHero
                ? `Farmácia Colatto · Desde ${brand.foundedYear}`
                : brand.copy.kicker || `Farmácia de manipulação · ${brandHelpers.cityUfDash}`}
            </p>
            {!compactHome && brand.copy.story?.badge && (
              <Link href="/sobre" className="pharma-hero-award">
                {brand.copy.story.badge}
              </Link>
            )}
            <h1 className="colatto-title">
              {brand.copy.heroTitle.lead} <em>{brand.copy.heroTitle.emphasis}</em>
            </h1>
            <p className="colatto-sub">
              {brand.copy.heroIntro || (
                <>
                  Envie sua receita, receba o orçamento pelo WhatsApp e retire na {brandHelpers.streetLine}.
                  Manipulação sob medida, controle de qualidade e acompanhamento farmacêutico em cada etapa.
                </>
              )}
            </p>
            <div className="colatto-actions">
              <Shine asChild loop loopDelay={1800} color="var(--text-on-accent)" opacity={0.16}>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="font-semibold"
                  onPress={() =>
                    navigate('/enviar-receita', { transitionTypes: ['push', 'nav-forward'] })
                  }
                >
                  <span>{compactHome ? 'Enviar receita' : 'Enviar receita para orçamento'}</span>
                </Button>
              </Shine>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="font-semibold"
                onPress={() => navigate('/catalogo', { transitionTypes: ['push', 'nav-forward'] })}
              >
                {compactHome || editorialHero ? 'Ver catálogo' : 'Ver fórmulas prontas'}
              </Button>
            </div>
            {editorialHero ? (
              <div className="colatto-hero-links">
                <p className="colatto-hero-note"><IconCheck /> Orçamento sem compromisso</p>
              </div>
            ) : compactHome ? (
              <p className="colatto-proof pharma-home-note">
                Orçamento sem compromisso · Retirada ou entrega em {brand.address.city}
              </p>
            ) : (
              <ul className="colatto-proof" aria-label="Compromissos da farmácia">
                <li>
                  <IconCheck /> Responsável técnico(a) farmacêutico(a)
                </li>
                <li>
                  <IconCheck /> Orçamento sem compromisso
                </li>
                <li>
                  <IconCheck /> Retirada ou entrega em {brand.address.city}
                </li>
              </ul>
            )}
          </div>

          {editorialHero ? (
            <figure className="colatto-hero-scene">
              <img
                src={institutional.storefrontPhoto}
                alt="Fachada da Farmácia Colatto na Rua São José, em Unaí"
                width="1280"
                height="620"
                fetchPriority="high"
              />
              <figcaption className="colatto-hero-scene__caption">
                <a href={institutional.maps} target="_blank" rel="noopener noreferrer">
                  {brandHelpers.streetLine}, {brand.address.district}
                  <span>Ver no mapa</span>
                </a>
                <a href={institutional.video} className="colatto-hero-video-link" target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5v14l11-7z" fill="currentColor" />
                  </svg>
                  Conheça a loja em vídeo
                </a>
              </figcaption>
            </figure>
          ) : heroMedia ? (
            <figure className={heroMedia.package ? 'colatto-hero-media pharma-hero-feature pharma-hero-feature--pack' : 'colatto-hero-media pharma-hero-feature'}>
              {heroMedia.package ? (
                <HeroPackaging />
              ) : (
                <MutedVideo
                  src={heroMedia.video}
                  poster={heroMedia.poster}
                  videoClassName="pharma-hero-video"
                  autoPlay
                  loop
                  ariaLabel={heroMedia.caption}
                />
              )}
              {!heroMedia.package && <figcaption>{heroMedia.caption}</figcaption>}
            </figure>
          ) : (
            <div className="colatto-hero-media">
              <picture>
                {heroBanner.image_mobile_url ? (
                  <source media="(max-width: 767px)" srcSet={heroBanner.image_mobile_url} />
                ) : null}
                <img
                  src={heroBanner.image_desktop_url || '/assets/banners/hero-desktop.webp'}
                  alt={`Fórmulas e cuidados da ${brand.name}`}
                  width="960"
                  height="1200"
                  fetchPriority="high"
                />
              </picture>
              {brand.foundedYear ? (
                <div className="colatto-hero-seal" aria-hidden="true">
                  <strong>{Math.max(1, new Date().getFullYear() - Number(brand.foundedYear))}</strong>
                  <span>anos</span>
                </div>
              ) : null}
              <div className="colatto-floating-card colatto-floating-card--top">
                <IconShield />
                <strong>Manipulação própria</strong>
                <span>Feita na farmácia, em Unaí</span>
              </div>
              <div className="colatto-floating-card colatto-floating-card--bottom">
                <IconTruck />
                <strong>Delivery em Unaí</strong>
                <span>Motoboy após a manipulação</span>
              </div>
            </div>
          )}
        </div>
        {editorialHero ? (
          <div className="colatto-hero-local">
            <div className="container colatto-hero-local__inner">
              <span><IconShield /> Manipulação feita em Unaí</span>
              <span><IconTruck /> Retirada ou entrega em Unaí</span>
              <a href="#footer-slot">{brandHelpers.streetLine}, {brand.address.district}</a>
            </div>
          </div>
        ) : null}
      </section>

      {institutional?.recognition ? (
        <section className="container colatto-recognition" aria-labelledby="colatto-recognition-title">
          <IconShield />
          <div>
            <h2 id="colatto-recognition-title">{institutional.recognition.title}</h2>
            <p>{institutional.recognition.categories}</p>
          </div>
          <a href={institutional.recognition.source} target="_blank" rel="noopener noreferrer">
            Consultar lista oficial
          </a>
        </section>
      ) : null}

      {error ? (
        <section className="section-block container" aria-label="Vitrine">
          <Alert status="danger">
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>A vitrine está temporariamente indisponível</Alert.Title>
              <Alert.Description>
                <Button variant="outline" onPress={() => {
                  setError('');
                  setCatalogAttempt((attempt) => attempt + 1);
                }}>
                  Tentar novamente
                </Button>
              </Alert.Description>
            </Alert.Content>
          </Alert>
        </section>
      ) : !data ? <HomePageSkeleton statusNode={<ShimmeringText text="Carregando fórmulas…" wave />} /> : null}

      {/* Mais vendidos */}
      {bestsellers.length > 0 ? (
        <section className="section-block section-block--tight container">
          <div className="section-head">
            <div>
              {!compactHome && <span className="eyebrow">Favoritos da farmácia</span>}
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Mais vendidos
              </h2>
              {!compactHome && <p>Fórmulas prontas que mais saem em {brand.address.city}, com retirada ou entrega após a manipulação.</p>}
            </div>
            <Link href={compactHome ? '/catalogo' : '/catalogo?ordenar=mais_vendidos'} className="section-link">
              {compactHome ? 'Ver todos' : 'Ver ranking'}
            </Link>
          </div>
          {compactHome && (
            <nav className="pharma-home-categories" aria-label="Categorias do catálogo">
              {GOALS.map(({ href, hint }) => <Link href={href} key={href}>{hint}</Link>)}
            </nav>
          )}
          <div className="product-grid" id="grid-bestsellers">
            {bestsellers.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                pixDiscountBps={pixBps}
                maxNoInterest={maxNoInterest}
                onQuickAdd={quickAddToCart}
                sharedTransitionName={claimSharedName(p.slug)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {brand.copy.preparation?.steps?.length ? (
        <PreparationFlow
          preparation={brand.copy.preparation}
          compact={Boolean(editorialHero)}
          aboutHref={brand.copy.institutional ? '/sobre#sobre-videos' : undefined}
        />
      ) : null}

      {!compactHome && (
        <>
          {/* Atalhos por objetivo */}
          <section className="container" aria-label="Encontre por objetivo" style={{ paddingTop: '1.6rem' }}>
            <div className="section-head">
              <div>
                <span className="eyebrow">Comece por aqui</span>
                <h2 className="section-title" style={{ marginTop: '0.5rem' }}>
                  Qual é o seu objetivo?
                </h2>
                <p className="colatto-goals-sub">
                  Escolha o que você quer cuidar agora e veja as fórmulas certas para cada fase.
                </p>
              </div>
              <Link href="/catalogo" className="section-link">
                Ver catálogo completo
              </Link>
            </div>
            <div className="colatto-goals">
              {GOALS.map((goal, index) => (
                <Link key={goal.href} href={goal.href} className="colatto-goal">
                  <span className="colatto-goal-index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="colatto-goal-icon">{goal.icon}</span>
                  <span className="colatto-goal-copy">
                    <strong>{goal.label}</strong>
                    <span>{goal.hint}</span>
                  </span>
                  <span className="colatto-goal-arrow" aria-hidden="true">
                    <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
                      <path
                        d="M4 10h11M10.5 5.5 15 10l-4.5 4.5"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* Envie sua receita */}
          <section className="container" aria-label="Envie sua receita">
            <div className="colatto-rx-band">
              <div>
                <p className="colatto-kicker">Receita & orçamento</p>
                <h2>
                  Tem uma receita?
                  <br />
                  A gente cuida do resto.
                </h2>
                <p>
                  Fotografe a receita ou envie o PDF. A farmacêutica confere a prescrição, calcula o valor
                  e responde pelo WhatsApp. Você só paga se aprovar.
                </p>
                <div className="colatto-actions">
                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    className="font-semibold"
                    onPress={() =>
                      navigate('/enviar-receita', { transitionTypes: ['push', 'nav-forward'] })
                    }
                  >
                    Enviar minha receita
                  </Button>
                  <a
                    className="btn btn-outline"
                    href={`https://wa.me/${String(data?.settings?.whatsapp || brand.whatsapp).replace(/\D+/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Falar no WhatsApp
                  </a>
                </div>
              </div>
              <ol className="colatto-steps" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                <li className="colatto-step">
                  <span className="colatto-step-number">1</span>
                  <div>
                    <strong>Envie a receita</strong>
                    <span>Foto nítida ou PDF, com seu nome e contato.</span>
                  </div>
                </li>
                <li className="colatto-step">
                  <span className="colatto-step-number">2</span>
                  <div>
                    <strong>Receba o orçamento</strong>
                    <span>Valor, prazo de manipulação e opções de entrega.</span>
                  </div>
                </li>
                <li className="colatto-step">
                  <span className="colatto-step-number">3</span>
                  <div>
                    <strong>Aprove e retire</strong>
                    <span>Pagamento no Pix, cartão ou na retirada.</span>
                  </div>
                </li>
              </ol>
            </div>
          </section>
        </>
      )}

      {/* Protocolo 3 fórmulas */}
      {protocolFormulas.length >= 3 ? (
        <section id="monte-seu-protocolo" className="section-block container" aria-label="Monte seu protocolo">
          <ProtocolPanel className={compactHome || editorialHero ? 'colatto-protocol pharma-home-protocol' : 'colatto-protocol'}>
            {compactHome || editorialHero ? (
              <summary>Monte seu protocolo com 3 fórmulas</summary>
            ) : (
              <>
                <span className="eyebrow">Compre junto</span>
                <h2 className="display-heading" style={{ margin: '0.5rem 0 0' }}>Monte seu protocolo</h2>
              </>
            )}
            <p style={{ color: 'var(--text-secondary)', maxWidth: '56ch', marginTop: '0.6rem' }}>
              Escolha 3 fórmulas diferentes e receba 10% de desconto automático na sacola. Ideal para
              rotinas de pele, sono, imunidade ou performance.
            </p>
            <div className="colatto-protocol-grid">
              {[0, 1, 2].map((slot) => (
                <div key={slot} className="colatto-protocol-slot">
                  <label htmlFor={`protocol-slot-${slot}`}>Fórmula {slot + 1}</label>
                  <select
                    id={`protocol-slot-${slot}`}
                    value={protocolSlots[slot] || ''}
                    onChange={(e) => handleProtocolChange(slot, e.target.value)}
                  >
                    {protocolFormulas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatBRL(p.min_price_cents)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div className="colatto-protocol-total">
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                  {protocolDistinct === 3
                    ? `3 fórmulas · desconto de ${formatBRL(protocolDiscountCents)}`
                    : 'Escolha 3 fórmulas diferentes para ativar o desconto'}
                </span>
                <strong style={{ display: 'block' }}>
                  {formatBRL(
                    protocolDistinct === 3
                      ? protocolTotalCents - protocolDiscountCents
                      : protocolTotalCents
                  )}
                </strong>
              </div>
              <Button
                type="button"
                variant="primary"
                size="lg"
                isDisabled={protocolDistinct < 3}
                className="font-semibold"
                onPress={handleAddProtocol}
              >
                Adicionar protocolo
              </Button>
            </div>
          </ProtocolPanel>
        </section>
      ) : null}

      {pharmaPreparation ? <PreparationFlow preparation={pharmaPreparation} /> : null}

      {brand.copy.editorial ? <EditorialFeature content={brand.copy.editorial} /> : null}

      {/* Rotina de cuidado */}
      {!compactHome && !brand.copy.editorial && careTrio.length > 0 ? (
        <section className="section-block container" aria-label={`Rotina de cuidado ${brand.shortName}`}>
          <div className="section-head">
            <div>
              <span className="eyebrow">Curadoria {brand.shortName}</span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Uma rotina de cuidado simples
              </h2>
              <p>Sérum, hidratação e shampoo manipulados para começar sem exagerar em etapas.</p>
            </div>
            <a href="/categoria/dermocosmeticos" className="section-link">
              Ver skincare
            </a>
          </div>
          <div className="colatto-editorial">
            <div className="colatto-editorial-media">
              <img
                src="/assets/banners/hero-mobile.webp"
                alt={`Produtos de skincare e fórmulas da ${brand.name}`}
                width="720"
                height="900"
                loading="lazy"
              />
            </div>
            <div className="colatto-editorial-copy">
              <h2>Ativos que fazem sentido para a sua pele.</h2>
              <p>
                Nossa curadoria combina ativos consagrados com fórmulas manipuladas na dose certa.
                Nada de promessa milagrosa: cuidado diário, textura leve e orientação farmacêutica.
              </p>
              <ul className="colatto-checks">
                <li><IconCheck /> Vitamina C estabilizada e ácido hialurônico</li>
                <li><IconCheck /> Sem fragrância e com teste de tolerância</li>
                <li><IconCheck /> Rotina para pele sensível, oleosa ou madura</li>
              </ul>
              <div className="colatto-note">
                Em dúvida sobre qual fórmula usar? Envie uma mensagem para a farmacêutica antes de
                comprar. A avaliação inicial é gratuita.
              </div>
              <div className="colatto-facts" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
                {careTrio.slice(0, 3).map((p) => (
                  <Link key={p.id} href={`/produto/${encodeURIComponent(p.slug)}`} className="colatto-fact">
                    <strong>{p.name}</strong>
                    <span>A partir de {formatBRL(p.min_price_cents)}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {!compactHome && brand.copy.featured ? <FeaturedProducts content={brand.copy.featured} /> : null}
      {!compactHome && brand.copy.qualityDelivery ? <QualityDelivery content={brand.copy.qualityDelivery} /> : null}

      {/* Lançamentos */}
      {!compactHome && launches.length > 0 ? (
        <section className="section-block section-block--tight container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Novidades</span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Chegando na farmácia
              </h2>
            </div>
            <a href="/catalogo?lancamento=true" className="section-link">
              Ver todos
            </a>
          </div>
          <div className="product-grid" id="grid-launches">
            {launches.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                pixDiscountBps={pixBps}
                maxNoInterest={maxNoInterest}
                onQuickAdd={quickAddToCart}
                sharedTransitionName={claimSharedName(p.slug)}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Serviço */}
      {!compactHome && <section className="service-band" aria-label="Como funciona a manipulação">
        <div className="container service-grid">
          {SERVICE_NOTES.map((note) => (
            <div key={note.title} className="service-item">
              <h3>{note.title}</h3>
              <p>{note.text}</p>
            </div>
          ))}
        </div>
      </section>}


      {brand.copy.institutional ? (
        <section className="section-block section-block--tight container" aria-labelledby="duty-title">
          <div className="colatto-duty">
            <div className="colatto-duty__copy">
              <span className="eyebrow">Plantão</span>
              <h2 id="duty-title" className="section-title">Plantão em {brand.address.city}</h2>
              <p>
                A escala é atualizada pela equipe. Confirme a data e o horário antes de sair de casa
                — o atendimento de plantão pode mudar em feriados.
              </p>
              <a
                className="btn btn-outline"
                href={brandHelpers.whatsappLink('Olá! Quero confirmar o plantão da Farmácia Colatto.')}
                target="_blank"
                rel="noopener noreferrer"
              >
                Consultar plantão no WhatsApp
              </a>
            </div>

            <div className={`colatto-duty__card${dutyMessage?.tone === 'active' ? ' is-active' : ''}`}>
              <span className="colatto-duty__status" aria-hidden="true">
                <span className="colatto-duty__dot" />
                {dutyMessage?.tone === 'active' ? 'Aberto agora' : 'Escala de plantão'}
              </span>
              <strong>
                {dutyMessage?.text || `Consulte a equipe para confirmar o próximo plantão da ${brand.shortName}.`}
              </strong>
              <span className="colatto-duty__note">
                Fora do horário de plantão, deixe sua mensagem no WhatsApp. A equipe responde no
                próximo período de atendimento.
              </span>
              <a href="#footer-slot">Ver endereço e horários</a>
            </div>
          </div>
        </section>
      ) : null}

      {/* Sobre a farmácia */}
      {!brand.copy.story && brand.copy.about ? (
        <section className="section-block container about-block" aria-labelledby="about-title">
          <div className="about-grid">
            <div>
              <span className="eyebrow">{brand.copy.about.eyebrow || 'Sobre nós'}</span>
              <h2 id="about-title" className="section-title" style={{ marginTop: '0.6rem' }}>
                {brand.copy.about.title || `Conheça a ${brand.name}`}
              </h2>
            </div>
            <div className="about-body">
              {(brand.copy.about.paragraphs || []).map((paragraph) => (
                <p key={paragraph.slice(0, 32)}>{paragraph}</p>
              ))}
              {brand.copy.institutional?.awardTitle ? (
                <p>
                  {brand.copy.institutional.awardTitle} no segmento Farmácia de Manipulação.{' '}
                  <a href={brand.copy.institutional.award} target="_blank" rel="noopener noreferrer">
                    Ver publicação
                  </a>
                  {brand.copy.institutional.awardSource ? (
                    <>
                      {' · '}
                      <a href={brand.copy.institutional.awardSource} target="_blank" rel="noopener noreferrer">
                        Jornal Noroeste de Minas
                      </a>
                    </>
                  ) : null}
                </p>
              ) : null}
              {brand.copy.about.highlights?.length ? (
                <ul className="about-highlights" aria-label="Diferenciais">
                  {brand.copy.about.highlights.map((item) => (
                    <li key={item}>
                      <Chip size="sm" variant="soft">{item}</Chip>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {brand.copy.social ? <SocialHighlights content={brand.copy.social} /> : null}

      {/* Prova social */}
      {testimonials.length ? (
        <section className="section-block container" aria-label="Avaliações de clientes">
          <div className="section-head">
            <div>
              <span className="eyebrow">Prova social</span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Quem confia na {brand.shortName}
              </h2>
              <p>Avaliações de quem já enviou receita ou comprou fórmulas prontas.</p>
              <div className="community-avatar-row" ref={avatarGroupRef}>
                <div
                  className="community-avatar-stack t-avatar-group"
                  aria-label={`Clientes verificados ${brand.name}`}
                >
                  {testimonials.slice(0, 5).map((review, index) => {
                    const initials = review.author
                      .split('—')[0]
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join('')
                      .toUpperCase();
                    return (
                      <span
                        key={`${review.author}-${index}`}
                        className="community-avatar t-avatar"
                        style={{
                          background:
                            TESTIMONIAL_AVATAR_COLORS[index % TESTIMONIAL_AVATAR_COLORS.length],
                        }}
                        title={review.author}
                      >
                        {initials}
                      </span>
                    );
                  })}
                </div>
                <span className="avatar-group-caption">Depoimentos de clientes</span>
              </div>
            </div>
            <span className="section-link" style={{ pointerEvents: 'none' }}>
              {data?.settings?.instagram || brand.instagram}
            </span>
          </div>

          <div className="review-cards-grid">
            {testimonials.map((review, index) => (
              <Card key={`${review.author}-${index}`} className="review-card">
                <div className="review-stars">★★★★★ · Compra verificada</div>
                <p>&quot;{review.text}&quot;</p>
                <strong>{review.author}</strong>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Categorias & produtos (substitui o FAQ na home Pharma) */}
      {compactHome ? (
        <section className="section-block section-block--tight container pharma-catalog-showcase" aria-label="Categorias e produtos">
          <div className="section-head">
            <div>
              <span className="eyebrow">Categorias &amp; produtos</span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Encontre o seu cuidado
              </h2>
              <p>Navegue por categoria ou veja os produtos que mais saem na farmácia.</p>
            </div>
            <a href="/catalogo" className="section-link">
              Ver catálogo completo
            </a>
          </div>

          <div className="catalog-cat-rail pharma-cat-rail">
            {(data?.categories || []).slice(0, 8).map((category) => (
              <a key={category.slug} href={`/categoria/${category.slug}`} className="catalog-cat-chip">
                {category.name}
              </a>
            ))}
          </div>

          <div className="product-grid" style={{ marginTop: '1.2rem' }}>
            {[...bestsellers, ...launches]
              .filter((product, index, list) => list.findIndex((item) => item.id === product.id) === index)
              .slice(0, 8)
              .map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  pixDiscountBps={pixBps}
                  maxNoInterest={maxNoInterest}
                  onQuickAdd={quickAddToCart}
                  sharedTransitionName={claimSharedName(p.slug)}
                />
              ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.5rem' }}>
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="font-semibold"
              onPress={() => navigate('/catalogo')}
            >
              Ver todos os produtos
            </Button>
          </div>
        </section>
      ) : (
        <section className="section-block section-block--tight container" aria-label="Perguntas frequentes">
          <div className="section-head">
            <div>
              <span className="eyebrow">Dúvidas</span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Perguntas frequentes
              </h2>
              <p>Receita, manipulação, pagamento e entrega em {brand.address.city}.</p>
            </div>
            <a href="/termos" className="section-link">
              Ver termos completos
            </a>
          </div>

          <AnimatedAccordion
            defaultExpandedKeys={['faq-receita']}
            allowsMultipleExpanded
            items={FAQ_ITEMS.map((item) => ({
              id: item.id,
              title: item.title,
              content: (
                <div className={item.image ? 'faq-answer faq-answer--media' : undefined}>
                  {item.image ? (
                    <img
                      src={item.image}
                      alt=""
                      width="120"
                      height="120"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : null}
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {item.content}
                    {item.source ? (
                      <> <a href={item.source} target="_blank" rel="noopener noreferrer">Ver a publicação da Colatto</a></>
                    ) : null}
                  </p>
                </div>
              ),
            }))}
          />
        </section>
      )}
    </div>
  );
}
