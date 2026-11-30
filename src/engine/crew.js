import { AGE_PROFILES } from '../config/profiles.js';
import { getPilotIdForAvatar, getPilotOption } from './sprites.js';

/**
 * Tripulação Local Sem Cadastro (inspirado no Multi-Caderno do Lume).
 * Cada tripulante tem seu próprio progresso (Fase, Naves desbloqueadas, Biomas,
 * Interesses, Tempo diário e Histórico) — 100% local (LGPD / ECA Digital).
 */

export const MAX_CREW = 6;

export const CREW_AVATARS = Object.freeze(['🦊', '🐬', '🦉', '🚀', '🦁', '🦋']);

export function sanitizeAlias(raw, fallback = 'Tripulante') {
  const cleaned = String(raw ?? '').trim().replace(/\s+/g, ' ').slice(0, 22);
  return cleaned || fallback;
}

export function createCrewMemberData(ageId = 'kids', pilotId = 'raposa') {
  const profile = AGE_PROFILES[ageId] || AGE_PROFILES.kids;
  return {
    ageId: profile.id,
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
      pilotId,
      durationSec: profile.defaultDurationSec,
    },
    dailySeconds: {},
    sessions: [],
  };
}

export function createCrewRegistry() {
  return {
    activeId: null,
    list: [],
  };
}

export function addCrewMember(registry, { alias, avatar, ageId = 'kids', pilotId } = {}) {
  const list = Array.isArray(registry?.list) ? [...registry.list] : [];
  if (list.length >= MAX_CREW) {
    return {
      ok: false,
      reason: `Limite de ${MAX_CREW} tripulantes locais atingido neste aparelho.`,
      registry,
    };
  }
  const profile = AGE_PROFILES[ageId] || AGE_PROFILES.kids;
  let safeAvatar;
  if (avatar && (CREW_AVATARS.includes(avatar) || avatar === '🛸')) {
    safeAvatar = avatar;
  } else if (pilotId) {
    safeAvatar = getPilotOption(pilotId).avatar;
  } else if (profile.id === 'adults') {
    safeAvatar = '🚀';
  } else {
    safeAvatar = CREW_AVATARS[list.length % CREW_AVATARS.length];
  }
  const resolvedPilotId = pilotId || getPilotIdForAvatar(safeAvatar, profile.id);
  const id = `crew-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const entry = {
    id,
    alias: sanitizeAlias(alias, `${profile.badge} ${list.length + 1}`),
    avatar: safeAvatar,
    data: createCrewMemberData(profile.id, resolvedPilotId),
  };
  list.push(entry);
  return {
    ok: true,
    entry,
    registry: { activeId: id, list },
  };
}

export function switchCrewMember(registry, targetId) {
  const list = Array.isArray(registry?.list) ? registry.list : [];
  const found = list.find((m) => m.id === targetId);
  if (!found) return null;
  return {
    registry: { ...registry, activeId: found.id },
    activeMember: found,
  };
}

export function getActiveCrewMember(registry) {
  const list = Array.isArray(registry?.list) ? registry.list : [];
  if (list.length === 0) return null;
  return list.find((m) => m.id === registry.activeId) || list[0];
}
