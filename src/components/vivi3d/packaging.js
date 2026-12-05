/**
 * Modelos 3D das embalagens da Vivi Naturalis (Three.js), gerados por código:
 *  - `tub`: pote de boca larga com tampa de rosca (suplementos em pó, 300–400 g)
 *  - `dropper`: frasco de vidro conta-gotas 30 ml (séruns)
 * Os rótulos são desenhados em canvas a partir da config do produto
 * (brand.copy.showcase3d), então cada produto ganha o próprio rótulo.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;

/* ───────────────────────── utilidades ───────────────────────── */

function lathe(points, segments = 160) {
  const geo = new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments,
  );
  geo.computeVertexNormals();
  return geo;
}

/** Suaviza um perfil (r, y) com curva Catmull-Rom para bordas arredondadas. */
function smoothProfile(points, divisions = 6) {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  return curve.getPoints(points.length * divisions).map((p) => [Math.max(0, p.x), p.y]);
}

function cssFont(weight, size, family) {
  return `${weight} ${Math.round(size)}px ${family}`;
}

function fitText(ctx, text, maxWidth, weight, size, family, min = 12) {
  let s = size;
  ctx.font = cssFont(weight, s, family);
  while (ctx.measureText(text).width > maxWidth && s > min) {
    s -= 2;
    ctx.font = cssFont(weight, s, family);
  }
  return s;
}

function wrapLines(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 32, size / 32);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-16, -1, -14, -16, 0, -8);
  ctx.bezierCurveTo(14, -16, 16, -1, 0, 10);
  ctx.fill();
  ctx.restore();
}

function barcode(ctx, x, y, w, h, color, seed = 7) {
  ctx.fillStyle = color;
  let px = x;
  let s = seed;
  while (px < x + w) {
    s = (s * 9301 + 49297) % 233280;
    const bw = 2 + Math.floor((s / 233280) * 5);
    if ((s & 1) === 0) ctx.fillRect(px, y, bw, h);
    px += bw + 2;
  }
}

/** Ruído suave de papel para o rótulo não parecer chapado. */
function paper(ctx, w, h, base, alpha = 0.035) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 255 * alpha;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

const FONTS = {
  script: "'Parisienne', 'Cormorant Garamond', cursive",
  serif: "'Cormorant Garamond', Georgia, serif",
  sans: "'Inter', 'Segoe UI', Arial, sans-serif",
};

/* ───────────────────────── rótulos ───────────────────────── */

/**
 * Rótulo frontal. `w`×`h` em px; o conteúdo importante fica no centro
 * (as bordas do canvas dão a volta no pote e ficam nas laterais).
 */
export function drawFrontLabel(cfg, w = 2048, h = 900, focus = 0.5) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const L = cfg.label || {};
  const ink = L.ink || '#1f3a2e';
  const accent = L.accent || '#E87363';
  const muted = L.muted || 'rgba(31,58,46,0.62)';
  paper(ctx, w, h, L.bg || '#fbf8f1');

  // faixas finas em cima e embaixo
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, h * 0.028);
  ctx.fillRect(0, h * 0.972, w, h * 0.028);
  ctx.fillStyle = L.band || 'rgba(0,0,0,0.04)';
  ctx.fillRect(0, h * 0.028, w, h * 0.012);

  const cx = w * focus;
  const colW = w * (cfg.kind === 'dropper' ? 0.5 : 0.34);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // marca
  heart(ctx, cx, h * 0.13, h * 0.065, accent);
  ctx.fillStyle = ink;
  fitText(ctx, 'Vivi Naturalis', colW, 400, h * 0.15, FONTS.script);
  ctx.fillText('Vivi Naturalis', cx, h * 0.3);
  ctx.font = cssFont(600, h * 0.032, FONTS.sans);
  ctx.letterSpacing = `${Math.round(h * 0.008)}px`;
  ctx.fillStyle = muted;
  ctx.fillText('FARMÁCIA DE MANIPULAÇÃO', cx, h * 0.36);
  ctx.letterSpacing = '0px';

  // divisória
  ctx.strokeStyle = muted;
  ctx.lineWidth = Math.max(1, h * 0.003);
  ctx.beginPath();
  ctx.moveTo(cx - colW * 0.35, h * 0.405);
  ctx.lineTo(cx + colW * 0.35, h * 0.405);
  ctx.stroke();

  // nome do produto
  ctx.fillStyle = L.nameColor || ink;
  const nameSize = fitText(ctx, cfg.labelName || cfg.name, colW * 1.02, 700, h * 0.13, FONTS.sans, h * 0.06);
  ctx.fillText(cfg.labelName || cfg.name, cx, h * 0.405 + nameSize * 1.05);
  let y = h * 0.405 + nameSize * 1.05;
  if (cfg.labelName2) {
    ctx.fillStyle = accent;
    ctx.fillText(cfg.labelName2, cx, y + nameSize * 0.98);
    y += nameSize * 0.98;
  }

  // subtítulo
  ctx.fillStyle = muted;
  fitText(ctx, cfg.subtitle || '', colW, 500, h * 0.045, FONTS.sans);
  ctx.fillText(cfg.subtitle || '', cx, y + h * 0.075);

  // selo com o conteúdo
  const pillText = cfg.size || '';
  if (pillText) {
    ctx.font = cssFont(700, h * 0.042, FONTS.sans);
    const pw = ctx.measureText(pillText).width + h * 0.09;
    const ph = h * 0.075;
    const py = y + h * 0.115;
    roundRect(ctx, cx - pw / 2, py, pw, ph, ph / 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = L.pillInk || '#fff';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, cx, py + ph / 2 + 1);
    ctx.textBaseline = 'alphabetic';
  }

  // colunas laterais (aparecem quando o pote gira)
  const sideL = cx - colW * 0.95;
  const sideR = cx + colW * 0.95;
  ctx.textAlign = 'center';
  ctx.fillStyle = muted;
  ctx.font = cssFont(600, h * 0.03, FONTS.sans);
  (cfg.claims || []).slice(0, 3).forEach((c, i) => {
    const yy = h * (0.36 + i * 0.13);
    heart(ctx, sideL, yy - h * 0.05, h * 0.028, accent);
    ctx.fillStyle = ink;
    ctx.fillText(c.toUpperCase(), sideL, yy);
    ctx.fillStyle = muted;
  });
  ctx.font = cssFont(500, h * 0.028, FONTS.sans);
  ctx.fillText('Uso sob orientação', sideR, h * 0.34);
  ctx.fillText('farmacêutica', sideR, h * 0.38);
  ctx.font = cssFont(600, h * 0.028, FONTS.sans);
  ctx.fillStyle = ink;
  ctx.fillText(`Lote ${cfg.lot || 'VN2612'}`, sideR, h * 0.5);
  ctx.fillText(`Val. ${cfg.expiry || '12/2027'}`, sideR, h * 0.545);
  barcode(ctx, sideR - h * 0.13, h * 0.62, h * 0.26, h * 0.16, ink, (cfg.name || '').length * 13);
  ctx.font = cssFont(500, h * 0.024, FONTS.sans);
  ctx.fillText(cfg.ean || '7 890000 00202 1', sideR, h * 0.83);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/** Rótulo de trás: composição, modo de uso e responsável técnico. */
