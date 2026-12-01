import test from 'node:test';
import assert from 'node:assert/strict';

import { addCrewMember, createCrewRegistry } from '../src/engine/crew.js';
import { generateLocalId } from '../src/engine/ids.js';
import {
  deleteCrewMemberPersisted,
  getDefaultStore,
  loadRegistry,
  recordCompletedSessionWithMeta,
  recordMemorySession,
  saveRegistry,
} from '../src/engine/storage.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
  };
}

test('PRIV-01: excluir um entre dois tripulantes remove o perfil de principal, backup, quarentena e legado', () => {
  const storage = createMemoryStorage({
    trilha_do_foco_crew_v2_corrupt: '{"broken":"apelido-secreto-Beto"}',
    trilha_do_foco_state_v1: JSON.stringify({ selectedAge: 'kids', currentStage: 3 }),
  });

  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Ana', ageId: 'kids' });
  saveRegistry(r1.registry, storage);
  const r2 = addCrewMember(r1.registry, { alias: 'Beto', ageId: 'adults' });
  saveRegistry(r2.registry, storage);

  const res = deleteCrewMemberPersisted(r2.registry, r2.entry.id, storage);
  assert.equal(res.ok, true);
  assert.equal(res.error, null);
  assert.equal(res.backupDegraded, false);
  assert.equal(res.registry.list.length, 1);
  assert.equal(res.registry.list[0].id, r1.entry.id);

  // Principal e backup não contêm o perfil excluído
  const mainRaw = storage.getItem('trilha_do_foco_crew_v2');
  const bakRaw = storage.getItem('trilha_do_foco_crew_v2_bak');
  assert.ok(mainRaw && !mainRaw.includes(r2.entry.id) && !mainRaw.includes('Beto'));
  assert.ok(bakRaw && !bakRaw.includes(r2.entry.id) && !bakRaw.includes('Beto'));

  // Quarentena e chave legada removidas integralmente
  assert.equal(storage.getItem('trilha_do_foco_crew_v2_corrupt'), null);
  assert.equal(storage.getItem('trilha_do_foco_state_v1'), null);
});

test('PRIV-02: após exclusão, corrupção do registro principal não restaura o perfil excluído via backup', () => {
  const storage = createMemoryStorage();
  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Ana', ageId: 'kids' });
  saveRegistry(r1.registry, storage);
  const r2 = addCrewMember(r1.registry, { alias: 'Beto', ageId: 'adults' });
  saveRegistry(r2.registry, storage);

  const del = deleteCrewMemberPersisted(r2.registry, r2.entry.id, storage);
  assert.equal(del.ok, true);

  // Corrompe a chave principal propositalmente
  storage.setItem('trilha_do_foco_crew_v2', '{corrupt-json');

  const recovered = loadRegistry(storage);
  assert.equal(recovered.list.length, 1);
  assert.equal(recovered.list[0].alias, 'Ana');
  assert.equal(
    recovered.list.some((m) => m.id === r2.entry.id),
    false
  );
});

test('PRIV-03: QuotaExceededError na gravação principal preserva o perfil e não retorna sucesso', () => {
  const storage = createMemoryStorage();
  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Ana', ageId: 'kids' });
  const r2 = addCrewMember(r1.registry, { alias: 'Beto', ageId: 'adults' });
  saveRegistry(r2.registry, storage);

  const failingStorage = {
    getItem: (k) => storage.getItem(k),
    removeItem: (k) => storage.removeItem(k),
    setItem() {
      const err = new Error('Quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    },
  };

  const res = deleteCrewMemberPersisted(r2.registry, r2.entry.id, failingStorage);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'quota_exceeded');
  assert.equal(res.registry.list.length, 2);
  // Registro principal e backup anteriores permanecem íntegros
  assert.ok(storage.getItem('trilha_do_foco_crew_v2')?.includes(r2.entry.id));
});

test('PRIV-03b: QuotaExceededError apenas ao recriar backup deixa backup ausente e retorna backupDegraded: true', () => {
  const storage = createMemoryStorage();
  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Ana', ageId: 'kids' });
  saveRegistry(r1.registry, storage);
  const r2 = addCrewMember(r1.registry, { alias: 'Beto', ageId: 'adults' });
  saveRegistry(r2.registry, storage);

  const partialQuotaStorage = {
    getItem: (k) => storage.getItem(k),
    removeItem: (k) => storage.removeItem(k),
    setItem(key, val) {
      if (key === 'trilha_do_foco_crew_v2_bak') {
        const err = new Error('Quota exceeded on backup');
        err.name = 'QuotaExceededError';
        throw err;
      }
      storage.setItem(key, val);
    },
  };

  const res = deleteCrewMemberPersisted(r2.registry, r2.entry.id, partialQuotaStorage);
  assert.equal(res.ok, true);
  assert.equal(res.backupDegraded, true);
  assert.equal(storage.getItem('trilha_do_foco_crew_v2_bak'), null);
  assert.equal(storage.getItem('trilha_do_foco_crew_v2')?.includes(r2.entry.id), false);
});

test('PRIV-04: SecurityError retorna erro sem mutação silenciosa', () => {
  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Ana', ageId: 'kids' });
  const r2 = addCrewMember(r1.registry, { alias: 'Beto', ageId: 'adults' });

  const blockedStorage = {
    getItem() {
      const err = new Error('Blocked');
      err.name = 'SecurityError';
      throw err;
    },
    setItem() {
      const err = new Error('Blocked');
      err.name = 'SecurityError';
      throw err;
    },
    removeItem() {
      const err = new Error('Blocked');
      err.name = 'SecurityError';
      throw err;
    },
  };

  const res = deleteCrewMemberPersisted(r2.registry, r2.entry.id, blockedStorage);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'security_error');
  assert.equal(res.registry.list.length, 2);
});

