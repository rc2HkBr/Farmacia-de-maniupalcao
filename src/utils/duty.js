// Helpers for the pharmacy on-duty schedule ("plantão").
// Pure functions: safe to call with undefined settings (old cache).

export function formatDutyDate(dateStr) {
  if (!dateStr) return '';
  return new Date(`${dateStr}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
}

export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [hours, minutes] = String(hhmm).split(':');
  const h = Number(hours);
  if (!Number.isFinite(h)) return '';
  return Number(minutes) > 0 ? `${h}h${String(minutes).padStart(2, '0')}` : `${h}h`;
}

/** Plantão que cobre o dia inteiro (cadastrado como 00:00 às 23:59). */
export function isFullDayDuty(shift) {
  return Boolean(shift && shift.starts_at === '00:00' && shift.ends_at === '23:59');
}

function brazilClock(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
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

/**
 * Recalcula o status no navegador, para que uma resposta em cache não deixe
 * o plantão aceso (ou apagado) fora de hora. Aceita settings.duty antigo.
 * Retorna { state: 'active' | 'later' | 'off', shift, next, fullDay }.
 */
export function resolveDutyNow(duty, now = new Date()) {
  const { date, time } = brazilClock(now);
  const candidates = [duty?.today, duty?.next].filter(Boolean);
  const today = candidates.find((s) => s.duty_date === date) || null;
  const next = candidates.find((s) => s.duty_date > date) || null;
  if (today) {
    const fullDay = isFullDayDuty(today);
    const endsOk = time < today.ends_at || today.ends_at === '23:59';
    if (time >= today.starts_at && endsOk) return { state: 'active', shift: today, next, fullDay };
    if (time < today.starts_at) return { state: 'later', shift: today, next, fullDay };
  }
  return { state: 'off', shift: null, next, fullDay: isFullDayDuty(next) };
}

function withNote(text, note) {
  const clean = typeof note === 'string' ? note.trim() : '';
  return clean ? `${text} — ${clean}` : text;
}

// Returns null or { tone: 'active' | 'today' | 'next', text }.
export function getDutyMessage(duty) {
  const today = duty?.today;
  if (today && duty.active_now) {
    return {
      tone: 'active',
      text: withNote(
        isFullDayDuty(today)
          ? 'Farmácia de plantão 24 horas hoje'
          : `Farmácia de plantão hoje até ${formatTime(today.ends_at)}`,
        today.note,
      ),
    };
  }
  if (today) {
    return {
      tone: 'today',
      text: withNote(
        `Plantão hoje das ${formatTime(today.starts_at)} às ${formatTime(today.ends_at)}`,
        today.note,
      ),
    };
  }
  const next = duty?.next;
  if (next) {
    return {
      tone: 'next',
      text: `Próximo plantão: ${formatDutyDate(next.duty_date)}, das ${formatTime(next.starts_at)} às ${formatTime(next.ends_at)}`,
    };
  }
  return null;
}

/**
 * Só em desenvolvimento: ?plantao=24h | ?plantao=noite | ?plantao=off simula
 * a escala para conferir o visual. Em produção devolve `duty` sem mudanças.
 */
export function withDevDutyPreview(duty) {
  if (!import.meta.env?.DEV || typeof window === 'undefined') return duty;
  const mode = new URLSearchParams(window.location.search).get('plantao');
  if (!mode) return duty;
  const { date } = brazilClock();
  if (mode === '24h') return { today: { duty_date: date, starts_at: '00:00', ends_at: '23:59', note: 'Escala de plantão de Unaí' } };
  if (mode === 'noite') return { today: { duty_date: date, starts_at: '23:58', ends_at: '23:59', note: '' } };
  return { today: null, next: null };
}
