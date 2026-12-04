import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Chip } from '@heroui/react';
import { navigate } from '../router.js';
import { showToast } from '../utils/format.js';
import { brand } from '../config/brand.js';
import {
  INSTAGRAM_PROFILE,
  OFFICIAL_VIDEOS,
  TV_CATEGORIES,
  TV_PROGRAMS,
  instagramPostUrl,
} from '../data/viviContent.js';

function formatDate(iso) {
  try {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    });
  } catch {
    return '';
  }
}

function formatTime(seconds) {
  const value = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const mins = Math.floor(value / 60);
  const secs = Math.floor(value % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

const IconPlay = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
  </svg>
);

const IconPause = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <rect x="7" y="5" width="3.6" height="14" rx="1" />
    <rect x="13.4" y="5" width="3.6" height="14" rx="1" />
  </svg>
);

const IconVolumeOff = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9v6h3.5L12 19V5L7.5 9H4Z" fill="currentColor" stroke="none" />
    <path d="m16 9 4 6m0-6-4 6" />
  </svg>
);

const IconVolumeOn = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9v6h3.5L12 19V5L7.5 9H4Z" fill="currentColor" stroke="none" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" />
  </svg>
);

const IconFullscreen = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

function ViviPlayer({ media }) {
  const playerRef = useRef(null);
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const lastTickRef = useRef(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.play?.().catch(() => setPlaying(false));
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play?.().catch(() => {});
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const handleSeek = (event) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    const pct = Number(event.target.value);
    video.currentTime = (pct / 100) * video.duration;
    setProgress(pct);
  };

  const toggleFullscreen = () => {
    const node = playerRef.current;
    if (!node) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      node.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="vivi-player" ref={playerRef}>
      <video
        ref={videoRef}
        poster={media.poster}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => {
          const now = performance.now();
          if (now - lastTickRef.current < 280) return;
          lastTickRef.current = now;
          const video = event.currentTarget;
          if (video.duration) setProgress((video.currentTime / video.duration) * 100);
        }}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
        aria-label="Filme institucional da Vivi Naturalis"
      >
        {media.webm ? <source src={media.webm} type="video/webm" /> : null}
        <source src={media.film} type="video/mp4" />
      </video>

      <div className="vivi-player__overlay" aria-hidden="true">
        <span className="vivi-player__badge">
          <i /> Vivi Naturalis TV
        </span>
        <span className="vivi-player__label">Filme institucional · Unaí-MG</span>
      </div>

      <div className="vivi-player__controls">
        <button
          type="button"
          className="vivi-player__btn"
          onClick={togglePlay}
          aria-label={playing ? 'Pausar filme' : 'Reproduzir filme'}
        >
          {playing ? <IconPause /> : <IconPlay />}
        </button>

        <span className="vivi-player__time">{formatTime((progress / 100) * duration)}</span>
        <input
          type="range"
          min="0"
          max="100"
          step="0.1"
          value={progress}
          onChange={handleSeek}
          className="vivi-player__range"
          aria-label="Progresso do filme"
        />
        <span className="vivi-player__time">{formatTime(duration)}</span>

        <button
          type="button"
          className="vivi-player__btn"
          onClick={toggleMute}
          aria-label={muted ? 'Ativar áudio (filme sem áudio)' : 'Silenciar'}
          title="O filme institucional é sem áudio"
        >
          {muted ? <IconVolumeOff /> : <IconVolumeOn />}
        </button>
        <button
          type="button"
          className="vivi-player__btn"
          onClick={toggleFullscreen}
          aria-label="Assistir em tela cheia"
        >
          <IconFullscreen />
        </button>
      </div>
    </div>
  );
}

