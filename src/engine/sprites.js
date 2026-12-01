/**
 * Carregador assíncrono de sprites 2D com cache em canvas offscreen e fallback seguro sem DOM.
 * Mantém 60fps em dispositivos Android de entrada ao evitar `ctx.filter` por frame.
 */

export const SPRITE_PATHS = Object.freeze({
  'nave-casco': './src/assets/nave-casco.png',
  'nave-cupula': './src/assets/nave-cupula.png',
  'nave-fogo': './src/assets/nave-fogo.png',
  'piloto-raposa': './src/assets/piloto-raposa.png',
  'piloto-golfinho': './src/assets/piloto-golfinho.png',
  'piloto-coruja': './src/assets/piloto-coruja.png',
  'boss-vagalume': './src/assets/boss-vagalume.png',
  'boss-manta': './src/assets/boss-manta.png',
  'boss-forest': './src/assets/boss-forest.png',
  'boss-prisma': './src/assets/boss-prisma.png',
});

export const GUARDIAN_PORTRAIT_PATHS = Object.freeze({
  'boss-vagalume': './src/assets/guardians/guardian-vagalume-portrait.png',
  'boss-manta': './src/assets/guardians/guardian-manta-portrait.png',
  'boss-forest': './src/assets/guardians/guardian-forest-portrait.png',
  'boss-prisma': './src/assets/guardians/guardian-prism-portrait.png',
});

export function getGuardianPortraitSrc(guardianKey) {
  return (
    GUARDIAN_PORTRAIT_PATHS[guardianKey] ||
    SPRITE_PATHS[guardianKey] ||
    GUARDIAN_PORTRAIT_PATHS['boss-vagalume']
  );
}

export const BIOME_BG_PATHS = Object.freeze({
  river: './src/assets/biomes/biome-river-bg.webp',
  clouds: './src/assets/biomes/biome-clouds-bg.webp',
  forest: './src/assets/biomes/biome-forest-bg.webp',
  nebula: './src/assets/biomes/biome-nebula-bg.webp',
});

export function getBiomeBackgroundKey(biomeId) {
  if (!biomeId || !BIOME_BG_PATHS[biomeId]) return null;
  return `biome-bg-${biomeId}`;
}

export const PILOT_OPTIONS = Object.freeze([
  { id: 'raposa', avatar: '🦊', label: 'Raposa', spriteKey: 'piloto-raposa' },
  { id: 'golfinho', avatar: '🐬', label: 'Golfinho', spriteKey: 'piloto-golfinho' },
  { id: 'coruja', avatar: '🦉', label: 'Coruja', spriteKey: 'piloto-coruja' },
  { id: 'none', avatar: '🛸', label: 'Nave Limpa (sem mascote)', spriteKey: null },
]);

const AVATAR_TO_PILOT_ID = Object.freeze({
  '🦊': 'raposa',
  '🐬': 'golfinho',
  '🦉': 'coruja',
  '🚀': 'none',
});

export function getPilotIdForAvatar(avatar, ageId = 'kids') {
  if (avatar && AVATAR_TO_PILOT_ID[avatar]) {
    return AVATAR_TO_PILOT_ID[avatar];
  }
  return ageId === 'adults' || ageId === 'teens_plus' ? 'none' : 'raposa';
}

export function getPilotSpriteKey({ avatar, pilotId, ageId = 'kids' } = {}) {
  if (pilotId === 'none') return null;
  if (pilotId === 'raposa' || pilotId === 'golfinho' || pilotId === 'coruja') {
    return `piloto-${pilotId}`;
  }
  const resolved = getPilotIdForAvatar(avatar, ageId);
  return resolved === 'none' ? null : `piloto-${resolved}`;
}

export function getPilotOption(pilotId = 'raposa') {
  return PILOT_OPTIONS.find((p) => p.id === pilotId) || PILOT_OPTIONS[0];
}

