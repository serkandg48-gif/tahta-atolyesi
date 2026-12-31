// Sınıf Mahallesi prototipi: sahne, akışlar ve arayüz.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildWorld, M } from './world.js';
import { buildScale, weightMesh, jarMesh, SLOTS } from './scale.js';
import { buildRobot } from './robot.js';
import { cake, plate, cakeBox, simit, tray, bag, knife } from './bakery.js';
import * as T from './tex.js';
import { sfx, setSound, soundOn } from './sfx.js';

{
const $ = (id) => document.getElementById(id);
const KEY = 'sinifMahallesi.v1';
const SAMPLE = ['Elif', 'Yusuf', 'Zeynep', 'Mert', 'Defne', 'Ali', 'Asya', 'Emir', 'Ecrin', 'Kerem', 'Nehir', 'Ömer', 'Duru', 'Can', 'Lina', 'Aras', 'Mira', 'Kuzey', 'Ada', 'Eymen'];

// ---------- durum ----------
let S = { names: SAMPLE.slice(), used: [], pazar: false, solved: 0, grade: 3 };
function load(d) {
  try { const raw = localStorage.getItem(KEY); if (raw) Object.assign(S, JSON.parse(raw)); } catch (e) {}
  if (d && d.names) Object.assign(S, d);
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

// ---------- sahne ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
{
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#5fb4e0'); grd.addColorStop(.55, '#a9dcef'); grd.addColorStop(1, '#f6e6c8');
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
scene.fog = new THREE.Fog(0xcfe6ee, 38, 75);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .55;
const hemi = new THREE.HemisphereLight(0xdff3ff, 0x6f8a4a, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 2.6);
sun.position.set(-9, 16, 9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 45 });
scene.add(sun);
const fill = new THREE.DirectionalLight(0xbfe1ff, .5); fill.position.set(10, 6, -6); scene.add(fill);

const camera = new THREE.PerspectiveCamera(38, 1, .05, 200);
const W = buildWorld(scene);
const scale = buildScale(W.stall);
const robot = buildRobot(scene);
scene.updateMatrixWorld(true);

// ---------- yardımcılar ----------
const tweens = [];
const ease = { io: k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, out: k => 1 - (1 - k) ** 3, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2, lin: k => k };
function tween(dur, fn, e = ease.io) { return new Promise(res => tweens.push({ t: 0, dur, fn, e, res })); }
const wait = (s) => tween(s, () => {}, ease.lin);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const loc = (obj, x, y, z) => V(x, y, z).applyMatrix4(obj.matrixWorld);

const cam = { pos: V(0, 11, 19), tgt: V(0, 1, -.5), sway: 1 };
function homeView() {
  const a = innerWidth / innerHeight, k = Math.max(1, 1.45 / a);
  return { pos: V(0, 14 * k, 23.5 * k), tgt: V(0, .2, -1.3) };
}
async function camTo(pos, tgt, dur = 1.4, sway = 0) {
  const p0 = cam.pos.clone(), t0 = cam.tgt.clone(); cam.sway = 0;
  await tween(dur, k => { cam.pos.lerpVectors(p0, pos, k); cam.tgt.lerpVectors(t0, tgt, k); });
  cam.sway = sway;
}
async function fly(to, dur = 1.2, arc = .8, faceAt = null) {
  const from = robot.root.position.clone();
  robot.face(V(to.x, from.y, to.z).add(V(0, 0, 0)));
  if (from.distanceTo(to) > .2) sfx.whoosh();
  await tween(dur, k => { robot.root.position.lerpVectors(from, to, k); robot.root.position.y += Math.sin(k * Math.PI) * arc; });
  if (faceAt) robot.face(faceAt);
}
function toast(msg, ms = 4200) {
  let el = $('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'ui'; el.style.cssText = 'left:50%;top:90px;transform:translateX(-50%);background:#1d2a33;color:#fff;padding:12px 18px;border-radius:14px;font-weight:800;max-width:min(92vw,560px);text-align:center;z-index:9;box-shadow:0 12px 30px rgba(0,0,0,.25)'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.remove('hide');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hide'), ms);
}
let busy = false;

// ---------- konfeti ----------
const fx = $('fx'), fg = fx.getContext('2d'); let parts = [];
function confetti(n = 160, x = .5, y = .45) {
  const cols = ['#e8492f', '#0f8b8d', '#f2b632', '#5fb4e0', '#7bc043', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 6 + Math.random() * 10;
    parts.push({ x: x * fx.width, y: y * fx.height, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 8, r: Math.random() * 6, s: 6 + Math.random() * 8, c: cols[i % cols.length], life: 1 });
  }
}
function drawFx(dt) {
  fg.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter(p => p.life > 0 && p.y < fx.height + 40);
  for (const p of parts) {
    p.vy += 22 * dt; p.vx *= .99; p.x += p.vx * dt * 40; p.y += p.vy * dt * 40; p.r += dt * 6; p.life -= dt * .35;
    fg.save(); fg.translate(p.x, p.y); fg.rotate(p.r); fg.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    fg.fillStyle = p.c; fg.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); fg.restore();
  }
}

// ---------- isim kartları ----------
let cards = [];
function buildCards() {
  cards.forEach(c => { c.parent && c.parent.remove(c); c.traverse(m => { if (m.material && m.material.map) m.material.map.dispose(); }); });
  cards = [];
  const n = Math.min(S.names.length, 30);
  const cols = n <= 12 ? 4 : n <= 20 ? 5 : 6, rows = Math.ceil(n / cols) || 1;
  const cw = Math.min(.62, 2.9 / cols - .06), ch = Math.min(cw * .5, 1.9 / rows - .05);
  const pinM = new THREE.MeshStandardMaterial({ color: 0xd8342a, roughness: .3, metalness: .2 });
  for (let i = 0; i < n; i++) {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ map: T.label(S.names[i], { w: 512, h: 256, size: 120, bg: '#fffdf6' }), roughness: .75, emissive: 0x18c6cc, emissiveIntensity: 0 });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(cw, ch), m); plane.castShadow = true; g.add(plane);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(.025, 12, 10), pinM); pin.position.set(0, ch / 2 - .04, .02); g.add(pin);
    const col = i % cols, row = Math.floor(i / cols);
    const x = (col - (cols - 1) / 2) * (cw + .06), y = ((rows - 1) / 2 - row) * (ch + .05);
    g.position.set(x, y, .01); g.rotation.z = (Math.sin(i * 12.9) * .05);
    g.userData = { name: S.names[i], slot: g.position.clone(), rotz: g.rotation.z, mat: m };
    W.cardsGroup.add(g); cards.push(g);
    setUsed(g, S.used.includes(S.names[i]));
  }
}
function setUsed(card, u) { card.userData.mat.color.set(u ? 0x9fb0b5 : 0xffffff); card.userData.used = u; }

