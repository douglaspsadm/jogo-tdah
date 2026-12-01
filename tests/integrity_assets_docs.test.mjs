import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

test('Etapa 13: integridade de assets, manifest, sw.js e ausência de mojibake UTF-8', () => {
  const sw = fs.readFileSync('sw.js', 'utf8');
  const assets = walkFiles('src/assets');
  for (const file of assets) {
    const rel = `./${file.replace(/\\/g, '/')}`;
    assert.ok(sw.includes(rel), `Asset ${rel} deve estar listado em sw.js`);
  }

  const srcCodeFiles = walkFiles('src').filter((f) => /\.(js|css)$/.test(f));
  for (const file of srcCodeFiles) {
    const rel = `./${file.replace(/\\/g, '/')}`;
    assert.ok(sw.includes(rel), `Arquivo de código ${rel} deve estar listado em ASSETS no sw.js`);
  }

  const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  const html = fs.readFileSync('index.html', 'utf8');
  for (const icon of manifest.icons) {
    const iconPath = icon.src.replace(/^\.\//, '');
    assert.ok(fs.existsSync(iconPath), `Ícone do manifest deve existir: ${iconPath}`);
  }
  assert.ok(
    html.includes(`content="${manifest.theme_color}"`),
    `theme-color em index.html deve coincidir com manifest (${manifest.theme_color})`
  );

  // Verificação de ausência de mojibake UTF-8 em código, HTML e manifest
  const MOJIBAKE_RE = /Ã[§£©¡³ºª¢µ]|â€[œ”™¦]|ðŸ/;
  const checkedFiles = [
    'index.html',
    'manifest.webmanifest',
    'sw.js',
    ...walkFiles('src').filter((f) => /\.(js|css)$/.test(f)),
  ];
  for (const f of checkedFiles) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!MOJIBAKE_RE.test(content), `Possível mojibake UTF-8 encontrado em ${f}`);
  }
});
