import { AGE_PROFILES } from '../config/profiles.js';
import { getActiveCrewMember } from '../engine/crew.js';
import { getActiveData, loadRegistry, saveRegistry } from '../engine/storage.js';
import { getWorldNumberForStage } from '../engine/worldmap.js';
import { showToast } from '../ui/a11y-modal.js';

/**
 * Estado compartilhado da aplicação (fonte única em memória sincronizada com localStorage).
 */

export const appState = {
  registry: loadRegistry(),
  activeCrew: null,
  store: null,
  currentProfile: null,
  selectedStage: 1,
  viewedWorld: 1,
  quotaAlertShown: false,
};

export function refreshActiveState() {
  appState.activeCrew = getActiveCrewMember(appState.registry);
  appState.store = getActiveData(appState.registry);
  appState.currentProfile = appState.activeCrew
    ? AGE_PROFILES[appState.activeCrew.data.ageId] || AGE_PROFILES.kids
    : null;
  appState.selectedStage = appState.store.currentStage;
  appState.viewedWorld = getWorldNumberForStage(appState.store.currentStage);
  return appState;
}

export function setRegistry(nextRegistry) {
  appState.registry = nextRegistry;
  return refreshActiveState();
}

export function persistRegistry(storage) {
  const res = storage !== undefined ? saveRegistry(appState.registry, storage) : saveRegistry(appState.registry);
  if (
    !res.ok &&
    (res.error === 'quota_exceeded' || res.error === 'security_error') &&
    !appState.quotaAlertShown
  ) {
    appState.quotaAlertShown = true;
    const msg =
      res.error === 'security_error'
        ? 'O armazenamento local está bloqueado neste modo do navegador. Exporte um backup (.json) no Painel de Evolução se quiser guardar seu progresso.'
        : 'O armazenamento local deste navegador está cheio. Exporte um backup (.json) no Painel de Evolução para proteger seu progresso.';
    showToast(msg, { type: 'alert', durationMs: 8000 });
  }
  return res;
}

refreshActiveState();
