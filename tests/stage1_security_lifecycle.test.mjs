import test from 'node:test';
import assert from 'node:assert/strict';

import { createAdaptiveState, summarizeSession } from '../src/engine/adaptive.js';
import { aggregateProgress } from '../src/engine/progress.js';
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
