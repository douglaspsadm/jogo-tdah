import { getEffectiveSpeed } from './adaptive.js';
import {
  getBiomeBackgroundGrayscaleDrawable,
  getSpriteDrawable,
} from './sprites.js';

/**
 * Funções puras de renderização Canvas 2D do Trilha do Foco (extraídas de src/engine/game.js).
 */

export function drawRoundedRect(ctx, x, y, w, h, r) {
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

export function drawBiomeCover(ctx, img, w, h) {
  const iw = img.naturalWidth || img.width || 1920;
  const ih = img.naturalHeight || img.height || 1080;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

export function renderBiomeBackdrop(engine, ctx, w, h, horizonY) {
  const id = engine.biome.id;
  const isCalm = engine.reducedMotion;
  const t = isCalm ? 0 : engine.animTime;

  ctx.save();
  if (id === 'river') {
    // Silhuetas suaves de pinheiros distantes no horizonte (fora da pista central)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    const treePositions = [0.06, 0.14, 0.23, 0.77, 0.86, 0.94];
    for (const rx of treePositions) {
      const tx = w * rx;
      const th = 22 + ((rx * 100) % 14);
      ctx.beginPath();
      ctx.moveTo(tx, horizonY - th);
      ctx.lineTo(tx + 12, horizonY + 2);
      ctx.lineTo(tx - 12, horizonY + 2);
      ctx.closePath();
      ctx.fill();
    }
    // Vagalumes suaves nas margens externas (nunca na pista)
    for (let i = 0; i < 6; i += 1) {
      const z = (i / 6 + engine.scrollOffset * 0.5) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const normX = side * (1.28 + (i % 3) * 0.22);
      const fx = engine.projectTrackX(normX, z) + Math.sin(t * 1.8 + i) * 6;
      const fy = engine.projectTrackY(z) - 8;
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
      const z = (i / 6 + engine.scrollOffset * 0.75) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const tx = engine.projectTrackX(side * 1.32, z);
      const ty = engine.projectTrackY(z);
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
      [0.09, 0.1],
      [0.18, 0.22],
      [0.29, 0.09],
      [0.72, 0.12],
      [0.85, 0.08],
      [0.92, 0.24],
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

export function renderBoss(engine, ctx, x, y, scale) {
  const isCalm = engine.lowStim || engine.reducedMotion;
  const bossTilt = isCalm ? 0 : Math.cos(engine.bossSwayTime) * 0.11;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Halo suave de conexão quando em sintonia com o Guardião
  if (engine.adaptive.bossLockOn) {
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Arco progressivo de sincronização ao redor do Guardião
    ctx.beginPath();
    ctx.arc(0, 0, 45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * engine.adaptive.bossCharge);
    ctx.strokeStyle = '#34D399';
    ctx.lineWidth = 4.5;
    ctx.stroke();
  }

  // Brilho calmo breve logo após sincronização (desativado em modo calmo)
  if (!isCalm && engine.bossCaptureFlashMs > 0) {
    const ratio = Math.min(1, engine.bossCaptureFlashMs / 420);
    ctx.beginPath();
    ctx.arc(0, 0, 42 + (1 - ratio) * 16, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(52, 211, 153, ${(ratio * 0.55).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.rotate(bossTilt);

  const bossDrawable = getSpriteDrawable(
    engine.bossConfig.key,
    engine.bossConfig.filter,
    engine.bossConfig.tintKey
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

    ctx.fillStyle = engine.adaptive.bossLockOn ? '#FDE047' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -4, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderPlayer(engine, ctx, x, y, effSpeed) {
  const isCalm = engine.lowStim || engine.reducedMotion;
  const floatY = isCalm ? 0 : Math.sin(engine.animTime * 3.1) * 3.5;
  const glowSquash = isCalm ? 0 : engine.playerGlow * 0.08;
  const scaleX = 1 + glowSquash;
  const scaleY = 1 - glowSquash * 0.65;

  ctx.save();
  ctx.translate(x, y + floatY);
  ctx.rotate(engine.playerBankAngle);
  ctx.scale(scaleX, scaleY);

  // 1A. Rastros duplos nos propulsores (crescem com a velocidade!)
  const trailLen = Math.max(14, (effSpeed - 0.25) * 65);
  ctx.strokeStyle = engine.adaptive.bossLockOn
    ? 'rgba(253, 224, 71, 0.85)'
    : engine.craftSkin.trail;
  ctx.lineWidth = engine.adaptive.bossLockOn ? 4 : 2.5;
  ctx.beginPath();
  ctx.moveTo(-22, 10);
  ctx.lineTo(-28 - trailLen * 0.25, 16 + trailLen);
  ctx.moveTo(22, 10);
  ctx.lineTo(28 + trailLen * 0.25, 16 + trailLen);
  ctx.stroke();

  if (engine.playerGlow > 0.05 || engine.adaptive.bossLockOn) {
    const alpha = engine.adaptive.bossLockOn ? 0.65 : engine.playerGlow * 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 8, 46 + engine.playerGlow * 14, 19 + engine.playerGlow * 6, 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(192, 132, 252, ${alpha})`;
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  const hullFilter = engine.craftSkin.hullFilter || 'none';
  const hullTag = engine.craftSkin.id || 'classic';
  const flameFilter = engine.adaptive.bossLockOn
    ? 'hue-rotate(-25deg) saturate(1.6) brightness(1.28)'
    : engine.craftSkin.flameFilter || 'none';
  const flameTag = engine.adaptive.bossLockOn ? 'lockon' : hullTag;

  const hullDrawable = getSpriteDrawable('nave-casco', hullFilter, hullTag);
  const canopyDrawable = getSpriteDrawable('nave-cupula', 'none', 'base');
  const flameDrawable = getSpriteDrawable('nave-fogo', flameFilter, flameTag);
  const pilotDrawable = engine.pilotKey
    ? getSpriteDrawable(engine.pilotKey, 'none', 'base')
    : null;

  if (hullDrawable && canopyDrawable) {
    const shipSize = 104;
    const half = shipSize / 2;

    // 1B. Chamas dos 3 propulsores (pulsando conforme effSpeed; estável em lowStim)
    if (flameDrawable) {
      const pulse = isCalm ? 1 : 0.94 + Math.sin(engine.animTime * 22) * 0.08;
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
      ctx.translate(engine.pilotLagX, 0);
      ctx.rotate(engine.playerBankAngle * 0.32);
      ctx.drawImage(pilotDrawable, -half, -half, shipSize, shipSize);
      ctx.restore();
    }

    // 3. Casco metálico (cobre naturalmente a base dos ombros do piloto)
    ctx.drawImage(hullDrawable, -half, -half, shipSize, shipSize);

    // 4. Cúpula translúcida com brilho por cima do piloto
    ctx.drawImage(canopyDrawable, -half, -half, shipSize, shipSize);
  } else {
    // Fallback procedural enquanto os PNGs carregam ou sem DOM
    ctx.fillStyle = engine.craftSkin.hull;
    ctx.strokeStyle = engine.adaptive.bossLockOn ? '#FDE047' : engine.craftSkin.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 6, 30, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = engine.craftSkin.trim;
    ctx.beginPath();
    ctx.arc(0, -6, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = engine.adaptive.bossLockOn ? '#FDE047' : engine.craftSkin.trail;
    ctx.beginPath();
    ctx.ellipse(0, 17, 11, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function renderFrame(engine) {
  const ctx = engine.ctx;
  const w = engine.width;
  const h = engine.height;
  const horizonY = h * 0.34;
  const effSpeed = getEffectiveSpeed(engine.adaptive);
  const isCalm = Boolean(engine.lowStim || engine.reducedMotion);
  const biomeBg = engine.resolveBiomeBackground();

  ctx.clearRect(0, 0, w, h);

  // CAMADA 1: Fundo do Bioma (WebP otimizado ou Fallback Procedural)
  // Usa versão pré-renderizada em escala de cinza (sem ctx.filter por frame — compatível com Safari/iOS).
  ctx.save();
  if (biomeBg) {
    drawBiomeCover(ctx, biomeBg, w, h);
    if (engine.greyscaleBlend > 0.05) {
      const grayBg = getBiomeBackgroundGrayscaleDrawable(engine.biome.id);
      if (grayBg && grayBg !== biomeBg) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, engine.greyscaleBlend);
        drawBiomeCover(ctx, grayBg, w, h);
        ctx.restore();
      }
    }
  } else {
    if (
      !engine.skyGradCache ||
      engine.skyGradCache.biomeId !== engine.biome.id ||
      engine.skyGradCache.horizonY !== horizonY
    ) {
      const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
      grad.addColorStop(0, engine.biome.skyTop);
      grad.addColorStop(1, engine.biome.skyBottom);
      engine.skyGradCache = { biomeId: engine.biome.id, horizonY, grad };
    }
    ctx.fillStyle = engine.skyGradCache.grad;
    ctx.fillRect(0, 0, w, horizonY + 4);

    ctx.fillStyle = engine.biome.bankColor;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // CAMADA 2 (somente fallback procedural e fora do modo calmo): detalhes sutis nas margens
    if (!isCalm) {
      renderBiomeBackdrop(engine, ctx, w, h, horizonY);
    }

    if (engine.greyscaleBlend > 0.05) {
      ctx.fillStyle = `rgba(30, 41, 59, ${(engine.greyscaleBlend * 0.38).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  // CAMADA 3: Pista central limpa (integrada sobre o fundo sem cobrir as margens)
  if (
    !engine.waterGradCache ||
    engine.waterGradCache.biomeId !== engine.biome.id ||
    engine.waterGradCache.horizonY !== horizonY ||
    engine.waterGradCache.h !== h
  ) {
    const grad = ctx.createLinearGradient(0, horizonY, 0, h);
    grad.addColorStop(0, engine.biome.waterTop);
    grad.addColorStop(1, engine.biome.waterBottom);
    engine.waterGradCache = { biomeId: engine.biome.id, horizonY, h, grad };
  }
  ctx.save();
  ctx.globalAlpha = biomeBg ? 0.84 : 1;
  ctx.fillStyle = engine.waterGradCache.grad;
  ctx.beginPath();
  ctx.moveTo(engine.projectTrackX(-1, 0), horizonY);
  ctx.lineTo(engine.projectTrackX(1, 0), horizonY);
  ctx.lineTo(engine.projectTrackX(1, 1.05), h);
  ctx.lineTo(engine.projectTrackX(-1, 1.05), h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = engine.biome.bankEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(engine.projectTrackX(-1, 0), horizonY);
  ctx.lineTo(engine.projectTrackX(-1, 1.05), h);
  ctx.moveTo(engine.projectTrackX(1, 0), horizonY);
  ctx.lineTo(engine.projectTrackX(1, 1.05), h);
  ctx.stroke();

  // Linhas de fluxo discretas na pista (estáticas no modo calmo para evitar fadiga visual)
  ctx.strokeStyle = isCalm ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.6;
  const flowShift = isCalm ? 0 : engine.scrollOffset * (1 / 8);
  for (let i = 0; i < 8; i += 1) {
    const z = (i / 8 + flowShift) % 1;
    const y = engine.projectTrackY(z);
    ctx.beginPath();
    ctx.moveTo(engine.projectTrackX(-1, z), y);
    ctx.lineTo(engine.projectTrackX(1, z), y);
    ctx.stroke();
  }
  ctx.restore();

  // CAMADA 4: Elementos Dinâmicos
  // Speed Lines (removidas em baixo estímulo / reduced-motion)
  if (!isCalm && engine.speedLines.length > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.lineWidth = 2;
    for (const sl of engine.speedLines) {
      ctx.globalAlpha = Math.max(0, sl.life / sl.maxLife);
      ctx.beginPath();
      ctx.moveTo(sl.x, sl.y);
      ctx.lineTo(sl.x - (sl.vx > 0 ? sl.len : -sl.len), sl.y - sl.vy * 0.05);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Zonas de Fluxo (sempre em cor viva!)
  for (const zObj of engine.zones) {
    if (zObj.z < 0.04 || zObj.z > 1.05) continue;
    const cx = engine.projectTrackX(zObj.lane, zObj.z);
    const cy = engine.projectTrackY(zObj.z);
    const size = 10 + zObj.z * 38;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = zObj.hit ? 'rgba(52, 211, 153, 0.35)' : engine.biome.zoneGlow;
    ctx.strokeStyle = zObj.hit ? '#34D399' : engine.biome.zoneColor;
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
  const px = engine.projectTrackX(engine.playerX, playerZ);
  const py = engine.projectTrackY(playerZ);

  if ((engine.phase === 'mission' || engine.phase === 'rule_switch') && engine.adaptive.bossActive) {
    const boss = engine.getBossScreenPos();

    if (engine.adaptive.bossLockOn) {
      ctx.save();
      const bKey = `${Math.round(px / 4)}:${Math.round((py - 10) / 4)}:${Math.round(boss.x / 4)}:${Math.round(boss.y / 4)}`;
      if (!engine.beamGradCache || engine.beamGradCache.key !== bKey) {
        const grad = ctx.createLinearGradient(px, py - 10, boss.x, boss.y);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
        grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.85)');
        grad.addColorStop(1, 'rgba(253, 224, 71, 0.78)');
        engine.beamGradCache = { key: bKey, grad };
      }
      const beamGrad = engine.beamGradCache.grad;

      const innerW = isCalm ? 3.5 : 4.5 + Math.sin(engine.animTime * 4) * 1.1;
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

    renderBoss(engine, ctx, boss.x, boss.y, boss.scale);
  }

  // Nave do Jogador
  renderPlayer(engine, ctx, px, py, effSpeed);

  // Estímulo Go/No-Go (sempre em cor viva + dupla codificação!)
  if (engine.activeSpecimen) {
    const spec = engine.activeSpecimen;
    const sx = engine.width / 2 + spec.lane * (engine.width * 0.28) * spec.z;
    const sy = horizonY * 0.86 + Math.pow(spec.z, 1.15) * (engine.height * 0.23);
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
  for (const r of engine.hitRings) {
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
    for (const p of engine.particles) {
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
  if (engine.feedbackBanner) {
    const bannerText = String(engine.feedbackBanner.text || '');
    if (bannerText !== engine.lastAnnouncedBanner) {
      engine.lastAnnouncedBanner = bannerText;
      engine.onBanner(bannerText);
    }
    ctx.save();
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    const lineHeight = 20;
    if (
      !engine.bannerLayoutCache ||
      engine.bannerLayoutCache.text !== bannerText ||
      engine.bannerLayoutCache.width !== w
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
      engine.bannerLayoutCache = { text: bannerText, width: w, lines, boxW, boxH };
    }

    const { lines, boxW, boxH } = engine.bannerLayoutCache;
    const bx = (w - boxW) / 2;
    const hudBottom = engine.cachedHudBottom || 68;
    const by = Math.min(h - boxH - 16, Math.max(78, hudBottom + 10));

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    drawRoundedRect(ctx, bx, by, boxW, boxH, 16);
    ctx.fill();
    ctx.fillStyle = engine.feedbackBanner.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const startY = by + (boxH - (lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, w / 2, startY + idx * lineHeight);
    });
    ctx.restore();
  }
}
