// "Aberto agora / Fechado" a partir de brand.hours.schema
// (formato schema.org: ['Mo-Fr 07:00-19:00', 'Sa 07:00-12:00']), no fuso de Brasília.

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const DAY_LABEL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function expandDays(spec) {
  return spec.split(',').flatMap((part) => {
    const [a, b] = part.split('-');
    const start = DAYS.indexOf(a);
    const end = b ? DAYS.indexOf(b) : start;
    if (start < 0 || end < 0) return [];
    const out = [];
    for (let d = start; ; d = (d + 1) % 7) {
      out.push(d);
      if (d === end) break;
    }
    return out;
  });
}

export function parseOpeningHours(schema = []) {
  const week = Array.from({ length: 7 }, () => []);
  for (const line of schema) {
    const [days, range] = String(line).trim().split(/\s+/);
    if (!days || !range) continue;
    const [from, to] = range.split('-');
    for (const d of expandDays(days)) week[d].push({ from, to });
  }
  return week;
}

function brazilNow(now) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { day: DAYS.indexOf(parts.weekday.slice(0, 2)), time: `${parts.hour}:${parts.minute}` };
}

const fmt = (hhmm) => {
  const [h, m] = hhmm.split(':');
  return Number(m) ? `${Number(h)}h${m}` : `${Number(h)}h`;
};

/** { isOpen, label } — ex.: "Aberto agora · fecha às 19h" / "Fechado · abre segunda às 7h". */
export function storeOpenStatus(schema, now = new Date()) {
  const week = parseOpeningHours(schema);
  if (!week.some((d) => d.length)) return { isOpen: false, label: '' };
  const { day, time } = brazilNow(now);
  const current = week[day].find((r) => time >= r.from && time < r.to);
  if (current) return { isOpen: true, label: `Aberto agora · fecha às ${fmt(current.to)}` };

  const laterToday = week[day].find((r) => time < r.from);
  if (laterToday) return { isOpen: false, label: `Fechado · abre hoje às ${fmt(laterToday.from)}` };
  for (let i = 1; i <= 7; i += 1) {
    const d = (day + i) % 7;
    if (week[d].length) {
      const when = i === 1 ? 'amanhã' : DAY_LABEL[d];
      return { isOpen: false, label: `Fechado · abre ${when} às ${fmt(week[d][0].from)}` };
    }
  }
  return { isOpen: false, label: 'Fechado' };
}
