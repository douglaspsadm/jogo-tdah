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
  // Mundo 1 · Vale dos Vagalumes (Fases 1–5)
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
    speedScale: 1.06,
    unlock: { type: 'biome', id: 'clouds', label: 'Bioma: Trilha das Nuvens' },
  },
  3: {
    title: 'Fase 3 · Troca de Foco',
    description: 'Novidade: o símbolo-alvo muda 1 vez durante a fase!',
    ruleSwitches: 1,
    speedScale: 1.12,
    unlock: { type: 'biome', id: 'forest', label: 'Bioma: Bosque dos Ventos' },
  },
  4: {
    title: 'Fase 4 · Mente Flexível',
    description: '2 trocas de foco anunciadas + aceleração progressiva.',
    ruleSwitches: 2,
    speedScale: 1.18,
    unlock: { type: 'craft', id: 'aurora', label: 'Nave Aurora' },
  },
  5: {
    title: 'Fase 5 · Guardião do Vale',
    description: 'Marco final do Mundo 1: 2 trocas de foco e encontro com o Guardião.',
    ruleSwitches: 2,
    speedScale: 1.22,
    unlock: { type: 'biome', id: 'nebula', label: 'Bioma: Nebulosa Calma' },
  },

  // Mundo 2 · Ilhas das Nuvens (Fases 6–10)
  6: {
    title: 'Fase 6 · Vento nas Nuvens',
    description: 'Entrada no Mundo 2 com 2 trocas de foco em céu aberto.',
    ruleSwitches: 2,
    speedScale: 1.25,
    unlock: { type: 'craft', id: 'emerald', label: 'Nave Esmeralda' },
  },
  7: {
    title: 'Fase 7 · Correnteza Celeste',
    description: 'Ritmo fluido com até 3 trocas de foco anunciadas.',
    ruleSwitches: 3,
    speedScale: 1.28,
    unlock: { type: 'badge', id: 'badge_7', label: 'Insígnia: Brisa Serena' },
  },
  8: {
    title: 'Fase 8 · Pontes de Algodão',
    description: 'Atenção seletiva firme entre nuvens e distratores.',
    ruleSwitches: 3,
    speedScale: 1.31,
    unlock: { type: 'badge', id: 'badge_8', label: 'Insígnia: Asa Firme' },
  },
  9: {
    title: 'Fase 9 · Mirante das Alturas',
    description: '3 trocas de foco com velocidade estável e leitura rápida.',
    ruleSwitches: 3,
    speedScale: 1.34,
    unlock: { type: 'craft', id: 'solar', label: 'Nave Solar' },
  },
  10: {
    title: 'Fase 10 · Guardião das Nuvens',
    description: 'Marco final do Mundo 2: supere a Manta Celeste com calma.',
    ruleSwitches: 3,
    speedScale: 1.37,
    unlock: { type: 'badge', id: 'badge_10', label: 'Insígnia: Mestre das Nuvens (Fase 10)' },
  },

  // Mundo 3 · Bosque dos Ventos (Fases 11–15)
  11: {
    title: 'Fase 11 · Trilha das Copas',
    description: 'Entrada no Mundo 3 com 3 trocas de foco entre as árvores.',
    ruleSwitches: 3,
    speedScale: 1.4,
    unlock: { type: 'badge', id: 'badge_11', label: 'Insígnia: Folha Ágil' },
  },
  12: {
    title: 'Fase 12 · Clareira Sonora',
    description: 'Mantenha o ritmo constante sem ceder aos impulsos.',
    ruleSwitches: 3,
    speedScale: 1.43,
    unlock: { type: 'craft', id: 'sapphire', label: 'Nave Safira' },
  },
  13: {
    title: 'Fase 13 · Sopro da Floresta',
    description: '3 trocas de foco com resposta rápida e controle inibitório.',
    ruleSwitches: 3,
    speedScale: 1.46,
    unlock: { type: 'badge', id: 'badge_13', label: 'Insígnia: Raiz Firme' },
  },
  14: {
    title: 'Fase 14 · Sendero Dourado',
    description: 'Aceleração suave preparando para o Guardião do Bosque.',
    ruleSwitches: 3,
    speedScale: 1.49,
    unlock: { type: 'badge', id: 'badge_14', label: 'Insígnia: Olhar Atento' },
  },
  15: {
    title: 'Fase 15 · Guardião do Bosque',
    description: 'Marco final do Mundo 3: foco sustentado até o último segundo.',
    ruleSwitches: 3,
    speedScale: 1.52,
    unlock: { type: 'badge', id: 'badge_15', label: 'Insígnia: Guardião Verde' },
  },

  // Mundo 4 · Nebulosa Calma (Fases 16–20)
  16: {
    title: 'Fase 16 · Poeira Estelar',
    description: 'Entrada no Mundo 4: navegação serena em espaço profundo.',
    ruleSwitches: 3,
    speedScale: 1.55,
    unlock: { type: 'badge', id: 'badge_16', label: 'Insígnia: Luz Cósmica' },
  },
  17: {
    title: 'Fase 17 · Órbita Silenciosa',
    description: '3 trocas de foco em ritmo elevado e precisão estável.',
    ruleSwitches: 3,
    speedScale: 1.58,
    unlock: { type: 'badge', id: 'badge_17', label: 'Insígnia: Órbita Clara' },
  },
  18: {
    title: 'Fase 18 · Véu de Aurora',
    description: 'Controle inibitório avançado sem perder a calma.',
    ruleSwitches: 3,
    speedScale: 1.61,
    unlock: { type: 'badge', id: 'badge_18', label: 'Insígnia: Véu Serena' },
  },
  19: {
    title: 'Fase 19 · Horizonte Violeta',
    description: 'Última etapa antes do grande marco da Nebulosa Calma.',
    ruleSwitches: 3,
    speedScale: 1.64,
    unlock: { type: 'badge', id: 'badge_19', label: 'Insígnia: Horizonte Vivo' },
  },
  20: {
    title: 'Fase 20 · Guardião da Nebulosa',
    description: 'Marco final da Campanha Base! Desbloqueia as Constelações Infinitas.',
    ruleSwitches: 3,
    speedScale: 1.68,
    unlock: { type: 'badge', id: 'badge_20', label: 'Insígnia: Viajante das Estrelas' },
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

  const extra = stage - 20;
  const worldNumber = Math.floor((stage - 1) / 5) + 1;
  const stageInWorld = ((stage - 1) % 5) + 1;
  const speedScale = +(1.68 + Math.min(0.16, extra * 0.015)).toFixed(3);
  const badgeName = INFINITE_BADGES[(extra - 1) % INFINITE_BADGES.length];

  return {
    stage,
    title: `Fase ${stage} · Constelação ${worldNumber} (${stageInWorld}/5)`,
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
