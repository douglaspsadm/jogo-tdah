import { BIOMES, SPECIMENS } from '../config/profiles.js';
import {
  createAdaptiveState,
  recordStimulusOutcome,
  recordZoneEvent,
  summarizeSession,
  tickAdaptiveTimers,
} from './adaptive.js';
import { audio } from './audio.js';

/**
 * Desenha um símbolo com dupla codificação (forma geométrica distinta + cor + detalhe interno)
 * em qualquer contexto Canvas 2D (tanto no jogo quanto nos cartões de tutorial).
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
    // hexagon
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

  // Padrão interno distinto (reforço adicional para acessibilidade visual)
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

export class FocusGameEngine {
  constructor(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.profile = options.profile;
    this.biome = BIOMES[options.biomeIndex % BIOMES.length];
    this.durationSec = options.durationSec || this.profile.defaultDurationSec;
    this.lowStim = Boolean(options.lowStim);
    this.tiltEnabled = Boolean(options.tiltEnabled);

    this.onPhaseChange = options.onPhaseChange || (() => {});
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onAutosave = options.onAutosave || (() => {});

    this.adaptive = createAdaptiveState(this.profile);
    this.targetIndex = 0; // Começa com Estrela Dourada
    this.ruleSwitched = false;

    this.phase = 'tutorial1'; // tutorial1 -> intro2 -> mission -> rule_switch -> complete
    this.paused = false;
    this.running = false;
    this.rafId = null;
    this.lastTime = 0;

    // Relógios internos (ms)
    this.tutorialElapsedMs = 0;
    this.tutorialDurationMs = 14000;
    this.missionElapsedMs = 0;
    this.missionDurationMs = this.durationSec * 1000;
    this.autosaveAccMs = 0;

    // Estado do jogador (posição normalizada -0.82 a +0.82)
    this.playerX = 0;
    this.targetPlayerX = 0;
    this.keys = { left: false, right: false };
    this.buttonDir = 0;
    this.playerGlow = 0;

    // Entidades em perspectiva (z: 0 = horizonte, 1 = jogador)
    this.zones = [];
    this.zoneSpawnTimerMs = 400;
    this.activeSpecimen = null;
    this.specimenSpawnTimerMs = 1300;
    this.particles = [];
    this.scrollOffset = 0;
    this.feedbackBanner = null; // { text, color, timerMs }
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

  getCurrentTarget() {
    return SPECIMENS[this.targetIndex];
  }

  start() {
    this.running = true;
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('deviceorientation', this.handleOrientation);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);

    this.onPhaseChange('tutorial1', { target: this.getCurrentTarget() });
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.running = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('deviceorientation', this.handleOrientation);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.paused) {
      this.lastTime = performance.now();
    }
  }

  setLowStim(lowStim) {
    this.lowStim = Boolean(lowStim);
  }

  setTiltEnabled(enabled) {
    this.tiltEnabled = Boolean(enabled);
  }

  setButtonDirection(dir) {
    this.buttonDir = dir;
  }

  continueFromOverlay() {
    if (this.phase === 'intro2') {
      this.phase = 'mission';
      this.paused = false;
      this.specimenSpawnTimerMs = 1100;
      this.lastTime = performance.now();
      this.onPhaseChange('mission', { target: this.getCurrentTarget() });
    } else if (this.phase === 'rule_switch') {
      this.phase = 'mission';
      this.paused = false;
      this.specimenSpawnTimerMs = 1200;
      this.lastTime = performance.now();
      this.onPhaseChange('mission', { target: this.getCurrentTarget() });
    }
  }

  finishEarly() {
    this.completeMission();
  }

  handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width));
    this.height = Math.max(240, Math.round(rect.height));
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  handleKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') {
      if (!this.paused && this.phase === 'mission') {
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
    const raw = isLandscape ? e.beta : e.gamma;
    if (typeof raw !== 'number' || Number.isNaN(raw)) return;
    const clamped = Math.max(-24, Math.min(24, raw));
    this.targetPlayerX = (clamped / 24) * 0.82;
  }

  handlePointerDown(e) {
    if (this.paused) return;
    this.pointerActive = true;
    this.updatePointerX(e);
  }

  handlePointerMove(e) {
    if (!this.pointerActive || this.paused) return;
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

  triggerTargetAction() {
    if (this.paused || this.phase !== 'mission') return;
    if (!this.activeSpecimen || this.activeSpecimen.resolved) {
      // Toque sem estímulo ativo: feedback sutil sem punir
      audio.playGentleNudge();
      return;
    }

    const spec = this.activeSpecimen;
    spec.resolved = true;
    const rtMs = Math.round(performance.now() - spec.spawnedAt);
    const isTarget = spec.specimen.id === this.getCurrentTarget().id;

    if (isTarget) {
      recordStimulusOutcome(this.adaptive, 'hit', rtMs);
      audio.playTargetHit();
      this.spawnParticles(spec.screenX, spec.screenY, '#34D399', 14);
      this.feedbackBanner = { text: 'Foco certeiro!', color: '#34D399', timerMs: 850 };
    } else {
      recordStimulusOutcome(this.adaptive, 'false_alarm', rtMs);
      audio.playGentleNudge();
      this.spawnParticles(spec.screenX, spec.screenY, '#94A3B8', 8);
      this.feedbackBanner = { text: 'Esse era distração — respire e siga!', color: '#FDE68A', timerMs: 1100 };
    }
    this.activeSpecimen = null;
  }

  spawnParticles(x, y, color, count) {
    if (this.lowStim) count = Math.min(count, 4);
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 60 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.55,
        maxLife: 0.55,
        color,
        size: 3 + Math.random() * 4,
      });
    }
  }

  loop(now) {
    if (!this.running) return;
    const dtMs = Math.min(50, Math.max(0, now - this.lastTime));
    this.lastTime = now;

    if (!this.paused) {
      this.update(dtMs);
    }
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  }

  update(dtMs) {
    const dtSec = dtMs / 1000;
    tickAdaptiveTimers(this.adaptive, dtMs);

    // Transição suave do Modo Foco (greyscale shift)
    const targetGrey = this.lowStim || this.adaptive.focusShiftActive ? 1 : 0;
    this.greyscaleBlend += (targetGrey - this.greyscaleBlend) * Math.min(1, dtSec * 3.5);

    // Movimento do jogador
    const steerInput =
      (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0) + this.buttonDir;
    if (steerInput !== 0) {
      this.targetPlayerX = Math.max(-0.82, Math.min(0.82, this.targetPlayerX + steerInput * dtSec * 1.45));
    }
    this.playerX += (this.targetPlayerX - this.playerX) * Math.min(1, dtSec * 11);
    this.playerGlow = Math.max(0, this.playerGlow - dtSec * 2.2);

    const speed = this.adaptive.speed;
    this.scrollOffset = (this.scrollOffset + dtSec * speed * 2.2) % 1;

    // Avanço de fases
    if (this.phase === 'tutorial1') {
      this.tutorialElapsedMs += dtMs;
      this.onProgress({
        phase: 'tutorial1',
        pct: Math.min(100, (this.tutorialElapsedMs / this.tutorialDurationMs) * 100),
        focusShift: this.adaptive.focusShiftActive,
      });
      if (this.tutorialElapsedMs >= this.tutorialDurationMs) {
        this.phase = 'intro2';
        this.paused = true;
        this.onPhaseChange('intro2', { target: this.getCurrentTarget() });
        return;
      }
    } else if (this.phase === 'mission') {
      this.missionElapsedMs += dtMs;
      this.autosaveAccMs += dtMs;

      if (this.autosaveAccMs >= 10000) {
        this.onAutosave(10);
        this.autosaveAccMs = 0;
      }

      const pct = Math.min(100, (this.missionElapsedMs / this.missionDurationMs) * 100);
      this.onProgress({
        phase: 'mission',
        pct,
        focusShift: this.adaptive.focusShiftActive,
      });

      // Flexibilidade cognitiva: troca anunciada de regra na metade da missão (11-14 e 15+)
      if (
        this.profile.enableRuleSwitch &&
        !this.ruleSwitched &&
        this.missionElapsedMs >= this.missionDurationMs * 0.5
      ) {
        this.ruleSwitched = true;
        this.targetIndex = (this.targetIndex + 1) % SPECIMENS.length;
        this.activeSpecimen = null;
        this.phase = 'rule_switch';
        this.paused = true;
        audio.playRuleSwitch();
        this.onPhaseChange('rule_switch', { target: this.getCurrentTarget() });
        return;
      }

      if (this.missionElapsedMs >= this.missionDurationMs) {
        this.completeMission();
        return;
      }
    }

    // Spawn de Zonas de Fluxo (Power Zones)
    this.zoneSpawnTimerMs -= dtMs;
    if (this.zoneSpawnTimerMs <= 0) {
      const lanes = [-0.58, -0.22, 0.22, 0.58];
      const lane = lanes[Math.floor(Math.random() * lanes.length)];
      this.zones.push({ lane, z: 0.04, checked: false, hit: false });
      this.zoneSpawnTimerMs = Math.max(950, 1850 - speed * 850);
    }

    for (let i = this.zones.length - 1; i >= 0; i -= 1) {
      const zObj = this.zones[i];
      zObj.z += dtSec * speed * 0.72;
      if (!zObj.checked && zObj.z >= 0.84) {
        zObj.checked = true;
        const dist = Math.abs(this.playerX - zObj.lane);
        const hit = dist <= 0.28;
        zObj.hit = hit;
        if (this.phase === 'mission') {
          recordZoneEvent(this.adaptive, hit);
        }
        if (hit) {
          this.playerGlow = 1;
          audio.playZoneHit();
          const px = this.projectTrackX(this.playerX, 0.88);
          const py = this.projectTrackY(0.88);
          this.spawnParticles(px, py, this.biome.zoneColor, 8);
        }
      }
      if (zObj.z > 1.15) {
        this.zones.splice(i, 1);
      }
    }

    // Spawn de Estímulos Go/No-Go apenas na missão principal
    if (this.phase === 'mission') {
      if (!this.activeSpecimen) {
        this.specimenSpawnTimerMs -= dtMs;
        if (this.specimenSpawnTimerMs <= 0) {
          const isTarget = Math.random() < 0.48;
          let specimen;
          if (isTarget) {
            specimen = this.getCurrentTarget();
          } else {
            const distractors = SPECIMENS.filter((s) => s.id !== this.getCurrentTarget().id);
            specimen = distractors[Math.floor(Math.random() * distractors.length)];
          }
          this.activeSpecimen = {
            specimen,
            lane: (Math.random() - 0.5) * 1.1,
            z: 0.05,
            spawnedAt: performance.now(),
            resolved: false,
            screenX: this.width / 2,
            screenY: this.height * 0.35,
          };
          this.specimenSpawnTimerMs = this.adaptive.spawnIntervalMs;
        }
      } else {
        const spec = this.activeSpecimen;
        spec.z += dtSec * (0.34 + speed * 0.38);
        if (spec.z >= 1.0) {
          const isTarget = spec.specimen.id === this.getCurrentTarget().id;
          recordStimulusOutcome(
            this.adaptive,
            isTarget ? 'omission' : 'correct_rejection',
            null
          );
          this.activeSpecimen = null;
        }
      }
    }

    // Atualiza partículas
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.life -= dtSec;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.feedbackBanner) {
      this.feedbackBanner.timerMs -= dtMs;
      if (this.feedbackBanner.timerMs <= 0) this.feedbackBanner = null;
    }
  }

  completeMission() {
    this.phase = 'complete';
    this.paused = true;
    if (this.autosaveAccMs > 0) {
      this.onAutosave(Math.round(this.autosaveAccMs / 1000));
      this.autosaveAccMs = 0;
    }
    audio.playComplete();
    const summary = summarizeSession(this.adaptive);
    this.onComplete({
      profileId: this.profile.id,
      biome: this.biome.name,
      durationSec: Math.round(this.missionElapsedMs / 1000),
      summary,
    });
  }

  projectTrackY(z) {
    const horizonY = this.height * 0.34;
    const bottomY = this.height * 0.96;
    const curved = Math.pow(z, 1.38);
    return horizonY + (bottomY - horizonY) * curved;
  }

  projectTrackHalfWidth(z) {
    const topHalf = this.width * 0.085;
    const bottomHalf = Math.min(this.width * 0.44, 420);
    return topHalf + (bottomHalf - topHalf) * Math.pow(z, 1.25);
  }

  projectTrackX(normX, z) {
    return this.width / 2 + normX * this.projectTrackHalfWidth(z);
  }

  render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.34;

    ctx.clearRect(0, 0, w, h);

    // 1. Cenário de fundo (recebe filtro de dessaturação suave no Modo Foco / Greyscale Shift)
    ctx.save();
    if (this.greyscaleBlend > 0.05) {
      ctx.filter = `grayscale(${Math.round(this.greyscaleBlend * 92)}%) brightness(${Math.round(
        100 - this.greyscaleBlend * 14
      )}%)`;
    }

    // Céu
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, this.biome.skyTop);
    skyGrad.addColorStop(1, this.biome.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 4);

    // Margens
    ctx.fillStyle = this.biome.bankColor;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Rio / Trilha em perspectiva
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    waterGrad.addColorStop(0, this.biome.waterTop);
    waterGrad.addColorStop(1, this.biome.waterBottom);
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(this.projectTrackX(-1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(1, 1.05), h);
    ctx.lineTo(this.projectTrackX(-1, 1.05), h);
    ctx.closePath();
    ctx.fill();

    // Bordas luminosas da trilha
    ctx.strokeStyle = this.biome.bankEdge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.projectTrackX(-1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(-1, 1.05), h);
    ctx.moveTo(this.projectTrackX(1, 0), horizonY);
    ctx.lineTo(this.projectTrackX(1, 1.05), h);
    ctx.stroke();

    // Linhas suaves de profundidade (ritmo visual)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i += 1) {
      const z = ((i / 6) + this.scrollOffset * (1 / 6)) % 1;
      const y = this.projectTrackY(z);
      ctx.beginPath();
      ctx.moveTo(this.projectTrackX(-1, z), y);
      ctx.lineTo(this.projectTrackX(1, z), y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Elementos em destaque (sempre em cor viva, mesmo durante o Greyscale Shift!)
    // Zonas de Fluxo (Power Zones)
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

      // Portal triangular estilizado
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.72);
      ctx.lineTo(size * 0.9, size * 0.42);
      ctx.lineTo(-size * 0.9, size * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Nave do jogador
    const playerZ = 0.88;
    const px = this.projectTrackX(this.playerX, playerZ);
    const py = this.projectTrackY(playerZ);
    this.renderPlayer(ctx, px, py);

    // Estímulo Go/No-Go flutuando acima da pista
    if (this.activeSpecimen) {
      const spec = this.activeSpecimen;
      const sx = this.width / 2 + spec.lane * (this.width * 0.28) * spec.z;
      const sy = horizonY * 0.86 + Math.pow(spec.z, 1.15) * (this.height * 0.22);
      const radius = 14 + spec.z * 42;
      spec.screenX = sx;
      spec.screenY = sy;

      // Sombra sutil de contraste atrás do símbolo
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, radius * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fill();
      ctx.restore();

      drawSpecimenShape(ctx, spec.specimen, sx, sy, radius, false);
    }

    // Partículas
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Feedback textual suave no topo central (sem poluição)
    if (this.feedbackBanner) {
      ctx.save();
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      const textWidth = ctx.measureText(this.feedbackBanner.text).width;
      const bx = (w - textWidth - 28) / 2;
      const by = 68;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.beginPath();
      ctx.roundRect(bx, by, textWidth + 28, 34, 17);
      ctx.fill();
      ctx.fillStyle = this.feedbackBanner.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.feedbackBanner.text, w / 2, by + 17);
      ctx.restore();
    }
  }

  renderPlayer(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    if (this.playerGlow > 0.05) {
      ctx.beginPath();
      ctx.ellipse(0, 8, 42 + this.playerGlow * 14, 16 + this.playerGlow * 6, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(192, 132, 252, ${this.playerGlow * 0.85})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Base do hovercraft
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 6, 30, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cabine
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -6, 12, 0, Math.PI * 2);
    ctx.fill();

    // Propulsor suave
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.ellipse(0, 17, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
