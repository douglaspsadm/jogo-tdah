import { computeDPrime } from './adaptive.js';
import {
  CRAFT_SKINS,
  getStageConfig,
  getUnlockedBiomeIds,
  getUnlockedCraftSkins,
  STAGES_PER_WORLD,
} from './campaign.js';
import { INTEREST_TOPICS } from '../data/curiosities.js';
import { getWorldNumberForStage } from './worldmap.js';

/**
 * Agregação local de progresso, separação Expedição vs. Registro de Sessões,
 * gráfico SVG acessível com 3 séries e validação de backup JSON.
 * 100% offline, sem nuvem (LGPD / ECA Digital).
 */

/**
 * Restrição obrigatória do Guardião Padrão Ouro:
 * Reflexão aberta pós-sessão é permitida APENAS para adultos (18+), voluntária e local.
 */
export function canUsePostSessionReflection(ageId) {
  return ageId === 'adults';
}

/**
 * A. Progresso da Expedição (separado do Registro de Sessões).
 */
export function buildExpeditionProgress(storeData = {}, profileId = null) {
  const currentStage = Math.max(1, Number(storeData.currentStage) || 1);
  const completedStages = Math.max(0, currentStage - 1);
  const worldsExplored = getWorldNumberForStage(currentStage);
  const worldsCompleted = Math.floor(completedStages / STAGES_PER_WORLD);
  const nextCfg = getStageConfig(currentStage, profileId);
  const sessions = Array.isArray(storeData.sessions) ? storeData.sessions : [];

  let guardiansFromSessions = 0;
  for (const s of sessions) {
    guardiansFromSessions += Number(s?.summary?.bossCaptures) || 0;
  }
  const guardiansReached = Math.max(
    guardiansFromSessions,
    Math.max(0, Math.floor(Number(storeData?.totals?.bossCaptures) || 0))
  );

  const unlockedBiomesCount = getUnlockedBiomeIds(currentStage).length;
  const unlockedCraftsCount = getUnlockedCraftSkins(currentStage).length;

  return {
    currentStage,
    completedStages,
    worldsExplored,
    worldsCompleted,
    guardiansReached,
    unlockedBiomesCount,
    unlockedCraftsCount,
    nextDestination: {
      stage: currentStage,
      stageTitle: nextCfg.title,
      worldNumber: nextCfg.worldNumber,
      worldName: nextCfg.worldName,
    },
  };
}

