// KEBUN SENJA: all drawing. Everything is canvas shapes and gradients —
// no images, no external assets.

import {
  VIEW, TOP_BAR_H, HUD_H, GARDEN_TOP, GARDEN_BOTTOM, CROPS, CROP_ORDER,
  SEASONS, DAYS_PER_SEASON, PALETTE, GRID, bedRect, STAGE_NAMES,
} from './config.js';
import { stageOf, seasonOf, score } from './state.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function drawFireflies(ctx, t, rngSeed) {
  // Deterministic-ish drifting sparks in the dusk air.
  for (let i = 0; i < 26; i++) {
    const x = ((i * 137.5 + t * (8 + (i % 5) * 4)) % VIEW.w);
    const y = 110 + ((i * 89.3) % 380) + Math.sin(t * 0.7 + i * 1.7) * 12;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i * 2.1));
    ctx.globalAlpha = tw * 0.85;
    ctx.fillStyle = '#ffe98a';
    ellipse(ctx, x, y, 2.4, 2.4);
    ctx.globalAlpha = tw * 0.18;
    ellipse(ctx, x, y, 7, 7);
  }
  ctx.globalAlpha = 1;
  void rngSeed;
}

function drawSky(ctx, state, t) {
  const season = seasonOf(state);
  const g = ctx.createLinearGradient(0, 0, 0, GARDEN_BOTTOM);
  g.addColorStop(0, season.sky[0]);
  g.addColorStop(0.55, season.sky[1]);
  g.addColorStop(1, season.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, GARDEN_BOTTOM);
  // Low sun / moon dial glow on the horizon.
  const dayFrac = (state.day - 1) / DAYS_PER_SEASON;
  const sunX = 1080 + Math.sin(dayFrac * Math.PI) * 40;
  const sunY = 150 - Math.sin(dayFrac * Math.PI) * 55;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 120);
  glow.addColorStop(0, 'rgba(255,214,130,0.9)');
  glow.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = '#ffdf9e';
  ellipse(ctx, sunX, sunY, 26, 26);
  // Rolling hills.
  ctx.fillStyle = '#6d8a45';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.quadraticCurveTo(320, 420, 640, 462);
  ctx.quadraticCurveTo(960, 500, VIEW.w, 452);
  ctx.lineTo(VIEW.w, GARDEN_BOTTOM);
  ctx.lineTo(0, GARDEN_BOTTOM);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5c7a3a';
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.quadraticCurveTo(360, 462, 700, 498);
  ctx.quadraticCurveTo(1020, 530, VIEW.w, 492);
  ctx.lineTo(VIEW.w, GARDEN_BOTTOM);
  ctx.lineTo(0, GARDEN_BOTTOM);
  ctx.closePath();
  ctx.fill();
}

function drawFarmhouse(ctx) {
  // Little farmhouse silhouette, left edge.
  ctx.fillStyle = PALETTE.house;
  ctx.fillRect(18, 392, 96, 78);
  ctx.fillStyle = PALETTE.houseRoof;
  ctx.beginPath();
  ctx.moveTo(8, 394);
  ctx.lineTo(66, 352);
  ctx.lineTo(124, 394);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(34, 420, 18, 22);
  ctx.fillRect(78, 420, 18, 22);
  ctx.fillStyle = '#2a1c12';
  ctx.fillRect(56, 436, 20, 34);
  // Chimney with a lazy smoke curl.
  ctx.fillStyle = PALETTE.house;
  ctx.fillRect(96, 356, 12, 34);
  ctx.fillStyle = 'rgba(255,240,220,0.5)';
  ellipse(ctx, 104, 344, 7, 5);
  ellipse(ctx, 110, 332, 9, 6);
}

