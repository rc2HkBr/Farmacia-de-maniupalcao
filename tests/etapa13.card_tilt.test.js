import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('3D tilt — variables.css define tokens --tilt-*', () => {
  const varsCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/variables.css'), 'utf8');
  for (const token of [
    '--tilt-perspective: 1000px;',
    '--tilt-return: 1000ms;',
    '--tilt-return-ease: cubic-bezier(0.22, 1, 0.36, 1);',
    '--tilt-follow: 400ms;',
    '--tilt-follow-ease: cubic-bezier(0.22, 1, 0.36, 1);',
    '--tilt-glare-opacity: 0.32;',
    '--tilt-glare-fade: 300ms;',
    '--tilt-glare-ease: cubic-bezier(0.22, 1, 0.36, 1);',
  ]) {
    assert.ok(varsCss.includes(token), `Token ausente em variables.css: ${token}`);
  }
});

test('3D tilt — base.css preserva .t-tilt verbatim e prefers-reduced-motion', () => {
  const baseCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/base.css'), 'utf8');
  for (const snippet of [
    '.t-tilt { touch-action: none; }',
    '.t-tilt-card {',
    '.t-tilt-card.is-tilting {',
    '.t-tilt-glare {',
    '.t-tilt.is-hover .t-tilt-glare { opacity: var(--tilt-glare-opacity); }',
    '.t-tilt-card { transform: none !important; transition: none !important; }',
  ]) {
    assert.ok(baseCss.includes(snippet), `Regra ausente em base.css: ${snippet}`);
  }
});

test('3D tilt — checkout exibe cartão interativo Mercado Pago / Mercado Livre com glare', () => {
  const checkoutJs = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/CheckoutPage.jsx'), 'utf8');
  const formatJs = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/format.js'), 'utf8');
  assert.match(checkoutJs, /t-tilt mp-tilt-wrap/);
  assert.match(checkoutJs, /t-tilt-card mp-credit-card/);
  assert.match(checkoutJs, /t-tilt-glare/);
  assert.match(checkoutJs, /Mercado Pago • Mercado Livre/);
  assert.match(checkoutJs, /initCardTilt\(/);
  assert.match(formatJs, /export function initCardTilt\(/);
});
