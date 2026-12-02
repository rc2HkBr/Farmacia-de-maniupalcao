/**
 * Gera a identidade visual editorial da Farmácia Colatto:
 * ícones da marca.
 *
 * Uso: node scripts/generate-brand-assets.mjs
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const ICONS_DIR = path.join(ROOT, 'public/assets/icons');
const BRAND_DIR = path.join(ROOT, 'public/brand');

const PALETTE = {
  ink: '#18251D',
  botanical: '#2F5D46',
  botanicalDark: '#1E3B2C',
  sage: '#A9B9A3',
  ivory: '#F7F3EA',
  cream: '#EFE8D8',
  amber: '#C58B4A',
  terracotta: '#B56243',
  white: '#FFFDF8',
};

function logoSvg(size = 512, background = PALETTE.botanical) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="112" fill="${background}"/>
    <path d="M156 344c0-94 62-160 200-172-12 126-82 184-200 172Z" fill="${PALETTE.ivory}" opacity=".16"/>
    <path d="M164 352c54-72 118-124 190-178" stroke="${PALETTE.ivory}" stroke-width="8" stroke-linecap="round" fill="none" opacity=".9"/>
    <text x="256" y="318" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="190" fill="${PALETTE.ivory}">C</text>
    <text x="256" y="390" text-anchor="middle" font-family="Arial, sans-serif" font-size="25" letter-spacing="9" fill="${PALETTE.ivory}" opacity=".92">COLATTO</text>
  </svg>`;
}

async function renderPng(svg, outPath, size) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(outPath);
}

async function main() {
  await Promise.all([ICONS_DIR, BRAND_DIR].map((dir) => fs.mkdir(dir, { recursive: true })));
  const logo = logoSvg(512);
  await fs.writeFile(path.join(ROOT, 'public/favicon.svg'), logoSvg(64), 'utf8');
  await Promise.all([
    renderPng(logo, path.join(ICONS_DIR, 'icon-192.png'), 192),
    renderPng(logo, path.join(ICONS_DIR, 'icon-512.png'), 512),
    renderPng(logo, path.join(BRAND_DIR, 'apple-touch-icon.png'), 180),
    renderPng(logo, path.join(BRAND_DIR, 'logo-mark.png'), 512),
  ]);

  console.log(`Ícones da marca atualizados.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
