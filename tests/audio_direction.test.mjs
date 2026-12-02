import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { GentleAudio } from '../src/engine/audio.js';
import { createCrewMemberData } from '../src/engine/crew.js';
import { sanitizePreferences } from '../src/engine/progress.js';

function createRichFakeAudioContext() {
  const oscs = [];
  const filters = [];
  const bufferSources = [];
  const gains = [];

  const ctx = {
    state: 'running',
    currentTime: 2,
    sampleRate: 22050,
    destination: {},
    suspend: () => {
      ctx.state = 'suspended';
      return Promise.resolve();
    },
    resume: () => {
      ctx.state = 'running';
      return Promise.resolve();
    },
    createDynamicsCompressor: () => ({
      threshold: { setValueAtTime: () => {} },
      knee: { setValueAtTime: () => {} },
      ratio: { setValueAtTime: () => {} },
      attack: { setValueAtTime: () => {} },
      release: { setValueAtTime: () => {} },
      connect: () => {},
    }),
    createOscillator: () => {
      const osc = {
        type: 'sine',
        freqValues: [],
        started: false,
        stopped: false,
        disconnected: false,
        frequency: {
          setValueAtTime: (v) => osc.freqValues.push(v),
          setTargetAtTime: (v) => osc.freqValues.push(v),
          exponentialRampToValueAtTime: (v) => osc.freqValues.push(v),
        },
        connect: () => {},
        disconnect: () => {
          osc.disconnected = true;
        },
        start: () => {
          osc.started = true;
        },
        stop: () => {
          osc.stopped = true;
        },
        onended: null,
      };
      oscs.push(osc);
      return osc;
    },
    createGain: () => {
      const g = {
        values: [],
        disconnected: false,
        gain: {
          cancelScheduledValues: () => {},
          setValueAtTime: (v) => g.values.push(v),
          setTargetAtTime: (v) => g.values.push(v),
          exponentialRampToValueAtTime: (v) => g.values.push(v),
        },
        connect: () => {},
        disconnect: () => {
          g.disconnected = true;
        },
      };
      gains.push(g);
      return g;
    },
    createBuffer: (channels, length) => {
      const data = new Float32Array(length);
      return {
        numberOfChannels: channels,
        length,
        getChannelData: () => data,
      };
    },
    createBufferSource: () => {
      const src = {
        buffer: null,
        loop: false,
        started: false,
        stopped: false,
        disconnected: false,
        connect: () => {},
        disconnect: () => {
          src.disconnected = true;
        },
        start: () => {
          src.started = true;
        },
        stop: () => {
          src.stopped = true;
        },
      };
      bufferSources.push(src);
      return src;
    },
    createBiquadFilter: () => {
      const f = {
        type: 'lowpass',
        freqValues: [],
        disconnected: false,
        frequency: {
          setValueAtTime: (v) => f.freqValues.push(v),
          setTargetAtTime: (v) => f.freqValues.push(v),
        },
        Q: { setValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {
          f.disconnected = true;
        },
      };
      filters.push(f);
      return f;
    },
  };

  return { ctx, oscs, filters, bufferSources, gains };
}

test('Direção de Áudio: som contínuo da nave opera fora da faixa vocal (<260 Hz), reutiliza grafo e silencia em lowStim/mudo', () => {
  const { ctx, oscs, filters, bufferSources } = createRichFakeAudioContext();
  const g = new GentleAudio();
  g.ctx = ctx;

  const started = g.startShipAmbience({ worldNumber: 2 });
  assert.equal(started, true);
  assert.equal(oscs.length, 1, 'Deve criar 1 sub-oscilador persistente para o motor');
  assert.equal(bufferSources.length, 1, 'Deve criar 1 buffer em loop para ruído suave dos propulsores');
  assert.equal(bufferSources[0].loop, true);
  assert.equal(filters.length, 1);
  assert.equal(filters[0].type, 'lowpass');
  assert.ok(oscs[0].freqValues[0] < 160, 'Motor da nave deve ficar na faixa grave (< 160 Hz)');
  assert.ok(filters[0].freqValues[0] <= 300, 'Filtro dos propulsores deve ficar abaixo da faixa principal da voz (<= 300 Hz)');

  // Modulação contínua não aloca novos osciladores
  g.lastAmbienceUpdateAt = 0;
  g.updateShipAmbience({ speedRatio: 1.5, steerDelta: 0.2, bossLockOn: true, active: true });
  assert.equal(oscs.length, 1, 'updateShipAmbience não deve alocar novos nós por frame');
  assert.ok(oscs[0].freqValues.length >= 2, 'Frequência do motor deve modular com velocidade/movimento');
  assert.ok(
    filters[0].freqValues.every((f) => f <= 300),
    'Corte do filtro passa-baixa deve permanecer <= 300 Hz mesmo em alta velocidade'
  );

  // Modo baixo estímulo desliga imediatamente o ambiente da nave
  g.setPreferences({ lowStim: true });
  assert.equal(g.ambience, null);
  assert.equal(oscs[0].stopped, true);
  assert.equal(bufferSources[0].stopped, true);

  // Não reinicia enquanto lowStim estiver ativo
  assert.equal(g.startShipAmbience({ worldNumber: 2 }), false);
});

test('Direção de Áudio: portais comuns são silenciosos; portais especiais, mundos e Boss têm assinatura própria', () => {
  const { ctx, oscs } = createRichFakeAudioContext();
  const g = new GentleAudio();
  g.ctx = ctx;

  // Portal comum: zero osciladores
  g.playPortalPass({ special: false });
  assert.equal(oscs.length, 0, 'Portal comum deve ser silencioso para evitar repetição e respeitar audiobooks');

  // Portal especial: som próprio
  g.playPortalPass({ special: true });
  assert.equal(oscs.length, 2, 'Portal especial deve emitir assinatura sonora breve');

  // Mudança de mundo: transição -> descoberta -> novo ambiente (3 notas)
  const beforeWorld = oscs.length;
  g.playWorldTransition(3);
  assert.equal(oscs.length - beforeWorld, 3, 'Mudança de mundo deve agendar 3 etapas sonoras');

  // Presença do Boss
  const beforeBoss = oscs.length;
  g.playBossPresence();
  assert.equal(oscs.length - beforeBoss, 2, 'Presença do Boss deve emitir assinatura reconhecível');

  // Carregamento progressivo do laser do Boss (pulsos discretos por patamar)
  const beforeLaser = oscs.length;
  g.updateBossLaserCharge(0.3, true);
  g.updateBossLaserCharge(0.35, true); // Mesmo patamar: não repete
  g.updateBossLaserCharge(0.6, true); // Patamar 2
  g.updateBossLaserCharge(0.85, true); // Patamar 3
  assert.equal(oscs.length - beforeLaser, 3, 'Carregamento do laser deve emitir 3 patamares discretos sem zumbido contínuo');

  // Captura/impacto reseta o carregamento do laser
  g.playBossCapture();
  assert.equal(g.lastLaserStep, 0);
});

test('Direção de Áudio: acerto de alvo dispara som curto + vibração tátil com cooldown e respeita desligamento independente', () => {
  const { ctx, oscs } = createRichFakeAudioContext();
  const prevNav = globalThis.navigator;
  const vibrateCalls = [];
  const fakeSession = { type: 'playback' };

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      vibrate: (pattern) => {
        vibrateCalls.push(pattern);
        return true;
      },
      audioSession: fakeSession,
    },
  });

  try {
    const g = new GentleAudio();
    g.ctx = ctx;

    g.playTargetHit();
    assert.equal(fakeSession.type, 'ambient', 'Deve configurar audioSession.type = ambient para convivência com audiobook');
    assert.equal(oscs.length, 2, 'Acerto de alvo deve tocar 2 notas curtas e satisfatórias');
    assert.equal(vibrateCalls.length, 1);
    assert.equal(vibrateCalls[0], 18);

    // Cooldown impede vibração em rajada imediata
    g.playTargetHit();
    assert.equal(vibrateCalls.length, 1, 'Cooldown deve evitar rajadas táteis');

    // Desativar haptics independentemente mantém som, mas bloqueia vibração
    g.lastHapticAt = 0;
    g.setPreferences({ hapticsEnabled: false });
    g.playTargetHit();
    assert.equal(vibrateCalls.length, 1, 'hapticsEnabled=false deve bloquear vibração');

    // Desativar SFX bloqueia efeitos de ação
    const beforeSfxOff = oscs.length;
    g.setPreferences({ sfxEnabled: false });
    g.playTargetHit();
    g.playWorldTransition(2);
    assert.equal(oscs.length, beforeSfxOff, 'sfxEnabled=false deve silenciar efeitos de ação');
  } finally {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: prevNav,
    });
  }
});

test('Direção de Áudio: preferências independentes existem em crew.js, progress.js e index.html (W3C COGA)', () => {
  const member = createCrewMemberData('kids');
  assert.equal(member.preferences.ambientSound, true);
  assert.equal(member.preferences.sfxEnabled, true);
  assert.equal(member.preferences.hapticsEnabled, true);

  const sanitized = sanitizePreferences({
    ambientSound: false,
    sfxEnabled: true,
    hapticsEnabled: false,
  });
  assert.equal(sanitized.ambientSound, false);
  assert.equal(sanitized.sfxEnabled, true);
  assert.equal(sanitized.hapticsEnabled, false);

  const html = fs.readFileSync(path.resolve('index.html'), 'utf8');
  assert.ok(html.includes('id="chk-ambient-sound"'), 'index.html deve expor controle de Som da nave');
  assert.ok(html.includes('id="chk-sfx-enabled"'), 'index.html deve expor controle de Efeitos de ação');
  assert.ok(html.includes('id="chk-haptics-enabled"'), 'index.html deve expor controle de Vibração');
});