export function aggregateProgress(sessions = [], totals = null) {
  const hasTotals = totals && typeof totals === 'object';
  const totalSessionsFromTotals = hasTotals ? Math.max(0, Math.floor(Number(totals.sessions) || 0)) : 0;
  const totalSecondsFromTotals = hasTotals ? Math.max(0, Math.round(Number(totals.seconds) || 0)) : 0;
  const totalBossFromTotals = hasTotals ? Math.max(0, Math.floor(Number(totals.bossCaptures) || 0)) : 0;

  if (!Array.isArray(sessions) || sessions.length === 0) {
    return {
      totalSessions: totalSessionsFromTotals,
      totalMinutes: totalSecondsFromTotals > 0 ? Math.max(1, Math.round(totalSecondsFromTotals / 60)) : 0,
      avgSelective: null,
      avgImpulse: null,
      avgNavigation: null,
      avgDPrime: null,
      bestPeakRatio: null,
      totalBossCaptures: totalBossFromTotals,
      trendPoints: [],
    };
  }

  let totalSec = 0;
  let sumSelective = 0;
  let selectiveCount = 0;
  let totalHits = 0;
  let totalTargetsShown = 0;
  let sumImpulse = 0;
  let impulseCount = 0;
  let totalCorrectRejections = 0;
  let totalDistractorsShown = 0;
  let sumNav = 0;
  let navCount = 0;
  let totalZonesHit = 0;
  let totalZonesTotal = 0;
  let sumDPrime = 0;
  let dPrimeCount = 0;
  let bestPeak = null;
  let totalBoss = 0;

  for (const s of sessions) {
    totalSec += Number(s.durationSec) || 0;
    const sm = s.summary || {};
    if (typeof sm.targetsShown === 'number' && sm.targetsShown > 0 && typeof sm.hits === 'number') {
      totalHits += Math.max(0, Math.min(sm.targetsShown, sm.hits));
      totalTargetsShown += sm.targetsShown;
    }
    if (typeof sm.selectiveAttention === 'number') {
      sumSelective += sm.selectiveAttention;
      selectiveCount += 1;
    }
    if (
      typeof sm.distractorsShown === 'number' &&
      sm.distractorsShown > 0 &&
      typeof sm.correctRejections === 'number'
    ) {
      totalCorrectRejections += Math.max(0, Math.min(sm.distractorsShown, sm.correctRejections));
      totalDistractorsShown += sm.distractorsShown;
    }
    if (typeof sm.impulseControl === 'number') {
      sumImpulse += sm.impulseControl;
      impulseCount += 1;
    }
    if (typeof sm.zonesTotal === 'number' && sm.zonesTotal > 0 && typeof sm.zonesHit === 'number') {
      totalZonesHit += Math.max(0, Math.min(sm.zonesTotal, sm.zonesHit));
      totalZonesTotal += sm.zonesTotal;
    }
    if (typeof sm.navigationAccuracy === 'number') {
      sumNav += sm.navigationAccuracy;
      navCount += 1;
    }
    if (typeof sm.dPrime === 'number') {
      sumDPrime += sm.dPrime;
      dPrimeCount += 1;
    }
    if (
      typeof sm.peakSpeedRatio === 'number' &&
      Number.isFinite(sm.peakSpeedRatio) &&
      (bestPeak === null || sm.peakSpeedRatio > bestPeak)
    ) {
      bestPeak = sm.peakSpeedRatio;
    }
    totalBoss += Number(sm.bossCaptures) || 0;
  }

  const n = Math.max(sessions.length, totalSessionsFromTotals);
  const resolvedSec = Math.max(totalSec, totalSecondsFromTotals);
  const resolvedBoss = Math.max(totalBoss, totalBossFromTotals);
  // Últimas 10 sessões em ordem cronológica (mais antiga -> mais recente) para o gráfico
  const recent = sessions.slice(0, 10).reverse();
  const trendPoints = recent.map((s, idx) => {
    const sm = s.summary || {};
    return {
      index: idx + 1,
      date: s.date || '',
      selective:
        typeof sm.selectiveAttention === 'number'
          ? Math.max(0, Math.min(100, sm.selectiveAttention))
          : null,
      impulse:
        typeof sm.impulseControl === 'number'
          ? Math.max(0, Math.min(100, sm.impulseControl))
          : null,
      navigation:
        typeof sm.navigationAccuracy === 'number'
          ? Math.max(0, Math.min(100, sm.navigationAccuracy))
          : null,
      dPrime: typeof sm.dPrime === 'number' ? sm.dPrime : null,
    };
  });

  const avgSelective =
    totalTargetsShown > 0
      ? Math.round((totalHits / totalTargetsShown) * 100)
      : selectiveCount > 0
        ? Math.round(sumSelective / selectiveCount)
        : null;
  const avgImpulse =
    totalDistractorsShown > 0
      ? Math.round((totalCorrectRejections / totalDistractorsShown) * 100)
      : impulseCount > 0
        ? Math.round(sumImpulse / impulseCount)
        : null;
  const avgNavigation =
    totalZonesTotal > 0
      ? Math.round((totalZonesHit / totalZonesTotal) * 100)
      : navCount > 0
        ? Math.round(sumNav / navCount)
        : null;

  return {
    totalSessions: n,
    totalMinutes: resolvedSec > 0 ? Math.max(1, Math.round(resolvedSec / 60)) : 0,
    avgSelective,
    avgImpulse,
    avgNavigation,
    avgDPrime: dPrimeCount > 0 ? +(sumDPrime / dPrimeCount).toFixed(2) : null,
    bestPeakRatio: bestPeak !== null ? +bestPeak.toFixed(1) : null,
    totalBossCaptures: resolvedBoss,
    trendPoints,
  };
}

