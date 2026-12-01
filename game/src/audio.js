// KEBUN SENJA: synthesized sound only — no audio files.
// Every effect is built from oscillators and filtered noise at run time.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch { /* audio is best-effort */ }
}

function noiseBurst(dur, vol, freq, when = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  } catch { /* audio is best-effort */ }
}

export const sfx = {
  plant() { tone(180, 0.16, 'sine', 0.25, 0, 90); noiseBurst(0.08, 0.12, 900); },
  water() {
    tone(520, 0.3, 'sine', 0.1, 0, 260);
    tone(660, 0.3, 'sine', 0.08, 0.06, 330);
    noiseBurst(0.35, 0.1, 2400);
  },
  harvest(combo = 1) {
    const base = 523 * Math.pow(1.059, Math.min(combo, 8));
    tone(base, 0.18, 'triangle', 0.22);
    tone(base * 1.25, 0.18, 'triangle', 0.2, 0.07);
    tone(base * 1.5, 0.3, 'triangle', 0.22, 0.14);
  },
  golden() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.2, i * 0.08));
  },
  coin() { tone(988, 0.12, 'square', 0.08, 0, 1320); },
  buy() { tone(440, 0.12, 'triangle', 0.18); tone(660, 0.16, 'triangle', 0.18, 0.08); },
  error() { tone(160, 0.18, 'sawtooth', 0.1, 0, 110); },
  step() { noiseBurst(0.05, 0.05, 500); },
  dayEnd() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.16, i * 0.12)); },
  season() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.18, i * 0.14)); tone(262, 0.9, 'sine', 0.12, 0.1); },
  festival() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, 'triangle', 0.2, i * 0.13)); },
};
