import {
  addCrewMember,
  createCrewMemberData,
  createCrewRegistry,
  getActiveCrewMember,
} from './crew.js';

/**
 * Armazenamento 100% local (LGPD / ECA Digital: zero envio de dados pessoais à nuvem).
 * Suporta múltiplos tripulantes independentes no mesmo aparelho.
 */

const REGISTRY_KEY = 'trilha_do_foco_crew_v2';
const LEGACY_KEY = 'trilha_do_foco_state_v1';

function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultStore(ageId = 'kids') {
  return createCrewMemberData(ageId);
}

export function computeTotalsFromSessions(sessions = []) {
  let seconds = 0;
  let bossCaptures = 0;
  for (const s of sessions) {
    seconds += Math.max(0, Math.round(Number(s?.durationSec) || 0));
    bossCaptures += Math.max(0, Math.floor(Number(s?.summary?.bossCaptures) || 0));
  }
  return {
    sessions: sessions.length,
    seconds,
    bossCaptures,
  };
}

function normalizeTotals(rawTotals, sessions = []) {
  const fallback = computeTotalsFromSessions(sessions);
  if (!rawTotals || typeof rawTotals !== 'object') return fallback;
  return {
    sessions: Math.max(
      fallback.sessions,
      Math.max(0, Math.floor(Number(rawTotals.sessions) || 0))
    ),
    seconds: Math.max(
      fallback.seconds,
      Math.max(0, Math.round(Number(rawTotals.seconds) || 0))
    ),
    bossCaptures: Math.max(
      fallback.bossCaptures,
      Math.max(0, Math.floor(Number(rawTotals.bossCaptures) || 0))
    ),
  };
}

export function loadRegistry(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return createCrewRegistry();
  try {
    const raw = storage.getItem(REGISTRY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.list)) {
        return {
          activeId: parsed.activeId || (parsed.list[0] && parsed.list[0].id) || null,
          list: parsed.list.map((m) => {
            const rawAgeId = m.data?.ageId || 'kids';
            // Perfis 'adults' anteriores à separação 15-17 / 18+ pedem confirmação voluntária sem migração automática
            const ageConfirmed =
              typeof m.data?.ageConfirmed === 'boolean'
                ? m.data.ageConfirmed
                : rawAgeId !== 'adults';
            const sessions = Array.isArray(m.data?.sessions) ? m.data.sessions : [];
            return {
              ...m,
              data: {
                ...createCrewMemberData(rawAgeId),
                ...(m.data || {}),
                ageId: rawAgeId,
                ageConfirmed,
                currentStage: Math.max(1, Number(m.data?.currentStage) || 1),
                badges: Array.isArray(m.data?.badges) ? m.data.badges : [],
                interests:
                  Array.isArray(m.data?.interests) && m.data.interests.length > 0
                    ? m.data.interests
                    : ['space', 'animals'],
                seenCuriosities: Array.isArray(m.data?.seenCuriosities) ? m.data.seenCuriosities : [],
                preferences: {
                  ...createCrewMemberData(rawAgeId).preferences,
                  ...(m.data?.preferences || {}),
                },
                totals: normalizeTotals(m.data?.totals, sessions),
                dailySeconds: m.data?.dailySeconds || {},
                sessions,
              },
            };
          }),
        };
      }
    }

    // Migração suave de v1 (usuário único) para v2 (primeiro tripulante)
    const legacyRaw = storage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw);
      const ageId = legacy?.selectedAge || 'kids';
      const res = addCrewMember(createCrewRegistry(), {
        alias: 'Tripulante 1',
        avatar: '🦊',
        ageId,
      });
      if (res.ok) {
        const defaults = createCrewMemberData(ageId);
        const legacySessions = Array.isArray(legacy?.sessions) ? legacy.sessions : [];
        res.entry.data = {
          ...defaults,
          ...(legacy && typeof legacy === 'object' ? legacy : {}),
          ageId,
          ageConfirmed: ageId !== 'adults',
          currentStage: Math.max(1, Number(legacy?.currentStage) || 1),
          badges: Array.isArray(legacy?.badges) ? legacy.badges : defaults.badges,
          interests:
            Array.isArray(legacy?.interests) && legacy.interests.length > 0
              ? legacy.interests
              : defaults.interests,
          seenCuriosities: Array.isArray(legacy?.seenCuriosities)
            ? legacy.seenCuriosities
            : defaults.seenCuriosities,
          preferences: {
            ...defaults.preferences,
            ...(legacy?.preferences && typeof legacy.preferences === 'object' ? legacy.preferences : {}),
          },
          dailySeconds:
            legacy?.dailySeconds && typeof legacy.dailySeconds === 'object'
              ? legacy.dailySeconds
              : defaults.dailySeconds,
          sessions: legacySessions,
          totals: normalizeTotals(legacy?.totals, legacySessions),
        };
        saveRegistry(res.registry, storage);
        return res.registry;
      }
    }
  } catch {
    // Ignora storage corrompido e inicia limpo
  }
  return createCrewRegistry();
}

