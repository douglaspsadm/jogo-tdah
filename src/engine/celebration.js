import { getBossSpriteConfig, getGuardianPortraitSrc } from './sprites.js';
import { getWorldMeta, getWorldNumberForStage, STAGES_PER_WORLD } from './worldmap.js';

/**
 * Resolve os dados da tela de celebração/encerramento conforme:
 * - Tipo A: Missão concluída (padrão)
 * - Tipo B: Mundo concluído (5ª fase do mundo)
 * - Tipo C: Sessão encerrada voluntariamente (completedFully === false)
 * - Tipo D: Experiência adulta (profileId === 'adults')
 */
export function buildCelebrationViewModel({
  profileId = 'kids',
  stage = 1,
  stageTitle = '',
  completedFully = true,
  unlockedItem = null,
  bossCaptures = null,
  isReplay = false,
  metParticipationCriteria = true,
}) {
  const worldNumber = getWorldNumberForStage(stage);
  const stageInWorld = ((Math.max(1, stage) - 1) % STAGES_PER_WORLD) + 1;
  const isWorldComplete = completedFully && stageInWorld === STAGES_PER_WORLD;
  const worldInfo = getWorldMeta(worldNumber);
  const nextWorldInfo = getWorldMeta(worldNumber + 1);
  const bossConfig = getBossSpriteConfig(worldNumber);
  const guardianSrc = bossConfig.portraitSrc || getGuardianPortraitSrc(bossConfig.key);
  const reachedGuardian = bossCaptures === null ? true : Number(bossCaptures) > 0;

  // Tipo C — Sessão encerrada voluntariamente (sempre respeitoso, nunca fracasso)
  if (!completedFully) {
    return {
      kind: 'voluntary',
      pill: profileId === 'adults' ? 'Sessão finalizada' : 'Pausa segura',
      title: 'Sessão encerrada.',
      subtitle:
        profileId === 'adults'
          ? 'Registro de atividade salvo localmente. Você pode retomar quando desejar.'
          : 'Está tudo bem parar por aqui. Seu progresso já salvo continua seguro.',
      meta: `${worldInfo.name} · Fase ${stage}${stageTitle ? ` — ${stageTitle}` : ''}`,
      unlockText: null,
      nextDestination: null,
      guardianSrc: null,
      guardianAlt: '',
      primaryActionLabel: 'Ver resumo da sessão',
    };
  }

  // Encerramento acolhedor sem participação mínima (AFK) — sem punição, mantém etapa disponível
  if (!metParticipationCriteria) {
    return {
      kind: 'voluntary',
      pill: profileId === 'adults' ? 'Sessão sem interação' : 'Tudo bem pausar',
      title: 'Sessão finalizada.',
      subtitle:
        'Parece que você precisou se afastar um pouco. Tudo bem — esta etapa continua pronta no mapa para quando quiser tentar de novo.',
      meta: `${worldInfo.name} · Fase ${stage}${stageTitle ? ` — ${stageTitle}` : ''}`,
      unlockText: null,
      nextDestination: null,
      guardianSrc: null,
      guardianAlt: '',
      primaryActionLabel: 'Ver resumo da sessão',
    };
  }

  // Tipo D — Experiência adulta (minimalista e informativa)
  if (profileId === 'adults') {
    return {
      kind: 'adult',
      pill: isWorldComplete ? `Capítulo ${worldNumber} concluído` : 'Sessão finalizada',
      title: isWorldComplete ? `${worldInfo.name} concluído.` : 'Sessão finalizada.',
      subtitle: isWorldComplete
        ? isReplay
          ? `Etapa final de ${worldInfo.name} concluída novamente. Registro salvo localmente.`
          : `Registro de atividade completo. Próximo capítulo disponível: ${nextWorldInfo.name}.`
        : 'Registro de atividade disponível no resumo da sessão.',
      meta: `${worldInfo.name} · Fase ${stage}${stageTitle ? ` — ${stageTitle}` : ''}`,
      unlockText: unlockedItem ? `Desbloqueado: ${unlockedItem.label}` : null,
      nextDestination:
        isWorldComplete && !isReplay ? `Próximo destino: ${nextWorldInfo.name}` : null,
      guardianSrc,
      guardianAlt: bossConfig.name,
      primaryActionLabel: 'Ver registro da sessão',
    };
  }

  // Tipo B — Mundo concluído (5ª fase do mundo)
  if (isWorldComplete) {
    const isTeenPlus = profileId === 'teens_plus';
    return {
      kind: 'world',
      pill: isTeenPlus ? `Capítulo ${worldNumber} concluído` : `Mundo ${worldNumber} concluído`,
      title: isTeenPlus
        ? `${worldInfo.name} concluído!`
        : `${worldInfo.name} voltou a brilhar!`,
      subtitle: reachedGuardian
        ? isTeenPlus
          ? `Você concluiu as 5 etapas de ${worldInfo.name} e alcançou ${bossConfig.name}.`
          : `Você completou as 5 fases deste capítulo e alcançou ${bossConfig.name}.`
        : `Você completou as 5 fases de ${worldInfo.name} com constância!`,
      meta: `Capítulo ${worldNumber} · ${worldInfo.name}`,
      unlockText: unlockedItem ? `Recompensa da expedição: ${unlockedItem.label}` : null,
      nextDestination: isReplay
        ? `Capítulo concluído novamente em ${worldInfo.name}.`
        : isTeenPlus
          ? `Próximo destino disponível: ${nextWorldInfo.name}.`
          : `Uma nova expedição aguarda em ${nextWorldInfo.name}.`,
      guardianSrc,
      guardianAlt: bossConfig.name,
      primaryActionLabel: 'Ver resumo da sessão',
    };
  }

  // Tipo A — Missão concluída
  const isTeenPlus = profileId === 'teens_plus';
  return {
    kind: 'mission',
    pill: isTeenPlus ? 'Etapa concluída' : 'Missão concluída',
    title: isTeenPlus ? 'Etapa concluída!' : 'Você conseguiu!',
    subtitle: reachedGuardian
      ? isTeenPlus
        ? `Guardião alcançado em ${worldInfo.name}. Próxima etapa disponível no mapa.`
        : `Guardião alcançado! Mais uma etapa da sua expedição em ${worldInfo.name} concluída.`
      : isTeenPlus
        ? `Etapa concluída em ${worldInfo.name}. Próxima etapa disponível no mapa.`
        : `Mais uma etapa da sua expedição em ${worldInfo.name} concluída com calma!`,
    meta: `Fase ${stage}${stageTitle ? ` — ${stageTitle}` : ''}`,
    unlockText: unlockedItem ? `Desbloqueado: ${unlockedItem.label}` : null,
    nextDestination: null,
    guardianSrc,
    guardianAlt: bossConfig.name,
    primaryActionLabel: 'Ver resumo da sessão',
  };
}
