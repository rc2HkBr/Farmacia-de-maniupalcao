import React, { useMemo, useState } from 'react';
import { Button } from '@heroui/react';
import { navigate } from '../router.js';
import { showToast } from '../utils/format.js';
import { Link } from '../components/Link.jsx';
import { brand } from '../config/brand.js';
import {
  INSTAGRAM_POSTS,
  INSTAGRAM_PROFILE,
  TV_CATEGORIES,
  TV_PROGRAMS,
  instagramEmbedUrl,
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
  const [playing, setPlaying] = useState(false);

  const featured = TV_PROGRAMS.find((program) => program.id === featuredId) || TV_PROGRAMS[0];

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
    setPlaying(false);
    document.getElementById('vivi-tv-featured')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const playFeatured = () => {
    if (featured.video) {
      setPlaying(true);
      return;
    }
    window.open(INSTAGRAM_PROFILE, '_blank', 'noopener,noreferrer');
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
          Uma extensão da farmácia para assistir com calma: bastidores da manipulação, dúvidas
          respondidas pela Vivi e conteúdos sobre a rotina de cuidado. O player oficial recebe os
          vídeos autorizados da farmácia; enquanto isso, o perfil no Instagram é a fonte pública.
        </p>

        <div className="vivi-tv-stage" id="vivi-tv-featured">
          <div className="vivi-tv-screen">
            {playing && featured.video ? (
              <video
                src={featured.video}
                poster={featured.poster}
                controls
                autoPlay
                playsInline
                aria-label={featured.title}
              />
            ) : (
              <>
                {featured.poster ? (
                  <img src={featured.poster} alt="" />
                ) : (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'grid',
                      placeItems: 'center',
                      color: 'rgba(251,248,242,.24)',
                      fontFamily: 'var(--font-display)',
                      fontSize: '7rem',
                      fontStyle: 'italic',
                    }}
                  >
                    {featured.title.slice(0, 1)}
                  </span>
                )}
                <button
                  type="button"
                  className="vivi-tv-screen__play"
                  onClick={playFeatured}
                  aria-label={`Assistir ${featured.title}`}
                >
                  <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
                    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                  </svg>
                </button>
                <div className="vivi-tv-screen__body">
                  <span className="vivi-tv-badge">{featured.category}</span>
                  <h2>{featured.title}</h2>
                  <p>{featured.description}</p>
                </div>
              </>
            )}
          </div>

          <aside className="vivi-tv-side">
            <div className="vivi-tv-panel">
              <h3>{featured.title}</h3>
              <p>{featured.description}</p>
              <div className="vivi-tv-panel__row">
                <span>Duração</span>
                <strong>{featured.duration}</strong>
              </div>
              <div className="vivi-tv-panel__row">
                <span>Categoria</span>
                <strong>{featured.category}</strong>
              </div>
              <div className="vivi-tv-panel__row">
                <span>Publicação</span>
                <strong>Instagram oficial</strong>
              </div>
              <button type="button" className="vivi-tv-share" onClick={handleShare}>
                Compartilhar a Vivi TV
              </button>
            </div>
            <div className="vivi-tv-panel">
              <h3>Assista também</h3>
              <div className="vivi-tv-panel__row">
                <span>YouTube</span>
                <strong>Em breve</strong>
              </div>
              <div className="vivi-tv-panel__row">
                <span>Instagram</span>
                <strong>
                  <a
                    href={INSTAGRAM_PROFILE}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--vivi-coral)' }}
                  >
                    {brand.instagram}
                  </a>
                </strong>
              </div>
              <div className="vivi-tv-panel__row">
                <span>WhatsApp</span>
                <strong>Atendimento da equipe</strong>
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
              className="vivi-tv-card"
              onClick={() => openProgram(program)}
              style={{ textAlign: 'left', cursor: 'pointer' }}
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

        <section className="vivi-tv-instagram" aria-labelledby="vivi-tv-insta-title">
          <div className="section-head">
            <div>
              <span className="eyebrow" style={{ color: '#f3b3a8' }}>Direto do Instagram</span>
              <h2
                className="section-title"
                id="vivi-tv-insta-title"
                style={{ color: 'var(--vivi-cream)', marginTop: '0.45rem' }}
              >
                O feed oficial da Vivi
              </h2>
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
          <div className="vivi-tv-instagram__grid">
            <div className="vivi-tv-embed">
              <iframe
                src={instagramEmbedUrl(INSTAGRAM_POSTS[0].code)}
                title="Publicação oficial da Vivi Naturalis no Instagram"
                loading="lazy"
                allowTransparency="true"
                allowFullScreen
              />
            </div>
            <div className="vivi-tv-post-list">
              {INSTAGRAM_POSTS.slice(0, 8).map((post) => (
                <a
                  key={post.code}
                  className="vivi-tv-post"
                  href={instagramPostUrl(post.code)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <strong>{post.kind === 'video' ? 'Vídeo no Instagram' : 'Publicação no Instagram'}</strong>
                  <span>{formatDate(post.date)}</span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </section>
    </div>
  );
}
