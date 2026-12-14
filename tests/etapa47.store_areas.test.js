import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STORE_AREAS, resolveStoreArea, sanitizeProductForPublic } from '../server/utils/formatters.js';

test('as três áreas do cabeçalho', () => {
  assert.deepEqual(STORE_AREAS, ['farmacia', 'manipulacao', 'homeopatia']);
});

test('área escolhida vence; sem escolha, deduz pelo tipo', () => {
  assert.equal(resolveStoreArea({ store_area: 'drogaria', product_kind: 'formula' }), 'manipulacao');
  assert.equal(resolveStoreArea({ product_kind: 'formula' }), 'manipulacao');
  assert.equal(resolveStoreArea({ product_kind: 'floral' }), 'homeopatia');
  assert.equal(resolveStoreArea({ product_kind: 'industrializado' }), 'farmacia');
  assert.equal(resolveStoreArea({ store_area: 'xyz', product_kind: 'homeopatia' }), 'homeopatia');
});

test('produto público leva a área', () => {
  const p = sanitizeProductForPublic({ id: 1, name: 'X', slug: 'x', store_area: 'manipulacao' }, [], []);
  assert.equal(p.store_area, 'manipulacao');
});

test('cabeçalho mostra só as três áreas', () => {
  const src = fs.readFileSync('src/config/storeAreas.js', 'utf8');
  const labels = [...src.matchAll(/label: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(labels, ['Farmácia', 'Manipulação', 'Homeopatia']);
  const header = fs.readFileSync('src/components/MegaHeader.jsx', 'utf8');
  assert.match(header, /STORE_AREAS\.map/);
});

test('API e migração aceitam a área', () => {
  assert.match(fs.readFileSync('api/storefront/products.js', 'utf8'), /area: q\.area/);
  assert.match(fs.readFileSync('db/migrations/015_product_store_area.sql', 'utf8'), /store_area/);
});
