import {
  AmbientLight, BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping,
  Group, HemisphereLight, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, Object3D, OrthographicCamera, PlaneGeometry, Scene, SRGBColorSpace,
  Vector2, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const palette = {
  ivory: '#fbf5e9',
  ink: '#20392e',
  mint: '#99c7b7',
  coral: '#df896f',
};

function labelTexture(mark, { name, category, detail, accent, background = palette.ivory, tall = false }) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = tall ? 1920 : 768;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Motivo foliar inspirado nas formas do símbolo da farmácia.
  ctx.save();
  ctx.translate(662, tall ? 1260 : 505);
  ctx.rotate(-0.48);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.46;
  for (const scale of [1, 0.78, 0.56, 0.34]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, 165 * scale, 320 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  const bandTop = tall ? 790 : 566;
  const bandHeight = tall ? 280 : 108;
  ctx.fillStyle = accent;
  ctx.fillRect(0, bandTop, canvas.width, bandHeight);
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.drawImage(mark, 330, tall ? 222 : 73, 108, 108);
  ctx.font = '700 57px Arial';
  ctx.fillText('Pharma Flora', 384, tall ? 416 : 248);
  ctx.font = '600 25px Arial';
  ctx.letterSpacing = '3px';
  ctx.fillText(category, 384, tall ? 500 : 322, 620);
  ctx.letterSpacing = '0px';
  ctx.font = '600 76px Georgia';
  name.forEach((line, index) => ctx.fillText(line, 384, (tall ? 910 : 478) + index * 86, 610));
  ctx.font = '600 26px Arial';
  ctx.letterSpacing = '2px';
  ctx.fillText(detail, 384, tall ? 1665 : 632, 594);
  ctx.letterSpacing = '0px';
  ctx.strokeStyle = palette.ink;
  ctx.globalAlpha = 0.36;
  ctx.lineWidth = 2;
  ctx.strokeRect(31, 31, canvas.width - 62, canvas.height - 62);
  ctx.globalAlpha = 1;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function profile(points, material) {
  return new Mesh(new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), 72), material);
}

function ribbedCap(radius, height, material) {
  const cap = new Group();
  cap.add(profile([
    [0, 0], [radius * 0.93, 0], [radius * 0.98, 0.025],
    [radius, 0.055], [radius, height - 0.042], [radius * 0.97, height], [0, height],
  ], material));
  const ribs = new InstancedMesh(new BoxGeometry(0.013, height - 0.112, 0.017), material, 88);
  const rib = new Object3D();
  for (let index = 0; index < ribs.count; index++) {
    const angle = index * Math.PI * 2 / ribs.count;
    rib.position.set(Math.sin(angle) * radius, height / 2, Math.cos(angle) * radius);
    rib.rotation.y = angle;
    rib.updateMatrix();
    ribs.setMatrixAt(index, rib.matrix);
  }
  cap.add(ribs);
  return cap;
}

function wrapLabel(radius, height, y, arc, texture) {
  const panel = new Mesh(
    new CylinderGeometry(radius, radius, height, 64, 1, true, -arc / 2, arc),
    new MeshPhysicalMaterial({ map: texture, roughness: 0.85 }),
  );
  panel.position.y = y;
  return panel;
}

function makeJar(texture, mark) {
  const jar = new Group();
  const ivory = new MeshPhysicalMaterial({ color: palette.ivory, roughness: 0.32, clearcoat: 0.42, clearcoatRoughness: 0.21 });
  const mint = new MeshPhysicalMaterial({ color: palette.mint, roughness: 0.29, clearcoat: 0.16 });
  jar.add(profile([
    [0, 0], [0.58, 0], [0.65, 0.015], [0.7, 0.06], [0.718, 0.13],
    [0.718, 1.53], [0.71, 1.62], [0.68, 1.7], [0.62, 1.77],
    [0.53, 1.81], [0.5, 1.88], [0.5, 2.04], [0, 2.04],
  ], ivory));
  const cap = ribbedCap(0.558, 0.38, mint);
  cap.position.y = 1.9;
  const capDisc = profile([
    [0, 0], [0.405, 0], [0.419, 0.012], [0.405, 0.026], [0, 0.026],
  ], new MeshPhysicalMaterial({ color: '#a8d1bd', roughness: 0.4 }));
  capDisc.position.y = 0.378;
  const capLogo = document.createElement('canvas');
  capLogo.width = capLogo.height = 128;
  capLogo.getContext('2d').drawImage(mark, 0, 0, 128, 128);
  const capTexture = new CanvasTexture(capLogo);
  capTexture.colorSpace = SRGBColorSpace;
  const capPrint = new Mesh(new PlaneGeometry(0.37, 0.37), new MeshPhysicalMaterial({
    map: capTexture, transparent: true, roughness: 0.67, depthWrite: false,
  }));
  capPrint.rotation.x = -Math.PI / 2;
  capPrint.position.y = 0.407;
  cap.add(capDisc, capPrint);

  const seal = profile([
    [0.495, 0], [0.541, 0], [0.55, 0.013], [0.55, 0.044], [0.539, 0.056], [0.495, 0.056],
  ], mint);
  seal.position.y = 1.846;
  jar.add(cap, seal, wrapLabel(0.721, 1.28, 0.89, 2.72, texture));
  return jar;
}

