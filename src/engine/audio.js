/**
 * Direção de Áudio — Trilha do Foco (100% Web Audio API procedural, offline-first).
 *
 * Hierarquia sonora (compatível com audiobooks/podcasts e W3C COGA):
 *  1. Ambiente  → som contínuo suave da nave/propulsores (faixa grave < 260 Hz, fora da voz humana)
 *  2. Interação → acerto de alvo (curto, satisfatório + resposta tátil/vibração curta opcional)
 *  3. Eventos   → portais comuns silenciosos; portais especiais, descoberta e mudança de mundo com assinatura própria
 *  4. Perigo    → Guardião/Boss (presença, carregamento reconhecível do laser e impacto/sincronização)
 *
 * Guardrails Padrão Ouro:
 *  - Convivência com áudio externo via navigator.audioSession.type = 'ambient' quando suportado
 *  - Controles independentes: Som da Nave (ambiente), Efeitos de Ação e Vibração (haptics)
 *  - Respeito estrito a Mudo em 1 toque (M-09), Modo Baixo Estímulo (lowStim), Pausa Segura e prefers-reduced-motion
 */

const WORLD_TONICS_HZ = Object.freeze([261.63, 293.66, 329.63, 392.0]); // C4, D4, E4, G4

export class GentleAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.masterGainCtx = null;
    this.limiter = null;
    this.activeNodes = new Set();
    this.muted = false;

    // Controles sensoriais independentes (salvos nas preferências locais)
    this.ambientEnabled = true;
    this.sfxEnabled = true;
    this.hapticsEnabled = true;
    this.lowStim = false;

    // Estado do grafo persistente da nave (zero alocação por frame)
    this.ambience = null;
    this.ambienceWanted = false;
    this.ambienceWorld = 1;
    this.lastAmbienceUpdateAt = 0;

    // Estado do carregamento do laser do Boss (tensão progressiva limpa)
    this.bossLaser = null;
    this.lastLaserStep = 0;

    // Cooldown de vibração tátil para evitar saturação sensorial
    this.lastHapticAt = 0;
    this.hapticCooldownMs = 120;
  }

  unlockFromGesture() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'closed') return;
    const onReady = () => {
      if (this.ambienceWanted && !this.ambience && !this.muted && this.ambientEnabled && !this.lowStim) {
        this.startShipAmbience({ worldNumber: this.ambienceWorld });
      }
    };
    if (ctx.state === 'running') {
      onReady();
    } else if (typeof ctx.resume === 'function') {
      try {
        const res = ctx.resume();
        if (res && typeof res.then === 'function') {
          res.then(onReady).catch(() => {});
        }
      } catch {
        // Ignora rejeição de autoplay
      }
    }
  }

  configureAudioSession() {
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.audioSession &&
        typeof navigator.audioSession === 'object' &&
        'type' in navigator.audioSession
      ) {
        if (navigator.audioSession.type !== 'ambient') {
          navigator.audioSession.type = 'ambient';
        }
      }
    } catch {
      // Ignora em navegadores sem suporte a AudioSession API
    }
  }

  isReducedMotionActive() {
    try {
      return Boolean(
        typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch {
      return false;
    }
  }

  getMasterTargetGain() {
    if (this.muted) return 0;
    return this.lowStim ? 0.6 : 1;
  }

  setPreferences({ ambientEnabled, sfxEnabled, hapticsEnabled, lowStim } = {}) {
    if (typeof ambientEnabled === 'boolean') this.ambientEnabled = ambientEnabled;
    if (typeof sfxEnabled === 'boolean') this.sfxEnabled = sfxEnabled;
    if (typeof hapticsEnabled === 'boolean') this.hapticsEnabled = hapticsEnabled;
    if (typeof lowStim === 'boolean') this.lowStim = lowStim;

    if (this.muted || this.lowStim || !this.ambientEnabled) {
      this.stopShipAmbience();
    }
    if (this.muted || !this.sfxEnabled) {
      this.stopBossLaserCharge();
    }
    if (this.masterGain && this.masterGainCtx === this.ctx && this.ctx && this.ctx.state === 'running') {
      try {
        const now = Number.isFinite(this.ctx.currentTime) ? this.ctx.currentTime : 0;
        if (typeof this.masterGain.gain.cancelScheduledValues === 'function') {
          this.masterGain.gain.cancelScheduledValues(now);
        }
        this.masterGain.gain.setValueAtTime(this.getMasterTargetGain(), now);
      } catch {
        // Ignora falha pontual
      }
    }
  }

  triggerHaptic(pattern = 18) {
    if (this.muted || !this.hapticsEnabled || this.lowStim || this.isReducedMotionActive()) {
      return false;
    }
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return false;
    }
    const now = Date.now();
    if (now - this.lastHapticAt < this.hapticCooldownMs) {
      return false;
    }
    this.lastHapticAt = now;
    try {
      navigator.vibrate(pattern);
      return true;
    } catch {
      return false;
    }
  }

  ensureMasterGain(ctx) {
    if (!ctx) return null;
    if (this.masterGain && this.masterGainCtx === ctx) {
      return this.masterGain;
    }
    try {
      const master = ctx.createGain();
      const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
      master.gain.setValueAtTime(this.getMasterTargetGain(), now);

      let outputNode = ctx.destination;
      if (typeof ctx.createDynamicsCompressor === 'function') {
        try {
          const comp = ctx.createDynamicsCompressor();
          if (comp.threshold?.setValueAtTime) comp.threshold.setValueAtTime(-14, now);
          if (comp.knee?.setValueAtTime) comp.knee.setValueAtTime(18, now);
          if (comp.ratio?.setValueAtTime) comp.ratio.setValueAtTime(6, now);
          if (comp.attack?.setValueAtTime) comp.attack.setValueAtTime(0.015, now);
          if (comp.release?.setValueAtTime) comp.release.setValueAtTime(0.18, now);
          comp.connect(ctx.destination);
          this.limiter = comp;
          outputNode = comp;
        } catch {
          this.limiter = null;
          outputNode = ctx.destination;
        }
      }

      master.connect(outputNode);
      this.masterGain = master;
      this.masterGainCtx = ctx;
      return master;
    } catch {
      return null;
    }
  }

  ensureContext() {
    if (this.muted) return null;
    this.configureAudioSession();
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
        master.gain.setValueAtTime(this.getMasterTargetGain(), now);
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
      this.stopShipAmbience();
      this.stopBossLaserCharge();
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

  /**
   * 1. CAMADA AMBIENTE — Som contínuo suave da nave/propulsores.
   * Recorte espectral grave-médio baixo (motor 108-142 Hz + lowpass <= 295 Hz) para ser
   * claramente audível em alto-falantes de celular e fones sem mascarar a voz de audiobooks.
   */
  startShipAmbience({ worldNumber = 1 } = {}) {
    this.ambienceWorld = Math.max(1, Math.floor(Number(worldNumber) || 1));
    this.ambienceWanted = true;
    if (this.muted || !this.ambientEnabled || this.lowStim) {
      this.stopShipAmbience({ keepWanted: true });
      return false;
    }
    if (this.ambience && this.ambience.ctx === this.ctx) {
      return true;
    }
    this.stopShipAmbience({ keepWanted: true });

    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'closed') return false;
    if (ctx.state !== 'running') {
      if (typeof ctx.resume === 'function') {
        try {
          const res = ctx.resume();
          if (res && typeof res.then === 'function') {
            res
              .then(() => {
                if (this.ambienceWanted && !this.ambience && !this.muted && this.ambientEnabled && !this.lowStim && ctx.state === 'running') {
                  this.startShipAmbience({ worldNumber: this.ambienceWorld });
                }
              })
              .catch(() => {});
          }
        } catch {
          // Aguarda próximo gesto do usuário
        }
      }
      return false;
    }
    const master = this.ensureMasterGain(ctx);
    if (!master) return false;

    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
    const nodes = {
      ctx,
      noiseSource: null,
      filter: null,
      noiseGain: null,
      motorOsc: null,
      motorGain: null,
      ambienceGain: null,
    };

    try {
      const ambienceGain = ctx.createGain();
      ambienceGain.gain.setValueAtTime(0.0001, now);
      if (typeof ambienceGain.gain.setTargetAtTime === 'function') {
        ambienceGain.gain.setTargetAtTime(1, now, 0.22);
      } else {
        ambienceGain.gain.setValueAtTime(1, now);
      }
      ambienceGain.connect(master);
      nodes.ambienceGain = ambienceGain;

      // Motor suave da nave (108-120 Hz base — quente e audível no celular sem invadir voz)
      const baseMotorHz = 108 + ((this.ambienceWorld - 1) % 4) * 5;
      const motorOsc = ctx.createOscillator();
      const motorGain = ctx.createGain();
      motorOsc.type = 'triangle';
      motorOsc.frequency.setValueAtTime(baseMotorHz, now);
      motorGain.gain.setValueAtTime(0.044, now);
      motorOsc.connect(motorGain);
      motorGain.connect(ambienceGain);
      motorOsc.start(now);
      nodes.motorOsc = motorOsc;
      nodes.motorGain = motorGain;

      // Ruído marrom suave filtrado em passa-baixa para propulsores/cabine espacial
      if (
        typeof ctx.createBuffer === 'function' &&
        typeof ctx.createBufferSource === 'function' &&
        typeof ctx.createBiquadFilter === 'function'
      ) {
        const sampleRate = Number(ctx.sampleRate) || 22050;
        const length = Math.max(2048, Math.floor(sampleRate * 1.5));
        const buffer = ctx.createBuffer(1, length, sampleRate);
        const channel = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.028 * white) / 1.028;
          channel[i] = lastOut * 2.8;
        }
        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = buffer;
        noiseSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(225, now);
        if (filter.Q?.setValueAtTime) filter.Q.setValueAtTime(1.0, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(0.085, now);

        noiseSource.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ambienceGain);
        noiseSource.start(now);

        nodes.noiseSource = noiseSource;
        nodes.filter = filter;
        nodes.noiseGain = noiseGain;
      }

      this.ambience = nodes;
      this.lastAmbienceUpdateAt = 0;
      return true;
    } catch {
      this.stopShipAmbience({ keepWanted: true });
      return false;
    }
  }

  updateShipAmbience({ speedRatio = 1, steerDelta = 0, bossLockOn = false, active = true } = {}) {
    if (!active || this.muted || !this.ambientEnabled || this.lowStim) {
      if (this.ambience) this.stopShipAmbience({ keepWanted: active });
      return;
    }
    this.ambienceWanted = true;
    if (!this.ambience) {
      // Tenta iniciar de forma preguiçosa se o AudioContext acabou de ficar running após gesto do usuário
      if (this.ctx && this.ctx.state === 'running') {
        this.startShipAmbience({ worldNumber: this.ambienceWorld });
      }
      return;
    }
    const nowMs = Date.now();
    if (nowMs - this.lastAmbienceUpdateAt < 65) return;
    this.lastAmbienceUpdateAt = nowMs;

    const ctx = this.ambience.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;

    const clampedSpeed = Math.max(0.6, Math.min(2.2, Number(speedRatio) || 1));
    const steerMag = Math.min(1, Math.abs(Number(steerDelta) || 0) * 3.2);
    const baseMotorHz = 108 + ((this.ambienceWorld - 1) % 4) * 5;
    const targetMotorHz = baseMotorHz + (clampedSpeed - 0.8) * 14 + steerMag * 14 + (bossLockOn ? 8 : 0);
    const targetMotorGain = Math.min(0.068, 0.04 + (clampedSpeed - 0.7) * 0.014 + steerMag * 0.012);

    const targetCutoff = Math.min(295, 210 + (clampedSpeed - 0.8) * 48 + steerMag * 40);
    const targetNoiseGain = Math.min(0.125, 0.078 + (clampedSpeed - 0.7) * 0.022 + steerMag * 0.018);

    try {
      if (this.ambience.motorOsc?.frequency) {
        if (typeof this.ambience.motorOsc.frequency.setTargetAtTime === 'function') {
          this.ambience.motorOsc.frequency.setTargetAtTime(targetMotorHz, now, 0.08);
        } else {
          this.ambience.motorOsc.frequency.setValueAtTime(targetMotorHz, now);
        }
      }
      if (this.ambience.motorGain?.gain) {
        if (typeof this.ambience.motorGain.gain.setTargetAtTime === 'function') {
          this.ambience.motorGain.gain.setTargetAtTime(targetMotorGain, now, 0.08);
        } else {
          this.ambience.motorGain.gain.setValueAtTime(targetMotorGain, now);
        }
      }
      if (this.ambience.filter?.frequency) {
        if (typeof this.ambience.filter.frequency.setTargetAtTime === 'function') {
          this.ambience.filter.frequency.setTargetAtTime(targetCutoff, now, 0.08);
        } else {
          this.ambience.filter.frequency.setValueAtTime(targetCutoff, now);
        }
      }
      if (this.ambience.noiseGain?.gain) {
        if (typeof this.ambience.noiseGain.gain.setTargetAtTime === 'function') {
          this.ambience.noiseGain.gain.setTargetAtTime(targetNoiseGain, now, 0.08);
        } else {
          this.ambience.noiseGain.gain.setValueAtTime(targetNoiseGain, now);
        }
      }
    } catch {
      // Ignora erro pontual de automação
    }
  }

  stopShipAmbience({ keepWanted = false } = {}) {
    if (!keepWanted) {
      this.ambienceWanted = false;
    }
    if (!this.ambience) return;
    const amb = this.ambience;
    this.ambience = null;
    const now = amb.ctx && Number.isFinite(amb.ctx.currentTime) ? amb.ctx.currentTime : 0;
    const stopAndDisconnect = (node) => {
      if (!node) return;
      try {
        if (typeof node.stop === 'function') node.stop(now);
      } catch {
        // Já parado
      }
      try {
        if (typeof node.disconnect === 'function') node.disconnect();
      } catch {
        // Já desconectado
      }
    };
    stopAndDisconnect(amb.noiseSource);
    stopAndDisconnect(amb.motorOsc);
    stopAndDisconnect(amb.filter);
    stopAndDisconnect(amb.noiseGain);
    stopAndDisconnect(amb.motorGain);
    stopAndDisconnect(amb.ambienceGain);
  }

  scheduleTone(ctx, freq, durationSec, volume, type, delaySec, endFreq = null) {
    if (this.muted || !this.sfxEnabled || !ctx || ctx.state !== 'running') return;
    try {
      const master = this.ensureMasterGain(ctx);
      if (!master) return;
      const now = Number.isFinite(ctx.currentTime) ? ctx.currentTime : 0;
      if (typeof master.gain.cancelScheduledValues === 'function') {
        master.gain.cancelScheduledValues(now);
      }
      master.gain.setValueAtTime(this.getMasterTargetGain(), now);

      const startAt = now + Math.max(0, Number.isFinite(delaySec) ? delaySec : 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);
      if (
        Number.isFinite(endFreq) &&
        endFreq > 0 &&
        typeof osc.frequency.exponentialRampToValueAtTime === 'function'
      ) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, startAt + durationSec);
      }

      const attackSec = Math.min(0.02, durationSec * 0.25);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(volume, startAt + Math.max(0.015, attackSec));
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

  playTone(freq, durationSec = 0.12, volume = 0.08, type = 'sine', delaySec = 0, endFreq = null) {
    if (
      !this.sfxEnabled ||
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
              if (!this.muted && this.sfxEnabled && ctx.state === 'running' && Date.now() - requestedAt < 250) {
                this.scheduleTone(ctx, freq, durationSec, volume, type, delaySec, endFreq);
              }
            })
            .catch(() => {});
        }
      } catch {
        // iOS/autoplay pode rejeitar resume
      }
      return;
    }
    this.scheduleTone(ctx, freq, durationSec, volume, type, delaySec, endFreq);
  }

  // Feedback discreto de interação de UI (mantido para menus, seleções e Memória)
  playZoneHit() {
    this.playTone(523.25, 0.11, 0.05, 'sine', 0); // C5 suave
  }

  /**
   * 3. PORTAIS — Diferenciação de importância:
   *  - portal comum: silencioso (evita repetição e não compete com audiobook)
   *  - portal especial: pulso cristalino breve e distinto
   */
  playPortalPass({ special = false } = {}) {
    if (!special) return;
    this.playSpecialPortal();
  }

  playSpecialPortal() {
    this.playTone(392.0, 0.14, 0.055, 'sine', 0, 523.25); // G4 -> C5 deslize suave
    this.playTone(587.33, 0.16, 0.045, 'triangle', 0.08); // D5 brilho discreto
  }

  /**
   * 2. ACERTO DE ALVO — Ver + ouvir + sentir (curto, satisfatório, sem explosão).
   */
  playTargetHit() {
    this.playTone(659.25, 0.09, 0.075, 'triangle', 0); // E5 rápido
    this.playTone(880.0, 0.13, 0.07, 'sine', 0.048); // A5 harmônico limpo
    this.triggerHaptic(18);
  }

  playGentleNudge() {
    // Feedback neutro e não punitivo para falso alarme (sem vibração)
    this.playTone(246.94, 0.11, 0.04, 'sine', 0);
  }

  playRuleSwitch() {
    this.playTone(440, 0.14, 0.055, 'sine', 0);
    this.playTone(587.33, 0.18, 0.055, 'sine', 0.11);
  }

  /**
   * 4. MUDANÇA DE MUNDO — Transição -> descoberta -> novo ambiente.
   */
  playWorldTransition(worldNumber = 2) {
    const idx = Math.max(0, (Math.floor(Number(worldNumber) || 1) - 1) % WORLD_TONICS_HZ.length);
    const root = WORLD_TONICS_HZ[idx];
    // Transição grave -> descoberta (quinta) -> chegada luminosa (oitava)
    this.playTone(root * 0.75, 0.24, 0.06, 'sine', 0, root);
    this.playTone(root * 1.5, 0.26, 0.065, 'triangle', 0.16);
    this.playTone(root * 2, 0.34, 0.06, 'sine', 0.32);
    this.triggerHaptic([18, 40, 22]);
  }

  /**
   * 5. BOSS / GUARDIÃO — Presença, carregamento reconhecível do laser e impacto/sincronização.
   */
  playBossPresence() {
    // Assinatura grave-suave de aproximação (reconhecível sem susto)
    this.playTone(164.81, 0.28, 0.07, 'triangle', 0, 220.0); // E3 -> A3
    this.playTone(220.0, 0.24, 0.055, 'sine', 0.16);
  }

  updateBossLaserCharge(chargeProgress = 0, lockOn = false) {
    if (!lockOn || this.muted || !this.sfxEnabled || this.lowStim) {
      this.stopBossLaserCharge();
      return;
    }
    const clamped = Math.max(0, Math.min(1, Number(chargeProgress) || 0));
    // Emite pulsos discretos de carregamento/tensão em 3 patamares reconhecíveis (25%, 55%, 82%)
    // em vez de um zumbido estridente contínuo — preserva conforto auditivo e audiobook.
    const step = clamped >= 0.82 ? 3 : clamped >= 0.55 ? 2 : clamped >= 0.22 ? 1 : 0;
    if (step > this.lastLaserStep) {
      this.lastLaserStep = step;
      const baseFreq = 210 + step * 75; // 285 Hz, 360 Hz, 435 Hz
      const endFreq = baseFreq + 90;
      const vol = this.lowStim ? 0.04 : 0.06 + step * 0.012;
      this.playTone(baseFreq, 0.16, vol, 'triangle', 0, endFreq);
    }
  }

  stopBossLaserCharge() {
    this.lastLaserStep = 0;
    if (this.bossLaser) {
      try {
        if (typeof this.bossLaser.stop === 'function') this.bossLaser.stop();
        if (typeof this.bossLaser.disconnect === 'function') this.bossLaser.disconnect();
      } catch {
        // Ignora
      }
      this.bossLaser = null;
    }
  }

  playBossCapture() {
    this.stopBossLaserCharge();
    // Disparo do feixe -> impacto -> harmônico de sincronização (4 notas agendadas no AudioContext)
    const sequence = [
      { freq: 329.63, dur: 0.16, vol: 0.085, type: 'triangle', delay: 0, endFreq: 523.25 }, // Disparo
      { freq: 220.0, dur: 0.2, vol: 0.09, type: 'sine', delay: 0.08, endFreq: 146.83 }, // Impacto grave firme
      { freq: 659.25, dur: 0.22, vol: 0.08, type: 'triangle', delay: 0.16, endFreq: null }, // Ressonância
      { freq: 880.0, dur: 0.28, vol: 0.075, type: 'sine', delay: 0.24, endFreq: null }, // Sincronização
    ];
    sequence.forEach((n) => {
      this.playTone(n.freq, n.dur, n.vol, n.type, n.delay, n.endFreq);
    });
    this.triggerHaptic([20, 35, 28]);
  }

  playComplete() {
    this.stopShipAmbience();
    this.stopBossLaserCharge();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      this.playTone(freq, 0.22, 0.065, 'sine', idx * 0.11);
    });
  }
}

export const audio = new GentleAudio();
