import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryState, generateMemoryRound, submitMemoryChoice } from '../src/engine/memory.js';
import { aggregateProgress, buildProgressSvg, parseBackupJson } from '../src/engine/progress.js';
import {
  getStageConfig,
  getUnlockedBiomeIds,
  getUnlockedCraftSkins,
} from '../src/engine/campaign.js';

test('memória de trabalho adapta tamanho da sequência suavemente (2–4 símbolos)', () => {
  const state = createMemoryState('adults');
  assert.equal(state.sequenceLength, 3);

  const seq = generateMemoryRound(state, () => 0.1);
  assert.equal(seq.length, 3);

  // Acertar toda a sequência eleva para 4 (máximo COGA)
  let res;
  for (const item of seq) {
    res = submitMemoryChoice(state, item.id);
  }
  assert.equal(res.status, 'round_correct');
  assert.equal(state.sequenceLength, 4);
  assert.equal(state.roundsCorrect, 1);

  // Erro gentil reduz de 4 para 3 sem punição
  const seq2 = generateMemoryRound(state, () => 0.1);
  const wrongId = seq2[0].id === 'star' ? 'diamond' : 'star';
  const retryRes = submitMemoryChoice(state, wrongId);
  assert.equal(retryRes.status, 'round_retry');
  assert.equal(state.sequenceLength, 3);
});

test('painel de evolução agrega sessões, calcula médias e gera SVG com faixa alvo 75–85%', () => {
  const sessions = [
    {
      date: '2026-11-30',
      durationSec: 180,
      summary: {
        selectiveAttention: 84,
        impulseControl: 90,
        navigationAccuracy: 80,
        dPrime: 2.1,
        peakSpeedRatio: 2.3,
        bossCaptures: 2,
      },
    },
    {
      date: '2026-11-29',
      durationSec: 120,
      summary: {
        selectiveAttention: 76,
        impulseControl: 80,
        navigationAccuracy: 74,
        dPrime: 1.7,
        peakSpeedRatio: 1.9,
        bossCaptures: 1,
      },
    },
  ];

  const agg = aggregateProgress(sessions);
  assert.equal(agg.totalSessions, 2);
  assert.equal(agg.avgSelective, 80);
  assert.equal(agg.avgImpulse, 85);
  assert.equal(agg.avgDPrime, 1.9);
  assert.equal(agg.bestPeakRatio, 2.3);
  assert.equal(agg.totalBossCaptures, 3);

  const svg = buildProgressSvg(agg.trendPoints);
  assert.ok(svg.includes('<svg'));
  assert.ok(svg.includes('75–85%'));
  assert.ok(svg.includes('calibração adaptativa'));
});

test('parseBackupJson valida e sanitiza backup local exportado', () => {
  const raw = JSON.stringify({
    selectedAge: 'teens',
    preferences: { lowStim: true },
    dailySeconds: { '2026-11-30': 240 },
    sessions: [{ id: '1', date: '2026-11-30' }],
  });
  const parsed = parseBackupJson(raw);
  assert.equal(parsed.selectedAge, 'teens');
  assert.equal(parsed.sessions.length, 1);
  assert.throws(() => parseBackupJson('invalido'));
});

test('fases infinitas mantêm Fase 1 e 2 limpas (0 trocas) e desbloqueiam mecânicas, biomas e naves progressivamente', () => {
  const s1 = getStageConfig(1);
  const s2 = getStageConfig(2);
  const s3 = getStageConfig(3);
  const s10 = getStageConfig(10);

  assert.equal(s1.ruleSwitches, 0);
  assert.equal(s2.ruleSwitches, 0);
  assert.equal(s3.ruleSwitches, 1);
  assert.equal(s10.ruleSwitches, 3);
  assert.ok(s10.speedScale > s3.speedScale && s3.speedScale > s1.speedScale);
  assert.ok(s10.unlock.label.includes('Fase 10'));

  assert.deepEqual(getUnlockedBiomeIds(1), ['river']);
  assert.ok(getUnlockedBiomeIds(6).includes('nebula'));
  assert.equal(getUnlockedCraftSkins(1).length, 1);
  assert.ok(getUnlockedCraftSkins(5).length >= 3);
});
