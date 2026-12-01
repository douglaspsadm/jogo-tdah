import test from 'node:test';
import assert from 'node:assert/strict';
import { AGE_PROFILES, SPECIMENS } from '../src/config/profiles.js';
import {
  activateBossChase,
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