function drawFence(ctx) {
  ctx.strokeStyle = PALETTE.fence;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, GARDEN_BOTTOM - 26);
  ctx.lineTo(VIEW.w, GARDEN_BOTTOM - 26);
  ctx.moveTo(0, GARDEN_BOTTOM - 44);
  ctx.lineTo(VIEW.w, GARDEN_BOTTOM - 44);
  ctx.stroke();
  ctx.fillStyle = PALETTE.fence;
  for (let x = 30; x < VIEW.w; x += 86) {
    rr(ctx, x, GARDEN_BOTTOM - 62, 12, 44, 4);
    ctx.fill();
  }
}

// --- crops, one distinct drawing per crop per stage ---
function drawCrop(ctx, cropId, stage, x, y, t, golden) {
  const crop = CROPS[cropId];
  const sway = Math.sin(t * 1.6 + x * 0.05) * 2;
  ctx.save();
  ctx.translate(x, y);
  if (golden && stage === 4) {
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3);
    ctx.fillStyle = '#ffe98a';
    ellipse(ctx, 0, -26, 34, 30);
    ctx.globalAlpha = 1;
  }
  if (stage === 0) {
    // Seed mound.
    ctx.fillStyle = '#4a331f';
    ellipse(ctx, 0, -4, 16, 7);
    ctx.fillStyle = '#6f543a';
    ellipse(ctx, -5, -7, 4, 3);
    ellipse(ctx, 4, -8, 4, 3);
    ellipse(ctx, 0, -10, 3, 2.5);
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2, -12, -8, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -12, 9, -15); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -9, -17, 7, 4);
    ellipse(ctx, 10, -16, 7, 4);
  } else if (cropId === 'carrot') {
    ctx.strokeStyle = '#3f7a2e';
    ctx.lineWidth = 4;
    for (const dx of [-12, -4, 4, 12]) {
      ctx.beginPath(); ctx.moveTo(dx * 0.4, 0);
      ctx.quadraticCurveTo(dx * 0.7, -18, dx + sway * 0.3, stage === 2 ? -26 : -34); ctx.stroke();
    }
    ctx.fillStyle = '#5fae3e';
    for (const dx of [-12, -4, 4, 12]) ellipse(ctx, dx + sway * 0.3, stage === 2 ? -28 : -36, 6, 9);
    if (stage >= 3) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, 0, -6, 13, 9);
      if (stage === 4) {
        ctx.fillStyle = '#ff9a4d';
        ellipse(ctx, -4, -9, 4, 3);
      }
    }
  } else if (cropId === 'tomato') {
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -10 + sway, -16, 16, 12);
    ellipse(ctx, 10 + sway, -14, 15, 11);
    ellipse(ctx, 0, -26, 14, 10);
    if (stage >= 3) {
      ctx.fillStyle = '#c22a1e';
      ellipse(ctx, -12, -10, 7, 7);
      ellipse(ctx, 11, -8, 7, 7);
    }
    if (stage === 4) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, -12, -10, 9, 9);
      ellipse(ctx, 11, -8, 9, 9);
      ellipse(ctx, 0, -18, 9, 9);
      ctx.fillStyle = '#ff7a5c';
      ellipse(ctx, -14, -13, 3, 3);
      ellipse(ctx, 9, -11, 3, 3);
    }
  } else if (cropId === 'pumpkin') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14, -14, -26, -12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -16, 28, -14); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -20, -16, 12, 7);
    ellipse(ctx, 20, -18, 12, 7);
    ellipse(ctx, 0, -24, 11, 7);
    if (stage >= 3) {
      ctx.fillStyle = '#d96f12';
      ellipse(ctx, 0, -8, 20, 13);
    }
    if (stage === 4) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, 0, -10, 30, 22);
      ctx.strokeStyle = '#c25e0d';
      ctx.lineWidth = 3;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath(); ctx.moveTo(dx, -30); ctx.quadraticCurveTo(dx * 1.2, -10, dx, 10); ctx.stroke();
      }
      ctx.fillStyle = '#3f7a2e';
      ctx.fillRect(-3, -34, 6, 10);
    }
  } else if (cropId === 'sunflower') {
    ctx.strokeStyle = '#4d8a35';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sway, -22, sway, stage === 2 ? -34 : -46); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -12, -16, 11, 6);
    ellipse(ctx, 12, -24, 11, 6);
    if (stage >= 3) {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ellipse(ctx, sway + Math.cos(a) * 15, -48 + Math.sin(a) * 15, 7, 4);
      }
      ctx.fillStyle = '#6b4a1e';
      ellipse(ctx, sway, -48, 11, 11);
      if (stage === 4) {
        ctx.fillStyle = '#8a5f24';
        for (let i = 0; i < 6; i++) {
          ellipse(ctx, sway + (i % 3 - 1) * 5, -52 + Math.floor(i / 3) * 7, 1.8, 1.8);
        }
      }
    }
  }
  ctx.restore();
}

