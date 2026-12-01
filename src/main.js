import { AGE_PROFILES, BIOMES, ENERGY_STATES, pickDailyTip, SPECIMENS } from './config/profiles.js';
import { INTEREST_TOPICS, pickCuriosity } from './data/curiosities.js';
import { audio } from './engine/audio.js';
import {
  BIOME_ID_TO_INDEX,
  CRAFT_SKINS,
  didMeetStageCompletionCriteria,
  getStageConfig,
  getUnlockedBiomeIds,
  getUnlockedCraftSkins,
  resolveMissionCustomization,
} from './engine/campaign.js';
import {
  addCrewMember,
  confirmLegacyAgeProfile,
  removeCrewMember,
  switchCrewMember,
} from './engine/crew.js';
import { drawSpecimenShape, FocusGameEngine } from './engine/game.js';
import { buildCelebrationViewModel } from './engine/celebration.js';
import { createMemoryState, generateMemoryRound, submitMemoryChoice } from './engine/memory.js';
import { canUsePostSessionReflection, parseBackupJson } from './engine/progress.js';
import {
  addPlayedSeconds,
  computeTotalsFromSessions,
  getTodayMinutes,
  recordCompletedSessionWithMeta,
  recordMemorySession,
  restoreOriginalBiome,
  saveSessionMood,
  saveSessionReflection,
  setCustomBiome,
  setCustomCraft,
  updateAdaptiveBaseline,
} from './engine/storage.js';
import {
  PILOT_OPTIONS,
  getPilotIdForAvatar,
  getPilotOption,
  preloadSprites,
} from './engine/sprites.js';
import { isTtsSupported, speakPtBr, stopSpeaking } from './engine/tts.js';
import {
  canSelectStage,
  getWorldMeta,
  getWorldNodes,
  getWorldNumberForStage,
} from './engine/worldmap.js';
import { buildMetricCardNode, renderProgressPanelView } from './ui/progress-panel.js';
import { appState, persistRegistry, refreshActiveState, setRegistry } from './state/app-state.js';
import { closeAccessibleModal, openAccessibleModal, showToast } from './ui/a11y-modal.js';

preloadSprites();

let selectedEnergy = 'calm';
let selectedHomePilotId = 'raposa';
let homePilotTouched = false;
let pendingAgeId = null;
let lastMapCuriosityText = '';
let lastSummaryCuriosityText = '';
let engine = null;
let breathTimer = null;

// Referências DOM
const screens = {
  age: document.getElementById('screen-age'),
  energy: document.getElementById('screen-energy'),
  prep: document.getElementById('screen-prep'),
  game: document.getElementById('screen-game'),
  celebration: document.getElementById('screen-celebration'),
  summary: document.getElementById('screen-summary'),
  memory: document.getElementById('screen-memory'),
  progress: document.getElementById('screen-progress'),
};