const BOSS_MODELS = ['boss-vagalume', 'boss-manta', 'boss-forest', 'boss-prisma'];
const BOSS_NAMES = Object.freeze({
  'boss-vagalume': 'Guardião dos Vagalumes',
  'boss-manta': 'Guardião das Nuvens',
  'boss-forest': 'Guardião do Bosque',
  'boss-prisma': 'Guardião da Nebulosa',
});
// Matizes coerentes com WORLD_THEMES (Vale dos Vagalumes, Ilhas das Nuvens, Bosque dos Ventos, Nebulosa Calma)
const WORLD_THEME_HUES = [0, 48, 130, 275];

/**
 * Seleciona o modelo, o retrato de celebração e a variação de cor do Guardião por Mundo.
 * Mundos 1–4 usam os 4 modelos distintos; Mundos 5+ (Constelações Infinitas) ciclam com matiz única por Mundo.
 */
export function getBossSpriteConfig(worldNumber = 1) {
  const w = Math.max(1, Math.floor(Number(worldNumber) || 1));
  const key = BOSS_MODELS[(w - 1) % BOSS_MODELS.length];
  const name = BOSS_NAMES[key] || 'Guardião da Trilha';
  const portraitSrc = getGuardianPortraitSrc(key);

  if (w <= BOSS_MODELS.length) {
    return {
      worldNumber: w,
      key,
      name,
      portraitSrc,
      hue: 0,
      filter: 'none',
      tintKey: 'base',
    };
  }

  const cycle = Math.floor((w - 1) / BOSS_MODELS.length);
  const hue = (WORLD_THEME_HUES[(w - 1) % WORLD_THEME_HUES.length] + cycle * 65) % 360;
  const filter =
    hue === 0
      ? 'saturate(1.22) brightness(1.06)'
      : `hue-rotate(${hue}deg) saturate(1.22) brightness(1.06)`;

  return {
    worldNumber: w,
    key,
    name,
    portraitSrc,
    hue,
    filter,
    tintKey: `w${w}`,
  };
}

const loadedImages = new Map();
const spriteStatus = new Map();
const tintedCache = new Map();
let preloadPromise = null;

/**
 * Retorna diagnóstico estruturado do carregamento local de sprites/cenários.
 */
export function getSpriteLoadStatus() {
  const loaded = [];
  const failed = [];
  const pending = [];
  for (const [key, st] of spriteStatus.entries()) {
    if (st === 'loaded') loaded.push(key);
    else if (st === 'failed') failed.push(key);
    else pending.push(key);
  }
  return { loaded, failed, pending };
}

/**
 * Pré-carrega os PNGs de sprites, retratos dos Guardiões e os 4 fundos de bioma WebP de forma assíncrona.
 * Em ambiente sem DOM (ex.: Node tests), resolve imediatamente sem erro.
 */
export function preloadSprites() {
  if (typeof Image === 'undefined') {
    return Promise.resolve({});
  }
  const entries = [
    ...Object.entries(SPRITE_PATHS),
    ...Object.entries(GUARDIAN_PORTRAIT_PATHS).map(([id, src]) => [`portrait-${id}`, src]),
    ...Object.entries(BIOME_BG_PATHS).map(([id, src]) => [getBiomeBackgroundKey(id), src]),
  ];
  const missing = entries.filter(
    ([key]) => !loadedImages.has(key) || spriteStatus.get(key) === 'failed'
  );
  if (missing.length === 0) {
    return Promise.resolve(entries.map(([key]) => key));
  }
  if (preloadPromise) return preloadPromise;

  preloadPromise = Promise.all(
    missing.map(
      ([key, src]) =>
        new Promise((resolve) => {
          spriteStatus.set(key, 'pending');
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            if (img.naturalWidth > 0) {
              loadedImages.set(key, img);
              spriteStatus.set(key, 'loaded');
              resolve(key);
            } else {
              spriteStatus.set(key, 'failed');
              resolve(null);
            }
          };
          img.onerror = () => {
            spriteStatus.set(key, 'failed');
            resolve(null);
          };
          img.src = src;
        })
    )
  ).finally(() => {
    preloadPromise = null;
  });
  return preloadPromise;
}

