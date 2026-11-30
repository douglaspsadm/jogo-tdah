import { SPECIMENS } from '../config/profiles.js';

/**
 * Mini-módulo de Memória de Trabalho Visual (Sequência Curta — W3C COGA: 2 a 4 itens).
 * Módulo puro (sem DOM), 100% testável via node --test.
 */

export function createMemoryState(profileId = 'kids') {
  const startLength = profileId === 'kids' ? 2 : 3;
  const maxLength = profileId === 'kids' ? 3 : 4;
  return {
    profileId,
    sequenceLength: startLength,
    minLength: 2,
    maxLength,
    sequence: [],
    userInput: [],
    roundsCompleted: 0,
    roundsCorrect: 0,
  };
}

/**
 * Gera uma sequência aleatória de símbolos com dupla codificação (sem repetir o mesmo 3x seguidas).
 */
export function generateMemoryRound(state, rng = Math.random) {
  const seq = [];
  for (let i = 0; i < state.sequenceLength; i += 1) {
    let pick = SPECIMENS[Math.floor(rng() * SPECIMENS.length)];
    if (i >= 2 && seq[i - 1].id === pick.id && seq[i - 2].id === pick.id) {
      const others = SPECIMENS.filter((s) => s.id !== pick.id);
      pick = others[Math.floor(rng() * others.length)];
    }
    seq.push(pick);
  }
  state.sequence = seq;
  state.userInput = [];
  return seq;
}

/**
 * Registra o toque do jogador na sequência.
 * Retorna status: 'in_progress' | 'round_correct' | 'round_retry'
 */
export function submitMemoryChoice(state, specimenId) {
  if (!state.sequence.length) return { status: 'idle', isMatch: false };

  const stepIdx = state.userInput.length;
  const expected = state.sequence[stepIdx];
  state.userInput.push(specimenId);

  if (!expected || expected.id !== specimenId) {
    // Erro gentil: reduz tamanho se > minLength e permite tentar novamente sem punição
    state.roundsCompleted += 1;
    state.sequenceLength = Math.max(state.minLength, state.sequenceLength - 1);
    return {
      status: 'round_retry',
      isMatch: false,
      expectedId: expected ? expected.id : null,
    };
  }

  if (state.userInput.length === state.sequence.length) {
    state.roundsCompleted += 1;
    state.roundsCorrect += 1;
    state.sequenceLength = Math.min(state.maxLength, state.sequenceLength + 1);
    return { status: 'round_correct', isMatch: true };
  }

  return { status: 'in_progress', isMatch: true };
}
