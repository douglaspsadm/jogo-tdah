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
const tintedCache = new Map();
let preloadPromise = null;

/**
 * Pré-carrega os PNGs de sprites, retratos dos Guardiões e os 4 fundos de bioma WebP de forma assíncrona.
 * Em ambiente sem DOM (ex.: Node tests), resolve imediatamente sem erro.
 */
export function preloadSprites() {
  if (typeof Image === 'undefined') {
    return Promise.resolve({});
  }
  if (preloadPromise) return preloadPromise;

  const entries = [
    ...Object.entries(SPRITE_PATHS),
    ...Object.entries(GUARDIAN_PORTRAIT_PATHS).map(([id, src]) => [`portrait-${id}`, src]),
    ...Object.entries(BIOME_BG_PATHS).map(([id, src]) => [getBiomeBackgroundKey(id), src]),
  ];
  preloadPromise = Promise.all(
    entries.map(
      ([key, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => {
            if (img.naturalWidth > 0) {
              loadedImages.set(key, img);
            }
            resolve(key);
          };
          img.onerror = () => resolve(null);
          img.src = src;
        })
    )
  );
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

/**
 * Retorna a imagem ou canvas offscreen cacheado para o sprite + variação de cor.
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
  const cached = tintedCache.get(cacheKey);
  if (cached) return cached;

  const offscreen = document.createElement('canvas');
  offscreen.width = img.naturalWidth;
  offscreen.height = img.naturalHeight;
  const octx = offscreen.getContext('2d');
  if (!octx) return img;

  try {
    octx.filter = filterCss;
  } catch {
    // Fallback silencioso se o browser não suportar ctx.filter
  }
  octx.drawImage(img, 0, 0);
  octx.filter = 'none';
  tintedCache.set(cacheKey, offscreen);
  return offscreen;
}
