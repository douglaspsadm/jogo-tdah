import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  aggregateProgress,
  buildExpeditionProgress,
  buildProgressSvg,
  canUsePostSessionReflection,
  formatSessionHistoryItem,
  parseBackupJson,
} from '../src/engine/progress.js';
import { recordCompletedSession, saveSessionReflection } from '../src/engine/storage.js';

const ROOT = process.cwd();

test('Etapa 5: buildExpeditionProgress separa Progresso da Expedição (mundos, fases, Guardiões, desbloqueios e próximo destino)', () => {
  const store = {
    currentStage: 7,
    sessions: [
      { summary: { bossCaptures: 2 } },
      { summary: { bossCaptures: 1 } },
    ],
  };

  const exp = buildExpeditionProgress(store);
  assert.equal(exp.completedStages, 6);
  assert.equal(exp.worldsExplored, 2);
  assert.equal(exp.worldsCompleted, 1);
  assert.equal(exp.guardiansReached, 3);
  assert.ok(exp.unlockedBiomesCount >= 2);
  assert.ok(exp.unlockedCraftsCount >= 2);
  assert.equal(exp.nextDestination.stage, 7);
  assert.equal(exp.nextDestination.worldNumber, 2);
  assert.ok(exp.nextDestination.worldName.length > 0);
  assert.ok(exp.nextDestination.stageTitle.length > 0);
});

test('Etapa 5: formatSessionHistoryItem exibe n/N, duração, fase, bioma, RT±variabilidade, d\' educacional e preserva null', () => {
  const full = formatSessionHistoryItem(
    {
      id: 's1',
      date: '2026-11-30',
      biome: 'Vale dos Vagalumes',
      stage: 3,
      durationSec: 185,
      completedFully: true,
      reflection: 'Fiquei mais estável após ativar baixo estímulo.',
      summary: {
        selectiveAttention: 80,
        hits: 8,
        targetsShown: 10,
        impulseControl: 90,
        correctRejections: 9,
        distractorsShown: 10,
        navigationAccuracy: 75,
        zonesHit: 15,
        zonesTotal: 20,
        avgReactionMs: 490,
        rtVariabilityMs: 62,
        dPrime: 1.92,
        peakSpeedRatio: 1.6,
      },
    },
    { includeReflection: true }
  );

  assert.equal(full.stageLabel, 'Fase 3');
  assert.equal(full.biome, 'Vale dos Vagalumes');
  assert.equal(full.durationLabel, '3 min');
  assert.equal(full.selectiveText, '80% (8/10)');
  assert.equal(full.impulseText, '90% (9/10)');
  assert.equal(full.navigationText, '75% (15/20)');
  assert.equal(full.rtText, '490 ms (±62 ms)');
  assert.ok(full.dPrimeText.includes("d' 1.92"));
  assert.ok(full.dPrimeText.includes('educacional'));
  assert.equal(full.reflection, 'Fiquei mais estável após ativar baixo estímulo.');

  const empty = formatSessionHistoryItem(
    {
      id: 's2',
      date: '2026-11-30',
      durationSec: 45,
      summary: {
        selectiveAttention: null,
        impulseControl: null,
        navigationAccuracy: null,
        avgReactionMs: null,
        dPrime: null,
      },
    },
    { includeReflection: false }
  );

  assert.equal(empty.durationLabel, '45s');
  assert.equal(empty.selectiveText, 'Dados insuficientes');
  assert.equal(empty.impulseText, 'Dados insuficientes');
  assert.equal(empty.navigationText, 'Dados insuficientes');
  assert.equal(empty.rtText, null);
  assert.equal(empty.dPrimeText, null);
  assert.equal(empty.reflection, null);
});

test('Etapa 5: gráfico histórico inclui 3 séries (seletiva, distratores, navegação), legenda acessível e explica faixa 75-85% como calibração', () => {
  const agg = aggregateProgress([
    {
      date: '2026-11-30',
      durationSec: 180,
      summary: { selectiveAttention: 84, impulseControl: 92, navigationAccuracy: 78 },
    },
    {
      date: '2026-11-29',
      durationSec: 180,
      summary: { selectiveAttention: 76, impulseControl: 85, navigationAccuracy: 70 },
    },
  ]);

  assert.equal(agg.trendPoints.length, 2);
  assert.equal(agg.trendPoints[0].navigation, 70);
  assert.equal(agg.trendPoints[1].navigation, 78);

  const svg = buildProgressSvg(agg.trendPoints, { isAdult: true, showNavigation: true });
  assert.ok(svg.includes('#38BDF8'), 'Deve incluir série Atenção Seletiva');
  assert.ok(svg.includes('#34D399'), 'Deve incluir série Rejeição de Distratores');
  assert.ok(svg.includes('#A78BFA'), 'Deve incluir série Navegação');
  assert.ok(svg.includes('calibração adaptativa'), 'Deve explicar 75-85% como calibração adaptativa');
  assert.ok(svg.includes('não é uma meta normativa universal'), 'Não deve tratar 75-85% como meta normativa universal');
});

test('Etapa 5: reflexão opcional pós-sessão é estritamente restrita a adultos (18+) e sanitizada em backup', () => {
  assert.equal(canUsePostSessionReflection('kids'), false);
  assert.equal(canUsePostSessionReflection('teens'), false);
  assert.equal(canUsePostSessionReflection('teens_plus'), false);
  assert.equal(canUsePostSessionReflection('adults'), true);

  const store = { sessions: [] };
  recordCompletedSession(store, { biome: 'Nebulosa Calma', stage: 1, durationSec: 180, summary: {} });
  const sessionId = store.sessions[0].id;

  // Bloqueado para menores
  assert.equal(saveSessionReflection(store, sessionId, 'Teste', 'kids').ok, false);
  assert.equal(saveSessionReflection(store, sessionId, 'Teste', 'teens').ok, false);
  assert.equal(saveSessionReflection(store, sessionId, 'Teste', 'teens_plus').ok, false);
  assert.equal(store.sessions[0].reflection, undefined);

  // Permitido para adultos (18+) com limite de 280 chars
  const longText = 'A'.repeat(350);
  const okRes = saveSessionReflection(store, sessionId, longText, 'adults');
  assert.equal(okRes.ok, true);
  assert.equal(store.sessions[0].reflection.length, 280);

  // Backup preserva e sanitiza reflexão
  const imported = parseBackupJson(JSON.stringify(store));
  assert.equal(imported.sessions[0].reflection.length, 280);
});

test('Etapa 5: HTML separa Expedição vs. Sessões e sw.js inclui src/ui/progress-panel.js no cache', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

  assert.ok(html.includes('A. Progresso da Expedição'));
  assert.ok(html.includes('B. Registro de Sessões'));
  assert.ok(html.includes('id="summary-reflection-box"'));
  assert.ok(sw.includes('./src/ui/progress-panel.js'));
});
