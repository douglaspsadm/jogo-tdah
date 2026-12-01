import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { AGE_PROFILES, BIOMES } from '../src/config/profiles.js';
import { WORLDS } from '../src/config/worlds.js';
import { getStageConfig } from '../src/engine/campaign.js';
import { FocusGameEngine } from '../src/engine/game.js';
import { parseBackupJson } from '../src/engine/progress.js';
import { getWorldMeta } from '../src/engine/worldmap.js';

function createFakeCanvas() {
  const noop = () => {};
  const fakeCtx = {
    setTransform: noop,
    clearRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    setLineDash: noop,
    fillRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    arc: noop,
    ellipse: noop,
    roundRect: noop,
    fillText: noop,
    measureText: () => ({ width: 50 }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  };
  return {
    getContext: () => fakeCtx,
    getBoundingClientRect: () => ({ width: 390, height: 700, left: 0, top: 0 }),
    addEventListener: noop,
    removeEventListener: noop,
  };
}

test('Etapa 12: pausa interrompe agendamento de requestAnimationFrame e retomada religa sem duplicação', () => {
  const origRaf = globalThis.requestAnimationFrame;
  const origCancel = globalThis.cancelAnimationFrame;
  let rafCalls = 0;
  globalThis.requestAnimationFrame = () => {
    rafCalls += 1;
    return rafCalls;
  };
  globalThis.cancelAnimationFrame = () => {};

  try {
    const engine = new FocusGameEngine(createFakeCanvas(), {
      profile: AGE_PROFILES.kids,
      stageConfig: getStageConfig(1),
    });
    engine.running = true;
    engine.paused = true;
    engine.rafId = 99;
    engine.loop(performance.now());
    assert.equal(engine.rafId, null, 'rAF deve parar ao pausar');
    assert.equal(rafCalls, 0);

    // Retomar religa exatamente 1 rAF
    engine.setPaused(false);
    assert.equal(rafCalls, 1);
    assert.equal(engine.rafId, 1);

    // Chamar setPaused(false) de novo não duplica rAF
    engine.setPaused(false);
    assert.equal(rafCalls, 1);
    engine.destroy();
  } finally {
    globalThis.requestAnimationFrame = origRaf;
    globalThis.cancelAnimationFrame = origCancel;
  }
});

test('Etapa 12: fonte única de Mundos e Biomas unifica nomes entre worlds.js, profiles.js, campaign.js e worldmap.js', () => {
  assert.equal(WORLDS.length, 4);
  WORLDS.forEach((w, idx) => {
    assert.equal(BIOMES[idx].id, w.id);
    assert.equal(BIOMES[idx].name, w.name);
    assert.equal(getWorldMeta(w.worldNumber).name, w.name);
    assert.equal(getStageConfig((w.worldNumber - 1) * 5 + 1).worldName, w.name);
  });
});

test('Etapa 12: parseBackupJson bloqueia prototype pollution (__proto__/constructor), chaves inválidas e IDs desconhecidos', () => {
  const raw = JSON.stringify({
    ageId: 'adults',
    interests: ['space', 'invalid_topic', '__proto__'],
    preferences: {
      craftSkinId: 'malicious_skin',
      pilotId: 'none',
    },
    dailySeconds: {
      '2026-12-01': 120,
      '__proto__': 999,
      constructor: 500,
      'lixo-invalido': 300,
    },
    sessions: [],
  });
  const parsed = parseBackupJson(raw);
  assert.deepEqual(parsed.interests, ['space']);
  assert.equal(parsed.preferences.craftSkinId, undefined);
  assert.deepEqual(Object.keys(parsed.dailySeconds), ['2026-12-01']);
  assert.equal(parsed.dailySeconds['2026-12-01'], 120);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.dailySeconds, 'constructor'), false);
});

test('Etapa 12: CSP, acessibilidade, PWA manifest e Service Worker atendem requisitos', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(!html.includes('style="margin-top: 12px;"'), 'index.html não deve ter style inline');

  const sw = fs.readFileSync('sw.js', 'utf8');
  assert.ok(sw.includes('ignoreSearch: true'));
  assert.ok(sw.includes('Response.error()'));
  assert.ok(sw.includes('resp.status >= 500'));

  const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  assert.equal(manifest.theme_color, '#FAF8F4');
  assert.equal(manifest.background_color, '#FAF8F4');
  assert.equal(manifest.id, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.icons.every((i) => !String(i.purpose || '').includes('any maskable')));
});
