import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Animate UI — dependências @animate-ui/react e motion instaladas', () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
  assert.ok(pkg.dependencies['@animate-ui/react'], '@animate-ui/react ausente');
  assert.ok(pkg.dependencies.motion, 'motion ausente');
});

test('Home e produto usam o painel do mesmo Accordion do HeroUI', () => {
  const accordionComp = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AnimatedAccordion.jsx'),
    'utf8'
  );
  const productJsx = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/ProductPage.jsx'),
    'utf8'
  );
  const homeJsx = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/HomePage.jsx'),
    'utf8'
  );

  assert.match(accordionComp, /<Accordion\.Panel>/);
  assert.match(accordionComp, /from '@heroui\/react'/);
  assert.match(productJsx, /<Accordion\.Panel>/);
  assert.match(homeJsx, /<AnimatedAccordion/);
});
