// Mahalle dioraması: ada, meydan, ağaçlar, isim panosu, tezgâh ve kilitli arsalar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './tex.js';

const mat = (o) => new THREE.MeshStandardMaterial(o);
export const M = {};

function shadow(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }

function jitter(geo, amt, seed = 1) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
    if (!seen.has(k)) seen.set(k, 1 + (r() - .5) * amt);
    v.multiplyScalar(seen.get(k));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function tree(x, z, s = 1, seed = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12 * s, .2 * s, 1.4 * s, 10), M.bark);
  trunk.position.y = .7 * s; g.add(trunk);
  const greens = [0x5f9e3a, 0x6aab42, 0x4f8a32];
  [[0, 1.9, 0, .95], [.45, 1.55, .2, .7], [-.4, 1.6, -.15, .72], [.05, 2.45, -.1, .62]].forEach(([a, b, c, r], i) => {
    const leaf = new THREE.Mesh(jitter(new THREE.SphereGeometry(r * s, 18, 14), .22, seed * 7 + i),
      mat({ color: greens[(i + seed) % 3], roughness: .85 }));
    leaf.position.set(a * s, b * s, c * s); g.add(leaf);
  });
  g.position.set(x, 0, z); g.rotation.y = seed;
  return shadow(g);
}

function bush(x, z, s = 1, seed = 2) {
  const b = new THREE.Mesh(jitter(new THREE.SphereGeometry(.45 * s, 16, 12), .3, seed), mat({ color: 0x5a9a3a, roughness: .9 }));
  b.scale.y = .7; b.position.set(x, .2 * s, z);
  return shadow(b);
}

function fence(w, d) {
  const g = new THREE.Group();
  const post = new THREE.BoxGeometry(.1, .6, .1), rail = (l) => new THREE.BoxGeometry(l, .07, .05);
  const add = (geo, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, M.fence); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };
  for (let i = 0; i <= 4; i++) {
    const x = -w / 2 + i * w / 4;
    add(post, x, .3, -d / 2); add(post, x, .3, d / 2);
  }
  for (let i = 1; i < 3; i++) { add(post, -w / 2, .3, -d / 2 + i * d / 3); add(post, w / 2, .3, -d / 2 + i * d / 3); }
  [.22, .45].forEach(y => {
    add(rail(w), 0, y, -d / 2); add(rail(w * .42), -w * .29, y, d / 2); add(rail(w * .42), w * .29, y, d / 2);
    add(rail(d), -w / 2, y, 0, Math.PI / 2); add(rail(d), w / 2, y, 0, Math.PI / 2);
  });
  return shadow(g);
}

function sign(text, sub, w = 1.3) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.1, 8), M.fence);
  post.position.y = .55; g.add(post);
  const texm = new THREE.MeshStandardMaterial({ map: T.label(text, { sub, w: 512, h: 256, bg: '#fff6e4', border: '#8a5a2e', size: 96 }), roughness: .7 });
  const board = new THREE.Mesh(new RoundedBoxGeometry(w, w / 2, .06, 2, .03), [M.fence, M.fence, M.fence, M.fence, texm, M.fence]);
  board.position.y = 1.2; g.add(board);
  g.userData.setText = (t, s, color) => { texm.map.dispose(); texm.map = T.label(t, { sub: s, w: 512, h: 256, bg: color || '#fff6e4', border: '#8a5a2e', size: 96 }); texm.needsUpdate = true; };
  return shadow(g);
}

function lotPlot(x, z, w, d, name, sub, ry = 0) {
  const g = new THREE.Group();
  const soil = new THREE.Mesh(new THREE.BoxGeometry(w, .05, d), M.soil);
  soil.position.y = .03; soil.receiveShadow = true; g.add(soil);
  const fc = fence(w, d); g.add(fc); g.userData.fence = fc;
  // temel taşları
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Mesh(jitter(new THREE.DodecahedronGeometry(.16, 0), .3, i + 3), M.stone);
    st.position.set(-w / 2 + .5 + (i % 3) * (w - 1) / 2, .1, (i < 3 ? -1 : 1) * (d / 2 - .45));
    g.add(shadow(st));
  }
  const s = sign(name, sub); s.position.set(-w / 2 + .5, 0, d / 2 + .25); g.add(s);
  g.position.set(x, 0, z); g.rotation.y = ry;
  g.userData.sign = s;
  return g;
}

