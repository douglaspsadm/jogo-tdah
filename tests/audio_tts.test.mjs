import test from 'node:test';
import assert from 'node:assert/strict';

import { GentleAudio } from '../src/engine/audio.js';
import {
  hasLocalPtBrVoice,
  isTtsApiAvailable,
  isTtsSupported,
  onTtsVoicesChange,
  resetTtsCacheForTests,
  resolvePtBrVoiceFromList,
  speakPtBr,
  stopSpeaking,
} from '../src/engine/tts.js';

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

  // Verifica silenciamento imediato (M-09 cancela e desconecta os 4 osciladores agendados)
  g.setMuted(true);
  assert.equal(disconnectedOsc, 4, 'setMuted(true) deve desconectar os 4 osciladores agendados');
  assert.equal(disconnectedGain, 4, 'setMuted(true) deve desconectar os 4 gains agendados');
  const before = scheduled.length;
  g.playTargetHit();
  g.playComplete();
  assert.equal(scheduled.length, before, 'Nenhuma nota deve ser agendada quando mudo');

  // Verifica disconnect no onended isoladamente
  disconnectedOsc = 0;
  disconnectedGain = 0;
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

test('M-09: setMuted(true) zera GainNode mestre, cancela osciladores agendados e reativação só toca novas notas', () => {
  const createdOscs = [];
  const masterGainValues = [];
  let gainCount = 0;

  const fakeCtx = {
    state: 'running',
    currentTime: 5,
    destination: {},
    suspend: () => {
      fakeCtx.state = 'suspended';
      return Promise.resolve();
    },
    resume: () => {
      fakeCtx.state = 'running';
      return Promise.resolve();
    },
    createOscillator: () => {
      const osc = {
        type: 'sine',
        frequency: { setValueAtTime: () => {} },
        connect: () => {},
        disconnectCalls: 0,
        stopCalls: 0,
        disconnect() {
          this.disconnectCalls += 1;
        },
        start: () => {},
        stop() {
          this.stopCalls += 1;
        },
        onended: null,
      };
      createdOscs.push(osc);
      return osc;
    },
    createGain: () => {
      const idx = gainCount++;
      const node = {
        gain: {
          cancelScheduledValues: () => {},
          setValueAtTime: (val) => {
            if (idx === 0) masterGainValues.push(val);
          },
          exponentialRampToValueAtTime: () => {},
        },
        connect: () => {},
        disconnect: () => {},
      };
      return node;
    },
  };

  const g = new GentleAudio();
  g.ctx = fakeCtx;

  // Agenda acorde de 4 notas
  g.playBossCapture();
  assert.equal(createdOscs.length, 4);
  assert.equal(g.activeNodes.size, 4);

  // Silencia imediatamente: zera ganho mestre, para e limpa os 4 osciladores
  g.setMuted(true);
  assert.equal(masterGainValues[masterGainValues.length - 1], 0);
  assert.equal(g.activeNodes.size, 0);
  for (const osc of createdOscs) {
    assert.ok(osc.stopCalls >= 2, 'Oscilador agendado deve receber stop imediato ao silenciar');
    assert.ok(osc.disconnectCalls >= 1);
  }

  // Chamadas repetidas de mudo são idempotentes
  assert.doesNotThrow(() => {
    g.setMuted(true);
    g.setMuted(true);
  });

  // Reativa e dispara nova nota: notas antigas não retornam, nova nota funciona
  g.setMuted(false);
  assert.equal(g.activeNodes.size, 0);
  g.playZoneHit();
  assert.equal(createdOscs.length, 5);
  assert.equal(g.activeNodes.size, 1);
  assert.equal(masterGainValues[masterGainValues.length - 1], 1);

  // onended remove nó do conjunto ativo
  createdOscs[4].onended();
  assert.equal(g.activeNodes.size, 0);
});

test('TTS (privacidade): escolhe somente voz PT-BR com localService === true, rejeita remotas/outros idiomas e reage a voiceschanged', () => {
  const prevWindow = globalThis.window;
  const prevUtter = globalThis.SpeechSynthesisUtterance;

  let currentVoices = [];
  let speakCalls = 0;
  let lastUtterance = null;
  const listeners = new Map();

  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
      this.lang = '';
      this.rate = 1;
      this.pitch = 1;
      this.voice = null;
    }
  };

  globalThis.window = {
    speechSynthesis: {
      speaking: false,
      getVoices: () => currentVoices,
      cancel: () => {},
      speak: (u) => {
        speakCalls += 1;
        lastUtterance = u;
      },
      addEventListener: (type, cb) => {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(cb);
      },
    },
  };

  try {
    resetTtsCacheForTests();
    assert.equal(isTtsApiAvailable(), true);

    // 1. Apenas voz PT-BR remota e voz en-US local -> rejeitadas
    currentVoices = [
      { name: 'Google português do Brasil', lang: 'pt-BR', localService: false, voiceURI: 'remote-pt' },
      { name: 'Samantha', lang: 'en-US', localService: true, voiceURI: 'local-en' },
    ];
    assert.equal(resolvePtBrVoiceFromList(), null);
    assert.equal(hasLocalPtBrVoice(), false);
    assert.equal(isTtsSupported(), false);
    assert.equal(speakPtBr('Olá mundo'), false);
    assert.equal(speakCalls, 0);

    // 2. Registra callback de voiceschanged e simula chegada de voz PT-BR local
    let notifiedValue = null;
    const unsubscribe = onTtsVoicesChange((available) => {
      notifiedValue = available;
    });

    currentVoices = [
      ...currentVoices,
      { name: 'Luciana', lang: 'pt-BR', localService: true, voiceURI: 'local-luciana' },
    ];
    (listeners.get('voiceschanged') || []).forEach((cb) => cb());

    assert.equal(notifiedValue, true);
    assert.equal(hasLocalPtBrVoice(), true);
    assert.equal(isTtsSupported(), true);
    assert.equal(resolvePtBrVoiceFromList()?.name, 'Luciana');

    assert.equal(speakPtBr('Foco no alvo'), true);
    assert.equal(speakCalls, 1);
    assert.equal(lastUtterance.voice?.name, 'Luciana');
    assert.equal(lastUtterance.voice?.localService, true);
    unsubscribe();
  } finally {
    resetTtsCacheForTests();
    globalThis.window = prevWindow;
    globalThis.SpeechSynthesisUtterance = prevUtter;
  }
});

