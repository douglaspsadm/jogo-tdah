/**
 * Áudio procedural suave via Web Audio API (offline, sem arquivos externos).
 * Sem aceleração estressante de trilha sonora; mudo em 1 toque.
 */

export class GentleAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted')) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  playTone(freq, durationSec = 0.12, volume = 0.08, type = 'sine', delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const startAt = ctx.currentTime + Math.max(0, delaySec);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);

    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignora caso já desconectado
      }
    };
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.02);
  }

  playZoneHit() {
    this.playTone(523.25, 0.11, 0.055, 'sine', 0); // C5 suave
  }

  playTargetHit() {
    this.playTone(659.25, 0.10, 0.075, 'triangle', 0); // E5
    this.playTone(783.99, 0.14, 0.075, 'triangle', 0.055); // G5
  }

  playGentleNudge() {
    // Feedback neutro e não punitivo para falso alarme
    this.playTone(260, 0.12, 0.045, 'sine', 0);
  }

  playRuleSwitch() {
    this.playTone(440, 0.14, 0.06, 'sine', 0);
    this.playTone(587.33, 0.18, 0.06, 'sine', 0.12);
  }

  playBossCapture() {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      this.playTone(freq, 0.24, 0.08, 'triangle', idx * 0.08);
    });
  }

  playComplete() {
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      this.playTone(freq, 0.22, 0.07, 'sine', idx * 0.11);
    });
  }
}

export const audio = new GentleAudio();
