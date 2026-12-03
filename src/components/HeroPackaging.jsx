import React from 'react';

function FlowerMark({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="currentColor">
        <ellipse cx="24" cy="11" rx="5.4" ry="8.4" />
        <ellipse cx="24" cy="37" rx="5.4" ry="8.4" />
        <ellipse cx="11" cy="24" rx="8.4" ry="5.4" />
        <ellipse cx="37" cy="24" rx="8.4" ry="5.4" />
      </g>
      <circle cx="24" cy="24" r="4.6" fill="#ee8a6a" />
    </svg>
  );
}

/**
 * Embalagens da Pharma Flora em composição 3D feita em CSS.
 * Substitui o vídeo do hero por um visual de produto com a marca em destaque.
 */
export function HeroPackaging() {
  return (
    <div
      className="hero-pack"
      role="img"
      aria-label="Embalagens da linha Pharma Flora: pote de suplemento, caixa e frasco conta-gotas com a marca Pharma Flora"
    >
      <span className="hero-pack__halo" aria-hidden="true" />
      <span className="hero-pack__ring hero-pack__ring--one" aria-hidden="true" />
      <span className="hero-pack__ring hero-pack__ring--two" aria-hidden="true" />

      <div className="hero-pack__stage" aria-hidden="true">
        <div className="pack pack--box">
          <span className="pack-box__side" />
          <span className="pack-box__front">
            <FlowerMark className="pack-box__flower" />
            <span className="pack-box__name">
              PHARMA
              <br />
              FLORA
            </span>
            <span className="pack-box__line">Suplementos</span>
            <span className="pack-box__seal">manipulado</span>
          </span>
        </div>

        <div className="pack pack--jar">
          <span className="pack-jar__lid">
            <span className="pack-jar__ridges" />
          </span>
          <span className="pack-jar__body">
            <span className="pack-jar__shine" />
            <span className="pack-label">
              <FlowerMark className="pack-label__flower" />
              <span className="pack-label__name">
                PHARMA
                <br />
                FLORA
              </span>
              <span className="pack-label__line">Fórmulas manipuladas</span>
            </span>
            <span className="pack-jar__shade" />
          </span>
        </div>

        <div className="pack pack--dropper">
          <span className="pack-dropper__cap">
            <span className="pack-dropper__ridges" />
          </span>
          <span className="pack-dropper__neck" />
          <span className="pack-dropper__body">
            <span className="pack-dropper__shine" />
            <span className="pack-dropper__label">PF</span>
          </span>
        </div>
      </div>

      <span className="hero-pack__floor" aria-hidden="true" />
    </div>
  );
}
