import { AGE_PROFILES } from '../config/profiles.js';
import { generateLocalId } from './ids.js';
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
    ageConfirmed: true,
    currentStage: 1,
    badges: [],
    interests: ['space', 'animals'],
    seenCuriosities: [],
    preferences: {
      lowStim: false,
      muted: false,
      ambientSound: true,
      sfxEnabled: true,
      hapticsEnabled: true,
      tiltEnabled: false,
      biomeIndex: 0,
      selectedBiomeId: null,
      craftSkinId: 'classic',
      pilotId,
      durationSec: profile.defaultDurationSec,
      dailyLimitMin: profile.dailyLimitMin,
    },
    totals: {
      sessions: 0,
      seconds: 0,
      bossCaptures: 0,
    },
    dailySeconds: {},
    sessions: [],
  };
}

/**
 * Confirma ou ajusta de forma não destrutiva um perfil legado 'adults' (anteriormente 15+)
 * entre 'adults' (18+ Foco & Clareza) e 'teens_plus' (15-17 Adolescente), preservando 100% do progresso.
 */
export function confirmLegacyAgeProfile(memberData, chosenAgeId) {
  if (!memberData || typeof memberData !== 'object') return memberData;
  const targetId =
    chosenAgeId === 'teens_plus' || chosenAgeId === 'adults'
      ? chosenAgeId
      : memberData.ageId || 'adults';
  const profile = AGE_PROFILES[targetId] || AGE_PROFILES.adults;
  return {
    ...memberData,
    ageId: profile.id,
    ageConfirmed: true,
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
  } else if (profile.id === 'adults' || profile.id === 'teens_plus') {
    safeAvatar = '🚀';
  } else {
    safeAvatar = CREW_AVATARS[list.length % CREW_AVATARS.length];
  }
  const resolvedPilotId = pilotId || getPilotIdForAvatar(safeAvatar, profile.id);
  const usedIds = new Set(list.map((m) => m?.id).filter(Boolean));
  const id = generateLocalId('crew', usedIds);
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

/**
 * Operação pura em memória: calcula o próximo registro sem o tripulante informado.
 * Para eliminação persistente e verificável no armazenamento local (principal, backup,
 * quarentena e chave legada), utilize deleteCrewMemberPersisted() em storage.js.
 */
export function removeCrewMember(registry, targetId) {
  const list = Array.isArray(registry?.list) ? registry.list : [];
  const nextList = list.filter((m) => m.id !== targetId);
  if (nextList.length === list.length) {
    return { ok: false, reason: 'not_found', registry };
  }
  const nextActiveId =
    registry.activeId === targetId
      ? (nextList[0] && nextList[0].id) || null
      : registry.activeId;
  return {
    ok: true,
    registry: { activeId: nextActiveId, list: nextList },
  };
}
