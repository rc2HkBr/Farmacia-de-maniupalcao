import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Animate UI Pagination — componente usa @animate-ui/react/primitives/pagination com marcadores corretos', () => {
  const pagSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AnimatedPagination.jsx'),
    'utf8'
  );
  assert.match(pagSrc, /@animate-ui\/react\/primitives\/pagination/);
  assert.match(pagSrc, /PaginationPrimitive\.Root/);
  assert.match(pagSrc, /data-slot="pagination-link"/);
  assert.match(pagSrc, /data-slot="pagination-ellipsis"/);
  assert.match(pagSrc, /aria-current=\{isActive \? 'page' : undefined\}/);
  assert.match(pagSrc, /data-active=\{isActive \? 'true' : undefined\}/);
});

test('Animate UI Pagination — CategoryPage integra CatalogPagination sem desmontar navegação', () => {
  const catSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/CategoryPage.jsx'),
    'utf8'
  );
  assert.match(catSrc, /CatalogPagination/);
  assert.match(catSrc, /<CatalogPagination/);
  assert.match(catSrc, /window\.history\.replaceState/);
});
