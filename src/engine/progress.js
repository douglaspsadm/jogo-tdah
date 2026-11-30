/**
 * Agregação local de progresso, pontos para gráfico SVG e validação de backup JSON.
 * 100% offline, sem nuvem (LGPD / ECA Digital).
 */

export function aggregateProgress(sessions = []) {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return {
      totalSessions: 0,
      totalMinutes: 0,
      avgSelective: null,
      avgImpulse: null,
      avgNavigation: null,
      avgDPrime: null,
      bestPeakRatio: null,
      totalBossCaptures: 0,
      trendPoints: [],
    };
  }

  let totalSec = 0;
  let sumSelective = 0;
  let selectiveCount = 0;
  let sumImpulse = 0;
  let impulseCount = 0;
  let sumNav = 0;
  let navCount = 0;
  let sumDPrime = 0;
  let dPrimeCount = 0;
  let bestPeak = 1.0;
  let totalBoss = 0;

  for (const s of sessions) {
    totalSec += Number(s.durationSec) || 0;
    const sm = s.summary || {};
    if (typeof sm.selectiveAttention === 'number') {
      sumSelective += sm.selectiveAttention;
      selectiveCount += 1;
    }
    if (typeof sm.impulseControl === 'number') {
      sumImpulse += sm.impulseControl;
      impulseCount += 1;
    }
    if (typeof sm.navigationAccuracy === 'number') {
      sumNav += sm.navigationAccuracy;
      navCount += 1;
    }
    if (typeof sm.dPrime === 'number') {
      sumDPrime += sm.dPrime;
      dPrimeCount += 1;
    }
    if (typeof sm.peakSpeedRatio === 'number' && sm.peakSpeedRatio > bestPeak) {
      bestPeak = sm.peakSpeedRatio;
    }
    totalBoss += Number(sm.bossCaptures) || 0;
  }

  const n = sessions.length;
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
      dPrime: typeof sm.dPrime === 'number' ? sm.dPrime : null,
    };
  });

  return {
    totalSessions: n,
    totalMinutes: Math.max(1, Math.round(totalSec / 60)),
    avgSelective: selectiveCount > 0 ? Math.round(sumSelective / selectiveCount) : null,
    avgImpulse: impulseCount > 0 ? Math.round(sumImpulse / impulseCount) : null,
    avgNavigation: navCount > 0 ? Math.round(sumNav / navCount) : null,
    avgDPrime: dPrimeCount > 0 ? +(sumDPrime / dPrimeCount).toFixed(2) : null,
    bestPeakRatio: +bestPeak.toFixed(1),
    totalBossCaptures: totalBoss,
    trendPoints,
  };
}

/**
 * Gera string SVG leve de evolução (Atenção Seletiva em ciano + Controle do Impulso em verde).
 */
export function buildProgressSvg(trendPoints) {
  if (!trendPoints || trendPoints.length < 2) {
    return '<p class="chart-empty">Complete pelo menos 2 missões para ver sua curva de evolução aqui.</p>';
  }

  const w = 520;
  const h = 150;
  const padX = 28;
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

  if (selectiveSegments.length === 0 && impulseSegments.length === 0) {
    return '<p class="chart-empty">Dados insuficientes nas sessões registradas para desenhar o gráfico.</p>';
  }

  // Faixa ótima 75%–85% (referência de calibração do motor adaptativo — Mishra & Gazzaley)
  const bandTop = (padY + usableH * (1 - 0.85)).toFixed(1);
  const bandH = (usableH * 0.1).toFixed(1);

  return `
    <svg viewBox="0 0 ${w} ${h}" class="progress-svg" role="img" aria-label="Gráfico de evolução de atenção seletiva e controle de impulso">
      <rect x="${padX}" y="${bandTop}" width="${usableW}" height="${bandH}" fill="rgba(52, 211, 153, 0.12)" />
      <line x1="${padX}" y1="${padY + usableH}" x2="${padX + usableW}" y2="${padY + usableH}" stroke="#334155" stroke-width="1" />
      ${renderSeries(selectiveSegments, '#38BDF8')}
      ${renderSeries(impulseSegments, '#34D399', ' stroke-dasharray="6 4"')}
    </svg>
    <div class="chart-legend">
      <span><i class="dot dot--blue"></i> Atenção Seletiva (%)</span>
      <span><i class="dot dot--green"></i> Controle do Impulso (%)</span>
      <span><i class="dot dot--band"></i> Faixa alvo 75–85%</span>
    </div>
  `;
}

