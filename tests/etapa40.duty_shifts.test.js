import test from 'node:test';
import assert from 'node:assert/strict';

import { resetLocalStore } from '../server/db/client.js';
import { getHomeData } from '../server/db/catalogRepo.js';
import {
  brazilNow,
  deleteDutyShift,
  getDutyStatus,
  listDutyShifts,
  saveDutyShift,
  validateDutyShiftInput,
} from '../server/services/dutyShifts.js';

const admin = { id: 1, email: 'admin@teste.local', ip: '127.0.0.1' };

test('Plantão — brazilNow usa o fuso de Brasília', () => {
  // 02:30 UTC de 10/12 ainda é 09/12 às 23:30 em Brasília (UTC-3)
  const { date, time } = brazilNow(new Date('2026-12-10T02:30:00Z'));
  assert.equal(date, '2026-12-09');
  assert.equal(time, '23:30');
});

test('Plantão — validação de data e horário', () => {
  assert.throws(() => validateDutyShiftInput({ duty_date: '10/12/2026' }), /AAAA-MM-DD/);
  assert.throws(() => validateDutyShiftInput({ duty_date: '2026-12-10', starts_at: '25:00' }), /HH:MM/);
  assert.throws(() => validateDutyShiftInput({ duty_date: '2026-12-10', starts_at: '22:00', ends_at: '07:00' }), /depois/);
  assert.deepEqual(validateDutyShiftInput({ duty_date: '2026-12-10' }), {
    duty_date: '2026-12-10', starts_at: '07:00', ends_at: '22:00', note: '',
  });
});

test('Plantão — admin cadastra, o status do dia aparece na vitrine e some ao excluir', async () => {
  resetLocalStore();
  const now = new Date('2026-12-10T15:00:00Z'); // 12:00 em Brasília
  const today = brazilNow(now).date;

  const saved = await saveDutyShift({ duty_date: today, starts_at: '07:00', ends_at: '22:00', note: 'Plantão municipal' }, admin);
  await saveDutyShift({ duty_date: '2026-12-20', starts_at: '08:00', ends_at: '20:00' }, admin);

  // um dia = uma linha: salvar de novo a mesma data atualiza
  await saveDutyShift({ duty_date: today, starts_at: '07:00', ends_at: '23:00', note: 'Plantão municipal' }, admin);
  const all = await listDutyShifts({ fromDate: '2026-01-01' });
  assert.equal(all.length, 2);

  const status = await getDutyStatus(now);
  assert.equal(status.today.duty_date, today);
  assert.equal(status.today.ends_at, '23:00');
  assert.equal(status.active_now, true);
  assert.equal(status.next.duty_date, '2026-12-20');

  // fora do horário: tem plantão hoje, mas não está ativo agora
  const late = await getDutyStatus(new Date('2026-12-11T02:30:00Z')); // 23:30 de 10/12
  assert.equal(late.active_now, false);

  await deleteDutyShift(saved.id, admin);
  const after = await getDutyStatus(now);
  assert.equal(after.today, null);
  assert.equal(after.active_now, false);
});

test('Plantão — getHomeData entrega settings.duty para a vitrine', async () => {
  resetLocalStore();
  const home = await getHomeData();
  assert.ok('duty' in home.settings);
  assert.equal(home.settings.duty.active_now, false);
});
