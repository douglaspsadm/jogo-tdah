import { AGE_PROFILES } from '../config/profiles.js';
import {
  aggregateProgress,
  buildExpeditionProgress,
  buildProgressSvg,
  canUsePostSessionReflection,
  formatSessionHistoryItem,
} from '../engine/progress.js';

/**
 * Módulo de UI do Painel de Evolução (Etapa 5 — modularização de src/main.js).
 * Separa A. Progresso da Expedição de B. Registro de Sessões e usa DOM API segura.
 */

const PRINT_PROMPTS = {
  kids: [
    'O que deixou você mais calmo durante a trilha de hoje?',
    'Quando a nave ficou mais rápida, o que te ajudou a não clicar antes da hora?',
    'Combinado fora da tela: escolha UMA tarefa curta para fazer antes da próxima pausa.',
  ],
  teens: [
    'Em qual momento você sentiu mais facilidade para manter o ritmo sem se distrair?',
    'Como você lidou com a troca de símbolo-alvo na metade da missão?',
    'Ponte prática: qual tarefa escolar ou pessoal pode ser dividida em 1 passo de 5 minutos hoje?',
  ],
  teens_plus: [
    'Em quais trechos você manteve maior estabilidade entre atenção seletiva e controle de impulso?',
    'O que ajudou a retomar o ritmo após uma troca anunciada de foco?',
    'Ponte prática: defina 1 bloco curto de 10 minutos para iniciar uma tarefa prioritária hoje.',
  ],
  adults: [
    "Qual padrão você percebeu entre sua energia inicial e sua consistência (d' / rejeição de distratores)?",
    'O Modo Foco (redução visual) ou a Pausa Segura ajudaram a recuperar o ritmo?',
    'Foco único pós-sessão: defina 1 entrega prioritária pelos próximos 15 minutos com notificações silenciadas.',
  ],
};

export function buildMetricCardNode({ val, label, sub = '' }) {
  const card = document.createElement('div');
  card.className = 'metric-card';

  const valEl = document.createElement('div');
  valEl.className = 'metric-card__val';
  valEl.textContent = val;

  const labelEl = document.createElement('div');
  labelEl.className = 'metric-card__label';
  labelEl.textContent = label;

  card.append(valEl, labelEl);

  if (sub) {
    const subEl = document.createElement('div');
    subEl.className = 'metric-card__sub';
    subEl.textContent = sub;
    card.appendChild(subEl);
  }
  return card;
}

