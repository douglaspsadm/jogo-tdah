import { AGE_PROFILES, BIOMES, ENERGY_STATES, SPECIMENS } from './config/profiles.js';
import { INTEREST_TOPICS, pickCuriosity } from './data/curiosities.js';
import { audio } from './engine/audio.js';
import {
  CRAFT_SKINS,
  getStageConfig,
  getUnlockedBiomeIds,
  getUnlockedCraftSkins,
} from './engine/campaign.js';
import {
  addCrewMember,
  confirmLegacyAgeProfile,
  getActiveCrewMember,
  switchCrewMember,
} from './engine/crew.js';
import { drawSpecimenShape, FocusGameEngine } from './engine/game.js';
import { buildCelebrationViewModel } from './engine/celebration.js';
import { createMemoryState, generateMemoryRound, submitMemoryChoice } from './engine/memory.js';
import { aggregateProgress, buildProgressSvg, parseBackupJson } from './engine/progress.js';
import {
  addPlayedSeconds,
  getActiveData,
  getTodayMinutes,
  loadRegistry,
  recordCompletedSession,
  saveRegistry,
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

preloadSprites();

let registry = loadRegistry();
let store = getActiveData(registry);
let activeCrew = getActiveCrewMember(registry);
let currentProfile = activeCrew ? AGE_PROFILES[activeCrew.data.ageId] : null;
let selectedEnergy = 'calm';
let selectedStage = store.currentStage;
let viewedWorld = getWorldNumberForStage(store.currentStage);
let selectedHomePilotId = 'raposa';
let homePilotTouched = false;
let lastMapCuriosityText = '';
let lastSummaryCuriosityText = '';
let engine = null;
let breathTimer = null;

function saveStore() {
  saveRegistry(registry);
}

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
  interestsGrid: document.getElementById('interests-grid'),
  btnPeekCuriosity: document.getElementById('btn-peek-curiosity'),
  mapCuriosityBox: document.getElementById('map-curiosity-box'),
  mapCuriosityTitle: document.getElementById('map-curiosity-title'),
  mapCuriosityText: document.getElementById('map-curiosity-text'),
  btnSpeakMapCuriosity: document.getElementById('btn-speak-map-curiosity'),
  energyGrid: document.getElementById('energy-grid'),
  selectBiome: document.getElementById('select-biome'),
  selectCraft: document.getElementById('select-craft'),
  selectPilot: document.getElementById('select-pilot'),
  selectDuration: document.getElementById('select-duration'),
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
  Object.entries(screens).forEach(([key, node]) => {
    node.classList.toggle('screen--active', key === name);
  });
  const showTopbar = ['prep', 'summary', 'memory', 'progress'].includes(name);
  el.topbar.hidden = !showTopbar;
}

function renderCrewLists() {
  const list = registry.list || [];
  el.crewExistingWrap.hidden = list.length === 0;
  [el.crewListHome, el.crewListModal].forEach((container) => {
    if (!container) return;
    container.innerHTML = '';
    list.forEach((member) => {
      const prof = AGE_PROFILES[member.data.ageId] || AGE_PROFILES.kids;
      const isCurrent = activeCrew && activeCrew.id === member.id;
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
        el.modalCrew.hidden = true;
      });
      container.appendChild(btn);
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
    btn.innerHTML = `
      <span class="age-card__badge">${profile.badge}</span>
      <span class="age-card__label">${profile.label}</span>
      <span class="age-card__desc">${profile.subtitle}</span>
    `;
    btn.addEventListener('click', () => {
      createAndEnterCrew(profile.id);
    });
    el.ageGrid.appendChild(btn);
  });
}

function showFreshCuriosity(mode) {
  const profileId = currentProfile ? currentProfile.id : store.selectedAge || 'kids';
  const item = pickCuriosity({
    interests: store.interests,
    profileId,
    seenIds: store.seenCuriosities,
  });
  if (!store.seenCuriosities.includes(item.id)) {
    store.seenCuriosities.push(item.id);
    if (store.seenCuriosities.length > 30) store.seenCuriosities.shift();
    saveStore(store);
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
    const active = store.interests.includes(topic.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'interest-chip';
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = `${topic.icon} ${topic.label}`;
    btn.addEventListener('click', () => {
      const idx = store.interests.indexOf(topic.id);
      if (idx >= 0) {
        if (store.interests.length > 1) {
          store.interests.splice(idx, 1);
        }
      } else {
        if (store.interests.length >= 3) {
          store.interests.shift();
        }
        store.interests.push(topic.id);
      }
      saveStore(store);
      renderInterests();
    });
    el.interestsGrid.appendChild(btn);
  });
}

