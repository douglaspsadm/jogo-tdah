import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createStaticServer } from '../scripts/serve.mjs';

function rawGetStatus(port, rawPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ hostname: '127.0.0.1', port, path: rawPath }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error', reject);
  });
}

test('Etapa 13: scripts/serve.mjs bloqueia path traversal, aplica headers defensivos e serve MIME types corretos', async () => {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const resHome = await fetch(`${base}/`);
    assert.equal(resHome.status, 200);
    assert.ok(resHome.headers.get('content-type').includes('text/html'));
    assert.equal(resHome.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(resHome.headers.get('referrer-policy'), 'no-referrer');

    const resManifest = await fetch(`${base}/manifest.webmanifest`);
    assert.equal(resManifest.status, 200);
    assert.ok(resManifest.headers.get('content-type').includes('application/manifest+json'));

    const resWebp = await fetch(`${base}/src/assets/biomes/biome-river-bg.webp`);
    assert.equal(resWebp.status, 200);
    assert.equal(resWebp.headers.get('content-type'), 'image/webp');

    const resSvg = await fetch(`${base}/src/assets/icons/icon.svg`);
    assert.equal(resSvg.status, 200);
    assert.equal(resSvg.headers.get('content-type'), 'image/svg+xml');

    const traversalStatus = await rawGetStatus(port, '/%2e%2e/%2e%2e/etc/passwd');
    assert.equal(traversalStatus, 403);

    const resMissing = await fetch(`${base}/nao-existe-123.js`);
    assert.equal(resMissing.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
