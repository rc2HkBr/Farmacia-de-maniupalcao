import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Avatar group hover — variables.css define tokens --avatar-*', () => {
  const varsCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/variables.css'), 'utf8');
  for (const token of [
    '--avatar-lift: -4px;',
    '--avatar-dur: 320ms;',
    '--avatar-scale: 1.05;',
    '--avatar-falloff: 0.45;',
    '--avatar-ease-in: cubic-bezier(0.22, 1, 0.36, 1);',
    '--avatar-ease-out: cubic-bezier(0.34, 3.85, 0.64, 1);',
  ]) {
    assert.ok(varsCss.includes(token), `Token ausente em variables.css: ${token}`);
  }
});

test('Avatar group hover — base.css preserva .t-avatar verbatim e prefers-reduced-motion', () => {
  const baseCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/base.css'), 'utf8');
  for (const snippet of [
    '.t-avatar {',
    'translateY(var(--shift, 0px))',
    'scale(var(--scale-active, 1));',
    'transition: transform var(--avatar-dur) var(--avatar-ease-in);',
    '.t-avatar { transition: none !important; transform: none !important; }',
  ]) {
    assert.ok(baseCss.includes(snippet), `Regra ausente em base.css: ${snippet}`);
  }
});

test('Avatar group hover — swatches e comunidade expõem .t-avatar-group e .t-avatar', () => {
  const cardJs = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ProductCard.jsx'), 'utf8');
  const homeJs = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/HomePage.jsx'), 'utf8');
  const formatJs = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/format.js'), 'utf8');

  assert.match(cardJs, /product-card-swatches t-avatar-group/);
  assert.match(cardJs, /swatch-dot-btn t-avatar/);
  assert.match(homeJs, /community-avatar-stack t-avatar-group/);
  assert.match(homeJs, /community-avatar t-avatar/);

  const tfIdx = formatJs.indexOf('el.style.transitionTimingFunction = tf');
  const shiftIdx = formatJs.indexOf("el.style.setProperty('--shift'");
  assert.ok(tfIdx > 0 && shiftIdx > tfIdx, 'transitionTimingFunction deve ser escrito antes de --shift');
});
