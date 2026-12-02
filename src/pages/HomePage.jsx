import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, Chip } from '@heroui/react';
import { apiClient } from '../api/client.js';
import { cartStore } from '../store/cart.js';
import { navigate } from '../router.js';
import { formatBRL, initAvatarGroupHover, showToast } from '../utils/format.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { AnimatedAccordion } from '../components/AnimatedAccordion.jsx';
import { HomePageSkeleton } from '../components/PageLoaders.jsx';
import { Link } from '../components/Link.jsx';
import { ShimmeringText } from '@animate-ui/react/primitives/texts/shimmering';
import { Shine } from '@animate-ui/react/primitives/effects/shine';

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
    title: 'Retirada ou entrega em Unaí',
    text: 'Retire na Rua São José, 768, ou receba em casa após a manipulação.',
  },
];

const REVIEWS = [
  {
    text: 'Enviei a receita pelo site e recebi o orçamento no mesmo dia. A fórmula veio com rótulo completo, lote e validade. Atendimento farmacêutico impecável.',
    author: 'Marina A. — Unaí/MG',
  },
  {
    text: 'Minha pele é sensível e o sérum de vitamina C não irritou. Chegou bem embalado e o prazo de manipulação foi exatamente o informado.',
    author: 'Camila R. — Paracatu/MG',
  },
  {
    text: 'A dosagem baixa de melatonina fez diferença no meu sono. A farmacêutica tirou todas as dúvidas antes da compra.',
    author: 'Paulo H. — Brasília/DF',
  },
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
    title: 'As fórmulas são manipuladas em Unaí?',
    content:
      'Sim. A manipulação é feita na Farmácia Colatto, na Rua São José, 768, Centro, com controle de qualidade e registro de lote. Fórmulas prontas do catálogo também podem ser retiradas ou entregues em Unaí.',
  },
  {
    id: 'faq-pagamento',
    title: 'Quais formas de pagamento vocês aceitam?',
    content:
      'Pix, cartão de crédito, débito e dinheiro na retirada. O orçamento da receita é enviado pelo WhatsApp com as opções e a validade. Não cobramos nada antes da sua aprovação.',
  },
  {
    id: 'faq-entrega',
    title: 'Vocês entregam fora de Unaí?',
    content:
      'Enviíamos para todo o Brasil pelos Correios com rastreamento. O prazo de manipulação é somado ao prazo de transporte. Para Unaí, a entrega é feita por motoboy após a fórmula ficar pronta.',
  },
];

function pickAvailableVariant(product) {
  return (
    (product?.variants || []).find((v) => v.status === 'disponivel' && Number(v.stock_qty) > 0) ||
    (product?.variants || [])[0] ||
    null
  );
}

