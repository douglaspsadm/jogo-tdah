import test from 'node:test';
import assert from 'node:assert/strict';
import { AGE_PROFILES } from '../src/config/profiles.js';
import { pickCuriosity, CURIOSITIES } from '../src/data/curiosities.js';
import {
  consumeBossCaptureIfReady,
  createAdaptiveState,
  getPaceInfo,
  summarizeSession,
} from '../src/engine/adaptive.js';
import { FocusGameEngine } from '../src/engine/game.js';
import { aggregateProgress, parseBackupJson } from '../src/engine/progress.js';
import {
  applyImportedBackupToMemberData,
  saveRegistry,
} from '../src/engine/storage.js';

function createStubCanvas() {
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    stroke() {},
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    fillText() {},
    measureText: () => ({ width: 80 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    translate() {},
    rotate() {},
    scale() {},
    drawImage() {},
    setLineDash() {},
    quadraticCurveTo() {},
  };
  return {
    width: 800,
    height: 600,
    clientWidth: 800,
    clientHeight: 600,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    getContext: () => ctx,
    addEventListener() {},
    removeEventListener() {},
  };
}

function createSilentAudio() {
  return {
    playZoneHit() {},
    playTargetHit() {},
    playGentleNudge() {},
    playRuleSwitch() {},
    playComplete() {},
    setMuted() {},
  };
}

test('Rodada 3 [C-01]: FocusGameEngine.setPaused(false) não despausa em intro2 nem rule_switch', () => {
  const engine = new FocusGameEngine(createStubCanvas(), {
    profile: AGE_PROFILES.teens,
    stageConfig: { stage: 3, ruleSwitches: 1, speedScale: 1.0 },
    audio: createSilentAudio(),
  });
  engine.phase = 'intro2';
  engine.paused = true;
  engine.setPaused(false);
  assert.equal(engine.paused, true);

  engine.phase = 'rule_switch';
  engine.paused = true;
  engine.setPaused(false);
  assert.equal(engine.paused, true);

  engine.phase = 'mission';
  engine.paused = true;
  engine.setPaused(false);
  assert.equal(engine.paused, false);
});

test('Rodada 3 [C-02] e [A-04]: paridade lateral escala com velocidade, salto de zona é limitado e cota de ruleSwitches + espaçamento 10s são respeitados', () => {
  const engine = new FocusGameEngine(createStubCanvas(), {
    profile: AGE_PROFILES.adults,
    stageConfig: { stage: 6, ruleSwitches: 1, speedScale: 1.1 },
    durationSec: 120,
    audio: createSilentAudio(),
  });
  engine.running = true;
  engine.phase = 'mission';
  engine.adaptive.speed = 1.6;
  engine.targetPlayerX = -0.6;
  engine.setButtonHold('right', true);
  engine.update(500);
  // Com ganho proporcional em effSpeed = 1.6, deslocamento em 0.5s supera o teto antigo (1.65 * 0.5 = 0.825)
  assert.ok(engine.targetPlayerX > 0.3, `esperado targetPlayerX > 0.3, obtido ${engine.targetPlayerX}`);

  // Limite de salto de lane quando zoneSpawnTimerMs < 750
  engine.lastZoneLaneIndex = 0;
  for (let i = 0; i < 30; i += 1) {
    engine.zoneSpawnTimerMs = 0;
    const prevIdx = engine.lastZoneLaneIndex;
    engine.update(16);
    assert.ok(
      Math.abs(engine.lastZoneLaneIndex - prevIdx) <= 2,
      `salto excessivo de lane: ${prevIdx} -> ${engine.lastZoneLaneIndex}`
    );
  }

  // Cota de ruleSwitches nunca é excedida mesmo combinando captura de Guardião e marco temporal
  engine.switchesRemaining = 1;
  engine.switchesDone = 0;
  engine.switchMilestones = [0.5];
  engine.missionElapsedMs = 60000;
  engine.adaptive.bossActive = true;
  engine.adaptive.bossCharge = 1;
  assert.equal(consumeBossCaptureIfReady(engine.adaptive), true);
  assert.equal(engine.adaptive.bossCaptures, 1);
  engine.advanceLevelAndSwitchTarget('boss');
  assert.equal(engine.switchesRemaining, 0);
  assert.equal(engine.switchesDone, 1);
  assert.equal(engine.pendingBossSwitchMs, 0);
  // Retomando missão logo após, nenhum novo switch é disparado
  engine.continueFromOverlay();
  engine.update(500);
  assert.equal(engine.switchesDone, 1);
});

test('Rodada 3 [A-05]: entrada sustentada (pointerActive ou botão direcional) não dispara onInactivityPause', () => {
  let pausedByInactivity = 0;
  const engine = new FocusGameEngine(createStubCanvas(), {
    profile: AGE_PROFILES.kids,
    stageConfig: { stage: 1, ruleSwitches: 0, speedScale: 1.0 },
    durationSec: 180,
    audio: createSilentAudio(),
    onInactivityPause: () => {
      pausedByInactivity += 1;
    },
  });
  engine.running = true;
  engine.phase = 'mission';

  // Segurando botão esquerdo por 35 segundos
  engine.setButtonHold('left', true);
  for (let i = 0; i < 35; i += 1) {
    engine.update(1000);
  }
  assert.equal(pausedByInactivity, 0);
  assert.equal(engine.inactivityMs, 0);

  // Soltar um lado não cancela o outro lado pressionado
  engine.setButtonHold('right', true);
  engine.setButtonHold('left', false);
  assert.equal(engine.buttonDir, 1);

  // Com pointerActive sustentado também zera inactivityMs
  engine.setButtonHold('right', false);
  engine.pointerActive = true;
  for (let i = 0; i < 35; i += 1) {
    engine.update(1000);
  }
  assert.equal(pausedByInactivity, 0);
  assert.equal(engine.inactivityMs, 0);
});

test('Rodada 3 [A-02]: applyImportedBackupToMemberData substitui coleções vazias e dailySeconds sem contaminação e normaliza totals', () => {
  const currentData = {
    ageId: 'adults',
    currentStage: 9,
    badges: ['Insígnia Antiga'],
    interests: ['tech'],
    seenCuriosities: ['tech_1'],
    memoryHistory: [{ id: 'old', date: '2026-11-01', level: 5, roundsCompleted: 3 }],
    dailySeconds: { '2026-11-01': 900 },
    sessions: [],
    totals: { sessions: 10, seconds: 900, bossCaptures: 4 },
  };
  const rawBackup = JSON.stringify({
    ageId: 'kids',
    selectedAge: 'invalid_age_value',
    currentStage: 2,
    badges: [],
    interests: [],
    seenCuriosities: [],
    memoryHistory: [],
    dailySeconds: { '2026-12-01': 180 },
    sessions: [
      {
        date: '2026-12-01',
        durationSec: 180,
        stage: 1,
        summary: { selectiveAttention: 80, impulseControl: 90, navigationAccuracy: 75, bossCaptures: 1 },
      },
    ],
    totals: { sessions: 0, seconds: 10, bossCaptures: 0 },
  });

  const parsed = parseBackupJson(rawBackup);
  assert.equal(parsed.selectedAge, 'kids');
  assert.equal(parsed.totals.sessions, 1);
  assert.equal(parsed.totals.seconds, 180);
  assert.equal(parsed.totals.bossCaptures, 1);

  const restored = applyImportedBackupToMemberData(currentData, parsed);
  assert.equal(restored.ageId, 'kids');
  assert.deepEqual(restored.badges, []);
  assert.deepEqual(restored.interests, ['space', 'animals']);
  assert.deepEqual(restored.seenCuriosities, []);
  assert.deepEqual(restored.memoryHistory, []);
  assert.deepEqual(restored.dailySeconds, { '2026-12-01': 180 });
  assert.equal(restored.totals.sessions, 1);
  assert.equal(restored.totals.seconds, 180);
});

test('Rodada 3 [A-06]: saveRegistry com skipBackupSnapshot=true não lê nem sobrescreve REGISTRY_BACKUP_KEY', () => {
  const store = new Map();
  let getItemCalls = 0;
  let backupWrites = 0;
  const mockStorage = {
    getItem(k) {
      getItemCalls += 1;
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      if (k.endsWith('_bak')) backupWrites += 1;
      store.set(k, String(v));
    },
  };

  const reg1 = { activeId: 'c1', list: [{ id: 'c1', alias: 'Ana', avatar: '🦊', data: { ageId: 'kids' } }] };
  saveRegistry(reg1, mockStorage);
  assert.ok(store.size >= 1);

  getItemCalls = 0;
  backupWrites = 0;
  const resFast = saveRegistry(reg1, mockStorage, { skipBackupSnapshot: true });
  assert.equal(resFast.ok, true);
  assert.equal(getItemCalls, 0);
  assert.equal(backupWrites, 0);
});

test('Rodada 3 [M-02]: aggregateProgress pondera por denominadores, retorna totalMinutes=0 em 0s e peakSpeedRatio usa referência sem viés do modo 0.9x', () => {
  const weighted = aggregateProgress([
    {
      durationSec: 0,
      summary: {
        selectiveAttention: 0,
        hits: 0,
        targetsShown: 1,
        impulseControl: 100,
        correctRejections: 1,
        distractorsShown: 1,
        navigationAccuracy: 0,
        zonesHit: 0,
        zonesTotal: 1,
      },
    },
    {
      durationSec: 0,
      summary: {
        selectiveAttention: 100,
        hits: 9,
        targetsShown: 9,
        impulseControl: 50,
        correctRejections: 9,
        distractorsShown: 19,
        navigationAccuracy: 100,
        zonesHit: 19,
        zonesTotal: 19,
      },
    },
  ]);

  assert.equal(weighted.totalMinutes, 0);
  // 9/10 = 90%, não média simples (0+100)/2 = 50%
  assert.equal(weighted.avgSelective, 90);
  // 10/20 = 50%, não média simples (100+50)/2 = 75%
  assert.equal(weighted.avgImpulse, 50);
  // 19/20 = 95%
  assert.equal(weighted.avgNavigation, 95);

  // peakSpeedRatio e pace.ratio sem inflação no modo gentil 0.9x
  const baseSpeed = AGE_PROFILES.kids.initialSpeed;
  const gentleState = createAdaptiveState(
    { ...AGE_PROFILES.kids, initialSpeed: +(baseSpeed * 0.9).toFixed(3) },
    { referenceInitialSpeed: baseSpeed }
  );
  assert.equal(getPaceInfo(gentleState).ratio, 0.9);
  assert.equal(summarizeSession(gentleState).peakSpeedRatio, 0.9);
});

test('Rodada 3 [B-03]: pickCuriosity é determinístico com rng injetado e cobre teens_plus em todos os 14 itens', () => {
  for (const item of CURIOSITIES) {
    assert.ok(
      typeof item.teens_plus === 'string' && item.teens_plus.trim().length > 15,
      `Curiosidade ${item.id} deve possuir texto explícito para teens_plus`
    );
  }
  const first = pickCuriosity({
    interests: ['space'],
    profileId: 'teens_plus',
    seenIds: [],
    rng: () => 0,
  });
  const second = pickCuriosity({
    interests: ['space'],
    profileId: 'teens_plus',
    seenIds: [],
    rng: () => 0,
  });
  assert.equal(first.id, second.id);
  assert.equal(first.text, second.text);
  assert.equal(first.text, CURIOSITIES.find((c) => c.id === first.id).teens_plus);
});
