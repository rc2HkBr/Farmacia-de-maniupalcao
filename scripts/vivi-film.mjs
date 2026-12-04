/**
 * Filme institucional da Vivi Naturalis.
 *
 * Monta um teaser de 14 s a partir de ativos reais/autorizados do projeto
 * (foto da representante, embalagens da marca e identidade visual). Não simula
 * cenas de manipulação que a farmácia ainda não enviou.
 *
 * Saídas:
 *   public/assets/video/hero-vivi.mp4|webm|jpg   (4:5, hero)
 *   public/assets/video/tv-vivi.mp4|webm|jpg     (16:9, Vivi TV)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = path.resolve(process.cwd());
const OUT = path.join(ROOT, 'clients/vivinaturalis/public/assets/video');
const TMP = path.join('/tmp/opencode', 'vivi-film');
const PHOTO = path.join(ROOT, 'clients/vivinaturalis/public/assets/media/vivi-hero.jpg');
const PRODUCTS = path.join(ROOT, 'clients/vivinaturalis/public/assets/products');

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const GREEN = '#143A2C';
const GREEN_2 = '#1B4D3A';
const GREEN_3 = '#2F6B52';
const CORAL = '#E87363';
const CORAL_LIGHT = '#F0998A';
const CREAM = '#FBF8F2';
const SAND = '#EFE6D8';
const INK = '#1E3A2C';

const SERIF = 'DejaVu Serif';
const SANS = 'DejaVu Sans';

function esc(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function heart(cx, cy, scale = 1, color = CORAL) {
  return `<path transform="translate(${cx} ${cy}) scale(${scale})" d="M0 18C-18 4-34-8-34-24c0-14 10-24 23-24 8 0 14 4 19 11 5-7 11-11 19-11 13 0 23 10 23 24 0 16-16 28-34 42Z" fill="${color}"/>`;
}

async function rounded(input, w, h, r = 18) {
  const img = await sharp(input).resize(w, h, { fit: 'cover' }).png().toBuffer();
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`
  );
  return sharp(img).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
}

async function coverCrop(input, w, h, yBias = 0.22) {
  const meta = await sharp(input).metadata();
  const scale = Math.max(w / meta.width, h / meta.height);
  const rw = Math.round(meta.width * scale);
  const rh = Math.round(meta.height * scale);
  const left = Math.max(0, Math.round((rw - w) / 2));
  const top = Math.max(0, Math.min(rh - h, Math.round((rh - h) * yBias)));
  return sharp(input).resize(rw, rh).extract({ left, top, width: w, height: h }).png().toBuffer();
}

async function productCard(slug, w, h) {
  const innerW = w - 24;
  const innerH = h - 24;
  const img = await rounded(path.join(PRODUCTS, `${slug}-full.webp`), innerW, innerH, 12);
  const bg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <rect width="${w}" height="${h}" rx="20" fill="#FFFDF8"/>
      <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="20" fill="none" stroke="#E7DCCB"/>
    </svg>`
  );
  return sharp(bg).composite([{ input: img, left: 12, top: 12 }]).png().toBuffer();
}

function shadowSvg(w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <ellipse cx="${w / 2}" cy="${h - 18}" rx="${w * 0.36}" ry="22" fill="#3A2A18" opacity="0.18" filter="url(#b)"/>
    <defs><filter id="b"><feGaussianBlur stdDeviation="14"/></filter></defs>
  </svg>`;
}

/* --------------------------------------------------------------------------
   Cena 1 — representante + marca
   -------------------------------------------------------------------------- */
