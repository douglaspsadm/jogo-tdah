/**
 * Leitura em voz alta (TTS) local em PT-BR via Web Speech API do navegador.
 * Pensado para crianças que ainda estão aprendendo a ler e para redução de carga de leitura.
 * 100% local no aparelho, sem envio de áudio à nuvem.
 */

export function isTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

const PTBR_VOICE_HINTS = ['luciana', 'francisca', 'maria', 'vitoria', 'vitória', 'camila', 'fernanda'];
let cachedVoice = null;
let voicesListenerBound = false;

function resolvePtBrVoiceFromList() {
  if (!isTtsSupported()) return null;
  const voices =
    typeof window.speechSynthesis.getVoices === 'function'
      ? window.speechSynthesis.getVoices() || []
      : [];
  const ptBr = voices.filter(
    (v) => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith('pt-br')
  );
  if (!ptBr.length) return null;
  const preferred = ptBr.find((v) =>
    PTBR_VOICE_HINTS.some((h) => `${v.name} ${v.voiceURI}`.toLowerCase().includes(h))
  );
  return preferred || ptBr[0];
}

function bindVoicesChangedListener() {
  if (voicesListenerBound || !isTtsSupported()) return;
  voicesListenerBound = true;
  try {
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        cachedVoice = resolvePtBrVoiceFromList();
      });
    }
  } catch {
    // Ignora navegadores sem EventTarget em speechSynthesis
  }
}

function pickPtBrVoice() {
  bindVoicesChangedListener();
  const resolved = resolvePtBrVoiceFromList();
  if (resolved) cachedVoice = resolved;
  return cachedVoice;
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
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignora falha silenciosa de cancelamento
  }
}

export function speakPtBr(text, { rate = 0.88 } = {}) {
  const clean = String(text ?? '').trim();
  if (!clean || !isTtsSupported()) return false;
  try {
    clearStuckGuardTimer();
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'pt-BR';
    utter.rate = rate;
    utter.pitch = 1.02;
    const voice = pickPtBrVoice();
    if (voice) utter.voice = voice;
    utter.onend = () => clearStuckGuardTimer();
    utter.onerror = () => clearStuckGuardTimer();

    // Timeout defensivo para liberar fila caso Safari iOS / Android Chrome trave após cancel() consecutivo
    const guardMs = Math.max(8000, Math.min(25000, clean.length * 140));
    stuckGuardTimerId = setTimeout(() => {
      stuckGuardTimerId = null;
      try {
        if (isTtsSupported() && window.speechSynthesis.speaking) {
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