const el = {
  celebrationCard: document.getElementById('celebration-card'),
  celebrationPill: document.getElementById('celebration-pill'),
  celebrationGuardianWrap: document.getElementById('celebration-guardian-wrap'),
  celebrationGuardianImg: document.getElementById('celebration-guardian-img'),
  celebrationTitle: document.getElementById('celebration-title'),
  celebrationSubtitle: document.getElementById('celebration-subtitle'),
  celebrationMeta: document.getElementById('celebration-meta'),
  celebrationUnlock: document.getElementById('celebration-unlock'),
  celebrationNext: document.getElementById('celebration-next'),
  btnCelebrationSummary: document.getElementById('btn-celebration-summary'),
  btnCelebrationMap: document.getElementById('btn-celebration-map'),
  topbar: document.getElementById('topbar'),
  crewExistingWrap: document.getElementById('crew-existing-wrap'),
  crewListHome: document.getElementById('crew-list-home'),
  inputCrewAlias: document.getElementById('input-crew-alias'),
  pilotPickerHome: document.getElementById('pilot-picker-home'),
  ageGrid: document.getElementById('age-grid'),
  prepAgeBadge: document.getElementById('prep-age-badge'),
  worldTitle: document.getElementById('world-title'),
  btnWorldPrev: document.getElementById('btn-world-prev'),
  btnWorldNext: document.getElementById('btn-world-next'),
  worldMapBoard: document.getElementById('world-map-board'),
  worldMapSvg: document.getElementById('world-map-svg'),
  worldMapNodes: document.getElementById('world-map-nodes'),
  worldMapAvatar: document.getElementById('world-map-avatar'),
  stageTitle: document.getElementById('stage-title'),
  stageUnlockPreview: document.getElementById('stage-unlock-preview'),
  stageDesc: document.getElementById('stage-desc'),
  legacyAgeBanner: document.getElementById('legacy-age-banner'),
  btnConfirmAdult: document.getElementById('btn-confirm-adult'),
  btnSwitchTeenPlus: document.getElementById('btn-switch-teen-plus'),
  quickPilotChips: document.getElementById('quick-pilot-chips'),
  quickCraftBar: document.getElementById('quick-craft-bar'),
  quickCraftChips: document.getElementById('quick-craft-chips'),
  quickBiomeBar: document.getElementById('quick-biome-bar'),
  quickBiomeChips: document.getElementById('quick-biome-chips'),
  btnRestoreOriginalBiome: document.getElementById('btn-restore-original-biome'),
  interestsGrid: document.getElementById('interests-grid'),
  btnPeekCuriosity: document.getElementById('btn-peek-curiosity'),
  mapCuriosityBox: document.getElementById('map-curiosity-box'),
  mapCuriosityTitle: document.getElementById('map-curiosity-title'),
  mapCuriosityText: document.getElementById('map-curiosity-text'),
  btnSpeakMapCuriosity: document.getElementById('btn-speak-map-curiosity'),
  energyGrid: document.getElementById('energy-grid'),
  selectBiome: document.getElementById('select-biome'),
  btnSettingsRestoreBiome: document.getElementById('btn-settings-restore-biome'),
  selectCraft: document.getElementById('select-craft'),
  selectPilot: document.getElementById('select-pilot'),
  selectDuration: document.getElementById('select-duration'),
  selectDailyLimit: document.getElementById('select-daily-limit'),
  btnCreateCrew: document.getElementById('btn-create-crew'),
  chkLowStim: document.getElementById('chk-low-stim'),
  chkTilt: document.getElementById('chk-tilt'),
  sleepHygieneBanner: document.getElementById('sleep-hygiene-banner'),
  dailyDosagePill: document.getElementById('daily-dosage-pill'),
  btnChangeAge: document.getElementById('btn-change-age'),
  btnOpenProgress: document.getElementById('btn-open-progress'),
  btnOpenSettings: document.getElementById('btn-open-settings'),
  btnCloseSettings: document.getElementById('btn-close-settings'),
  modalSettings: document.getElementById('modal-settings'),
  modalCrew: document.getElementById('modal-crew'),
  crewListModal: document.getElementById('crew-list-modal'),
  btnCloseCrew: document.getElementById('btn-close-crew'),
  btnNewCrewFromModal: document.getElementById('btn-new-crew-from-modal'),
  btnStartMission: document.getElementById('btn-start-mission'),
  btnOpenMemory: document.getElementById('btn-open-memory'),

  canvas: document.getElementById('game-canvas'),
  btnPause: document.getElementById('btn-pause'),
  btnLowStimToggle: document.getElementById('btn-low-stim-toggle'),
  btnMuteToggle: document.getElementById('btn-mute-toggle'),
  hudProgressFill: document.getElementById('hud-progress-fill'),
  hudTargetPill: document.getElementById('hud-target-pill'),
  hudTargetIcon: document.getElementById('hud-target-icon'),
  hudTargetName: document.getElementById('hud-target-name'),
  hudPacePill: document.getElementById('hud-pace-pill'),
  tutorialBanner: document.getElementById('tutorial-banner'),
  hudLiveRegion: document.getElementById('hud-live-region'),
  btnLeft: document.getElementById('btn-left'),
  btnRight: document.getElementById('btn-right'),
  btnTarget: document.getElementById('btn-target'),

  overlayRule: document.getElementById('overlay-rule'),
  ruleTitle: document.getElementById('rule-title'),
  ruleSubtitle: document.getElementById('rule-subtitle'),
  ruleSpecimens: document.getElementById('rule-specimens'),
  btnRuleContinue: document.getElementById('btn-rule-continue'),

  overlayPause: document.getElementById('overlay-pause'),
  breathLabel: document.getElementById('breath-label'),
  btnResume: document.getElementById('btn-resume'),
  btnFinishEarly: document.getElementById('btn-finish-early'),

  summaryPill: document.getElementById('summary-pill'),
  summaryTitle: document.getElementById('summary-title'),
  summarySubtitle: document.getElementById('summary-subtitle'),
  summaryUnlock: document.getElementById('summary-unlock'),
  summaryCuriosity: document.getElementById('summary-curiosity'),
  summaryCuriosityTitle: document.getElementById('summary-curiosity-title'),
  summaryCuriosityText: document.getElementById('summary-curiosity-text'),
  btnSpeakSummaryCuriosity: document.getElementById('btn-speak-summary-curiosity'),
  summaryMetrics: document.getElementById('summary-metrics'),
  summaryTip: document.getElementById('summary-tip'),
  summaryEduNote: document.getElementById('summary-edu-note'),
  summaryMoodBox: document.getElementById('summary-mood-box'),
  energyWelcomeLead: document.getElementById('energy-welcome-lead'),
  energyGentleSuggestion: document.getElementById('energy-gentle-suggestion'),
  btnEnergyAcceptGentle: document.getElementById('btn-energy-accept-gentle'),
  btnEnergyKeepNormal: document.getElementById('btn-energy-keep-normal'),
  progressBadges: document.getElementById('progress-badges'),
  progressMemory: document.getElementById('progress-memory'),
  summaryReflectionBox: document.getElementById('summary-reflection-box'),
  inputAdultReflection: document.getElementById('input-adult-reflection'),
  reflectionStatus: document.getElementById('reflection-status'),
  btnSaveReflection: document.getElementById('btn-save-reflection'),
  summaryDosage: document.getElementById('summary-dosage'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnSummaryProgress: document.getElementById('btn-summary-progress'),

  // Memória de Trabalho
  btnMemoryBack: document.getElementById('btn-memory-back'),
  memoryStatusPill: document.getElementById('memory-status-pill'),
  memoryStage: document.getElementById('memory-stage'),
  memoryFeedback: document.getElementById('memory-feedback'),
  btnMemoryPlay: document.getElementById('btn-memory-play'),

  // Painel de Evolução & Impressão PDF
  btnProgressBack: document.getElementById('btn-progress-back'),
  progressExpedition: document.getElementById('progress-expedition'),
  progressNextDestination: document.getElementById('progress-next-destination'),
  progressKpis: document.getElementById('progress-kpis'),
  progressChart: document.getElementById('progress-chart'),
  progressHistory: document.getElementById('progress-history'),
  btnPrintCard: document.getElementById('btn-print-card'),
  btnExportJson: document.getElementById('btn-export-json'),
  inputImportJson: document.getElementById('input-import-json'),

  printMeta: document.getElementById('print-meta'),
  printStats: document.getElementById('print-stats'),
  printPrompts: document.getElementById('print-prompts'),
};

function showScreen(name) {
  stopSpeaking();
  if (name !== 'memory') {
    cancelMemorySequence();
  }
  if (name !== 'game') {
    clearInterval(breathTimer);
  }
  Object.entries(screens).forEach(([key, node]) => {
    node.classList.toggle('screen--active', key === name);
  });
  const showTopbar = ['prep', 'summary', 'memory', 'progress'].includes(name);
  el.topbar.hidden = !showTopbar;
}

function openModal(modalNode, focusTarget = null) {
  openAccessibleModal(modalNode, focusTarget);
}

function closeModal(modalNode) {
  closeAccessibleModal(modalNode);
}

function isAnyModalOpen() {
  return (
    (el.modalSettings && !el.modalSettings.hidden) ||
    (el.modalCrew && !el.modalCrew.hidden) ||
    (el.overlayPause && !el.overlayPause.hidden) ||
    (el.overlayRule && !el.overlayRule.hidden)
  );
}

function renderCrewLists() {
  const list = appState.registry.list || [];
  el.crewExistingWrap.hidden = list.length === 0;
  [el.crewListHome, el.crewListModal].forEach((container) => {
    if (!container) return;
    container.innerHTML = '';
    list.forEach((member) => {
      const prof = AGE_PROFILES[member.data.ageId] || AGE_PROFILES.kids;
      const isCurrent = appState.activeCrew && appState.activeCrew.id === member.id;

      const row = document.createElement('div');
      row.className = 'crew-card-row';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `crew-card${isCurrent ? ' crew-card--active' : ''}`;

      const left = document.createElement('div');
      left.className = 'crew-card__left';

      const avatarEl = document.createElement('span');
      avatarEl.className = 'crew-card__avatar';
      avatarEl.textContent = member.avatar;

      const info = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = member.alias;
      const meta = document.createElement('div');
      meta.className = 'crew-card__meta';
      meta.textContent = `${prof.label} · Fase ${member.data.currentStage || 1}`;
      info.append(strong, meta);

      left.append(avatarEl, info);

      const status = document.createElement('span');
      status.textContent = isCurrent ? 'Ativo' : 'Entrar →';

      btn.append(left, status);
      btn.addEventListener('click', () => {
        activateCrewById(member.id);
        closeModal(el.modalCrew);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn-crew-delete';
      delBtn.textContent = '🗑️';
      delBtn.title = `Excluir dados locais de ${member.alias}`;
      delBtn.setAttribute('aria-label', `Excluir tripulante ${member.alias} e seus dados locais`);
      delBtn.addEventListener('click', () => {
        const confirmed = window.confirm(
          `Excluir o tripulante "${member.alias}" e apagar todos os seus dados salvos neste aparelho?`
        );
        if (!confirmed) return;
        const removed = removeCrewMember(appState.registry, member.id);
        if (!removed.ok) return;
        setRegistry(removed.registry);
        persistRegistry();
        renderCrewLists();
        if (!appState.activeCrew) {
          closeModal(el.modalCrew);
          showScreen('age');
        } else if (isCurrent) {
          closeModal(el.modalCrew);
          syncActiveCrewToUI();
        }
      });

      row.append(btn, delBtn);
      container.appendChild(row);
    });
  });
}

function renderPilotPickerHome() {
  if (!el.pilotPickerHome) return;
  el.pilotPickerHome.innerHTML = '';
  PILOT_OPTIONS.forEach((opt) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'craft-chip';
    btn.setAttribute('aria-pressed', String(opt.id === selectedHomePilotId));
    btn.textContent = `${opt.avatar} ${opt.id === 'none' ? 'Nave Limpa' : opt.label}`;
    btn.addEventListener('click', () => {
      selectedHomePilotId = opt.id;
      homePilotTouched = true;
      renderPilotPickerHome();
    });
    el.pilotPickerHome.appendChild(btn);
  });
}

function renderAgeSelector() {
  renderCrewLists();
  renderPilotPickerHome();
  el.ageGrid.innerHTML = '';
  Object.values(AGE_PROFILES).forEach((profile) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'age-card';
    btn.dataset.ageId = profile.id;
    btn.setAttribute('aria-pressed', String(pendingAgeId === profile.id));
    const badgeSpan = document.createElement('span');
    badgeSpan.className = 'age-card__badge';
    badgeSpan.textContent = profile.badge;
    const labelSpan = document.createElement('span');
    labelSpan.className = 'age-card__label';
    labelSpan.textContent = profile.label;
    const descSpan = document.createElement('span');
    descSpan.className = 'age-card__desc';
    descSpan.textContent = profile.subtitle;
    btn.append(badgeSpan, labelSpan, descSpan);
    btn.addEventListener('click', () => {
      pendingAgeId = profile.id;
      el.ageGrid.querySelectorAll('.age-card').forEach((card) => {
        card.setAttribute('aria-pressed', String(card.dataset.ageId === pendingAgeId));
      });
      if (el.btnCreateCrew) {
        el.btnCreateCrew.disabled = false;
      }
    });
    el.ageGrid.appendChild(btn);
  });
  if (el.btnCreateCrew) {
    el.btnCreateCrew.disabled = !pendingAgeId;
  }
}

if (el.btnCreateCrew) {
  el.btnCreateCrew.addEventListener('click', () => {
    if (!pendingAgeId) return;
    const chosen = pendingAgeId;
    pendingAgeId = null;
    el.btnCreateCrew.disabled = true;
    el.ageGrid?.querySelectorAll('.age-card').forEach((card) => {
      card.setAttribute('aria-pressed', 'false');
    });
    createAndEnterCrew(chosen);
  });
}

function showFreshCuriosity(mode) {
  const profileId = appState.currentProfile ? appState.currentProfile.id : appState.store.selectedAge || 'kids';
  const item = pickCuriosity({
    interests: appState.store.interests,
    profileId,
    seenIds: appState.store.seenCuriosities,
  });
  if (item.poolExhausted) {
    appState.store.seenCuriosities = [item.id];
    persistRegistry();
  } else if (!appState.store.seenCuriosities.includes(item.id)) {
    appState.store.seenCuriosities.push(item.id);
    if (appState.store.seenCuriosities.length > 30) appState.store.seenCuriosities.shift();
    persistRegistry();
  }
  const titleText = `${item.topicIcon} Descoberta · ${item.topicLabel}`;
  const ttsOk = isTtsSupported();

  if (mode === 'map') {
    lastMapCuriosityText = item.text;
    el.mapCuriosityBox.hidden = false;
    el.mapCuriosityTitle.textContent = titleText;
    el.mapCuriosityText.textContent = item.text;
    el.btnSpeakMapCuriosity.hidden = !ttsOk;
  } else {
    lastSummaryCuriosityText = item.text;
    el.summaryCuriosity.hidden = false;
    el.summaryCuriosityTitle.textContent = titleText;
    el.summaryCuriosityText.textContent = item.text;
    el.btnSpeakSummaryCuriosity.hidden = !ttsOk;
  }
}

el.btnSpeakMapCuriosity.addEventListener('click', () => {
  if (lastMapCuriosityText) speakPtBr(lastMapCuriosityText);
});

el.btnSpeakSummaryCuriosity.addEventListener('click', () => {
  if (lastSummaryCuriosityText) speakPtBr(lastSummaryCuriosityText);
});

function renderInterests() {
  el.interestsGrid.innerHTML = '';
  INTEREST_TOPICS.forEach((topic) => {
    const active = appState.store.interests.includes(topic.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'interest-chip';
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = `${topic.icon} ${topic.label}`;
    btn.addEventListener('click', () => {
      const idx = appState.store.interests.indexOf(topic.id);
      if (idx >= 0) {
        if (appState.store.interests.length > 1) {
          appState.store.interests.splice(idx, 1);
        }
      } else {
        if (appState.store.interests.length >= 3) {
          appState.store.interests.shift();
        }
        appState.store.interests.push(topic.id);
      }
      persistRegistry();
      renderInterests();
    });
    el.interestsGrid.appendChild(btn);
  });
}

function getActivePilotId() {
  if (appState.store.preferences.pilotId) return appState.store.preferences.pilotId;
  return getPilotIdForAvatar(appState.activeCrew?.avatar, appState.currentProfile?.id || 'kids');
}

function applyPilotSelection(pilotId) {
  appState.store.preferences.pilotId = pilotId;
  const opt = getPilotOption(pilotId);
  if (appState.activeCrew) {
    appState.activeCrew.avatar = opt.avatar;
    el.prepAgeBadge.textContent = `${appState.activeCrew.avatar} ${appState.activeCrew.alias} · F${appState.store.currentStage}`;
  }
  if (el.selectPilot) el.selectPilot.value = pilotId;
  persistRegistry();
}

function renderWorldMap() {
  const maxStage = appState.store.currentStage;
  const maxWorld = getWorldNumberForStage(maxStage);
  appState.viewedWorld = Math.max(1, Math.min(maxWorld, appState.viewedWorld));
  if (!canSelectStage(appState.selectedStage, maxStage)) {
    appState.selectedStage = maxStage;
  }

  const worldMeta = getWorldMeta(appState.viewedWorld);
  const nodes = getWorldNodes(appState.viewedWorld, maxStage);

  el.worldTitle.textContent = `Mundo ${worldMeta.worldNumber} · ${worldMeta.name}`;
  el.worldMapBoard.style.background = worldMeta.bg;
  el.btnWorldPrev.disabled = appState.viewedWorld <= 1;
  el.btnWorldNext.disabled = appState.viewedWorld >= maxWorld;

  el.worldMapSvg.textContent = '';
  const svgNs = 'http://www.w3.org/2000/svg';
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const unlockedEdge = b.status !== 'locked';
    const line = document.createElementNS(svgNs, 'line');
    line.setAttribute('x1', String(a.x));
    line.setAttribute('y1', String(a.y));
    line.setAttribute('x2', String(b.x));
    line.setAttribute('y2', String(b.y));
    line.setAttribute('stroke', unlockedEdge ? worldMeta.accent : 'rgba(148, 163, 184, 0.45)');
    line.setAttribute('stroke-width', unlockedEdge ? '3.2' : '2.2');
    line.setAttribute('stroke-dasharray', unlockedEdge ? '0' : '4 3');
    line.setAttribute('stroke-linecap', 'round');
    el.worldMapSvg.appendChild(line);
  }

  el.worldMapNodes.innerHTML = '';
  const avatarTarget = nodes.find((n) => n.stage === appState.selectedStage) || nodes[0];

  nodes.forEach((node) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isSelected = node.stage === appState.selectedStage;
    btn.className = `map-node map-node--${node.status}${isSelected ? ' map-node--selected' : ''}`;
    if (isSelected) {
      btn.setAttribute('aria-current', 'step');
    }
    btn.style.left = `${node.x}%`;
    btn.style.top = `${node.y}%`;
    btn.disabled = node.status === 'locked';
    btn.setAttribute(
      'aria-label',
      `Fase ${node.stage}${node.status === 'locked' ? ' (bloqueada)' : ''}`
    );
    btn.textContent =
      node.status === 'locked'
        ? '🔒'
        : node.isBossMilestone
          ? `★${node.stage}`
          : String(node.stage);

    if (node.status !== 'locked') {
      btn.addEventListener('click', () => {
        appState.selectedStage = node.stage;
        audio.playZoneHit();
        renderStagePrep();
      });
    }
    el.worldMapNodes.appendChild(btn);
  });

  el.worldMapAvatar.textContent = getPilotOption(getActivePilotId()).avatar;
  el.worldMapAvatar.style.left = `${avatarTarget.x}%`;
  el.worldMapAvatar.style.top = `${avatarTarget.y}%`;
  el.worldMapAvatar.hidden = !nodes.some((n) => n.stage === appState.selectedStage);
}

