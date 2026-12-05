/**
 * Modelos 3D das embalagens da Vivi Naturalis (Three.js), gerados por código:
 *  - `tub`: pote de boca larga com tampa de rosca (suplementos em pó, 300–400 g)
 *  - `dropper`: frasco de vidro conta-gotas 30 ml (séruns)
 * Os rótulos são desenhados em canvas a partir da config do produto
 * (brand.copy.showcase3d), então cada produto ganha o próprio rótulo.
 */
import * as THREE from 'three';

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
  tex.anisotropy = 8;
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
  tex.anisotropy = 8;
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
  return new THREE.MeshPhysicalMaterial({
    map,
    roughness: 0.48,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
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
    new THREE.CylinderGeometry(4.018, 4.018, labelH, 120, 1, true, Math.PI - 1.15, 2.3),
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

  // lacre (selo de garantia) entre tampa e pote
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(4.17, 4.17, 0.34, 160, 1, true, -0.25, 0.5),
    new THREE.MeshPhysicalMaterial({ color: cfg.label?.accent || '#E87363', roughness: 0.35, clearcoat: 0.6 }),
  );
  seal.position.y = capBottom + 0.05;
  g.add(seal);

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

  // líquido
  if (cfg.liquid) {
    const level = cfg.liquidLevel ?? 4.35;
    const liq = new THREE.Mesh(
      lathe(smoothProfile([[0, 0.14], [1.45, 0.14], [1.62, 0.3], [1.64, 0.6], [1.64, level], [0, level]])),
      new THREE.MeshPhysicalMaterial({
        color: cfg.liquid,
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        emissive: new THREE.Color(cfg.liquid).multiplyScalar(0.12),
      }),
    );
    g.add(liq);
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

export function buildPackage(cfg) {
  const group = cfg.kind === 'dropper' ? buildDropper(cfg) : buildTub(cfg);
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
    const ang = (i / count) * TAU + Math.random() * 0.4;
    cap.userData = {
      ang,
      radius: 7.2 + Math.random() * 1.6,
      y: 2 + Math.random() * 8,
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
      const ang = u.ang + t * u.speed;
      cap.position.set(Math.sin(ang) * u.radius, u.y + Math.sin(t * 0.9 + u.bob) * 0.35, Math.cos(ang) * u.radius);
      cap.rotation.x += u.spin.x * dt;
      cap.rotation.y += u.spin.y * dt;
      cap.rotation.z += u.spin.z * dt;
    }
  };
  return g;
}
