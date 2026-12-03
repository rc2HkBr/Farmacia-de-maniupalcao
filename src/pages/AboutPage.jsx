import React, { useEffect } from 'react';
import { brand } from '../config/brand.js';
import { PharmaStory, BehindTheScenes } from '../components/PharmaSections.jsx';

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
        videoHref: owners ? '#sobre-videos' : undefined,
        cta: { label: 'Falar com a equipe', whatsapp: true },
        secondaryCta: owners
          ? { label: 'Assistir ao vídeo da premiação', href: '#sobre-videos' }
          : null,
      }
    : null;

  const aboutHero = brand.copy.aboutHero || {};

  return (
    <div className="page-reveal pharma-about">
      <section className="container pharma-about-hero" aria-labelledby="pharma-about-title">
        <span className="eyebrow">Sobre nós</span>
        <h1 id="pharma-about-title" className="section-title">
          {aboutHero.title || `Conheça a ${brand.name}`}
        </h1>
        <p>{aboutHero.text || brand.copy.metaDescription}</p>
      </section>

      {storyContent ? <PharmaStory content={storyContent} /> : null}
      {owners ? <BehindTheScenes content={owners} /> : null}
    </div>
  );
}
