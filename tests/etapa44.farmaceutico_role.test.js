import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canAccess, assertCan, PHARMACIST_TAB_IDS } from '../server/services/adminPermissions.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const owner = { id: 1, role: 'owner' };
const pharmacist = { id: 2, role: 'farmaceutico' };

test('dono acessa todas as áreas, inclusive equipe', () => {
  for (const area of ['prescriptions', 'orders', 'products', 'integrations', 'audit', 'staff']) {
    assert.equal(canAccess(owner, area), true, area);
  }
});

test('farmacêutico acessa só receitas, pedidos e autenticação', () => {
  assert.equal(canAccess(pharmacist, 'prescriptions'), true);
  assert.equal(canAccess(pharmacist, 'orders'), true);
  assert.equal(canAccess(pharmacist, 'auth'), true);
  for (const area of ['products', 'pdv', 'integrations', 'fiscal', 'audit', 'settings', 'staff', 'duty', 'upload']) {
    assert.equal(canAccess(pharmacist, area), false, area);
  }
});

test('assertCan lança 403 para área fora do papel', () => {
  assert.throws(() => assertCan(pharmacist, 'staff'), (err) => err.status === 403);
  assert.doesNotThrow(() => assertCan(pharmacist, 'prescriptions'));
});

test('sem admin ou papel desconhecido não acessa nada', () => {
  assert.equal(canAccess(null, 'prescriptions'), false);
  assert.equal(canAccess({ role: 'estagiario' }, 'prescriptions'), false);
});

test('abas do farmacêutico no menu batem com as permitidas no servidor', () => {
  assert.deepEqual(PHARMACIST_TAB_IDS, ['prescriptions', 'orders']);
  const src = fs.readFileSync(path.join(root, 'src/admin/AdminApp.jsx'), 'utf8');
  assert.match(src, /farmaceutico: \['prescriptions', 'orders'\],/);
});

test('todo endpoint admin (exceto auth) chama canAccess após autenticar', () => {
  const dir = path.join(root, 'api/admin');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'auth.js' && f !== 'staff.js');
  for (const file of files) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8');
    assert.match(src, /canAccess\(admin, '[a-z-]+'\)/, `${file} sem checagem de permissão`);
  }
});

test('equipe: endpoint exige a área staff (só dono)', () => {
  const src = fs.readFileSync(path.join(root, 'api/admin/staff.js'), 'utf8');
  assert.match(src, /assertCan\(admin, 'staff'\)/);
});