async function scenePhoto(w, h) {
  const portrait = h > w;

  if (portrait) {
    const photo = await sharp(await coverCrop(PHOTO, w, h, 0.22))
      .modulate({ saturation: 1.04, brightness: 0.95 })
      .png()
      .toBuffer();
    const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${GREEN}" stop-opacity="0.08"/>
          <stop offset="0.45" stop-color="${GREEN}" stop-opacity="0.1"/>
          <stop offset="0.72" stop-color="${GREEN}" stop-opacity="0.72"/>
          <stop offset="1" stop-color="${GREEN}" stop-opacity="0.98"/>
        </linearGradient>
      </defs>
      <rect width="${w}" height="${h}" fill="url(#g)"/>
      <circle cx="${w - 90}" cy="120" r="120" fill="none" stroke="${CORAL}" stroke-opacity="0.35" stroke-width="1.5"/>
      <circle cx="${w - 90}" cy="120" r="168" fill="none" stroke="${CREAM}" stroke-opacity="0.16" stroke-width="1"/>
      ${heart(72, h - 300, 0.5, CORAL)}
      <text x="70" y="${h - 228}" font-family="${SERIF}" font-style="italic" font-size="48" fill="${CREAM}">Vivi Naturalis</text>
      <text x="72" y="${h - 190}" font-family="${SANS}" font-size="14" letter-spacing="5" fill="${CORAL_LIGHT}">FARMÁCIA DE MANIPULAÇÃO</text>
      <rect x="72" y="${h - 162}" width="54" height="2" fill="${CORAL}"/>
      <text x="72" y="${h - 120}" font-family="${SANS}" font-size="20" letter-spacing="2" fill="${CREAM}" fill-opacity="0.82">Unaí-MG</text>
    </svg>`;
    return sharp(photo).composite([{ input: Buffer.from(overlay) }]).png().toBuffer();
  }

  // 16:9 — painel verde + retrato à direita
  const photoW = Math.round(w * 0.4);
  const photo = await sharp(await coverCrop(PHOTO, photoW, h, 0.22))
    .modulate({ saturation: 1.04, brightness: 0.95 })
    .png()
    .toBuffer();
  const photoOverlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${photoW}" height="${h}">
    <defs>
      <linearGradient id="gl" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${GREEN}" stop-opacity="0.96"/>
        <stop offset="0.42" stop-color="${GREEN}" stop-opacity="0.18"/>
        <stop offset="1" stop-color="${GREEN}" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.55" stop-color="${GREEN}" stop-opacity="0"/>
        <stop offset="1" stop-color="${GREEN}" stop-opacity="0.55"/>
      </linearGradient>
    </defs>
    <rect width="${photoW}" height="${h}" fill="url(#gl)"/>
    <rect width="${photoW}" height="${h}" fill="url(#gb)"/>
  </svg>`;
  const photoLayer = await sharp(photo)
    .composite([{ input: Buffer.from(photoOverlay) }])
    .png()
    .toBuffer();

  const base = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#0F281E"/>
        <stop offset="0.55" stop-color="${GREEN_2}"/>
        <stop offset="1" stop-color="${GREEN_3}"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.86" cy="0.16" r="0.5">
        <stop offset="0" stop-color="${CORAL}" stop-opacity="0.28"/>
        <stop offset="1" stop-color="${CORAL}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <rect width="${w}" height="${h}" fill="url(#glow)"/>
    <circle cx="${w - 260}" cy="120" r="360" fill="none" stroke="${CREAM}" stroke-opacity="0.1" stroke-width="1.2"/>
    <circle cx="${w - 260}" cy="120" r="470" fill="none" stroke="${CORAL}" stroke-opacity="0.18" stroke-width="1"/>
    ${heart(126, 236, 1.1)}
    <text x="126" y="316" font-family="${SANS}" font-size="19" letter-spacing="6" fill="${CORAL_LIGHT}">VIVI NATURALIS · FARMÁCIA DE MANIPULAÇÃO</text>
    <text x="122" y="478" font-family="${SERIF}" font-size="102" font-weight="700" fill="${CREAM}">Cuidado que</text>
    <text x="122" y="590" font-family="${SERIF}" font-size="102" font-style="italic" fill="${CORAL_LIGHT}">nasce da natureza.</text>
    <rect x="126" y="650" width="64" height="2" fill="${CORAL}"/>
    <text x="126" y="712" font-family="${SANS}" font-size="23" fill="${CREAM}" fill-opacity="0.78">Fórmulas personalizadas, conferência farmacêutica</text>
    <text x="126" y="748" font-family="${SANS}" font-size="23" fill="${CREAM}" fill-opacity="0.78">e atendimento próximo em Unaí-MG.</text>
    <text x="126" y="842" font-family="${SANS}" font-size="16" letter-spacing="4" fill="${CREAM}" fill-opacity="0.45">@VIVINATURALIS_UNAI</text>
  </svg>`;

  return sharp(Buffer.from(base))
    .composite([{ input: photoLayer, left: w - photoW, top: 0 }])
    .png()
    .toBuffer();
}

/* --------------------------------------------------------------------------
   Cena 2 — produtos
   -------------------------------------------------------------------------- */
async function sceneProducts(w, h) {
  const portrait = h > w;
  const cards = portrait
    ? [
        { slug: 'morosil', x: 74, y: 660, w: 280, h: 350 },
        { slug: 'cactinea', x: 400, y: 660, w: 280, h: 350 },
        { slug: 'shake-morosil', x: 726, y: 660, w: 280, h: 350 },
      ]
    : [
        { slug: 'morosil', x: 1010, y: 300, w: 270, h: 338 },
        { slug: 'cactinea', x: 1308, y: 300, w: 270, h: 338 },
        { slug: 'shake-morosil', x: 1606, y: 300, w: 270, h: 338 },
      ];

  const title = portrait
    ? `<text x="70" y="188" font-family="${SANS}" font-size="17" letter-spacing="5" fill="${CORAL}">FÓRMULAS PERSONALIZADAS</text>
       <text x="66" y="292" font-family="${SERIF}" font-size="78" font-weight="700" fill="${INK}">Feitas para</text>
       <text x="66" y="378" font-family="${SERIF}" font-size="78" font-style="italic" fill="${GREEN_3}">a sua rotina.</text>
       <text x="70" y="444" font-family="${SANS}" font-size="21" fill="${INK}" fill-opacity="0.62">Ativos selecionados, conferência farmacêutica e</text>
       <text x="70" y="476" font-family="${SANS}" font-size="21" fill="${INK}" fill-opacity="0.62">embalagens com a assinatura Vivi Naturalis.</text>`
    : `<text x="126" y="330" font-family="${SANS}" font-size="19" letter-spacing="6" fill="${CORAL}">FÓRMULAS PERSONALIZADAS</text>
       <text x="122" y="474" font-family="${SERIF}" font-size="98" font-weight="700" fill="${INK}">Feitas para</text>
       <text x="122" y="582" font-family="${SERIF}" font-size="98" font-style="italic" fill="${GREEN_3}">a sua rotina.</text>
       <text x="126" y="660" font-family="${SANS}" font-size="23" fill="${INK}" fill-opacity="0.62">Ativos selecionados, conferência farmacêutica e</text>
       <text x="126" y="696" font-family="${SANS}" font-size="23" fill="${INK}" fill-opacity="0.62">embalagens com a assinatura Vivi Naturalis.</text>
       <rect x="126" y="752" width="64" height="2" fill="${CORAL}"/>`;

  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFFDF8"/>
        <stop offset="0.6" stop-color="#F7F0E5"/>
        <stop offset="1" stop-color="${SAND}"/>
      </linearGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <circle cx="${w - 120}" cy="110" r="240" fill="${CORAL}" opacity="0.08"/>
    <circle cx="120" cy="${h - 100}" r="280" fill="${GREEN_3}" opacity="0.07"/>
    ${title}
  </svg>`;

  const composites = [];
  for (const card of cards) {
    const buffer = await productCard(card.slug, card.w, card.h);
    composites.push({ input: Buffer.from(shadowSvg(card.w + 40, card.h + 50)), left: card.x - 20, top: card.y + card.h - 20 });
    composites.push({ input: buffer, left: card.x, top: card.y });
  }

  return sharp(Buffer.from(bg)).composite(composites).png().toBuffer();
}

/* --------------------------------------------------------------------------
   Cena 3 — cuidado em cada etapa
   -------------------------------------------------------------------------- */
async function sceneQuality(w, h) {
  const portrait = h > w;
  const items = [
    ['Manipulação própria', 'Fórmulas preparadas na farmácia,', 'com registro de lote e validade.'],
    ['Conferência farmacêutica', 'Receita, dose e compatibilidade', 'revisadas antes de manipular.'],
    ['Atendimento próximo', 'A equipe acompanha o pedido', 'e responde pelo WhatsApp.'],
  ];

  const icon = (x, y, color = CORAL) => `
    <circle cx="${x}" cy="${y}" r="34" fill="none" stroke="${color}" stroke-width="1.5"/>
    <path d="M${x - 13} ${y + 1}h26M${x + 1} ${y - 13}v26" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`;

  let content = '';
  if (portrait) {
    content = `<text x="70" y="200" font-family="${SANS}" font-size="17" letter-spacing="5" fill="${CORAL_LIGHT}">CUIDADO EM CADA ETAPA</text>
      <text x="66" y="300" font-family="${SERIF}" font-size="74" font-weight="700" fill="${CREAM}">Do pedido</text>
      <text x="66" y="382" font-family="${SERIF}" font-size="74" font-style="italic" fill="${CORAL_LIGHT}">até você.</text>`;
    items.forEach((item, index) => {
      const y = 500 + index * 240;
      content += `
        ${icon(108, y + 18)}
        <text x="170" y="${y}" font-family="${SANS}" font-size="28" font-weight="700" fill="${CREAM}">${esc(item[0])}</text>
        <text x="170" y="${y + 40}" font-family="${SANS}" font-size="20" fill="${CREAM}" fill-opacity="0.62">${esc(item[1])}</text>
        <text x="170" y="${y + 70}" font-family="${SANS}" font-size="20" fill="${CREAM}" fill-opacity="0.62">${esc(item[2])}</text>
        <line x1="70" y1="${y + 140}" x2="${w - 70}" y2="${y + 140}" stroke="${CREAM}" stroke-opacity="0.12"/>`;
    });
  } else {
    content = `<text x="126" y="252" font-family="${SANS}" font-size="19" letter-spacing="6" fill="${CORAL_LIGHT}">CUIDADO EM CADA ETAPA</text>
      <text x="122" y="384" font-family="${SERIF}" font-size="92" font-weight="700" fill="${CREAM}">Do pedido até você.</text>
      <rect x="126" y="440" width="64" height="2" fill="${CORAL}"/>`;
    items.forEach((item, index) => {
      const x = 126 + index * 590;
      content += `
        ${icon(x + 34, 560)}
        <text x="${x}" y="650" font-family="${SANS}" font-size="30" font-weight="700" fill="${CREAM}">${esc(item[0])}</text>
        <text x="${x}" y="692" font-family="${SANS}" font-size="21" fill="${CREAM}" fill-opacity="0.62">${esc(item[1])}</text>
        <text x="${x}" y="724" font-family="${SANS}" font-size="21" fill="${CREAM}" fill-opacity="0.62">${esc(item[2])}</text>`;
      if (index < items.length - 1) {
        content += `<line x1="${x + 520}" y1="520" x2="${x + 520}" y2="760" stroke="${CREAM}" stroke-opacity="0.14"/>`;
      }
    });
  }

  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#102A20"/>
        <stop offset="0.55" stop-color="${GREEN_2}"/>
        <stop offset="1" stop-color="${GREEN}"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.9" cy="0.1" r="0.55">
        <stop offset="0" stop-color="${CORAL}" stop-opacity="0.22"/>
        <stop offset="1" stop-color="${CORAL}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <rect width="${w}" height="${h}" fill="url(#glow)"/>
    <circle cx="${w - 100}" cy="80" r="300" fill="none" stroke="${CREAM}" stroke-opacity="0.08" stroke-width="1.2"/>
    ${content}
  </svg>`;
  return sharp(Buffer.from(bg)).png().toBuffer();
}

/* --------------------------------------------------------------------------
   Cena 4 — assinatura
   -------------------------------------------------------------------------- */
async function sceneEnd(w, h) {
  const portrait = h > w;
  const cx = w / 2;
  const logoSize = portrait ? 88 : 112;
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#0F281E"/>
        <stop offset="0.55" stop-color="${GREEN_2}"/>
        <stop offset="1" stop-color="${GREEN_3}"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.5" cy="0.35" r="0.55">
        <stop offset="0" stop-color="${CORAL}" stop-opacity="0.32"/>
        <stop offset="1" stop-color="${CORAL}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <rect width="${w}" height="${h}" fill="url(#glow)"/>
    <circle cx="${cx}" cy="${h * 0.42}" r="${portrait ? 330 : 380}" fill="none" stroke="${CORAL}" stroke-opacity="0.22" stroke-width="1.2"/>
    ${heart(cx, portrait ? h * 0.25 : h * 0.23, portrait ? 1.5 : 1.8)}
    <text x="${cx}" y="${h * 0.42}" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="${logoSize}" fill="${CREAM}">Vivi Naturalis</text>
    <text x="${cx}" y="${h * 0.47}" text-anchor="middle" font-family="${SANS}" font-size="${portrait ? 14 : 17}" letter-spacing="8" fill="${CORAL_LIGHT}">FARMÁCIA DE MANIPULAÇÃO</text>
    <text x="${cx}" y="${h * 0.57}" text-anchor="middle" font-family="${SERIF}" font-size="${portrait ? 46 : 56}" font-weight="700" fill="${CREAM}">Cuidado que nasce da natureza.</text>
    <rect x="${cx - 130}" y="${h * 0.62}" width="260" height="58" rx="29" fill="${CORAL}"/>
    <text x="${cx}" y="${h * 0.62 + 37}" text-anchor="middle" font-family="${SANS}" font-size="${portrait ? 19 : 21}" font-weight="700" fill="#2A1511">Envie sua receita</text>
    <text x="${cx}" y="${h * 0.76}" text-anchor="middle" font-family="${SANS}" font-size="${portrait ? 17 : 19}" letter-spacing="3" fill="${CREAM}" fill-opacity="0.62">UNAÍ-MG · @VIVINATURALIS_UNAI</text>
  </svg>`;
  return sharp(Buffer.from(bg)).png().toBuffer();
}

async function buildScenes(width, height, prefix) {
  const jobs = [
    ['photo', () => scenePhoto(width, height)],
    ['products', () => sceneProducts(width, height)],
    ['quality', () => sceneQuality(width, height)],
    ['end', () => sceneEnd(width, height)],
  ];
  const paths = [];
  for (const [name, build] of jobs) {
    const buffer = await build();
    const out = path.join(TMP, `${prefix}-${name}.png`);
    await sharp(buffer).png().toFile(out);
    paths.push(out);
    console.log(`• cena ${prefix} ${name}`);
  }
  return paths;
}

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: 'inherit' });
}

