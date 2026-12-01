// KEBUN SENJA: game state and rules. Pure logic, no drawing here.
// A bed grows only when it has been watered; each watered day adds
// seasonSpeed / crop.days of progress. Progress 1.0 means mature.

import {
  CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, GOLDEN_CHANCE,
  GOLDEN_MULT, START_COINS, GRID,
} from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function freshState(seed = 1) {
  const rng = mulberry32(seed);
  const beds = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i++) {
    beds.push({ crop: null, progress: 0, watered: false, golden: false, plantedDay: 0 });
  }
  const seeds = {};
  for (const id of CROP_ORDER) seeds[id] = CROPS[id].startSeeds;
  const basket = {};
  for (const id of CROP_ORDER) basket[id] = 0;
  return {
    rng,
    screen: 'title', // title | play | summary | festival
    shopOpen: false,
    season: 0,
    day: 1,
    coins: START_COINS,
    seeds,
    basket,
    beds,
    gardener: { col: 0, row: 1, px: 0, py: 0, facing: 1, watering: 0, walking: false },
    selected: 'carrot',
    particles: [],
    popups: [],
    dayHarvested: 0,
    dayCoins: 0,
    totalHarvested: 0,
    totalCoins: 0,
    goldenFound: 0,
    combo: 0,
    lastAction: 'Selamat datang di Kebun Senja!',
    summary: null,
    dayCount: 1,
    over: false,
  };
}

export function bedAt(state, col, row) {
  return state.beds[row * GRID.cols + col];
}

export function stageOf(bed) {
  if (!bed.crop) return -1;
  if (bed.progress >= 1) return 4;
  return Math.min(3, Math.floor(bed.progress * 4));
}

export function canPlant(state, col, row) {
  const bed = bedAt(state, col, row);
  return bed.crop === null && state.seeds[state.selected] > 0;
}

export function plant(state, col, row) {
  const bed = bedAt(state, col, row);
  if (bed.crop !== null || state.seeds[state.selected] <= 0) return false;
  bed.crop = state.selected;
  bed.progress = 0;
  bed.watered = false;
  bed.golden = state.rng() < GOLDEN_CHANCE;
  bed.plantedDay = state.dayCount;
  state.seeds[state.selected]--;
  state.lastAction = `Menanam ${CROPS[state.selected].name}.`;
  spawnPuff(state, col, row);
  return true;
}

export function water(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed.crop || bed.progress >= 1) return false;
  bed.watered = true;
  bed.progress = Math.min(1, bed.progress + 0.18);
  state.gardener.watering = 0.55;
  state.lastAction = `Menyiram ${CROPS[bed.crop].name} — tanah jadi lembap.`;
  spawnDrops(state, col, row);
  return true;
}

export function harvest(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed.crop || bed.progress < 1) return false;
  const crop = CROPS[bed.crop];
  const value = crop.value * (bed.golden ? GOLDEN_MULT : 1);
  state.coins += value;
  state.basket[bed.crop]++;
  state.dayHarvested++;
  state.dayCoins += value;
  state.totalHarvested++;
  state.totalCoins += value;
  state.combo++;
  if (bed.golden) state.goldenFound++;
  state.lastAction = bed.golden
    ? `Panen EMAS ${crop.name}! +${value} koin!`
    : `Panen ${crop.name}! +${value} koin.`;
  spawnCoins(state, col, row, value);
  state.beds[row * GRID.cols + col] = { crop: null, progress: 0, watered: false, golden: false, plantedDay: 0 };
  return true;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop || state.coins < crop.price) return false;
  state.coins -= crop.price;
  state.seeds[cropId]++;
  state.lastAction = `Membeli benih ${crop.name} (-${crop.price} koin).`;
  return true;
}

// End the day: watered beds grow, dry beds stay thirsty, then advance the
// calendar. Returns a summary object for the day-end panel.
export function endDay(state) {
  const season = SEASONS[state.season];
  let grown = 0;
  let thirsty = 0;
  for (const bed of state.beds) {
    if (!bed.crop) continue;
    if (bed.watered && bed.progress < 1) {
      bed.progress = Math.min(1, bed.progress + season.speed / CROPS[bed.crop].days);
      grown++;
    } else if (!bed.watered && bed.progress < 1) {
      thirsty++;
    }
    bed.watered = false;
  }
  const summary = {
    season: season.name, day: state.day,
    harvested: state.dayHarvested, coins: state.dayCoins,
    grown, thirsty, totalHarvested: state.totalHarvested, totalCoins: state.totalCoins,
  };
  state.summary = summary;
  state.dayHarvested = 0;
  state.dayCoins = 0;
  state.combo = 0;
  state.day++;
  state.dayCount++;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.season++;
    if (state.season >= SEASONS.length) {
      state.season = SEASONS.length - 1;
      state.over = true;
      state.screen = 'festival';
      return summary;
    }
    state.lastAction = `${SEASONS[state.season].label} tiba — ${SEASONS[state.season].mood}`;
  }
  state.screen = 'summary';
  return summary;
}

export function continueFromSummary(state) {
  state.screen = 'play';
  state.lastAction = state.over ? 'Festival panen!' : `Hari ${state.day}, ${SEASONS[state.season].name}. Ayo berkebun!`;
}

export function seasonOf(state) {
  return SEASONS[state.season];
}

export function score(state) {
  // Festival score: coins earned + harvests, with a golden bonus.
  return state.totalCoins * 10 + state.totalHarvested * 15 + state.goldenFound * 100;
}

// --- particles (visual only, kept in state so shots can freeze them) ---
import { bedRect } from './config.js';

function bedCenter(col, row) {
  const r = bedRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function spawnPuff(state, col, row) {
  const c = bedCenter(col, row);
  for (let i = 0; i < 8; i++) {
    state.particles.push({
      kind: 'puff', x: c.x + (state.rng() - 0.5) * 60, y: c.y - 10 + (state.rng() - 0.5) * 20,
      vx: (state.rng() - 0.5) * 20, vy: -12 - state.rng() * 18, life: 0.6, max: 0.6, size: 6 + state.rng() * 8,
    });
  }
}

export function spawnDrops(state, col, row) {
  const c = bedCenter(col, row);
  for (let i = 0; i < 14; i++) {
    state.particles.push({
      kind: 'drop', x: c.x - 30 + state.rng() * 60, y: c.y - 46,
      vx: (state.rng() - 0.5) * 14, vy: 60 + state.rng() * 60, life: 0.55, max: 0.55, size: 3 + state.rng() * 3,
    });
  }
  for (let i = 0; i < 6; i++) {
    state.particles.push({
      kind: 'spark', x: c.x + (state.rng() - 0.5) * 90, y: c.y - 10 + (state.rng() - 0.5) * 30,
      vx: 0, vy: -14, life: 0.8, max: 0.8, size: 3 + state.rng() * 3,
    });
  }
}

export function spawnCoins(state, col, row, value) {
  const c = bedCenter(col, row);
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      kind: 'coin', x: c.x, y: c.y - 20,
      vx: (state.rng() - 0.5) * 120, vy: -90 - state.rng() * 80, life: 0.9, max: 0.9, size: 6 + state.rng() * 4,
    });
  }
  state.popups.push({ x: c.x, y: c.y - 52, text: `+${value}`, life: 1.1, max: 1.1 });
}

export function tickParticles(state, dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'coin') p.vy += 260 * dt;
    if (p.kind === 'drop') p.vy += 140 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.popups) { p.life -= dt; p.y -= 26 * dt; }
  state.popups = state.popups.filter((p) => p.life > 0);
  if (state.gardener.watering > 0) state.gardener.watering -= dt;
}
