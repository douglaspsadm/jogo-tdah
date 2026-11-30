import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  BIOME_ID_TO_INDEX,
  getUnlockedBiomeIds,
  getUnlockedCraftSkins,
  resolveMissionCustomization,
} from '../src/engine/campaign.js';
import {
  getDefaultStore,
  restoreOriginalBiome,
  setCustomBiome,
  setCustomCraft,
} from '../src/engine/storage.js';
import { FocusGameEngine } from '../src/engine/game.js';
import { AGE_PROFILES } from '../src/config/profiles.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('Etapa 8: resolveMissionCustomization desacopla originalBiome, selectedBiome, selectedCraft e worldGuardian em qualquer fase disponível', () => {
  // Jogador na Fase 11 (Mundo 3: Bosque dos Ventos — ainda não concluída, não é replay)
  // Escolhe jogar no cenário desbloqueado 'nebula' com a nave 'aurora'
  const custom = resolveMissionCustomization({
    stage: 11,
    currentStage: 11,
    selectedBiomeId: 'nebula',
    selectedCraftId: 'aurora',
  });

  assert.equal(custom.originalBiome, 'forest');
  assert.equal(custom.selectedBiome, 'nebula');
  assert.equal(custom.selectedBiomeIndex, BIOME_ID_TO_INDEX.nebula);
  assert.equal(custom.isUsingCustomBiome, true);
  assert.equal(custom.selectedCraft.id, 'aurora');
  // Guardião do mundo é preservado mesmo ao trocar o cenário!
  assert.equal(custom.worldGuardian, 'boss-forest');

  // Quando selectedBiomeId é null, restaura automaticamente o originalBiome do mundo
  const restored = resolveMissionCustomization({
    stage: 11,
    currentStage: 11,
    selectedBiomeId: null,
    selectedCraftId: 'aurora',
  });
  assert.equal(restored.originalBiome, 'forest');
  assert.equal(restored.selectedBiome, 'forest');
  assert.equal(restored.isUsingCustomBiome, false);
  assert.equal(restored.worldGuardian, 'boss-forest');
});

test('Etapa 8: FocusGameEngine preserva worldGuardian ao renderizar bioma personalizado', () => {
  const fakeCanvas = {
    getContext: () => ({
      setTransform() {},
      save() {},
      restore() {},
    }),
    getBoundingClientRect: () => ({ width: 800, height: 500, left: 0, top: 0 }),
    addEventListener() {},
    removeEventListener() {},
  };

  const custom = resolveMissionCustomization({
    stage: 11,
    currentStage: 11,
    selectedBiomeId: 'clouds',
    selectedCraftId: 'comet',
  });

  const engine = new FocusGameEngine(fakeCanvas, {
    profile: AGE_PROFILES.kids,
    stageConfig: custom.stageConfig,
    craftSkin: custom.selectedCraft,
    worldNumber: custom.stageConfig.worldNumber,
    selectedBiomeId: custom.selectedBiome,
    biomeIndex: custom.selectedBiomeIndex,
  });

  assert.equal(engine.originalBiome, 'forest');
  assert.equal(engine.selectedBiome, 'clouds');
  assert.equal(engine.biome.id, 'clouds');
  assert.equal(engine.selectedCraft, 'comet');
  assert.equal(engine.worldGuardian, 'boss-forest');
  assert.equal(engine.bossConfig.name, 'Guardião do Bosque');
});

test('Etapa 8: troca e restauração de bioma/nave persistem localmente sem alterar progresso da campanha e bloqueiam itens não desbloqueados', () => {
  const store = getDefaultStore('kids');
  store.currentStage = 7;
  store.badges = ['Insígnia 1'];
  store.sessions = [{ id: 's1', date: '2026-11-30' }];

  const unlockedBiomes = getUnlockedBiomeIds(store.currentStage);
  const unlockedCrafts = getUnlockedCraftSkins(store.currentStage);

  const resBiome = setCustomBiome(store, 'nebula', unlockedBiomes, BIOME_ID_TO_INDEX);
  assert.equal(resBiome.ok, true);
  assert.equal(store.preferences.selectedBiomeId, 'nebula');
  assert.equal(store.preferences.biomeIndex, BIOME_ID_TO_INDEX.nebula);

  const resCraft = setCustomCraft(store, 'aurora', unlockedCrafts);
  assert.equal(resCraft.ok, true);
  assert.equal(store.preferences.craftSkinId, 'aurora');

  // Tentar selecionar nave bloqueada (sapphire desbloqueia na fase 13) falha sem corromper estado
  const resLocked = setCustomCraft(store, 'sapphire', unlockedCrafts);
  assert.equal(resLocked.ok, false);
  assert.equal(store.preferences.craftSkinId, 'aurora');

  // Restaurar bioma original do mundo
  const resRestore = restoreOriginalBiome(store);
  assert.equal(resRestore.ok, true);
  assert.equal(store.preferences.selectedBiomeId, null);

  // Progresso da campanha permanece intocado
  assert.equal(store.currentStage, 7);
  assert.deepEqual(store.badges, ['Insígnia 1']);
  assert.equal(store.sessions.length, 1);
});

test('Etapa 8: index.html oferece seletor rápido de bioma e botão Restaurar bioma original do mundo', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('id="quick-biome-bar"'));
  assert.ok(html.includes('id="btn-restore-original-biome"'));
  assert.ok(html.includes('id="btn-settings-restore-biome"'));
  assert.ok(html.includes('Restaurar bioma original do mundo'));
});
