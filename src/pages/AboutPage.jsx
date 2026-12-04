import React, { useEffect } from 'react';
import { brand } from '../config/brand.js';
import { PharmaStory, BehindTheScenes, QualityDelivery } from '../components/PharmaSections.jsx';

export function AboutPage() {
  const story = brand.copy.story;
  const owners = brand.copy.owners;

  useEffect(() => {
    if (window.location.hash === '#sobre-videos') {
      document.getElementById('sobre-videos')?.scrollIntoView({ block: 'start' });
    }
  }, []);

  const storyContent = story
    ? {
        ...story,
        videoHref: '#sobre-videos',
        cta: { label: 'Falar com a equipe', whatsapp: true },
        secondaryCta: { label: 'Assistir ao vídeo da premiação', href: '#sobre-videos' },
      }
    : null;

  return (
    <div className="page-reveal pharma-about">
      <section className="container pharma-about-hero" aria-labelledby="pharma-about-title">
        <span className="eyebrow">Sobre nós</span>
        <h1 id="pharma-about-title" className="section-title">
          25 anos de cuidado, feitos em Unaí.
        </h1>
        <p>
          Conheça a história da Pharma Flora, a equipe que atende em Unaí e o registro da
          entrega do Mérito Empresarial 2026.
        </p>
      </section>

      {storyContent ? <PharmaStory content={storyContent} /> : null}
      {owners ? <BehindTheScenes content={owners} /> : null}
      {brand.copy.qualityDelivery ? <QualityDelivery content={brand.copy.qualityDelivery} /> : null}
    </div>
  );
}