function formatRatioMetric(pct, num, den) {
  if (typeof pct !== 'number' || !Number.isFinite(pct)) {
    return 'Dados insuficientes';
  }
  if (typeof num === 'number' && typeof den === 'number' && den > 0) {
    return `${pct}% (${num}/${den})`;
  }
  return `${pct}%`;
}

function formatDurationLabel(durationSec) {
  const sec = Math.max(0, Math.round(Number(durationSec) || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem >= 15 ? `${mins} min ${rem}s` : `${mins} min`;
}

/**
 * B. Registro de Sessões — formatação pura com contagens n/N, duração, fase,
 * bioma, tempo de reação + variabilidade e d' com contexto educacional.
 */
export function formatSessionHistoryItem(session, options = {}) {
  const sm = session?.summary || {};
  const includeReflection = Boolean(options.includeReflection);

  const selectiveText = formatRatioMetric(sm.selectiveAttention, sm.hits, sm.targetsShown);
  const impulseText = formatRatioMetric(
    sm.impulseControl,
    sm.correctRejections,
    sm.distractorsShown
  );
  const navigationText = formatRatioMetric(sm.navigationAccuracy, sm.zonesHit, sm.zonesTotal);

  let rtText = null;
  if (typeof sm.avgReactionMs === 'number' && Number.isFinite(sm.avgReactionMs)) {
    const varPart =
      typeof sm.rtVariabilityMs === 'number' && Number.isFinite(sm.rtVariabilityMs)
        ? ` (±${sm.rtVariabilityMs} ms)`
        : '';
    rtText = `${sm.avgReactionMs} ms${varPart}`;
  }

  let dPrimeText = null;
  if (typeof sm.dPrime === 'number' && Number.isFinite(sm.dPrime)) {
    dPrimeText = `d' ${sm.dPrime.toFixed(2)} (separação alvo/distrator · uso educacional)`;
  }

  const reflection =
    includeReflection && typeof session?.reflection === 'string' && session.reflection.trim()
      ? session.reflection.trim()
      : null;

  return {
    id: session?.id || '',
    date: session?.date || 'Hoje',
    biome: session?.biome || 'Trilha',
    stageLabel: session?.stage ? `Fase ${session.stage}` : 'Treino livre',
    durationLabel: formatDurationLabel(session?.durationSec),
    completedFully: session?.completedFully !== false,
    selectiveText,
    impulseText,
    navigationText,
    rtText,
    dPrimeText,
    peakText:
      typeof sm.peakSpeedRatio === 'number' && Number.isFinite(sm.peakSpeedRatio)
        ? `${sm.peakSpeedRatio.toFixed(1)}x`
        : null,
    reflection,
  };
}

/**
 * Gera string SVG leve e acessível de evolução com até 3 séries:
 * Atenção Seletiva (azul), Rejeição de Distratores (verde tracejada) e Navegação (violeta pontilhada).
 */
export function buildProgressSvg(trendPoints, options = {}) {
  if (!trendPoints || trendPoints.length < 2) {
    return '<p class="chart-empty">Complete pelo menos 2 missões para ver sua curva de evolução aqui.</p>';
  }

  const showNavigation = options.showNavigation !== false;
  const w = 520;
  const h = 160;
  const padX = 32;
  const padY = 18;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;

  const buildPolylineSegments = (key) => {
    const segments = [];
    let current = [];
    trendPoints.forEach((pt, i) => {
      if (typeof pt[key] === 'number' && Number.isFinite(pt[key])) {
        const clamped = Math.max(0, Math.min(100, pt[key]));
        const x = padX + (usableW * i) / (trendPoints.length - 1);
        const y = padY + usableH * (1 - clamped / 100);
        current.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      } else if (current.length > 0) {
        segments.push(current);
        current = [];
      }
    });
    if (current.length > 0) segments.push(current);
    return segments;
  };

  const renderSeries = (segments, color, dashAttr = '') =>
    segments
      .map((pts) => {
        if (pts.length === 1) {
          const [cx, cy] = pts[0].split(',');
          return `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${color}" />`;
        }
        return `<polyline fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"${dashAttr} points="${pts.join(' ')}" />`;
      })
      .join('');

  const selectiveSegments = buildPolylineSegments('selective');
  const impulseSegments = buildPolylineSegments('impulse');
  const navigationSegments = showNavigation ? buildPolylineSegments('navigation') : [];

  if (
    selectiveSegments.length === 0 &&
    impulseSegments.length === 0 &&
    navigationSegments.length === 0
  ) {
    return '<p class="chart-empty">Dados insuficientes nas sessões registradas para desenhar o gráfico.</p>';
  }

  // Faixa de calibração adaptativa 75%–85% (referência do motor de dificuldade, não meta normativa universal)
  const bandTop = (padY + usableH * (1 - 0.85)).toFixed(1);
  const bandH = (usableH * 0.1).toFixed(1);

  const last = trendPoints[trendPoints.length - 1] || {};
  const lastSummary = [
    typeof last.selective === 'number' ? `Atenção seletiva ${last.selective}%` : null,
    typeof last.impulse === 'number' ? `Rejeição de distratores ${last.impulse}%` : null,
    showNavigation && typeof last.navigation === 'number' ? `Navegação ${last.navigation}%` : null,
  ]
    .filter(Boolean)
    .join(', ');

  const navLegend =
    showNavigation && navigationSegments.length > 0
      ? '<span><i class="dot dot--purple"></i> Navegação (%)</span>'
      : '';

  const safeSummary = escapeXml(lastSummary || 'sem valores numéricos');
  return `
    <svg viewBox="0 0 ${w} ${h}" class="progress-svg" role="img" aria-label="Gráfico histórico de atenção seletiva, rejeição de distratores e navegação. Última sessão: ${safeSummary}.">
      <title>Evolução das últimas sessões (${safeSummary})</title>
      <rect x="${padX}" y="${bandTop}" width="${usableW}" height="${bandH}" fill="rgba(52, 211, 153, 0.12)" />
      <text x="4" y="${(Number(bandTop) + 8).toFixed(1)}" fill="#64748B" font-size="9">85%</text>
      <line x1="${padX}" y1="${padY + usableH}" x2="${padX + usableW}" y2="${padY + usableH}" stroke="#334155" stroke-width="1" />
      ${renderSeries(selectiveSegments, '#38BDF8')}
      ${renderSeries(impulseSegments, '#34D399', ' stroke-dasharray="6 4"')}
      ${renderSeries(navigationSegments, '#A78BFA', ' stroke-dasharray="2 4"')}
    </svg>
    <div class="chart-legend">
      <span><i class="dot dot--blue"></i> Atenção Seletiva (%)</span>
      <span><i class="dot dot--green"></i> Rejeição de Distratores (%)</span>
      ${navLegend}
      <span><i class="dot dot--band"></i> Faixa de calibração adaptativa (75–85%)</span>
    </div>
    <p class="chart-note">
      A faixa 75–85% indica apenas a zona em que o motor ajusta automaticamente o ritmo do jogo — não é uma meta normativa universal. As médias combinam sessões válidas de durações distintas registradas localmente neste aparelho (uso educacional).
    </p>
  `;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const DANGEROUS_JSON_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_MOOD_AFTER = new Set(['calm', 'good', 'tired']);

export function safeJsonParse(rawText) {
  return JSON.parse(rawText, (key, value) => {
    if (DANGEROUS_JSON_KEYS.has(key)) return undefined;
    return value;
  });
}

function sanitizeNullableNumber(val, min = -Infinity, max = Infinity) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.max(min, Math.min(max, val));
}

function sanitizeNullableCount(val, max = 10000) {
  const num = sanitizeNullableNumber(val, 0, max);
  return num === null ? null : Math.floor(num);
}

export function sanitizeSessionRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const sm = raw.summary && typeof raw.summary === 'object' && !Array.isArray(raw.summary) ? raw.summary : {};
  const reflection =
    typeof raw.reflection === 'string' && raw.reflection.trim()
      ? raw.reflection.trim().slice(0, 280)
      : undefined;
  const moodAfter =
    typeof raw.moodAfter === 'string' && VALID_MOOD_AFTER.has(raw.moodAfter)
      ? raw.moodAfter
      : undefined;

  let zonesHit = sanitizeNullableCount(sm.zonesHit);
  const zonesTotal = sanitizeNullableCount(sm.zonesTotal);
  let hits = sanitizeNullableCount(sm.hits);
  let omissions = sanitizeNullableCount(sm.omissions);
  const targetsShown = sanitizeNullableCount(sm.targetsShown);
  let correctRejections = sanitizeNullableCount(sm.correctRejections);
  const distractorsShown = sanitizeNullableCount(sm.distractorsShown);
  let falseAlarms = sanitizeNullableCount(sm.falseAlarms);

  if (targetsShown !== null) {
    if (targetsShown === 0) {
      hits = 0;
      if (omissions !== null) omissions = 0;
    } else {
      if (hits !== null) hits = Math.min(hits, targetsShown);
      if (omissions !== null) {
        const maxOmissions = hits !== null ? targetsShown - hits : targetsShown;
        omissions = Math.min(omissions, maxOmissions);
      }
    }
  }

  if (distractorsShown !== null) {
    if (distractorsShown === 0) {
      correctRejections = 0;
      falseAlarms = 0;
    } else {
      if (correctRejections !== null) {
        correctRejections = Math.min(correctRejections, distractorsShown);
      }
      if (falseAlarms !== null) {
        const maxFalseAlarms =
          correctRejections !== null ? distractorsShown - correctRejections : distractorsShown;
        falseAlarms = Math.min(falseAlarms, maxFalseAlarms);
      }
    }
  }

  if (zonesTotal !== null) {
    if (zonesTotal === 0) {
      zonesHit = 0;
    } else if (zonesHit !== null) {
      zonesHit = Math.min(zonesHit, zonesTotal);
    }
  }

  // M-01: recalcular percentuais e d' estritamente pelos contadores saneados (sem reaproveitar valores adulterados)
  const selectiveAttention =
    targetsShown !== null && targetsShown > 0 && hits !== null
      ? Math.round((hits / targetsShown) * 100)
      : null;
  const impulseControl =
    distractorsShown !== null && distractorsShown > 0 && correctRejections !== null
      ? Math.round((correctRejections / distractorsShown) * 100)
      : null;
  const navigationAccuracy =
    zonesTotal !== null && zonesTotal > 0 && zonesHit !== null
      ? Math.round((zonesHit / zonesTotal) * 100)
      : null;
  const dPrime =
    hits !== null &&
    targetsShown !== null &&
    falseAlarms !== null &&
    distractorsShown !== null
      ? computeDPrime(hits, targetsShown, falseAlarms, distractorsShown)
      : null;

  return {
    id: typeof raw.id === 'string' ? raw.id.slice(0, 64) : undefined,
    date: typeof raw.date === 'string' ? raw.date.slice(0, 32) : '',
    biome: typeof raw.biome === 'string' ? raw.biome.slice(0, 60) : 'Trilha',
    stage:
      typeof raw.stage === 'number' && Number.isFinite(raw.stage)
        ? Math.max(1, Math.min(999, Math.floor(raw.stage)))
        : undefined,
    durationSec:
      typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec)
        ? Math.max(0, Math.round(raw.durationSec))
        : 0,
    completedFully: typeof raw.completedFully === 'boolean' ? raw.completedFully : true,
    ...(reflection ? { reflection } : {}),
    ...(moodAfter ? { moodAfter } : {}),
    summary: {
      navigationAccuracy,
      selectiveAttention,
      impulseControl,
      avgReactionMs: sanitizeNullableNumber(sm.avgReactionMs, 0, 10000),
      rtVariabilityMs: sanitizeNullableNumber(sm.rtVariabilityMs, 0, 10000),
      dPrime,
      peakSpeedRatio: sanitizeNullableNumber(sm.peakSpeedRatio, 0.5, 5),
      bossCaptures:
        typeof sm.bossCaptures === 'number' && Number.isFinite(sm.bossCaptures)
          ? Math.max(0, Math.floor(sm.bossCaptures))
          : 0,
      zonesHit,
      zonesTotal,
      hits,
      ...(omissions !== null ? { omissions } : {}),
      targetsShown,
      correctRejections,
      distractorsShown,
      falseAlarms,
    },
  };
}

