import {
  MAX_CREW,
  addCrewMember,
  createCrewMemberData,
  createCrewRegistry,
  getActiveCrewMember,
  removeCrewMember,
  sanitizeAlias,
} from './crew.js';
import { generateLocalId } from './ids.js';
import {
  MAX_DAILY_SECONDS_PER_DAY,
  VALID_AGE_IDS,
  VALID_INTEREST_IDS,
  safeJsonParse,
  sanitizeDailySeconds,
  sanitizeMemoryHistory,
  sanitizePreferences,
  sanitizeSessionRecord,
  sanitizeStringArray,
} from './progress.js';

/**
 * Armazenamento 100% local (LGPD / ECA Digital: zero envio de dados pessoais à nuvem).
 * Suporta múltiplos tripulantes independentes no mesmo aparelho.
 */

const REGISTRY_KEY = 'trilha_do_foco_crew_v2';
const REGISTRY_BACKUP_KEY = 'trilha_do_foco_crew_v2_bak';
const REGISTRY_CORRUPT_KEY = 'trilha_do_foco_crew_v2_corrupt';
const LEGACY_KEY = 'trilha_do_foco_state_v1';

let lastStorageLoadStatus = { status: 'empty', hadCorruptData: false };

export function getLastStorageLoadStatus() {
  return { ...lastStorageLoadStatus };
}

function mapStorageError(err) {
  if (err?.name === 'QuotaExceededError') return 'quota_exceeded';
  if (err?.name === 'SecurityError') return 'security_error';
  return 'storage_error';
}

function isSecurityError(err) {
  return Boolean(err && err.name === 'SecurityError');
}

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
  if (!rawTotals || typeof rawTotals !== 'object' || Array.isArray(rawTotals)) return fallback;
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

function sanitizeMemberData(rawData, fallbackAgeId = 'kids') {
  const dataObj = rawData && typeof rawData === 'object' && !Array.isArray(rawData) ? rawData : {};
  const rawAge = typeof dataObj.ageId === 'string' ? dataObj.ageId : fallbackAgeId;
  const ageId = VALID_AGE_IDS.has(rawAge) ? rawAge : 'kids';
  const defaults = createCrewMemberData(ageId);
  // Perfis 'adults' anteriores à separação 15-17 / 18+ pedem confirmação voluntária sem migração automática
  const ageConfirmed =
    typeof dataObj.ageConfirmed === 'boolean' ? dataObj.ageConfirmed : ageId !== 'adults';
  const currentStage =
    typeof dataObj.currentStage === 'number' && Number.isFinite(dataObj.currentStage)
      ? Math.max(1, Math.min(999, Math.floor(dataObj.currentStage)))
      : 1;
  const sessions = Array.isArray(dataObj.sessions)
    ? dataObj.sessions.slice(0, 40).map(sanitizeSessionRecord).filter(Boolean)
    : [];
  const memoryHistory = sanitizeMemoryHistory(dataObj.memoryHistory);
  const interests = sanitizeStringArray(dataObj.interests, 20, 32, VALID_INTEREST_IDS);

  return {
    ...defaults,
    ageId,
    ageConfirmed,
    currentStage,
    badges: sanitizeStringArray(dataObj.badges, 80, 64),
    interests: interests.length > 0 ? interests : ['space', 'animals'],
    seenCuriosities: sanitizeStringArray(dataObj.seenCuriosities, 200, 64),
    memoryHistory,
    preferences: {
      ...defaults.preferences,
      ...sanitizePreferences(dataObj.preferences),
    },
    totals: normalizeTotals(dataObj.totals, sessions),
    dailySeconds: sanitizeDailySeconds(dataObj.dailySeconds),
    sessions,
  };
}

