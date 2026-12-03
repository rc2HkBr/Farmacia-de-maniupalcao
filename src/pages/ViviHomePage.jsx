import React, { useEffect, useState } from 'react';
import { Button } from '@heroui/react';
import { apiClient } from '../api/client.js';
import { cartStore } from '../store/cart.js';
import { navigate } from '../router.js';
import { showToast } from '../utils/format.js';
import { ProductCard } from '../components/ProductCard.jsx';
import { Link } from '../components/Link.jsx';
import { brand, brandHelpers } from '../config/brand.js';
import { BLOG_POSTS, TV_PROGRAMS } from '../data/viviContent.js';

const IconCheck = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 13 4 4L19 7" />
  </svg>
);

const IconArrow = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true">
    <path d="M4 10h11M10.5 5.5 15 10l-4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const IconFlask = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" />
    <path d="M7.5 15h9" />
  </svg>
);

const IconLeaf = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14Z" />
    <path d="M5 19c3-4 6-6 10-7" />
  </svg>
);

const IconHeart = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
  </svg>
);

const IconDrop = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />
  </svg>
);

const IconShield = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3 5 6v6c0 4.5 3 7.6 7 9 4-1.4 7-4.5 7-9V6l-7-3Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const IconSun = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const IconMoon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
  </svg>
);

const IconSpark = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m12 3 2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3Z" />
  </svg>
);

const CATEGORY_ICONS = [IconLeaf, IconFlask, IconHeart, IconDrop, IconShield, IconSun, IconMoon, IconSpark];

function categoryIcon(index) {
  const Icon = CATEGORY_ICONS[index % CATEGORY_ICONS.length];
  return <Icon />;
}