function makeDropper(texture) {
  const bottle = new Group();
  const amber = new MeshPhysicalMaterial({
    color: '#72381d', roughness: 0.20, clearcoat: 1, clearcoatRoughness: 0.15,
    ior: 1.5, envMapIntensity: 1.2,
  });
  const dark = new MeshPhysicalMaterial({ color: palette.ink, roughness: 0.38 });
  bottle.add(profile([
    [0, 0], [0.32, 0], [0.39, 0.03], [0.415, 0.09], [0.42, 0.16],
    [0.42, 1.03], [0.406, 1.13], [0.37, 1.19], [0.26, 1.26],
    [0.205, 1.32], [0.205, 1.46], [0, 1.46],
  ], amber));
  const collar = ribbedCap(0.235, 0.25, dark);
  collar.position.y = 1.28;
  const bulb = profile([
    [0, 0], [0.157, 0], [0.151, 0.16], [0.14, 0.29],
    [0.123, 0.36], [0.089, 0.409], [0.044, 0.43], [0, 0.44],
  ], dark);
  bulb.position.y = 1.49;
  const glassHeel = profile([
    [0.27, 0.006], [0.337, 0.012], [0.385, 0.044], [0.413, 0.095], [0.418, 0.108],
    [0.378, 0.065], [0.322, 0.051], [0.27, 0.051],
  ], new MeshPhysicalMaterial({ color: '#512815', roughness: 0.21, clearcoat: 0.8 }));
  bottle.add(collar, bulb, glassHeel, wrapLabel(0.423, 0.78, 0.61, 2.72, texture));
  return bottle;
}

function makeCarton(texture) {
  const carton = new Group();
  const stock = new MeshPhysicalMaterial({ color: '#c3d8c2', roughness: 0.82 });
  const box = new Mesh(new RoundedBoxGeometry(1.05, 2.62, 0.61, 3, 0.035), stock);
  box.position.y = 1.31;
  const print = new Mesh(
    new PlaneGeometry(0.98, 2.50),
    new MeshPhysicalMaterial({ map: texture, roughness: 0.82 }),
  );
  print.position.set(0, 1.31, 0.307);
  const back = print.clone();
  back.position.z = -0.307;
  back.rotation.y = Math.PI;
  const crease = new Mesh(new BoxGeometry(0.94, 0.007, 0.009),
    new MeshPhysicalMaterial({ color: '#869d86', roughness: 0.84 }));
  crease.position.set(0, 2.623, 0.18);
  const sideBand = new Mesh(new BoxGeometry(0.004, 0.42, 0.553),
    new MeshPhysicalMaterial({ color: '#8eac97', roughness: 0.84 }));
  sideBand.position.set(-0.525, 1.35, 0);
  const oppositeBand = sideBand.clone();
  oppositeBand.position.x = 0.525;
  carton.add(box, print, back, crease, sideBand, oppositeBand);
  return carton;
}

function addDisplayBase(scene) {
  const stone = profile([
    [0, -0.185], [0.955, -0.185], [0.987, -0.17], [1, -0.145],
    [1, -0.047], [0.994, -0.024], [0.98, -0.007], [0.951, 0], [0, 0],
  ], new MeshPhysicalMaterial({ color: '#d4e0d3', roughness: 0.64, clearcoat: 0.13 }));
  stone.scale.set(1.97, 1, 1.14);
  scene.add(stone);
}

function groundShadows(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 1, 64, 64, 62);
  gradient.addColorStop(0, 'rgba(27, 33, 24, 0.46)');
  gradient.addColorStop(0.42, 'rgba(27, 33, 24, 0.26)');
  gradient.addColorStop(1, 'rgba(27, 33, 24, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const shadowTexture = new CanvasTexture(canvas);
  shadowTexture.colorSpace = SRGBColorSpace;
  const material = new MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false });
  const shadows = [
    [0, 0.01, 4.47, 2.55, -0.19],
    [-0.18, 0.39, 1.58, 1.25, 0.002],
    [-1.12, -0.39, 1.17, 0.91, 0.004],
    [1.10, 0.23, 1.06, 0.93, 0.006],
  ];
  for (const [x, z, width, depth, y] of shadows) {
    const shadow = new Mesh(new PlaneGeometry(width, depth), material);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, y, z);
    scene.add(shadow);
  }
}