function hydrateRegistry(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.list)) {
    return null;
  }
  const list = [];
  const usedIds = new Set();
  for (const m of parsed.list) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
    const rawId =
      typeof m.id === 'string' && m.id.trim() ? m.id.trim().slice(0, 64) : '';
    const id =
      rawId && !usedIds.has(rawId)
        ? (usedIds.add(rawId), rawId)
        : generateLocalId('crew', usedIds);
    const avatar =
      typeof m.avatar === 'string' && m.avatar.trim() ? m.avatar.trim().slice(0, 8) : '🦊';
    list.push({
      id,
      alias: sanitizeAlias(m.alias),
      avatar,
      ...(typeof m.createdAt === 'string' ? { createdAt: m.createdAt.slice(0, 40) } : {}),
      data: sanitizeMemberData(m.data),
    });
    if (list.length >= MAX_CREW) break;
  }
  const hasActive =
    typeof parsed.activeId === 'string' && list.some((item) => item.id === parsed.activeId);
  return {
    activeId: hasActive ? parsed.activeId : (list[0] && list[0].id) || null,
    list,
  };
}

function tryParseRegistryRaw(rawText) {
  try {
    const parsed = safeJsonParse(rawText);
    return hydrateRegistry(parsed);
  } catch {
    return null;
  }
}

function quarantineCorruptRaw(storage, rawText) {
  try {
    storage.setItem(REGISTRY_CORRUPT_KEY, rawText);
  } catch {
    // Storage bloqueado ou sem cota para quarentena
  }
}

export function loadRegistry(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) {
    lastStorageLoadStatus = { status: 'empty', hadCorruptData: false };
    return createCrewRegistry();
  }

  let raw = null;
  try {
    raw = storage.getItem(REGISTRY_KEY);
  } catch (err) {
    lastStorageLoadStatus = {
      status: isSecurityError(err) ? 'security_error' : 'corrupt',
      hadCorruptData: !isSecurityError(err),
    };
    return createCrewRegistry();
  }

  if (raw) {
    const hydrated = tryParseRegistryRaw(raw);
    if (hydrated) {
      lastStorageLoadStatus = { status: 'ok', hadCorruptData: false };
      return hydrated;
    }

    quarantineCorruptRaw(storage, raw);
    try {
      const backupRaw = storage.getItem(REGISTRY_BACKUP_KEY);
      if (backupRaw) {
        const recovered = tryParseRegistryRaw(backupRaw);
        if (recovered) {
          lastStorageLoadStatus = { status: 'recovered_from_backup', hadCorruptData: true };
          return recovered;
        }
      }
    } catch (bakErr) {
      if (isSecurityError(bakErr)) {
        lastStorageLoadStatus = { status: 'security_error', hadCorruptData: true };
        return createCrewRegistry();
      }
    }

    lastStorageLoadStatus = { status: 'corrupt', hadCorruptData: true };
    return createCrewRegistry();
  }

  // Migração suave de v1 (usuário único) para v2 (primeiro tripulante)
  let legacyRaw = null;
  try {
    legacyRaw = storage.getItem(LEGACY_KEY);
  } catch (err) {
    lastStorageLoadStatus = {
      status: isSecurityError(err) ? 'security_error' : 'corrupt',
      hadCorruptData: !isSecurityError(err),
    };
    return createCrewRegistry();
  }

  if (legacyRaw) {
    try {
      const legacy = safeJsonParse(legacyRaw);
      if (legacy && typeof legacy === 'object' && !Array.isArray(legacy)) {
        const ageId =
          typeof legacy.selectedAge === 'string' && VALID_AGE_IDS.has(legacy.selectedAge)
            ? legacy.selectedAge
            : 'kids';
        const res = addCrewMember(createCrewRegistry(), {
          alias: 'Tripulante 1',
          avatar: '🦊',
          ageId,
        });
        if (res.ok) {
          res.entry.data = sanitizeMemberData(
            {
              ...legacy,
              ageId,
              ageConfirmed: ageId !== 'adults',
            },
            ageId
          );
          saveRegistry(res.registry, storage);
          lastStorageLoadStatus = { status: 'ok', hadCorruptData: false };
          return res.registry;
        }
      } else {
        quarantineCorruptRaw(storage, legacyRaw);
        lastStorageLoadStatus = { status: 'corrupt', hadCorruptData: true };
        return createCrewRegistry();
      }
    } catch {
      quarantineCorruptRaw(storage, legacyRaw);
      lastStorageLoadStatus = { status: 'corrupt', hadCorruptData: true };
      return createCrewRegistry();
    }
  }

  lastStorageLoadStatus = { status: 'empty', hadCorruptData: false };
  return createCrewRegistry();
}