export function ViviHomePage({ onOpenCart }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getHome((fresh) => {
        if (!cancelled) setData(fresh);
      })
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setData({});
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const settings = data?.settings || {};
  const categories = (data?.categories || []).filter((category) => category.active !== false);
  const bestsellers = data?.sections?.bestsellers || [];
  const pixBps = Number(settings.pix_discount_bps ?? 0);
  const maxNoInterest = Math.min(3, Number(settings.max_installments ?? 3));
  const heroMedia = brand.copy.heroMedia || {};
  const whatsappHref = brandHelpers.whatsappLink(
    'Olá! Vim pelo site da Vivi Naturalis e gostaria de falar com a equipe.'
  );

  const quickAddToCart = (product, variant) => {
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
    showToast('Produto adicionado à sacola!', { variant: 'success' });
    onOpenCart?.();
  };

  return (
    <div className="vivi-home">
      {/* HERO */}
      <section className="vivi-hero" aria-labelledby="vivi-hero-title">
        <div className="container vivi-hero__inner">
          <div className="vivi-hero__copy">
            <span className="vivi-kicker">{brand.copy.kicker}</span>
            <h1 className="vivi-title" id="vivi-hero-title">
              {brand.copy.heroTitle.lead}
              <em>{brand.copy.heroTitle.emphasis}</em>
            </h1>
            <p className="vivi-intro">{brand.copy.heroIntro}</p>
            <div className="vivi-actions">
              <Button
                variant="primary"
                size="lg"
                className="font-semibold"
                onPress={() => navigate('/enviar-receita')}
              >
                Enviar minha receita
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="font-semibold"
                onPress={() => navigate('/catalogo')}
              >
                Ver catálogo
              </Button>
              <a className="vivi-wa" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                Falar no WhatsApp
              </a>
            </div>
            <ul className="vivi-proof" aria-label="Compromissos da Vivi Naturalis">
              <li><IconCheck /> Conferência farmacêutica</li>
              <li><IconCheck /> Fórmulas personalizadas</li>
              <li><IconCheck /> Atendimento em Unaí-MG</li>
            </ul>
          </div>

          <div className="vivi-hero__media">
            <div className="vivi-hero__frame">
              {heroMedia.video ? (
                <video
                  src={heroMedia.video}
                  poster={heroMedia.poster || heroMedia.image}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={heroMedia.caption}
                />
              ) : (
                <img
                  src={heroMedia.image || '/assets/media/vivi-hero.jpg'}
                  alt={heroMedia.caption || 'Vivi, representante da Vivi Naturalis'}
                  width="720"
                  height="900"
                  fetchPriority="high"
                />
              )}
              <button
                type="button"
                className="vivi-play"
                onClick={() => navigate('/tv')}
                aria-label="Conhecer a Vivi Naturalis TV"
              >
                <span className="vivi-play__icon" aria-hidden="true">▶</span>
                Assistir à Vivi TV
              </button>
              <span className="vivi-hero__badge">
                Manipulação
                <br />
                com cuidado
              </span>
            </div>
            <p className="vivi-hero__caption">{heroMedia.caption}</p>
          </div>
        </div>
      </section>

      {/* CONFIANÇA */}
      <section className="vivi-trust" aria-label="Por que escolher a Vivi Naturalis">
        <div className="container vivi-trust__grid">
          <div className="vivi-trust__item">
            <IconFlask />
            <div>
              <strong>Manipulação própria</strong>
              <span>Fórmulas preparadas na farmácia, com registro de lote e validade.</span>
            </div>
          </div>
          <div className="vivi-trust__item">
            <IconShield />
            <div>
              <strong>Conferência farmacêutica</strong>
              <span>Receita, dose e compatibilidade revisadas antes de manipular.</span>
            </div>
          </div>
          <div className="vivi-trust__item">
            <IconHeart />
            <div>
              <strong>Atendimento próximo</strong>
              <span>A equipe acompanha seu pedido e responde pelo WhatsApp.</span>
            </div>
          </div>
          <div className="vivi-trust__item">
            <IconLeaf />
            <div>
              <strong>Cuidado de verdade</strong>
              <span>Orientação clara, sem promessa milagrosa e sem pressa.</span>
            </div>
          </div>
        </div>
      </section>

      {/* VIVI TV */}
      <section className="vivi-tv-home" aria-labelledby="vivi-tv-home-title">
        <div className="container">
          <div className="vivi-tv-home__head">
            <div>
              <span className="eyebrow">Vivi Naturalis TV</span>
              <h2 id="vivi-tv-home-title">A farmácia também acontece em vídeo.</h2>
              <p>
                Bastidores, dúvidas e conteúdos com a Vivi. Uma extensão do atendimento para quem
                gosta de entender o cuidado por dentro.
              </p>
            </div>
            <Button variant="outline" size="sm" onPress={() => navigate('/tv')}>
              Abrir a TV
            </Button>
          </div>

          <div className="vivi-tv-home__grid">
            <Link href="/tv" className="vivi-tv-feature">
              <img src="/assets/media/vivi-hero.jpg" alt="Vivi, representante da Vivi Naturalis" loading="lazy" />
              <div className="vivi-tv-feature__body">
                <span className="vivi-tv-badge">Em destaque</span>
                <h3>Por trás do cuidado</h3>
                <p>
                  A Vivi apresenta a rotina da farmácia, os produtos e o cuidado que existe antes da
                  fórmula chegar até você.
                </p>
                <span className="vivi-tv-play">
                  <i aria-hidden="true">▶</i> Assistir agora
                </span>
              </div>
            </Link>

            <div className="vivi-tv-side">
              {TV_PROGRAMS.slice(0, 3).map((program, index) => (
                <Link key={program.id} href="/tv" className="vivi-tv-mini">
                  <span className="vivi-tv-mini__poster">
                    <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  </span>
                  <span>
                    <strong>{program.title}</strong>
                    <span>{program.category}</span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIAS */}
      <section className="container vivi-categories" aria-labelledby="vivi-cats-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">Comece por aqui</span>
            <h2 className="section-title" id="vivi-cats-title" style={{ marginTop: '0.45rem' }}>
              O que você quer cuidar hoje?
            </h2>
          </div>
          <Link href="/catalogo" className="section-link">
            Ver catálogo completo
          </Link>
        </div>
        <div className="vivi-cat-grid">
          {categories.slice(0, 8).map((category, index) => (
            <Link key={category.id} href={`/categoria/${category.slug}`} className="vivi-cat">
              <span className="vivi-cat__icon">{categoryIcon(index)}</span>
              <strong>{category.name}</strong>
              <span>Ver fórmulas e produtos</span>
            </Link>
          ))}
        </div>
      </section>

      {/* MAIS PEDIDOS */}
      <section className="container vivi-products" aria-labelledby="vivi-best-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">Favoritos da Vivi</span>
            <h2 className="section-title" id="vivi-best-title" style={{ marginTop: '0.45rem' }}>
              Mais pedidos
            </h2>
            <p>Fórmulas e suplementos que fazem parte da rotina de quem acompanha a farmácia.</p>
          </div>
          <Link href="/catalogo" className="section-link">
            Ver catálogo
          </Link>
        </div>
        {bestsellers.length ? (
          <div className="product-grid">
            {bestsellers.slice(0, 8).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                pixDiscountBps={pixBps}
                maxNoInterest={maxNoInterest}
                onQuickAdd={quickAddToCart}
              />
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>Carregando produtos…</p>
        )}
      </section>

      {/* PROJETO VIVER */}
      <section className="vivi-viver" aria-labelledby="vivi-viver-title">
        <div className="container vivi-viver__inner">
          <div>
            <span className="eyebrow">Comunidade</span>
            <h2 id="vivi-viver-title">Projeto Viver de Melhor Idade</h2>
            <p>
              Um olhar especial para quem está na melhor idade: informação, acolhimento e um
              atendimento que respeita o tempo de cada pessoa. O projeto faz parte da comunicação da
              Vivi Naturalis com a comunidade de Unaí.
            </p>
            <div className="vivi-actions" style={{ marginTop: '1.2rem' }}>
              <Button variant="primary" onPress={() => navigate('/sobre')}>
                Conhecer o projeto
              </Button>
              <a className="vivi-wa" href={whatsappHref} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--vivi-green)' }}>
                Falar com a equipe
              </a>
            </div>
          </div>
          <div className="vivi-viver__cards">
            <div className="vivi-viver__card">
              <strong>Cuidado</strong>
              <span>Atendimento paciente e orientação clara em cada etapa.</span>
            </div>
            <div className="vivi-viver__card">
              <strong>Informação</strong>
              <span>Conteúdo acessível sobre fórmulas, rotina e bem-estar.</span>
            </div>
            <div className="vivi-viver__card">
              <strong>Comunidade</strong>
              <span>Uma farmácia perto de quem vive em Unaí.</span>
            </div>
          </div>
        </div>
      </section>

      {/* BLOG */}
      <section className="container vivi-blog-home" aria-labelledby="vivi-blog-home-title">
        <div className="section-head">
          <div>
            <span className="eyebrow">Universo Naturalis</span>
            <h2 className="section-title" id="vivi-blog-home-title" style={{ marginTop: '0.45rem' }}>
              Informação que cuida
            </h2>
            <p>Conteúdo editorial sobre manipulação, rotina e cuidado farmacêutico.</p>
          </div>
          <Link href="/blog" className="section-link">
            Ver todos os artigos
          </Link>
        </div>
        <div className="vivi-blog-grid">
          {BLOG_POSTS.slice(0, 3).map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="vivi-blog-card">
              <div className="vivi-blog-card__media">
                <img src={post.image} alt="" loading="lazy" />
              </div>
              <div className="vivi-blog-card__body">
                <span className="vivi-blog-card__cat">{post.category}</span>
                <h3>{post.title}</h3>
                <p>{post.excerpt}</p>
                <span className="vivi-blog-card__meta">
                  {post.readingTime} de leitura
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* REPRESENTANTE */}
      <section className="vivi-story-home" aria-labelledby="vivi-story-title">
        <div className="container vivi-story-home__inner">
          <div className="vivi-story-home__media">
            <img
              src="/assets/media/vivi-fundadora.jpg"
              alt="Vivi, representante da Vivi Naturalis, em frente à farmácia"
              loading="lazy"
            />
            <span className="vivi-story-home__seal">Vivi Naturalis</span>
          </div>
          <div>
            <span className="eyebrow">Quem cuida de você</span>
            <h2 id="vivi-story-title">A Vivi está à frente de cada detalhe.</h2>
            <p>
              É a Vivi quem apresenta os produtos, explica o processo e acompanha a rotina da
              farmácia. Uma comunicação próxima, feita por quem entende do cuidado.
            </p>
            <blockquote className="vivi-quote">“Qualidade e a confiança que você merece.”</blockquote>
            <div className="vivi-actions">
              <Button variant="outline" onPress={() => navigate('/sobre')}>
                Conhecer a história
              </Button>
              <a
                className="vivi-wa"
                href={brand.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--vivi-green)' }}
              >
                {brand.instagram}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* RECEITA */}
      <section className="container vivi-rx" aria-labelledby="vivi-rx-title">
        <div className="vivi-rx__card">
          <div className="vivi-rx__grid">
            <div>
              <span className="eyebrow" style={{ color: '#f3b3a8' }}>Receita & orçamento</span>
              <h2 id="vivi-rx-title">Tem uma receita? A gente cuida.</h2>
              <p>
                Fotografe a receita ou envie o PDF. A equipe farmacêutica confere a prescrição,
                calcula o valor e responde pelo WhatsApp. Você só decide depois de aprovar.
              </p>
              <div className="vivi-rx__actions">
                <Button variant="primary" onPress={() => navigate('/enviar-receita')}>
                  Enviar minha receita
                </Button>
                <a
                  className="btn btn-outline"
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Falar no WhatsApp
                </a>
              </div>
            </div>
            <div className="vivi-rx__steps">
              <div className="vivi-rx__step">
                <b>1</b>
                <div>
                  <strong>Envie a receita</strong>
                  <span>Foto nítida ou PDF, com seu nome e contato.</span>
                </div>
              </div>
              <div className="vivi-rx__step">
                <b>2</b>
                <div>
                  <strong>Receba o orçamento</strong>
                  <span>Valor, prazo e opções de retirada ou entrega.</span>
                </div>
              </div>
              <div className="vivi-rx__step">
                <b>3</b>
                <div>
                  <strong>Aprove e receba</strong>
                  <span>Pagamento combinado e acompanhamento pelo WhatsApp.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
