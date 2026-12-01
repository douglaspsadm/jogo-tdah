import { BIOMES, SPECIMENS } from '../config/profiles.js';
import { STAGES_PER_WORLD } from './campaign.js';
import {
  activateBossChase,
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
  getBiomeBackgroundGrayscaleDrawable,
  getBossSpriteConfig,
  getPilotSpriteKey,
  getSpriteDrawable,
  preloadSprites,
  prewarmBiomeGrayscale,
} from './sprites.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Desenha um símbolo com dupla codificação (forma geométrica distinta + cor + detalhe interno)
 * para garantir acessibilidade total para daltonismo.
 */
export function drawSpecimenShape(ctx, specimen, cx, cy, radius, highlighted = false) {
  ctx.save();
  ctx.translate(cx, cy);

  if (highlighted) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.38, 0, Math.PI * 2);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = Math.max(3, radius * 0.14);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.58, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = Math.max(2, radius * 0.08);
    ctx.stroke();
  }

  ctx.fillStyle = specimen.color;
  ctx.strokeStyle = specimen.stroke;
  ctx.lineWidth = Math.max(2.5, radius * 0.11);
  ctx.lineJoin = 'round';

  ctx.beginPath();
  if (specimen.shape === 'star') {
    const spikes = 5;
    const outer = radius;
    const inner = radius * 0.48;
    for (let i = 0; i < spikes * 2; i += 1) {
      const r = i % 2 === 0 ? outer : inner;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else if (specimen.shape === 'diamond') {
    ctx.moveTo(0, -radius);
    ctx.lineTo(radius * 0.88, 0);
    ctx.lineTo(0, radius);
    ctx.lineTo(-radius * 0.88, 0);
    ctx.closePath();
  } else {
    for (let i = 0; i < 6; i += 1) {
      const angle = (i * Math.PI) / 3 - Math.PI / 6;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  ctx.fill();
  ctx.stroke();

  // Padrão interno distinto
  ctx.fillStyle = specimen.accent;
  ctx.strokeStyle = specimen.stroke;
  if (specimen.shape === 'star') {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (specimen.shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.36);
    ctx.lineTo(radius * 0.3, 0);
    ctx.lineTo(0, radius * 0.36);
    ctx.lineTo(-radius * 0.3, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(2, radius * 0.1);
    ctx.stroke();
  }

  ctx.restore();
}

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

    const scaledProfile = {
      ...this.profile,
      initialSpeed: +(this.profile.initialSpeed * this.stageConfig.speedScale * startMult).toFixed(3),
      maxSpeed: +(this.profile.maxSpeed * this.stageConfig.speedScale).toFixed(3),
    };
    this.adaptive = createAdaptiveState(scaledProfile);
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
    this.buttonDir = 0;
    this.playerGlow = 0;

    // Guardião ("Boss") à frente na trilha — medidor vivo de progressão e velocidade!
    this.bossSwayTime = 0;
    this.bossX = 0;
    this.bossCaptureFlashMs = 0;

    // Entidades e efeitos de velocidade
    this.zones = [];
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
    this.buttonDir = 0;
    this.keys.left = false;
    this.keys.right = false;
  }

  handleBossCaptured() {
    this.triggerBossCaptureFx();
    this.pendingBossSwitchMs = 850;
  }

  checkAndTriggerBossCapture() {
    if (this.phase === 'mission' && this.adaptive.bossCharge >= 1) {
      this.adaptive.bossCaptures += 1;
      this.adaptive.bossCharge = 0;
      this.adaptive.bossProximity = 0.25;
      this.adaptive.bossLockOn = false;
      this.handleBossCaptured();
      return true;
    }
    return false;
  }

  advanceLevelAndSwitchTarget(reason = 'progress') {
    if (reason === 'progress') {
      if (this.switchesRemaining <= 0) return;
      this.switchesRemaining -= 1;
    } else if (reason === 'boss') {
      // Troca pós-captura do Guardião não consome cota de marcos temporais (switchMilestones),
      // mas só ocorre em fases que já habilitam troca de alvo para o perfil atual.
      if ((this.stageConfig.ruleSwitches || 0) <= 0) return;
    }
    if (!this.transitionPhase('rule_switch')) return;
    this.switchesDone += 1;
    this.targetIndex = (this.targetIndex + 1 + Math.floor(Math.random() * (SPECIMENS.length - 1))) % SPECIMENS.length;
    this.activeSpecimen = null;
    this.clearInputs();
    this.paused = true;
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
    preloadSprites().then(() => prewarmBiomeGrayscale(this.biome.id));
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
    const now = performance.now();
    if (nextPaused && !this.paused) {
      this.pausedAt = now;
      this.clearInputs();
    } else if (!nextPaused && this.paused) {
      if (this.pausedAt !== null && this.activeSpecimen) {
        this.activeSpecimen.spawnedAt += Math.max(0, now - this.pausedAt);
      }
      this.pausedAt = null;
      this.lastTime = now;
    }
    this.paused = nextPaused;
    if (!this.paused && this.running && !this.completed && !this.rafId && typeof requestAnimationFrame === 'function') {
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  setLowStim(lowStim) {
    this.lowStim = Boolean(lowStim);
    this.reducedMotion = Boolean(this.lowStim || this.reducedMotionQuery?.matches);
  }

  setTiltEnabled(enabled) {
    this.tiltEnabled = Boolean(enabled);
  }

  setButtonDirection(dir) {
    this.buttonDir = dir;
    if (dir !== 0) this.markUserActivity();
  }

  continueFromOverlay() {
    if ((this.phase === 'intro2' || this.phase === 'rule_switch') && this.transitionPhase('mission')) {
      this.paused = false;
      this.specimenSpawnTimerMs = 900;
      this.lastTime = performance.now();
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
    if (this.lastTiltRaw === null) {
      this.lastTiltRaw = raw;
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
    const steerInput =
      (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0) + this.buttonDir;
    if (steerInput !== 0) {
      this.targetPlayerX = Math.max(-0.82, Math.min(0.82, this.targetPlayerX + steerInput * dtSec * 1.65));
    }
    const lateralDelta = this.targetPlayerX - this.playerX;
    this.playerX += lateralDelta * Math.min(1, dtSec * 12);
    this.playerGlow = Math.max(0, this.playerGlow - dtSec * 2.2);

    const maxBankRad = (14 * Math.PI) / 180;
    const targetBank = Math.max(-1, Math.min(1, lateralDelta * 2.6)) * maxBankRad;
    this.playerBankAngle += (targetBank - this.playerBankAngle) * Math.min(1, dtSec * 10);

    const targetPilotLag = Math.max(-4, Math.min(4, -lateralDelta * 12));
    this.pilotLagX += (targetPilotLag - this.pilotLagX) * Math.min(1, dtSec * 6.5);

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
        this.onPhaseChange('intro2', { target: this.getCurrentTarget() });
        return;
      }
    } else if (this.phase === 'mission') {
      this.missionElapsedMs += dtMs;
      this.autosaveAccMs += dtMs;
      this.inactivityMs += dtMs;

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
        this.audio.playRuleSwitch();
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
        this.missionElapsedMs >= this.missionDurationMs * this.switchMilestones[0]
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
      const lane = lanes[Math.floor(Math.random() * lanes.length)];
      this.zones.push({ lane, z: 0.04, checked: false, hit: false });
      this.zoneSpawnTimerMs = Math.max(540, Math.round(1500 / (0.65 + effSpeed * 0.9)));
    }

    for (let i = this.zones.length - 1; i >= 0; i -= 1) {
      const zObj = this.zones[i];
      zObj.z += dtSec * effSpeed * 0.78;
      if (!zObj.checked && zObj.z >= 0.84) {
        zObj.checked = true;
        const dist = Math.abs(this.playerX - zObj.lane);
        const hit = dist <= 0.29;
        zObj.hit = hit;
        if (this.phase === 'mission') {
          recordZoneEvent(this.adaptive, hit);
          this.checkAndTriggerBossCapture();
        }
        if (hit) {
          this.playerGlow = 1;
          this.audio.playZoneHit();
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

  drawBiomeCover(ctx, img, w, h) {
    const iw = img.naturalWidth || img.width || 1920;
    const ih = img.naturalHeight || img.height || 1080;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.34;
    const effSpeed = getEffectiveSpeed(this.adaptive);
    const isCalm = Boolean(this.lowStim || this.reducedMotion);
    const biomeBg = this.resolveBiomeBackground();

    ctx.clearRect(0, 0, w, h);

    // CAMADA 1: Fundo do Bioma (WebP otimizado ou Fallback Procedural)
    // Usa versão pré-renderizada em escala de cinza (sem ctx.filter por frame — compatível com Safari/iOS).
    ctx.save();
    if (biomeBg) {
      this.drawBiomeCover(ctx, biomeBg, w, h);
      if (this.greyscaleBlend > 0.05) {
        const grayBg = getBiomeBackgroundGrayscaleDrawable(this.biome.id);
        if (grayBg && grayBg !== biomeBg) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, this.greyscaleBlend);
          this.drawBiomeCover(ctx, grayBg, w, h);
          ctx.restore();
        }
      }
    } else {
      if (!this.skyGradCache || this.skyGradCache.biomeId !== this.biome.id || this.skyGradCache.horizonY !== horizonY) {
        const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
        grad.addColorStop(0, this.biome.skyTop);
        grad.addColorStop(1, this.biome.skyBottom);
        this.skyGradCache = { biomeId: this.biome.id, horizonY, grad };
      }
      ctx.fillStyle = this.skyGradCache.grad;
      ctx.fillRect(0, 0, w, horizonY + 4);

      ctx.fillStyle = this.biome.bankColor;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // CAMADA 2 (somente fallback procedural e fora do modo calmo): detalhes sutis nas margens
      if (!isCalm) {
        this.renderBiomeBackdrop(ctx, w, h, horizonY);
      }

      if (this.greyscaleBlend > 0.05) {
        ctx.fillStyle = `rgba(30, 41, 59, ${(this.greyscaleBlend * 0.38).toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // CAMADA 3: Pista central limpa (integrada sobre o fundo sem cobrir as margens)
    if (
      !this.waterGradCache ||
      this.waterGradCache.biomeId !== this.biome.id ||
      this.waterGradCache.horizonY !== horizonY ||
      this.waterGradCache.h !== h
    ) {
      const grad = ctx.createLinearGradient(0, horizonY, 0, h);
      grad.addColorStop(0, this.biome.waterTop);
      grad.addColorStop(1, this.biome.waterBottom);
      this.waterGradCache = { biomeId: this.biome.id, horizonY, h, grad };
    }
    ctx.save();
    ctx.globalAlpha = biomeBg ? 0.84 : 1;
    ctx.fillStyle = this.waterGradCache.grad;
    ctx.beginPath();
    ctx.moveTo(this.projectTrackX(-1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(1, 1.05), h);
    ctx.lineTo(this.projectTrackX(-1, 1.05), h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = this.biome.bankEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.projectTrackX(-1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(-1, 1.05), h);
    ctx.moveTo(this.projectTrackX(1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(1, 1.05), h);
    ctx.stroke();

    // Linhas de fluxo discretas na pista (estáticas no modo calmo para evitar fadiga visual)
    ctx.strokeStyle = isCalm ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.6;
    const flowShift = isCalm ? 0 : this.scrollOffset * (1 / 8);
    for (let i = 0; i < 8; i += 1) {
      const z = ((i / 8) + flowShift) % 1;
      const y = this.projectTrackY(z);
      ctx.beginPath();
      ctx.moveTo(this.projectTrackX(-1, z), y);
      ctx.lineTo(this.projectTrackX(1, z), y);
      ctx.stroke();
    }
    ctx.restore();

    // CAMADA 4: Elementos Dinâmicos
    // Speed Lines (removidas em baixo estímulo / reduced-motion)
    if (!isCalm && this.speedLines.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 2;
      for (const sl of this.speedLines) {
        ctx.globalAlpha = Math.max(0, sl.life / sl.maxLife);
        ctx.beginPath();
        ctx.moveTo(sl.x, sl.y);
        ctx.lineTo(sl.x - (sl.vx > 0 ? sl.len : -sl.len), sl.y - sl.vy * 0.05);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Zonas de Fluxo (sempre em cor viva!)
    for (const zObj of this.zones) {
      if (zObj.z < 0.04 || zObj.z > 1.05) continue;
      const cx = this.projectTrackX(zObj.lane, zObj.z);
      const cy = this.projectTrackY(zObj.z);
      const size = 10 + zObj.z * 38;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = zObj.hit ? 'rgba(52, 211, 153, 0.35)' : this.biome.zoneGlow;
      ctx.strokeStyle = zObj.hit ? '#34D399' : this.biome.zoneColor;
      ctx.lineWidth = Math.max(2, zObj.z * 4);
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.72);
      ctx.lineTo(size * 0.9, size * 0.42);
      ctx.lineTo(-size * 0.9, size * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Guardião à frente na missão principal + Feixe de Sincronização Lock-On
    const playerZ = 0.88;
    const px = this.projectTrackX(this.playerX, playerZ);
    const py = this.projectTrackY(playerZ);

    if ((this.phase === 'mission' || this.phase === 'rule_switch') && this.adaptive.bossActive) {
      const boss = this.getBossScreenPos();

      if (this.adaptive.bossLockOn) {
        ctx.save();
        const bKey = `${Math.round(px / 4)}:${Math.round((py - 10) / 4)}:${Math.round(boss.x / 4)}:${Math.round(boss.y / 4)}`;
        if (!this.beamGradCache || this.beamGradCache.key !== bKey) {
          const grad = ctx.createLinearGradient(px, py - 10, boss.x, boss.y);
          grad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
          grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.85)');
          grad.addColorStop(1, 'rgba(253, 224, 71, 0.78)');
          this.beamGradCache = { key: bKey, grad };
        }
        const beamGrad = this.beamGradCache.grad;

        const innerW = isCalm ? 3.5 : 4.5 + Math.sin(this.animTime * 4) * 1.1;
        if (!isCalm) {
          // Traço externo suave substitui shadowBlur (muito mais leve em GPUs mobile)
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.28)';
          ctx.lineWidth = innerW + 8;
          ctx.beginPath();
          ctx.moveTo(px, py - 12);
          ctx.lineTo(boss.x, boss.y + 8);
          ctx.stroke();
        }
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = innerW;
        ctx.beginPath();
        ctx.moveTo(px, py - 12);
        ctx.lineTo(boss.x, boss.y + 8);
        ctx.stroke();
        ctx.restore();
      }

      this.renderBoss(ctx, boss.x, boss.y, boss.scale);
    }

    // Nave do Jogador
    this.renderPlayer(ctx, px, py, effSpeed);

    // Estímulo Go/No-Go (sempre em cor viva + dupla codificação!)
    if (this.activeSpecimen) {
      const spec = this.activeSpecimen;
      const sx = this.width / 2 + spec.lane * (this.width * 0.28) * spec.z;
      const sy = horizonY * 0.86 + Math.pow(spec.z, 1.15) * (this.height * 0.23);
      const radius = 15 + spec.z * 44;
      spec.screenX = sx;
      spec.screenY = sy;

      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, radius * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.fill();
      ctx.restore();

      drawSpecimenShape(ctx, spec.specimen, sx, sy, radius, false);
    }

    // Anéis verdes de acerto + Partículas (omitindo partículas no modo calmo)
    for (const r of this.hitRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (!isCalm) {
      for (const p of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 8. Banner textual suave (layout cacheado + posição responsiva ao HUD + anúncio acessível)
    if (this.feedbackBanner) {
      const bannerText = String(this.feedbackBanner.text || '');
      if (bannerText !== this.lastAnnouncedBanner) {
        this.lastAnnouncedBanner = bannerText;
        this.onBanner(bannerText);
      }
      ctx.save();
      ctx.font = '700 15px system-ui, -apple-system, sans-serif';
      const lineHeight = 20;
      if (
        !this.bannerLayoutCache ||
        this.bannerLayoutCache.text !== bannerText ||
        this.bannerLayoutCache.width !== w
      ) {
        const maxBoxW = Math.max(180, Math.min(w - 28, 460));
        const maxTextW = maxBoxW - 28;
        const words = bannerText.split(/\s+/);
        const lines = [];
        let current = '';
        for (const word of words) {
          const test = current ? `${current} ${word}` : word;
          if (ctx.measureText(test).width <= maxTextW || !current) {
            current = test;
          } else {
            lines.push(current);
            current = word;
          }
        }
        if (current) lines.push(current);
        const maxLineWidth = Math.max(...lines.map((l) => ctx.measureText(l).width), 40);
        const boxW = Math.min(maxBoxW, maxLineWidth + 28);
        const boxH = Math.max(34, lines.length * lineHeight + 14);
        this.bannerLayoutCache = { text: bannerText, width: w, lines, boxW, boxH };
      }

      const { lines, boxW, boxH } = this.bannerLayoutCache;
      const bx = (w - boxW) / 2;
      const hudBottom = this.cachedHudBottom || 68;
      const by = Math.min(h - boxH - 16, Math.max(78, hudBottom + 10));

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      drawRoundedRect(ctx, bx, by, boxW, boxH, 16);
      ctx.fill();
      ctx.fillStyle = this.feedbackBanner.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const startY = by + (boxH - (lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, idx) => {
        ctx.fillText(line, w / 2, startY + idx * lineHeight);
      });
      ctx.restore();
    }
  }

  renderBiomeBackdrop(ctx, w, h, horizonY) {
    const id = this.biome.id;
    const isCalm = this.reducedMotion;
    const t = isCalm ? 0 : this.animTime;

    ctx.save();
    if (id === 'river') {
      // Silhuetas suaves de pinheiros distantes no horizonte (fora da pista central)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      const treePositions = [0.06, 0.14, 0.23, 0.77, 0.86, 0.94];
      for (const rx of treePositions) {
        const tx = w * rx;
        const th = 22 + (rx * 100) % 14;
        ctx.beginPath();
        ctx.moveTo(tx, horizonY - th);
        ctx.lineTo(tx + 12, horizonY + 2);
        ctx.lineTo(tx - 12, horizonY + 2);
        ctx.closePath();
        ctx.fill();
      }
      // Vagalumes suaves nas margens externas (nunca na pista)
      for (let i = 0; i < 6; i += 1) {
        const z = ((i / 6) + this.scrollOffset * 0.5) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        const normX = side * (1.28 + (i % 3) * 0.22);
        const fx = this.projectTrackX(normX, z) + Math.sin(t * 1.8 + i) * 6;
        const fy = this.projectTrackY(z) - 8;
        ctx.globalAlpha = 0.22 + (isCalm ? 0 : Math.sin(t * 2.5 + i * 1.7) * 0.1);
        ctx.fillStyle = '#99F6E4';
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2 + z * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'clouds') {
      // Camadas de nuvens suaves no horizonte e nas bordas externas
      ctx.fillStyle = 'rgba(224, 231, 255, 0.16)';
      const clouds = [
        { x: 0.14, y: 0.16, r: 28 },
        { x: 0.84, y: 0.19, r: 34 },
        { x: 0.08, y: 0.27, r: 22 },
        { x: 0.91, y: 0.28, r: 24 },
      ];
      for (let i = 0; i < clouds.length; i += 1) {
        const c = clouds[i];
        const drift = isCalm ? 0 : Math.sin(t * 0.25 + i) * 8;
        const cx = w * c.x + drift;
        const cy = h * c.y;
        ctx.beginPath();
        ctx.arc(cx, cy, c.r, 0, Math.PI * 2);
        ctx.arc(cx + c.r * 0.7, cy + 4, c.r * 0.72, 0, Math.PI * 2);
        ctx.arc(cx - c.r * 0.65, cy + 5, c.r * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'forest') {
      // Copas de árvores estilizadas rolando nas margens externas da pista
      ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
      for (let i = 0; i < 6; i += 1) {
        const z = ((i / 6) + this.scrollOffset * 0.75) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        const tx = this.projectTrackX(side * 1.32, z);
        const ty = this.projectTrackY(z);
        const size = 10 + z * 28;
        ctx.globalAlpha = 0.26 + z * 0.14;
        ctx.beginPath();
        ctx.moveTo(tx, ty - size * 1.4);
        ctx.lineTo(tx + size * 0.65, ty + size * 0.2);
        ctx.lineTo(tx - size * 0.65, ty + size * 0.2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (id === 'nebula') {
      // Estrelas distantes e planeta sutil nos cantos superiores
      ctx.fillStyle = 'rgba(248, 250, 252, 0.26)';
      const stars = [
        [0.09, 0.10], [0.18, 0.22], [0.29, 0.09],
        [0.72, 0.12], [0.85, 0.08], [0.92, 0.24],
      ];
      for (const [sx, sy] of stars) {
        ctx.beginPath();
        ctx.arc(w * sx, h * sy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(w * 0.87, h * 0.15, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(w * 0.87, h * 0.15, 28, 7, -0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderBoss(ctx, x, y, scale) {
    const isCalm = this.lowStim || this.reducedMotion;
    const bossTilt = isCalm ? 0 : Math.cos(this.bossSwayTime) * 0.11;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Halo suave de conexão quando em sintonia com o Guardião
    if (this.adaptive.bossLockOn) {
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Arco progressivo de sincronização ao redor do Guardião
      ctx.beginPath();
      ctx.arc(0, 0, 45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.adaptive.bossCharge);
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 4.5;
      ctx.stroke();
    }

    // Brilho calmo breve logo após sincronização (desativado em modo calmo)
    if (!isCalm && this.bossCaptureFlashMs > 0) {
      const ratio = Math.min(1, this.bossCaptureFlashMs / 420);
      ctx.beginPath();
      ctx.arc(0, 0, 42 + (1 - ratio) * 16, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(52, 211, 153, ${(ratio * 0.55).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.rotate(bossTilt);

    const bossDrawable = getSpriteDrawable(
      this.bossConfig.key,
      this.bossConfig.filter,
      this.bossConfig.tintKey
    );

    if (bossDrawable) {
      const size = 84;
      ctx.drawImage(bossDrawable, -size / 2, -size / 2, size, size);
    } else {
      // Fallback procedural enquanto o PNG carrega ou sem DOM
      ctx.fillStyle = '#4C1D95';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(30, -10);
      ctx.lineTo(14, -18);
      ctx.lineTo(-14, -18);
      ctx.lineTo(-30, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.adaptive.bossLockOn ? '#FDE047' : '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -4, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  renderPlayer(ctx, x, y, effSpeed) {
    const isCalm = this.lowStim || this.reducedMotion;
    const floatY = isCalm ? 0 : Math.sin(this.animTime * 3.1) * 3.5;
    const glowSquash = isCalm ? 0 : this.playerGlow * 0.08;
    const scaleX = 1 + glowSquash;
    const scaleY = 1 - glowSquash * 0.65;

    ctx.save();
    ctx.translate(x, y + floatY);
    ctx.rotate(this.playerBankAngle);
    ctx.scale(scaleX, scaleY);

    // 1A. Rastros duplos nos propulsores (crescem com a velocidade!)
    const trailLen = Math.max(14, (effSpeed - 0.25) * 65);
    ctx.strokeStyle = this.adaptive.bossLockOn
      ? 'rgba(253, 224, 71, 0.85)'
      : this.craftSkin.trail;
    ctx.lineWidth = this.adaptive.bossLockOn ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, 10);
    ctx.lineTo(-28 - trailLen * 0.25, 16 + trailLen);
    ctx.moveTo(22, 10);
    ctx.lineTo(28 + trailLen * 0.25, 16 + trailLen);
    ctx.stroke();

    if (this.playerGlow > 0.05 || this.adaptive.bossLockOn) {
      const alpha = this.adaptive.bossLockOn ? 0.65 : this.playerGlow * 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 8, 46 + this.playerGlow * 14, 19 + this.playerGlow * 6, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(192, 132, 252, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    const hullFilter = this.craftSkin.hullFilter || 'none';
    const hullTag = this.craftSkin.id || 'classic';
    const flameFilter = this.adaptive.bossLockOn
      ? 'hue-rotate(-25deg) saturate(1.6) brightness(1.28)'
      : this.craftSkin.flameFilter || 'none';
    const flameTag = this.adaptive.bossLockOn ? 'lockon' : hullTag;

    const hullDrawable = getSpriteDrawable('nave-casco', hullFilter, hullTag);
    const canopyDrawable = getSpriteDrawable('nave-cupula', 'none', 'base');
    const flameDrawable = getSpriteDrawable('nave-fogo', flameFilter, flameTag);
    const pilotDrawable = this.pilotKey
      ? getSpriteDrawable(this.pilotKey, 'none', 'base')
      : null;

    if (hullDrawable && canopyDrawable) {
      const shipSize = 104;
      const half = shipSize / 2;

      // 1B. Chamas dos 3 propulsores (pulsando conforme effSpeed; estável em lowStim)
      if (flameDrawable) {
        const pulse = isCalm
          ? 1
          : 0.94 + Math.sin(this.animTime * 22) * 0.08;
        const speedStretch = Math.min(1.36, 0.85 + effSpeed * 0.34) * pulse;
        ctx.save();
        ctx.translate(0, 8);
        ctx.scale(0.95 + (speedStretch - 1) * 0.25, speedStretch);
        ctx.drawImage(flameDrawable, -half, -half - 8, shipSize, shipSize);
        ctx.restore();
      }

      // 2. Piloto com leve follow-through (2–4 px + leve inclinação nas curvas)
      if (pilotDrawable) {
        ctx.save();
        ctx.translate(this.pilotLagX, 0);
        ctx.rotate(this.playerBankAngle * 0.32);
        ctx.drawImage(pilotDrawable, -half, -half, shipSize, shipSize);
        ctx.restore();
      }

      // 3. Casco metálico (cobre naturalmente a base dos ombros do piloto)
      ctx.drawImage(hullDrawable, -half, -half, shipSize, shipSize);

      // 4. Cúpula translúcida com brilho por cima do piloto
      ctx.drawImage(canopyDrawable, -half, -half, shipSize, shipSize);
    } else {
      // Fallback procedural enquanto os PNGs carregam ou sem DOM
      ctx.fillStyle = this.craftSkin.hull;
      ctx.strokeStyle = this.adaptive.bossLockOn ? '#FDE047' : this.craftSkin.trim;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 6, 30, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.craftSkin.trim;
      ctx.beginPath();
      ctx.arc(0, -6, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.adaptive.bossLockOn ? '#FDE047' : this.craftSkin.trail;
      ctx.beginPath();
      ctx.ellipse(0, 17, 11, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
