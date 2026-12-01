import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Animate UI Shine — aplicado nos CTAs principais de conversão da loja', () => {
  const homeSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/HomePage.jsx'), 'utf8');
  const drawerSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CartDrawer.jsx'),
    'utf8'
  );
  const prodSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/ProductPage.jsx'),
    'utf8'
  );
  const checkoutSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/CheckoutPage.jsx'),
    'utf8'
  );

  for (const src of [homeSrc, drawerSrc, prodSrc, checkoutSrc]) {
    assert.match(src, /@animate-ui\/react\/primitives\/effects\/shine/);
    assert.match(src, /<Shine\b/);
  }
  assert.match(homeSrc, /loopDelay=\{1800\}/);
  assert.match(prodSrc, /enableOnHover\s+enableOnTap/);
  assert.match(checkoutSrc, /enableOnHover\s+enableOnTap/);
});
