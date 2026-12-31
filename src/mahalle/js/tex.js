// Tarayıcıda çizilen dokular: dışarıdan görsel yüklemeden çalışır.
import * as THREE from 'three';

function rnd(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function done(c, rep = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep, rep);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function grass() {
  const [c, g] = canvas(512, 512), r = rnd(7);
  g.fillStyle = '#6fae45'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const x = r() * 512, y = r() * 512, s = 8 + r() * 40;
    g.fillStyle = `hsla(${88 + r() * 25},${45 + r() * 20}%,${34 + r() * 16}%,.18)`;
    g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
  }
  for (let i = 0; i < 9000; i++) {
    const x = r() * 512, y = r() * 512;
    g.strokeStyle = `hsla(${80 + r() * 30},55%,${30 + r() * 35}%,.55)`;
    g.lineWidth = 1 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y - 3 - r() * 6); g.stroke();
  }
  return done(c, 6);
}

export function cobble() {
  const [c, g] = canvas(512, 512), r = rnd(11);
  g.fillStyle = '#7d756c'; g.fillRect(0, 0, 512, 512);
  const n = 9;
  for (let row = 0; row < n; row++) {
    const off = (row % 2) * 28;
    for (let col = -1; col < n; col++) {
      const x = col * 57 + off + 4, y = row * 57 + 4, w = 49 + r() * 4, h = 49 + r() * 4;
      const l = 52 + r() * 16;
      const grd = g.createLinearGradient(x, y, x + w, y + h);
      grd.addColorStop(0, `hsl(${28 + r() * 14},${10 + r() * 10}%,${l + 8}%)`);
      grd.addColorStop(1, `hsl(${28 + r() * 14},${8 + r() * 8}%,${l - 10}%)`);
      g.fillStyle = grd;
      g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
      for (let k = 0; k < 30; k++) {
        g.fillStyle = `rgba(0,0,0,${r() * .08})`;
        g.fillRect(x + r() * w, y + r() * h, 2, 2);
      }
    }
  }
  return done(c, 3);
}

export function wood(base = '#a8743f', planks = 4) {
  const [c, g] = canvas(512, 512), r = rnd(5);
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  const ph = 512 / planks;
  for (let p = 0; p < planks; p++) {
    g.fillStyle = `rgba(${r() > .5 ? '255,230,200' : '60,30,10'},${.04 + r() * .08})`;
    g.fillRect(0, p * ph, 512, ph);
    for (let i = 0; i < 26; i++) {
      const y = p * ph + r() * ph;
      g.strokeStyle = `rgba(70,35,10,${.08 + r() * .14})`;
      g.lineWidth = .6 + r() * 1.6;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * .02 + i) * 2.5 + (r() - .5) * 2);
      g.stroke();
    }
    g.fillStyle = 'rgba(40,20,5,.45)'; g.fillRect(0, p * ph, 512, 2.5);
  }
  return done(c, 1);
}

export function dirt() {
  const [c, g] = canvas(512, 256), r = rnd(3);
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#7a5434'); grd.addColorStop(.25, '#8d6240'); grd.addColorStop(1, '#5a3c26');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${r() > .5 ? '30,15,5' : '210,170,120'},${r() * .25})`;
    const s = 1 + r() * 5;
    g.beginPath(); g.arc(r() * 512, r() * 256, s, 0, 7); g.fill();
  }
  const t = done(c, 1); t.repeat.set(8, 1); return t;
}

export function stripes(a = '#e2412b', b = '#fff6ea', n = 10) {
  const [c, g] = canvas(512, 64);
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 512 / n, 0, 512 / n + 1, 64); }
  g.fillStyle = 'rgba(0,0,0,.06)';
  for (let y = 0; y < 64; y += 3) g.fillRect(0, y, 512, 1);
  return done(c, 1);
}

export function cork() {
  const [c, g] = canvas(512, 512), r = rnd(21);
  g.fillStyle = '#c4935c'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    g.fillStyle = `rgba(${r() > .5 ? '90,50,20' : '240,200,150'},${r() * .3})`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
  }
  return done(c, 1);
}

export function noiseBump(seed = 1, scale = 1) {
  const [c, g] = canvas(256, 256), r = rnd(seed);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const v = Math.floor(100 + r() * 60);
    g.fillStyle = `rgba(${v},${v},${v},.5)`;
    g.beginPath(); g.arc(r() * 256, r() * 256, (1 + r() * 4) * scale, 0, 7); g.fill();
  }
  return done(c, 1, false);
}

export function label(text, opt = {}) {
  const w = opt.w || 512, h = opt.h || 256;
  const [c, g] = canvas(w, h);
  g.fillStyle = opt.bg || '#fffdf6';
  g.beginPath(); g.roundRect(0, 0, w, h, opt.r ?? 26); g.fill();
  if (opt.border) { g.strokeStyle = opt.border; g.lineWidth = 10; g.stroke(); }
  g.fillStyle = opt.color || '#1d2a33';
  let size = opt.size || 110;
  g.font = `900 ${size}px Onest, system-ui, sans-serif`;
  while (g.measureText(text).width > w * .86 && size > 20) { size -= 4; g.font = `900 ${size}px Onest, system-ui, sans-serif`; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + size * .05);
  if (opt.sub) {
    g.font = `800 ${Math.round(size * .42)}px Onest, sans-serif`;
    g.fillStyle = opt.subColor || '#5b6b75';
    g.fillText(opt.sub, w / 2, h * .8);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function brick() {
  const [c, g] = canvas(512, 512), r = rnd(31);
  g.fillStyle = '#d9cdb8'; g.fillRect(0, 0, 512, 512);
  const bw = 64, bh = 28;
  for (let y = 0; y < 512; y += bh + 4) {
    const off = (y / (bh + 4)) % 2 ? bw / 2 : 0;
    for (let x = -bw; x < 512; x += bw + 4) {
      const l = 40 + r() * 14;
      g.fillStyle = `hsl(${12 + r() * 10},${45 + r() * 15}%,${l}%)`;
      g.beginPath(); g.roundRect(x + off, y, bw, bh, 4); g.fill();
      for (let k = 0; k < 20; k++) { g.fillStyle = `rgba(0,0,0,${r() * .1})`; g.fillRect(x + off + r() * bw, y + r() * bh, 2, 2); }
    }
  }
  return done(c, 1);
}
export function tiles() {
  const [c, g] = canvas(512, 512), r = rnd(41);
  g.fillStyle = '#8f3a22'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    const off = (y / 32) % 2 ? 24 : 0;
    for (let x = -48; x < 512; x += 48) {
      const grd = g.createLinearGradient(0, y, 0, y + 32);
      const h = 10 + r() * 10, l = 38 + r() * 10;
      grd.addColorStop(0, `hsl(${h},60%,${l + 10}%)`); grd.addColorStop(1, `hsl(${h},60%,${l - 8}%)`);
      g.fillStyle = grd; g.beginPath(); g.ellipse(x + off + 24, y + 16, 23, 18, 0, 0, Math.PI); g.fill();
      g.fillRect(x + off + 1, y, 46, 16);
    }
  }
  return done(c, 1);
}
