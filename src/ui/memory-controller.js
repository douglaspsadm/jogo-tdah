import { SPECIMENS } from '../config/profiles.js';
import { drawSpecimenShape } from '../engine/game.js';
import { createMemoryState, generateMemoryRound, submitMemoryChoice } from '../engine/memory.js';
import { recordMemorySession } from '../engine/storage.js';

/**
 * Controlador dedicado do Mini-Modo Memória de Trabalho (extraído de src/main.js).
 * Encapsula estado local, sequenciamento assíncrono cancelável e persistência separada.
 */
export function createMemoryController({
  el,
  appState,
  audio,
  persistRegistry,
  showScreen,
} = {}) {
  let memoryState = null;
  let memoryLocked = true;
  let memoryRunToken = 0;
  const memoryTiles = new Map();
  const tapHighlightTimers = new Set();

  function clearTapHighlightTimers() {
    tapHighlightTimers.forEach((timerId) => clearTimeout(timerId));
    tapHighlightTimers.clear();
  }

  function cancelMemorySequence() {
    memoryRunToken += 1;
    clearTapHighlightTimers();
    memoryTiles.forEach((btn) => btn.classList.remove('memory-tile--lit'));
  }

  function setMemoryTilesEnabled(enabled) {
    memoryLocked = !enabled;
    memoryTiles.forEach((btn) => {
      btn.disabled = !enabled;
    });
  }

  function handleMemoryTileTap(specimenId) {
    if (memoryLocked || !memoryState) return;
    const tile = memoryTiles.get(specimenId);
    if (tile) {
      tile.classList.add('memory-tile--lit');
      const timerId = setTimeout(() => {
        tapHighlightTimers.delete(timerId);
        tile.classList.remove('memory-tile--lit');
      }, 220);
      tapHighlightTimers.add(timerId);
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

  function openMemoryMode() {
    cancelMemorySequence();
    memoryState = createMemoryState(appState.currentProfile ? appState.currentProfile.id : 'kids');
    memoryLocked = true;
    el.memoryStatusPill.textContent = `Sequência de ${memoryState.sequenceLength}`;
    el.memoryFeedback.textContent = 'Toque em "Ver sequência" para começar.';
    el.btnMemoryPlay.disabled = false;
    el.btnMemoryPlay.textContent = 'Ver sequência';

    el.memoryStage.textContent = '';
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

  async function playMemorySequence() {
    if (!memoryState) return;
    clearTapHighlightTimers();
    memoryTiles.forEach((btn) => btn.classList.remove('memory-tile--lit'));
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

  return {
    openMemoryMode,
    cancelMemorySequence,
    playMemorySequence,
    handleMemoryTileTap,
  };
}
