// Procedural WebAudio: gentle vale music loop and soft sound effects. No audio files.
let ctx = null, master = null, musicOn = true, nextNoteAt = 0, step = 0;
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const MELODY = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 7, 5, 4, 2, 1];

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slide = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + dur + 0.05);
}
export function sfx(name) {
  if (!ctx) return;
  if (name === 'coin') { tone(987.77, 0.12, 'triangle', 0.1); tone(1318.5, 0.18, 'triangle', 0.09, 0.07); }
  else if (name === 'apple') tone(523.25, 0.16, 'sine', 0.12, 0, 180);
  else if (name === 'talk') tone(659.25, 0.1, 'triangle', 0.07);
  else if (name === 'mount') { tone(392, 0.14, 'triangle', 0.1); tone(587.33, 0.2, 'triangle', 0.1, 0.1); }
  else if (name === 'sting') tone(220, 0.22, 'sawtooth', 0.05, 0, -90);
  else if (name === 'deliver') [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, i * 0.11));
  else if (name === 'win') [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, i * 0.14));
  else if (name === 'lose') [392, 329.63, 261.63, 196].forEach((f, i) => tone(f, 0.45, 'sine', 0.11, i * 0.18));
}
export function toggleMusic() { musicOn = !musicOn; return musicOn; }
export function musicEnabled() { return musicOn; }
export function updateMusic(nowMs) {
  if (!ctx || !musicOn || nowMs < nextNoteAt) return;
  nextNoteAt = nowMs + 460;
  const idx = MELODY[step % MELODY.length];
  tone(SCALE[idx], 0.55, 'triangle', 0.045);
  if (step % 4 === 0) tone(SCALE[idx] / 2, 1.1, 'sine', 0.05);
  step++;
}
