import test from 'node:test';
import assert from 'node:assert/strict';

import { buildCelebrationViewModel } from '../src/engine/celebration.js';

test('buildCelebrationViewModel gera encerramento A (missão concluída) com Guardião', () => {
  const vm = buildCelebrationViewModel({
    profileId: 'kids',
    stage: 2,
    stageTitle: 'Atenção Sustentada',
    completedFully: true,
    unlockedItem: { label: 'Nave Cometa' },
  });

  assert.equal(vm.kind, 'mission');
  assert.equal(vm.title, 'Você conseguiu!');
  assert.match(vm.subtitle, /Guardião alcançado/);
  assert.match(vm.unlockText, /Nave Cometa/);
  assert.ok(vm.guardianSrc.endsWith('boss-vagalume.png'));
  assert.equal(vm.nextDestination, null);
});

test('buildCelebrationViewModel gera encerramento B (mundo concluído na 5ª fase) com próximo destino', () => {
  const vm = buildCelebrationViewModel({
    profileId: 'kids',
    stage: 5,
    stageTitle: 'Guardião do Vale',
    completedFully: true,
    unlockedItem: { label: 'Ilhas das Nuvens' },
  });

  assert.equal(vm.kind, 'world');
  assert.match(vm.title, /Vale dos Vagalumes voltou a brilhar/);
  assert.match(vm.nextDestination, /Ilhas das Nuvens/);
  assert.ok(vm.guardianSrc.endsWith('boss-vagalume.png'));
});

test('buildCelebrationViewModel gera encerramento C (voluntário) sem desbloqueio nem som/ilustração de vitória', () => {
  const vm = buildCelebrationViewModel({
    profileId: 'kids',
    stage: 3,
    completedFully: false,
    unlockedItem: null,
  });

  assert.equal(vm.kind, 'voluntary');
  assert.equal(vm.title, 'Sessão encerrada.');
  assert.match(vm.subtitle, /Está tudo bem parar por aqui/);
  assert.equal(vm.unlockText, null);
  assert.equal(vm.guardianSrc, null);
});

test('buildCelebrationViewModel gera encerramento D (adulto) sem linguagem infantilizada', () => {
  const vm = buildCelebrationViewModel({
    profileId: 'adults',
    stage: 4,
    completedFully: true,
    unlockedItem: null,
  });

  assert.equal(vm.kind, 'adult');
  assert.equal(vm.title, 'Sessão finalizada.');
  assert.equal(vm.primaryActionLabel, 'Ver registro da sessão');
});