export function saveRegistry(
  registry,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
  options = {}
) {
  if (!storage) return { ok: true };
  if (!options?.skipBackupSnapshot) {
    try {
      if (typeof storage.getItem === 'function') {
        const prevRaw = storage.getItem(REGISTRY_KEY);
        if (prevRaw && tryParseRegistryRaw(prevRaw) !== null) {
          storage.setItem(REGISTRY_BACKUP_KEY, prevRaw);
        }
      }
    } catch {
      // Falha ao atualizar backup não impede o salvamento principal
    }
  }
  try {
    storage.setItem(REGISTRY_KEY, JSON.stringify(registry));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: mapStorageError(err) };
  }
}

/**
 * Exclusão persistente e verificável de tripulante local (C-01 / LGPD).
 * Grava o registro expurgado sem snapshot do estado anterior, remove integralmente
 * cópias antigas em _bak, _corrupt e chave legada, recria backup expurgado (quando houver cota)
 * e relê as chaves para confirmar que o ID excluído não sobreviveu em nenhuma delas.
 */
export function deleteCrewMemberPersisted(
  registry,
  targetId,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  const removed = removeCrewMember(registry, targetId);
  if (!removed.ok) {
    return {
      ok: false,
      registry,
      error: removed.reason || 'not_found',
      backupDegraded: false,
    };
  }

  if (!storage) {
    return {
      ok: true,
      registry: removed.registry,
      error: null,
      backupDegraded: false,
    };
  }

  const serialized = JSON.stringify(removed.registry);

  // 1. Gravar o novo registro principal expurgado ANTES de remover o backup antigo,
  //    evitando perda de dados em caso de QuotaExceededError ou SecurityError.
  try {
    storage.setItem(REGISTRY_KEY, serialized);
  } catch (err) {
    return {
      ok: false,
      registry,
      error: mapStorageError(err),
      backupDegraded: false,
    };
  }

  // 2. Remover integralmente _bak, _corrupt e chave legada (evitando restauração ou vazamento de apelido).
  const removeKey = (key) => {
    if (typeof storage.removeItem === 'function') {
      storage.removeItem(key);
    }
  };
  try {
    removeKey(REGISTRY_BACKUP_KEY);
    removeKey(REGISTRY_CORRUPT_KEY);
    removeKey(LEGACY_KEY);
  } catch (err) {
    return {
      ok: false,
      registry,
      error: mapStorageError(err),
      backupDegraded: false,
    };
  }

  // 3. Recriar o backup contendo SOMENTE o registro já expurgado; se faltar cota, manter ausente.
  let backupDegraded = false;
  try {
    storage.setItem(REGISTRY_BACKUP_KEY, serialized);
  } catch {
    backupDegraded = true;
    try {
      removeKey(REGISTRY_BACKUP_KEY);
    } catch {
      // Será detectado na verificação de releitura abaixo
    }
  }

  // 4. Reler e verificar que o ID excluído não aparece no principal nem no backup,
  //    e que _corrupt e chave legada foram removidos integralmente.
  if (typeof storage.getItem === 'function') {
    try {
      const mainRaw = storage.getItem(REGISTRY_KEY);
      const mainHydrated = mainRaw ? tryParseRegistryRaw(mainRaw) : null;
      if (!mainHydrated || mainHydrated.list.some((m) => m.id === targetId)) {
        return {
          ok: false,
          registry,
          error: 'verification_failed',
          backupDegraded,
        };
      }

      const bakRaw = storage.getItem(REGISTRY_BACKUP_KEY);
      if (bakRaw !== null && bakRaw !== undefined) {
        const bakHydrated = tryParseRegistryRaw(bakRaw);
        if (!bakHydrated || bakHydrated.list.some((m) => m.id === targetId)) {
          return {
            ok: false,
            registry,
            error: 'verification_failed',
            backupDegraded,
          };
        }
      }

      const corruptRaw = storage.getItem(REGISTRY_CORRUPT_KEY);
      const legacyRaw = storage.getItem(LEGACY_KEY);
      if (
        (corruptRaw !== null && corruptRaw !== undefined) ||
        (legacyRaw !== null && legacyRaw !== undefined)
      ) {
        return {
          ok: false,
          registry,
          error: 'verification_failed',
          backupDegraded,
        };
      }
    } catch (err) {
      return {
        ok: false,
        registry,
        error: mapStorageError(err),
        backupDegraded,
      };
    }
  }

  return {
    ok: true,
    registry: removed.registry,
    error: null,
    backupDegraded,
  };
}

