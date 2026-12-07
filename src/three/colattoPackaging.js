// Embalagens 3D dos produtos da Colatto (three.js, materiais físicos).
// Compartilhado entre o gerador de fotos (tools/product-renders/render.js) e o
// visualizador "Ver em 3D" da página de produto (src/components/product3dScene.js):
// mesma geometria, mesmos materiais e o mesmo rótulo desenhado em canvas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { ACCENT, PRODUCTS } from './packagingCatalog.js';

export { ACCENT, PRODUCTS };

export const GREEN = '#0b4d3a';
const GREEN_DEEP = '#003d2c';
const INK = '#16231d';

// ---------------------------------------------------------------- recursos
let logoImg = null;
let assetsPromise = null;
// Fontes do rótulo (Inter, Cormorant Garamond) e o logo. As fontes precisam
// estar declaradas na página (Google Fonts); o logo vem da pasta public do cliente.
export function loadPackagingAssets({ logoUrl = '/brand/logo.svg' } = {}) {
  if (!assetsPromise) {
    assetsPromise = Promise.all([
      document.fonts.load('700 40px Inter'),
      document.fonts.load('800 40px Inter'),
      document.fonts.load('500 40px Inter'),
      document.fonts.load('600 40px "Cormorant Garamond"'),
      document.fonts.load('700 40px "Cormorant Garamond"'),
    ])
      .catch(() => null)
      .then(
        () =>
          new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = logoUrl;
          }),
      )
      .then((img) => {
        logoImg = img;
        return true;
      })
      .catch((err) => {
        assetsPromise = null;
        throw err;
      });
  }
  return assetsPromise;
}

// Escala das texturas desenhadas em canvas (1 = qualidade das fotos).
let texScale = 1;

