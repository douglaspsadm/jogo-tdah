import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SPRITE_PATHS,
  getBossSpriteConfig,
  getPilotIdForAvatar,
  getPilotSpriteKey,
  getSpriteDrawable,
  preloadSprites,
} from '../src/engine/sprites.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('seleção de Guardião por Mundo usa os 4 modelos distintos (Mundos 1–4) e aplica variação de cor nos Mundos 5+', () => {
  const w1 = getBossSpriteConfig(1);
  const w2 = getBossSpriteConfig(2);
  const w3 = getBossSpriteConfig(3);
  const w4 = getBossSpriteConfig(4);
  const w5 = getBossSpriteConfig(5);
  const w9 = getBossSpriteConfig(9);

  assert.equal(w1.key, 'boss-vagalume');
  assert.equal(w1.filter, 'none');

  assert.equal(w2.key, 'boss-manta');
  assert.equal(w2.filter, 'none');

  assert.equal(w3.key, 'boss-forest');
  assert.equal(w3.filter, 'none');

  assert.equal(w4.key, 'boss-prisma');
  assert.equal(w4.filter, 'none');

  // Mundo 5+ cicla os 4 modelos e recebe variação de cor própria
  assert.equal(w5.key, 'boss-vagalume');
  assert.notEqual(w5.filter, 'none');
  assert.equal(w5.tintKey, 'w5');

  assert.equal(w9.key, 'boss-vagalume');
  assert.notEqual(w9.hue, w5.hue);
});

test('mapeamento de piloto por avatar e opção Nave Limpa (guardrail adultos)', () => {
  assert.equal(getPilotSpriteKey({ avatar: '🦊', ageId: 'kids' }), 'piloto-raposa');
  assert.equal(getPilotSpriteKey({ avatar: '🐬', ageId: 'teens' }), 'piloto-golfinho');
  assert.equal(getPilotSpriteKey({ avatar: '🦉', ageId: 'kids' }), 'piloto-coruja');

  // Opção explícita Nave Limpa (sem mascote)
  assert.equal(getPilotSpriteKey({ avatar: '🦊', pilotId: 'none', ageId: 'adults' }), null);
  assert.equal(getPilotIdForAvatar('🚀', 'adults'), 'none');
  assert.equal(getPilotSpriteKey({ avatar: '🦁', ageId: 'adults' }), null);
});

test('carregador de sprites tem fallback seguro em ambiente sem DOM e todos os 10 PNGs de sprites existem no cache do sw.js', async () => {
  await assert.doesNotReject(() => preloadSprites());
  assert.equal(getSpriteDrawable('nave-casco'), null);
  assert.equal(getSpriteDrawable('boss-vagalume', 'hue-rotate(90deg)', 'w5'), null);

  const swContent = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cacheMatch = swContent.match(/'trilha-do-foco-v(\d+)'/);
  assert.ok(cacheMatch && Number(cacheMatch[1]) >= 14, 'sw.js deve usar cache v14 ou superior');

  const keys = Object.keys(SPRITE_PATHS);
  assert.equal(keys.length, 10);
  for (const rel of Object.values(SPRITE_PATHS)) {
    const cleanRel = rel.replace(/^\.\//, '');
    assert.ok(fs.existsSync(path.join(ROOT, cleanRel)), `Asset ausente: ${cleanRel}`);
    assert.ok(swContent.includes(rel), `Asset ausente no sw.js: ${rel}`);
  }
});