function updateDosagePill() {
  if (!appState.currentProfile || !el.dailyDosagePill) return;
  const minsToday = getTodayMinutes(appState.store);
  const limit = Number(appState.store.preferences?.dailyLimitMin) || appState.currentProfile.dailyLimitMin;
  el.dailyDosagePill.textContent = `${minsToday} / ${limit} min hoje`;
}

function renderStagePrep() {
  renderWorldMap();
  updateDosagePill();
  const custom = resolveMissionCustomization({
    stage: appState.selectedStage,
    currentStage: appState.store.currentStage,
    selectedBiomeId: appState.store.preferences.selectedBiomeId || null,
    selectedCraftId: appState.store.preferences.craftSkinId || 'classic',
    profileId: appState.currentProfile?.id || 'kids',
  });
  const stageCfg = custom.stageConfig;
  const isReplay = appState.selectedStage < appState.store.currentStage;
  el.stageTitle.textContent = stageCfg.title;
  el.stageUnlockPreview.textContent = isReplay
    ? '✅ Concluída (pode rejogar)'
    : `🎁 ${stageCfg.unlock.label}`;
  el.stageDesc.textContent = stageCfg.description;
  el.btnStartMission.textContent = `▶ Jogar Fase ${stageCfg.stage} →`;

  const unlockedBiomes = custom.unlockedBiomes;
  el.selectBiome.innerHTML = '';
  BIOMES.forEach((b) => {
    const isUnlocked = unlockedBiomes.includes(b.id);
    const isOriginal = b.id === custom.originalBiome;
    const opt = document.createElement('option');
    opt.value = b.id;
    opt.disabled = !isUnlocked;
    opt.textContent = isUnlocked
      ? isOriginal
        ? `${b.name} (original do mundo)`
        : b.name
      : `🔒 ${b.name}`;
    el.selectBiome.appendChild(opt);
  });
  el.selectBiome.value = custom.selectedBiome;
  if (el.btnSettingsRestoreBiome) {
    el.btnSettingsRestoreBiome.hidden = !custom.isUsingCustomBiome;
  }

  const unlockedCrafts = custom.unlockedCrafts;
  el.selectCraft.innerHTML = '';
  CRAFT_SKINS.forEach((skin) => {
    const isUnlocked = unlockedCrafts.some((u) => u.id === skin.id);
    const opt = document.createElement('option');
    opt.value = skin.id;
    opt.disabled = !isUnlocked;
    opt.textContent = isUnlocked ? skin.name : `🔒 ${skin.name} (F${skin.unlockedAtStage})`;
    el.selectCraft.appendChild(opt);
  });
  const activeSkinId = custom.selectedCraft.id;
  el.selectCraft.value = activeSkinId;

  const activePilotId = getActivePilotId();
  if (el.selectPilot) {
    el.selectPilot.innerHTML = '';
    PILOT_OPTIONS.forEach((optItem) => {
      const opt = document.createElement('option');
      opt.value = optItem.id;
      opt.textContent = `${optItem.avatar} ${optItem.label}`;
      el.selectPilot.appendChild(opt);
    });
    el.selectPilot.value = activePilotId;
  }

  if (el.quickPilotChips) {
    el.quickPilotChips.innerHTML = '';
    PILOT_OPTIONS.forEach((optItem) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'craft-chip';
      btn.setAttribute('aria-pressed', String(optItem.id === activePilotId));
      btn.textContent = `${optItem.avatar} ${optItem.id === 'none' ? 'Nave Limpa' : optItem.label}`;
      btn.addEventListener('click', () => {
        applyPilotSelection(optItem.id);
        audio.playZoneHit();
        renderStagePrep();
      });
      el.quickPilotChips.appendChild(btn);
    });
  }

  // Seletor rápido de nave direto no mapa quando há > 1 nave desbloqueada (qualquer fase disponível)
  if (unlockedCrafts.length > 1) {
    el.quickCraftBar.hidden = false;
    el.quickCraftChips.innerHTML = '';
    unlockedCrafts.forEach((skin) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'craft-chip';
      btn.setAttribute('aria-pressed', String(skin.id === activeSkinId));
      const dot = document.createElement('span');
      dot.className = 'craft-dot';
      dot.style.background = skin.trim;
      const lbl = document.createElement('span');
      lbl.textContent = skin.name;
      btn.appendChild(dot);
      btn.appendChild(lbl);
      btn.addEventListener('click', () => {
        setCustomCraft(appState.store, skin.id, unlockedCrafts);
        el.selectCraft.value = skin.id;
        persistRegistry();
        audio.playZoneHit();
        renderStagePrep();
      });
      el.quickCraftChips.appendChild(btn);
    });
  } else {
    el.quickCraftBar.hidden = true;
  }

  // Seletor rápido de bioma desbloqueado antes de qualquer fase disponível
  if (el.quickBiomeBar && el.quickBiomeChips) {
    if (unlockedBiomes.length > 1) {
      el.quickBiomeBar.hidden = false;
      el.quickBiomeChips.innerHTML = '';
      BIOMES.filter((b) => unlockedBiomes.includes(b.id)).forEach((b) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'craft-chip';
        btn.setAttribute('aria-pressed', String(b.id === custom.selectedBiome));
        btn.textContent = b.id === custom.originalBiome ? `${b.name} ★` : b.name;
        btn.addEventListener('click', () => {
          if (b.id === custom.originalBiome) {
            restoreOriginalBiome(appState.store);
          } else {
            setCustomBiome(appState.store, b.id, unlockedBiomes, BIOME_ID_TO_INDEX);
          }
          persistRegistry();
          audio.playZoneHit();
          renderStagePrep();
        });
        el.quickBiomeChips.appendChild(btn);
      });
      if (el.btnRestoreOriginalBiome) {
        el.btnRestoreOriginalBiome.hidden = !custom.isUsingCustomBiome;
      }
    } else {
      el.quickBiomeBar.hidden = true;
    }
  }
}

