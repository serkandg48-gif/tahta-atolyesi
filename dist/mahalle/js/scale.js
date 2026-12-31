// Çift kefeli pazar terazisi: kefeler zincirle asılı, kol yay gibi salınarak dengeye gelir.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M } from './world.js';
import * as T from './tex.js';

const ARM = .62, DROP = .5, PAN_R = .27;

function chain(from, to, mat) {
  const g = new THREE.Group(), dir = to.clone().sub(from), len = dir.length(), n = Math.round(len / .035);
  const geo = new THREE.TorusGeometry(.011, .0035, 5, 10);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(geo, mat);
    l.position.copy(from).addScaledVector(dir, (i + .5) / n);
    l.quaternion.copy(q);
    if (i % 2) l.rotateY(Math.PI / 2);
    l.scale.set(1, 1.5, 1);
    g.add(l);
  }
  return g;
}

function panGroup() {
  const g = new THREE.Group();
  const pts = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(t * PAN_R, (t * t) * .07)); }
  pts.push(new THREE.Vector2(PAN_R + .012, .075));
  const dish = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshPhysicalMaterial({ color: 0xd9a443, metalness: 1, roughness: .22, side: THREE.DoubleSide, clearcoat: .5 }));
  dish.position.y = -DROP; g.add(dish);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(PAN_R + .008, .008, 8, 48), M.brass);
  rim.rotation.x = Math.PI / 2; rim.position.y = -DROP + .075; g.add(rim);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(.025, .006, 6, 14), M.brass); hook.position.y = -.01; g.add(hook);
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI * 2 / 3 + Math.PI / 6;
    g.add(chain(new THREE.Vector3(0, -.03, 0), new THREE.Vector3(Math.cos(a) * (PAN_R - .005), -DROP + .075, Math.sin(a) * (PAN_R - .005)), M.brass));
  }
  const tray = new THREE.Group(); tray.position.y = -DROP + .02; g.add(tray);
  g.userData.tray = tray;
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

export function weightMesh(text = '1 kg') {
  const pts = [[0, 0], [.072, 0], [.076, .01], [.076, .1], [.07, .11], [.03, .125], [.026, .15], [.042, .165], [.044, .185], [.03, .2], [0, .202]].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), M.brass); g.add(body);
  const lbl = new THREE.Mesh(new THREE.CylinderGeometry(.0765, .0765, .05, 40, 1, true, -.7, 1.4),
    new THREE.MeshStandardMaterial({ map: T.label(text, { w: 256, h: 96, bg: 'rgba(0,0,0,0)', color: '#5a3a0c', size: 70, r: 0 }), transparent: true, metalness: .6, roughness: .4 }));
  lbl.position.y = .055; lbl.rotation.y = Math.PI; g.add(lbl);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
  return g;
}