/**
 * Retorna a imagem WebP pré-carregada para o fundo do bioma ou `null` para fallback procedural.
 */
export function getBiomeBackgroundDrawable(biomeId) {
  const key = getBiomeBackgroundKey(biomeId);
  if (!key || typeof document === 'undefined') return null;
  const img = loadedImages.get(key);
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  return img;
}

function parseCssFilterOps(filterCss) {
  const hueMatch = /hue-rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)/i.exec(filterCss);
  const satMatch = /saturate\(\s*(\d+(?:\.\d+)?)\s*\)/i.exec(filterCss);
  const briMatch = /brightness\(\s*(\d+(?:\.\d+)?)\s*\)/i.exec(filterCss);
  return {
    hueDeg: hueMatch ? Number(hueMatch[1]) : 0,
    sat: satMatch ? Number(satMatch[1]) : 1,
    bri: briMatch ? Number(briMatch[1]) : 1,
  };
}

function applyPixelFilterToContext(octx, w, h, { hueDeg = 0, sat = 1, bri = 1 }) {
  const imgData = octx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const rad = (hueDeg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);

  // Matriz padrão W3C SVG feColorMatrix para hueRotate
  const m00 = 0.213 + cosA * 0.787 - sinA * 0.213;
  const m01 = 0.715 - cosA * 0.715 - sinA * 0.715;
  const m02 = 0.072 - cosA * 0.072 + sinA * 0.928;
  const m10 = 0.213 - cosA * 0.213 + sinA * 0.143;
  const m11 = 0.715 + cosA * 0.285 + sinA * 0.14;
  const m12 = 0.072 - cosA * 0.072 - sinA * 0.283;
  const m20 = 0.213 - cosA * 0.213 - sinA * 0.787;
  const m21 = 0.715 - cosA * 0.715 + sinA * 0.715;
  const m22 = 0.072 + cosA * 0.928 + sinA * 0.072;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (hueDeg !== 0) {
      const nr = r * m00 + g * m01 + b * m02;
      const ng = r * m10 + g * m11 + b * m12;
      const nb = r * m20 + g * m21 + b * m22;
      r = nr;
      g = ng;
      b = nb;
    }

    if (sat !== 1) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;
    }

    if (bri !== 1) {
      r *= bri;
      g *= bri;
      b *= bri;
    }

    data[i] = Math.max(0, Math.min(255, Math.round(r)));
    data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
  }
  octx.putImageData(imgData, 0, 0);
}

const MAX_TINTED_CACHE_ENTRIES = 16;
const MAX_GRAYSCALE_WIDTH = 960;

function getTintedCache(key) {
  if (!tintedCache.has(key)) return undefined;
  const val = tintedCache.get(key);
  tintedCache.delete(key);
  tintedCache.set(key, val);
  return val;
}

function setTintedCache(key, canvas) {
  if (tintedCache.has(key)) {
    tintedCache.delete(key);
  }
  tintedCache.set(key, canvas);
  while (tintedCache.size > MAX_TINTED_CACHE_ENTRIES) {
    const oldestKey = tintedCache.keys().next().value;
    const evicted = tintedCache.get(oldestKey);
    tintedCache.delete(oldestKey);
    if (evicted && typeof evicted === 'object') {
      evicted.width = 0;
      evicted.height = 0;
    }
  }
}

/**
 * Pré-renderiza e cacheia uma versão em escala de cinza suave do cenário do bioma
 * em largura máxima de 960px, evitando `ctx.filter` por frame e jank em Android de entrada.
 */
