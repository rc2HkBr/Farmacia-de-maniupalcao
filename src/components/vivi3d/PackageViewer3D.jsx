import React, { useEffect, useRef, useState } from 'react';

function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Uma embalagem 3D girável (arrastar / tocar). Mostra `fallback` (imagem)
 * até o Three.js carregar ou se não houver WebGL.
 */
export function PackageViewer3D({ config, fallback, className = '' }) {
  const hostRef = useRef(null);
  const viewerRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!config || !hostRef.current || !supportsWebGL()) return undefined;
    let disposed = false;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (viewerRef.current) {
      viewerRef.current.setConfig(config);
      return undefined;
    }
    import('./showcaseScene.js')
      .then(({ createViewer }) => createViewer(hostRef.current, config, { reducedMotion }))
      .then((viewer) => {
        if (disposed) {
          viewer.dispose();
          return;
        }
        viewerRef.current = viewer;
        setReady(true);
      })
      .catch(() => {});
    return () => {
      disposed = true;
    };
  }, [config]);

  useEffect(
    () => () => {
      viewerRef.current?.dispose();
      viewerRef.current = null;
    },
    [],
  );

  return (
    <div className={`pkg3d${ready ? ' is-ready' : ''} ${className}`.trim()}>
      {fallback && <img className="pkg3d__fallback" src={fallback} alt="" aria-hidden="true" />}
      <div ref={hostRef} className="pkg3d__host" />
      {ready && <span className="pkg3d__hint" aria-hidden="true">↔ arraste</span>}
    </div>
  );
}
