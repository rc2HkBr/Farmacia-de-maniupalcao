import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { HELP_SECTIONS, GLOSSARY } from '../src/admin/helpContent.js';

test('toda aba do admin tem um guia de ajuda', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'src/admin/AdminApp.jsx'), 'utf8');
  const block = src.slice(src.indexOf('const ADMIN_TABS = ['), src.indexOf('];', src.indexOf('const ADMIN_TABS = [')));
  const ids = [...block.matchAll(/id: '([a-z]+)'/g)].map((m) => m[1]);
  assert.ok(ids.length >= 10, 'lista de abas não encontrada');
  for (const id of ids) {
    assert.ok(HELP_SECTIONS[id], `falta o guia da aba "${id}"`);
    assert.ok(HELP_SECTIONS[id].how.length > 0, `guia "${id}" sem passos`);
  }
});

test('glossário sem termos repetidos e com definição', () => {
  const terms = GLOSSARY.map((g) => g.term.toLowerCase());
  assert.equal(new Set(terms).size, terms.length);
  for (const g of GLOSSARY) assert.ok(g.def.length > 10, g.term);
});
