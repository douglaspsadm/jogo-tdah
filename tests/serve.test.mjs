import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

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
    const csp = resHome.headers.get('content-security-policy') || '';
    assert.ok(csp.includes("default-src 'self'"), 'CSP deve conter default-src self');
    assert.ok(csp.includes("object-src 'none'"), 'CSP deve bloquear object-src');
    assert.ok(csp.includes("frame-ancestors 'none'"), 'CSP HTTP deve bloquear frame-ancestors');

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

test('Auditoria Bloco 8: index.html declara meta CSP estrita e zero origens externas, e sw.js v19 cobre 100% dos módulos .js de src/', () => {
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(
    /http-equiv="Content-Security-Policy"/i.test(html),
    'index.html deve declarar meta Content-Security-Policy'
  );
  assert.ok(
    !/(?:src|href)\s*=\s*["']https?:\/\//i.test(html),
    'index.html não pode referenciar URLs externas em src/href'
  );

  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const verMatch = sw.match(/trilha-do-foco-v(\d+)/);
  assert.ok(verMatch && Number(verMatch[1]) >= 19, 'sw.js deve estar na versão v19 ou superior');

  const walkJs = (dir) => {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkJs(full));
      else if (entry.isFile() && entry.name.endsWith('.js')) {
        out.push(`./${path.relative(root, full).replace(/\\/g, '/')}`);
      }
    }
    return out;
  };

  for (const relJs of walkJs(path.join(root, 'src'))) {
    assert.ok(sw.includes(`'${relJs}'`), `sw.js ASSETS deve incluir ${relJs} (anti-version-skew)`);
  }
});

test('P2 (serve.mjs): link simbólico interno apontando para fora da raiz retorna 403, arquivo normal 200 e inexistente 404', async (t) => {
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'tmp-serve-test-'));
  const webRoot = path.join(tmpBase, 'root');
  const outsideFile = path.join(tmpBase, 'secret.txt');
  const normalFile = path.join(webRoot, 'index.html');
  const symlinkPath = path.join(webRoot, 'leak.txt');

  fs.mkdirSync(webRoot, { recursive: true });
  fs.writeFileSync(outsideFile, 'segredo-externo', 'utf8');
  fs.writeFileSync(normalFile, '<h1>ok</h1>', 'utf8');

  let symlinkCreated = false;
  try {
    fs.symlinkSync(outsideFile, symlinkPath);
    symlinkCreated = true;
  } catch {
    symlinkCreated = false;
  }

  const server = createStaticServer(webRoot);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const okRes = await fetch(`${base}/index.html`);
    assert.equal(okRes.status, 200);

    const missingRes = await fetch(`${base}/arquivo-que-nao-existe.txt`);
    assert.equal(missingRes.status, 404);

    if (!symlinkCreated) {
      t.skip('Sistema de arquivos não permitiu criar link simbólico');
      return;
    }

    const symRes = await fetch(`${base}/leak.txt`);
    assert.equal(symRes.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
});

