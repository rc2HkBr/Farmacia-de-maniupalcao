import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Animate UI ShimmeringText — usado nos estados de carregamento da loja', () => {
  const homeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/HomePage.jsx'),
    'utf8'
  );
  const catSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/CategoryPage.jsx'),
    'utf8'
  );
  const prodSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/ProductPage.jsx'),
    'utf8'
  );

  for (const src of [homeSrc, catSrc, prodSrc]) {
    assert.match(src, /@animate-ui\/react\/primitives\/texts\/shimmering/);
    assert.match(src, /<ShimmeringText/);
  }
  assert.match(homeSrc, /wave/);
});
