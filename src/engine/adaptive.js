/**
 * Motor adaptativo closed-loop (Escada Psicofísica 75%–85%, Mishra & Gazzaley 2014)
 * + Progressão tangível por estágios + Perseguição ao Guardião ("Boss Lock-On" em alta velocidade)
 * + BKT com deslize impulsivo P(S) e esquecimento P(F)
 * + Sensibilidade discriminativa d' (d-prime, Teoria de Detecção de Sinal, Stamatis et al. 2024).
 *
 * Módulo puro (sem DOM), 100% testável via node --test.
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

export const MIN_DPRIME_TRIALS_PER_TYPE = 4;

export function computeDPrime(hits, targetsShown, falseAlarms, distractorsShown) {
  if (
    typeof hits !== 'number' ||
    typeof targetsShown !== 'number' ||
    typeof falseAlarms !== 'number' ||
    typeof distractorsShown !== 'number' ||
    !Number.isFinite(hits) ||
    !Number.isFinite(targetsShown) ||
    !Number.isFinite(falseAlarms) ||
    !Number.isFinite(distractorsShown) ||
    hits < 0 ||
    targetsShown < 0 ||
    falseAlarms < 0 ||
    distractorsShown < 0
  ) {
    return null;
  }
  if (
    targetsShown < MIN_DPRIME_TRIALS_PER_TYPE ||
    distractorsShown < MIN_DPRIME_TRIALS_PER_TYPE
  ) {
    return null;
  }
  const safeHits = Math.max(0, Math.min(targetsShown, hits));
  const safeFa = Math.max(0, Math.min(distractorsShown, falseAlarms));
  const hitRate = (safeHits + 0.5) / (targetsShown + 1);
  const faRate = (safeFa + 0.5) / (distractorsShown + 1);
  const dPrime = inverseNormalCdf(hitRate) - inverseNormalCdf(faRate);
  return Number.isFinite(dPrime) ? Math.round(dPrime * 100) / 100 : null;
}

export function createAdaptiveState(profile, options = {}) {
  const minSpeed =
    typeof profile.minSpeed === 'number' && Number.isFinite(profile.minSpeed) && profile.minSpeed > 0
      ? profile.minSpeed
      : 0.3;
  const maxSpeed =
    typeof profile.maxSpeed === 'number' && Number.isFinite(profile.maxSpeed) && profile.maxSpeed >= minSpeed
      ? profile.maxSpeed
      : Math.max(minSpeed, 1.0);
  const rawInitial =
    typeof profile.initialSpeed === 'number' && Number.isFinite(profile.initialSpeed)
      ? profile.initialSpeed
      : minSpeed;
  const initialSpeed = Math.max(minSpeed, Math.min(maxSpeed, rawInitial));
  const rawRef =
    typeof options.referenceInitialSpeed === 'number'
      ? options.referenceInitialSpeed
      : profile.referenceInitialSpeed;
  const referenceInitialSpeed =
    typeof rawRef === 'number' && Number.isFinite(rawRef) && rawRef > 0
      ? rawRef
      : initialSpeed;

  return {
    profileId: profile.id,
    initialSpeed,
    referenceInitialSpeed,
    speed: initialSpeed,
    minSpeed,
    maxSpeed,
    turboBonus: profile.turboBonus || 0.32,
    spawnIntervalMs: profile.spawnIntervalMs,
    minSpawnIntervalMs: profile.minSpawnIntervalMs || 800,
    maxSpawnIntervalMs: Math.round(profile.spawnIntervalMs * 1.25),
    // Escada psicofísica 75%–85% (Mishra & Gazzaley, 2014)
    targetAccuracyLow: 0.75,
    targetAccuracyHigh: 0.85,
    // BKT
    mastery: 0.45,
    pSlip: 0.14,
    pGuess: 0.18,
    pLearn: 0.12,
    pForget: 0.03,
    recentEvents: [],
    eventsSinceStaircaseAdjust: 0,
    consecutiveImpulsive: 0,
    zoneStreak: 0,
    // Progressão de Perseguição ao Guardião ("Boss") — entra nos ~50% finais da missão
    bossActive: false,
    bossProximity: 0.12, // 0 = longe no horizonte, 1 = colado na nave
    bossLockOn: false,   // histerese: entra em >= 0.72, sai em < 0.62
    bossCharge: 0,       // 0 -> 1: carrega durante lock-on; ao completar, captura o Guardião!
    bossCaptures: 0,
    // Suporte visual (dessaturação do cenário)
    focusShiftActive: false,
    focusShiftTimerMs: 0,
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
      peakSpeed: initialSpeed,
    },
  };
}

/**
 * Ativa a aparição do Guardião na segunda metade da missão (após calibração inicial).
 */