export const VALID_AGE_IDS = new Set(['kids', 'teens', 'teens_plus', 'adults']);
const VALID_BIOME_IDS = new Set(['river', 'clouds', 'forest', 'nebula']);
const VALID_PILOT_IDS = new Set(['raposa', 'golfinho', 'coruja', 'none']);
const VALID_DURATIONS = new Set([60, 180, 240, 300]);
const VALID_CRAFT_IDS = new Set(CRAFT_SKINS.map((c) => c.id));
export const VALID_INTEREST_IDS = new Set(INTEREST_TOPICS.map((t) => t.id));
const ISO_DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const MAX_DAILY_SECONDS_PER_DAY = 86400;
export const MAX_DAILY_SECONDS_DAYS = 366;

export function isValidIsoDateKey(key) {
  if (typeof key !== 'string' || !ISO_DATE_KEY_RE.test(key)) return false;
  const [year, month, day] = key.split('-').map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * D-01: Retém exclusivamente os 366 dias de calendário válidos mais recentes,
 * com teto diário explícito de 86.400s (24h).
 */
export function sanitizeDailySeconds(raw, maxEntries = MAX_DAILY_SECONDS_DAYS) {
  const safeDailyMap = Object.create(null);
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const validEntries = [];
    for (const [k, v] of Object.entries(raw)) {
      if (
        isValidIsoDateKey(k) &&
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v >= 0
      ) {
        validEntries.push([k, Math.min(MAX_DAILY_SECONDS_PER_DAY, Math.round(v))]);
      }
    }
    validEntries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    const limit = Math.max(1, Math.floor(Number(maxEntries) || MAX_DAILY_SECONDS_DAYS));
    const recent = validEntries.slice(-limit);
    for (const [k, sec] of recent) {
      safeDailyMap[k] = sec;
    }
  }
  return { ...safeDailyMap };
}

