import React, { useEffect, useState } from 'react';
import { getCurrentTheme, toggleTheme } from '../utils/theme.js';

/**
 * Alternador de tema claro/escuro com animação .t-toggle (transitions.dev).
 */
export function ThemeToggleButton({ id = 'theme-toggle-btn', variant = 'header' }) {
  const [theme, setTheme] = useState(() => getCurrentTheme());
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const onThemeChange = (e) => {
      setTheme(e.detail?.theme || getCurrentTheme());
    };
    window.addEventListener('store:themechange', onThemeChange);
    return () => window.removeEventListener('store:themechange', onThemeChange);
  }, []);

  const isDark = theme === 'dark';
  const wrapClass =
    variant === 'admin'
      ? 'theme-switch-control theme-switch-admin'
      : variant === 'header'
        ? 'theme-switch-control theme-switch-plain'
        : variant === 'panel'
          ? 'theme-switch-control theme-switch-panel'
          : 'theme-switch-control';
  const title = isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro';

  const handleToggle = () => {
    setInitialized(true);
    document.querySelectorAll('.t-toggle[data-theme-toggle]').forEach((el) => {
      el.classList.add('is-init');
    });
    const next = toggleTheme();
    setTheme(next);
  };

  return (
    <div className={wrapClass} title={title}>
      {variant === 'panel' ? (
        <span className="theme-switch-copy">
          <span className="theme-switch-caption">Modo de exibição</span>
          <label className="theme-switch-label" htmlFor={id}>
            {isDark ? 'Escuro' : 'Claro'}
          </label>
        </span>
      ) : null}
      <button
        type="button"
        id={id}
        className={`t-toggle theme-toggle-track${initialized ? ' is-init' : ''}`}
        role="switch"
        data-theme-toggle="true"
        data-on={isDark ? 'true' : 'false'}
        aria-checked={isDark ? 'true' : 'false'}
        aria-label="Alternar modo escuro e claro"
        onClick={handleToggle}
      >
        <span className="t-toggle-thumb theme-toggle-thumb" aria-hidden="true">
          <svg
            className="theme-icon-sun"
            viewBox="0 0 16 16"
            width="11"
            height="11"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <circle cx="8" cy="8" r="2.8" />
            <path d="M8 1.5v1.4M8 13.1v1.4M1.5 8h1.4M13.1 8h1.4M3.4 3.4l1 1M11.6 11.6l1 1M12.6 3.4l-1 1M4.4 11.6l-1 1" />
          </svg>
          <svg
            className="theme-icon-moon"
            viewBox="0 0 16 16"
            width="10"
            height="10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M13.2 9.9A5.4 5.4 0 0 1 6.1 2.8a5.5 5.5 0 1 0 7.1 7.1Z" />
          </svg>
        </span>
      </button>
      {variant !== 'panel' ? (
        <label className="theme-switch-label" htmlFor={id} hidden={variant === 'header'}>
          {isDark ? 'Escuro' : 'Claro'}
        </label>
      ) : null}
    </div>
  );
}