function studioReflections() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const ambient = ctx.createLinearGradient(0, 0, 0, 256);
  ambient.addColorStop(0, '#a79c8e');
  ambient.addColorStop(0.52, '#4e5150');
  ambient.addColorStop(1, '#212c24');
  ctx.fillStyle = ambient;
  ctx.fillRect(0, 0, 512, 256);
  // Formatos das caixas de luz refletidos no plástico e no vidro.
  ctx.filter = 'blur(4px)';
  ctx.fillStyle = '#fff6e6';
  ctx.fillRect(70, 34, 90, 98);
  ctx.fillStyle = '#e5fff4';
  ctx.fillRect(300, 53, 23, 97);
  ctx.fillRect(405, 0, 80, 25);
  const texture = new CanvasTexture(canvas);
  texture.mapping = EquirectangularReflectionMapping;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function mountHeroPackaging(canvas, logo) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const studio = studioReflections();
  scene.environment = studio;
  scene.environmentIntensity = 0.85;
  const camera = new OrthographicCamera(-2, 2, 2.5, -2.5, 0.1, 30);
  camera.position.set(0.37, 3.5, 8);
  camera.lookAt(0, 1.32, 0);

  scene.add(new AmbientLight('#fff4e9', 0.26));
  scene.add(new HemisphereLight('#fff7e9', '#a7bca4', 1.08));
  const key = new DirectionalLight('#fff0dc', 1.65);
  key.position.set(-3.5, 5, 4);
  const rim = new DirectionalLight('#e4f6ef', 1.4);
  rim.position.set(4, 3, -3);
  scene.add(key, rim);

  const carton = makeCarton(labelTexture(logo, {
    category: 'CUIDADO DIÁRIO', name: ['Linha', 'Botânica'], detail: 'PREPARADO EM UNAÍ',
    accent: '#a8c6b0', background: '#dce9d8', tall: true,
  }));
  carton.position.set(-1.12, 0, -0.42);
  carton.rotation.y = 0.30;
  const jar = makeJar(labelTexture(logo, {
    category: 'FÓRMULAS MANIPULADAS', name: ['Sua fórmula'], detail: 'PREPARADA EM UNAÍ', accent: '#a8cbb9',
  }), logo);
  jar.position.set(-0.15, 0, 0.37);
  jar.rotation.y = -0.09;
  const dropper = makeDropper(labelTexture(logo, {
    category: 'DERMOCOSMÉTICOS', name: ['Sérum'], detail: 'CUIDADO FACIAL',
    accent: palette.coral, background: '#f8e2d5',
  }));
  dropper.position.set(1.10, 0, 0.22);
  dropper.rotation.y = 0.15;
  const jarBack = wrapLabel(0.72, 1.28, 0.89, 2.58, labelTexture(logo, {
    category: 'FARMÁCIA DE MANIPULAÇÃO', name: ['Pharma Flora'], detail: 'UNAÍ · MINAS GERAIS',
    accent: '#a8cbb9',
  }));
  jarBack.rotation.y = Math.PI;
  jar.add(jarBack);

  const dropperBack = wrapLabel(0.422, 0.78, 0.61, 2.72, labelTexture(logo, {
    category: 'CUIDADO FACIAL', name: ['Linha'], detail: 'PHARMA FLORA',
    accent: palette.coral, background: '#f8e2d5',
  }));
  dropperBack.rotation.y = Math.PI;
  dropper.add(dropperBack);
  scene.add(carton, jar, dropper);
  addDisplayBase(scene);
  groundShadows(scene);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 1.32, 0);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * 0.19;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.update();
  controls.saveState();

  function draw() {
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const halfWidth = Math.max(2.25, 1.76 * width / height);
    const halfHeight = halfWidth * height / width;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    draw();
  }

  controls.addEventListener('change', draw);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function dispose() {
    observer.disconnect();
    controls.removeEventListener('change', draw);
    controls.dispose();
    studio.dispose();
    const resources = new Set();
    scene.traverse(({ geometry, material }) => {
      if (geometry) resources.add(geometry);
      if (material) {
        resources.add(material);
        if (material.map) resources.add(material.map);
      }
    });
    resources.forEach((resource) => resource.dispose());
    renderer.dispose();
  }

  return {
    rotate: (angle) => controls.rotateLeft(angle),
    tilt: (angle) => controls.rotateUp(angle),
    reset: () => controls.reset(),
    dispose,
  };
}
