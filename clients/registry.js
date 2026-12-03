/**
 * Registro de clientes (lado servidor / build). O front NÃO importa este
 * arquivo: ele recebe só a marca ativa via alias `#brand` (vite.config.js),
 * para que dados de um cliente nunca apareçam no bundle de outro.
 *
 * Para adicionar um cliente: crie clients/<slug>/brand.js e seed.js e
 * registre-o aqui.
 */
import colatto from './colatto/brand.js';
import { createCatalog as colattoCatalog } from './colatto/seed.js';
import demo from './demo/brand.js';
import { createCatalog as demoCatalog } from './demo/seed.js';
import pharmaflora from './pharmaflora/brand.js';
import { createCatalog as pharmafloraCatalog } from './pharmaflora/seed.js';
import vivinaturalis from './vivinaturalis/brand.js';
import { createCatalog as vivinaturalisCatalog } from './vivinaturalis/seed.js';
// @new-client-imports (não remova: usado por scripts/new-client.mjs)

export const clients = {
  colatto: { brand: colatto, createCatalog: colattoCatalog },
  'demo': { brand: demo, createCatalog: demoCatalog },
  'pharmaflora': { brand: pharmaflora, createCatalog: pharmafloraCatalog },
  'vivinaturalis': { brand: vivinaturalis, createCatalog: vivinaturalisCatalog },
  // @new-client-entries (não remova: usado por scripts/new-client.mjs)
};

export const DEFAULT_CLIENT = 'colatto';

export function resolveClientSlug(env = process.env) {
  const slug = String(env.CLIENT || env.VITE_CLIENT || DEFAULT_CLIENT).trim().toLowerCase();
  if (!clients[slug]) {
    throw new Error(
      `CLIENT="${slug}" não existe. Clientes disponíveis: ${Object.keys(clients).join(', ')}`,
    );
  }
  return slug;
}

export function getClient(env = process.env) {
  return clients[resolveClientSlug(env)];
}
