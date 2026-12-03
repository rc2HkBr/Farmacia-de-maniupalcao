import { hasDatabaseUrl, query } from '../server/db/client.js';
import { sendJson, methodNotAllowed } from '../server/utils/http.js';
import { brand } from '../server/config/brand.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);

  let dbOk = false;
  let mode = hasDatabaseUrl() ? 'postgres' : 'local_demo';

  if (hasDatabaseUrl()) {
    try {
      await query('SELECT 1 AS ok');
      dbOk = true;
    } catch {
      dbOk = false;
    }
  } else {
    dbOk = true;
  }

  return sendJson(res, 200, {
    ok: true,
    service: brand.name,
    mode,
    database: dbOk ? 'ok' : 'error',
    timestamp: new Date().toISOString(),
  });
}
