import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function readProjectFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

test('Spin Product — public/spin.html reproduz OKTA/9 360° e integra catálogo clothStore', () => {
  const html = readProjectFile('public/spin.html');

  assert.match(html, /<title>Spin Product<\/title>/);
  assert.match(html, /OKTA\/9/);
  assert.match(html, /HOME &gt; SHOP &gt; COATS &amp; JACKETS/);
  assert.match(
    html,
    /https:\/\/d8j0ntlcm91z4\.cloudfront\.net\/user_38xzZboKViGWJOttwIXH07lWA1P\/hf_20261107_112151_ae5c9a8f-07da-4b83-8dd8-47c762a5dfc0\.mp4/
  );
  assert.match(html, /M438 395H562L592 362H618/);
  assert.match(html, /M1105 600H962L937 478H900/);
  assert.match(html, /Two-way zip/);
  assert.match(html, /Contour print/);
  assert.match(html, /Hand-warmer pockets/);
  assert.match(html, /\/api\/storefront\/product\?slug=/);
  assert.match(html, /clothstore_cart_v1/);
});

test('Spin Product — vercel.json, router.js e ProductPage integram /spin.html', () => {
  const vercel = JSON.parse(readProjectFile('vercel.json'));
  const spinHeaderRule = vercel.headers.find((h) => h.source === '/spin.html');
  assert.ok(spinHeaderRule, 'Esperado header rule para /spin.html em vercel.json');
  const csp = spinHeaderRule.headers.find((h) => h.key === 'Content-Security-Policy')?.value || '';
  assert.match(csp, /d8j0ntlcm91z4\.cloudfront\.net/);

  const routerSrc = readProjectFile('src/router.js');
  assert.match(routerSrc, /\/spin\.html/);

  const appSrc = readProjectFile('src/App.jsx');
  assert.match(appSrc, /pathname === '\/enviar-receita'/);
  assert.match(appSrc, /pathname === '\/catalogo' \|\| pathname === '\/moletons'/);

  const threeSrc = readProjectFile('src/components/ThreeHoodieViewer.jsx');
  assert.match(threeSrc, /MeshPhysicalMaterial/);
  assert.match(threeSrc, /RoomEnvironment/);
  assert.match(threeSrc, /OrbitControls/);
  assert.match(threeSrc, /sheen:/);
});
