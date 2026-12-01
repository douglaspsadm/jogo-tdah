import { getWorldByNumber, STAGES_PER_WORLD, WORLDS } from '../config/worlds.js';
import { getStageConfig } from './campaign.js';

/**
 * Lógica pura do Mapa Overworld (estilo Super Mario World / Mario 3) em Mundos infinitos de 5 fases.
 * Sem vidas, sem punição, com navegação limpa (W3C COGA: 5 nós espaçados por Mundo).
 */

export { STAGES_PER_WORLD };

// Posições em caminho sinuoso estilo Overworld (x% e y% dentro do painel do mapa)
const NODE_LAYOUT = [
  { x: 12, y: 68 },
  { x: 31, y: 34 },
  { x: 50, y: 66 },
  { x: 69, y: 32 },
  { x: 88, y: 54 },
];

export function getWorldNumberForStage(stage = 1) {
  return Math.floor((Math.max(1, stage) - 1) / STAGES_PER_WORLD) + 1;
}

export function getWorldMeta(worldNumber = 1) {
  const w = Math.max(1, Math.floor(Number(worldNumber) || 1));
  const world = getWorldByNumber(w);
  if (w <= WORLDS.length) {
    return {
      worldNumber: w,
      name: world.name,
      biomeIndex: world.biomeIndex,
      bg: world.bg,
      accent: world.accent,
    };
  }
  return {
    worldNumber: w,
    name: `Constelação ${w} · ${world.name}`,
    biomeIndex: world.biomeIndex,
    bg: world.bg,
    accent: world.accent,
  };
}

export function canSelectStage(stageNumber, maxUnlockedStage = 1) {
  return stageNumber >= 1 && stageNumber <= Math.max(1, maxUnlockedStage);
}

/**
 * Retorna os 5 nós de fase de um Mundo específico com coordenadas, estado e configuração.
 */
export function getWorldNodes(worldNumber = 1, maxUnlockedStage = 1) {
  const w = Math.max(1, Math.floor(Number(worldNumber) || 1));
  const startStage = (w - 1) * STAGES_PER_WORLD + 1;
  const maxStage = Math.max(1, maxUnlockedStage);

  const nodes = [];
  for (let i = 0; i < STAGES_PER_WORLD; i += 1) {
    const stage = startStage + i;
    const cfg = getStageConfig(stage);
    let status = 'locked';
    if (stage < maxStage) status = 'completed';
    else if (stage === maxStage) status = 'current';

    nodes.push({
      stage,
      indexInWorld: i,
      x: NODE_LAYOUT[i].x,
      y: NODE_LAYOUT[i].y,
      status,
      isBossMilestone: i === STAGES_PER_WORLD - 1,
      config: cfg,
    });
  }
  return nodes;
}
