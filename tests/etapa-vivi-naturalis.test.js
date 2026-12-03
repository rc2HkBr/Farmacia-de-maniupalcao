import test from 'node:test';
import assert from 'node:assert/strict';
import brand from '../clients/vivinaturalis/brand.js';
import { createCatalog } from '../clients/vivinaturalis/seed.js';
import { clients, resolveClientSlug } from '../clients/registry.js';
import { BLOG_POSTS, TV_PROGRAMS, INSTAGRAM_POSTS } from '../src/data/viviContent.js';

test('Vivi Naturalis — cliente registrado com identidade e catálogo', () => {
  assert.equal(brand.slug, 'vivinaturalis');
  assert.equal(brand.name, 'Vivi Naturalis');
  assert.equal(brand.address.city, 'Unaí');
  assert.equal(brand.whatsapp, '5538999678072');
  assert.equal(brand.instagram, '@vivinaturalis_unai');
  assert.equal(brand.colors.brand.toUpperCase(), '#2F6B52');
  assert.ok(clients.vivinaturalis);
  assert.equal(resolveClientSlug({ CLIENT: 'vivinaturalis' }), 'vivinaturalis');

  const catalog = createCatalog();
  assert.ok(catalog.products.length >= 15);
  assert.ok(catalog.categories.some((category) => category.slug === 'manipulacao'));
  assert.ok(catalog.products.some((product) => product.slug === 'morosil'));
  assert.ok(catalog.products.some((product) => product.slug === 'shake-morosil'));
});

test('Vivi Naturalis — conteúdo da TV e do blog pronto para a demonstração', () => {
  assert.ok(TV_PROGRAMS.length >= 6);
  assert.ok(TV_PROGRAMS.every((program) => program.title && program.category));
  assert.ok(BLOG_POSTS.length >= 4);
  assert.ok(BLOG_POSTS.every((post) => post.slug && post.title && post.paragraphs.length));
  assert.ok(INSTAGRAM_POSTS.length >= 8);
  assert.ok(INSTAGRAM_POSTS.every((post) => /^[A-Za-z0-9_-]{8,}$/.test(post.code)));
});
