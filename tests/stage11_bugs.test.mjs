import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { AGE_PROFILES } from '../src/config/profiles.js';
import {
  activateBossChase,
  createAdaptiveState,
  recordStimulusOutcome,
} from '../src/engine/adaptive.js';
import { pickCuriosity } from '../src/data/curiosities.js';
import { FocusGameEngine } from '../src/engine/game.js';
import { aggregateProgress } from '../src/engine/progress.js';
import {
  getDefaultStore,
  loadRegistry,
  recordCompletedSessionWithMeta,
} from '../src/engine/storage.js';
import { getStageConfig } from '../src/engine/campaign.js';

function createFakeCanvas() {
  const noop = () => {};
  const fakeCtx = {
    setTransform: noop,
    clearRect: noop,
    save: noop,
    restore: noop,
    fillRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    arc: noop,
    ellipse: noop,
    roundRect: noop,
    fillText: noop,
    measureText: () => ({ width: 50 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };
  return {
    getContext: () => fakeCtx,
    getBoundingClientRect: () => ({ width: 390, height: 700, left: 0, top: 0 }),
    addEventListener: noop,
    removeEventListener: noop,
  };
}

test('Etapa 11: recordCompletedSessionWithMeta retorna null para sessão com 0 estímulos e ID único quando gravada', () => {
  const store = getDefaultStore('adults');
  const r1 = recordCompletedSessionWithMeta(store, {
    durationSec: 180,
    summary: { targetsShown: 8, distractorsShown: 6, bossCaptures: 1 },
  });
  assert.equal(r1.recorded, true);
  assert.ok(typeof r1.sessionId === 'string' && r1.sessionId.includes('_'));

  const r0 = recordCompletedSessionWithMeta(store, {
    durationSec: 5,
    summary: { targetsShown: 0, distractorsShown: 0, bossCaptures: 0 },
  });
  assert.equal(r0.recorded, false);
  assert.equal(r0.sessionId, null);
  assert.equal(store.sessions.length, 1);
});

test('Etapa 11: escada adaptativa 75-85% sem integral windup (10 acertos não saturam kids, recuperação não desacelera)', () => {
  const state = createAdaptiveState(AGE_PROFILES.kids);
  for (let i = 0; i < 10; i += 1) {
    recordStimulusOutcome(state, 'hit', 420);
  }
  assert.ok(
    state.speed < AGE_PROFILES.kids.maxSpeed,
    `Kids não deve saturar maxSpeed (${AGE_PROFILES.kids.maxSpeed}) em 10 acertos, obteve ${state.speed}`
  );

  // 3 erros + 1 acerto desacelera 1 vez; próximos 4 acertos não devem desacelerar novamente
  const recState = createAdaptiveState(AGE_PROFILES.adults);
  recordStimulusOutcome(recState, 'omission', null);
  recordStimulusOutcome(recState, 'omission', null);
  recordStimulusOutcome(recState, 'omission', null);
  recordStimulusOutcome(recState, 'hit', 410);
  const speedAfterDip = recState.speed;
  recState.focusShiftActive = false;

  for (let i = 0; i < 4; i += 1) {
    recordStimulusOutcome(recState, 'hit', 400);
  }
  assert.ok(recState.speed >= speedAfterDip);
  assert.equal(recState.focusShiftActive, false);
});

test('Etapa 11: handleKeyDown não intercepta Space/Enter em botões do HUD e ignora setas quando pausado', () => {
  const engine = new FocusGameEngine(createFakeCanvas(), {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(1),
  });
  engine.running = true;
  engine.phase = 'mission';
  engine.paused = false;

  let prevented = false;
  let targetActionCalls = 0;
  engine.triggerTargetAction = () => {
    targetActionCalls += 1;
  };

  engine.handleKeyDown({
    key: 'Enter',
    repeat: false,
    target: { tagName: 'BUTTON' },
    preventDefault: () => {
      prevented = true;
    },
  });
  assert.equal(prevented, false);
  assert.equal(targetActionCalls, 0);

  engine.setPaused(true);
  engine.handleKeyDown({ key: 'ArrowLeft', repeat: false, target: {} });
  assert.equal(engine.keys.left, false);
  engine.destroy();
});

test('Etapa 11: captura do Guardião por correct_rejection (spec.z >= 1.0) dispara triggerBossCaptureFx e pendingBossSwitchMs', () => {
  const engine = new FocusGameEngine(createFakeCanvas(), {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(3),
  });
  engine.running = true;
  engine.phase = 'mission';
  engine.paused = false;
  activateBossChase(engine.adaptive);
  engine.adaptive.bossProximity = 0.85;
  engine.adaptive.bossLockOn = true;
  engine.adaptive.bossCharge = 0.96;

  let fxCalls = 0;
  engine.triggerBossCaptureFx = () => {
    fxCalls += 1;
  };

  // Coloca um distrator prestes a expirar (spec.z >= 1.0)
  const targetId = engine.getCurrentTarget().id;
  engine.activeSpecimen = {
    specimen: { id: targetId === 'star' ? 'circle' : 'star' },
    lane: 0,
    z: 0.99,
    spawnedAt: performance.now() - 500,
    resolved: false,
    screenX: 100,
    screenY: 100,
  };

  engine.update(100);
  assert.equal(fxCalls, 1);
  assert.equal(engine.pendingBossSwitchMs, 850);
  engine.destroy();
});

test('Etapa 11: aggregateProgress retorna bestPeakRatio null quando sessões não têm peakSpeedRatio numérico', () => {
  const agg = aggregateProgress([
    { durationSec: 180, summary: { selectiveAttention: 80, peakSpeedRatio: null } },
  ]);
  assert.equal(agg.bestPeakRatio, null);
});

test('Etapa 11: loadRegistry migração v1->v2 preserva defaults de preferences e arrays', () => {
  const fakeStorage = {
    data: {
      trilha_do_foco_state_v1: JSON.stringify({
        selectedAge: 'teens',
        currentStage: 4,
        preferences: { lowStim: true },
        sessions: [],
      }),
    },
    getItem(k) {
      return this.data[k] || null;
    },
    setItem(k, v) {
      this.data[k] = v;
    },
  };
  const reg = loadRegistry(fakeStorage);
  assert.equal(reg.list.length, 1);
  assert.equal(reg.list[0].data.preferences.lowStim, true);
  assert.equal(reg.list[0].data.preferences.craftSkinId, 'classic');
  assert.ok(Array.isArray(reg.list[0].data.badges));
  assert.ok(Array.isArray(reg.list[0].data.interests) && reg.list[0].data.interests.length > 0);
});

test('Etapa 11: pickCuriosity sinaliza poolExhausted e evita repetir imediatamente a última curiosidade', () => {
  const seen = ['dinos_1', 'dinos_2'];
  for (let i = 0; i < 10; i += 1) {
    const picked = pickCuriosity({ interests: ['dinos'], profileId: 'kids', seenIds: seen });
    assert.equal(picked.poolExhausted, true);
    assert.equal(picked.id, 'dinos_1');
  }
});

test('Etapa 11: HTML e CSS corrigem acessibilidade do input de backup, tokens CSS e .btn:disabled', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  const css = fs.readFileSync('src/styles.css', 'utf8');
  assert.ok(!html.includes('id="input-import-json" type="file" accept="application/json" hidden'));
  assert.ok(html.includes('id="input-import-json" class="sr-only"'));
  assert.ok(!css.includes('var(--surface-alt)'));
  assert.ok(!css.includes('var(--muted)'));
  assert.ok(css.includes('.btn:disabled'));
  assert.ok(css.includes('textarea:focus-visible'));
});