function sanitizeNullableNumber(val, min = -Infinity, max = Infinity) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.max(min, Math.min(max, val));
}

function sanitizeSessionRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const sm = raw.summary && typeof raw.summary === 'object' ? raw.summary : {};
  return {
    id: typeof raw.id === 'string' ? raw.id.slice(0, 64) : undefined,
    date: typeof raw.date === 'string' ? raw.date.slice(0, 32) : '',
    biome: typeof raw.biome === 'string' ? raw.biome.slice(0, 60) : 'Trilha',
    stage: typeof raw.stage === 'number' && Number.isFinite(raw.stage) ? Math.max(1, Math.floor(raw.stage)) : undefined,
    durationSec:
      typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec)
        ? Math.max(0, Math.round(raw.durationSec))
        : 0,
    completedFully: typeof raw.completedFully === 'boolean' ? raw.completedFully : true,
    summary: {
      navigationAccuracy: sanitizeNullableNumber(sm.navigationAccuracy, 0, 100),
      selectiveAttention: sanitizeNullableNumber(sm.selectiveAttention, 0, 100),
      impulseControl: sanitizeNullableNumber(sm.impulseControl, 0, 100),
      avgReactionMs: sanitizeNullableNumber(sm.avgReactionMs, 0, 10000),
      rtVariabilityMs: sanitizeNullableNumber(sm.rtVariabilityMs, 0, 10000),
      dPrime: sanitizeNullableNumber(sm.dPrime, -5, 5),
      peakSpeedRatio: sanitizeNullableNumber(sm.peakSpeedRatio, 0.5, 5),
      bossCaptures:
        typeof sm.bossCaptures === 'number' && Number.isFinite(sm.bossCaptures)
          ? Math.max(0, Math.floor(sm.bossCaptures))
          : 0,
      zonesHit: sanitizeNullableNumber(sm.zonesHit, 0, 10000),
      zonesTotal: sanitizeNullableNumber(sm.zonesTotal, 0, 10000),
      hits: sanitizeNullableNumber(sm.hits, 0, 10000),
      targetsShown: sanitizeNullableNumber(sm.targetsShown, 0, 10000),
      correctRejections: sanitizeNullableNumber(sm.correctRejections, 0, 10000),
      distractorsShown: sanitizeNullableNumber(sm.distractorsShown, 0, 10000),
      falseAlarms: sanitizeNullableNumber(sm.falseAlarms, 0, 10000),
    },
  };
}

/**
 * Valida e sanitiza um objeto importado de backup JSON local.
 */
export function parseBackupJson(rawText) {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo de backup inválido.');
  }
  const safeDaily = {};
  if (parsed.dailySeconds && typeof parsed.dailySeconds === 'object') {
    for (const [k, v] of Object.entries(parsed.dailySeconds)) {
      if (typeof k === 'string' && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        safeDaily[k.slice(0, 20)] = Math.round(v);
      }
    }
  }
  const sessions = Array.isArray(parsed.sessions)
    ? parsed.sessions.slice(0, 40).map(sanitizeSessionRecord).filter(Boolean)
    : [];
  return {
    selectedAge: typeof parsed.selectedAge === 'string' ? parsed.selectedAge.slice(0, 24) : null,
    preferences: parsed.preferences && typeof parsed.preferences === 'object' ? { ...parsed.preferences } : {},
    dailySeconds: safeDaily,
    sessions,
  };
}
