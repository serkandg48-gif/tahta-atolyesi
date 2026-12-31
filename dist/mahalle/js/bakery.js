// Fırın nesneleri: dilimlenen pasta, simit tepsisi, pasta kutusu, kâğıt torba, bıçak.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M } from './world.js';

const R = .3;
const mats = {};
function m() {
  if (mats.sponge) return mats;
  mats.sponge = new THREE.MeshStandardMaterial({ color: 0xe9c48a, roughness: .9 });
  mats.cream = new THREE.MeshStandardMaterial({ color: 0xfff5e8, roughness: .6 });
  mats.frost = new THREE.MeshPhysicalMaterial({ color: 0xf6c3cf, roughness: .35, clearcoat: .6 });
  mats.berry = new THREE.MeshPhysicalMaterial({ color: 0xd8202a, roughness: .3, clearcoat: 1 });
  mats.leaf = new THREE.MeshStandardMaterial({ color: 0x3f8a2a, roughness: .6 });
  mats.plate = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .15, clearcoat: 1 });
  mats.box = new THREE.MeshStandardMaterial({ color: 0xf2e6cf, roughness: .85 });
  mats.kraft = new THREE.MeshStandardMaterial({ color: 0xc89a62, roughness: .95 });
  mats.simit = new THREE.MeshPhysicalMaterial({ color: 0x9b5a22, roughness: .5, clearcoat: .4 });
  mats.sesame = new THREE.MeshStandardMaterial({ color: 0xf1dfb0, roughness: .7 });
  mats.steel = new THREE.MeshPhysicalMaterial({ color: 0xdfe4e8, metalness: 1, roughness: .2 });
  return mats;
}

function sector(a0, a1, h, r = R) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, a0, a1, false); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: Math.max(4, Math.ceil((a1 - a0) * 12)) });
  g.rotateX(-Math.PI / 2);
  return g;
}

// k eşit dilim; k=1 bütün pasta
export function cake(k) {
  const mm = m(), g = new THREE.Group(), wedges = [];
  for (let i = 0; i < k; i++) {
    const a0 = i * Math.PI * 2 / k, a1 = (i + 1) * Math.PI * 2 / k, mid = (a0 + a1) / 2;
    const w = new THREE.Group();
    let y = 0;
    [[mm.sponge, .07], [mm.cream, .02], [mm.sponge, .07], [mm.frost, .025]].forEach(([mt, h]) => {
      const p = new THREE.Mesh(sector(a0, a1, h), mt); p.position.y = y; y += h; w.add(p);
    });
    const per = k === 1 ? 8 : Math.max(1, Math.round(8 / k));
    for (let j = 0; j < per; j++) {
      const a = a0 + (a1 - a0) * (j + .5) / per;
      const b = new THREE.Mesh(new THREE.SphereGeometry(.028, 12, 10), mm.berry);
      b.scale.y = 1.25; b.position.set(Math.cos(a) * R * .72, y + .02, -Math.sin(a) * R * .72); w.add(b);
      const lf = new THREE.Mesh(new THREE.ConeGeometry(.018, .02, 5), mm.leaf); lf.position.copy(b.position); lf.position.y += .035; w.add(lf);
      const ros = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), mm.cream); ros.position.set(Math.cos(a + .2 / per) * R * .9, y + .01, -Math.sin(a + .2 / per) * R * .9); w.add(ros);
    }
    w.userData = { kind: 'slice', mid, where: 'plate' };
    w.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.owner = w; } });
    g.add(w); wedges.push(w);
  }
  g.userData.wedges = wedges;
  return g;
}

export function plate() {
  const mm = m();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(.38, .34, .025, 48), mm.plate);
  const st = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, .1, 24), mm.plate); st.position.y = -.06;
  const g = new THREE.Group(); g.add(p, st); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function cakeBox() {
  const mm = m(), g = new THREE.Group(), w = .62, d = .5, h = .14;
  const side = (sx, sz, x, z) => { const s = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), mm.box); s.position.set(x, h / 2, z); g.add(s); };
  side(w, .01, 0, d / 2); side(w, .01, 0, -d / 2); side(.01, d, w / 2, 0); side(.01, d, -w / 2, 0);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(w, .01, d), mm.box); g.add(bot);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function simit(seed = 1) {
  const mm = m(), g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.TorusGeometry(.06, .024, 14, 28), mm.simit); t.rotation.x = Math.PI / 2; g.add(t);
  const sg = new THREE.SphereGeometry(.0045, 5, 4);
  let s = seed * 9301;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, b = r() * Math.PI - .2;
    const se = new THREE.Mesh(sg, mm.sesame);
    se.position.set(Math.cos(a) * (.06 + Math.cos(b) * .024), Math.sin(b) * .024 + .002, Math.sin(a) * (.06 + Math.cos(b) * .024));
    se.scale.set(1.4, .6, 1); g.add(se);
  }
  g.userData = { kind: 'simit', where: 'tray' };
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.owner = g; } });
  return g;
}

export function tray() {
  const g = new THREE.Group(), w = .8, d = .56;
  const b = new THREE.Mesh(new RoundedBoxGeometry(w, .03, d, 2, .01), M.wood); g.add(b);
  [[w, .02, 0, d / 2], [w, .02, 0, -d / 2]].forEach(([sx, sz, x, z]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(sx, .05, sz), M.wood); e.position.set(x, .03, z); g.add(e); });
  [[.02, d, w / 2, 0], [.02, d, -w / 2, 0]].forEach(([sx, sz, x, z]) => { const e = new THREE.Mesh(new THREE.BoxGeometry(sx, .05, sz), M.wood); e.position.set(x, .03, z); g.add(e); });
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function bag() {
  const mm = m(), g = new THREE.Group(), w = .34, d = .22, h = .36;
  const side = (sx, sz, x, z) => { const s = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), mm.kraft); s.position.set(x, h / 2, z); g.add(s); };
  side(w, .008, 0, d / 2); side(w, .008, 0, -d / 2); side(.008, d, w / 2, 0); side(.008, d, -w / 2, 0);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(w, .01, d), mm.kraft); g.add(bot);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function knife() {
  const mm = m(), g = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(.34, .06, .004), mm.steel); blade.position.x = .17; g.add(blade);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(.018, .12, 6, 10), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: .5 }));
  handle.rotation.z = Math.PI / 2; handle.position.x = -.08; g.add(handle);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
