import crypto from 'node:crypto';
import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { hashPasswordScrypt, parseCookies, verifyPasswordScrypt } from './adminAuth.js';

const CUSTOMER_COOKIE_NAME = 'clothstore_customer_session';
const ALLOWED_THEMES = new Set(['light', 'dark', 'system']);
const ALLOWED_PALETTES = new Set(['botanico', 'terracota', 'grafite', 'oceano', 'areia']);

function sanitizeProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || '',
    preferred_theme: ALLOWED_THEMES.has(row.preferred_theme) ? row.preferred_theme : 'light',
    preferred_palette: ALLOWED_PALETTES.has(row.preferred_palette) ? row.preferred_palette : 'botanico',
    updated_at: row.updated_at || row.created_at,
  };
}

function buildCustomerCookieHeader(token, maxAgeSeconds = 60 * 60 * 24 * 30) {
  const isProd = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
  const parts = [
    `${CUSTOMER_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProd) parts.push('Secure');
  return parts.join('; ');
}

export function buildCustomerLogoutCookieHeader() {
  return `${CUSTOMER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

async function createCustomerSession(customerId) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.customer_sessions) store.customer_sessions = [];
    store.customer_sessions.push({
      id: store.customer_sessions.length + 1,
      customer_id: customerId,
      token_hash: tokenHash,
      expires_at: expiresAt,
      revoked_at: null,
      created_at: new Date().toISOString(),
    });
  } else {
    await query(
      `INSERT INTO customer_sessions (customer_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
      [customerId, tokenHash, expiresAt]
    );
  }

  return {
    sessionToken: rawToken,
    cookieHeader: buildCustomerCookieHeader(rawToken),
  };
}

export async function registerCustomerProfile({
  name,
  email,
  password,
  phone = '',
  preferredTheme = 'light',
  preferredPalette = 'botanico',
}) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  const cleanTheme = ALLOWED_THEMES.has(preferredTheme) ? preferredTheme : 'light';
  const cleanPalette = ALLOWED_PALETTES.has(preferredPalette) ? preferredPalette : 'botanico';

  if (cleanName.length < 2) throw Object.assign(new Error('Informe seu nome (mínimo 2 caracteres).'), { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw Object.assign(new Error('Informe um e-mail válido.'), { status: 400 });
  }
  if (cleanPass.length < 6) throw Object.assign(new Error('A senha deve ter pelo menos 6 caracteres.'), { status: 400 });

  const passwordHash = hashPasswordScrypt(cleanPass);
  const nowIso = new Date().toISOString();

  let profile = null;
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.customer_profiles) store.customer_profiles = [];
    if (store.customer_profiles.some((p) => p.email === cleanEmail)) {
      throw Object.assign(new Error('Este e-mail já está cadastrado. Faça login.'), { status: 409 });
    }
    profile = {
      id: store.customer_profiles.length + 1,
      name: cleanName,
      email: cleanEmail,
      phone: String(phone || '').trim(),
      password_hash: passwordHash,
      preferred_theme: cleanTheme,
      preferred_palette: cleanPalette,
      created_at: nowIso,
      updated_at: nowIso,
    };
    store.customer_profiles.push(profile);
  } else {
    const existing = await query('SELECT id FROM customer_profiles WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
    if (existing.length) {
      throw Object.assign(new Error('Este e-mail já está cadastrado. Faça login.'), { status: 409 });
    }
    const rows = await query(
      `INSERT INTO customer_profiles (name, email, phone, password_hash, preferred_theme, preferred_palette)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [cleanName, cleanEmail, String(phone || '').trim(), passwordHash, cleanTheme, cleanPalette]
    );
    profile = rows[0];
  }

  const sess = await createCustomerSession(profile.id);
  return { profile: sanitizeProfile(profile), ...sess };
}

export async function loginCustomerProfile({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  let user = null;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    user = (store.customer_profiles || []).find((p) => p.email === cleanEmail) || null;
  } else {
    const rows = await query('SELECT * FROM customer_profiles WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
    user = rows[0] || null;
  }

  if (!user || !verifyPasswordScrypt(cleanPass, user.password_hash)) {
    throw Object.assign(new Error('E-mail ou senha incorretos.'), { status: 401 });
  }

  const sess = await createCustomerSession(user.id);
  return { profile: sanitizeProfile(user), ...sess };
}

export async function authenticateCustomerRequest(req) {
  const cookies = parseCookies(req || {});
  const bearer = req?.headers?.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7).trim()
    : '';
  const rawToken = cookies[CUSTOMER_COOKIE_NAME] || bearer;
  if (!rawToken) return null;

  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const now = Date.now();

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const session = (store.customer_sessions || []).find(
      (s) => s.token_hash === tokenHash && !s.revoked_at && new Date(s.expires_at).getTime() > now
    );
    if (!session) return null;
    const user = (store.customer_profiles || []).find((p) => p.id === session.customer_id);
    return sanitizeProfile(user);
  }

  const rows = await query(
    `SELECT c.*
     FROM customer_sessions s
     JOIN customer_profiles c ON c.id = s.customer_id
     WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  return sanitizeProfile(rows[0] || null);
}

export async function updateCustomerProfile({
  customerId,
  name,
  phone,
  preferredTheme,
  preferredPalette,
}) {
  const cleanTheme = ALLOWED_THEMES.has(preferredTheme) ? preferredTheme : undefined;
  const cleanPalette = ALLOWED_PALETTES.has(preferredPalette) ? preferredPalette : undefined;
  const nowIso = new Date().toISOString();

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const user = (store.customer_profiles || []).find((p) => p.id === customerId);
    if (!user) throw Object.assign(new Error('Perfil não encontrado.'), { status: 404 });
    if (name !== undefined && String(name).trim().length >= 2) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (cleanTheme) user.preferred_theme = cleanTheme;
    if (cleanPalette) user.preferred_palette = cleanPalette;
    user.updated_at = nowIso;
    return sanitizeProfile(user);
  }

  const rows = await query('SELECT * FROM customer_profiles WHERE id = $1 LIMIT 1', [customerId]);
  if (!rows.length) throw Object.assign(new Error('Perfil não encontrado.'), { status: 404 });
  const current = rows[0];
  const nextName = name !== undefined && String(name).trim().length >= 2 ? String(name).trim() : current.name;
  const nextPhone = phone !== undefined ? String(phone).trim() : current.phone;
  const nextTheme = cleanTheme || current.preferred_theme;
  const nextPalette = cleanPalette || current.preferred_palette;

  const [updated] = await query(
    `UPDATE customer_profiles
     SET name = $1, phone = $2, preferred_theme = $3, preferred_palette = $4, updated_at = NOW()
     WHERE id = $5 RETURNING *`,
    [nextName, nextPhone, nextTheme, nextPalette, customerId]
  );
  return sanitizeProfile(updated);
}