export function activateBossChase(state) {
  if (!state.bossActive) {
    state.bossActive = true;
    state.bossProximity = 0.14;
    state.bossLockOn = false;
    state.bossCharge = 0;
  }
}

/**
 * Velocidade efetiva atual (base controlada pela escada + rampa contínua de aproximação ao Guardião).
 * Função pura: não muta state.metrics.peakSpeed.
 */
export function getEffectiveSpeed(state) {
  if (!state.bossActive) {
    return +state.speed.toFixed(3);
  }
  const chaseFactor = Math.max(0, Math.min(1, (state.bossProximity - 0.42) / 0.30));
  const eff = state.speed + state.turboBonus * chaseFactor;
  return +eff.toFixed(3);
}

/**
 * Registra explicitamente o pico de velocidade efetiva no estado da sessão.
 */
export function recordEffectiveSpeedPeak(state) {
  const eff = getEffectiveSpeed(state);
  if (eff > state.metrics.peakSpeed) {
    state.metrics.peakSpeed = eff;
  }
  return state.metrics.peakSpeed;
}

/**
 * Estágio de ritmo legível para o jogador (1.0x até ~2.6x+).
 */
export function getPaceInfo(state) {
  const eff = getEffectiveSpeed(state);
  const refSpeed =
    typeof state.referenceInitialSpeed === 'number' &&
    Number.isFinite(state.referenceInitialSpeed) &&
    state.referenceInitialSpeed > 0
      ? state.referenceInitialSpeed
      : state.initialSpeed;
  const ratio =
    typeof refSpeed === 'number' && Number.isFinite(refSpeed) && refSpeed > 0
      ? +(eff / refSpeed).toFixed(1)
      : 1.0;
  let stageLabel = 'Ritmo 1';
  if (state.bossLockOn) stageLabel = 'TURBO · Guardião';
  else if (ratio >= 1.9) stageLabel = 'Ritmo 3 · Intenso';
  else if (ratio >= 1.4) stageLabel = 'Ritmo 2 · Acelerando';
  return { effectiveSpeed: eff, ratio, stageLabel };
}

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

function updateBossState(state) {
  if (!state.bossActive) {
    state.bossLockOn = false;
    return;
  }
  state.bossProximity = Math.max(0.12, Math.min(1, +state.bossProximity.toFixed(3)));
  // Histerese suave: entra em 0.72 e só sai abaixo de 0.62, evitando oscilações bruscas
  state.bossLockOn = state.bossLockOn
    ? state.bossProximity >= 0.62
    : state.bossProximity >= 0.72;
}

/**
 * Encapsula a conclusão da captura do Guardião quando bossCharge atinge 1.
 */
export function consumeBossCaptureIfReady(state) {
  if (!state || state.bossCharge < 1) return false;
  state.bossCaptures += 1;
  state.bossCharge = 0;
  state.bossProximity = 0.25; // Próximo Guardião surge à frente com ritmo elevado
  updateBossState(state);
  return true;
}

/**
 * Registra passagem por uma Zona de Fluxo (métrica de navegação + aproximação do Guardião na 2ª metade).
 * A velocidade base é controlada exclusivamente pela escada psicofísica 75%–85% (Go/No-Go).
 */
