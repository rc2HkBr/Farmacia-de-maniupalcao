/**
 * Mostruário 3D da Vivi Naturalis: expositor giratório com as embalagens
 * dos produtos (brand.copy.showcase3d). Carregado sob demanda (import()).
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCapsules, buildContactShadow, buildPackage, buildPedestal } from './packaging.js';

const easeOutBack = (t) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};
const easeInCubic = (t) => t * t * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));

async function fontsReady() {
  try {
    await Promise.all([
      document.fonts.load("400 64px 'Parisienne'"),
      document.fonts.load("700 64px 'Inter'"),
      document.fonts.load("500 64px 'Inter'"),
    ]);
    await document.fonts.ready;
  } catch {
    /* segue com a fonte de fallback */
  }
}

function makeRenderer(canvas, { alpha = true, preserve = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: preserve,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}

function studio(scene, renderer, { warm = '#ffe1d3' } = {}) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  pmrem.dispose();
  scene.environmentIntensity = 0.62;

  const key = new THREE.DirectionalLight('#fffaf3', 2.8);
  key.position.set(-8, 13, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -16;
  key.shadow.camera.right = 16;
  key.shadow.camera.top = 16;
  key.shadow.camera.bottom = -10;
  key.shadow.camera.far = 60;
  key.shadow.radius = 9;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);

  const rim = new THREE.DirectionalLight(warm, 2.2);
  rim.position.set(9, 6, -7);
  scene.add(rim);

  const fill = new THREE.HemisphereLight('#f7fbff', '#2a3d33', 0.45);
  scene.add(fill);
  return { key, rim, fill };
}

/**
 * @param {HTMLElement} host  elemento que recebe o <canvas>
 * @param {object} opts
 *   items: configs das embalagens
 *   reducedMotion: sem giro/troca automáticos
 *   interval: ms entre produtos
 *   onChange(index): produto atual mudou
 *   onInteract(): primeira vez que a pessoa arrasta
 */
export async function createShowcase(host, opts = {}) {
  const { items = [], reducedMotion = false, interval = 6500, onChange, onInteract, accent = '#E87363' } = opts;
  await fontsReady();

  const canvas = document.createElement('canvas');
  canvas.className = 'vivi3d-canvas';
  host.appendChild(canvas);
  const renderer = makeRenderer(canvas);
  const scene = new THREE.Scene();
  studio(scene, renderer);

  const camera = new THREE.PerspectiveCamera(28, 4 / 5, 0.1, 200);
  const target = new THREE.Vector3(0, 1.6, 0);

  const stage = new THREE.Group();
  scene.add(stage);
  const pedestal = buildPedestal({ trim: accent });
  stage.add(pedestal);
  const turntable = new THREE.Group();
  stage.add(turntable);
  const capsules = buildCapsules(8, [accent, '#f6f2ea']);
  scene.add(capsules);

  const cache = new Map();
  const getPack = (i) => {
    if (!cache.has(i)) {
      const pack = buildPackage(items[i]);
      pack.visible = false;
      turntable.add(pack);
      cache.set(i, pack);
    }
    return cache.get(i);
  };

  // estado
  let index = 0;
  let current = getPack(0);
  current.visible = true;
  let outgoing = null;
  let swapT = 1;
  let lastSwitch = performance.now();
  let rotY = -0.35;
  let velocity = 0;
  let dragging = false;
  let lastX = 0;
  let interacted = false;
  let tiltX = 0;
  let tiltY = 0;
  let visible = true;
  let running = true;
  let raf = 0;
  const clock = new THREE.Clock();

  function resize() {
    const w = host.clientWidth || 400;
    const h = host.clientHeight || 500;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // enquadra pote + expositor em qualquer proporção
    const fitH = 22;
    const fitW = 15.5;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const distH = fitH / 2 / Math.tan(vFov / 2);
    const distW = fitW / 2 / (Math.tan(vFov / 2) * camera.aspect);
    camera.userData.dist = Math.max(distH, distW);
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  function show(next, direction = 1) {
    if (next === index || !items.length) return;
    next = (next + items.length) % items.length;
    if (outgoing) outgoing.visible = false;
    outgoing = current;
    current = getPack(next);
    current.visible = true;
    current.userData.dir = direction;
    index = next;
    swapT = reducedMotion ? 1 : 0;
    if (reducedMotion && outgoing) {
      outgoing.visible = false;
      outgoing = null;
    }
    lastSwitch = performance.now();
    onChange?.(index);
    if (!running) renderOnce();
  }

  // arrastar para girar
  const onDown = (e) => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
    if (!interacted) {
      interacted = true;
      onInteract?.();
    }
  };
  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    tiltX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    tiltY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    rotY += dx * 0.012;
    velocity = dx * 0.012 * 60;
    lastSwitch = performance.now(); // não troca enquanto a pessoa interage
    if (!running) renderOnce();
  };
  const onUp = () => {
    dragging = false;
  };
  const onLeave = () => {
    tiltX = 0;
    tiltY = 0;
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && running && !raf) loop();
  }, { threshold: 0.05 });
  io.observe(host);
  const onVis = () => {
    if (!document.hidden && visible && running && !raf) {
      clock.getDelta();
      loop();
    }
  };
  document.addEventListener('visibilitychange', onVis);

  function update(dt, t) {
    // giro: automático + inércia do arraste
    if (!dragging) {
      velocity *= Math.pow(0.04, dt);
      rotY += (reducedMotion ? 0 : 0.32) * dt + velocity * dt;
    }
    turntable.rotation.y = rotY;

    // troca de produto
    if (swapT < 1) {
      swapT = clamp01(swapT + dt / 0.9);
      const tOut = clamp01(swapT / 0.45);
      if (outgoing) {
        const e = easeInCubic(tOut);
        outgoing.position.y = e * 9;
        outgoing.rotation.y = e * 2.4;
        outgoing.scale.setScalar((outgoing.userData.cfg.scale || 1) * (1 - e * 0.65));
        if (tOut >= 1) {
          outgoing.visible = false;
          outgoing.position.y = 0;
          outgoing.rotation.y = 0;
          outgoing.scale.setScalar(outgoing.userData.cfg.scale || 1);
          outgoing = null;
        }
      }
      const tIn = clamp01((swapT - 0.3) / 0.7);
      const e = easeOutBack(tIn);
      current.position.y = (1 - e) * 10;
      current.rotation.y = (1 - tIn) * -1.6;
      current.scale.setScalar((current.userData.cfg.scale || 1) * (0.55 + 0.45 * e));
    } else {
      current.position.y = reducedMotion ? 0 : Math.sin(t * 1.3) * 0.12 + 0.12;
    }

    capsules.userData.tick(reducedMotion ? 0 : t, reducedMotion ? 0 : dt);

    // câmera com leve paralaxe do mouse
    const dist = camera.userData.dist;
    const yaw = tiltX * 0.12;
    const pitch = 0.2 - tiltY * 0.06;
    const desired = new THREE.Vector3(
      Math.sin(yaw) * dist * Math.cos(pitch),
      target.y + Math.sin(pitch) * dist,
      Math.cos(yaw) * dist * Math.cos(pitch),
    );
    camera.position.lerp(desired, reducedMotion ? 1 : 1 - Math.pow(0.02, dt));
    camera.lookAt(target);

    // troca automática
    if (!reducedMotion && !dragging && items.length > 1 && performance.now() - lastSwitch > interval) {
      show(index + 1, 1);
    }
  }

  function renderOnce() {
    update(0, clock.elapsedTime);
    renderer.render(scene, camera);
  }

  function loop() {
    raf = 0;
    if (!running || !visible || document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    update(dt, clock.elapsedTime);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }

  camera.position.set(0, target.y + 3.5, camera.userData.dist);
  camera.lookAt(target);
  if (reducedMotion) {
    running = false;
    renderOnce();
  } else {
    loop();
  }

  return {
    canvas,
    show,
    get index() {
      return index;
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach((mt) => {
          mt.map?.dispose?.();
          mt.dispose?.();
        });
      });
      scene.environment?.dispose?.();
      renderer.dispose();
      canvas.remove();
    },
  };
}