export function saveRegistry(registry, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return { ok: true };
  try {
    storage.setItem(REGISTRY_KEY, JSON.stringify(registry));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err?.name === 'QuotaExceededError' ? 'quota_exceeded' : 'storage_error',
    };
  }
}

export function getActiveData(registry) {
  const member = getActiveCrewMember(registry);
  return member ? member.data : getDefaultStore();
}

export function getTodayMinutes(storeData, date = new Date()) {
  const sec = (storeData.dailySeconds && storeData.dailySeconds[todayKey(date)]) || 0;
  return Math.round(sec / 60);
}

export function addPlayedSeconds(storeData, seconds, date = new Date()) {
  const key = todayKey(date);
  storeData.dailySeconds = storeData.dailySeconds || {};
  storeData.dailySeconds[key] =
    (storeData.dailySeconds[key] || 0) + Math.max(0, Math.round(seconds));
  return getTodayMinutes(storeData, date);
}

export function recordCompletedSessionWithMeta(storeData, sessionData, date = new Date()) {
  const sm = sessionData?.summary;
  // Não grava sessões encerradas no tutorial (zero estímulos apresentados), preservando o limite de 40 sessões
  if (
    sm &&
    typeof sm.targetsShown === 'number' &&
    typeof sm.distractorsShown === 'number' &&
    sm.targetsShown === 0 &&
    sm.distractorsShown === 0
  ) {
    return { recorded: false, sessionId: null, storeData };
  }

  storeData.sessions = Array.isArray(storeData.sessions) ? storeData.sessions : [];
  storeData.totals = normalizeTotals(storeData.totals, storeData.sessions);

  const durationSec = Math.max(0, Math.round(Number(sessionData?.durationSec) || 0));
  const bossCaptures = Math.max(0, Math.floor(Number(sm?.bossCaptures) || 0));
  storeData.totals.sessions += 1;
  storeData.totals.seconds += durationSec;
  storeData.totals.bossCaptures += bossCaptures;

  const sessionId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  storeData.sessions.unshift({
    id: sessionId,
    date: todayKey(date),
    ...sessionData,
  });
  if (storeData.sessions.length > 40) {
    storeData.sessions.length = 40;
  }
  return { recorded: true, sessionId, storeData };
}

export function recordCompletedSession(storeData, sessionData, date = new Date()) {
  return recordCompletedSessionWithMeta(storeData, sessionData, date).storeData;
}

/**
 * Grava reflexão voluntária pós-sessão exclusivamente para perfis adultos (18+).
 * 100% local e privada (nunca habilitada para crianças ou adolescentes).
 */
export function saveSessionReflection(storeData, sessionId, text, ageId) {
  if (ageId !== 'adults') {
    return { ok: false, reason: 'adult_only' };
  }
  if (!storeData || !Array.isArray(storeData.sessions)) {
    return { ok: false, reason: 'no_sessions' };
  }
  const target = storeData.sessions.find((s) => s.id === sessionId);
  if (!target) {
    return { ok: false, reason: 'session_not_found' };
  }
  const clean = String(text || '').trim().slice(0, 280);
  if (clean) {
    target.reflection = clean;
  } else {
    delete target.reflection;
  }
  return { ok: true, reflection: target.reflection || '' };
}

/**
 * Persiste a escolha de cenário desbloqueado sem alterar currentStage, badges ou sessões.
 */
