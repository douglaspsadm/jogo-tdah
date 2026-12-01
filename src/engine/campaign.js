import { WORLDS } from '../config/worlds.js';

/**
 * Sistema de Fases Infinitas (Fase 1, 2, 3... ∞) com progressão gradual de mecânicas
 * e desbloqueios criativos transparentes (zero loot boxes, zero dark patterns).
 *
 * Fase 1: 1 foco fixo (sem troca de regra) — limpa e acessível.
 * Fase 2: Ritmo mais rápido + Guardião mais ágil (ainda 1 foco fixo).
 * Fase 3: Introduz 1 troca anunciada de foco (flexibilidade cognitiva).
 * Fase 4+: 2 a 3 trocas progressivas + aumento gradual de ritmo + desbloqueios infinitos.
 */

export const STAGES_PER_WORLD = 5;

const CRAFT_SKIN_BASE = [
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

const WORLD_DEFINITIONS = WORLDS.map((w) => ({
  worldNumber: w.worldNumber,
  worldName: w.name,
  originalBiome: w.id,
  guardianKey: w.guardianKey,
}));

// Arco pedagógico de 5 etapas por mundo (hipótese de UX alinhada à escada adaptativa 75%–85%)
const STAGE_ARCHETYPES = [
  {
    stageInWorld: 1,
    gameplayGoal: 'Ambientação no cenário, navegação visuomotora e atenção seletiva estável',
  },
  {
    stageInWorld: 2,
    gameplayGoal: 'Atenção sustentada e calibração gradual de ritmo',
  },
  {
    stageInWorld: 3,
    gameplayGoal: 'Mudança anunciada de foco com flexibilidade cognitiva',
  },
  {
    stageInWorld: 4,
    gameplayGoal: 'Consolidação de trocas anunciadas e controle inibitório',
  },
  {
    stageInWorld: 5,
    gameplayGoal: 'Integração das habilidades e encontro com o Guardião do Mundo',
  },
];

const FIXED_STAGES = {
  // Mundo 1 · Vale dos Vagalumes (Fases 1–5)
  1: {
    title: 'Fase 1 · Primeiro Voo',
    narrativeGoal: 'Despertar a travessia pelo Vale dos Vagalumes.',
    description: 'Escolha 1 símbolo-alvo e familiarize-se com a navegação e os controles.',
    ruleSwitches: 0,
    speedScale: 1.0,
    unlock: { type: 'craft', id: 'comet', label: 'Nave Cometa' },
  },
  2: {
    title: 'Fase 2 · Correnteza Serena',
    narrativeGoal: 'Seguir o brilho calmo das margens até o horizonte.',
    description: 'Prática de atenção sustentada com foco único e adaptação gradual.',
    ruleSwitches: 0,
    speedScale: 1.03,
    unlock: { type: 'biome', id: 'clouds', label: 'Bioma: Ilhas das Nuvens' },
  },
  3: {
    title: 'Fase 3 · Troca de Foco',
    narrativeGoal: 'Acompanhar o primeiro sinal luminoso do vale.',
    description: 'Primeira mudança anunciada de foco durante a travessia.',
    ruleSwitches: 1,
    speedScale: 1.06,
    unlock: { type: 'biome', id: 'forest', label: 'Bioma: Bosque dos Ventos' },
  },
  4: {
    title: 'Fase 4 · Mente Flexível',
    narrativeGoal: 'Manter a clareza enquanto a rota muda duas vezes.',
    description: 'Consolidação com 2 trocas anunciadas de foco e controle inibitório.',
    ruleSwitches: 2,
    speedScale: 1.09,
    unlock: { type: 'craft', id: 'aurora', label: 'Nave Aurora' },
  },
  5: {
    title: 'Fase 5 · Guardião do Vale',
    narrativeGoal: 'Alcançar o Guardião dos Vagalumes e iluminar o capítulo.',
    description: 'Integração do Mundo 1: 2 trocas anunciadas e encontro com o Guardião.',
    ruleSwitches: 2,
    speedScale: 1.12,
    unlock: { type: 'biome', id: 'nebula', label: 'Bioma: Nebulosa Calma' },
  },

  // Mundo 2 · Ilhas das Nuvens (Fases 6–10)
  6: {
    title: 'Fase 6 · Vento nas Nuvens',
    narrativeGoal: 'Iniciar a expedição aérea entre as ilhas suspensas.',
    description: 'Entrada serena no Mundo 2 com 1 troca anunciada para ambientação.',
    ruleSwitches: 1,
    speedScale: 1.06,
    unlock: { type: 'craft', id: 'emerald', label: 'Nave Esmeralda' },
  },
  7: {
    title: 'Fase 7 · Correnteza Celeste',
    narrativeGoal: 'Sustentar o trajeto acima das camadas de nuvens.',
    description: 'Atenção sustentada em céu aberto com 1 troca anunciada.',
    ruleSwitches: 1,
    speedScale: 1.08,
    unlock: { type: 'badge', id: 'badge_7', label: 'Insígnia: Brisa Serena' },
  },
  8: {
    title: 'Fase 8 · Pontes de Algodão',
    narrativeGoal: 'Alternar a rota entre nuvens altas sem perder a calma.',
    description: 'Atenção seletiva firme com 2 trocas anunciadas de foco.',
    ruleSwitches: 2,
    speedScale: 1.1,
    unlock: { type: 'badge', id: 'badge_8', label: 'Insígnia: Asa Firme' },
  },
  9: {
    title: 'Fase 9 · Mirante das Alturas',
    narrativeGoal: 'Consolidar a travessia antes do encontro celeste.',
    description: 'Consolidação com 2 trocas anunciadas e rejeição serena de distratores.',
    ruleSwitches: 2,
    speedScale: 1.13,
    unlock: { type: 'craft', id: 'solar', label: 'Nave Solar' },
  },
  10: {
    title: 'Fase 10 · Guardião das Nuvens',
    narrativeGoal: 'Conectar-se ao Guardião das Nuvens no topo do arquipélago.',
    description: 'Marco final do Mundo 2: integração com 3 trocas anunciadas de foco.',
    ruleSwitches: 3,
    speedScale: 1.16,
    unlock: { type: 'badge', id: 'badge_10', label: 'Insígnia: Mestre das Nuvens (Fase 10)' },
  },

  // Mundo 3 · Bosque dos Ventos (Fases 11–15)
  11: {
    title: 'Fase 11 · Trilha das Copas',
    narrativeGoal: 'Adentrar o Bosque dos Ventos em ritmo equilibrado.',
    description: 'Entrada no Mundo 3 com 1 troca anunciada e leitura limpa do cenário.',
    ruleSwitches: 1,
    speedScale: 1.08,
    unlock: { type: 'badge', id: 'badge_11', label: 'Insígnia: Folha Ágil' },
  },
  12: {
    title: 'Fase 12 · Clareira Sonora',
    narrativeGoal: 'Atravessar a clareira mantendo atenção sustentada.',
    description: 'Ritmo estável com 2 trocas anunciadas sem ceder aos impulsos.',
    ruleSwitches: 2,
    speedScale: 1.1,
    unlock: { type: 'craft', id: 'sapphire', label: 'Nave Safira' },
  },
  13: {
    title: 'Fase 13 · Sopro da Floresta',
    narrativeGoal: 'Ajustar o foco ao movimento suave do bosque.',
    description: 'Prática de flexibilidade cognitiva com 2 trocas anunciadas.',
    ruleSwitches: 2,
    speedScale: 1.12,
    unlock: { type: 'badge', id: 'badge_13', label: 'Insígnia: Raiz Firme' },
  },
  14: {
    title: 'Fase 14 · Sendero Dourado',
    narrativeGoal: 'Preparar a chegada ao coração do Bosque dos Ventos.',
    description: 'Consolidação com 3 trocas anunciadas e precisão estável.',
    ruleSwitches: 3,
    speedScale: 1.15,
    unlock: { type: 'badge', id: 'badge_14', label: 'Insígnia: Olhar Atento' },
  },
  15: {
    title: 'Fase 15 · Guardião do Bosque',
    narrativeGoal: 'Alcançar o marco final do Bosque dos Ventos.',
    description: 'Encontro do Mundo 3: foco sustentado e 3 trocas anunciadas.',
    ruleSwitches: 3,
    speedScale: 1.18,
    unlock: { type: 'badge', id: 'badge_15', label: 'Insígnia: Guardião Verde' },
  },

  // Mundo 4 · Nebulosa Calma (Fases 16–20)
  16: {
    title: 'Fase 16 · Poeira Estelar',
    narrativeGoal: 'Iniciar a navegação serena pelo espaço profundo.',
    description: 'Entrada no Mundo 4 com 1 troca anunciada e horizonte amplo.',
    ruleSwitches: 1,
    speedScale: 1.1,
    unlock: { type: 'badge', id: 'badge_16', label: 'Insígnia: Luz Cósmica' },
  },
  17: {
    title: 'Fase 17 · Órbita Silenciosa',
    narrativeGoal: 'Manter a constância entre arcos de luz distantes.',
    description: 'Atenção sustentada na nebulosa com 2 trocas anunciadas.',
    ruleSwitches: 2,
    speedScale: 1.12,
    unlock: { type: 'badge', id: 'badge_17', label: 'Insígnia: Órbita Clara' },
  },
  18: {
    title: 'Fase 18 · Véu de Aurora',
    narrativeGoal: 'Alternar o foco com serenidade sob luz violeta.',
    description: 'Controle inibitório e 2 trocas anunciadas em ritmo fluido.',
    ruleSwitches: 2,
    speedScale: 1.15,
    unlock: { type: 'badge', id: 'badge_18', label: 'Insígnia: Véu Serena' },
  },
  19: {
    title: 'Fase 19 · Horizonte Violeta',
    narrativeGoal: 'Aproximar-se do marco final da campanha base.',
    description: 'Consolidação com 3 trocas anunciadas antes do Guardião.',
    ruleSwitches: 3,
    speedScale: 1.18,
    unlock: { type: 'badge', id: 'badge_19', label: 'Insígnia: Horizonte Vivo' },
  },
  20: {
    title: 'Fase 20 · Guardião da Nebulosa',
    narrativeGoal: 'Concluir a Campanha Base e abrir as Constelações Infinitas.',
    description: 'Marco final do Mundo 4: integração completa e encontro com o Guardião.',
    ruleSwitches: 3,
    speedScale: 1.2,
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

const INFINITE_SPEED_ARC = [1.12, 1.14, 1.16, 1.19, 1.22];
const INFINITE_SWITCH_ARC = [1, 2, 2, 3, 3];
const INFINITE_NARRATIVE_ARC = [
  'Explorar uma nova rota na constelação em ritmo calmo.',
  'Sustentar a atenção ao longo da travessia estelar.',
  'Adaptar o foco com trocas anunciadas de rota.',
  'Consolidar precisão e controle do impulso no trajeto.',
  'Alcançar o Guardião desta constelação.',
];

function adaptStageCopyForProfile(baseCfg, profileId) {
  if (!profileId) return baseCfg;

  const isKids = profileId === 'kids';
  const isAdults = profileId === 'adults';
  const isTeensPlus = profileId === 'teens_plus';

  // Coerência de ruleSwitches: kids (7-10) fica sem troca de regra no Mundo 1 (fases 1-5) e inicia suavemente no Mundo 2
  const resolvedSwitches = isKids
    ? baseCfg.stage < 6
      ? 0
      : Math.min(2, baseCfg.ruleSwitches)
    : baseCfg.ruleSwitches;

  const switchPhraseKids =
    resolvedSwitches === 0
      ? 'Mantenha o olhar em 1 símbolo até o fim.'
      : resolvedSwitches === 1
        ? 'O símbolo vai mudar 1 vez com aviso na tela.'
        : `O símbolo vai mudar ${resolvedSwitches} vezes com aviso na tela.`;

  if (isKids) {
    const kidsTitlesByPos = [
      `Fase ${baseCfg.stage} · Começando a Viagem`,
      `Fase ${baseCfg.stage} · Trilha Tranquila`,
      `Fase ${baseCfg.stage} · Caminho Brilhante`,
      `Fase ${baseCfg.stage} · Ritmo Firme`,
      `Fase ${baseCfg.stage} · Encontro com o Guardião`,
    ];
    const kidsDescByPos = [
      `Explore ${baseCfg.worldName} com calma. ${switchPhraseKids}`,
      `Siga o caminho luminoso em ${baseCfg.worldName}. ${switchPhraseKids}`,
      `Toque só no símbolo escolhido em ${baseCfg.worldName}. ${switchPhraseKids}`,
      `Continue firme e sem pressa em ${baseCfg.worldName}. ${switchPhraseKids}`,
      `Complete a travessia em ${baseCfg.worldName} e encontre o Guardião! ${switchPhraseKids}`,
    ];
    const kidsGoalByPos = [
      `Conhecer ${baseCfg.worldName} sem pressa.`,
      `Seguir o brilho calmo de ${baseCfg.worldName}.`,
      `Prestar atenção no símbolo certo em ${baseCfg.worldName}.`,
      `Manter a calma até o fim do caminho.`,
      `Chegar ao Guardião de ${baseCfg.worldName}.`,
    ];
    const idx = Math.max(0, Math.min(4, baseCfg.stageInWorld - 1));
    return {
      ...baseCfg,
      title: kidsTitlesByPos[idx],
      description: kidsDescByPos[idx],
      narrativeGoal: kidsGoalByPos[idx],
      ruleSwitches: resolvedSwitches,
    };
  }

  if (isAdults) {
    const switchPart =
      resolvedSwitches === 0
        ? 'Foco contínuo sem troca de regra.'
        : `${resolvedSwitches} ${resolvedSwitches === 1 ? 'troca anunciada' : 'trocas anunciadas'} de alvo.`;
    return {
      ...baseCfg,
      title: `Etapa ${baseCfg.stage} · ${baseCfg.worldName} (${baseCfg.stageInWorld}/5)`,
      description: `Sessão adaptativa em ${baseCfg.worldName}. ${switchPart}`,
      narrativeGoal: `Concluir a etapa ${baseCfg.stageInWorld}/5 de ${baseCfg.worldName}.`,
      ruleSwitches: resolvedSwitches,
    };
  }

  if (isTeensPlus) {
    const switchPart =
      resolvedSwitches === 0
        ? 'Foco único contínuo.'
        : `${resolvedSwitches} ${resolvedSwitches === 1 ? 'troca anunciada' : 'trocas anunciadas'} de foco.`;
    return {
      ...baseCfg,
      title: `Etapa ${baseCfg.stage} · ${baseCfg.worldName}`,
      description: `${baseCfg.description.replace(/controle inibitório/gi, 'rejeição de distratores').replace(/flexibilidade cognitiva/gi, 'troca de foco')} ${switchPart}`.trim(),
      ruleSwitches: resolvedSwitches,
    };
  }

  // teens (11-14)
  return {
    ...baseCfg,
    description: baseCfg.description
      .replace(/controle inibitório/gi, 'controle do impulso')
      .replace(/flexibilidade cognitiva/gi, 'troca rápida de foco'),
    ruleSwitches: resolvedSwitches,
  };
}

/**
 * Critério puro de participação mínima para liberar próxima fase (evita progressão AFK sem punição).
 */
export function didMeetStageCompletionCriteria(summary = {}, completedFully = false) {
  if (!completedFully) return false;
  const targetsShown = Number(summary?.targetsShown) || 0;
  const distractorsShown = Number(summary?.distractorsShown) || 0;
  const hits = Number(summary?.hits) || 0;
  const falseAlarms = Number(summary?.falseAlarms) || 0;
  const zonesHit = Number(summary?.zonesHit) || 0;
  const totalStimuli = targetsShown + distractorsShown;
  const activeInteractions = hits + falseAlarms + zonesHit;
  return totalStimuli >= 1 && activeInteractions >= 1;
}

export function getStageConfig(stageNumber = 1, profileId = null) {
  const stage = Math.max(1, Math.floor(Number(stageNumber) || 1));
  const worldNumber = Math.floor((stage - 1) / 5) + 1;
  const stageInWorld = ((stage - 1) % 5) + 1;
  const worldDef = WORLD_DEFINITIONS[(worldNumber - 1) % WORLD_DEFINITIONS.length];
  const archetype = STAGE_ARCHETYPES[stageInWorld - 1];

  let baseCfg;
  if (FIXED_STAGES[stage]) {
    baseCfg = {
      stage,
      worldNumber,
      stageInWorld,
      worldName: worldDef.worldName,
      originalBiome: worldDef.originalBiome,
      guardianKey: worldDef.guardianKey,
      gameplayGoal: archetype.gameplayGoal,
      ...FIXED_STAGES[stage],
    };
  } else {
    const extra = stage - 20;
    const speedScale = INFINITE_SPEED_ARC[stageInWorld - 1];
    const ruleSwitches = INFINITE_SWITCH_ARC[stageInWorld - 1];
    const narrativeGoal = INFINITE_NARRATIVE_ARC[stageInWorld - 1];
    const badgeName = INFINITE_BADGES[(extra - 1) % INFINITE_BADGES.length];

    baseCfg = {
      stage,
      worldNumber,
      stageInWorld,
      worldName: `Constelação ${worldNumber} · ${worldDef.worldName}`,
      originalBiome: worldDef.originalBiome,
      guardianKey: worldDef.guardianKey,
      narrativeGoal,
      gameplayGoal: archetype.gameplayGoal,
      title: `Fase ${stage} · Constelação ${worldNumber} (${stageInWorld}/5)`,
      description: `${archetype.gameplayGoal} (${ruleSwitches} ${ruleSwitches === 1 ? 'troca anunciada' : 'trocas anunciadas'}).`,
      ruleSwitches,
      speedScale,
      unlock: {
        type: 'badge',
        id: `badge_${stage}`,
        label: `Insígnia: ${badgeName} (Fase ${stage})`,
      },
    };
  }

  return adaptStageCopyForProfile(baseCfg, profileId);
}

export const BIOME_ID_TO_INDEX = Object.freeze({
  river: 0,
  clouds: 1,
  forest: 2,
  nebula: 3,
});

// Fonte única de verdade para desbloqueios: derivada diretamente de FIXED_STAGES.unlock
const CRAFT_UNLOCK_STAGE_BY_ID = { classic: 1 };
const BIOME_UNLOCK_STAGE_BY_ID = { river: 1 };
for (const [stageKey, stg] of Object.entries(FIXED_STAGES)) {
  const unlockStage = Number(stageKey) + 1;
  if (stg.unlock?.type === 'craft' && stg.unlock.id && !CRAFT_UNLOCK_STAGE_BY_ID[stg.unlock.id]) {
    CRAFT_UNLOCK_STAGE_BY_ID[stg.unlock.id] = unlockStage;
  }
  if (stg.unlock?.type === 'biome' && stg.unlock.id && !BIOME_UNLOCK_STAGE_BY_ID[stg.unlock.id]) {
    BIOME_UNLOCK_STAGE_BY_ID[stg.unlock.id] = unlockStage;
  }
}

export const CRAFT_SKINS = CRAFT_SKIN_BASE.map((skin) => ({
  ...skin,
  unlockedAtStage: CRAFT_UNLOCK_STAGE_BY_ID[skin.id] ?? skin.unlockedAtStage ?? 1,
}));

/**
 * Retorna os IDs de biomas desbloqueados até a fase atual (derivado de FIXED_STAGES).
 */
export function getUnlockedBiomeIds(currentStage = 1) {
  return Object.keys(BIOME_ID_TO_INDEX).filter(
    (biomeId) => currentStage >= (BIOME_UNLOCK_STAGE_BY_ID[biomeId] ?? 1)
  );
}

/**
 * Retorna as skins de nave desbloqueadas até a fase atual.
 */
export function getUnlockedCraftSkins(currentStage = 1) {
  return CRAFT_SKINS.filter((skin) => currentStage >= skin.unlockedAtStage);
}

/**
 * Resolve explicitamente as 4 variáveis desacopladas de personalização de uma missão:
 * 1. originalBiome — bioma canônico do mundo da fase
 * 2. selectedBiome — bioma escolhido pelo jogador entre os desbloqueados (ou originalBiome)
 * 3. selectedCraft — nave escolhida pelo jogador entre as desbloqueadas
 * 4. worldGuardian — Guardião associado ao mundo da fase (preservado mesmo ao trocar o cenário)
 */
export function resolveMissionCustomization({
  stage = 1,
  currentStage = 1,
  selectedBiomeId = null,
  selectedCraftId = 'classic',
  profileId = null,
} = {}) {
  const stageConfig = getStageConfig(stage, profileId);
  const progressStage = Math.max(1, Number(currentStage) || 1);
  const unlockedBiomes = getUnlockedBiomeIds(progressStage);
  const unlockedCrafts = getUnlockedCraftSkins(progressStage);

  const originalBiome = stageConfig.originalBiome;
  const fallbackBiome = unlockedBiomes.includes(originalBiome) ? originalBiome : 'river';
  const selectedBiome =
    selectedBiomeId && unlockedBiomes.includes(selectedBiomeId)
      ? selectedBiomeId
      : fallbackBiome;

  const selectedCraft =
    unlockedCrafts.find((skin) => skin.id === selectedCraftId) ||
    unlockedCrafts[0] ||
    CRAFT_SKINS[0];

  return {
    stageConfig,
    originalBiome,
    selectedBiome,
    selectedBiomeIndex: BIOME_ID_TO_INDEX[selectedBiome] ?? 0,
    isUsingCustomBiome: selectedBiome !== originalBiome,
    selectedCraft,
    worldGuardian: stageConfig.guardianKey,
    unlockedBiomes,
    unlockedCrafts,
  };
}
