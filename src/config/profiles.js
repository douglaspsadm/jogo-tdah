import { WORLDS } from './worlds.js';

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
      finishSubtitle: 'Você praticou foco e calma nesta travessia hoje. Que tal beber água ou esticar os braços?',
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
  teens_plus: {
    id: 'teens_plus',
    label: '15 a 17 anos',
    badge: 'Adolescente',
    subtitle: 'Maior autonomia, linguagem direta, desafios de flexibilidade e acompanhamento claro.',
    dailyLimitMin: 25,
    defaultDurationSec: 240,
    initialSpeed: 0.6,
    minSpeed: 0.4,
    maxSpeed: 1.5,
    turboBonus: 0.42,
    spawnIntervalMs: 1650,
    minSpawnIntervalMs: 720,
    enableRuleSwitch: true,
    showReactionMs: true,
    showDPrime: false,
    defaultPilotId: 'none',
    guideName: 'Vega',
    copy: {
      welcomeTitle: 'Expedição pronta para iniciar',
      step1: 'Conduza a nave pelas Zonas de Fluxo roxas para estabilizar o ritmo.',
      step2: 'Acione ALVO apenas quando aparecer o símbolo destacado. Observe os distratores.',
      ruleSwitch: 'Troca de foco anunciada: a partir de agora, o alvo é:',
      finishTitle: 'Etapa concluída',
      finishSubtitle: 'Bom controle de ritmo e atenção durante a sessão. Faça uma pausa breve antes de seguir.',
      dailyTip: 'Ponte prática: escolha 1 tarefa prioritária e defina um bloco curto de 10 minutos sem distrações.',
    },
  },
  adults: {
    id: 'adults',
    label: '18+ anos',
    badge: 'Foco & Clareza',
    subtitle: 'Interface minimalista, Nave Limpa padrão, dupla tarefa adaptativa e métricas d\' explicadas.',
    dailyLimitMin: 25,
    defaultDurationSec: 240,
    initialSpeed: 0.6,
    minSpeed: 0.4,
    maxSpeed: 1.5,
    turboBonus: 0.42,
    spawnIntervalMs: 1650,
    minSpawnIntervalMs: 720,
    enableRuleSwitch: true,
    showReactionMs: true,
    showDPrime: true,
    defaultPilotId: 'none',
    guideName: 'Guia',
    copy: {
      welcomeTitle: 'Foco & Clareza · Sessão Adaptativa',
      step1: 'Conduza o módulo pelas Zonas de Fluxo roxas na pista central.',
      step2: 'Acione ALVO apenas diante do estímulo destacado, mantendo controle do impulso.',
      ruleSwitch: 'Flexibilidade cognitiva: o estímulo-alvo mudou para:',
      finishTitle: 'Sessão finalizada',
      finishSubtitle: 'Atividade educacional registrada localmente. Recomenda-se uma pausa visual de 20 segundos.',
      dailyTip: 'Ponte para o cotidiano: anote agora a única tarefa prioritária dos próximos 15 minutos.',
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

export const BIOMES = WORLDS.map((w) => ({
  id: w.id,
  name: w.name,
  skyTop: w.skyTop,
  skyBottom: w.skyBottom,
  bankColor: w.bankColor,
  bankEdge: w.bankEdge,
  waterTop: w.waterTop,
  waterBottom: w.waterBottom,
  zoneColor: w.zoneColor,
  zoneGlow: w.zoneGlow,
}));

export const ENERGY_STATES = [
  { id: 'calm', label: 'Calmo e pronto', icon: '🌿', suggestLowStim: false },
  { id: 'restless', label: 'Agitado / acelerado', icon: '⚡', suggestLowStim: true },
  { id: 'tired', label: 'Cansado / sem energia', icon: '🌙', suggestLowStim: true },
];
