import React from 'react';

/**
 * Cabeçalho único de cada aba do painel (mesmo padrão do dashboard, inspirado na Nutrishop).
 * Use no topo de cada tela: kicker (área), title (nome da aba), sub (uma frase) e action (botão opcional).
 */
export function AdminPageHero({ kicker, title, sub, action, id }) {
  return (
    <section className="ad-hero" aria-labelledby={id}>
      <div>
        {kicker ? <span className="ad-hero-kicker">{kicker}</span> : null}
        <h1 className="ad-hero-title" id={id}>
          {title}
        </h1>
        {sub ? <p className="ad-hero-sub">{sub}</p> : null}
      </div>
      {action ? <div className="ad-hero-actions">{action}</div> : null}
    </section>
  );
}
