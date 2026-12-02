import { BIOMES, SPECIMENS } from '../config/profiles.js';
import { STAGES_PER_WORLD } from './campaign.js';
import {
  activateBossChase,
  consumeBossCaptureIfReady,
  createAdaptiveState,
  getEffectiveSpeed,
  getPaceInfo,
  recordEffectiveSpeedPeak,
  recordStimulusOutcome,
  recordZoneEvent,
  summarizeSession,
  tickAdaptiveTimers,
} from './adaptive.js';
import { audio } from './audio.js';
import {
  getBiomeBackgroundDrawable,
  getBossSpriteConfig,
  getPilotSpriteKey,
  preloadSprites,
  prewarmMissionSprites,
} from './sprites.js';
import { drawSpecimenShape, renderFrame } from './game-renderer.js';

export { drawSpecimenShape };

/**
 * Proporção Go/No-Go progressiva (D-016 — Guardião Padrão Ouro):
 * Mundo 1 (Fases 1–5): 50% Go / 50% No-Go.
 * Mundo 2+ (Fase 6+): aumenta gradualmente a prepotência Go até 60% (kids) ou 65% (11+),
 * garantindo sempre >= 35% de distratores para treino inibitório e integridade de d'.
 */
export function getGoProbability(stage = 1, profileId = 'kids') {
  const s = Math.max(1, Math.floor(Number(stage) || 1));
  if (s <= 5) return 0.5;
  if (profileId === 'kids') {
    return s >= 11 ? 0.6 : 0.56;
  }
  return s >= 11 ? 0.65 : 0.6;
}

const ALLOWED_PHASE_TRANSITIONS = Object.freeze({
  tutorial1: new Set(['intro2', 'complete']),
  intro2: new Set(['mission', 'complete']),
  mission: new Set(['rule_switch', 'complete']),
  rule_switch: new Set(['mission', 'complete']),
  complete: new Set([]),
});

