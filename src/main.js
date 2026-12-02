import { AGE_PROFILES, BIOMES, ENERGY_STATES } from './config/profiles.js';
import { INTEREST_TOPICS, pickCuriosity } from './data/curiosities.js';
import { audio } from './engine/audio.js';
import {
  BIOME_ID_TO_INDEX,
  CRAFT_SKINS,
  getStageConfig,
  getUnlockedBiomeIds,
  getUnlockedCraftSkins,
  resolveMissionCustomization,
} from './engine/campaign.js';
import {
  addCrewMember,
  confirmLegacyAgeProfile,
  switchCrewMember,
} from './engine/crew.js';
import { canUsePostSessionReflection, parseBackupJson } from './engine/progress.js';
import {
  applyImportedBackupToMemberData,
  deleteCrewMemberPersisted,
  getDailyDosageStatus,
  getLastStorageLoadStatus,
  getTodayMinutes,
  restoreOriginalBiome,
  saveSessionMood,
  saveSessionReflection,
  setCustomBiome,
  setCustomCraft,
} from './engine/storage.js';
import {
  PILOT_OPTIONS,
  getPilotIdForAvatar,
  getPilotOption,
  preloadSprites,
} from './engine/sprites.js';
import {
  hasLocalPtBrVoice,
  onTtsVoicesChange,
  speakPtBr,
  stopSpeaking,
} from './engine/tts.js';
import {
  canSelectStage,
  getWorldMeta,
  getWorldNodes,
  getWorldNumberForStage,
} from './engine/worldmap.js';
import { renderProgressPanelView } from './ui/progress-panel.js';
import {
  appState,
  persistRegistry,
  refreshActiveState,
  setRegistry,
  setStorageWarningHandler,
} from './state/app-state.js';
import { openConfirmModal, showToast } from './ui/a11y-modal.js';
import { createMemoryController } from './ui/memory-controller.js';
import { createMissionController, syncMuteButtonElement } from './ui/mission-controller.js';
import { createScreenController } from './ui/screen-controller.js';

setStorageWarningHandler((msg, opts) => showToast(msg, opts));
preloadSprites();

let selectedEnergy = 'calm';
let selectedHomePilotId = 'raposa';
let homePilotTouched = false;
let pendingAgeId = null;
let lastMapCuriosityText = '';
let lastSummaryCuriosityText = '';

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
  chkAmbientSound: document.getElementById('chk-ambient-sound'),
  chkSfxEnabled: document.getElementById('chk-sfx-enabled'),
  chkHapticsEnabled: document.getElementById('chk-haptics-enabled'),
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
  hudProgressBar: document.getElementById('hud-progress-bar'),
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

let missionController = null;

let memoryController = null;

const screenController = createScreenController({
  screens,
  topbar: el.topbar,
  modals: [el.modalSettings, el.modalCrew, el.overlayPause, el.overlayRule],
  onBeforeNavigate: () => stopSpeaking(),
  onExitByScreen: {
    memory: () => memoryController?.cancelMemorySequence(),
    game: () => {
      missionController?.clearBreathTimer();
      if (!el.overlayPause.hidden) closeModal(el.overlayPause);
      if (!el.overlayRule.hidden) closeModal(el.overlayRule);
    },
  },
});

const showScreen = (name) => screenController.navigateTo(name);
const openModal = (modalNode, focusTarget = null) =>
  screenController.openModal(modalNode, focusTarget);
const closeModal = (modalNode) => screenController.closeModal(modalNode);
const isAnyModalOpen = () => screenController.isAnyModalOpen();

