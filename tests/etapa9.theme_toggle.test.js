import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { getCurrentTheme, applyTheme, toggleTheme, renderThemeToggleMarkup } from '../src/utils/theme.js';

test('Tema claro/escuro — variables.css define tokens do Toggle e paleta html[data-theme="dark"]', () => {
  const varsCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/variables.css'), 'utf8');
  for (const token of [
    '--toggle-dur: 350ms;',
    '--toggle-travel: 14.66px;',
    '--toggle-ov1: 1px;',
    '--toggle-ov2: 0px;',
    '--toggle-track: 0ms;',
    '--toggle-ease: cubic-bezier(0.34, 1.35, 0.64, 1);',
    'html[data-theme="dark"]',
  ]) {
    assert.ok(varsCss.includes(token), `Token ausente em variables.css: ${token}`);
  }
});

test('Tema claro/escuro — base.css preserva .t-toggle verbatim e prefers-reduced-motion', () => {
  const baseCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/base.css'), 'utf8');
  for (const snippet of [
    '.t-toggle { transition: background var(--toggle-track) var(--toggle-ease); }',
    '.t-toggle-thumb { translate: 0 0; will-change: translate; }',
    '.t-toggle[data-on="true"] .t-toggle-thumb { translate: var(--toggle-travel) 0; }',
    '@keyframes t-toggle-on',
    '@keyframes t-toggle-off',
    '.t-toggle-thumb { animation: none !important; }',
  ]) {
    assert.ok(baseCss.includes(snippet), `Regra CSS ausente em base.css: ${snippet}`);
  }
});

test('Tema claro/escuro — utilitário gera markup com role="switch" sem .is-init no mount', () => {
  const markup = renderThemeToggleMarkup({ id: 'test-toggle' });
  assert.match(markup, /role="switch"/);
  assert.match(markup, /class="t-toggle theme-toggle-track"/);
  assert.doesNotMatch(markup, /\bis-init\b/);
  assert.match(markup, /data-on="(true|false)"/);

  assert.equal(typeof applyTheme, 'function');
  assert.equal(typeof toggleTheme, 'function');
  assert.ok(['light', 'dark'].includes(getCurrentTheme()));
});
