import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function walkFiles(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out = out.concat(walkFiles(full));
    } else {
      out.push('./' + path.relative(ROOT, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

test('Etapa 9: sw.js cacheia 100% dos arquivos de src/ sem caminhos quebrados e limpa caches antigos no activate', () => {
  const swContent = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cacheMatch = swContent.match(/'trilha-do-foco-v(\d+)'/);
  assert.ok(cacheMatch && Number(cacheMatch[1]) >= 15, 'sw.js deve estar em v15+');

  // Todos os arquivos referenciados em sw.js devem existir no disco
  const cachedEntries = [...swContent.matchAll(/'(\.\/[^']*)'/g)].map((m) => m[1]);
  assert.ok(cachedEntries.length >= 38);
  for (const rel of cachedEntries) {
    if (rel === './') continue;
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Asset listado no sw.js não existe no disco: ${rel}`);
  }

  // Todo arquivo em src/ deve estar presente em sw.js
  const srcFiles = walkFiles(path.join(ROOT, 'src'));
  for (const rel of srcFiles) {
    assert.ok(swContent.includes(`'${rel}'`), `Arquivo em src/ ausente do precache do sw.js: ${rel}`);
  }

  // Limpeza de caches antigos
  assert.ok(swContent.includes('caches.delete'), 'sw.js deve limpar caches de versões anteriores no activate');
});

test('Etapa 9: documentação completa (GDD, decisões, guia de assets, plano de validação e STATE) está presente e atualizada', () => {
  const requiredDocs = [
    'docs/plano-de-validacao.md',
    'docs/guia-de-assets-visuais.md',
    'docs/decisoes-de-design.md',
    'docs/GDD-trilha-do-foco.md',
    'STATE.md',
  ];
  for (const rel of requiredDocs) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Documento ausente: ${rel}`);
    const content = fs.readFileSync(abs, 'utf8');
    assert.ok(content.length > 500, `Documento muito curto ou vazio: ${rel}`);
  }

  const plano = fs.readFileSync(path.join(ROOT, 'docs/plano-de-validacao.md'), 'utf8');
  assert.match(plano, /usabilidade/i);
  assert.match(plano, /eficácia/i);
});
