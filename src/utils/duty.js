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
      text: withNote(`Farmácia de plantão hoje até ${formatTime(today.ends_at)}`, today.note),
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
