import crypto from 'node:crypto';
import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { logAudit } from './adminService.js';
import { hashPasswordScrypt, revokeAllAdminSessions } from './adminAuth.js';
import { ROLE_PHARMACIST, STAFF_ROLES, canCreateRole } from './adminPermissions.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function publicRow(row) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
    crf: row.crf || '',
    active: Boolean(row.active),
    totp_enabled: Boolean(row.totp_enabled),
    last_login_at: row.last_login_at || null,
    created_at: row.created_at || null,
  };
}

/** Lista só os farmacêuticos (o dono não aparece aqui). */
export async function listPharmacists() {
  if (!hasDatabaseUrl()) {
    const rows = (getLocalStore().admin_users || []).filter((u) => STAFF_ROLES.includes(u.role));
    return { staff: rows.map(publicRow) };
  }
  const rows = await query(
    `SELECT id, name, email, role, crf, active, totp_enabled, last_login_at, created_at
     FROM admin_users WHERE role = ANY($1::text[]) ORDER BY created_at DESC`,
    [STAFF_ROLES]
  );
  return { staff: rows.map(publicRow) };
}

/**
 * Cria o acesso de um farmacêutico. Devolve a senha provisória UMA vez, para o dono repassar.
 * O farmacêutico deve ativar o 2FA no primeiro acesso.
 */
export async function createPharmacist({ name, email, crf, role = ROLE_PHARMACIST, admin }) {
  const cleanName = String(name || '').trim().slice(0, 120);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCrf = String(crf || '').trim().slice(0, 40);
  const cleanRole = STAFF_ROLES.includes(role) ? role : null;

  if (cleanName.length < 3) throw Object.assign(new Error('Informe o nome do funcionário.'), { status: 400 });
  if (!EMAIL_RE.test(cleanEmail)) throw Object.assign(new Error('E-mail inválido.'), { status: 400 });
  if (!cleanRole) throw Object.assign(new Error('Escolha um papel válido para o acesso.'), { status: 400 });
  if (!canCreateRole(admin, cleanRole)) {
    throw Object.assign(new Error('Seu papel não pode criar acessos com este perfil.'), { status: 403 });
  }
  if (cleanRole === ROLE_PHARMACIST && !cleanCrf) {
    throw Object.assign(new Error('Informe o CRF do farmacêutico.'), { status: 400 });
  }

  const tempPassword = crypto.randomBytes(9).toString('base64url');
  const passwordHash = hashPasswordScrypt(tempPassword);

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    if (!store.admin_users) store.admin_users = [];
    if (store.admin_users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw Object.assign(new Error('Já existe um usuário com este e-mail.'), { status: 409 });
    }
    const id = (store.admin_users.reduce((max, u) => Math.max(max, Number(u.id) || 0), 0) || 0) + 1;
    store.admin_users.push({
      id,
      name: cleanName,
      email: cleanEmail,
      password_hash: passwordHash,
      totp_secret_encrypted: '',
      totp_enabled: false,
      role: cleanRole,
      crf: cleanCrf,
      active: true,
      last_login_at: null,
      created_at: new Date().toISOString(),
    });
  } else {
    const exists = await query('SELECT id FROM admin_users WHERE LOWER(email) = $1 LIMIT 1', [cleanEmail]);
    if (exists.length) throw Object.assign(new Error('Já existe um usuário com este e-mail.'), { status: 409 });
    await query(
      `INSERT INTO admin_users (name, email, password_hash, totp_secret_encrypted, totp_enabled, role, active, crf)
       VALUES ($1, $2, $3, '', FALSE, $4, TRUE, $5)`,
      [cleanName, cleanEmail, passwordHash, cleanRole, cleanCrf]
    );
  }

  await logAudit({
    admin,
    action: 'create_staff',
    entityType: 'admin_user',
    entityId: cleanEmail,
    afterData: { name: cleanName, crf: cleanCrf, role: cleanRole },
  });

  return { ok: true, email: cleanEmail, temporary_password: tempPassword };
}

/** Desativa o acesso e encerra as sessões abertas do farmacêutico. */
export async function deactivatePharmacist({ id, admin }) {
  const numericId = Number(id);
  if (!numericId) throw Object.assign(new Error('Usuário inválido.'), { status: 400 });

  if (!hasDatabaseUrl()) {
    const user = (getLocalStore().admin_users || []).find((u) => Number(u.id) === numericId && STAFF_ROLES.includes(u.role));
    if (!user) throw Object.assign(new Error('Funcionário não encontrado.'), { status: 404 });
    user.active = false;
  } else {
    const rows = await query(
      'UPDATE admin_users SET active = FALSE WHERE id = $1 AND role = ANY($2::text[]) RETURNING email',
      [numericId, STAFF_ROLES]
    );
    if (!rows.length) throw Object.assign(new Error('Funcionário não encontrado.'), { status: 404 });
  }

  await revokeAllAdminSessions(numericId);
  await logAudit({ admin, action: 'deactivate_staff', entityType: 'admin_user', entityId: String(numericId) });
  return { ok: true };
}
