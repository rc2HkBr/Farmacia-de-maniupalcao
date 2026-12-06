// Grava a navegação real do site da Colatto em viewport de celular.
// Cada quadro é um screenshot com rolagem suave controlada (30 fps),
// depois o ffmpeg junta tudo em MP4. Não preenche nem envia formulários.
//
// Uso: node tools/record-site.mjs [baseUrl]
// (padrão: http://localhost:5241, servidor `CLIENT=colatto npx vite --port 5241`)
import puppeteer from 'puppeteer-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] || 'http://localhost:5241';
const OUT = path.resolve('assets/site');
const FPS = 30;
const W = 390, H = 844, DSF = 2;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'],
});
async function newPage() {
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: DSF, isMobile: true, hasTouch: true });
// reduced-motion: o carrossel do topo para no 1º destaque (o do botão
// "Enviar receita agora") e os vídeos ilustrativos ficam no pôster.
await page.emulateMediaFeatures([
  { name: 'prefers-color-scheme', value: 'light' },
  { name: 'prefers-reduced-motion', value: 'reduce' },
]);
// Relógio fixo em horário comercial (terça, 10h em Unaí), para o status
// do topo não mostrar "Fechado" só porque a gravação foi feita à noite.
await page.emulateTimezone('America/Sao_Paulo');
await page.evaluateOnNewDocument(() => {
  const shift = new Date('2026-12-08T10:00:00-03:00').getTime() - Date.now();
  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...a) { super(...(a.length ? a : [RealDate.now() + shift])); }
    static now() { return RealDate.now() + shift; }
  }
  globalThis.Date = FixedDate;
});
return page;
}
let page = await newPage();

async function open(route) {
  await page.goto(BASE + route, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important} *{caret-color:transparent!important}' });
  await new Promise((r) => setTimeout(r, 1200));
}

// y de um elemento pelo texto de um heading (ou seletor)
async function yOf(selectorOrText, offset = 90) {
  return page.evaluate((q, off) => {
    let el = null;
    try { el = document.querySelector(q); } catch {}
    if (!el) {
      el = [...document.querySelectorAll('h1,h2,h3,span,a')].find((n) => n.textContent.trim().startsWith(q));
    }
    if (!el) return null;
    return Math.max(0, el.getBoundingClientRect().top + window.scrollY - off);
  }, selectorOrText, offset);
}

let frameNo = 0;
let dir = '';
async function shot() {
  const file = path.join(dir, `f${String(frameNo++).padStart(5, '0')}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 92 });
}
async function hold(sec) {
  for (let i = 0; i < Math.round(sec * FPS); i++) await shot();
}
async function scrollTo(y, sec) {
  const from = await page.evaluate(() => window.scrollY);
  const n = Math.round(sec * FPS);
  for (let i = 1; i <= n; i++) {
    const t = ease(i / n);
    await page.evaluate((v) => window.scrollTo(0, v), from + (y - from) * t);
    await shot();
  }
}

async function clip(name, fn) {
  dir = path.join(OUT, `_frames-${name}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  // tenta de novo se a página recarregar no meio (ex.: HMR do Vite)
  for (let attempt = 1; ; attempt++) {
    frameNo = 0;
    // página nova por clipe (pouca memória livre derruba o renderer)
    await page.close().catch(() => {});
    page = await newPage();
    try {
      await fn();
      break;
    } catch (err) {
      if (attempt >= 4) throw err;
      console.warn(`${name}: tentativa ${attempt} falhou (${err.message}), repetindo`);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
    }
  }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'slow', path.join(OUT, `${name}.mp4`)]);
  rmSync(dir, { recursive: true, force: true });
  console.log(`${name}.mp4  ${(frameNo / FPS).toFixed(1)}s`);
}

mkdirSync(OUT, { recursive: true });

// 1) Home: topo e prateleiras (15–20 s do roteiro)
await clip('01-home', async () => {
  await open('/');
  await hold(1.6);
  const depts = await yOf('#mega-depts-title', 100);
  await scrollTo(depts ?? 900, 2.4);
  await hold(2.4);
});

// 2) Catálogo: departamento de florais e homeopatia (evita prateleiras
// de emagrecimento no vídeo institucional).
await clip('02-catalogo', async () => {
  await open('/categoria/florais-homeopatia');
  await hold(1.4);
  await scrollTo(460, 2.0);
  await hold(1.9);
});

// 3) Botão "Enviar receita" no topo da home (destacado na composição)
await clip('03-botao-receita', async () => {
  await open('/');
  // posição do botão "Enviar receita agora" (para o destaque na composição)
  const rect = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a')].find((n) => /Enviar receita agora/i.test(n.textContent) && n.getBoundingClientRect().width > 0);
    if (!a) return null;
    const r = a.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, vw: window.innerWidth, vh: window.innerHeight };
  });
  writeFileSync(path.join(OUT, 'markers.json'), JSON.stringify({ receitaButton: rect }, null, 2));
  await hold(4.1);
});

// 4) Página Enviar receita, sem preencher nada. Começa nos 4 passos e
// para em "Como funciona", antes do bloco com prazo de resposta
// (prazos ainda não confirmados com a farmácia).
await clip('04-enviar-receita', async () => {
  await open('/enviar-receita');
  await page.evaluate(() => window.scrollTo(0, 600));
  await new Promise((r) => setTimeout(r, 500));
  await hold(2.6);
  await scrollTo(900, 2.4);
  await hold(4.2);
});

// 5) Como preparamos (seção "Do seu pedido até a sua casa")
await clip('05-preparo', async () => {
  await open('/');
  const prep = await yOf('#prep-title', 80);
  await page.evaluate((v) => window.scrollTo(0, v), Math.max(0, (prep ?? 2000) - 400));
  await new Promise((r) => setTimeout(r, 600));
  await scrollTo(prep ?? 2000, 1.4);
  await hold(1.6);
  await scrollTo((prep ?? 2000) + 420, 2.2);
  await hold(1.6);
});

// 6) Nossa loja: endereço, retirada ou entrega em Unaí
await clip('06-loja', async () => {
  await open('/');
  const store = await yOf('#mega-store-title', 80);
  await page.evaluate((v) => window.scrollTo(0, v), Math.max(0, (store ?? 4000) - 360));
  await new Promise((r) => setTimeout(r, 600));
  await scrollTo(store ?? 4000, 1.6);
  await hold(4.4);
});

await browser.close();