export function buildScale(parent) {
  const root = new THREE.Group(); parent.add(root);
  root.position.set(.4, 1.05, -.05);
  const base = new THREE.Mesh(new RoundedBoxGeometry(.95, .07, .34, 3, .025), M.iron); base.position.y = .035; root.add(base);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .08, 24), M.iron); plinth.position.y = .1; root.add(plinth);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(.03, .04, .78, 16), M.iron); post.position.y = .5; root.add(post);
  const fork = new THREE.Mesh(new THREE.BoxGeometry(.1, .08, .06), M.brass); fork.position.y = .9; root.add(fork);
  // gösterge yayı
  const dial = new THREE.Group(); dial.position.set(0, .9, -.04); root.add(dial);
  const arcGeo = new THREE.RingGeometry(.2, .23, 40, 1, Math.PI / 2 - .5, 1);
  const arc = new THREE.Mesh(arcGeo, new THREE.MeshStandardMaterial({ color: 0xf6ecd4, roughness: .6, side: THREE.DoubleSide })); dial.add(arc);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(.008, .05, .004), new THREE.MeshStandardMaterial({ color: 0x1d7a3a })); mid.position.set(0, .215, .003); dial.add(mid);
  for (let i = -4; i <= 4; i++) {
    if (!i) continue;
    const t = new THREE.Mesh(new THREE.BoxGeometry(.004, .022, .003), M.iron);
    const a = i * .11; t.position.set(Math.sin(a) * .215, Math.cos(a) * .215, .003); t.rotation.z = -a; dial.add(t);
  }
  // kol
  const beam = new THREE.Group(); beam.position.y = .92; root.add(beam);
  const barGeo = new THREE.CylinderGeometry(.018, .018, ARM * 2, 16); barGeo.rotateZ(Math.PI / 2);
  const bar = new THREE.Mesh(barGeo, M.brass); beam.add(bar);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(.04, 20, 14), M.brass); beam.add(hub);
  [-1, 1].forEach(s => {
    const end = new THREE.Mesh(new THREE.SphereGeometry(.026, 16, 12), M.brass); end.position.x = s * ARM; beam.add(end);
  });
  const needle = new THREE.Mesh(new THREE.ConeGeometry(.012, .23, 8), new THREE.MeshStandardMaterial({ color: 0x9a1b10, metalness: .3, roughness: .4 }));
  needle.position.y = .12; beam.add(needle);
  root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

  const L = panGroup(), R = panGroup();
  root.add(L, R);

  const st = { theta: 0, omega: 0, mL: 0, mR: 0, swingL: 0, swingR: 0 };
  const tmp = new THREE.Vector3();
  function update(dt) {
    dt = Math.min(dt, .5);
    const target = .3 * Math.tanh((st.mL - st.mR) / 260);
    const n = Math.max(2, Math.ceil(dt * 240));
    for (let k = 0; k < n; k++) {
      const h = dt / n;
      const acc = 26 * (target - st.theta) - 2.6 * st.omega;
      st.omega += acc * h; st.theta += st.omega * h;
    }
    st.theta = Math.max(-.34, Math.min(.34, st.theta));
    beam.rotation.z = st.theta;
    // kefeler: kol uçlarına asılı, dikey kalır, hafif sallanır
    const c = Math.cos(st.theta), s = Math.sin(st.theta);
    L.position.set(-ARM * c, beam.position.y - ARM * s, 0);
    R.position.set(ARM * c, beam.position.y + ARM * s, 0);
    st.swingL += (-st.omega * .25 - st.swingL) * Math.min(1, dt * 3);
    st.swingR += (-st.omega * .25 - st.swingR) * Math.min(1, dt * 3);
    L.rotation.z = st.swingL; R.rotation.z = st.swingR;
  }
  update(0);
  return {
    root, beam, L, R, st, update, ARM,
    kick(v) { st.omega += v; },
    settled() { return Math.abs(st.omega) < .03 && Math.abs(st.theta) < .012; },
    trayWorld(side, out = tmp) { return (side === 'L' ? L : R).userData.tray.getWorldPosition(out); },
  };
}

export const SLOTS = [[0, 0], [.13, 0], [-.13, 0], [0, .13], [0, -.13], [.09, .09], [-.09, -.09], [.09, -.09], [-.09, .09]];

export function jarMesh() {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xe39a1c, roughness: .12, clearcoat: 1, transparent: true, opacity: .88 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .17, 32), glass); body.position.y = .085; g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(.062, .072, .025, 32), glass); neck.position.y = .18; g.add(neck);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.068, .068, .03, 32), new THREE.MeshStandardMaterial({ color: 0xc8322a, roughness: .5 })); lid.position.y = .205; g.add(lid);
  const lbl = new THREE.Mesh(new THREE.CylinderGeometry(.0765, .0765, .07, 32, 1, true, -.8, 1.6),
    new THREE.MeshStandardMaterial({ map: T.label('BAL', { w: 256, h: 128, bg: '#fff3d6', color: '#7a4a0c', size: 80, r: 10 }), roughness: .7 }));
  lbl.position.y = .09; lbl.rotation.y = Math.PI; g.add(lbl);
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return g;
}
