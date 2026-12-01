import test from 'node:test';
import assert from 'node:assert/strict';

import { AGE_PROFILES } from '../src/config/profiles.js';
import { pickCuriosity } from '../src/data/curiosities.js';
import { buildCelebrationViewModel } from '../src/engine/celebration.js';
import { addCrewMember, confirmLegacyAgeProfile, createCrewRegistry } from '../src/engine/crew.js';
import { getPilotIdForAvatar } from '../src/engine/sprites.js';
import { loadRegistry } from '../src/engine/storage.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, val) {
      map.set(key, String(val));
    },
  };
}

test('AGE_PROFILES oferece 4 faixas (7-10, 11-14, 15-17, 18+) sem aumentar velocidade automaticamente para adultos', () => {
  assert.ok(AGE_PROFILES.kids);
  assert.ok(AGE_PROFILES.teens);
  assert.ok(AGE_PROFILES.teens_plus);
  assert.ok(AGE_PROFILES.adults);

  assert.equal(AGE_PROFILES.teens_plus.label, '15 a 17 anos');
  assert.equal(AGE_PROFILES.adults.label, '18+ anos');
  assert.equal(AGE_PROFILES.adults.badge, 'Foco & Clareza');

  // Adultos (18+) não recebem velocidade ou dificuldade automática maior que 15-17
  assert.equal(AGE_PROFILES.adults.initialSpeed, AGE_PROFILES.teens_plus.initialSpeed);
  assert.equal(AGE_PROFILES.adults.maxSpeed, AGE_PROFILES.teens_plus.maxSpeed);
  assert.equal(AGE_PROFILES.adults.spawnIntervalMs, AGE_PROFILES.teens_plus.spawnIntervalMs);
  assert.equal(AGE_PROFILES.adults.defaultPilotId, 'none');
});

test('perfis adults legados não são migrados automaticamente e preservam 100% do progresso até confirmação voluntária', () => {
  const legacyPayload = {
    activeId: 'crew-legacy-1',
    list: [
      {
        id: 'crew-legacy-1',
        alias: 'Alex',
        avatar: '🚀',
        data: {
          ageId: 'adults',
          // Sem campo ageConfirmed (perfil anterior à separação 15-17 / 18+)
          currentStage: 7,
          badges: ['Insígnia: Brisa Serena'],
          interests: ['space', 'nature'],
          seenCuriosities: ['space_1'],
          preferences: { lowStim: true, craftSkinId: 'aurora', biomeIndex: 2, pilotId: 'none' },
          dailySeconds: { '2026-11-30': 300 },
          sessions: [{ id: 's1', date: '2026-11-30', durationSec: 240, summary: { selectiveAttention: 82 } }],
        },
      },
    ],
  };

  const storage = createMemoryStorage({
    trilha_do_foco_crew_v2: JSON.stringify(legacyPayload),
  });

  const reg = loadRegistry(storage);
  const member = reg.list[0];

  // Não altera ageId automaticamente e solicita confirmação voluntária
  assert.equal(member.data.ageId, 'adults');
  assert.equal(member.data.ageConfirmed, false);
  assert.equal(member.data.currentStage, 7);
  assert.deepEqual(member.data.badges, ['Insígnia: Brisa Serena']);
  assert.equal(member.data.preferences.craftSkinId, 'aurora');
  assert.equal(member.data.sessions.length, 1);

  // Ajuste voluntário para 15-17 preserva 100% do progresso
  const adjusted = confirmLegacyAgeProfile(member.data, 'teens_plus');
  assert.equal(adjusted.ageId, 'teens_plus');
  assert.equal(adjusted.ageConfirmed, true);
  assert.equal(adjusted.currentStage, 7);
  assert.deepEqual(adjusted.badges, ['Insígnia: Brisa Serena']);
  assert.deepEqual(adjusted.interests, ['space', 'nature']);
  assert.deepEqual(adjusted.seenCuriosities, ['space_1']);
  assert.equal(adjusted.preferences.craftSkinId, 'aurora');
  assert.equal(adjusted.dailySeconds['2026-11-30'], 300);
  assert.equal(adjusted.sessions.length, 1);

  // Confirmação como 18+ também preserva tudo e fecha o aviso
  const confirmedAdult = confirmLegacyAgeProfile(member.data, 'adults');
  assert.equal(confirmedAdult.ageId, 'adults');
  assert.equal(confirmedAdult.ageConfirmed, true);
  assert.equal(confirmedAdult.currentStage, 7);
});

