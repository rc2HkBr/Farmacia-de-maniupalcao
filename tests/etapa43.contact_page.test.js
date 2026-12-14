import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const read = (p) => fs.readFileSync(path.resolve(process.cwd(), p), 'utf8');

test('rota /contato está registrada no app e no sitemap', () => {
  assert.match(read('src/App.jsx'), /pathname === '\/contato'/);
  assert.match(read('src/App.jsx'), /ContactPage/);
  assert.match(read('api/seo/sitemap.js'), /path: '\/contato'/);
});

test('rodapé linka a página de contato', () => {
  assert.match(read('src/components/StoreFooter.jsx'), /href="\/contato"/);
});

test('página de contato usa os dados da marca, sem telefone fixo no código', () => {
  const src = read('src/pages/ContactPage.jsx');
  assert.match(src, /brand\.phones/);
  assert.match(src, /brand\.email/);
  assert.match(src, /brand\.hours/);
  assert.doesNotMatch(src, /\(38\) \d{4}-\d{4}/);
});