// ---------------------------------------------------------------- rótulos
function wrapLines(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

function fitText(ctx, text, weight, family, maxW, maxSize, maxLines) {
  for (let s = maxSize; s > 10; s -= 2) {
    ctx.font = `${weight} ${s}px ${family}`;
    const lines = wrapLines(ctx, text, maxW);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { size: s, lines };
  }
  return { size: 12, lines: [text] };
}

// Desenha o painel frontal centralizado (largura `fw`) num rótulo w x h.
// `paper`: cor do papel; `fw` em px de canvas.
function drawLabel({ w, h, fw, p, paper = '#fbfaf6', compact = false }) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const accent = ACCENT[p.cat];

  // papel com leve textura
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 5;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  const cx = w / 2;
  const x0 = cx - fw / 2;
  const pad = fw * 0.09;
  const inner = fw - pad * 2;
  const u = h / 100; // unidade vertical

  // faixas de cor no topo e na base, de ponta a ponta
  ctx.fillStyle = GREEN_DEEP;
  ctx.fillRect(0, 0, w, u * 5.5);
  ctx.fillStyle = accent;
  ctx.fillRect(0, h - u * 6.5, w, u * 6.5);
  ctx.fillStyle = GREEN_DEEP;
  ctx.fillRect(0, h - u * 6.5, w, u * 1.1);

  // marca
  let y = u * (compact ? 12 : 13);
  const logoH = u * (compact ? 11 : 12);
  const logoW = logoH * (440 / 420);
  ctx.drawImage(logoImg, cx - logoW / 2, y, logoW, logoH);
  y += logoH + u * 4.6;
  ctx.fillStyle = GREEN;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 ${u * 2.9}px Inter`;
  ctx.letterSpacing = `${u * 0.9}px`;
  ctx.fillText('FARMÁCIA', cx + u * 0.45, y);
  ctx.letterSpacing = '0px';
  y += u * 7.2;
  ctx.font = `700 ${u * 8.4}px "Cormorant Garamond"`;
  ctx.fillText('Colatto', cx, y);

  // fio de acento
  y += u * 4.4;
  ctx.fillStyle = accent;
  ctx.fillRect(cx - inner * 0.16, y, inner * 0.32, u * 0.7);

  // nome do produto
  y += u * 5.2;
  ctx.fillStyle = INK;
  const name = fitText(ctx, p.name, 800, 'Inter', inner, u * 9.2, 2);
  ctx.font = `800 ${name.size}px Inter`;
  for (const line of name.lines) {
    y += name.size * 0.98;
    ctx.fillText(line, cx, y);
  }

  // forma farmacêutica
  y += u * 6.2;
  ctx.fillStyle = '#4b5a53';
  ctx.font = `500 ${u * 4.2}px Inter`;
  ctx.fillText(p.form, cx, y);

  // tamanho em selo
  const badge = p.size;
  ctx.font = `700 ${u * 4.3}px Inter`;
  const bw = ctx.measureText(badge).width + u * 6;
  const bh = u * 7.6;
  const by = h - u * 6.5 - u * 4 - bh;
  ctx.fillStyle = GREEN;
  ctx.beginPath();
  ctx.roundRect(cx - bw / 2, by, bw, bh, bh / 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(badge, cx, by + bh * 0.68);

  ctx.fillStyle = '#5d6a64';
  ctx.font = `500 ${u * 2.7}px Inter`;
  ctx.fillText(p.rx ? 'Uso sob prescrição · Unaí-MG' : 'Fórmula manipulada · Unaí-MG', cx, by - u * 2.6);

  // laterais: texto de uso, discreto
  const side = [
    'Conservar em local seco e fresco,',
    'ao abrigo da luz.',
    'Manter fora do alcance de crianças.',
    'Usar conforme orientação',
    'farmacêutica.',
    '',
    'Lote e validade: ver embalagem.',
  ];
  ctx.fillStyle = '#7b857f';
  ctx.textAlign = 'left';
  ctx.font = `500 ${u * 2.5}px Inter`;
  const sideW = (w - fw) / 2;
  if (sideW > u * 20) {
    for (const [sx, align] of [[x0 + fw + sideW * 0.12, 'left'], [x0 - sideW * 0.12, 'right']]) {
      ctx.textAlign = align;
      let sy = h * 0.36;
      for (const l of side) {
        ctx.fillText(l, sx, sy);
        sy += u * 3.9;
      }
    }
    // código de barras na lateral direita
    ctx.fillStyle = '#2a2f2c';
    let bx = x0 + fw + sideW * 0.12;
    const barTop = h * 0.7;
    const rnd = mulberry(p.name.length * 977);
    while (bx < x0 + fw + sideW * 0.12 + u * 26) {
      const bwid = (1 + Math.floor(rnd() * 3)) * u * 0.32;
      ctx.fillRect(bx, barTop, bwid, u * 9);
      bx += bwid + (1 + Math.floor(rnd() * 2)) * u * 0.32;
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  return tex;
}

function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// estrias verticais da tampa (bump)
function ridgeTexture(count) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 8;
  const ctx = c.getContext('2d');
  const step = 1024 / count;
  for (let i = 0; i < count; i++) {
    const g = ctx.createLinearGradient(i * step, 0, (i + 1) * step, 0);
    g.addColorStop(0, '#000');
    g.addColorStop(0.5, '#fff');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(i * step, 0, step, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

// ---------------------------------------------------------------- materiais
const M = {
  pet: () =>
    new THREE.MeshPhysicalMaterial({ color: '#f4f3ef', roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.25, sheen: 0.2 }),
  matteWhite: () => new THREE.MeshPhysicalMaterial({ color: '#f2f1ec', roughness: 0.55, clearcoat: 0.15 }),
  greenCap: (ridges) =>
    new THREE.MeshPhysicalMaterial({
      color: GREEN,
      roughness: 0.42,
      clearcoat: 0.3,
      bumpMap: ridges ? ridgeTexture(ridges) : null,
      bumpScale: ridges ? 1.2 : 0,
    }),
  amber: () =>
    new THREE.MeshPhysicalMaterial({
      color: '#8a4a14',
      roughness: 0.04,
      metalness: 0,
      transmission: 0.55,
      thickness: 1.2,
      ior: 1.5,
      attenuationColor: new THREE.Color('#5c2a06'),
      attenuationDistance: 1.4,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      specularIntensity: 1,
    }),
  black: () => new THREE.MeshPhysicalMaterial({ color: '#1b1d1c', roughness: 0.38, clearcoat: 0.4, bumpMap: ridgeTexture(90), bumpScale: 0.8 }),
  rubber: (color = '#141515') => new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, sheen: 0.3 }),
  gold: () => new THREE.MeshPhysicalMaterial({ color: '#c9a65c', metalness: 1, roughness: 0.22, clearcoat: 0.5 }),
  label: (map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
  carton: (map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
};

// ---------------------------------------------------------------- formas
function lathe(points, mat, segments = 160) {
  const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// perfil com cantos arredondados: [[r,y],...] -> suaviza com arcos
function rounded(pts, radius = 0.25, steps = 6) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    const [nx, ny] = pts[i + 1];
    const d1 = Math.hypot(x - px, y - py);
    const d2 = Math.hypot(nx - x, ny - y);
    const r = Math.min(radius, d1 / 2, d2 / 2);
    const a = [x + ((px - x) / d1) * r, y + ((py - y) / d1) * r];
    const b = [x + ((nx - x) / d2) * r, y + ((ny - y) / d2) * r];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      // bezier quadrático a -> canto -> b
      const qx = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * x + t * t * b[0];
      const qy = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * y + t * t * b[1];
      out.push([qx, qy]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function labelBand(r, y0, y1, p, { arc = Math.PI * 1.5, paper, compact } = {}) {
  const h = y1 - y0;
  const wWorld = r * arc;
  const texH = Math.round(1400 * texScale);
  const texW = Math.round((texH * wWorld) / h);
  const frontWorld = Math.min(wWorld, r * 1.55); // painel frontal visível
  const map = drawLabel({ w: texW, h: texH, fw: (texW * frontWorld) / wWorld, p, paper, compact });
  const g = new THREE.CylinderGeometry(r, r, h, 200, 1, true, -arc / 2, arc);
  const m = new THREE.Mesh(g, M.label(map));
  m.position.y = y0 + h / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function capCylinder(r, y0, h, mat, bevel = 0.18) {
  return lathe(
    rounded(
      [
        [0, y0],
        [r, y0],
        [r, y0 + h],
        [0, y0 + h],
      ],
      bevel,
      8,
    ),
    mat,
  );
}

// ---------------------------------------------------------------- embalagens
function buildJar(p) {
  const g = new THREE.Group();
  const R = 3.05;
  const Hb = 8.4;
  g.add(
    lathe(
      rounded(
        [
          [0, 0],
          [R - 0.1, 0],
          [R, 0.05],
          [R, Hb - 0.9],
          [R - 0.35, Hb - 0.3],
          [2.55, Hb - 0.2],
          [2.55, Hb + 0.6],
          [0, Hb + 0.6],
        ],
        0.35,
      ),
      M.pet(),
    ),
  );
  g.add(labelBand(R + 0.012, 0.85, Hb - 1.25, p, { arc: Math.PI * 1.55 }));
  // tampa com estrias e topo levemente abaulado
  const cap = capCylinder(2.82, Hb - 0.45, 2.15, M.greenCap(120), 0.22);
  g.add(cap);
  const lip = capCylinder(2.86, Hb - 0.45, 0.22, M.greenCap(0), 0.08);
  g.add(lip);
  return g;
}

function buildDropper(p, { gold = false } = {}) {
  const g = new THREE.Group();
  const R = 1.68;
  const Hb = 5.4;
  g.add(
    lathe(
      rounded(
        [
          [0, 0],
          [R, 0],
          [R, Hb],
          [0.78, Hb + 0.95],
          [0.72, Hb + 1.7],
          [0, Hb + 1.7],
        ],
        0.45,
        10,
      ),
      M.amber(),
    ),
  );
  g.add(labelBand(R + 0.012, 0.55, Hb - 0.35, p, { arc: Math.PI * 1.5, compact: true }));
  // colar e conta-gotas
  const collar = capCylinder(0.98, Hb + 1.0, 1.45, gold ? M.gold() : M.black(), 0.1);
  g.add(collar);
  const bulb = lathe(
    rounded(
      [
        [0, Hb + 2.4],
        [0.66, Hb + 2.4],
        [0.62, Hb + 3.2],
        [0.6, Hb + 4.1],
        [0, Hb + 4.35],
      ],
      0.4,
      10,
    ),
    M.rubber(gold ? '#1a1a1a' : '#151616'),
  );
  g.add(bulb);
  return g;
}

function buildSpray(p) {
  const g = new THREE.Group();
  const R = 2.05;
  const Hb = 7.2;
  g.add(
    lathe(
      rounded(
        [
          [0, 0],
          [R, 0],
          [R, Hb],
          [0.9, Hb + 1.1],
          [0.82, Hb + 1.8],
          [0, Hb + 1.8],
        ],
        0.5,
        10,
      ),
      M.amber(),
    ),
  );
  g.add(labelBand(R + 0.012, 0.6, Hb - 0.4, p, { arc: Math.PI * 1.5 }));
  g.add(capCylinder(1.12, Hb + 1.1, 1.0, M.matteWhite(), 0.12));
  g.add(capCylinder(0.42, Hb + 2.05, 0.7, M.matteWhite(), 0.06));
  // atuador com bico
  const act = capCylinder(0.78, Hb + 2.7, 1.15, M.matteWhite(), 0.3);
  g.add(act);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 24), M.rubber('#2a2a2a'));
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, Hb + 3.35, 0.72);
  g.add(nozzle);
  return g;
}

function buildShampoo(p) {
  const g = new THREE.Group();
  const R = 2.55;
  const Hb = 13.2;
  const body = lathe(
    rounded(
      [
        [0, 0],
        [R - 0.2, 0],
        [R, 0.1],
        [R, Hb - 2.6],
        [1.9, Hb - 0.5],
        [1.35, Hb],
        [0, Hb],
      ],
      0.7,
      12,
    ),
    M.matteWhite(),
  );
  g.add(body);
  const label = labelBand(R + 0.012, 1.0, Hb - 3.3, p, { arc: Math.PI * 1.4 });
  g.add(label);
  // tampa flip
  const cap = capCylinder(1.45, Hb - 0.1, 1.9, M.greenCap(0), 0.35);
  g.add(cap);
  const hinge = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.5, 0.35, 3, 0.12), M.greenCap(0));
  hinge.position.set(0, Hb + 1.25, -1.42);
  hinge.castShadow = true;
  g.add(hinge);
  // seção oval
  g.scale.set(1.18, 1, 0.82);
  return g;
}

function buildCream(p) {
  const g = new THREE.Group();
  const R = 3.3;
  const Hb = 5.0;
  g.add(
    lathe(
      rounded(
        [
          [0, 0],
          [R - 0.3, 0],
          [R, 0.3],
          [R, Hb],
          [2.95, Hb + 0.1],
          [2.95, Hb + 0.4],
          [0, Hb + 0.4],
        ],
        0.4,
        10,
      ),
      M.pet(),
    ),
  );
  g.add(labelBand(R + 0.012, 0.45, Hb - 0.3, p, { arc: Math.PI * 1.6, compact: true }));
  const cap = capCylinder(3.38, Hb + 0.05, 1.7, M.greenCap(0), 0.42);
  g.add(cap);
  const rim = capCylinder(3.4, Hb + 0.05, 0.16, M.gold(), 0.05);
  g.add(rim);
  return g;
}

function boxFace(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

function buildBox(p) {
  const g = new THREE.Group();
  const bw = 7.4;
  const bh = 11.2;
  const bd = 4.4;
  const k = 200 * texScale; // px por cm
  const front = drawLabel({ w: bw * k, h: bh * k, fw: bw * k, p });
  const side = boxFace(bd * k, bh * k, (ctx, w, h) => {
    ctx.fillStyle = GREEN_DEEP;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = ACCENT[p.cat];
    ctx.fillRect(0, h * 0.935, w, h * 0.065);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#f4efe4';
    ctx.textAlign = 'center';
    ctx.font = `700 ${w * 0.2}px "Cormorant Garamond"`;
    ctx.fillText('Colatto', 0, -w * 0.04);
    ctx.font = `600 ${w * 0.075}px Inter`;
    ctx.fillStyle = '#cfe3d9';
    ctx.fillText(p.name.toUpperCase(), 0, w * 0.16);
    ctx.restore();
  });
  const top = boxFace(bw * k, bd * k, (ctx, w, h) => {
    ctx.fillStyle = GREEN_DEEP;
    ctx.fillRect(0, 0, w, h);
  });
  const mats = [
    M.carton(side), // +x
    M.carton(side), // -x
    M.carton(top), // +y
    M.carton(top), // -y
    M.carton(front), // +z
    M.carton(front), // -z
  ];
  const box = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, bd, 4, 0.12), mats);
  box.position.y = bh / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);

  // sachê de pé, encostado à frente-direita
  const sw = 5.2;
  const sh = 8.2;
  const sachetTex = boxFace(sw * k, sh * k, (ctx, w, h) => {
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#f6f3ec');
    grd.addColorStop(1, '#e8e3d8');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    // serrilhas de selagem
    ctx.fillStyle = '#d9d2c4';
    ctx.fillRect(0, 0, w, h * 0.07);
    ctx.fillRect(0, h * 0.93, w, h * 0.07);
    ctx.fillStyle = GREEN_DEEP;
    ctx.fillRect(0, h * 0.07, w, h * 0.05);
    ctx.fillStyle = ACCENT[p.cat];
    ctx.fillRect(0, h * 0.86, w, h * 0.07);
    const lw = w * 0.36;
    ctx.drawImage(logoImg, w / 2 - lw / 2, h * 0.2, lw, lw * (420 / 440));
    ctx.textAlign = 'center';
    ctx.fillStyle = GREEN;
    ctx.font = `700 ${w * 0.15}px "Cormorant Garamond"`;
    ctx.fillText('Colatto', w / 2, h * 0.56);
    ctx.fillStyle = INK;
    const f = fitText(ctx, p.name, 800, 'Inter', w * 0.82, w * 0.09, 2);
    ctx.font = `800 ${f.size}px Inter`;
    let y = h * 0.64;
    for (const l of f.lines) {
      ctx.fillText(l, w / 2, y);
      y += f.size * 1.05;
    }
    ctx.fillStyle = '#5d6a64';
    ctx.font = `500 ${w * 0.05}px Inter`;
    ctx.fillText('1 sachê · uso oral', w / 2, h * 0.81);
  });
  const sachet = new THREE.Mesh(
    new RoundedBoxGeometry(sw, sh, 0.28, 3, 0.1),
    [M.label(null), M.label(null), M.label(null), M.label(null), M.label(sachetTex), M.label(null)].map((m, i) => {
      if (i !== 4) m.color = new THREE.Color('#ece7dc');
      return m;
    }),
  );
  sachet.position.set(5.6, sh / 2 * Math.cos(0.12), 2.4);
  sachet.rotation.set(-0.12, -0.32, 0);
  sachet.position.y = (sh / 2) * Math.cos(0.12) + 0.14;
  sachet.castShadow = true;
  sachet.receiveShadow = true;
  g.add(sachet);
  return g;
}

const BUILD = {
  jar: buildJar,
  dropper: (p) => buildDropper(p),
  serum: (p) => buildDropper(p, { gold: true }),
  spray: buildSpray,
  shampoo: buildShampoo,
  cream: buildCream,
  box: buildBox,
};

// Monta a embalagem do produto (unidades em cm, base em y = 0), já girada como
// nas fotos. Chame loadPackagingAssets() antes. `textureScale` < 1 reduz os
// canvases dos rótulos (para celular).
export function buildPackaging(slug, { textureScale = 1 } = {}) {
  const p = PRODUCTS[slug];
  if (!p) throw new Error(`Produto desconhecido: ${slug}`);
  if (!logoImg) throw new Error('Chame loadPackagingAssets() antes de montar a embalagem.');
  texScale = textureScale;
  try {
    const product = BUILD[p.pack](p);
    product.rotation.y = p.pack === 'box' ? -0.42 : -0.18;
    product.userData.pack = p.pack;
    return product;
  } finally {
    texScale = 1;
  }
}

// Fundo creme das fotos (gradiente com brilho suave atrás do produto).
export function studioBackground() {
  const c = document.createElement('canvas');
  c.width = 600;
  c.height = 800;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 800);
  g.addColorStop(0, '#f8f6f1');
  g.addColorStop(0.62, '#f0ece4');
  g.addColorStop(1, '#e4dfd5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 600, 800);
  const r = ctx.createRadialGradient(300, 300, 40, 300, 330, 520);
  r.addColorStop(0, 'rgba(255,255,255,0.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 600, 800);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Sombra de contato macia sob o produto.
export function contactShadow(size) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(20,16,10,0.55)');
  g.addColorStop(0.45, 'rgba(20,16,10,0.22)');
  g.addColorStop(1, 'rgba(20,16,10,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.01;
  return m;
}

// Libera geometrias, materiais e texturas de um objeto montado aqui.
export function disposeObject(root) {
  root.traverse((node) => {
    node.geometry?.dispose();
    const mats = node.material ? (Array.isArray(node.material) ? node.material : [node.material]) : [];
    for (const m of mats) {
      for (const key of ['map', 'bumpMap']) m[key]?.dispose();
      m.dispose();
    }
  });
}