function applyAgeProfileTheme() {
  const id = appState.currentProfile ? appState.currentProfile.id : 'kids';
  document.body.dataset.ageProfile = id;
  if (el.legacyAgeBanner) {
    el.legacyAgeBanner.hidden = !(appState.store && appState.store.ageId === 'adults' && appState.store.ageConfirmed === false);
  }
}

function handleLegacyAgeConfirmation(chosenAgeId) {
  if (!appState.activeCrew) return;
  appState.activeCrew.data = confirmLegacyAgeProfile(appState.activeCrew.data, chosenAgeId);
  refreshActiveState();
  persistRegistry();
  applyAgeProfileTheme();
  el.prepAgeBadge.textContent = `${appState.activeCrew.avatar} ${appState.activeCrew.alias} · F${appState.store.currentStage}`;
  renderCrewLists();
  renderStagePrep();
}

el.btnConfirmAdult?.addEventListener('click', () => handleLegacyAgeConfirmation('adults'));
el.btnSwitchTeenPlus?.addEventListener('click', () => handleLegacyAgeConfirmation('teens_plus'));

function nearestSupportedDailyLimit(val, fallback) {
  const validLimits = [10, 15, 20, 25, 30];
  const num = Number(val);
  if (!Number.isFinite(num)) return validLimits.includes(fallback) ? fallback : 15;
  return validLimits.reduce((best, cur) =>
    Math.abs(cur - num) < Math.abs(best - num) ? cur : best
  );
}

let sessionGentleOverride = null;
let lastDailyTipIndex = -1;

const DURATION_LABELS = {
  60: '1 min (teste rápido)',
  180: '3 min (recomendado)',
  240: '4 min (foco estendido)',
  300: '5 min (sessão longa)',
};

function syncDurationOptionsForProfile() {
  if (!el.selectDuration || !appState.currentProfile) return;
  const allowed = appState.currentProfile.allowedDurationsSec || [60, 180, 240, 300];
  el.selectDuration.textContent = '';
  allowed.forEach((sec) => {
    const opt = document.createElement('option');
    opt.value = String(sec);
    opt.textContent = DURATION_LABELS[sec] || `${Math.round(sec / 60)} min`;
    el.selectDuration.appendChild(opt);
  });
  const saved = Number(appState.store.preferences.durationSec);
  const resolved = allowed.includes(saved)
    ? saved
    : saved > Math.max(...allowed)
      ? Math.max(...allowed)
      : appState.currentProfile.defaultDurationSec;
  appState.store.preferences.durationSec = resolved;
  el.selectDuration.value = String(resolved);
}

function syncPreferencesToDom() {
  if (!appState.currentProfile || !appState.store) return;
  const lowStim = Boolean(appState.store.preferences.lowStim);
  document.body.dataset.lowStim = String(lowStim);

  el.prepAgeBadge.textContent = appState.activeCrew
    ? `${appState.activeCrew.avatar} ${appState.activeCrew.alias} · F${appState.store.currentStage}`
    : `${appState.currentProfile.badge}`;
  syncDurationOptionsForProfile();
  if (el.selectDailyLimit) {
    const normalizedLimit = nearestSupportedDailyLimit(
      appState.store.preferences.dailyLimitMin,
      appState.currentProfile.dailyLimitMin
    );
    appState.store.preferences.dailyLimitMin = normalizedLimit;
    el.selectDailyLimit.value = String(normalizedLimit);
  }
  el.chkLowStim.checked = lowStim;
  el.chkTilt.checked = Boolean(appState.store.preferences.tiltEnabled);
  audio.setMuted(Boolean(appState.store.preferences.muted));
  if (el.btnLowStimToggle) {
    el.btnLowStimToggle.setAttribute('aria-pressed', String(lowStim));
  }
  if (el.btnMuteToggle) {
    el.btnMuteToggle.setAttribute('aria-pressed', String(Boolean(appState.store.preferences.muted)));
    el.btnMuteToggle.textContent = appState.store.preferences.muted ? '🔇' : '🔊';
  }
}

function syncActiveCrewToUI() {
  refreshActiveState();
  if (!appState.currentProfile) {
    appState.currentProfile = AGE_PROFILES.kids;
  }
  sessionGentleOverride = null;

  syncPreferencesToDom();

  const hour = new Date().getHours();
  el.sleepHygieneBanner.hidden = !(hour >= 21 || hour < 5);
  if (el.energyWelcomeLead && appState.currentProfile.copy?.welcomeTitle) {
    el.energyWelcomeLead.textContent = `${appState.currentProfile.copy.welcomeTitle} Isso ajusta o conforto da tela para você.`;
  }
  if (el.energyGentleSuggestion) {
    el.energyGentleSuggestion.hidden = true;
  }

  applyAgeProfileTheme();
  renderCrewLists();
  renderEnergyChoices();
  showScreen('energy');
}

function createAndEnterCrew(ageId) {
  const alias = el.inputCrewAlias ? el.inputCrewAlias.value : '';
  const pilotId =
    (ageId === 'adults' || ageId === 'teens_plus') && !homePilotTouched
      ? 'none'
      : selectedHomePilotId;
  const res = addCrewMember(appState.registry, { alias, ageId, pilotId });
  if (!res.ok) {
    showToast(res.reason, { type: 'alert' });
    return;
  }
  setRegistry(res.registry);
  if (el.inputCrewAlias) el.inputCrewAlias.value = '';
  homePilotTouched = false;
  persistRegistry();
  syncActiveCrewToUI();
}

function activateCrewById(crewId) {
  const res = switchCrewMember(appState.registry, crewId);
  if (!res) return;
  setRegistry(res.registry);
  persistRegistry();
  syncActiveCrewToUI();
}

function proceedFromEnergyCheckIn() {
  if (el.energyGentleSuggestion) el.energyGentleSuggestion.hidden = true;
  syncPreferencesToDom();
  persistRegistry();
  audio.playZoneHit();
  renderInterests();
  renderStagePrep();
  showScreen('prep');
}

el.btnEnergyAcceptGentle?.addEventListener('click', () => {
  sessionGentleOverride = { durationSec: 60, speedMultiplier: 0.9 };
  proceedFromEnergyCheckIn();
});

el.btnEnergyKeepNormal?.addEventListener('click', () => {
  sessionGentleOverride = null;
  proceedFromEnergyCheckIn();
});

function renderEnergyChoices() {
  el.energyGrid.textContent = '';
  ENERGY_STATES.forEach((st) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'energy-btn';
    btn.setAttribute('aria-pressed', String(st.id === selectedEnergy));
    const iconSpan = document.createElement('span');
    iconSpan.className = 'energy-btn__icon';
    iconSpan.setAttribute('aria-hidden', 'true');
    iconSpan.textContent = st.icon;
    const labelSpan = document.createElement('span');
    labelSpan.textContent = st.label;
    btn.append(iconSpan, labelSpan);
    btn.addEventListener('click', () => {
      selectedEnergy = st.id;
      sessionGentleOverride = null;
      // Ativa baixo estímulo quando sugerido pelo estado de energia ou pelo banner noturno (21h–5h); nunca desliga preferência já salva
      if (st.suggestLowStim || (el.sleepHygieneBanner && !el.sleepHygieneBanner.hidden)) {
        appState.store.preferences.lowStim = true;
      }
      if (st.suggestLowStim && el.energyGentleSuggestion) {
        syncPreferencesToDom();
        persistRegistry();
        el.energyGentleSuggestion.hidden = false;
        el.btnEnergyAcceptGentle?.focus();
        return;
      }
      proceedFromEnergyCheckIn();
    });
    el.energyGrid.appendChild(btn);
  });
}

function renderPrepControls() {
  renderEnergyChoices();
  renderInterests();
  renderStagePrep();
}