export function applyImportedBackupToMemberData(currentData, imported) {
  const fallbackAgeId =
    typeof currentData?.ageId === 'string' && VALID_AGE_IDS.has(currentData.ageId)
      ? currentData.ageId
      : 'kids';
  const safeImported = imported && typeof imported === 'object' ? imported : {};
  const ageId =
    typeof safeImported.ageId === 'string' && VALID_AGE_IDS.has(safeImported.ageId)
      ? safeImported.ageId
      : fallbackAgeId;
  const cleaned = sanitizeMemberData(
    {
      ageId,
      ageConfirmed:
        typeof safeImported.ageConfirmed === 'boolean'
          ? safeImported.ageConfirmed
          : ageId !== 'adults',
      currentStage:
        typeof safeImported.currentStage === 'number' ? safeImported.currentStage : 1,
      badges: Array.isArray(safeImported.badges) ? safeImported.badges : [],
      interests: Array.isArray(safeImported.interests) ? safeImported.interests : [],
      seenCuriosities: Array.isArray(safeImported.seenCuriosities)
        ? safeImported.seenCuriosities
        : [],
      memoryHistory: Array.isArray(safeImported.memoryHistory)
        ? safeImported.memoryHistory
        : [],
      preferences:
        safeImported.preferences && typeof safeImported.preferences === 'object'
          ? safeImported.preferences
          : {},
      dailySeconds:
        safeImported.dailySeconds && typeof safeImported.dailySeconds === 'object'
          ? safeImported.dailySeconds
          : {},
      sessions: Array.isArray(safeImported.sessions) ? safeImported.sessions : [],
      totals: safeImported.totals || null,
    },
    ageId
  );
  if (typeof safeImported.selectedAge === 'string' && VALID_AGE_IDS.has(safeImported.selectedAge)) {
    cleaned.selectedAge = safeImported.selectedAge;
  }
  cleaned.totals = normalizeTotals(cleaned.totals, cleaned.sessions);
  return cleaned;
}

export function getActiveData(registry) {
  const member = getActiveCrewMember(registry);
  return member ? member.data : getDefaultStore();
}

export function getTodayMinutes(storeData, date = new Date()) {
  const sec = (storeData?.dailySeconds && storeData.dailySeconds[todayKey(date)]) || 0;
  return Math.floor(sec / 60);
}

/**
 * M-04: Função pura que avalia o status da meta diária gentil de dosagem.
 */
export function getDailyDosageStatus(storeData, limitMin, date = new Date()) {
  const dateKey = todayKey(date);
  const todayMin = getTodayMinutes(storeData, date);
  const rawLimit =
    typeof limitMin === 'number' && Number.isFinite(limitMin)
      ? limitMin
      : Number(storeData?.preferences?.dailyLimitMin) || 15;
  const resolvedLimit = Math.max(5, Math.min(60, Math.round(rawLimit)));
  return {
    dateKey,
    todayMin,
    limitMin: resolvedLimit,
    reached: todayMin >= resolvedLimit,
  };
}

export function addPlayedSeconds(storeData, seconds, date = new Date()) {
  const key = todayKey(date);
  const currentMap = sanitizeDailySeconds(storeData.dailySeconds);
  const currentVal = typeof currentMap[key] === 'number' && Number.isFinite(currentMap[key]) ? currentMap[key] : 0;
  const delta = Number.isFinite(Number(seconds)) ? Math.max(0, Math.round(Number(seconds))) : 0;
  currentMap[key] = Math.min(MAX_DAILY_SECONDS_PER_DAY, currentVal + delta);
  storeData.dailySeconds = sanitizeDailySeconds(currentMap);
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

  const usedSessionIds = new Set(storeData.sessions.map((s) => s?.id).filter(Boolean));
  const sessionId = generateLocalId('ses', usedSessionIds);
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
  const usedMemIds = new Set(storeData.memoryHistory.map((m) => m?.id).filter(Boolean));
  const entry = {
    id: generateLocalId('mem', usedMemIds),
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
