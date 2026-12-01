// KEBUN SENJA: staged screenshot setups and the built-in self-test.
// Shots are real renders of the game code with a fixed seed, so every run
// of the same ?shot= URL draws the same garden.

import { CROP_ORDER, CROPS } from './config.js';
import { plant, water, harvest, buySeed, endDay, freshState, stageOf } from './state.js';

// Plant a crop and force it to a given growth stage by watering it
// repeatedly (watering adds progress) — deterministic with a fixed seed.
function forceStage(state, col, row, cropId, targetStage) {
  state.selected = cropId;
  state.seeds[cropId] = Math.max(state.seeds[cropId], 3);
  plant(state, col, row);
  const bed = state.beds[row * 4 + col];
  const want = targetStage === 4 ? 1 : (targetStage + 0.5) / 4;
  while (bed.progress < want) water(state, col, row);
  bed.watered = targetStage < 4; // mature beds show the glow, not the wet soil
}

export function applyShot(state, shot) {
  state.screen = 'play';
  state.shopOpen = false;
  // Staged shots freeze the garden: drop the watering particles the setup
  // sprayed, so the crops show clean (the gardener's own droplets are
  // drawn procedurally while watering).
  const clearSpray = () => { state.particles = []; };
  if (shot === 'title') {
    state.screen = 'title';
    state.season = 0;
    state.day = 1;
    state.coins = 40;
    return;
  }
  if (shot === 'play') {
    // Mid-play: beds at several stages, gardener watering one bed.
    forceStage(state, 0, 0, 'carrot', 4);
    forceStage(state, 1, 0, 'tomato', 2);
    forceStage(state, 2, 0, 'pumpkin', 1);
    forceStage(state, 3, 0, 'sunflower', 3);
    forceStage(state, 0, 1, 'tomato', 3);
    forceStage(state, 1, 1, 'carrot', 1);
    forceStage(state, 2, 1, 'sunflower', 0);
    forceStage(state, 3, 1, 'pumpkin', 2);
    state.gardener.col = 0;
    state.gardener.row = 2;
    state.selected = 'tomato';
    state.seeds.tomato = 4;
    state.seeds.carrot = 5;
    water(state, 0, 2); // gardener mid-watering an empty... no: plant first
    state.selected = 'carrot';
    plant(state, 0, 2);
    water(state, 0, 2);
    state.gardener.watering = 0.5; // freeze the watering pose + droplets
    state.coins = 86;
    state.basket.carrot = 2;
    state.lastAction = 'Menyiram Tomat Jingga — tanah jadi lembap.';
    clearSpray();
    return;
  }
  if (shot === 'harvest') {
    // Mature glowing crops, a full basket, high coins.
    forceStage(state, 0, 0, 'carrot', 4);
    forceStage(state, 1, 0, 'tomato', 4);
    forceStage(state, 2, 0, 'pumpkin', 4);
    forceStage(state, 3, 0, 'sunflower', 4);
    forceStage(state, 0, 1, 'tomato', 4);
    forceStage(state, 1, 1, 'carrot', 4);
    forceStage(state, 2, 1, 'sunflower', 3);
    forceStage(state, 3, 1, 'pumpkin', 3);
    forceStage(state, 0, 2, 'sunflower', 4);
    state.beds[2 * 4 + 0].golden = true; // one rare golden sunflower
    state.gardener.col = 1;
    state.gardener.row = 2; // stands on an empty bed so the ripe crops stay visible
    state.coins = 486;
    state.basket = { carrot: 6, tomato: 5, pumpkin: 3, sunflower: 4 };
    state.totalHarvested = 18;
    state.totalCoins = 446;
    state.seeds = { carrot: 4, tomato: 3, pumpkin: 2, sunflower: 3 };
    state.lastAction = 'Panen EMAS Bunga Matahari! +75 koin!';
    state.popups.push({ x: 640, y: 300, text: '+75', life: 1.1, max: 1.1 });
    clearSpray();
    return;
  }
  if (shot === 'season') {
    // Season turning to Gugur with the day summary panel open.
    forceStage(state, 0, 0, 'pumpkin', 3);
    forceStage(state, 1, 0, 'tomato', 2);
    forceStage(state, 2, 0, 'carrot', 1);
    forceStage(state, 3, 1, 'sunflower', 3);
    state.season = 2; // Gugur
    state.day = 1;
    state.coins = 214;
    state.basket = { carrot: 4, tomato: 3, pumpkin: 1, sunflower: 2 };
    state.totalHarvested = 10;
    state.totalCoins = 174;
    state.summary = {
      season: 'Panas', day: 5, harvested: 3, coins: 42,
      grown: 5, thirsty: 1, totalHarvested: 10, totalCoins: 174,
    };
    state.screen = 'summary';
    state.lastAction = 'Musim Gugur tiba — Daun jatuh, panen terakhir sebelum dingin.';
    clearSpray();
    return;
  }
}