export function sanitizePreferences(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  if (typeof raw.lowStim === 'boolean') out.lowStim = raw.lowStim;
  if (typeof raw.muted === 'boolean') out.muted = raw.muted;
  if (typeof raw.ambientSound === 'boolean') out.ambientSound = raw.ambientSound;
  if (typeof raw.sfxEnabled === 'boolean') out.sfxEnabled = raw.sfxEnabled;
  if (typeof raw.hapticsEnabled === 'boolean') out.hapticsEnabled = raw.hapticsEnabled;
  if (typeof raw.tiltEnabled === 'boolean') out.tiltEnabled = raw.tiltEnabled;
  if (typeof raw.biomeIndex === 'number' && Number.isFinite(raw.biomeIndex)) {
    out.biomeIndex = Math.max(0, Math.min(3, Math.floor(raw.biomeIndex)));
  }
  if (raw.selectedBiomeId === null) {
    out.selectedBiomeId = null;
  } else if (typeof raw.selectedBiomeId === 'string' && VALID_BIOME_IDS.has(raw.selectedBiomeId)) {
    out.selectedBiomeId = raw.selectedBiomeId;
  }
  if (typeof raw.craftSkinId === 'string' && VALID_CRAFT_IDS.has(raw.craftSkinId)) {
    out.craftSkinId = raw.craftSkinId;
  }
  if (typeof raw.pilotId === 'string' && VALID_PILOT_IDS.has(raw.pilotId)) {
    out.pilotId = raw.pilotId;
  }
  if (typeof raw.durationSec === 'number' && VALID_DURATIONS.has(raw.durationSec)) {
    out.durationSec = raw.durationSec;
  }
  if (typeof raw.dailyLimitMin === 'number' && Number.isFinite(raw.dailyLimitMin)) {
    out.dailyLimitMin = Math.max(5, Math.min(60, Math.round(raw.dailyLimitMin)));
  }
  if (typeof raw.adaptiveBaselineScale === 'number' && Number.isFinite(raw.adaptiveBaselineScale)) {
    out.adaptiveBaselineScale = Math.max(1.0, Math.min(1.12, +raw.adaptiveBaselineScale.toFixed(3)));
  }
  return out;
}