function cloud(x, y, z, s) {
  const g = new THREE.Group(), m = mat({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: .25 });
  [[0, 0, 0, 1], [1, -.1, .2, .75], [-1, -.15, 0, .7], [.4, .45, 0, .7]].forEach(([a, b, c, r]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(r * s, 18, 14), m); p.position.set(a * s, b * s, c * s); g.add(p);
  });
  g.position.set(x, y, z); return g;
}

export function tomatoMesh(r = .105, seed = 1) {
  const g = new THREE.Group();
  const geo = jitter(new THREE.SphereGeometry(r, 28, 20), .05, seed);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { // hafif basık ve dilimli
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x);
    const k = 1 + .045 * Math.cos(a * 5) * (1 - Math.abs(v.y / r));
    p.setXYZ(i, v.x * k, v.y * .82, v.z * k);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, M.tomato); g.add(body);
  const cal = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(.022, .085, 4), M.calyx);
    leaf.rotation.z = Math.PI / 2 - .25; leaf.position.x = .035;
    const h = new THREE.Group(); h.rotation.y = i * Math.PI * 2 / 5 + seed; h.add(leaf); cal.add(h);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.008, .012, .04, 6), M.calyx); stem.position.y = .02; cal.add(stem);
  cal.position.y = r * .8; g.add(cal);
  return shadow(g);
}

function produce(kind, seed) {
  if (kind === 'orange') {
    const m = new THREE.Mesh(jitter(new THREE.SphereGeometry(.1, 20, 16), .04, seed), M.orange);
    return shadow(m);
  }
  if (kind === 'eggplant') {
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * (.06 + .05 * t), t * .32)); }
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), M.eggplant); g.add(m);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(.05, .07, 6), M.calyx); cap.position.y = .33; cap.rotation.x = Math.PI; g.add(cap);
    g.rotation.z = Math.PI / 2; return shadow(g);
  }
  return tomatoMesh(.1, seed);
}

export function crate(kind = 'tomato', fill = 8, w = .7) {
  const g = new THREE.Group();
  const d = w * .7, h = .26;
  const side = (sx, sz, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, h, sz), M.crate); m.position.set(x, h / 2, z); g.add(m); };
  side(w, .03, 0, d / 2); side(w, .03, 0, -d / 2); side(.03, d, w / 2, 0); side(.03, d, -w / 2, 0);
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(w, .03, d), M.crate); bottom.position.y = .015; g.add(bottom);
  g.userData.items = [];
  for (let i = 0; i < fill; i++) {
    const it = produce(kind, i + 1);
    const col = i % 4, row = Math.floor(i / 4) % 2, lay = Math.floor(i / 8);
    it.position.set(-w / 2 + .11 + col * (w - .22) / 3, .17 + lay * .12, -d / 4 + row * d / 2);
    it.rotation.y = i * 1.7;
    g.add(it); g.userData.items.push(it);
  }
  return shadow(g);
}

function lightString(a, b, n, sag) {
  const g = new THREE.Group(), bulbs = [];
  const pts = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag; pts.push(p); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .008, 4), mat({ color: 0x333333 }));
  g.add(wire);
  const cols = [0xffd36b, 0xff7b5c, 0x7fd6ff, 0xb6f07a];
  for (let i = 1; i < n; i++) {
    const t = i / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * sag + .05;
    const m = new THREE.Mesh(new THREE.SphereGeometry(.045, 10, 8), new THREE.MeshStandardMaterial({ color: cols[i % 4], emissive: cols[i % 4], emissiveIntensity: 0 }));
    m.position.copy(p); g.add(m); bulbs.push(m);
  }
  g.userData.bulbs = bulbs;
  return g;
}

