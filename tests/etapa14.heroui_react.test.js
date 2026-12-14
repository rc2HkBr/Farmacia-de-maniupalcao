import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('HeroUI v3 — dependências @heroui/react, @heroui/styles, React 19 e Tailwind v4 configuradas', () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8'));
  assert.ok(pkg.dependencies['@heroui/react'], '@heroui/react ausente');
  assert.ok(pkg.dependencies['@heroui/styles'], '@heroui/styles ausente');
  assert.ok(pkg.dependencies.react, 'react ausente');
  assert.ok(pkg.dependencies['react-dom'], 'react-dom ausente');
  assert.ok(pkg.dependencies.tailwindcss, 'tailwindcss ausente');
  assert.ok(pkg.dependencies['@tailwindcss/vite'], '@tailwindcss/vite ausente');
  assert.ok(pkg.dependencies['@vitejs/plugin-react'], '@vitejs/plugin-react ausente');

  const viteCfg = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.js'), 'utf8');
  assert.match(viteCfg, /@vitejs\/plugin-react/);
  assert.match(viteCfg, /@tailwindcss\/vite/);
});

test('HeroUI v3 — heroui.css importa tailwindcss + @heroui/styles e aplica a paleta da marca', () => {
  const herouiCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/heroui.css'), 'utf8');
  assert.match(herouiCss, /@import\s+"tailwindcss";/);
  assert.match(herouiCss, /@import\s+"@heroui\/styles";/);
  assert.ok(herouiCss.indexOf('@import "tailwindcss"') < herouiCss.indexOf('@import "@heroui/styles"'));
  // O acento vem da marca do cliente (--brand-ink), com o preto da Colatto como fallback.
  assert.match(herouiCss, /--accent:\s*var\(--brand-ink,\s*#0A0B0C\);/);
  assert.match(herouiCss, /\[data-theme="dark"\]/);
});

test('HeroUI v3 — componentes da loja e admin utilizam @heroui/react', () => {
  const headerJsx = fs.readFileSync(path.resolve(process.cwd(), 'src/components/StoreHeader.jsx'), 'utf8');
  const drawerJsx = fs.readFileSync(path.resolve(process.cwd(), 'src/components/CartDrawer.jsx'), 'utf8');
  const productJsx = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/ProductPage.jsx'), 'utf8');
  const adminJsx = fs.readFileSync(path.resolve(process.cwd(), 'src/admin/AdminApp.jsx'), 'utf8');

  assert.match(headerJsx, /from '@heroui\/react'/);
  assert.match(headerJsx, /<Dropdown>/);
  assert.match(headerJsx, /<SearchField/);
  assert.match(drawerJsx, /<Modal\.Backdrop[^>]*\sisOpen=/);
  assert.match(productJsx, /<Modal\.Backdrop[^>]*\sisOpen=/);
  assert.match(productJsx, /<Accordion/);
  assert.match(adminJsx, /from '@heroui\/react'/);
});
