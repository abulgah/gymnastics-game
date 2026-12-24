import { beamSuede, installSupports } from './beamFinish.js';
// Beam and bars: the equipment, and how she looks and is filmed on it. The rules are in shared/beam.js and shared/bars.js; falls, replays, scores and stumbles all come from the floor.
import { Spring } from '/shared/spring.js'; import * as THREE from 'three'; import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'; import { Beam, LONG, TOP, WIDE } from '/shared/beam.js'; import { Bars, BARS, LEN, SHORT } from '/shared/bars.js'; import { TAU } from '/shared/flight.js'; import { bouncer, DEEP, FOAM, Tramp } from '/shared/tramp.js'; import { PIT, HOME } from '/shared/hub.js'; import { $, C, clamp, ease, FloorPlay, KEYS, lerp, MAT, V, X } from './floorplay.js'; import { mix, pose, POSES } from './gymnast.js'; import { act, JUMP, low } from './acts.js'; import { play } from './films.js'; import { longSwing, runPose, tkachev } from './moves.js'; import { Ragdoll } from './ragdoll.js'; import { canvas, stuff } from './gym.js'; import * as sticks from './sticks.js'; import * as sound from './sound.js';
const PAD = 0.1, QUARTER = Math.PI / 2, D = 180 / Math.PI, box = (w, h, d, r = 0.02) => (h <= 0.013 ? new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, h / 2, 0) : new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1))), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const kit = () => { const root = new THREE.Group(); root.position.set(C[0], MAT, C[1]); const add = (g, m, x, y, z, r) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; root.add(o); return o; }; return { root, add }; };
const mats = (add, L) => { const m = stuff('terry_cloth', [10, 5], { plain: true, mat: { color: '#27489c', roughness: 0.85 } }), edge = std('#e8ecf6', { roughness: 0.8 }); for (const [w, d, x, z] of L) { add(box(w, PAD, d, 0.035), m, x, PAD / 2, z); add(box(w - 0.02, 0.012, 0.05, 0.004), edge, x, PAD + 0.0, z + d / 2 - 0.06); add(box(w - 0.02, 0.012, 0.05, 0.004), edge, x, PAD + 0.0, z - d / 2 + 0.06); } };
const strut = (add, m, a, b, r) => { const d = V(...b).sub(V(...a)), o = add(new THREE.CylinderGeometry(r, r, d.length(), 16), m, ...V(...a).add(V(...b)).multiplyScalar(0.5).toArray()); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
export function beamKit() {
  const { root, add } = kit(), top = PAD + TOP;
  mats(add, [[4.2, 2.6, -2.1, 0], [4.2, 2.6, 2.1, 0], [2.4, 2.6, 5.4, 0], [2.4, 2.6, -5.4, 0]]);
  const rail = new THREE.Group();
  rail.position.y = top;
  root.add(rail);
  const dark = std('#182031', {roughness:.47});
  function mount(geometry, material, x, y, z, angle=0) {
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    mesh.rotation.y=angle;
    mesh.castShadow=mesh.receiveShadow=true;
    rail.add(mesh);
  }
  mount(box(LONG*2,.13,WIDE*2,.009),beamSuede(),0,-.065,0);
  mount(box(LONG*2,.05,.114,.008),dark,0,-.145,0);
  const badge = canvas(2048,96,(g,w,h)=>{
    g.fillStyle='#15294d';
    g.fillRect(0,0,w,h);
    g.fillStyle='#f4bb58';
    for(const x of [0,1450]) g.fillRect(x,43,598,10);
    g.fillStyle='white';
    g.textAlign='center';
    g.font='italic 900 78px Barlow, sans-serif';
    g.fillText('AIKEN  GYMNASTICS',w/2,77,780);
  });
  const label = std('#fff',{map:badge});
  for(const sign of [-1,1]) {
    mount(box(.022,.16,.113,.009),dark,sign*(LONG+.006),-.085,0);
    mount(new THREE.PlaneGeometry(2.1,.044),label,0,-.145,sign*.0575,sign<0?Math.PI:0);
  }
  root.userData.gives=[[rail,top]];

  // Keep a playable silhouette on slow connections or if the model is unavailable.
  const fallback = [], steel = std('#8993a2',{metalness:.7,roughness:.36});
  for (const x of [-1.75,1.75]) {
    fallback.push(add(new THREE.CylinderGeometry(.04,.055,1.05,16),steel,x,PAD+.56,0));
    fallback.push(add(box(.12,.06,1.25),steel,x,PAD+.03,0));
  }
  installSupports(root,fallback,PAD);
  return root;
}
export function barsKit() {
  const { root, add } = kit(), steel = std('#c9ced6', { metalness: 0.95, roughness: 0.22 }), wood = std('#d9b98c', { roughness: 0.62 }), dark = std('#232833', { roughness: 0.45, metalness: 0.4 }), wire = std('#aeb4bd', { metalness: 0.9, roughness: 0.35 }); mats(add, [[4, 3.2, -2, 0], [4, 3.2, 2, 0], [2.4, 3.2, 5.2, 0], [2.4, 3.2, -5.2, 0]]); const rails = {};
  for (const [k, b] of Object.entries(BARS)) { const y = b.y + PAD; rails[k] = add(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 24), wood, b.x, y, 0, [QUARTER, 0, 0]); for (const s of [-1, 1]) { const z = s * 1.24; add(new THREE.SphereGeometry(0.045, 20, 14), steel, b.x, y, z); add(new THREE.CylinderGeometry(0.024, 0.024, 0.9, 20), steel, b.x, y - 0.45, z); add(new THREE.CylinderGeometry(0.034, 0.04, y - 0.8, 20), dark, b.x, (y - 0.8) / 2, z); add(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 20), steel, b.x, y - 0.84, z); add(new THREE.CylinderGeometry(0.16, 0.19, 0.05, 28), dark, b.x, 0.03, z); strut(add, wire, [b.x, y, z], [Math.sign(b.x) * 2.7, 0.02, s * 1.95], 0.006); strut(add, wire, [b.x, y, z], [Math.sign(b.x) * 2.7, 0.02, s * 1.35], 0.006); } } for (const s of [-1, 1]) strut(add, steel, [BARS.low.x, 0.45, s * 1.24], [BARS.high.x, 0.45, s * 1.24], 0.022); root.userData.rails = rails; return root;
}
const ON = pose({ curl: 0, hipL: 13, hipR: -11, knee: 3, kneeR: 5, ank: 6, out: -5, arm: 84, armOut: 78, elb: 6, head: -10, grip: 6 }), HANG = pose({ curl: -5, hip: -5, knee: 1, ank: 60, arm: 176, armOut: 5, elb: 3, out: 0, head: 6, grip: 38 }), IN = pose({ curl: 22, hip: 36, knee: 2, ank: 60, arm: 122, armOut: 3, elb: 5, out: 0, head: 10, grip: 38 }), SPLITZ = pose({ curl: 14, hip: 78, knee: 1, ank: 60, arm: 78, armOut: 34, elb: 4, outL: 44, outR: 44, head: -14, grip: 20 }), REACH = pose({ curl: 8, hip: 20, knee: 4, ank: 55, arm: 158, armOut: 8, elb: 5, head: -16, grip: 30 });
export class BeamPlay extends FloorPlay {
  constructor(o) { super(o); this.kit = beamKit(); this.scene.add(this.kit); this.give = new Spring(9, 0.16, 0.014); }
  // The beam bends a little and hums; she goes with it.
  gave(y) { for (const [m, y0] of this.kit.userData.gives) m.position.y = y0 + y; }
  get kind_() { return 'beam'; } rules(o) { return new Beam(o); } stuck(f) { const k = KEYS[sticks.kind()]; return f.phase === 'ready' ? `Press ${k.up} to jump up. ${k.left} and ${k.right} are other ways on` : f.phase === 'stand' && f.atEnd ? (sticks.kind() === 'keys' ? 'End of the beam. Press S to turn round, or keep holding W' : 'End of the beam. Pull the left stick back to turn round') : ''; } guide() {} floorMap() {}
  help() { const k = KEYS[sticks.kind()]; return `Walk: ${k.run}  ·  Balance: left and right  ·  Dance: flick ${k.up} or ${k.left}, hold ${k.right} to turn  ·  Leap: flick while walking  ·  ${k.back} then flick: ${k.left} handspring, ${k.right} cartwheel, ${k.up} tuck  ·  ${k.m1} and ${k.m2} change the moves`; }
  under(o) { return PAD + (this.f.down && o.phase !== 'air' ? 0 : o.doll || o.rise != null ? 0 : TOP); }
  tilt(f) { return f.down || /air|fall|end/.test(f.phase) ? super.tilt(f) : f.phase === 'turn' ? f.tip : f.tip; }
  shot(dt) {
    const f = this.f, P0 = f.phase; if (P0 === 'mounting' || P0 === 'leaving') { if (this.wasPhase !== P0 && this.last) this.blend(P0, this.wasPhase); this.wasPhase = P0; this.line = V(1, 0, 0); return { x: C[0] + f.x, y: 1, z: C[1], phase: P0, turn: f.dir, twist: 0, angle: 0, film: { id: f.m.id, k: f.t / f.m.s.time, x: P0 === 'leaving' ? f.from0 : 0, way: Math.sin(f.dir) >= 0 ? 1 : -1 } }; }
    const o = super.shot(dt); o.base = o.pose; /* tomorrow's easing starts from this, not from what the tipping adds below, or it would pile up frame by frame */ if (P0 === 'ready') { o.pose = this.waiting(f); return o; } if (P0 === 'pivot') { const q = act('pivot', f.t / 0.75); o.pose = q; o.spin = -(q.tw * Math.PI) / 180; o.angle = 0; o.line = true; return o; } const up = !f.down && !o.doll && o.rise == null; if (!up) return o; const p = f.phase, t = clamp(f.tip, -1, 1); if (p === 'stand' && f.was !== 'back') o.pose = mix(o.pose, ON, 0.9); else if (p === 'run') { const w = runPose(f.steps % 2, 0), q = mix(ON, w, 0.42); for (const s of 'LR') { q['arm' + s] = 84; q['armOut' + s] = 78; q['elb' + s] = 6; q['out' + s] = -5; } o.pose = q; o.angle = 0.02; o.tip = 0; }
    else if (p === 'settle' || p === 'punch') { o.pose = { ...o.pose, outL: -5, outR: -5, hipL: o.pose.hipL + 5, hipR: o.pose.hipR - 5 }; } 
    // Tipping: hips go one way, arms and the free leg go the other.
    if (o.pose && /stand|run|settle|punch|turn/.test(p) && f.leg !== 'wolf') { const w = Math.abs(t); o.tip = t * 0.3; o.pose = { ...o.pose, side: (o.pose.side ?? 0) - 13 * t }; if (p !== 'turn' && p !== 'punch') { const flail = w > 0.45 ? Math.sin(f.clock * 15) * 16 * (w - 0.45) : 0; o.pose.armOutL -= 58 * t + flail; o.pose.armOutR += 58 * t - flail; if (w > 0.5) o.pose[t > 0 ? 'outR' : 'outL'] += 60 * (w - 0.5); } } o.line = true; return o;
  }
  draw(o, dt) { if (!o.film) return super.draw(o, dt); const F = o.film, q = play(this.girl, F.id, F.k, { x: C[0] + F.x, y: MAT + PAD, z: C[1] }, F.way); this.even.step(dt, { floor: MAT + PAD }); this.neat(o, dt, MAT + PAD); o.x = q.x; o.y = q.y - MAT - PAD; }
  // Once she's off the beam it's the mat that stops her.
  ground(o) { return MAT + PAD + (this.f.down || o.doll || o.rise != null ? 0 : TOP); }
  // Whatever foot (or hand) is holding her stays on the line.
  fix(o) { if (!o.line || o.phase === 'air' || o.phase === 'leap') return; const g = this.girl; if (o.act) { const off = C[1] - low(g).z; this.lineAt = lerp(this.lineAt ?? off, off, 0.25); g.root.position.z += clamp(this.lineAt, -0.3, 0.3); return g.root.updateMatrixWorld(true); } const k = o.phase === 'hands' && o.hand > 0.5 ? ['handL', 'handR'] : ['footL', 'footR'], a = g.at(k[0]), b = g.at(k[1]), at = Math.abs(a.y - b.y) < 0.05 ? (a.z + b.z) / 2 : a.y < b.y ? a.z : b.z, off = C[1] - at; this.lineAt = lerp(this.lineAt ?? off, off, 0.4); g.root.position.z += o.phase === 'hands' ? off * 0.7 : this.lineAt; g.root.updateMatrixWorld(true); }
  drop(floor) { const f = this.f; this.doll = new Ragdoll(this.girl, this.was, this.wasDt, () => MAT + PAD, f.down ? [] : [{ min: [C[0] - LONG, MAT + PAD + TOP - 0.17, C[1] - 0.05], max: [C[0] + LONG, MAT + PAD + TOP - 0.02, C[1] + 0.05] }]); if (!f.down) { const right = V(-Math.sin(f.dir + QUARTER), 0, -Math.cos(f.dir + QUARTER)); this.doll.push(right.multiplyScalar(2.1 * (f.side ?? 1))); } }
  // Behind her while she balances, so the ten centimetres are always in front of you. Side-on for everything that flies.
  camera(o, dt, slow) {
    const f = this.f, fly = /hands|air|punch|saving|fall/.test(o.phase) || f.down || slow, low = o.phase === 'fall' || (f.down && o.phase !== 'air'), c = V(o.x, 0, C[1]), h = f.view, y = MAT + PAD + TOP; if (!fly && o.phase !== 'end') { const w = V(Math.sin(h), 0, Math.cos(h)), dance = o.phase === 'dance', e = c.clone().addScaledVector(w, dance ? -2.6 : -2.75).add(V(0, y + 1.3, dance ? 2.2 : 0.55)), l = c.clone().addScaledVector(w, dance ? 0 : 0.9).setY(y + (dance ? 0.72 : 0.62)), q = 1 - Math.exp(-dt * 3); this.eye.lerp(e, q); this.sight.lerp(l, 1 - Math.exp(-dt * 5)); return this.aim(41, q); }
    const e = V(lerp(o.x, C[0], 0.35), low ? 1.7 : y + 0.35, C[1] + 5.6), l = V(o.x, low ? 0.95 : y + clamp(o.y * 0.5, 0.2, 0.9), C[1]), q = 1 - Math.exp(-dt * (slow ? 6 : 4)); if (o.phase === 'settle' || o.phase === 'end') e.set(o.x + 1.4, 1.5, C[1] + 4.2); this.eye.lerp(e, q); this.sight.lerp(l, 1 - Math.exp(-dt * 7)); this.aim(33, q);
  }
  eyes() { this.eye.set(C[0] - 5, 3, C[1] + 1); this.sight.set(C[0], 2, C[1]); this.side = 1; }
  event(e) { if (e.e === 'sway' || e.e === 'mount') sound.hit('step', 0.4); }
}
export class BarsPlay extends FloorPlay {
  get springy() { return false; }
  constructor(o) { super(o); this.kit = barsKit(); this.scene.add(this.kit); this.flex = { low: 0, high: 0 }; }
  // Every gymnast is taught it on day one: miss the bar, get your feet under you.
  drop(floor, dt) { this.doll = new Ragdoll(this.girl, this.was, this.wasDt, () => MAT + PAD); const p = this.doll.p; const go = p.hips.v.clone(); for (const n in p) p[n].v.lerp(go, 0.9).y += /leg|shin|foot|toes|knee/i.test(n) ? -3.4 : /head|arm|hand|chest/i.test(n) ? 2.6 : 0; }
  get kind_() { return 'bars'; } rules(o) { return new Bars(o); } guide() {} floorMap() {} under() { return PAD; } tilt(f) { return f.phase === 'saving' ? super.tilt(f) : null; } stuck(f) { const k = KEYS[sticks.kind()]; return f.phase === 'ready' ? `${k.right} for a kip, ${k.up} to jump up, ${k.m1} + ${k.up} for the high bar` : f.phase === 'support' && f.t > 1 ? `Up on the bar. ${k.back} then ${k.left}: hip circle. ${k.up}: handstand. Hold ${k.back}: swing` : ''; }
  help() { const k = KEYS[sticks.kind()]; return `Hold ${k.back} through the bottom and up, let go at the top: every swing gets bigger  ·  Flick ${k.up} to let go  ·  Hold ${k.back} to catch  ·  Flick ${k.left} or ${k.right} at the top to turn  ·  Low in the swing, ${k.right}: kip`; }
  shot(dt) {
    const f = this.f, p = f.phase; if (p === 'ready') { this.wasPhase = p; return { x: C[0] + f.x, z: C[1], y: 0.8, angle: 0, twist: 0, spin: 0, turn: QUARTER, phase: p, foot: 0, pose: this.waiting(f) }; }
    if (/support|circle|mounting/.test(p)) { if (this.wasPhase !== p && this.last) this.blend(p, this.wasPhase); this.wasPhase = p; this.line = V(1, 0, 0); const b = BARS[f.bar], id = p === 'support' ? 'support' : p === 'circle' ? f.act.id : f.m.id, k = p === 'support' ? (f.t / 3) % 1 : f.t / (p === 'circle' ? f.act.s.time : f.m.s.time); return { x: C[0] + f.x, y: f.y, z: C[1], phase: p, twist: 0, angle: 0, bar: f.bar, film: p === 'mounting' ? { id, k, x: 0, y: 0, way: 1 } : { id, k, x: b.x, y: b.y, way: f.face } }; }
    if (p !== 'swing' && p !== 'flight') { const o = super.shot(dt); if (p === 'air' && o.pose && this.last?.bar) this.even.from(0.16); return o; }
    const last = this.last, soft = (q, s) => (last?.pose ? mix(last.pose, q, 1 - Math.exp(-dt / s)) : q), o = { x: C[0] + f.x, z: C[1], y: f.y, angle: f.a, twist: f.face > 0 ? Math.PI : 0, turn: -QUARTER, phase: p, foot: null, spin: 0, bar: f.bar }; if (last && this.wasPhase !== p) this.blend(p, this.wasPhase); this.wasPhase = p; this.line = V(1, 0, 0);
    if (p === 'swing') { const k = clamp((LEN - f.r) / (LEN - SHORT)), b = BARS[f.bar], arch = clamp(f.w * f.face * 0.05, -0.3, 0.3) * (1 - k); const way = Math.sign(f.w) || 1, back = way === f.face; /* the shape she'll be in once the easing below has caught up */ let q = back ? longSwing((f.a * way + Math.abs(f.w) * 0.05) * 180 / Math.PI, k, clamp(Math.abs(f.w) / 2.4)) : mix(HANG, IN, k); if (!back) { q.hipL -= 26 * arch; q.hipR -= 26 * arch; q.curl -= 20 * arch; } if (f.bar === 'low') { const n = clamp(1.25 - Math.abs(f.a) * 1.15) * (1 - k * 0.6); q.kneeL += 92 * n; q.kneeR += 92 * n; } o.pose = soft(q, 0.05); o.pin = [C[0] + b.x, b.y, f.a]; if (f.pir) { o.twist += f.pir; o.pose.armOutL = o.pose.armOutR = 3; } this.flex[f.bar] = f.w * f.w * f.r * 0.0019; this.load_ = [f.a, f.bar]; }
    else {
      const F = f.fly, k = clamp(f.t / F.T), id = F.id; if (/^(tkachev|hindorff|ricna)$/.test(id)) { const s = F.w < 0 ? -1 : 1, q = tkachev(k, F.a0 * s * 180 / Math.PI), g = this.girl, b = BARS[F.to]; o.angle = s * q.angle; o.twist = F.face0 > 0 ? Math.PI : 0; o.pose = soft(q.pose, 0.02); /* the last stretch: her hands really go to the bar */ const e = F.reach > 0.86 ? ease((k - 0.6) / 0.38) : 0; if (e) { const h = g.palm('L').add(g.palm('R')).multiplyScalar(0.5).sub(g.root.position); o.x = lerp(o.x, C[0] + b.x - h.x, e); o.y = lerp(o.y, b.y - h.y, e); } return o; } const flip = /jaeger|gienger/.test(id), s = F.w < 0 ? -1 : 1, same = /tkachev|jaeger|gienger|hindorff|church|ricna/.test(id), to = same ? F.land + s * TAU - (flip ? s * TAU : 0) : /pak|bhardwaj|ezhova/.test(id) ? F.land - TAU : F.land, mid = Math.sin(Math.PI * clamp(k * 1.1)), wide = clamp(mid * 1.3);
      o.angle = id === 'jumphigh' ? lerp(0.1, F.land, ease(k)) : lerp(F.a0, to, lerp(k, ease(k), 0.4)); const t0 = F.face0 > 0 ? Math.PI : 0, e = ease((k - 0.15) / 0.7); o.twist = id === 'jumphigh' ? Math.PI : t0 + (F.face1 !== F.face0 ? Math.PI * e : id === 'bhardwaj' || id === 'vanleeuwen' ? TAU * e : 0);
      o.pose = soft(/piketkachev|church|intkachev/.test(id) ? mix(REACH, JUMP.pike, wide * 0.8) : same && !flip ? mix(REACH, SPLITZ, wide) : id === 'straddleback' || id === 'ezhova' ? mix(REACH, SPLITZ, wide) : flip ? mix(REACH, id === 'jaeger' ? SPLITZ : POSES.straight, clamp(mid * 1.35)) : F.to === 'high' ? mix(REACH, IN, 0.35 * mid) : mix(REACH, POSES.straight, 0.6 * mid), 0.05);
    }
    return o;
  }
  draw(o, dt) { if (o.film) { const F = o.film, q = play(this.girl, F.id, F.k, { x: C[0] + F.x, y: MAT + PAD + F.y, z: C[1] }, F.way, true); this.even.step(dt, { floor: MAT + PAD, hold: q.palms }); this.neat(o, dt, MAT + PAD); o.x = q.x; o.y = q.y - MAT - PAD; return; } if (!o.pin) return super.draw(o, dt); const g = this.girl, [bx, by, a] = o.pin, Y = MAT + PAD + by; g.set(o.pose); let ang = o.angle; const hold = () => { g.place(o.x, Y - 0.5, o.z, o.turn, ang, o.twist); return g.palm('L').add(g.palm('R')).multiplyScalar(0.5); }; let h = hold(); const r = g.root.position, n = Math.atan2(r.x - h.x, h.y - r.y); ang += Math.atan2(Math.sin(a - n), Math.cos(a - n)); h = hold(); const dip = this.flex[o.bar]; const at = V(bx, Y, o.z); at.x += Math.sin(a) * dip; at.y -= Math.cos(a) * dip; g.root.position.add(at.sub(h)); g.root.updateMatrixWorld(true); this.even.step(dt, { hold: at.set(bx + Math.sin(a) * dip, Y - Math.cos(a) * dip, o.z) }); this.neat(o, dt, MAT + PAD); g.gripRail(at); o.x = g.root.position.x; o.y = g.root.position.y - MAT - PAD; }
  dress(dt) { super.dress(dt); const R = this.kit.userData.rails, f = this.f; for (const k of ['low', 'high']) { if (f.phase !== 'swing' || f.bar !== k) this.flex[k] *= Math.exp(-dt * 9); const a = f.a ?? 0, b = BARS[k], d = this.flex[k] * (f.phase !== 'swing' ? Math.cos(this.clock * 40) : 1); R[k].position.set(b.x + Math.sin(a) * d, b.y + PAD - Math.cos(a) * d, 0); } }
  camera(o, dt, slow) { const land = /punch|saving|settle|fall|end/.test(o.phase), x = lerp(C[0], o.x, o.phase === 'swing' ? 0.25 : 0.75), e = land ? V(o.x + 1.2, 1.55, C[1] + 4.8) : V(C[0] + 1.1, 2.05, C[1] + 7.4), l = land ? V(o.x, 1.0, C[1]) : V(x, lerp(2, o.y + 0.2, o.phase === 'air' ? 0.6 : 0.25), C[1]), q = 1 - Math.exp(-dt * (slow ? 5 : 3)); this.eye.lerp(e, q); this.sight.lerp(l, 1 - Math.exp(-dt * 6)); this.aim(land ? 32 : 36, q); }
  eyes() { this.eye.set(C[0] + 3, 1.8, C[1] + 8); this.sight.set(C[0], 2, C[1]); this.side = 1; }
  event(e) { if (e.e === 'catch') { sound.hit('hands', 0.9); this.word(e.q); this.fx.puff(this.girl.at('handL'), 10, 0.8); } else if (e.e === 'swish') sound.hit('step', clamp(e.v * 0.05, 0.05, 0.35), 0.6); }
}

