import React, { useEffect, useRef, useState } from 'react';

const posterUrl = '/assets/banners/embalagens-pharmaflora.webp';

export function HeroPackaging() {
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || navigator.connection?.saveData) return;
    const canvas = canvasRef.current;
    let active = true;

    const hideCanvas = () => setRendered(false);
    canvas.addEventListener('webglcontextlost', hideCanvas);

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const load = async () => {
        const logo = new Image();
        logo.src = '/brand/logo-mark.png';
        try {
          const [{ mountHeroPackaging }] = await Promise.all([
            import('./heroPackagingScene.js'),
            logo.decode(),
          ]);
          if (!active) return;
          sceneRef.current = mountHeroPackaging(canvas, logo);
          setRendered(Boolean(sceneRef.current));
        } catch {
          // A imagem renderizada da mesma cena permanece disponível.
        }
      };
      void load();
    });
    observer.observe(canvas);

    return () => {
      active = false;
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', hideCanvas);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  return (
    <div
      className="hero-pack"
      data-rendered={rendered}
    >
      <div className="hero-pack__stage">
        <img
          src={posterUrl}
          alt="Pote de fórmulas, caixa e conta-gotas da Pharma Flora"
          width="1080"
          height="900"
          fetchPriority="high"
        />
        <canvas ref={canvasRef} aria-hidden={!rendered} aria-label="Embalagens da Pharma Flora em 3D" />
      </div>
      <div className="hero-pack__toolbar" aria-hidden={!rendered}>
        <span className="hero-pack__instruction">Arraste para girar em 360°</span>
        <div className="hero-pack__controls" role="group" aria-label="Girar embalagens 3D">
          <button type="button" aria-label="Girar para a esquerda" onClick={() => sceneRef.current?.rotate(Math.PI / 4)}>
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" aria-label="Ver de cima" onClick={() => sceneRef.current?.tilt(Math.PI / 8)}>
            <span aria-hidden="true">↑</span>
          </button>
          <button type="button" onClick={() => sceneRef.current?.reset()}>
            Vista inicial
          </button>
          <button type="button" aria-label="Baixar ângulo da câmera" onClick={() => sceneRef.current?.tilt(-Math.PI / 8)}>
            <span aria-hidden="true">↓</span>
          </button>
          <button type="button" aria-label="Girar para a direita" onClick={() => sceneRef.current?.rotate(-Math.PI / 4)}>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
