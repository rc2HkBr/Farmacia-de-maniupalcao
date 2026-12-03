import React from 'react';
import { Button, Card, Chip } from '@heroui/react';
import { navigate } from '../router.js';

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

export function BehindTheScenes({ content }) {
  if (!content?.video && !content?.embed) return null;

  return (
    <section className="section-block container pharma-bts" aria-labelledby="pharma-bts-title">
      <div className="pharma-bts-copy">
        <span className="eyebrow">{content.eyebrow}</span>
        <h2 id="pharma-bts-title" className="section-title">
          {content.title}
        </h2>
        <p>{content.text}</p>
        <Button
          variant="outline"
          className="rounded-sm font-semibold"
          onPress={() => window.open(content.link, '_blank', 'noopener,noreferrer')}
        >
          {content.linkLabel || 'Ver no Instagram'}
        </Button>
      </div>

      <Card className="pharma-bts-card rounded-none shadow-none">
        <div className="pharma-bts-frame">
          {content.video ? (
            <video
              src={content.video}
              poster={content.poster}
              controls
              muted
              loop
              playsInline
              preload="metadata"
              aria-label={content.title}
            />
          ) : (
            <iframe
              src={content.embed}
              title={content.title}
              loading="lazy"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </Card>
    </section>
  );
}
