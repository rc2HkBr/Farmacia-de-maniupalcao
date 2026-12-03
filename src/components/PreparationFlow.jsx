import React, { useRef, useState } from 'react';
import { Button } from '@heroui/react';
import { navigate } from '../router.js';

const IconPlay = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M8 5.5v13l10.5-6.5L8 5.5Z" />
  </svg>
);

export function PreparationFlow({ preparation }) {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef(null);
  const steps = preparation?.steps || [];
  const current = steps[active];

  if (!current) return null;

  const selectStep = (index) => {
    setActive(index);
    if (playing) {
      const video = videoRef.current;
      if (video) {
        video.currentTime = 0;
        video.play().catch(() => {});
      }
    }
  };

  return (
    <section className="prep-section" aria-labelledby="prep-title">
      <div className="container prep-inner">
        <div className="prep-copy">
          <span className="eyebrow">{preparation.eyebrow}</span>
          <h2 id="prep-title" className="prep-title">
            {preparation.title}
          </h2>
          <p className="prep-intro">{preparation.intro}</p>

          <ol className="prep-steps">
            {steps.map((step, index) => (
              <li key={step.id}>
                <button
                  type="button"
                  className={`prep-step${index === active ? ' is-active' : ''}`}
                  aria-current={index === active ? 'step' : undefined}
                  onClick={() => selectStep(index)}
                >
                  <span className="prep-step__number">{step.number}</span>
                  <span className="prep-step__body">
                    <strong>{step.title}</strong>
                    <span className="prep-step__text">{step.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>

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
        </div>

        <div className="prep-media">
          <div className="prep-video-frame">
            {playing ? (
              <video
                key={current.id}
                ref={videoRef}
                src={current.video}
                poster={current.poster}
                muted
                loop
                playsInline
                autoPlay
                preload="auto"
                aria-label={`${current.number}. ${current.title}`}
              />
            ) : (
              <button
                type="button"
                className="prep-cover"
                onClick={() => setPlaying(true)}
                aria-label={`Assistir ao preparo: ${current.title}`}
              >
                <img src={current.poster} alt="" width="720" height="1280" loading="lazy" />
                <span className="prep-cover__shade" aria-hidden="true" />
                <span className="prep-cover__play" aria-hidden="true">
                  <IconPlay />
                </span>
                <span className="prep-cover__label">Assistir ao preparo</span>
              </button>
            )}
          </div>
          <p className="prep-active-text" aria-live="polite">
            <span>{current.number}</span> {current.text}
          </p>
          <p className="prep-caption">{preparation.note}</p>
        </div>
      </div>
    </section>
  );
}
