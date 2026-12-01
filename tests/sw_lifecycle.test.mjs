import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function createSwHarness({ cachedResponses = {}, fetchImpl }) {
  const listeners = new Map();
  const cacheStore = new Map(Object.entries(cachedResponses));

  const cacheApi = {
    async put(req, resp) {
      const url = typeof req === 'string' ? req : req.url;
      cacheStore.set(url, resp);
    },
    async addAll() {},
  };

  const sandbox = {
    URL,
    Response: {
      error: () => ({ ok: false, status: 0, type: 'error', body: 'error' }),
    },
    caches: {
      async open() {
        return cacheApi;
      },
      async match(req) {
        const url = typeof req === 'string' ? req : req.url;
        return cacheStore.get(url) || undefined;
      },
      async keys() {
        return [];
      },
      async delete() {
        return true;
      },
    },
    fetch: fetchImpl,
    self: {
      location: { origin: 'https://trilha.local' },
      skipWaiting: () => Promise.resolve(),
      clients: { claim: () => Promise.resolve() },
      addEventListener(type, handler) {
        listeners.set(type, handler);
      },
    },
  };

  const swCode = fs.readFileSync('sw.js', 'utf8');
  vm.runInNewContext(swCode, sandbox, { filename: 'sw.js' });

  return {
    fetchHandler: listeners.get('fetch'),
    cacheStore,
  };
}

function makeFakeResponse(body, { status = 200, ok = status >= 200 && status < 300, type = 'basic' } = {}) {
  return {
    body,
    status,
    ok,
    type,
    clone() {
      return makeFakeResponse(body, { status, ok, type });
    },
  };
}

test('M-05: cache hit em asset chama waitUntil() sincronamente, retorna cache antes da rede e atualiza com resposta válida', async () => {
  const assetUrl = 'https://trilha.local/src/assets/nave-casco.png';
  const cachedResp = makeFakeResponse('v1-cached');
  let resolveNetwork;
  const networkPromise = new Promise((resolve) => {
    resolveNetwork = resolve;
  });

  const { fetchHandler, cacheStore } = createSwHarness({
    cachedResponses: { [assetUrl]: cachedResp },
    fetchImpl: () => networkPromise,
  });

  let waitUntilCallsSync = 0;
  const waitedPromises = [];
  let respondedPromise = null;

  const event = {
    request: { method: 'GET', url: assetUrl, mode: 'no-cors' },
    waitUntil(p) {
      waitUntilCallsSync += 1;
      waitedPromises.push(p);
    },
    respondWith(p) {
      respondedPromise = p;
    },
  };

  fetchHandler(event);

  // waitUntil precisa ter sido chamado SINCRONAMENTE durante o handler de fetch
  assert.equal(waitUntilCallsSync, 1);

  // Resposta em cache retorna ANTES da promessa de rede resolver
  const served = await respondedPromise;
  assert.equal(served.body, 'v1-cached');

  // Rede resolve com nova versão válida -> atualiza o cache
  resolveNetwork(makeFakeResponse('v2-fresh', { status: 200, ok: true, type: 'basic' }));
  await Promise.all(waitedPromises);
  assert.equal(cacheStore.get(assetUrl).body, 'v2-fresh');
});

test('M-05: falha de rede e resposta 5xx preservam cópia saudável no cache', async () => {
  const assetUrl = 'https://trilha.local/src/assets/piloto-raposa.png';
  const healthyCached = makeFakeResponse('healthy-copy');

  // Caso 1: falha de rede
  {
    const { fetchHandler, cacheStore } = createSwHarness({
      cachedResponses: { [assetUrl]: healthyCached },
      fetchImpl: () => Promise.reject(new Error('offline')),
    });
    const waited = [];
    let responded = null;
    fetchHandler({
      request: { method: 'GET', url: assetUrl, mode: 'no-cors' },
      waitUntil: (p) => waited.push(p),
      respondWith: (p) => {
        responded = p;
      },
    });
    const served = await responded;
    await Promise.all(waited);
    assert.equal(served.body, 'healthy-copy');
    assert.equal(cacheStore.get(assetUrl).body, 'healthy-copy');
  }

  // Caso 2: resposta 503 não substitui cópia saudável
  {
    const { fetchHandler, cacheStore } = createSwHarness({
      cachedResponses: { [assetUrl]: healthyCached },
      fetchImpl: () => Promise.resolve(makeFakeResponse('server-error', { status: 503, ok: false, type: 'basic' })),
    });
    const waited = [];
    let responded = null;
    fetchHandler({
      request: { method: 'GET', url: assetUrl, mode: 'no-cors' },
      waitUntil: (p) => waited.push(p),
      respondWith: (p) => {
        responded = p;
      },
    });
    const served = await responded;
    await Promise.all(waited);
    assert.equal(served.body, 'healthy-copy');
    assert.equal(cacheStore.get(assetUrl).body, 'healthy-copy');
  }
});
