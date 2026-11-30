import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  GUARDIAN_PORTRAIT_PATHS,
  SPRITE_PATHS,
  getBossSpriteConfig,
  getGuardianPortraitSrc,
} from '../src/engine/sprites.js';
import { getStageConfig } from '../src/engine/campaign.js';
import { FocusGameEngine } from '../src/engine/game.js';
import { AGE_PROFILES } from '../src/config/profiles.js';

const ROOT = path.resolve(import.meta.dirname, '..');

function readPngInfo(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = buf.subarray(0, 8);
  const isPng =
    sig[0] === 0x89 &&
    sig[1] === 0x50 &&
    sig[2] === 0x4e &&
    sig[3] === 0x47 &&
    sig[4] === 0x0d &&
    sig[5] === 0x0a &&
    sig[6] === 0x1a &&
    sig[7] === 0x0a;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const colorType = buf[25]; // 6 = RGBA
  return { isPng, width, height, colorType, bytes: buf.length };
}

test('Etapa 7: todos os 4 Guardiões possuem sprites distintos e retratos dedicados 512x512 RGBA em cache offline', () => {
  const swContent = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cacheMatch = swContent.match(/'trilha-do-foco-v(\d+)'/);
  assert.ok(cacheMatch && Number(cacheMatch[1]) >= 14, 'sw.js deve estar em v14+');

  // Compatibilidade com nomes legados + novo sprite do Bosque
  for (const key of ['boss-vagalume', 'boss-manta', 'boss-forest', 'boss-prisma']) {
    const spriteRel = SPRITE_PATHS[key];
    assert.ok(spriteRel, `SPRITE_PATHS deve conter ${key}`);
    const absSprite = path.join(ROOT, spriteRel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(absSprite), `Sprite ausente: ${spriteRel}`);
    assert.ok(swContent.includes(spriteRel), `Sprite ausente no sw.js: ${spriteRel}`);

    const portraitRel = GUARDIAN_PORTRAIT_PATHS[key];
    assert.ok(portraitRel, `GUARDIAN_PORTRAIT_PATHS deve conter ${key}`);
    const absPortrait = path.join(ROOT, portraitRel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(absPortrait), `Retrato ausente: ${portraitRel}`);
    assert.ok(swContent.includes(portraitRel), `Retrato ausente no sw.js: ${portraitRel}`);

    const info = readPngInfo(absPortrait);
    assert.equal(info.isPng, true, `${portraitRel} deve ser PNG válido`);
    assert.equal(info.width, 512, `${portraitRel} deve ter 512px de largura`);
    assert.equal(info.height, 512, `${portraitRel} deve ter 512px de altura`);
    assert.equal(info.colorType, 6, `${portraitRel} deve ser RGBA transparente`);
  }

  // Novo sprite boss-forest.png em 512x512 RGBA
  const forestSpriteInfo = readPngInfo(path.join(ROOT, 'src/assets/boss-forest.png'));
  assert.equal(forestSpriteInfo.isPng, true);
  assert.equal(forestSpriteInfo.width, 512);
  assert.equal(forestSpriteInfo.height, 512);
  assert.equal(forestSpriteInfo.colorType, 6);
});

test('Etapa 7: campaign.js e sprites.js associam cada um dos 4 Mundos ao seu Guardião distinto', () => {
  const expected = [
    { stage: 1, world: 1, key: 'boss-vagalume', name: 'Guardião dos Vagalumes', portrait: 'guardian-vagalume-portrait.png' },
    { stage: 6, world: 2, key: 'boss-manta', name: 'Guardião das Nuvens', portrait: 'guardian-manta-portrait.png' },
    { stage: 11, world: 3, key: 'boss-forest', name: 'Guardião do Bosque', portrait: 'guardian-forest-portrait.png' },
    { stage: 16, world: 4, key: 'boss-prisma', name: 'Guardião da Nebulosa', portrait: 'guardian-prism-portrait.png' },
  ];

  for (const row of expected) {
    const stageCfg = getStageConfig(row.stage);
    const bossCfg = getBossSpriteConfig(row.world);
    assert.equal(stageCfg.guardianKey, row.key);
    assert.equal(bossCfg.key, row.key);
    assert.equal(bossCfg.name, row.name);
    assert.ok(bossCfg.portraitSrc.endsWith(row.portrait));
    assert.ok(getGuardianPortraitSrc(row.key).endsWith(row.portrait));
  }
});

test('Etapa 7: triggerBossCaptureFx adota efeito suave de sincronização e zero partículas/flash no modo baixo estímulo', () => {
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

  const normalEngine = new FocusGameEngine(fakeCanvas, {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(11), // Mundo 3 — Bosque dos Ventos
    biomeIndex: 2,
    lowStim: false,
  });
  normalEngine.width = 800;
  normalEngine.height = 500;
  normalEngine.triggerBossCaptureFx();

  assert.ok(normalEngine.particles.length <= 20, 'Efeito normal deve limitar partículas para evitar sobrecarga visual');
  assert.ok(normalEngine.bossCaptureFlashMs <= 500, 'Brilho de sincronização deve ser breve e suave');
  assert.match(normalEngine.feedbackBanner.text, /Guardião do Bosque sincronizado/);

  const calmEngine = new FocusGameEngine(fakeCanvas, {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(11),
    biomeIndex: 2,
    lowStim: true,
  });
  calmEngine.width = 800;
  calmEngine.height = 500;
  calmEngine.triggerBossCaptureFx();

  assert.equal(calmEngine.particles.length, 0, 'Modo baixo estímulo não deve gerar partículas');
  assert.equal(calmEngine.bossCaptureFlashMs, 0, 'Modo baixo estímulo não deve ativar flash');
});
