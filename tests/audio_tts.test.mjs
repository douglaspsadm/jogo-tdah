import test from 'node:test';
import assert from 'node:assert/strict';

import { GentleAudio } from '../src/engine/audio.js';
import { isTtsSupported, speakPtBr, stopSpeaking } from '../src/engine/tts.js';

test('Etapa 13: GentleAudio agenda notas no relógio do AudioContext, desconecta no onended e respeita mudo imediato', () => {
  const scheduled = [];
  let disconnectedOsc = 0;
  let disconnectedGain = 0;
  let resumeCalls = 0;

  const fakeCtx = {
    state: 'interrupted',
    currentTime: 10,
    destination: {},
    resume: () => {
      resumeCalls += 1;
      fakeCtx.state = 'running';
      return Promise.resolve();
    },
    createOscillator: () => {
      const osc = {
        type: 'sine',
        frequency: { setValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {
          disconnectedOsc += 1;
        },
        start: (t) => scheduled.push(t),
        stop: () => {},
        onended: null,
      };
      return osc;
    },
    createGain: () => ({
      gain: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
      disconnect: () => {
        disconnectedGain += 1;
      },
    }),
  };

  const g = new GentleAudio();
  g.ctx = fakeCtx;

  g.playBossCapture();
  assert.equal(resumeCalls, 1, 'Deve retomar AudioContext em estado interrupted (Safari/iOS)');
  assert.equal(scheduled.length, 4, 'Deve agendar 4 notas no AudioContext sem setTimeout');
  assert.ok(scheduled[1] > scheduled[0] && scheduled[3] > scheduled[2]);

  // Verifica silenciamento imediato
  g.setMuted(true);
  const before = scheduled.length;
  g.playTargetHit();
  g.playComplete();
  assert.equal(scheduled.length, before, 'Nenhuma nota deve ser agendada quando mudo');

  // Verifica disconnect no onended
  g.setMuted(false);
  let capturedOsc = null;
  fakeCtx.createOscillator = () => {
    capturedOsc = {
      type: 'sine',
      frequency: { setValueAtTime: () => {} },
      connect: () => {},
      disconnect: () => {
        disconnectedOsc += 1;
      },
      start: () => {},
      stop: () => {},
      onended: null,
    };
    return capturedOsc;
  };
  g.playZoneHit();
  assert.equal(typeof capturedOsc.onended, 'function');
  capturedOsc.onended();
  assert.equal(disconnectedOsc, 1);
  assert.equal(disconnectedGain, 1);
});

test('Etapa 13: GentleAudio e TTS têm fallback seguro sem window/AudioContext/speechSynthesis', () => {
  const g = new GentleAudio();
  assert.doesNotThrow(() => {
    g.playZoneHit();
    g.playTargetHit();
    g.playRuleSwitch();
    g.playComplete();
  });

  assert.equal(isTtsSupported(), false);
  assert.equal(speakPtBr('Olá'), false);
  assert.doesNotThrow(() => stopSpeaking());
});

test('Auditoria Bloco 3 ([M-04]): setMuted(true) suspende AudioContext ativo e playTone não empilha osciladores em suspended', () => {
  let suspendCalls = 0;
  let oscCalls = 0;
  let resumeCalls = 0;

  const runningCtx = {
    state: 'running',
    currentTime: 1,
    destination: {},
    suspend: () => {
      suspendCalls += 1;
      runningCtx.state = 'suspended';
      return Promise.resolve();
    },
    resume: () => {
      resumeCalls += 1;
      // Permanece preso em suspended (ex.: sem gesto do usuário no iOS)
      return new Promise(() => {});
    },
    createOscillator: () => {
      oscCalls += 1;
      return {
        type: 'sine',
        frequency: { setValueAtTime: () => {} },
        connect: () => {},
        disconnect: () => {},
        start: () => {},
        stop: () => {},
        onended: null,
      };
    },
    createGain: () => ({
      gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
      connect: () => {},
      disconnect: () => {},
    }),
  };

  const g = new GentleAudio();
  g.ctx = runningCtx;

  g.setMuted(true);
  assert.equal(suspendCalls, 1, 'setMuted(true) deve chamar ctx.suspend() quando running');
  assert.equal(runningCtx.state, 'suspended');

  // Reativa áudio com contexto ainda preso em suspended
  g.setMuted(false);
  g.playZoneHit();
  g.playTargetHit();
  assert.ok(resumeCalls >= 1, 'Deve tentar retomar AudioContext suspenso');
  assert.equal(oscCalls, 0, 'Não deve empilhar osciladores síncronos em contexto preso em suspended');
});
