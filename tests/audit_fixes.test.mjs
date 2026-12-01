import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

import { AGE_PROFILES } from '../src/config/profiles.js';
import {
  activateBossChase,
  computeDPrime,
  createAdaptiveState,
  getEffectiveSpeed,
  recordStimulusOutcome,
  recordZoneEvent,
} from '../src/engine/adaptive.js';
import {
  addCrewMember,
  createCrewRegistry,
  removeCrewMember,
} from '../src/engine/crew.js';
import { FocusGameEngine } from '../src/engine/game.js';
import {
  aggregateProgress,
  buildExpeditionProgress,
  parseBackupJson,
} from '../src/engine/progress.js';
import {
  getDefaultStore,
  recordCompletedSession,
  saveRegistry,
} from '../src/engine/storage.js';
import { CRAFT_SKINS, getStageConfig, getUnlockedBiomeIds, STAGES_PER_WORLD } from '../src/engine/campaign.js';

test('Auditoria: ESLint passa sem erros em src/, sw.js, scripts/ e tests/', () => {
  const candidates = ['./node_modules/.bin/eslint', 'eslint'];
  let bin = null;
  for (const cand of candidates) {
    try {
      execFileSync(cand, ['--version'], { stdio: 'ignore' });
      bin = cand;
      break;
    } catch {
      // tenta próximo candidato
    }
  }
  if (!bin) return;
  const out = execFileSync(bin, ['src', 'sw.js', 'scripts', 'tests'], { encoding: 'utf8' });
  assert.ok(!out.includes(' error '), `ESLint retornou erros:\n${out}`);
});

test('Auditoria Bug 2: parseBackupJson preserva progresso completo (currentStage, badges, ageId, interests, totals) e sanitiza preferences', () => {
  const original = {
    ageId: 'adults',
    ageConfirmed: true,
    currentStage: 12,
    badges: ['Explorador do Vale', 'Guardião das Nuvens'],
    interests: ['space', 'animals'],
    seenCuriosities: ['cur-1'],
    preferences: {
      lowStim: true,
      durationSec: 240,
      dailyLimitMin: 20,
      selectedBiomeId: 'nebula',
      craftSkinId: 'solar',
      pilotId: 'none',
      maliciousKey: '<script>alert(1)</script>',
    },
    totals: { sessions: 60, seconds: 10800, bossCaptures: 60 },
    dailySeconds: { '2026-11-30': 300 },
    sessions: [],
  };

  const restored = parseBackupJson(JSON.stringify(original));
  assert.equal(restored.currentStage, 12);
  assert.equal(restored.ageId, 'adults');
  assert.deepEqual(restored.badges, ['Explorador do Vale', 'Guardião das Nuvens']);
  assert.deepEqual(restored.interests, ['space', 'animals']);
  assert.equal(restored.preferences.lowStim, true);
  assert.equal(restored.preferences.durationSec, 240);
  assert.equal(restored.preferences.dailyLimitMin, 20);
  assert.equal(restored.preferences.maliciousKey, undefined);
  assert.equal(restored.totals.sessions, 60);
  assert.equal(restored.totals.bossCaptures, 60);
});

test('Auditoria Bug 5 + melhoria: contadores acumulados ultrapassam 40 sessões e sessões sem estímulos não poluem o histórico', () => {
  const store = getDefaultStore('kids');
  for (let i = 0; i < 60; i += 1) {
    recordCompletedSession(store, {
      durationSec: 180,
      summary: { targetsShown: 10, distractorsShown: 5, bossCaptures: 1 },
    });
  }
  assert.equal(store.sessions.length, 40);
  const agg = aggregateProgress(store.sessions, store.totals);
  const exp = buildExpeditionProgress(store);
  assert.equal(agg.totalSessions, 60);
  assert.equal(agg.totalBossCaptures, 60);
  assert.equal(exp.guardiansReached, 60);

  // Sessão encerrada no tutorial (0 estímulos) não deve ser gravada nem empurrar histórico
  const prevFirstId = store.sessions[0].id;
  recordCompletedSession(store, {
    durationSec: 5,
    summary: { targetsShown: 0, distractorsShown: 0, bossCaptures: 0 },
  });
  assert.equal(store.sessions[0].id, prevFirstId);
  assert.equal(store.totals.sessions, 60);
});

test('Auditoria Bug 6: escada Go/No-Go 75-85% controla a velocidade exclusivamente (zonas não saturam speed)', () => {
  const runSim = (accuracy) => {
    const state = createAdaptiveState(AGE_PROFILES.adults);
    for (let i = 0; i < 20; i += 1) {
      // Navegação perfeita em todas as zonas
      recordZoneEvent(state, true);
      recordZoneEvent(state, true);
      const isHit = Math.floor((i + 1) * accuracy) > Math.floor(i * accuracy);
      recordStimulusOutcome(state, isHit ? 'hit' : 'omission', isHit ? 400 : null);
    }
    return state.speed;
  };

  const speedLow = runSim(0.55);
  const speedMid = runSim(0.8);
  const speedHigh = runSim(0.95);
  assert.ok(speedLow < AGE_PROFILES.adults.initialSpeed, `55% deveria desacelerar, obteve ${speedLow}`);
  assert.ok(speedHigh > AGE_PROFILES.adults.initialSpeed, `95% deveria acelerar, obteve ${speedHigh}`);
  assert.ok(speedLow < speedMid && speedMid < speedHigh);
});

