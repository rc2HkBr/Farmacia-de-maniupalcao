import React, { useEffect, useRef, useState } from 'react';

// Palco "Ver em 3D" da galeria do produto. three.js e a cena só são baixados
// quando este componente monta (a pessoa tocou em "Ver em 3D").
export function Product3DViewer({ slug, name, onClose }) {
  const hostRef = useRef(null);
  const ctrlRef = useRef(null);
  const [status, setStatus] = useState('loading');
  const [coarse] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  );

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    hostRef.current?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    import('./product3dScene.js')
      .then(({ mountProduct3D }) => mountProduct3D(hostRef.current, slug, { reducedMotion }))
      .then((ctrl) => {
        if (!alive) {
          ctrl.dispose();
          return;
        }
        ctrlRef.current = ctrl;
        setStatus('ready');
      })
      .catch((err) => {
        console.warn('[3D] não foi possível abrir o modelo:', err);
        if (alive) setStatus('error');
      });
    return () => {
      alive = false;
      ctrlRef.current?.dispose();
      ctrlRef.current = null;
    };
  }, [slug]);

  const handleKey = (e) => {
    const ctrl = ctrlRef.current;
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose?.();
      return;
    }
    if (!ctrl) return;
    const step = Math.PI / 12;
    const actions = {
      ArrowLeft: () => ctrl.orbit(-step),
      ArrowRight: () => ctrl.orbit(step),
      ArrowUp: () => ctrl.orbit(0, -step / 2),
      ArrowDown: () => ctrl.orbit(0, step / 2),
      '+': () => ctrl.zoom(1),
      '=': () => ctrl.zoom(1),
      '-': () => ctrl.zoom(-1),
      0: () => ctrl.reset(),
    };
    const fn = actions[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  };

  const ready = status === 'ready';

  return (
    <div className="colatto-3d" data-status={status}>
      <div
        ref={hostRef}
        className="colatto-3d__canvas"
        role="img"
        tabIndex={0}
        aria-label={`Modelo 3D ilustrativo de ${name}. Use as setas para girar, + e − para aproximar e 0 para restaurar.`}
        onKeyDown={handleKey}
      />

      {status === 'loading' ? (
        <div className="colatto-3d__status" role="status">
          <span className="colatto-3d__spinner" aria-hidden="true" />
          Carregando modelo 3D…
        </div>
      ) : null}
      {status === 'error' ? (
        <div className="colatto-3d__status" role="alert">
          Não foi possível abrir o 3D neste aparelho.
          <button type="button" className="colatto-3d__btn colatto-3d__btn--text" onClick={onClose}>
            Ver foto
          </button>
        </div>
      ) : null}

      <div className="colatto-3d__tools">
        <button
          type="button"
          className="colatto-3d__btn"
          aria-label="Afastar"
          disabled={!ready}
          onClick={() => ctrlRef.current?.zoom(-1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
        <button
          type="button"
          className="colatto-3d__btn"
          aria-label="Aproximar"
          disabled={!ready}
          onClick={() => ctrlRef.current?.zoom(1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <button
          type="button"
          className="colatto-3d__btn"
          aria-label="Restaurar posição"
          title="Restaurar posição"
          disabled={!ready}
          onClick={() => ctrlRef.current?.reset()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12a8 8 0 1 0 2.4-5.7" />
            <path d="M4 4v4.5h4.5" />
          </svg>
        </button>
        <button type="button" className="colatto-3d__btn colatto-3d__btn--text" onClick={onClose}>
          Ver foto
        </button>
      </div>

      <p className="colatto-3d__hint">
        <strong>Modelo 3D ilustrativo</strong>
        <span>{coarse ? 'Arraste para girar · Pinça para aproximar' : 'Arraste para girar · Role para aproximar'}</span>
      </p>
    </div>
  );
}