function renderClips(scenes, width, height, prefix) {
  const clips = scenes.map((scene, index) => {
    const out = path.join(TMP, `${prefix}-clip-${index + 1}.mp4`);
    const zoom =
      index % 2 === 0
        ? "z='min(zoom+0.00045,1.07)'"
        : "z='if(lte(zoom,1.0),1.07,max(1.001,zoom-0.00045))'";
    run('ffmpeg', [
      '-y',
      '-loop',
      '1',
      '-i',
      scene,
      '-vf',
      `scale=${width}:${height},zoompan=${zoom}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=120:s=${width}x${height}:fps=30,format=yuv420p`,
      '-frames:v',
      '120',
      '-c:v',
      'libx264',
      '-preset',
      'medium',
      '-crf',
      '18',
      out,
    ]);
    return out;
  });

  const finalMp4 = path.join(OUT, `${prefix}-vivi.mp4`);
  run('ffmpeg', [
    '-y',
    '-i',
    clips[0],
    '-i',
    clips[1],
    '-i',
    clips[2],
    '-i',
    clips[3],
    '-filter_complex',
    "[0:v][1:v]xfade=transition=fade:duration=0.7:offset=3.3[v01];[v01][2:v]xfade=transition=fade:duration=0.7:offset=6.6[v02];[v02][3:v]xfade=transition=fade:duration=0.7:offset=9.9[v]",
    '-map',
    '[v]',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    '-an',
    finalMp4,
  ]);

  const finalWebm = path.join(OUT, `${prefix}-vivi.webm`);
  run('ffmpeg', [
    '-y',
    '-i',
    finalMp4,
    '-c:v',
    'libvpx-vp9',
    '-crf',
    '34',
    '-b:v',
    '0',
    '-row-mt',
    '1',
    '-an',
    finalWebm,
  ]);

  const poster = path.join(OUT, `${prefix}-vivi.jpg`);
  run('ffmpeg', ['-y', '-ss', '0.8', '-i', finalMp4, '-frames:v', '1', '-q:v', '2', poster]);
  console.log(`✓ ${prefix}: ${finalMp4}`);
}

const heroScenes = await buildScenes(1080, 1350, 'Hero');
renderClips(heroScenes, 1080, 1350, 'hero');

const tvScenes = await buildScenes(1920, 1080, 'TV');
renderClips(tvScenes, 1920, 1080, 'tv');

console.log('Filmes da Vivi Naturalis gerados.');
