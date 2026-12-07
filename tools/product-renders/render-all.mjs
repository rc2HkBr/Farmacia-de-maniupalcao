// Renderiza todos os produtos em tools/product-renders/out/<slug>.png.
// Precisa do dev server da Colatto rodando (CLIENT=colatto npx vite --port 5241).
//
//   node tools/product-renders/render-all.mjs [baseUrl] [slug ...]
//
// Depois: CLIENT=colatto node scripts/import-product-photos.mjs tools/product-renders/out
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
let puppeteer;
try {
  puppeteer = require('puppeteer-core');
} catch {
  // reaproveita o puppeteer-core instalado pelo projeto do vídeo
  puppeteer = require(path.resolve(here, '../../hyperframes-video/node_modules/puppeteer-core'));
}

const args = process.argv.slice(2);
const base = args[0]?.startsWith('http') ? args.shift() : 'http://localhost:5241';
const out = path.join(here, 'out');
mkdirSync(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=default'],
});
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('pageerror:', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
await page.setViewport({ width: 1200, height: 1600 });
await page.goto(`${base}/tools/product-renders/`, { waitUntil: 'networkidle0', timeout: 120000 });
await page.evaluate(() => window.rendererReady);
const slugs = args.length ? args : await page.evaluate(() => window.PRODUCT_SLUGS);

for (const slug of slugs) {
  const t0 = Date.now();
  const data = await page.evaluate((s) => window.renderProduct(s), slug);
  writeFileSync(path.join(out, `${slug}.png`), Buffer.from(data.split(',')[1], 'base64'));
  console.log(`${slug}.png  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
await browser.close();