// ---------- öğrenci seçme ----------
async function pickStudent() {
  if (busy || !cards.length) return;
  busy = true; sfx.unlock(); setMain(false);
  let pool = cards.filter(c => !c.userData.used);
  if (!pool.length) { S.used = []; cards.forEach(c => setUsed(c, false)); pool = cards.slice(); toast('Herkes bir kez seçildi. Liste yeniden başladı.'); }
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  const B = W.board;
  const front = loc(B, 2.15, 1.55, 1.0), lookBoard = loc(B, 0, 1.95, 0);
  camTo(loc(B, 1.1, 2.3, 5.9), loc(B, .7, 1.75, 0), 1.6);
  robot.setMood('normal');
  await fly(front, 1.5, 1.2, lookBoard);
  robot.setMood('think'); robot.tilt(.15);
  // tarama: kart kart gezip yavaşlar
  const seq = []; const steps = 16 + Math.floor(Math.random() * 5);
  for (let i = 0; i < steps - 1; i++) seq.push(pool.length > 1 ? pool[Math.floor(Math.random() * pool.length)] : chosen);
  seq.push(chosen);
  let prev = null;
  for (let i = 0; i < seq.length; i++) {
    const c = seq[i];
    if (prev && prev !== c) { prev.userData.mat.emissiveIntensity = 0; prev.position.z = .01; prev.scale.setScalar(1); }
    c.userData.mat.emissiveIntensity = .3; c.position.z = .06; c.scale.setScalar(1.12);
    const cw = new THREE.Vector3(); c.getWorldPosition(cw);
    robot.beamOn(cw); robot.face(cw.clone().lerp(cam.pos, .3)); sfx.tick();
    const tgt = loc(B, 2.1 + c.userData.slot.x * .12, 1.55 + c.userData.slot.y * .25, 1.0);
    const p0 = robot.root.position.clone(), dt = .06 + (i / seq.length) ** 3 * .42;
    await tween(dt, k => robot.root.position.lerpVectors(p0, tgt, k));
    prev = c;
  }
  sfx.beep(); robot.tilt(0);
  for (let k = 0; k < 3; k++) { chosen.userData.mat.emissiveIntensity = k % 2 ? .45 : .1; await wait(.12); }
  robot.beamOn(null);
  // kartı al
  const cw = new THREE.Vector3(); chosen.getWorldPosition(cw);
  const near = loc(B, chosen.userData.slot.x + .5, 1.95 + chosen.userData.slot.y - 1.05, .6);
  await fly(near, .5, .05, cw);
  robot.arm(1, .55); await wait(.25); sfx.grab();
  chosen.userData.mat.emissiveIntensity = 0;
  robot.root.attach(chosen);
  const p0 = chosen.position.clone(), q0 = chosen.quaternion.clone(), s0 = chosen.scale.clone();
  const qt = new THREE.Quaternion();
  await tween(.6, k => { chosen.position.lerpVectors(p0, V(0, 1.42, .34), k); chosen.quaternion.slerpQuaternions(q0, qt, k); chosen.scale.lerpVectors(s0, V(1.5, 1.5, 1.5), k); }, ease.back);
  robot.arm(1, .8);
  // kameraya gel
  const dir = cam.tgt.clone().sub(cam.pos).normalize();
  const spot = cam.pos.clone().addScaledVector(dir, 3.3); spot.y -= 1.35;
  robot.setMood('happy');
  await fly(spot, 1.1, .5, cam.pos);
  sfx.win(); confetti(200, .5, .55);
  $('rvName').textContent = chosen.userData.name;
  $('rvText').textContent = S.pazar ? 'tahtaya gelir misin? Bugün senin günün.' : 'tahtaya gelir misin? Pazarı birlikte kuralım.';
  $('reveal').classList.remove('hide');
  await wait(3.6);
  $('reveal').classList.add('hide');
  // kartı panoya geri as
  robot.setMood('normal');
  await fly(near, 1.1, .6, cw);
  W.cardsGroup.attach(chosen);
  const p1 = chosen.position.clone(), q1 = chosen.quaternion.clone(), s1 = chosen.scale.clone();
  const qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, chosen.userData.rotz));
  await tween(.5, k => { chosen.position.lerpVectors(p1, chosen.userData.slot, k); chosen.quaternion.slerpQuaternions(q1, qs, k); chosen.scale.lerpVectors(s1, V(1, 1, 1), k); });
  setUsed(chosen, true); S.used.push(chosen.userData.name); save();
  robot.arm(1, 0);
  lastPicked = chosen.userData.name;
  const h = homeView(); camTo(h.pos, h.tgt, 1.5, 1);
  await fly(IDLE, 1.3, .8, h.pos);
  busy = false; setMain(true);

}
let lastPicked = null;
const IDLE = V(1.6, 1.25, 4.6);

// ---------- pazar oyunu ----------
const G = { mode: 'pazar', built: [], on: false, items: [], weights: [], t0: 0, elapsed: 0, done: false, settleT: 0, flying: 0, r: null, tries: 0, moves: 0, over: 0, log: [] };
const crateItems = W.tCrate.userData.items;
crateItems.forEach((it) => {
  it.userData = { kind: 'tom', where: 'crate', home: it.position.clone(), homeRot: it.rotation.y, slot: -1 };
  const proxy = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  proxy.userData.owner = it; it.add(proxy); G.items.push(it);
});
function leftCount() { return G.items.filter(i => i.userData.where === 'pan').length; }
function stallViews() { return { pos: loc(W.stall, .15, 2.25, 2.75), tgt: loc(W.stall, .05, 1.42, -.05) }; }
const wideView = () => ({ pos: loc(W.stall, .3, 5.4, 9.4), tgt: loc(W.stall, 0, 1.2, -.6) });

// Sipariş üretici: her turda yeni bir müşteri, sınıf düzeyine göre
const NAMES = ['Fatma Teyze', 'Ahmet Amca', 'Ayşe Abla', 'Hasan Amca', 'Zehra Teyze', 'Murat Abi', 'Gül Hanım', 'Kemal Dede', 'Nur Abla', 'İsmail Amca'];
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const WSET = [1000, 500, 200, 100, 50];
function decompose(T) { const r = []; for (const w of WSET) while (T >= w) { r.push(w); T -= w; } return r; }
const kgg = (g) => { const k = Math.floor(g / 1000), r = g % 1000; return k && r ? `${k} kg ${r} g` : k ? `${k} kg` : `${r} g`; };
const sayMass = (T) => T < 1000 ? `${T} gram` : T % 1000 === 0 ? `${T / 1000} kilo` : `${Math.floor(T / 1000)} kilo ${T % 1000} gram`;
const wLabel = (w) => w >= 1000 ? `${w / 1000} kg` : `${w} g`;
function countChoices(ans) { const c = new Set([ans]); while (c.size < 3) { const v = ans + pick([-2, -1, 1, 2]); if (v > 0) c.add(v); } return shuffle([...c]); }
function gramChoices(ans, extra = []) {
  const c = new Set([ans]);
  for (const v of shuffle([...extra, ans + 50, ans - 50, ans + 100, ans - 100, ans * 2, ans / 2, ans * 10].filter(v => v > 0 && v !== ans && v % 25 === 0))) { if (c.size < 3) c.add(v); }
  return shuffle([...c]);
}
function makeRound(grade) {
  const who = pick(NAMES);
  if (grade === 1) {
    const n = rnd(2, 6), u = 250;
    return { who, u, need: n, T: n * u, jar: true, say: 'Bu bal kavanozu kaç domates ağırlığında? Tartıp bakar mısın?', intro: 'Sağ kefede bir bal kavanozu var. Domates koyarak dengeler misin?',
      done: `Terazi dengede! Kavanoz ${n} domatesle aynı ağırlıkta.`,
      q: { text: 'Bal kavanozu kaç domates ağırlığında?', ans: n, choices: countChoices(n), f: v => `${v} domates`, hint: 'Sol kefedeki domatesleri bir sayar mısın?', ok: `Doğru! Kavanoz ${n} domates ağırlığında.` } };
  }
  if (grade === 2) {
    const u = pick([250, 500]), T = u === 250 ? pick([1000, 2000]) : pick([1000, 2000, 3000]), n = T / u, kg = T / 1000;
    const qs = [
      { text: `${kg} kilogram kaç domates etti?`, ans: n, choices: countChoices(n), f: v => `${v} domates`, hint: 'Sol kefedeki domatesleri sayar mısın?', ok: `Doğru! ${kg} kilogram ${n} domates etti.` },
      { text: '1 kilogram kaç domates eder?', ans: 1000 / u, choices: countChoices(1000 / u), f: v => `${v} domates`, hint: `${kg} kilogramı ${n} domates dengeledi. Her kilograma kaç domates düşer?`, ok: `Doğru! 1 kilogram ${1000 / u} domates eder.` },
    ];
    return { who, u, need: n, T, weights: Array(kg).fill(1000), say: `Bana ${kg} kilo domates tartar mısın?`, intro: `Sağ kefede ${kg} kilogram var. Domates koyarak dengeler misin?`, done: `Terazi dengede! ${n} domates ${kg} kilogram geldi.`, q: kg === 1 ? qs[pick([0, 1])] : pick(qs) };
  }
  const g4 = grade >= 4;
  let u, n, T, ws;
  for (let k = 0; k < 200; k++) {
    u = pick(g4 ? [150, 200, 250, 300, 350, 400] : [125, 200, 250, 500]); n = rnd(g4 ? 3 : 2, 8); T = u * n; ws = decompose(T);
    if (T <= (g4 ? 3000 : 2000) && T % 50 === 0 && ws.length <= 5 && T >= 400) break;
  }
  const base = { who, u, need: n, T, weights: ws, say: `Bana ${sayMass(T)} domates tartar mısın?`, intro: `Sağ kefedeki ağırlıklar ${sayMass(T)} ediyor. Domates koyarak dengeler misin?`, done: `Terazi dengede! ${n} domates ${kgg(T)} geldi.` };
  const types = [
    { text: `${n} domates ${kgg(T)} geldi. Domateslerin hepsi aynı ağırlıkta. Bir domates kaç gram?`, ans: u, choices: gramChoices(u, [Math.round(T / (n + 1) / 25) * 25]), f: v => `${v} g`, hint: `${T} gramı ${n} domates eşit paylaşıyor. Gruplayarak düşünür müsün?`, ok: `Doğru! ${T} gram ÷ ${n} = ${u} gram.` },
  ];
  if (!g4) {
    types.push({ text: 'Sağ kefedeki ağırlıkların toplamı kaç gram?', ans: T, choices: gramChoices(T, [T - 500, T + 500]), f: v => `${v} g`, hint: 'Ağırlıkları tek tek toplar mısın? 1 kg, 1000 gram eder.', ok: `Doğru! ${ws.map(wLabel).join(' + ')} = ${T} gram.` });
    if (T > 1000 && T % 1000) types.push({ text: 'Sol kefedeki domatesler kaç kilogram kaç gram?', ans: T, choices: shuffle([T, Math.floor(T / 1000) * 1000 + (T % 1000) / 10, T + 1000]), f: kgg, hint: '1000 gram 1 kilogram eder. Gerisi gram olarak kalır.', ok: `Doğru! ${T} gram, ${kgg(T)} eder.` });
  } else {
    const R = Math.ceil(T / 1000) * 1000;
    if (R > T) types.push({ text: `${base.who} aslında ${R / 1000} kilogram istiyormuş. Kaç gram daha domates gerekir?`, ans: R - T, choices: gramChoices(R - T), f: v => `${v} g`, hint: `${R / 1000} kilogram ${R} gram eder. Terazide ${T} gram var.`, ok: `Doğru! ${R} - ${T} = ${R - T} gram.` });
    if (T % 2 === 0 && (T / 2) % 25 === 0) types.push({ text: 'Bu domatesler iki komşuya eşit paylaştırılırsa her biri kaç gram alır?', ans: T / 2, choices: gramChoices(T / 2, [T]), f: v => `${v} g`, hint: `Önce toplamın ${T} gram olduğunu düşün, sonra ikiye bölebilirsin.`, ok: `Doğru! ${T} ÷ 2 = ${T / 2} gram.` });
  }
  const q = pick([types[0], ...types]), r = { ...base, q };
  if (q.text.startsWith('Sağ kefedeki ağırlıkların')) { r.say = 'Sağ kefedeki ağırlıklar kadar domates tartar mısın?'; r.intro = 'Domates koyarak sağ kefeyle dengeler misin?'; r.done = 'Terazi dengede!'; }
  if (q.text.startsWith('Sol kefedeki domatesler kaç kilogram')) { r.say = `Bana ${T} gram domates tartar mısın?`; r.intro = `Sağ kefede ${T} gram var. Domates koyarak dengeler misin?`; r.done = `Terazi dengede! ${n} domates ${T} gram geldi.`; }
  return r;
}

