import test from 'node:test';
import assert from 'node:assert/strict';

import { getStageConfig } from '../src/engine/campaign.js';

test('campanha base possui 4 mundos x 5 fases (1..20) com metadados completos e biomas coerentes', () => {
  const expectedBiomes = ['river', 'clouds', 'forest', 'nebula'];

  for (let stage = 1; stage <= 20; stage += 1) {
    const cfg = getStageConfig(stage);
    const expectedWorld = Math.floor((stage - 1) / 5) + 1;
    const expectedStageInWorld = ((stage - 1) % 5) + 1;

    assert.equal(cfg.stage, stage);
    assert.equal(cfg.worldNumber, expectedWorld);
    assert.equal(cfg.stageInWorld, expectedStageInWorld);
    assert.equal(cfg.originalBiome, expectedBiomes[expectedWorld - 1]);
    assert.ok(cfg.worldName && cfg.worldName.length > 0);
    assert.ok(cfg.guardianKey && cfg.guardianKey.startsWith('boss-'));
    assert.ok(cfg.narrativeGoal && cfg.narrativeGoal.length > 10);
    assert.ok(cfg.gameplayGoal && cfg.gameplayGoal.length > 10);
    assert.ok(cfg.speedScale >= 1.0 && cfg.speedScale <= 1.25, `speedScale fora da faixa segura na fase ${stage}: ${cfg.speedScale}`);
  }
});

test('progressão entre mundos reinicia ritmo suavemente sem escalar speedScale arbitrariamente', () => {
  const w1End = getStageConfig(5);
  const w2Start = getStageConfig(6);
  const w2End = getStageConfig(10);
  const w3Start = getStageConfig(11);

  assert.ok(w2Start.speedScale < w1End.speedScale, 'Entrada do Mundo 2 deve aliviar o ritmo em relação ao clímax do Mundo 1');
  assert.ok(w3Start.speedScale < w2End.speedScale, 'Entrada do Mundo 3 deve aliviar o ritmo em relação ao clímax do Mundo 2');
});

test('fases infinitas (21+) mantêm estrutura de 5 fases por constelação e teto seguro de speedScale', () => {
  const s21 = getStageConfig(21);
  const s25 = getStageConfig(25);
  const s50 = getStageConfig(50);

  assert.equal(s21.worldNumber, 5);
  assert.equal(s21.stageInWorld, 1);
  assert.equal(s21.originalBiome, 'river');
  assert.equal(s21.ruleSwitches, 1);
  assert.ok(s21.speedScale <= 1.25);

  assert.equal(s25.worldNumber, 5);
  assert.equal(s25.stageInWorld, 5);
  assert.equal(s25.ruleSwitches, 3);
  assert.ok(s25.speedScale <= 1.25);

  assert.equal(s50.worldNumber, 10);
  assert.equal(s50.stageInWorld, 5);
  assert.ok(s50.speedScale <= 1.25, `speedScale infinito não deve escalar sem teto: ${s50.speedScale}`);
});
