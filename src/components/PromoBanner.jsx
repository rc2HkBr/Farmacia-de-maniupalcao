import React from 'react';
import { Button } from '@heroui/react';
import { Shine } from '@animate-ui/react/primitives/effects/shine';
import { navigate } from '../router.js';
import { brand, brandHelpers } from '../config/brand.js';

/**
 * Faixa de anúncio de um produto em destaque. Conteúdo vem de
 * `brand.copy.promo` (clients/<slug>/brand.js); sem `promo`, não renderiza.
 */
export function PromoBanner({ promo }) {
  if (!promo?.title) return null;

  const waHref = brandHelpers.whatsappLink(
    promo.ctaMessage || `Olá! Quero saber mais sobre ${promo.title}`
  );

  return (
    <section
      className="promo-banner container"
      aria-labelledby="promo-banner-title"
      style={{
        // Cores fixas da marca: o card fica igual no modo claro e no escuro.
        '--promo-bg': promo.background || brand.colors?.brand,
        '--promo-ink': promo.accent || brand.colors?.electric,
        '--promo-accent-ink': brand.colors?.electricInk,
      }}
    >
      <div className="promo-banner__card">
        <div className="promo-banner__copy">
          {promo.eyebrow && <span className="promo-banner__eyebrow">{promo.eyebrow}</span>}
          <h2 id="promo-banner-title" className="promo-banner__title">
            {promo.title}
            {promo.emphasis && <em> {promo.emphasis}</em>}
          </h2>
          {promo.text && <p className="promo-banner__text">{promo.text}</p>}
          {promo.bullets?.length > 0 && (
            <ul className="promo-banner__bullets">
              {promo.bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          <div className="promo-banner__actions">
            <Shine asChild loop loopDelay={2200} color="var(--promo-ink)" opacity={0.25}>
              <a
                className="promo-banner__cta"
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {promo.ctaLabel || 'Quero saber mais'}
                <span aria-hidden="true">→</span>
              </a>
            </Shine>
            {promo.secondaryHref && (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                className="promo-banner__secondary font-semibold"
                onPress={() =>
                  navigate(promo.secondaryHref, { transitionTypes: ['push', 'nav-forward'] })
                }
              >
                {promo.secondaryLabel || 'Ver mais'}
              </Button>
            )}
          </div>
          {promo.disclaimer && <p className="promo-banner__disclaimer">{promo.disclaimer}</p>}
        </div>

        {promo.image && (
          <figure className="promo-banner__media">
            <img
              src={promo.image}
              alt={promo.imageAlt || promo.title}
              loading="lazy"
              width="720"
              height="1280"
            />
            {promo.badge && <span className="promo-banner__badge">{promo.badge}</span>}
          </figure>
        )}
      </div>
    </section>
  );
}
