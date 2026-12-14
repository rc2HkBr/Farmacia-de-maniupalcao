import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@heroui/react';

/**
 * Mostra o modelo 3D (.glb) cadastrado no produto. three.js e o carregador só são baixados
 * quando o visualizador abre. Arrastar gira, a roda dá zoom, Esc fecha.
 */
export function GlbModelViewer({ url, name, onClose }) {
  const hostRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let alive = true;
    let cleanup = () => {};
    const host = hostRef.current;

    (async () => {
      try {
        const THREE = await import('three');
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
        if (!alive || !host) return;

        const width = host.clientWidth || 600;
        const height = host.clientHeight || 480;
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height);
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, width / height, 0.01, 1000);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x888888, 1.6));
        const key = new THREE.DirectionalLight(0xffffff, 1.4);
        key.position.set(3, 5, 4);
        scene.add(key);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.enablePan = false;

        const gltf = await new GLTFLoader().loadAsync(url);
        if (!alive) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        model.position.sub(center);
        const span = Math.max(size.x, size.y, size.z) || 1;
        camera.position.set(0, span * 0.25, span * 1.9);
        controls.target.set(0, 0, 0);
        controls.update();
        scene.add(model);

        let frame = 0;
        const tick = () => {
          controls.update();
          renderer.render(scene, camera);
          frame = requestAnimationFrame(tick);
        };
        tick();
        setStatus('ready');

        const onResize = () => {
          const w = host.clientWidth || width;
          const h = host.clientHeight || height;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        };
        window.addEventListener('resize', onResize);

        cleanup = () => {
          cancelAnimationFrame(frame);
          window.removeEventListener('resize', onResize);
          controls.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch (err) {
        console.warn('[3D] não foi possível abrir o modelo do produto:', err);
        if (alive) setStatus('error');
      }
    })();

    return () => {
      alive = false;
      cleanup();
    };
  }, [url]);

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose?.();
    }
  };

  return (
    <div className="glb-viewer" role="dialog" aria-label={`Modelo 3D de ${name}`} tabIndex={-1} onKeyDown={onKey}>
      <div className="glb-viewer-stage" ref={hostRef} />
      {status === 'loading' ? <p className="glb-viewer-msg">Carregando o modelo 3D…</p> : null}
      {status === 'error' ? <p className="glb-viewer-msg">Não foi possível abrir o modelo 3D agora.</p> : null}
      <div className="glb-viewer-bar">
        <span>Arraste para girar · roda para aproximar</span>
        <Button size="sm" variant="primary" onPress={onClose}>Voltar para as fotos</Button>
      </div>
    </div>
  );
}
