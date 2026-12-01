// KEBUN SENJA — Twilight Garden: bootstrap and game loop.
// Loads the modules, sizes the canvas, runs the loop, and honours the
// ?shot= / ?selftest= / ?seed= URL parameters used for screenshots and checks.

import { VIEW } from './config.js';
import { freshState, tickParticles } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot, runSelfTest } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isSafeInteger(seedParam) ? seedParam : 1;
const shot = params.get('shot');
const wantSelfTest = params.get('selftest') === '1';

let state = freshState(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.w * dpr;
  canvas.height = VIEW.h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// The gardener stands on a bed; its draw position follows its cell.
attachInput(canvas, state, {
  replaceState(next) {
    // Mutate in place so every module keeps referring to the same object.
    for (const k of Object.keys(state)) delete state[k];
    Object.assign(state, next);
  },
});

if (shot) {
  applyShot(state, shot);
  // Staged shots freeze the garden at a fixed moment for the screenshot.
  document.title = `Kebun Senja — shot ${shot}`;
} else {
  document.title = 'Kebun Senja — Twilight Garden';
}

function announce() {
  if (!statusEl) return;
  statusEl.textContent = state.lastAction;
}

let last = performance.now();
let elapsed = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  if (!shot) tickParticles(state, dt);
  render(ctx, state, elapsed);
  if (elapsed - (frame._announced || 0) > 2) {
    frame._announced = elapsed;
    announce();
  }
  requestAnimationFrame(frame);
}

if (wantSelfTest) {
  const report = runSelfTest();
  const lines = report.results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name}`);
  const textOut = `SELFTEST ${report.passed}/${report.total} ${report.ok ? 'PASS' : 'FAIL'}\n${lines.join('\n')}`;
  console.log(textOut);
  document.title = `SELFTEST ${report.ok ? 'PASS' : 'FAIL'} ${report.passed}/${report.total}`;
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = textOut;
  pre.style.cssText = 'position:fixed;left:8px;top:8px;z-index:10;background:#fff;color:#000;font:12px monospace;padding:8px;white-space:pre-wrap;max-width:640px;';
  document.body.appendChild(pre);
  // Still render one frame behind the report so the canvas is not blank.
  render(ctx, state, 0);
} else {
  requestAnimationFrame(frame);
}

// Expose the live state for play-testing from the console.
window.__kebun = {
  get state() { return state; },
  version: 'kebun-senja-1.0',
};
