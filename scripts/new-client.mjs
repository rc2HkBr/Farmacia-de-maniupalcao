#!/usr/bin/env node
/**
 * Cria um cliente novo a partir do cliente de referência (Colatto).
 *
 *   node scripts/new-client.mjs <slug> "<Nome da Farmácia>"
 *   ex.: node scripts/new-client.mjs vitalis "Farmácia Vitalis"
 *
 * Gera clients/<slug>/brand.js e clients/<slug>/seed.js e registra o cliente
 * em clients/registry.js. Depois: edite brand.js (dados, cores, textos),
 * troque os produtos em seed.js, coloque logo/fotos em clients/<slug>/public/
 * e rode `CLIENT=<slug> npm run dev`.
 */
import fs from 'node:fs';
import path from 'node:path';

const [slugArg, ...nameParts] = process.argv.slice(2);
const slug = String(slugArg || '').trim().toLowerCase();
const name = nameParts.join(' ').trim();

if (!/^[a-z][a-z0-9-]{1,30}$/.test(slug) || !name) {
  console.error('Uso: node scripts/new-client.mjs <slug> "<Nome da Farmácia>"  (slug: minúsculas, números e hífen)');
  process.exit(1);
}

const root = process.cwd();
const clientsDir = path.join(root, 'clients');
const target = path.join(clientsDir, slug);
if (fs.existsSync(target)) {
  console.error(`clients/${slug} já existe.`);
  process.exit(1);
}

const shortName = name.replace(/^farm[aá]cia\s+(de\s+manipula[cç][aã]o\s+)?/i, '').trim() || name;
const ident = slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());

let brandSrc = fs.readFileSync(path.join(clientsDir, 'colatto', 'brand.js'), 'utf8');
brandSrc = brandSrc
  .replace(/Marca da Farmácia Colatto \(cliente de referência\)\./, `Marca de ${name}. PREENCHA todos os campos marcados com TODO.`)
  .replace("slug: 'colatto'", `slug: '${slug}'`)
  .replace("name: 'Farmácia Colatto'", `name: '${name.replace(/'/g, "\\'")}'`)
  .replace("shortName: 'Colatto'", `shortName: '${shortName.replace(/'/g, "\\'")}'`)
  .replace("wordmark: 'COLATTO'", `wordmark: '${shortName.toUpperCase().replace(/'/g, "\\'")}'`)
  .replace(/legalName: '[^']*'/, "legalName: 'TODO Razão Social Ltda'")
  .replace(/cnpj: '[^']*'/, "cnpj: '00.000.000/0001-00' /* TODO */")
  .replace(/farmaciacolatto\.com\.br/g, `${slug}.com.br`)
  .replace(/@farmaciacolatto/g, `@${slug}`)
  .replace(/Farmácia Colatto/g, name)
  .replace("welcomeCoupon: 'PRIMEIRACOLATTO'", `welcomeCoupon: 'PRIMEIRA${shortName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)}'`);

fs.mkdirSync(path.join(target, 'public'), { recursive: true });
fs.writeFileSync(path.join(target, 'brand.js'), brandSrc);

let seedSrc = fs.readFileSync(path.join(clientsDir, 'colatto', 'seed.js'), 'utf8');
seedSrc = seedSrc.replace(/Catálogo inicial da Farmácia Colatto/, `Catálogo inicial de ${name} (copiado da Colatto — TROQUE pelos produtos do cliente)`);
fs.writeFileSync(path.join(target, 'seed.js'), seedSrc);
fs.writeFileSync(
  path.join(target, 'public', 'LEIA-ME.txt'),
  'Arquivos aqui substituem os de public/ só para este cliente.\n' +
    'Ex.: brand/logo-mark.png, brand/og-image.jpg, brand/apple-touch-icon.png,\n' +
    'assets/icons/icon-192.png, assets/icons/icon-512.png, assets/banners/hero-desktop.webp,\n' +
    'assets/products/<slug>-card.webp ...\n',
);

const registryPath = path.join(clientsDir, 'registry.js');
let registry = fs.readFileSync(registryPath, 'utf8');
registry = registry
  .replace(
    '// @new-client-imports',
    `import ${ident} from './${slug}/brand.js';\nimport { createCatalog as ${ident}Catalog } from './${slug}/seed.js';\n// @new-client-imports`,
  )
  .replace('  // @new-client-entries', `  '${slug}': { brand: ${ident}, createCatalog: ${ident}Catalog },\n  // @new-client-entries`);
fs.writeFileSync(registryPath, registry);

console.log(`Cliente "${name}" criado em clients/${slug}/.`);
console.log(`Próximos passos:\n  1. Edite clients/${slug}/brand.js (procure TODO)\n  2. Troque os produtos em clients/${slug}/seed.js\n  3. CLIENT=${slug} npm run dev`);
