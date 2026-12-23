// The gymnast: loads her, dresses her, and puts her in a pose. A pose is a short list of joint angles in degrees, so any two can be blended.
import * as THREE from 'three'; import { lit } from './light.js'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { clone } from 'three/addons/utils/SkeletonUtils.js';
const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
// curl: rounding the back. hip, knee, elbow: bend. ankle: 60 is pointed toes. arm: 0 by her sides, 90 in front, 180 by her ears. *Out: sideways.
export const ZERO = { curl: 0, side: 0, head: 0, hipL: 0, hipR: 0, outL: 3, outR: 3, kneeL: 2, kneeR: 2, ankL: 0, ankR: 0, armL: 0, armR: 0, armOutL: 8, armOutR: 8, elbL: 8, elbR: 8, grip: 12 };
export const pose = (o) => { const p = { ...ZERO }; for (const k in o) if (k in p) p[k] = o[k]; else for (const s of 'LR') p[k + s] = o[k]; return p; };
export const mix = (a, b, k) => { const o = {}; for (const n in ZERO) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
export const POSES = {
  stand: pose({}), salute: pose({ curl: -10, arm: 168, armOut: 16, elb: 4, head: -10, out: 1, grip: 4 }), ready: pose({ curl: 2, arm: 172, armOut: 6, elb: 2, out: 1 }),
  straight: pose({ curl: -3, arm: 170, armOut: 8, elb: 4, ank: 60, knee: 0, out: 0 }), tight: pose({ curl: 5, arm: 62, armOut: 10, elb: 105, ank: 60, knee: 0, out: 0, hip: 3 }),
  open: pose({ curl: 6, hip: 14, arm: 120, armOut: 32, elb: 6, ank: 42, knee: 3, out: 1 }), tuck: pose({ curl: 62, hip: 128, knee: 138, arm: 78, armOut: 9, elb: 48, ank: 52, head: 22, out: 5, grip: 50 }),
  pike: pose({ curl: 58, hip: 118, knee: 2, arm: 104, armOut: 7, elb: 10, ank: 60, head: 16, out: 0, grip: 40 }), hands: pose({ curl: -8, hip: -6, arm: 178, armOut: 9, elb: 3, ank: 60, knee: 0, head: -26, out: 0, grip: -8 }),
  reach: pose({ curl: -10, hip: -16, arm: 165, armOut: 9, elb: 4, ank: 55, knee: 4, head: -20, grip: 0 }), punch: pose({ curl: 4, hip: 22, knee: 34, arm: 130, armOut: 14, elb: 14, ank: 5 }),
  absorb: pose({ curl: 26, hip: 84, knee: 88, ank: -26, arm: 82, armOut: 22, elb: 10, head: -8, out: 8 }), sit: pose({ curl: 26, hip: 82, knee: 34, ank: 35, arm: -38, armOut: 26, elb: 10, head: -4, out: 9 }), proud: pose({ curl: -7, arm: 160, armOut: 34, elb: 3, head: -12, out: 2, grip: 2 }),
};
const HAND = -55, down = V(0, -1), qa = Q(), qb = Q(), va = V(), vb = V();
export class Gymnast {
  static async load(look = {}) {
    const [g, at] = await Promise.all([new GLTFLoader().loadAsync('models/gymnast.glb'), fetch('models/gymnast.json').then((r) => r.json())]), clips = await fetch('models/moves.json').then((r) => r.json()); for (const c of Object.values(clips.clips)) { const b = Uint8Array.from(atob(c.q), (x) => x.charCodeAt(0)); c.data = Float32Array.from(new Int16Array(b.buffer), (v) => v / 32767); } g.scene.traverse((o) => { const G = o.geometry; if (G?.attributes.color) { G.setAttribute('mask', G.attributes.color); G.deleteAttribute('color'); } }); const raw = clone(g.scene), girl = new Gymnast(g.scene, at, look); girl.clips = clips; girl.another = (l) => { const x = new Gymnast(clone(raw), at, l); x.clips = clips; return x; }; return girl;
  }
  constructor(scene, at, look) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.add(scene); scene.updateMatrixWorld(true); this.scene = scene; this.b = {}; this.rest = {}; this.dir = {}; this.d = {};
    scene.traverse((o) => { if (o.isBone) this.b[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; (this.parts ??= {})[o.name] = o; o.material = dress(o.material.name, at, look, o.name); if (o.material.name === 'lash' || o.name === 'brows' || /wisps|locks/.test(o.name)) o.castShadow = false; } });
    for (const n in this.b) { this.rest[n] = this.b[n].getWorldQuaternion(Q()); this.d[n] = Q(); }
    const p = (n) => this.b[n].getWorldPosition(V()); this.hipsY = p('hips').y; this.from = p('hips');
    for (const s of 'LR') for (const [a, b] of [['arm', 'fore'], ['fore', 'hand'], ['hand', 'base3'], ['leg', 'shin'], ['shin', 'foot'], ['foot', 'toes']]) this.dir[a + s] = p(b + s).sub(p(a + s)).normalize();
    for (const s of 'LR') for (const q of '2345') this.dir['base' + q + s] = p('tip' + q + s).sub(p('base' + q + s)).normalize(); this.tail = Object.keys(this.b).filter((n) => /^tail/.test(n)).sort(); this.along = p('tail1').sub(p('tail0')).normalize(); this.link = p('tail1').distanceTo(p('tail0')); this.face = {}; this.want = {}; this.gaze = V(); this.blink = 2; this.dart = 1; this.style(look.style ?? 'bun');
    this.toDown = {}; for (const n in this.dir) this.toDown[n] = Q().setFromUnitVectors(this.dir[n], /foot/.test(n) ? V(0, -0.35, 0.94).normalize() : down);
    this.now = { ...POSES.stand }; this.set(this.now);
  }
  // Leotard, skin, hair: colours and a pattern. Hair up in a bun, down in a ponytail, or braided.
  wear(l) { for (const o of Object.values(this.parts)) { const m = o.material, u = m.userData.u; if (m.name === 'suit') { u.uA.value.set(l.main ?? LOOK.main); u.uB.value.set(l.trim ?? LOOK.trim); u.uC.value.set(l.legs ?? LOOK.legs); u.uKind.value = l.cut ?? 0; } if (m.name === 'skin') { m.color.set(l.skin ?? LOOK.skin); u.uB.value.set(l.hair ?? LOOK.hair); } if (m.name === 'hair') m.color.set(l.hair ?? LOOK.hair); if (m.name === 'tie') m.color.set(l.tie ?? l.trim ?? LOOK.tie); } this.style(l.style ?? 'bun'); }
  style(id) { const P = this.parts, on = { bun: ['bun', 'wind'], pony: ['pony'], braid: ['braid', 'tie2'] }; this.hair = on[id] ? id : 'bun'; for (const k in on) for (const n of on[k]) P[n].visible = k === this.hair; }
  // How she feels, as a mix of faces. It settles in rather than snapping.
  feel(w = {}) { this.want = w; }
  // Everything that never stops: blinking, small eye movements, the face easing, and hair that follows her head.
  alive(dt) {
    dt = Math.min(dt, 0.05); this.scene.getWorldQuaternion(qb); const inv = qb.clone().invert(), hd = this.b.head.getWorldQuaternion(Q()).premultiply(inv).multiply(qa.copy(this.rest.head).invert()); this.d.head.copy(hd);
    if ((this.blink -= dt) < -0.17) this.blink = 1.6 + Math.random() * 3.6; if ((this.dart -= dt) < 0) { this.dart = 0.6 + Math.random() * 2; this.goal = V((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 5); } const look = this.goal ?? V(); this.gaze.lerp(this.eyes ?? look, 1 - Math.exp(-dt * 26)); for (const s of 'LR') this.put('look' + s, hd.clone().multiply(Q().setFromAxisAngle(Y, this.gaze.x * D)).multiply(Q().setFromAxisAngle(X, -this.gaze.y * D)), 'head');
    const w = { ...this.want }, k = 1 - Math.exp(-dt * 7); for (const n of ['smile', 'grin', 'open', 'sad', 'up', 'focus']) this.face[n] = (this.face[n] ?? 0) + ((w[n] ?? 0) - (this.face[n] ?? 0)) * k; this.face.blink = Math.max(w.blink ?? 0, 0.1, this.blink < 0 ? Math.sin((-this.blink / 0.17) * Math.PI) : 0); for (const n of ['face', 'brows', 'lashes', 'teeth']) { const o = this.parts[n], d = o.morphTargetDictionary; if (d) for (const q in d) o.morphTargetInfluences[d[q]] = this.face[q] ?? 0; }
    this.parts.teeth.visible = this.face.grin + this.face.open > 0.08; if (this.hair !== 'bun') this.swing(dt, hd, inv);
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
  set(p) {
    this.now = p; const t = (a, b) => Q().setFromAxisAngle(a, b * D), f = {}; f.spine = t(X, p.curl * 0.42).multiply(t(Z, p.side * 0.5)); f.chest = t(X, p.curl * 0.85).multiply(t(Z, p.side)); if (p.turnTop) { f.spine.premultiply(t(Y, p.turnTop * 0.4)); f.chest.premultiply(t(Y, p.turnTop)); } f.neck = f.chest.clone().multiply(t(X, p.head * 0.5)); f.head = f.chest.clone().multiply(t(X, p.head));
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1; f['up' + s] = Math.min(1, Math.max(0, (p['arm' + s] - 60) / 120)); f['arm' + s] = f.chest.clone().multiply(t(X, -p['arm' + s])).multiply(t(Z, o * p['armOut' + s])); f['fore' + s] = f['arm' + s].clone().multiply(t(X, -p['elb' + s]));
      f['leg' + s] = t(X, -p['hip' + s]).multiply(t(Z, o * p['out' + s])); f['shin' + s] = f['leg' + s].clone().multiply(t(X, p['knee' + s])); f['foot' + s] = f['shin' + s].clone().multiply(t(X, p['ank' + s])); f['toe' + s] = Math.max(0, p['ank' + s]) * 0.35;
    } this.frames(f, p.grip);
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
  frames(f, grip) {
    for (const [n, up] of [['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck']]) this.put(n, f[n], up);
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1, T = this.toDown; this.put('shoulder' + s, f.chest.clone().multiply(Q().setFromAxisAngle(Z, o * f['up' + s] * 24 * D)), 'chest'); this.put('arm' + s, f['arm' + s].clone().multiply(T['arm' + s]), 'shoulder' + s); this.put('fore' + s, f['fore' + s].clone().multiply(T['fore' + s]), 'arm' + s); this.halfway('cap' + s, 'chest', 'arm' + s, 'shoulder' + s, o);
      const hand = f['fore' + s].clone().multiply(Q().setFromAxisAngle(Y, o * HAND * D)); this.put('hand' + s, hand.clone().multiply(T['hand' + s]), 'fore' + s); this.put('twist' + s, f['fore' + s].clone().multiply(Q().setFromAxisAngle(Y, o * HAND * 0.5 * D)).multiply(T['fore' + s]), 'fore' + s);
      for (const q of '2345') { const n = +q, bend = grip * 0.52 + (n - 2) * 1.6 + 3, fan = Q().setFromAxisAngle(X, o * (3.4 - n) * (this.fan ?? 2.2) * D), base = hand.clone().multiply(fan).multiply(Q().setFromAxisAngle(Z, -o * bend * D)); this.put('base' + q + s, base.clone().multiply(T['base' + q + s]), 'hand' + s); this.put('tip' + q + s, base.multiply(Q().setFromAxisAngle(Z, -o * (grip * 1.4 + 5) * D)).multiply(T['base' + q + s]), 'base' + q + s); }
      const th = hand.clone().multiply(Q().setFromAxisAngle(X, o * (4 + Math.max(0, grip) * 0.5) * D)).multiply(Q().setFromAxisAngle(Z, -o * grip * 0.35 * D)); this.put('thumb' + s, th.clone().multiply(T['hand' + s]), 'hand' + s); this.put('tip1' + s, th.multiply(Q().setFromAxisAngle(Z, -o * grip * 0.5 * D)).multiply(T['hand' + s]), 'thumb' + s);
      this.put('leg' + s, f['leg' + s].clone().multiply(T['leg' + s]), 'hips'); this.halfway('seat' + s, 'hips', 'leg' + s, 'hips', o); this.put('shin' + s, f['shin' + s].clone().multiply(T['shin' + s]), 'leg' + s); this.put('foot' + s, f['foot' + s], 'shin' + s); this.put('toes' + s, f['foot' + s].clone().multiply(Q().setFromAxisAngle(X, f['toe' + s] * D)), 'foot' + s);
    }
  }
  // A recorded move, `t` seconds in. Sets the joints; returns how her hips are turned (from where the move began) and how high they are.
  clip(name, t) {
    const c = this.clips.clips[name], u = Math.min(c.n - 1.001, Math.max(0, t * this.clips.rate)), i = Math.floor(u), k = u - i, B = this.clips.bones, at = (b) => { const a = c.data, w = B.length + 1, p = (i * w + b) * 4, q = p + w * 4; return new THREE.Quaternion(a[p], a[p + 1], a[p + 2], a[p + 3]).slerp(qa.set(a[q], a[q + 1], a[q + 2], a[q + 3]), k); }, f = {}; B.forEach((n, b) => (f[n] = at(b + 1)));
    for (const s of 'LR') { const a = va.set(0, -1, 0).applyQuaternion(qb.copy(f.chest).invert().multiply(f['arm' + s])); f['up' + s] = Math.min(1, Math.max(0, (a.y + 0.5) / 1.4)); f['toe' + s] = 8; } this.frames(f, 6); return { body: at(0).normalize(), y: c.y[i] + (c.y[i + 1] - c.y[i]) * k };
  }
  // Remember exactly how she is now, and ease from it into whatever comes next. This is what keeps one movement running into another.
  names() { return (this.list ??= Object.keys(this.b).filter((n) => n !== 'hips' && !/^(tail|look)/.test(n))); }
  freeze(a = new Float32Array(this.names().length * 4 + 11)) { let n = 0; for (const q of [this.root.quaternion, this.body.quaternion, ...this.names().map((k) => this.b[k].quaternion)]) { a[n++] = q.x; a[n++] = q.y; a[n++] = q.z; a[n++] = q.w; } a[n++] = this.root.position.x; a[n++] = this.root.position.y; a[n] = this.root.position.z; return a; }
  thaw(a, k = 1, joints = false) { let n = 0; for (const q of [this.root.quaternion, this.body.quaternion, ...this.names().map((m) => this.b[m].quaternion)]) { const skip = joints && n < 8; qa.set(a[n], a[n + 1], a[n + 2], a[n + 3]); n += 4; if (!skip) k === 1 ? q.copy(qa) : q.slerp(qa, k); } if (!joints) this.root.position.lerp(va.set(a[n], a[n + 1], a[n + 2]), k); this.root.updateMatrixWorld(true); }
  // Hips at (x, y, z), facing `turn`, tipped forward by `angle` and twisted by `twist` (radians).
  place(x, y, z, turn, angle = 0, twist = 0) { this.root.position.set(x, y, z); this.root.rotation.set(0, turn, 0); this.body.quaternion.setFromAxisAngle(X, angle).multiply(qb.setFromAxisAngle(Y, twist)); this.scene.position.copy(this.from).negate(); this.root.updateMatrixWorld(true); }
  at(n, to = V()) { return this.b[n].getWorldPosition(to); }
  // The lowest point of the feet (soles, not ankle bones).
  sole() { let y = 9; for (const s of 'LR') y = Math.min(y, this.at('toes' + s, va).y - 0.012, this.at('foot' + s, vb).y - 0.058); return y; }
}
// Materials. Patterns are drawn from where a point sits on her when she's standing (rest), so a leotard is just a few colours.
export const LOOK = { skin: '#c98f6d', hair: '#2a170d', eye: '#5a3a1e', main: '#16255e', trim: '#d8dcf0', legs: '#10131f', tie: '#c22a5e' };
const NOISE = `float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// Where the collar, cuffs and leggings end. The skin and the suit both use these, so there's never a gap or a double layer.
const CUT = `float collar(vec3 r){ vec3 q=r-uNeck; return uNeck.y+.010-.42*max(0.,q.z)-.10*max(0.,-q.z)+11.*pow(max(0.,abs(r.x)-.036),2.)-r.y; } float cuff(vec3 r){ return abs(r.x)>.2 ? dot(vec3(abs(r.x),r.yz)-uWrist,uArm) : -1.; } float hem(vec3 r){ return abs(r.x)<.3 && r.y<.3 ? .074-r.y : -1.; }`;
const BUMP = `vec3 bumped(vec3 n, vec3 p, float h){ vec3 a=dFdx(p),b=dFdy(p); float x=dFdx(h),y=dFdy(h); vec3 r1=cross(b,n),r2=cross(n,a); float d=dot(a,r1); return normalize(abs(d)*n-sign(d)*(x*r1+y*r2)); }`;
const curve = (L) => `float hairline(vec3 r){ float a=atan(abs(r.x),r.z-uMid.z),h=${L[0][1].toFixed(4)}; ${L.slice(1).map(([x, y], i) => `h=mix(h,${y.toFixed(4)},smoothstep(${L[i][0].toFixed(3)},${x.toFixed(3)},a));`).join('')} return r.y-uEye.y-h; }`;
function dress(kind, at, look, part) {
  const c = { ...LOOK, ...look }, col = (h) => new THREE.Color(h), g3 = (a) => V(a[0], a[2], -a[1]), plain = ['bun', 'cap'].includes(part);
  const m = new THREE.MeshPhysicalMaterial({ side: /suit|hair|lash/.test(kind) ? THREE.DoubleSide : THREE.FrontSide }); m.name = kind; const u = m.userData.u = { uEye: { value: g3(at.eyeL) }, uMouth: { value: g3(at.mouth) }, uNeck: { value: g3(at.neck) }, uCrown: { value: g3(at.crown) }, uMid: { value: g3(at.mid) }, uWrist: { value: g3(at.wrist) }, uArm: { value: g3(at.wrist).sub(g3(at.elbow)).normalize() }, uA: { value: col(c.main) }, uB: { value: col(c.trim) }, uC: { value: col(c.legs) }, uKind: { value: c.cut ?? 0 } };
  let body = '', bump = '';
  if (kind === 'skin') { m.color = col(c.skin); m.roughness = 0.5; m.sheen = 0.22; m.sheenRoughness = 0.55; m.sheenColor = col('#ff9a80'); m.specularIntensity = 0.7; u.uB.value = col(c.hair);
    body = `if(collar(r)>.011 && r.y>.9 && abs(r.x)<.2) discard; if(abs(r.x)>.2 && cuff(r)<-.012) discard; if(r.y>.086 && r.y<.3) discard;
      float lip=vMask.r; lip=smoothstep(.22,.55,lip); vec3 rose=col*vec3(.90,.60,.60)+vec3(.02,.0,.005); float seam=smoothstep(.0014,.0,abs(r.y-uMouth.y+.0004))*lip; col=mix(col,rose,lip*.7); col*=1.-.35*seam; rough=mix(rough,.3,lip*.8);
      vec3 e=vec3(abs(r.x)-uEye.x,r.y-uEye.y,r.z-uEye.z); float rim=smoothstep(.0045,.0,abs(length(e.xy*vec2(.66,1.3))-.0092))*smoothstep(-.012,.004,e.z); col=mix(col,col*vec3(.50,.36,.34),rim*.55*smoothstep(-.004,.003,e.y)+rim*.18);
      vec3 ck=vec3(sign(r.x)*.037,uEye.y-.030,uEye.z+.002); float blush=exp(-dot(r-ck,r-ck)/.00030); col=mix(col,col*vec3(1.10,.72,.66),blush*.42); vec3 ns=r-vec3(0.,uMouth.y+.026,uMouth.z+.012); col=mix(col,col*vec3(1.05,.80,.76),.3*exp(-dot(ns,ns)/.00012));
      float fr=smoothstep(.70,.82,n3(r*560.))*exp(-dot(e*vec3(.6,1.,1.)+vec3(0.,.020,0.),e*vec3(.6,1.,1.)+vec3(0.,.020,0.))/.00030); col*=1.-.16*fr; col*=mix(1.,.16,vMask.b);
      col*=.95+.10*n3(r*150.); col=mix(col,col*vec3(1.05,.87,.82),.35*smoothstep(.45,.75,n3(r*26.))); if(r.y>uEye.y-.07){ float h=hairline(r)+.0035*(n3(r*900.)-.5); col=mix(col,uB*.24,.93*smoothstep(-.0035,.0045,h)); rough=mix(rough,.7,smoothstep(-.003,.004,h)); }
      if(r.y<.3){ float nail=0.; }`;
    bump = `float f=1.-smoothstep(.25,.8,fwidth(vRest.x)*900.+fwidth(vRest.y)*900.); normal=bumped(normal,-vViewPosition,(n3(vRest*1500.)*.00009+n3(vRest*vec3(500.,900.,500.))*.00010*(1.+3.*vMask.r))*f);`; }
  else if (kind === 'suit') { m.roughness = 0.38; m.sheen = 0.6; m.sheenRoughness = 0.35; m.sheenColor = col('#8c98d8'); m.clearcoat = 0;
    body = `float nk=collar(r); if(nk<0. && abs(r.x)<.2 && r.y>.9) discard; float cf=cuff(r); if(cf>.002) discard; if(hem(r)>0.) discard;
      float hipLine=.70+.055*smoothstep(.02,.13,abs(r.x)); float leg=abs(r.x)<.3?smoothstep(.0012,-.0012,r.y-hipLine):0.; vec3 lo=uA; float edge=0., glit=0.; float side=r.z>0.?1.:-1.;
      if(uKind<.5){ float sw=r.y-.98-.22*(r.x*side+.05)-.05*sin(r.x*side*17.); lo=mix(uA,uA*vec3(.30,.40,.72),smoothstep(.02,-.22,sw)); float tip=smoothstep(.128,.050,r.x*side); edge=smoothstep(.0013,.0,abs(sw)-.0118*tip)*step(.02,tip)+smoothstep(.0008,.0,abs(sw-.026*tip)-.0038*tip)*step(.02,tip); glit=smoothstep(.10,.0,sw-.03)*step(.034,sw); edge*=step(abs(r.x),.148); }
      else if(uKind<1.5){ vec2 q=vec2(r.x,r.y-.93); float a=atan(q.x,q.y),d=length(q); float ray=abs(fract(a*2.546+.5)-.5)*d; edge=smoothstep(.0065,.0055,ray)*step(.03,d)*step(d,.26)*step(abs(r.x),.2); lo=mix(uA,uA*.42,smoothstep(.02,.24,d)); glit=smoothstep(.17,.03,d)*step(.02,d)*step(.008,ray); }
      else if(uKind<2.5){ float ch=r.y-1.06+.85*abs(r.x); float k=ch/.034; edge=smoothstep(.5,.46,abs(fract(k)-.5)*2.)*step(-3.,k)*step(k,0.)*step(abs(r.x),.2); lo=mix(uA*.55,uA*1.15,smoothstep(-.15,.08,ch)); glit=smoothstep(0.,.05,ch)*smoothstep(.12,.05,ch); }
      else { float w=.062+.022*cos((r.y-.93)*17.); float p=abs(r.x)-w; float in1=step(abs(r.x),.2); lo=mix(uA,uA*.35,smoothstep(-.002,.002,p)*in1); lo=mix(lo,uA*.35,1.-in1); edge=smoothstep(.0045,.0037,abs(p))*in1+smoothstep(.0022,.0016,abs(p-.010))*in1; glit=smoothstep(.06,.0,-p)*step(p,-.008)*in1*smoothstep(.80,.95,r.y); }
      if(abs(r.x)>.162){ float up=-cf; lo=mix(uKind>2.5?uA*.35:uKind>1.5?uA*.55:uA, uA*vec3(.42,.48,.70), smoothstep(.20,.02,up)*(uKind<1.5?1.:0.)); edge=smoothstep(.0085,.0075,abs(up-.205))+smoothstep(.0030,.0024,abs(up-.187)); glit=smoothstep(.335,.225,up)*step(.216,up)*.8; }
      lo=mix(lo,uB,clamp(edge,0.,1.)); vec2 g=vec2(r.x+ (abs(r.x)>.2?r.z:0.),r.y)*vec2(135.,135.); g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g); float rnd=h1(vec3(id,side)); vec2 o=fract(g)-.5; float far=smoothstep(.9,.35,fwidth(g.x)+fwidth(g.y)); float gem=smoothstep(.34,.27,length(o)/(.55+.6*rnd))*step(1.-.75*glit,h1(vec3(id*1.7,side+3.)))*step(.02,glit)*(1.-leg);
      float tw=pow(h1(vec3(id,floor(dot(normalize(vViewPosition),vec3(5.,7.,3.))*3.+atan(o.y,o.x)*1.3))),5.); lo=mix(lo,mix(uB*.5+.45,vec3(1.),.4)*(.45+1.3*tw),gem*mix(.45,1.,far)); rough=mix(rough,.10,gem);
      float trim=smoothstep(.0062,.0054,nk)*step(abs(r.x),.2)*step(.9,r.y)+(abs(r.x)<.3?smoothstep(.0036,.0028,abs(r.y-hipLine-.0035)):0.)+smoothstep(-.0075,-.0066,cf)*step(.2,abs(r.x)); lo=mix(lo,uB*.9,clamp(trim,0.,1.)); col=mix(lo,uC,leg); rough=mix(rough,.58,leg); col*=.95+.07*n3(r*420.);`;
    bump = `float f=1.-smoothstep(.3,.9,fwidth(vRest.y)*1500.); float knit=sin(vRest.y*5200.)*sin((vRest.x+vRest.z)*4200.)*.000018*f; float fold=(n3(vRest*vec3(38.,90.,38.))*.0008+n3(vRest*vec3(90.,60.,90.))*.0003)*(1.-smoothstep(.04,.16,fwidth(vRest.y)*140.)); normal=bumped(normal,-vViewPosition,knit+fold);`; }
  else if (kind === 'hair') { m.color = col(c.hair); m.roughness = 0.4; m.specularIntensity = 0.85;
    body = (part === 'cap' ? 'if(hairline(r)<.0015+.004*(n3(r*700.)-.5)) discard; ' : '') + (plain ? 'col*=.42; rough=.6;' : `float t=vMask.r, x=abs(vMask.b*2.-1.); float s=n3(vec3(vMask.b*7.+t*61.,vMask.g*2.5,t*9.)); col*=(.50+.75*t)*(.62+.62*s); col=mix(col,col*vec3(1.35,1.12,.9),.5*t*vMask.g); rough=.40+.26*s; col*=1.-.30*x*x; ${part === 'brows' ? 'col=mix(col*1.5,vec3(.16,.09,.06),.35); rough=.8;' : ''} ${part === 'locks' ? 'col*=mix(.9,1.,smoothstep(.0,.12,vMask.g));' : ''}`); }
  else if (kind === 'lash') { m.color = col('#130c09'); m.roughness = 0.6; }
  else if (kind === 'teeth') { m.color = col('#d9cfc0'); m.roughness = 0.3; body = 'float g=abs(fract(abs(r.x)/.0068)-.5); col*=(smoothstep(.030,.008,abs(r.x))*.78+.10)*mix(.72,1.,smoothstep(.5,.42,g)); if(r.y<uMouth.y-.004) col*=.45;'; }
  else if (kind === 'tie') { m.color = col(c.tie); m.roughness = 0.75; m.sheen = 1; m.sheenColor = col('#ffc4da'); }
  else { m.roughness = 0.3; m.specularIntensity = 0.4; m.clearcoat = 0.45; m.clearcoatRoughness = 0.04; m.map = iris(c.eye); body = 'float y=r.y-uEye.y; col*=mix(.42,1.,smoothstep(.0072,.0015,y))*mix(.75,1.,smoothstep(-.0085,-.004,y)); col*=mix(vec3(1.),vec3(1.,.86,.82),smoothstep(.006,.011,abs(abs(r.x)-uEye.x)));'; }
  const masked = part !== 'eyeL' && part !== 'eyeR', V_ = 'varying vec3 vRest; varying vec4 vMask;\n';
  m.onBeforeCompile = (s) => { lit(s); Object.assign(s.uniforms, u); s.vertexShader = V_ + (masked ? 'attribute vec4 mask;\n' : '') + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvRest=position; vMask=${masked ? 'mask' : 'vec4(0.)'};`);
    s.fragmentShader = V_ + 'uniform vec3 uEye,uMouth,uNeck,uCrown,uMid,uWrist,uArm,uA,uB,uC; uniform float uKind;\n' + NOISE + CUT + BUMP + curve(at.line) + '\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 r=vRest; vec3 col=diffuseColor.rgb; float rough=roughnessFactor; ${body} diffuseColor.rgb=col; roughnessFactor=rough; }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ ${bump} }`); };
  m.customProgramCacheKey = () => 'gym-' + kind + (part === 'cap' || part === 'bun' || part === 'locks' || part === 'brows' ? part : '') + masked; return m;
}
function iris(colour) {
  const c = document.createElement('canvas'), N = 512, h = N / 2; c.width = c.height = N; const g = c.getContext('2d'), w = g.createRadialGradient(h, h, 90, h, h, h); w.addColorStop(0, '#e9e4df'); w.addColorStop(0.75, '#ddd3cc'); w.addColorStop(1, '#c79a8c'); g.fillStyle = w; g.fillRect(0, 0, N, N); const base = new THREE.Color(colour), R = 122, st = (k) => '#' + base.clone().multiplyScalar(k).getHexString();
  const r = g.createRadialGradient(h, h, 20, h, h, R); r.addColorStop(0, st(1.5)); r.addColorStop(0.45, st(1.25)); r.addColorStop(0.82, st(0.8)); r.addColorStop(0.95, st(0.22)); r.addColorStop(1, st(0.22) + '00'); g.fillStyle = r; g.beginPath(); g.arc(h, h, R, 0, 7); g.fill();
  for (let i = 0; i < 260; i++) { const a = i * 2.399, k = Math.random(); g.globalAlpha = 0.22; g.strokeStyle = k > 0.45 ? st(2.4) : st(0.35); g.lineWidth = 1 + Math.random() * 1.6; const r0 = 46 + Math.random() * 14, r1 = 70 + Math.random() * 38; g.beginPath(); g.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0); g.lineTo(h + Math.cos(a + 0.04) * r1, h + Math.sin(a + 0.04) * r1); g.stroke(); } g.globalAlpha = 1; const p = g.createRadialGradient(h, h, 38, h, h, 50); p.addColorStop(0, '#040303'); p.addColorStop(1, '#04030300'); g.fillStyle = p; g.beginPath(); g.arc(h, h, 50, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}
