import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resetLocalStore } from '../server/db/client.js';
import { getDutyStatus, saveDutyShift } from '../server/services/dutyShifts.js';
import { getDutyMessage, isFullDayDuty, resolveDutyNow } from '../src/utils/duty.js';
import { storeOpenStatus } from '../src/utils/storeHours.js';
import { getHomeData } from '../server/db/catalogRepo.js';

const admin = { id: 1, email: 'admin@teste.local', ip: '127.0.0.1' };
const shift24h = { duty_date: '2026-12-10', starts_at: '00:00', ends_at: '23:59', note: '' };

test('Plantão 24h — fica ativo até 23:59 e às 00:00', async () => {
  resetLocalStore();
  await saveDutyShift(shift24h, admin);
  // 23:59 de 10/12 em Brasília = 02:59 UTC de 11/12
  const lastMinute = await getDutyStatus(new Date('2026-12-11T02:59:30Z'));
  assert.equal(lastMinute.active_now, true);
  const midnight = await getDutyStatus(new Date('2026-12-10T03:00:00Z'));
  assert.equal(midnight.active_now, true);
});

test('Plantão 24h — navegador recalcula e mostra "24 horas"', () => {
  assert.equal(isFullDayDuty(shift24h), true);
  assert.equal(isFullDayDuty({ starts_at: '07:00', ends_at: '22:00' }), false);

  const on = resolveDutyNow({ today: shift24h }, new Date('2026-12-10T15:00:00Z'));
  assert.equal(on.state, 'active');
  assert.equal(on.fullDay, true);

  // cache antigo do dia anterior não deixa o plantão aceso
  const nextDay = resolveDutyNow({ today: shift24h }, new Date('2026-12-11T15:00:00Z'));
  assert.equal(nextDay.state, 'off');

  const evening = { duty_date: '2026-12-10', starts_at: '19:00', ends_at: '23:00' };
  assert.equal(resolveDutyNow({ today: evening }, new Date('2026-12-10T15:00:00Z')).state, 'later');
  assert.equal(resolveDutyNow({ today: evening }, new Date('2026-12-11T00:00:00Z')).state, 'active');
  assert.equal(resolveDutyNow(undefined).state, 'off');

  const msg = getDutyMessage({ today: shift24h, active_now: true });
  assert.match(msg.text, /24 horas/);
});

test('Horário da loja — aberto/fechado no fuso de Brasília', () => {
  const schema = ['Mo-Fr 07:00-19:00', 'Sa 07:00-12:00'];
  // quinta 10/12/2026 12:00 em Brasília
  assert.equal(storeOpenStatus(schema, new Date('2026-12-10T15:00:00Z')).isOpen, true);
  // sábado 12/12 13:00 → fechado, abre segunda
  const sat = storeOpenStatus(schema, new Date('2026-12-12T16:00:00Z'));
  assert.equal(sat.isOpen, false);
  assert.match(sat.label, /segunda às 7h/);
  // sexta 06:00 → abre hoje
  assert.match(storeOpenStatus(schema, new Date('2026-12-11T09:00:00Z')).label, /hoje às 7h/);
});

test('Mega loja — home entrega o catálogo completo', async () => {
  resetLocalStore();
  const home = await getHomeData();
  const kinds = new Set(home.sections.catalog.map((p) => p.product_kind));
  assert.ok(home.sections.catalog.length >= home.sections.formulas.length);
  assert.ok(kinds.has('floral') || kinds.has('homeopatia'));
});