// The trampoline (4.6 x 2.6 metres) and its little brother by the pit. The bed really sinks where she lands.
const HIGH = 0.92, PITH = 0.86;
export function trampKit(small = false) {
  const { root, add } = kit(), W = small ? 2 : 4.6, L = small ? 2 : 2.7, y = small ? PITH : HIGH, blue = stuff('fabric_leather_02', [6, 1], { plain: true, mat: { color: '#1d52c4', roughness: 0.5 } }), steel = std('#c3c9d2', { metalness: 0.9, roughness: 0.28 }), dark = std('#1f242d', { roughness: 0.6 });
  for (const s of [-1, 1]) { add(box(W, 0.07, 0.36, 0.03), blue, 0, y + 0.03, s * (L / 2 - 0.18)); add(box(0.36, 0.07, L - 0.72, 0.03), blue, s * (W / 2 - 0.18), y + 0.03, 0); add(new THREE.CylinderGeometry(0.03, 0.03, W, 14), steel, 0, y - 0.04, s * (L / 2 - 0.04), [0, 0, QUARTER]); add(new THREE.CylinderGeometry(0.03, 0.03, L, 14), steel, s * (W / 2 - 0.04), y - 0.04, 0, [QUARTER, 0, 0]); for (const x of [-1, 1]) { strut(add, steel, [x * (W / 2 - 0.1), y - 0.04, s * (L / 2 - 0.06)], [x * (W / 2 - 0.45), 0.03, s * (L / 2 - 0.06)], 0.026); add(box(0.4, 0.05, 0.1, 0.02), dark, x * (W / 2 - 0.45), 0.03, s * (L / 2 - 0.06)); } }
  const web = canvas(1024, 512, (g, w, h) => { g.fillStyle = '#e9ebe6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9bdb8'; g.lineWidth = 2; for (let i = 0; i < w; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 9) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.strokeStyle = '#c8322f'; g.lineWidth = 10; g.strokeRect(w * 0.27, h * 0.14, w * 0.46, h * 0.72); g.beginPath(); g.moveTo(w / 2 - 34, h / 2); g.lineTo(w / 2 + 34, h / 2); g.moveTo(w / 2, h / 2 - 34); g.lineTo(w / 2, h / 2 + 34); g.stroke(); }), geo = new THREE.PlaneGeometry(W - 0.62, L - 0.62, 34, 20); geo.rotateX(-QUARTER); const bed = add(geo, std('#fff', { map: web, roughness: 0.85, side: THREE.DoubleSide }), 0, y, 0); bed.castShadow = false; add(new THREE.PlaneGeometry(W - 0.2, L - 0.2), std('#0b0d12', { roughness: 1 }), 0, 0.02, 0, [-QUARTER, 0, 0]);
  const P = geo.attributes.position, hx = (W - 0.62) / 2, hz = (L - 0.62) / 2; root.userData.press = (x, d) => { if (Math.abs(d - (bed.userData.d ?? 0)) < 0.001 && d === 0) return; bed.userData.d = d; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getZ(i), edge = Math.min(1, (1 - (a / hx) ** 2) * 1.6) * Math.min(1, (1 - (b / hz) ** 2) * 1.6), r = Math.hypot(a - x, b); P.setY(i, -d * edge * (0.45 * Math.exp(-r * 0.9) + 0.55 * Math.exp(-r * r * 9))); } P.needsUpdate = true; geo.computeVertexNormals(); }; return root;
}
// A pit full of foam blocks that jump out of the way.
export function pitKit() {
  const root = new THREE.Group(), N = 720, cube = new THREE.InstancedMesh(new RoundedBoxGeometry(0.24, 0.24, 0.24, 1, 0.02), stuff('terry_cloth', [1,1], {plain:true, mat:{roughness:1,normalScale:new THREE.Vector2(.3,.3)}}), N), W = PIT.x1 - PIT.x0, L = PIT.z1 - PIT.z0, wallM = stuff('fabric_leather_02', [8, 1], { plain: true, mat: { color: '#1f4bb0', roughness: 0.5 } }), add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; root.add(o); }, cx = (PIT.x0 + PIT.x1) / 2, cz = (PIT.z0 + PIT.z1) / 2; for (const s of [-1, 1]) { add(box(W + 0.4, 0.78, 0.2, 0.05), wallM, cx, MAT + 0.39, cz + s * (L / 2 + 0.1)); add(box(0.2, 0.78, L + 0.4, 0.05), wallM, cx + s * (W / 2 + 0.1), MAT + 0.39, cz); } add(box(W, 0.3, L), std('#26408c'), cx, MAT + 0.15, cz);
  const C3 = ['#244774', '#f1ac49', '#2f6c97', '#408c99', '#c4d5df', '#16304d'].map((c) => new THREE.Color(c)), one = Array.from({ length: N }, (_, i) => { const r = (n) => { const v = Math.sin((i + 1) * n) * 43758.5453; return v - Math.floor(v); }; return { x: PIT.x0 + 0.14 + r(12.98) * (W - 0.28), z: PIT.z0 + 0.14 + r(78.23) * (L - 0.28), y: MAT + 0.36 + r(37.7) * 0.34, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r(3.1) * 6, r(5.7) * 6, r(9.3) * 6)), up: 0, v: 0, sx: 0, sz: 0, i }; }), m4 = new THREE.Matrix4(), one1 = V(1, 1, 1), at = V(), put = (b) => cube.setMatrixAt(b.i, m4.compose(at.set(b.x + b.sx, b.y + b.up, b.z + b.sz), b.q, one1)); for (const b of one) { put(b); cube.setColorAt(b.i, C3[Math.floor(Math.abs(Math.sin(b.i * 91.7)) * 5.99)]); } cube.castShadow = cube.receiveShadow = true; root.add(cube); let live = 0;
  root.userData.splash = (x, z, v) => { live = 2; for (const b of one) { const dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz); if (d < 1.5) { b.v = (1.5 - d) * v * (0.25 + 0.3 * Math.abs(Math.sin(b.i))); b.sx = (dx / (d + 0.1)) * Math.max(0, 0.42 - d * 0.5); b.sz = (dz / (d + 0.1)) * Math.max(0, 0.42 - d * 0.5); } } };
  root.userData.step = (dt) => { if (live <= 0) return; live -= dt; for (const b of one) if (b.v || b.up || b.sx) { b.v -= 9.8 * dt; b.up += b.v * dt; if (b.up <= 0) { b.up = 0; b.v = 0; } if (live < 0.5) { b.sx *= 0.9; b.sz *= 0.9; } put(b); } cube.instanceMatrix.needsUpdate = true; }; return root;
}
const UPUP = pose({ curl: -2, hip: 2, knee: 2, ank: 50, arm: 172, armOut: 8, elb: 4, out: 0 }), SINK = pose({ curl: 6, hip: 26, knee: 30, ank: -8, arm: 20, armOut: 26, elb: 10, out: 2 }), DUNK = pose({ curl: 12, hip: 40, knee: 44, arm: 128, armOut: 52, elb: 30, head: -12, out: 10 });
export class TrampPlay extends FloorPlay {
  get springy() { return false; }
  constructor(o, pit = false) { super(o); this.pit = pit; this.kit = trampKit(pit); this.scene.add(this.kit); }
  get kind_() { return this.pit ? 'pit' : 'tramp'; } rules(o) { return new Tramp({ ...o, pit: this.pit }); } guide() {} floorMap() {} under() { return this.pit ? PITH : HIGH; } tilt() { return null; }
  help() { const k = KEYS[sticks.kind()]; return `At the bottom of each bounce, flick: ${k.up} higher  ·  ${k.left} back flip  ·  ${k.right} front flip  ·  In the air: hold ${k.back} to tuck, let go to open  ·  Hold ${k.back} on the bed to stop`; }
  shot(dt) {
    const f = this.f, p = f.phase, last = this.last, soft = (q, s) => (last?.pose ? mix(last.pose, q, 1 - Math.exp(-dt / s)) : q), o = { x: C[0] + f.x, z: C[1] + f.z, y: 0.8, angle: 0, twist: f.twist, spin: 0, turn: f.dir, phase: p, foot: 0 };
    if (p === 'bed') { const k = clamp(f.t / 0.32), s = Math.sin(Math.PI * k); o.pose = soft(k < 0.5 ? SINK : UPUP, k < 0.5 ? 0.06 : 0.05); o.foot = -f.sink; o.angle = lean0(this.air ?? 0) * (1 - ease(k * 2)); return o; } if (p === 'air') this.air = f.body.angle; if (p === 'foam') { const k = clamp(f.t / 0.28), up = ease((f.t - 1.1) / 0.5); o.pose = soft(DUNK, 0.08); o.angle = lean0(this.air ?? 0) * (1 - ease(k)); o.foot = -0.42 * ease(k) - 0.36 + up * 0.08; return o; } return super.shot(dt);
  }
  drop(floor, dt) { this.doll = new Ragdoll(this.girl, this.was, this.wasDt, () => floor); }
  dress(dt) { const f = this.f; this.kit.userData.press(f.x, f.phase === 'bed' ? f.sink : /stand|settle|fall/.test(f.phase) ? 0.05 : 0); super.dress(dt); }
  camera(o, dt, slow) { const y = MAT + this.under(), away = this.pit ? -1.6 : 0, e = V(C[0] + away + (this.pit ? 2.6 : 1.6), 2.5, C[1] + (this.pit ? 5.1 : 6.3)), l = V(this.pit ? lerp(C[0], o.x, 0.6) : C[0] + 0.2, y + clamp(o.y * 0.62, 0.4, 2.7), C[1]), q = 1 - Math.exp(-dt * 3.5); this.eye.lerp(e, q); this.sight.lerp(l, 1 - Math.exp(-dt * 6)); this.aim(slow ? 34 : 42, q); }
  eyes() { this.eye.set(C[0] + 4, 2.4, C[1] + 6); this.sight.set(C[0], 2, C[1]); this.side = 1; }
  event(e) { if (e.e === 'foam') { sound.hit('land', 0.9, 0.7); this.foamAt?.(C[0] + this.f.x, C[1] + this.f.z, clamp(e.v / 8, 0.3, 1) * 7); } else if (e.e === 'ten') { this.shout('Ten in a row!'); sound.hit('cheer', 0.5); } }
}
const lean0 = (a) => { a = ((a % TAU) + TAU) % TAU; return a > Math.PI ? a - TAU : a; }; export { bouncer, HOME };
