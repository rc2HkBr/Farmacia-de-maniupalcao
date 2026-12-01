import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Generates a tileable normal map for 400g heavyweight fleece micro-weave.
 */
function createFleeceNormalMap() {
  const size = 512;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const wale = Math.sin((x / size) * Math.PI * 140) * 0.3;
      const course = Math.cos((y / size) * Math.PI * 160 + (x % 3) * 0.4) * 0.22;
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grain = (hash - Math.floor(hash) - 0.5) * 0.48;
      h[y * size + x] = wale + course + grain;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const strength = 2.0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dX = (h[y * size + ((x + 1) % size)] - h[y * size + ((x - 1 + size) % size)]) * strength;
      const dY = (h[((y + 1) % size) * size + x] - h[((y - 1 + size) % size) * size + x]) * strength;
      const len = Math.hypot(dX, dY, 1);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((-dX / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dY / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/**
 * Extracts a real seamless fabric patch from the center chest of the product photo
 * (normalized so lighting gradients don't tile, preserving exact cotton grain & color).
 */
function extractSeamlessFabricTexture(url, fallbackHex) {
  return new Promise((resolve) => {
    const fallbackColor = new THREE.Color(fallbackHex || '#354836');
    if (!url) {
      resolve({ map: null, color: fallbackColor });
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const patchSize = 128;
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = img.naturalWidth || 800;
        srcCanvas.height = img.naturalHeight || 1000;
        const sCtx = srcCanvas.getContext('2d');
        sCtx.drawImage(img, 0, 0);

        // Sample clean chest area (36%..56% X, 32%..50% Y)
        const sx = Math.round(srcCanvas.width * 0.36);
        const sy = Math.round(srcCanvas.height * 0.33);
        const sw = Math.max(64, Math.round(srcCanvas.width * 0.2));
        const sh = Math.max(64, Math.round(srcCanvas.height * 0.16));

        const tile = document.createElement('canvas');
        tile.width = patchSize * 2;
        tile.height = patchSize * 2;
        const tCtx = tile.getContext('2d');

        // Mirror-tile 2x2 so edges are 100% seamless
        tCtx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, patchSize, patchSize);
        tCtx.save();
        tCtx.translate(patchSize * 2, 0);
        tCtx.scale(-1, 1);
        tCtx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, patchSize, patchSize);
        tCtx.restore();

        tCtx.save();
        tCtx.translate(0, patchSize * 2);
        tCtx.scale(1, -1);
        tCtx.drawImage(tile, 0, 0, patchSize * 2, patchSize, 0, 0, patchSize * 2, patchSize);
        tCtx.restore();

        // Compute average color for ribbing/lining matching
        const avgData = tCtx.getImageData(0, 0, 64, 64).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let cnt = 0;
        for (let i = 0; i < avgData.length; i += 4) {
          if (avgData[i] > 228 && avgData[i + 1] > 228 && avgData[i + 2] > 228) continue;
          r += avgData[i];
          g += avgData[i + 1];
          b += avgData[i + 2];
          cnt++;
        }
        const avgColor = cnt > 10 ? new THREE.Color(r / cnt / 255, g / cnt / 255, b / cnt / 255) : fallbackColor;

        const tex = new THREE.CanvasTexture(tile);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 3);
        resolve({ map: tex, color: avgColor });
      } catch {
        resolve({ map: null, color: fallbackColor });
      }
    };
    img.onerror = () => resolve({ map: null, color: fallbackColor });
    img.src = url;
  });
}

function createSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
  grad.addColorStop(0, 'rgba(17, 17, 17, 0.24)');
  grad.addColorStop(0.55, 'rgba(17, 17, 17, 0.08)');
  grad.addColorStop(1, 'rgba(17, 17, 17, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/**
 * Builds a structured standing 2-layer hood (open-front U-arch) matching the real photo:
 * no sphere look, folded front rim, crossover throat overlap, and inner lining.
 */
function buildStructuredHood(fabricMat, innerMat, seamMat) {
  const hoodGroup = new THREE.Group();
  const uSegs = 48; // around arch: -PI*0.62 (left throat) to +PI*0.62 (right throat)
  const vSegs = 28; // front rim (0) to back crown/base (1)

  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = front rim, 1 = back neck seam
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = (u - 0.5) * Math.PI * 1.48; // 0 = top center

      // Arch width & height: flat-ish rounded crown like heavyweight cotton hood
      const archX = Math.sin(theta) * (0.215 - v * 0.025);
      const archY = Math.cos(theta) * (0.205 - v * 0.03) + 0.145;

      // Sweeps backward as v increases, curving down slightly at the back
      const z = 0.14 - v * 0.34 - Math.pow(Math.cos(theta), 2) * 0.035;
      // Throat crossover tuck at bottom ends (|theta| large)
      const throatTuck = Math.max(0, (Math.abs(theta) - 1.35) / 0.95);
      const y = archY - v * 0.09 - throatTuck * 0.03;
      const x = archX * (1 - throatTuck * 0.32);

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const hoodGeo = new THREE.BufferGeometry();
  hoodGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  hoodGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  hoodGeo.setIndex(indices);
  hoodGeo.computeVertexNormals();

  const outerHood = new THREE.Mesh(hoodGeo, fabricMat);
  outerHood.castShadow = true;
  outerHood.receiveShadow = true;
  hoodGroup.add(outerHood);

  const innerHood = new THREE.Mesh(hoodGeo, innerMat);
  innerHood.scale.set(0.96, 0.96, 0.96);
  hoodGroup.add(innerHood);

  // Rolled double-layer front rim along v=0
  const rimPts = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    const theta = (u - 0.5) * Math.PI * 1.48;
    const throatTuck = Math.max(0, (Math.abs(theta) - 1.35) / 0.95);
    const x = Math.sin(theta) * 0.215 * (1 - throatTuck * 0.32);
    const y = Math.cos(theta) * 0.205 + 0.145 - throatTuck * 0.03;
    const z = 0.14 - Math.pow(Math.cos(theta), 2) * 0.035;
    rimPts.push(new THREE.Vector3(x, y, z));
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimPts);
  const rimGeo = new THREE.TubeGeometry(rimCurve, 48, 0.017, 12, false);
  const rimMesh = new THREE.Mesh(rimGeo, fabricMat);
  rimMesh.castShadow = true;
  hoodGroup.add(rimMesh);

  // Subtle topstitch seam behind rim
  const seamGeo = new THREE.TubeGeometry(rimCurve, 48, 0.004, 8, false);
  const seamMesh = new THREE.Mesh(seamGeo, seamMat);
  seamMesh.position.z = -0.022;
  hoodGroup.add(seamMesh);

  hoodGroup.position.set(0, 0.49, -0.02);
  return hoodGroup;
}

/**
 * Builds an atelier mannequin bust + neck finial + steel stand & weighted base
 * that sits inside the draped 3D garment.
 */
function buildStudioMannequin(linenMat, metalMat, finialMat) {
  const manGroup = new THREE.Group();

  // 1. Inner torso core (prevents any hollow gaps when viewing from below/angles)
  const coreGeo = new THREE.CylinderGeometry(0.41, 0.38, 1.0, 48, 16);
  coreGeo.scale(1.0, 1.0, 0.49);
  const core = new THREE.Mesh(coreGeo, linenMat);
  core.position.y = -0.02;
  manGroup.add(core);

  // 2. Sculpted mannequin neck & upper collarbone visible inside the hood opening
  const neckGeo = new THREE.CylinderGeometry(0.118, 0.165, 0.32, 48, 16);
  const nPos = neckGeo.attributes.position;
  for (let i = 0; i < nPos.count; i++) {
    const x = nPos.getX(i);
    const y = nPos.getY(i);
    let z = nPos.getZ(i);
    const ny = (y + 0.16) / 0.32;
    // Slight forward anatomical tilt at upper neck
    z += (ny - 0.5) * 0.025;
    nPos.setXYZ(i, x, y, z);
  }
  neckGeo.computeVertexNormals();
  const neck = new THREE.Mesh(neckGeo, linenMat);
  neck.position.set(0, 0.62, 0.02);
  neck.castShadow = true;
  neck.receiveShadow = true;
  manGroup.add(neck);

  // 3. Turned atelier wood/brass neck cap finial
  const capGeo = new THREE.CylinderGeometry(0.122, 0.122, 0.026, 48);
  const cap = new THREE.Mesh(capGeo, finialMat);
  cap.position.set(0, 0.785, 0.032);
  cap.castShadow = true;
  manGroup.add(cap);

  const knobGeo = new THREE.SphereGeometry(0.036, 24, 16);
  knobGeo.scale(1, 0.72, 1);
  const knob = new THREE.Mesh(knobGeo, finialMat);
  knob.position.set(0, 0.808, 0.032);
  manGroup.add(knob);

  // 4. Brushed steel stand pole + collar ring + weighted round base
  const poleGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.62, 24);
  const pole = new THREE.Mesh(poleGeo, metalMat);
  pole.position.y = -0.88;
  pole.castShadow = true;
  manGroup.add(pole);

  const baseGeo = new THREE.CylinderGeometry(0.28, 0.31, 0.032, 48);
  const base = new THREE.Mesh(baseGeo, metalMat);
  base.position.y = -1.19;
  base.castShadow = true;
  base.receiveShadow = true;
  manGroup.add(base);

  return manGroup;
}

