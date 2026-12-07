// Cena do "Ver em 3D" da página de produto. Carregada sob demanda (import()
// dinâmico) só quando a pessoa abre o 3D, junto com three.js. A embalagem é a
// mesma das fotos do site (src/three/colattoPackaging.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildPackaging,
  contactShadow,
  disposeObject,
  loadPackagingAssets,
  studioBackground,
} from '../three/colattoPackaging.js';

const FOV = 24;
const ELEVATION = THREE.MathUtils.degToRad(9);

export async function mountProduct3D(host, slug, { reducedMotion = false } = {}) {
  await loadPackagingAssets();

  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';

  const scene = new THREE.Scene();
  scene.background = studioBackground();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTex = pmrem.fromScene(room, 0.03).texture;
  room.dispose();
  pmrem.dispose();
  scene.environment = envTex;
  scene.environmentIntensity = 0.85;

  const product = buildPackaging(slug, { textureScale: coarse ? 0.6 : 0.85 });
  scene.add(product);

  const box = new THREE.Box3().setFromObject(product);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const big = Math.max(size.x, size.y, size.z);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.11 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const cs = contactShadow(Math.max(size.x, size.z) * 1.7);
  cs.position.set(center.x, 0.01, center.z);
  scene.add(cs);

  const key = new THREE.DirectionalLight('#fff6ea', 2.2);
  key.position.set(center.x - size.y * 0.7, size.y * 3.2, size.y * 1.9);
  key.target.position.copy(center);
  key.castShadow = true;
  key.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  const sc = key.shadow.camera;
  const ext = big * 1.6;
  Object.assign(sc, { left: -ext, right: ext, top: ext, bottom: -ext, near: 0.5, far: size.y * 8 });
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffffff', 0.9);
  rim.position.set(size.y * 1.2, size.y * 1.4, -size.y);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 500);
  const target = new THREE.Vector3(center.x, center.y + size.y * 0.02, center.z);
  let homeDist = 30;

  function fitDistance(aspect) {
    const vf = THREE.MathUtils.degToRad(FOV) / 2;
    const hf = Math.atan(Math.tan(vf) * aspect);
    // a embalagem ocupa ~66% da altura e ~78% da largura, como nas fotos
    return Math.max(size.y / 0.66 / 2 / Math.tan(vf), size.x / 0.78 / 2 / Math.tan(hf), size.z / 0.78 / 2 / Math.tan(hf)) + size.z / 2;
  }

  function homePosition(dist = homeDist) {
    return new THREE.Vector3(target.x, target.y + Math.sin(ELEVATION) * dist, target.z + Math.cos(ELEVATION) * dist);
  }

  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = coarse ? 0.9 : 0.75;
  controls.zoomSpeed = 0.9;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.target.copy(target);
  // No celular, arrastar na vertical rola a página; o giro é pelo arrasto
  // lateral e o zoom pela pinça. (OrbitControls põe touch-action: none.)
  if (coarse) canvas.style.touchAction = 'pan-y';

  let dirty = true;
  const requestRender = () => {
    dirty = true;
  };
  controls.addEventListener('change', requestRender);

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    homeDist = fitDistance(camera.aspect);
    controls.minDistance = homeDist * 0.45;
    controls.maxDistance = homeDist * 1.7;
    requestRender();
  }

  host.replaceChildren(canvas);
  resize();
  camera.position.copy(homePosition());
  controls.update();

  // Animação curta da câmera (restaurar, entrada). Sem animação com
  // prefers-reduced-motion.
  let tween = null;
  function moveCamera(toPos, ms = 520) {
    if (reducedMotion || ms === 0) {
      tween = null;
      camera.position.copy(toPos);
      controls.update();
      requestRender();
      return;
    }
    const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
    const to = new THREE.Spherical().setFromVector3(toPos.clone().sub(target));
    // menor caminho no giro horizontal
    let dTheta = to.theta - from.theta;
    dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
    tween = { from, to, dTheta, t0: performance.now(), ms };
  }
  function stepTween(now) {
    if (!tween) return;
    const k = Math.min(1, (now - tween.t0) / tween.ms);
    const e = 1 - Math.pow(1 - k, 3);
    const s = new THREE.Spherical(
      THREE.MathUtils.lerp(tween.from.radius, tween.to.radius, e),
      THREE.MathUtils.lerp(tween.from.phi, tween.to.phi, e),
      tween.from.theta + tween.dTheta * e,
    );
    camera.position.copy(target).add(new THREE.Vector3().setFromSpherical(s));
    camera.lookAt(target);
    requestRender();
    if (k >= 1) {
      tween = null;
      controls.update();
    }
  }
  controls.addEventListener('start', () => {
    tween = null;
  });

  // Entrada: meia volta curta para mostrar que dá para girar.
  if (!reducedMotion) {
    const home = homePosition();
    const s = new THREE.Spherical().setFromVector3(home.clone().sub(target));
    s.theta += 0.9;
    camera.position.copy(target).add(new THREE.Vector3().setFromSpherical(s));
    controls.update();
    moveCamera(home, 1100);
  }

  let visible = true;
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestRender();
  });
  io.observe(host);
  const ro = new ResizeObserver(resize);
  ro.observe(host);

  let warm = 2; // transmissão do vidro âmbar estabiliza na segunda passada
  renderer.setAnimationLoop((now) => {
    if (!visible || document.hidden) return;
    stepTween(now);
    if (!tween && controls.update()) dirty = true;
    if (!dirty && warm <= 0) return;
    dirty = false;
    warm = Math.max(0, warm - 1);
    renderer.render(scene, camera);
  });

  let lost = false;
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
  });

  return {
    get lost() {
      return lost;
    },
    reset() {
      moveCamera(homePosition());
    },
    // dir > 0 aproxima, dir < 0 afasta
    zoom(dir) {
      const off = camera.position.clone().sub(target);
      const dist = THREE.MathUtils.clamp(off.length() * (dir > 0 ? 0.8 : 1.25), controls.minDistance, controls.maxDistance);
      moveCamera(target.clone().add(off.setLength(dist)), 260);
    },
    // giro pelo teclado (radianos)
    orbit(dTheta, dPhi = 0) {
      const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
      s.theta += dTheta;
      s.phi = THREE.MathUtils.clamp(s.phi + dPhi, controls.minPolarAngle, controls.maxPolarAngle);
      moveCamera(target.clone().add(new THREE.Vector3().setFromSpherical(s)), 220);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      io.disconnect();
      ro.disconnect();
      controls.dispose();
      disposeObject(scene);
      scene.background?.dispose();
      envTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
