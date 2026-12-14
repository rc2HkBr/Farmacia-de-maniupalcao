/**
 * Configuração TLS da conexão com o Postgres.
 *
 * - Banco local (localhost/127.0.0.1): sem TLS.
 * - Com DATABASE_CA_CERT (certificado PEM da provedora, ex.: Supabase → Database → SSL):
 *   o certificado do servidor é verificado de verdade.
 * - Sem o certificado: mantém a conexão criptografada sem verificar a identidade
 *   do servidor (comportamento antigo), para não derrubar o deploy atual.
 */
export function buildPgSslConfig(connectionString, env = process.env) {
  if (/localhost|127\.0\.0\.1/i.test(String(connectionString || ''))) return false;

  const rawCa = String(env.DATABASE_CA_CERT || '').trim();
  if (rawCa) {
    // A Vercel guarda variáveis em uma linha; aceita "\n" escrito literalmente.
    const ca = rawCa.includes('\\n') ? rawCa.replace(/\\n/g, '\n') : rawCa;
    return { ca, rejectUnauthorized: true };
  }

  return { rejectUnauthorized: false };
}