// Gerçekçi 2B arka planlar (yalnız tezgâh görünümünde)
const bdTex = {};
let bd = null;
['pazar', 'firin'].forEach(n => fetch(`img/${n}.jpg`).then(r => r.blob()).then(b => new THREE.TextureLoader().load(URL.createObjectURL(b), t => { t.colorSpace = THREE.SRGBColorSpace; bdTex[n] = t; })).catch(() => {}));
async function backdrop(show, dur = .7) {
  const tex = bdTex[G.mode]; if (!tex && show) return; if (!bd && !show) return;
  if (!bd) {
    bd = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: false, fog: false, depthWrite: false }));
    bd.renderOrder = -1; scene.add(bd);
  }
  if (show) {
    bd.material.map = tex; bd.material.needsUpdate = true;
    const gap = G.mode === 'firin' ? 1.3 : 2.1;
    const v = BLD[G.mode].view(), dir = v.tgt.clone().sub(v.pos).normalize(), d = v.pos.distanceTo(v.tgt) + gap;
    bd.position.copy(v.tgt).addScaledVector(dir, gap);
    bd.lookAt(v.pos);
    const ia = 1600 / 905, ca = innerWidth / innerHeight;
    let h = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.14, w = h * ia;
    if (ca > ia) { w = h * ca; h = w / ia; }
    bd.scale.set(w, h, 1); bd.visible = true;
  }
  const o0 = bd.material.opacity, o1 = show ? 1 : 0;
  await tween(dur, k => { bd.material.opacity = o0 + (o1 - o0) * k; });
  if (!show) bd.visible = false;
}

// ---------- yapılar ve büyüme adımları ----------
const STEPS = [
  { n: 1, name: 'tente', idx: [0, 1, 2, 3, 4, 5] },
  { n: 2, name: 'PAZAR tabelası', idx: [6] },
  { n: 3, name: 'portakal kasası', idx: [7] },
  { n: 4, name: 'domates ve patlıcan kasaları', idx: [8, 9] },
  { n: 5, name: 'renkli ışıklar', idx: [10], lights: true },
  { n: 7, name: 'ikinci tezgâh', extra: 0 },
  { n: 10, name: 'üçüncü tezgâh', extra: 1 },
];
const STEPS_F = [
  { n: 1, name: 'duvarlar', idx: [0], walls: true },
  { n: 2, name: 'kiremitli çatı', idx: [1] },
  { n: 3, name: 'FIRIN tabelası', idx: [2] },
  { n: 4, name: 'tüten baca', idx: [3] },
  { n: 5, name: 'ekmek vitrini', idx: [4] },
  { n: 7, name: 'yeşil tente', idx: [5] },
  { n: 10, name: 'simit arabası', idx: [6] },
];
const firinView = () => ({ pos: loc(W.counter, 0, 2.05, 2.25), tgt: loc(W.counter, 0, 1.2, -.05) });
const BLD = {
  pazar: { key: 'solved', title: 'Pazar', steps: STEPS, parts: st => st.extra != null ? W.extra[st.extra].userData.parts : st.idx.map(i => W.parts[i]),
    view: stallViews, wide: wideView, robot: () => loc(W.stall, 2.35, 1.0, -1.15), unit: 'doğru tartı' },
  firin: { key: 'firin', title: 'Fırın', steps: STEPS_F, parts: st => st.idx.map(i => W.firinParts[i]),
    view: firinView, wide: () => ({ pos: loc(W.counter, .6, 4.4, 6.6), tgt: loc(W.counter, 0, 1.3, -2.6) }), robot: () => loc(W.counter, 2.0, 1.1, -1.0), unit: 'doğru sipariş' },
};
async function showStep(mode, st, animate) {
  if (mode === 'pazar') W.stake.visible = false;
  if (st.walls) W.plots.firin.userData.fence.visible = false;
  for (const p of BLD[mode].parts(st)) {
    p.visible = true;
    if (!animate) { p.scale.copy(p.userData.base); continue; }
    sfx.build(); tween(.55, k => p.scale.copy(p.userData.base).multiplyScalar(Math.max(.0001, k)), ease.back); puff(p);
    await wait(.16);
  }
  if (st.lights) for (const b of W.lights) { b.material.emissiveIntensity = 2.2; if (animate) await wait(.05); }
}
function applyProgress() {
  for (const mode of ['pazar', 'firin']) BLD[mode].steps.forEach(st => { if ((S[BLD[mode].key] || 0) >= st.n) showStep(mode, st, false); });
  if (S.firin) W.plots.firin.userData.sign.userData.setText('Fırın', 'açıldı', '#ffe7a8');
}
function hideProgress() {
  for (const mode of ['pazar', 'firin']) BLD[mode].steps.forEach(st => BLD[mode].parts(st).forEach(p => { p.visible = false; p.scale.setScalar(.0001); }));
  W.lights.forEach(b => b.material.emissiveIntensity = 0);
  W.stake.visible = true; W.plots.firin.userData.fence.visible = true; W.plots.firin.userData.sign.userData.setText('Fırın', 'yakında');
}
function puff(obj, color = 0xf3ead8, n = 4) {
  const p = new THREE.Vector3(); obj.getWorldPosition ? obj.getWorldPosition(p) : p.copy(obj);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshStandardMaterial({ color, transparent: true, opacity: .8, roughness: 1 }));
    m.position.set(p.x + (Math.random() - .5) * .6, Math.max(.1, p.y - .3), p.z + (Math.random() - .5) * .6);
    scene.add(m);
    const v = V((Math.random() - .5) * .8, .5 + Math.random() * .4, (Math.random() - .5) * .8), p0 = m.position.clone();
    tween(.9, k => { m.position.copy(p0).addScaledVector(v, k); m.scale.setScalar(1 + k * 2); m.material.opacity = .8 * (1 - k); }, ease.out)
      .then(() => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); });
  }
}
function nextInfo(mode) {
  const b = BLD[mode], s = S[b.key] || 0, nx = b.steps.find(st => st.n > s);
  return nx ? `${nx.name} için ${nx.n - s} ${b.unit} daha gerekiyor` : 'tamamlandı';
}

