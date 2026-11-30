import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AGE_PROFILES, BIOMES } from '../src/config/profiles.js';
import { FocusGameEngine } from '../src/engine/game.js';
import {
  BIOME_BG_PATHS,
  getBiomeBackgroundDrawable,
  getBiomeBackgroundKey,
  preloadSprites,
} from '../src/engine/sprites.js';

const ROOT = process.cwd();

function createRecordingCanvas() {
  const calls = [];
  const ctx = {
    filter: 'none',
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    shadowColor: '',
    shadowBlur: 0,
    font: '',
    textAlign: '',
    textBaseline: '',
    setTransform() {},
    clearRect(...args) {
      calls.push({ op: 'clearRect', args });
    },
    save() {},
    restore() {},
    createLinearGradient() {
      return { addColorStop() {} };
    },
    fillRect(...args) {
      calls.push({ op: 'fillRect', args });
    },
    drawImage(...args) {
      calls.push({ op: 'drawImage', args });
    },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {
      calls.push({ op: 'fill' });
    },
    stroke() {
      calls.push({ op: 'stroke' });
    },
    arc() {},
    ellipse() {},
    translate() {},
    rotate() {},
    scale() {},
    roundRect() {},
    measureText() {
      return { width: 80 };
    },
    fillText() {},
  };
  return {
    calls,
    canvas: {
      width: 960,
      height: 540,
      getContext() {
        return ctx;
      },
      getBoundingClientRect() {
        return { left: 0, top: 0, width: 960, height: 540 };
      },
      addEventListener() {},
      removeEventListener() {},
    },
  };
}

test('Etapa 6: os 4 cenários WebP existem em src/assets/biomes/, são WebP válidos e leves (< 250 KB)', () => {
  const biomeIds = BIOMES.map((b) => b.id);
  assert.deepEqual(biomeIds, ['river', 'clouds', 'forest', 'nebula']);

  for (const id of biomeIds) {
    const rel = BIOME_BG_PATHS[id];
    assert.ok(rel, `Caminho WebP ausente para bioma ${id}`);
    const abs = path.join(ROOT, rel.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(abs), `Arquivo ausente: ${rel}`);

    const buf = fs.readFileSync(abs);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `${rel} deve ter cabeçalho RIFF`);
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `${rel} deve ser WebP válido`);
    assert.ok(buf.length < 250 * 1024, `${rel} deve ser leve para Android de entrada (< 250 KB)`);
  }
});

test('Etapa 6: preloadSprites e getBiomeBackgroundDrawable têm fallback seguro sem DOM', async () => {
  await assert.doesNotReject(() => preloadSprites());
  assert.equal(getBiomeBackgroundKey('river'), 'biome-bg-river');
  assert.equal(getBiomeBackgroundKey('unknown'), null);
  assert.equal(getBiomeBackgroundDrawable('river'), null);
});

test('Etapa 6: sw.js inclui os 4 cenários WebP no cache offline (v13+)', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const m = sw.match(/'trilha-do-foco-v(\d+)'/);
  assert.ok(m && Number(m[1]) >= 13, 'sw.js deve estar em v13 ou superior');

  for (const rel of Object.values(BIOME_BG_PATHS)) {
    assert.ok(sw.includes(rel), `Asset de bioma ausente no sw.js: ${rel}`);
  }
});

test('Etapa 6: FocusGameEngine.render() usa fallback procedural sem WebP e desenha WebP estático sem cobri-lo no modo baixo estímulo', () => {
  // 1) Fallback procedural (sem imagem WebP carregada)
  const recFallback = createRecordingCanvas();
  const engineFallback = new FocusGameEngine(recFallback.canvas, {
    profile: AGE_PROFILES.kids,
    biomeIndex: 0,
    lowStim: false,
  });
  engineFallback.width = 960;
  engineFallback.height = 540;
  engineFallback.render();

  const fillRectsFallback = recFallback.calls.filter((c) => c.op === 'fillRect');
  assert.ok(fillRectsFallback.length >= 2, 'Fallback procedural deve desenhar céu e margens');

  // 2) Com fundo WebP mockado + modo baixo estímulo ativo
  const recWebp = createRecordingCanvas();
  const engineWebp = new FocusGameEngine(recWebp.canvas, {
    profile: AGE_PROFILES.adults,
    biomeIndex: 3,
    lowStim: true,
  });
  engineWebp.width = 960;
  engineWebp.height = 540;
  engineWebp.speedLines = [{ x: 100, y: 100, vx: 20, vy: 20, len: 30, life: 0.5, maxLife: 0.5 }];
  const fakeImg = { naturalWidth: 1920, naturalHeight: 1080, complete: true };
  engineWebp.resolveBiomeBackground = () => fakeImg;
  engineWebp.render();

  const drawImgIdx = recWebp.calls.findIndex((c) => c.op === 'drawImage' && c.args[0] === fakeImg);
  assert.ok(drawImgIdx >= 0, 'Fundo WebP deve ser desenhado via drawImage preservando paisagem estática no lowStim');

  // Não deve haver fillRect de céu/margem opaco cobrindo a tela toda após drawImage
  const fullCoverFillAfter = recWebp.calls
    .slice(drawImgIdx + 1)
    .filter((c) => c.op === 'fillRect' && c.args[2] >= 960 && c.args[3] >= 300);
  assert.equal(fullCoverFillAfter.length, 0, 'Nenhum gradiente opaco deve encobrir o fundo WebP');
});
