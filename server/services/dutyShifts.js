/**
 * Escala de plantão. O admin cadastra os dias (e horários) em que a farmácia
 * está de plantão; a vitrine recebe o status pronto em `settings.duty`
 * (ver getHomeData) e mostra o aviso só no dia.
 *
 * Datas e horas são sempre no fuso de Brasília (America/Sao_Paulo).
 */
import { hasDatabaseUrl, query, getLocalStore } from '../db/client.js';
import { logAudit } from './adminService.js';

const TIME_ZONE = 'America/Sao_Paulo';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_NOTE = 140;

/** { date: 'YYYY-MM-DD', time: 'HH:MM' } no fuso de Brasília. */
export function brazilNow(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function toDateString(value) {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value || '').slice(0, 10);
}

function normalize(row) {
  return {
    id: row.id,
    duty_date: toDateString(row.duty_date),
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    note: row.note || '',
  };
}

export function validateDutyShiftInput(input = {}) {
  const duty_date = String(input.duty_date || '').trim();
  const starts_at = String(input.starts_at || '07:00').trim();
  const ends_at = String(input.ends_at || '22:00').trim();
  const note = String(input.note || '').trim().slice(0, MAX_NOTE);

  if (!DATE_RE.test(duty_date) || Number.isNaN(Date.parse(`${duty_date}T12:00:00Z`))) {
    throw new Error('Informe a data do plantão no formato AAAA-MM-DD.');
  }
  if (!TIME_RE.test(starts_at) || !TIME_RE.test(ends_at)) {
    throw new Error('Informe os horários no formato HH:MM (ex.: 07:00 e 22:00).');
  }
  if (ends_at <= starts_at) {
    throw new Error('O horário de término precisa ser depois do início.');
  }
  return { duty_date, starts_at, ends_at, note };
}

/** Lista plantões a partir de `fromDate` (padrão: hoje), em ordem de data. */
export async function listDutyShifts({ fromDate = brazilNow().date, limit = 120 } = {}) {
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    return (store.duty_shifts || [])
      .filter((s) => s.duty_date >= fromDate)
      .sort((a, b) => a.duty_date.localeCompare(b.duty_date))
      .slice(0, limit)
      .map(normalize);
  }
  const rows = await query(
    'SELECT id, duty_date, starts_at, ends_at, note FROM duty_shifts WHERE duty_date >= $1 ORDER BY duty_date ASC LIMIT $2',
    [fromDate, limit],
  );
  return rows.map(normalize);
}

/** Cria ou atualiza o plantão de uma data (uma linha por dia). */
export async function saveDutyShift(input, admin) {
  const data = validateDutyShiftInput(input);
  let saved;

  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    store.duty_shifts = store.duty_shifts || [];
    const existing = store.duty_shifts.find((s) => s.duty_date === data.duty_date);
    if (existing) {
      Object.assign(existing, data);
      saved = existing;
    } else {
      const id = store.duty_shifts.reduce((max, s) => Math.max(max, s.id), 0) + 1;
      saved = { id, ...data, created_by: admin?.email || '', created_at: new Date().toISOString() };
      store.duty_shifts.push(saved);
    }
  } else {
    const rows = await query(
      `INSERT INTO duty_shifts (duty_date, starts_at, ends_at, note, created_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (duty_date) DO UPDATE
         SET starts_at = EXCLUDED.starts_at, ends_at = EXCLUDED.ends_at, note = EXCLUDED.note
       RETURNING id, duty_date, starts_at, ends_at, note`,
      [data.duty_date, data.starts_at, data.ends_at, data.note, admin?.email || ''],
    );
    saved = rows[0];
  }

  const result = normalize(saved);
  await logAudit({ admin, action: 'save_duty_shift', entityType: 'duty_shift', entityId: result.duty_date, afterData: result });
  return result;
}

export async function deleteDutyShift(id, admin) {
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) throw new Error('Plantão inválido.');

  let removed = null;
  if (!hasDatabaseUrl()) {
    const store = getLocalStore();
    const index = (store.duty_shifts || []).findIndex((s) => s.id === numericId);
    if (index >= 0) [removed] = store.duty_shifts.splice(index, 1);
  } else {
    const rows = await query('DELETE FROM duty_shifts WHERE id = $1 RETURNING id, duty_date, starts_at, ends_at, note', [numericId]);
    removed = rows[0] || null;
  }
  if (!removed) throw new Error('Plantão não encontrado.');

  const result = normalize(removed);
  await logAudit({ admin, action: 'delete_duty_shift', entityType: 'duty_shift', entityId: result.duty_date, beforeData: result });
  return result;
}

/**
 * Status para a vitrine:
 * - today: plantão de hoje (ou null)
 * - active_now: true se agora está dentro do horário do plantão de hoje
 * - next: próximo plantão futuro (depois de hoje), para "Próximo plantão: 12/12"
 */
export async function getDutyStatus(now = new Date()) {
  const { date, time } = brazilNow(now);
  const upcoming = await listDutyShifts({ fromDate: date, limit: 2 });
  const today = upcoming.find((s) => s.duty_date === date) || null;
  const next = upcoming.find((s) => s.duty_date > date) || null;
  // 23:59 conta como "até o fim do dia" (plantão 24 horas = 00:00 às 23:59).
  const active_now = Boolean(
    today && time >= today.starts_at && (time < today.ends_at || today.ends_at === '23:59'),
  );
  return { today, active_now, next };
}
