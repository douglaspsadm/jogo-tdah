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

  const toCoords = (key) =>
    trendPoints
      .map((pt, i) => {
        const x = padX + (usableW * i) / (trendPoints.length - 1);
        const y = padY + usableH * (1 - pt[key] / 100);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const selectiveLine = toCoords('selective');
  const impulseLine = toCoords('impulse');

  // Faixa ótima 75%–85% (Mishra & Gazzaley)
  const bandTop = (padY + usableH * (1 - 0.85)).toFixed(1);
  const bandH = (usableH * 0.1).toFixed(1);

  return `
    <svg viewBox="0 0 ${w} ${h}" class="progress-svg" role="img" aria-label="Gráfico de evolução de atenção seletiva e controle de impulso">
      <rect x="${padX}" y="${bandTop}" width="${usableW}" height="${bandH}" fill="rgba(52, 211, 153, 0.12)" />
      <line x1="${padX}" y1="${padY + usableH}" x2="${padX + usableW}" y2="${padY + usableH}" stroke="#334155" stroke-width="1" />
      <polyline fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${selectiveLine}" />
      <polyline fill="none" stroke="#34D399" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 4" points="${impulseLine}" />
    </svg>
    <div class="chart-legend">
      <span><i class="dot dot--blue"></i> Atenção Seletiva (%)</span>
      <span><i class="dot dot--green"></i> Controle do Impulso (%)</span>
      <span><i class="dot dot--band"></i> Faixa alvo 75–85%</span>
    </div>
  `;
}

/**
 * Valida e sanitiza um objeto importado de backup JSON local.
 */
export function parseBackupJson(rawText) {
  const parsed = JSON.parse(rawText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Arquivo de backup inválido.');
  }
  return {
    selectedAge: typeof parsed.selectedAge === 'string' ? parsed.selectedAge : null,
    preferences: parsed.preferences && typeof parsed.preferences === 'object' ? parsed.preferences : {},
    dailySeconds: parsed.dailySeconds && typeof parsed.dailySeconds === 'object' ? parsed.dailySeconds : {},
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, 40) : [],
  };
}
