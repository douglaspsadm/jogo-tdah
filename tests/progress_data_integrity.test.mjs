import test from 'node:test';
import assert from 'node:assert/strict';

import { computeDPrime } from '../src/engine/adaptive.js';
import {
  parseBackupJson,
  sanitizeSessionRecord,
} from '../src/engine/progress.js';
import { getDefaultStore, recordMemorySession } from '../src/engine/storage.js';

test('MET-01: 1/10 sempre resulta em 10%, independentemente do percentual importado', () => {
  const rec = sanitizeSessionRecord({
    date: '2026-12-01',
    durationSec: 120,
    summary: {
      hits: 1,
      targetsShown: 10,
      selectiveAttention: 100,
      correctRejections: 2,
      distractorsShown: 8,
      impulseControl: 99,
      zonesHit: 3,
      zonesTotal: 10,
      navigationAccuracy: 100,
    },
  });
  assert.equal(rec.summary.selectiveAttention, 10);
  assert.equal(rec.summary.impulseControl, 25);
  assert.equal(rec.summary.navigationAccuracy, 30);
});

test('MET-02: zero denominador resulta em null', () => {
  const rec = sanitizeSessionRecord({
    date: '2026-12-01',
    durationSec: 60,
    summary: {
      hits: 0,
      targetsShown: 0,
      selectiveAttention: 100,
      correctRejections: 0,
      distractorsShown: 0,
      impulseControl: 100,
      zonesHit: 0,
      zonesTotal: 0,
      navigationAccuracy: 100,
    },
  });
  assert.equal(rec.summary.selectiveAttention, null);
  assert.equal(rec.summary.impulseControl, null);
  assert.equal(rec.summary.navigationAccuracy, null);
  assert.equal(rec.summary.dPrime, null);
});

test('MET-03: contador ausente não é inferido a partir de percentual importado', () => {
  const rec = sanitizeSessionRecord({
    date: '2026-12-01',
    durationSec: 60,
    summary: {
      selectiveAttention: 92,
      impulseControl: 88,
      navigationAccuracy: 75,
      dPrime: 2.4,
    },
  });
  assert.equal(rec.summary.hits, null);
  assert.equal(rec.summary.targetsShown, null);
  assert.equal(rec.summary.selectiveAttention, null);
  assert.equal(rec.summary.impulseControl, null);
  assert.equal(rec.summary.navigationAccuracy, null);
  assert.equal(rec.summary.dPrime, null);
});

test('MET-04: dPrime importado adulterado é recalculado a partir dos contadores', () => {
  const rec = sanitizeSessionRecord({
    date: '2026-12-01',
    durationSec: 180,
    summary: {
      hits: 8,
      targetsShown: 10,
      falseAlarms: 2,
      correctRejections: 8,
      distractorsShown: 10,
      dPrime: 4.99,
    },
  });
  const expected = computeDPrime(8, 10, 2, 10);
  assert.equal(rec.summary.dPrime, expected);
  assert.notEqual(rec.summary.dPrime, 4.99);
});

test('MET-05: amostra abaixo do mínimo produz dPrime: null mesmo com dPrime adulterado no JSON', () => {
  const rec = sanitizeSessionRecord({
    date: '2026-12-01',
    durationSec: 60,
    summary: {
      hits: 3,
      targetsShown: 3,
      falseAlarms: 0,
      correctRejections: 3,
      distractorsShown: 3,
      dPrime: 3.1,
    },
  });
  assert.equal(rec.summary.dPrime, null);
});

test('MET-06: backup parseado nunca apresenta percentual divergente de n/N', () => {
  const parsed = parseBackupJson(
    JSON.stringify({
      ageId: 'adults',
      sessions: [
        {
          date: '2026-12-01',
          durationSec: 180,
          summary: {
            hits: 1,
            targetsShown: 10,
            selectiveAttention: 100,
            correctRejections: 1,
            distractorsShown: 4,
            falseAlarms: 3,
            impulseControl: 100,
            zonesHit: 2,
            zonesTotal: 5,
            navigationAccuracy: 95,
          },
        },
      ],
    })
  );
  const sm = parsed.sessions[0].summary;
  assert.equal(sm.selectiveAttention, Math.round((sm.hits / sm.targetsShown) * 100));
  assert.equal(sm.impulseControl, Math.round((sm.correctRejections / sm.distractorsShown) * 100));
  assert.equal(sm.navigationAccuracy, Math.round((sm.zonesHit / sm.zonesTotal) * 100));
});

test('P2 (Memória): três rodadas corretas gravam três entradas unitárias cuja agregação soma 3, não 6', () => {
  const store = getDefaultStore('kids');
  recordMemorySession(store, { level: 3, roundsCompleted: 1 });
  recordMemorySession(store, { level: 4, roundsCompleted: 1 });
  recordMemorySession(store, { level: 5, roundsCompleted: 1 });

  assert.equal(store.memoryHistory.length, 3);
  assert.deepEqual(
    store.memoryHistory.map((m) => m.roundsCompleted),
    [1, 1, 1]
  );
  const totalRounds = store.memoryHistory.reduce((sum, m) => sum + m.roundsCompleted, 0);
  const bestLevel = Math.max(...store.memoryHistory.map((m) => m.level));
  assert.equal(totalRounds, 3);
  assert.equal(bestLevel, 5);
});

test('Regressão #7: sanitizeMemoryHistory rejeita datas impossíveis como 2026-02-30 e aceita 2024-02-29', async () => {
  const { sanitizeMemoryHistory } = await import('../src/engine/progress.js');
  const cleaned = sanitizeMemoryHistory([
    { id: 'm1', date: '2026-02-30', level: 3, roundsCompleted: 1 },
    { id: 'm2', date: '2024-02-29', level: 4, roundsCompleted: 1 },
  ]);
  assert.equal(cleaned[0].date, '');
  assert.equal(cleaned[1].date, '2024-02-29');
});

