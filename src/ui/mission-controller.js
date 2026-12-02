import { pickDailyTip, SPECIMENS } from '../config/profiles.js';
import { didMeetStageCompletionCriteria, resolveMissionCustomization } from '../engine/campaign.js';
import { buildCelebrationViewModel } from '../engine/celebration.js';
import { drawSpecimenShape, FocusGameEngine } from '../engine/game.js';
import { canUsePostSessionReflection } from '../engine/progress.js';
import {
  addPlayedSeconds,
  recordCompletedSessionWithMeta,
  restoreOriginalBiome,
  updateAdaptiveBaseline,
} from '../engine/storage.js';
import { getWorldNumberForStage } from '../engine/worldmap.js';
import { buildMetricCardNode } from './progress-panel.js';

/**
 * M-08: Sincronização centralizada de semântica e estado visual do botão de som no HUD.
 */
export function syncMuteButtonElement(btn, muted) {
  if (!btn) return;
  const isMuted = Boolean(muted);
  btn.setAttribute('aria-pressed', String(isMuted));
  btn.setAttribute('aria-label', isMuted ? 'Ativar som' : 'Silenciar som');
  btn.textContent = isMuted ? '🔇' : '🔊';
}

/**
 * M-08: Atualiza largura visual e aria-valuenow (limitado a 0–100) da barra de progresso do HUD.
 */
export function updateHudProgressElement(barEl, fillEl, pct) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(Number(pct)) ? Number(pct) : 0));
  if (fillEl) {
    fillEl.style.width = `${clamped.toFixed(1)}%`;
  }
  if (barEl) {
    barEl.setAttribute('aria-valuenow', String(Math.round(clamped)));
  }
  return clamped;
}

/**
 * Controlador dedicado do ciclo de vida da missão (Canvas, HUD, overlays de regra/pausa,
 * celebração e resumo pós-sessão).
 */