/**
 * Foto de estúdio de uma embalagem (para o card/página do produto).
 * Devolve um Blob PNG. Usado só para gerar os arquivos em
 * clients/<slug>/public/assets/products/ (ver docs no topo do componente).
 */
export async function renderStill(cfg, { width = 1200, height = 1600, background = ['#f6f1e8', '#e7dccb'], angle = -0.32, accent = '#E87363' } = {}) {
  await fontsReady();
  const canvas = document.createElement('canvas');
  const renderer = makeRenderer(canvas, { alpha: false, preserve: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  const scene = new THREE.Scene();
  // fundo de estúdio em gradiente
  const bg = document.createElement('canvas');
  bg.width = 16;
  bg.height = 512;
  const bctx = bg.getContext('2d');
  const grd = bctx.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, background[0]);
  grd.addColorStop(1, background[1]);
  bctx.fillStyle = grd;
  bctx.fillRect(0, 0, 16, 512);
  const bgTex = new THREE.CanvasTexture(bg);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;
  studio(scene, renderer);

  // chão de estúdio: só recebe sombra (o fundo em gradiente aparece por trás)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ color: '#3a2a18', opacity: 0.2 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const pack = buildPackage(cfg);
  pack.rotation.y = angle;
  scene.add(pack);
  scene.add(buildContactShadow(pack.userData.radius * (cfg.scale || 1.05), cfg.kind === 'dropper' ? 0.5 : 0.6));

  const camera = new THREE.PerspectiveCamera(26, width / height, 0.1, 200);
  const objH = pack.userData.height * (cfg.scale || 1.05) * (cfg.kind === 'dropper' ? 1 : 1);
  const target = new THREE.Vector3(0, objH * 0.42, 0);
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const dist = Math.max((objH * 1.75) / 2 / Math.tan(vFov / 2), 12.2 / 2 / (Math.tan(vFov / 2) * camera.aspect));
  camera.position.set(0, target.y + dist * Math.sin(0.16), dist * Math.cos(0.16));
  camera.lookAt(target);
  renderer.render(scene, camera);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  renderer.dispose();
  return blob;
}
