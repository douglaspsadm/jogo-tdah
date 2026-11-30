/**
 * Perfis etários, biomas calmos e símbolos com dupla codificação (Forma + Cor + Ícone)
 * para garantir acessibilidade para daltonismo e adaptação de tom por faixa etária.
 */

export const AGE_PROFILES = {
  kids: {
    id: 'kids',
    label: '7 a 10 anos',
    badge: 'Explorador',
    subtitle: 'Missões curtas, guia amigável e ritmo gentil.',
    dailyLimitMin: 15,
    defaultDurationSec: 180,
    initialSpeed: 0.42,
    minSpeed: 0.30,
    maxSpeed: 1.05,
    turboBonus: 0.28,
    spawnIntervalMs: 2200,
    minSpawnIntervalMs: 980,
    enableRuleSwitch: false,
    showReactionMs: false,
    guideName: 'Luma',
    copy: {
      welcomeTitle: 'Olá, Explorador!',
      step1: 'Deslize ou use as setas para passar pelos portais roxos.',
      step2: 'Agora, toque em ALVO só quando aparecer o símbolo brilhando!',
      ruleSwitch: 'Novo símbolo mágico! Agora toque só neste:',
      finishTitle: 'Mandou muito bem, Explorador!',
      finishSubtitle: 'Seu cérebro treinou foco e calma hoje. Que tal beber água ou esticar os braços?',
      dailyTip: 'Dica fora da tela: escolha UMA brincadeira ou tarefa de cada vez.',
    },
  },
  teens: {
    id: 'teens',
    label: '11 a 14 anos',
    badge: 'Navegador',
    subtitle: 'Desafios progressivos com troca de foco e perseguição ao Guardião.',
    dailyLimitMin: 20,
    defaultDurationSec: 240,
    initialSpeed: 0.52,
    minSpeed: 0.36,
    maxSpeed: 1.32,
    turboBonus: 0.36,
    spawnIntervalMs: 1850,
    minSpawnIntervalMs: 820,
    enableRuleSwitch: true,
    showReactionMs: true,
    guideName: 'Vega',
    copy: {
      welcomeTitle: 'Pronto para a trilha?',
      step1: 'Mantenha a nave passando pelas Zonas de Fluxo roxas para ganhar embalo.',
      step2: 'Toque em ALVO apenas quando surgir o símbolo destacado. Alcance o Guardião!',
      ruleSwitch: 'Mudança de regra! A partir de agora, o alvo é:',
      finishTitle: 'Missão concluída!',
      finishSubtitle: 'Você manteve o ritmo mesmo na aceleração máxima. Ótimo treino de atenção.',
      dailyTip: 'Dica fora da tela: divida sua próxima tarefa em um primeiro passo de 5 minutos.',
    },
  },
  adults: {
    id: 'adults',
    label: '15+ anos / Adultos',
    badge: 'Foco & Clareza',
    subtitle: 'Interface limpa, dupla tarefa adaptativa em alta progressão e métricas d\'.',
    dailyLimitMin: 25,
    defaultDurationSec: 240,
    initialSpeed: 0.60,
    minSpeed: 0.40,
    maxSpeed: 1.50,
    turboBonus: 0.42,
    spawnIntervalMs: 1650,
    minSpawnIntervalMs: 720,
    enableRuleSwitch: true,
    showReactionMs: true,
    guideName: 'Guia',
    copy: {
      welcomeTitle: 'Sessão de Atenção Adaptativa',
      step1: 'Conduza o módulo pelas Zonas de Fluxo roxas na pista.',
      step2: 'Acione ALVO somente diante do estímulo destacado (controle de impulso).',
      ruleSwitch: 'Flexibilidade cognitiva: o estímulo-alvo mudou para:',
      finishTitle: 'Sessão finalizada',
      finishSubtitle: 'Treino concluído na sua zona ótima de esforço. Faça uma pausa visual de 20 segundos.',
      dailyTip: 'Ponte prática: anote agora a única tarefa prioritária dos próximos 15 minutos.',
    },
  },
};

/**
 * Símbolos com DUPLA CODIFICAÇÃO obrigatória (forma geométrica distinta + cor de alto contraste + padrão interno)
 * para eliminar dependência exclusiva de cor (daltonismo).
 */
export const SPECIMENS = [
  {
    id: 'star',
    name: 'Estrela Dourada',
    shape: 'star',
    color: '#F59E0B',
    stroke: '#FEF3C7',
    accent: '#78350F',
  },
  {
    id: 'diamond',
    name: 'Losango Azul',
    shape: 'diamond',
    color: '#38BDF8',
    stroke: '#E0F2FE',
    accent: '#0C4A6E',
  },
  {
    id: 'hex',
    name: 'Hexágono Coral',
    shape: 'hexagon',
    color: '#F43F5E',
    stroke: '#FFE4E6',
    accent: '#881337',
  },
];

export const BIOMES = [
  {
    id: 'river',
    name: 'Rio dos Vagalumes',
    skyTop: '#0F172A',
    skyBottom: '#1E3A5F',
    bankColor: '#1E4D4B',
    bankEdge: '#2DD4BF',
    waterTop: '#0E7490',
    waterBottom: '#083344',
    zoneColor: '#C084FC',
    zoneGlow: 'rgba(192, 132, 252, 0.45)',
  },
  {
    id: 'clouds',
    name: 'Trilha das Nuvens',
    skyTop: '#1E1B4B',
    skyBottom: '#3730A3',
    bankColor: '#312E81',
    bankEdge: '#818CF8',
    waterTop: '#4338CA',
    waterBottom: '#1E1B4B',
    zoneColor: '#E879F9',
    zoneGlow: 'rgba(232, 121, 249, 0.45)',
  },
  {
    id: 'forest',
    name: 'Bosque dos Ventos',
    skyTop: '#064E3B',
    skyBottom: '#0F766E',
    bankColor: '#14532D',
    bankEdge: '#4ADE80',
    waterTop: '#0D9488',
    waterBottom: '#042F2E',
    zoneColor: '#A855F7',
    zoneGlow: 'rgba(168, 85, 247, 0.45)',
  },
];

export const ENERGY_STATES = [
  { id: 'calm', label: 'Calmo e pronto', icon: '🌿', suggestLowStim: false },
  { id: 'restless', label: 'Agitado / acelerado', icon: '⚡', suggestLowStim: true },
  { id: 'tired', label: 'Cansado / sem energia', icon: '🌙', suggestLowStim: true },
];
