import crypto from 'node:crypto';
import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { decryptSensitive, encryptSensitive } from '../utils/crypto.js';
import { checkRateLimit, getClientIp } from './rateLimit.js';
import { brand } from '../config/brand.js';

const SESSION_COOKIE_NAME = 'clothstore_admin_session';
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function hashPasswordScrypt(password, saltHex = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), saltHex, 64).toString('hex');
  return `scrypt$${saltHex}$${derived}`;
}

export function verifyPasswordScrypt(password, storedHash) {
  if (!storedHash || !String(storedHash).startsWith('scrypt$')) return false;
  const [, saltHex, hashHex] = String(storedHash).split('$');
  if (!saltHex || !hashHex) return false;
  const candidate = crypto.scryptSync(String(password), saltHex, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function generateBase32Secret(length = 20) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += BASE32_ALPHABET[bytes[i] % 32];
  }
  return out;
}

function base32ToBuffer(base32) {
  const clean = String(base32 || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx >= 0) bits += idx.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

/**
 * Gera código TOTP RFC 6238 (HMAC-SHA1, 6 dígitos, passo de 30s).
 */
export function generateTotpCode(base32Secret, timeMs = Date.now(), stepSeconds = 30) {
  const key = base32ToBuffer(base32Secret);
  const counter = Math.floor(timeMs / 1000 / stepSeconds);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const codeInt =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(codeInt % 1000000).padStart(6, '0');
}

export function verifyTotpCode(base32Secret, code, timeMs = Date.now(), windowSteps = 1) {
  const cleanCode = String(code || '').replace(/\D+/g, '');
  if (cleanCode.length !== 6) return false;

  for (let offset = -windowSteps; offset <= windowSteps; offset++) {
    const expected = generateTotpCode(base32Secret, timeMs + offset * 30 * 1000);
    if (crypto.timingSafeEqual(Buffer.from(cleanCode), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
}

export function parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const map = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      map[k] = decodeURIComponent(v);
    }
  }
  return map;
}

function buildCookieHeader(token, maxAgeSeconds = 60 * 60 * 12) {
  const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) parts.push('Secure');
  return parts.join('; ');
}

export function buildLogoutCookieHeader() {
  return `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

async function getAdminByEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    return (store.admin_users || []).find((u) => u.email.toLowerCase() === clean && u.active) || null;
  }
  const rows = await query('SELECT * FROM admin_users WHERE LOWER(email) = $1 AND active = TRUE LIMIT 1', [clean]);
  return rows[0] || null;
}

export async function loginAdmin({ email, password, totpCode, req }) {
  const ip = getClientIp(req || {});
  const rl = await checkRateLimit({ key: `admin_login:${ip}`, limit: 8, windowSeconds: 300 });
  if (!rl.allowed) {
    throw Object.assign(new Error('Muitas tentativas de login. Aguarde 5 minutos.'), { status: 429 });
  }

  const user = await getAdminByEmail(email);
  if (!user || !verifyPasswordScrypt(password, user.password_hash)) {
    throw Object.assign(new Error('E-mail ou senha incorretos.'), { status: 401 });
  }

  if (user.totp_enabled) {
    const secret = decryptSensitive(user.totp_secret_encrypted);
    if (!verifyTotpCode(secret, totpCode)) {
      throw Object.assign(new Error('Código 2FA (TOTP) inválido ou expirado.'), { status: 401 });
    }
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
  const userAgent = String(req?.headers?.['user-agent'] || '').slice(0, 200);

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.admin_sessions) store.admin_sessions = [];
    store.admin_sessions.push({
      id: store.admin_sessions.length + 1,
      admin_user_id: user.id,
      token_hash: tokenHash,
      ip_address: ip,
      user_agent: userAgent,
      expires_at: expiresAt,
      revoked_at: null,
      created_at: new Date().toISOString(),
    });
    user.last_login_at = new Date().toISOString();
  } else {
    await query(
      `INSERT INTO admin_sessions (admin_user_id, token_hash, ip_address, user_agent, expires_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, tokenHash, ip, userAgent, expiresAt]
    );
    await query('UPDATE admin_users SET last_login_at = NOW() WHERE id = $1', [user.id]);
  }

  return {
    admin: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      totp_enabled: Boolean(user.totp_enabled),
    },
    cookieHeader: buildCookieHeader(rawToken),
    sessionToken: rawToken,
  };
}

async function getOwnerAdmin() {
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    return (store.admin_users || []).filter((u) => u.active).sort((a, b) => a.id - b.id)[0] || null;
  }
  const rows = await query('SELECT * FROM admin_users WHERE active = TRUE ORDER BY id ASC LIMIT 1');
  return rows[0] || null;
}

/**
 * Quem está logado nesta requisição. Ordem:
 * 1) sessão válida (login de farmacêutica ou dono) — sempre vale;
 * 2) só se não houver sessão válida e ADMIN_OPEN_ACCESS=true: acesso aberto como dono (apenas dev local).
 * Assim, no modo de teste, a farmacêutica consegue entrar com o próprio login e ver só a área dela.
 */
