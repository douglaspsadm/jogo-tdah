import test from 'node:test';
import assert from 'node:assert/strict';

import { createAdaptiveState, summarizeSession } from '../src/engine/adaptive.js';
import {
  aggregateProgress,
  buildProgressSvg,
  parseBackupJson,
  sanitizeSessionRecord,
} from '../src/engine/progress.js';
import { AGE_PROFILES } from '../src/config/profiles.js';

test('summarizeSession preserva null quando não há observações suficientes', () => {
  const state = createAdaptiveState(AGE_PROFILES.kids);
  const summary = summarizeSession(state);

  assert.equal(summary.navigationAccuracy, null);
  assert.equal(summary.selectiveAttention, null);
  assert.equal(summary.impulseControl, null);
  assert.equal(summary.avgReactionMs, null);
  assert.equal(summary.rtVariabilityMs, null);
});

test('aggregateProgress preserva null quando sessões não possuem métricas numéricas', () => {
  const agg = aggregateProgress([
    {
      date: '2026-11-30',
      durationSec: 30,
      summary: {
        navigationAccuracy: null,
        selectiveAttention: null,
        impulseControl: null,
        dPrime: null,
        bossCaptures: 0,
      },
    },
  ]);

  assert.equal(agg.totalSessions, 1);
  assert.equal(agg.avgNavigation, null);
  assert.equal(agg.avgSelective, null);
  assert.equal(agg.avgImpulse, null);
  assert.equal(agg.avgDPrime, null);
  assert.equal(agg.trendPoints[0].selective, null);
  assert.equal(agg.trendPoints[0].impulse, null);
});

test('buildProgressSvg omite pontos null e nunca plota 0% falso quando faltam observações', () => {
  const onlyNulls = buildProgressSvg([
    { index: 1, date: '2026-11-29', selective: null, impulse: null },
    { index: 2, date: '2026-11-30', selective: null, impulse: null },
  ]);
  assert.match(onlyNulls, /Dados insuficientes/);
  assert.ok(!onlyNulls.includes('<polyline'));

  const mixed = buildProgressSvg([
    { index: 1, date: '2026-11-28', selective: 80, impulse: null },
    { index: 2, date: '2026-11-29', selective: null, impulse: 85 },
    { index: 3, date: '2026-11-30', selective: 90, impulse: 90 },
  ]);
  assert.ok(mixed.includes('<svg'));
  // y=132.0 corresponderia a 0% (padY=18 + usableH=114); nenhum ponto válido aqui é 0%
  assert.ok(!mixed.includes(',132.0'));
});

test('parseBackupJson sanitiza sessões importadas e preserva null em métricas ausentes', () => {
  const raw = JSON.stringify({
    selectedAge: 'adults',
    dailySeconds: { '2026-11-30': 180, invalido: -10 },
    sessions: [
      {
        date: '2026-11-30',
        biome: '<img src=x onerror=alert(1)>',
        durationSec: 120,
        summary: { selectiveAttention: null, impulseControl: 150, bossCaptures: 1 },
      },
      'lixo-nao-objeto',
    ],
  });
  const parsed = parseBackupJson(raw);
  assert.equal(parsed.dailySeconds['2026-11-30'], 180);
  assert.equal(parsed.dailySeconds.invalido, undefined);
  assert.equal(parsed.sessions.length, 1);
  assert.equal(parsed.sessions[0].summary.selectiveAttention, null);
  assert.equal(parsed.sessions[0].summary.impulseControl, null);
});

test('parseBackupJson bloqueia prototype pollution (__proto__, constructor, prototype) sem poluir Object.prototype', () => {
  const maliciousRaw =
    '{"__proto__":{"polluted":true},"constructor":{"prototype":{"hacked":true}},"prototype":{"x":1},' +
    '"selectedAge":"adults","preferences":{"__proto__":{"pollutedPref":true},"lowStim":true},' +
    '"dailySeconds":{"__proto__":999,"2026-12-01":120}}';

  const parsed = parseBackupJson(maliciousRaw);
  assert.equal(({}).polluted, undefined);
  assert.equal(({}).hacked, undefined);
  assert.equal(({}).pollutedPref, undefined);
  assert.equal(Object.hasOwn(parsed, '__proto__'), false);
  assert.equal(Object.hasOwn(parsed, 'constructor'), false);
  assert.equal(Object.hasOwn(parsed, 'prototype'), false);
  assert.equal(Object.hasOwn(parsed.preferences, '__proto__'), false);
  assert.equal(Object.hasOwn(parsed.dailySeconds, '__proto__'), false);
  assert.equal(parsed.preferences.lowStim, true);
  assert.equal(parsed.dailySeconds['2026-12-01'], 120);
});

test('sanitizeSessionRecord e parseBackupJson aplicam invariantes relacionais e anulam percentuais com denominador zero', () => {
  const clamped = sanitizeSessionRecord({
    date: '2026-12-01',
    durationSec: 180,
    summary: {
      hits: 15,
      omissions: 4,
      targetsShown: 10,
      correctRejections: 6,
      falseAlarms: 7,
      distractorsShown: 8,
      zonesHit: 12,
      zonesTotal: 5,
    },
  });
  assert.equal(clamped.summary.hits, 10);
  assert.equal(clamped.summary.omissions, 0);
  assert.equal(clamped.summary.correctRejections, 6);
  assert.equal(clamped.summary.falseAlarms, 2);
  assert.equal(clamped.summary.zonesHit, 5);

  const partial = sanitizeSessionRecord({
    date: '2026-12-01',
    durationSec: 120,
    summary: { hits: 7, omissions: 6, targetsShown: 10 },
  });
  assert.equal(partial.summary.hits, 7);
  assert.equal(partial.summary.omissions, 3);

  const zeroDenRaw = JSON.stringify({
    sessions: [
      {
        date: '2026-12-01',
        durationSec: 60,
        summary: {
          hits: 3,
          omissions: 2,
          targetsShown: 0,
          selectiveAttention: 90,
          correctRejections: 4,
          falseAlarms: 1,
          distractorsShown: 0,
          impulseControl: 80,
          zonesHit: 2,
          zonesTotal: 0,
          navigationAccuracy: 100,
        },
      },
      {
        date: '2026-12-01',
        durationSec: 60,
        summary: {
          selectiveAttention: 85,
          impulseControl: 120,
        },
      },
    ],
  });
  const parsed = parseBackupJson(zeroDenRaw);
  const zeroSummary = parsed.sessions[0].summary;
  assert.equal(zeroSummary.hits, 0);
  assert.equal(zeroSummary.omissions, 0);
  assert.equal(zeroSummary.selectiveAttention, null);
  assert.equal(zeroSummary.correctRejections, 0);
  assert.equal(zeroSummary.falseAlarms, 0);
  assert.equal(zeroSummary.impulseControl, null);
  assert.equal(zeroSummary.zonesHit, 0);
  assert.equal(zeroSummary.navigationAccuracy, null);

  // M-01: sem contadores de numerador/denominador, não aproveita percentuais importados
  const legacySummary = parsed.sessions[1].summary;
  assert.equal(legacySummary.targetsShown, null);
  assert.equal(legacySummary.distractorsShown, null);
  assert.equal(legacySummary.selectiveAttention, null);
  assert.equal(legacySummary.impulseControl, null);
});