test('novos perfis teens_plus e adults nascem confirmados, com Nave Limpa padrão e tom adequado', () => {
  const reg0 = createCrewRegistry();
  const rTeen = addCrewMember(reg0, { alias: 'Lia', ageId: 'teens_plus' });
  assert.equal(rTeen.ok, true);
  assert.equal(rTeen.entry.data.ageConfirmed, true);
  assert.equal(rTeen.entry.data.preferences.pilotId, 'none');
  assert.equal(getPilotIdForAvatar('🦁', 'teens_plus'), 'none');

  const curiosity = pickCuriosity({ interests: ['space'], profileId: 'teens_plus', seenIds: [] });
  assert.ok(curiosity.text.length > 20);

  const celTeen = buildCelebrationViewModel({ profileId: 'teens_plus', stage: 5, completedFully: true });
  assert.equal(celTeen.kind, 'world');
  assert.match(celTeen.title, /Vale dos Vagalumes concluído/);
  assert.ok(!celTeen.subtitle.includes('undefined'));
});

test('Auditoria Bloco 4: appState (SSOT) mantém registry, activeCrew, store, currentProfile, selectedStage e viewedWorld sincronizados', async () => {
  const { removeCrewMember, switchCrewMember } = await import('../src/engine/crew.js');
  const { appState, refreshActiveState, setRegistry } = await import('../src/state/app-state.js');

  // Estado vazio
  setRegistry(createCrewRegistry());
  assert.equal(appState.activeCrew, null);
  assert.equal(appState.currentProfile, null);
  assert.equal(appState.selectedStage, 1);
  assert.equal(appState.viewedWorld, 1);

  // Criação do primeiro tripulante (kids)
  const r1 = addCrewMember(appState.registry, { alias: 'Ana', ageId: 'kids' });
  r1.entry.data.currentStage = 7;
  setRegistry(r1.registry);
  assert.equal(appState.activeCrew.id, r1.entry.id);
  assert.equal(appState.store, r1.entry.data);
  assert.equal(appState.currentProfile.id, 'kids');
  assert.equal(appState.selectedStage, 7);
  assert.equal(appState.viewedWorld, 2);

  // Criação e troca para segundo tripulante (adults)
  const r2 = addCrewMember(appState.registry, { alias: 'Carlos', ageId: 'adults' });
  r2.entry.data.currentStage = 12;
  setRegistry(r2.registry);
  assert.equal(appState.activeCrew.id, r2.entry.id);
  assert.equal(appState.currentProfile.id, 'adults');
  assert.equal(appState.selectedStage, 12);
  assert.equal(appState.viewedWorld, 3);

  // Troca de volta para o primeiro
  const switched = switchCrewMember(appState.registry, r1.entry.id);
  setRegistry(switched.registry);
  assert.equal(appState.activeCrew.id, r1.entry.id);
  assert.equal(appState.currentProfile.id, 'kids');
  assert.equal(appState.selectedStage, 7);
  assert.equal(appState.viewedWorld, 2);

  // Remoção de ambos restaura estado vazio sem erro
  const d1 = removeCrewMember(appState.registry, r1.entry.id);
  setRegistry(d1.registry);
  assert.equal(appState.activeCrew.id, r2.entry.id);
  const d2 = removeCrewMember(appState.registry, r2.entry.id);
  setRegistry(d2.registry);
  refreshActiveState();
  assert.equal(appState.activeCrew, null);
  assert.equal(appState.currentProfile, null);
});