el.btnOpenSettings.addEventListener('click', () => {
  renderStagePrep();
  syncPreferencesToDom();
  openModal(el.modalSettings, el.btnCloseSettings);
});

if (el.chkTilt) {
  el.chkTilt.addEventListener('change', async () => {
    if (!el.chkTilt.checked) return;
    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') {
          el.chkTilt.checked = false;
        }
      } catch {
        el.chkTilt.checked = false;
      }
    }
  });
}

el.btnCloseSettings.addEventListener('click', () => {
  appState.store.preferences.lowStim = el.chkLowStim.checked;
  appState.store.preferences.tiltEnabled = el.chkTilt.checked;
  const stageCfg = getStageConfig(appState.selectedStage);
  const unlockedBiomes = getUnlockedBiomeIds(appState.store.currentStage);
  const chosenBiomeId = el.selectBiome.value;
  if (!chosenBiomeId || chosenBiomeId === stageCfg.originalBiome) {
    restoreOriginalBiome(appState.store);
  } else {
    setCustomBiome(appState.store, chosenBiomeId, unlockedBiomes, BIOME_ID_TO_INDEX);
  }
  const unlockedCrafts = getUnlockedCraftSkins(appState.store.currentStage);
  setCustomCraft(appState.store, el.selectCraft.value || 'classic', unlockedCrafts);
  if (el.selectPilot && el.selectPilot.value) {
    applyPilotSelection(el.selectPilot.value);
  }
  appState.store.preferences.durationSec =
    Number(el.selectDuration.value) || appState.currentProfile.defaultDurationSec;
  if (el.selectDailyLimit) {
    const parsedLimit = Number(el.selectDailyLimit.value);
    if (Number.isFinite(parsedLimit) && parsedLimit >= 5 && parsedLimit <= 60) {
      appState.store.preferences.dailyLimitMin = parsedLimit;
    }
  }
  syncPreferencesToDom();
  persistRegistry();
  renderStagePrep();
  closeModal(el.modalSettings);
});

if (el.btnRestoreOriginalBiome) {
  el.btnRestoreOriginalBiome.addEventListener('click', () => {
    restoreOriginalBiome(appState.store);
    persistRegistry();
    audio.playZoneHit();
    renderStagePrep();
  });
}

if (el.btnSettingsRestoreBiome) {
  el.btnSettingsRestoreBiome.addEventListener('click', () => {
    restoreOriginalBiome(appState.store);
    persistRegistry();
    audio.playZoneHit();
    const stageCfg = getStageConfig(appState.selectedStage);
    if (el.selectBiome) {
      el.selectBiome.value = stageCfg.originalBiome;
    }
    el.btnSettingsRestoreBiome.hidden = true;
  });
}

el.modalSettings.addEventListener('click', (e) => {
  if (e.target === el.modalSettings) {
    el.btnCloseSettings.click();
  }
});

el.btnWorldPrev.addEventListener('click', () => {
  if (appState.viewedWorld > 1) {
    appState.viewedWorld -= 1;
    renderWorldMap();
  }
});

el.btnWorldNext.addEventListener('click', () => {
  const maxWorld = getWorldNumberForStage(appState.store.currentStage);
  if (appState.viewedWorld < maxWorld) {
    appState.viewedWorld += 1;
    renderWorldMap();
  }
});

el.btnPeekCuriosity.addEventListener('click', () => {
  audio.playZoneHit();
  showFreshCuriosity('map');
});

function updateDosageBanner(targetNode) {
  if (!appState.currentProfile) return;
  const minsToday = getTodayMinutes(appState.store);
  const limit = Number(appState.store.preferences?.dailyLimitMin) || appState.currentProfile.dailyLimitMin;
  if (minsToday >= limit) {
    targetNode.className = 'dosage-banner dosage-banner--limit';
    targetNode.textContent = `Você já treinou ${minsToday} min hoje (meta saudável: ${limit} min/dia). Que tal descansar os olhos e voltar amanhã?`;
  } else {
    targetNode.className = 'dosage-banner';
    targetNode.textContent = `Tempo focado hoje: ${minsToday} min de ${limit} min recomendados (teto gentil contra cansaço).`;
  }
}

function renderHudTarget(specimen) {
  const ctx = el.hudTargetIcon.getContext('2d');
  ctx.clearRect(0, 0, 32, 32);
  drawSpecimenShape(ctx, specimen, 16, 16, 11, false);
  el.hudTargetName.textContent = specimen.name;
}

function updateRuleSpecimenSelection(targetId) {
  const nodes = el.ruleSpecimens.querySelectorAll('[data-specimen-id]');
  nodes.forEach((item, idx) => {
    const spec = SPECIMENS[idx];
    if (!spec) return;
    const isTarget = spec.id === targetId;
    if (item.tagName === 'BUTTON') {
      item.setAttribute('aria-pressed', String(isTarget));
    }
    item.classList.toggle('specimen-item--target', isTarget);
    const cvs = item.querySelector('canvas');
    if (cvs) {
      const ctx = cvs.getContext('2d');
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      drawSpecimenShape(ctx, spec, 46, 46, 26, isTarget);
    }
    const lbl = item.querySelector('span');
    if (lbl) {
      lbl.textContent = isTarget ? `${spec.name} (ALVO)` : spec.name;
    }
  });
}

function showRuleOverlay(title, subtitle, targetSpecimen, selectable = false) {
  el.ruleTitle.textContent = title;
  el.ruleSubtitle.textContent = subtitle;
  el.ruleSpecimens.innerHTML = '';

  SPECIMENS.forEach((spec, idx) => {
    const isTarget = spec.id === targetSpecimen.id;
    const item = document.createElement(selectable ? 'button' : 'div');
    item.dataset.specimenId = spec.id;
    if (selectable) {
      item.type = 'button';
      item.setAttribute('aria-pressed', String(isTarget));
    }
    item.className = `specimen-item${isTarget ? ' specimen-item--target' : ''}${
      selectable ? ' specimen-item--selectable' : ''
    }`;

    const cvs = document.createElement('canvas');
    cvs.width = 92;
    cvs.height = 92;
    const ctx = cvs.getContext('2d');
    drawSpecimenShape(ctx, spec, 46, 46, 26, isTarget);

    const lbl = document.createElement('span');
    lbl.textContent = isTarget ? `${spec.name} (ALVO)` : spec.name;

    item.appendChild(cvs);
    item.appendChild(lbl);

    if (selectable) {
      item.addEventListener('click', () => {
        if (engine) {
          engine.setTargetIndex(idx);
          audio.playZoneHit();
          renderHudTarget(spec);
          updateRuleSpecimenSelection(spec.id);
        }
      });
    }

    el.ruleSpecimens.appendChild(item);
  });

  openModal(el.overlayRule, el.btnRuleContinue);
}

