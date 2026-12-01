import test from 'node:test';
import assert from 'node:assert/strict';

import {
  MAX_DAILY_SECONDS_DAYS,
  MAX_DAILY_SECONDS_PER_DAY,
  parseBackupJson,
  sanitizeDailySeconds,
} from '../src/engine/progress.js';
import { addPlayedSeconds, getDefaultStore } from '../src/engine/storage.js';

function isoDateFromOffset(startIso, dayOffset) {
  const [y, m, d] = startIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + dayOffset));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

test('DOS-01: 370 datas preservam exatamente as 366 mais recentes', () => {
  const raw = {};
  for (let i = 0; i < 370; i += 1) {
    raw[isoDateFromOffset('2025-01-01', i)] = 60 + i;
  }

  const sanitized = sanitizeDailySeconds(raw);
  const keys = Object.keys(sanitized);
  assert.equal(keys.length, MAX_DAILY_SECONDS_DAYS);
  assert.equal(keys[0], isoDateFromOffset('2025-01-01', 4));
  assert.equal(keys[keys.length - 1], isoDateFromOffset('2025-01-01', 369));
  assert.equal(sanitized['2025-01-01'], undefined);
  assert.equal(sanitized['2025-01-04'], undefined);
  assert.equal(sanitized['2025-01-05'], 64);
});

test('DOS-02: o dia atual permanece presente mesmo quando havia 366 datas anteriores', () => {
  const raw = {};
  for (let i = 0; i < 366; i += 1) {
    raw[isoDateFromOffset('2025-11-30', i)] = 120;
  }
  const today = '2026-12-01';
  raw[today] = 300;

  const sanitized = sanitizeDailySeconds(raw);
  assert.equal(Object.keys(sanitized).length, 366);
  assert.equal(sanitized[today], 300);
  assert.equal(sanitized['2025-11-30'], undefined);
});

test('DOS-03: 2024-02-29 é aceito e datas inválidas (2025-02-29, 2026-02-30) são rejeitadas', () => {
  const sanitized = sanitizeDailySeconds({
    '2024-02-29': 180,
    '2025-02-29': 180,
    '2026-02-30': 240,
    '2026-13-01': 100,
    '2026-00-10': 100,
  });
  assert.equal(sanitized['2024-02-29'], 180);
  assert.equal(sanitized['2025-02-29'], undefined);
  assert.equal(sanitized['2026-02-30'], undefined);
  assert.equal(sanitized['2026-13-01'], undefined);
  assert.equal(sanitized['2026-00-10'], undefined);
});

test('DOS-04: transição de dezembro para janeiro mantém a ordenação cronológica', () => {
  const sanitized = sanitizeDailySeconds({
    '2026-01-02': 120,
    '2025-12-30': 60,
    '2026-01-01': 90,
    '2025-12-31': 75,
  });
  assert.deepEqual(Object.keys(sanitized), [
    '2025-12-30',
    '2025-12-31',
    '2026-01-01',
    '2026-01-02',
  ]);
});

test('DOS-05: valor diário acima do teto de 86.400s é limitado', () => {
  const sanitized = sanitizeDailySeconds({ '2026-12-01': 999999 });
  assert.equal(sanitized['2026-12-01'], MAX_DAILY_SECONDS_PER_DAY);

  const store = getDefaultStore('adults');
  const mins = addPlayedSeconds(store, 200000, new Date('2026-12-01T12:00:00Z'));
  assert.equal(store.dailySeconds['2026-12-01'], MAX_DAILY_SECONDS_PER_DAY);
  assert.equal(mins, Math.round(MAX_DAILY_SECONDS_PER_DAY / 60));
});

test('DOS-06: addPlayedSeconds() poda imediatamente ao inserir o 367º dia', () => {
  const store = getDefaultStore('kids');
  for (let i = 0; i < 366; i += 1) {
    store.dailySeconds[isoDateFromOffset('2025-11-30', i)] = 60;
  }
  assert.equal(Object.keys(store.dailySeconds).length, 366);

  const mins = addPlayedSeconds(store, 180, new Date('2026-12-01T12:00:00Z'));
  assert.equal(mins, 3);
  assert.equal(Object.keys(store.dailySeconds).length, 366);
  assert.equal(store.dailySeconds['2026-12-01'], 180);
  assert.equal(store.dailySeconds['2025-11-30'], undefined);
});

test('DOS-07: roundtrip exportação/importação conserva o mesmo conjunto de 366 dias', () => {
  const dailySeconds = {};
  for (let i = 0; i < 370; i += 1) {
    dailySeconds[isoDateFromOffset('2025-01-01', i)] = 120;
  }
  const firstPass = sanitizeDailySeconds(dailySeconds);
  const parsed = parseBackupJson(
    JSON.stringify({
      ageId: 'adults',
      dailySeconds: firstPass,
      sessions: [],
    })
  );
  assert.deepEqual(parsed.dailySeconds, firstPass);
  assert.equal(Object.keys(parsed.dailySeconds).length, 366);
});

test('Regressão #6: getTodayMinutes usa Math.floor (14 min 30 s não marca meta de 15 min como atingida)', async () => {
  const { getDailyDosageStatus, getTodayMinutes } = await import('../src/engine/storage.js');
  const store = getDefaultStore('kids');
  const day = new Date('2026-12-01T12:00:00Z');
  addPlayedSeconds(store, 14 * 60 + 30, day);
  assert.equal(getTodayMinutes(store, day), 14);
  assert.equal(getDailyDosageStatus(store, 15, day).reached, false);

  addPlayedSeconds(store, 30, day);
  assert.equal(getTodayMinutes(store, day), 15);
  assert.equal(getDailyDosageStatus(store, 15, day).reached, true);
});