export function buildWorld(scene) {
  const tg = T.grass(), tc = T.cobble(), tw = T.wood(), td = T.dirt();
  Object.assign(M, {
    grass: mat({ map: tg, roughness: .95, color: 0xffffff }),
    cobble: mat({ map: tc, roughness: .85 }),
    dirt: mat({ map: td, roughness: 1 }),
    soil: mat({ color: 0x8a6343, roughness: 1, map: td }),
    stone: mat({ color: 0xa39a8e, roughness: .9 }),
    bark: mat({ color: 0x7a5234, roughness: .9 }),
    fence: mat({ color: 0xcaa071, roughness: .8, map: T.wood('#c9a070', 1) }),
    wood: mat({ map: tw, roughness: .7 }),
    crate: mat({ map: T.wood('#d4ac72', 3), roughness: .75 }),
    tomato: new THREE.MeshPhysicalMaterial({ color: 0xd8261a, roughness: .32, clearcoat: .9, clearcoatRoughness: .25, sheen: .3, sheenColor: new THREE.Color(0xff9a80) }),
    calyx: mat({ color: 0x3f7d22, roughness: .7 }),
    orange: new THREE.MeshPhysicalMaterial({ color: 0xf08a12, roughness: .55, clearcoat: .3, bumpMap: T.noiseBump(4, .5), bumpScale: .4 }),
    eggplant: new THREE.MeshPhysicalMaterial({ color: 0x3b1546, roughness: .2, clearcoat: 1 }),
    brass: new THREE.MeshPhysicalMaterial({ color: 0xd9a443, metalness: 1, roughness: .28, clearcoat: .4 }),
    iron: new THREE.MeshPhysicalMaterial({ color: 0x2c3236, metalness: .7, roughness: .45 }),
  });

  const world = new THREE.Group(); scene.add(world);

  // Ada
  const top = new THREE.Mesh(new THREE.CircleGeometry(13, 72), M.grass);
  top.rotation.x = -Math.PI / 2; top.receiveShadow = true; world.add(top);
  const sideGeo = new THREE.CylinderGeometry(13, 11.8, 2.2, 72, 1, true);
  const side = new THREE.Mesh(sideGeo, M.dirt); side.position.y = -1.1; world.add(side);
  const under = new THREE.Mesh(jitter(new THREE.SphereGeometry(11.8, 48, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), .06, 9), mat({ color: 0x6a4a30, roughness: 1 }));
  under.scale.y = .35; under.position.y = -2.2; world.add(under);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(13, .12, 8, 90), mat({ color: 0x5e9a3a, roughness: 1 }));
  lip.rotation.x = Math.PI / 2; world.add(lip);

  // Meydan ve yol
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(5.2, 60), M.cobble);
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = .015; plaza.receiveShadow = true; world.add(plaza);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(3, 8.5), M.cobble);
  road.rotation.x = -Math.PI / 2; road.position.set(0, .012, 8.8); road.receiveShadow = true; world.add(road);
  const curb = new THREE.Mesh(new THREE.TorusGeometry(5.2, .09, 6, 80), M.stone);
  curb.rotation.x = Math.PI / 2; curb.position.y = .03; world.add(curb);

  // Ağaçlar, çalılar
  [[-10.5, 2], [-9, -5], [-4, -10.4], [6, -10], [10.5, -2], [10, 4.5], [-10, 6.5], [-8.2, 8.6], [8.4, 8.2]].forEach(([x, z], i) => world.add(tree(x, z, .9 + (i % 3) * .2, i + 1)));
  [[-6.3, 4.8], [-2.2, 6.4], [2.4, 6.6], [6.5, 6], [-11.2, -1.5], [11.5, 1]].forEach(([x, z], i) => world.add(bush(x, z, 1 + (i % 2) * .3, i + 4)));

  // Fener direkleri
  const lamps = [];
  [[-2.3, 10.2], [2.3, 10.2]].forEach(([x, z]) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, 2.6, 10), M.iron); pole.position.y = 1.3; g.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.18, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd27a, emissiveIntensity: .6 }));
    bulb.position.y = 2.7; g.add(bulb);
    const capm = new THREE.Mesh(new THREE.ConeGeometry(.26, .2, 12), M.iron); capm.position.y = 2.92; g.add(capm);
    g.position.set(x, 0, z); lamps.push(bulb);
  });

  // Bulutlar
  const clouds = [cloud(-14, 9, -12, 1.3), cloud(12, 11, -14, 1.6), cloud(2, 13, -20, 2)];
  clouds.forEach(c => scene.add(c));

  // Kilitli arsalar
  const plots = {
    firin: lotPlot(-6.8, -5.8, 4.2, 3.2, 'Fırın', 'yakında', .5),
    kutuphane: lotPlot(.6, -8.3, 4.4, 3, 'Kütüphane', 'yakında', 0),
    park: lotPlot(7.4, -5.2, 4, 3.2, 'Park', 'yakında', -.55),
  };
  Object.values(plots).forEach(p => world.add(p));

  // Fırın: arsada müşteri müşteri yükselen bina ve önündeki tezgâh
  const fp = plots.firin, firinParts = [];
  const fpart = (o) => { shadow(o); o.userData.base = o.scale.clone(); o.scale.setScalar(.0001); o.visible = false; fp.add(o); firinParts.push(o); return o; };
  const brickM = mat({ map: T.brick(), roughness: .9 }); brickM.map.repeat.set(2, 1.4);
  {
    const walls = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 2.2), brickM); box.position.y = 1.0; walls.add(box);
    const door = new THREE.Mesh(new THREE.BoxGeometry(.7, 1.3, .06), M.wood); door.position.set(.9, .65, 1.11); walls.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), M.brass); knob.position.set(1.12, .65, 1.15); walls.add(knob);
    walls.position.z = -.3; fpart(walls);
  }
  {
    const sh = new THREE.Shape(); sh.moveTo(-1.35, 0); sh.lineTo(1.35, 0); sh.lineTo(0, 1.0); sh.lineTo(-1.35, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 3.7, bevelEnabled: false }); geo.translate(0, 0, -1.85); geo.rotateY(Math.PI / 2);
    const tm = mat({ map: T.tiles(), roughness: .8 }); tm.map.repeat.set(.6, .6);
    const roof = new THREE.Mesh(geo, tm); roof.position.set(0, 2.0, -.3); fpart(roof);
  }
  {
    const sgn = new THREE.Mesh(new RoundedBoxGeometry(1.5, .42, .07, 2, .03),
      [M.wood, M.wood, M.wood, M.wood, mat({ map: T.label('FIRIN', { bg: '#6b3a1e', color: '#ffe7b0', size: 150, border: '#e8c06a' }), roughness: .6 }), M.wood]);
    sgn.position.set(-.5, 1.75, .85); fpart(sgn);
  }
  const chim = new THREE.Mesh(new THREE.BoxGeometry(.4, .9, .4), brickM); chim.position.set(-1.0, 2.6, -.8); fpart(chim);
  {
    const vit = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, .8, .08), M.wood); frame.position.set(-.5, 1.0, .84); vit.add(frame);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .66), new THREE.MeshPhysicalMaterial({ color: 0xffe2a8, emissive: 0xffb860, emissiveIntensity: .35, roughness: .1 }));
    glass.position.set(-.5, 1.0, .885); vit.add(glass);
    const loafM = new THREE.MeshPhysicalMaterial({ color: 0xc98a3c, roughness: .55, clearcoat: .3 });
    for (let i = 0; i < 4; i++) { const lf = new THREE.Mesh(new THREE.CapsuleGeometry(.06, .16, 6, 12), loafM); lf.rotation.z = Math.PI / 2; lf.position.set(-.9 + i * .26, .74, .95); vit.add(lf); }
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.3, .05, .2), M.wood); shelf.position.set(-.5, .66, .95); vit.add(shelf);
    fpart(vit);
  }
  {
    const aw = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.6, 20, 1, true, -Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ map: T.stripes('#2f8a4a'), roughness: .85, side: THREE.DoubleSide }));
    aw.rotation.z = Math.PI / 2; aw.scale.set(.35, 1, .55); aw.position.set(-.5, 1.6, .9); fpart(aw);
  }
  {
    const cart = new THREE.Group();
    const red = new THREE.MeshPhysicalMaterial({ color: 0xc8322a, roughness: .35, clearcoat: .8 });
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.0, .5, .6, 2, .05), red); body.position.y = .65; cart.add(body);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(.9, .45, .5), new THREE.MeshPhysicalMaterial({ color: 0xdff4ff, transparent: true, opacity: .35, roughness: .05 })); glass.position.y = 1.13; cart.add(glass);
    [-.38, .38].forEach(x => { const wh = new THREE.Mesh(new THREE.TorusGeometry(.17, .04, 8, 20), M.iron); wh.position.set(x, .2, .32); cart.add(wh); });
    cart.position.set(2.4, 0, 1.0); cart.rotation.y = -.4; fpart(cart);
  }
  const smokeFrom = new THREE.Object3D(); smokeFrom.position.set(-1.0, 3.15, -.8); fp.add(smokeFrom);
  // Fırın tezgâhı
  const counter = new THREE.Group(); counter.position.set(0, 0, 3.0); fp.add(counter);
  const ctop = new THREE.Mesh(new RoundedBoxGeometry(2.4, .1, 1.15, 2, .03), M.wood); ctop.position.y = 1.0; counter.add(ctop);
  [[-1.1, -.45], [1.1, -.45], [-1.1, .45], [1.1, .45]].forEach(([a, b]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.09, 1, .09), M.wood); l.position.set(a, .5, b); counter.add(l); });
  const cfront = new THREE.Mesh(new THREE.BoxGeometry(2.4, .5, .04), M.crate); cfront.position.set(0, .7, .57); counter.add(cfront);
  shadow(counter);

  // Tezgâh
  const stall = new THREE.Group();
  stall.position.set(-4.3, 0, 1.6); stall.rotation.y = .42; world.add(stall);
  const tableTop = new THREE.Mesh(new RoundedBoxGeometry(2.8, .1, 1.3, 2, .03), M.wood);
  tableTop.position.y = 1.0; stall.add(tableTop);
  [[-1.25, -.5], [1.25, -.5], [-1.25, .5], [1.25, .5]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.09, 1, .09), M.wood); leg.position.set(x, .5, z); stall.add(leg);
  });
  const front = new THREE.Mesh(new THREE.BoxGeometry(2.8, .5, .04), M.crate); front.position.set(0, .7, .62); stall.add(front);
  const tCrate = crate('tomato', 8, .78); tCrate.position.set(-.85, 1.05, .1); stall.add(tCrate);
  shadow(stall);
  const stake = sign('Pazar yeri', 'ilk görev', 1.2); stake.position.set(1.7, 0, .9); stall.add(stake);

  // Pazar yapısı (görev çözülünce kurulur)
  const pazar = new THREE.Group(); stall.add(pazar);
  const parts = [];
  const addPart = (o) => { o.userData.base = o.scale.clone(); o.scale.setScalar(.0001); o.visible = false; pazar.add(o); parts.push(o); return o; };
  [[-1.5, -.75], [1.5, -.75], [-1.5, .8], [1.5, .8]].forEach(([x, z]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 2.5, 10), M.wood);
    pole.position.set(x, 1.25, z); addPart(shadow(pole));
  });
  const awnGeo = new THREE.CylinderGeometry(1.0, 1.0, 3.3, 28, 1, true, -Math.PI / 2, Math.PI);
  const awnMat = new THREE.MeshStandardMaterial({ map: T.stripes(), roughness: .85, side: THREE.DoubleSide });
  awnMat.map.repeat.set(1, 1);
  const awn = new THREE.Mesh(awnGeo, awnMat);
  awn.rotation.z = Math.PI / 2; awn.scale.set(.45, 1, 1); awn.position.set(0, 2.5, 0);
  addPart(shadow(awn));
  const valance = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .22, 3), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xfff6ea : 0xe2412b, roughness: .8 }));
    f.rotation.x = Math.PI; f.position.set(-1.6 + i * .246, 2.4, .95); valance.add(f);
  }
  addPart(shadow(valance));
  const ps = new THREE.Mesh(new RoundedBoxGeometry(1.7, .5, .08, 2, .04),
    [M.wood, M.wood, M.wood, M.wood, new THREE.MeshStandardMaterial({ map: T.label('PAZAR', { bg: '#1f6f63', color: '#fff6e4', size: 150, border: '#e8c06a' }), roughness: .6 }), M.wood]);
  ps.position.set(0, 3.25, .1); addPart(shadow(ps));
  const c2 = crate('orange', 12, .7); c2.position.set(.9, 1.05, -.25); addPart(c2);
  const c3 = crate('eggplant', 6, .7); c3.position.set(2.0, .02, .2); c3.rotation.y = .3; addPart(c3);
  const c4 = crate('tomato', 14, .7); c4.position.set(-2.1, .02, .1); c4.rotation.y = -.2; addPart(c4);
  const ls = lightString(new THREE.Vector3(-1.5, 2.35, .85), new THREE.Vector3(1.5, 2.35, .85), 12, .25);
  addPart(ls);

  // Pazar büyüdükçe açılan ek tezgâhlar
  function extraStall(x, z, ry, colA, kinds) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; stall.add(g);
    const ps = [];
    const add = (o) => { shadow(o); o.userData.base = o.scale.clone(); o.scale.setScalar(.0001); o.visible = false; g.add(o); ps.push(o); return o; };
    const top = new THREE.Mesh(new RoundedBoxGeometry(2.4, .1, 1.2, 2, .03), M.wood); top.position.y = 1.0;
    const legs = new THREE.Group();
    [[-1.05, -.45], [1.05, -.45], [-1.05, .45], [1.05, .45]].forEach(([a, b]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(.09, 1, .09), M.wood); l.position.set(a, .5, b); legs.add(l); });
    add(legs); add(top);
    [[-1.3, -.7], [1.3, -.7], [-1.3, .75], [1.3, .75]].forEach(([a, b]) => { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, 2.4, 10), M.wood); pole.position.set(a, 1.2, b); add(pole); });
    const am = new THREE.MeshStandardMaterial({ map: T.stripes(colA), roughness: .85, side: THREE.DoubleSide });
    const aw = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.9, 28, 1, true, -Math.PI / 2, Math.PI), am);
    aw.rotation.z = Math.PI / 2; aw.scale.set(.42, 1, 1); aw.position.y = 2.4; add(aw);
    kinds.forEach((k, i) => { const c = crate(k, k === 'eggplant' ? 6 : 12, .68); c.position.set(-.75 + i * .8, 1.05, 0); add(c); });
    g.userData.parts = ps;
    return g;
  }
  const extra = [
    extraStall(3.4, -.9, -.15, '#2f8a4a', ['orange', 'tomato', 'eggplant']),
    extraStall(-3.3, -.4, .2, '#2f6fb0', ['eggplant', 'orange', 'tomato']),
  ];

  // İsim panosu
  const board = new THREE.Group();
  board.position.set(4.9, 0, -.4); board.rotation.y = -.5; world.add(board);
  [-1.6, 1.6].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 3.2, 10), M.wood); p.position.set(x, 1.6, 0); board.add(p); });
  const frame = new THREE.Mesh(new RoundedBoxGeometry(3.3, 2.3, .14, 3, .05), M.wood); frame.position.set(0, 1.95, 0); board.add(frame);
  const corkm = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 2.05), mat({ map: T.cork(), roughness: 1 }));
  corkm.position.set(0, 1.95, .075); board.add(corkm);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, .08, .5), M.wood); roof.position.set(0, 3.17, .05); roof.rotation.x = .25; board.add(roof);
  const title = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .32), new THREE.MeshStandardMaterial({ map: T.label('Sınıfımız', { w: 512, h: 110, size: 70, bg: '#fff6e4' }), roughness: .7 }));
  title.position.set(0, 3.42, .32); board.add(title);
  shadow(board);
  const cardsGroup = new THREE.Group(); cardsGroup.position.set(0, 1.95, .09); board.add(cardsGroup);

  return { firinParts, counter, smokeFrom, extra, world, plots, stall, tableTop, tCrate, pazar, parts, lights: ls.userData.bulbs, board, cardsGroup, lamps, clouds, stake };
}