function startMission() {
  if (!appState.currentProfile) return;

  appState.store.preferences.durationSec =
    Number(appState.store.preferences.durationSec) || appState.currentProfile.defaultDurationSec;
  syncPreferencesToDom();

  const custom = resolveMissionCustomization({
    stage: appState.selectedStage,
    currentStage: appState.store.currentStage,
    selectedBiomeId: appState.store.preferences.selectedBiomeId || null,
    selectedCraftId: appState.store.preferences.craftSkinId || 'classic',
    profileId: appState.currentProfile.id,
  });
  appState.store.preferences.biomeIndex = custom.selectedBiomeIndex;
  appState.store.preferences.craftSkinId = custom.selectedCraft.id;
  persistRegistry();

  const stageConfig = custom.stageConfig;
  const craftSkin = custom.selectedCraft;
  const isReplayStage = appState.selectedStage < appState.store.currentStage;
  const effectiveDurationSec = sessionGentleOverride?.durationSec || appState.store.preferences.durationSec;
  const speedStartMultiplier =
    sessionGentleOverride?.speedMultiplier ||
    appState.store.preferences.adaptiveBaselineScale ||
    1.0;
  sessionGentleOverride = null;

  audio.setMuted(Boolean(appState.store.preferences.muted));
  el.btnLowStimToggle.setAttribute('aria-pressed', String(Boolean(appState.store.preferences.lowStim)));
  el.btnMuteToggle.setAttribute('aria-pressed', String(Boolean(appState.store.preferences.muted)));
  el.btnMuteToggle.textContent = appState.store.preferences.muted ? '🔇' : '🔊';

  showScreen('game');

  const guidePrefix =
    (appState.currentProfile.id === 'kids' || appState.currentProfile.id === 'teens') && appState.currentProfile.guideName
      ? `${appState.currentProfile.guideName}: `
      : '';

  if (engine) engine.destroy();
  engine = new FocusGameEngine(el.canvas, {
    profile: appState.currentProfile,
    stageConfig,
    craftSkin,
    pilotId: getActivePilotId(),
    avatar: appState.activeCrew?.avatar,
    worldNumber: getWorldNumberForStage(appState.selectedStage),
    selectedBiomeId: custom.selectedBiome,
    biomeIndex: custom.selectedBiomeIndex,
    durationSec: effectiveDurationSec,
    speedStartMultiplier,
    lowStim: appState.store.preferences.lowStim,
    tiltEnabled: appState.store.preferences.tiltEnabled,
    onInactivityPause: () => {
      openSafePause();
      showToast('Pausa segura ativada por inatividade. Retome quando quiser.', { type: 'status' });
    },
    onPhaseChange: (phase, payload) => {
      if (phase === 'tutorial1') {
        el.hudTargetPill.hidden = true;
        el.hudPacePill.hidden = true;
        el.btnTarget.hidden = true;
        el.tutorialBanner.hidden = false;
        el.tutorialBanner.textContent = `${guidePrefix}${appState.currentProfile.copy.step1}`;
      } else if (phase === 'intro2') {
        el.tutorialBanner.hidden = true;
        renderHudTarget(payload.target);
        showRuleOverlay(
          `${stageConfig.title} · Escolha seu foco:`,
          `${guidePrefix}${appState.currentProfile.copy.step2} Toque no símbolo que você quer focar nesta fase.`,
          payload.target,
          true
        );
      } else if (phase === 'mission') {
        el.overlayRule.hidden = true;
        el.tutorialBanner.hidden = true;
        el.hudTargetPill.hidden = false;
        el.hudPacePill.hidden = false;
        el.btnTarget.hidden = false;
        renderHudTarget(payload.target);
      } else if (phase === 'rule_switch') {
        renderHudTarget(payload.target);
        const switchTitle =
          payload.reason === 'boss'
            ? `Guardião sincronizado · Novo Foco!`
            : `${stageConfig.title} · Troca de Foco!`;
        const switchText =
          payload.reason === 'boss'
            ? `Sintonia concluída! ${appState.currentProfile.copy.ruleSwitch}`
            : appState.currentProfile.copy.ruleSwitch;
        showRuleOverlay(switchTitle, switchText, payload.target, false);
      }
    },
    onProgress: ({ pct, pace, bossLockOn, stage }) => {
      el.hudProgressFill.style.width = `${pct.toFixed(1)}%`;
      if (pace) {
        const stgTag = stage ? `F${stage} · ` : '';
        el.hudPacePill.textContent = bossLockOn
          ? `✨ SINTONIA ${stgTag}${pace.ratio.toFixed(1)}x`
          : `${stgTag}${pace.ratio.toFixed(1)}x`;
        el.hudPacePill.classList.toggle('pace-pill--turbo', Boolean(bossLockOn));
      }
    },
    onAutosave: (deltaSec) => {
      addPlayedSeconds(appState.store, deltaSec);
      persistRegistry();
    },
    onBanner: (text) => {
      if (el.hudLiveRegion && text) {
        el.hudLiveRegion.textContent = text;
      }
    },
    onComplete: (result) => {
      engine = null;
      const metCriteria = didMeetStageCompletionCriteria(result.summary, result.completedFully);
      let unlockedItem = null;
      if (metCriteria && stageConfig.stage === appState.store.currentStage) {
        const prevWorld = getWorldNumberForStage(appState.store.currentStage);
        unlockedItem = stageConfig.unlock;
        appState.store.currentStage = stageConfig.stage + 1;
        appState.selectedStage = appState.store.currentStage;
        const nextWorld = getWorldNumberForStage(appState.store.currentStage);
        appState.viewedWorld = nextWorld;
        // Restaura bioma original ao estrear um novo Mundo pela primeira vez (não sequestrar estreia)
        if (nextWorld > prevWorld) {
          restoreOriginalBiome(appState.store);
        }
        if (unlockedItem.type === 'badge' && !appState.store.badges.includes(unlockedItem.label)) {
          appState.store.badges.push(unlockedItem.label);
        }
        if (appState.activeCrew) {
          el.prepAgeBadge.textContent = `${appState.activeCrew.avatar} ${appState.activeCrew.alias} · F${appState.store.currentStage}`;
        }
      }
      updateAdaptiveBaseline(appState.store, result.summary, metCriteria);
      const recordedMeta = recordCompletedSessionWithMeta(appState.store, result);
      lastRecordedSessionId = recordedMeta.sessionId;
      persistRegistry();
      renderCelebration(result, stageConfig.title, unlockedItem, {
        isReplay: isReplayStage,
        metParticipationCriteria: metCriteria,
      });
      showScreen('celebration');
      el.celebrationTitle?.focus();
    },
  });

  engine.start();
}

let pendingSummaryState = null;
let lastRecordedSessionId = null;

function renderCelebration(
  result,
  stageTitle = '',
  unlockedItem = null,
  { isReplay = false, metParticipationCriteria = true } = {}
) {
  pendingSummaryState = { result, unlockedItem };
  const vm = buildCelebrationViewModel({
    profileId: result.profileId || appState.currentProfile.id,
    stage: result.stage,
    stageTitle,
    completedFully: result.completedFully,
    unlockedItem,
    bossCaptures: result.summary?.bossCaptures ?? 0,
    isReplay,
    metParticipationCriteria,
  });

  el.celebrationCard.dataset.kind = vm.kind;
  el.celebrationPill.textContent = vm.pill;
  el.celebrationTitle.textContent = vm.title;
  el.celebrationSubtitle.textContent = vm.subtitle;
  el.celebrationMeta.textContent = vm.meta;

  if (vm.guardianSrc) {
    el.celebrationGuardianWrap.hidden = false;
    el.celebrationGuardianImg.src = vm.guardianSrc;
    el.celebrationGuardianImg.alt = vm.guardianAlt;
  } else {
    el.celebrationGuardianWrap.hidden = true;
    el.celebrationGuardianImg.removeAttribute('src');
    el.celebrationGuardianImg.alt = '';
  }

  if (vm.unlockText) {
    el.celebrationUnlock.hidden = false;
    el.celebrationUnlock.textContent = vm.unlockText;
  } else {
    el.celebrationUnlock.hidden = true;
  }

  if (vm.nextDestination) {
    el.celebrationNext.hidden = false;
    el.celebrationNext.textContent = vm.nextDestination;
  } else {
    el.celebrationNext.hidden = true;
  }

  el.btnCelebrationSummary.textContent = vm.primaryActionLabel;
}

el.btnCelebrationSummary?.addEventListener('click', () => {
  if (!pendingSummaryState) return;
  renderSummary(pendingSummaryState.result, pendingSummaryState.unlockedItem);
  showScreen('summary');
});

el.btnCelebrationMap?.addEventListener('click', () => {
  renderStagePrep();
  showScreen('prep');
});

function renderSummary(result, unlockedItem = null) {
  const s = result.summary;
  const isVoluntary = result.completedFully === false;

  if (el.summaryPill) {
    el.summaryPill.textContent = isVoluntary
      ? 'Sessão encerrada'
      : appState.currentProfile.id === 'adults'
        ? 'Registro de atividade'
        : 'Missão concluída';
  }

  if (isVoluntary) {
    el.summaryTitle.textContent = 'Resumo da sessão encerrada';
    el.summarySubtitle.textContent =
      'Você parou no seu ritmo. Seu progresso anterior continua salvo localmente.';
  } else {
    el.summaryTitle.textContent = appState.currentProfile.copy.finishTitle;
    el.summarySubtitle.textContent = appState.currentProfile.copy.finishSubtitle;
  }
  const pickedTip = pickDailyTip(appState.currentProfile.id, lastDailyTipIndex);
  lastDailyTipIndex = pickedTip.index;
  el.summaryTip.textContent = pickedTip.text;

  if (el.summaryEduNote) {
    el.summaryEduNote.hidden = !(appState.currentProfile.showDPrime || appState.currentProfile.showReactionMs);
  }
  if (el.summaryMoodBox) {
    el.summaryMoodBox.hidden = !lastRecordedSessionId;
    el.summaryMoodBox.querySelectorAll('.mood-btn').forEach((b) => {
      b.setAttribute('aria-pressed', 'false');
    });
  }

  if (unlockedItem && !isVoluntary) {
    el.summaryUnlock.hidden = false;
    el.summaryUnlock.textContent = `✨ Desbloqueado: ${unlockedItem.label}! Você avançou para a Fase ${appState.store.currentStage} no Mapa.`;
  } else {
    el.summaryUnlock.hidden = true;
  }

  // Mostra uma Descoberta/Curiosidade curada ligada aos interesses do jogador!
  showFreshCuriosity('summary');

  const fmtPct = (v) => (typeof v === 'number' ? `${v}%` : 'Dados insuficientes');
  const navSub =
    typeof s.zonesTotal === 'number' && s.zonesTotal > 0
      ? `${s.zonesHit ?? 0} de ${s.zonesTotal} portais`
      : 'Sem portais observados';
  const targetSub =
    typeof s.targetsShown === 'number' && s.targetsShown > 0
      ? `${s.hits ?? 0} de ${s.targetsShown} alvos`
      : 'Sem alvos observados';
  const impulseSub =
    typeof s.distractorsShown === 'number' && s.distractorsShown > 0
      ? `${s.correctRejections ?? 0} de ${s.distractorsShown} distratores`
      : 'Sem distratores observados';

  const cards = [
    { val: fmtPct(s.navigationAccuracy), label: 'Fluxo na Trilha', sub: navSub },
    { val: fmtPct(s.selectiveAttention), label: 'Atenção Seletiva', sub: targetSub },
    { val: fmtPct(s.impulseControl), label: 'Controle do Impulso', sub: impulseSub },
    { val: `${s.peakSpeedRatio.toFixed(1)}x`, label: 'Pico de Ritmo', sub: 'Ajuste adaptativo da sessão' },
  ];

  if (s.bossCaptures > 0) {
    cards.push({ val: `${s.bossCaptures}`, label: 'Guardiões Alcançados', sub: 'Marcos concluídos na trilha' });
  }
  if (appState.currentProfile.showReactionMs && s.avgReactionMs !== null) {
    const rtSub =
      typeof s.rtVariabilityMs === 'number'
        ? `Tempo médio ao alvo (variação ±${s.rtVariabilityMs} ms)`
        : 'Tempo médio de resposta ao alvo';
    cards.push({ val: `${s.avgReactionMs} ms`, label: 'Tempo de Reação', sub: rtSub });
  }
  if (appState.currentProfile.id === 'adults' && s.dPrime !== null) {
    cards.push({
      val: `${s.dPrime.toFixed(2)}`,
      label: "Discriminação (d')",
      sub: 'Separação entre alvos e distratores (métrica educacional)',
    });
  }

  el.summaryMetrics.innerHTML = '';
  cards.forEach((c) => el.summaryMetrics.appendChild(buildMetricCardNode(c)));

  if (el.summaryReflectionBox) {
    const allowReflection =
      canUsePostSessionReflection(appState.currentProfile.id) && Boolean(lastRecordedSessionId);
    el.summaryReflectionBox.hidden = !allowReflection;
    if (allowReflection && el.inputAdultReflection) {
      el.inputAdultReflection.value = '';
      if (el.reflectionStatus) {
        el.reflectionStatus.textContent = 'Voluntário · 100% local e privado (18+)';
      }
    }
  }

  updateDosageBanner(el.summaryDosage);
}