export function getBiomeBackgroundGrayscaleDrawable(biomeId) {
  if (!biomeId || typeof document === 'undefined') return null;
  const cacheKey = `biome-gray::${biomeId}`;
  const cached = getTintedCache(cacheKey);
  if (cached) return cached;

  const img = getBiomeBackgroundDrawable(biomeId);
  if (!img) return null;

  const scale = img.naturalWidth > MAX_GRAYSCALE_WIDTH ? MAX_GRAYSCALE_WIDTH / img.naturalWidth : 1;
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, Math.round(img.naturalWidth * scale));
  offscreen.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const octx = offscreen.getContext('2d');
  if (!octx) return img;

  octx.drawImage(img, 0, 0, offscreen.width, offscreen.height);
  try {
    applyPixelFilterToContext(octx, offscreen.width, offscreen.height, {
      hueDeg: 0,
      sat: 0.12,
      bri: 0.9,
    });
  } catch {
    // Fallback seguro caso getImageData não esteja disponível
  }
  setTintedCache(cacheKey, offscreen);
  return offscreen;
}

/**
 * Pré-aquece a versão em escala de cinza do bioma ativo fora do loop crítico de renderização.
 */
export function prewarmBiomeGrayscale(biomeId) {
  if (!biomeId || typeof document === 'undefined') return;
  const run = () => getBiomeBackgroundGrayscaleDrawable(biomeId);
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 600 });
  } else {
    setTimeout(run, 60);
  }
}

/**
 * Pré-aquece fora do loop de 60fps o fundo grayscale do bioma, casco/chama da nave ativa,
 * chama de sintonia (lock-on) e sprite do Guardião do mundo, evitando spikes de getImageData.
 */
export function prewarmMissionSprites({ biomeId, craftSkin, bossConfig } = {}) {
  if (typeof document === 'undefined') return;
  const tasks = [];
  if (biomeId) {
    tasks.push(() => getBiomeBackgroundGrayscaleDrawable(biomeId));
  }
  if (craftSkin && typeof craftSkin === 'object') {
    const skinTag = craftSkin.id || 'classic';
    if (craftSkin.hullFilter && craftSkin.hullFilter !== 'none') {
      tasks.push(() => getSpriteDrawable('nave-casco', craftSkin.hullFilter, skinTag));
    }
    if (craftSkin.flameFilter && craftSkin.flameFilter !== 'none') {
      tasks.push(() => getSpriteDrawable('nave-fogo', craftSkin.flameFilter, skinTag));
    }
  }
  tasks.push(() =>
    getSpriteDrawable('nave-fogo', 'hue-rotate(-25deg) saturate(1.6) brightness(1.28)', 'lockon')
  );
  if (bossConfig && bossConfig.key && bossConfig.filter && bossConfig.filter !== 'none') {
    tasks.push(() =>
      getSpriteDrawable(bossConfig.key, bossConfig.filter, bossConfig.tintKey || 'base')
    );
  }
  if (tasks.length === 0) return;

  const schedule = (fn, delayMs) => {
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(fn, { timeout: 600 });
    } else {
      setTimeout(fn, delayMs);
    }
  };

  tasks.forEach((task, idx) => {
    schedule(task, 40 + idx * 25);
  });
}

/**
 * Retorna a imagem ou canvas offscreen cacheado para o sprite + variação de cor.
 * Usa transformação por pixel em offscreen (compatível com Safari 18+ e iOS sem ctx.filter).
 * Retorna `null` se ainda não carregou ou se não houver DOM.
 */
export function getSpriteDrawable(key, filterCss = 'none', cacheTag = 'base') {
  if (!key || typeof document === 'undefined') return null;
  const img = loadedImages.get(key);
  if (!img || !img.complete || img.naturalWidth === 0) return null;

  if (!filterCss || filterCss === 'none') {
    return img;
  }

  const cacheKey = `${key}::${cacheTag}`;
  const cached = getTintedCache(cacheKey);
  if (cached) return cached;

  const offscreen = document.createElement('canvas');
  offscreen.width = img.naturalWidth;
  offscreen.height = img.naturalHeight;
  const octx = offscreen.getContext('2d');
  if (!octx) return img;

  octx.drawImage(img, 0, 0);
  try {
    const ops = parseCssFilterOps(filterCss);
    applyPixelFilterToContext(octx, offscreen.width, offscreen.height, ops);
  } catch {
    // Fallback seguro se getImageData não estiver disponível
  }
  setTintedCache(cacheKey, offscreen);
  return offscreen;
}
