import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { AGE_PROFILES } from '../src/config/profiles.js';
import { getStageConfig } from '../src/engine/campaign.js';
import { FocusGameEngine } from '../src/engine/game.js';
import { addPlayedSeconds, getDailyDosageStatus, getDefaultStore } from '../src/engine/storage.js';
import { syncMuteButtonElement, updateHudProgressElement } from '../src/ui/mission-controller.js';

function createFakeCanvas() {
  const noop = () => {};
  const fakeCtx = {
    setTransform: noop,
    clearRect: noop,
    save: noop,
    restore: noop,
    fillRect: noop,
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    fill: noop,
    stroke: noop,
    arc: noop,
    arcTo: noop,
    ellipse: noop,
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

test('M-02: inclinação sustentada de 12° fora da zona morta por >28s não dispara Pausa Segura', () => {
  const prevWindow = globalThis.window;
  globalThis.window = {
    innerWidth: 390,
    innerHeight: 844,
    screen: { orientation: { angle: 0 } },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  let inactivityPaused = 0;
  try {
    const engine = new FocusGameEngine(createFakeCanvas(), {
      profile: AGE_PROFILES.adults,
      stageConfig: getStageConfig(1, 'adults'),
      tiltEnabled: true,
      onInactivityPause: () => {
        inactivityPaused += 1;
      },
    });
    engine.phase = 'mission';
    engine.paused = false;

    // Inclinação constante de 12° (sem variação entre frames)
    engine.handleOrientation({ gamma: 12, beta: 0 });
    assert.equal(engine.tiltEngaged, true);

    for (let i = 0; i < 32; i += 1) {
      engine.update(1000);
    }

    assert.equal(inactivityPaused, 0);
    assert.equal(engine.inactivityMs, 0);
    engine.destroy();
  } finally {
    globalThis.window = prevWindow;
  }
});

test('M-02: inclinação dentro da zona morta (<=4°) permite autopausa após 28s', () => {
  const prevWindow = globalThis.window;
  globalThis.window = {
    innerWidth: 390,
    innerHeight: 844,
    screen: { orientation: { angle: 0 } },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  let inactivityPaused = 0;
  try {
    const engine = new FocusGameEngine(createFakeCanvas(), {
      profile: AGE_PROFILES.adults,
      stageConfig: getStageConfig(1, 'adults'),
      tiltEnabled: true,
      onInactivityPause: () => {
        inactivityPaused += 1;
      },
    });
    engine.phase = 'mission';
    engine.paused = false;

    engine.handleOrientation({ gamma: 2, beta: 0 });
    assert.equal(engine.tiltEngaged, false);

    for (let i = 0; i < 29; i += 1) {
      engine.update(1000);
    }

    assert.equal(inactivityPaused, 1);
    assert.equal(engine.paused, true);
    engine.destroy();
  } finally {
    globalThis.window = prevWindow;
  }
});

test('M-02: pausar, desativar tilt ou destruir motor limpa tiltEngaged e lastTiltRaw', () => {
  const prevWindow = globalThis.window;
  globalThis.window = {
    innerWidth: 390,
    innerHeight: 844,
    screen: { orientation: { angle: 0 } },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  try {
    const engine = new FocusGameEngine(createFakeCanvas(), {
      profile: AGE_PROFILES.kids,
      stageConfig: getStageConfig(1, 'kids'),
      tiltEnabled: true,
    });
    engine.phase = 'mission';
    engine.paused = false;

    engine.handleOrientation({ gamma: 15, beta: 0 });
    assert.equal(engine.tiltEngaged, true);
    assert.equal(engine.lastTiltRaw, 15);

    engine.setPaused(true);
    assert.equal(engine.tiltEngaged, false);
    assert.equal(engine.lastTiltRaw, null);

    engine.setPaused(false);
    engine.handleOrientation({ gamma: -14, beta: 0 });
    assert.equal(engine.tiltEngaged, true);
    engine.setTiltEnabled(false);
    assert.equal(engine.tiltEngaged, false);
    assert.equal(engine.lastTiltRaw, null);

    engine.destroy();

    const engine2 = new FocusGameEngine(createFakeCanvas(), {
      profile: AGE_PROFILES.kids,
      stageConfig: getStageConfig(1, 'kids'),
      tiltEnabled: true,
    });
    assert.equal(engine2.lastTiltRaw, null);
    assert.equal(engine2.tiltEngaged, false);
    engine2.destroy();
  } finally {
    globalThis.window = prevWindow;
  }
});

test('M-03: src/styles.css define --primary-hover no :root para kids/teens e preserva overrides de adults e teens_plus', () => {
  const css = fs.readFileSync('src/styles.css', 'utf8');
  const rootMatch = css.match(/:root\s*\{[\s\S]*?\}/);
  assert.ok(rootMatch, ':root deve existir em src/styles.css');
  assert.ok(
    rootMatch[0].includes('--primary-hover: #174A78;'),
    ':root deve definir --primary-hover: #174A78;'
  );
  assert.ok(css.includes('--primary-hover: #1E40AF;'));
  assert.ok(css.includes('--primary-hover: #115E59;'));
});

test('M-04: getDailyDosageStatus detecta abaixo da meta, na meta, acima da meta e reinicia em nova data', () => {
  const store = getDefaultStore('kids');
  const day1 = new Date('2026-12-01T12:00:00Z');
  const day2 = new Date('2026-12-02T12:00:00Z');

  addPlayedSeconds(store, 14 * 60, day1);
  const below = getDailyDosageStatus(store, 15, day1);
  assert.equal(below.reached, false);
  assert.equal(below.todayMin, 14);
  assert.equal(below.limitMin, 15);
  assert.equal(below.dateKey, '2026-12-01');

  addPlayedSeconds(store, 60, day1);
  const atLimit = getDailyDosageStatus(store, 15, day1);
  assert.equal(atLimit.reached, true);
  assert.equal(atLimit.todayMin, 15);

  const nextDay = getDailyDosageStatus(store, 15, day2);
  assert.equal(nextDay.reached, false);
  assert.equal(nextDay.todayMin, 0);
  assert.equal(nextDay.dateKey, '2026-12-02');
});

test('M-08: barra de progresso e botão de som mantêm semântica ARIA completa e sincronizada', () => {
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.includes('id="hud-progress-bar"'));
  assert.ok(html.includes('role="progressbar"'));
  assert.ok(html.includes('aria-valuemin="0"'));
  assert.ok(html.includes('aria-valuemax="100"'));
  assert.ok(html.includes('aria-valuenow="0"'));

  const attrs = new Map();
  const fakeBar = {
    setAttribute: (k, v) => attrs.set(k, v),
  };
  const fakeFill = { style: { width: '' } };

  updateHudProgressElement(fakeBar, fakeFill, 42.6);
  assert.equal(attrs.get('aria-valuenow'), '43');
  assert.equal(fakeFill.style.width, '42.6%');

  updateHudProgressElement(fakeBar, fakeFill, -15);
  assert.equal(attrs.get('aria-valuenow'), '0');
  assert.equal(fakeFill.style.width, '0.0%');

  updateHudProgressElement(fakeBar, fakeFill, 145);
  assert.equal(attrs.get('aria-valuenow'), '100');
  assert.equal(fakeFill.style.width, '100.0%');

  const btnAttrs = new Map();
  const fakeMuteBtn = {
    textContent: '',
    setAttribute: (k, v) => btnAttrs.set(k, v),
  };

  syncMuteButtonElement(fakeMuteBtn, false);
  assert.equal(btnAttrs.get('aria-pressed'), 'false');
  assert.equal(btnAttrs.get('aria-label'), 'Silenciar som');
  assert.equal(fakeMuteBtn.textContent, '🔊');

  syncMuteButtonElement(fakeMuteBtn, true);
  assert.equal(btnAttrs.get('aria-pressed'), 'true');
  assert.equal(btnAttrs.get('aria-label'), 'Ativar som');
  assert.equal(fakeMuteBtn.textContent, '🔇');
});

test('Regressão #1: modo baixo estímulo de sessão (noturno/energia) permanece ativo na 2ª missão após consumeGentleOverride()', () => {
  const mainSrc = fs.readFileSync('src/main.js', 'utf8');
  const missionSrc = fs.readFileSync('src/ui/mission-controller.js', 'utf8');
  assert.ok(
    mainSrc.includes('getSessionLowStimOverride: () => sessionLowStimOverride'),
    'main.js deve expor getSessionLowStimOverride ao missionController'
  );
  assert.ok(
    missionSrc.includes('gentleOverride?.lowStim || getSessionLowStimOverride() || appState.store.preferences.lowStim'),
    'mission-controller.js deve manter effectiveLowStim ativo em missões subsequentes da mesma sessão'
  );
  assert.ok(
    mainSrc.includes('Boolean(appState.store.preferences.lowStim || sessionLowStimOverride)'),
    'btnLowStimToggle deve alternar a partir do estado efetivo da sessão'
  );
});

test('Regressão #5: tempo ativo na fase tutorial1 é contabilizado em autosaveAccMs para dosagem diária', () => {
  let savedSeconds = 0;
  const engine = new FocusGameEngine(createFakeCanvas(), {
    profile: AGE_PROFILES.kids,
    stageConfig: getStageConfig(1, 'kids'),
    onAutosave: (sec) => {
      savedSeconds += sec;
    },
  });
  engine.phase = 'tutorial1';
  engine.paused = false;

  engine.update(10000);
  assert.equal(savedSeconds, 10);
  engine.destroy();
});

