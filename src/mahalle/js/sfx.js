// Kısa ses efektleri tarayıcıda üretilir. Müzik yok.
let ctx = null, on = true;
export function setSound(v) { on = v; }
export function soundOn() { return on; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(f, t0, dur, type = 'sine', vol = .2, f2 = null) {
  const a = ac(); if (!a || !on) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + t0;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .05);
}
function noise(t0, dur, vol = .2, freq = 800) {
  const a = ac(); if (!a || !on) return;
  const len = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len) ** 2;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.buffer = b; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + t0);
}
export const sfx = {
  unlock: () => ac(),
  tick: () => tone(720, 0, .07, 'sine', .035),
  whoosh: () => noise(0, .6, .045, 520),
  beep: () => { tone(880, 0, .09, 'sine', .12); tone(1320, .09, .12, 'sine', .12); },
  thud: () => tone(170, 0, .2, 'sine', .22, 90),
  clink: () => { tone(2100, 0, .5, 'sine', .08); tone(3300, 0, .3, 'sine', .05); tone(5200, 0, .15, 'sine', .03); },
  pop: () => tone(520, 0, .12, 'sine', .1, 900),
  grab: () => { tone(600, 0, .08, 'sine', .08); tone(900, .07, .1, 'sine', .08); },
  wrong: () => { tone(300, 0, .2, 'triangle', .15, 220); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .35, 'triangle', .16)),
  build: () => tone(330, 0, .14, 'triangle', .07, 440),
};
