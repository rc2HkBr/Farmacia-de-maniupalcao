/**
 * Gera os assets visuais da Vivi Naturalis a partir da identidade do perfil
 * oficial (verde profundo, coral, creme e marca em caligrafia).
 *
 * As fotos de produto são artes de demonstração (não são fotos do cliente):
 * servem para a apresentação comercial até a farmácia enviar as fotos reais.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createCatalog } from '../clients/vivinaturalis/seed.js';

const ROOT = path.resolve(process.cwd());
const CLIENT = path.join(ROOT, 'clients/vivinaturalis/public');
const PRODUCTS_DIR = path.join(CLIENT, 'assets/products');
const BRAND_DIR = path.join(CLIENT, 'brand');
const BANNERS_DIR = path.join(CLIENT, 'assets/banners');
const MEDIA_DIR = path.join(CLIENT, 'assets/media');
const ICONS_DIR = path.join(CLIENT, 'assets/icons');

for (const dir of [PRODUCTS_DIR, BRAND_DIR, BANNERS_DIR, MEDIA_DIR, ICONS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

const GREEN = '#1B4D3A';
const GREEN_2 = '#2F6B52';
const CORAL = '#E87363';
const CREAM = '#FBF8F2';
const SAND = '#EFE6D8';
const INK = '#20352B';

function esc(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function heart(cx, cy, scale = 1, color = CORAL) {
  return `<path transform="translate(${cx} ${cy}) scale(${scale})" d="M0 18C-18 4-34-8-34-24c0-14 10-24 23-24 8 0 14 4 19 11 5-7 11-11 19-11 13 0 23 10 23 24 0 16-16 28-34 42Z" fill="${color}"/>`;
}

function labelSvg({ product, type }) {
  const name = esc(product.name);
  const words = product.name.split(' ');
  let titleLines = [name];
  if (name.length > 14) {
    const mid = Math.ceil(words.length / 2);
    titleLines = [esc(words.slice(0, mid).join(' ')), esc(words.slice(mid).join(' '))];
  }
  const title = titleLines
    .map(
      (line, i) =>
        `<text x="600" y="${690 + i * 58}" text-anchor="middle" font-family="DejaVu Sans" font-size="44" font-weight="700" fill="${INK}" letter-spacing="1">${line}</text>`
    )
    .join('');

  if (type === 'box') {
    return `
      <g>
        <rect x="350" y="470" width="500" height="700" rx="18" fill="url(#carton)"/>
        <rect x="350" y="470" width="500" height="120" rx="18" fill="${GREEN}"/>
        <rect x="350" y="570" width="500" height="20" fill="${GREEN_2}"/>
        ${heart(600, 535, 0.5, CREAM)}
        <text x="600" y="612" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="40" fill="${GREEN}">Vivi Naturalis</text>
        <text x="600" y="640" text-anchor="middle" font-family="DejaVu Sans" font-size="13" letter-spacing="4" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
        <line x1="450" y1="680" x2="750" y2="680" stroke="${CORAL}" stroke-width="2" opacity="0.7"/>
        ${titleLines
          .map(
            (line, i) =>
              `<text x="600" y="${752 + i * 46}" text-anchor="middle" font-family="DejaVu Sans" font-size="36" font-weight="700" fill="${INK}">${line}</text>`
          )
          .join('')}
        <text x="600" y="872" text-anchor="middle" font-family="DejaVu Sans" font-size="17" letter-spacing="1" fill="${GREEN_2}">${esc((product.short_description || '').slice(0, 46))}</text>
        <rect x="470" y="926" width="260" height="50" rx="25" fill="${CORAL}" opacity="0.14"/>
        <text x="600" y="958" text-anchor="middle" font-family="DejaVu Sans" font-size="16" font-weight="700" letter-spacing="2" fill="${CORAL}">${esc((product.variants?.[0]?.size || '').toUpperCase())}</text>
        <rect x="350" y="1060" width="500" height="16" rx="8" fill="#000" opacity="0.06"/>
      </g>`;
  }

  if (type === 'dropper') {
    return `
      <g>
        <rect x="500" y="420" width="200" height="150" rx="18" fill="url(#cap)"/>
        <rect x="540" y="560" width="120" height="70" fill="#3A2A17"/>
        <rect x="470" y="620" width="260" height="520" rx="70" fill="url(#amber)"/>
        <rect x="470" y="620" width="260" height="520" rx="70" fill="url(#glassLight)" opacity="0.5"/>
        <rect x="430" y="740" width="340" height="300" rx="14" fill="${CREAM}" opacity="0.96"/>
        ${heart(600, 790, 0.45)}
        <text x="600" y="870" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="34" fill="${GREEN}">Vivi Naturalis</text>
        <text x="600" y="900" text-anchor="middle" font-family="DejaVu Sans" font-size="12" letter-spacing="4" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
        ${titleLines
          .map(
            (line, i) =>
              `<text x="600" y="${955 + i * 38}" text-anchor="middle" font-family="DejaVu Sans" font-size="28" font-weight="700" fill="${INK}">${line}</text>`
          )
          .join('')}
        <rect x="510" y="1050" width="180" height="26" rx="13" fill="${CORAL}" opacity="0.16"/>
      </g>`;
  }

  if (type === 'pouch') {
    return `
      <g>
        <path d="M400 450h400l40 760H360Z" fill="url(#pouch)"/>
        <path d="M400 450h400l10 190H390Z" fill="${GREEN}"/>
        <path d="M390 640h420" stroke="${CORAL}" stroke-width="10"/>
        ${heart(600, 540, 0.5, CREAM)}
        <text x="600" y="730" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="34" fill="${GREEN}">Vivi Naturalis</text>
        <text x="600" y="764" text-anchor="middle" font-family="DejaVu Sans" font-size="15" letter-spacing="6" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
        ${titleLines
          .map(
            (line, i) =>
              `<text x="600" y="${860 + i * 52}" text-anchor="middle" font-family="DejaVu Sans" font-size="44" font-weight="700" fill="${CREAM}">${line}</text>`
          )
          .join('')}
        <rect x="440" y="1000" width="320" height="48" rx="24" fill="${CORAL}"/>
        <text x="600" y="1032" text-anchor="middle" font-family="DejaVu Sans" font-size="18" font-weight="700" letter-spacing="2" fill="#2A1511">${esc(product.variants?.[0]?.size || '')}</text>
      </g>`;
  }

  // jar
  return `
    <g>
      <rect x="420" y="390" width="360" height="130" rx="26" fill="url(#lidVivi)"/>
      <g opacity="0.25">${Array.from({ length: 16 })
        .map((_, i) => `<rect x="${432 + i * 22}" y="404" width="8" height="102" rx="3" fill="#0B1F16"/>`)
        .join('')}</g>
      <rect x="390" y="480" width="420" height="700" rx="58" fill="url(#jarVivi)"/>
      <rect x="432" y="560" width="336" height="520" rx="16" fill="${CREAM}"/>
      <rect x="432" y="560" width="336" height="520" rx="16" fill="url(#labelShade)" opacity="0.5"/>
      ${heart(600, 640, 0.5)}
      <text x="600" y="770" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="34" fill="${GREEN}">Vivi Naturalis</text>
      <text x="600" y="804" text-anchor="middle" font-family="DejaVu Sans" font-size="15" letter-spacing="5" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
      <line x1="500" y1="850" x2="700" y2="850" stroke="${CORAL}" stroke-width="2" opacity="0.6"/>
      ${titleLines
        .map(
          (line, i) =>
            `<text x="600" y="${920 + i * 54}" text-anchor="middle" font-family="DejaVu Sans" font-size="42" font-weight="700" fill="${INK}">${line}</text>`
        )
        .join('')}
      <rect x="470" y="1035" width="260" height="40" rx="20" fill="${CORAL}" opacity="0.14"/>
      <text x="600" y="1062" text-anchor="middle" font-family="DejaVu Sans" font-size="17" font-weight="700" letter-spacing="2" fill="${CORAL}">${esc(product.variants?.[0]?.size || '')}</text>
    </g>`;
}

function productSvg(product) {
  const form = String(product.pharmaceutical_form || '').toLowerCase();
  let type = 'jar';
  if (form.includes('pó para preparo') || form.includes('pó')) type = 'pouch';
  if (form.includes('sérum') || form.includes('solução') || form.includes('gotas')) type = 'dropper';
  if (form.includes('cápsula') || form.includes('cápsulas')) type = 'jar';
  if (product.product_kind === 'suplemento' && product.name.toLowerCase().includes('shake')) type = 'pouch';
  if (product.name.toLowerCase().includes('colágeno')) type = 'jar';
  if (product.name.toLowerCase().includes('cactinea')) type = 'box';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#F6EFE4"/>
        <stop offset="0.55" stop-color="#EFE4D3"/>
        <stop offset="1" stop-color="#E7D8C3"/>
      </linearGradient>
      <radialGradient id="glow" cx="0.5" cy="0.4" r="0.6">
        <stop offset="0" stop-color="#FFFDF8" stop-opacity="0.9"/>
        <stop offset="1" stop-color="#FFFDF8" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="jarVivi" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#143A2C"/>
        <stop offset="0.18" stop-color="#2F6B52"/>
        <stop offset="0.46" stop-color="#4C8A6C"/>
        <stop offset="0.62" stop-color="#2F6B52"/>
        <stop offset="1" stop-color="#133528"/>
      </linearGradient>
      <linearGradient id="lidVivi" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3B6A52"/>
        <stop offset="0.6" stop-color="#214A37"/>
        <stop offset="1" stop-color="#123023"/>
      </linearGradient>
      <linearGradient id="carton" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#FFFDF8"/>
        <stop offset="0.55" stop-color="#F7EFE2"/>
        <stop offset="1" stop-color="#E6D5BE"/>
      </linearGradient>
      <linearGradient id="pouch" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#204A37"/>
        <stop offset="0.5" stop-color="#3C7659"/>
        <stop offset="1" stop-color="#183D2C"/>
      </linearGradient>
      <linearGradient id="amber" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#3A2410"/>
        <stop offset="0.2" stop-color="#8B5525"/>
        <stop offset="0.5" stop-color="#D79A52"/>
        <stop offset="0.7" stop-color="#A96A2F"/>
        <stop offset="1" stop-color="#3A2410"/>
      </linearGradient>
      <linearGradient id="cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3C6B53"/>
        <stop offset="1" stop-color="#16362A"/>
      </linearGradient>
      <linearGradient id="glassLight" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0.15" stop-color="#fff" stop-opacity="0.5"/>
        <stop offset="0.3" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="labelShade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#7A5A3A" stop-opacity="0.16"/>
        <stop offset="0.25" stop-color="#7A5A3A" stop-opacity="0"/>
        <stop offset="0.78" stop-color="#7A5A3A" stop-opacity="0"/>
        <stop offset="1" stop-color="#7A5A3A" stop-opacity="0.18"/>
      </linearGradient>
      <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="26"/>
      </filter>
    </defs>
    <rect width="1200" height="1500" fill="url(#bg)"/>
    <rect width="1200" height="1500" fill="url(#glow)"/>
    <ellipse cx="600" cy="1235" rx="430" ry="70" fill="#3A2A18" opacity="0.22" filter="url(#soft)"/>
    <ellipse cx="600" cy="1220" rx="340" ry="36" fill="#3A2A18" opacity="0.18" filter="url(#soft)"/>
    ${labelSvg({ product, type })}
    <text x="600" y="1380" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="34" fill="${GREEN}" opacity="0.75">Vivi Naturalis</text>
    <text x="600" y="1412" text-anchor="middle" font-family="DejaVu Sans" font-size="13" letter-spacing="5" fill="${GREEN_2}" opacity="0.7">FARMÁCIA DE MANIPULAÇÃO · UNAÍ-MG</text>
  </svg>`;
}

async function buildProducts() {
  const catalog = createCatalog();
  for (const product of catalog.products) {
    const svg = Buffer.from(productSvg(product));
    const base = path.join(PRODUCTS_DIR, product.slug);
    await sharp(svg).resize(400, 500).webp({ quality: 86 }).toFile(`${base}-thumb.webp`);
    await sharp(svg).resize(800, 1000).webp({ quality: 88 }).toFile(`${base}-card.webp`);
    await sharp(svg).resize(1200, 1500).webp({ quality: 90 }).toFile(`${base}-full.webp`);
    process.stdout.write(`• ${product.slug}\n`);
  }
}

const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="240" viewBox="0 0 720 240">
  <rect width="720" height="240" fill="${CREAM}"/>
  ${heart(590, 100, 0.9)}
  <text x="60" y="128" font-family="DejaVu Serif" font-style="italic" font-size="92" fill="${GREEN}">Vivi Naturalis</text>
  <text x="64" y="176" font-family="DejaVu Sans" font-size="17" letter-spacing="10" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
</svg>`;

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="16" fill="${GREEN}"/>
  ${heart(32, 33, 0.42, CORAL)}
  <text x="32" y="47" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="24" fill="${CREAM}">V</text>
</svg>`;

async function buildBrand() {
  fs.writeFileSync(path.join(CLIENT, '..', 'public', 'favicon.svg'), faviconSvg);
  fs.writeFileSync(path.join(BRAND_DIR, 'logo.svg'), logoSvg);

  const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#122E23"/>
        <stop offset="0.6" stop-color="${GREEN}"/>
        <stop offset="1" stop-color="#2F6B52"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#g)"/>
    <g opacity="0.16">
      <circle cx="1010" cy="90" r="260" fill="none" stroke="${CORAL}" stroke-width="1.5"/>
      <circle cx="1010" cy="90" r="200" fill="none" stroke="${CREAM}" stroke-width="1"/>
      <circle cx="1010" cy="90" r="340" fill="none" stroke="${CREAM}" stroke-width="0.8"/>
    </g>
    ${heart(106, 520, 1.1)}
    <text x="80" y="240" font-family="DejaVu Serif" font-style="italic" font-size="96" fill="${CREAM}">Vivi Naturalis</text>
    <text x="84" y="292" font-family="DejaVu Sans" font-size="19" letter-spacing="10" fill="#D8E8DF">FARMÁCIA DE MANIPULAÇÃO · UNAÍ-MG</text>
    <text x="84" y="400" font-family="DejaVu Sans" font-size="42" font-weight="700" fill="${CREAM}">Cuidado que nasce da natureza.</text>
    <text x="84" y="446" font-family="DejaVu Sans" font-size="22" fill="#CFE1D7">Fórmulas personalizadas com atendimento farmacêutico.</text>
    <rect x="84" y="510" width="290" height="54" rx="27" fill="${CORAL}"/>
    <text x="229" y="545" text-anchor="middle" font-family="DejaVu Sans" font-size="18" font-weight="700" fill="#2A1511">vivinaturalis.com.br</text>
  </svg>`;

  await sharp(Buffer.from(og)).jpeg({ quality: 90 }).toFile(path.join(BRAND_DIR, 'og-image.jpg'));
  await sharp(Buffer.from(logoSvg)).resize(180, 60).png().toFile(path.join(BRAND_DIR, 'logo.png'));

  const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
    <rect width="180" height="180" rx="42" fill="${GREEN}"/>
    ${heart(90, 78, 0.9)}
    <text x="90" y="140" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="56" fill="${CREAM}">V</text>
    <text x="90" y="162" text-anchor="middle" font-family="DejaVu Sans" font-size="8" letter-spacing="3" fill="#CFE1D7">VIVI NATURALIS</text>
  </svg>`;
  await sharp(Buffer.from(icon)).png().toFile(path.join(BRAND_DIR, 'apple-touch-icon.png'));
  const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <rect width="256" height="256" rx="64" fill="${GREEN}"/>
    ${heart(128, 112, 1.3)}
    <text x="128" y="204" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="82" fill="${CREAM}">V</text>
  </svg>`;
  await sharp(Buffer.from(mark)).png().toFile(path.join(BRAND_DIR, 'logo-mark.png'));
  fs.writeFileSync(path.join(ICONS_DIR, 'icon-192.png'), await sharp(Buffer.from(icon)).resize(192, 192).png().toBuffer());
  fs.writeFileSync(path.join(ICONS_DIR, 'icon-512.png'), await sharp(Buffer.from(icon)).resize(512, 512).png().toBuffer());
}

async function buildBanners() {
  const hero = path.join(MEDIA_DIR, 'vivi-hero.jpg');
  if (!fs.existsSync(hero)) return;
  const desktop = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${GREEN}"/><stop offset="1" stop-color="#2F6B52"/></linearGradient></defs>
    <rect width="1920" height="1080" fill="url(#g)"/>
    ${heart(300, 520, 3.2, CORAL)}
    <text x="150" y="330" font-family="DejaVu Serif" font-style="italic" font-size="150" fill="${CREAM}">Vivi Naturalis</text>
    <text x="156" y="400" font-family="DejaVu Sans" font-size="24" letter-spacing="12" fill="#D8E8DF">FARMÁCIA DE MANIPULAÇÃO · UNAÍ-MG</text>
  </svg>`;
  const mobile = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
    <rect width="1080" height="1350" fill="${GREEN}"/>
    ${heart(540, 560, 6, CORAL)}
  </svg>`;
  await sharp(Buffer.from(desktop)).resize(1920, 1080).webp({ quality: 88 }).toFile(path.join(BANNERS_DIR, 'hero-desktop.webp'));
  await sharp(Buffer.from(mobile)).resize(1080, 1350).webp({ quality: 88 }).toFile(path.join(BANNERS_DIR, 'hero-mobile.webp'));
}

// As fotos de produto são geradas por scripts/vivi-product-photos.mjs.
// await buildProducts();
await buildBrand();
await buildBanners();
console.log('Assets Vivi Naturalis gerados.');
