import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { renderThinkingStatesMarkup } from '../src/utils/format.js';

test('Thinking states — variables.css define tokens --think-* em light e dark', () => {
  const varsCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/variables.css'), 'utf8');
  for (const token of [
    '--think-hold: 2000ms;',
    '--think-swap: 150ms;',
    '--think-gap: 50ms;',
    '--think-distance: 8px;',
    '--think-blur: 2px;',
    '--think-shimmer: 2000ms;',
    '--think-base: #8A9096;',
    '--think-highlight: #0A0B0C;',
    '--think-ease: ease-in-out;',
  ]) {
    assert.ok(varsCss.includes(token), `Token ausente em variables.css: ${token}`);
  }
});

test('Thinking states — base.css preserva .t-think verbatim e prefers-reduced-motion', () => {
  const baseCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/base.css'), 'utf8');
  for (const snippet of [
    '.t-think { position: relative; display: inline-block; text-align: center; }',
    '.t-think-sizer { display: block; visibility: hidden; white-space: nowrap; }',
    '@keyframes t-think-shimmer',
    '.t-think-text.is-exit',
    '.t-think-text.is-enter-start',
    '.t-think-text::before { display: none !important; }',
  ]) {
    assert.ok(baseCss.includes(snippet), `Regra ausente em base.css: ${snippet}`);
  }
});

test('Thinking states — markup usa estado mais longo no sizer e sincroniza data-text', () => {
  const states = ['Validando estoque...', 'Autorizando no Mercado Pago...', 'Ok'];
  const html = renderThinkingStatesMarkup(states, { id: 'closing-status' });
  assert.match(html, /class="t-think"/);
  assert.match(html, /class="t-think-sizer" aria-hidden="true">Autorizando no Mercado Pago\.\.\.</);
  assert.match(html, /class="t-think-text" data-text="Validando estoque\.\.\.">Validando estoque\.\.\.</);
});
