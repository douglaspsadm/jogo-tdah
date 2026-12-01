/**
 * Leitura em voz alta (TTS) estritamente local em PT-BR via Web Speech API do navegador.
 * Garantia real de privacidade: seleciona SOMENTE vozes PT-BR com localService === true,
 * sem fallback automático para vozes remotas/nuvem.
 */

const PTBR_VOICE_HINTS = ['luciana', 'francisca', 'maria', 'vitoria', 'vitória', 'camila', 'fernanda'];
let cachedVoice = null;
let voicesListenerBound = false;
const voiceChangeListeners = new Set();

export function isTtsApiAvailable() {
  return typeof window !== 'undefined' && Boolean(window.speechSynthesis);
}

export function resolvePtBrVoiceFromList() {
  if (!isTtsApiAvailable()) return null;
  const voices =
    typeof window.speechSynthesis.getVoices === 'function'
      ? window.speechSynthesis.getVoices() || []
      : [];
  const localPtBr = voices.filter(
    (v) =>
      v &&
      v.localService === true &&
      typeof v.lang === 'string' &&
      v.lang.replace('_', '-').toLowerCase().startsWith('pt-br')
  );
  if (!localPtBr.length) return null;
  const preferred = localPtBr.find((v) =>
    PTBR_VOICE_HINTS.some((h) => `${v.name || ''} ${v.voiceURI || ''}`.toLowerCase().includes(h))
  );
  return preferred || localPtBr[0];
}

function bindVoicesChangedListener() {
  if (voicesListenerBound || !isTtsApiAvailable()) return;
  voicesListenerBound = true;
  const handleVoicesChanged = () => {
    cachedVoice = resolvePtBrVoiceFromList();
    voiceChangeListeners.forEach((cb) => {
      try {
        cb(Boolean(cachedVoice));
      } catch {
        // Ignora erro em listener isolado
      }
    });
  };
  try {
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
    }
  } catch {
    // Ignora navegadores sem EventTarget em speechSynthesis
  }
}

export function onTtsVoicesChange(callback) {
  if (typeof callback !== 'function') return () => {};
  bindVoicesChangedListener();
  voiceChangeListeners.add(callback);
  return () => {
    voiceChangeListeners.delete(callback);
  };
}

export function resetTtsCacheForTests() {
  cachedVoice = null;
  voicesListenerBound = false;
  voiceChangeListeners.clear();
}

function pickLocalPtBrVoice() {
  bindVoicesChangedListener();
  const resolved = resolvePtBrVoiceFromList();
  cachedVoice = resolved;
  return cachedVoice;
}

export function hasLocalPtBrVoice() {
  return Boolean(pickLocalPtBrVoice());
}

/**
 * Retorna true apenas quando a API está disponível E existe uma voz PT-BR
 * verificavelmente local (localService === true).
 */
export function isTtsSupported() {
  return hasLocalPtBrVoice();
}

let stuckGuardTimerId = null;

function clearStuckGuardTimer() {
  if (stuckGuardTimerId !== null) {
    clearTimeout(stuckGuardTimerId);
    stuckGuardTimerId = null;
  }
}

export function stopSpeaking() {
  clearStuckGuardTimer();
  if (!isTtsApiAvailable()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignora falha silenciosa de cancelamento
  }
}

export function speakPtBr(text, { rate = 0.88 } = {}) {
  const clean = String(text ?? '').trim();
  if (!clean || !isTtsApiAvailable()) return false;
  const voice = pickLocalPtBrVoice();
  if (!voice) return false;
  try {
    clearStuckGuardTimer();
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'pt-BR';
    utter.rate = rate;
    utter.pitch = 1.02;
    utter.voice = voice;
    utter.onend = () => clearStuckGuardTimer();
    utter.onerror = () => clearStuckGuardTimer();

    // Timeout defensivo para liberar fila caso Safari iOS / Android Chrome trave após cancel() consecutivo
    const guardMs = Math.max(8000, Math.min(25000, clean.length * 140));
    stuckGuardTimerId = setTimeout(() => {
      stuckGuardTimerId = null;
      try {
        if (isTtsApiAvailable() && window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // Ignora falha silenciosa
      }
    }, guardMs);
    if (typeof stuckGuardTimerId?.unref === 'function') {
      stuckGuardTimerId.unref();
    }

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    clearStuckGuardTimer();
    return false;
  }
}