export function drawBackLabel(cfg, w = 1400, h = 900) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const L = cfg.label || {};
  const ink = L.ink || '#1f3a2e';
  const accent = L.accent || '#E87363';
  const muted = L.muted || 'rgba(31,58,46,0.62)';
  paper(ctx, w, h, L.bg || '#fbf8f1');
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, h * 0.028);
  ctx.fillRect(0, h * 0.972, w, h * 0.028);

  const x0 = w * 0.14;
  const maxW = w * 0.72;
  let y = h * 0.14;
  ctx.textAlign = 'left';
  const block = (title, text) => {
    ctx.fillStyle = ink;
    ctx.font = cssFont(700, h * 0.038, FONTS.sans);
    ctx.fillText(title, x0, y);
    y += h * 0.055;
    ctx.fillStyle = muted;
    ctx.font = cssFont(500, h * 0.032, FONTS.sans);
    for (const line of wrapLines(ctx, text, maxW)) {
      ctx.fillText(line, x0, y);
      y += h * 0.045;
    }
    y += h * 0.03;
  };
  block('Composição', cfg.composition || 'Fórmula manipulada.');
  block('Modo de uso', cfg.usage || 'Conforme orientação farmacêutica.');
  block('Conservação', 'Manter em local seco, ao abrigo da luz e do calor. Manter fora do alcance de crianças.');
  ctx.fillStyle = ink;
  ctx.font = cssFont(400, h * 0.07, FONTS.script);
  ctx.fillText('Vivi Naturalis', x0, Math.min(y + h * 0.04, h * 0.9));
  ctx.font = cssFont(500, h * 0.026, FONTS.sans);
  ctx.fillStyle = muted;
  ctx.fillText('Farmácia de manipulação · Unaí-MG', x0, Math.min(y + h * 0.09, h * 0.94));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

/* ───────────────────────── materiais ───────────────────────── */

function plastic(color, { gloss = 0.5, rough = 0.32 } = {}) {
  const light = new THREE.Color(color).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5;
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: rough,
    metalness: 0,
    clearcoat: gloss,
    clearcoatRoughness: light ? 0.22 : 0.08,
    sheen: light ? 0.35 : 0,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#ffffff'),
  });
}

function labelMaterial(map) {
  // papel laminado: pouco reflexo do ambiente para a cor do rótulo não desbotar
  return new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.62,
    clearcoat: 0.12,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.35,
    side: THREE.FrontSide,
  });
}

/* ───────────────────────── pote de boca larga ───────────────────────── */