export function renderProgressPanelView({ store, profileId, crewAlias = '', nodes }) {
  const profile = AGE_PROFILES[profileId] || AGE_PROFILES.kids;
  const isAdult = profile.id === 'adults';
  const expedition = buildExpeditionProgress(store, profile.id);
  const agg = aggregateProgress(store.sessions, store.totals);

  // A. Progresso da Expedição
  if (nodes.progressExpedition) {
    nodes.progressExpedition.textContent = '';
    const expCards = [
      { val: String(expedition.worldsExplored), label: 'Mundos explorados' },
      { val: String(expedition.completedStages), label: 'Fases concluídas' },
      { val: String(expedition.guardiansReached), label: 'Guardiões alcançados' },
      {
        val: `${expedition.unlockedCraftsCount} / ${expedition.unlockedBiomesCount}`,
        label: 'Naves / Biomas',
        sub: 'desbloqueados localmente',
      },
    ];
    expCards.forEach((c) => nodes.progressExpedition.appendChild(buildMetricCardNode(c)));
  }

  if (nodes.progressBadges) {
    nodes.progressBadges.textContent = '';
    const badges = Array.isArray(store.badges) ? store.badges : [];
    if (badges.length === 0) {
      const emptyB = document.createElement('p');
      emptyB.className = 'chart-note';
      emptyB.textContent = 'Suas insígnias conquistadas na expedição aparecerão aqui conforme avançar.';
      nodes.progressBadges.appendChild(emptyB);
    } else {
      badges.forEach((badgeLabel) => {
        const chip = document.createElement('span');
        chip.className = 'pill';
        chip.textContent = `🏅 ${badgeLabel}`;
        nodes.progressBadges.appendChild(chip);
      });
    }
  }

  if (nodes.progressMemory) {
    nodes.progressMemory.textContent = '';
    const memList = Array.isArray(store.memoryHistory) ? store.memoryHistory : [];
    if (memList.length === 0) {
      const emptyM = document.createElement('p');
      emptyM.className = 'chart-note';
      emptyM.textContent = 'Nenhuma rodada de Memória de Trabalho registrada ainda.';
      nodes.progressMemory.appendChild(emptyM);
    } else {
      memList.slice(0, 6).forEach((m) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'history-item';
        rowEl.textContent = `${m.date || 'Hoje'} · Sequência nível ${m.level} (${m.roundsCompleted} ${m.roundsCompleted === 1 ? 'rodada' : 'rodadas'})`;
        nodes.progressMemory.appendChild(rowEl);
      });
    }
  }

  if (nodes.progressNextDestination) {
    const next = expedition.nextDestination;
    nodes.progressNextDestination.textContent = `Próximo destino: Mundo ${next.worldNumber} (${next.worldName}) · Fase ${next.stage} — ${next.stageTitle}`;
  }

  // B. Registro de Sessões (KPIs)
  const kpis = [
    { val: String(agg.totalSessions), label: 'Sessões registradas' },
    { val: agg.avgSelective !== null ? `${agg.avgSelective}%` : '—', label: 'Atenção Seletiva' },
    { val: agg.avgImpulse !== null ? `${agg.avgImpulse}%` : '—', label: 'Rejeição Distratores' },
    { val: agg.avgNavigation !== null ? `${agg.avgNavigation}%` : '—', label: 'Navegação Média' },
    { val: agg.bestPeakRatio !== null ? `${agg.bestPeakRatio}x` : '—', label: 'Melhor Ritmo' },
  ];
  if (profile.showDPrime) {
    if (agg.avgDPrime !== null) {
      kpis.push({
        val: agg.avgDPrime.toFixed(2),
        label: "d' Médio",
        sub: 'métrica educacional',
      });
    } else if (agg.totalSessions > 0) {
      kpis.push({
        val: '—',
        label: "d' Médio",
        sub: 'amostra insuficiente (< 4 alvos e 4 distratores)',
      });
    }
  }

  nodes.progressKpis.textContent = '';
  kpis.forEach((k) => nodes.progressKpis.appendChild(buildMetricCardNode(k)));

  // Gráfico histórico (3 séries: atenção seletiva, rejeição de distratores, navegação)
  const svgMarkup = buildProgressSvg(agg.trendPoints, {
    isAdult,
    showNavigation: true,
  });
  nodes.progressChart.textContent = '';
  const ParserCtor = typeof window !== 'undefined' ? window.DOMParser : null;
  if (typeof ParserCtor === 'function') {
    const parsed = new ParserCtor().parseFromString(svgMarkup, 'text/html');
    Array.from(parsed.body.childNodes).forEach((child) => {
      const imported =
        typeof document.importNode === 'function' ? document.importNode(child, true) : child;
      nodes.progressChart.appendChild(imported);
    });
  } else {
    const fallbackEl = document.createElement('div');
    fallbackEl.className = 'chart-fallback';
    fallbackEl.textContent = svgMarkup;
    nodes.progressChart.appendChild(fallbackEl);
  }

  // Histórico detalhado de sessões com n/N, duração, fase, bioma, RT±var e d'
  nodes.progressHistory.textContent = '';
  if (!Array.isArray(store.sessions) || store.sessions.length === 0) {
    const emptyP = document.createElement('p');
    emptyP.className = 'chart-empty';
    emptyP.textContent =
      'Nenhuma missão registrada ainda. Complete sua primeira missão para começar o histórico local.';
    nodes.progressHistory.appendChild(emptyP);
  } else {
    const allowReflection = canUsePostSessionReflection(profile.id);
    store.sessions.slice(0, 12).forEach((s) => {
      const row = formatSessionHistoryItem(s, { includeReflection: allowReflection });
      const item = document.createElement('article');
      item.className = 'history-item history-item--detailed';

      const head = document.createElement('div');
      head.className = 'history-item__head';

      const title = document.createElement('strong');
      title.textContent = `${row.stageLabel} · ${row.biome}`;

      const meta = document.createElement('span');
      meta.className = 'history-item__meta';
      meta.textContent = `${row.date} · ${row.durationLabel}${row.completedFully ? '' : ' · encerrada antes'}`;

      head.append(title, meta);

      const metricsLine = document.createElement('div');
      metricsLine.className = 'history-item__metrics';
      metricsLine.textContent = `Atenção ${row.selectiveText} · Distratores ${row.impulseText} · Navegação ${row.navigationText}`;

      item.append(head, metricsLine);

      const extras = [];
      if (profile.showReactionMs && row.rtText) extras.push(`TR ${row.rtText}`);
      if (profile.showDPrime && row.dPrimeText) extras.push(row.dPrimeText);
      if (row.peakText) extras.push(`Ritmo ${row.peakText}`);

      if (extras.length > 0) {
        const extraLine = document.createElement('div');
        extraLine.className = 'history-item__extra';
        extraLine.textContent = extras.join(' · ');
        item.appendChild(extraLine);
      }

      if (row.reflection) {
        const reflEl = document.createElement('p');
        reflEl.className = 'history-item__reflection';
        reflEl.textContent = `Nota pessoal: "${row.reflection}"`;
        item.appendChild(reflEl);
      }

      nodes.progressHistory.appendChild(item);
    });
  }

  // Folha imprimível A4 (Cartão de Apoio & Rotina Primeiro -> Depois)
  const aliasPart = crewAlias ? `Tripulante: ${crewAlias} · ` : '';
  nodes.printMeta.textContent = `${aliasPart}Perfil: ${profile.label} (${profile.badge}) · Gerado em ${new Date().toLocaleDateString('pt-BR')} · Uso educacional local`;
  nodes.printStats.textContent = '';
  const printKpis = kpis.slice(0, 4);
  if (profile.showDPrime && agg.avgDPrime !== null) {
    const dPrimeKpi = kpis.find((k) => k.label === "d' Médio");
    if (dPrimeKpi && !printKpis.includes(dPrimeKpi)) {
      printKpis.push(dPrimeKpi);
    }
  }
  printKpis.forEach((k) => {
    const box = document.createElement('div');
    box.className = 'print-stat-box';
    const strong = document.createElement('strong');
    strong.textContent = k.val;
    box.append(strong, document.createElement('br'), document.createTextNode(k.label));
    nodes.printStats.appendChild(box);
  });
  nodes.printPrompts.textContent = '';
  (PRINT_PROMPTS[profile.id] || PRINT_PROMPTS.kids).forEach((txt) => {
    const li = document.createElement('li');
    li.textContent = txt;
    nodes.printPrompts.appendChild(li);
  });
}
