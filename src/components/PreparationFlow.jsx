import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@heroui/react';
import { navigate } from '../router.js';

const SOUND_COUNT_KEY = 'store_video_sound_count_v1';

function readPlayCount() {
  try {
    return Number(window.localStorage.getItem(SOUND_COUNT_KEY) || 0);
  } catch {
    return 0;
  }
}

function savePlayCount(value) {
  try {
    window.localStorage.setItem(SOUND_COUNT_KEY, String(value));
  } catch {
    /* modo privado: segue sem persistir */
  }
}

const IconSoundOn = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4Z" />
    <path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a7.5 7.5 0 0 1 0 12" />
  </svg>
);

const IconSoundOff = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4Z" />
    <path d="m16 9 5 6M21 9l-5 6" />
  </svg>
);

export function PreparationFlow({ preparation }) {
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(() => readPlayCount() >= 2);
  const [inView, setInView] = useState(false);
  const sectionRef = useRef(null);
  const videoRef = useRef(null);
  const countedRef = useRef(false);
  const userSoundRef = useRef(false);
  const steps = preparation?.steps || [];
  const current = steps[active];

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '280px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !inView) return;
    video.muted = muted;
    const attempt = video.play();
    if (attempt?.catch) {
      attempt.catch(() => {
        video.muted = true;
        setMuted(true);
        video.play().catch(() => {});
      });
    }
  }, [active, muted, inView]);

  useEffect(() => {
    countedRef.current = false;
  }, [active]);

  if (!current) return null;

  const selectStep = (index) => {
    setActive(index);
  };

  const handlePlay = () => {
    if (countedRef.current) return;
    countedRef.current = true;
    const next = readPlayCount() + 1;
    savePlayCount(next);
    if (next > 2 && !userSoundRef.current) {
      setMuted(true);
    }
  };

  const toggleSound = () => {
    const nextMuted = !muted;
    userSoundRef.current = !nextMuted;
    setMuted(nextMuted);
  };

  return (
    <section ref={sectionRef} className="prep-section" aria-labelledby="prep-title">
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
            {inView ? (
              <>
                <video
                  key={current.id}
                  ref={videoRef}
                  src={current.video}
                  poster={current.poster}
                  muted={muted}
                  loop
                  playsInline
                  autoPlay
                  preload="metadata"
                  onPlay={handlePlay}
                  aria-label={`${current.number}. ${current.title}`}
                />
                <button
                  type="button"
                  className={`prep-sound${muted ? ' is-muted' : ''}`}
                  onClick={toggleSound}
                  aria-label={muted ? 'Ativar som do vídeo' : 'Desativar som do vídeo'}
                  title={muted ? 'Ativar som' : 'Desativar som'}
                >
                  {muted ? <IconSoundOff /> : <IconSoundOn />}
                  <span>{muted ? 'Ativar som' : 'Som ligado'}</span>
                </button>
              </>
            ) : (
              <img
                className="prep-poster"
                src={current.poster}
                alt=""
                width="720"
                height="1280"
                loading="lazy"
              />
            )}
          </div>
          <p className="prep-caption">{preparation.note}</p>
        </div>
      </div>
    </section>
  );
}