export class FocusGameEngine {
  constructor(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.profile = options.profile;
    this.stageConfig = options.stageConfig || { stage: 1, ruleSwitches: 0, speedScale: 1.0 };
    this.craftSkin = options.craftSkin || { id: 'classic', hull: '#E2E8F0', trim: '#38BDF8', trail: '#7DD3FC' };
    const resolvedBiome =
      (options.selectedBiomeId && BIOMES.find((b) => b.id === options.selectedBiomeId)) ||
      BIOMES[(Number(options.biomeIndex) || 0) % BIOMES.length] ||
      BIOMES[0];
    this.biome = resolvedBiome;
    this.durationSec = options.durationSec || this.profile.defaultDurationSec;
    this.lowStim = Boolean(options.lowStim);
    this.tiltEnabled = Boolean(options.tiltEnabled);

    this.audio = options.audio || audio;
    this.onPhaseChange = options.onPhaseChange || (() => {});
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onAutosave = options.onAutosave || (() => {});
    this.onBanner = options.onBanner || (() => {});
    this.onInactivityPause = options.onInactivityPause || null;
    this.lastAnnouncedBanner = '';
    this.pendingBossSwitchMs = 0;
    this.inactivityMs = 0;
    this.inactivityThresholdMs = 28000;
    this.lastTiltRaw = null;
    this.tiltEngaged = false;
    this.tiltDeadZoneDeg = 4;
    this.skyGradCache = null;
    this.waterGradCache = null;
    this.beamGradCache = null;
    this.bannerLayoutCache = null;
    this.cachedHudBottom = 68;
    this.resizeReflowTimer = null;
    this.listenersBound = false;
    this.handleOrientationChange = null;
    this.completed = false;

    const startMult =
      typeof options.speedStartMultiplier === 'number' && Number.isFinite(options.speedStartMultiplier)
        ? Math.max(0.85, Math.min(1.12, options.speedStartMultiplier))
        : 1.0;

    const referenceInitialSpeed = +(this.profile.initialSpeed * this.stageConfig.speedScale).toFixed(3);
    const scaledProfile = {
      ...this.profile,
      initialSpeed: +(referenceInitialSpeed * startMult).toFixed(3),
      maxSpeed: +(this.profile.maxSpeed * this.stageConfig.speedScale).toFixed(3),
    };
    this.adaptive = createAdaptiveState(scaledProfile, { referenceInitialSpeed });
    this.targetIndex = 0;
    this.stage = this.stageConfig.stage;
    this.worldNumber =
      options.worldNumber || Math.floor((Math.max(1, this.stage) - 1) / STAGES_PER_WORLD) + 1;
    this.pilotKey =
      options.pilotKey !== undefined
        ? options.pilotKey
        : getPilotSpriteKey({
            avatar: options.avatar,
            pilotId: options.pilotId,
            ageId: this.profile?.id,
          });
    // Guardião associado ao mundo da fase (preservado mesmo quando o jogador troca o cenário)
    this.bossConfig = getBossSpriteConfig(this.worldNumber);
    this.originalBiome = this.stageConfig.originalBiome || this.biome.id;
    this.selectedBiome = this.biome.id;
    this.selectedCraft = this.craftSkin.id || 'classic';
    this.worldGuardian = this.bossConfig.key;
    this.reducedMotionQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    this.reducedMotion = Boolean(this.lowStim || this.reducedMotionQuery?.matches);
    this.reducedMotionListenerBound = false;
    this.handleReducedMotionChange = (e) => {
      this.reducedMotion = Boolean(this.lowStim || e?.matches);
    };
    if (this.reducedMotionQuery) {
      if (typeof this.reducedMotionQuery.addEventListener === 'function') {
        this.reducedMotionQuery.addEventListener('change', this.handleReducedMotionChange);
        this.reducedMotionListenerBound = true;
      } else if (typeof this.reducedMotionQuery.addListener === 'function') {
        this.reducedMotionQuery.addListener(this.handleReducedMotionChange);
        this.reducedMotionListenerBound = true;
      }
    }
    this.switchesRemaining = this.stageConfig.ruleSwitches || 0;
    this.switchesDone = 0;
    this.lastRuleSwitchAtMs = -Infinity;
    // Distribui marcos de troca igualmente ao longo da fase (somente se ruleSwitches > 0)
    this.switchMilestones = [];
    for (let i = 1; i <= this.switchesRemaining; i += 1) {
      this.switchMilestones.push(i / (this.switchesRemaining + 1));
    }

    this.phase = 'tutorial1';
    this.paused = false;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;

    this.tutorialElapsedMs = 0;
    // Tutorial de 12s na Fase 1; reduzido para 6s em fases 2+ ou missões curtas de 1 min (COGA)
    this.tutorialDurationMs = this.stage === 1 && this.durationSec > 60 ? 12000 : 6000;
    this.missionElapsedMs = 0;
    this.missionDurationMs = this.durationSec * 1000;
    this.autosaveAccMs = 0;

    // Estado do jogador + animação 2D
    this.playerX = 0;
    this.targetPlayerX = 0;
    this.playerBankAngle = 0;
    this.pilotLagX = 0;
    this.animTime = 0;
    this.keys = { left: false, right: false };
    this.buttonHold = { left: false, right: false };
    this.buttonDir = 0;
    this.playerGlow = 0;

    // Guardião ("Boss") à frente na trilha — medidor vivo de progressão e velocidade!
    this.bossSwayTime = 0;
    this.bossX = 0;
    this.bossCaptureFlashMs = 0;

    // Entidades e efeitos de velocidade
    this.zones = [];
    this.lastZoneLaneIndex = null;
    this.zoneSpawnTimerMs = 350;
    this.activeSpecimen = null;
    this.specimenSpawnTimerMs = 1100;
    this.particles = [];
    this.hitRings = []; // Anéis verdes concêntricos ao acertar alvo
    this.speedLines = [];
    this.scrollOffset = 0;
    this.feedbackBanner = null;
    this.greyscaleBlend = this.lowStim ? 1 : 0;

    this.handleResize = this.handleResize.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleOrientation = this.handleOrientation.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.pointerActive = false;

    this.loop = this.loop.bind(this);
  }

  transitionPhase(nextPhase) {
    if (this.phase === nextPhase) return true;
    const allowed = ALLOWED_PHASE_TRANSITIONS[this.phase];
    if (!allowed || !allowed.has(nextPhase)) return false;
    this.phase = nextPhase;
    return true;
  }