// ---------- sıradaki öğrenci ----------
function nextStudent(announce = true) {
  let pool = cards.filter(c => !c.userData.used);
  if (!pool.length) { if (!cards.length) return null; S.used = []; cards.forEach(c => setUsed(c, false)); pool = cards.slice(); }
  const c = pool[Math.floor(Math.random() * pool.length)];
  setUsed(c, true); S.used.push(c.userData.name); save();
  lastPicked = c.userData.name;
  if (announce) { toast(`Pıtır seçti: ${lastPicked}, tahtaya gelir misin?`, 3200); robot.setMood('happy'); sfx.beep(); }
  return lastPicked;
}

// ---------- ortak oyun akışı ----------
async function startGame(mode = 'pazar') {
  if (busy) return;
  busy = true; sfx.unlock(); setMain(false);
  G.mode = mode;
  resetItems(); W.stake.visible = false; W.plots.firin.userData.sign.visible = mode !== 'firin';
  Object.assign(G, { moves: 0, over: 0, log: [], built: [] });
  if (!lastPicked) nextStudent(false);
  const v = BLD[mode].view();
  camTo(v.pos, v.tgt, 1.6, .25);
  fly(BLD[mode].robot(), 1.5, .6, v.pos);
  await wait(1.2);
  backdrop(true);
  await wait(.4);
  ['order', 'clock', 'hint', 'back'].forEach(id => $(id).classList.remove('hide'));
  await (mode === 'pazar' ? newRound() : newFirinRound());
  busy = false;
}
function orderHead(r) {
  return `${r.who} · ${G.log.length + 1}. müşteri` + (lastPicked ? ` · ${G.mode === 'pazar' ? 'tartan' : 'hazırlayan'}: ${lastPicked}` : '');
}
async function newRound() {
  const r = G.r = makeRound(S.grade || 3);
  r.task = r.jar ? 'bal kavanozunu domatesle tarttı' : `${sayMass(r.T)} domates tarttı`;
  $('order').querySelector('small').textContent = orderHead(r);
  $('order').querySelector('p').textContent = r.say;
  hint(r.intro);
  const list = r.jar ? [{ jar: true, m: r.T }] : r.weights.map(w => ({ w }));
  const offs = [[0, 0], [.1, .05], [-.1, .05], [.05, -.1], [-.07, -.1]];
  for (let i = 0; i < list.length; i++) {
    const it = list[i];
    const m = it.jar ? jarMesh() : weightMesh(wLabel(it.w));
    if (!it.jar) m.scale.setScalar(.5 + .5 * Math.cbrt(it.w / 1000));
    scene.add(m); G.weights.push(m);
    const o = offs[i % offs.length];
    const start = scale.trayWorld('R').clone().add(V(o[0], .7, o[1]));
    m.position.copy(start);
    await tween(.38, k => { const p = scale.trayWorld('R').clone().add(V(o[0], 0, o[1])); m.position.lerpVectors(start, p, k); }, k => k * k);
    scale.R.userData.tray.attach(m); m.position.set(o[0], 0, o[1]);
    scale.st.mR += it.jar ? it.m : it.w; scale.kick(-.6); sfx.clink();
  }
  Object.assign(G, { on: true, t0: performance.now(), elapsed: 0, done: false, settleT: 0, tries: 0, overR: 0, wrongs: [], fixes: 0, recuts: 0 });
}
function hint(t) { $('hint').textContent = t; }
function resetItems() {
  G.items.forEach(it => { W.tCrate.attach(it); it.position.copy(it.userData.home); it.rotation.set(0, it.userData.homeRot, 0); it.userData.where = 'crate'; it.userData.slot = -1; });
  G.weights.forEach(w => w.parent && w.parent.remove(w)); G.weights = [];
  scale.st.mL = 0; scale.st.mR = 0;
  clearFirin(true);
}
async function clearPans() {
  const inPan = G.items.filter(i => i.userData.where === 'pan');
  inPan.forEach(it => moveItem(it, true));
  const ws = G.weights; G.weights = [];
  await tween(.45, k => ws.forEach(w => w.scale.setScalar(Math.max(.0001, (1 - k) * (w.userData.s0 ??= w.scale.x)))));
  ws.forEach(w => w.parent && w.parent.remove(w));
  scale.st.mR = 0;
  await wait(.4);
}
async function moveItem(it, force = false) {
  if (!force && (!G.on || G.done || G.flying > 8 || G.mode !== 'pazar')) return;
  const u = G.r ? G.r.u : 250;
  const toPan = it.userData.where === 'crate';
  if (toPan && leftCount() >= SLOTS.length) return;
  G.flying++; if (!force) G.moves++;
  const from = new THREE.Vector3(); it.getWorldPosition(from);
  scene.attach(it);
  let slot = -1;
  if (toPan) { const usedSlots = G.items.map(i => i.userData.slot); slot = SLOTS.findIndex((_, k) => !usedSlots.includes(k)); it.userData.slot = slot; it.userData.where = 'air'; }
  else { it.userData.where = 'air'; scale.st.mL -= u; scale.kick(-.35); it.userData.slot = -1; }
  const target = () => {
    if (toPan) { const t = scale.trayWorld('L').clone(); const s = SLOTS[slot]; t.x += s[0]; t.z += s[1]; t.y += .07 + (slot >= 5 ? .09 : 0); return t; }
    return loc(W.tCrate, it.userData.home.x, it.userData.home.y, it.userData.home.z);
  };
  if (!force) sfx.pop();
  await tween(.55, k => { const t = target(); it.position.lerpVectors(from, t, k); it.position.y += Math.sin(k * Math.PI) * .38; it.rotation.x = k * 6; }, ease.io);
  it.rotation.x = 0;
  if (toPan) {
    scale.L.userData.tray.attach(it); const s = SLOTS[slot];
    it.position.set(s[0], .07 + (slot >= 5 ? .09 : 0), s[1]);
    it.userData.where = 'pan'; scale.st.mL += u; scale.kick(.55); sfx.thud();
  } else {
    W.tCrate.attach(it); it.position.copy(it.userData.home); it.rotation.set(0, it.userData.homeRot, 0); it.userData.where = 'crate'; if (!force) sfx.thud();
  }
  G.flying--;
  if (force) return;
  const n = leftCount(), need = G.r.need;
  if (n > need) { if (!G.wasOver) { G.over++; G.overR++; } G.wasOver = true; hint('Sol kefe ağır geldi. Bir domatesi geri alır mısın?'); sfx.wrong(); }
  else { G.wasOver = false; if (n === need) hint('Bakalım terazi ne diyecek…'); else if (n > 0) hint(`Sağ kefe hâlâ ağır. Sol kefede ${n} domates var, biraz daha ekler misin?`); else hint(G.r.intro); }
}
async function balanced() {
  G.done = true; sfx.win(); confetti(120, .5, .35);
  robot.setMood('happy');
  hint(G.r.done);
  await wait(1.1);
  showQuiz();
}
function showQuiz() {
  const q = G.r.q, box = $('qCh'); box.innerHTML = '';
  q.choices.forEach(v => {
    const b = document.createElement('button');
    if (q.html) b.innerHTML = q.html(v); else b.textContent = q.f(v);
    b.dataset.v = v; b.onclick = () => answer(v, b); box.appendChild(b);
  });
  const vb = document.createElement('button');
  vb.id = 'voiceBtn'; vb.textContent = 'Söyleyerek cevapla (deneysel)';
  vb.style.cssText = 'grid-column:1/-1;font-size:18px;min-height:56px;background:#1d2a33;color:#fff';
  vb.onclick = voiceAnswer; box.appendChild(vb);
  $('qText').textContent = q.text;
  $('qTitle').textContent = G.mode === 'pazar' ? 'Terazi dengede!' : 'Sipariş hazır!';
  $('quiz').classList.remove('hide');
}
function answer(v, btn) {
  const q = G.r.q; G.tries++;
  btn = btn || [...$('qCh').querySelectorAll('button')].find(b => b.dataset.v === String(v));
  if (v === q.ans) {
    btn && btn.classList.add('ok'); sfx.win(); robot.setMood('happy');
    $('qText').textContent = q.ok;
    G.log.push({ mode: G.mode, name: lastPicked, task: G.r.task, tries: G.tries, wrongs: G.wrongs.slice(), over: G.overR, fixes: G.fixes, recuts: G.recuts, secs: Math.round(G.elapsed) });
    setTimeout(() => { $('quiz').classList.add('hide'); roundWon(); }, 1800);
  } else {
    if (btn && !btn.classList.contains('no')) G.wrongs.push(q.say ? q.say(v) : (q.f ? q.f(v) : String(v)));
    btn && btn.classList.add('no'); sfx.wrong(); robot.setMood('think');
    $('qText').textContent = `${q.text} İpucu: ${q.hint}`;
  }
}
async function roundWon() {
  const mode = G.mode, b = BLD[mode];
  S[b.key] = (S[b.key] || 0) + 1; if (mode === 'pazar') S.pazar = true; save(); updateHeader();
  if (mode === 'firin') W.plots.firin.userData.sign.userData.setText('Fırın', 'açıldı', '#ffe7a8');
  const st = b.steps.find(s => s.n === S[b.key]);
  robot.setMood('normal');
  if (st) {
    G.on = false; G.built.push(`${b.title}: ${st.name}`);
    await backdrop(false, .4);
    const v = b.view(), wv = b.wide();
    await camTo(wv.pos, wv.tgt, 1.2, .2);
    await showStep(mode, st, true);
    sfx.win(); confetti(160, .5, .4);
    toast(`${b.title}a eklendi: ${st.name}`, 2600);
    await wait(1.6);
    await camTo(v.pos, v.tgt, 1.1, .25);
    backdrop(true, .5);
  }
  nextStudent(true);
  if (mode === 'pazar') { await clearPans(); await newRound(); }
  else { await clearFirin(false); await newFirinRound(); }
}