function drawBed(ctx, state, col, row, t) {
  const bed = state.beds[row * GRID.cols + col];
  const r = bedRect(col, row);
  const here = state.gardener.col === col && state.gardener.row === row;
  // Soil.
  ctx.fillStyle = PALETTE.bedEdge;
  rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
  ctx.fill();
  ctx.fillStyle = bed.watered ? PALETTE.soilWet : PALETTE.soilDry;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  if (bed.watered) {
    ctx.fillStyle = 'rgba(40,26,14,0.35)';
    rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,190,255,0.35)';
    ellipse(ctx, r.x + 30, r.y + 16, 12, 3);
    ellipse(ctx, r.x + 150, r.y + 70, 14, 3);
  } else if (bed.crop && stageOf(bed) < 4) {
    // A growing crop left dry: cracked soil and a thirsty mark.
    ctx.strokeStyle = 'rgba(60,40,20,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 30, r.y + 20); ctx.lineTo(r.x + 52, r.y + 34); ctx.lineTo(r.x + 44, r.y + 52);
    ctx.moveTo(r.x + 150, r.y + 60); ctx.lineTo(r.x + 168, r.y + 44); ctx.lineTo(r.x + 186, r.y + 52);
    ctx.stroke();
    text(ctx, '💧?', r.x + r.w - 26, r.y + 26, 20, '#ffd98a', 'center');
  }
  if (bed.crop) {
    drawCrop(ctx, bed.crop, stageOf(bed), r.x + r.w / 2, r.y + r.h - 16, t, bed.golden);
    if (stageOf(bed) === 4) {
      // Mature glow ring.
      ctx.globalAlpha = 0.5 + 0.25 * Math.sin(t * 3 + col + row);
      ctx.strokeStyle = bed.golden ? '#ffe98a' : '#aef29a';
      ctx.lineWidth = 3;
      rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9);
      ctx.stroke();
      ctx.globalAlpha = 1;
      text(ctx, bed.golden ? '★ EMAS ★' : 'SIAP PANEN', r.x + r.w / 2, r.y + r.h - 8, 13, bed.golden ? '#ffe98a' : '#c9f7b0', 'center');
    } else {
      const pct = Math.round(bed.progress * 100);
      ctx.fillStyle = 'rgba(20,12,6,0.55)';
      rr(ctx, r.x + 10, r.y + r.h - 16, 64, 10, 5);
      ctx.fill();
      ctx.fillStyle = '#8fd96a';
      rr(ctx, r.x + 10, r.y + r.h - 16, 64 * bed.progress, 10, 5);
      ctx.fill();
      text(ctx, `${STAGE_NAMES[stageOf(bed)]} ${pct}%`, r.x + 82, r.y + r.h - 7, 11, '#ffeecf');
    }
  } else {
    text(ctx, '— kosong —', r.x + r.w / 2, r.y + r.h / 2 + 5, 14, 'rgba(255,238,207,0.45)', 'center', '600');
  }
  if (here) {
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 4);
    ctx.strokeStyle = '#ffe98a';
    ctx.lineWidth = 3;
    rr(ctx, r.x - 8, r.y - 8, r.w + 16, r.h + 16, 14);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawGardener(ctx, state, t) {
  const g = state.gardener;
  const r = bedRect(g.col, g.row);
  const x = r.x + r.w / 2;
  const y = r.y + r.h + 6;
  const bob = Math.sin(t * 6) * (g.walking ? 2 : 0.6);
  const watering = g.watering > 0;
  ctx.save();
  ctx.translate(x, y - bob);
  // Shadow.
  ctx.fillStyle = 'rgba(20,12,6,0.35)';
  ellipse(ctx, 0, 8 + bob, 26, 6);
  // Legs / overalls.
  ctx.fillStyle = '#4a6fa5';
  ctx.fillRect(-11, -22, 9, 24);
  ctx.fillRect(2, -22, 9, 24);
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-12, 0, 11, 5);
  ctx.fillRect(1, 0, 11, 5);
  // Body shirt.
  ctx.fillStyle = '#c96a3a';
  rr(ctx, -15, -48, 30, 28, 8);
  ctx.fill();
  // Arms: right arm holds the watering can.
  ctx.strokeStyle = '#c96a3a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-13, -44); ctx.lineTo(-22, -26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(13, -44); ctx.lineTo(24, -30); ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f2c79b';
  ellipse(ctx, 0, -58, 11, 12);
  ctx.fillStyle = '#e8c25e';
  ellipse(ctx, 0, -66, 20, 5);
  ctx.fillStyle = '#d9a83f';
  rr(ctx, -9, -80, 18, 14, 6);
  ctx.fill();
  // Watering can in hand, tilted while watering.
  ctx.save();
  ctx.translate(30, -28);
  ctx.rotate(watering ? -0.5 : -0.15);
  ctx.fillStyle = '#7fb069';
  rr(ctx, -12, -10, 26, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#5d8a4a';
  ctx.fillRect(12, -6, 14, 4);
  ctx.fillStyle = '#8fc47a';
  ellipse(ctx, 28, -4, 4, 3);
  ctx.strokeStyle = '#5d8a4a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-14, 0, 8, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
  ctx.restore();
  // Water droplets while watering.
  if (watering) {
    ctx.fillStyle = 'rgba(140,200,255,0.9)';
    for (let i = 0; i < 7; i++) {
      const dx = 34 + i * 7 + Math.sin(t * 9 + i) * 3;
      const dy = y - 34 + ((t * 90 + i * 13) % 46);
      ellipse(ctx, x + dx, dy, 2.6, 4);
    }
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a;
    if (p.kind === 'puff') { ctx.fillStyle = '#e8dcc8'; ellipse(ctx, p.x, p.y, p.size * a, p.size * 0.7 * a); }
    else if (p.kind === 'drop') { ctx.fillStyle = '#8cc8ff'; ellipse(ctx, p.x, p.y, p.size * 0.6, p.size); }
    else if (p.kind === 'spark') { ctx.fillStyle = '#ffe98a'; ellipse(ctx, p.x, p.y, p.size, p.size); }
    else if (p.kind === 'coin') {
      ctx.fillStyle = '#f7c948';
      ellipse(ctx, p.x, p.y, p.size, p.size);
      ctx.fillStyle = '#c98f1e';
      ellipse(ctx, p.x, p.y, p.size * 0.5, p.size * 0.5);
    }
  }
  ctx.globalAlpha = 1;
  for (const p of state.popups) {
    const a = Math.max(0, p.life / p.max);
    ctx.globalAlpha = a;
    text(ctx, p.text, p.x, p.y, 22, '#ffe98a', 'center');
    ctx.globalAlpha = 1;
  }
}

