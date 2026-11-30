import test from 'node:test';
import assert from 'node:assert/strict';

import fs from 'node:fs';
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
  assert.ok(vm.guardianSrc.endsWith('guardian-vagalume-portrait.png'));
  assert.equal(vm.guardianAlt, 'Guardião dos Vagalumes');
  assert.equal(vm.nextDestination, null);
});

test('buildCelebrationViewModel gera encerramento B (mundo concluído na 5ª fase) com próximo destino e sem undefined', () => {
  const vm = buildCelebrationViewModel({
    profileId: 'kids',
    stage: 5,
    stageTitle: 'Guardião do Vale',
    completedFully: true,
    unlockedItem: { label: 'Ilhas das Nuvens' },
  });

  assert.equal(vm.kind, 'world');
  assert.match(vm.title, /Vale dos Vagalumes voltou a brilhar/);
  assert.match(vm.subtitle, /Guardião dos Vagalumes/);
  assert.ok(!vm.subtitle.includes('undefined'));
  assert.match(vm.nextDestination, /Ilhas das Nuvens/);
  assert.ok(vm.guardianSrc.endsWith('guardian-vagalume-portrait.png'));
});

test('buildCelebrationViewModel seleciona o Guardião e retrato corretos nos Mundos 1, 2, 3 e 4', () => {
  const w1 = buildCelebrationViewModel({ profileId: 'kids', stage: 1, completedFully: true });
  const w2 = buildCelebrationViewModel({ profileId: 'kids', stage: 10, completedFully: true });
  const w3 = buildCelebrationViewModel({ profileId: 'kids', stage: 15, completedFully: true });
  const w4 = buildCelebrationViewModel({ profileId: 'kids', stage: 20, completedFully: true });

  assert.ok(w1.guardianSrc.endsWith('guardian-vagalume-portrait.png'));
  assert.ok(w2.guardianSrc.endsWith('guardian-manta-portrait.png'));
  assert.ok(w3.guardianSrc.endsWith('guardian-forest-portrait.png'));
  assert.ok(w4.guardianSrc.endsWith('guardian-prism-portrait.png'));
  assert.equal(w2.guardianAlt, 'Guardião das Nuvens');
  assert.equal(w3.guardianAlt, 'Guardião do Bosque');
  assert.equal(w4.guardianAlt, 'Guardião da Nebulosa');
  assert.ok(!w2.subtitle.includes('undefined'));
  assert.ok(!w3.subtitle.includes('undefined'));
  assert.ok(!w4.subtitle.includes('undefined'));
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

test('Service Worker (sw.js) inclui celebration.js no cache offline', () => {
  const swContent = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(swContent.includes('./src/engine/celebration.js'));
});
