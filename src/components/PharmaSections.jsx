import React, { useEffect, useRef, useState } from 'react';
import { Button, Card, Chip } from '@heroui/react';
import { navigate } from '../router.js';
import { brand, brandHelpers } from '../config/brand.js';

const PlayIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10.2-6.5a1 1 0 0 0 0-1.7L9.53 4.65A1 1 0 0 0 8 5.5Z" />
  </svg>
);

function scrollToHash(event) {
  const href = event.currentTarget.getAttribute('href');
  if (!href?.startsWith('#')) return;
  const target = document.querySelector(href);
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12 4 4 10-10" />
  </svg>
);

export function PharmaStory({ content }) {
  if (!content) return null;

  const openWhatsApp = () => {
    window.open(
      brandHelpers.whatsappLink(`Olá! Quero conhecer melhor a ${brand.name}.`),
      '_blank',
      'noopener,noreferrer'
    );
  };

  const videoHref =
    content.videoHref ||
    (content.secondaryCta?.href?.startsWith('#') ? content.secondaryCta.href : null);
  const secondaryHref = content.secondaryCta?.whatsapp
    ? brandHelpers.whatsappLink(`Olá! Quero falar com a equipe da ${brand.name}.`)
    : content.secondaryCta?.href;

  return (
    <section className="section-block container pharma-story" aria-labelledby="pharma-story-title">
      <div className="pharma-story-grid">
        <div className="pharma-story-media">
          <img
            src={content.image}
            alt={content.imageAlt || ''}
            width="900"
            height="1125"
            loading="lazy"
            decoding="async"
          />
          {content.badge ? (
            <Chip color="accent" variant="soft" className="pharma-story-badge font-semibold">
              {content.badge}
            </Chip>
          ) : null}
          {videoHref ? (
            <a
              className="pharma-story-play"
              href={videoHref}
              onClick={scrollToHash}
              aria-label="Assistir ao vídeo da premiação"
              title="Assistir ao vídeo da premiação"
            >
              <PlayIcon />
            </a>
          ) : null}
        </div>

        <div className="pharma-story-copy">
          <span className="eyebrow">{content.eyebrow}</span>
          <h2 id="pharma-story-title" className="section-title">
            {content.title}
          </h2>
          {(content.paragraphs || []).map((paragraph) => (
            <p key={paragraph.slice(0, 36)}>{paragraph}</p>
          ))}
          {content.facts?.length ? (
            <dl className="pharma-story-facts">
              {content.facts.map((fact) => (
                <div key={fact.value}>
                  <dt>{fact.value}</dt>
                  <dd>{fact.label}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <div className="pharma-story-actions">
            {content.cta ? (
              <Button
                variant="primary"
                className="rounded-sm font-semibold"
                onPress={() => {
                  if (content.cta.whatsapp) openWhatsApp();
                  else navigate(content.cta.href || '/');
                }}
              >
                {content.cta.label}
              </Button>
            ) : null}
            {content.secondaryCta && secondaryHref ? (
              <a
                className="btn btn-outline"
                href={secondaryHref}
                target={content.secondaryCta.whatsapp ? '_blank' : undefined}
                rel={content.secondaryCta.whatsapp ? 'noopener noreferrer' : undefined}
                onClick={secondaryHref.startsWith('#') ? scrollToHash : undefined}
              >
                {content.secondaryCta.label}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

export function EditorialFeature({ content }) {
  if (!content) return null;

  return (
    <section className="section-block container pharma-editorial-section" aria-labelledby="pharma-editorial-title">
      <div className="pharma-editorial">
        <div className="pharma-editorial-media">
          <img
            src={content.image}
            alt=""
            width="720"
            height="900"
            loading="lazy"
          />
          {content.badge ? (
            <Chip color="accent" variant="soft" className="pharma-editorial-badge font-semibold">
              {content.badge}
            </Chip>
          ) : null}
        </div>

        <Card className="pharma-editorial-card rounded-none shadow-none">
          <span className="eyebrow">{content.eyebrow}</span>
          <h2 id="pharma-editorial-title" className="section-title">
            {content.title}
          </h2>
          <p>{content.text}</p>
          {content.bullets?.length ? (
            <ul className="colatto-checks">
              {content.bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {content.note ? <div className="colatto-note">{content.note}</div> : null}
          {content.cta ? (
            <Button
              variant="primary"
              className="pharma-editorial-cta rounded-sm font-semibold"
              onPress={() => navigate(content.cta.href)}
            >
              {content.cta.label}
            </Button>
          ) : null}
        </Card>
      </div>
    </section>
  );
}

export function FeaturedProducts({ content }) {
  if (!content?.items?.length) return null;

  return (
    <section className="section-block container pharma-featured" aria-labelledby="pharma-featured-title">
      <div className="section-head">
        <div>
          <span className="eyebrow">{content.eyebrow}</span>
          <h2 id="pharma-featured-title" className="section-title" style={{ marginTop: '0.6rem' }}>
            {content.title}
          </h2>
          <p>{content.text}</p>
        </div>
        {content.cta ? (
          <Button
            variant="outline"
            size="sm"
            className="rounded-sm font-semibold"
            onPress={() => navigate(content.cta.href)}
          >
            {content.cta.label}
          </Button>
        ) : null}
      </div>

      <div className="pharma-featured-grid">
        {content.items.map((item) => (
          <Card key={item.name} className="pharma-feature-card rounded-none shadow-none">
            <div className="pharma-feature-media">
              <img src={item.image} alt={item.name} width="600" height="600" loading="lazy" />
            </div>
            <div className="pharma-feature-body">
              {item.tag ? (
                <Chip size="sm" variant="soft" className="pharma-feature-tag font-semibold">
                  {item.tag}
                </Chip>
              ) : null}
              <h3>{item.name}</h3>
              <p>{item.text}</p>
              <Button
                variant="outline"
                size="sm"
                className="pharma-feature-cta rounded-sm font-semibold"
                onPress={() => navigate('/enviar-receita')}
              >
                Consultar
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function SocialHighlights({ content }) {
  if (!content?.items?.length) return null;

  return (
    <section className="section-block container colatto-social" aria-labelledby="colatto-social-title">
      <div className="section-head">
        <div>
          <span className="eyebrow">{content.eyebrow}</span>
          <h2 id="colatto-social-title" className="section-title" style={{ marginTop: '0.6rem' }}>
            {content.title}
          </h2>
          <p>{content.text}</p>
        </div>
        {content.profile ? (
          <a
            href={content.profile}
            target="_blank"
            rel="noopener noreferrer"
            className="section-link"
          >
            {content.profileLabel || 'Seguir no Instagram'}
          </a>
        ) : null}
      </div>

      <div className="colatto-social-grid">
        {content.items.map((item) => (
          <a
            key={item.title}
            className="colatto-social-card"
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className={`colatto-social-media${item.fit === 'contain' ? ' is-contain' : ''}`}>
              <img
                src={item.image}
                alt=""
                width="640"
                height="800"
                loading="lazy"
                decoding="async"
              />
              <span className="colatto-social-tag">{item.tag}</span>
            </span>
            <span className="colatto-social-body">
              <strong>{item.title}</strong>
              <span>{item.text}</span>
              <span className="colatto-social-link">Ver no Instagram ↗</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

// Vídeo da própria loja: começa sozinho (mudo, em loop) quando aparece na
// tela e pausa quando sai. Os controles ficam visíveis para ligar o som.
function LocalVideo({ item, onPlay }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    video.muted = true;
    const play = () => video.play?.().catch(() => {});
    if (typeof IntersectionObserver === 'undefined') {
      play();
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) play();
        else video.pause?.();
      },
      { threshold: 0.35 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [item.video]);

  return (
    <video
      ref={videoRef}
      src={item.video}
      poster={item.poster}
      controls
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={item.title}
      onPlay={onPlay}
      onVolumeChange={onPlay}
    />
  );
}

// Reel do Instagram tocado dentro do site, pelo player oficial de
// incorporação (o Instagram não permite autoplay nesse player).
function reelEmbedUrl(source) {
  try {
    const parts = new URL(source).pathname.split('/').filter(Boolean);
    const i = parts.findIndex((p) => p === 'reel' || p === 'p');
    if (i === -1 || !parts[i + 1]) return '';
    return `https://www.instagram.com/${parts[i]}/${parts[i + 1]}/embed/`;
  } catch {
    return '';
  }
}

function InstagramReel({ item }) {
  const embed = reelEmbedUrl(item.source);
  if (!embed) return null;
  return (
    <iframe
      className="pharma-reel-embed"
      src={embed}
      title={item.title}
      loading="lazy"
      scrolling="no"
      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
      allowFullScreen
    />
  );
}

export function BehindTheScenes({ content }) {
  const sectionId = content?.sectionId || 'pharma-videos';
  const items = content?.items?.length
    ? content.items
    : content?.video || content?.embed
      ? [
          {
            title: content.title,
            video: content.video,
            poster: content.poster,
            embed: content.embed,
          },
        ]
      : [];

  if (!items.length) return null;

  // Os vídeos tocam juntos e mudos. Quando alguém liga o som de um,
  // os outros pausam para não misturar áudio.
  const pauseOtherVideos = (event) => {
    const current = event.currentTarget;
    if (current.muted) return;
    const rail = current.closest('.pharma-video-rail');
    if (!rail) return;
    rail.querySelectorAll('video').forEach((video) => {
      if (video !== current) video.pause();
    });
  };

  return (
    <section
      id={sectionId}
      className="section-block container pharma-videos"
      aria-labelledby={`${sectionId}-title`}
    >
      <div className="section-head pharma-videos-head">
        <div>
          <span className="eyebrow">{content.eyebrow}</span>
          <h2 id={`${sectionId}-title`} className="section-title" style={{ marginTop: '0.6rem' }}>
            {content.title}
          </h2>
          <p>{content.text}</p>
        </div>
        {content.link ? (
          <Button
            variant="outline"
            size="sm"
            className="rounded-sm font-semibold"
            onPress={() => window.open(content.link, '_blank', 'noopener,noreferrer')}
          >
            {content.linkLabel || 'Ver no Instagram'}
          </Button>
        ) : null}
      </div>

      <div className="pharma-video-rail">
        {items.map((item) => (
          <article className="pharma-video-card" key={item.title}>
            <div className="pharma-video-frame">
              {item.video ? (
                <LocalVideo item={item} onPlay={pauseOtherVideos} />
              ) : item.source ? (
                <InstagramReel item={item} />
              ) : (
                <iframe
                  src={item.embed}
                  title={item.title}
                  loading="lazy"
                  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              )}
            </div>
            {item.tag || item.text || item.source ? (
              <div className="pharma-video-body">
                <div className="pharma-video-meta">
                  {item.tag ? (
                    <Chip size="sm" variant="soft" className="pharma-video-tag font-semibold">
                      {item.tag}
                    </Chip>
                  ) : (
                    <span />
                  )}
                  {item.duration ? <span>{item.duration}</span> : null}
                </div>
                <h3>{item.title}</h3>
                {item.text ? <p>{item.text}</p> : null}
              </div>
            ) : null}
          </article>
        ))}

        {content.promo ? (
          <a
            className="pharma-video-card pharma-video-card--promo"
            href={content.promo.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <div className="pharma-video-promo">
              <img src="/brand/logo-mark.png" alt="" width="72" height="72" loading="lazy" />
              {content.promo.tagline ? (
                <p className="pharma-video-promo-tagline">{content.promo.tagline}</p>
              ) : null}
              <div>
                <span className="eyebrow">{content.promo.eyebrow}</span>
                <h3>{content.promo.title}</h3>
                <p>{content.promo.text}</p>
                <span className="btn btn-outline">{content.promo.label} ↗</span>
              </div>
            </div>
          </a>
        ) : null}
      </div>
    </section>
  );
}

export function QualityDelivery({ content }) {
  if (!content) return null;

  return (
    <section className="section-block container pharma-quality" aria-labelledby="pharma-quality-title">
      <div className="pharma-quality-band">
        <div className="pharma-quality-copy">
          <span className="eyebrow">{content.eyebrow}</span>
          <h2 id="pharma-quality-title" className="section-title">
            {content.title}
          </h2>
          <p>{content.text}</p>
          {content.items?.length ? (
            <ul className="pharma-quality-list">
              {content.items.map((item) => (
                <li key={item.title}>
                  <span className="pharma-quality-check" aria-hidden="true">
                    <CheckIcon />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="pharma-quality-actions">
            {content.cta ? (
              <Button
                variant="primary"
                className="rounded-sm font-semibold"
                onPress={() => navigate(content.cta.href)}
              >
                {content.cta.label}
              </Button>
            ) : null}
            <a
              className="btn btn-outline"
              href={brandHelpers.whatsappLink(
                `Olá! Quero saber sobre a qualidade e a entrega dos produtos da ${brand.name}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
            >
              Falar no WhatsApp
            </a>
          </div>
        </div>

        <Card className="pharma-delivery-card rounded-none shadow-none">
          <span className="eyebrow">{content.delivery.eyebrow}</span>
          <h3>{content.delivery.title}</h3>
          <ul>
            {content.delivery.options.map((option) => (
              <li key={option.title}>
                <span className="pharma-delivery-dot" aria-hidden="true" />
                <div>
                  <strong>{option.title}</strong>
                  <span>{option.text}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="pharma-delivery-note">{content.delivery.note}</p>
        </Card>
      </div>
    </section>
  );
}