// --- top bar: title, season calendar, day dial, coins ---
function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(30,20,12,0.88)';
  ctx.fillRect(0, 0, VIEW.w, TOP_BAR_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, TOP_BAR_H - 3, VIEW.w, 3);
  text(ctx, '🌻 KEBUN SENJA', 18, 42, 28, PALETTE.gold);
  text(ctx, 'Twilight Garden', 302, 42, 15, '#d8c8b8', 'left', '600');

  // Season calendar: 4 seasons x 5 day dots.
  const calX = 470;
  text(ctx, 'KALENDER MUSIM', calX, 20, 11, '#c9b8a0', 'left', '600');
  SEASONS.forEach((s, si) => {
    const x = calX + si * 118;
    const active = si === state.season;
    ctx.fillStyle = active ? 'rgba(247,201,72,0.25)' : 'rgba(255,255,255,0.05)';
    rr(ctx, x - 6, 26, 108, 30, 8);
    ctx.fill();
    text(ctx, s.name, x + 4, 45, 13, active ? PALETTE.gold : '#c9b8a0', 'left', active ? '800' : '600');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const done = si < state.season || (si === state.season && d < state.day - 1);
      const here = si === state.season && d === state.day - 1;
      ctx.fillStyle = here ? PALETTE.gold : done ? '#8fd96a' : 'rgba(255,255,255,0.25)';
      ellipse(ctx, x + 62 + d * 9, 40, 3.4, 3.4);
    }
  });
  // Day / sun dial.
  const dialX = 968;
  text(ctx, `Hari ${state.day} / ${DAYS_PER_SEASON}`, dialX, 28, 14, PALETTE.cream, 'center', '800');
  text(ctx, seasonOf(state).label, dialX, 48, 13, '#d8c8b8', 'center', '600');
  // Coins.
  ctx.fillStyle = PALETTE.hudPanel;
  rr(ctx, 1060, 12, 200, 42, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1.5;
  rr(ctx, 1060, 12, 200, 42, 10);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ellipse(ctx, 1082, 33, 11, 11);
  text(ctx, '¢', 1082, 38, 15, '#7a5a10', 'center', '800');
  text(ctx, `${state.coins}`, 1102, 42, 24, PALETTE.gold, 'left', '800');
  text(ctx, 'koin', 1102 + String(state.coins).length * 14 + 8, 42, 13, '#c9b8a0', 'left', '600');
}