export function HomePage({ onOpenCart }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [protocolSlots, setProtocolSlots] = useState([null, null, null]);
  const avatarGroupRef = useRef(null);

  useEffect(() => {
    let active = true;
    apiClient
      .getHome()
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
  }, []);

  useEffect(() => {
    if (!data) return;
    if (avatarGroupRef.current) initAvatarGroupHover(avatarGroupRef.current);
  }, [data]);

  const protocolFormulas = data?.sections?.protocolFormulas || [];
  const careTrio = data?.sections?.careTrio || [];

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

  if (error) {
    return (
      <section className="container" style={{ paddingBlock: '3rem' }}>
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Erro ao carregar a vitrine</Alert.Title>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      </section>
    );
  }

  if (!data) {
    return (
      <HomePageSkeleton
        statusNode={
          <ShimmeringText
            text="Preparando a Farmácia Colatto…"
            duration={1.1}
            wave
            color="rgba(255, 255, 255, 0.72)"
            shimmeringColor="#FFFFFF"
          />
        }
      />
    );
  }

  const banner = data.banners?.[0] || {
    title: 'Fórmulas feitas para o seu corpo.',
    subtitle: '',
    cta_href: '/enviar-receita',
    image_desktop_url: '/assets/banners/hero-desktop.webp',
    image_mobile_url: '/assets/banners/hero-mobile.webp',
  };

  const pixBps = Number(data.settings?.pix_discount_bps ?? 0);
  const maxNoInterest = Math.min(3, Number(data.settings?.max_installments ?? 3));
  const bestsellers = data.sections?.bestsellers || [];
  const launches = data.sections?.launches || [];
  const claimedSharedSlugs = new Set();
  const claimSharedName = (slug) => {
    if (!slug || claimedSharedSlugs.has(slug)) return undefined;
    claimedSharedSlugs.add(slug);
    return `cover-${slug}`;
  };

  return (
    <div className="page-reveal">
      {/* Hero editorial */}
      <section className="colatto-hero" aria-label="Farmácia Colatto — manipulação em Unaí">
        <div className="container colatto-hero-inner">
          <div>
            <p className="colatto-kicker">Farmácia de manipulação · Unaí-MG</p>
            <h1 className="colatto-title">
              Fórmulas feitas <em>para o seu corpo.</em>
            </h1>
            <p className="colatto-sub">
              Envie sua receita, receba o orçamento pelo WhatsApp e retire na Rua São José, 768.
              Manipulação sob medida, controle de qualidade e acompanhamento farmacêutico em cada etapa.
            </p>
            <div className="colatto-actions">
              <Shine asChild loop loopDelay={1800} color="#FFFDF8" opacity={0.16}>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  className="font-semibold"
                  onPress={() =>
                    navigate('/enviar-receita', { transitionTypes: ['push', 'nav-forward'] })
                  }
                >
                  <span className="t-shimmer" data-text="Enviar receita para orçamento">
                    Enviar receita para orçamento
                  </span>
                </Button>
              </Shine>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="font-semibold"
                onPress={() => navigate('/catalogo', { transitionTypes: ['push', 'nav-forward'] })}
              >
                Ver fórmulas prontas
              </Button>
            </div>
            <ul className="colatto-proof" aria-label="Compromissos da farmácia">
              <li>
                <IconCheck /> Farmacêutica responsável
              </li>
              <li>
                <IconCheck /> Orçamento sem compromisso
              </li>
              <li>
                <IconCheck /> Retirada ou entrega em Unaí
              </li>
            </ul>
          </div>

          <div className="colatto-hero-media">
            <picture>
              {banner.image_mobile_url && <source media="(max-width: 767px)" srcSet={banner.image_mobile_url} />}
              <img
                src={banner.image_desktop_url}
                alt="Embalagens de exemplo para fórmulas manipuladas"
                width="960"
                height="1200"
                fetchPriority="high"
              />
            </picture>
            <div className="colatto-floating-card colatto-floating-card--top">
              <IconFlask />
              <strong>Manipulado em Unaí</strong>
              <span>Controle de qualidade por lote</span>
            </div>
            <div className="colatto-floating-card colatto-floating-card--bottom">
              <IconShield />
              <strong>Receita conferida</strong>
              <span>Dupla checagem farmacêutica</span>
            </div>
          </div>
        </div>

        <div className="container">
          <dl className="colatto-hero-stats" aria-label="Números da Farmácia Colatto">
            <div>
              <dt>Fórmulas no catálogo</dt>
              <dd>{data.totalProducts || protocolFormulas.length || 14}</dd>
            </div>
            <div>
              <dt>Desconto no protocolo</dt>
              <dd>10%</dd>
            </div>
            <div>
              <dt>Orçamento em até</dt>
              <dd>24h</dd>
            </div>
            <div>
              <dt>Retirada e entrega</dt>
              <dd>Unaí</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Faixa de confiança */}
      <section className="colatto-trust" aria-label="Benefícios da Farmácia Colatto">
        <div className="container colatto-trust-grid">
          <div className="colatto-trust-item">
            <IconFlask />
            <div>
              <strong>Manipulação própria</strong>
              <span>Fórmulas preparadas na farmácia, com registro de lote.</span>
            </div>
          </div>
          <div className="colatto-trust-item">
            <IconShield />
            <div>
              <strong>Conferência farmacêutica</strong>
              <span>Receita, dose e compatibilidade revisadas antes de manipular.</span>
            </div>
          </div>
          <div className="colatto-trust-item">
            <IconTruck />
            <div>
              <strong>Entrega em Unaí</strong>
              <span>Motoboy após a manipulação ou retirada no Centro.</span>
            </div>
          </div>
          <div className="colatto-trust-item">
            <IconLeaf />
            <div>
              <strong>Ativos selecionados</strong>
              <span>Insumos com procedência e rastreabilidade.</span>
            </div>
          </div>
        </div>
      </section>

      {/* Atalhos por objetivo */}
      <section className="container" aria-label="Encontre por objetivo" style={{ paddingTop: '1.6rem' }}>
        <div className="section-head">
          <div>
            <span className="eyebrow">Comece por aqui</span>
            <h2 className="section-title" style={{ marginTop: '0.5rem' }}>
              Qual é o seu objetivo?
            </h2>
          </div>
          <Link href="/catalogo" className="section-link">
            Ver catálogo completo
          </Link>
        </div>
        <div className="colatto-goals">
          {GOALS.map((goal) => (
            <Link key={goal.href} href={goal.href} className="colatto-goal">
              <span className="colatto-goal-icon">{goal.icon}</span>
              <strong>{goal.label}</strong>
              <span>{goal.hint}</span>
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
                href={`https://wa.me/${String(data.settings?.whatsapp || '5538998269950').replace(/\D+/g, '')}`}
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

      {/* Mais vendidos */}
      {bestsellers.length > 0 ? (
        <section className="section-block section-block--tight container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Favoritos da farmácia</span>
              <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
                Mais vendidos
              </h2>
              <p>Fórmulas prontas que mais saem em Unaí, com retirada ou entrega após a manipulação.</p>
            </div>
            <a href="/catalogo?ordenar=mais_vendidos" className="section-link">
              Ver ranking
            </a>
          </div>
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

      {/* Protocolo 3 fórmulas */}
      {protocolFormulas.length >= 3 ? (
        <section id="monte-seu-protocolo" className="section-block container" aria-label="Monte seu protocolo">
          <div className="colatto-protocol">
            <span className="eyebrow">Compre junto</span>
            <h2 className="display-heading" style={{ margin: '0.5rem 0 0' }}>
              Monte seu protocolo
            </h2>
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
          </div>
        </section>
      ) : null}

      {/* Rotina de cuidado */}
      {careTrio.length > 0 ? (
        <section className="section-block container" aria-label="Rotina de cuidado Colatto">
          <div className="section-head">
            <div>
              <span className="eyebrow">Curadoria Colatto</span>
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
                alt="Produtos de skincare e fórmulas da Farmácia Colatto"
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

      {/* Lançamentos */}
      {launches.length > 0 ? (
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
      <section className="service-band" aria-label="Como funciona a manipulação">
        <div className="container service-grid">
          {SERVICE_NOTES.map((note) => (
            <div key={note.title} className="service-item">
              <h3>{note.title}</h3>
              <p>{note.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Prova social */}
      <section className="section-block container" aria-label="Avaliações de clientes">
        <div className="section-head">
          <div>
            <span className="eyebrow">Prova social</span>
            <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
              Quem confia na Colatto
            </h2>
            <p>Avaliações de quem já enviou receita ou comprou fórmulas prontas.</p>
            <div className="community-avatar-row" ref={avatarGroupRef}>
              <div
                className="community-avatar-stack t-avatar-group"
                aria-label="Clientes verificados Farmácia Colatto"
              >
                <span className="community-avatar t-avatar" style={{ background: '#2F5D46' }} title="Marina A. — Unaí/MG">
                  MA
                </span>
                <span className="community-avatar t-avatar" style={{ background: '#B56243' }} title="Camila R. — Paracatu/MG">
                  CR
                </span>
                <span className="community-avatar t-avatar" style={{ background: '#C58B4A' }} title="Paulo H. — Brasília/DF">
                  PH
                </span>
                <span className="community-avatar t-avatar" style={{ background: '#5C6B61' }} title="Ana P. — Unaí/MG">
                  AP
                </span>
                <span className="community-avatar t-avatar" style={{ background: '#78906E' }} title="Ricardo S. — Unaí/MG">
                  RS
                </span>
              </div>
              <span className="avatar-group-caption">4,9 / 5 · atendimento humanizado</span>
            </div>
          </div>
          <span className="section-link" style={{ pointerEvents: 'none' }}>
            {data.settings?.instagram || '@farmaciacolatto'}
          </span>
        </div>

        <div className="review-cards-grid">
          {REVIEWS.map((review) => (
            <Card key={review.author} className="review-card">
              <div className="review-stars">★★★★★ · Compra verificada</div>
              <p>&quot;{review.text}&quot;</p>
              <strong>{review.author}</strong>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="section-block section-block--tight container" aria-label="Perguntas frequentes">
        <div className="section-head">
          <div>
            <span className="eyebrow">Dúvidas</span>
            <h2 className="section-title" style={{ marginTop: '0.6rem' }}>
              Perguntas frequentes
            </h2>
            <p>Receita, manipulação, pagamento e entrega em Unaí.</p>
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
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {item.content}
              </p>
            ),
          }))}
        />
      </section>
    </div>
  );
}