function getActivePilotId() {
  if (store.preferences.pilotId) return store.preferences.pilotId;
  return getPilotIdForAvatar(activeCrew?.avatar, currentProfile?.id || 'kids');
}

function applyPilotSelection(pilotId) {
  store.preferences.pilotId = pilotId;
  const opt = getPilotOption(pilotId);
  if (activeCrew) {
    activeCrew.avatar = opt.avatar;
    el.prepAgeBadge.textContent = `${activeCrew.avatar} ${activeCrew.alias} · F${store.currentStage}`;
  }
  if (el.selectPilot) el.selectPilot.value = pilotId;
  saveStore();
}

function renderWorldMap() {
  const maxStage = store.currentStage;
  const maxWorld = getWorldNumberForStage(maxStage);
  viewedWorld = Math.max(1, Math.min(maxWorld, viewedWorld));
  if (!canSelectStage(selectedStage, maxStage)) {
    selectedStage = maxStage;
  }

  const worldMeta = getWorldMeta(viewedWorld);
  const nodes = getWorldNodes(viewedWorld, maxStage);

  el.worldTitle.textContent = `Mundo ${worldMeta.worldNumber} · ${worldMeta.name}`;
  el.worldMapBoard.style.background = worldMeta.bg;
  el.btnWorldPrev.disabled = viewedWorld <= 1;
  el.btnWorldNext.disabled = viewedWorld >= maxWorld;

  const segments = [];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const unlockedEdge = b.status !== 'locked';
    segments.push(
      `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${
        unlockedEdge ? worldMeta.accent : 'rgba(148, 163, 184, 0.45)'
      }" stroke-width="${unlockedEdge ? '3.2' : '2.2'}" stroke-dasharray="${
        unlockedEdge ? '0' : '4 3'
      }" stroke-linecap="round" />`
    );
  }
  el.worldMapSvg.innerHTML = segments.join('');

  el.worldMapNodes.innerHTML = '';
  const avatarTarget = nodes.find((n) => n.stage === selectedStage) || nodes[0];

  nodes.forEach((node) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isSelected = node.stage === selectedStage;
    btn.className = `map-node map-node--${node.status}${isSelected ? ' map-node--selected' : ''}`;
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
        selectedStage = node.stage;
        audio.playZoneHit();
        renderStagePrep();
      });
    }
    el.worldMapNodes.appendChild(btn);
  });

  el.worldMapAvatar.textContent = getPilotOption(getActivePilotId()).avatar;
  el.worldMapAvatar.style.left = `${avatarTarget.x}%`;
  el.worldMapAvatar.style.top = `${avatarTarget.y}%`;
  el.worldMapAvatar.hidden = !nodes.some((n) => n.stage === selectedStage);
}

function updateDosagePill() {
  if (!currentProfile || !el.dailyDosagePill) return;
  const minsToday = getTodayMinutes(store);
  const limit = currentProfile.dailyLimitMin;
  el.dailyDosagePill.textContent = `${minsToday} / ${limit} min hoje`;
}

