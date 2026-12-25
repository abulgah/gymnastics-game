// The gymnast: loads her, dresses her, and puts her in a pose. A pose is a short list of joint angles in degrees, so any two can be blended.
import * as THREE from 'three'; import { lit } from './light.js'; import { Nature } from './nature.js'; import { steady } from '/shared/steady.js'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { clone } from 'three/addons/utils/SkeletonUtils.js';
const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
// loose: hands that aren't doing anything (1), palms in, fingers half closed. show: hands and arms the way a gymnast presents them (1), or just hands (0). curl: rounding the back. hip, knee, elbow: bend. ankle: 60 is pointed toes. arm: 0 by her sides, 90 in front, 180 by her ears. *Out: sideways.
export const ZERO = { curl: 0, side: 0, head: 0, hipL: 0, hipR: 0, outL: 3, outR: 3, kneeL: 2, kneeR: 2, ankL: 0, ankR: 0, armL: 0, armR: 0, armOutL: 8, armOutR: 8, elbL: 8, elbR: 8, grip: 12, show: 0, loose: 0, hipTurn: 0, hipDrop: 0, topTurn: 0 };
export const pose = (o) => { const p = { ...ZERO }; for (const k in o) if (k in p) p[k] = o[k]; else for (const s of 'LR') p[k + s] = o[k]; return p; };
export const mix = (a, b, k) => { const o = {}; for (const n in ZERO) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
export const POSES = {
  stand: pose({ loose: 1 }), easy: pose({ curl: 2, side: 1.5, armL: 3, armR: 9, armOutL: 5, armOutR: 7, elbL: 14, elbR: 24, kneeL: 1, kneeR: 13, hipL: -1, hipR: 8, outL: -1.5, outR: 5, ankR: -4, grip: 30, loose: 1 }), salute: pose({ curl: -10, arm: 164, armOut: 22, elb: 9, head: -10, out: 1, grip: 4, show: 1 }), ready: pose({ curl: -3, head: -3, arm: 167, armOut: 14, elb: 7, out: 1, grip: 5, show: 1 }),
  // What she shows the judges: weight on one leg, the other foot pointed in front, ribs lifted, chin up, arms a wide soft curve.
  present: pose({ curl: -8, side: 1.5, head: -5, arm: 160, armOut: 33, elb: 5, grip: 4, show: 1, hipL: -3, kneeL: 0, ankL: -3, hipR: 17, kneeR: 5, ankR: 46, outL: 1, outR: 2 }),
  straight: pose({ curl: -3, arm: 170, armOut: 8, elb: 4, ank: 60, knee: 0, out: 0 }), tight: pose({ curl: 5, arm: 62, armOut: 10, elb: 105, ank: 60, knee: 0, out: 0, hip: 3 }),
  open: pose({ curl: 6, hip: 14, arm: 120, armOut: 32, elb: 6, ank: 42, knee: 3, out: 1 }), tuck: pose({ curl: 62, hip: 128, knee: 138, arm: 78, armOut: 9, elb: 48, ank: 52, head: 22, out: 5, grip: 50 }),
  pike: pose({ curl: 58, hip: 118, knee: 2, arm: 104, armOut: 7, elb: 10, ank: 60, head: 16, out: 0, grip: 40 }), hands: pose({ curl: -8, hip: -6, arm: 178, armOut: 9, elb: 3, ank: 60, knee: 0, head: -26, out: 0, grip: -8 }),
  reach: pose({ curl: -10, hip: -16, arm: 165, armOut: 9, elb: 4, ank: 55, knee: 4, head: -20, grip: 0 }), punch: pose({ curl: 4, hip: 22, knee: 34, arm: 130, armOut: 14, elb: 14, ank: 5 }),
  absorb: pose({ curl: 26, hip: 84, knee: 88, ank: -26, arm: 82, armOut: 22, elb: 10, head: -8, out: 8 }), sit: pose({ curl: 26, hip: 82, knee: 34, ank: 35, arm: -38, armOut: 26, elb: 10, head: -4, out: 9 }), proud: pose({ curl: -9, arm: 158, armOut: 32, elb: 9, head: -11, out: 2, grip: 4, show: 1 }),
};
const HAND = -55, HANG = -20, WHITE = new THREE.Color('#fff'), deep = (c) => { const l = 0.3 * c.r + 0.6 * c.g + 0.1 * c.b; return Math.min(1, Math.max(0, (0.3 - l) / 0.24)); }, down = V(0, -1), qa = Q(), qb = Q(), va = V(), vb = V();
export class Gymnast {
  static async load(look = {}) {
    const art = (n, more) => new THREE.TextureLoader().loadAsync(`assets/girl/${n}`).then((t) => { t.flipY = false; t.anisotropy = 8; return Object.assign(t, more); }), [g, at, ...pics] = await Promise.all([new GLTFLoader().loadAsync('models/gymnast.glb'), fetch('models/gymnast.json').then((r) => r.json()), art('skin_a.jpg'), art('skin_b.jpg'), art('hair.jpg'), art('hair_a.png'), art('lash.png'), art('eye.jpg'), art('face.jpg'), art('face_hair.jpg'), art('face_nor.jpg'), art('scalp.jpg'), art('scalp_nor.jpg'), ...['head_c', 'head_n', 'body_c', 'body_n'].map((n) => art(n + '.webp', { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: /_c$/.test(n) ? THREE.SRGBColorSpace : THREE.NoColorSpace }))]), [star, sat] = await Promise.all([new GLTFLoader().loadAsync('models/athlete.glb'), fetch('models/athlete.json').then((r) => r.json())]), [clips, people] = await Promise.all(['moves', 'people'].map((n) => fetch(`models/${n}.json`).then((r) => r.json()))); Object.assign(clips.clips, people.clips); PICS.forEach((n, i) => { ART[n].value = pics[i]; }); for (const c of Object.values(clips.clips)) { const b = Uint8Array.from(atob(c.q), (x) => x.charCodeAt(0)); c.data = steady(Float32Array.from(new Int16Array(b.buffer), (v) => v / 32767), c.n, clips.bones); } for (const scene of [g.scene, star.scene]) scene.traverse((o) => { const G = o.geometry; if (G?.attributes.color) { G.setAttribute('mask', G.attributes.color); G.deleteAttribute('color'); } }); const raw = clone(g.scene), girl = new Gymnast(star.scene, sat, look); girl.clips = clips; girl.another = (l) => { const x = new Gymnast(clone(raw), at, l); x.clips = clips; x.parts.gems.visible = false; return x; }; return girl;
  }
  constructor(scene, at, look) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.add(scene); scene.updateMatrixWorld(true); this.scene = scene; this.b = {}; this.rest = {}; this.dir = {}; this.d = {};
    scene.traverse((o) => { if (o.isBone) this.b[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; (this.parts ??= {})[o.name] = o; o.material = dress(o.material.name, at, look, o.name); if (o.material.name === 'lash' || o.name === 'gems') o.castShadow = false; } });
    for (const n in this.b) { this.rest[n] = this.b[n].getWorldQuaternion(Q()); this.d[n] = Q(); }
    const p = (n) => this.b[n].getWorldPosition(V()); this.hipsY = p('hips').y; this.from = p('hips');
    for (const s of 'LR') for (const [a, b] of [['arm', 'fore'], ['fore', 'hand'], ['hand', 'base3'], ['leg', 'shin'], ['shin', 'foot'], ['foot', 'toes']]) this.dir[a + s] = p(b + s).sub(p(a + s)).normalize();
    for (const s of 'LR') for (const q of '2345') this.dir['base' + q + s] = p('tip' + q + s).sub(p('base' + q + s)).normalize(); this.tail = Object.keys(this.b).filter((n) => /^tail/.test(n)).sort(); this.along = p('tail1').sub(p('tail0')).normalize(); this.link = p('tail1').distanceTo(p('tail0')); this.face = {}; this.want = {}; this.gaze = V(); this.blink = 2; this.dart = 1; this.style(look.style ?? 'bun');
    this.toDown = {}; for (const n in this.dir) this.toDown[n] = Q().setFromUnitVectors(this.dir[n], /foot/.test(n) ? V(0, -0.35, 0.94).normalize() : down);
    for (const o of Object.values(this.parts)) if (o.material.userData.scan) this.tint(o.material, look); this.now = { ...POSES.stand }; this.set(this.now);
  }
  // Leotard, skin, hair: colours and a pattern. Hair up in a bun, down in a ponytail, or braided.
  wear(l) { for (const o of Object.values(this.parts)) { const m = o.material, u = m.userData.u; if (m.name === 'suit') { u.uA.value.set(l.main ?? LOOK.main); u.uB.value.set(l.trim ?? LOOK.trim); u.uC.value.set(l.legs ?? LOOK.legs); u.uAcc.value.set(l.accent ?? LOOK.accent); u.uKind.value = l.cut ?? 0; m.sheenColor.set('#8f97ab'); if (l.cut === 4) m.sheenColor.copy(u.uA.value).multiplyScalar(0.5); /* a pale sheen turns deep red pink under the lamps */ } if (m.name === 'gems') { u.uKind.value = l.cut ?? 0; m.color.set(l.trim ?? LOOK.trim).lerp(WHITE, 0.55); } if (m.name === 'skin') { m.color.set(l.skin ?? LOOK.skin); u.uB.value.set(l.hair ?? LOOK.hair); u.uDeep.value = deep(m.color); u.uSpots.value = l.freckles ?? 0; } if (m.userData.scan) this.tint(m, l); if (m.name === 'eye') u.uB.value.set(l.eye ?? LOOK.eye); if (m.name === 'hair') m.color.set(l.hair ?? LOOK.hair); if (m.name === 'tie') m.color.set(l.tie ?? l.trim ?? LOOK.tie); } this.shape = l.face ?? {}; this.style(l.style ?? 'bun'); }
  // Her pictures are already the right colours: a chosen skin or hair colour is how far to move them from there.
  tint(m, l) { const u = m.userData.u, d = this.d_ ??= [new THREE.Color(LOOK.skin), new THREE.Color().setRGB(...m.userData.scan, THREE.SRGBColorSpace)], s = new THREE.Color(l.skin ?? LOOK.skin), h = new THREE.Color(l.hair ?? LOOK.hair); u.uSkinT.value.set(s.r / d[0].r, s.g / d[0].g, s.b / d[0].b); u.uHairT.value.set(h.r / d[1].r, h.g / d[1].g, h.b / d[1].b); m.color.set('#fff'); }
  style(id) { const P = this.parts, on = { bun: ['bun', 'wind', 'tie'], pony: ['pony', 'band', 'scalp'], braid: ['braid', 'tie2', 'band', 'scalp'] }; for (const k in on) on[k] = on[k].filter((n) => P[n]); this.hair = on[id] ? id : 'bun'; const all = new Set(Object.values(on).flat()); for (const n of all) P[n].visible = on[this.hair].includes(n); }
  // How she feels, as a mix of faces. It settles in rather than snapping.
  feel(w = {}) { this.want = w; }
  // Everything that never stops: blinking, small eye movements, the face easing, and hair that follows her head.
  alive(dt) {
    this.beat = (this.beat ?? 0) + 1;
    dt = Math.min(dt, 0.05); (this.nature ??= new Nature(this)).step(dt); this.scene.getWorldQuaternion(qb); const inv = qb.clone().invert(), hd = this.b.head.getWorldQuaternion(Q()).premultiply(inv).multiply(qa.copy(this.rest.head).invert()); this.d.head.copy(hd);
    if ((this.blink -= dt) < -0.17) this.blink = 1.6 + Math.random() * 3.6; if ((this.dart -= dt) < 0) { this.dart = 0.6 + Math.random() * 2; this.goal = V((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 5); } const look = this.goal ?? V(); this.gaze.lerp(this.eyes ?? look, 1 - Math.exp(-dt * 26)); for (const s of 'LR') this.put('look' + s, hd.clone().multiply(Q().setFromAxisAngle(Y, this.gaze.x * D)).multiply(Q().setFromAxisAngle(X, -this.gaze.y * D)), 'head');
    const w = { ...this.want }, k = 1 - Math.exp(-dt * 7); for (const n of ['smile', 'grin', 'open', 'sad', 'up', 'focus']) this.face[n] = (this.face[n] ?? 0) + ((w[n] ?? 0) - (this.face[n] ?? 0)) * k; this.face.blink = Math.max(w.blink ?? 0, 0.1, this.blink < 0 ? Math.sin((-this.blink / 0.17) * Math.PI) : 0); for (const n of ['face', 'brows', 'lashes', 'teeth', 'eyeL', 'eyeR']) { const o = this.parts[n], d = o?.morphTargetDictionary; if (d) for (const q in d) o.morphTargetInfluences[d[q]] = this.face[q] ?? (this.shape?.[q] ?? 0) * 0.75; }
    if (this.parts.teeth) this.parts.teeth.visible = this.face.grin + this.face.open > 0.08; if (this.hair !== 'bun') this.swing(dt, hd, inv);
  }
  swing(dt, hd, inv) {
    const n = this.tail.length, L = this.link * this.root.scale.x, root = this.b.tail0.getWorldPosition(V()), P = (this.rope ??= []); if (!P.length || P[0].distanceTo(root) > 0.6) { const out = this.along.clone().applyQuaternion(hd).applyQuaternion(qb); this.rope = P; P.length = 0; for (let i = 0; i <= n; i++) P.push(root.clone().addScaledVector(out, Math.min(i, 1) * L).add(V(0, -Math.max(0, i - 1) * L))); this.old = P.map((p) => p.clone()); }
    const head = this.b.head.getWorldPosition(V()).add(V(0, 0.055, 0.012).applyQuaternion(hd).applyQuaternion(qb).multiplyScalar(this.root.scale.x)), back = this.b.chest.getWorldPosition(V()).lerp(this.b.neck.getWorldPosition(V()), 0.45), first = this.along.clone().applyQuaternion(hd).applyQuaternion(qb), N = Math.max(1, Math.round(dt / 0.008)), h = dt / N;
    for (let c = 0; c < N; c++) { for (let i = 1; i <= n; i++) { const p = P[i], v = va.copy(p).sub(this.old[i]); this.old[i].copy(p); p.addScaledVector(v, Math.exp(-h * 3.2)); p.y -= 9.81 * h * h; } P[0].lerp(root, (c + 1) / N); P[1].lerp(va.copy(P[0]).addScaledVector(first, L), 0.35);
      for (let q = 0; q < 4; q++) for (let i = 1; i <= n; i++) { const a = P[i - 1], p = P[i], g = va.copy(p).sub(a), l = g.length() || 1; if (i === 1) p.addScaledVector(g, L / l - 1); else { a.addScaledVector(g, i > 1 ? -(L / l - 1) * 0.35 * (i > 2 ? 1 : 0) : 0); p.addScaledVector(g, (L / l - 1) * (i > 2 ? 0.65 : 1)); } for (const [at, r] of [[head, 0.112], [back, 0.098]]) { const e = va.copy(p).sub(at), m = e.length(), R = r * this.root.scale.x; if (m < R) p.addScaledVector(e, R / m - 1); } } }
    let up = 'head'; for (let i = 0; i < n; i++) { const dir = va.copy(P[i + 1]).sub(P[i]).applyQuaternion(inv).normalize(), rest = vb.copy(this.along).applyQuaternion(hd); this.put(this.tail[i], qa.setFromUnitVectors(rest, dir).clone().multiply(hd), up); up = this.tail[i]; }
  }
  // Turns a joint: `delta` is how far the bone has turned from how she was modelled, seen from her own front.
  put(n, delta, parent) { this.d[n].copy(delta); this.b[n].quaternion.copy(this.rest[parent]).premultiply(this.d[parent]).invert().multiply(delta).multiply(this.rest[n]); }
  // How her hips sit between her legs and her back: turned (left side back) and tipped (left side up), in degrees. Square unless a pose says otherwise.
  level(turn = 0, tip = 0) { this.d.hips.setFromAxisAngle(Y, turn * D).multiply(Q().setFromAxisAngle(Z, tip * D)); this.b.hips.quaternion.copy(this.d.hips).multiply(this.rest.hips); }
  set(p) {
    this.now = p; const t = (a, b) => Q().setFromAxisAngle(a, b * D), f = {}; f.spine = t(X, p.curl * 0.42).multiply(t(Z, p.side * 0.5)); f.chest = t(X, p.curl * 0.85).multiply(t(Z, p.side)); if (p.turnTop) { f.spine.premultiply(t(Y, p.turnTop * 0.4)); f.chest.premultiply(t(Y, p.turnTop)); } f.neck = f.chest.clone().multiply(t(X, p.head * 0.5)); f.head = f.chest.clone().multiply(t(X, p.head)); if (p.topTurn) { /* shoulders turn against the hips, and her eyes stay ahead */ f.spine.premultiply(t(Y, p.topTurn * 0.35)); f.chest.premultiply(t(Y, p.topTurn)); f.neck.premultiply(t(Y, p.topTurn * 0.4)); } this.level(p.hipTurn, p.hipDrop);
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1; f['up' + s] = Math.min(1, Math.max(0, (p['arm' + s] - 60) / 120)); f['arm' + s] = f.chest.clone().multiply(t(X, -p['arm' + s])).multiply(t(Z, o * p['armOut' + s])); f['fore' + s] = f['arm' + s].clone().multiply(t(X, -p['elb' + s])); if (p.show) f['fore' + s].multiply(t(Z, -o * 7 * p.show)); /* the arm's a curve, not a stick */
      f['leg' + s] = t(X, -p['hip' + s]).multiply(t(Z, o * p['out' + s])); f['shin' + s] = f['leg' + s].clone().multiply(t(X, p['knee' + s])); f['foot' + s] = f['shin' + s].clone().multiply(t(X, p['ank' + s])); f['toe' + s] = Math.max(0, p['ank' + s]) * 0.35;
    } this.frames(f, p.grip, p.show ?? 0, p.loose ?? 0);
  }
  // A joint turned half as far as the limb. Arms and legs go up by the front or the side, never through her back, and that
  // picks which half. When it could be either, it stays with the half it was on.
  halfway(n, from, to, up, o) {
    const r = this.d[from].clone().invert().multiply(this.d[to]), sure = r.w - r.x + o * r.z; if (sure < 0) r.set(-r.x, -r.y, -r.z, -r.w);
    const h = Q().set(r.x, r.y, r.z, r.w + 1).normalize(), was = (this.half ??= {})[n]; if (was && Math.abs(sure) < 1.35) { const g = Q().set(-r.x, -r.y, -r.z, 1 - r.w).normalize(); if (Math.abs(g.dot(was)) > Math.abs(h.dot(was))) h.copy(g); }
    if (was && Math.abs(h.dot(was)) < 0.94) h.copy(qb.copy(was).slerp(h, 0.3));   // right round and over the top: ease across
    this.half[n] = h; this.put(n, this.d[from].clone().multiply(h), up);
  }
  // The middle of whatever a closed hand is holding: just under the knuckles, on the palm side.
  palm(s) { const k = this.at('base3' + s), u = k.clone().sub(this.at('hand' + s)).normalize(), n = this.at('tip3' + s).sub(k); n.addScaledVector(u, -n.dot(u)).normalize(); return k.addScaledVector(n, 0.036).addScaledVector(u, 0.012); }
  // Every joint from a set of frames. A frame's own down points along the limb and its X is the hinge.
  // show: the fingers of a gymnast. Long, the first one lifted, the middle one lowest, the thumb coming in under it, the wrist finishing the line.
  // `loose`: the hand of someone who isn't thinking about it. Each finger a little more closed than the one before, the thumb lying along the first.
  frames(f, grip, show = 0, loose = 0) { this.easy = loose;
    this.f = f; this.grip = grip;
    for (const [n, up] of [['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck']]) this.put(n, f[n], up);
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1, T = this.toDown; this.put('shoulder' + s, f.chest.clone().multiply(Q().setFromAxisAngle(Z, o * f['up' + s] * 24 * D)), 'chest'); this.put('arm' + s, f['arm' + s].clone().multiply(T['arm' + s]), 'shoulder' + s); this.put('fore' + s, f['fore' + s].clone().multiply(T['fore' + s]), 'arm' + s); this.halfway('cap' + s, 'chest', 'arm' + s, 'shoulder' + s, o);
      const bent = loose * Math.min(1, Math.max(0, (f['arm' + s].angleTo(f['fore' + s]) / D - 35) / 40)), hang = HANG + 48 * bent; /* elbows bent, as in a run: thumbs up, palms in, fingers closed a little */
      const hand = f['fore' + s].clone().multiply(Q().setFromAxisAngle(Y, o * (HAND + (hang - HAND) * loose - (26 + 42 * f['up' + s]) * show) * D)); if (loose) hand.multiply(Q().setFromAxisAngle(Z, -o * 6 * loose * D)); if (show) hand.multiply(Q().setFromAxisAngle(Z, -o * 30 * show * D)); this.put('hand' + s, hand.clone().multiply(T['hand' + s]), 'fore' + s); this.put('twist' + s, f['fore' + s].clone().multiply(Q().setFromAxisAngle(Y, o * (HAND + (hang - HAND) * loose) * 0.5 * D)).multiply(T['fore' + s]), 'fore' + s);
      for (const q of '2345') { const n = +q, bend = (grip * 0.52 + (n - 2) * 1.6 + 3) * (1 - loose) + (14 + 6 * (n - 2) + 36 * bent) * loose + show * [-27, 2, 7, -7][n - 2], fan = Q().setFromAxisAngle(X, o * (3.4 - n) * ((this.fan ?? 2.2) * (1 - 0.9 * loose) + 6.4 * show) * D), base = hand.clone().multiply(fan).multiply(Q().setFromAxisAngle(Z, -o * bend * D)); this.put('base' + q + s, base.clone().multiply(T['base' + q + s]), 'hand' + s); this.put('tip' + q + s, base.multiply(Q().setFromAxisAngle(Z, -o * ((grip * 1.4 + 5) * (1 - loose) + (30 + 6 * (n - 2) + 38 * bent) * loose + show * [-3, 7, 10, 4][n - 2]) * D)).multiply(T['base' + q + s]), 'base' + q + s); }
      const th = hand.clone().multiply(Q().setFromAxisAngle(X, o * ((4 + Math.max(0, grip) * 0.5) * (1 - loose) + 2 * loose - 6 * show) * D)).multiply(Q().setFromAxisAngle(Z, -o * (grip * 0.35 * (1 - loose) - 42 * loose + 24 * show) * D)); this.put('thumb' + s, th.clone().multiply(T['hand' + s]), 'hand' + s); this.put('tip1' + s, th.multiply(Q().setFromAxisAngle(Z, -o * (grip * 0.5 * (1 - loose) + 18 * loose) * D)).multiply(T['hand' + s]), 'thumb' + s);
      this.put('leg' + s, f['leg' + s].clone().multiply(T['leg' + s]), 'hips'); this.halfway('seat' + s, 'hips', 'leg' + s, 'hips', o); this.put('shin' + s, f['shin' + s].clone().multiply(T['shin' + s]), 'leg' + s); this.put('foot' + s, f['foot' + s], 'shin' + s); this.put('toes' + s, f['foot' + s].clone().multiply(Q().setFromAxisAngle(X, f['toe' + s] * D)), 'foot' + s);
    }
  }
  // A recorded move, `t` seconds in. Sets the joints; returns how her hips are turned (from where the move began) and how high they are.
  // A second time and a weight mix two moments of the same recording, which is how a walk loops without a hitch.
  clip(name, t, t2 = 0, w2 = 0, chin = 0) {
    this.level();
    const c = this.clips.clips[name], part = (x) => Math.min(c.n - 1.001, Math.max(0, x * this.clips.rate)), B = this.clips.bones, frame = (u, b) => { const i = Math.floor(u), k = u - i; const a = c.data, w = B.length + 1, p = (i * w + b) * 4, q = p + w * 4; return new THREE.Quaternion(a[p], a[p + 1], a[p + 2], a[p + 3]).slerp(qa.set(a[q], a[q + 1], a[q + 2], a[q + 3]), k); }, u = part(t), i = Math.floor(u), k = u - i, at = (b) => (w2 > 0 ? frame(u, b).slerp(frame(part(t2), b), w2) : frame(u, b)), f = {}; B.forEach((n, b) => (f[n] = at(b + 1))); if (chin) for (const n of ['neck', 'head']) f[n].multiply(Q().setFromAxisAngle(X, -chin * D * (n === 'head' ? 1 : 0.5)));
    for (const s of 'LR') { const a = va.set(0, -1, 0).applyQuaternion(qb.copy(f.chest).invert().multiply(f['arm' + s])); f['up' + s] = Math.min(1, Math.max(0, (a.y + 0.5) / 1.4)); f['toe' + s] = 8; } { const swing = this.hand === 26 || name === 'walk'; this.frames(f, this.hand ?? 6, this.hand == null && !swing ? 0.7 : 0, swing && !/clap|cheer/.test(name) ? 0.9 : 0); } this.hand = null; return { body: at(0).normalize(), y: c.y[i] + (c.y[i + 1] - c.y[i]) * k };
  }
  // A recording that goes round and round, like breathing or clapping: its last part melts into its first.
  round(name, t, over = 0.4) { this.hand = 26; const L = this.clips.clips[name], T = (L.n - 1.01) / this.clips.rate - over, u = ((t % T) + T) % T; return this.clip(name, u, u + T, u < over ? 1 - u / over : 0); }
  // Walking. `u` counts footfalls, left on the even ones, the same way running does.
  walk(u) { const A = 15, N = 35, x = ((25 + u * N / 2) % N + N) % N, r = this.clips.rate; return this.clip('walk', (A + x) / r, (A + x - N) / r, x > N - 9 ? (x - N + 9) / 9 : 0, 17); }
  // Remember exactly how she is now, and ease from it into whatever comes next. This is what keeps one movement running into another.
  names() { return (this.list ??= Object.keys(this.b).filter((n) => !/^(tail|look)/.test(n))); }
  freeze(a = new Float32Array(this.names().length * 4 + 11)) { let n = 0; for (const q of [this.root.quaternion, this.body.quaternion, ...this.names().map((k) => this.b[k].quaternion)]) { a[n++] = q.x; a[n++] = q.y; a[n++] = q.z; a[n++] = q.w; } a[n++] = this.root.position.x; a[n++] = this.root.position.y; a[n] = this.root.position.z; return a; }
  thaw(a, k = 1, joints = false) { let n = 0; for (const q of [this.root.quaternion, this.body.quaternion, ...this.names().map((m) => this.b[m].quaternion)]) { const skip = joints && n < 8; qa.set(a[n], a[n + 1], a[n + 2], a[n + 3]); n += 4; if (!skip) k === 1 ? q.copy(qa) : q.slerp(qa, k); } if (!joints) this.root.position.lerp(va.set(a[n], a[n + 1], a[n + 2]), k); this.root.updateMatrixWorld(true); }
  // Hips at (x, y, z), facing `turn`, tipped forward by `angle` and twisted by `twist` (radians).
  place(x, y, z, turn, angle = 0, twist = 0, tilt = 0) { this.root.position.set(x, y, z); this.root.rotation.set(0, turn, 0); this.body.quaternion.setFromAxisAngle(X, angle); if (tilt) this.body.quaternion.multiply(qb.setFromAxisAngle(Z, tilt)); this.body.quaternion.multiply(qb.setFromAxisAngle(Y, twist)); this.scene.position.copy(this.from).negate(); this.root.updateMatrixWorld(true); }
  at(n, to = V()) { return this.b[n].getWorldPosition(to); }
  // Solve in the current bend plane. Keep the hand or shoe orientation and
  // bound the correction so a missed contact never stretches the skeleton.
  reach(s, arm, offset, most = arm ? .075 : .10) {
    if (offset.lengthSq()<1e-8) return;
    const [upper, lower, end]=(arm?['arm','fore','hand']:['leg','shin','foot']).map(k=>this.b[k+s]);
    const a=upper.getWorldPosition(V()), b=lower.getWorldPosition(V()), c=end.getWorldPosition(V());
    const axis=c.clone().sub(a).normalize(), pole=b.clone().sub(a);
    pole.addScaledVector(axis,-axis.dot(pole));
    // Dead straight there's no bend to follow: knees would go forward and elbows back.
    if (pole.lengthSq()<1e-7) { const n=(arm?'arm':'leg')+s; pole.set(0,0,arm?-1:1).applyQuaternion(upper.getWorldQuaternion(Q()).multiply(this.rest[n].clone().invert()).multiply(this.toDown[n].clone().invert())); pole.addScaledVector(axis,-axis.dot(pole)); if (pole.lengthSq()<1e-6) return; }
    const l=a.distanceTo(b), r=b.distanceTo(c);
    const goal=c.clone().add(offset.clone().clampLength(0,most)).sub(a);
    const d=THREE.MathUtils.clamp(goal.length(),Math.abs(l-r)+.00001,l+r-.00001);
    goal.normalize();
    pole.applyQuaternion(Q().setFromUnitVectors(axis,goal)).normalize();
    const along=(l*l-r*r+d*d)/(2*d);
    const joint=goal.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)));
    const orient=end.getWorldQuaternion(Q());
    const aim=(bone,from,to)=>{
      const global=bone.getWorldQuaternion(Q());
      const delta=Q().setFromUnitVectors(from.normalize(),to.normalize());
      bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(delta).multiply(global));
      bone.updateMatrixWorld(true);
    };
    aim(upper,b.sub(a),joint.clone());
    aim(lower,end.getWorldPosition(V()).sub(lower.getWorldPosition(V())),goal.multiplyScalar(d).sub(joint));
    end.quaternion.copy(lower.getWorldQuaternion(Q()).invert().multiply(orient));
    end.updateMatrixWorld(true);
  }
  gripRail(at) {
    const mid=this.palm('L').add(this.palm('R')).multiplyScalar(.5);
    this.root.position.x+=at.x-mid.x;
    this.root.position.y+=at.y-mid.y;
    this.root.updateMatrixWorld(true);
    for(const s of 'LR') {
      const p=this.palm(s);
      this.reach(s,true,V(at.x-p.x,at.y-p.y,0));
    }
  }
  // Lays a hand flat on the floor as she puts weight on it: the wrist bends back, the palm goes down and the fingers point the way she's going. The higher her wrist, the less it bends, so the fingers touch first and the heel of the hand last.
  // Her wrists take a moment to get there and back: `dt` is given every frame, with `much` at 0 when her hands have nothing to press on.
  press(floor, much = 1, dt = 0) {
    for (const s of 'LR') {
      const hand = this.b['hand' + s], st = ((this.wrist ??= {})[s] ??= { a: Q(), b: Q() }), to = this.flat(s, floor, much), own = hand.quaternion.clone(), want = to ? to.multiply(own.clone().invert()) : Q(); if (want.w < 0) want.set(-want.x, -want.y, -want.z, -want.w);
      if (this.beat - (st.beat ?? -9) > 1 || !(dt > 0)) { st.a.copy(want); st.b.copy(want); } else { const e = 1 - Math.exp(-dt / 0.032); st.a.slerp(want, e); st.b.slerp(st.a, e); } st.beat = this.beat;
      if (Math.abs(st.b.w) < 0.999999) { hand.quaternion.copy(st.b).multiply(own); hand.updateMatrixWorld(true); }
    }
  }
  // How a hand would have to sit on her wrist to lie flat on the floor, or null when it's nowhere near.
  flat(s, floor, much) {
    const hand = this.b['hand' + s], w = this.at('hand' + s), h = w.y - floor; if (much <= 0 || h > 0.2 || h < -0.06) return null;
    const u = this.at('base3' + s).sub(w).normalize(), fore = this.at('fore' + s).sub(w).normalize(), k = much * Math.min(1, Math.max(0, 1 - (h - 0.055) / 0.125)) * Math.min(1, Math.max(0, fore.y * 2.5)); if (k <= 0) return null;
    const palm = this.at('tip3' + s).sub(this.at('base3' + s)); palm.addScaledVector(u, -palm.dot(u)).normalize(); const Z_ = V(0, 0, 1).applyQuaternion(this.f['fore' + s]).applyQuaternion(this.scene.getWorldQuaternion(Q())), to = V(Z_.x + u.x * 0.6, 0, Z_.z + u.z * 0.6); if (to.lengthSq() < 0.02) return null; to.normalize();
    const down = V(0, -1, 0), A = new THREE.Matrix4().makeBasis(u, palm, u.clone().cross(palm)), B = new THREE.Matrix4().makeBasis(to, down, to.clone().cross(down)), turn = Q().setFromRotationMatrix(B.multiply(A.transpose())), q = hand.getWorldQuaternion(Q());
    if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w); return hand.parent.getWorldQuaternion(Q()).invert().multiply(Q().slerp(turn, k).multiply(q));
  }
  // Turns a hand so its palm faces `into` and its fingers run along `way`.
  lay(s, way, into, much = 1) {
    const hand = this.b['hand' + s], w = this.at('hand' + s), u = this.at('base3' + s).sub(w).normalize(), palm = this.at('tip3' + s).sub(this.at('base3' + s)); palm.addScaledVector(u, -palm.dot(u)).normalize();
    const to = way.clone().addScaledVector(into, -way.dot(into)).normalize(), A = new THREE.Matrix4().makeBasis(u, palm, u.clone().cross(palm)), B = new THREE.Matrix4().makeBasis(to, into, to.clone().cross(into)), turn = Q().setFromRotationMatrix(B.multiply(A.transpose()));
    if (turn.w < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w); hand.quaternion.copy(hand.parent.getWorldQuaternion(Q()).invert().multiply(Q().slerp(turn, much).multiply(hand.getWorldQuaternion(Q())))); hand.updateMatrixWorld(true);
  }
  // Latch only the support phase. Release on toe-off, long steps or a turn.
  plant(locks, floor, active, dt = 1 / 60) {
    for (const s of 'LR') {
      const foot = this.at('foot' + s), toe = this.at('toes' + s), h = Math.min(foot.y - .058, toe.y - .012) - floor, off = ((locks.off ??= {})[s] ??= V());
      if (!active || h > .026) delete locks[s]; else if (!locks[s] && h < .012) locks[s] = toe.clone().add(off).setY(toe.y);
      const d = locks[s] ? locks[s].clone().sub(toe) : null; // the ball of the foot stays put; the heel is free to roll up off it
      if (d) { d.y = -h; if (d.length() > .16) delete locks[s]; else off.copy(d).multiplyScalar(Math.max(0, 1 - Math.max(0, h) / .026)); }
      if (!locks[s]) off.multiplyScalar(Math.exp(-dt / .055)); // let go of, the foot drifts back to where the movement has it
      if (off.lengthSq() > 1e-7) this.reach(s, false, off.clone());
    }
  }
  // How much of each running step a foot is on the floor.
  static ON = 0.5;
  // Running, she's as high as the foot she's standing on says; the leg swinging past it can dip a little under that, and is picked up. In the air it's whichever is lower.
  footing(u, on = Gymnast.ON) {
    const n = Math.floor(u), k = Math.min(1, Math.max(0, (u - n - on) / 0.15)), s = n % 2 ? 'R' : 'L', a = Math.min(this.at('toes' + s, va).y - 0.012, this.at('foot' + s, vb).y - 0.058), b = this.sole(); return b + Math.min(0.035, a - b) * (1 - k * k * (3 - 2 * k));
  }
  // The same, for a run whose legs were worked out for hips riding `h` above the floor. `w`: how far into that she is.
  riding(h, w = 1) { const b = this.sole(); return b + ((this.at('legL', va).y + this.at('legR', vb).y) / 2 - h - b) * w; }
  // Running: `u` counts footfalls (left on the even ones). The foot that came down stays where it landed until `on` of the step is gone, while she passes over it;
  // whatever that took is let go as it swings through. `u` null: nothing is held any more.
  stride(st, dt, floor, u, on = Gymnast.ON) {
    const n = u == null ? -1 : Math.floor(u), k = u == null ? 1 : u - n;
    for (const s of 'LR') {
      const f = (st[s] ??= { x: 0, y: 0, z: 0, n: -1, at: null }), toe = this.at('toes' + s), h = Math.min(this.at('foot' + s).y - .058, toe.y - .012) - floor;
      if (n >= 0 && k < on && (n % 2 ? 'R' : 'L') === s) {
        if (f.n !== n) { f.n = n; f.at = { x: toe.x + f.x, z: toe.z + f.z }; }
        if (f.at) { const x = f.at.x - toe.x, z = f.at.z - toe.z, d = Math.hypot(x, z); if (d > .4) f.at = null; else { f.x = x; f.z = z; f.y += (-h - f.y) * (1 - Math.exp(-dt / .02)); } }
      } else { f.at = null; f.n = -1; }
      if (!f.at) { const e = Math.exp(-dt / .05), clear = n < 0 ? 0 : Math.max(0, .025 * Math.min(1, k / .2, (1 - k) / .2) - h); /* swinging through, it clears the floor */ f.x *= e; f.y += (clear - f.y) * (1 - Math.exp(-dt / (clear > f.y ? .012 : .05))); f.z *= e; }
      if (Math.abs(f.x) + Math.abs(f.y) + Math.abs(f.z) > 1e-4) this.reach(s, false, V(f.x, f.y, f.z), .4);
    }
  }
  // The lowest point of the hands: the heel of the palm, the knuckles or the fingertips, whichever is pressing down.
  heel() { let y = 9; for (const s of 'LR') y = Math.min(y, this.at('hand' + s, va).y - 0.022, this.at('base3' + s, vb).y - 0.014, this.at('tip3' + s, va).y - 0.007); return y; }
  // The lowest point of the feet (soles, not ankle bones).
  sole() { let y = 9; for (const s of 'LR') y = Math.min(y, this.at('toes' + s, va).y - 0.012, this.at('foot' + s, vb).y - 0.058); return y; }
}
// Materials. The skin, hair, lashes and eyes are pictures (tools/skin.py) that hold only detail, so any color can go under them.
// Leotard patterns are drawn from where a point sits on her when she's standing (rest), so a new one is just a few lines and colors.
export const LOOK = { skin: '#d09a78', hair: '#3a2114', eye: '#6b4526', main: '#16255e', trim: '#d8dcf0', legs: '#10131f', tie: '#c22a5e', accent: '#c81f2e' };
// Her face and pinned-up hair come from a sculpt (tools/head.py): the skin and hair pictures say how much lighter or darker than usual each spot is.
const PICS = ['skinA', 'skinB', 'hair', 'hairA', 'lash', 'eye', 'faceD', 'faceH', 'faceN', 'scalpD', 'scalpN', 'headC', 'headN', 'bodyC', 'bodyN'], ART = Object.fromEntries(PICS.map((k) => [k, { value: null }]));
const NOISE = `float gBand=0.; vec3 gSpark=vec3(0.); float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// What a cut crystal does: each facet throws one lamp back at a time, so as she turns, one lights up while its neighbour goes out, now and then with a little colour in it.
const SPARK = `vec3 spark(vec3 n, vec3 v, vec3 id){ vec3 R=reflect(-v,n); float a=0.; vec3 c=vec3(0.); for(int i=0;i<2;i++){ vec3 q=R*(i==0?6.:11.)+id*7.3+float(i)*3.1; vec3 g=floor(q),f=fract(q)-.5; float h=h1(g); a=smoothstep(.70,.88,h)*smoothstep(.62,.2,length(f)); c+=a*mix(vec3(1.),.55+.75*cos(6.2832*(h*37.+vec3(0.,.33,.67))),.45); } return max(c,vec3(0.))*(.45+.55*smoothstep(-.4,.6,dot(R,vec3(viewMatrix[1]))));  }`;
// Where the collar, cuffs and leggings end. The skin and the suit both use these, so there's never a gap or a double layer.
const CUT = `float collar(vec3 r){ vec3 q=r-uNeck; return uNeck.y+.010-.42*max(0.,q.z)-.10*max(0.,-q.z)+11.*pow(max(0.,abs(r.x)-.036),2.)-r.y; } float cuff(vec3 r){ return abs(r.x)>.2 ? dot(vec3(abs(r.x),r.yz)-uWrist,uArm) : -1.; } /* how far round her arm (metres) */ float round_(vec3 r){ vec3 q=vec3(abs(r.x),r.yz)-uWrist, e=normalize(cross(uArm,vec3(0.,0.,1.))); return atan(dot(q,cross(uArm,e)),dot(q,e)+1e-7)*.036; } float hem(vec3 r){ return abs(r.x)<.3 && r.y<.3 ? .074-r.y : -1.; } float hipAt(vec3 r){ return .70+.055*smoothstep(.02,.13,abs(r.x)); }`;
// The five patterns: panel color, the lines between panels, and how thickly the crystals are set. The fabric and the crystals both ask this.
const DESIGN = `float dust_=0.; /* loose crystals: how many of the places are filled */ float fan(float k, float y){ float s=smoothstep(0.,.21,y-.862-.036*k); return (.128-.024*k)*(s*s-.22*smoothstep(1.07,1.18,y)); } /* row k of the fan: how far out it is at this height */
float band_=0., pipe_=0.; vec2 row_=vec2(0.,1.); /* rows of crystals: how far along, how far off (metres) */ void design(vec3 r, inout vec3 lo, out float edge, out float glit){ dust_=0.; band_=0.; pipe_=0.; row_=vec2(0.,1.); edge=0.; glit=0.; float side=r.z>0.?1.:-1., cf=cuff(r);
  if(uKind<.5){ // a silver mesh sash from hip to shoulder, piped in the accent colour
    float x=r.x, sw=r.y-.985-.95*x-1.6*x*x, on_=step(abs(r.x),.1615); float w=.040+.10*max(0.,x+.02);
    band_=smoothstep(w,w-.0016,abs(sw))*on_; float e=abs(abs(sw)-w); pipe_=smoothstep(.0034,.0026,e)*on_; float e2=abs(abs(sw)-w-.0085); if(on_>.5) row_=vec2(x*1.45,min(e2*.72,abs(abs(sw)-w-.0185)*.72));
    lo=mix(vec3(dot(uA,vec3(.3,.5,.2))),uA,.62)*mix(.62,.32,smoothstep(.03,-.24,sw)); /* dusty, darker towards her hips */ glit=smoothstep(-.20,-.055,sw)*step(sw,-w-.012)*.55; }
  else if(uKind<1.5){ vec2 q=vec2(r.x,r.y-.93); float a=atan(q.x,q.y),d=length(q); float ray=abs(fract(a*2.546+.5)-.5)*d; edge=smoothstep(.0065,.0055,ray)*step(.03,d)*step(d,.26)*step(abs(r.x),.2); lo=mix(uA,uA*.42,smoothstep(.02,.24,d)); glit=smoothstep(.17,.03,d)*step(.02,d)*step(.008,ray); if(d>.03&&d<.26&&abs(r.x)<.2) row_=vec2(d,ray); }
  else if(uKind<2.5){ float ch=r.y-1.06+.85*abs(r.x); float k=ch/.034; edge=smoothstep(.5,.46,abs(fract(k)-.5)*2.)*step(-3.,k)*step(k,0.)*step(abs(r.x),.2); lo=mix(uA*.55,uA*1.15,smoothstep(-.15,.08,ch)); glit=smoothstep(0.,.05,ch)*smoothstep(.14,.05,ch); }
  else if(uKind>3.5){ // crystals fanning up from one point at the waist to the shoulders, thick under the collar
    float ax=abs(r.x), y=r.y, near_=1., rows=r.z>uNeck.z?5.:3.; for(float k=0.;k<5.;k+=1.){ if(k<rows&&y>.862+.036*k){ float x0=fan(k,y), sl=(fan(k,y+.002)-x0)*500.; if(k<.5||x0>.007) near_=min(near_,abs(ax-x0)/sqrt(1.+sl*sl)); } }
    float in_=step(ax,fan(0.,y))*step(.862,y), top_=smoothstep(1.01,1.17,y); lo=uA*mix(1.,.62,smoothstep(.128,.150,ax)); if(ax<.15) row_=vec2((y+ax)*.62,near_*.74);
    dust_=(in_*top_*.85+.035*smoothstep(.83,.90,y))*step(ax,.125); glit=in_*top_*.5; }
  else { float w=.062+.022*cos((r.y-.93)*17.); float p=abs(r.x)-w; float in1=step(abs(r.x),.2); lo=mix(uA,uA*.35,smoothstep(-.002,.002,p)*in1); lo=mix(lo,uA*.35,1.-in1); edge=smoothstep(.0045,.0037,abs(p))*in1+smoothstep(.0022,.0016,abs(p-.010))*in1; glit=smoothstep(.06,.0,-p)*step(p,-.008)*in1*smoothstep(.80,.95,r.y); if(in1>.5) row_=vec2(r.y,abs(p-.010)); }
  if(abs(r.x)>.162){ float up=-cf; lo=mix(uKind>2.5?uA*.35:uKind>1.5?uA*.55:uA, uA*vec3(.42,.48,.70), smoothstep(.20,.02,up)*(uKind<1.5?1.:0.)); edge=smoothstep(.0085,.0075,abs(up-.205))+smoothstep(.0030,.0024,abs(up-.187)); glit=smoothstep(.36,.225,up)*step(.216,up)*.85; if(uKind<.5){ band_=smoothstep(.040,.0385,abs(up-.235)); pipe_=smoothstep(.0034,.0026,abs(abs(up-.235)-.040)); edge=0.; row_=vec2(round_(r)*(up>.235?1.9:1.),min(abs(abs(up-.235)-.0485),abs(abs(up-.235)-.0560))); lo=mix(vec3(dot(uA,vec3(.3,.5,.2))),uA,.62)*.42; glit=smoothstep(.02,.17,up)*step(up,.18)*.5; } if(uKind>3.5){ lo=uA; edge=0.; row_=vec2(0.,1.); dust_=0.; glit=0.; } }
  edge=clamp(edge,0.,1.); glit*=step(.006,collar(r))*step(hipAt(r)+.006,r.y); }`;
const BUMP = `vec3 bumped(vec3 n, vec3 p, float h){ vec3 a=dFdx(p),b=dFdy(p); float x=dFdx(h),y=dFdy(h); vec3 r1=cross(b,n),r2=cross(n,a); float d=dot(a,r1); return normalize(abs(d)*n-sign(d)*(x*r1+y*r2)); }`;
// Light goes a little way into skin and comes out red, so shadows on her have a warm, soft edge.
const SOFT = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );', 'vec3 through = saturate( ( dot( geometryNormal, directLight.direction ) + vec3( .34, .13, .07 ) ) / vec3( 1.34, 1.13, 1.07 ) ); through *= through * .35 + .65; reflectedLight.directDiffuse += max( through, vec3( 0. ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );');
if (SOFT === THREE.ShaderChunk.lights_physical_pars_fragment) throw new Error('gymnast.js: three.js changed the skin lighting');
function dress(kind, at, look, part) {
  const c = { ...LOOK, ...look }, col = (h) => new THREE.Color(h), g3 = (a) => V(a[0], a[2], -a[1]), cards = /pony|braid/.test(part), sculpted = /cap|bun/.test(part);
  const m = new THREE.MeshPhysicalMaterial({ side: /suit|hair|lash/.test(kind) ? THREE.DoubleSide : THREE.FrontSide }); m.name = kind; const u = m.userData.u = { uEye: { value: g3(at.eyeL) }, uMouth: { value: g3(at.mouth) }, uNeck: { value: g3(at.neck) }, uCrown: { value: g3(at.crown) }, uMid: { value: g3(at.mid) }, uWrist: { value: g3(at.wrist) }, uArm: { value: g3(at.wrist).sub(g3(at.elbow)).normalize() }, uA: { value: col(c.main) }, uB: { value: col(c.trim) }, uC: { value: col(c.legs) }, uAcc: { value: col(c.accent) }, uKind: { value: c.cut ?? 0 }, uDeep: { value: 0 }, uSpots: { value: c.freckles ?? 0 } }; Object.assign(u, { tSkinA: ART.skinA, tSkinB: ART.skinB, tHair: ART.hair, tHairA: kind === 'lash' ? ART.lash : ART.hairA, tEye: ART.eye, tFaceD: ART.faceD, tFaceH: ART.faceH, tScalp: ART.scalpD });
  let body = '', bump = '', after = '', vert = '', soft = false; m.defines = { ...m.defines, USE_UV: '', PERSON: '' };
  if (at.scan && /skin|scan/.test(kind)) {   // the real thing: pictures and relief of skin and hair, lit like skin and hair
    const head = kind === 'scan'; m.map = head ? ART.headC.value : ART.bodyC.value; m.normalMap = head ? ART.headN.value : ART.bodyN.value; m.normalScale.setScalar(head ? 1 : 0.8); m.color = col('#fff'); m.roughness = 0.5; m.specularIntensity = 0.7; m.sheen = 0.12; m.sheenRoughness = 0.5; m.sheenColor = col('#ffb49a'); m.userData.scan = at.hair; Object.assign(u, { uSkinT: { value: V(1, 1, 1) }, uHairT: { value: V(1, 1, 1) } }); soft = true; m.defines.SCAN = '';
    body = `if(r.y>.9 && collar(r)>.012 && abs(r.x)<.2) discard; ${head ? "" : "if(abs(r.x)<.2 && r.y-uNeck.y>.026+.026*h1(floor(r*2600.))) discard;"} if(abs(r.x)>.2 && cuff(r)<-.012) discard; if(r.y>.086 && r.y<.3) discard;
      vec3 e=vec3(abs(r.x)-uEye.x,r.y-uEye.y,r.z-uEye.z); float hr=smoothstep(.25,.75,vMask.g)*(1.-smoothstep(.07,.16,dot(col,vec3(.3,.6,.1)))); float brow=smoothstep(-.004,.004,e.z+.022)*(1.-smoothstep(.030,.038,e.y))*(1.-smoothstep(.024,.030,e.x)); vec3 sk=col*uSkinT; 
      sk*=1.+vec3(.03,.05,.06)*(n3(r*260.)-.5); ${head ? 'float nk=(1.-smoothstep(.052,.088,r.y-uNeck.y))*(1.-smoothstep(.084,.106,r.z))*(1.-hr);' : 'float nk=step(.9,r.y)*step(abs(r.x),.2);'} sk=mix(sk,vec3(${at.tone.map((x, i) => (x ** 2.2 * 0.45 + at.skin[i] ** 2.2 * 0.55).toFixed(4)).join()})*uSkinT*(1.+vec3(.03,.05,.06)*(n3(r*260.)-.5)),nk); vec3 hc=uHairT*vec3(${at.hair.map((x) => (x ** 2.2).toFixed(4)).join()}); col=mix(sk,min(col,hc/uHairT*2.)*mix(uHairT,sqrt(uHairT)*vec3(.9,.86,.82),brow),hr);
      float zone=exp(-dot(e*vec3(.55,1.,.6)+vec3(0.,.016,0.),e*vec3(.55,1.,.6)+vec3(0.,.016,0.))/.00042), fr=smoothstep(.66,.78,n3(r*430.))*(.5+.5*n3(r*90.)); col*=1.-vec3(.22,.34,.42)*fr*zone*uSpots;
      float tz=exp(-pow(r.x/.018,2.))*smoothstep(-.05,.03,r.y-uEye.y), lp=exp(-dot((r-uMouth)*vec3(.55,1.2,.5),(r-uMouth)*vec3(.55,1.2,.5))/.00012); rough=mix(.54,.42,tz); rough=mix(rough,.33,lp); rough+=.14*(n3(r*700.)-.5); rough=mix(rough,.68,hr);`;
    bump = `float f=1.-smoothstep(.25,.8,fwidth(vRest.x)*900.+fwidth(vRest.y)*900.); normal=bumped(normal,-vViewPosition,n3(vRest*1700.)*.00014*f*(1.-vMask.g));`; }
  else if (kind === 'skin') { m.color = col(c.skin); u.uDeep.value = deep(m.color); m.roughness = 0.5; m.specularIntensity = 0.75; m.sheen = 0.16; m.sheenRoughness = 0.5; m.sheenColor = col('#ffb49a'); u.uB.value = col(c.hair); soft = true;
    body = `if(abs(r.x)>.2 && cuff(r)<-.012) discard; if(r.y>.086 && r.y<.3) discard; vec3 a=texture2D(tSkinA,vUv).rgb, b=texture2D(tSkinB,vUv).rgb; col*=mix(a*a*2.,b*b*2.,uDeep); rough=.50+.10*(n3(r*700.)-.5);`;
    bump = `float f=1.-smoothstep(.25,.8,fwidth(vRest.x)*900.+fwidth(vRest.y)*900.); float tl=dot(texture2D(tSkinA,vUv).rgb,vec3(.333)); normal=bumped(normal,-vViewPosition,(n3(vRest*1500.)*.00010+n3(vRest*650.)*.00010)*f+tl*.0004*f);`;
    if (part === 'face') { m.normalMap = ART.faceN.value; m.normalScale.set(0.9, -0.9);
    body = `if(collar(r)>.011 && r.y>.9) discard; vec3 d=texture2D(tFaceD,vUv).rgb; d*=d*2.; float hm=texture2D(tFaceH,vUv).r, lip=smoothstep(.22,.55,vMask.r);
      col*=mix(d,pow(d,vec3(.82)),uDeep); vec3 e=vec3(abs(r.x)-uEye.x,r.y-uEye.y,r.z-uEye.z); float zone=exp(-dot(e*vec3(.55,1.,.6)+vec3(0.,.016,0.),e*vec3(.55,1.,.6)+vec3(0.,.016,0.))/.00042), fr=smoothstep(.66,.78,n3(r*430.))*(.5+.5*n3(r*90.)); col*=1.-vec3(.22,.34,.42)*fr*zone*uSpots; col*=mix(1.,.16,vMask.b);
      float zoneT=exp(-pow(r.x/.018,2.))*smoothstep(-.05,.03,r.y-uEye.y); rough=mix(.54,.43,zoneT); rough=mix(rough,.30,lip); rough+=.10*(n3(r*700.)-.5); col=mix(col,uB*dot(d,vec3(.333)),hm); rough=mix(rough,.6,hm);
      float above=smoothstep(-.001,.001,e.y), rim=smoothstep(mix(.0153,.0160,above),.0149,length(e)); col=mix(col,diffuseColor.rgb*mix(vec3(.80,.55,.50),vec3(.20,.12,.10),above),rim*.9); vec2 no=vec2((abs(r.x)-.0079)/.0030,(r.y-1.2882)/.0021); col*=1.-.8*exp(-dot(no,no))*step(.1,r.z);`;
    bump = `float f=1.-smoothstep(.25,.8,fwidth(vRest.x)*900.+fwidth(vRest.y)*900.); normal=bumped(normal,-vViewPosition,(n3(vRest*1500.)*.00008+n3(vRest*650.)*.00008*(1.+2.*vMask.r))*f);`; } }
  else if (kind === 'suit') { m.roughness = 0.62; m.sheen = 0.55; m.sheenRoughness = 0.55; m.sheenColor = col('#8f97ab'); m.specularIntensity = 0.5;
    body = `float nk=collar(r); if(nk<0. && abs(r.x)<.2 && r.y>.9) discard; float cf=cuff(r); if(cf>.002) discard; if(hem(r)>0.) discard;
      float leg=abs(r.x)<.3?smoothstep(.0012,-.0012,r.y-hipAt(r)):0.; vec3 lo=uA; float edge,glit; design(r,lo,edge,glit); lo=mix(lo,uB,edge); lo=mix(lo,uB*vec3(.30,.31,.34),band_); lo=mix(lo,uAcc*.72,pipe_); gBand=band_*(1.-leg);
      // How fast things change across the screen is always asked out here: some Windows compilers refuse the question inside an if.
      float wy=fwidth(r.y), wx=fwidth(r.x), wa=fwidth(round_(r)); vec3 vx=dFdx(vViewPosition), vy=dFdy(vViewPosition); vx/=max(length(vx),1e-9); vy/=max(length(vy),1e-9);
      if(band_>0.){ vec2 q=vec2(abs(r.x)>.162?-cf*1.:atan(r.x,r.z-uNeck.z)*.11,abs(r.x)>.162?round_(r):r.y)*260.; q.x+=.5*mod(floor(q.y),2.); vec2 f=fract(q)-.5; float fade_=1.-smoothstep(.25,.9,(abs(r.x)>.162?min(wa,.01):wy)*260.); float scale_=smoothstep(.50,.28,length(f*vec2(1.,.9))); lo*=mix(.8,.35+.85*scale_,fade_*band_); }
      float trim=smoothstep(.0062,.0054,nk)*step(abs(r.x),.2)*step(.9,r.y)+(abs(r.x)<.3?smoothstep(.0036,.0028,abs(r.y-hipAt(r)-.0035)):0.)+smoothstep(-.0075,-.0066,cf)*step(.2,abs(r.x)); trim=clamp(trim,0.,1.); lo=mix(lo,uKind>3.5?uA*.5:uB*.9,trim);
      // Foil dots in the weave catch the light one by one; seams run down the sides, round the arms and along every panel.
      float near=1.-smoothstep(.25,1.1,wy*1400.); vec3 cell=floor(r*1500.); float foil=pow(h1(cell+floor(normalize(vViewPosition)*9.)),22.); lo+=(uA*.8+.03)*foil*mix(.0,.6,near)*(1.-leg)*(1.-edge); lo*=1.+.22*(n3(r*vec3(900.,2600.,900.))-.5)*near;
      float seam=min(abs(abs(r.x)-.150-.02*(r.y-1.)),abs(cf+.205)); seam=min(seam,abs(r.x)<.3&&r.y<.7?abs(r.z-uNeck.z-.004):1.); lo*=1.-.42*smoothstep(.0011,.0003,seam)*step(cf,-.02);
      col=mix(lo,uC*(1.+.25*foil*near),leg); rough=mix(rough+.10*n3(r*60.)-.05,.62,leg); rough=mix(rough,.40,edge); col*=.95+.07*n3(r*420.);
      // The crystals along the panels: domed, set edge to edge, too small to tell apart from across the hall.
      bool set_=row_.y<.0021; if((set_||dust_>0.)&&leg<.5&&nk>.007&&trim<.5){ float n=row_.x/.0046, far=smoothstep(.0016,.0045,wy+wx); vec2 q=vec2((fract(n)-.5)*.0046,row_.y)/.0019; vec3 id=vec3(floor(n),floor(r.y*90.),r.z>uNeck.z?1.:2.); float some=1.;
        if(!set_){ vec2 g=r.xy/.0066; id=vec3(floor(g),r.z>uNeck.z?3.:4.); some=step(h1(id+.5),dust_); q=(fract(g)-.5-.22*(vec2(h1(id+1.5),h1(id+2.5))-.5))*.0066/.0021; }
        float d=length(q), on_=mix(smoothstep(1.,.86,d)*some,set_?.6*smoothstep(1.1,.5,q.y):dust_*.32,far); float a=atan(q.y,q.x), k=floor(a*.9549+h1(id)); float table=step(d,.45);
        vec3 fn=normalize(vNormal+(1.-table)*.55*(cos(k/.9549)*vx+sin(k/.9549)*vy)); col=mix(col,mix(vec3(.30,.33,.38),uB*.75,.35)*(.55+.6*h1(id+k)),on_); rough=mix(rough,.16,on_); gSpark=spark(fn,normalize(vViewPosition),id+k*.17)*on_*mix(9.,3.,far); }`;
    bump = `float f=1.-smoothstep(.3,.9,fwidth(vRest.y)*1500.); float knit=sin(vRest.y*5200.)*sin((vRest.x+vRest.z)*4200.)*.000022*f; float wide=1.-smoothstep(.04,.16,fwidth(vRest.y)*140.); float ax=abs(vRest.x), joint=exp(-pow((dot(vec3(ax,vRest.yz)-uWrist,uArm)+.205)/.045,2.))*step(.2,ax)+exp(-pow((vRest.y-.43)/.05,2.))*step(ax,.3)+.8*exp(-pow((vRest.y-.87)/.05,2.))*step(ax,.2)+.7*exp(-pow((ax-.155)/.03,2.))*step(.9,vRest.y);
      vec3 q=vRest*vec3(30.,95.,30.)+n3(vRest*22.)*1.6; float fold=(n3(q)*.0011+n3(vRest*vec3(80.,60.,80.))*.0003)*(.35+1.25*joint)*wide; normal=bumped(normal,-vViewPosition,knit+fold);`; }
  else if (kind === 'gems') { m.metalness = 0.35; m.roughness = 0.1; m.color = col(c.trim).lerp(WHITE, 0.55); m.envMapIntensity = 1.5; m.flatShading = true;
    body = 'col*=.42+.4*h1(floor(r*900.));'; after = 'gSpark=spark(normal,normalize(vViewPosition),floor(vRest*400.))*11.;';
    vert = `vec3 gc=vec3(mask.r*1.6-.8,mask.g*1.8,mask.b*.6-.3); vec3 lo; float ed,gl; design(gc,lo,ed,gl); if(mask.a>gl*.95||gl<.02) transformed=vec3(0.,-9.,0.);`; }
  else if (kind === 'hair') { m.color = col(c.hair); m.roughness = 0.5; m.specularIntensity = 0.7; m.anisotropy = 0.7;
    if (sculpted) { m.anisotropy = 0; m.side = THREE.FrontSide; m.normalMap = ART.scalpN.value; m.normalScale.set(1, -1); m.transparent = part === 'cap';
      body = `vec3 s=texture2D(tScalp,vUv).rgb; ${part === 'cap' ? 'float al=smoothstep(.06,.55,s.g); if(al<.03) discard; diffuseColor.a=al;' : ''} float h=min(s.r*s.r*2.,1.6); col*=h; col=mix(col,col*vec3(1.30,1.08,.88),.45*smoothstep(1.,1.7,h)); rough=mix(.52,.36,smoothstep(.6,1.5,h));`; }
    else if (cards) { m.alphaTest = 0.5; m.alphaToCoverage = true;
      body = `float al=texture2D(tHairA,vUv).r; al=smoothstep(1.,.45,abs(vMask.b*2.-1.)+.9*pow(vMask.g,3.)*n3(vec3(vUv.x*900.,vUv.y*20.,2.))+.35*n3(vec3(vUv.x*1400.,vUv.y*14.,vMask.r*40.))); if(al<.3) discard; vec3 h=texture2D(tHair,vUv).rgb; float s=h.b*2.5; float t=vMask.r; col*=mix(.55,1.25,t)*pow(max(s,.05),1.35); col=mix(col,col*vec3(1.30,1.08,.88),.45*smoothstep(.9,1.7,s)); rough=mix(.58,.36,smoothstep(.6,1.6,s)); float ex=abs(vMask.b*2.-1.); col*=1.-.35*ex*ex;`;
      // The shine runs across the strands, whichever way they lie.
      after = 'vec2 dd=texture2D(tHair,vUv).rg*2.-1.; dd.x*=1.; float an=.5*atan(dd.y,dd.x); vec3 al_=normalize(tbn[0]*cos(an)+tbn[1]*sin(an)); material.anisotropyB=al_; material.anisotropyT=normalize(cross(al_,normal));'; }
    else { m.anisotropy = 0; body = 'col*=.30; rough=.7;'; } }
  else if (kind === 'lash') { m.color = col('#140d0a'); m.roughness = 0.7; m.transparent = true; m.depthWrite = false; body = 'float al=texture2D(tHairA,vUv).r; if(al<.02) discard; diffuseColor.a=al*.8;'; }
  else if (kind === 'teeth') { m.color = col('#d9cfc0'); m.roughness = 0.3; body = 'float g=abs(fract(abs(r.x)/.0068)-.5); col*=(smoothstep(.030,.008,abs(r.x))*.78+.10)*mix(.72,1.,smoothstep(.5,.42,g)); if(r.y<uMouth.y-.004) col*=.45;'; }
  else if (kind === 'tie') { m.color = col(c.tie); m.roughness = 0.75; m.sheen = 1; m.sheenColor = col('#ffc4da'); }
  else if (at.scan) { m.color = col('#fff'); m.roughness = 0.35; m.specularIntensity = 0.4; m.clearcoat = 0.25; m.clearcoatRoughness = 0.02; m.envMapIntensity = 0.05; u.uB.value = col(c.eye);
    body = `vec3 t=texture2D(tEye,vUv).rgb; t=pow(t,vec3(2.2)); float q=length(vUv-.5)*2.; float in1=smoothstep(.485,.445,q); float lum=dot(t,vec3(.33)); vec3 ir=uB*(.30+3.0*lum)*mix(1.2,.7,smoothstep(.15,.45,q)); ir*=vec3(1.25,1.,.72)*smoothstep(.14,.17,q); ir*=1.-.75*smoothstep(.40,.47,q); col=mix(t*vec3(1.75,1.68,1.62),ir,in1); float y=r.y-uEye.y; col*=mix(.34,1.,smoothstep(.0078,.0010,y))*mix(.75,1.,smoothstep(-.0095,-.004,y)); col*=mix(vec3(1.),vec3(1.,.82,.78),smoothstep(.007,.012,abs(abs(r.x)-uEye.x)));`; }
  else { m.color = col('#fff'); m.roughness = 0.35; m.specularIntensity = 0.4; m.clearcoat = 0.6; m.clearcoatRoughness = 0.02; m.envMapIntensity = 0.55; u.uB.value = col(c.eye);
    body = `vec2 w=(vUv-.5)*1.2+.5; vec3 t=texture2D(tEye,w).rgb; t=pow(t,vec3(2.2)); float q=length(w-.5)*2.; float in1=smoothstep(.485,.445,q); float lum=dot(t,vec3(.33)); vec3 ir=uB*(.12+2.1*lum)*mix(1.2,.7,smoothstep(.15,.45,q)); ir*=smoothstep(.14,.17,q); ir*=1.-.75*smoothstep(.40,.47,q); col=mix(t*vec3(1.75,1.68,1.62),ir,in1); float y=r.y-uEye.y; col*=mix(.38,1.,smoothstep(.0046,.0004,y))*mix(.75,1.,smoothstep(-.0062,-.003,y)); col*=mix(vec3(1.),vec3(1.,.82,.78),smoothstep(.007,.012,abs(abs(r.x)-uEye.x)));`; }
  if (kind === 'suit') after = 'material.specularColor=mix(material.specularColor,vec3(.42,.45,.52),gBand); material.roughness=mix(material.roughness,.42,gBand); material.diffuseColor*=1.-.45*gBand;';
  const V_ = 'varying vec3 vRest; varying vec4 vMask;\n', U_ = (m.defines.SCAN === '' ? 'uniform vec3 uSkinT,uHairT; ' : '') + 'uniform vec3 uEye,uMouth,uNeck,uCrown,uMid,uWrist,uArm,uA,uB,uC,uAcc; uniform float uKind,uDeep,uSpots; uniform sampler2D tSkinA,tSkinB,tHair,tHairA,tEye,tFaceD,tFaceH,tScalp;\n', masked = part !== 'eyeL' && part !== 'eyeR';
  m.onBeforeCompile = (s) => { lit(s); Object.assign(s.uniforms, u); s.vertexShader = V_ + (masked ? 'attribute vec4 mask;\n' : '') + (vert ? U_ + CUT + DESIGN + '\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=position; vMask=${masked ? 'mask' : 'vec4(0.)'}; ${vert}`);
    s.fragmentShader = V_ + U_ + NOISE + (/suit|gems/.test(kind) ? SPARK : '') + CUT + (kind === 'suit' ? DESIGN : '') + BUMP + '\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 r=vRest; vec3 col=diffuseColor.rgb; float rough=roughnessFactor; ${body} diffuseColor.rgb=col; roughnessFactor=rough; }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ ${bump} }`).replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n${after ? `{ ${after} }` : ''}`); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float e = 1. - saturate(dot(normalize(vViewPosition), normal)), top = .35 + .65 * saturate(inverseTransformDirection(normal, viewMatrix).y * .6 + .5); outgoingLight += (diffuseColor.rgb * .75 + .05) * vec3(.86, .95, 1.12) * pow(e, 3.2) * top * ${/lash|teeth|eye/.test(kind) ? '0.' : at.scan ? '.25' : '.62'}; }\noutgoingLight+=gSpark;\n${kind==='eye'&&at.scan?'{ vec3 R=reflect(-normalize(vViewPosition),normalize(vNormal)); float w1=smoothstep(.955,.975,dot(R,normalize(vec3(-.42,.62,.66)))), w2=smoothstep(.985,.992,dot(R,normalize(vec3(.55,.30,.78)))); outgoingLight+=vec3(1.,.98,.94)*1.5*w1+vec3(.75,.88,1.)*.45*w2; }':''}\n#include <opaque_fragment>`); if (soft) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', SOFT); };
  m.customProgramCacheKey = () => 'gym-' + (at.scan ? 'scan-' : '') + kind + '-' + (kind === 'hair' || kind === 'skin' ? part : masked); return m;
}