export function sanitizeMemoryHistory(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const date = typeof item.date === 'string' && isValidIsoDateKey(item.date) ? item.date : '';
    const level =
      typeof item.level === 'number' && Number.isFinite(item.level)
        ? Math.max(2, Math.min(12, Math.floor(item.level)))
        : 3;
    const roundsCompleted =
      typeof item.roundsCompleted === 'number' && Number.isFinite(item.roundsCompleted)
        ? Math.max(1, Math.min(99, Math.floor(item.roundsCompleted)))
        : 1;
    out.push({
      id: typeof item.id === 'string' ? item.id.slice(0, 64) : `mem_${out.length}`,
      date,
      level,
      roundsCompleted,
    });
  }
  return out;
}

export function sanitizeStringArray(raw, maxItems = 50, maxLen = 64, allowedSet = null) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, maxLen);
    if (clean && !seen.has(clean) && (!allowedSet || allowedSet.has(clean))) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

/**
 * Valida e sanitiza um objeto importado de backup JSON local.
 */
export function parseBackupJson(rawText) {
  const parsed = safeJsonParse(rawText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Arquivo de backup inválido.');
  }
  const safeDaily = sanitizeDailySeconds(parsed.dailySeconds);
  const sessions = Array.isArray(parsed.sessions)
    ? parsed.sessions.slice(0, 40).map(sanitizeSessionRecord).filter(Boolean)
    : [];

  const rawAge = typeof parsed.ageId === 'string' ? parsed.ageId : parsed.selectedAge;
  const ageId = typeof rawAge === 'string' && VALID_AGE_IDS.has(rawAge) ? rawAge : null;
  const currentStage =
    typeof parsed.currentStage === 'number' && Number.isFinite(parsed.currentStage)
      ? Math.max(1, Math.min(999, Math.floor(parsed.currentStage)))
      : null;

  let sessionSeconds = 0;
  let sessionBossCaptures = 0;
  for (const s of sessions) {
    sessionSeconds += Math.max(0, Math.round(Number(s?.durationSec) || 0));
    sessionBossCaptures += Math.max(0, Math.floor(Number(s?.summary?.bossCaptures) || 0));
  }

  let totals = null;
  if (parsed.totals && typeof parsed.totals === 'object' && !Array.isArray(parsed.totals)) {
    totals = {
      sessions: Math.max(sessions.length, Math.max(0, Math.floor(Number(parsed.totals.sessions) || 0))),
      seconds: Math.max(sessionSeconds, Math.max(0, Math.round(Number(parsed.totals.seconds) || 0))),
      bossCaptures: Math.max(
        sessionBossCaptures,
        Math.max(0, Math.floor(Number(parsed.totals.bossCaptures) || 0))
      ),
    };
  }

  const selectedAge =
    typeof parsed.selectedAge === 'string' && VALID_AGE_IDS.has(parsed.selectedAge)
      ? parsed.selectedAge
      : ageId;

  return {
    ageId,
    ageConfirmed: typeof parsed.ageConfirmed === 'boolean' ? parsed.ageConfirmed : undefined,
    selectedAge,
    currentStage,
    badges: sanitizeStringArray(parsed.badges, 80, 64),
    interests: sanitizeStringArray(parsed.interests, 20, 32, VALID_INTEREST_IDS),
    seenCuriosities: sanitizeStringArray(parsed.seenCuriosities, 200, 64),
    memoryHistory: sanitizeMemoryHistory(parsed.memoryHistory),
    preferences: sanitizePreferences(parsed.preferences),
    totals,
    dailySeconds: safeDaily,
    sessions,
  };
}
