import test from 'node:test';
import assert from 'node:assert/strict';

import { AGE_PROFILES, pickDailyTip } from '../src/config/profiles.js';
import {
  didMeetStageCompletionCriteria,
  getStageConfig,
} from '../src/engine/campaign.js';
import { buildCelebrationViewModel } from '../src/engine/celebration.js';
import { getGoProbability } from '../src/engine/game.js';
import { parseBackupJson } from '../src/engine/progress.js';
import {
  getDefaultStore,
  recordCompletedSessionWithMeta,
  recordMemorySession,
  saveSessionMood,
  updateAdaptiveBaseline,
} from '../src/engine/storage.js';

const KIDS_FORBIDDEN_JARGON = [
  /controle inibitório/i,
  /flexibilidade cognitiva/i,
  /visuomotora/i,
  /atenção seletiva/i,
  /atenção sustentada/i,
  /estímulo/i,
  /calibração/i,
];

test('Etapa 14 (P1): textos de fase para kids (fases 1..25) têm zero jargão clínico e ruleSwitches=0 no Mundo 1', () => {
  for (let stage = 1; stage <= 25; stage += 1) {
    const cfg = getStageConfig(stage, 'kids');
    const combined = `${cfg.title} ${cfg.description} ${cfg.narrativeGoal}`;
    for (const pattern of KIDS_FORBIDDEN_JARGON) {
      assert.ok(
        !pattern.test(combined),
        `Fase ${stage} para kids contém jargão proibido (${pattern}): "${combined}"`
      );
    }
    if (stage <= 5) {
      assert.equal(cfg.ruleSwitches, 0, `kids deve ter 0 trocas no Mundo 1 (Fase ${stage})`);
    }
  }

  const adultStage1 = getStageConfig(1, 'adults');
  assert.ok(adultStage1.title.startsWith('Etapa 1'), 'adults deve usar título sóbrio');
});

test('Etapa 14 (P2): didMeetStageCompletionCriteria bloqueia progressão AFK (0 estímulos ou 0 interações)', () => {
  assert.equal(
    didMeetStageCompletionCriteria(
      { targetsShown: 0, distractorsShown: 0, hits: 0, falseAlarms: 0, zonesHit: 0 },
      true
    ),
    false
  );
  assert.equal(
    didMeetStageCompletionCriteria(
      { targetsShown: 5, distractorsShown: 5, hits: 0, falseAlarms: 0, zonesHit: 0 },
      true
    ),
    false
  );
  assert.equal(
    didMeetStageCompletionCriteria(
      { targetsShown: 5, distractorsShown: 5, hits: 1, falseAlarms: 0, zonesHit: 0 },
      false
    ),
    false
  );
  assert.equal(
    didMeetStageCompletionCriteria(
      { targetsShown: 5, distractorsShown: 5, hits: 3, falseAlarms: 0, zonesHit: 4 },
      true
    ),
    true
  );
});

test('Etapa 14 (P2): buildCelebrationViewModel reflete bossCaptures=0, isReplay e encerramento sem participação mínima', () => {
  const noBoss = buildCelebrationViewModel({
    profileId: 'kids',
    stage: 2,
    completedFully: true,
    bossCaptures: 0,
  });
  assert.ok(!noBoss.subtitle.includes('Guardião alcançado'));

  const replayWorld = buildCelebrationViewModel({
    profileId: 'kids',
    stage: 5,
    completedFully: true,
    bossCaptures: 1,
    isReplay: true,
  });
  assert.ok(!replayWorld.nextDestination.includes('Uma nova expedição aguarda'));

  const afk = buildCelebrationViewModel({
    profileId: 'kids',
    stage: 1,
    completedFully: true,
    metParticipationCriteria: false,
  });
  assert.equal(afk.unlockText, null);
  assert.ok(afk.subtitle.includes('Tudo bem'));
});

test('Etapa 14 (P3): dosagem de duração para kids exclui 5 min (300s)', () => {
  assert.deepEqual(AGE_PROFILES.kids.allowedDurationsSec, [60, 180, 240]);
  assert.ok(!AGE_PROFILES.kids.allowedDurationsSec.includes(300));
  assert.ok(AGE_PROFILES.adults.allowedDurationsSec.includes(300));
});

test('Etapa 14 (D-014, D-015, D-016, D-017): Memória local, dailyTip curado, mood 1 toque, Go/No-Go progressivo e continuidade adaptativa', () => {
  // D-014: memória local + roundtrip backup
  const store = getDefaultStore('adults');
  const mem = recordMemorySession(store, { level: 4, roundsCompleted: 2 });
  assert.ok(mem && store.memoryHistory.length === 1);
  const restored = parseBackupJson(JSON.stringify(store));
  assert.equal(restored.memoryHistory.length, 1);
  assert.equal(restored.memoryHistory[0].level, 4);

  // D-015: dailyTip sem repetição imediata + mood 1 toque
  const t1 = pickDailyTip('kids', 0);
  assert.notEqual(t1.index, 0);
  const rec = recordCompletedSessionWithMeta(store, {
    durationSec: 180,
    summary: { targetsShown: 6, distractorsShown: 6, selectiveAttention: 85, impulseControl: 85 },
  });
  const moodRes = saveSessionMood(store, rec.sessionId, 'calm');
  assert.equal(moodRes.ok, true);
  assert.equal(store.sessions[0].moodAfter, 'calm');

  // D-016: proporção Go/No-Go progressiva mantendo >= 35% distratores
  assert.equal(getGoProbability(1, 'kids'), 0.5);
  assert.equal(getGoProbability(5, 'adults'), 0.5);
  assert.ok(getGoProbability(12, 'kids') <= 0.6);
  assert.ok(getGoProbability(12, 'adults') <= 0.65);

  // D-017: continuidade adaptativa conservadora [1.0, 1.12]
  const s1 = updateAdaptiveBaseline(store, { selectiveAttention: 90, impulseControl: 90 }, true);
  assert.ok(s1 > 1.0 && s1 <= 1.12);
  for (let i = 0; i < 10; i += 1) {
    updateAdaptiveBaseline(store, { selectiveAttention: 95, impulseControl: 95 }, true);
  }
  assert.equal(store.preferences.adaptiveBaselineScale, 1.12);
  const sLow = updateAdaptiveBaseline(store, { selectiveAttention: 50, impulseControl: 50 }, true);
  assert.ok(sLow >= 1.0 && sLow < 1.12);
});

test('Auditoria Bloco 3: pickDailyTip aceita rng determinístico e respeita não repetição do último índice', () => {
  const first = pickDailyTip('kids', -1, () => 0);
  const last = pickDailyTip('kids', -1, () => 0.99);
  assert.equal(first.index, 0);
  assert.equal(last.index, AGE_PROFILES.kids.copy.dailyTips.length - 1);

  const skipZero = pickDailyTip('kids', 0, () => 0);
  assert.equal(skipZero.index, 1);
  assert.equal(skipZero.text, AGE_PROFILES.kids.copy.dailyTips[1]);
});
