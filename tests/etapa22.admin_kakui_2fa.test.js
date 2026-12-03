import test from 'node:test';
import assert from 'node:assert/strict';

import { resetLocalStore } from '../server/db/client.js';
import {
  enableAdminTotp,
  generateTotpCode,
  loginAdmin,
  setupAdminTotp,
} from '../server/services/adminAuth.js';

test('Admin kakui@gmail.com entra sem 2FA inicialmente e ativa TOTP dentro do painel', async () => {
  // O acesso de suporte só existe quando a senha vem por env (nunca fixa no código).
  process.env.ADMIN_KAKUI_PASSWORD = 'Neogeo1986@';
  resetLocalStore();

  // 1. Login inicial sem código 2FA (totp_enabled = false)
  const firstLogin = await loginAdmin({
    email: 'kakui@gmail.com',
    password: 'Neogeo1986@',
    totpCode: '',
    req: { headers: {} },
  });
  assert.equal(firstLogin.admin.email, 'kakui@gmail.com');
  assert.equal(firstLogin.admin.totp_enabled, false);

  // 2. Gera segredo TOTP no painel
  const setup = await setupAdminTotp(firstLogin.admin.id);
  assert.ok(setup.secret.length >= 16);
  assert.match(setup.otpauthUrl, /^otpauth:\/\/totp\//);

  // 3. Rejeita código inválido na ativação
  await assert.rejects(() => enableAdminTotp(firstLogin.admin.id, '000000'), /2FA/i);

  // 4. Confirma código válido e ativa 2FA
  const validCode = generateTotpCode(setup.secret);
  const enabled = await enableAdminTotp(firstLogin.admin.id, validCode);
  assert.equal(enabled.totp_enabled, true);

  // 5. Próximo login exige 2FA válido
  await assert.rejects(
    () =>
      loginAdmin({
        email: 'kakui@gmail.com',
        password: 'Neogeo1986@',
        totpCode: '',
        req: { headers: {} },
      }),
    /2FA/i
  );

  const secondLogin = await loginAdmin({
    email: 'kakui@gmail.com',
    password: 'Neogeo1986@',
    totpCode: generateTotpCode(setup.secret),
    req: { headers: {} },
  });
  assert.equal(secondLogin.admin.totp_enabled, true);
});
