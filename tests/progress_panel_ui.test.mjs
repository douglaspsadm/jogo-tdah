import test from 'node:test';
import assert from 'node:assert/strict';

import { renderProgressPanelView } from '../src/ui/progress-panel.js';

function createMockElement(tag = 'div') {
  const el = {
    tagName: tag.toUpperCase(),
    className: '',
    _text: '',
    _html: '',
    children: [],
    get textContent() {
      if (this.children.length === 0) return this._text;
      return this._text + this.children.map((c) => c.textContent).join(' ');
    },
    set textContent(v) {
      this._text = String(v ?? '');
      this.children = [];
    },
    get innerHTML() {
      return this._html;
    },
    set innerHTML(v) {
      this._html = String(v ?? '');
      this.children = [];
      this._text = '';
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    append(...items) {
      items.forEach((it) => this.children.push(it));
    },
  };
  return el;
}

function withMockDocument(fn) {
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement: (tag) => createMockElement(tag),
    createTextNode: (txt) => ({ textContent: String(txt ?? '') }),
  };
  try {
    fn();
  } finally {
    globalThis.document = prevDoc;
  }
}

const SAMPLE_STORE = {
  currentStage: 6,
  badges: ['Explorador do Vale'],
  totals: { sessions: 2, seconds: 360, bossCaptures: 1 },
  sessions: [
    {
      id: 's2',
      date: '2026-12-01',
      stage: 5,
      biome: '<img src=x onerror=alert(1)>',
      durationSec: 180,
      completedFully: true,
      reflection: 'Foco estável hoje.',
      summary: {
        selectiveAttention: 85,
        hits: 6,
        targetsShown: 7,
        impulseControl: 80,
        correctRejections: 4,
        distractorsShown: 5,
        navigationAccuracy: 90,
        zonesHit: 9,
        zonesTotal: 10,
        avgReactionMs: 420,
        rtVariabilityMs: 35,
        dPrime: 1.85,
        peakSpeedRatio: 1.7,
        bossCaptures: 1,
      },
    },
  ],
};

function makeNodes() {
  return {
    progressExpedition: createMockElement('div'),
    progressNextDestination: createMockElement('p'),
    progressKpis: createMockElement('div'),
    progressChart: createMockElement('div'),
    progressHistory: createMockElement('div'),
    printMeta: createMockElement('p'),
    printStats: createMockElement('div'),
    printPrompts: createMockElement('ul'),
  };
}

test('Etapa 13: renderProgressPanelView oculta TR e d\' para kids e oculta d\'/reflexão para teens/teens_plus', () => {
  withMockDocument(() => {
    const kidsNodes = makeNodes();
    renderProgressPanelView({
      store: SAMPLE_STORE,
      profileId: 'kids',
      crewAlias: 'Lia',
      nodes: kidsNodes,
    });
    assert.ok(!kidsNodes.progressKpis.textContent.includes("d' Médio"), 'kids não deve ver d\' Médio');
    assert.ok(!kidsNodes.progressHistory.textContent.includes('TR 420'), 'kids não deve ver TR');
    assert.ok(!kidsNodes.progressHistory.textContent.includes("d' 1.85"), 'kids não deve ver d\'');
    assert.ok(!kidsNodes.progressHistory.textContent.includes('Nota pessoal:'), 'kids não deve ver reflexão');
    assert.ok(kidsNodes.printMeta.textContent.includes('Tripulante: Lia'));

    const teensNodes = makeNodes();
    renderProgressPanelView({ store: SAMPLE_STORE, profileId: 'teens', nodes: teensNodes });
    assert.ok(teensNodes.progressHistory.textContent.includes('TR 420'), 'teens pode ver TR');
    assert.ok(!teensNodes.progressKpis.textContent.includes("d' Médio"), 'teens não deve ver d\'');
    assert.ok(!teensNodes.progressHistory.textContent.includes('Nota pessoal:'), 'teens não deve ver reflexão');

    const adultNodes = makeNodes();
    renderProgressPanelView({ store: SAMPLE_STORE, profileId: 'adults', nodes: adultNodes });
    assert.ok(adultNodes.progressKpis.textContent.includes("d' Médio"), 'adults deve ver d\' Médio');
    assert.ok(adultNodes.progressHistory.textContent.includes("d' 1.85"), 'adults deve ver d\' no histórico');
    assert.ok(adultNodes.progressHistory.textContent.includes('Nota pessoal: "Foco estável hoje."'));
    // Dados de sessão são inseridos via textContent (sem innerHTML inseguro no histórico)
    assert.equal(adultNodes.progressHistory.innerHTML, '');
    // Cartão A4 inclui d' Médio para adults
    assert.ok(adultNodes.printStats.textContent.includes("d' Médio"), 'printStats deve incluir d\' Médio para adults');
    assert.ok(!kidsNodes.printStats.textContent.includes("d' Médio"), 'printStats não deve incluir d\' Médio para kids');
  });
});

test('Auditoria Bloco 3 ([A-04]): closeAccessibleModal fora de ordem preserva inert enquanto outro modal segue aberto', async () => {
  const { openAccessibleModal, closeAccessibleModal } = await import('../src/ui/a11y-modal.js');
  const topbar = { id: 'topbar', inert: false };
  const app = { id: 'app', inert: false };
  const modalA = { id: 'modal-a', hidden: true, inert: false, querySelector: () => null };
  const modalB = { id: 'modal-b', hidden: true, inert: false, querySelector: () => null };

  const prevDoc = globalThis.document;
  globalThis.document = {
    activeElement: null,
    getElementById: (id) => (id === 'topbar' ? topbar : id === 'app' ? app : null),
    querySelector: () => null,
  };
  try {
    openAccessibleModal(modalA);
    assert.equal(topbar.inert, true);
    assert.equal(app.inert, true);
    assert.equal(modalA.inert, false);

    openAccessibleModal(modalB);
    assert.equal(modalA.inert, true);
    assert.equal(modalB.inert, false);

    // Fecha modalB (topo) -> modalA volta a ficar ativo e topbar/app seguem inert
    closeAccessibleModal(modalB);
    assert.equal(modalA.inert, false);
    assert.equal(topbar.inert, true);
    assert.equal(app.inert, true);

    // Reabre modalB e fecha modalA fora de ordem -> modalB permanece ativo (inert: false)
    openAccessibleModal(modalB);
    closeAccessibleModal(modalA);
    assert.equal(modalB.inert, false);

    // Fecha modalB -> limpa pilha
    closeAccessibleModal(modalB);
  } finally {
    globalThis.document = prevDoc;
  }
});
