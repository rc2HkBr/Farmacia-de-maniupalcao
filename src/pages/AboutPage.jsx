import React from 'react';
import { brand } from '../config/brand.js';
import { PharmaStory, BehindTheScenes } from '../components/PharmaSections.jsx';

export function AboutPage() {
  const story = brand.copy.story;
  const owners = brand.copy.owners;

  const storyContent = story
    ? {
        ...story,
        videoHref: '#sobre-videos',
        cta: { label: 'Falar com a equipe', whatsapp: true },
        secondaryCta: { label: 'Assistir aos vídeos', href: '#sobre-videos' },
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
          Conheça a história da Pharma Flora, a equipe que está à frente da farmácia e os vídeos
          de quem manipula, confere e entrega cada fórmula.
        </p>
      </section>

      {storyContent ? <PharmaStory content={storyContent} /> : null}
      {owners ? <BehindTheScenes content={owners} /> : null}
    </div>
  );
}
