import React from 'react';

// Ícones de departamento (traço fino, herdam a cor do texto).
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' };

const ICONS = {
  emagrecimento: (
    <>
      <path d="M12 3c3 3.5 5 6.4 5 9.5A5 5 0 0 1 7 12.5C7 9.4 9 6.5 12 3Z" />
      <path d="M12 21v-4" />
    </>
  ),
  dermocosmeticos: (
    <>
      <path d="M9 3h6v4H9zM8 7h8l1 3v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9Z" />
      <path d="M10 13h4" />
    </>
  ),
  'queda-capilar': (
    <>
      <path d="M6 20c0-7 2-13 6-16 4 3 6 9 6 16" />
      <path d="M10 20c0-5 .7-9 2-11 1.3 2 2 6 2 11" />
    </>
  ),
  'imunidade-vitaminas': (
    <>
      <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="M12 9v6M9 12h6" />
    </>
  ),
  'saude-esportiva': (
    <>
      <path d="M4 10v4M20 10v4M7 7v10M17 7v10M7 12h10" />
    </>
  ),
  'sono-ansiedade': <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />,
  'florais-homeopatia': (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13c-4 0-6-3-6-7 4 0 6 3 6 7ZM12 13c4 0 6-3 6-7-4 0-6 3-6 7Z" />
    </>
  ),
  protocolos: (
    <>
      <rect x="3" y="8" width="18" height="12" rx="2" />
      <path d="M8 8V6a4 4 0 0 1 8 0v2M12 12v4M10 14h4" />
    </>
  ),
  receita: (
    <>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M14 3v5h5M9 12h6M9 16h4" />
    </>
  ),
};

const FALLBACK = (
  <>
    <rect x="4" y="9" width="16" height="6" rx="3" />
    <path d="M12 9v6" />
  </>
);

export function DepartmentIcon({ slug, className = 'mega-dept-icon' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...P}>
      {ICONS[slug] || FALLBACK}
    </svg>
  );
}
