import test from 'node:test';
import assert from 'node:assert/strict';

import { buildPgSslConfig } from '../server/db/ssl.js';

test('Etapa 48 — banco local conecta sem TLS', () => {
  assert.equal(buildPgSslConfig('postgres://u:p@localhost:5432/db', {}), false);
  assert.equal(buildPgSslConfig('postgres://u:p@127.0.0.1:5432/db', {}), false);
});

test('Etapa 48 — com DATABASE_CA_CERT o certificado do servidor é verificado', () => {
  const cfg = buildPgSslConfig('postgres://u:p@db.example.supabase.co:5432/db', {
    DATABASE_CA_CERT: '-----BEGIN CERTIFICATE-----\\nABC\\n-----END CERTIFICATE-----',
  });
  assert.equal(cfg.rejectUnauthorized, true);
  assert.equal(cfg.ca, '-----BEGIN CERTIFICATE-----\nABC\n-----END CERTIFICATE-----');
});

test('Etapa 48 — sem certificado mantém a conexão criptografada como antes', () => {
  assert.deepEqual(buildPgSslConfig('postgres://u:p@db.example.supabase.co:5432/db', {}), {
    rejectUnauthorized: false,
  });
});
