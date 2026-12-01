/**
 * Áudio procedural suave via Web Audio API (offline, sem arquivos externos).
 * Sem aceleração estressante de trilha sonora; mudo imediato em 1 toque com
 * GainNode mestre e cancelamento explícito de osciladores agendados (M-09).
 */

export class GentleAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.masterGainCtx = null;
    this.activeNodes = new Set();
    this.muted = false;
  }

  ensureMasterGain(ctx) {
    if (!ctx) return null;
    if (this.masterGain && this.masterGainCtx === ctx) {
      return this.masterGain;
    }
    try {
      const master = ctx.createGain();
      const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
      master.gain.setValueAtTime(this.muted ? 0 : 1, now);
      master.connect(ctx.destination);
      this.masterGain = master;
      this.masterGainCtx = ctx;
      return master;
    } catch {
      return null;
    }
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          this.ctx = null;
          return null;
        }
      }
    }
    if (!this.ctx || this.ctx.state === 'closed') return null;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      try {
        const res = this.ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // iOS/autoplay pode rejeitar resume síncrono
      }
    }
    if (this.ctx.state === 'running') {
      const master = this.ensureMasterGain(this.ctx);
      if (master) {
        const now = Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
        if (typeof master.gain.cancelScheduledValues === 'function') {
          master.gain.cancelScheduledValues(now);
        }
        master.gain.setValueAtTime(1, now);
      }
    }
    return this.ctx;
  }

  stopAllActiveNodes() {
    const now = this.ctx && Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
    for (const entry of this.activeNodes) {
      const { osc, gain } = entry;
      try {
        osc.onended = null;
      } catch {
        // Ignora
      }
      try {
        if (typeof osc.stop === 'function') {
          osc.stop(now);
        }
      } catch {
        // Oscilador já finalizado ou não iniciado
      }
      try {
        if (typeof osc.disconnect === 'function') osc.disconnect();
        if (typeof gain.disconnect === 'function') gain.disconnect();
      } catch {
        // Ignora caso já desconectado
      }
    }
    this.activeNodes.clear();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      if (this.masterGain && this.masterGainCtx === this.ctx && this.ctx) {
        try {
          const now = Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
          if (typeof this.masterGain.gain.cancelScheduledValues === 'function') {
            this.masterGain.gain.cancelScheduledValues(now);
          }
          this.masterGain.gain.setValueAtTime(0, now);
        } catch {
          // Ignora falha pontual no ganho mestre
        }
      }
      this.stopAllActiveNodes();
      if (
        this.ctx &&
        this.ctx.state === 'running' &&
        typeof this.ctx.suspend === 'function'
      ) {
        try {
          const res = this.ctx.suspend();
          if (res && typeof res.catch === 'function') {
            res.catch(() => {});
          }
        } catch {
          // Ignora falha pontual de suspend
        }
      }
    }
  }

  scheduleTone(ctx, freq, durationSec, volume, type, delaySec) {
    if (this.muted || !ctx || ctx.state !== 'running') return;
    try {
      const master = this.ensureMasterGain(ctx);
      if (!master) return;
      const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
      if (typeof master.gain.cancelScheduledValues === 'function') {
        master.gain.cancelScheduledValues(now);
      }
      master.gain.setValueAtTime(1, now);

      const startAt = now + Math.max(0, Number.isFinite(delaySec) ? delaySec : 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(volume, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

      osc.connect(gain);
      gain.connect(master);

      const entry = { osc, gain };
      this.activeNodes.add(entry);
      osc.onended = () => {
        this.activeNodes.delete(entry);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignora caso já desconectado
        }
      };
      osc.start(startAt);
      osc.stop(startAt + durationSec + 0.02);
    } catch {
      // Ignora falha pontual de agendamento em Web Audio restrito
    }
  }

  playTone(freq, durationSec = 0.12, volume = 0.08, type = 'sine', delaySec = 0) {
    if (
      !Number.isFinite(freq) ||
      freq <= 0 ||
      !Number.isFinite(durationSec) ||
      durationSec <= 0 ||
      !Number.isFinite(volume) ||
      volume <= 0
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'closed') return;
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      const requestedAt = Date.now();
      try {
        const res = typeof ctx.resume === 'function' ? ctx.resume() : null;
        if (res && typeof res.then === 'function') {
          res
            .then(() => {
              if (!this.muted && ctx.state === 'running' && Date.now() - requestedAt < 250) {
                this.scheduleTone(ctx, freq, durationSec, volume, type, delaySec);
              }
            })
            .catch(() => {});
        }
      } catch {
        // iOS/autoplay pode rejeitar resume
      }
      return;
    }
    this.scheduleTone(ctx, freq, durationSec, volume, type, delaySec);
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