export function createMissionController({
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
  consumeGentleOverride = () => null,
  getSessionLowStimOverride = () => false,
} = {}) {
  let engine = null;
  let breathTimer = null;
  let pendingSummaryState = null;
  let lastRecordedSessionId = null;
  let lastDailyTipIndex = -1;

  function clearBreathTimer() {
    if (breathTimer) {
      clearInterval(breathTimer);
      breathTimer = null;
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
    el.ruleSpecimens.textContent = '';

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

    const overlayCard = el.overlayRule?.querySelector?.('.overlay-card');
    if (overlayCard) {
      let btnRuleFinish = overlayCard.querySelector('#btn-rule-finish-early');
      if (!btnRuleFinish) {
        btnRuleFinish = document.createElement('button');
        btnRuleFinish.id = 'btn-rule-finish-early';
        btnRuleFinish.type = 'button';
        btnRuleFinish.className = 'btn btn--ghost';
        btnRuleFinish.textContent = 'Encerrar missão agora';
        btnRuleFinish.addEventListener('click', () => {
          closeModal(el.overlayRule);
          finishEarly();
        });
        overlayCard.appendChild(btnRuleFinish);
      }
    }

    openModal(el.overlayRule, el.btnRuleContinue);
  }

  function openSafePause() {
    if (!engine) return;
    engine.setPaused(true);
    openModal(el.overlayPause, el.btnResume);
    let inhale = true;
    el.breathLabel.textContent = 'Inspire devagar...';
    clearBreathTimer();
    breathTimer = setInterval(() => {
      inhale = !inhale;
      el.breathLabel.textContent = inhale ? 'Inspire devagar...' : 'Solte o ar suavemente...';
    }, 4000);
  }

  function closeSafePause() {
    clearBreathTimer();
    closeModal(el.overlayPause);
    if (engine) engine.setPaused(false);
  }

  function finishEarly() {
    clearBreathTimer();
    closeModal(el.overlayRule);
    closeModal(el.overlayPause);
    if (engine) engine.finishEarly();
  }

  function continueFromOverlay() {
    closeModal(el.overlayRule);
    if (engine) engine.continueFromOverlay();
  }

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
      el.summaryEduNote.hidden = !(
        appState.currentProfile.showDPrime || appState.currentProfile.showReactionMs
      );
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

    const peakVal =
      typeof s.peakSpeedRatio === 'number' && Number.isFinite(s.peakSpeedRatio)
        ? `${s.peakSpeedRatio.toFixed(1)}x`
        : '1.0x';

    const cards = [
      { val: fmtPct(s.navigationAccuracy), label: 'Fluxo na Trilha', sub: navSub },
      { val: fmtPct(s.selectiveAttention), label: 'Atenção Seletiva', sub: targetSub },
      { val: fmtPct(s.impulseControl), label: 'Controle do Impulso', sub: impulseSub },
      { val: peakVal, label: 'Pico de Ritmo', sub: 'Ajuste adaptativo da sessão' },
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
    if (appState.currentProfile.showDPrime && s.dPrime !== null) {
      cards.push({
        val: `${s.dPrime.toFixed(2)}`,
        label: "Discriminação (d')",
        sub: 'Separação entre alvos e distratores (métrica educacional)',
      });
    }

    el.summaryMetrics.textContent = '';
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
    const gentleOverride = consumeGentleOverride();
    const effectiveDurationSec =
      gentleOverride?.durationSec || appState.store.preferences.durationSec;
    const speedStartMultiplier =
      gentleOverride?.speedMultiplier ||
      appState.store.preferences.adaptiveBaselineScale ||
      1.0;

    const effectiveLowStim = Boolean(
      gentleOverride?.lowStim || getSessionLowStimOverride() || appState.store.preferences.lowStim
    );

    audio.setPreferences?.({
      ambientEnabled: appState.store.preferences.ambientSound !== false,
      sfxEnabled: appState.store.preferences.sfxEnabled !== false,
      hapticsEnabled: appState.store.preferences.hapticsEnabled !== false,
      lowStim: effectiveLowStim,
    });
    audio.setMuted(Boolean(appState.store.preferences.muted));
    el.btnLowStimToggle.setAttribute('aria-pressed', String(effectiveLowStim));
    syncMuteButtonElement(el.btnMuteToggle, appState.store.preferences.muted);
    updateHudProgressElement(el.hudProgressBar, el.hudProgressFill, 0);

    showScreen('game');

    const guidePrefix =
      (appState.currentProfile.id === 'kids' || appState.currentProfile.id === 'teens') &&
      appState.currentProfile.guideName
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
      lowStim: effectiveLowStim,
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
              ? 'Guardião sincronizado · Novo Foco!'
              : `${stageConfig.title} · Troca de Foco!`;
          const switchText =
            payload.reason === 'boss'
              ? `Sintonia concluída! ${appState.currentProfile.copy.ruleSwitch}`
              : appState.currentProfile.copy.ruleSwitch;
          showRuleOverlay(switchTitle, switchText, payload.target, false);
        }
      },
      onProgress: ({ pct, pace, bossLockOn, stage }) => {
        updateHudProgressElement(el.hudProgressBar, el.hudProgressFill, pct);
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
        persistRegistry({ skipBackupSnapshot: true });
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
            audio.playWorldTransition?.(nextWorld);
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

  function getEngine() {
    return engine;
  }

  function destroyEngine() {
    if (engine) {
      engine.destroy();
      engine = null;
    }
  }

  function flushPendingAutosave() {
    if (engine && typeof engine.flushPendingAutosave === 'function') {
      engine.flushPendingAutosave();
    }
  }

  function getLastRecordedSessionId() {
    return lastRecordedSessionId;
  }

  function getPendingSummaryState() {
    return pendingSummaryState;
  }

  return {
    startMission,
    openSafePause,
    closeSafePause,
    finishEarly,
    continueFromOverlay,
    getEngine,
    destroyEngine,
    clearBreathTimer,
    flushPendingAutosave,
    getLastRecordedSessionId,
    getPendingSummaryState,
    renderHudTarget,
    showRuleOverlay,
    updateRuleSpecimenSelection,
    renderCelebration,
    renderSummary,
  };
}
