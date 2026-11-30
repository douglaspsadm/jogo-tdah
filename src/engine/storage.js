/**
 * Armazenamento 100% local (LGPD / ECA Digital: zero envio de dados pessoais à nuvem).
 * Salva preferências, histórico de sessões e tempo diário jogado (dosagem saudável).
 */

const STORAGE_KEY = 'trilha_do_foco_state_v1';

function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultStore() {
  return {
    selectedAge: null,
    currentStage: 1,
    badges: [],
    interests: ['space', 'animals'],
    seenCuriosities: [],
    preferences: {
      lowStim: false,
      muted: false,
      tiltEnabled: false,
      biomeIndex: 0,
      craftSkinId: 'classic',
      durationSec: 180,
    },
    dailySeconds: {},
    sessions: [],
  };
}

export function loadStore(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return getDefaultStore();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultStore();
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultStore(),
      ...parsed,
      currentStage: Math.max(1, Number(parsed.currentStage) || 1),
      badges: Array.isArray(parsed.badges) ? parsed.badges : [],
      interests: Array.isArray(parsed.interests) && parsed.interests.length > 0
        ? parsed.interests
        : ['space', 'animals'],
      seenCuriosities: Array.isArray(parsed.seenCuriosities) ? parsed.seenCuriosities : [],
      preferences: {
        ...getDefaultStore().preferences,
        ...(parsed.preferences || {}),
      },
      dailySeconds: parsed.dailySeconds || {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return getDefaultStore();
  }
}

export function saveStore(store, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Falha silenciosa se o navegador estiver com cota cheia
  }
}

export function getTodayMinutes(store, date = new Date()) {
  const sec = store.dailySeconds[todayKey(date)] || 0;
  return Math.round(sec / 60);
}

export function addPlayedSeconds(store, seconds, date = new Date()) {
  const key = todayKey(date);
  store.dailySeconds[key] = (store.dailySeconds[key] || 0) + Math.max(0, Math.round(seconds));
  return getTodayMinutes(store, date);
}

export function recordCompletedSession(store, sessionData, date = new Date()) {
  store.sessions.unshift({
    id: `${Date.now()}`,
    date: todayKey(date),
    ...sessionData,
  });
  // Mantém últimas 40 sessões localmente
  if (store.sessions.length > 40) {
    store.sessions.length = 40;
  }
  return store;
}