function ProgramIcon({ name }) {
  const common = {
    viewBox: '0 0 24 24',
    width: 22,
    height: 22,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };
  if (name === 'chat') {
    return <svg {...common}><path d="M4 5h16v11H9l-5 4V5Z" /><path d="M8 9h8M8 12h5" /></svg>;
  }
  if (name === 'heart') {
    return <svg {...common}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" /></svg>;
  }
  if (name === 'leaf') {
    return <svg {...common}><path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14Z" /><path d="M5 19c3-4 6-6 10-7" /></svg>;
  }
  if (name === 'document') {
    return <svg {...common}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 12h6M9 16h4" /></svg>;
  }
  if (name === 'drop') {
    return <svg {...common}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" /></svg>;
  }
  return <svg {...common}><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" /><path d="M7.5 15h9" /></svg>;
}

export function ViviTVPage() {
  const [category, setCategory] = useState('Todos');
  const [query, setQuery] = useState('');
  const [featuredId, setFeaturedId] = useState(TV_PROGRAMS[0].id);
  const [activeVideo, setActiveVideo] = useState(OFFICIAL_VIDEOS[0]);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobile(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const featured = TV_PROGRAMS.find((program) => program.id === featuredId) || TV_PROGRAMS[0];
  const baseMedia = brand.copy.tvMedia || {};
  const media = isMobile
    ? {
        film: baseMedia.mobileFilm || baseMedia.film,
        webm: baseMedia.mobileWebm || baseMedia.webm,
        poster: baseMedia.mobilePoster || baseMedia.poster,
      }
    : baseMedia;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return TV_PROGRAMS.filter((program) => {
      if (category !== 'Todos' && program.category !== category) return false;
      if (!term) return true;
      return `${program.title} ${program.category} ${program.description}`.toLowerCase().includes(term);
    });
  }, [category, query]);

  const openProgram = (program) => {
    setFeaturedId(program.id);
    document.getElementById('vivi-tv-featured')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleShare = async () => {
    const url = `${brand.baseUrl}/tv`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Vivi Naturalis TV', url });
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast('Link da Vivi TV copiado.', { variant: 'success' });
    } catch {
      // usuário cancelou o compartilhamento
    }
  };

  return (
    <div className="vivi-tv-page">
      <section className="container vivi-tv-hero">
        <div className="vivi-tv-hero__top">
          <span className="vivi-tv-live">
            <i aria-hidden="true" /> Vivi Naturalis TV
          </span>
          <Button variant="ghost" size="sm" onPress={() => navigate('/')}>
            Voltar para a home
          </Button>
        </div>
        <h1>
          Vídeo, cuidado
          <br />
          <em>e verdade.</em>
        </h1>
        <p>
          Uma extensão da farmácia para assistir com calma. O filme institucional apresenta a Vivi,
          a rotina da farmácia e o cuidado que existe antes da fórmula chegar até você. Os conteúdos
          oficiais com áudio estão no Instagram.
        </p>

        <div className="vivi-tv-stage" id="vivi-tv-featured">
          <ViviPlayer key={media.film} media={media} />

          <aside className="vivi-tv-side">
            <div className="vivi-tv-panel">
              <div className="vivi-tv-panel__eyebrow">
                <Chip size="sm" variant="soft" className="vivi-tv-chip">
                  {featured.category}
                </Chip>
                <span>Em produção</span>
              </div>
              <h3>{featured.title}</h3>
              <p>{featured.description}</p>
              <div className="vivi-tv-panel__row">
                <span>Duração</span>
                <strong>{featured.duration}</strong>
              </div>
              <div className="vivi-tv-panel__row">
                <span>Publicação</span>
                <strong>Instagram oficial</strong>
              </div>
              <a
                className="vivi-tv-panel__cta"
                href={INSTAGRAM_PROFILE}
                target="_blank"
                rel="noopener noreferrer"
              >
                Assistir com áudio no Instagram
              </a>
              <button type="button" className="vivi-tv-share" onClick={handleShare}>
                Compartilhar a Vivi TV
              </button>
            </div>
            <div className="vivi-tv-panel vivi-tv-panel--quiet">
              <h3>No ar</h3>
              <div className="vivi-tv-panel__row">
                <span>Filme institucional</span>
                <strong>14 s · sem áudio</strong>
              </div>
              <div className="vivi-tv-panel__row">
                <span>Representante</span>
                <strong>Vivi</strong>
              </div>
              <div className="vivi-tv-panel__row">
                <span>Instagram</span>
                <strong>
                  <a href={INSTAGRAM_PROFILE} target="_blank" rel="noopener noreferrer">
                    {brand.instagram}
                  </a>
                </strong>
              </div>
            </div>
          </aside>
        </div>

        <div className="vivi-tv-toolbar">
          <input
            type="search"
            className="vivi-tv-search"
            placeholder="Buscar programa ou assunto"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Buscar programas da Vivi TV"
          />
          <div className="vivi-tv-filters" role="group" aria-label="Filtrar por categoria">
            {TV_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                className={`vivi-tv-filter${category === item ? ' is-active' : ''}`}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="vivi-tv-grid">
          {filtered.map((program) => (
            <button
              key={program.id}
              type="button"
              className={`vivi-tv-card${program.id === featured.id ? ' is-active' : ''}`}
              onClick={() => openProgram(program)}
            >
              <span className="vivi-tv-card__poster">
                {program.poster ? (
                  <img src={program.poster} alt="" loading="lazy" />
                ) : (
                  <span aria-hidden="true">
                    <ProgramIcon name={program.icon} />
                  </span>
                )}
                <em>{program.duration}</em>
              </span>
              <span className="vivi-tv-card__body">
                <span>{program.category}</span>
                <strong>{program.title}</strong>
                <span className="vivi-tv-card__desc">{program.description}</span>
              </span>
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <p style={{ color: 'rgba(251,248,242,.6)', marginTop: '1rem' }}>
            Nenhum programa encontrado para esta busca.
          </p>
        ) : null}

        <section className="vivi-tv-reels" aria-labelledby="vivi-tv-reels-title">
          <div className="section-head">
            <div>
              <span className="eyebrow" style={{ color: '#f3b3a8' }}>Direto da Vivi</span>
              <h2
                className="section-title"
                id="vivi-tv-reels-title"
                style={{ color: 'var(--vivi-cream)', marginTop: '0.45rem' }}
              >
                Vídeos oficiais
              </h2>
              <p style={{ color: 'rgba(251,248,242,.6)', maxWidth: '56ch' }}>
                Publicações do perfil da Vivi reproduzidas diretamente no site, com áudio e tela cheia.
              </p>
            </div>
            <a
              className="vivi-tv-share"
              href={INSTAGRAM_PROFILE}
              target="_blank"
              rel="noopener noreferrer"
              style={{ width: 'auto', marginTop: 0 }}
            >
              Abrir o perfil
            </a>
          </div>

          <div className="vivi-tv-reels__grid">
            <div className="vivi-tv-reel-player">
              <video
                key={activeVideo.id}
                controls
                playsInline
                preload="metadata"
                poster={activeVideo.poster}
                aria-label={activeVideo.title}
              >
                <source src={activeVideo.webm} type="video/webm" />
                <source src={activeVideo.video} type="video/mp4" />
              </video>
              <div className="vivi-tv-reel-meta">
                <span>
                  {formatDate(activeVideo.date)} · {activeVideo.duration}
                </span>
                <a
                  href={instagramPostUrl(activeVideo.code)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver no Instagram
                </a>
              </div>
            </div>

            <div className="vivi-tv-reel-list">
              {OFFICIAL_VIDEOS.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  className={`vivi-tv-reel-card${activeVideo.id === video.id ? ' is-active' : ''}`}
                  onClick={() => setActiveVideo(video)}
                >
                  <img src={video.poster} alt="" loading="lazy" />
                  <span>
                    <strong>{video.title}</strong>
                    <span>{video.duration} · vídeo oficial</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </section>
    </div>
  );
}
