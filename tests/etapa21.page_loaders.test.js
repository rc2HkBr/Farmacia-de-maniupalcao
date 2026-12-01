import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function readProjectFile(relPath) {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
}

test('PageLoaders — define MatrixLoader e skeletons de páginas com acessibilidade', () => {
  const loadersSrc = readProjectFile('src/components/PageLoaders.jsx');

  for (const symbol of [
    'export function MatrixLoader',
    'export function ProductCardSkeleton',
    'export function HomePageSkeleton',
    'export function CatalogPageSkeleton',
    'export function ProductPageSkeleton',
    'export function AdminAuthSkeleton',
    'export function AdminModuleSkeleton',
    'export function TrackingResultSkeleton',
  ]) {
    assert.ok(loadersSrc.includes(symbol), `Esperado encontrar ${symbol} em PageLoaders.jsx`);
  }

  assert.match(loadersSrc, /role="status"/);
  assert.match(loadersSrc, /aria-busy="true"/);
});

test('PageLoaders — base.css e variables.css definem tokens e guards prefers-reduced-motion', () => {
  const baseCss = readProjectFile('src/styles/base.css');
  const varsCss = readProjectFile('src/styles/variables.css');

  assert.match(varsCss, /--matrix-cycle:/);
  assert.match(varsCss, /--matrix-ease:/);
  assert.match(baseCss, /\.t-matrix\s*\{/);
  assert.match(baseCss, /\.skel-box\s*\{/);
  assert.match(baseCss, /\.t-matrix i\s*\{\s*animation:\s*none\s*!important;\s*\}/);
  assert.match(baseCss, /\.skel-box::after\s*\{\s*animation:\s*none\s*!important;\s*\}/);
});

test('PageLoaders — páginas da loja e admin integram os loaders', () => {
  const checks = [
    ['src/pages/HomePage.jsx', /<HomePageSkeleton/],
    ['src/pages/CategoryPage.jsx', /<CatalogPageSkeleton/],
    ['src/pages/CategoryPage.jsx', /<ProductCardSkeleton/],
    ['src/pages/ProductPage.jsx', /<ProductPageSkeleton/],
    ['src/pages/TrackPage.jsx', /<TrackingResultSkeleton/],
    ['src/pages/ReturnsPage.jsx', /<MatrixLoader/],
    ['src/admin/AdminApp.jsx', /<AdminAuthSkeleton/],
    ['src/admin/AdminApp.jsx', /<AdminModuleSkeleton/],
  ];

  for (const [file, pattern] of checks) {
    const content = readProjectFile(file);
    assert.match(content, pattern, `Esperado ${pattern} em ${file}`);
  }
});
