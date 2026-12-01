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
  getLastStorageLoadStatus,
  loadRegistry,
  recordCompletedSession,
  recordCompletedSessionWithMeta,
  recordMemorySession,
  saveRegistry,
} from '../src/engine/storage.js';
import { CRAFT_SKINS, getStageConfig, getUnlockedBiomeIds, STAGES_PER_WORLD } from '../src/engine/campaign.js';

test('Auditoria: ESLint passa sem erros em src/, sw.js, scripts/ e tests/', (t) => {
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
  if (!bin) {
    t.skip('ESLint não instalado neste ambiente');
    return;
  }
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

test('Auditoria Bloco 1: loadRegistry coloca JSON corrompido em quarentena, recupera backup _bak e reporta status', () => {
  const storeMap = new Map();
  const mockStorage = {
    getItem: (k) => (storeMap.has(k) ? storeMap.get(k) : null),
    setItem: (k, v) => {
      storeMap.set(k, String(v));
    },
    removeItem: (k) => {
      storeMap.delete(k);
    },
  };

  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Luna', ageId: 'kids' });
  saveRegistry(r1.registry, mockStorage);
  const r2 = addCrewMember(r1.registry, { alias: 'Theo', ageId: 'teens' });
  // Segundo save grava a cópia íntegra anterior em trilha_do_foco_crew_v2_bak
  saveRegistry(r2.registry, mockStorage);
  assert.ok(storeMap.has('trilha_do_foco_crew_v2_bak'));

  // Corrompe a chave principal
  const corruptRaw = '{"activeId":"broken",';
  storeMap.set('trilha_do_foco_crew_v2', corruptRaw);

  const recovered = loadRegistry(mockStorage);
  assert.equal(storeMap.get('trilha_do_foco_crew_v2_corrupt'), corruptRaw);
  assert.equal(recovered.list.length, 1);
  assert.equal(recovered.list[0].alias, 'Luna');
  assert.deepEqual(getLastStorageLoadStatus(), {
    status: 'recovered_from_backup',
    hadCorruptData: true,
  });

  // Sem backup válido, retorna registro limpo mas mantém quarentena e sinaliza status corrupt
  storeMap.delete('trilha_do_foco_crew_v2_bak');
  const fallback = loadRegistry(mockStorage);
  assert.equal(fallback.list.length, 0);
  assert.equal(storeMap.get('trilha_do_foco_crew_v2_corrupt'), corruptRaw);
  assert.deepEqual(getLastStorageLoadStatus(), {
    status: 'corrupt',
    hadCorruptData: true,
  });
});

test('Auditoria Bloco 1: loadRegistry aplica schema estrito e limites em payload adulterado no localStorage', () => {
  const sessions50 = Array.from({ length: 50 }, (_, i) => ({
    id: `s_${i}`,
    date: '2026-12-01',
    durationSec: 60,
    summary: { targetsShown: 10, hits: 12, distractorsShown: 5, correctRejections: 4, falseAlarms: 3, bossCaptures: 1 },
  }));
  const memory25 = Array.from({ length: 25 }, (_, i) => ({
    id: `m_${i}`,
    date: '2026-12-01',
    level: 99,
    roundsCompleted: 2,
  }));

  const tamperedList = [
    'lixo-nao-objeto',
    ...Array.from({ length: 8 }, (_, idx) => ({
      id: `crew_${idx}`,
      alias: `   Tripulante ${idx}   `,
      avatar: '🦊',
      data: {
        ageId: idx === 0 ? 'adults' : 'invalido',
        currentStage: -5,
        interests: ['invalido'],
        badges: ['A', 'A', 123, 'B'],
        preferences: {
          lowStim: true,
          dailyLimitMin: 999,
          maliciousKey: '<script>alert(1)</script>',
        },
        dailySeconds: {
          '2026-12-01': 120.7,
          invalido: 50,
          '2026-12-02': -10,
        },
        totals: { sessions: 1, seconds: 10, bossCaptures: 0 },
        sessions: idx === 0 ? sessions50 : [],
        memoryHistory: idx === 0 ? memory25 : [],
      },
    })),
  ];

  const rawPayload = JSON.stringify({ activeId: 'crew_0', list: tamperedList });
  const mockStorage = {
    getItem: (k) => (k === 'trilha_do_foco_crew_v2' ? rawPayload : null),
    setItem: () => {},
  };

  const reg = loadRegistry(mockStorage);
  assert.deepEqual(getLastStorageLoadStatus(), { status: 'ok', hadCorruptData: false });
  assert.equal(reg.list.length, 6);
  assert.equal(reg.activeId, 'crew_0');

  const first = reg.list[0];
  assert.equal(first.alias, 'Tripulante 0');
  assert.equal(first.data.currentStage, 1);
  assert.deepEqual(first.data.interests, ['space', 'animals']);
  assert.deepEqual(first.data.badges, ['A', 'B']);
  assert.equal(first.data.preferences.lowStim, true);
  assert.equal(first.data.preferences.dailyLimitMin, 60);
  assert.equal(first.data.preferences.maliciousKey, undefined);
  assert.equal(first.data.dailySeconds['2026-12-01'], 121);
  assert.equal(first.data.dailySeconds.invalido, undefined);
  assert.equal(first.data.dailySeconds['2026-12-02'], undefined);
  assert.equal(first.data.sessions.length, 40);
  assert.equal(first.data.sessions[0].summary.hits, 10);
  assert.equal(first.data.sessions[0].summary.falseAlarms, 1);
  assert.equal(first.data.memoryHistory.length, 20);
  assert.equal(first.data.memoryHistory[0].level, 12);
  assert.equal(first.data.totals.sessions, 40);
  assert.equal(first.data.totals.seconds, 2400);
  assert.equal(first.data.totals.bossCaptures, 40);
});

test('Auditoria Bloco 1: loadRegistry e saveRegistry tratam SecurityError sem lançar exceção', () => {
  const makeSecurityError = () => {
    const err = new Error('Storage blocked');
    err.name = 'SecurityError';
    return err;
  };
  const blockedStorage = {
    getItem() {
      throw makeSecurityError();
    },
    setItem() {
      throw makeSecurityError();
    },
  };

  const loaded = loadRegistry(blockedStorage);
  assert.deepEqual(loaded, { activeId: null, list: [] });
  assert.deepEqual(getLastStorageLoadStatus(), {
    status: 'security_error',
    hadCorruptData: false,
  });

  const saved = saveRegistry(loaded, blockedStorage);
  assert.equal(saved.ok, false);
  assert.equal(saved.error, 'security_error');
});

test('Auditoria Bloco 1: recordCompletedSessionWithMeta e recordMemorySession geram IDs seguros sem colisão', () => {
  const store = getDefaultStore('adults');
  const sessionIds = new Set();
  for (let i = 0; i < 25; i += 1) {
    const res = recordCompletedSessionWithMeta(store, {
      durationSec: 120,
      summary: { targetsShown: 8, distractorsShown: 4, bossCaptures: 0 },
    });
    assert.equal(res.recorded, true);
    assert.equal(typeof res.sessionId, 'string');
    assert.ok(res.sessionId.startsWith('ses_') && res.sessionId.length > 10);
    sessionIds.add(res.sessionId);
  }
  assert.equal(sessionIds.size, 25);

  const memIds = new Set();
  for (let i = 0; i < 20; i += 1) {
    const entry = recordMemorySession(store, { level: 3, roundsCompleted: 2 });
    assert.equal(typeof entry.id, 'string');
    assert.ok(entry.id.startsWith('mem_') && entry.id.length > 10);
    memIds.add(entry.id);
  }
  assert.equal(memIds.size, 20);
});

test('Auditoria Bloco 5: createScreenController dispara hooks onExit isolados por tela e gerencia topbar/modais', async () => {
  const { createScreenController } = await import('../src/ui/screen-controller.js');

  const makeScreenNode = () => {
    const classes = new Set();
    return {
      classList: {
        toggle: (cls, force) => {
          if (force) classes.add(cls);
          else classes.delete(cls);
        },
        contains: (cls) => classes.has(cls),
      },
    };
  };

  const screens = {
    age: makeScreenNode(),
    prep: makeScreenNode(),
    game: makeScreenNode(),
    memory: makeScreenNode(),
  };
  const topbar = { hidden: true };
  const modalA = { hidden: true };
  const modalB = { hidden: true };

  let memoryExits = 0;
  let gameExits = 0;
  let beforeNavCalls = 0;

  const controller = createScreenController({
    screens,
    topbar,
    modals: [modalA, modalB],
    onBeforeNavigate: () => {
      beforeNavCalls += 1;
    },
    onExitByScreen: {
      memory: () => {
        memoryExits += 1;
      },
      game: () => {
        gameExits += 1;
      },
    },
  });

  controller.navigateTo('age');
  assert.equal(controller.getActiveScreen(), 'age');
  assert.equal(topbar.hidden, true);
  assert.equal(memoryExits, 0);
  assert.equal(gameExits, 0);

  controller.navigateTo('memory');
  assert.equal(topbar.hidden, false);
  assert.equal(memoryExits, 0);
  assert.equal(gameExits, 0);

  // Sair de memory só dispara cleanup de memory (não de game)
  controller.navigateTo('game');
  assert.equal(memoryExits, 1);
  assert.equal(gameExits, 0);
  assert.equal(topbar.hidden, true);

  // Sair de game só dispara cleanup de game (não de memory)
  controller.navigateTo('prep');
  assert.equal(memoryExits, 1);
  assert.equal(gameExits, 1);
  assert.equal(topbar.hidden, false);
  assert.equal(beforeNavCalls, 4);

  assert.equal(controller.isAnyModalOpen(), false);
  modalA.hidden = false;
  assert.equal(controller.isAnyModalOpen(), true);
});

test('Auditoria Bloco 1 (Motor): teclado, pointer, tilt e ALVO zeram inactivityMs ([C-01])', () => {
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
    arcTo: noop,
    ellipse: noop,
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
  const engine = new FocusGameEngine(fakeCanvas, {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(1, 'kids'),
    tiltEnabled: true,
  });
  engine.phase = 'mission';
  engine.paused = false;

  engine.inactivityMs = 15000;
  engine.handleKeyDown({ key: 'ArrowLeft', repeat: false, preventDefault: noop });
  assert.equal(engine.inactivityMs, 0);

  engine.inactivityMs = 15000;
  engine.handlePointerDown({ clientX: 195 });
  assert.equal(engine.inactivityMs, 0);

  engine.inactivityMs = 15000;
  engine.handlePointerMove({ clientX: 210 });
  assert.equal(engine.inactivityMs, 0);

  engine.inactivityMs = 15000;
  engine.triggerTargetAction();
  assert.equal(engine.inactivityMs, 0);

  engine.destroy();
});

test('Auditoria Bloco 1 (Motor): render() com feedbackBanner funciona sem ctx.roundRect ([A-01])', () => {
  let arcToCalls = 0;
  const noop = () => {};
  const fakeCtxNoRoundRect = {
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
    arcTo: () => {
      arcToCalls += 1;
    },
    ellipse: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    fillText: noop,
    measureText: () => ({ width: 60 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };
  const fakeCanvas = {
    getContext: () => fakeCtxNoRoundRect,
    getBoundingClientRect: () => ({ width: 390, height: 700, left: 0, top: 0 }),
    addEventListener: noop,
    removeEventListener: noop,
  };
  const engine = new FocusGameEngine(fakeCanvas, {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(1, 'kids'),
  });
  engine.width = 390;
  engine.height = 700;
  engine.feedbackBanner = { text: 'Foco certeiro!', color: '#34D399', timerMs: 800 };

  assert.doesNotThrow(() => engine.render());
  assert.equal(arcToCalls, 4);
  engine.destroy();
});

test('Auditoria Bloco 1 (Motor): getEffectiveSpeed é pura e não muta peakSpeed ([M-01])', async () => {
  const { recordEffectiveSpeedPeak } = await import('../src/engine/adaptive.js');
  const state = createAdaptiveState(AGE_PROFILES.adults);
  state.speed = 1.2;
  const peakBefore = state.metrics.peakSpeed;
  const eff = getEffectiveSpeed(state);
  assert.equal(eff, 1.2);
  assert.equal(state.metrics.peakSpeed, peakBefore);

  recordEffectiveSpeedPeak(state);
  assert.equal(state.metrics.peakSpeed, 1.2);
});

test('Auditoria Bloco 1 (Motor): janela de avanço de estímulo respeita maxSpecimenAdvanceRate de kids ([A-02])', () => {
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
    arcTo: noop,
    ellipse: noop,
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
  const engine = new FocusGameEngine(fakeCanvas, {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(1, 'kids'),
  });
  engine.phase = 'mission';
  engine.paused = false;
  engine.adaptive.speed = 1.5; // 0.38 + 1.5 * 0.44 = 1.04 > 0.78 (teto kids)
  engine.activeSpecimen = {
    specimen: engine.getCurrentTarget(),
    lane: 0,
    z: 0.1,
    spawnedAt: performance.now(),
    resolved: false,
    screenX: 195,
    screenY: 200,
  };

  engine.update(500); // 0.5s * 0.78 = 0.39 -> z = 0.49
  assert.ok(
    Math.abs(engine.activeSpecimen.z - 0.49) < 0.01,
    `Esperado z ~= 0.49 com teto kids 0.78, obteve ${engine.activeSpecimen.z}`
  );
  engine.destroy();
});

test('Auditoria Bloco 1 (Motor): sem penalização dupla em 2 falsos alarmes no 4º estímulo do bloco ([M-08])', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  state.speed = 0.9;
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'false_alarm', 300);
  // 4º estímulo fecha bloco com 50% (< 75%) E é o 2º falso alarme consecutivo
  recordStimulusOutcome(state, 'false_alarm', 300);

  // Deve aplicar apenas a redução da escada (-0.085 -> 0.815), não -0.085 - 0.06 (0.755)
  assert.equal(state.speed, 0.815);
  assert.equal(state.focusShiftActive, true);
  assert.equal(state.focusShiftTimerMs, 5500);
  assert.equal(state.consecutiveImpulsive, 0);
});
