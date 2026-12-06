import React, { useState } from 'react';
import { Button } from '@heroui/react';
import { navigate } from '../router.js';
import { Link } from './Link.jsx';
import { MutedVideo } from './MutedVideo.jsx';

export function PreparationFlow({ preparation, compact = false, aboutHref }) {
  const [active, setActive] = useState(0);
  const steps = preparation?.steps || [];
  const current = steps[active];

  if (!current) return null;

  return (
    <section className={compact ? 'prep-section prep-section--compact' : 'prep-section'} aria-labelledby="prep-title">
      <div className="container prep-inner">
        <div className="prep-copy">
          {!compact && <span className="eyebrow">{preparation.eyebrow}</span>}
          <h2 id="prep-title" className="prep-title">
            {preparation.title}
          </h2>
          {!compact && <p className="prep-intro">{preparation.intro}</p>}

          <ol className="prep-steps">
            {steps.map((step, index) => (
              <li key={step.id}>
                <button
                  type="button"
                  className={`prep-step${index === active ? ' is-active' : ''}`}
                  aria-current={index === active ? 'step' : undefined}
                  onClick={() => setActive(index)}
                >
                  <span className="prep-step__number">{step.number}</span>
                  <span className="prep-step__body">
                    <strong>{compact ? step.shortTitle || step.title : step.title}</strong>
                    {!compact && <span className="prep-step__text">{step.text}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>

          {compact && <p className="prep-intro" aria-live="polite">{current.text}</p>}

          {preparation.cta ? (
            <div className="prep-actions">
              <Button
                variant="primary"
                size="lg"
                className="prep-cta"
                onPress={() => navigate(preparation.cta.href)}
              >
                {preparation.cta.label}
              </Button>
              <span className="prep-actions__note">Sem compromisso. Resposta em até 1 dia útil.</span>
            </div>
          ) : null}
          {aboutHref ? (
            <p className="prep-about-link">
              <Link href={aboutHref}>Veja a apresentação da farmácia</Link>
            </p>
          ) : null}
        </div>

        <div className="prep-media">
          <MutedVideo
            key={current.id}
            src={current.video}
            poster={current.poster}
            frameClassName="prep-video-frame"
            preload={preparation.autoplay === true ? 'metadata' : 'none'}
            autoPlay={preparation.autoplay === true}
            playInView
            onEnded={() => setActive((i) => (i + 1) % steps.length)}
            soundToggle={preparation.sound === true}
            ariaLabel={`${current.number}. ${current.title}`}
          />
          <p className="prep-caption">{preparation.note}</p>
        </div>
      </div>
    </section>
  );
}
