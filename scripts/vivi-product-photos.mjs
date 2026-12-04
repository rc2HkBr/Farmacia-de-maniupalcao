/**
 * Fotos realistas de embalagens da Vivi Naturalis.
 *
 * Usa os renders fotográficos de embalagens neutras do projeto (garrafa, pote
 * de vidro, conta-gotas e pump) e aplica um rótulo Vivi Naturalis. Não são
 * desenhos: a base é fotografia/renders realistas; o rótulo é composto digital.
 *
 * Saídas: clients/vivinaturalis/public/assets/products/<slug>-{thumb,card,full}.webp
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createCatalog } from '../clients/vivinaturalis/seed.js';

const ROOT = path.resolve(process.cwd());
const OUT = path.join(ROOT, 'clients/vivinaturalis/public/assets/products');
const BASE = path.join(ROOT, 'clients/colatto/public/assets/products');
const GREEN = '#1B4D3A';
const GREEN_2 = '#2F6B52';
const CORAL = '#E87363';
const CREAM = '#FBF8F2';
const INK = '#1E3A2C';

fs.mkdirSync(OUT, { recursive: true });

function heart(cx, cy, scale = 1, color = CORAL) {
  return `<path transform="translate(${cx} ${cy}) scale(${scale})" d="M0 18C-18 4-34-8-34-24c0-14 10-24 23-24 8 0 14 4 19 11 5-7 11-11 19-11 13 0 23 10 23 24 0 16-16 28-34 42Z" fill="${color}"/>`;
}

function wrapName(name, maxChars) {
  const words = String(name).split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (`${current} ${word}`.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function jarLabel(product) {
  const size = product.variants?.[0]?.size || '';
  const lines = wrapName(product.name, 12);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="195" height="190">
    <defs>
      <linearGradient id="l" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#D9CDB8"/>
        <stop offset="0.12" stop-color="#F3EBDD"/>
        <stop offset="0.5" stop-color="#FFFDF8"/>
        <stop offset="0.88" stop-color="#F3EBDD"/>
        <stop offset="1" stop-color="#D9CDB8"/>
      </linearGradient>
      <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#000" stop-opacity="0.05"/>
        <stop offset="0.18" stop-color="#000" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity="0.04"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="195" height="190" rx="5" fill="url(#l)"/>
    <rect x="0" y="0" width="195" height="190" rx="5" fill="url(#shade)"/>
    <rect x="0.7" y="0.7" width="193.6" height="188.6" rx="4.4" fill="none" stroke="#1B4D3A" stroke-opacity="0.14"/>
    ${heart(97.5, 30, 0.2)}
    <text x="97.5" y="72" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="18" fill="${GREEN}">Vivi Naturalis</text>
    <text x="97.5" y="85" text-anchor="middle" font-family="DejaVu Sans" font-size="4.1" letter-spacing="1.4" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
    <line x1="67" y1="96" x2="128" y2="96" stroke="${CORAL}" stroke-width="0.9" opacity="0.8"/>
    ${lines
      .map(
        (line, i) =>
          `<text x="97.5" y="${124 + i * 17}" text-anchor="middle" font-family="DejaVu Sans" font-size="15" font-weight="700" fill="${INK}">${line}</text>`
      )
      .join('')}
    <rect x="58" y="158" width="80" height="20" rx="10" fill="${CORAL}" opacity="0.16"/>
    <text x="97.5" y="172" text-anchor="middle" font-family="DejaVu Sans" font-size="5.6" font-weight="700" letter-spacing="0.8" fill="${CORAL}">${size.toUpperCase()}</text>
  </svg>`;
}

function gelLabel(product) {
  const size = product.variants?.[0]?.size || '';
  const lines = wrapName(product.name, 24);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="374" height="198">
    <defs>
      <linearGradient id="l" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#E4D8C4"/>
        <stop offset="0.12" stop-color="#F7F0E4"/>
        <stop offset="0.5" stop-color="#FFFDF8"/>
        <stop offset="0.88" stop-color="#F7F0E4"/>
        <stop offset="1" stop-color="#E4D8C4"/>
      </linearGradient>
    </defs>
    <rect width="374" height="198" rx="6" fill="url(#l)"/>
    <rect x="1" y="1" width="372" height="196" rx="5" fill="none" stroke="#1B4D3A" stroke-opacity="0.14"/>
    ${heart(187, 30, 0.28)}
    <text x="187" y="72" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="27" fill="${GREEN}">Vivi Naturalis</text>
    <text x="187" y="88" text-anchor="middle" font-family="DejaVu Sans" font-size="6" letter-spacing="2" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
    <line x1="137" y1="102" x2="237" y2="102" stroke="${CORAL}" stroke-width="1.1" opacity="0.8"/>
    ${lines
      .map(
        (line, i) =>
          `<text x="187" y="${130 + i * 25}" text-anchor="middle" font-family="DejaVu Sans" font-size="23" font-weight="700" fill="${INK}">${line}</text>`
      )
      .join('')}
    <rect x="128" y="158" width="118" height="25" rx="12.5" fill="${CORAL}" opacity="0.16"/>
    <text x="187" y="175" text-anchor="middle" font-family="DejaVu Sans" font-size="8" font-weight="700" letter-spacing="1.1" fill="${CORAL}">${size.toUpperCase()}</text>
  </svg>`;
}

function pumpLabel(product) {
  const size = product.variants?.[0]?.size || '';
  const lines = wrapName(product.name, 10);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="152" height="300">
    <defs>
      <linearGradient id="l" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#D8CCB7"/>
        <stop offset="0.15" stop-color="#F4ECDF"/>
        <stop offset="0.5" stop-color="#FFFDF8"/>
        <stop offset="0.85" stop-color="#F4ECDF"/>
        <stop offset="1" stop-color="#D8CCB7"/>
      </linearGradient>
    </defs>
    <rect width="152" height="300" rx="5" fill="url(#l)"/>
    <rect x="1" y="1" width="150" height="298" rx="4" fill="none" stroke="#1B4D3A" stroke-opacity="0.14"/>
    ${heart(76, 26, 0.22)}
    <text x="76" y="60" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="19" fill="${GREEN}">Vivi Naturalis</text>
    <text x="76" y="74" text-anchor="middle" font-family="DejaVu Sans" font-size="4.2" letter-spacing="1.3" fill="${GREEN_2}">FARMÁCIA DE MANIPULAÇÃO</text>
    <line x1="46" y1="86" x2="106" y2="86" stroke="${CORAL}" stroke-width="1" opacity="0.8"/>
    ${lines
      .map(
        (line, i) =>
          `<text x="76" y="${118 + i * 22}" text-anchor="middle" font-family="DejaVu Sans" font-size="15" font-weight="700" fill="${INK}">${line}</text>`
      )
      .join('')}
    <rect x="36" y="228" width="80" height="24" rx="12" fill="${CORAL}" opacity="0.16"/>
    <text x="76" y="244" text-anchor="middle" font-family="DejaVu Sans" font-size="6.4" font-weight="700" letter-spacing="0.8" fill="${CORAL}">${size.toUpperCase()}</text>
  </svg>`;
}

function dropperLabel(product) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="66" height="92">
    <rect width="66" height="92" rx="4" fill="#FBF7F1" fill-opacity="0.96"/>
    <rect x="0.8" y="0.8" width="64.4" height="90.4" rx="3.5" fill="none" stroke="#1B4D3A" stroke-opacity="0.2"/>
    ${heart(33, 20, 0.18)}
    <text x="33" y="50" text-anchor="middle" font-family="DejaVu Serif" font-style="italic" font-size="19" fill="${GREEN}">V</text>
    <text x="33" y="62" text-anchor="middle" font-family="DejaVu Sans" font-size="4.6" letter-spacing="0.8" fill="${GREEN_2}">NATURALIS</text>
    <line x1="18" y1="72" x2="48" y2="72" stroke="${CORAL}" stroke-width="0.9"/>
    <text x="33" y="83" text-anchor="middle" font-family="DejaVu Sans" font-size="4.2" font-weight="700" fill="${CORAL}">${(product.variants?.[0]?.size || '').toUpperCase()}</text>
  </svg>`;
}

const BASES = {
  jar: { file: 'metabolismo-ativo-card.webp', label: jarLabel, left: 205, top: 335 },
  gel: { file: 'gel-creme-hialuronico-card.webp', label: gelLabel, left: 108, top: 352 },
  pump: { file: 'shampoo-antiqueda-card.webp', label: pumpLabel, left: 224, top: 370 },
  dropper: { file: 'serum-vitamina-c-card.webp', label: dropperLabel, left: 271, top: 300 },
};

function baseFor(product) {
  const slug = product.slug;
  if (slug === 'serum-vitamina-c' || slug === 'tonico-minoxidil') return BASES.dropper;
  if (slug === 'gel-creme-hialuronico') return BASES.gel;
  if (slug === 'shampoo-antiqueda') return BASES.pump;
  return BASES.jar;
}

async function buildProduct(product) {
  const base = baseFor(product);
  const label = Buffer.from(base.label(product));
  const image = await sharp(path.join(BASE, base.file))
    .composite([{ input: label, left: base.left, top: base.top }])
    .png()
    .toBuffer();

  await sharp(image).resize(400, 500).webp({ quality: 88 }).toFile(path.join(OUT, `${product.slug}-thumb.webp`));
  await sharp(image).resize(800, 1000).webp({ quality: 90 }).toFile(path.join(OUT, `${product.slug}-card.webp`));
  await sharp(image).resize(1200, 1500).webp({ quality: 92 }).toFile(path.join(OUT, `${product.slug}-full.webp`));
  console.log(`• ${product.name}`);
}

const catalog = createCatalog();
for (const product of catalog.products) {
  await buildProduct(product);
}
console.log('Fotos de produto da Vivi Naturalis geradas.');
