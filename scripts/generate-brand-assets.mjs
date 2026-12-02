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

async function renderPng(symbol, outPath, size) {
  const mark = await sharp(symbol).resize(Math.round(size * 0.72)).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#F7F3EA' } })
    .composite([{ input: mark, gravity: 'centre' }]).png().toFile(outPath);
}

async function main() {
  await Promise.all([ICONS_DIR, BRAND_DIR].map((dir) => fs.mkdir(dir, { recursive: true })));
  const logo = await fs.readFile(path.join(BRAND_DIR, 'colatto-symbol.png'));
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
