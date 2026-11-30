import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AGE_PROFILES } from '../src/config/profiles.js';
import { FocusGameEngine } from '../src/engine/game.js';

function createMockCanvas() {
  return {
    width: 640,
    height: 360,
    getContext() {
      return {
        setTransform() {},
      };
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 640, height: 360 };
    },
    addEventListener() {},
    removeEventListener() {},
  };
}

test('setLowStim atualiza reducedMotion em tempo real durante a missão', () => {
  const engine = new FocusGameEngine(createMockCanvas(), {
    profile: AGE_PROFILES.kids,
    biomeIndex: 0,
    lowStim: false,
  });

  assert.equal(engine.lowStim, false);
  assert.equal(engine.reducedMotion, false);

  engine.setLowStim(true);
  assert.equal(engine.lowStim, true);
  assert.equal(engine.reducedMotion, true);

  engine.setLowStim(false);
  assert.equal(engine.lowStim, false);
  assert.equal(engine.reducedMotion, false);
});

test('setPaused limpa controles presos e compensa spawnedAt ao retomar para não distorcer tempo de reação', async () => {
  const engine = new FocusGameEngine(createMockCanvas(), {
    profile: AGE_PROFILES.teens,
    biomeIndex: 1,
    lowStim: false,
  });

  engine.pointerActive = true;
  engine.buttonDir = 1;
  engine.keys.left = true;
  const initialSpawnedAt = performance.now() - 200;
  engine.activeSpecimen = { spawnedAt: initialSpawnedAt, resolved: false };

  engine.setPaused(true);
  assert.equal(engine.paused, true);
  assert.equal(engine.pointerActive, false);
  assert.equal(engine.buttonDir, 0);
  assert.equal(engine.keys.left, false);

  await new Promise((r) => setTimeout(r, 35));
  engine.setPaused(false);

  assert.equal(engine.paused, false);
  assert.equal(engine.pausedAt, null);
  assert.ok(
    engine.activeSpecimen.spawnedAt >= initialSpawnedAt + 25,
    'spawnedAt deve avançar pelo tempo pausado para preservar precisão do RT'
  );
});

test('ergonomia mobile: safe-area, landscape e auto-pausa em background presentes', () => {
  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8');

  assert.ok(css.includes('safe-area-inset-top'), 'CSS deve respeitar safe-area-inset-top');
  assert.ok(css.includes('orientation: landscape'), 'CSS deve adaptar HUD para mobile landscape');
  assert.ok(css.includes('touch-action: none'), 'Controles táteis devem desativar gestos acidentais');
  assert.ok(main.includes('visibilitychange'), 'main.js deve acionar Auto-Pausa Segura em background');
});
