import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Animate UI Shine — mantém as ações existentes na sacola e no checkout', () => {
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

  for (const src of [drawerSrc, checkoutSrc]) {
    assert.match(src, /@animate-ui\/react\/primitives\/effects\/shine/);
    assert.match(src, /<Shine\b/);
  }
  assert.doesNotMatch(homeSrc, /<Shine\b/);
  assert.doesNotMatch(prodSrc, /<Shine\b/);
  assert.match(checkoutSrc, /enableOnHover\s+enableOnTap/);
});
