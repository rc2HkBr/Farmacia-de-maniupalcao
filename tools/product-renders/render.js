// Renders realistas dos produtos da Colatto (three.js, materiais físicos).
// Cada produto é montado com a embalagem do seu tipo e um rótulo desenhado
// em canvas com a marca. Saída: PNG 3:4 (2400x3200), importado depois por
// scripts/import-product-photos.mjs nos tamanhos do site.
// A montagem das embalagens fica em src/three/colattoPackaging.js, a mesma
// usada pelo visualizador "Ver em 3D" do site.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PRODUCTS,
  buildPackaging,
  contactShadow,
  loadPackagingAssets,
  studioBackground,
} from '../../src/three/colattoPackaging.js';

const W = 1200;
const H = 1600;

// ---------------------------------------------------------------- cena
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2);
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
document.body.appendChild(renderer.domElement);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

function makeScene(slug) {
  const scene = new THREE.Scene();
  scene.background = studioBackground();
  scene.environment = envTex;
  scene.environmentIntensity = 0.85;

  const product = buildPackaging(slug);
  scene.add(product);

  const box = new THREE.Box3().setFromObject(product);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  // chão que só recebe sombra + sombra de contato
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ opacity: 0.11 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const cs = contactShadow(Math.max(size.x, size.z) * 1.7);
  cs.position.x = center.x;
  cs.position.z = center.z;
  scene.add(cs);

  // luz principal (softbox alto à esquerda) e preenchimento
  const key = new THREE.DirectionalLight('#fff6ea', 2.2);
  key.position.set(center.x - size.y * 0.7, size.y * 3.2, size.y * 1.9);
  key.target.position.copy(center);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 22;
  key.shadow.blurSamples = 24;
  key.shadow.bias = -0.0004;
  const sc = key.shadow.camera;
  const ext = Math.max(size.x, size.y, size.z) * 1.6;
  sc.left = -ext;
  sc.right = ext;
  sc.top = ext;
  sc.bottom = -ext;
  sc.near = 0.5;
  sc.far = size.y * 8;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ffffff', 0.9);
  rim.position.set(size.y * 1.2, size.y * 1.4, -size.y);
  scene.add(rim);

  // câmera enquadrando o produto em ~64% da altura
  const fov = 22;
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 500);
  const fillH = 0.7;
  const vf = THREE.MathUtils.degToRad(fov) / 2;
  const hf = Math.atan(Math.tan(vf) * (W / H));
  const dist = Math.max(size.y / fillH / 2 / Math.tan(vf), (size.x * 1.05) / 0.84 / 2 / Math.tan(hf)) + size.z / 2;
  const elev = THREE.MathUtils.degToRad(9);
  const target = new THREE.Vector3(center.x, center.y + size.y * 0.02, center.z);
  camera.position.set(target.x, target.y + Math.sin(elev) * dist, target.z + Math.cos(elev) * dist);
  camera.lookAt(target);
  return { scene, camera };
}

async function renderProduct(slug) {
  const { scene, camera } = makeScene(slug);
  renderer.render(scene, camera);
  renderer.render(scene, camera); // segunda passada: transmissão estável
  document.getElementById('status').textContent = slug;
  return renderer.domElement.toDataURL('image/png');
}

window.PRODUCT_SLUGS = Object.keys(PRODUCTS);
window.rendererReady = loadPackagingAssets().then(() => {
  window.renderProduct = renderProduct;
  const slug = new URLSearchParams(location.search).get('p');
  if (slug) renderProduct(slug);
  else document.getElementById('status').textContent = 'pronto';
  return true;
});