export function recordZoneEvent(state, hit) {
  state.metrics.zonesTotal += 1;
  if (hit) {
    state.metrics.zonesHit += 1;
    state.zoneStreak += 1;
    if (state.bossActive) {
      state.bossProximity += state.zoneStreak >= 3 ? 0.05 : 0.035;
      if (state.bossLockOn) {
        state.bossCharge = Math.min(1, +(state.bossCharge + 0.07).toFixed(3));
      }
    }
  } else {
    state.zoneStreak = 0;
    if (state.bossActive) {
      state.bossProximity -= 0.055;
    }
  }
  updateBossState(state);
  recordEffectiveSpeedPeak(state);
}

export const VALID_STIMULUS_OUTCOMES = Object.freeze(
  new Set(['hit', 'omission', 'false_alarm', 'correct_rejection'])
);

/**
 * Registra resposta a um estímulo Go/No-Go (amplificação vs. supressão)
 * e recalibra escada psicofísica 75%–85% em blocos independentes de 4 estímulos.
 */
export function recordStimulusOutcome(state, outcome, reactionTimeMs = null) {
  if (!VALID_STIMULUS_OUTCOMES.has(outcome)) {
    return { state, bossCapturedNow: false };
  }

  const isCorrect = outcome === 'hit' || outcome === 'correct_rejection';

  if (outcome === 'hit') {
    state.metrics.targetsShown += 1;
    state.metrics.hits += 1;
    state.consecutiveImpulsive = 0;
    if (state.bossActive) {
      state.bossProximity += 0.068;
      if (state.bossLockOn) {
        state.bossCharge = Math.min(1, +(state.bossCharge + 0.16).toFixed(3));
      }
    }
    if (
      typeof reactionTimeMs === 'number' &&
      Number.isFinite(reactionTimeMs) &&
      reactionTimeMs >= 150 &&
      reactionTimeMs <= 10000
    ) {
      state.metrics.reactionTimesMs.push(reactionTimeMs);
    }
  } else if (outcome === 'omission') {
    state.metrics.targetsShown += 1;
    state.metrics.omissions += 1;
    state.consecutiveImpulsive = 0;
    if (state.bossActive) {
      state.bossProximity -= 0.07;
    }
  } else if (outcome === 'false_alarm') {
    state.metrics.distractorsShown += 1;
    state.metrics.falseAlarms += 1;
    state.consecutiveImpulsive += 1;
    if (state.bossActive) {
      state.bossProximity -= 0.095;
    }
  } else if (outcome === 'correct_rejection') {
    state.metrics.distractorsShown += 1;
    state.metrics.correctRejections += 1;
    state.consecutiveImpulsive = 0;
    if (state.bossActive) {
      state.bossProximity += 0.025;
      if (state.bossLockOn) {
        state.bossCharge = Math.min(1, +(state.bossCharge + 0.06).toFixed(3));
      }
    }
  }

  updateBktMastery(state, isCorrect);
  updateBossState(state);

  // Buffer exclusivo do bloco decisório (4 estímulos independentes)
  state.recentEvents.push({ outcome, isCorrect });
  state.eventsSinceStaircaseAdjust = state.recentEvents.length;

  let staircaseReduced = false;

  // Escada psicofísica calibrada em 75%–85% em blocos independentes de 4 estímulos
  if (state.recentEvents.length >= 4) {
    const recentAccuracy =
      state.recentEvents.filter((e) => e.isCorrect).length / state.recentEvents.length;

    if (recentAccuracy > state.targetAccuracyHigh) {
      state.speed = Math.min(state.maxSpeed, +(state.speed + 0.095).toFixed(3));
      state.spawnIntervalMs = Math.max(
        state.minSpawnIntervalMs,
        Math.round(state.spawnIntervalMs * 0.90)
      );
    } else if (recentAccuracy < state.targetAccuracyLow) {
      state.speed = Math.max(state.minSpeed, +(state.speed - 0.085).toFixed(3));
      staircaseReduced = true;
      state.spawnIntervalMs = Math.min(
        state.maxSpawnIntervalMs,
        Math.round(state.spawnIntervalMs * 1.10)
      );
      state.focusShiftActive = true;
      state.focusShiftTimerMs = 5000;
    }

    // Limpar completamente o buffer após a decisão do bloco, inclusive na faixa de manutenção (75%-85%)
    state.recentEvents = [];
    state.eventsSinceStaircaseAdjust = 0;
  }

  if (state.consecutiveImpulsive >= 2) {
    state.focusShiftActive = true;
    state.focusShiftTimerMs = 5500;
    if (!staircaseReduced) {
      state.speed = Math.max(state.minSpeed, +(state.speed - 0.06).toFixed(3));
    }
    state.consecutiveImpulsive = 0;
  }

  // Invariantes explícitos de estabilidade numérica
  state.speed = Math.max(state.minSpeed, Math.min(state.maxSpeed, state.speed));
  state.mastery = Math.max(0.05, Math.min(0.98, state.mastery));
  state.metrics.peakSpeed = Math.max(state.metrics.peakSpeed, state.initialSpeed, state.speed);
  recordEffectiveSpeedPeak(state);

  // Verifica captura do Guardião (clímax de vitória!)
  const bossCapturedNow = consumeBossCaptureIfReady(state);

  return { state, bossCapturedNow };
}

