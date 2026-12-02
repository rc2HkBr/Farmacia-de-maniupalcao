import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

for (const envFile of ['.env', '.env.local']) {
  if (typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envFile);
    } catch {
      // arquivo opcional
    }
  }
}

async function runMigrations() {
  const databaseUrl = process.env.PHARMA_FLORA_DATABASE_URL;
  if (!databaseUrl) {
    console.error('Erro: defina PHARMA_FLORA_DATABASE_URL no ambiente ou arquivo .env antes de rodar db:migrate.');
    process.exit(1);
  }

  const isLocalhost = /localhost|127\.0\.0\.1/i.test(databaseUrl);
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: isLocalhost ? false : { rejectUnauthorized: false },
  });
  const sql = async (text, params = []) => {
    const res = await pool.query(text, params);
    return res.rows;
  };
  const migrationsDir = path.resolve(process.cwd(), 'db/migrations');
  const files = (await fs.readdir(migrationsDir))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  await sql(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const appliedRows = await sql('SELECT version FROM schema_migrations');
  const applied = new Set(appliedRows.map((r) => r.version));

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`- Migração já aplicada: ${file}`);
      continue;
    }

    const fullPath = path.join(migrationsDir, file);
    const sqlText = await fs.readFile(fullPath, 'utf8');
    console.log(`- Aplicando migração: ${file}...`);

    // Remove comentários de linha antes de separar instruções SQL
    const cleanedSql = sqlText
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');

    const statements = cleanedSql
      .split(/;\s*(?:\r?\n|$)/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      await sql(stmt);
    }

    await sql('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
    console.log(`  OK: ${file}`);
  }

  await pool.end();
  console.log('Migrações concluídas com sucesso.');
}

runMigrations().catch((err) => {
  console.error('Falha ao rodar migrações:', err);
  process.exit(1);
});
