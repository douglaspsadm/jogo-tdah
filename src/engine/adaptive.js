/**
 * Motor adaptativo closed-loop (Escada Psicofísica 75%–85%, Mishra & Gazzaley 2014)
 * + BKT com deslize impulsivo P(S) e esquecimento P(F)
 * + Sensibilidade discriminativa d' (d-prime, Teoria de Detecção de Sinal, Stamatis et al. 2024).
 *
 * Módulo puro (sem DOM), 100% testável via node --test.
 */

/**
 * Aproximação racional de Acklam para a função inversa da normal padrão (probit / z-score).
 * Precisão melhor que 1e-6 no intervalo (0, 1).
 */
export function inverseNormalCdf(p) {
  const clamped = Math.max(1e-6, Math.min(1 - 1e-6, p));
  const a = [
    -3.969683028665376e1,
    2.209460984245205e2,
    -2.759285104469687e2,
    1.38357751867269e2,
    -3.066479806614716e1,
    2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1,
    1.615858368580409e2,
    -1.556989798598866e2,
    6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3,
    -3.223964580411365e-1,
    -2.400758277161838,
    -2.549732539343734,
    4.374664141464968,
    2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3,
    3.224671290700398e-1,
    2.445134137142996,
    3.754408661907416,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  if (clamped < pLow) {
    const q = Math.sqrt(-2 * Math.log(clamped));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (clamped <= pHigh) {
    const q = clamped - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - clamped));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/**
 * Calcula d' (d-prime) com correção log-linear de Hautus (+0.5 / +1) para evitar valores infinitos.
 */
export function computeDPrime(hits, targetsShown, falseAlarms, distractorsShown) {
  if (targetsShown === 0 && distractorsShown === 0) return null;
  const hitRate = (hits + 0.5) / (targetsShown + 1);
  const faRate = (falseAlarms + 0.5) / (distractorsShown + 1);
  const dPrime = inverseNormalCdf(hitRate) - inverseNormalCdf(faRate);
  return Math.round(dPrime * 100) / 100;
}

export function createAdaptiveState(profile) {
  return {
    profileId: profile.id,
    speed: profile.initialSpeed,
    minSpeed: profile.minSpeed,
    maxSpeed: profile.maxSpeed,
    spawnIntervalMs: profile.spawnIntervalMs,
    // Faixa alvo da escada psicofísica (Mishra & Gazzaley, 2014)
    targetAccuracyLow: 0.75,
    targetAccuracyHigh: 0.85,
    // BKT simplificado para domínio de atenção seletiva
    mastery: 0.45,
    pSlip: 0.14,     // probabilidade de erro por clique impulsivo mesmo dominando
    pGuess: 0.18,    // probabilidade de acerto ao acaso
    pLearn: 0.12,    // taxa de aprendizagem por tentativa
    pForget: 0.03,   // taxa de esquecimento/oscilação atencional
    // Janela recente de estímulos Go/No-Go
    recentEvents: [],
    consecutiveImpulsive: 0,
    // Modo Foco (dessaturação automática do cenário para destacar alvo)
    focusShiftActive: false,
    focusShiftTimerMs: 0,
    // Métricas acumuladas da sessão
    metrics: {
      zonesTotal: 0,
      zonesHit: 0,
      targetsShown: 0,
      hits: 0,
      omissions: 0,
      distractorsShown: 0,
      correctRejections: 0,
      falseAlarms: 0,
      reactionTimesMs: [],
    },
  };
}

/**
 * Atualiza a probabilidade de domínio via Bayesian Knowledge Tracing com P(F).
 */
export function updateBktMastery(state, isCorrect) {
  const L = state.mastery;
  const s = state.pSlip;
  const g = state.pGuess;

  let posterior;
  if (isCorrect) {
    const num = L * (1 - s);
    const den = num + (1 - L) * g;
    posterior = den > 0 ? num / den : L;
  } else {
    const num = L * s;
    const den = num + (1 - L) * (1 - g);
    posterior = den > 0 ? num / den : L;
  }

  const next = posterior * (1 - state.pForget) + (1 - posterior) * state.pLearn;
  state.mastery = Math.max(0.05, Math.min(0.98, next));
  return state.mastery;
}

/**
 * Registra passagem por uma Zona de Fluxo (tarefa visuomotora / rede de alerta).
 */
export function recordZoneEvent(state, hit) {
  state.metrics.zonesTotal += 1;
  if (hit) state.metrics.zonesHit += 1;
}

/**
 * Registra resposta a um estímulo Go/No-Go (amplificação vs. supressão)
 * e recalibra a escada psicofísica para manter sucesso entre 75% e 85%.
 * @param {object} state
 * @param {'hit'|'omission'|'false_alarm'|'correct_rejection'} outcome
 * @param {number|null} reactionTimeMs
 */
export function recordStimulusOutcome(state, outcome, reactionTimeMs = null) {
  const isCorrect = outcome === 'hit' || outcome === 'correct_rejection';

  if (outcome === 'hit') {
    state.metrics.targetsShown += 1;
    state.metrics.hits += 1;
    state.consecutiveImpulsive = 0;
    if (typeof reactionTimeMs === 'number' && reactionTimeMs > 0) {
      state.metrics.reactionTimesMs.push(reactionTimeMs);
    }
  } else if (outcome === 'omission') {
    state.metrics.targetsShown += 1;
    state.metrics.omissions += 1;
    state.consecutiveImpulsive = 0;
  } else if (outcome === 'false_alarm') {
    state.metrics.distractorsShown += 1;
    state.metrics.falseAlarms += 1;
    state.consecutiveImpulsive += 1;
  } else if (outcome === 'correct_rejection') {
    state.metrics.distractorsShown += 1;
    state.metrics.correctRejections += 1;
    state.consecutiveImpulsive = 0;
  }

  updateBktMastery(state, isCorrect);

  state.recentEvents.push({ outcome, isCorrect });
  if (state.recentEvents.length > 8) {
    state.recentEvents.shift();
  }

  // Escada psicofísica calibrada em 75%–85% (Mishra & Gazzaley, 2014)
  if (state.recentEvents.length >= 4) {
    const recentAccuracy =
      state.recentEvents.filter((e) => e.isCorrect).length / state.recentEvents.length;

    if (recentAccuracy > state.targetAccuracyHigh) {
      // Acima de 85%: eleva desafio suavemente
      state.speed = Math.min(state.maxSpeed, +(state.speed + 0.035).toFixed(3));
      state.spawnIntervalMs = Math.max(1150, Math.round(state.spawnIntervalMs * 0.96));
    } else if (recentAccuracy < state.targetAccuracyLow) {
      // Abaixo de 75%: reduz carga e reforça saliência visual (greyscale shift)
      state.speed = Math.max(state.minSpeed, +(state.speed - 0.04).toFixed(3));
      state.spawnIntervalMs = Math.min(3000, Math.round(state.spawnIntervalMs * 1.07));
      state.focusShiftActive = true;
      state.focusShiftTimerMs = 6000;
    }
    // Entre 75% e 85%: mantém estável na zona ótima de neuroplasticidade
  }

  // Se houver 2 cliques impulsivos seguidos, ativa apoio de foco sem punição
  if (state.consecutiveImpulsive >= 2) {
    state.focusShiftActive = true;
    state.focusShiftTimerMs = 6500;
    state.speed = Math.max(state.minSpeed, +(state.speed - 0.03).toFixed(3));
  }

  return state;
}

/**
 * Avança o temporizador do modo de saliência visual (greyscale shift).
 */
export function tickAdaptiveTimers(state, dtMs) {
  if (state.focusShiftTimerMs > 0) {
    state.focusShiftTimerMs = Math.max(0, state.focusShiftTimerMs - dtMs);
    if (state.focusShiftTimerMs === 0) {
      state.focusShiftActive = false;
    }
  }
}

/**
 * Gera o resumo transparente e neuroafirmativo da sessão, incluindo d' (d-prime).
 */
export function summarizeSession(state) {
  const m = state.metrics;
  const navPct = m.zonesTotal > 0 ? Math.round((m.zonesHit / m.zonesTotal) * 100) : 100;
  const targetPct = m.targetsShown > 0 ? Math.round((m.hits / m.targetsShown) * 100) : 100;
  const impulsePct =
    m.distractorsShown > 0
      ? Math.round((m.correctRejections / m.distractorsShown) * 100)
      : 100;

  const rts = m.reactionTimesMs;
  const avgRtMs =
    rts.length > 0 ? Math.round(rts.reduce((sum, v) => sum + v, 0) / rts.length) : null;

  let rtSdMs = null;
  if (rts.length >= 2 && avgRtMs !== null) {
    const variance =
      rts.reduce((sum, v) => sum + (v - avgRtMs) ** 2, 0) / rts.length;
    rtSdMs = Math.round(Math.sqrt(variance));
  }

  const dPrime = computeDPrime(m.hits, m.targetsShown, m.falseAlarms, m.distractorsShown);

  return {
    navigationAccuracy: navPct,
    selectiveAttention: targetPct,
    impulseControl: impulsePct,
    dPrime,
    avgReactionMs: avgRtMs,
    rtVariabilityMs: rtSdMs,
    masteryPct: Math.round(state.mastery * 100),
    zonesHit: m.zonesHit,
    zonesTotal: m.zonesTotal,
    hits: m.hits,
    targetsShown: m.targetsShown,
    falseAlarms: m.falseAlarms,
  };
}