// --- bottom HUD: seed pouch, harvest basket, hints ---
function drawHUD(ctx, state) {
  const y0 = VIEW.h - HUD_H;
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, y0, VIEW.w, HUD_H);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, y0, VIEW.w, 3);

  // Seed pouch.
  text(ctx, '🎒 KANTONG BENIH — tekan 1-4 / klik untuk memilih', 18, y0 + 26, 13, '#c9b8a0', 'left', '700');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const x = 18 + i * 168;
    const y = y0 + 38;
    const sel = state.selected === id;
    ctx.fillStyle = sel ? 'rgba(247,201,72,0.22)' : PALETTE.hudPanel;
    rr(ctx, x, y, 156, 62, 10);
    ctx.fill();
    ctx.strokeStyle = sel ? PALETTE.gold : PALETTE.hudLine;
    ctx.lineWidth = sel ? 2.5 : 1.5;
    rr(ctx, x, y, 156, 62, 10);
    ctx.stroke();
    drawCrop(ctx, id, 4, x + 30, y + 48, 0, false);
    text(ctx, `[${crop.key}] ${crop.short}`, x + 52, y + 24, 14, PALETTE.cream, 'left', '800');
    text(ctx, `x${state.seeds[id]}  •  ${crop.price}¢`, x + 52, y + 44, 12, '#d8c8b8');
    text(ctx, crop.desc, x + 52, y + 58, 10, '#a89880', 'left', '600');
  });

  // Harvest basket.
  const bx = 700;
  text(ctx, '🧺 KERANJANG PANEN', bx, y0 + 26, 13, '#c9b8a0', 'left', '700');
  ctx.fillStyle = PALETTE.hudPanel;
  rr(ctx, bx, y0 + 38, 250, 62, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  rr(ctx, bx, y0 + 38, 250, 62, 10);
  ctx.stroke();
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const x = bx + 14 + i * 60;
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, x + 12, y0 + 62, 9, 9);
    text(ctx, `x${state.basket[id]}`, x + 26, y0 + 67, 13, PALETTE.cream, 'left', '800');
    text(ctx, crop.short, x + 4, y0 + 90, 10, '#a89880', 'left', '600');
  });

  // Controls + status line.
  const cx = 980;
  text(ctx, 'WASD/←→↑↓ jalan • Spasi siram • E panen', cx, y0 + 30, 12, '#d8c8b8', 'left', '600');
  text(ctx, 'B toko benih • N akhiri hari • M bisu', cx, y0 + 50, 12, '#d8c8b8', 'left', '600');
  text(ctx, `Total panen: ${state.totalHarvested}  •  Koin didapat: ${state.totalCoins}`, cx, y0 + 72, 12, PALETTE.gold, 'left', '700');
  text(ctx, state.lastAction, 18, y0 + 128, 14, '#ffeecf', 'left', '600');

  // Shop panel.
  if (state.shopOpen) {
    ctx.fillStyle = 'rgba(20,12,6,0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    const px = 340, py = 150, pw = 600, ph = 380;
    ctx.fillStyle = PALETTE.hudPanel;
    rr(ctx, px, py, pw, ph, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    rr(ctx, px, py, pw, ph, 16);
    ctx.stroke();
    text(ctx, '🌱 TOKO BENIH', px + pw / 2, py + 44, 26, PALETTE.gold, 'center', '800');
    text(ctx, 'Klik tanaman atau tekan 1-4 untuk membeli • B / Esc tutup', px + pw / 2, py + 70, 13, '#c9b8a0', 'center', '600');
    CROP_ORDER.forEach((id, i) => {
      const crop = CROPS[id];
      const y = py + 96 + i * 68;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      rr(ctx, px + 24, y, pw - 48, 56, 10);
      ctx.fill();
      drawCrop(ctx, id, 4, px + 64, y + 46, 0, false);
      text(ctx, crop.name, px + 100, y + 26, 16, PALETTE.cream, 'left', '800');
      text(ctx, `${crop.desc} • panen ${crop.value} koin • tumbuh ${crop.days} hari`, px + 100, y + 46, 12, '#c9b8a0');
      const afford = state.coins >= crop.price;
      ctx.fillStyle = afford ? PALETTE.gold : '#6b5a48';
      rr(ctx, px + pw - 150, y + 10, 120, 36, 8);
      ctx.fill();
      text(ctx, `[${crop.key}] ${crop.price}¢`, px + pw - 90, y + 34, 15, afford ? '#7a5a10' : '#d8c8b8', 'center', '800');
    });
    text(ctx, `Koinmu: ${state.coins}¢`, px + pw / 2, py + ph - 22, 15, PALETTE.gold, 'center', '800');
  }
}