function buildTub(cfg) {
  const g = new THREE.Group();
  g.name = 'tub';
  const bodyColor = cfg.body || '#f7f6f2';
  const capColor = cfg.cap || bodyColor;
  const R = 4.0; // raio do corpo (cm)
  const H = 5.4; // altura do corpo até o ombro

  // corpo: fundo chanfrado, parede levemente cônica, ombro e gargalo de rosca
  const bodyProfile = smoothProfile([
    [0, 0.02],
    [3.55, 0.0],
    [3.86, 0.07],
    [3.97, 0.28],
    [4.0, 0.6],
    [4.0, H - 0.4],
    [3.98, H - 0.1],
    [3.86, H + 0.05],
    [3.7, H + 0.12],
    [3.66, H + 0.5],
    [3.66, H + 1.15],
    [3.4, H + 1.17],
  ]);
  const body = new THREE.Mesh(lathe(bodyProfile), plastic(bodyColor, cfg.bodyFinish));
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // anel de pega logo abaixo da tampa
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.74, 0.05, 12, 160), plastic(bodyColor, cfg.bodyFinish));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = H + 0.16;
  g.add(ring);

  // rótulo frontal (quase a volta toda) e verso
  const labelH = 3.9;
  const labelY = 0.75 + labelH / 2;
  const front = new THREE.Mesh(
    new THREE.CylinderGeometry(4.018, 4.018, labelH, 200, 1, true, -1.95, 3.9),
    labelMaterial(drawFrontLabel(cfg, 2400, 900, 0.5)),
  );
  front.position.y = labelY;
  front.castShadow = true;
  g.add(front);
  const back = new THREE.Mesh(
    new THREE.CylinderGeometry(4.018, 4.018, labelH, 120, 1, true, 1.95, Math.PI * 2 - 3.9),
    labelMaterial(drawBackLabel(cfg, 1400, 740)),
  );
  back.position.y = labelY;
  g.add(back);

  // tampa: borda arredondada, topo levemente abaulado
  const capBottom = H + 0.24;
  const capTop = H + 1.62;
  const capProfile = smoothProfile([
    [3.98, capBottom],
    [4.12, capBottom + 0.03],
    [4.16, capBottom + 0.2],
    [4.16, capTop - 0.28],
    [4.1, capTop - 0.1],
    [3.92, capTop - 0.01],
    [2.4, capTop + 0.03],
    [0, capTop + 0.05],
  ], 8);
  const capMat = plastic(capColor, cfg.capFinish || { gloss: 0.45, rough: 0.38 });
  const cap = new THREE.Mesh(lathe(capProfile), capMat);
  cap.castShadow = true;
  g.add(cap);
  // fundo interno da tampa (fecha a malha por baixo)
  const capUnder = new THREE.Mesh(new THREE.CircleGeometry(3.98, 96), capMat);
  capUnder.rotation.x = Math.PI / 2;
  capUnder.position.y = capBottom;
  g.add(capUnder);

  // serrilhado da tampa
  const ridges = 150;
  const ridgeGeo = new THREE.BoxGeometry(0.055, capTop - capBottom - 0.62, 0.06);
  const ridgeMesh = new THREE.InstancedMesh(ridgeGeo, capMat, ridges);
  const m = new THREE.Object3D();
  for (let i = 0; i < ridges; i++) {
    const a = (i / ridges) * TAU;
    m.position.set(Math.sin(a) * 4.175, (capBottom + capTop) / 2 - 0.05, Math.cos(a) * 4.175);
    m.rotation.set(0, a, 0);
    m.updateMatrix();
    ridgeMesh.setMatrixAt(i, m.matrix);
  }
  ridgeMesh.castShadow = true;
  g.add(ridgeMesh);

  // relevos concêntricos no topo
  for (const [r, t] of [[3.55, 0.022], [1.15, 0.018]]) {
    const tor = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 160), capMat);
    tor.rotation.x = Math.PI / 2;
    tor.position.y = capTop + 0.03;
    g.add(tor);
  }


  g.userData.height = capTop + 0.05;
  g.userData.radius = 4.17;
  return g;
}

/* ───────────────────────── frasco conta-gotas ───────────────────────── */

