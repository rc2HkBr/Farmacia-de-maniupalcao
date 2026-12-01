import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Animate UI PageTransition — usa motion/react-animate-view e @animate-ui/react/utils/motion', () => {
  const ptSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PageTransition.jsx'),
    'utf8'
  );
  assert.match(ptSrc, /from 'motion\/react-animate-view'/);
  assert.match(ptSrc, /from '@animate-ui\/react\/utils\/motion'/);
  assert.match(ptSrc, /AnimateView/);
  assert.match(ptSrc, /data-slot="page-transition"/);
  assert.match(ptSrc, /data-slot="page-transition-shared"/);
});

test('Animate UI PageTransition — App.jsx envolve as rotas com slide e aplica addTransitionType', () => {
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.jsx'), 'utf8');
  const linkSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/Link.jsx'), 'utf8');
  const routerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/router.js'), 'utf8');
  const checkoutSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/CheckoutPage.jsx'),
    'utf8'
  );
  const homeSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/HomePage.jsx'),
    'utf8'
  );
  const cartSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CartDrawer.jsx'),
    'utf8'
  );
  const cardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/ProductCard.jsx'),
    'utf8'
  );
  const prodSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/ProductPage.jsx'),
    'utf8'
  );

  assert.match(appSrc, /<PageTransition\s+pageKey=\{pathname\}>/);
  assert.match(appSrc, /addTransitionType/);
  assert.match(appSrc, /startTransition/);
  assert.match(linkSrc, /transitionTypes = \[\]/);
  assert.match(linkSrc, /data-transition-types/);
  assert.match(routerSrc, /transitionTypes/);
  assert.match(checkoutSrc, /transitionTypes=\{\['nav-back'\]\}/);
  assert.match(homeSrc, /transitionTypes:\s*\['push', 'nav-forward'\]/);
  assert.match(cartSrc, /transitionTypes:\s*\['push', 'nav-forward'\]/);
  assert.match(cardSrc, /<PageTransitionShared/);
  assert.match(prodSrc, /<PageTransitionShared\s+name=\{`cover-\$\{product\.slug\}`\}/);
});
