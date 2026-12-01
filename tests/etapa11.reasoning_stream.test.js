import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { renderReasoningStreamMarkup } from '../src/utils/format.js';

test('Reasoning stream — variables.css define tokens --reason-*', () => {
  const varsCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/variables.css'), 'utf8');
  for (const token of [
    '--reason-hold: 840ms;',
    '--reason-step: 500ms;',
    '--reason-lines: 2;',
    '--reason-fade: 28px;',
    '--reason-ease: cubic-bezier(0.22, 1, 0.36, 1);',
  ]) {
    assert.ok(varsCss.includes(token), `Token ausente em variables.css: ${token}`);
  }
});

test('Reasoning stream — base.css preserva .t-reason verbatim e prefers-reduced-motion', () => {
  const baseCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/base.css'), 'utf8');
  for (const snippet of [
    '.t-reason { position: relative; overflow: hidden; }',
    '.t-reason-viewport {',
    'mask-image: linear-gradient(',
    '.t-reason-scroll {',
    '.t-reason-scroll { transition: none !important; transform: none !important; }',
  ]) {
    assert.ok(baseCss.includes(snippet), `Regra ausente em base.css: ${snippet}`);
  }
});

test('Reasoning stream — markup gera estrutura esperada e escapa conteúdo HTML', () => {
  const html = renderReasoningStreamMarkup(['Passo <1>', 'Passo 2'], { id: 'stream-box' });
  assert.match(html, /class="t-reason reason-stream-card"/);
  assert.match(html, /class="t-reason-viewport"/);
  assert.match(html, /class="t-reason-scroll"/);
  assert.match(html, /class="t-reason-text"/);
  assert.match(html, /<p>Passo &lt;1&gt;<\/p><p>Passo 2<\/p>/);
});