function renderCrewLists() {
  const list = appState.registry.list || [];
  el.crewExistingWrap.hidden = list.length === 0;
  [el.crewListHome, el.crewListModal].forEach((container) => {
    if (!container) return;
    container.textContent = '';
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
      delBtn.addEventListener('click', async () => {
        const confirmed = await openConfirmModal({
          title: 'Excluir tripulante local',
          message: `Excluir o tripulante "${member.alias}" e apagar todos os seus dados salvos neste aparelho?`,
          confirmLabel: 'Excluir dados',
          cancelLabel: 'Cancelar',
        });
        if (!confirmed) return;
        const result = deleteCrewMemberPersisted(appState.registry, member.id);
        if (!result.ok) {
          renderCrewLists();
          const errMsg =
            result.error === 'security_error'
              ? 'Não foi possível concluir a exclusão: o armazenamento local está bloqueado neste navegador.'
              : result.error === 'quota_exceeded'
                ? 'Não foi possível concluir a exclusão: o armazenamento local está sem espaço disponível.'
                : 'Não foi possível concluir a exclusão deste tripulante no armazenamento local. O perfil foi mantido.';
          showToast(errMsg, { type: 'alert', durationMs: 7000 });
          return;
        }
        setRegistry(result.registry);
        renderCrewLists();
        showToast(`Dados locais de "${member.alias}" excluídos deste aparelho.`, {
          type: 'status',
          durationMs: 4500,
        });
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
  el.pilotPickerHome.textContent = '';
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
  el.ageGrid.textContent = '';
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

  if (mode === 'map') {
    lastMapCuriosityText = item.text;
    el.mapCuriosityBox.hidden = false;
    el.mapCuriosityTitle.textContent = titleText;
    el.mapCuriosityText.textContent = item.text;
  } else {
    lastSummaryCuriosityText = item.text;
    el.summaryCuriosity.hidden = false;
    el.summaryCuriosityTitle.textContent = titleText;
    el.summaryCuriosityText.textContent = item.text;
  }
  syncTtsButtons();
}

function syncTtsButtons() {
  const localTtsOk = hasLocalPtBrVoice();
  const unavailableTitle =
    'Leitura em voz alta indisponível: este aparelho não possui voz local PT-BR compatível (sem envio à nuvem).';
  [el.btnSpeakMapCuriosity, el.btnSpeakSummaryCuriosity].forEach((btn) => {
    if (!btn) return;
    btn.hidden = !localTtsOk;
    btn.disabled = !localTtsOk;
    btn.title = localTtsOk ? 'Ouvir leitura local em PT-BR' : unavailableTitle;
  });
}

onTtsVoicesChange(() => syncTtsButtons());
syncTtsButtons();

el.btnSpeakMapCuriosity.addEventListener('click', () => {
  if (lastMapCuriosityText && !speakPtBr(lastMapCuriosityText)) {
    syncTtsButtons();
    showToast(
      'Este aparelho não possui uma voz local PT-BR compatível para leitura offline.',
      { type: 'status' }
    );
  }
});

el.btnSpeakSummaryCuriosity.addEventListener('click', () => {
  if (lastSummaryCuriosityText && !speakPtBr(lastSummaryCuriosityText)) {
    syncTtsButtons();
    showToast(
      'Este aparelho não possui uma voz local PT-BR compatível para leitura offline.',
      { type: 'status' }
    );
  }
});

function renderInterests() {
  el.interestsGrid.textContent = '';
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

  el.worldMapNodes.textContent = '';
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
  el.selectBiome.textContent = '';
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
  el.selectCraft.textContent = '';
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
    el.selectPilot.textContent = '';
    PILOT_OPTIONS.forEach((optItem) => {
      const opt = document.createElement('option');
      opt.value = optItem.id;
      opt.textContent = `${optItem.avatar} ${optItem.label}`;
      el.selectPilot.appendChild(opt);
    });
    el.selectPilot.value = activePilotId;
  }

  if (el.quickPilotChips) {
    el.quickPilotChips.textContent = '';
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
    el.quickCraftChips.textContent = '';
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
      el.quickBiomeChips.textContent = '';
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
let sessionLowStimOverride = false;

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
  const savedLowStim = Boolean(appState.store.preferences.lowStim);
  const effectiveLowStim = Boolean(savedLowStim || sessionLowStimOverride);
  document.body.dataset.lowStim = String(effectiveLowStim);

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
  el.chkLowStim.checked = savedLowStim;
  el.chkTilt.checked = Boolean(appState.store.preferences.tiltEnabled);
  const ambientEnabled = appState.store.preferences.ambientSound !== false;
  const sfxEnabled = appState.store.preferences.sfxEnabled !== false;
  const hapticsEnabled = appState.store.preferences.hapticsEnabled !== false;
  if (el.chkAmbientSound) el.chkAmbientSound.checked = ambientEnabled;
  if (el.chkSfxEnabled) el.chkSfxEnabled.checked = sfxEnabled;
  if (el.chkHapticsEnabled) el.chkHapticsEnabled.checked = hapticsEnabled;
  audio.setPreferences?.({
    ambientEnabled,
    sfxEnabled,
    hapticsEnabled,
    lowStim: effectiveLowStim,
  });
  audio.setMuted(Boolean(appState.store.preferences.muted));
  if (el.btnLowStimToggle) {
    el.btnLowStimToggle.setAttribute('aria-pressed', String(effectiveLowStim));
  }
  if (el.btnMuteToggle) {
    syncMuteButtonElement(el.btnMuteToggle, appState.store.preferences.muted);
  }
}

function setLowStimPreference(value, { persist = true, announce = false } = {}) {
  const lowStim = Boolean(value);
  sessionLowStimOverride = false;
  if (appState.store?.preferences) {
    appState.store.preferences.lowStim = lowStim;
  }
  document.body.dataset.lowStim = String(lowStim);
  if (el.chkLowStim) el.chkLowStim.checked = lowStim;
  if (el.btnLowStimToggle) {
    el.btnLowStimToggle.setAttribute('aria-pressed', String(lowStim));
  }
  audio.setPreferences?.({ lowStim });
  const activeEngine = missionController?.getEngine();
  if (activeEngine) activeEngine.setLowStim(lowStim);
  if (persist) persistRegistry();
  if (announce && el.hudLiveRegion) {
    el.hudLiveRegion.textContent = lowStim
      ? 'Modo Baixo Estímulo ativado.'
      : 'Modo Baixo Estímulo desativado.';
  }
}

function syncActiveCrewToUI() {
  refreshActiveState();
  if (!appState.currentProfile) {
    appState.currentProfile = AGE_PROFILES.kids;
  }
  sessionGentleOverride = null;
  sessionLowStimOverride = false;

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
  sessionGentleOverride = { durationSec: 60, speedMultiplier: 0.9, lowStim: sessionLowStimOverride };
  proceedFromEnergyCheckIn();
});

el.btnEnergyKeepNormal?.addEventListener('click', () => {
  sessionGentleOverride = sessionLowStimOverride ? { lowStim: true } : null;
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
      // Escopo de sessão: aplica baixo estímulo apenas à sessão/DOM sem sobrescrever preferência salva para dias seguintes
      const isNight = Boolean(el.sleepHygieneBanner && !el.sleepHygieneBanner.hidden);
      sessionLowStimOverride = Boolean(st.suggestLowStim || isNight);
      if (sessionLowStimOverride) {
        sessionGentleOverride = { lowStim: true };
      }
      if (st.suggestLowStim && el.energyGentleSuggestion) {
        syncPreferencesToDom();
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

let tiltPermissionOpToken = 0;

if (el.chkTilt) {
  el.chkTilt.addEventListener('change', async () => {
    const opToken = ++tiltPermissionOpToken;
    const capturedCrewId = appState.activeCrew?.id || null;
    const requestedValue = Boolean(el.chkTilt.checked);

    if (!requestedValue) {
      appState.store.preferences.tiltEnabled = false;
      persistRegistry();
      return;
    }

    if (
      typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function'
    ) {
      el.chkTilt.disabled = true;
      let granted = false;
      try {
        const perm = await DeviceOrientationEvent.requestPermission();
        granted = perm === 'granted';
      } catch {
        granted = false;
      } finally {
        if (opToken === tiltPermissionOpToken) {
          el.chkTilt.disabled = false;
        }
      }

      if (opToken !== tiltPermissionOpToken) return;
      if (capturedCrewId && appState.activeCrew?.id !== capturedCrewId) {
        // Perfil mudou durante a permissão: sincronizar tela com o perfil atual e descartar resultado antigo
        el.chkTilt.checked = Boolean(appState.store.preferences.tiltEnabled);
        return;
      }

      const finalEnabled = requestedValue && granted;
      el.chkTilt.checked = finalEnabled;
      appState.store.preferences.tiltEnabled = finalEnabled;
      persistRegistry();
    } else {
      appState.store.preferences.tiltEnabled = true;
      persistRegistry();
    }
  });
}

el.btnCloseSettings.addEventListener('click', () => {
  if (el.chkLowStim.checked !== Boolean(appState.store.preferences.lowStim)) {
    setLowStimPreference(el.chkLowStim.checked, { persist: false });
  }
  if (!el.chkTilt.disabled) {
    appState.store.preferences.tiltEnabled = el.chkTilt.checked;
  }
  if (el.chkAmbientSound) {
    appState.store.preferences.ambientSound = el.chkAmbientSound.checked;
  }
  if (el.chkSfxEnabled) {
    appState.store.preferences.sfxEnabled = el.chkSfxEnabled.checked;
  }
  if (el.chkHapticsEnabled) {
    appState.store.preferences.hapticsEnabled = el.chkHapticsEnabled.checked;
  }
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
  const activeScreen = screenController.getActiveScreen();
  if (activeScreen === 'progress') {
    renderProgressPanel();
  } else if (activeScreen === 'summary') {
    updateDosageBanner(el.summaryDosage);
  }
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
    targetNode.textContent = `Você já treinou ${minsToday} min hoje (meta recomendada: ${limit} min/dia). Sugerimos descansar os olhos — mas você pode continuar no seu ritmo se preferir.`;
  } else {
    targetNode.className = 'dosage-banner';
    targetNode.textContent = `Tempo focado hoje: ${minsToday} min de ${limit} min recomendados (meta gentil, sem bloqueio).`;
  }
}

missionController = createMissionController({
  el,
  appState,
  audio,
  persistRegistry,
  syncPreferencesToDom,
  getActivePilotId,
  showScreen,
  openModal,
  closeModal,
  showToast,
  showFreshCuriosity,
  updateDosageBanner,
  consumeGentleOverride: () => {
    const val = sessionGentleOverride;
    sessionGentleOverride = null;
    return val;
  },
  getSessionLowStimOverride: () => sessionLowStimOverride,
});

el.btnCelebrationSummary?.addEventListener('click', () => {
  const pending = missionController.getPendingSummaryState();
  if (!pending) return;
  missionController.renderSummary(pending.result, pending.unlockedItem);
  showScreen('summary');
});

el.btnCelebrationMap?.addEventListener('click', () => {
  renderStagePrep();
  showScreen('prep');
});

el.btnSaveReflection?.addEventListener('click', () => {
  const lastId = missionController.getLastRecordedSessionId();
  if (!appState.currentProfile || !canUsePostSessionReflection(appState.currentProfile.id) || !lastId) {
    return;
  }
  const res = saveSessionReflection(
    appState.store,
    lastId,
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
const dosageAcknowledgedByCrewDate = new Set();

el.btnStartMission.addEventListener('click', async () => {
  const limitMin =
    appState.store?.preferences?.dailyLimitMin || appState.currentProfile?.dailyLimitMin || 15;
  const dosage = getDailyDosageStatus(appState.store, limitMin);
  if (dosage.reached) {
    const ackKey = `${appState.activeCrew?.id || 'local'}:${dosage.dateKey}`;
    if (!dosageAcknowledgedByCrewDate.has(ackKey)) {
      const continueAnyway = await openConfirmModal({
        title: 'Meta diária alcançada',
        message: `Você já praticou ${dosage.todayMin} min hoje (meta de ${dosage.limitMin} min). Uma pausa agora ajuda o cérebro a descansar e consolidar o foco. Como prefere seguir?`,
        confirmLabel: 'Continuar no meu ritmo',
        cancelLabel: 'Fazer uma pausa agora',
      });
      if (!continueAnyway) {
        return;
      }
      dosageAcknowledgedByCrewDate.add(ackKey);
    }
  }
  missionController.startMission();
});
el.btnRuleContinue.addEventListener('click', () => missionController.continueFromOverlay());
el.btnPause.addEventListener('click', () => missionController.openSafePause());
el.btnResume.addEventListener('click', () => missionController.closeSafePause());
el.btnFinishEarly.addEventListener('click', () => missionController.finishEarly());

el.btnLowStimToggle.addEventListener('click', () => {
  const currentlyLowStim = Boolean(appState.store.preferences.lowStim || sessionLowStimOverride);
  setLowStimPreference(!currentlyLowStim, {
    persist: true,
    announce: true,
  });
});

el.btnMuteToggle.addEventListener('click', () => {
  appState.store.preferences.muted = !appState.store.preferences.muted;
  persistRegistry();
  audio.setMuted(appState.store.preferences.muted);
  syncMuteButtonElement(el.btnMuteToggle, appState.store.preferences.muted);
  if (el.hudLiveRegion) {
    el.hudLiveRegion.textContent = appState.store.preferences.muted ? 'Som silenciado.' : 'Som ativado.';
  }
});

// Controles táteis / mouse / leitor de tela / switch nos botões direcionais
const holdPulseTimers = { left: null, right: null };
function bindHoldButton(btn, dir) {
  const side = dir < 0 ? 'left' : 'right';
  let lastPointerDownAt = 0;
  const clearPulse = () => {
    if (holdPulseTimers[side]) {
      clearTimeout(holdPulseTimers[side]);
      holdPulseTimers[side] = null;
    }
  };
  const start = (e) => {
    e.preventDefault();
    lastPointerDownAt = performance.now();
    clearPulse();
    const activeEngine = missionController.getEngine();
    if (activeEngine) activeEngine.setButtonHold(side, true);
  };
  const stop = () => {
    clearPulse();
    const activeEngine = missionController.getEngine();
    if (activeEngine) activeEngine.setButtonHold(side, false);
  };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
  // Suporte a leitores de tela e dispositivos switch (que ativam via click sem pointerdown)
  btn.addEventListener('click', () => {
    if (performance.now() - lastPointerDownAt < 350) return;
    const activeEngine = missionController.getEngine();
    if (!activeEngine) return;
    clearPulse();
    activeEngine.setButtonHold(side, true);
    holdPulseTimers[side] = setTimeout(() => {
      holdPulseTimers[side] = null;
      const current = missionController.getEngine();
      if (current) current.setButtonHold(side, false);
    }, 180);
  });
}
bindHoldButton(el.btnLeft, -1);
bindHoldButton(el.btnRight, 1);

let lastTargetPointerDownAt = 0;
el.btnTarget.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  lastTargetPointerDownAt = performance.now();
  const activeEngine = missionController.getEngine();
  if (activeEngine) activeEngine.triggerTargetAction();
});
el.btnTarget.addEventListener('click', () => {
  if (performance.now() - lastTargetPointerDownAt < 350) return;
  const activeEngine = missionController.getEngine();
  if (activeEngine) activeEngine.triggerTargetAction();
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
    if (screens.game.classList.contains('screen--active') && !el.overlayRule.hidden) {
      e.preventDefault();
      openConfirmModal({
        title: 'Encerrar missão agora?',
        message: 'Você pode parar no seu ritmo. Seu progresso anterior continua salvo localmente.',
        confirmLabel: 'Encerrar missão',
        cancelLabel: 'Voltar para a regra',
      }).then((confirmed) => {
        if (confirmed) {
          missionController.finishEarly();
        }
      });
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
      if (el.overlayPause.hidden) missionController.openSafePause();
      else missionController.closeSafePause();
    }
  }
});

// Auto-Pausa Segura ao trocar de aba/app ou receber interrupção no celular
function handleAppBackgroundPause() {
  if (
    missionController.getEngine() &&
    screens.game.classList.contains('screen--active') &&
    el.overlayRule.hidden &&
    el.overlayPause.hidden
  ) {
    missionController.openSafePause();
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    audio.stopShipAmbience?.();
    audio.stopBossLaserCharge?.();
    handleAppBackgroundPause();
  }
});
window.addEventListener('blur', handleAppBackgroundPause);
window.addEventListener('pagehide', () => {
  audio.stopShipAmbience?.();
  audio.stopBossLaserCharge?.();
  missionController.flushPendingAutosave();
  persistRegistry();
});
window.addEventListener('beforeprint', () => {
  renderProgressPanel();
});

el.btnPlayAgain.addEventListener('click', () => {
  missionController.destroyEngine();
  renderStagePrep();
  showScreen('prep');
});

// === FASE 2: MINI-MODO MEMÓRIA DE TRABALHO ===
memoryController = createMemoryController({
  el,
  appState,
  audio,
  persistRegistry,
  showScreen,
});

el.btnOpenMemory.addEventListener('click', () => memoryController.openMemoryMode());
el.btnMemoryBack.addEventListener('click', () => {
  memoryController.cancelMemorySequence();
  showScreen('prep');
});
el.btnMemoryPlay.addEventListener('click', () => memoryController.playMemorySequence());

if (el.summaryMoodBox) {
  el.summaryMoodBox.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('.mood-btn');
    const lastId = missionController.getLastRecordedSessionId();
    if (!btn || !lastId) return;
    const mood = btn.dataset.mood;
    const res = saveSessionMood(appState.store, lastId, mood);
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
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = `trilha-do-foco-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
});

const MAX_BACKUP_BYTES = 512 * 1024;
let importOpToken = 0;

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

  const opToken = ++importOpToken;
  const capturedCrewId = appState.activeCrew?.id || null;
  const controlsToLock = [el.inputImportJson, el.btnExportJson, el.btnChangeAge].filter(Boolean);
  controlsToLock.forEach((ctrl) => {
    ctrl.disabled = true;
  });

  try {
    const text = await file.text();
    if (opToken !== importOpToken) return;

    const imported = parseBackupJson(text);
    if (capturedCrewId) {
      if (appState.activeCrew?.id !== capturedCrewId) {
        showToast('Importação cancelada porque o tripulante ativo mudou durante a leitura.', {
          type: 'alert',
        });
        return;
      }
      const targetMember = appState.registry.list.find((m) => m.id === capturedCrewId);
      if (!targetMember) {
        showToast('Importação cancelada porque o tripulante selecionado não está mais disponível.', {
          type: 'alert',
        });
        return;
      }
      const prevData = targetMember.data;
      const prevAvatar = targetMember.avatar;
      const nextData = applyImportedBackupToMemberData(targetMember.data, imported);
      targetMember.data = nextData;
      if (nextData.preferences?.pilotId) {
        targetMember.avatar = getPilotOption(nextData.preferences.pilotId).avatar;
      }
      const saveRes = persistRegistry();
      if (!saveRes.ok) {
        targetMember.data = prevData;
        targetMember.avatar = prevAvatar;
        refreshActiveState();
        showToast(
          'Não foi possível salvar o backup importado no armazenamento local. O perfil anterior foi mantido.',
          { type: 'alert', durationMs: 7000 }
        );
        return;
      }
      refreshActiveState();
    } else {
      const nextData = applyImportedBackupToMemberData(appState.store, imported);
      appState.store = nextData;
      appState.currentProfile = AGE_PROFILES[nextData.ageId] || appState.currentProfile;
      appState.selectedStage = nextData.currentStage;
      appState.viewedWorld = getWorldNumberForStage(nextData.currentStage);
      const saveRes = persistRegistry();
      if (!saveRes.ok) {
        showToast('Não foi possível salvar o backup importado no armazenamento local.', {
          type: 'alert',
          durationMs: 7000,
        });
        return;
      }
    }

    syncPreferencesToDom();
    applyAgeProfileTheme();
    renderCrewLists();
    renderStagePrep();
    renderProgressPanel();
    showToast('Backup importado com sucesso neste aparelho.', { type: 'status' });
  } catch {
    if (opToken === importOpToken) {
      showToast(
        'Não foi possível ler este arquivo de backup. Verifique se é um JSON exportado pelo Trilha do Foco.',
        { type: 'alert' }
      );
    }
  } finally {
    if (opToken === importOpToken) {
      controlsToLock.forEach((ctrl) => {
        ctrl.disabled = false;
      });
    }
    e.target.value = '';
  }
});

// Inicialização: se já existe tripulante ativo salvo localmente, retoma direto no último perfil
renderAgeSelector();
if (appState.activeCrew) {
  syncActiveCrewToUI();
} else {
  renderPrepControls();
  showScreen('age');
}

const initialStorageStatus = getLastStorageLoadStatus();
if (initialStorageStatus?.status === 'recovered_from_backup') {
  showToast(
    'Recuperamos automaticamente seus dados locais a partir da cópia de segurança deste aparelho.',
    { type: 'status', durationMs: 7000 }
  );
} else if (initialStorageStatus?.status === 'security_error') {
  showToast(
    'O armazenamento local está bloqueado neste modo do navegador. Use Exportar Backup (.json) para guardar seu progresso.',
    { type: 'alert', durationMs: 8000 }
  );
}

// Registro do Service Worker para funcionamento 100% offline
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
