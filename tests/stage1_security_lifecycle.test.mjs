import test from 'node:test';
import assert from 'node:assert/strict';

import { createAdaptiveState, summarizeSession } from '../src/engine/adaptive.js';
import { aggregateProgress, buildProgressSvg, parseBackupJson } from '../src/engine/progress.js';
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
  assert.equal(parsed.sessions[0].summary.impulseControl, 100);
});
