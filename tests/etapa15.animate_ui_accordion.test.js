import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Animate UI — dependências @animate-ui/react e motion instaladas', () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
  assert.ok(pkg.dependencies['@animate-ui/react'], '@animate-ui/react ausente');
  assert.ok(pkg.dependencies.motion, 'motion ausente');
});

test('Animate UI — AnimatedAccordion integra DisclosurePanel do @animate-ui/react com HeroUI Accordion', () => {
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

  assert.match(accordionComp, /@animate-ui\/react\/primitives\/react-aria\/disclosure/);
  assert.match(accordionComp, /DisclosurePanel/);
  assert.match(accordionComp, /from '@heroui\/react'/);
  assert.match(productJsx, /AnimatedAccordionPanel/);
  assert.match(homeJsx, /<AnimatedAccordion/);
});