el.btnSaveReflection?.addEventListener('click', () => {
  if (!appState.currentProfile || !canUsePostSessionReflection(appState.currentProfile.id) || !lastRecordedSessionId) {
    return;
  }
  const res = saveSessionReflection(
    appState.store,
    lastRecordedSessionId,
    el.inputAdultReflection ? el.inputAdultReflection.value : '',
    appState.currentProfile.id
  );
  if (res.ok) {
    persistRegistry();
    if (el.reflectionStatus) {
      el.reflectionStatus.textContent = res.reflection
        ? 'Nota salva localmente neste aparelho.'
        : 'Nota removida.';
    }
  }
});

function openSafePause() {
  if (!engine) return;
  engine.setPaused(true);
  openModal(el.overlayPause, el.btnResume);
  let inhale = true;
  el.breathLabel.textContent = 'Inspire devagar...';
  clearInterval(breathTimer);
  breathTimer = setInterval(() => {
    inhale = !inhale;
    el.breathLabel.textContent = inhale ? 'Inspire devagar...' : 'Solte o ar suavemente...';
  }, 4000);
}

function closeSafePause() {
  clearInterval(breathTimer);
  closeModal(el.overlayPause);
  if (engine) engine.setPaused(false);
}

// Eventos
el.btnChangeAge.addEventListener('click', () => {
  renderCrewLists();
  openModal(el.modalCrew, el.btnCloseCrew);
});
el.btnCloseCrew.addEventListener('click', () => {
  closeModal(el.modalCrew);
});
el.modalCrew.addEventListener('click', (e) => {
  if (e.target === el.modalCrew) closeModal(el.modalCrew);
});
el.btnNewCrewFromModal.addEventListener('click', () => {
  closeModal(el.modalCrew);
  pendingAgeId = null;
  selectedHomePilotId = 'raposa';
  homePilotTouched = false;
  renderCrewLists();
  renderAgeSelector();
  showScreen('age');
});
el.btnStartMission.addEventListener('click', startMission);
el.btnRuleContinue.addEventListener('click', () => {
  closeModal(el.overlayRule);
  if (engine) engine.continueFromOverlay();
});
el.btnPause.addEventListener('click', openSafePause);
el.btnResume.addEventListener('click', closeSafePause);
el.btnFinishEarly.addEventListener('click', () => {
  clearInterval(breathTimer);
  closeModal(el.overlayPause);
  if (engine) engine.finishEarly();
});

el.btnLowStimToggle.addEventListener('click', () => {
  appState.store.preferences.lowStim = !appState.store.preferences.lowStim;
  syncPreferencesToDom();
  persistRegistry();
  if (engine) engine.setLowStim(appState.store.preferences.lowStim);
  if (el.hudLiveRegion) {
    el.hudLiveRegion.textContent = appState.store.preferences.lowStim
      ? 'Modo Baixo Estímulo ativado.'
      : 'Modo Baixo Estímulo desativado.';
  }
});

el.btnMuteToggle.addEventListener('click', () => {
  appState.store.preferences.muted = !appState.store.preferences.muted;
  persistRegistry();
  audio.setMuted(appState.store.preferences.muted);
  el.btnMuteToggle.setAttribute('aria-pressed', String(appState.store.preferences.muted));
  el.btnMuteToggle.textContent = appState.store.preferences.muted ? '🔇' : '🔊';
  if (el.hudLiveRegion) {
    el.hudLiveRegion.textContent = appState.store.preferences.muted ? 'Som silenciado.' : 'Som ativado.';
  }
});

// Controles táteis / mouse / leitor de tela / switch nos botões direcionais
function bindHoldButton(btn, dir) {
  let lastPointerDownAt = 0;
  let pulseTimer = null;
  const start = (e) => {
    e.preventDefault();
    lastPointerDownAt = performance.now();
    if (pulseTimer) clearTimeout(pulseTimer);
    if (engine) engine.setButtonDirection(dir);
  };
  const stop = () => {
    if (engine) engine.setButtonDirection(0);
  };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
  // Suporte a leitores de tela e dispositivos switch (que ativam via click sem pointerdown)
  btn.addEventListener('click', () => {
    if (performance.now() - lastPointerDownAt < 350) return;
    if (!engine) return;
    engine.setButtonDirection(dir);
    if (pulseTimer) clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      if (engine) engine.setButtonDirection(0);
    }, 180);
  });
}
bindHoldButton(el.btnLeft, -1);
bindHoldButton(el.btnRight, 1);

let lastTargetPointerDownAt = 0;
el.btnTarget.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  lastTargetPointerDownAt = performance.now();
  if (engine) engine.triggerTargetAction();
});
el.btnTarget.addEventListener('click', () => {
  if (performance.now() - lastTargetPointerDownAt < 350) return;
  if (engine) engine.triggerTargetAction();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (el.modalSettings && !el.modalSettings.hidden) {
      e.preventDefault();
      el.btnCloseSettings.click();
      return;
    }
    if (el.modalCrew && !el.modalCrew.hidden) {
      e.preventDefault();
      closeModal(el.modalCrew);
      return;
    }
  }

  const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : '';
  const isFormControl = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';

  if (screens.prep.classList.contains('screen--active') && !isAnyModalOpen() && !isFormControl) {
    if (e.key === 'ArrowRight' && canSelectStage(appState.selectedStage + 1, appState.store.currentStage)) {
      appState.selectedStage += 1;
      appState.viewedWorld = getWorldNumberForStage(appState.selectedStage);
      audio.playZoneHit();
      renderStagePrep();
    } else if (e.key === 'ArrowLeft' && canSelectStage(appState.selectedStage - 1, appState.store.currentStage)) {
      appState.selectedStage -= 1;
      appState.viewedWorld = getWorldNumberForStage(appState.selectedStage);
      audio.playZoneHit();
      renderStagePrep();
    }
  }
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    if (screens.game.classList.contains('screen--active') && el.overlayRule.hidden) {
      if (el.overlayPause.hidden) openSafePause();
      else closeSafePause();
    }
  }
});

// Auto-Pausa Segura ao trocar de aba/app ou receber interrupção no celular
function handleAppBackgroundPause() {
  if (
    engine &&
    screens.game.classList.contains('screen--active') &&
    el.overlayRule.hidden &&
    el.overlayPause.hidden
  ) {
    openSafePause();
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) handleAppBackgroundPause();
});
window.addEventListener('blur', handleAppBackgroundPause);
window.addEventListener('pagehide', () => {
  if (engine && typeof engine.flushPendingAutosave === 'function') {
    engine.flushPendingAutosave();
  }
  persistRegistry();
});
window.addEventListener('beforeprint', () => {
  renderProgressPanel();
});

el.btnPlayAgain.addEventListener('click', () => {
  if (engine) {
    engine.destroy();
    engine = null;
  }
  renderStagePrep();
  showScreen('prep');
});

// === FASE 2: MINI-MODO MEMÓRIA DE TRABALHO ===
let memoryState = null;
let memoryLocked = true;
let memoryRunToken = 0;
const memoryTiles = new Map();

function cancelMemorySequence() {
  memoryRunToken += 1;
  memoryTiles.forEach((btn) => btn.classList.remove('memory-tile--lit'));
}

