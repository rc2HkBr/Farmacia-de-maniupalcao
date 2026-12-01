import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('produção não gera Pix/boleto falso sem credencial do Mercado Pago', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), 'server/services/mercadoPago.js'), 'utf8');
  assert.match(src, /VERCEL_ENV === 'production'[\s\S]{0,200}status: 503/);
});
