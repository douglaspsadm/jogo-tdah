import { AGE_PROFILES, BIOMES, ENERGY_STATES, SPECIMENS } from './config/profiles.js';
import { audio } from './engine/audio.js';
import { drawSpecimenShape, FocusGameEngine } from './engine/game.js';
import {
  addPlayedSeconds,
  getTodayMinutes,
  loadStore,
  recordCompletedSession,
  saveStore,
} from './engine/storage.js';

const store = loadStore();
let currentProfile = store.selectedAge ? AGE_PROFILES[store.selectedAge] : null;
let selectedEnergy = 'calm';
let engine = null;
let breathTimer = null;

// Referências DOM
const screens = {
  age: document.getElementById('screen-age'),
  prep: document.getElementById('screen-prep'),
  game: document.getElementById('screen-game'),
  summary: document.getElementById('screen-summary'),
};

const el = {
  ageGrid: document.getElementById('age-grid'),
  prepAgeBadge: document.getElementById('prep-age-badge'),
  energyGrid: document.getElementById('energy-grid'),
  selectBiome: document.getElementById('select-biome'),
  selectDuration: document.getElementById('select-duration'),
  chkLowStim: document.getElementById('chk-low-stim'),
  chkTilt: document.getElementById('chk-tilt'),
  sleepHygieneBanner: document.getElementById('sleep-hygiene-banner'),
  dailyDosageBanner: document.getElementById('daily-dosage-banner'),
  btnChangeAge: document.getElementById('btn-change-age'),
  btnStartMission: document.getElementById('btn-start-mission'),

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

  summaryTitle: document.getElementById('summary-title'),
  summarySubtitle: document.getElementById('summary-subtitle'),
  summaryMetrics: document.getElementById('summary-metrics'),
  summaryTip: document.getElementById('summary-tip'),
  summaryDosage: document.getElementById('summary-dosage'),
  btnPlayAgain: document.getElementById('btn-play-again'),
  btnBackHome: document.getElementById('btn-back-home'),
};

function showScreen(name) {
  Object.entries(screens).forEach(([key, node]) => {
    node.classList.toggle('screen--active', key === name);
  });
}

function renderAgeSelector() {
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
      selectAgeProfile(profile.id);
    });
    el.ageGrid.appendChild(btn);
  });
}

function selectAgeProfile(ageId) {
  currentProfile = AGE_PROFILES[ageId] || AGE_PROFILES.kids;
  store.selectedAge = currentProfile.id;
  store.preferences.durationSec = currentProfile.defaultDurationSec;
  saveStore(store);

  el.prepAgeBadge.textContent = `${currentProfile.label} · ${currentProfile.badge}`;
  el.selectDuration.value = String(
    [60, 180, 300].includes(currentProfile.defaultDurationSec)
      ? currentProfile.defaultDurationSec
      : 180
  );
  el.chkLowStim.checked = Boolean(store.preferences.lowStim);
  el.chkTilt.checked = Boolean(store.preferences.tiltEnabled);

  const hour = new Date().getHours();
  el.sleepHygieneBanner.hidden = !(hour >= 21 || hour < 5);

  updateDosageBanner(el.dailyDosageBanner);
  showScreen('prep');
}

function renderPrepControls() {
  // Check-in de energia
  el.energyGrid.innerHTML = '';
  ENERGY_STATES.forEach((st) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'energy-btn';
    btn.setAttribute('aria-pressed', String(st.id === selectedEnergy));
    btn.innerHTML = `<span class="energy-btn__icon">${st.icon}</span><span>${st.label}</span>`;
    btn.addEventListener('click', () => {
      selectedEnergy = st.id;
      el.energyGrid.querySelectorAll('.energy-btn').forEach((b, idx) => {
        b.setAttribute('aria-pressed', String(ENERGY_STATES[idx].id === selectedEnergy));
      });
      if (st.suggestLowStim) {
        el.chkLowStim.checked = true;
      }
    });
    el.energyGrid.appendChild(btn);
  });

  // Biomas
  el.selectBiome.innerHTML = '';
  BIOMES.forEach((b, idx) => {
    const opt = document.createElement('option');
    opt.value = String(idx);
    opt.textContent = b.name;
    el.selectBiome.appendChild(opt);
  });
  el.selectBiome.value = String(store.preferences.biomeIndex || 0);
}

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

