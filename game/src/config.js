// KEBUN SENJA — Twilight Garden: configuration.
// Every number, name and colour here is original to this game.

export const VIEW = { w: 1280, h: 720 };
export const TOP_BAR_H = 66;
export const HUD_H = 150;
export const GARDEN_TOP = TOP_BAR_H;
export const GARDEN_BOTTOM = VIEW.h - HUD_H;

// Four original crops. days = in-game days of watering to reach maturity.
export const CROPS = {
  carrot: {
    id: 'carrot', key: '1', name: 'Wortel Senja', short: 'Wortel',
    days: 2, value: 6, price: 3, startSeeds: 3,
    leaf: '#7ec850', fruit: '#e8712a', desc: 'Cepat panen, 2 hari',
  },
  tomato: {
    id: 'tomato', key: '2', name: 'Tomat Jingga', short: 'Tomat',
    days: 3, value: 12, price: 6, startSeeds: 2,
    leaf: '#4da34d', fruit: '#e23b2e', desc: 'Manis, 3 hari',
  },
  pumpkin: {
    id: 'pumpkin', key: '3', name: 'Labu Raksasa', short: 'Labu',
    days: 4, value: 25, price: 12, startSeeds: 1,
    leaf: '#5a8f3c', fruit: '#f28c1e', desc: 'Besar, 4 hari',
  },
  sunflower: {
    id: 'sunflower', key: '4', name: 'Bunga Matahari', short: 'Matahari',
    days: 3, value: 15, price: 8, startSeeds: 2,
    leaf: '#6fae4a', fruit: '#f7c948', desc: 'Bonus cerah, 3 hari',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower'];

export const SEASONS = [
  { id: 'semi', name: 'Semi', label: 'Musim Semi', speed: 1.0, sky: ['#7b6fb0', '#e8a06a', '#f7cf8e'], mood: 'Bunga bermekaran, tanah hangat.' },
  { id: 'panas', name: 'Panas', label: 'Musim Panas', speed: 1.25, sky: ['#5a5fa8', '#e8823f', '#ffd27a'], mood: 'Matahari terik — tanaman haus, cepat tumbuh.' },
  { id: 'gugur', name: 'Gugur', label: 'Musim Gugur', speed: 0.8, sky: ['#6a5588', '#c96a3a', '#e8b25e'], mood: 'Daun jatuh, panen terakhir sebelum dingin.' },
  { id: 'dingin', name: 'Dingin', label: 'Musim Dingin', speed: 0.5, sky: ['#4a4a72', '#8a7a9e', '#d8c8b8'], mood: 'Tanah dingin — semua tumbuh pelan.' },
];
export const DAYS_PER_SEASON = 5;
export const GOLDEN_CHANCE = 1 / 12;
export const GOLDEN_MULT = 5;
export const START_COINS = 40;

// Growth stages: 0 seed mound, 1 sprout, 2 leafy, 3 budding, 4 mature.
export const STAGE_NAMES = ['Benih', 'Tunas', 'Rimbun', 'Kuncup', 'Siap Panen'];

export const PALETTE = {
  soilDry: '#8a6a48', soilDryDark: '#6f543a', soilWet: '#5d4128', soilWetDark: '#4a331f',
  bedEdge: '#6b4a2c', grass: '#5c7a3a', grassDark: '#4a6330',
  fence: '#7a5230', house: '#3d2c22', houseRoof: '#59382a',
  hudBg: '#2e2118', hudPanel: '#3d2d1f', hudLine: '#6b5238',
  cream: '#ffeecf', gold: '#f7c948', ink: '#2a1c12',
};

// Beds: 4 columns x 3 rows, computed from the garden area.
export const GRID = { cols: 4, rows: 3, bedW: 218, bedH: 96, gapX: 26, gapY: 22, originX: 148, originY: 132 };

export function bedRect(col, row) {
  return {
    x: GRID.originX + col * (GRID.bedW + GRID.gapX),
    y: GRID.originY + row * (GRID.bedH + GRID.gapY),
    w: GRID.bedW,
    h: GRID.bedH,
  };
}
