// KEBUN SENJA: keyboard and mouse input.
// Clicking a bed walks the gardener there; clicking the bed the gardener
// stands on waters it. Keys: WASD/arrows move, 1-4 select/buy seed,
// Space water, E harvest, B shop, N end day, M mute, Enter start/continue.

import { GRID, CROP_ORDER, bedRect, VIEW } from './config.js';
import {
  plant, water, harvest, buySeed, endDay, continueFromSummary,
  freshState, seasonOf,
} from './state.js';
import { sfx, ensureAudio, toggleMute } from './audio.js';

function canvasPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (VIEW.w / r.width),
    y: (ev.clientY - r.top) * (VIEW.h / r.height),
  };
}

function bedAtPoint(x, y) {
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const r = bedRect(col, row);
      if (x >= r.x - 6 && x <= r.x + r.w + 6 && y >= r.y - 6 && y <= r.y + r.h + 6) return { col, row };
    }
  }
  return null;
}

function shopHit(x, y, state) {
  // Clickable buy buttons inside the shop panel.
  if (!state.shopOpen) return null;
  const px = 340, py = 150, pw = 600;
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const by = py + 96 + i * 68 + 10;
    if (x >= px + pw - 150 && x <= px + pw - 30 && y >= by && y <= by + 36) return CROP_ORDER[i];
  }
  return null;
}

function hudSeedHit(x, y) {
  const y0 = VIEW.h - 150;
  if (y < y0 + 38 || y > y0 + 100) return null;
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const sx = 18 + i * 168;
    if (x >= sx && x <= sx + 156) return CROP_ORDER[i];
  }
  return null;
}

export function attachInput(canvas, state, hooks) {
  const g = state.gardener;

  function moveTo(col, row) {
    if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return;
    if (g.col === col && g.row === row) return;
    g.facing = col > g.col ? 1 : col < g.col ? -1 : g.facing;
    g.col = col;
    g.row = row;
    g.walking = true;
    sfx.step();
    setTimeout(() => { g.walking = false; }, 160);
  }

  function doPlant() {
    if (state.screen !== 'play') return;
    if (plant(state, g.col, g.row)) sfx.plant();
    else sfx.error();
  }

  function doWater() {
    if (state.screen !== 'play') return;
    if (water(state, g.col, g.row)) sfx.water();
    else sfx.error();
  }

  function doHarvest() {
    if (state.screen !== 'play') return;
    const bed = state.beds[g.row * GRID.cols + g.col];
    const wasGolden = bed.golden;
    if (harvest(state, g.col, g.row)) {
      if (wasGolden) sfx.golden();
      else sfx.harvest(state.combo);
      sfx.coin();
    } else sfx.error();
  }

  function doEndDay() {
    if (state.screen === 'play') {
      const before = state.season;
      endDay(state);
      if (state.over) sfx.festival();
      else if (state.season !== before) sfx.season();
      else sfx.dayEnd();
    } else if (state.screen === 'summary') {
      continueFromSummary(state);
    }
  }

  function onKey(ev) {
    const k = ev.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) ev.preventDefault();
    ensureAudio();
    if (state.screen === 'title') {
      if (k === 'Enter' || k === ' ') {
        state.screen = 'play';
        state.lastAction = 'Hari 1, Semi. Pilih benih (1-4), tanam di bedeng!';
      }
      return;
    }
    if (state.screen === 'festival') {
      if (k === 'r' || k === 'R' || k === 'Enter') {
        const seed = Math.floor(Math.random() * 1e9);
        const fresh = freshState(seed);
        fresh.screen = 'play';
        hooks.replaceState(fresh);
      }
      return;
    }
    if (state.screen === 'summary') {
      if (k === 'n' || k === 'N' || k === 'Enter' || k === ' ') continueFromSummary(state);
      return;
    }
    if (k === 'm' || k === 'M') { toggleMute(); return; }
    if (k === 'b' || k === 'B' || k === 'Escape') {
      state.shopOpen = !state.shopOpen;
      return;
    }
    if (state.shopOpen) {
      const idx = CROP_ORDER.findIndex((id) => String(CROP_ORDER.indexOf(id) + 1) === k);
      if (idx >= 0 && buySeed(state, CROP_ORDER[idx])) sfx.buy();
      else if (idx >= 0) sfx.error();
      return;
    }
    if (k >= '1' && k <= '4') {
      state.selected = CROP_ORDER[Number(k) - 1];
      state.lastAction = `Benih dipilih: ${state.selected}.`;
      return;
    }
    switch (k) {
      case 'ArrowUp': case 'w': case 'W': moveTo(g.col, g.row - 1); break;
      case 'ArrowDown': case 's': case 'S': moveTo(g.col, g.row + 1); break;
      case 'ArrowLeft': case 'a': case 'A': moveTo(g.col - 1, g.row); break;
      case 'ArrowRight': case 'd': case 'D': moveTo(g.col + 1, g.row); break;
      case ' ': doWater(); break;
      case 'e': case 'E': doHarvest(); break;
      case 'n': case 'N': doEndDay(); break;
      case 'p': case 'P': doPlant(); break;
      case 'Enter': doPlant(); break;
      default: break;
    }
    void seasonOf;
  }

  function onClick(ev) {
    ensureAudio();
    const { x, y } = canvasPos(canvas, ev);
    if (state.screen === 'title') { state.screen = 'play'; return; }
    if (state.screen === 'summary') { continueFromSummary(state); return; }
    if (state.screen === 'festival') return;
    if (state.shopOpen) {
      const buy = shopHit(x, y, state);
      if (buy) {
        if (buySeed(state, buy)) sfx.buy(); else sfx.error();
        return;
      }
      // Click outside the shop panel closes it.
      if (x < 340 || x > 940 || y < 150 || y > 530) { state.shopOpen = false; return; }
      return;
    }
    const seed = hudSeedHit(x, y);
    if (seed) { state.selected = seed; return; }
    const bed = bedAtPoint(x, y);
    if (bed) {
      if (bed.col === g.col && bed.row === g.row) {
        // Clicking the bed we stand on: water it, or harvest if mature.
        const b = state.beds[bed.row * GRID.cols + bed.col];
        if (b.crop && b.progress >= 1) doHarvest();
        else doWater();
      } else {
        moveTo(bed.col, bed.row);
      }
      return;
    }
    // Clicking empty garden ground plants the selected seed in our bed.
    doPlant();
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('click', onClick);
}
