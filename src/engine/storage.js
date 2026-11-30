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
                dailySeconds: m.data?.dailySeconds || {},
                sessions: Array.isArray(m.data?.sessions) ? m.data.sessions : [],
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
      const ageId = legacy.selectedAge || 'kids';
      const res = addCrewMember(createCrewRegistry(), {
        alias: 'Tripulante 1',
        avatar: '🦊',
        ageId,
      });
      if (res.ok) {
        res.entry.data = {
          ...res.entry.data,
          ...legacy,
          ageId,
          ageConfirmed: ageId !== 'adults',
          currentStage: Math.max(1, Number(legacy.currentStage) || 1),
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
  if (!storage) return;
  try {
    storage.setItem(REGISTRY_KEY, JSON.stringify(registry));
  } catch {
    // Falha silenciosa se o navegador estiver com cota cheia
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

export function recordCompletedSession(storeData, sessionData, date = new Date()) {
  storeData.sessions = Array.isArray(storeData.sessions) ? storeData.sessions : [];
  storeData.sessions.unshift({
    id: `${Date.now()}`,
    date: todayKey(date),
    ...sessionData,
  });
  if (storeData.sessions.length > 40) {
    storeData.sessions.length = 40;
  }
  return storeData;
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