function openMemoryMode() {
  cancelMemorySequence();
  memoryState = createMemoryState(appState.currentProfile ? appState.currentProfile.id : 'kids');
  memoryLocked = true;
  el.memoryStatusPill.textContent = `Sequência de ${memoryState.sequenceLength}`;
  el.memoryFeedback.textContent = 'Toque em "Ver sequência" para começar.';
  el.btnMemoryPlay.disabled = false;
  el.btnMemoryPlay.textContent = 'Ver sequência';

  el.memoryStage.innerHTML = '';
  memoryTiles.clear();
  SPECIMENS.forEach((spec) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'memory-tile';
    btn.disabled = true;

    const cvs = document.createElement('canvas');
    cvs.width = 76;
    cvs.height = 76;
    drawSpecimenShape(cvs.getContext('2d'), spec, 38, 38, 22, false);

    const lbl = document.createElement('span');
    lbl.textContent = spec.name;

    btn.appendChild(cvs);
    btn.appendChild(lbl);
    btn.addEventListener('click', () => handleMemoryTileTap(spec.id));
    el.memoryStage.appendChild(btn);
    memoryTiles.set(spec.id, btn);
  });

  showScreen('memory');
}

function setMemoryTilesEnabled(enabled) {
  memoryLocked = !enabled;
  memoryTiles.forEach((btn) => {
    btn.disabled = !enabled;
  });
}

async function playMemorySequence() {
  if (!memoryState) return;
  const runToken = ++memoryRunToken;
  setMemoryTilesEnabled(false);
  el.btnMemoryPlay.disabled = true;

  const seq = generateMemoryRound(memoryState);
  el.memoryStatusPill.textContent = `Sequência de ${seq.length}`;
  el.memoryFeedback.textContent = 'Observe com calma...';

  for (let i = 0; i < seq.length; i += 1) {
    const spec = seq[i];
    const tile = memoryTiles.get(spec.id);
    await new Promise((r) => setTimeout(r, 320));
    if (runToken !== memoryRunToken) return;
    if (tile) tile.classList.add('memory-tile--lit');
    audio.playZoneHit();
    await new Promise((r) => setTimeout(r, 620));
    if (tile) tile.classList.remove('memory-tile--lit');
    if (runToken !== memoryRunToken) return;
  }

  if (runToken !== memoryRunToken) return;
  el.memoryFeedback.textContent = `Sua vez! Toque nos ${seq.length} símbolos na mesma ordem.`;
  setMemoryTilesEnabled(true);
}

function handleMemoryTileTap(specimenId) {
  if (memoryLocked || !memoryState) return;
  const tile = memoryTiles.get(specimenId);
  if (tile) {
    tile.classList.add('memory-tile--lit');
    setTimeout(() => tile.classList.remove('memory-tile--lit'), 220);
  }

  const res = submitMemoryChoice(memoryState, specimenId);
  if (res.status === 'idle') {
    setMemoryTilesEnabled(false);
    el.memoryFeedback.textContent = 'Toque em "Ver sequência" para iniciar uma rodada.';
    el.btnMemoryPlay.disabled = false;
    return;
  }
  if (res.status === 'in_progress') {
    audio.playZoneHit();
    el.memoryFeedback.textContent = `Muito bem! (${memoryState.userInput.length}/${memoryState.sequence.length})`;
  } else if (res.status === 'round_correct') {
    setMemoryTilesEnabled(false);
    audio.playTargetHit();
    recordMemorySession(appState.store, {
      level: memoryState.sequence.length || memoryState.sequenceLength,
      roundsCompleted: memoryState.roundsCorrect,
    });
    persistRegistry();
    el.memoryStatusPill.textContent = `Próxima: ${memoryState.sequenceLength} símbolos`;
    el.memoryFeedback.textContent = `Sequência completa! (${memoryState.roundsCorrect} acertos). Quer tentar a próxima?`;
    el.btnMemoryPlay.disabled = false;
    el.btnMemoryPlay.textContent = 'Próxima sequência →';
  } else if (res.status === 'round_retry') {
    setMemoryTilesEnabled(false);
    audio.playGentleNudge();
    el.memoryStatusPill.textContent = `Sequência de ${memoryState.sequenceLength}`;
    el.memoryFeedback.textContent = 'Quase lá! Sem pressa — vamos ver uma nova sequência curta.';
    el.btnMemoryPlay.disabled = false;
    el.btnMemoryPlay.textContent = 'Tentar nova sequência';
  }
}

el.btnOpenMemory.addEventListener('click', openMemoryMode);
el.btnMemoryBack.addEventListener('click', () => {
  cancelMemorySequence();
  showScreen('prep');
});
el.btnMemoryPlay.addEventListener('click', playMemorySequence);

if (el.summaryMoodBox) {
  el.summaryMoodBox.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('.mood-btn');
    if (!btn || !lastRecordedSessionId) return;
    const mood = btn.dataset.mood;
    const res = saveSessionMood(appState.store, lastRecordedSessionId, mood);
    if (res.ok) {
      persistRegistry();
      el.summaryMoodBox.querySelectorAll('.mood-btn').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      showToast('Registro de bem-estar salvo localmente.', { type: 'status', durationMs: 2500 });
    }
  });
}

// === ETAPA 5: PAINEL LOCAL DE EVOLUÇÃO MODULARIZADO (src/ui/progress-panel.js) ===
function renderProgressPanel() {
  const profileId = appState.currentProfile ? appState.currentProfile.id : appState.store.selectedAge || 'kids';
  renderProgressPanelView({
    store: appState.store,
    profileId,
    crewAlias: appState.activeCrew?.alias || '',
    nodes: {
      progressExpedition: el.progressExpedition,
      progressBadges: el.progressBadges,
      progressMemory: el.progressMemory,
      progressNextDestination: el.progressNextDestination,
      progressKpis: el.progressKpis,
      progressChart: el.progressChart,
      progressHistory: el.progressHistory,
      printMeta: el.printMeta,
      printStats: el.printStats,
      printPrompts: el.printPrompts,
    },
  });
}

function openProgressPanel() {
  renderProgressPanel();
  showScreen('progress');
}

el.btnOpenProgress.addEventListener('click', openProgressPanel);
el.btnSummaryProgress.addEventListener('click', openProgressPanel);
el.btnProgressBack.addEventListener('click', () => showScreen(appState.currentProfile ? 'prep' : 'age'));
el.btnPrintCard.addEventListener('click', () => {
  renderProgressPanel();
  window.print();
});

el.btnExportJson.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(appState.store, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trilha-do-foco-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

const MAX_BACKUP_BYTES = 512 * 1024;

el.inputImportJson.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (typeof file.size === 'number' && file.size > MAX_BACKUP_BYTES) {
    showToast('Arquivo muito grande (limite de 512 KB). Escolha um backup exportado pelo Trilha do Foco.', {
      type: 'alert',
    });
    e.target.value = '';
    return;
  }
  try {
    const text = await file.text();
    const imported = parseBackupJson(text);
    if (imported.ageId) {
      appState.store.ageId = imported.ageId;
      appState.currentProfile = AGE_PROFILES[imported.ageId] || appState.currentProfile;
    }
    if (typeof imported.ageConfirmed === 'boolean') {
      appState.store.ageConfirmed = imported.ageConfirmed;
    }
    if (imported.selectedAge) {
      appState.store.selectedAge = imported.selectedAge;
    }
    if (typeof imported.currentStage === 'number') {
      appState.store.currentStage = imported.currentStage;
      appState.selectedStage = appState.store.currentStage;
      appState.viewedWorld = getWorldNumberForStage(appState.store.currentStage);
    }
    if (imported.badges.length > 0) {
      appState.store.badges = imported.badges;
    }
    if (imported.interests.length > 0) {
      appState.store.interests = imported.interests;
    }
    if (imported.seenCuriosities.length > 0) {
      appState.store.seenCuriosities = imported.seenCuriosities;
    }
    if (Array.isArray(imported.memoryHistory) && imported.memoryHistory.length > 0) {
      appState.store.memoryHistory = imported.memoryHistory;
    }
    appState.store.preferences = { ...appState.store.preferences, ...imported.preferences };
    appState.store.dailySeconds = { ...appState.store.dailySeconds, ...imported.dailySeconds };
    appState.store.sessions = imported.sessions;
    appState.store.totals = imported.totals || computeTotalsFromSessions(imported.sessions);
    if (appState.activeCrew && imported.preferences?.pilotId) {
      appState.activeCrew.avatar = getPilotOption(imported.preferences.pilotId).avatar;
    }
    syncPreferencesToDom();
    persistRegistry();
    applyAgeProfileTheme();
    renderCrewLists();
    renderStagePrep();
    renderProgressPanel();
    showToast('Backup importado com sucesso neste aparelho.', { type: 'status' });
  } catch {
    showToast(
      'Não foi possível ler este arquivo de backup. Verifique se é um JSON exportado pelo Trilha do Foco.',
      { type: 'alert' }
    );
  }
  e.target.value = '';
});

// Inicialização: se já existe tripulante ativo salvo localmente, retoma direto no último perfil
renderAgeSelector();
if (appState.activeCrew) {
  syncActiveCrewToUI();
} else {
  renderPrepControls();
  showScreen('age');
}

// Registro do Service Worker para funcionamento 100% offline
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
