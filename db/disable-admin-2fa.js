/**
 * Desativa o 2FA (TOTP) do administrador. Rode no seu terminal:
 *
 *   npx vercel env run --environment production -- node db/disable-admin-2fa.js
 *
 * Opcional: ADMIN_EMAIL (padrão: admin@pharma-flora.test).
 * Depois, o login usa só a senha. Para reativar, entre no painel e gere um novo segredo.
 */
import pg from 'pg';

const { Pool } = pg;

async function run() {
  const databaseUrl = process.env.PHARMA_FLORA_DATABASE_URL;
  const email = (process.env.ADMIN_EMAIL || 'admin@pharma-flora.test').trim().toLowerCase();
  if (!databaseUrl) {
    console.error('Erro: PHARMA_FLORA_DATABASE_URL não disponível.');
    process.exit(1);
  }

  const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  try {
    const result = await pool.query(
      `UPDATE admin_users SET totp_enabled = FALSE, totp_secret_encrypted = ''
       WHERE LOWER(email) = $1 AND active = TRUE RETURNING email`,
      [email]
    );
    if (!result.rows.length) {
      console.error(`Nenhum admin ativo com o e-mail ${email}. Nada foi alterado.`);
      process.exit(1);
    }
    console.log(`2FA desativado para ${result.rows[0].email}. O login agora pede só a senha.`);
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Falha ao desativar o 2FA:', err.message);
  process.exit(1);
});