// --- self-test: exercises the rules headlessly and reports in the page ---
export function runSelfTest() {
  const out = [];
  const check = (name, ok) => out.push({ name, ok: !!ok });
  try {
    const s = freshState(7);
    check('fresh state: 12 empty beds', s.beds.length === 12 && s.beds.every((b) => !b.crop));
    check('fresh state: coins 40, seeds stocked', s.coins === 40 && s.seeds.carrot === 3);
    // Plant + water + grow + harvest a carrot.
    s.selected = 'carrot';
    check('plant carrot at (0,0)', plant(s, 0, 0) && s.beds[0].crop === 'carrot');
    check('cannot plant twice in one bed', !plant(s, 0, 0));
    check('water advances progress', water(s, 0, 0) && s.beds[0].progress > 0 && s.beds[0].watered);
    check('not mature yet', stageOf(s.beds[0]) < 4);
    check('cannot harvest unripe', !harvest(s, 0, 0));
    // Grow it to maturity over watered days.
    let guard = 0;
    while (s.beds[0].progress < 1 && guard++ < 10) { s.beds[0].watered = true; endDay(s); s.screen = 'play'; }
    check('matures after watered days', s.beds[0].progress >= 1 && stageOf(s.beds[0]) === 4);
    const coinsBefore = s.coins;
    const expectPay = CROPS.carrot.value * (s.beds[0].golden ? 5 : 1);
    check('harvest pays carrot value (golden counts 5x)', harvest(s, 0, 0) && s.coins === coinsBefore + expectPay);
    check('basket counts the harvest', s.basket.carrot === 1 && s.totalHarvested === 1);
    check('bed is empty after harvest', !s.beds[0].crop);
    // Shop.
    const c0 = s.coins;
    check('buy seed spends coins', buySeed(s, 'pumpkin') && s.coins === c0 - CROPS.pumpkin.price);
    check('cannot buy when broke', (() => { s.coins = 0; const ok = !buySeed(s, 'pumpkin'); s.coins = c0 - CROPS.pumpkin.price; return ok; })());
    // Calendar: 5 days per season, 4 seasons, then festival.
    const s2 = freshState(3);
    s2.screen = 'play';
    for (let i = 0; i < 5; i++) endDay(s2);
    check('after 5 days season advances to Panas', s2.season === 1 && s2.day === 1);
    for (let i = 0; i < 15; i++) { endDay(s2); if (!s2.over) s2.screen = 'play'; }
    check('after 20 days the festival opens', s2.over === true && s2.screen === 'festival');
    // Dry beds do not grow.
    const s3 = freshState(11);
    s3.screen = 'play';
    s3.selected = 'tomato';
    plant(s3, 1, 1);
    endDay(s3);
    check('dry bed does not grow', s3.beds[5].progress === 0);
    // Golden chance is bounded and rare.
    let goldens = 0;
    const s4 = freshState(99);
    for (let i = 0; i < 120; i++) {
      s4.selected = CROP_ORDER[i % 4];
      s4.seeds[s4.selected] = 999; // the test plants far more than a starting pouch holds
      const col = i % 4, row = Math.floor(i / 4) % 3;
      s4.beds[row * 4 + col] = { crop: null, progress: 0, watered: false, golden: false, plantedDay: 0 };
      plant(s4, col, row);
      if (s4.beds[row * 4 + col].golden) goldens++;
    }
    check(`golden crops rare (got ${goldens}/120, expect ~10)`, goldens >= 2 && goldens <= 25);
    check('all crop defs sane', CROP_ORDER.every((id) => CROPS[id].days >= 2 && CROPS[id].value > CROPS[id].price));
  } catch (e) {
    out.push({ name: `exception: ${e.message}`, ok: false });
  }
  const passed = out.filter((r) => r.ok).length;
  return { results: out, passed, total: out.length, ok: passed === out.length };
}
