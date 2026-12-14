/**
 * Permissões por papel do painel admin.
 *
 * - owner (boss): acesso total.
 * - mantenedor: acesso total (quem mantém o sistema). Vê receitas, integrações e auditoria.
 * - gerente: opera a loja (vendas, pedidos, logística, produtos, preços, cupons, caixa, frete, plantão),
 *   vê fiscal. Não vê equipe, integrações, auditoria nem chaves.
 * - vendedor: atende e vende. Vê pedidos, caixa, plantão e o resumo de vendas, mas sem margem nem custo.
 * - farmaceutico: confere receitas, libera orçamento e acompanha pedidos de manipulação.
 *
 * A checagem é feita no servidor (cada endpoint chama canAccess). Esconder a aba na tela é só conforto.
 * O papel 'owner' é o boss. Não há tabela de papéis no banco: a coluna admin_users.role é texto livre.
 */

export const ROLE_OWNER = 'owner';
export const ROLE_MAINTAINER = 'mantenedor';
export const ROLE_MANAGER = 'gerente';
export const ROLE_SELLER = 'vendedor';
export const ROLE_PHARMACIST = 'farmaceutico';

/** Papéis que podem ser criados na tela de Equipe (o dono é o próprio boss, não é criado ali). */
export const STAFF_ROLES = [ROLE_PHARMACIST, ROLE_SELLER, ROLE_MANAGER, ROLE_MAINTAINER];

/** Quem pode criar cada papel. Só dono e mantenedor gerenciam a equipe. */
const CAN_CREATE_ROLE = {
  [ROLE_OWNER]: new Set(STAFF_ROLES),
  [ROLE_MAINTAINER]: new Set(STAFF_ROLES),
  [ROLE_MANAGER]: new Set(),
};

const AREAS_BY_ROLE = {
  [ROLE_OWNER]: '*',
  [ROLE_MAINTAINER]: '*',
  [ROLE_MANAGER]: new Set([
    'dashboard', 'prescriptions', 'orders', 'products', 'import', 'upload', 'pdv', 'abc', 'shipping',
    'duty', 'marketing', 'fiscal', 'settings', 'ajuda', 'auth',
  ]),
  [ROLE_SELLER]: new Set(['dashboard', 'orders', 'pdv', 'duty', 'ajuda', 'auth']),
  [ROLE_PHARMACIST]: new Set(['prescriptions', 'orders', 'auth']),
};

const TAB_IDS_BY_ROLE = {
  [ROLE_MANAGER]: [
    'dashboard', 'prescriptions', 'orders', 'logistics', 'products', 'import', 'fiscal', 'pdv',
    'abc', 'shipping', 'duty', 'marketing', 'ajuda',
  ],
  [ROLE_SELLER]: ['dashboard', 'orders', 'logistics', 'pdv', 'duty', 'ajuda'],
  [ROLE_PHARMACIST]: ['prescriptions', 'orders'],
};

/** Abas visíveis para um papel restrito. Dono e mantenedor não têm restrição (retorna null). */
export function restrictedTabIdsFor(role) {
  return TAB_IDS_BY_ROLE[role] || null;
}

export function canAccess(admin, area) {
  if (!admin) return false;
  const allowed = AREAS_BY_ROLE[admin.role];
  if (allowed === '*') return true;
  return Boolean(allowed && allowed.has(area));
}

export function assertCan(admin, area) {
  if (!canAccess(admin, area)) {
    throw Object.assign(new Error('Sem permissão para esta área.'), { status: 403 });
  }
}

/** Pode criar um usuário com este papel? */
export function canCreateRole(admin, role) {
  if (!admin) return false;
  if (admin.role === ROLE_OWNER || admin.role === ROLE_MAINTAINER) return STAFF_ROLES.includes(role);
  return Boolean(CAN_CREATE_ROLE[admin.role]?.has(role));
}

/** Vê margem e custo? Só dono, mantenedor e gerente. */
export function canSeeMargin(admin) {
  return admin?.role === ROLE_OWNER || admin?.role === ROLE_MAINTAINER || admin?.role === ROLE_MANAGER;
}

/** Abas que o farmacêutico enxerga no menu do painel (mantido por compatibilidade). */
export const PHARMACIST_TAB_IDS = ['prescriptions', 'orders'];
