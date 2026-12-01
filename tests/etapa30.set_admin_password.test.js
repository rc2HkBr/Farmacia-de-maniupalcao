import test from 'node:test';
import assert from 'node:assert/strict';
import { validateNewPassword } from '../db/set-admin-password.js';

test('senha do admin: mínimo de 12 caracteres com letras e números', () => {
  assert.match(validateNewPassword('curta1'), /12 caracteres/);
  assert.match(validateNewPassword('somenteletrasmuitolonga'), /letras e números/);
  assert.equal(validateNewPassword('ClothStore2026Forte'), '');
});