// ---------- fırın: kesirler ----------
const LOC = { 2: 'ikide', 3: 'üçte', 4: 'dörtte', 5: 'beşte', 6: 'altıda', 7: 'yedide', 8: 'sekizde', 9: 'dokuzda', 10: 'onda', 12: 'on ikide' };
const ACC = { 1: 'birini', 2: 'ikisini', 3: 'üçünü', 4: 'dördünü', 5: 'beşini', 6: 'altısını', 7: 'yedisini' };
const NW = { 1: 'bir', 2: 'iki', 3: 'üç', 4: 'dört', 5: 'beş', 6: 'altı', 7: 'yedi', 8: 'sekiz', 9: 'dokuz', 10: 'on', 11: 'on bir', 12: 'on iki' };
const frHtml = (s) => { const [a, b] = s.split('/'); return `<span class="fr"><b>${+a}</b><i>${+b}</i></span>`; };
const frSay = (s) => { const [a, b] = s.split('/').map(Number); return `${LOC[b] || b + "'de"} ${NW[a] || a}`; };
const WORDV = { 'bütün': 1, 'yarım': 1 / 2, 'çeyrek': 1 / 4, 'üç çeyrek': 3 / 4 };
const wordOf = (v) => Object.keys(WORDV).find(k => Math.abs(WORDV[k] - v) < 1e-9);
function firinPhrase(a, b, grade) {
  if (grade <= 2) return b === 2 ? 'yarısını' : a === 1 ? 'çeyreğini' : `${NW[a]} çeyreğini`;
  return `${LOC[b]} ${ACC[a]}`;
}
function makeFirinRound(grade) {
  const who = pick(NAMES);
  if (grade >= 3 && Math.random() < .45) {
    let N, b, a;
    for (let k = 0; k < 100; k++) {
      N = pick([6, 8, 9, 10, 12]); b = pick([2, 3, 4, 5, 6]); a = grade === 3 ? 1 : rnd(1, b - 1);
      if (N % b === 0 && N / b >= 1 && b < N) break;
    }
    const need = N * a / b;
    return { kind: 'simit', who, N, a, b, need, task: `${who} için ${N} simidin ${firinPhrase(a, b, grade)} torbaya koydu`,
      say: `${N} simidin ${firinPhrase(a, b, grade)} alabilir miyim?`, fr: `${a}/${b}`,
      intro: 'Simitlere dokunup torbaya koyar mısın? Bitince "Teslim et" düğmesine basabilirsin.',
      q: { text: 'Tepside kaç simit kaldı?', ans: N - need, choices: countChoices(N - need), f: v => `${v} simit`, hint: `Tepside ${N} simit vardı, ${need} tanesini torbaya koydun.`, ok: `Doğru! ${N} - ${need} = ${N - need} simit kaldı.` } };
  }
  let a, b;
  if (grade === 1) { b = pick([2, 4]); a = 1; }
  else if (grade === 2) { [a, b] = pick([[1, 2], [1, 4], [2, 4], [3, 4]]); }
  else if (grade === 3) { b = pick([2, 3, 4, 5, 6, 8]); a = 1; }
  else { b = pick([3, 4, 5, 6, 8]); a = rnd(2, b - 1); }
  return { kind: 'cake', who, a, b, task: `${who} için pastanın ${firinPhrase(a, b, grade)} kutuya koydu`,
    say: `Pastanın ${firinPhrase(a, b, grade)} alabilir miyim?`, fr: grade >= 3 ? `${a}/${b}` : null,
    intro: 'Önce pastayı kaç eşit dilime keseceğimizi seçer misin?' };
}
function cakeQuiz(r, t, k) {
  const grade = S.grade || 3, val = t / k;
  if (grade <= 2) {
    const askLeft = grade === 2 && Math.random() < .5, v = askLeft ? 1 - val : val, ans = wordOf(v) || 'yarım';
    const pool = ['yarım', 'çeyrek', 'üç çeyrek', 'bütün'].filter(w => w !== ans);
    return { text: askLeft ? 'Tabakta ne kadar pasta kaldı?' : 'Kutudaki pasta, bütün pastanın ne kadarı?', ans, choices: shuffle([ans, ...shuffle(pool).slice(0, 2)]), f: w => w,
      hint: 'Dilimleri bütün pastayla karşılaştırır mısın? İki eşit parçadan biri yarım, dört eşit parçadan biri çeyrek.', ok: `Doğru! ${ans[0].toUpperCase() + ans.slice(1)}.` };
  }
  const left = grade === 4, num = left ? k - t : t, ans = `${num}/${k}`;
  const c = new Set([ans, `${left ? t : k - t}/${k}`, `${num}/${k + 1}`, `${k}/${num || 1}`]);
  const choices = shuffle([ans, ...shuffle([...c].filter(x => x !== ans)).slice(0, 2)]);
  return { text: left ? 'Tabakta kalan pasta, bütün pastanın kaçta kaçı?' : 'Kutudaki pasta, bütün pastanın kaçta kaçı?', ans, choices, html: frHtml, say: frSay,
    hint: `Pasta kaç eşit dilime kesildi? Bu sayı kesrin altına yazılır. ${left ? 'Tabakta' : 'Kutuda'} kaç dilim var? O da üste yazılır.`, ok: `Doğru! ${k} eşit dilimin ${num} tanesi, yani ${frSay(ans)}.` };
}
const F = { objs: [], cake: null, k: 1, plate: null, box: null, tray: null, bag: null, simits: [], cutting: false };
function cL(x, y, z) { return loc(W.counter, x, y, z); }
function firinUI(show, kind) {
  $('cuts').classList.toggle('hide', !(show && kind === 'cake'));
  $('deliver').classList.toggle('hide', !show);
}
async function newFirinRound() {
  const r = G.r = makeFirinRound(S.grade || 3);
  $('order').querySelector('small').textContent = orderHead(r);
  const p = $('order').querySelector('p'); p.textContent = r.say;
  if (r.fr) { const s = document.createElement('span'); s.innerHTML = ' ' + frHtml(r.fr); p.appendChild(s); }
  hint(r.intro);
  if (r.kind === 'cake') {
    F.plate = plate(); W.counter.add(F.plate); F.plate.position.set(-.35, 1.17, 0);
    F.box = cakeBox(); W.counter.add(F.box); F.box.position.set(.6, 1.055, .05); F.box.rotation.y = -.15;
    F.objs.push(F.plate, F.box);
    setCake(1);
    [F.plate, F.box].forEach(o => { o.scale.setScalar(.0001); tween(.5, k => o.scale.setScalar(Math.max(.0001, k)), ease.back); });
    sfx.pop();
  } else {
    F.tray = tray(); W.counter.add(F.tray); F.tray.position.set(-.3, 1.07, 0);
    F.bag = bag(); W.counter.add(F.bag); F.bag.position.set(.62, 1.055, 0);
    F.objs.push(F.tray, F.bag); F.simits = [];
    for (let i = 0; i < r.N; i++) {
      const s = simit(i + 1), col = i % 4, row = Math.floor(i / 4);
      s.position.set(-.27 + col * .18, .05, -.17 + row * .17); s.rotation.y = i;
      s.userData.home = s.position.clone(); s.userData.homeRot = s.rotation.y;
      F.tray.add(s); F.simits.push(s);
    }
    [F.tray, F.bag].forEach(o => { o.scale.setScalar(.0001); tween(.5, k => o.scale.setScalar(Math.max(.0001, k)), ease.back); });
    sfx.pop();
  }
  firinUI(true, r.kind);
  Object.assign(G, { on: true, t0: performance.now(), elapsed: 0, done: false, settleT: 0, tries: 0, overR: 0, wrongs: [], fixes: 0, recuts: 0 });
}
function setCake(k) {
  if (F.cake) F.cake.parent && F.cake.parent.remove(F.cake);
  // kutudaki dilimleri de topla
  F.k = k; F.cake = cake(k); F.plate.add(F.cake); F.cake.position.y = .013;
  F.cake.userData.wedges.forEach(w => { const d = k > 1 ? .018 : 0; w.position.set(Math.cos(w.userData.mid) * d, 0, -Math.sin(w.userData.mid) * d); w.userData.home = w.position.clone(); });
}
async function cutCake(k) {
  if (!G.on || G.done || F.cutting || G.r.kind !== 'cake') return;
  if (F.k > 1) G.recuts++;
  F.cutting = true;
  setCake(1);
  const kn = knife(); F.plate.add(kn);
  const cuts = k === 2 ? 1 : k;
  for (let i = 0; i < cuts; i++) {
    const a = i * Math.PI * 2 / k;
    kn.rotation.set(0, a, 0);
    if (k === 2) { kn.position.set(-Math.cos(a) * .17, 0, Math.sin(a) * .17); }
    else kn.position.set(0, 0, 0);
    await tween(.22, t => { kn.position.y = .42 - t * .32; }, ease.io);
    sfx.tick();
    await tween(.14, t => { kn.position.y = .1 + t * .32; }, ease.io);
  }
  F.plate.remove(kn);
  setCake(k); sfx.pop();
  F.cutting = false;
  const ok = (G.r.a * k) % G.r.b === 0;
  hint(`Pasta ${k} eşit dilim oldu. Şimdi dilimlere dokunup kutuya koyar mısın?`);
  if (!ok) G.cutNote = true;
}
const BOX_SLOTS = [[-.18, -.11], [0, -.11], [.18, -.11], [-.18, .1], [0, .1], [.18, .1], [-.09, 0], [.09, 0]];
async function moveSlice(w) {
  if (!G.on || G.done || F.cutting || F.k === 1) return;
  const toBox = w.userData.where === 'plate';
  const inBox = F.cake.userData.wedges.filter(x => x.userData.where === 'box');
  if (toBox && inBox.length >= BOX_SLOTS.length) return;
  G.moves++;
  const from = new THREE.Vector3(); w.getWorldPosition(from);
  scene.attach(w); w.userData.where = 'air';
  let slot = -1;
  if (toBox) { const used = F.cake.userData.wedges.map(x => x.userData.slot); slot = BOX_SLOTS.findIndex((_, i) => !used.includes(i)); w.userData.slot = slot; }
  const s0 = w.scale.x, s1 = toBox ? Math.min(1, 2.4 / F.k + .2) : 1;
  const boxPos = () => V(BOX_SLOTS[slot][0] - Math.cos(w.userData.mid) * .55 * .3 * s1, .02, BOX_SLOTS[slot][1] + Math.sin(w.userData.mid) * .55 * .3 * s1);
  const tgt = () => toBox ? F.box.localToWorld(boxPos()) : F.cake.localToWorld(w.userData.home.clone());
  sfx.pop();
  await tween(.5, t => { w.position.lerpVectors(from, tgt(), t); w.position.y += Math.sin(t * Math.PI) * .25; w.scale.setScalar(s0 + (s1 - s0) * t); }, ease.io);
  if (toBox) {
    F.box.attach(w); w.quaternion.identity(); w.position.copy(boxPos()); w.scale.setScalar(s1); w.userData.where = 'box';
  } else {
    F.cake.attach(w); w.position.copy(w.userData.home); w.quaternion.identity(); w.userData.where = 'plate'; w.userData.slot = -1; w.scale.setScalar(1);
  }
  sfx.thud();
  const t = F.cake.userData.wedges.filter(x => x.userData.where === 'box').length;
  hint(t ? `Kutuda ${F.k} dilimden ${t} tanesi var. Hazırsa "Teslim et" düğmesine basabilirsin.` : 'Dilimlere dokunup kutuya koyar mısın?');
}
async function moveSimit(s) {
  if (!G.on || G.done) return;
  const toBag = s.userData.where === 'tray';
  G.moves++;
  const from = new THREE.Vector3(); s.getWorldPosition(from);
  scene.attach(s); s.userData.where = 'air';
  const nIn = F.simits.filter(x => x.userData.where === 'bag').length;
  const tgt = () => toBag ? F.bag.localToWorld(V((Math.random() - .5) * .04, .05 + nIn * .035, 0)) : F.tray.localToWorld(s.userData.home.clone());
  const to = tgt();
  sfx.pop();
  await tween(.45, t => { s.position.lerpVectors(from, toBag ? to : tgt(), t); s.position.y += Math.sin(t * Math.PI) * .3; }, ease.io);
  if (toBag) { F.bag.attach(s); s.userData.where = 'bag'; s.rotation.set((Math.random() - .5) * .5, Math.random() * 6, (Math.random() - .5) * .5); }
  else { F.tray.attach(s); s.position.copy(s.userData.home); s.rotation.set(0, s.userData.homeRot, 0); s.userData.where = 'tray'; }
  sfx.thud();
  const x = F.simits.filter(v => v.userData.where === 'bag').length;
  hint(x ? `Torbada ${x} simit var. Hazırsa "Teslim et" düğmesine basabilirsin.` : G.r.intro);
}
async function deliver() {
  if (!G.on || G.done || F.cutting) return;
  const r = G.r;
  if (r.kind === 'cake') {
    if (F.k === 1) { hint('Önce pastayı eşit dilimlere keser misin?'); sfx.wrong(); return; }
    const t = F.cake.userData.wedges.filter(x => x.userData.where === 'box').length;
    if (t * r.b === r.a * F.k && t > 0) {
      G.done = true; firinUI(false); sfx.win(); confetti(120, .5, .35); robot.setMood('happy');
      hint(`Teslim edildi! ${r.who} istediğini aldı.`);
      await wait(1.0);
      r.q = cakeQuiz(r, t, F.k);
      showQuiz();
    } else {
      G.fixes++; sfx.wrong(); robot.setMood('think');
      if ((r.a * F.k) % r.b !== 0) hint(`Pasta ${F.k} eşit dilim. Bu dilimlerle istenen parçayı tam ayıramayız. Pastayı başka sayıda dilime keser misin?`);
      else hint(`Kutuda ${F.k} dilimin ${t} tanesi var. ${r.who}, pastanın ${firinPhrase(r.a, r.b, S.grade || 3)} istiyor. Bir daha bakar mısın?`);
    }
  } else {
    const x = F.simits.filter(v => v.userData.where === 'bag').length;
    if (x === r.need) {
      G.done = true; firinUI(false); sfx.win(); confetti(120, .5, .35); robot.setMood('happy');
      hint(`Teslim edildi! Torbada ${x} simit var.`);
      await wait(1.0);
      showQuiz();
    } else {
      G.fixes++; sfx.wrong(); robot.setMood('think');
      hint(`Torbada ${x} simit var. ${r.N} simidi ${r.b} eşit gruba ayırıp ${NW[r.a]} grubunu almayı dener misin?`);
    }
  }
}
async function clearFirin(instant) {
  firinUI(false);
  const objs = F.objs; F.objs = []; F.cake = null; F.simits = []; F.k = 1;
  if (!instant) await tween(.4, k => objs.forEach(o => o.scale.setScalar(Math.max(.0001, 1 - k))));
  objs.forEach(o => o.parent && o.parent.remove(o));
  if (!instant) await wait(.3);
}