function showRuleOverlay(title, subtitle, targetSpecimen) {
  el.ruleTitle.textContent = title;
  el.ruleSubtitle.textContent = subtitle;
  el.ruleSpecimens.innerHTML = '';

  SPECIMENS.forEach((spec) => {
    const isTarget = spec.id === targetSpecimen.id;
    const item = document.createElement('div');
    item.className = `specimen-item${isTarget ? ' specimen-item--target' : ''}`;

    const cvs = document.createElement('canvas');
    cvs.width = 92;
    cvs.height = 92;
    const ctx = cvs.getContext('2d');
    drawSpecimenShape(ctx, spec, 46, 46, 26, isTarget);

    const lbl = document.createElement('span');
    lbl.textContent = isTarget ? `${spec.name} (ALVO)` : spec.name;

    item.appendChild(cvs);
    item.appendChild(lbl);
    el.ruleSpecimens.appendChild(item);
  });

  el.overlayRule.hidden = false;
}

function startMission() {
  if (!currentProfile) return;

  store.preferences.lowStim = el.chkLowStim.checked;
  store.preferences.tiltEnabled = el.chkTilt.checked;
  store.preferences.biomeIndex = Number(el.selectBiome.value) || 0;
  store.preferences.durationSec = Number(el.selectDuration.value) || 180;
  saveStore(store);

  audio.setMuted(store.preferences.muted);
  el.btnLowStimToggle.setAttribute('aria-pressed', String(store.preferences.lowStim));
  el.btnMuteToggle.setAttribute('aria-pressed', String(store.preferences.muted));
  el.btnMuteToggle.textContent = store.preferences.muted ? '🔇' : '🔊';

  showScreen('game');

  if (engine) engine.destroy();
  engine = new FocusGameEngine(el.canvas, {
    profile: currentProfile,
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
          'Nova etapa: Atenção Seletiva',
          currentProfile.copy.step2,
          payload.target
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
          'Troca de Foco!',
          currentProfile.copy.ruleSwitch,
          payload.target
        );
      }
    },
    onProgress: ({ pct, pace, bossLockOn }) => {
      el.hudProgressFill.style.width = `${pct.toFixed(1)}%`;
      if (pace) {
        el.hudPacePill.textContent = bossLockOn
          ? `⚡ TURBO ${pace.ratio.toFixed(1)}x`
          : `${pace.ratio.toFixed(1)}x`;
        el.hudPacePill.classList.toggle('pace-pill--turbo', Boolean(bossLockOn));
      }
    },
    onAutosave: (deltaSec) => {
      addPlayedSeconds(store, deltaSec);
      saveStore(store);
    },
    onComplete: (result) => {
      recordCompletedSession(store, result);
      saveStore(store);
      renderSummary(result);
      showScreen('summary');
    },
  });

  engine.start();
}

function renderSummary(result) {
  const s = result.summary;
  el.summaryTitle.textContent = currentProfile.copy.finishTitle;
  el.summarySubtitle.textContent = currentProfile.copy.finishSubtitle;
  el.summaryTip.textContent = currentProfile.copy.dailyTip;

  const cards = [
    { val: `${s.navigationAccuracy}%`, label: 'Fluxo na Trilha' },
    { val: `${s.selectiveAttention}%`, label: 'Atenção Seletiva' },
    { val: `${s.impulseControl}%`, label: 'Controle do Impulso' },
    { val: `${s.peakSpeedRatio.toFixed(1)}x`, label: 'Pico de Ritmo' },
  ];

  if (s.bossCaptures > 0) {
    cards.push({ val: `${s.bossCaptures}`, label: 'Guardiões Alcançados' });
  }
  if (currentProfile.showReactionMs && s.avgReactionMs !== null) {
    cards.push({ val: `${s.avgReactionMs} ms`, label: 'Tempo de Reação' });
  }
  if (currentProfile.id === 'adults' && s.dPrime !== null) {
    cards.push({ val: `${s.dPrime.toFixed(2)}`, label: "Discriminação (d')" });
  }

  el.summaryMetrics.innerHTML = cards
    .map(
      (c) => `
      <div class="metric-card">
        <div class="metric-card__val">${c.val}</div>
        <div class="metric-card__label">${c.label}</div>
      </div>`
    )
    .join('');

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
el.btnChangeAge.addEventListener('click', () => showScreen('age'));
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
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    if (screens.game.classList.contains('screen--active') && el.overlayRule.hidden) {
      if (el.overlayPause.hidden) openSafePause();
      else closeSafePause();
    }
  }
});

el.btnPlayAgain.addEventListener('click', () => {
  if (engine) {
    engine.destroy();
    engine = null;
  }
  updateDosageBanner(el.dailyDosageBanner);
  showScreen('prep');
});

el.btnBackHome.addEventListener('click', () => {
  if (engine) {
    engine.destroy();
    engine = null;
  }
  showScreen('age');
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
