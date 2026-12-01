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
  currentProfile: AGE_PROFILES.kids,
  selectedStage: 1,
  viewedWorld: 1,
  quotaAlertShown: false,
};

export function refreshActiveState() {
  appState.activeCrew = getActiveCrewMember(appState.registry);
  appState.store = getActiveData(appState.registry);
  appState.currentProfile = appState.activeCrew
    ? AGE_PROFILES[appState.activeCrew.data.ageId] || AGE_PROFILES.kids
    : AGE_PROFILES.kids;
  appState.selectedStage = appState.store.currentStage;
  appState.viewedWorld = getWorldNumberForStage(appState.store.currentStage);
  return appState;
}

export function persistRegistry() {
  const res = saveRegistry(appState.registry);
  if (!res.ok && res.error === 'quota_exceeded' && !appState.quotaAlertShown) {
    appState.quotaAlertShown = true;
    showToast(
      'O armazenamento local deste navegador está cheio. Exporte um backup (.json) no Painel de Evolução para proteger seu progresso.',
      { type: 'alert', durationMs: 8000 }
    );
  }
  return res;
}

refreshActiveState();