function renderStagePrep() {
  renderWorldMap();
  updateDosagePill();
  const stageCfg = getStageConfig(selectedStage);
  const isReplay = selectedStage < store.currentStage;
  el.stageTitle.textContent = stageCfg.title;
  el.stageUnlockPreview.textContent = isReplay
    ? '✅ Concluída (pode rejogar)'
    : `🎁 ${stageCfg.unlock.label}`;
  el.stageDesc.textContent = stageCfg.description;
  el.btnStartMission.textContent = `▶ Jogar Fase ${stageCfg.stage} →`;

  const unlockedBiomes = getUnlockedBiomeIds(store.currentStage);
  el.selectBiome.innerHTML = '';
  BIOMES.forEach((b, idx) => {
    const isUnlocked = unlockedBiomes.includes(b.id);
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.disabled = !isUnlocked;
    opt.textContent = isUnlocked ? b.name : `🔒 ${b.name}`;
    el.selectBiome.appendChild(opt);
  });
  const savedIdx = Number(store.preferences.biomeIndex) || 0;
  const savedBiome = BIOMES[savedIdx];
  el.selectBiome.value =
    savedBiome && unlockedBiomes.includes(savedBiome.id) ? String(savedIdx) : '0';

  const unlockedCrafts = getUnlockedCraftSkins(store.currentStage);
  el.selectCraft.innerHTML = '';
  CRAFT_SKINS.forEach((skin) => {
    const isUnlocked = unlockedCrafts.some((u) => u.id === skin.id);
    const opt = document.createElement('option');
    opt.value = skin.id;
    opt.disabled = !isUnlocked;
    opt.textContent = isUnlocked ? skin.name : `🔒 ${skin.name} (F${skin.unlockedAtStage})`;
    el.selectCraft.appendChild(opt);
  });
  const savedSkin = store.preferences.craftSkinId || 'classic';
  const activeSkinId = unlockedCrafts.some((u) => u.id === savedSkin) ? savedSkin : 'classic';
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

  // Seletor rápido de nave direto no mapa quando há > 1 nave desbloqueada!
  if (unlockedCrafts.length > 1) {
    el.quickCraftBar.hidden = false;
    el.quickCraftChips.innerHTML = '';
    unlockedCrafts.forEach((skin) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'craft-chip';
      btn.setAttribute('aria-pressed', String(skin.id === activeSkinId));
      btn.innerHTML = `<span class="craft-dot" style="background:${skin.trim}"></span><span>${skin.name}</span>`;
      btn.addEventListener('click', () => {
        store.preferences.craftSkinId = skin.id;
        el.selectCraft.value = skin.id;
        saveStore();
        audio.playZoneHit();
        renderStagePrep();
      });
      el.quickCraftChips.appendChild(btn);
    });
  } else {
    el.quickCraftBar.hidden = true;
  }
}

function applyAgeProfileTheme() {
  const id = currentProfile ? currentProfile.id : 'kids';
  document.body.dataset.ageProfile = id;
  if (el.legacyAgeBanner) {
    el.legacyAgeBanner.hidden = !(store && store.ageId === 'adults' && store.ageConfirmed === false);
  }
}

function handleLegacyAgeConfirmation(chosenAgeId) {
  if (!activeCrew) return;
  activeCrew.data = confirmLegacyAgeProfile(activeCrew.data, chosenAgeId);
  store = activeCrew.data;
  currentProfile = AGE_PROFILES[store.ageId] || AGE_PROFILES.adults;
  saveStore();
  applyAgeProfileTheme();
  el.prepAgeBadge.textContent = `${activeCrew.avatar} ${activeCrew.alias} · F${store.currentStage}`;
  renderCrewLists();
  renderStagePrep();
}

el.btnConfirmAdult?.addEventListener('click', () => handleLegacyAgeConfirmation('adults'));
el.btnSwitchTeenPlus?.addEventListener('click', () => handleLegacyAgeConfirmation('teens_plus'));

function syncActiveCrewToUI() {
  activeCrew = getActiveCrewMember(registry);
  store = getActiveData(registry);
  currentProfile = activeCrew
    ? AGE_PROFILES[activeCrew.data.ageId] || AGE_PROFILES.kids
    : AGE_PROFILES.kids;

  selectedStage = store.currentStage;
  viewedWorld = getWorldNumberForStage(store.currentStage);

  el.prepAgeBadge.textContent = activeCrew
    ? `${activeCrew.avatar} ${activeCrew.alias} · F${store.currentStage}`
    : `${currentProfile.badge}`;
  el.selectDuration.value = String(
    [60, 180, 300].includes(store.preferences.durationSec)
      ? store.preferences.durationSec
      : currentProfile.defaultDurationSec
  );
  el.chkLowStim.checked = Boolean(store.preferences.lowStim);
  el.chkTilt.checked = Boolean(store.preferences.tiltEnabled);

  const hour = new Date().getHours();
  el.sleepHygieneBanner.hidden = !(hour >= 21 || hour < 5);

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
  const res = addCrewMember(registry, { alias, ageId, pilotId });
  if (!res.ok) {
    alert(res.reason);
    return;
  }
  registry = res.registry;
  if (el.inputCrewAlias) el.inputCrewAlias.value = '';
  homePilotTouched = false;
  saveStore();
  syncActiveCrewToUI();
}