/**
 * Builds the boxy 400g drop-shoulder hoodie matching the real product photo.
 */
function buildBoxyHoodieModel(fabricMat, innerMat, ribMat, seamMat) {
  const root = new THREE.Group();

  // 1. Boxy Torso (wide chest, drop-shoulder slope, slight blouson above waistband)
  const torsoGeo = new THREE.CylinderGeometry(0.49, 0.455, 1.04, 88, 56, false);
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    let x = tPos.getX(i);
    let y = tPos.getY(i);
    let z = tPos.getZ(i);

    const ny = (y + 0.52) / 1.04; // 0 bottom -> 1 top
    const angle = Math.atan2(z, x);

    // Boxy depth & width proportions
    z *= 0.52;
    const boxyWidth = 1.04 + Math.sin(ny * Math.PI * 0.85) * 0.08;
    x *= boxyWidth;

    // Subtle blouson puff just above the ribbed hem (ny ~ 0.08..0.22)
    if (ny < 0.25) {
      const puff = Math.sin((ny / 0.25) * Math.PI) * 0.016;
      x += Math.cos(angle) * puff;
      z += Math.sin(angle) * puff;
    }

    // Drop shoulder slope + clean neck opening
    if (ny > 0.78) {
      const topT = (ny - 0.78) / 0.22;
      y -= Math.pow(Math.abs(x) / 0.54, 1.8) * 0.11 * topT;
      if (z > 0) {
        const frontDip = Math.max(0, 1 - Math.abs(x) / 0.22);
        y -= frontDip * 0.055 * topT;
      }
      x *= 1 - topT * 0.36;
      z *= 1 - topT * 0.26;
    }

    // Soft organic gravity folds
    const fold = Math.sin(angle * 5 + ny * 2.2) * 0.008 * (1 - ny * 0.6);
    x += Math.cos(angle) * fold;
    z += Math.sin(angle) * fold;

    tPos.setXYZ(i, x, y, z);
  }
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Mesh(torsoGeo, fabricMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  // 2. Ribbed Waistband (cinched slightly under the boxy torso)
  const hemGeo = new THREE.CylinderGeometry(0.45, 0.435, 0.125, 96, 8);
  const hPos = hemGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    let x = hPos.getX(i);
    const y = hPos.getY(i);
    let z = hPos.getZ(i) * 0.51;
    const ang = Math.atan2(z, x);
    const rib = Math.sin(ang * 56) * 0.0028;
    x += Math.cos(ang) * rib;
    z += Math.sin(ang) * rib;
    hPos.setXYZ(i, x, y, z);
  }
  hemGeo.computeVertexNormals();
  const hem = new THREE.Mesh(hemGeo, ribMat);
  hem.position.y = -0.57;
  hem.castShadow = true;
  hem.receiveShadow = true;
  root.add(hem);

  // 3. Stitched Kangaroo Pocket with slanted bound hand-entry trim
  const pocketGeo = new THREE.BoxGeometry(0.44, 0.25, 0.045, 32, 20, 4);
  const pPos = pocketGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    let x = pPos.getX(i);
    const y = pPos.getY(i);
    let z = pPos.getZ(i);
    const ny = (y + 0.125) / 0.25;

    // Slant top/side edges like classic kangaroo pocket
    if (ny > 0.2) {
      x *= 1 - (ny - 0.2) * 0.34;
    }
    const wrapZ = -Math.pow(x / 0.24, 2) * 0.055;
    if (z > 0 && (ny > 0.92 || ny < 0.08)) {
      z *= 0.4;
    }
    pPos.setXYZ(i, x, y, z + wrapZ);
  }
  pocketGeo.computeVertexNormals();
  const pocket = new THREE.Mesh(pocketGeo, fabricMat);
  pocket.position.set(0, -0.34, 0.238);
  pocket.castShadow = true;
  pocket.receiveShadow = true;
  root.add(pocket);

  // Pocket slanted entry binding strips
  for (const side of [-1, 1]) {
    const trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.145, -0.23, 0.238),
      new THREE.Vector3(side * 0.185, -0.32, 0.228),
      new THREE.Vector3(side * 0.215, -0.44, 0.214),
    ]);
    const trimGeo = new THREE.TubeGeometry(trimCurve, 16, 0.011, 10, false);
    const trim = new THREE.Mesh(trimGeo, seamMat);
    trim.castShadow = true;
    root.add(trim);
  }

  // 4. Drop-Shoulder Boxy Sleeves + Snug Ribbed Cuffs
  for (const side of [-1, 1]) {
    const sleeveCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.43, 0.36, -0.01),
      new THREE.Vector3(side * 0.56, 0.14, 0.005),
      new THREE.Vector3(side * 0.62, -0.18, 0.03),
      new THREE.Vector3(side * 0.65, -0.48, 0.055),
    ]);
    const segU = 44;
    const segV = 36;
    const sGeo = new THREE.TubeGeometry(curveWithCap(sleeveCurve), segU, 0.15, segV, false);
    const sPos = sGeo.attributes.position;

    for (let u = 0; u <= segU; u++) {
      const t = u / segU;
      const center = sleeveCurve.getPointAt(t);
      // Wide drop-shoulder tapering toward wrist, with subtle puff right above cuff
      let radScale = 1.16 - t * 0.44;
      if (t > 0.72 && t < 0.96) {
        radScale += Math.sin(((t - 0.72) / 0.24) * Math.PI) * 0.055;
      }
      for (let v = 0; v <= segV; v++) {
        const idx = u * (segV + 1) + v;
        if (idx >= sPos.count) continue;
        const vx = sPos.getX(idx) - center.x;
        const vy = sPos.getY(idx) - center.y;
        const vz = sPos.getZ(idx) - center.z;
        sPos.setXYZ(idx, center.x + vx * radScale, center.y + vy * radScale, center.z + vz * radScale);
      }
    }
    sGeo.computeVertexNormals();
    const sleeve = new THREE.Mesh(sGeo, fabricMat);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    root.add(sleeve);

    // Ribbed cuff (narrower than sleeve end)
    const cuffGeo = new THREE.CylinderGeometry(0.098, 0.088, 0.115, 56, 4);
    const cPos = cuffGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      let cx = cPos.getX(i);
      const cy = cPos.getY(i);
      let cz = cPos.getZ(i);
      const ang = Math.atan2(cz, cx);
      const rib = Math.sin(ang * 34) * 0.0024;
      cx += Math.cos(ang) * rib;
      cz += Math.sin(ang) * rib;
      cPos.setXYZ(i, cx, cy, cz);
    }
    cuffGeo.computeVertexNormals();
    const cuff = new THREE.Mesh(cuffGeo, ribMat);
    cuff.position.set(side * 0.655, -0.535, 0.06);
    cuff.rotation.z = side * 0.07;
    cuff.castShadow = true;
    cuff.receiveShadow = true;
    root.add(cuff);
  }

  // 5. Structured Standing Hood
  root.add(buildStructuredHood(fabricMat, innerMat, seamMat));

  return root;
}

