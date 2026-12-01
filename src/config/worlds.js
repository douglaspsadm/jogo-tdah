/**
 * Fonte única de verdade para Mundos, Biomas e temas visuais do Mapa Overworld.
 * Elimina duplicação e divergência de nomes entre profiles.js, campaign.js e worldmap.js.
 */

export const WORLDS = Object.freeze([
  {
    worldNumber: 1,
    id: 'river',
    name: 'Vale dos Vagalumes',
    guardianKey: 'boss-vagalume',
    guardianName: 'Guardião dos Vagalumes',
    biomeIndex: 0,
    bg: 'linear-gradient(135deg, #0F172A, #0E7490)',
    accent: '#2DD4BF',
    skyTop: '#0F172A',
    skyBottom: '#1E3A5F',
    bankColor: '#0F3D3E',
    bankEdge: '#2DD4BF',
    waterTop: '#0E7490',
    waterBottom: '#083344',
    zoneColor: '#C084FC',
    zoneGlow: 'rgba(192, 132, 252, 0.45)',
  },
  {
    worldNumber: 2,
    id: 'clouds',
    name: 'Ilhas das Nuvens',
    guardianKey: 'boss-manta',
    guardianName: 'Guardião das Nuvens',
    biomeIndex: 1,
    bg: 'linear-gradient(135deg, #1E1B4B, #4338CA)',
    accent: '#818CF8',
    skyTop: '#1E1B4B',
    skyBottom: '#3730A3',
    bankColor: '#312E81',
    bankEdge: '#818CF8',
    waterTop: '#4338CA',
    waterBottom: '#1E1B4B',
    zoneColor: '#E879F9',
    zoneGlow: 'rgba(232, 121, 249, 0.45)',
  },
  {
    worldNumber: 3,
    id: 'forest',
    name: 'Bosque dos Ventos',
    guardianKey: 'boss-forest',
    guardianName: 'Guardião do Bosque',
    biomeIndex: 2,
    bg: 'linear-gradient(135deg, #064E3B, #0D9488)',
    accent: '#4ADE80',
    skyTop: '#064E3B',
    skyBottom: '#0F766E',
    bankColor: '#14532D',
    bankEdge: '#4ADE80',
    waterTop: '#0D9488',
    waterBottom: '#042F2E',
    zoneColor: '#A855F7',
    zoneGlow: 'rgba(168, 85, 247, 0.45)',
  },
  {
    worldNumber: 4,
    id: 'nebula',
    name: 'Nebulosa Calma',
    guardianKey: 'boss-prisma',
    guardianName: 'Guardião da Nebulosa',
    biomeIndex: 3,
    bg: 'linear-gradient(135deg, #2E1065, #6D28D9)',
    accent: '#F472B6',
    skyTop: '#1E103C',
    skyBottom: '#4C1D95',
    bankColor: '#2E1065',
    bankEdge: '#F472B6',
    waterTop: '#6D28D9',
    waterBottom: '#1E1B4B',
    zoneColor: '#38BDF8',
    zoneGlow: 'rgba(56, 189, 248, 0.45)',
  },
]);

export const STAGES_PER_WORLD = 5;
export const BASE_CAMPAIGN_STAGES = WORLDS.length * STAGES_PER_WORLD;

export function getWorldByNumber(worldNumber = 1) {
  const w = Math.max(1, Math.floor(Number(worldNumber) || 1));
  return WORLDS[(w - 1) % WORLDS.length];
}

export function getWorldByBiomeId(biomeId) {
  return WORLDS.find((w) => w.id === biomeId) || WORLDS[0];
}