test('Auditoria Bug 11: computeDPrime retorna null quando falta alvo ou distrator', () => {
  assert.equal(computeDPrime(0, 0, 0, 5), null);
  assert.equal(computeDPrime(5, 5, 0, 0), null);
  assert.equal(computeDPrime(0, 0, 0, 0), null);
  assert.equal(typeof computeDPrime(4, 5, 1, 5), 'number');
});

test('Auditoria Histerese: bossLockOn entra em 0.72, mantém em 0.65, sai abaixo de 0.62 e sem salto brusco de velocidade', () => {
  const state = createAdaptiveState(AGE_PROFILES.kids);
  activateBossChase(state);

  state.bossProximity = 0.71;
  const speedBefore = getEffectiveSpeed(state);
  recordZoneEvent(state, true); // cruza >= 0.72
  assert.equal(state.bossLockOn, true);
  const speedAfter = getEffectiveSpeed(state);
  assert.ok(
    speedAfter - speedBefore < 0.08,
    `Transição de velocidade deve ser suave (< 0.08), obteve ${(speedAfter - speedBefore).toFixed(3)}`
  );

  // Mantém lock-on em 0.65 (histerese)
  state.bossProximity = 0.70;
  recordZoneEvent(state, false); // -0.055 => 0.645 >= 0.62
  assert.equal(state.bossLockOn, true);

  // Sai do lock-on abaixo de 0.62
  recordZoneEvent(state, false); // -0.055 => 0.59 < 0.62
  assert.equal(state.bossLockOn, false);
});

test('Auditoria Bug 9: timer de captura do Guardião pausa junto com a Pausa Segura e não dispara sobreposto', () => {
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
  const fakeCanvas = {
    getContext: () => fakeCtx,
    getBoundingClientRect: () => ({ width: 390, height: 700, left: 0, top: 0 }),
    addEventListener: noop,
    removeEventListener: noop,
  };
  let switchCalls = 0;
  const engine = new FocusGameEngine(fakeCanvas, {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(3),
    onPhaseChange: (phase) => {
      if (phase === 'rule_switch') switchCalls += 1;
    },
  });
  engine.running = true;
  engine.phase = 'mission';
  engine.paused = false;
  engine.pendingBossSwitchMs = 850;

  // Pausa Segura aberta: update() não roda
  engine.setPaused(true);
  assert.equal(switchCalls, 0);

  // Retoma e avança 900ms no loop
  engine.setPaused(false);
  engine.update(900);
  assert.equal(switchCalls, 1);
  engine.destroy();
});

test('Auditoria LGPD + Cota: removeCrewMember apaga tripulante local e saveRegistry reporta QuotaExceededError', () => {
  let reg = createCrewRegistry();
  const r1 = addCrewMember(reg, { alias: 'Ana', ageId: 'kids' });
  const r2 = addCrewMember(r1.registry, { alias: 'Beto', ageId: 'adults' });
  reg = r2.registry;

  const del = removeCrewMember(reg, r2.entry.id);
  assert.equal(del.ok, true);
  assert.equal(del.registry.list.length, 1);
  assert.equal(del.registry.activeId, r1.entry.id);

  const fullStorage = {
    setItem() {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    },
  };
  const saveRes = saveRegistry(del.registry, fullStorage);
  assert.equal(saveRes.ok, false);
  assert.equal(saveRes.error, 'quota_exceeded');
});

test('Auditoria PWA/HTML/Fonte única: viewport permite zoom, manifest tem ícones, duração 240s existe e unlocks derivam de FIXED_STAGES', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(!html.includes('user-scalable=no'), 'Viewport não pode bloquear zoom (WCAG 1.4.4)');
  assert.ok(html.includes('value="240"'), 'Select de duração deve incluir 240s (4 min)');
  assert.ok(html.includes('id="select-daily-limit"'), 'Teto diário deve ser configurável');
  assert.ok(html.includes('rel="apple-touch-icon"'), 'apple-touch-icon deve estar declarado');

  const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'manifest deve declarar ícones');

  assert.equal(STAGES_PER_WORLD, 5);
  assert.equal(CRAFT_SKINS.find((c) => c.id === 'comet')?.unlockedAtStage, 2);
  assert.deepEqual(getUnlockedBiomeIds(6), ['river', 'clouds', 'forest', 'nebula']);
});
