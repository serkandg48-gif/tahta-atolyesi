// Pıtır: mahallenin küçük yardımcı robotu. Süzülür, göz kırpar, isim kartı taşır.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildRobot(scene) {
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf7f4ee, roughness: .28, clearcoat: 1, clearcoatRoughness: .12 });
  const teal = new THREE.MeshPhysicalMaterial({ color: 0x14a3a0, roughness: .35, clearcoat: .8 });
  const coral = new THREE.MeshPhysicalMaterial({ color: 0xf0603f, roughness: .35, clearcoat: .8 });
  const screen = new THREE.MeshPhysicalMaterial({ color: 0x0c1418, roughness: .12, clearcoat: 1, metalness: .2 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x7ff7ff });
  const glowSoft = new THREE.MeshBasicMaterial({ color: 0x7ff7ff, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false });

  const root = new THREE.Group(); scene.add(root);
  const bob = new THREE.Group(); root.add(bob);
  const body = new THREE.Mesh(new RoundedBoxGeometry(.56, .5, .46, 5, .2), white); body.position.y = .35; bob.add(body);
  const belly = new THREE.Mesh(new THREE.CircleGeometry(.09, 32), coral); belly.position.set(0, .33, .232); bob.add(belly);
  const bellyRing = new THREE.Mesh(new THREE.TorusGeometry(.1, .012, 8, 32), teal); bellyRing.position.copy(belly.position); bob.add(bellyRing);

  const head = new THREE.Group(); head.position.y = .82; bob.add(head);
  const skull = new THREE.Mesh(new RoundedBoxGeometry(.72, .52, .52, 5, .22), white); head.add(skull);
  const face = new THREE.Mesh(new RoundedBoxGeometry(.58, .36, .06, 4, .1), screen); face.position.z = .24; head.add(face);
  const eyes = new THREE.Group(); eyes.position.z = .275; head.add(eyes);
  const eyeGeo = new THREE.CapsuleGeometry(.035, .07, 6, 12);
  const eL = new THREE.Mesh(eyeGeo, glow), eR = new THREE.Mesh(eyeGeo, glow);
  eL.position.set(-.12, .02, 0); eR.position.set(.12, .02, 0); eyes.add(eL, eR);
  const happyGeo = new THREE.TorusGeometry(.05, .016, 8, 20, Math.PI);
  const hL = new THREE.Mesh(happyGeo, glow), hR = new THREE.Mesh(happyGeo, glow);
  hL.position.set(-.12, 0, 0); hR.position.set(.12, 0, 0); hL.visible = hR.visible = false; eyes.add(hL, hR);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.04, .01, 6, 16, Math.PI), glow); mouth.rotation.z = Math.PI; mouth.position.set(0, -.09, 0); eyes.add(mouth);
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .07, 24), teal); ear.rotation.z = Math.PI / 2; ear.position.x = s * .38; head.add(ear);
  });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .18, 8), teal); ant.position.y = .33; head.add(ant);
  const antBall = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff8a5c, emissive: 0xff6a3c, emissiveIntensity: 1 })); antBall.position.y = .44; head.add(antBall);

  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * .3, .45, 0); bob.add(sh);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.045, .2, 6, 12), teal); arm.position.y = -.14; sh.add(arm);
    const hand = new THREE.Group(); hand.position.y = -.3; sh.add(hand);
    const palm = new THREE.Mesh(new THREE.SphereGeometry(.065, 18, 14), white); hand.add(palm);
    sh.rotation.z = s * .25;
    return { sh, hand };
  });
  const thr = new THREE.Mesh(new THREE.ConeGeometry(.16, .34, 24, 1, true), glowSoft); thr.rotation.x = Math.PI; thr.position.y = -.07; bob.add(thr);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.13, .02, 8, 30), glow); ring.rotation.x = Math.PI / 2; ring.position.y = .1; bob.add(ring);

  const beamMat = new THREE.MeshBasicMaterial({ color: 0x8ff9ff, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beamGeo = new THREE.ConeGeometry(.22, 1, 32, 1, true); beamGeo.translate(0, -.5, 0); beamGeo.rotateX(-Math.PI / 2);
  const beam = new THREE.Mesh(beamGeo, beamMat); beam.visible = false; scene.add(beam);

  root.traverse(m => { if (m.isMesh && m.material !== glowSoft && m.material !== glow) m.castShadow = true; });

  let mood = 'normal', blinkT = 2, yaw = 0, yawT = 0, armT = [0, 0], tiltT = 0;
  const eyeWorld = new THREE.Vector3();
  const api = {
    root, head, hand: arms[1].hand, handL: arms[0].hand,
    setMood(m) { mood = m; const h = m === 'happy'; eL.visible = eR.visible = !h; hL.visible = hR.visible = h; },
    face(p) { const d = p.clone().sub(root.position); yawT = Math.atan2(d.x, d.z); },
    faceYaw(y) { yawT = y; },
    arm(i, v) { armT[i] = v; },
    tilt(v) { tiltT = v; },
    beamOn(target) {
      if (!target) { beam.visible = false; return; }
      head.getWorldPosition(eyeWorld); eyeWorld.y += .02;
      const d = target.clone().sub(eyeWorld);
      beam.position.copy(eyeWorld); beam.scale.set(1, 1, d.length()); beam.lookAt(target); beam.visible = true;
    },
    update(dt, t) {
      bob.position.y = Math.sin(t * 2.4) * .05;
      bob.rotation.z = Math.sin(t * 1.3) * .03;
      let dy = yawT - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      yaw += dy * Math.min(1, dt * 5); root.rotation.y = yaw;
      head.rotation.z += (tiltT - head.rotation.z) * Math.min(1, dt * 6);
      arms.forEach((a, i) => { const s = i ? 1 : -1; const target = s * .25 - s * armT[i] * 2.6; a.sh.rotation.z += (target - a.sh.rotation.z) * Math.min(1, dt * 7); });
      blinkT -= dt;
      const k = blinkT < .12 ? Math.max(.1, Math.abs(blinkT - .06) / .06) : 1;
      if (blinkT < 0) blinkT = 2 + Math.random() * 3;
      eL.scale.y = eR.scale.y = mood === 'think' ? .55 : k;
      antBall.material.emissiveIntensity = .8 + Math.sin(t * 6) * .4;
      thr.scale.y = 1 + Math.sin(t * 20) * .08;
      ring.rotation.z = t * 3;
    },
  };
  return api;
}