// ---------- mahalleye dönüş ve öğretmen özeti ----------
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function backHome() {
  if (busy) return;
  G.on = false; ['order', 'clock', 'hint', 'back'].forEach(id => $(id).classList.add('hide'));
  $('quiz').classList.add('hide');
  backdrop(false, .4);
  resetItems(); robot.setMood('normal'); if (!(S.solved || 0)) W.stake.visible = true; W.plots.firin.userData.sign.visible = true;
  const h = homeView(); camTo(h.pos, h.tgt, 1.4, 1); fly(IDLE, 1.3, .7, h.pos);
  if (G.log.length) {
    const mode = G.mode, lines = G.log.map(l => {
      const parts = [];
      if (l.over) parts.push('Fazla domates koydu, sonra kendisi düzeltti.');
      if (l.recuts) parts.push(`Pastayı ${l.recuts} kez yeniden kesti.`);
      if (l.fixes) parts.push(`Teslimde ${l.fixes} kez yanlış miktar verdi, sonra düzeltti.`);
      parts.push(l.tries === 1 ? 'Soruyu ilk denemede bildi.' : `Soruda önce ${l.wrongs.join(', ')} dedi, ${l.tries}. denemede bildi.`);
      return `<li><b>${esc(l.name || 'Öğrenci')}:</b> ${esc(l.task)}. ${esc(parts.join(' '))}</li>`;
    });
    const hard = G.log.filter(l => l.tries > 1 || l.fixes || l.over);
    const tip = !hard.length ? 'Bugün belirgin bir zorluk görünmedi.'
      : mode === 'pazar' ? 'Gram ile kilogram ilişkisi bir kez daha konuşulabilir.'
        : 'Bütünü eşit parçalara bölme ve kesri okuma bir kez daha konuşulabilir.';
    $('dTitle').textContent = mode === 'pazar' ? 'Bugün pazarda' : 'Bugün fırında';
    $('dText').innerHTML = `<p>${S.grade || 3}. sınıf düzeyinde ${G.log.length} müşteri.</p><ul>${lines.join('')}</ul>` +
      `<p><b>Öneri:</b> ${esc(tip)}</p>` +
      `<p><b>${BLD[mode].title}:</b> ${G.built.length ? esc(G.built.map(x => x.split(': ')[1]).join(', ')) + ' eklendi. ' : ''}${esc(nextInfo(mode))[0].toUpperCase() + esc(nextInfo(mode)).slice(1)}.</p>`;
    $('doneM').classList.remove('hide');
  } else setMain(true);
}
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// ---------- sesle cevap (deneysel) ----------
const NUM = [['sıfır', 0], ['bir', 1], ['iki', 2], ['üç', 3], ['dört', 4], ['beş', 5], ['altmış', 60], ['altı', 6], ['yedi', 7], ['sekiz', 8], ['dokuz', 9], ['on', 10], ['yirmi', 20], ['otuz', 30], ['kırk', 40], ['elli', 50], ['yetmiş', 70], ['seksen', 80], ['doksan', 90], ['yüz', 100], ['bin', 1000]]
  .sort((a, b) => b[0].length - a[0].length);
