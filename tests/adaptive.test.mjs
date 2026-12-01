import test from 'node:test';
import assert from 'node:assert/strict';
import { AGE_PROFILES, SPECIMENS } from '../src/config/profiles.js';
import {
  activateBossChase,
  computeDPrime,
  createAdaptiveState,
  getEffectiveSpeed,
  getPaceInfo,
  recordStimulusOutcome,
  recordZoneEvent,
  summarizeSession,
  tickAdaptiveTimers,
} from '../src/engine/adaptive.js';
import {
  addPlayedSeconds,
  getDefaultStore,
  getTodayMinutes,
  recordCompletedSession,
} from '../src/engine/storage.js';

test('perfis etários cobrem crianças, pré-adolescentes e jovens/adultos com limites crescentes', () => {
  assert.ok(AGE_PROFILES.kids);
  assert.ok(AGE_PROFILES.teens);
  assert.ok(AGE_PROFILES.adults);
  assert.ok(AGE_PROFILES.kids.initialSpeed < AGE_PROFILES.teens.initialSpeed);
  assert.ok(AGE_PROFILES.teens.initialSpeed < AGE_PROFILES.adults.initialSpeed);
  assert.ok(AGE_PROFILES.kids.dailyLimitMin <= AGE_PROFILES.adults.dailyLimitMin);
});

test('símbolos Go/No-Go possuem dupla codificação (formas e cores únicas para daltonismo)', () => {
  const shapes = new Set(SPECIMENS.map((s) => s.shape));
  const colors = new Set(SPECIMENS.map((s) => s.color));
  assert.equal(shapes.size, SPECIMENS.length);
  assert.equal(colors.size, SPECIMENS.length);
});

test('motor adaptativo acelera suavemente diante de acertos consistentes', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  const startSpeed = state.speed;
  for (let i = 0; i < 5; i += 1) {
    recordStimulusOutcome(state, 'hit', 420);
  }
  assert.ok(state.speed > startSpeed);
  assert.ok(state.speed <= state.maxSpeed);
  assert.ok(state.mastery > 0.5);
});

test('motor adaptativo desacelera e ativa Modo Foco (greyscale shift) após cliques impulsivos', () => {
  const state = createAdaptiveState(AGE_PROFILES.kids);
  const startSpeed = state.speed;
  recordStimulusOutcome(state, 'false_alarm', 250);
  recordStimulusOutcome(state, 'false_alarm', 220);

  assert.equal(state.focusShiftActive, true);
  assert.ok(state.focusShiftTimerMs > 0);
  assert.ok(state.speed < startSpeed);

  tickAdaptiveTimers(state, 10000);
  assert.equal(state.focusShiftActive, false);
});

test('resumo da sessão calcula navegação, atenção seletiva, impulso e tempo de reação', () => {
  const state = createAdaptiveState(AGE_PROFILES.teens);
  recordZoneEvent(state, true);
  recordZoneEvent(state, true);
  recordZoneEvent(state, false);
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'hit', 500);
  recordStimulusOutcome(state, 'hit', 450);
  recordStimulusOutcome(state, 'hit', 450);
  recordStimulusOutcome(state, 'correct_rejection', null);
  recordStimulusOutcome(state, 'correct_rejection', null);
  recordStimulusOutcome(state, 'false_alarm', 300);
  recordStimulusOutcome(state, 'false_alarm', 310);

  const summary = summarizeSession(state);
  assert.equal(summary.navigationAccuracy, 67);
  assert.equal(summary.selectiveAttention, 100);
  assert.equal(summary.impulseControl, 50);
  assert.equal(summary.avgReactionMs, 450);
  assert.equal(summary.rtVariabilityMs, 41);
  assert.ok(typeof summary.dPrime === 'number' && summary.dPrime > 0);
});

test('escada psicofísica mantém velocidade estável na faixa ótima de 75% a 85%', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  const initialSpeed = state.speed;
  // 4 acertos e 1 erro = 80% (dentro da zona ótima 75%–85%)
  recordStimulusOutcome(state, 'hit', 410);
  recordStimulusOutcome(state, 'hit', 420);
  recordStimulusOutcome(state, 'hit', 430);
  recordStimulusOutcome(state, 'omission', null);
  assert.equal(state.speed, initialSpeed);
});

test('controle de dosagem diária local acumula minutos e grava histórico', () => {
  const store = getDefaultStore();
  const fixedDate = new Date('2026-11-30T12:00:00Z');
  addPlayedSeconds(store, 180, fixedDate);
  addPlayedSeconds(store, 120, fixedDate);
  assert.equal(getTodayMinutes(store, fixedDate), 5);

  recordCompletedSession(store, { profileId: 'kids', durationSec: 180 }, fixedDate);
  assert.equal(store.sessions.length, 1);
  assert.equal(store.sessions[0].date, '2026-11-30');
});

