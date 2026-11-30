import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canSelectStage,
  getWorldMeta,
  getWorldNodes,
  getWorldNumberForStage,
} from '../src/engine/worldmap.js';
import { CURIOSITIES, pickCuriosity } from '../src/data/curiosities.js';

test('mapa Overworld agrupa fases em Mundos infinitos de 5 fases e protege fases futuras', () => {
  assert.equal(getWorldNumberForStage(1), 1);
  assert.equal(getWorldNumberForStage(5), 1);
  assert.equal(getWorldNumberForStage(6), 2);
  assert.equal(getWorldNumberForStage(21), 5);

  const w1Nodes = getWorldNodes(1, 3);
  assert.equal(w1Nodes.length, 5);
  assert.equal(w1Nodes[0].status, 'completed'); // Fase 1
  assert.equal(w1Nodes[1].status, 'completed'); // Fase 2
  assert.equal(w1Nodes[2].status, 'current');   // Fase 3
  assert.equal(w1Nodes[3].status, 'locked');    // Fase 4

  // Permite rejogar fases concluídas, mas bloqueia fases não desbloqueadas
  assert.equal(canSelectStage(1, 3), true);
  assert.equal(canSelectStage(3, 3), true);
  assert.equal(canSelectStage(4, 3), false);

  // Mundos infinitos além dos 4 iniciais geram Constelações nomeadas
  const w7 = getWorldMeta(7);
  assert.ok(w7.name.includes('Constelação 7'));
});

test('curiosidades curadas respeitam temas escolhidos, faixa etária e evitam repetição', () => {
  const first = pickCuriosity({ interests: ['space'], profileId: 'kids', seenIds: [] });
  assert.equal(first.topicId, 'space');
  assert.ok(first.text.length > 20);

  const second = pickCuriosity({ interests: ['space'], profileId: 'adults', seenIds: [first.id] });
  assert.equal(second.topicId, 'space');
  assert.notEqual(second.id, first.id);

  // Todo item do acervo possui texto adaptado para as 3 faixas etárias
  for (const item of CURIOSITIES) {
    assert.ok(item.kids && item.teens && item.adults);
  }
});