export async function authenticateAdminRequest(req) {
  const session = await authenticateAdminSession(req);
  if (session) return session;

  // ATENÇÃO: acesso aberto ao /admin (sem login) só com ADMIN_OPEN_ACCESS=true.
  // Em produção, use apenas em janela de teste e reative a autenticação depois.
  if (process.env.ADMIN_OPEN_ACCESS === 'true') {
    const owner = await getOwnerAdmin();
    return {
      id: owner?.id ?? null,
      name: owner?.name || 'Acesso aberto',
      email: owner?.email || `open-access@${brand.domain.split('.')[0]}.local`,
      role: owner?.role || 'owner',
      totp_enabled: Boolean(owner?.totp_enabled),
      sessionId: null,
      open_access: true,
      ip: getClientIp(req),
    };
  }
  return null;
}

async function authenticateAdminSession(req) {
  const cookies = parseCookies(req);
  const bearer = req.headers?.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : '';
  const rawToken = cookies[SESSION_COOKIE_NAME] || bearer;
  if (!rawToken) return null;

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const now = Date.now();

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const session = (store.admin_sessions || []).find(
      (s) => s.token_hash === tokenHash && !s.revoked_at && new Date(s.expires_at).getTime() > now
    );
    if (!session) return null;
    const user = (store.admin_users || []).find((u) => u.id === session.admin_user_id && u.active);
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      totp_enabled: Boolean(user.totp_enabled),
      sessionId: session.id,
      ip: getClientIp(req),
    };
  }

  const rows = await query(
    `SELECT u.id, u.name, u.email, u.role, u.totp_enabled, s.id AS session_id
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.admin_user_id
     WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW() AND u.active = TRUE
     LIMIT 1`,
    [tokenHash]
  );
  if (!rows.length) return null;
  return {
    id: rows[0].id,
    name: rows[0].name,
    email: rows[0].email,
    role: rows[0].role,
    totp_enabled: Boolean(rows[0].totp_enabled),
    sessionId: rows[0].session_id,
    ip: getClientIp(req),
  };
}

export async function revokeAllAdminSessions(adminUserId) {
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const nowIso = new Date().toISOString();
    for (const s of store.admin_sessions || []) {
      if (s.admin_user_id === adminUserId && !s.revoked_at) {
        s.revoked_at = nowIso;
      }
    }
    return { revoked: true };
  }

  await query(
    `UPDATE admin_sessions SET revoked_at = NOW() WHERE admin_user_id = $1 AND revoked_at IS NULL`,
    [adminUserId]
  );
  return { revoked: true };
}

/**
 * Gera novo segredo TOTP (ainda pendente de confirmação) para o admin logado.
 */
export async function setupAdminTotp(adminUserId) {
  const secret = generateBase32Secret(20);
  const encrypted = encryptSensitive(secret);
  let email = `admin@${brand.domain}`;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const user = (store.admin_users || []).find((u) => u.id === adminUserId && u.active);
    if (!user) throw Object.assign(new Error('Usuário admin não encontrado.'), { status: 404 });
    user.totp_secret_encrypted = encrypted;
    email = user.email;
  } else {
    const rows = await query(
      `UPDATE admin_users SET totp_secret_encrypted = $1 WHERE id = $2 AND active = TRUE RETURNING email`,
      [encrypted, adminUserId]
    );
    if (!rows.length) throw Object.assign(new Error('Usuário admin não encontrado.'), { status: 404 });
    email = rows[0].email;
  }

  const otpauthUrl = `otpauth://totp/${encodeURIComponent(`${brand.name}:${email}`)}?secret=${secret}&issuer=${encodeURIComponent(brand.name)}`;
  return { secret, otpauthUrl };
}

/**
 * Confirma o código de 6 dígitos do autenticador e ativa o 2FA para o admin.
 */
export async function enableAdminTotp(adminUserId, totpCode) {
  let encrypted = '';
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const user = (store.admin_users || []).find((u) => u.id === adminUserId && u.active);
    if (!user) throw Object.assign(new Error('Usuário admin não encontrado.'), { status: 404 });
    encrypted = user.totp_secret_encrypted;
    const secret = encrypted ? decryptSensitive(encrypted) : '';
    if (!secret || !verifyTotpCode(secret, totpCode)) {
      throw Object.assign(new Error('Código 2FA inválido. Gere o segredo e confira o código de 6 dígitos.'), { status: 400 });
    }
    user.totp_enabled = true;
    return { totp_enabled: true };
  }

  const rows = await query('SELECT totp_secret_encrypted FROM admin_users WHERE id = $1 AND active = TRUE LIMIT 1', [adminUserId]);
  if (!rows.length) throw Object.assign(new Error('Usuário admin não encontrado.'), { status: 404 });
  const secret = rows[0].totp_secret_encrypted ? decryptSensitive(rows[0].totp_secret_encrypted) : '';
  if (!secret || !verifyTotpCode(secret, totpCode)) {
    throw Object.assign(new Error('Código 2FA inválido. Gere o segredo e confira o código de 6 dígitos.'), { status: 400 });
  }
  await query('UPDATE admin_users SET totp_enabled = TRUE WHERE id = $1', [adminUserId]);
  return { totp_enabled: true };
}

export function createAdminRecordSeed({ name, email, password, totpSecret = '', totpEnabled = true }) {
  return {
    name,
    email: email.toLowerCase(),
    password_hash: hashPasswordScrypt(password),
    totp_secret_encrypted: totpSecret ? encryptSensitive(totpSecret) : '',
    totp_enabled: Boolean(totpEnabled),
    role: 'owner',
    active: true,
  };
}
