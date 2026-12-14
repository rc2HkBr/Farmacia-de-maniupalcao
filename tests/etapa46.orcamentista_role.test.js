import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  canAccess,
  canCreateRole,
  canSeeMargin,
  restrictedTabIdsFor,
  STAFF_ROLES,
} from '../server/services/adminPermissions.js';

const owner = { id: 1, role: 'owner' };
const maintainer = { id: 2, role: 'mantenedor' };
const manager = { id: 3, role: 'gerente' };
const seller = { id: 4, role: 'vendedor' };
const pharmacist = { id: 5, role: 'farmaceutico' };
const ALL_AREAS = ['dashboard', 'prescriptions', 'orders', 'products', 'integrations', 'staff', 'settings', 'audit', 'pdv', 'fiscal', 'upload'];

test('dono e mantenedor acessam tudo, inclusive receitas e integrações', () => {
  for (const admin of [owner, maintainer]) {
    for (const area of ALL_AREAS) assert.equal(canAccess(admin, area), true, `${admin.role} sem ${area}`);
    assert.equal(restrictedTabIdsFor(admin.role), null);
    assert.equal(canSeeMargin(admin), true);
  }
});

test('gerente opera a loja, mas não vê equipe nem integrações', () => {
  for (const area of ['dashboard', 'prescriptions', 'orders', 'products', 'settings', 'pdv', 'fiscal']) {
    assert.equal(canAccess(manager, area), true, `gerente sem ${area}`);
  }
  assert.equal(canAccess(manager, 'integrations'), false);
  assert.equal(canAccess(manager, 'staff'), false);
  assert.equal(canAccess(manager, 'audit'), false);
  assert.equal(canSeeMargin(manager), true);
});

test('vendedor vê pedidos, caixa e resumo, sem margem nem produtos', () => {
  for (const area of ['dashboard', 'orders', 'pdv', 'duty']) assert.equal(canAccess(seller, area), true, `vendedor sem ${area}`);
  for (const area of ['products', 'prescriptions', 'integrations', 'staff', 'settings', 'audit']) {
    assert.equal(canAccess(seller, area), false, `vendedor não deveria ver ${area}`);
  }
  assert.equal(canSeeMargin(seller), false);
});

test('farmacêutico continua só com receitas e pedidos', () => {
  assert.equal(canAccess(pharmacist, 'prescriptions'), true);
  assert.equal(canAccess(pharmacist, 'orders'), true);
  assert.equal(canAccess(pharmacist, 'products'), false);
  assert.deepEqual(restrictedTabIdsFor('farmaceutico'), ['prescriptions', 'orders']);
});

test('papéis de equipe incluem os cinco perfis, sem o dono', () => {
  assert.deepEqual(STAFF_ROLES, ['farmaceutico', 'vendedor', 'gerente', 'mantenedor']);
});

test('quem cria quem: só dono e mantenedor criam equipe', () => {
  assert.equal(canCreateRole(manager, 'vendedor'), false);
  assert.equal(canCreateRole(manager, 'farmaceutico'), false);
  assert.equal(canCreateRole(manager, 'gerente'), false);
  assert.equal(canCreateRole(manager, 'mantenedor'), false);
  assert.equal(canCreateRole(seller, 'vendedor'), false);
  assert.equal(canCreateRole(owner, 'mantenedor'), true);
  assert.equal(canCreateRole(maintainer, 'gerente'), true);
});

test('tela de equipe oferece os papéis novos', () => {
  const panel = fs.readFileSync(new URL('../src/admin/StaffPanel.jsx', import.meta.url), 'utf8');
  for (const role of ['farmaceutico', 'vendedor', 'gerente', 'mantenedor']) {
    assert.match(panel, new RegExp(`value: '${role}'|value="${role}"|'${role}'`));
  }
});
