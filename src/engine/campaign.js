/**
 * Sistema de Fases Infinitas (Fase 1, 2, 3... ∞) com progressão gradual de mecânicas
 * e desbloqueios criativos transparentes (zero loot boxes, zero dark patterns).
 *
 * Fase 1: 1 foco fixo (sem troca de regra) — limpa e acessível.
 * Fase 2: Ritmo mais rápido + Guardião mais ágil (ainda 1 foco fixo).
 * Fase 3: Introduz 1 troca anunciada de foco (flexibilidade cognitiva).
 * Fase 4+: 2 a 3 trocas progressivas + aumento gradual de ritmo + desbloqueios infinitos.
 */

export const CRAFT_SKINS = [
  {
    id: 'classic',
    name: 'Nave Padrão',
    hull: '#E2E8F0',
    trim: '#38BDF8',
    trail: '#7DD3FC',
    hullFilter: 'none',
    flameFilter: 'none',
    unlockedAtStage: 1,
  },
  {
    id: 'comet',
    name: 'Nave Cometa',
    hull: '#FEF3C7',
    trim: '#F59E0B',
    trail: '#FDE047',
    hullFilter: 'hue-rotate(155deg) saturate(1.35) brightness(1.06)',
    flameFilter: 'hue-rotate(-15deg) saturate(1.4) brightness(1.15)',
    unlockedAtStage: 2,
  },
  {
    id: 'aurora',
    name: 'Nave Aurora',
    hull: '#E0E7FF',
    trim: '#A855F7',
    trail: '#C084FC',
    hullFilter: 'hue-rotate(75deg) saturate(1.3) brightness(1.05)',
    flameFilter: 'hue-rotate(90deg) saturate(1.3)',
    unlockedAtStage: 5,
  },
  {
    id: 'emerald',
    name: 'Nave Esmeralda',
    hull: '#D1FAE5',
    trim: '#10B981',
    trail: '#34D399',
    hullFilter: 'hue-rotate(-55deg) saturate(1.35) brightness(1.05)',
    flameFilter: 'hue-rotate(-70deg) saturate(1.25)',
    unlockedAtStage: 7,
  },
  {
    id: 'solar',
    name: 'Nave Solar',
    hull: '#FEF08A',
    trim: '#F97316',
    trail: '#FDBA74',
    hullFilter: 'hue-rotate(175deg) saturate(1.5) brightness(1.08)',
    flameFilter: 'saturate(1.5) brightness(1.2)',
    unlockedAtStage: 10,
  },
  {
    id: 'sapphire',
    name: 'Nave Safira',
    hull: '#DBEAFE',
    trim: '#2563EB',
    trail: '#60A5FA',
    hullFilter: 'hue-rotate(25deg) saturate(1.45) brightness(1.02)',
    flameFilter: 'hue-rotate(190deg) saturate(1.35)',
    unlockedAtStage: 13,
  },
];

const FIXED_STAGES = {
  1: {
    title: 'Fase 1 · Primeiro Voo',
    description: 'Escolha 1 símbolo-alvo e mantenha o foco do início ao fim.',
    ruleSwitches: 0,
    speedScale: 1.0,
    unlock: { type: 'craft', id: 'comet', label: 'Nave Cometa' },
  },
  2: {
    title: 'Fase 2 · Caça ao Guardião',
    description: 'Foco único com ritmo mais rápido para alcançar o Guardião.',
    ruleSwitches: 0,
    speedScale: 1.08,
    unlock: { type: 'biome', id: 'clouds', label: 'Bioma: Trilha das Nuvens' },
  },
  3: {
    title: 'Fase 3 · Troca de Foco',
    description: 'Novidade: o símbolo-alvo muda 1 vez durante a fase!',
    ruleSwitches: 1,
    speedScale: 1.15,
    unlock: { type: 'biome', id: 'forest', label: 'Bioma: Bosque dos Ventos' },
  },
  4: {
    title: 'Fase 4 · Mente Flexível',
    description: '2 trocas de foco anunciadas + aceleração progressiva.',
    ruleSwitches: 2,
    speedScale: 1.22,
    unlock: { type: 'craft', id: 'aurora', label: 'Nave Aurora' },
  },
  5: {
    title: 'Fase 5 · Hiper-Foco',
    description: 'Ritmo intenso com 2 trocas de foco e Guardiões mais rápidos.',
    ruleSwitches: 2,
    speedScale: 1.28,
    unlock: { type: 'biome', id: 'nebula', label: 'Bioma: Nebulosa Calma' },
  },
  6: {
    title: 'Fase 6 · Mestre da Trilha',
    description: 'Até 3 trocas de foco ao longo da fase em ritmo elevado.',
    ruleSwitches: 3,
    speedScale: 1.34,
    unlock: { type: 'craft', id: 'emerald', label: 'Nave Esmeralda' },
  },
};

const INFINITE_BADGES = [
  'Constelação de Orion',
  'Brilho Polar',
  'Vento Solar',
  'Horizonte Calmo',
  'Cometa de Cristal',
  'Estrela Guia',
];

export function getStageConfig(stageNumber = 1) {
  const stage = Math.max(1, Math.floor(Number(stageNumber) || 1));
  if (FIXED_STAGES[stage]) {
    return { stage, ...FIXED_STAGES[stage] };
  }

  const extra = stage - 6;
  const speedScale = +(1.34 + Math.min(0.42, extra * 0.035)).toFixed(3);
  const badgeName = INFINITE_BADGES[(extra - 1) % INFINITE_BADGES.length];

  return {
    stage,
    title: `Fase ${stage} · Expedição Infinita`,
    description: `Ritmo ${Math.round(speedScale * 100)}% com 3 trocas de foco e perseguição contínua.`,
    ruleSwitches: 3,
    speedScale,
    unlock: {
      type: 'badge',
      id: `badge_${stage}`,
      label: `Insígnia: ${badgeName} (Fase ${stage})`,
    },
  };
}

/**
 * Retorna os IDs de biomas desbloqueados até a fase atual.
 */
export function getUnlockedBiomeIds(currentStage = 1) {
  const unlocked = ['river'];
  if (currentStage >= 3) unlocked.push('clouds');
  if (currentStage >= 4) unlocked.push('forest');
  if (currentStage >= 6) unlocked.push('nebula');
  return unlocked;
}

/**
 * Retorna as skins de nave desbloqueadas até a fase atual.
 */
export function getUnlockedCraftSkins(currentStage = 1) {
  return CRAFT_SKINS.filter((skin) => currentStage >= skin.unlockedAtStage);
}