function curveWithCap(curve) {
  return curve;
}

export function ThreeHoodieViewer({
  frontTextureUrl,
  colorHex = '#354836',
  targetAngle = null,
  onAngleChange,
}) {
  const containerRef = useRef(null);
  const controlsRef = useRef(null);
  const matsRef = useRef({ fabricMat: null, innerMat: null, ribMat: null, seamMat: null });
  const tweenRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 540;
    const height = container.clientHeight || 960;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0, -0.08, 4.05);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;

    // Warm editorial studio lighting matching the product photography
    const hemi = new THREE.HemisphereLight(0xfffbf5, 0xd6d3cd, 0.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 2.2);
    keyLight.position.set(2.2, 2.9, 3.1);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf5f5f4, 0.85);
    fillLight.position.set(-2.6, 1.1, 2.1);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.2);
    rimLight.position.set(0.2, 2.3, -3.1);
    scene.add(rimLight);

    const shadowTex = createSoftShadowTexture();
    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 2.1),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -1.21;
    scene.add(shadowFloor);

    const normalMap = createFleeceNormalMap();
    const baseColor = new THREE.Color(colorHex || '#354836');

    const fabricMat = new THREE.MeshPhysicalMaterial({
      color: baseColor,
      roughness: 0.9,
      metalness: 0.0,
      normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      sheen: 0.82,
      sheenRoughness: 0.78,
      sheenColor: new THREE.Color('#ffffff').lerp(baseColor, 0.45),
      side: THREE.FrontSide,
    });

    const innerMat = new THREE.MeshStandardMaterial({
      color: baseColor.clone().multiplyScalar(0.58),
      roughness: 0.95,
      side: THREE.BackSide,
    });

    const ribMat = new THREE.MeshPhysicalMaterial({
      color: baseColor.clone().multiplyScalar(0.94),
      roughness: 0.92,
      normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      sheen: 0.65,
      sheenRoughness: 0.84,
    });

    const seamMat = new THREE.MeshStandardMaterial({
      color: baseColor.clone().multiplyScalar(0.84),
      roughness: 0.9,
    });

    const linenMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#dfd9ce'),
      roughness: 0.9,
      normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      sheen: 0.35,
      sheenRoughness: 0.85,
    });

    const standMetalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#27272a'),
      metalness: 0.82,
      roughness: 0.32,
    });

    const finialMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8c6b4a'),
      roughness: 0.45,
      metalness: 0.1,
    });

    matsRef.current = { fabricMat, innerMat, ribMat, seamMat };

    const mannequin = buildStudioMannequin(linenMat, standMetalMat, finialMat);
    const hoodie = buildBoxyHoodieModel(fabricMat, innerMat, ribMat, seamMat);
    const garmentRig = new THREE.Group();
    garmentRig.add(mannequin);
    garmentRig.add(hoodie);
    garmentRig.position.y = 0.08;
    scene.add(garmentRig);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI * 0.41;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 1.0;
    controlsRef.current = controls;

    let idleMs = 0;
    let isDragging = false;
    controls.addEventListener('start', () => {
      isDragging = true;
      idleMs = 0;
      controls.autoRotate = false;
      tweenRef.current = null;
    });
    controls.addEventListener('end', () => {
      isDragging = false;
      idleMs = 0;
    });

    const onResize = () => {
      const w = container.clientWidth || 540;
      const h = container.clientHeight || 960;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let prevTime = performance.now();
    const animate = (now) => {
      const dtMs = Math.min(50, now - prevTime);
      prevTime = now;

      if (tweenRef.current) {
        const tw = tweenRef.current;
        const p = Math.min(1, (now - tw.t0) / tw.dur);
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const nextAzimuth = tw.start + tw.delta * eased;
        const radius = Math.hypot(camera.position.x, camera.position.z);
        camera.position.x = Math.sin(nextAzimuth) * radius;
        camera.position.z = Math.cos(nextAzimuth) * radius;
        if (p >= 1) tweenRef.current = null;
      } else if (!isDragging) {
        idleMs += dtMs;
        if (idleMs > 3000) {
          controls.autoRotate = true;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      const az = Math.atan2(camera.position.x, camera.position.z);
      const norm = ((az / (Math.PI * 2)) % 1 + 1) % 1;
      onAngleChange?.(norm, isDragging);

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      normalMap.dispose();
      shadowTex.dispose();
      renderer.dispose();
    };
  }, []);

  // Apply real seamless fabric texture cropped from the chest of the product photo
  useEffect(() => {
    let active = true;
    const { fabricMat, innerMat, ribMat, seamMat } = matsRef.current;
    if (!fabricMat || !innerMat || !ribMat || !seamMat) return undefined;

    extractSeamlessFabricTexture(frontTextureUrl, colorHex).then(({ map, color }) => {
      if (!active) return;
      if (map) {
        fabricMat.map = map;
        fabricMat.color.setHex(0xffffff);
      } else {
        fabricMat.map = null;
        fabricMat.color.copy(color);
      }
      fabricMat.sheenColor.set('#ffffff').lerp(color, 0.45);
      fabricMat.needsUpdate = true;

      innerMat.color.copy(color).multiplyScalar(0.58);
      innerMat.needsUpdate = true;

      ribMat.color.copy(color).multiplyScalar(0.94);
      ribMat.needsUpdate = true;

      seamMat.color.copy(color).multiplyScalar(0.84);
      seamMat.needsUpdate = true;
    });

    return () => {
      active = false;
    };
  }, [frontTextureUrl, colorHex]);

  useEffect(() => {
    if (targetAngle == null || !controlsRef.current) return;
    const az = controlsRef.current.getAzimuthalAngle();
    const targetRad = targetAngle * Math.PI * 2;
    let delta = ((targetRad - az + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (delta < -Math.PI) delta += Math.PI * 2;
    tweenRef.current = {
      start: az,
      delta,
      dur: 900,
      t0: performance.now(),
    };
  }, [targetAngle]);

  return (
    <div
      ref={containerRef}
      data-testid="three-hoodie-viewer"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
      }}
    />
  );
}