function parseTr(text) {
  const t = text.toLocaleLowerCase('tr');
  if (/kilo/.test(t) && !/çeyrek|yarım/.test(t)) { const [a, b] = t.split(/kilo(?:gram)?/); const k = parseTr(a) ?? 1, g = parseTr(b || '') ?? 0; return k * 1000 + g; }
  if (/çeyrek/.test(t)) return 250;
  if (/yarım/.test(t)) return 500;
  const d = t.match(/\d+/); if (d) return +d[0];
  const s = t.replace(/[^a-zçğıöşü]/g, '');
  let total = 0, cur = 0, hit = false;
  for (let i = 0; i < s.length;) {
    const w = NUM.find(([k]) => s.startsWith(k, i));
    if (!w) { i++; continue; }
    hit = true; i += w[0].length;
    if (w[1] === 100) cur = (cur || 1) * 100;
    else if (w[1] === 1000) { total += (cur || 1) * 1000; cur = 0; }
    else cur += w[1];
  }
  return hit ? total + cur : null;
}
function voiceAnswer() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const btn = $('voiceBtn');
  if (!SR) { toast('Bu tarayıcı sesle cevabı desteklemiyor. Chrome ya da Edge ile deneyebilirsin.'); return; }
  let r;
  try { r = new SR(); } catch (e) { toast('Mikrofon bu sayfada açılamadı. Siteye eklenince çalışır.'); return; }
  r.lang = 'tr-TR'; r.interimResults = false; r.maxAlternatives = 5;
  btn.textContent = 'Dinliyorum… sayıyı söyler misin?'; robot.setMood('think');
  r.onresult = (e) => {
    const alts = [...e.results[0]].map(a => a.transcript);
    const q = G.r.q;
    if (typeof q.ans === 'string') {
      const norm = (x) => x.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
      let hitv = null;
      for (const a of alts) { const t = norm(a); hitv = q.choices.slice().sort((x, y) => (q.say ? q.say(y) : y).length - (q.say ? q.say(x) : x).length).find(c => t.includes(norm(q.say ? q.say(c) : c))); if (hitv) break; }
      btn.textContent = `Duyduğum: “${alts[0]}”`;
      if (!hitv) { toast('Anlayamadım, bir daha söyler misin?'); return; }
      answer(hitv); return;
    }
    let v = null; for (const a of alts) { v = parseTr(a); if (v != null) break; }
    btn.textContent = `Duyduğum: “${alts[0]}”`;
    if (v == null) { toast('Sayıyı anlayamadım, bir daha söyler misin?'); return; }
    if (!G.r.q.choices.includes(v)) { $('qText').textContent = `${v} dedin. ${G.r.q.text} İpucu: ${G.r.q.hint}`; sfx.wrong(); G.tries++; return; }
    answer(v);
  };
  r.onerror = (e) => {
    btn.textContent = 'Söyleyerek cevapla (deneysel)';
    toast(e.error === 'not-allowed' || e.error === 'service-not-allowed'
      ? 'Bu önizleme sayfası mikrofon iznine kapalı. Siteye eklenince çalışır.'
      : 'Ses alınamadı, bir daha dener misin?');
  };
  r.onend = () => { if (btn.textContent.startsWith('Dinliyorum')) btn.textContent = 'Söyleyerek cevapla (deneysel)'; };
  try { r.start(); setTimeout(() => { try { r.stop(); } catch (e) {} }, 8000); } catch (e) { toast('Mikrofon başlatılamadı.'); }
}

// ---------- el ile oynama (deneysel) ----------
const HAND = { on: false, lm: null, video: null, x: 0, y: 0, target: null, t: 0, cursor: null };
async function toggleHand() {
  if (HAND.on) { stopHand(); return; }
  if (!navigator.mediaDevices?.getUserMedia) { toast('Bu tarayıcı kamerayı desteklemiyor.'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } }); }
  catch (e) { toast('Kamera açılamadı. Bu önizleme sayfası kamera iznine kapalı; siteye eklenince çalışır.'); return; }
  toast('El izleme yükleniyor…', 3000);
  try {
    const base = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    const vision = await import(`${base}/vision_bundle.mjs`);
    const files = await vision.FilesetResolver.forVisionTasks(`${base}/wasm`);
    HAND.lm = await vision.HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' },
      runningMode: 'VIDEO', numHands: 1,
    });
  } catch (e) { stream.getTracks().forEach(t => t.stop()); toast('El izleme modeli yüklenemedi.'); return; }
  const v = document.createElement('video'); v.autoplay = true; v.muted = true; v.playsInline = true; v.srcObject = stream;
  v.style.cssText = 'position:fixed;right:14px;bottom:100px;width:180px;border-radius:14px;transform:scaleX(-1);z-index:6;box-shadow:0 10px 24px rgba(0,0,0,.25);opacity:.9';
  document.body.appendChild(v); await v.play();
  const cur = document.createElement('div');
  cur.style.cssText = 'position:fixed;left:0;top:0;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;z-index:10;pointer-events:none;border:4px solid #fff;box-shadow:0 0 0 3px #0f8b8d,0 6px 16px rgba(0,0,0,.3)';
  document.body.appendChild(cur);
  Object.assign(HAND, { on: true, video: v, cursor: cur, x: innerWidth / 2, y: innerHeight / 2 });
  $('bHand').textContent = 'El ile: açık';
  toast('İşaret parmağını kaldırır mısın? Seçmek için bir şeyin üstünde bir saniye beklemen yeterli.', 5000);
}
function stopHand() {
  HAND.on = false; HAND.video?.srcObject?.getTracks().forEach(t => t.stop()); HAND.video?.remove(); HAND.cursor?.remove();
  $('bHand').textContent = 'El ile (deneysel)';
}
function handStep(dt) {
  if (!HAND.on || !HAND.lm || HAND.video.readyState < 2) return;
  const r = HAND.lm.detectForVideo(HAND.video, performance.now());
  const lm = r.landmarks && r.landmarks[0];
  if (!lm) { HAND.cursor.style.opacity = .3; HAND.target = null; return; }
  HAND.cursor.style.opacity = 1;
  const tip = lm[8];
  const nx = Math.min(1, Math.max(0, ((1 - tip.x) - .15) / .7)), ny = Math.min(1, Math.max(0, (tip.y - .12) / .65));
  HAND.x += (nx * innerWidth - HAND.x) * .35; HAND.y += (ny * innerHeight - HAND.y) * .35;
  HAND.cursor.style.transform = `translate(${HAND.x}px,${HAND.y}px)`;
  HAND.cursor.style.left = '0'; HAND.cursor.style.top = '0';
  const el = document.elementFromPoint(HAND.x, HAND.y);
  let target = null;
  if (el && el.tagName === 'BUTTON') target = el;
  else if (el === canvas) target = pickAt(HAND.x, HAND.y);
  if (target !== HAND.target) { HAND.target = target; HAND.t = 0; }
  if (target) {
    HAND.t += dt; const k = Math.min(1, HAND.t / .9);
    HAND.cursor.style.background = `conic-gradient(#0f8b8d ${k * 360}deg, rgba(255,255,255,.35) 0)`;
    if (k >= 1) { HAND.t = -1.2; if (target.tagName === 'BUTTON') target.click(); else activate(target); }
  } else HAND.cursor.style.background = 'rgba(255,255,255,.35)';
}

