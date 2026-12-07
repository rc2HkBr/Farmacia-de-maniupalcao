import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCatalog } from '../clients/colatto/seed.js';
import { PRODUCTS, hasPackaging } from '../src/three/packagingCatalog.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Ver em 3D — todo produto do catálogo da Colatto tem embalagem 3D', () => {
  const { products } = createCatalog();
  assert.ok(products.length >= 14);
  for (const p of products) assert.ok(hasPackaging(p.slug), `sem embalagem 3D: ${p.slug}`);
  assert.equal(hasPackaging('nao-existe'), false);
  const packs = new Set(Object.values(PRODUCTS).map((p) => p.pack));
  for (const pack of ['jar', 'dropper', 'serum', 'spray', 'shampoo', 'cream', 'box']) assert.ok(packs.has(pack), pack);
});

test('Ver em 3D — three.js só carrega sob demanda; foto continua padrão', () => {
  const page = read('src/pages/ProductPage.jsx');
  const viewer = read('src/components/Product3DViewer.jsx');
  for (const src of [page, viewer, read('src/three/packagingCatalog.js')]) {
    assert.doesNotMatch(src, /from ['"]three/);
    assert.doesNotMatch(src, /colattoPackaging\.js['"]/);
  }
  assert.match(viewer, /import\(['"]\.\/product3dScene\.js['"]\)/);
  assert.match(viewer, /Modelo 3D ilustrativo/);
  assert.match(viewer, /prefers-reduced-motion/);
  assert.match(page, /const \[view3d, setView3d\] = useState\(false\)/);
});

test('Ver em 3D — gerador de fotos e site usam o mesmo módulo de embalagem', () => {
  assert.match(read('tools/product-renders/render.js'), /src\/three\/colattoPackaging\.js/);
  assert.match(read('src/components/product3dScene.js'), /three\/colattoPackaging\.js/);
});