  announceEvent(text, { minIntervalMs = 1100, force = false } = {}) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const now = performance.now();
    if (
      !force &&
      typeof this.lastSemanticAnnounceAt === 'number' &&
      now - this.lastSemanticAnnounceAt < minIntervalMs
    ) {
      return;
    }
    this.lastSemanticAnnounceAt = now;
    this.lastAnnouncedBanner = clean;
    this.onBanner(clean);
  }

  markUserActivity() {
    this.inactivityMs = 0;
  }

  getCurrentTarget() {
    return SPECIMENS[this.targetIndex];
  }

  setTargetIndex(index) {
    if (index >= 0 && index < SPECIMENS.length) {
      this.targetIndex = index;
    }
  }

  clearInputs() {
    this.pointerActive = false;
    this.buttonHold.left = false;
    this.buttonHold.right = false;
    this.buttonDir = 0;
    this.keys.left = false;
    this.keys.right = false;
    this.tiltEngaged = false;
    this.lastTiltRaw = null;
  }

  handleBossCaptured() {
    this.triggerBossCaptureFx();
    this.pendingBossSwitchMs = this.switchesRemaining > 0 ? 850 : 0;
  }

  checkAndTriggerBossCapture() {
    if (this.phase === 'mission' && consumeBossCaptureIfReady(this.adaptive)) {
      this.handleBossCaptured();
      return true;
    }
    return false;
  }

  advanceLevelAndSwitchTarget(reason = 'progress') {
    if (this.switchesRemaining <= 0) return;
    if (!this.transitionPhase('rule_switch')) return;
    this.switchesRemaining -= 1;
    this.switchesDone += 1;
    this.pendingBossSwitchMs = 0;
    this.lastRuleSwitchAtMs = this.missionElapsedMs;
    this.targetIndex = (this.targetIndex + 1 + Math.floor(Math.random() * (SPECIMENS.length - 1))) % SPECIMENS.length;
    this.activeSpecimen = null;
    this.clearInputs();
    this.paused = true;
    this.audio.stopShipAmbience?.();
    this.audio.stopBossLaserCharge?.();
    this.audio.playRuleSwitch();
    const nextTarget = this.getCurrentTarget();
    this.announceEvent(`Novo alvo: ${nextTarget.name}.`, { force: true });
    this.onPhaseChange('rule_switch', {
      target: nextTarget,
      stage: this.stage,
      switchNumber: this.switchesDone,
      reason,
    });
  }

  start() {
    if (this.running || this.completed) return;
    this.running = true;
    this.pausedAt = null;
    this.audio.setPreferences?.({ lowStim: this.lowStim });
    this.audio.startShipAmbience?.({ worldNumber: this.worldNumber });
    preloadSprites().then(() =>
      prewarmMissionSprites({
        biomeId: this.biome.id,
        craftSkin: this.craftSkin,
        bossConfig: this.bossConfig,
      })
    );
    this.handleResize();
    if (!this.listenersBound) {
      this.handleOrientationChange = () => {
        this.handleResize();
        clearTimeout(this.resizeReflowTimer);
        this.resizeReflowTimer = setTimeout(() => {
          if (this.running && !this.completed) this.handleResize();
        }, 120);
      };
      if (typeof window !== 'undefined') {
        window.addEventListener('resize', this.handleResize);
        window.addEventListener('orientationchange', this.handleOrientationChange);
        window.addEventListener('keydown', this.handleKeyDown);
        window.addEventListener('keyup', this.handleKeyUp);
        window.addEventListener('deviceorientation', this.handleOrientation);
        window.addEventListener('pointermove', this.handlePointerMove);
        window.addEventListener('pointerup', this.handlePointerUp);
        window.addEventListener('pointercancel', this.handlePointerUp);
      }
      this.canvas.addEventListener('pointerdown', this.handlePointerDown);
      this.listenersBound = true;
    }

    this.onPhaseChange('tutorial1', { target: this.getCurrentTarget() });
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.running = false;
    this.clearInputs();
    this.audio.stopShipAmbience?.();
    this.audio.stopBossLaserCharge?.();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.resizeReflowTimer) {
      clearTimeout(this.resizeReflowTimer);
      this.resizeReflowTimer = null;
    }
    this.pendingBossSwitchMs = 0;
    if (this.listenersBound) {
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', this.handleResize);
        if (this.handleOrientationChange) {
          window.removeEventListener('orientationchange', this.handleOrientationChange);
        }
        window.removeEventListener('keydown', this.handleKeyDown);
        window.removeEventListener('keyup', this.handleKeyUp);
        window.removeEventListener('deviceorientation', this.handleOrientation);
        window.removeEventListener('pointermove', this.handlePointerMove);
        window.removeEventListener('pointerup', this.handlePointerUp);
        window.removeEventListener('pointercancel', this.handlePointerUp);
      }
      this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
      this.handleOrientationChange = null;
      this.listenersBound = false;
    }
    if (this.reducedMotionQuery && this.reducedMotionListenerBound) {
      if (typeof this.reducedMotionQuery.removeEventListener === 'function') {
        this.reducedMotionQuery.removeEventListener('change', this.handleReducedMotionChange);
      } else if (typeof this.reducedMotionQuery.removeListener === 'function') {
        this.reducedMotionQuery.removeListener(this.handleReducedMotionChange);
      }
      this.reducedMotionListenerBound = false;
    }
  }

  setPaused(paused) {
    const nextPaused = Boolean(paused);
    if (!nextPaused && this.phase !== 'tutorial1' && this.phase !== 'mission') {
      return;
    }
    const now = performance.now();
    if (nextPaused && !this.paused) {
      this.pausedAt = now;
      this.clearInputs();
      this.audio.stopShipAmbience?.();
      this.audio.stopBossLaserCharge?.();
    } else if (!nextPaused && this.paused) {
      if (this.pausedAt !== null && this.activeSpecimen) {
        this.activeSpecimen.spawnedAt += Math.max(0, now - this.pausedAt);
      }
      this.pausedAt = null;
      this.lastTime = now;
      if (this.running && !this.completed) {
        this.audio.startShipAmbience?.({ worldNumber: this.worldNumber });
      }
    }
    this.paused = nextPaused;
    if (!this.paused && this.running && !this.completed && !this.rafId && typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  setLowStim(lowStim) {
    this.lowStim = Boolean(lowStim);
    this.reducedMotion = Boolean(this.lowStim || this.reducedMotionQuery?.matches);
    this.audio.setPreferences?.({ lowStim: this.lowStim });
    if (!this.lowStim && this.running && !this.paused && !this.completed && (this.phase === 'tutorial1' || this.phase === 'mission')) {
      this.audio.startShipAmbience?.({ worldNumber: this.worldNumber });
    }
  }

  setTiltEnabled(enabled) {
    this.tiltEnabled = Boolean(enabled);
    if (!this.tiltEnabled) {
      this.tiltEngaged = false;
      this.lastTiltRaw = null;
    }
  }

  setButtonHold(side, active) {
    if (side !== 'left' && side !== 'right') return;
    this.buttonHold[side] = Boolean(active);
    this.buttonDir = (this.buttonHold.right ? 1 : 0) - (this.buttonHold.left ? 1 : 0);
    if (active) {
      this.markUserActivity();
      this.audio.unlockFromGesture?.();
    }
  }

  setButtonDirection(dir) {
    this.buttonHold.left = dir < 0;
    this.buttonHold.right = dir > 0;
    this.buttonDir = dir < 0 ? -1 : dir > 0 ? 1 : 0;
    if (this.buttonDir !== 0) {
      this.markUserActivity();
      this.audio.unlockFromGesture?.();
    }
  }

  continueFromOverlay() {
    if ((this.phase === 'intro2' || this.phase === 'rule_switch') && this.transitionPhase('mission')) {
      this.paused = false;
      this.specimenSpawnTimerMs = 900;
      this.lastTime = performance.now();
      this.audio.startShipAmbience?.({ worldNumber: this.worldNumber });
      this.onPhaseChange('mission', { target: this.getCurrentTarget() });
      if (this.running && !this.completed && !this.rafId && typeof requestAnimationFrame === 'function') {
        this.rafId = requestAnimationFrame(this.loop);
      }
    }
  }

  finishEarly() {
    this.completeMission(false);
  }

  flushPendingAutosave() {
    const wholeSec = Math.floor(this.autosaveAccMs / 1000);
    if (wholeSec > 0) {
      this.autosaveAccMs -= wholeSec * 1000;
      this.onAutosave(wholeSec);
    }
  }

  handleResize() {
    const dpr = Math.min((typeof window !== 'undefined' ? window.devicePixelRatio : 1) || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width));
    this.height = Math.max(240, Math.round(rect.height));
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.skyGradCache = null;
    this.waterGradCache = null;
    this.beamGradCache = null;
    this.bannerLayoutCache = null;

    let hudBottom = 68;
    if (typeof document !== 'undefined') {
      const hudTop = document.querySelector('#screen-game .hud-top');
      if (hudTop && typeof hudTop.getBoundingClientRect === 'function') {
        const hudRect = hudTop.getBoundingClientRect();
        if (hudRect.height > 0) hudBottom = Math.max(hudBottom, Math.round(hudRect.bottom));
      }
    }
    this.cachedHudBottom = hudBottom;

    if (this.running && !this.completed && this.paused) {
      this.render();
    }
  }

  handleKeyDown(e) {
    if (this.paused) return;
    this.markUserActivity();
    this.audio.unlockFromGesture?.();
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') {
      if (e.repeat) return;
      const tag = e.target?.tagName ? String(e.target.tagName).toUpperCase() : '';
      if (
        (e.key === ' ' || e.key === 'Enter') &&
        (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA')
      ) {
        return;
      }
      if (this.phase === 'mission') {
        e.preventDefault();
        this.triggerTargetAction();
      }
    }
  }

  handleKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
  }

  handleOrientation(e) {
    if (!this.tiltEnabled || this.paused) return;
    const isLandscape = window.innerWidth > window.innerHeight;
    let raw = isLandscape ? e.beta : e.gamma;
    if (typeof raw !== 'number' || Number.isNaN(raw)) return;
    if (isLandscape) {
      const angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
      if (angle === 270 || angle === -90) {
        raw = -raw;
      }
    }
    this.tiltEngaged = Math.abs(raw) > this.tiltDeadZoneDeg;
    if (this.lastTiltRaw === null) {
      this.lastTiltRaw = raw;
      if (this.tiltEngaged) {
        this.markUserActivity();
      }
    } else if (Math.abs(raw - this.lastTiltRaw) > 1.5) {
      this.lastTiltRaw = raw;
      this.markUserActivity();
    }
    const clamped = Math.max(-24, Math.min(24, raw));
    this.targetPlayerX = (clamped / 24) * 0.82;
  }

  handlePointerDown(e) {
    if (this.paused) return;
    this.markUserActivity();
    this.audio.unlockFromGesture?.();
    this.pointerActive = true;
    this.updatePointerX(e);
  }

  handlePointerMove(e) {
    if (!this.pointerActive || this.paused) return;
    this.markUserActivity();
    this.updatePointerX(e);
  }

  handlePointerUp() {
    this.pointerActive = false;
  }

  updatePointerX(e) {
    const rect = this.canvas.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    this.targetPlayerX = Math.max(-0.82, Math.min(0.82, (rel - 0.5) * 1.9));
  }

  triggerBossCaptureFx() {
    const bossPos = this.getBossScreenPos();
    const isCalm = this.lowStim || this.reducedMotion;
    this.bossCaptureFlashMs = isCalm ? 0 : 420;
    this.audio.playBossCapture();
    if (!isCalm) {
      this.spawnParticles(bossPos.x, bossPos.y, '#34D399', 10);
      this.spawnParticles(bossPos.x, bossPos.y, '#38BDF8', 6);
    }
    this.pushHitRing({
      x: bossPos.x,
      y: bossPos.y,
      radius: 18,
      maxRadius: isCalm ? 72 : 96,
      life: 0.65,
      maxLife: 0.65,
      color: '#34D399',
    });
    const syncText = `${this.bossConfig?.name || 'Guardião'} sincronizado! Ritmo em sintonia.`;
    this.feedbackBanner = {
      text: syncText,
      color: '#34D399',
      timerMs: 1400,
    };
    this.announceEvent(syncText, { force: true });
  }

  triggerTargetAction() {
    if (this.paused || this.phase !== 'mission') return;
    this.markUserActivity();
    if (!this.activeSpecimen || this.activeSpecimen.resolved) {
      this.audio.playGentleNudge();
      return;
    }

    const spec = this.activeSpecimen;
    spec.resolved = true;
    const rtMs = Math.round(performance.now() - spec.spawnedAt);
    const isTarget = spec.specimen.id === this.getCurrentTarget().id;

    if (isTarget) {
      const { bossCapturedNow } = recordStimulusOutcome(this.adaptive, 'hit', rtMs);
      this.audio.playTargetHit();
      this.spawnParticles(spec.screenX, spec.screenY, '#34D399', 12);
      this.pushHitRing({
        x: spec.screenX,
        y: spec.screenY,
        radius: 20,
        maxRadius: 84,
        life: 0.42,
        maxLife: 0.42,
        color: '#34D399',
      });
      if (bossCapturedNow) {
        this.handleBossCaptured();
      } else {
        this.feedbackBanner = {
          text: this.adaptive.bossLockOn ? 'Sintonia ativa! Conexão carregando!' : 'Foco certeiro!',
          color: '#34D399',
          timerMs: 850,
        };
      }
    } else {
      recordStimulusOutcome(this.adaptive, 'false_alarm', rtMs);
      this.audio.playGentleNudge();
      this.spawnParticles(spec.screenX, spec.screenY, '#94A3B8', 8);
      this.feedbackBanner = { text: 'Distração — respire e siga!', color: '#FDE68A', timerMs: 1050 };
    }
    this.activeSpecimen = null;
  }

  pushHitRing(ring) {
    this.hitRings.push(ring);
    if (this.hitRings.length > 12) {
      this.hitRings.splice(0, this.hitRings.length - 12);
    }
  }

  spawnParticles(x, y, color, count) {
    if (this.lowStim) count = Math.min(count, 5);
    for (let i = 0; i < count; i += 1) {
      if (this.particles.length >= 40) break;
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.55,
        maxLife: 0.55,
        color,
        size: 3 + Math.random() * 4.5,
      });
    }
  }

  loop(now) {
    if (!this.running || this.completed) {
      this.rafId = null;
      return;
    }
    const dtMs = Math.min(50, Math.max(0, now - this.lastTime));
    this.lastTime = now;

    if (!this.paused) {
      this.update(dtMs);
    }
    if (!this.running || this.completed) {
      this.rafId = null;
      return;
    }
    this.render();
    if (this.paused) {
      this.rafId = null;
      return;
    }
    this.rafId = requestAnimationFrame(this.loop);
  }

  update(dtMs) {
    const dtSec = dtMs / 1000;

    // Timer pausável para transição pós-captura do Guardião (nunca dispara durante Pausa Segura)
    if (this.pendingBossSwitchMs > 0) {
      this.pendingBossSwitchMs = Math.max(0, this.pendingBossSwitchMs - dtMs);
      if (
        this.pendingBossSwitchMs === 0 &&
        this.running &&
        !this.completed &&
        this.phase === 'mission'
      ) {
        this.advanceLevelAndSwitchTarget('boss');
        return;
      }
    }

    tickAdaptiveTimers(this.adaptive, dtMs);

    // Verifica captura do Guardião por sustentação contínua do feixe
    this.checkAndTriggerBossCapture();

    const effSpeed = getEffectiveSpeed(this.adaptive);
    recordEffectiveSpeedPeak(this.adaptive);
    const pace = getPaceInfo(this.adaptive);

    // Transição suave do Greyscale Shift: entra no MODO PERSEGUIÇÃO TURBO (igual 03:58/04:16/04:34 do vídeo)
    // ou quando o usuário ativa Modo Baixo Estímulo
    const targetGrey =
      this.lowStim || this.adaptive.bossLockOn || this.adaptive.focusShiftActive ? 1 : 0;
    this.greyscaleBlend += (targetGrey - this.greyscaleBlend) * Math.min(1, dtSec * 4.2);

    // Movimento do jogador + inclinação lateral (banking ±14°) e follow-through do piloto
    this.animTime += dtSec;
    const rawSteerInput =
      (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0) + this.buttonDir;
    const steerInput = Math.max(-1, Math.min(1, rawSteerInput));
    if (steerInput !== 0) {
      const lateralSpeed = 1.65 + Math.max(0, effSpeed - 0.6) * 0.95;
      this.targetPlayerX = Math.max(
        -0.82,
        Math.min(0.82, this.targetPlayerX + steerInput * dtSec * lateralSpeed)
      );
    }
    const lateralDelta = this.targetPlayerX - this.playerX;
    this.playerX += lateralDelta * Math.min(1, dtSec * 12);
    this.playerGlow = Math.max(0, this.playerGlow - dtSec * 2.2);

    const maxBankRad = (14 * Math.PI) / 180;
    const targetBank = Math.max(-1, Math.min(1, lateralDelta * 2.6)) * maxBankRad;
    this.playerBankAngle += (targetBank - this.playerBankAngle) * Math.min(1, dtSec * 10);

    const targetPilotLag = Math.max(-4, Math.min(4, -lateralDelta * 12));
    this.pilotLagX += (targetPilotLag - this.pilotLagX) * Math.min(1, dtSec * 6.5);

    this.audio.updateShipAmbience?.({
      speedRatio: pace.ratio,
      steerDelta: lateralDelta,
      bossLockOn: this.adaptive.bossLockOn,
      active: !this.paused && (this.phase === 'tutorial1' || this.phase === 'mission'),
    });
    this.audio.updateBossLaserCharge?.(
      this.adaptive.bossCharge,
      Boolean(this.adaptive.bossActive && this.adaptive.bossLockOn && this.phase === 'mission' && !this.paused)
    );

    // Movimento do Guardião (balança à frente na pista)
    this.bossSwayTime += dtSec * (1.2 + effSpeed * 0.7);
    this.bossX = Math.sin(this.bossSwayTime) * 0.42;
    if (this.bossCaptureFlashMs > 0) {
      this.bossCaptureFlashMs = Math.max(0, this.bossCaptureFlashMs - dtMs);
    }

    // Fluxo visual da pista acelera de forma bem perceptível!
    this.scrollOffset = (this.scrollOffset + dtSec * effSpeed * 2.8) % 1;

    // Speed lines nas laterais quando a velocidade aumenta ou no Modo Turbo!
    if (!this.lowStim && (pace.ratio >= 1.35 || this.adaptive.bossLockOn)) {
      const spawnChance = this.adaptive.bossLockOn ? 0.65 : (pace.ratio - 1.25) * 0.35;
      if (this.speedLines.length < 24 && Math.random() < spawnChance) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.speedLines.push({
          x: this.width / 2 + side * (this.width * (0.12 + Math.random() * 0.36)),
          y: this.height * (0.14 + Math.random() * 0.38),
          vx: side * (360 + effSpeed * 420),
          vy: (Math.random() - 0.35) * 260,
          len: 36 + effSpeed * 48,
          life: 0.28,
          maxLife: 0.28,
        });
      }
    }
    for (let i = this.speedLines.length - 1; i >= 0; i -= 1) {
      const sl = this.speedLines[i];
      sl.x += sl.vx * dtSec;
      sl.y += sl.vy * dtSec;
      sl.life -= dtSec;
      if (sl.life <= 0) this.speedLines.splice(i, 1);
    }

    // Avanço das fases
    if (this.phase === 'tutorial1') {
      this.tutorialElapsedMs += dtMs;
      this.autosaveAccMs += dtMs;
      if (this.autosaveAccMs >= 10000) {
        this.onAutosave(10);
        this.autosaveAccMs -= 10000;
      }
      this.onProgress({
        phase: 'tutorial1',
        pct: Math.min(100, (this.tutorialElapsedMs / this.tutorialDurationMs) * 100),
        pace,
        bossProximity: 0,
        bossLockOn: false,
      });
      if (this.tutorialElapsedMs >= this.tutorialDurationMs) {
        if (!this.transitionPhase('intro2')) return;
        this.clearInputs();
        this.paused = true;
        this.audio.stopShipAmbience?.();
        this.onPhaseChange('intro2', { target: this.getCurrentTarget() });
        return;
      }
    } else if (this.phase === 'mission') {
      this.missionElapsedMs += dtMs;
      this.autosaveAccMs += dtMs;
      if (this.pointerActive || steerInput !== 0 || (this.tiltEnabled && this.tiltEngaged)) {
        this.inactivityMs = 0;
      } else {
        this.inactivityMs += dtMs;
      }

      if (this.onInactivityPause && this.inactivityMs >= this.inactivityThresholdMs) {
        this.inactivityMs = 0;
        this.setPaused(true);
        this.onInactivityPause();
        return;
      }

      if (this.autosaveAccMs >= 10000) {
        this.onAutosave(10);
        this.autosaveAccMs = 0;
      }

      const pct = Math.min(100, (this.missionElapsedMs / this.missionDurationMs) * 100);

      // Primeira metade (0%–48%): calibração adaptativa limpa.
      // Nos ~50% finais (48%–100%): o Guardião entra no horizonte para o encontro/sincronização!
      if (!this.adaptive.bossActive && this.missionElapsedMs >= this.missionDurationMs * 0.48) {
        activateBossChase(this.adaptive);
        if (typeof this.audio.playBossPresence === 'function') {
          this.audio.playBossPresence();
        } else {
          this.audio.playRuleSwitch();
        }
        const arrivalText = `${this.bossConfig?.name || 'Guardião'} no horizonte! Mantenha o ritmo para se conectar.`;
        this.feedbackBanner = {
          text: arrivalText,
          color: '#38BDF8',
          timerMs: 1800,
        };
        this.announceEvent(arrivalText, { force: true });
      }

      this.onProgress({
        phase: 'mission',
        pct,
        pace,
        stage: this.stage,
        bossProximity: this.adaptive.bossProximity,
        bossLockOn: this.adaptive.bossLockOn,
        bossCharge: this.adaptive.bossCharge,
      });

      // Troca de foco progressiva somente nas fases que desbloquearam essa mecânica
      if (
        this.switchMilestones.length > 0 &&
        this.switchesRemaining > 0 &&
        this.missionElapsedMs >= this.missionDurationMs * this.switchMilestones[0] &&
        this.missionElapsedMs - this.lastRuleSwitchAtMs >= 10000
      ) {
        this.switchMilestones.shift();
        this.advanceLevelAndSwitchTarget('progress');
        return;
      }

      if (this.missionElapsedMs >= this.missionDurationMs) {
        this.completeMission();
        return;
      }
    }

    // Spawn de Zonas de Fluxo (mais rápido conforme a velocidade sobe!)
    this.zoneSpawnTimerMs -= dtMs;
    if (this.zoneSpawnTimerMs <= 0) {
      const lanes = [-0.60, -0.22, 0.22, 0.60];
      const nextSpawnMs = Math.max(540, Math.round(1500 / (0.65 + effSpeed * 0.9)));
      let candidateIndices = [0, 1, 2, 3];
      if (nextSpawnMs < 750 && this.lastZoneLaneIndex !== null) {
        candidateIndices = candidateIndices.filter(
          (idx) => Math.abs(idx - this.lastZoneLaneIndex) <= 2
        );
      }
      const laneIdx = candidateIndices[Math.floor(Math.random() * candidateIndices.length)];
      this.lastZoneLaneIndex = laneIdx;
      const lane = lanes[laneIdx];
      this.zones.push({ lane, z: 0.04, checked: false, hit: false });
      this.zoneSpawnTimerMs = nextSpawnMs;
    }

    for (let i = this.zones.length - 1; i >= 0; i -= 1) {
      const zObj = this.zones[i];
      zObj.z += dtSec * effSpeed * 0.78;
      if (!zObj.checked && zObj.z >= 0.84) {
        zObj.checked = true;
        const dist = Math.abs(this.playerX - zObj.lane);
        const hit = dist <= 0.29;
        zObj.hit = hit;
        const wasBossLockOn = this.adaptive.bossLockOn;
        if (this.phase === 'mission') {
          recordZoneEvent(this.adaptive, hit);
          this.checkAndTriggerBossCapture();
        }
        if (hit) {
          this.playerGlow = 1;
          const isSpecialPortal = Boolean(!wasBossLockOn && this.adaptive.bossLockOn);
          if (typeof this.audio.playPortalPass === 'function') {
            this.audio.playPortalPass({ special: isSpecialPortal });
          }
          const px = this.projectTrackX(this.playerX, 0.88);
          const py = this.projectTrackY(0.88);
          this.spawnParticles(px, py, this.biome.zoneColor, 9);
        }
      }
      if (zObj.z > 1.15) {
        this.zones.splice(i, 1);
      }
    }

    // Spawn de Estímulos Go/No-Go (proporção progressiva D-016 + teto seguro de aproximação touch)
    if (this.phase === 'mission') {
      if (!this.activeSpecimen) {
        this.specimenSpawnTimerMs -= dtMs;
        if (this.specimenSpawnTimerMs <= 0) {
          const goProb = getGoProbability(this.stage, this.profile?.id);
          const isTarget = Math.random() < goProb;
          let specimen;
          if (isTarget) {
            specimen = this.getCurrentTarget();
          } else {
            const distractors = SPECIMENS.filter((s) => s.id !== this.getCurrentTarget().id);
            specimen = distractors[Math.floor(Math.random() * distractors.length)];
          }
          this.activeSpecimen = {
            specimen,
            lane: (Math.random() - 0.5) * 1.15,
            z: 0.05,
            spawnedAt: performance.now(),
            resolved: false,
            screenX: this.width / 2,
            screenY: this.height * 0.35,
          };
          this.announceEvent(
            isTarget ? `Alvo à frente: ${specimen.name}.` : `Distrator: ${specimen.name}.`,
            { minIntervalMs: 1400 }
          );
          const profileChaseFactor =
            typeof this.profile?.chaseSpawnFactor === 'number' &&
            Number.isFinite(this.profile.chaseSpawnFactor)
              ? this.profile.chaseSpawnFactor
              : 0.72;
          const chaseSpawnFactor = this.adaptive.bossLockOn ? profileChaseFactor : 1;
          this.specimenSpawnTimerMs = Math.max(
            620,
            Math.round(this.adaptive.spawnIntervalMs * chaseSpawnFactor)
          );
        }
      } else {
        const spec = this.activeSpecimen;
        const maxAdvanceRate =
          typeof this.profile?.maxSpecimenAdvanceRate === 'number' &&
          Number.isFinite(this.profile.maxSpecimenAdvanceRate)
            ? this.profile.maxSpecimenAdvanceRate
            : 1.05;
        const specAdvanceRate = Math.min(maxAdvanceRate, 0.38 + effSpeed * 0.44);
        spec.z += dtSec * specAdvanceRate;
        if (spec.z >= 1.0) {
          const isTarget = spec.specimen.id === this.getCurrentTarget().id;
          const { bossCapturedNow } = recordStimulusOutcome(
            this.adaptive,
            isTarget ? 'omission' : 'correct_rejection',
            null
          );
          this.activeSpecimen = null;
          if (bossCapturedNow) {
            this.handleBossCaptured();
          }
        }
      }
    }

    // Partículas e anéis
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.life -= dtSec;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.hitRings.length - 1; i >= 0; i -= 1) {
      const r = this.hitRings[i];
      r.life -= dtSec;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      r.radius = 20 + (r.maxRadius - 20) * t;
      if (r.life <= 0) this.hitRings.splice(i, 1);
    }

    if (this.feedbackBanner) {
      this.feedbackBanner.timerMs -= dtMs;
      if (this.feedbackBanner.timerMs <= 0) this.feedbackBanner = null;
    }
  }

  completeMission(completedFully = true) {
    if (this.completed || !this.running) return;
    this.completed = true;
    this.transitionPhase('complete');
    this.paused = true;
    this.destroy();
    if (this.autosaveAccMs > 0) {
      this.onAutosave(Math.round(this.autosaveAccMs / 1000));
      this.autosaveAccMs = 0;
    }
    if (completedFully) {
      this.audio.playComplete();
    }
    const summary = summarizeSession(this.adaptive);
    this.onComplete({
      profileId: this.profile.id,
      stage: this.stage,
      completedFully,
      biome: this.biome.name,
      durationSec: Math.round(this.missionElapsedMs / 1000),
      summary,
    });
  }

  projectTrackY(z) {
    const horizonY = this.height * 0.34;
    const bottomY = this.height * 0.96;
    return horizonY + (bottomY - horizonY) * Math.pow(z, 1.38);
  }

  projectTrackHalfWidth(z) {
    const topHalf = this.width * 0.085;
    const bottomHalf = Math.min(this.width * 0.45, 430);
    return topHalf + (bottomHalf - topHalf) * Math.pow(z, 1.25);
  }

  projectTrackX(normX, z) {
    return this.width / 2 + normX * this.projectTrackHalfWidth(z);
  }

  getBossScreenPos() {
    const prox = this.adaptive.bossProximity;
    const z = 0.08 + prox * 0.40;
    const x = this.projectTrackX(this.bossX, z);
    const y = this.height * (0.28 - prox * 0.05) + Math.sin(this.bossSwayTime * 2) * 5;
    const scale = 0.55 + prox * 1.15;
    return { x, y, scale };
  }

  resolveBiomeBackground() {
    return getBiomeBackgroundDrawable(this.biome?.id);
  }

  render() {
    renderFrame(this);
  }
}