export function setCustomBiome(storeData, biomeId, unlockedBiomes = ['river'], biomeIndexMap = {}) {
  if (!storeData) return { ok: false, reason: 'invalid_store' };
  storeData.preferences = storeData.preferences || {};
  if (!biomeId) {
    storeData.preferences.selectedBiomeId = null;
    return { ok: true, selectedBiomeId: null };
  }
  if (!unlockedBiomes.includes(biomeId)) {
    return { ok: false, reason: 'biome_locked' };
  }
  storeData.preferences.selectedBiomeId = biomeId;
  if (typeof biomeIndexMap[biomeId] === 'number') {
    storeData.preferences.biomeIndex = biomeIndexMap[biomeId];
  }
  return { ok: true, selectedBiomeId: biomeId };
}

/**
 * Restaura o uso automático do bioma original de cada mundo sem alterar progresso da campanha.
 */
export function restoreOriginalBiome(storeData) {
  if (!storeData) return { ok: false, reason: 'invalid_store' };
  storeData.preferences = storeData.preferences || {};
  storeData.preferences.selectedBiomeId = null;
  return { ok: true, selectedBiomeId: null };
}

/**
 * Persiste a escolha de nave desbloqueada sem alterar progresso da campanha.
 */
export function setCustomCraft(storeData, craftId, unlockedCrafts = []) {
  if (!storeData) return { ok: false, reason: 'invalid_store' };
  const valid = unlockedCrafts.some((c) => c.id === craftId);
  if (!valid) return { ok: false, reason: 'craft_locked' };
  storeData.preferences = storeData.preferences || {};
  storeData.preferences.craftSkinId = craftId;
  return { ok: true, craftSkinId: craftId };
}

/**
 * D-014: Registra uma rodada concluída do Mini-Modo Memória de Trabalho localmente (separado de Go/No-Go).
 */
export function recordMemorySession(storeData, { level = 3, roundsCompleted = 1 } = {}, date = new Date()) {
  if (!storeData) return null;
  storeData.memoryHistory = Array.isArray(storeData.memoryHistory) ? storeData.memoryHistory : [];
  const entry = {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: todayKey(date),
    level: Math.max(2, Math.min(12, Math.floor(Number(level) || 3))),
    roundsCompleted: Math.max(1, Math.floor(Number(roundsCompleted) || 1)),
  };
  storeData.memoryHistory.unshift(entry);
  if (storeData.memoryHistory.length > 20) {
    storeData.memoryHistory.length = 20;
  }
  return entry;
}

/**
 * D-015: Registra check-in emocional pós-sessão opcional de 1 toque (sem texto livre para menores de 18).
 */
const VALID_MOODS = new Set(['calm', 'good', 'tired']);
export function saveSessionMood(storeData, sessionId, mood) {
  if (!storeData || !Array.isArray(storeData.sessions) || !VALID_MOODS.has(mood)) {
    return { ok: false };
  }
  const target = storeData.sessions.find((s) => s.id === sessionId);
  if (!target) return { ok: false };
  target.moodAfter = mood;
  return { ok: true, moodAfter: mood };
}

/**
 * D-017: Continuidade adaptativa suave entre sessões (teto conservador [1.0, 1.12], nunca punitivo).
 */
export function updateAdaptiveBaseline(storeData, summary = {}, completedFully = false) {
  if (!storeData) return 1.0;
  storeData.preferences = storeData.preferences || {};
  const current =
    typeof storeData.preferences.adaptiveBaselineScale === 'number' &&
    Number.isFinite(storeData.preferences.adaptiveBaselineScale)
      ? Math.max(1.0, Math.min(1.12, storeData.preferences.adaptiveBaselineScale))
      : 1.0;
  if (!completedFully) return current;
  const sel = typeof summary?.selectiveAttention === 'number' ? summary.selectiveAttention : null;
  const imp = typeof summary?.impulseControl === 'number' ? summary.impulseControl : null;
  let next = current;
  if (sel !== null && imp !== null && sel >= 82 && imp >= 82) {
    next = Math.min(1.12, +(current + 0.03).toFixed(3));
  } else if ((sel !== null && sel < 70) || (imp !== null && imp < 70)) {
    next = Math.max(1.0, +(current - 0.03).toFixed(3));
  }
  storeData.preferences.adaptiveBaselineScale = next;
  return next;
}
