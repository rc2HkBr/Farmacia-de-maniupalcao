import React, { useEffect } from 'react';
import { brand, brandHelpers } from '../config/brand.js';
import { PharmaStory, BehindTheScenes, QualityDelivery } from '../components/PharmaSections.jsx';

export function AboutPage() {
  const story = brand.copy.story;
  const owners = brand.copy.owners;
  const institutional = brand.copy.institutional;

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
      <section className="container pharma-about-hero colatto-about-hero" aria-labelledby="pharma-about-title">
        <div className="colatto-about-hero__copy">
          <span className="eyebrow">Sobre nós</span>
          <h1 id="pharma-about-title" className="section-title">
            {institutional?.title || `Conheça a ${brand.name}`}
          </h1>
          <p>
            {brand.copy.footerBlurb}
          </p>

          {institutional ? (
            <div className="colatto-about-actions">
              <a className="btn btn-primary" href="#sobre-videos">
                Ver vídeos da Colatto
              </a>
              <a className="btn btn-outline" href={institutional.award} target="_blank" rel="noopener noreferrer">
                Ver o Mérito Empresarial 2023
              </a>
            </div>
          ) : null}

          {institutional ? (
            <dl className="colatto-about-facts">
              <div>
                <dt>{brand.foundedYear}</dt>
                <dd>Desde o início, em Unaí</dd>
              </div>
              <div>
                <dt>2023</dt>
                <dd>Mérito Empresarial ACE/CDL Unaí</dd>
              </div>
              <div>
                <dt>{brand.address.city}-{brand.address.uf}</dt>
                <dd>{brandHelpers.streetLine}, {brand.address.district}</dd>
              </div>
            </dl>
          ) : null}
        </div>

        <figure className="colatto-about-hero__media">
          <picture>
            <source media="(max-width: 740px)" srcSet="/assets/banners/colatto-laboratorio-mobile.webp" />
            <img
              src="/assets/banners/colatto-laboratorio.webp"
              alt=""
              width="1672"
              height="941"
              fetchPriority="high"
            />
          </picture>
          <figcaption>Imagem ilustrativa de manipulação farmacêutica.</figcaption>
        </figure>
      </section>

      {institutional ? (
        <BehindTheScenes content={{
          sectionId: 'sobre-videos',
          eyebrow: 'Colatto em vídeo',
          title: 'A farmácia, os bastidores e a comunidade',
          text: 'Veja a fachada da loja, os vídeos ilustrativos de preparo e as ações com o LEO Clube de Unaí.',
          link: 'https://www.instagram.com/farmaciacolatto/',
          linkLabel: 'Seguir no Instagram',
          items: [
            ...(institutional.video ? [{
              title: 'Visite a Colatto em vídeo',
              tag: 'Anuncia Unaí',
              duration: '1 min 53 s',
              text: 'Veja a fachada e a entrada da loja na Rua São José, no Centro de Unaí.',
              source: institutional.video,
            }] : []),
            {
              title: 'Como funciona a manipulação',
              tag: 'Vídeo ilustrativo',
              text: 'Veja como funciona a pesagem e o preparo de uma fórmula.',
              video: '/assets/video/preparo-02-manipulacao.mp4',
              poster: '/assets/video/preparo-02-manipulacao.jpg',
            },
            {
              title: 'Controle de qualidade',
              tag: 'Vídeo ilustrativo',
              text: 'Conferência, encapsulamento e rotulagem antes de chegar até você.',
              video: '/assets/video/preparo-03-qualidade.mp4',
              poster: '/assets/video/preparo-03-qualidade.jpg',
            },
            ...institutional.campaigns.map(({ title, label, url }) => ({
              title, tag: 'LEO Clube de Unaí', text: label, source: url,
            })),
          ],
        }} />
      ) : null}

      {institutional ? (
        <section className="section-block container colatto-history" aria-labelledby="colatto-history-title">
          <div className="colatto-history__top">
            <div className="colatto-history__copy">
              <span className="eyebrow">Nossa história</span>
              <h2 id="colatto-history-title" className="section-title">
                Uma trajetória feita em Unaí.
              </h2>
              <p>
                Desde {brand.foundedYear}, a Colatto construiu sua história perto de quem mora e
                trabalha em Unaí. Manipulação própria, atendimento farmacêutico e entregas locais
                fazem parte dessa caminhada.
              </p>
              {institutional.award ? (
                <a
                  className="btn btn-outline"
                  href={institutional.award}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Ver o reconhecimento de 2023
                </a>
              ) : null}
            </div>

            {institutional.awardImage ? (
              <figure className="colatto-history__award">
                <img
                  src={institutional.awardImage}
                  alt={`Equipe da Farmácia Colatto no ${institutional.awardTitle || 'reconhecimento de 2023'}`}
                  width="1080"
                  height="1080"
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>{institutional.awardTitle}</figcaption>
              </figure>
            ) : null}
          </div>

          <ol className="colatto-timeline">
            <li>
              <span className="colatto-timeline__year">{brand.foundedYear}</span>
              <strong>Começa a história da Colatto</strong>
              <p>Início da farmácia em Unaí, com atendimento próximo e fórmulas manipuladas.</p>
            </li>
            <li>
              <span className="colatto-timeline__year">2023</span>
              <strong>Mérito Empresarial ACE/CDL Unaí</strong>
              <p>
                Reconhecimento no segmento Farmácia de Manipulação.{' '}
                <a href={institutional.award} target="_blank" rel="noopener noreferrer">
                  Ver publicação
                </a>
                {institutional.awardSource ? (
                  <>
                    {' · '}
                    <a href={institutional.awardSource} target="_blank" rel="noopener noreferrer">
                      Jornal Noroeste de Minas
                    </a>
                  </>
                ) : null}
              </p>
            </li>
            <li>
              <span className="colatto-timeline__year">
                {String(institutional.campaigns?.[0]?.date || '2025').slice(0, 4)}
              </span>
              <strong>Outubro Rosa e Novembro Azul</strong>
              <p>
                {institutional.campaigns?.map((campaign, index) => (
                  <React.Fragment key={campaign.title}>
                    {index > 0 ? ' e ' : ''}
                    <a href={campaign.url} target="_blank" rel="noopener noreferrer">
                      {campaign.title}
                    </a>
                  </React.Fragment>
                ))}
                {' '}com o LEO Clube de Unaí.
              </p>
            </li>
            {institutional.recognition ? (
              <li>
                <span className="colatto-timeline__year">2025</span>
                <strong>{institutional.recognition.title}</strong>
                <p>
                  {institutional.recognition.categories}.{' '}
                  <a href={institutional.recognition.source} target="_blank" rel="noopener noreferrer">
                    Consultar lista oficial
                  </a>
                </p>
              </li>
            ) : null}
            <li>
              <span className="colatto-timeline__year">Hoje</span>
              <strong>Manipulação própria e entrega local</strong>
              <p>
                Fórmulas feitas na farmácia, retirada na {brandHelpers.streetLine} ou entrega por
                motoboy em {brand.address.city}.
              </p>
            </li>
          </ol>
        </section>
      ) : null}

      {storyContent ? <PharmaStory content={storyContent} /> : null}
      {owners ? <BehindTheScenes content={owners} /> : null}
      {brand.copy.qualityDelivery ? <QualityDelivery content={brand.copy.qualityDelivery} /> : null}
    </div>
  );
}