test('primeira metade calibra sem Guardião; segunda metade aproxima gradualmente e ativa Turbo Lock-On (>1.8x)', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  const startEff = getEffectiveSpeed(state);

  // Primeira metade: sem Guardião na tela
  recordZoneEvent(state, true);
  recordStimulusOutcome(state, 'hit', 400);
  assert.equal(state.bossActive, false);
  assert.equal(state.bossLockOn, false);

  // Segunda metade (~50% finais): Guardião aparece no horizonte
  activateBossChase(state);
  assert.equal(state.bossActive, true);

  // Aproximação gradual (leva ~8 acertos combinados para alcançar o Turbo Lock-On)
  for (let i = 0; i < 8; i += 1) {
    recordZoneEvent(state, true);
    recordStimulusOutcome(state, 'hit', 380);
  }

  const pace = getPaceInfo(state);
  assert.equal(state.bossLockOn, true);
  assert.ok(pace.effectiveSpeed > startEff * 1.8, `Esperado > 1.8x, obteve ${pace.ratio}x`);
  assert.ok(pace.stageLabel.includes('TURBO'));

  // Acertos sustentados completam a carga do feixe e capturam o Guardião
  for (let i = 0; i < 6; i += 1) {
    recordZoneEvent(state, true);
    recordStimulusOutcome(state, 'hit', 370);
  }
  assert.ok(state.bossCaptures >= 1);
});

test('Auditoria Bloco 3: computeDPrime trata extremos (0% e 100%) e entradas fora de faixa sem NaN ou Infinity', () => {
  const dPerfect = computeDPrime(10, 10, 0, 10);
  const dFloor = computeDPrime(0, 10, 10, 10);
  const dOutOfRange = computeDPrime(25, 10, 20, 10);

  assert.ok(typeof dPerfect === 'number' && Number.isFinite(dPerfect) && dPerfect > 2);
  assert.ok(typeof dFloor === 'number' && Number.isFinite(dFloor) && dFloor < -2);
  assert.ok(typeof dOutOfRange === 'number' && Number.isFinite(dOutOfRange));
  assert.equal(computeDPrime(NaN, 10, 0, 10), null);
  assert.equal(computeDPrime(-1, 10, 0, 10), null);
  assert.equal(computeDPrime(5, Infinity, 0, 10), null);
});

test('Auditoria Bloco 3: recordStimulusOutcome filtra RTs outliers (<150ms, >10000ms, NaN, null) e summarizeSession protege initialSpeed <= 0', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  recordStimulusOutcome(state, 'hit', 80); // < 150ms descartado
  recordStimulusOutcome(state, 'hit', 15000); // > 10000ms descartado
  recordStimulusOutcome(state, 'hit', NaN); // NaN descartado
  recordStimulusOutcome(state, 'hit', null); // null descartado
  recordStimulusOutcome(state, 'hit', 400); // válido
  recordStimulusOutcome(state, 'hit', 500); // válido
  recordStimulusOutcome(state, 'hit', 600); // válido

  assert.deepEqual(state.metrics.reactionTimesMs, [400, 500, 600]);
  const summary = summarizeSession(state);
  assert.equal(summary.avgReactionMs, 500);
  assert.equal(summary.rtVariabilityMs, 100);

  state.initialSpeed = 0;
  const zeroSpeedSummary = summarizeSession(state);
  assert.equal(zeroSpeedSummary.peakSpeedRatio, null);
});

test('Auditoria Bloco 3: séries longas (120 estímulos) preservam invariantes e janela física sob maxSpeed é jogável em todas as faixas', () => {
  for (const profile of Object.values(AGE_PROFILES)) {
    const state = createAdaptiveState(profile);
    for (let i = 0; i < 120; i += 1) {
      const outcome = i % 5 === 0 ? 'false_alarm' : i % 3 === 0 ? 'correct_rejection' : 'hit';
      recordStimulusOutcome(state, outcome, outcome === 'hit' ? 350 + (i % 5) * 40 : null);
      assert.ok(state.speed >= state.minSpeed && state.speed <= state.maxSpeed);
      assert.ok(state.mastery >= 0.05 && state.mastery <= 0.98);
      assert.ok(state.metrics.peakSpeed >= state.initialSpeed);
    }
    assert.ok(state.metrics.hits <= state.metrics.targetsShown);
    assert.ok(state.metrics.falseAlarms <= state.metrics.distractorsShown);

    // Janela física mínima sob maxSpeed (teto specAdvanceRate <= 1.05 em game.js, percurso z: 0.05 -> 1.0)
    const maxEffSpeed = profile.maxSpeed + (profile.turboBonus || 0);
    const maxAdvanceRate = Math.min(1.05, 0.38 + maxEffSpeed * 0.44);
    const minResponseWindowMs = ((1.0 - 0.05) / maxAdvanceRate) * 1000;
    assert.ok(
      minResponseWindowMs >= 900,
      `Janela de resposta em ${profile.id} deve ser >= 900ms, obteve ${Math.round(minResponseWindowMs)}ms`
    );
    assert.ok(profile.minSpawnIntervalMs >= 720);
  }
});