export function tickAdaptiveTimers(state, dtMs) {
  if (state.focusShiftTimerMs > 0) {
    state.focusShiftTimerMs = Math.max(0, state.focusShiftTimerMs - dtMs);
    if (state.focusShiftTimerMs === 0) {
      state.focusShiftActive = false;
    }
  }
  // Durante lock-on sustentado, carrega suavemente o feixe de captura
  if (state.bossActive && state.bossLockOn && dtMs > 0) {
    state.bossCharge = Math.min(1, +(state.bossCharge + (dtMs / 1000) * 0.024).toFixed(4));
  }
}

export function summarizeSession(state) {
  const m = state.metrics;
  const navPct = m.zonesTotal > 0 ? Math.round((m.zonesHit / m.zonesTotal) * 100) : null;
  const targetPct = m.targetsShown > 0 ? Math.round((m.hits / m.targetsShown) * 100) : null;
  const impulsePct =
    m.distractorsShown > 0
      ? Math.round((m.correctRejections / m.distractorsShown) * 100)
      : null;

  const rts = m.reactionTimesMs;
  const exactMeanRt =
    rts.length > 0 ? rts.reduce((sum, v) => sum + v, 0) / rts.length : null;
  const avgRtMs = exactMeanRt !== null ? Math.round(exactMeanRt) : null;

  let rtSdMs = null;
  if (rts.length >= 3 && exactMeanRt !== null) {
    const variance =
      rts.reduce((sum, v) => sum + (v - exactMeanRt) ** 2, 0) / (rts.length - 1);
    rtSdMs = Math.round(Math.sqrt(variance));
  }

  const dPrime = computeDPrime(m.hits, m.targetsShown, m.falseAlarms, m.distractorsShown);
  const hasValidInitial =
    typeof state.initialSpeed === 'number' &&
    Number.isFinite(state.initialSpeed) &&
    state.initialSpeed > 0;
  const refSpeed =
    typeof state.referenceInitialSpeed === 'number' &&
    Number.isFinite(state.referenceInitialSpeed) &&
    state.referenceInitialSpeed > 0
      ? state.referenceInitialSpeed
      : state.initialSpeed;
  const peakSpeedRatio =
    hasValidInitial &&
    typeof refSpeed === 'number' &&
    Number.isFinite(refSpeed) &&
    refSpeed > 0 &&
    typeof m.peakSpeed === 'number' &&
    Number.isFinite(m.peakSpeed)
      ? +(Math.max(m.peakSpeed, state.initialSpeed) / refSpeed).toFixed(1)
      : null;

  return {
    navigationAccuracy: navPct,
    selectiveAttention: targetPct,
    impulseControl: impulsePct,
    dPrime,
    avgReactionMs: avgRtMs,
    rtVariabilityMs: rtSdMs,
    bossCaptures: state.bossCaptures,
    peakSpeedRatio,
    zonesHit: m.zonesHit,
    zonesTotal: m.zonesTotal,
    hits: m.hits,
    targetsShown: m.targetsShown,
    correctRejections: m.correctRejections,
    distractorsShown: m.distractorsShown,
    falseAlarms: m.falseAlarms,
  };
}