function activateCrewById(crewId) {
  const res = switchCrewMember(registry, crewId);
  if (!res) return;
  registry = res.registry;
  saveStore();
  syncActiveCrewToUI();
}

function renderEnergyChoices() {
  el.energyGrid.innerHTML = '';
  ENERGY_STATES.forEach((st) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'energy-btn';
    btn.setAttribute('aria-pressed', String(st.id === selectedEnergy));
    btn.innerHTML = `<span class="energy-btn__icon">${st.icon}</span><span>${st.label}</span>`;
    btn.addEventListener('click', () => {
      selectedEnergy = st.id;
      if (st.suggestLowStim) {
        store.preferences.lowStim = true;
        el.chkLowStim.checked = true;
      } else {
        store.preferences.lowStim = false;
        el.chkLowStim.checked = false;
      }
      saveStore(store);
      audio.playZoneHit();
      renderInterests();
      renderStagePrep();
      showScreen('prep');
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
  el.modalSettings.hidden = false;
});

el.btnCloseSettings.addEventListener('click', () => {
  store.preferences.lowStim = el.chkLowStim.checked;
  store.preferences.tiltEnabled = el.chkTilt.checked;
  store.preferences.biomeIndex = Number(el.selectBiome.value) || 0;
  store.preferences.craftSkinId = el.selectCraft.value || 'classic';
  if (el.selectPilot && el.selectPilot.value) {
    applyPilotSelection(el.selectPilot.value);
  }
  store.preferences.durationSec = Number(el.selectDuration.value) || 180;
  saveStore(store);
  renderStagePrep();
  el.modalSettings.hidden = true;
});

el.modalSettings.addEventListener('click', (e) => {
  if (e.target === el.modalSettings) {
    el.btnCloseSettings.click();
  }
});

el.btnWorldPrev.addEventListener('click', () => {
  if (viewedWorld > 1) {
    viewedWorld -= 1;
    renderWorldMap();
  }
});

el.btnWorldNext.addEventListener('click', () => {
  const maxWorld = getWorldNumberForStage(store.currentStage);
  if (viewedWorld < maxWorld) {
    viewedWorld += 1;
    renderWorldMap();
  }
});

el.btnPeekCuriosity.addEventListener('click', () => {
  audio.playZoneHit();
  showFreshCuriosity('map');
});

function updateDosageBanner(targetNode) {
  if (!currentProfile) return;
  const minsToday = getTodayMinutes(store);
  const limit = currentProfile.dailyLimitMin;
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

function showRuleOverlay(title, subtitle, targetSpecimen, selectable = false) {
  el.ruleTitle.textContent = title;
  el.ruleSubtitle.textContent = subtitle;
  el.ruleSpecimens.innerHTML = '';

  SPECIMENS.forEach((spec, idx) => {
    const isTarget = spec.id === targetSpecimen.id;
    const item = document.createElement(selectable ? 'button' : 'div');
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
          showRuleOverlay(title, subtitle, spec, true);
        }
      });
    }

    el.ruleSpecimens.appendChild(item);
  });

  el.overlayRule.hidden = false;
}

