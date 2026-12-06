// Gera as composições HyperFrames, legendas e textos de narração
// a partir de tools/script-data.mjs.
//
//   node tools/build.mjs
//
// Saída:
//   index.html                          versão principal (60 s, 9:16) para o Studio
//   composicoes/video-<60|30|15>-<16x9|9x16>/index.html
//   composicoes/capa-<16x9|9x16>/index.html
//   legendas/colatto-<seg>s.srt|.vtt   legendas pt-BR
//   narracao/<cena>.txt                texto de cada trecho de narração
import { copyFileSync, existsSync, symlinkSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { contact, versions } from './script-data.mjs';

const FORMATS = {
  '16x9': { W: 1920, H: 1080, screenH: 860 },
  // 9:16: textos dentro da faixa segura de TikTok/Reels/Shorts
  // (y 288–1248, x 120–888; abaixo de y 840 só até x 780).
  '9x16': { W: 1080, H: 1920, screenH: 820 },
};
const SITE_W = 390, SITE_H = 844;
const markers = existsSync('assets/site/markers.json') ? JSON.parse(readFileSync('assets/site/markers.json', 'utf8')) : {};
const TAIL = 0.5; // cada cena fica 0,5 s a mais por baixo da próxima (fusão)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = (n) => Math.round(n * 1000) / 1000;

const ICONS = {
  manipulacao: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h32c0 9-7 16-16 16S8 31 8 22z"/><path d="M26 22 38 8"/><path d="M18 38v4h12v-4"/></svg>',
  homeopatia: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6h12M20 6v8l-7 8v16a4 4 0 0 0 4 4h14a4 4 0 0 0 4-4V22l-7-8V6"/><circle cx="21" cy="31" r="2.5"/><circle cx="28" cy="28" r="2.5"/><circle cx="26" cy="35" r="2.5"/></svg>',
  drogaria: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="32" height="32" rx="8"/><path d="M24 16v16M16 24h16"/></svg>',
  orientacao: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H20l-8 7v-7a4 4 0 0 1-4-4z"/><path d="M17 18h14M17 24h9"/></svg>',
  whats: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.6 3.8 6 3.8 9.5S14.6 18.9 12 21.5M12 2.5C9.4 5.1 8.2 8.5 8.2 12s1.2 6.9 3.8 9.5"/></svg>',
};

function css(fmt) {
  const { W, H, screenH } = FORMATS[fmt];
  const screenW = r2((screenH * SITE_W) / SITE_H);
  const v = fmt === '9x16';
  return `
@font-face{font-family:Inter;font-weight:400;src:url(assets/fonts/inter-latin-400-normal.woff2) format('woff2')}
@font-face{font-family:Inter;font-weight:600;src:url(assets/fonts/inter-latin-600-normal.woff2) format('woff2')}
@font-face{font-family:Inter;font-weight:700;src:url(assets/fonts/inter-latin-700-normal.woff2) format('woff2')}
@font-face{font-family:Inter;font-weight:800;src:url(assets/fonts/inter-latin-800-normal.woff2) format('woff2')}
:root{--green:#00704f;--deep:#003d2c;--gold:#f6b400;--gold-soft:#fff4d1;--bg:#f3f6f4;--soft:#e6f3ee;--ink:#15201b;--muted:#5a6862;--line:#e2e8e5}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:var(--bg)}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased}
.clip{position:absolute;inset:0}
.scene{overflow:hidden}
.kicker{font-size:${v ? 30 : 28}px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--green);display:flex;align-items:center;gap:16px}
.kicker::before{content:"";width:44px;height:3px;background:var(--gold);border-radius:2px}
.title{font-weight:800;letter-spacing:-.025em;line-height:1.04;color:var(--deep)}
/* telefone */
.phone{position:absolute;width:${screenW + 32}px;height:${screenH + 32}px;border-radius:66px;background:#0f1713;padding:16px;box-shadow:0 40px 80px rgb(0 61 44 / .28),0 8px 20px rgb(0 0 0 / .18),inset 0 0 0 2px #2a3a33}
.screen{position:relative;width:${screenW}px;height:${screenH}px;border-radius:50px;overflow:hidden;background:#fff}
.sv{position:absolute;object-fit:cover;border-radius:50px;overflow:hidden}
.ring{position:absolute;border:5px solid var(--gold);border-radius:999px;box-shadow:0 0 0 8px rgb(246 180 0 / .25)}
.tag{display:inline-flex;align-items:center;gap:12px;font-size:${v ? 24 : 22}px;font-weight:600;color:var(--deep);background:#fff;border:1px solid var(--line);border-radius:999px;padding:10px 22px;box-shadow:0 4px 14px rgb(16 40 30 / .08)}
.tag::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--green)}
/* legendas */
.cap{position:absolute;display:flex;pointer-events:none;z-index:100}
.cap span{display:inline-block;font-weight:700;color:#fff;background:rgb(0 61 44 / .93);border-radius:20px;box-shadow:0 10px 30px rgb(0 0 0 / .18)}
#root .cap{inset:auto}
#root .cap--center{left:0;right:0;justify-content:center;text-align:center}
${v
    ? `#root .cap{left:120px;right:auto;width:660px;bottom:680px;justify-content:flex-start;text-align:left}.cap span{font-size:44px;line-height:1.2;padding:16px 26px;max-width:660px}`
    : `#root .cap--center{bottom:84px}.cap--center span{max-width:1500px}
#root .cap--left{left:150px;bottom:110px;width:820px;justify-content:flex-start;text-align:left}
.cap span{font-size:48px;line-height:1.22;padding:18px 32px}`}
.preview{position:absolute;top:${v ? 48 : 36}px;right:${v ? 48 : 40}px;font-size:${v ? 22 : 18}px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#7a5a00;background:var(--gold-soft);border:1px solid #f1d98a;border-radius:999px;padding:8px 18px;z-index:101}
/* abertura */
.ab-photo{position:absolute;background:url(assets/brand/colatto-fachada.webp) center/cover no-repeat}
.ab-shade{position:absolute;inset:0}
.brand-row{display:flex;align-items:center;gap:${v ? 30 : 34}px}
.logo-chip{flex:none;width:${v ? 170 : 170}px;height:${v ? 170 : 170}px;border-radius:40px;background:#fff;display:grid;place-items:center;box-shadow:0 18px 40px rgb(0 0 0 / .22)}
.logo-chip img{width:76%;height:auto}
.brand-name{color:#fff;font-weight:800;letter-spacing:-.03em;line-height:.96}
.brand-name small{display:block;font-size:.34em;font-weight:700;letter-spacing:.32em;text-transform:uppercase;color:var(--gold);margin-bottom:14px}
.city{color:#fff;font-weight:600;opacity:.92}
.credit{position:absolute;font-size:${v ? 22 : 20}px;font-weight:600;color:#fff;opacity:.8}
/* apresentação */
.cards{position:absolute;display:flex;gap:${v ? 18 : 36}px}
.card{background:#fff;border:1px solid var(--line);border-radius:32px;box-shadow:0 14px 40px rgb(16 40 30 / .08);display:flex;align-items:center}
.card .ic{flex:none;width:${v ? 84 : 96}px;height:${v ? 84 : 96}px;border-radius:28px;background:var(--soft);color:var(--green);display:grid;place-items:center}
.card .ic svg{width:56%;height:56%}
.card b{font-weight:800;color:var(--deep);letter-spacing:-.02em;line-height:1.1}
.strip{position:absolute;display:flex;align-items:center;gap:24px;background:var(--deep);color:#fff;border-radius:999px}
.strip .ic{flex:none;width:72px;height:72px;border-radius:50%;background:var(--gold);color:var(--deep);display:grid;place-items:center}
.strip .ic svg{width:58%;height:58%}
.strip b{font-weight:700;letter-spacing:-.01em}
/* encerramento */
.end{background:radial-gradient(120% 90% at 50% 0%,#0b5a41 0%,var(--deep) 60%,#002a1e 100%);color:#fff}
.end-in{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center}
.end .logo-chip{width:${v ? 140 : 170}px;height:${v ? 140 : 170}px}
.end-title{color:#fff;font-weight:800;letter-spacing:-.03em;line-height:1.05}
.url{display:inline-flex;align-items:center;gap:16px;background:var(--gold);color:var(--deep);font-weight:800;border-radius:999px}
.url svg{width:1em;height:1em}
.contacts{display:flex;flex-direction:${v ? 'column' : 'row'};gap:${v ? 16 : 48}px;align-items:${v ? 'flex-start' : 'center'}}
.contacts div{display:flex;align-items:center;gap:14px;font-weight:600;color:#e8f3ee}
.contacts svg{width:1.15em;height:1.15em;color:var(--gold)}
`;
}

function phoneLayout(fmt) {
  const { W, H, screenH } = FORMATS[fmt];
  const screenW = (screenH * SITE_W) / SITE_H;
  const pw = screenW + 32, ph = screenH + 32;
  if (fmt === '16x9') return { left: 1360 - pw / 2, top: (H - ph) / 2, screenW, screenH };
  return { left: (W - pw) / 2, top: 540, screenW, screenH };
}

function sceneHTML(fmt, s, t0, z) {
  const v = fmt === '9x16';
  const id = `s-${s.id}`;
  const dur = s.dur + (s.last ? 0 : TAIL);
  const open = `<div id="${id}" class="clip scene" data-start="${t0}" data-duration="${r2(dur)}" data-track-index="1" data-z="${z}"`;
  const anim = [];

  if (s.type === 'abertura') {
    const photo = v
      ? `<div style="position:absolute;left:100px;top:580px;width:880px;height:426px;border-radius:36px;overflow:hidden;box-shadow:0 30px 70px rgb(0 0 0 / .35)"><div class="ab-photo" id="${id}-photo" style="inset:0"></div></div>
         <div class="credit" style="left:124px;top:960px;font-size:20px;background:rgb(0 42 30 / .7);padding:6px 14px;border-radius:999px;opacity:1">Fachada da Farmácia Colatto · Rua São José</div>`
      : `<div class="ab-photo" id="${id}-photo" style="inset:0"></div>
         <div class="ab-shade" style="background:linear-gradient(90deg,rgb(0 42 30 / .94) 0%,rgb(0 42 30 / .78) 42%,rgb(0 42 30 / .1) 75%)"></div>
         <div class="credit" style="right:48px;bottom:40px">Fachada da Farmácia Colatto · Rua São José, Centro</div>`;
    const block = v
      ? `<div style="position:absolute;left:120px;top:300px;display:flex;flex-direction:column;gap:28px">
           <div class="brand-row"><div class="logo-chip" id="${id}-logo" style="width:150px;height:150px;border-radius:36px"><img src="assets/brand/logo.svg" alt=""></div>
           <div class="brand-name" id="${id}-name" style="font-size:96px"><small>Farmácia</small>Colatto</div></div>
           <div class="city" id="${id}-city" style="font-size:36px">Unaí · Minas Gerais</div>
         </div>`
      : `<div style="position:absolute;left:150px;top:300px;display:flex;flex-direction:column;gap:44px">
           <div class="brand-row"><div class="logo-chip" id="${id}-logo"><img src="assets/brand/logo.svg" alt=""></div>
           <div class="brand-name" id="${id}-name" style="font-size:118px"><small>Farmácia</small>Colatto</div></div>
           <div class="city" id="${id}-city" style="font-size:40px">Unaí · Minas Gerais</div>
         </div>`;
    anim.push(`tl.fromTo('#${id}-photo',{scale:1.02},{scale:1.1,duration:${dur},ease:'none'},${t0});`);
    anim.push(`tl.from('#${id}-logo',{opacity:0,scale:.8,duration:.7,ease:'back.out(1.6)'},${t0 + 0.2});`);
    anim.push(`tl.from('#${id}-name',{opacity:0,y:30,duration:.7,ease:'power3.out'},${t0 + 0.45});`);
    anim.push(`tl.from('#${id}-city',{opacity:0,y:20,duration:.6,ease:'power3.out'},${t0 + 0.8});`);
    return { html: `${open} style="background:var(--deep)">${photo}${block}</div>`, anim };
  }

  if (s.type === 'apresentacao') {
    const items = [['manipulacao', 'Farmácia de manipulação'], ['homeopatia', 'Homeopatia'], ['drogaria', 'Drogaria']];
    const cardStyle = v ? 'width:660px;padding:20px 26px;gap:24px' : 'width:500px;padding:34px 36px;gap:28px;flex-direction:column;align-items:flex-start';
    const cards = items.map(([k, label], i) => `<div class="card" id="${id}-c${i}" style="${cardStyle}"><div class="ic">${ICONS[k]}</div><b style="font-size:${v ? 38 : 44}px">${label}</b></div>`).join('');
    const head = v
      ? `<div style="position:absolute;left:120px;width:768px;top:300px"><div class="kicker" id="${id}-k">Colatto · Unaí-MG</div><div class="title" id="${id}-t" style="font-size:56px;margin-top:18px">Cuidado em três frentes</div></div>`
      : `<div style="position:absolute;left:150px;top:150px"><div class="kicker" id="${id}-k">Farmácia Colatto · Unaí-MG</div><div class="title" id="${id}-t" style="font-size:84px;margin-top:24px">Cuidado em três frentes</div></div>`;
    const cardsWrap = v
      ? `<div class="cards" style="left:120px;top:440px;flex-direction:column">${cards}</div>`
      : `<div class="cards" style="left:150px;top:420px">${cards}</div>`;
    const strip = v
      ? `<div class="strip" id="${id}-strip" style="left:120px;width:660px;top:874px;padding:12px 24px 12px 12px;border-radius:32px"><div class="ic" style="width:64px;height:64px">${ICONS.orientacao}</div><b style="font-size:29px;line-height:1.15">Atendimento e orientação farmacêutica</b></div>`
      : `<div class="strip" id="${id}-strip" style="left:150px;top:800px;padding:14px 40px 14px 14px"><div class="ic">${ICONS.orientacao}</div><b style="font-size:36px">Atendimento e orientação farmacêutica</b></div>`;
    anim.push(`tl.from(['#${id}-k','#${id}-t'],{opacity:0,y:24,duration:.6,stagger:.12,ease:'power3.out'},${t0 + 0.15});`);
    items.forEach((_, i) => anim.push(`tl.from('#${id}-c${i}',{opacity:0,y:40,duration:.6,ease:'power3.out'},${r2(t0 + 0.5 + i * 0.45)});`));
    anim.push(`tl.from('#${id}-strip',{opacity:0,x:-40,duration:.7,ease:'power3.out'},${t0 + 4.3});`);
    return { html: `${open} style="background:var(--bg)">${head}${cardsWrap}${strip}</div>`, anim };
  }

  if (s.type === 'phone') {
    const L = phoneLayout(fmt);
    let tc = t0;
    const vids = [];
    const extras = [];
    s.clips.forEach((c, i) => {
      const vid = `${id}-v${i}`;
      const vdur = c.dur + (i === s.clips.length - 1 ? (s.last ? 0 : TAIL) : 0.04);
      const sx = r2(L.left + 16), sy = r2(L.top + 16);
      vids.push(`<video id="${vid}" class="clip sv" src="assets/site/${c.src}" muted playsinline data-start="${r2(tc)}" data-duration="${r2(vdur)}" data-media-start="${c.from}" data-track-index="2" style="inset:auto;left:${sx}px;top:${sy}px;width:${r2(L.screenW)}px;height:${r2(L.screenH)}px;z-index:${z + 1}"></video>`);
      if (c.highlight && markers.receitaButton) {
        const m = markers.receitaButton;
        const k = L.screenW / m.vw;
        const pad = 10;
        const ring = `${id}-ring${i}`;
        extras.push(`<div id="${ring}" class="clip ring" data-start="${r2(tc + 0.7)}" data-duration="${r2(c.dur - 0.7)}" data-track-index="3" style="inset:auto;z-index:${z + 2};left:${r2(L.left + 16 + m.x * k - pad)}px;top:${r2(L.top + 16 + m.y * k - pad)}px;width:${r2(m.w * k + pad * 2)}px;height:${r2(m.h * k + pad * 2)}px"></div>`);
        anim.push(`tl.fromTo('#${ring}',{opacity:0,scale:1.25},{opacity:1,scale:1,duration:.45,ease:'back.out(2)'},${r2(tc + 0.7)});`);
        anim.push(`tl.to('#${ring}',{scale:1.06,duration:.5,yoyo:true,repeat:${Math.max(1, Math.floor((c.dur - 1.3) / 0.5) - 1)},ease:'sine.inOut'},${r2(tc + 1.15)});`);
      }
      tc += c.dur;
    });
    const phone = `<div class="phone" id="${id}-phone" style="left:${r2(L.left)}px;top:${r2(L.top)}px"><div class="screen"></div></div>`;
    const text = v
      ? `<div style="position:absolute;left:120px;width:768px;top:296px"><div class="kicker" id="${id}-k" style="font-size:26px">${esc(s.kicker)}</div><div class="title" id="${id}-t" style="font-size:44px;margin-top:12px">${esc(s.title)}</div>
         <div style="margin-top:14px"><div class="tag" id="${id}-tag" style="font-size:20px;padding:7px 18px">${esc(s.tag)}</div></div></div>`
      : `<div style="position:absolute;left:150px;top:250px;width:820px"><div class="kicker" id="${id}-k">${esc(s.kicker)}</div><div class="title" id="${id}-t" style="font-size:74px;margin-top:26px">${esc(s.title)}</div>
         <div style="margin-top:40px"><div class="tag" id="${id}-tag">${esc(s.tag)}</div></div></div>`;
    const moving = [`#${id}-phone`, ...s.clips.map((_, i) => `#${id}-v${i}`)].map((x) => `'${x}'`).join(',');
    anim.push(`tl.from([${moving}],{opacity:0,y:70,duration:.8,ease:'power3.out'},${t0 + 0.05});`);
    if (t0 > 0) anim.push(`tl.fromTo([${s.clips.map((_, i) => `'#${id}-v${i}'`).join(',')}],{opacity:0},{opacity:1,duration:${TAIL},ease:'power1.inOut',immediateRender:false},${t0});`);
    anim.push(`tl.from(['#${id}-k','#${id}-t'],{opacity:0,x:${v ? 0 : -30},y:${v ? 20 : 0},duration:.6,stagger:.12,ease:'power3.out'},${t0 + 0.2});`);
    anim.push(`tl.from('#${id}-tag',{opacity:0,y:14,duration:.5,ease:'power2.out'},${t0 + 0.7});`);
    const bg = v
      ? 'background:radial-gradient(90% 60% at 50% 55%,#ffffff 0%,var(--bg) 60%,#e3eee9 100%)'
      : 'background:radial-gradient(70% 90% at 72% 50%,#ffffff 0%,var(--bg) 55%,#e3eee9 100%)';
    return { html: `${open} style="${bg};z-index:${z}">${text}${phone}</div>\n${vids.join('\n')}\n${extras.join('\n')}`, anim };
  }

  // encerramento
  const top = v ? 300 : 150;
  const inStyle = v ? 'left:120px;right:auto;width:660px;align-items:flex-start;text-align:left;gap:30px' : 'gap:34px';
  const html = `${open} style=""><div class="end" style="position:absolute;inset:0"></div>
    <div class="end-in" style="top:${top}px;${inStyle}">
      <div class="logo-chip" id="${id}-logo"><img src="assets/brand/logo.svg" alt=""></div>
      <div class="end-title" id="${id}-t" style="font-size:${v ? 60 : 76}px;max-width:${v ? 660 : 1300}px">Conheça o site da<br>Farmácia Colatto</div>
      <div class="url" id="${id}-url" style="font-size:${v ? 36 : 44}px;padding:${v ? '16px 30px' : '18px 40px'}">${ICONS.globe}${esc(contact.siteUrl)}</div>
      <div class="contacts" id="${id}-ct" style="font-size:${v ? 28 : 32}px">
        <div>${ICONS.pin}${esc(contact.address)}</div>
        <div>${ICONS.whats}WhatsApp ${esc(contact.whatsapp)}</div>
      </div>
    </div></div>`;
  anim.push(`tl.from('#${id}-logo',{opacity:0,scale:.8,duration:.7,ease:'back.out(1.6)'},${t0 + 0.15});`);
  anim.push(`tl.from('#${id}-t',{opacity:0,y:30,duration:.7,ease:'power3.out'},${t0 + 0.4});`);
  anim.push(`tl.from('#${id}-url',{opacity:0,scale:.9,duration:.6,ease:'back.out(1.8)'},${t0 + 0.8});`);
  anim.push(`tl.from('#${id}-ct',{opacity:0,y:20,duration:.6,ease:'power3.out'},${t0 + 1.1});`);
  return { html, anim };
}

function cuesFor(version) {
  const out = [];
  let t = 0;
  for (const s of versions[version]) {
    for (const [a, b, text] of s.cues) out.push({ start: r2(t + a), end: r2(t + b), text, scene: s });
    t += s.dur;
  }
  return out;
}

function composition(version, fmt) {
  const { W, H } = FORMATS[fmt];
  const scenes = versions[version];
  const total = scenes.reduce((a, s) => a + s.dur, 0);
  let t = 0;
  const parts = [];
  const anim = [];
  scenes.forEach((s, i) => {
    const sc = { ...s, last: i === scenes.length - 1 };
    let { html, anim: a } = sceneHTML(fmt, sc, t, 10 * (i + 1));
    // z-index da cena (as cenas de telefone já trazem o seu)
    html = html.replace(/data-z="(\d+)" style="/, (m0, zz) => (html.includes(`z-index:${zz}`) ? m0 : `${m0}z-index:${zz};`));
    parts.push(html);
    anim.push(...a);
    if (i > 0) anim.push(`tl.fromTo('#s-${s.id}',{opacity:0},{opacity:1,duration:${TAIL},ease:'power1.inOut'},${t});`);
    t += s.dur;
  });

  const caps = cuesFor(version).map((c, i) => {
    const side = fmt === '16x9' && c.scene.type === 'phone' ? 'cap--left' : 'cap--center';
    anim.push(`tl.from('#cap${i} span',{opacity:0,y:12,duration:.25,ease:'power2.out'},${c.start});`);
    return `<div id="cap${i}" class="clip cap ${side}" data-start="${c.start}" data-duration="${r2(c.end - c.start)}" data-track-index="5"><span>${esc(c.text)}</span></div>`;
  });

  // Áudio: trilha + narração (se os arquivos de narração existirem)
  const audio = [];
  let hasVO = false;
  t = 0;
  for (const s of scenes) {
    const voFile = `assets/audio/vo/${version === '15' && s.id === 'receita' ? 'receita-curta' : s.id}.wav`;
    if (existsSync(voFile)) {
      hasVO = true;
      // a fala começa um pouco antes da primeira legenda e vai até o fim da cena
      const start = Math.max(0, s.cues[0][0] - 0.25);
      audio.push(`<audio id="vo-${s.id}" src="${voFile}" data-start="${r2(t + start)}" data-duration="${r2(s.dur - start + 0.2)}" data-volume="1" data-track-index="8"></audio>`);
    }
    t += s.dur;
  }
  const music = `assets/audio/trilha-${version}s.wav`;
  if (existsSync(music)) {
    audio.unshift(`<audio id="music" src="${music}" data-start="0" data-duration="${total}" data-volume="${hasVO ? 0.32 : 1}" data-track-index="9"></audio>`);
  }

  const preview = contact.preview
    ? `<div id="preview" class="clip preview" style="inset:auto;top:${fmt === '9x16' ? 48 : 36}px;right:${fmt === '9x16' ? 48 : 40}px" data-start="0" data-duration="${total}" data-track-index="6">Prévia para aprovação</div>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=${W}, height=${H}">
<title>Farmácia Colatto · ${version}s · ${fmt}</title>
<!-- Gerado por tools/build.mjs a partir de tools/script-data.mjs. Não edite à mão. -->
<script src="assets/vendor/gsap.min.js"></script>
<style>${css(fmt)}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}" data-fps="30">
${parts.join('\n')}
${caps.join('\n')}
${preview}
${audio.join('\n')}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${anim.join('\n')}
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>
`;
}

function cover(fmt) {
  const { W, H } = FORMATS[fmt];
  const v = fmt === '9x16';
  const photo = v
    ? `<div class="ab-photo" style="left:60px;top:1060px;width:960px;height:465px;border-radius:36px;box-shadow:0 30px 70px rgb(0 0 0 / .35)"></div>`
    : `<div class="ab-photo" style="inset:0;transform:scale(1.04)"></div><div class="ab-shade" style="background:linear-gradient(90deg,rgb(0 42 30 / .95) 0%,rgb(0 42 30 / .8) 45%,rgb(0 42 30 / .1) 78%)"></div>`;
  const block = v
    ? `<div style="position:absolute;left:0;right:0;top:250px;display:flex;flex-direction:column;align-items:center;gap:40px;text-align:center">
        <div class="logo-chip"><img src="assets/brand/logo.svg" alt=""></div>
        <div class="brand-name" style="font-size:112px"><small>Farmácia</small>Colatto</div>
        <div class="end-title" style="font-size:64px;color:#fff;max-width:900px">Sua farmácia de Unaí,<br>agora no celular</div>
        <div class="url" style="font-size:42px;padding:18px 38px">${ICONS.globe}${esc(contact.siteUrl)}</div></div>`
    : `<div style="position:absolute;left:150px;top:220px;display:flex;flex-direction:column;gap:40px;align-items:flex-start">
        <div class="brand-row"><div class="logo-chip"><img src="assets/brand/logo.svg" alt=""></div><div class="brand-name" style="font-size:118px"><small>Farmácia</small>Colatto</div></div>
        <div class="end-title" style="font-size:66px;color:#fff">Sua farmácia de Unaí,<br>agora no celular</div>
        <div class="url" style="font-size:40px;padding:18px 38px">${ICONS.globe}${esc(contact.siteUrl)}</div></div>`;
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=${W}, height=${H}">
<title>Capa · Farmácia Colatto · ${fmt}</title>
<script src="assets/vendor/gsap.min.js"></script>
<style>${css(fmt)}</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="1" data-width="${W}" data-height="${H}" data-fps="30">
<div id="cover" class="clip scene" data-start="0" data-duration="1" style="background:var(--deep)">${photo}${block}</div>
</div>
<script>const tl = gsap.timeline({ paused: true }); window.__timelines = window.__timelines || {}; window.__timelines["main"] = tl; tl.seek(0);</script>
</body></html>
`;
}

const ts = (s, sep) => {
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000), r = ms % 1000;
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(h)}:${p(m)}:${p(sec)}${sep}${p(r, 3)}`;
};

mkdirSync('legendas', { recursive: true });
mkdirSync('narracao', { recursive: true });
// Cada saída é um projeto HyperFrames próprio em composicoes/<nome>/ (um
// index.html por projeto, como o HyperFrames exige). Os assets ficam na raiz
// e cada pasta tem um link simbólico assets -> ../../assets.
function writeProject(name, html) {
  const dir = `composicoes/${name}`;
  mkdirSync(dir, { recursive: true });
  // scripts não passam pelo link simbólico: o gsap vai copiado em cada pasta
  writeFileSync(`${dir}/index.html`, html.replace('src="assets/vendor/gsap.min.js"', 'src="gsap.min.js"'));
  copyFileSync('assets/vendor/gsap.min.js', `${dir}/gsap.min.js`);
  // link para a pasta de assets compartilhada
  if (!existsSync(`${dir}/assets`)) symlinkSync('../../assets', `${dir}/assets`, 'dir');
}
for (const version of Object.keys(versions)) {
  for (const fmt of Object.keys(FORMATS)) {
    writeProject(`video-${version}-${fmt}`, composition(version, fmt));
  }
  const cues = cuesFor(version);
  writeFileSync(`legendas/colatto-${version}s.srt`, cues.map((c, i) => `${i + 1}\n${ts(c.start, ',')} --> ${ts(c.end, ',')}\n${c.text}\n`).join('\n'));
  writeFileSync(`legendas/colatto-${version}s.vtt`, 'WEBVTT\n\n' + cues.map((c) => `${ts(c.start, '.')} --> ${ts(c.end, '.')}\n${c.text}\n`).join('\n'));
}
for (const fmt of Object.keys(FORMATS)) writeProject(`capa-${fmt}`, cover(fmt));
for (const s of versions[60]) writeFileSync(`narracao/${s.id}.txt`, s.vo + '\n');
writeFileSync('narracao/receita-curta.txt', versions[15][0].vo + '\n');
console.log('ok: composições, capas, legendas e textos de narração gerados');
// index.html = versão principal (60 s vertical), usada pelo Studio e por `hyperframes check`.
writeFileSync('index.html', composition('60', '9x16'));
