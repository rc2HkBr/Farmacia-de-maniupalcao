import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { resetLocalStore } from '../server/db/client.js';
import {
  authenticateCustomerRequest,
  loginCustomerProfile,
  registerCustomerProfile,
  updateCustomerProfile,
} from '../server/services/profileService.js';
import profileHandler from '../api/storefront/profile.js';

function createMockRes() {
  const headers = {};
  let body = '';
  return {
    statusCode: 200,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    end(chunk = '') {
      body += chunk;
    },
    get json() {
      return body ? JSON.parse(body) : null;
    },
    get headers() {
      return headers;
    },
  };
}

test('Perfil & Tema — cadastro, login, atualização de paleta no servidor e proteção de senha', async () => {
  resetLocalStore();

  const reg = await registerCustomerProfile({
    name: 'Lucas Ferreira',
    email: 'lucas.perfil@example.com',
    password: 'SenhaSegura123',
    phone: '38999998888',
    preferredTheme: 'dark',
    preferredPalette: 'botanico',
  });

  assert.equal(reg.profile.email, 'lucas.perfil@example.com');
  assert.equal(reg.profile.preferred_theme, 'dark');
  assert.equal(reg.profile.preferred_palette, 'botanico');
  assert.equal(reg.profile.password_hash, undefined);

  const authed = await authenticateCustomerRequest({
    headers: { authorization: `Bearer ${reg.sessionToken}` },
  });
  assert.equal(authed.id, reg.profile.id);

  const updated = await updateCustomerProfile({
    customerId: reg.profile.id,
    preferredTheme: 'light',
    preferredPalette: 'oceano',
  });
  assert.equal(updated.preferred_theme, 'light');
  assert.equal(updated.preferred_palette, 'oceano');

  const logged = await loginCustomerProfile({
    email: 'lucas.perfil@example.com',
    password: 'SenhaSegura123',
  });
  assert.equal(logged.profile.preferred_palette, 'oceano');
});

test('Perfil & Tema — handler HTTP /api/storefront/profile e paletas HeroUI v3', async () => {
  resetLocalStore();

  const resGet = createMockRes();
  await profileHandler({ method: 'GET', headers: {} }, resGet);
  assert.equal(resGet.statusCode, 200);
  assert.equal(resGet.json.authenticated, false);

  const resReg = createMockRes();
  await profileHandler(
    {
      method: 'POST',
      headers: {},
      body: {
        action: 'register',
        name: 'Ana Paula',
        email: 'ana.tema@example.com',
        password: 'MinhaSenha99',
        preferred_theme: 'dark',
        preferred_palette: 'areia',
      },
    },
    resReg
  );
  assert.equal(resReg.statusCode, 201);
  assert.equal(resReg.json.profile.preferred_palette, 'areia');
  assert.ok(String(resReg.headers['set-cookie']).includes('clothstore_customer_session='));

  const herouiCss = fs.readFileSync(path.resolve(process.cwd(), 'src/styles/heroui.css'), 'utf8');
  for (const pal of ['botanico', 'terracota', 'grafite', 'oceano', 'areia']) {
    assert.match(herouiCss, new RegExp(`data-palette="${pal}"`));
  }

  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.jsx'), 'utf8');
  assert.match(appSrc, /pathname === '\/perfil'/);
});
