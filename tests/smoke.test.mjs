import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('estrutura essencial de documentação e pesquisas existe', () => {
  const required = [
    'README.md',
    'AGENTS.md',
    'STATE.md',
    'docs/analise-pesquisas-e-jogo.md',
    'docs/pesquisas/01-endeavorrx-e-endeavorotc.md',
    'docs/pesquisas/02-ensino-e-plataformas-tdah.md',
    'docs/pesquisas/03-jogos-terapeuticos-e-aprendizagem-tdah.md',
  ];

  for (const rel of required) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Arquivo obrigatório ausente: ${rel}`);
    assert.ok(fs.statSync(full).size > 200, `Arquivo vazio ou incompleto: ${rel}`);
  }
});