test('ADP-01: bloco de 50% seguido por bloco de 75% não reduz a velocidade novamente', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  state.speed = 1.0;

  // Bloco 1: 50% (2 acertos, 2 omissões) -> reduz 1x (-0.085 => 0.915)
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'omission', null);
  recordStimulusOutcome(state, 'hit', 410);
  recordStimulusOutcome(state, 'omission', null);
  const speedAfterBlock1 = state.speed;
  assert.equal(speedAfterBlock1, 0.915);
  assert.equal(state.recentEvents.length, 0);

  // Bloco 2: 75% (3 acertos, 1 omissão) -> faixa de manutenção, não reduz novamente
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'hit', 410);
  recordStimulusOutcome(state, 'hit', 420);
  recordStimulusOutcome(state, 'omission', null);
  assert.equal(state.speed, speedAfterBlock1);
  assert.equal(state.recentEvents.length, 0);
});

test('ADP-02: bloco de 75% limpa o buffer mesmo sem alterar velocidade', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  const startSpeed = state.speed;
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'omission', null);

  assert.equal(state.speed, startSpeed);
  assert.equal(state.recentEvents.length, 0);
  assert.equal(state.eventsSinceStaircaseAdjust, 0);
});

test('ADP-03: dois blocos perfeitos produzem exatamente dois ajustes, nunca ajustes intermediários', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  const startSpeed = state.speed;
  let changes = 0;
  let prev = startSpeed;

  for (let i = 1; i <= 8; i += 1) {
    recordStimulusOutcome(state, 'hit', 380);
    if (state.speed !== prev) {
      assert.ok(i === 4 || i === 8, `Ajuste inesperado no estímulo ${i}`);
      changes += 1;
      prev = state.speed;
    }
  }
  assert.equal(changes, 2);
});

test('ADP-04: evento desconhecido não altera contadores, mastery, velocidade ou buffer', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  const snapshotBefore = JSON.stringify(state);

  recordStimulusOutcome(state, 'unknown_event', 400);
  recordStimulusOutcome(state, '', 400);
  recordStimulusOutcome(state, null, 400);
  recordStimulusOutcome(state, undefined, 400);

  assert.equal(JSON.stringify(state), snapshotBefore);
});

test('ADP-05: redução por dois falsos alarmes não duplica a redução já aplicada pela escada', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  state.speed = 0.9;
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'hit', 400);
  recordStimulusOutcome(state, 'false_alarm', 300);
  recordStimulusOutcome(state, 'false_alarm', 300);

  assert.equal(state.speed, 0.815);
  assert.equal(state.recentEvents.length, 0);
  assert.equal(state.consecutiveImpulsive, 0);
});

test('ADP-06: invariantes de minSpeed, maxSpeed e intervalo de spawn permanecem válidas', () => {
  const state = createAdaptiveState(AGE_PROFILES.kids);
  for (let i = 0; i < 40; i += 1) {
    recordStimulusOutcome(state, 'hit', 400);
    assert.ok(state.speed >= state.minSpeed && state.speed <= state.maxSpeed);
    assert.ok(
      state.spawnIntervalMs >= state.minSpawnIntervalMs &&
        state.spawnIntervalMs <= state.maxSpawnIntervalMs
    );
  }
  for (let i = 0; i < 40; i += 1) {
    recordStimulusOutcome(state, 'omission', null);
    assert.ok(state.speed >= state.minSpeed && state.speed <= state.maxSpeed);
    assert.ok(
      state.spawnIntervalMs >= state.minSpawnIntervalMs &&
        state.spawnIntervalMs <= state.maxSpawnIntervalMs
    );
  }
});

test('P2 (RT SD): desvio-padrão amostral usa média exata antes do arredondamento', () => {
  const state = createAdaptiveState(AGE_PROFILES.adults);
  // Média exata = 200.5; com média arredondada (201) a variância amostral seria 0.75 (sd=1),
  // enquanto a variância exata é 0.3333... (sd=0.577 -> round = 1). Testemos conjunto com divergência clara:
  // RTs = [200, 200, 202] -> média exata = 200.6667, variância = 4/3 = 1.3333, sd = 1.1547 -> 1
  // RTs = [300, 300, 300, 302] -> média exata = 300.5, variância = 1, sd = 1
  // Para divergência de arredondamento: [300, 301, 301] -> mean = 300.6667, var = 0.3333, sd = 0.5773
  const rts = [300, 300, 301, 301, 305]; // mean = 301.4, exact var = ((1.4^2)*2 + (0.4^2)*2 + 3.6^2)/4 = 4.3, sd = 2.0736 -> 2
  for (const rt of rts) {
    recordStimulusOutcome(state, 'hit', rt);
  }
  const exactMean = rts.reduce((a, b) => a + b, 0) / rts.length;
  const exactSd = Math.round(
    Math.sqrt(rts.reduce((s, v) => s + (v - exactMean) ** 2, 0) / (rts.length - 1))
  );
  const summary = summarizeSession(state);
  assert.equal(summary.avgReactionMs, Math.round(exactMean));
  assert.equal(summary.rtVariabilityMs, exactSd);
});