test('PRIV-05: excluir o último perfil resulta em activeId: null e lista vazia', () => {
  const storage = createMemoryStorage();
  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Ana', ageId: 'kids' });
  saveRegistry(r1.registry, storage);

  const res = deleteCrewMemberPersisted(r1.registry, r1.entry.id, storage);
  assert.equal(res.ok, true);
  assert.equal(res.registry.activeId, null);
  assert.equal(res.registry.list.length, 0);

  const reloaded = loadRegistry(storage);
  assert.equal(reloaded.activeId, null);
  assert.equal(reloaded.list.length, 0);
});

test('PRIV-06: executar exclusão duas vezes retorna not_found na segunda sem corromper o registro', () => {
  const storage = createMemoryStorage();
  const r1 = addCrewMember(createCrewRegistry(), { alias: 'Ana', ageId: 'kids' });
  const r2 = addCrewMember(r1.registry, { alias: 'Beto', ageId: 'adults' });
  saveRegistry(r2.registry, storage);

  const first = deleteCrewMemberPersisted(r2.registry, r2.entry.id, storage);
  assert.equal(first.ok, true);

  const second = deleteCrewMemberPersisted(first.registry, r2.entry.id, storage);
  assert.equal(second.ok, false);
  assert.equal(second.error, 'not_found');
  assert.equal(second.registry.list.length, 1);
  assert.equal(second.registry.list[0].id, r1.entry.id);

  const reloaded = loadRegistry(storage);
  assert.equal(reloaded.list.length, 1);
  assert.equal(reloaded.list[0].alias, 'Ana');
});

test('M-07: generateLocalId gera IDs únicos mesmo com Date.now() e Math.random() fixos e sem randomUUID()', () => {
  const origNow = Date.now;
  const origRandom = Math.random;
  const origCryptoDesc = Object.getOwnPropertyDescriptor(globalThis, 'crypto');

  try {
    Date.now = () => 1700000000000;
    Math.random = () => 0.123456789;
    Object.defineProperty(globalThis, 'crypto', {
      value: {},
      configurable: true,
      writable: true,
    });

    const used = new Set();
    const id1 = generateLocalId('crew', used);
    const id2 = generateLocalId('crew', used);
    const id3 = generateLocalId('crew', used);

    assert.notEqual(id1, id2);
    assert.notEqual(id2, id3);
    assert.notEqual(id1, id3);
    assert.equal(used.size, 3);
  } finally {
    Date.now = origNow;
    Math.random = origRandom;
    if (origCryptoDesc) {
      Object.defineProperty(globalThis, 'crypto', origCryptoDesc);
    }
  }
});

test('M-07: generateLocalId utiliza crypto.randomUUID() quando disponível', () => {
  const id = generateLocalId('crew');
  assert.ok(id.startsWith('crew_'));
  assert.ok(id.length > 20);
});

test('M-07: hydrateRegistry deduplica IDs duplicados mantendo a primeira entrada e activeId determinístico', () => {
  const storage = createMemoryStorage({
    trilha_do_foco_crew_v2: JSON.stringify({
      activeId: 'dup_1',
      list: [
        { id: 'dup_1', alias: 'Primeiro', avatar: '🦊', data: getDefaultStore('kids') },
        { id: 'dup_1', alias: 'Segundo', avatar: '🐬', data: getDefaultStore('teens') },
        { id: 'dup_1', alias: 'Terceiro', avatar: '🦉', data: getDefaultStore('adults') },
      ],
    }),
  });

  const reg = loadRegistry(storage);
  assert.equal(reg.list.length, 3);
  assert.equal(reg.list[0].id, 'dup_1');
  assert.equal(reg.list[0].alias, 'Primeiro');
  assert.equal(reg.activeId, 'dup_1');

  const uniqueIds = new Set(reg.list.map((m) => m.id));
  assert.equal(uniqueIds.size, 3);
  assert.notEqual(reg.list[1].id, 'dup_1');
  assert.notEqual(reg.list[2].id, 'dup_1');
});

test('M-07: sessões e Memória continuam gerando IDs únicos', () => {
  const store = getDefaultStore('adults');
  const s1 = recordCompletedSessionWithMeta(store, {
    durationSec: 60,
    summary: { targetsShown: 5, distractorsShown: 5, bossCaptures: 0 },
  });
  const s2 = recordCompletedSessionWithMeta(store, {
    durationSec: 60,
    summary: { targetsShown: 5, distractorsShown: 5, bossCaptures: 0 },
  });
  assert.notEqual(s1.sessionId, s2.sessionId);

  const m1 = recordMemorySession(store, { level: 3, roundsCompleted: 1 });
  const m2 = recordMemorySession(store, { level: 4, roundsCompleted: 1 });
  assert.notEqual(m1.id, m2.id);
});