function startMission() {
  if (!currentProfile) return;

  store.preferences.lowStim = el.chkLowStim.checked;
  store.preferences.tiltEnabled = el.chkTilt.checked;
  store.preferences.biomeIndex = Number(el.selectBiome.value) || 0;
  store.preferences.craftSkinId = el.selectCraft.value || 'classic';
  store.preferences.durationSec = Number(el.selectDuration.value) || 180;
  saveStore(store);

  const stageConfig = getStageConfig(selectedStage);
  const craftSkin =
    CRAFT_SKINS.find((s) => s.id === store.preferences.craftSkinId) || CRAFT_SKINS[0];

  audio.setMuted(store.preferences.muted);
  el.btnLowStimToggle.setAttribute('aria-pressed', String(store.preferences.lowStim));
  el.btnMuteToggle.setAttribute('aria-pressed', String(store.preferences.muted));
  el.btnMuteToggle.textContent = store.preferences.muted ? '🔇' : '🔊';

  showScreen('game');

  if (engine) engine.destroy();
  engine = new FocusGameEngine(el.canvas, {
    profile: currentProfile,
    stageConfig,
    craftSkin,
    pilotId: getActivePilotId(),
    avatar: activeCrew?.avatar,
    worldNumber: getWorldNumberForStage(selectedStage),
    biomeIndex: store.preferences.biomeIndex,
    durationSec: store.preferences.durationSec,
    lowStim: store.preferences.lowStim,
    tiltEnabled: store.preferences.tiltEnabled,
    onPhaseChange: (phase, payload) => {
      if (phase === 'tutorial1') {
        el.hudTargetPill.hidden = true;
        el.hudPacePill.hidden = true;
        el.btnTarget.hidden = true;
        el.tutorialBanner.hidden = false;
        el.tutorialBanner.textContent = currentProfile.copy.step1;
      } else if (phase === 'intro2') {
        el.tutorialBanner.hidden = true;
        renderHudTarget(payload.target);
        showRuleOverlay(
          `${stageConfig.title} · Escolha seu foco:`,
          `${currentProfile.copy.step2} Toque no símbolo que você quer focar nesta fase.`,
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
        showRuleOverlay(
          `Fase ${stageConfig.stage} · Troca de Foco!`,
          'Flexibilidade mental em ação! A partir de agora, o alvo mudou para:',
          payload.target,
          false
        );
      }
    },
    onProgress: ({ pct, pace, bossLockOn, stage }) => {
      el.hudProgressFill.style.width = `${pct.toFixed(1)}%`;
      if (pace) {
        const stgTag = stage ? `F${stage} · ` : '';
        el.hudPacePill.textContent = bossLockOn
          ? `⚡ TURBO ${stgTag}${pace.ratio.toFixed(1)}x`
          : `${stgTag}${pace.ratio.toFixed(1)}x`;
        el.hudPacePill.classList.toggle('pace-pill--turbo', Boolean(bossLockOn));
      }
    },
    onAutosave: (deltaSec) => {
      addPlayedSeconds(store, deltaSec);
      saveStore(store);
    },
    onComplete: (result) => {
      let unlockedItem = null;
      if (result.completedFully && stageConfig.stage === store.currentStage) {
        unlockedItem = stageConfig.unlock;
        store.currentStage = stageConfig.stage + 1;
        selectedStage = store.currentStage;
        viewedWorld = getWorldNumberForStage(store.currentStage);
        if (unlockedItem.type === 'badge' && !store.badges.includes(unlockedItem.label)) {
          store.badges.push(unlockedItem.label);
        }
        if (activeCrew) {
          el.prepAgeBadge.textContent = `${activeCrew.avatar} ${activeCrew.alias} · F${store.currentStage}`;
        }
      }
      recordCompletedSession(store, result);
      saveStore(store);
      renderCelebration(result, stageConfig.title, unlockedItem);
      showScreen('celebration');
      el.celebrationTitle?.focus();
    },
  });

  engine.start();
}

let pendingSummaryState = null;

function renderCelebration(result, stageTitle = '', unlockedItem = null) {
  pendingSummaryState = { result, unlockedItem };
  const vm = buildCelebrationViewModel({
    profileId: result.profileId || currentProfile.id,
    stage: result.stage,
    stageTitle,
    completedFully: result.completedFully,
    unlockedItem,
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
  renderPrepScreen();
  showScreen('prep');
});

function buildMetricCardNode({ val, label, sub = '' }) {
  const card = document.createElement('div');
  card.className = 'metric-card';

  const valEl = document.createElement('div');
  valEl.className = 'metric-card__val';
  valEl.textContent = val;

  const labelEl = document.createElement('div');
  labelEl.className = 'metric-card__label';
  labelEl.textContent = label;

  card.append(valEl, labelEl);

  if (sub) {
    const subEl = document.createElement('div');
    subEl.className = 'metric-card__sub';
    subEl.textContent = sub;
    card.appendChild(subEl);
  }
  return card;
}

function renderSummary(result, unlockedItem = null) {
  const s = result.summary;
  const isVoluntary = result.completedFully === false;

  if (el.summaryPill) {
    el.summaryPill.textContent = isVoluntary
      ? 'Sessão encerrada'
      : currentProfile.id === 'adults'
        ? 'Registro de atividade'
        : 'Missão concluída';
  }

  if (isVoluntary) {
    el.summaryTitle.textContent = 'Resumo da sessão encerrada';
    el.summarySubtitle.textContent =
      'Você parou no seu ritmo. Seu progresso anterior continua salvo localmente.';
  } else {
    el.summaryTitle.textContent = currentProfile.copy.finishTitle;
    el.summarySubtitle.textContent = currentProfile.copy.finishSubtitle;
  }
  el.summaryTip.textContent = currentProfile.copy.dailyTip;

  if (unlockedItem && !isVoluntary) {
    el.summaryUnlock.hidden = false;
    el.summaryUnlock.textContent = `✨ Desbloqueado: ${unlockedItem.label}! Você avançou para a Fase ${store.currentStage} no Mapa.`;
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
  if (currentProfile.showReactionMs && s.avgReactionMs !== null) {
    const rtSub =
      typeof s.rtVariabilityMs === 'number'
        ? `Tempo médio ao alvo (variação ±${s.rtVariabilityMs} ms)`
        : 'Tempo médio de resposta ao alvo';
    cards.push({ val: `${s.avgReactionMs} ms`, label: 'Tempo de Reação', sub: rtSub });
  }
  if (currentProfile.id === 'adults' && s.dPrime !== null) {
    cards.push({
      val: `${s.dPrime.toFixed(2)}`,
      label: "Discriminação (d')",
      sub: 'Separação entre alvos e distratores (métrica educacional)',
    });
  }

  el.summaryMetrics.innerHTML = '';
  cards.forEach((c) => el.summaryMetrics.appendChild(buildMetricCardNode(c)));

  updateDosageBanner(el.summaryDosage);
}

function openSafePause() {
  if (!engine) return;
  engine.setPaused(true);
  el.overlayPause.hidden = false;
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
  el.overlayPause.hidden = true;
  if (engine) engine.setPaused(false);
}

// Eventos
el.btnChangeAge.addEventListener('click', () => {
  renderCrewLists();
  el.modalCrew.hidden = false;
});
el.btnCloseCrew.addEventListener('click', () => {
  el.modalCrew.hidden = true;
});
el.modalCrew.addEventListener('click', (e) => {
  if (e.target === el.modalCrew) el.modalCrew.hidden = true;
});
el.btnNewCrewFromModal.addEventListener('click', () => {
  el.modalCrew.hidden = true;
  renderCrewLists();
  showScreen('age');
});
el.btnStartMission.addEventListener('click', startMission);
el.btnRuleContinue.addEventListener('click', () => engine && engine.continueFromOverlay());
el.btnPause.addEventListener('click', openSafePause);
el.btnResume.addEventListener('click', closeSafePause);
el.btnFinishEarly.addEventListener('click', () => {
  clearInterval(breathTimer);
  el.overlayPause.hidden = true;
  if (engine) engine.finishEarly();
});

el.btnLowStimToggle.addEventListener('click', () => {
  store.preferences.lowStim = !store.preferences.lowStim;
  saveStore(store);
  el.btnLowStimToggle.setAttribute('aria-pressed', String(store.preferences.lowStim));
  if (engine) engine.setLowStim(store.preferences.lowStim);
});

el.btnMuteToggle.addEventListener('click', () => {
  store.preferences.muted = !store.preferences.muted;
  saveStore(store);
  audio.setMuted(store.preferences.muted);
  el.btnMuteToggle.setAttribute('aria-pressed', String(store.preferences.muted));
  el.btnMuteToggle.textContent = store.preferences.muted ? '🔇' : '🔊';
});

// Controles táteis / mouse nos botões direcionais
function bindHoldButton(btn, dir) {
  const start = (e) => {
    e.preventDefault();
    if (engine) engine.setButtonDirection(dir);
  };
  const stop = () => {
    if (engine) engine.setButtonDirection(0);
  };
  btn.addEventListener('pointerdown', start);
  btn.addEventListener('pointerup', stop);
  btn.addEventListener('pointerleave', stop);
  btn.addEventListener('pointercancel', stop);
}
bindHoldButton(el.btnLeft, -1);
bindHoldButton(el.btnRight, 1);

el.btnTarget.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (engine) engine.triggerTargetAction();
});

window.addEventListener('keydown', (e) => {
  if (screens.prep.classList.contains('screen--active')) {
    if (e.key === 'ArrowRight' && canSelectStage(selectedStage + 1, store.currentStage)) {
      selectedStage += 1;
      viewedWorld = getWorldNumberForStage(selectedStage);
      audio.playZoneHit();
      renderStagePrep();
    } else if (e.key === 'ArrowLeft' && canSelectStage(selectedStage - 1, store.currentStage)) {
      selectedStage -= 1;
      viewedWorld = getWorldNumberForStage(selectedStage);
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
const memoryTiles = new Map();

function openMemoryMode() {
  memoryState = createMemoryState(currentProfile ? currentProfile.id : 'kids');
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
  setMemoryTilesEnabled(false);
  el.btnMemoryPlay.disabled = true;

  const seq = generateMemoryRound(memoryState);
  el.memoryStatusPill.textContent = `Sequência de ${seq.length}`;
  el.memoryFeedback.textContent = 'Observe com calma...';

  for (let i = 0; i < seq.length; i += 1) {
    const spec = seq[i];
    const tile = memoryTiles.get(spec.id);
    await new Promise((r) => setTimeout(r, 320));
    if (tile) tile.classList.add('memory-tile--lit');
    audio.playZoneHit();
    await new Promise((r) => setTimeout(r, 620));
    if (tile) tile.classList.remove('memory-tile--lit');
  }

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
  if (res.status === 'in_progress') {
    audio.playZoneHit();
    el.memoryFeedback.textContent = `Muito bem! (${memoryState.userInput.length}/${memoryState.sequence.length})`;
  } else if (res.status === 'round_correct') {
    setMemoryTilesEnabled(false);
    audio.playTargetHit();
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
el.btnMemoryBack.addEventListener('click', () => showScreen('prep'));
el.btnMemoryPlay.addEventListener('click', playMemorySequence);

// === FASE 2: PAINEL LOCAL DE EVOLUÇÃO + CARTÃO IMPRIMÍVEL (PDF) ===
const PRINT_PROMPTS = {
  kids: [
    'O que deixou seu cérebro mais calmo durante a trilha de hoje?',
    'Quando a nave ficou mais rápida, o que te ajudou a não clicar antes da hora?',
    'Combinado fora da tela: escolha UMA tarefa curta para fazer antes da próxima pausa.',
  ],
  teens: [
    'Em qual momento você sentiu mais facilidade para manter o ritmo sem se distrair?',
    'Como você lidou com a troca de símbolo-alvo na metade da missão?',
    'Ponte prática: qual tarefa escolar ou pessoal pode ser dividida em 1 passo de 5 minutos hoje?',
  ],
  teens_plus: [
    'Em quais trechos você manteve maior estabilidade entre atenção seletiva e controle de impulso?',
    'O que ajudou a retomar o ritmo após uma troca anunciada de foco?',
    'Ponte prática: defina 1 bloco curto de 10 minutos para iniciar uma tarefa prioritária hoje.',
  ],
  adults: [
    'Qual padrão você percebeu entre sua energia inicial e sua consistência (d\' / controle do impulso)?',
    'O Modo Foco (redução visual) ou a Pausa Segura ajudaram a recuperar o ritmo?',
    'Foco único pós-sessão: defina 1 entrega prioritária pelos próximos 15 minutos com notificações silenciadas.',
  ],
};

function renderProgressPanel() {
  const agg = aggregateProgress(store.sessions);
  const profileId = currentProfile ? currentProfile.id : store.selectedAge || 'kids';
  const profile = AGE_PROFILES[profileId] || AGE_PROFILES.kids;

  const kpis = [
    { val: String(agg.totalSessions), label: 'Missões' },
    { val: agg.avgSelective !== null ? `${agg.avgSelective}%` : '—', label: 'Atenção Média' },
    { val: agg.avgImpulse !== null ? `${agg.avgImpulse}%` : '—', label: 'Controle Impulso' },
    { val: agg.bestPeakRatio !== null ? `${agg.bestPeakRatio}x` : '—', label: 'Melhor Ritmo' },
    { val: String(agg.totalBossCaptures), label: 'Guardiões' },
  ];
  if (agg.avgDPrime !== null) {
    kpis.push({ val: agg.avgDPrime.toFixed(2), label: "d' Médio" });
  }

  el.progressKpis.innerHTML = '';
  kpis.forEach((k) => el.progressKpis.appendChild(buildMetricCardNode(k)));

  el.progressChart.innerHTML = buildProgressSvg(agg.trendPoints);

  el.progressHistory.innerHTML = '';
  if (store.sessions.length === 0) {
    const emptyP = document.createElement('p');
    emptyP.className = 'chart-empty';
    emptyP.textContent =
      'Nenhuma missão registrada ainda. Complete sua primeira missão para começar o histórico local.';
    el.progressHistory.appendChild(emptyP);
  } else {
    store.sessions.slice(0, 12).forEach((s) => {
      const sm = s.summary || {};
      const selText =
        typeof sm.selectiveAttention === 'number'
          ? `${sm.selectiveAttention}%`
          : 'Dados insuficientes';
      const impText =
        typeof sm.impulseControl === 'number'
          ? `${sm.impulseControl}%`
          : 'Dados insuficientes';
      const peak = sm.peakSpeedRatio ? ` · ${sm.peakSpeedRatio.toFixed(1)}x` : '';

      const item = document.createElement('div');
      item.className = 'history-item';

      const left = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = s.biome || 'Trilha';
      const meta = document.createElement('span');
      meta.className = 'history-item__meta';
      meta.textContent = ` (${s.date || 'Hoje'})`;
      left.append(strong, meta);

      const right = document.createElement('div');
      right.textContent = `Atenção ${selText} · Impulso ${impText}${peak}`;

      item.append(left, right);
      el.progressHistory.appendChild(item);
    });
  }

  // Prepara folha imprimível A4 (Cartão de Apoio & Rotina Primeiro -> Depois)
  el.printMeta.textContent = `Perfil: ${profile.label} (${profile.badge}) · Gerado em ${new Date().toLocaleDateString('pt-BR')}`;
  el.printStats.innerHTML = kpis
    .slice(0, 4)
    .map((k) => `<div class="print-stat-box"><strong>${k.val}</strong><br/>${k.label}</div>`)
    .join('');
  el.printPrompts.innerHTML = (PRINT_PROMPTS[profile.id] || PRINT_PROMPTS.kids)
    .map((txt) => `<li>${txt}</li>`)
    .join('');
}

function openProgressPanel() {
  renderProgressPanel();
  showScreen('progress');
}

el.btnOpenProgress.addEventListener('click', openProgressPanel);
el.btnSummaryProgress.addEventListener('click', openProgressPanel);
el.btnProgressBack.addEventListener('click', () => showScreen(currentProfile ? 'prep' : 'age'));
el.btnPrintCard.addEventListener('click', () => {
  renderProgressPanel();
  window.print();
});

el.btnExportJson.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trilha-do-foco-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

el.inputImportJson.addEventListener('change', async (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseBackupJson(text);
    store.selectedAge = imported.selectedAge || store.selectedAge;
    store.preferences = { ...store.preferences, ...imported.preferences };
    store.dailySeconds = { ...store.dailySeconds, ...imported.dailySeconds };
    store.sessions = imported.sessions;
    saveStore(store);
    renderProgressPanel();
  } catch {
    alert('Não foi possível ler este arquivo de backup. Verifique se é um JSON exportado pelo Trilha do Foco.');
  }
  e.target.value = '';
});

// Inicialização: sempre mostra a tela inicial com o seletor de idade
renderAgeSelector();
renderPrepControls();
showScreen('age');

// Registro do Service Worker para funcionamento 100% offline
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