// ---------- dokunma ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickAt(x, y) {
  const rect = canvas.getBoundingClientRect();
  ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  let list = [];
  if (G.on && !G.done) {
    if (G.mode === 'pazar') list = G.items.slice();
    else if (G.r && G.r.kind === 'cake' && F.cake) list = F.cake.userData.wedges.filter(w => w.parent);
    else list = F.simits.slice();
    if (G.mode === 'firin' && F.box) list.push(...F.cake?.userData.wedges.filter(w => w.userData.where === 'box') || []);
  } else if (!busy) list.push(robot.root);
  const hit = ray.intersectObjects(list, true)[0];
  if (!hit) return null;
  let o = hit.object;
  if (o.userData && o.userData.owner) return o.userData.owner;
  while (o && !(o.userData && o.userData.kind) && o !== robot.root) o = o.parent;
  return o || null;
}
function activate(o) {
  if (o === robot.root) { robotHello(); return; }
  const k = o.userData.kind;
  if (k === 'tom' && o.userData.where !== 'air') moveItem(o);
  else if (k === 'slice' && o.userData.where !== 'air') moveSlice(o);
  else if (k === 'simit' && o.userData.where !== 'air') moveSimit(o);
}
async function robotHello() {
  if (busy) return; busy = true; sfx.beep(); robot.setMood('happy'); robot.arm(0, .9);
  for (let i = 0; i < 4; i++) { robot.arm(0, i % 2 ? .9 : .6); await wait(.18); }
  robot.arm(0, 0); robot.setMood('normal'); busy = false;
}
canvas.addEventListener('pointerdown', e => { sfx.unlock(); const o = pickAt(e.clientX, e.clientY); if (o) activate(o); });

// ---------- arayüz ----------
function setMain(v) { $('main').classList.toggle('hide', !v); }
function updateHeader() { $('cls').textContent = `${S.cls || 'Sınıfım'} · Pazar: ${S.solved || 0} müşteri · Fırın: ${S.firin || 0} müşteri`; $('bGrade').textContent = `Düzey: ${S.grade || 3}. sınıf`; }
$('bPick').onclick = pickStudent;
$('bGame').onclick = () => startGame('pazar');
$('bFirin').onclick = () => startGame('firin');
$('deliver').onclick = deliver;
$('cuts').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.k) cutCake(+b.dataset.k); });
$('back').onclick = backHome;
$('dOk').onclick = () => { $('doneM').classList.add('hide'); G.log = []; setMain(true); };
$('bList').onclick = () => { $('names').value = S.names.join('\n'); $('clsName').value = S.cls || ''; $('listM').classList.remove('hide'); };
$('lCancel').onclick = () => $('listM').classList.add('hide');
$('lSave').onclick = () => {
  const n = $('names').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 30);
  S.cls = $('clsName').value.trim().slice(0, 20); save(); updateHeader();
  if (n.length) { S.names = n; S.used = S.used.filter(u => n.includes(u)); save(); buildCards(); }
  $('listM').classList.add('hide');
};
$('bSnd').onclick = () => { setSound(!soundOn()); $('bSnd').textContent = soundOn() ? 'Ses: açık' : 'Ses: kapalı'; };
let resetAsk = 0;
$('bReset').onclick = () => {
  if (busy || G.on) return;
  if (Date.now() - resetAsk > 5000) { resetAsk = Date.now(); toast('Mahalle boş arsaya dönecek ve sınıfın ilerlemesi silinecek. Eminsen 5 saniye içinde bir daha basabilirsin.', 5000); return; }
  resetAsk = 0;
  S.used = []; S.pazar = false; S.solved = 0; S.firin = 0; save(); buildCards(); lastPicked = null; hideProgress(); updateHeader();
  $('bGame').textContent = 'Pazar görevi';
  toast('Mahalle boş arsaya döndü.');
};
{
  const b = document.createElement('button'); b.id = 'bHand'; b.textContent = 'El ile (deneysel)';
  b.onclick = toggleHand; $('tools').insertBefore(b, $('bReset'));
  const gb = document.createElement('button'); gb.id = 'bGrade';
  gb.onclick = () => { S.grade = (S.grade || 3) % 4 + 1; save(); updateHeader(); toast(`Sıradaki müşteriler ${S.grade}. sınıf düzeyinde gelecek.`, 2500); };
  $('tools').insertBefore(gb, $('bList'));
}
addEventListener('keydown', e => { if (e.key === 'Escape') { $('listM').classList.add('hide'); } });

// ---------- döngü ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  fx.width = w; fx.height = h;
}
addEventListener('resize', resize);
const clock = new THREE.Clock();
let lastClockText = '';
function frame() {
  const dt = Math.min(clock.getDelta(), window.__dtcap || .05), t = clock.elapsedTime;
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; tw.t += dt; const k = Math.min(1, tw.t / tw.dur);
    tw.fn(tw.e(k)); if (k >= 1) { tweens.splice(i, 1); tw.res(); }
  }
  scale.update(dt); robot.update(dt, t);
  W.clouds.forEach((c, i) => { c.position.x += dt * (.15 + i * .05); if (c.position.x > 22) c.position.x = -22; });
  if (G.on) {
    if (!G.done) {
      G.elapsed = (performance.now() - G.t0) / 1000;
      const txt = fmt(Math.floor(G.elapsed)); if (txt !== lastClockText) { $('clock').textContent = txt; lastClockText = txt; }
      if (G.mode === 'pazar' && G.r && leftCount() === G.r.need && G.flying === 0 && scale.settled()) { G.settleT += dt; if (G.settleT > .45) balanced(); } else G.settleT = 0;
    }
  }
  const sw = cam.sway;
  camera.position.set(cam.pos.x + Math.sin(t * .23) * .6 * sw, cam.pos.y + Math.sin(t * .31) * .25 * sw, cam.pos.z);
  camera.lookAt(cam.tgt);
  handStep(dt);
  renderer.render(scene, camera);
  drawFx(dt);
  requestAnimationFrame(frame);
}

window.__mahalle = { newFirinRound, clearFirin, G, F, moveItem: (i) => moveItem(G.items[i]), scale, answer, makeRound, makeFirinRound, cutCake, moveSlice, moveSimit, deliver };
function start(d) {
  load(d);
  resize();
  if (S.solved == null) S.solved = S.pazar ? 5 : 0;
  if (S.firin == null) S.firin = 0;
  if (!S.grade) S.grade = 3;
  buildCards(); updateHeader();
  applyProgress();
  const h = homeView(); cam.pos.copy(h.pos); cam.tgt.copy(h.tgt); cam.sway = 1;
  robot.root.position.copy(IDLE); robot.face(h.pos);
  window.claude?.hot?.snapshot?.(() => S);
  requestAnimationFrame(frame);
  const L = $('load'); L.style.opacity = 0; setTimeout(() => L.remove(), 700);
}
document.fonts?.ready?.then(() => {}).catch(() => {});
const boot = () => (window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {}));
(document.fonts ? Promise.race([document.fonts.load('900 40px Onest'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).then(boot, boot);
}