function buildDropper(cfg) {
  const g = new THREE.Group();
  g.name = 'dropper';
  const glassColor = new THREE.Color(cfg.glass || '#eef6ff');

  const outer = smoothProfile([
    [0, 0.02],
    [1.55, 0.0],
    [1.72, 0.08],
    [1.78, 0.3],
    [1.78, 4.55],
    [1.72, 4.95],
    [1.5, 5.3],
    [1.1, 5.55],
    [0.78, 5.66],
    [0.74, 5.8],
    [0.74, 6.25],
  ]);
  const glass = new THREE.Mesh(
    lathe(outer),
    new THREE.MeshPhysicalMaterial({
      color: glassColor,
      roughness: 0.04,
      metalness: 0,
      transmission: 1,
      thickness: 0.35,
      ior: 1.5,
      attenuationColor: glassColor,
      attenuationDistance: cfg.glassDepth || 6,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      specularIntensity: 1,
    }),
  );
  glass.castShadow = true;
  g.add(glass);

  // líquido: a superfície balança (onda + inclinação) conforme o frasco gira
  if (cfg.liquid) {
    const level = cfg.liquidLevel ?? 4.35;
    const liqMat = new THREE.MeshPhysicalMaterial({
      color: cfg.liquid,
      roughness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      emissive: new THREE.Color(cfg.liquid).multiplyScalar(0.12),
    });
    const slosh = { uTime: { value: 0 }, uAmp: { value: 0.05 }, uLevel: { value: level }, uDir: { value: 0 } };
    liqMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, slosh);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uTime; uniform float uAmp; uniform float uLevel; uniform float uDir;',
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float topBand = smoothstep(uLevel - 0.9, uLevel, position.y);
          float ang = uDir + sin(uTime * 1.7) * 0.6;
          float tilt = uAmp * (position.x * cos(ang) + position.z * sin(ang));
          float wave = 0.025 * sin(position.x * 3.0 + uTime * 2.6) * cos(position.z * 3.2 + uTime * 2.1);
          transformed.y += topBand * (tilt + wave);`,
        );
    };
    const liq = new THREE.Mesh(
      lathe(smoothProfile([[0, 0.14], [1.45, 0.14], [1.62, 0.3], [1.64, 0.6], [1.64, level], [1.3, level], [0.9, level], [0.45, level], [0, level]]), 120),
      liqMat,
    );
    g.add(liq);
    let amp = 0.05;
    g.userData.tick = (t, angVel = 0) => {
      // mais movimento quando gira rápido (arrastar), voltando devagar ao repouso
      const target = 0.05 + Math.min(0.32, Math.abs(angVel) * 0.12);
      amp += (target - amp) * 0.08;
      slosh.uTime.value = t;
      slosh.uAmp.value = amp;
      slosh.uDir.value = angVel >= 0 ? 0 : Math.PI;
    };
  }

  // pipeta de vidro
  const pipette = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.08, 5.8, 32, 1, true),
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1 }),
  );
  pipette.position.y = 3.6;
  g.add(pipette);

  // anel/colarinho com estrias
  const collarMat = cfg.collarMetal
    ? new THREE.MeshPhysicalMaterial({ color: cfg.collar || '#d8b56a', metalness: 1, roughness: 0.22, clearcoat: 0.6 })
    : plastic(cfg.collar || '#f4f4f2', { gloss: 0.6, rough: 0.3 });
  const collar = new THREE.Mesh(
    lathe(smoothProfile([[0.74, 5.95], [0.9, 5.96], [0.95, 6.05], [0.95, 6.95], [0.9, 7.05], [0.6, 7.08], [0.55, 7.1]], 6)),
    collarMat,
  );
  collar.castShadow = true;
  g.add(collar);
  const ribs = 64;
  const ribMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.72, 0.04), collarMat, ribs);
  const m = new THREE.Object3D();
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * TAU;
    m.position.set(Math.sin(a) * 0.96, 6.5, Math.cos(a) * 0.96);
    m.rotation.set(0, a, 0);
    m.updateMatrix();
    ribMesh.setMatrixAt(i, m.matrix);
  }
  g.add(ribMesh);

  // bulbo de borracha
  const bulb = new THREE.Mesh(
    lathe(smoothProfile([[0.56, 7.06], [0.6, 7.2], [0.56, 7.5], [0.6, 7.9], [0.66, 8.3], [0.6, 8.75], [0.38, 9.02], [0, 9.08]], 8)),
    new THREE.MeshPhysicalMaterial({ color: cfg.bulb || '#f2f2ef', roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') }),
  );
  bulb.castShadow = true;
  g.add(bulb);

  // rótulo
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(1.79, 1.79, 2.5, 140, 1, true, -1.55, 3.1),
    labelMaterial(drawFrontLabel(cfg, 1600, 740, 0.5)),
  );
  label.position.y = 1.85;
  g.add(label);

  g.userData.height = 9.08;
  g.userData.radius = 1.8;
  g.scale.setScalar(cfg.scale || 1.05);
  return g;
}

/* ───────────────────────── pote de cápsulas ───────────────────────── */

function buildCapsuleBottle(cfg) {
  const g = new THREE.Group();
  g.name = 'capsules';
  const bodyColor = cfg.body || '#f7f6f2';
  const capColor = cfg.cap || '#9fd8c7';
  const R = 2.9;
  const profile = smoothProfile([
    [0, 0.02],
    [2.55, 0.0],
    [2.8, 0.06],
    [2.88, 0.25],
    [2.9, 0.55],
    [2.9, 6.35],
    [2.82, 6.85],
    [2.55, 7.3],
    [2.1, 7.62],
    [1.78, 7.74],
    [1.72, 7.86],
    [1.72, 8.6],
    [1.5, 8.62],
  ]);
  const body = new THREE.Mesh(lathe(profile), plastic(bodyColor, cfg.bodyFinish));
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // rótulo contínuo
  const labelH = 4.7;
  const labelY = 0.85 + labelH / 2;
  const front = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.018, R + 0.018, labelH, 200, 1, true, -1.95, 3.9),
    labelMaterial(drawFrontLabel(cfg, 2200, 1000, 0.5)),
  );
  front.position.y = labelY;
  g.add(front);
  const back = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.018, R + 0.018, labelH, 120, 1, true, 1.95, Math.PI * 2 - 3.9),
    labelMaterial(drawBackLabel(cfg, 1400, 1080)),
  );
  back.position.y = labelY;
  g.add(back);

  // tampa de rosca larga, serrilhada
  const capBottom = 7.82;
  const capTop = 9.55;
  const capR = 2.02;
  const capMat = plastic(capColor, cfg.capFinish || { gloss: 0.55, rough: 0.34 });
  const cap = new THREE.Mesh(
    lathe(smoothProfile([
      [capR - 0.06, capBottom],
      [capR, capBottom + 0.05],
      [capR + 0.02, capBottom + 0.2],
      [capR + 0.02, capTop - 0.22],
      [capR - 0.04, capTop - 0.07],
      [capR - 0.2, capTop],
      [0, capTop + 0.02],
    ], 8)),
    capMat,
  );
  cap.castShadow = true;
  g.add(cap);
  const ridges = 110;
  const ridgeMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, capTop - capBottom - 0.5, 0.05), capMat, ridges);
  const m = new THREE.Object3D();
  for (let i = 0; i < ridges; i++) {
    const a = (i / ridges) * TAU;
    m.position.set(Math.sin(a) * (capR + 0.03), (capBottom + capTop) / 2 - 0.04, Math.cos(a) * (capR + 0.03));
    m.rotation.set(0, a, 0);
    m.updateMatrix();
    ridgeMesh.setMatrixAt(i, m.matrix);
  }
  g.add(ridgeMesh);
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(capR - 0.45, 0.018, 8, 120), capMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = capTop + 0.02;
  g.add(topRing);

  g.userData.height = capTop + 0.02;
  g.userData.radius = R;
  return g;
}

/* ───────────────────────── pote de creme aberto ───────────────────────── */

/** Superfície do creme: base plana com o "redemoinho" e o bico no centro. */
function creamSurface(radius, baseY, { peak = 1.0, swirl = 0.2, gel = false } = {}) {
  const geo = new THREE.CircleGeometry(radius, 160, 0, TAU);
  // subdivide em anéis para deformar suavemente
  const rings = 80;
  const seg = 220;
  const positions = [];
  const indices = [];
  for (let r = 0; r <= rings; r++) {
    const rr = (r / rings) * radius;
    for (let s = 0; s <= seg; s++) {
      const th = (s / seg) * TAU;
      const nr = rr / radius;
      let y = baseY;
      if (!gel) {
        // bico central + espiral do creme batido + leve borda
        // bico central (pico do creme batido)
        y += peak * Math.exp(-((nr / 0.26) ** 2));
        // espiral: sulcos que giram do centro para a borda
        const spiral = Math.sin(th * 1 - nr * 16);
        y += swirl * spiral * Math.exp(-((nr - 0.42) ** 2) / 0.06);
        // ondulação secundária para parecer creme espatulado
        y += 0.05 * Math.sin(th * 3 + nr * 7) * (1 - nr) * nr;
        y -= 0.08 * nr ** 8;
      } else {
        y += 0.05 * Math.cos(nr * 3.2) - 0.03 * nr ** 4;
      }
      positions.push(Math.cos(th) * rr, y, -Math.sin(th) * rr);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < seg; s++) {
      const a = r * (seg + 1) + s;
      const b = a + seg + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  geo.dispose();
  const g2 = new THREE.BufferGeometry();
  g2.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g2.setIndex(indices);
  g2.computeVertexNormals();
  return g2;
}

function buildCreamJar(cfg) {
  const g = new THREE.Group();
  g.name = 'cream';
  const jarColor = cfg.body || '#efebe4';
  const R = 3.25;
  const H = 3.0;
  // parede externa + borda + parede interna (pote aberto)
  const profile = smoothProfile([
    [0, 0.02],
    [2.9, 0.0],
    [3.15, 0.06],
    [3.24, 0.25],
    [R, 0.5],
    [R, H - 0.3],
    [3.22, H - 0.08],
    [3.1, H],
    [2.98, H + 0.02],
    [2.86, H - 0.05],
    [2.82, H - 0.3],
    [2.8, 0.55],
    [2.6, 0.4],
    [0, 0.4],
  ], 6);
  const jar = new THREE.Mesh(
    lathe(profile),
    new THREE.MeshPhysicalMaterial({
      color: jarColor,
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  jar.castShadow = true;
  jar.receiveShadow = true;
  g.add(jar);

  // creme / gel
  const gel = cfg.fill === 'gel';
  const fill = new THREE.Mesh(
    creamSurface(2.8, H - 0.38, { gel }),
    gel
      ? new THREE.MeshPhysicalMaterial({
          color: cfg.fillColor || '#dff1ff',
          roughness: 0.05,
          transmission: 0.55,
          thickness: 1.2,
          ior: 1.34,
          clearcoat: 0.6,
          clearcoatRoughness: 0.12,
          attenuationColor: new THREE.Color(cfg.fillColor || '#cfe8ff'),
          attenuationDistance: 1.5,
        })
      : new THREE.MeshPhysicalMaterial({
          color: cfg.fillColor || '#f6f3ee',
          roughness: 0.38,
          clearcoat: 0.45,
          clearcoatRoughness: 0.22,
          sheen: 0.15,
          sheenRoughness: 0.5,
          sheenColor: new THREE.Color('#ffffff'),
          envMapIntensity: 0.55,
        }),
  );
  fill.receiveShadow = true;
  fill.castShadow = true;
  g.add(fill);

  // rótulo em faixa
  const labelH = 1.75;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.016, R + 0.016, labelH, 200, 1, true, -1.95, 3.9),
    labelMaterial(drawFrontLabel({ ...cfg, compact: true }, 2600, 640, 0.5)),
  );
  band.position.y = 0.55 + labelH / 2;
  g.add(band);
  const bandBack = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.016, R + 0.016, labelH, 120, 1, true, 1.95, Math.PI * 2 - 3.9),
    new THREE.MeshPhysicalMaterial({ color: cfg.label?.bg || '#fbf8f1', roughness: 0.6, envMapIntensity: 0.35 }),
  );
  bandBack.position.y = band.position.y;
  g.add(bandBack);

  // tampa encostada ao lado
  const capColor = cfg.cap || '#9fd8c7';
  const lid = new THREE.Group();
  const lidMat = plastic(capColor, { gloss: 0.7, rough: 0.28 });
  const lidMesh = new THREE.Mesh(
    lathe(smoothProfile([
      [0, 1.05],
      [3.0, 1.05],
      [3.28, 0.98],
      [3.36, 0.8],
      [3.36, 0.12],
      [3.3, 0.0],
      [3.05, 0.0],
      [3.05, 0.85],
      [0, 0.85],
    ], 6)),
    lidMat,
  );
  lidMesh.material.side = THREE.DoubleSide;
  lidMesh.castShadow = true;
  lid.add(lidMesh);
  const liner = new THREE.Mesh(
    new THREE.CircleGeometry(2.98, 96),
    new THREE.MeshPhysicalMaterial({ color: '#efece6', roughness: 0.55, clearcoat: 0.2, envMapIntensity: 0.5 }),
  );
  liner.rotation.x = Math.PI / 2; // virado para dentro da tampa
  liner.position.y = 0.84;
  lid.add(liner);
  const lidRing = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.02, 8, 120), lidMat);
  lidRing.rotation.x = Math.PI / 2;
  lidRing.position.y = 1.06;
  lid.add(lidRing);
  // a tampa fica "em pé", apoiada atrás e à direita do pote
  lid.rotation.set(-1.25, 0.5, 0);
  lid.position.set(3.6, 3.25, -2.6);
  g.add(lid);

  g.userData.height = H + 0.8;
  g.userData.radius = R + 1.6;
  g.userData.center = new THREE.Vector3(1.0, 0, -0.6);
  return g;
}

/* ───────────────────────── frasco (shampoo / spray) ───────────────────────── */

function buildBottle(cfg) {
  const g = new THREE.Group();
  g.name = 'bottle';
  const spray = cfg.closure === 'spray';
  const R = spray ? 1.75 : 2.35;
  const H = spray ? 6.2 : 9.2;
  const profile = smoothProfile([
    [0, 0.02],
    [R - 0.35, 0.0],
    [R - 0.08, 0.08],
    [R, 0.4],
    [R, H - 1.4],
    [R - 0.2, H - 0.7],
    [R * 0.62, H - 0.25],
    [0.85, H - 0.05],
    [0.82, H + 0.45],
    [0.6, H + 0.47],
  ]);
  const bodyMat = cfg.glass
    ? new THREE.MeshPhysicalMaterial({
        color: cfg.glass,
        roughness: 0.08,
        transmission: 0.9,
        thickness: 0.4,
        ior: 1.5,
        attenuationColor: new THREE.Color(cfg.glass),
        attenuationDistance: cfg.glassDepth || 2.5,
        clearcoat: 1,
      })
    : plastic(cfg.body || '#f4efe6', cfg.bodyFinish || { gloss: 0.8, rough: 0.25 });
  const body = new THREE.Mesh(lathe(profile), bodyMat);
  body.castShadow = true;
  g.add(body);

  const labelH = H * 0.55;
  const label = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.06, R + 0.06, labelH, 180, 1, true, -1.7, 3.4),
    labelMaterial(drawFrontLabel({ ...cfg, kind: 'dropper' }, 1700, Math.round(1700 * labelH / (R * 3.4)), 0.5)),
  );
  label.position.y = 0.55 + labelH / 2;
  g.add(label);

  const capMat = plastic(cfg.cap || '#1f4d3a', { gloss: 0.6, rough: 0.3 });
  if (spray) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.7, 64), capMat);
    collar.position.y = H + 0.3;
    g.add(collar);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 32), capMat);
    stem.position.y = H + 0.9;
    g.add(stem);
    const actuator = new THREE.Mesh(
      lathe(smoothProfile([[0, H + 1.15], [0.62, H + 1.15], [0.68, H + 1.4], [0.66, H + 1.95], [0.5, H + 2.1], [0, H + 2.12]], 6)),
      capMat,
    );
    actuator.castShadow = true;
    g.add(actuator);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 16), new THREE.MeshStandardMaterial({ color: '#222' }));
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(0, H + 1.75, 0.68);
    g.add(nozzle);
    g.userData.height = H + 2.12;
  } else {
    // tampa flip-top
    const capTop = H + 2.0;
    const flip = new THREE.Mesh(
      lathe(smoothProfile([[1.05, H + 0.05], [1.18, H + 0.1], [1.22, H + 0.4], [1.22, capTop - 0.25], [1.12, capTop - 0.05], [0.9, capTop], [0, capTop + 0.02]], 6)),
      capMat,
    );
    flip.castShadow = true;
    g.add(flip);
    const hinge = new THREE.Mesh(new THREE.TorusGeometry(1.225, 0.025, 8, 100), new THREE.MeshStandardMaterial({ color: '#00000055', transparent: true, opacity: 0.5 }));
    hinge.rotation.x = Math.PI / 2;
    hinge.position.y = H + 1.35;
    g.add(hinge);
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.2), capMat);
    tab.position.set(0, H + 1.38, 1.25);
    g.add(tab);
    g.userData.height = capTop + 0.02;
  }
  g.userData.radius = R;
  return g;
}

/* ───────────────────────── caixa (sachês) ───────────────────────── */

function drawBoxFront(cfg, w = 1000, h = 1400) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const L = cfg.label || {};
  const ink = L.ink || '#1f3a2e';
  const accent = L.accent || '#E87363';
  const muted = L.muted || 'rgba(31,58,46,0.62)';
  paper(ctx, w, h, L.bg || '#fbf8f1');
  ctx.fillStyle = accent;
  ctx.fillRect(0, h * 0.82, w, h * 0.18);
  ctx.textAlign = 'center';
  heart(ctx, w / 2, h * 0.1, w * 0.05, accent);
  ctx.fillStyle = ink;
  fitText(ctx, 'Vivi Naturalis', w * 0.8, 400, w * 0.13, FONTS.script);
  ctx.fillText('Vivi Naturalis', w / 2, h * 0.21);
  ctx.font = cssFont(600, w * 0.028, FONTS.sans);
  ctx.letterSpacing = `${Math.round(w * 0.006)}px`;
  ctx.fillStyle = muted;
  ctx.fillText('FARMÁCIA DE MANIPULAÇÃO', w / 2, h * 0.255);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = ink;
  const lines = wrapLines((ctx.font = cssFont(700, w * 0.1, FONTS.sans), ctx), cfg.labelName || cfg.name, w * 0.82);
  let y = h * 0.37;
  for (const line of lines.slice(0, 3)) {
    fitText(ctx, line, w * 0.84, 700, w * 0.1, FONTS.sans, w * 0.05);
    ctx.fillText(line, w / 2, y);
    y += w * 0.11;
  }
  ctx.fillStyle = muted;
  fitText(ctx, cfg.subtitle || '', w * 0.8, 500, w * 0.042, FONTS.sans);
  ctx.fillText(cfg.subtitle || '', w / 2, y + w * 0.01);
  y += w * 0.07;
  ctx.font = cssFont(600, w * 0.036, FONTS.sans);
  for (const c of (cfg.claims || []).slice(0, 3)) {
    heart(ctx, w * 0.3, y - w * 0.012, w * 0.024, accent);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.fillText(c, w * 0.34, y);
    ctx.textAlign = 'center';
    y += w * 0.06;
  }
  ctx.fillStyle = L.pillInk || '#fff';
  ctx.font = cssFont(800, w * 0.075, FONTS.sans);
  ctx.fillText(cfg.size || '', w / 2, h * 0.925);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function buildBox(cfg) {
  const g = new THREE.Group();
  g.name = 'box';
  const W = 5.0;
  const H = 7.2;
  const D = 2.6;
  const front = labelMaterial(drawBoxFront(cfg));
  const side = new THREE.MeshPhysicalMaterial({ color: cfg.label?.accent || '#E87363', roughness: 0.55, envMapIntensity: 0.35 });
  const top = new THREE.MeshPhysicalMaterial({ color: cfg.label?.bg || '#fbf8f1', roughness: 0.6, envMapIntensity: 0.35 });
  // ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z
  const box = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 4, 0.12), [side, side, top, top, front, front]);
  box.position.y = H / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  g.userData.height = H;
  g.userData.radius = Math.hypot(W, D) / 2;
  return g;
}

/* ───────────────────────── cápsula (abre e mostra o pó) ───────────────────────── */

function halfCapsule(r, len, thickness = 0.06) {
  // casca: hemisfério na ponta + cilindro aberto na outra extremidade
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * (Math.PI / 2);
    pts.push([r * Math.sin(a), r - r * Math.cos(a)]);
  }
  pts.push([r, r + len]);
  pts.push([r - thickness, r + len]);
  for (let i = 24; i >= 0; i--) {
    const a = (i / 24) * (Math.PI / 2);
    pts.push([(r - thickness) * Math.sin(a), r - (r - thickness) * Math.cos(a) + thickness]);
  }
  return lathe(pts, 96);
}

function buildCapsuleSingle(cfg) {
  const g = new THREE.Group();
  g.name = 'capsule';
  const r = 1.15;
  const gelatin = (color) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.2,
      clearcoat: 0.7,
      clearcoatRoughness: 0.15,
      envMapIntensity: 0.6,
      side: THREE.DoubleSide,
    });
  const axis = new THREE.Group(); // eixo da cápsula (horizontal, levemente inclinado)
  const body = new THREE.Mesh(halfCapsule(r, 2.7), gelatin(cfg.body || '#f4f2ee'));
  body.castShadow = true;
  const cap = new THREE.Mesh(halfCapsule(r + 0.06, 2.3), gelatin(cfg.cap || '#2fae5a'));
  cap.castShadow = true;
  // as duas metades se encaram: o corpo aponta para -y e a tampa para +y
  const bodyHolder = new THREE.Group();
  // corpo: ponta embaixo, abertura para cima (+y)
  bodyHolder.add(body);
  const capHolder = new THREE.Group();
  capHolder.add(cap);
  axis.add(bodyHolder, capHolder);

  // pó da fórmula (aparece no vão quando a cápsula abre)
  const powderMat = new THREE.MeshStandardMaterial({ color: cfg.powder || '#f3ead8', roughness: 0.95 });
  const grains = 140;
  const powder = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), powderMat, grains);
  const seeds = [];
  for (let i = 0; i < grains; i++) {
    seeds.push({
      a: Math.random() * TAU,
      rr: Math.sqrt(Math.random()) * (r - 0.15),
      y: Math.random(),
      s: 0.6 + Math.random() * 0.9,
    });
  }
  axis.add(powder);

  const overlapClosed = 1.15; // quanto a tampa cobre o corpo fechada
  const bodyLen = r + 2.7;
  const capLen = r + 0.06 + 2.3;
  const m = new THREE.Object3D();
  g.userData.setOpen = (t) => {
    const gap = t * 2.9;
    bodyHolder.position.y = -bodyLen + 0;
    // fechado: tampa sobrepõe o corpo em overlapClosed; aberto: afasta "gap"
    capHolder.position.y = -overlapClosed + gap;
    capHolder.rotation.x = Math.PI; // abertura voltada para -y
    capHolder.position.y += capLen;
    // grãos de pó entre as metades, espalhando conforme abre
    for (let i = 0; i < grains; i++) {
      const sd = seeds[i];
      const spread = 1 + t * 0.25;
      // grãos no vão entre o corpo (abertura em y=0) e a tampa (abertura em gap-overlap)
      const top = Math.max(0.05, gap - overlapClosed);
      m.position.set(Math.cos(sd.a) * sd.rr * spread, -0.25 + sd.y * (top + 0.3), Math.sin(sd.a) * sd.rr * spread);
      m.scale.setScalar(t < 0.05 ? 0.0001 : sd.s * Math.min(1, t * 1.6));
      m.updateMatrix();
      powder.setMatrixAt(i, m.matrix);
    }
    powder.instanceMatrix.needsUpdate = true;
  };
  g.userData.setOpen(0);
  // deita a cápsula e inclina como no desenho original
  axis.rotation.z = Math.PI / 2 - 0.32;
  axis.position.y = r + 0.9;
  g.add(axis);
  g.userData.height = 2 * r + 1.8;
  g.userData.radius = 3.6;
  return g;
}

export function buildPackage(cfg) {
  const builders = {
    dropper: buildDropper,
    capsules: buildCapsuleBottle,
    cream: buildCreamJar,
    bottle: buildBottle,
    box: buildBox,
    capsule: buildCapsuleSingle,
    tub: buildTub,
  };
  const group = (builders[cfg.kind] || buildTub)(cfg);
  group.userData.cfg = cfg;
  return group;
}

/* ───────────────────────── cenário ───────────────────────── */

function radialTexture(inner, outer, size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const grd = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, inner);
  grd.addColorStop(1, outer);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Sombra de contato (oclusão) logo abaixo da embalagem. */
export function buildContactShadow(radius, strength = 0.55) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.9, radius * 2.9),
    new THREE.MeshBasicMaterial({
      map: radialTexture(`rgba(40,28,16,${strength})`, 'rgba(40,28,16,0)'),
      transparent: true,
      depthWrite: false,
    }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.004;
  return plane;
}

export function buildPedestal({ color = '#ece2d2', trim = '#E87363' } = {}) {
  const g = new THREE.Group();
  const top = 0;
  // perfil explícito (sem spline): topo plano, chanfro e degrau na base
  const profile = [
    [0, top],
    [5.3, top],
    [5.42, top - 0.02],
    [5.52, top - 0.07],
    [5.58, top - 0.16],
    [5.6, top - 0.28],
    [5.6, top - 1.2],
    [5.66, top - 1.3],
    [5.95, top - 1.36],
    [6.06, top - 1.42],
    [6.1, top - 1.52],
    [6.1, top - 1.6],
    [0, top - 1.6],
  ];
  const base = new THREE.Mesh(
    lathe(profile, 180),
    new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0 }),
  );
  base.receiveShadow = true;
  g.add(base);
  const trimRing = new THREE.Mesh(
    new THREE.TorusGeometry(5.66, 0.045, 10, 200),
    new THREE.MeshPhysicalMaterial({ color: trim, metalness: 0.6, roughness: 0.3 }),
  );
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = top - 0.62;
  g.add(trimRing);
  // sombra no "chão"
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(17, 17),
    new THREE.MeshBasicMaterial({
      map: radialTexture('rgba(30,20,10,0.35)', 'rgba(30,20,10,0)'),
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = top - 1.61;
  g.add(floor);
  return g;
}

/** Cápsulas bicolores flutuando em volta do expositor. */
export function buildCapsules(count = 7, colors = ['#E87363', '#f6f2ea']) {
  const g = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(0.32, 0.75, 8, 24);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const a = new THREE.Color(colors[0]);
  const b = new THREE.Color(colors[1]);
  for (let i = 0; i < pos.count; i++) {
    const c = pos.getY(i) > 0 ? a : b;
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
  for (let i = 0; i < count; i++) {
    const cap = new THREE.Mesh(geo, mat);
    // espalhadas num arco atrás do produto (de 100° a 260°, visto da câmera)
    const ang = Math.PI * (0.55 + (i / Math.max(1, count - 1)) * 0.9);
    cap.userData = {
      ang,
      radius: 7.5 + Math.random() * 2.5,
      y: 1.5 + Math.random() * 8,
      speed: 0.12 + Math.random() * 0.12,
      spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(0.8),
      bob: Math.random() * TAU,
    };
    cap.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    cap.castShadow = true;
    g.add(cap);
  }
  g.userData.tick = (t, dt) => {
    for (const cap of g.children) {
      const u = cap.userData;
      const ang = u.ang + Math.sin(t * u.speed + u.bob) * 0.35;
      cap.position.set(Math.sin(ang) * u.radius, u.y + Math.sin(t * 0.9 + u.bob) * 0.35, Math.cos(ang) * u.radius);
      cap.rotation.x += u.spin.x * dt;
      cap.rotation.y += u.spin.y * dt;
      cap.rotation.z += u.spin.z * dt;
    }
  };
  return g;
}