function drawSummary(ctx, state) {
  const s = state.summary;
  if (!s) return;
  ctx.fillStyle = 'rgba(20,12,6,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const px = 390, py = 150, pw = 500, ph = 360;
  ctx.fillStyle = PALETTE.hudPanel;
  rr(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2;
  rr(ctx, px, py, pw, ph, 16);
  ctx.stroke();
  text(ctx, `🌇 RINGKASAN HARI — ${s.season} Hari ${s.day}`, px + pw / 2, py + 46, 20, PALETTE.gold, 'center', '800');
  const rows = [
    ['Dipanen hari ini', `${s.harvested} tanaman`],
    ['Koin didapat', `+${s.coins}¢`],
    ['Tanaman tumbuh', `${s.grown} bedeng`],
    ['Bedeng kehausan', `${s.thirsty} (siram besok!)`],
    ['Total panen musim ini', `${s.totalHarvested} tanaman`],
    ['Total koin didapat', `${s.totalCoins}¢`],
  ];
  rows.forEach(([k, v], i) => {
    const y = py + 92 + i * 34;
    text(ctx, k, px + 36, y, 15, '#d8c8b8', 'left', '600');
    text(ctx, v, px + pw - 36, y, 15, PALETTE.cream, 'right', '800');
  });
  text(ctx, 'Tekan N / Enter / klik untuk lanjut', px + pw / 2, py + ph - 28, 14, '#ffeecf', 'center', '700');
}

function drawFestival(ctx, state) {
  ctx.fillStyle = 'rgba(30,16,8,0.82)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const px = 340, py = 110, pw = 600, ph = 460;
  ctx.fillStyle = PALETTE.hudPanel;
  rr(ctx, px, py, pw, ph, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  rr(ctx, px, py, pw, ph, 18);
  ctx.stroke();
  text(ctx, '🎉 FESTIVAL PANEN 🎉', px + pw / 2, py + 56, 30, PALETTE.gold, 'center', '800');
  text(ctx, 'Empat musim berlalu — kebunmu mekar sampai senja terakhir.', px + pw / 2, py + 88, 14, '#d8c8b8', 'center', '600');
  const rows = [
    ['Total panen', `${state.totalHarvested} tanaman`],
    ['Total koin didapat', `${state.totalCoins}¢`],
    ['Tanaman emas langka', `${state.goldenFound}`],
    ['Skor festival', `${score(state)}`],
  ];
  rows.forEach(([k, v], i) => {
    const y = py + 140 + i * 40;
    text(ctx, k, px + 60, y, 16, '#d8c8b8', 'left', '600');
    text(ctx, v, px + pw - 60, y, 18, PALETTE.cream, 'right', '800');
  });
  const verdict = score(state) >= 600 ? 'Panen legendaris! Kebun Senja bersinar.' :
    score(state) >= 300 ? 'Panen yang subur — tetangga iri!' :
    'Panen pertama yang manis — musim depan lebih besar!';
  text(ctx, verdict, px + pw / 2, py + 330, 16, PALETTE.gold, 'center', '800');
  text(ctx, 'Terima kasih sudah berkebun di Kebun Senja. Tekan R untuk musim baru.', px + pw / 2, py + 380, 13, '#c9b8a0', 'center', '600');
  text(ctx, 'Dibuat dengan ♥ — kebun kecil, senja besar.', px + pw / 2, py + 410, 12, '#a89880', 'center', '600');
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(30,16,8,0.55)';
  ctx.fillRect(0, 0, VIEW.w, GARDEN_BOTTOM);
  text(ctx, 'KEBUN SENJA', VIEW.w / 2, 210, 64, PALETTE.gold, 'center', '800');
  text(ctx, '— Twilight Garden —', VIEW.w / 2, 252, 22, '#ffeecf', 'center', '600');
  text(ctx, 'Rawat kebun kecilmu melewati empat musim. Tanam, siram, panen,', VIEW.w / 2, 300, 17, PALETTE.cream, 'center', '600');
  text(ctx, 'dan akhiri musim Dingin dengan Festival Panen.', VIEW.w / 2, 324, 17, PALETTE.cream, 'center', '600');
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Tekan ENTER atau klik untuk mulai berkebun', VIEW.w / 2, 380, 20, '#ffe98a', 'center', '800');
  ctx.globalAlpha = 1;
  text(ctx, 'WASD jalan • 1-4 pilih benih • Spasi siram • E panen • N akhiri hari', VIEW.w / 2, 420, 14, '#d8c8b8', 'center', '600');
}

export function render(ctx, state, t) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawSky(ctx, state, t);
  drawFarmhouse(ctx);
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) drawBed(ctx, state, col, row, t);
  }
  drawFence(ctx);
  drawGardener(ctx, state, t);
  drawParticles(ctx, state);
  drawFireflies(ctx, t);
  // Soft vignette.
  const vg = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, 320, VIEW.w / 2, VIEW.h / 2, 820);
  vg.addColorStop(0, 'rgba(20,10,4,0)');
  vg.addColorStop(1, 'rgba(20,10,4,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawTopBar(ctx, state);
  drawHUD(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, t);
  else if (state.screen === 'summary') drawSummary(ctx, state);
  else if (state.screen === 'festival') drawFestival(ctx, state);
}
