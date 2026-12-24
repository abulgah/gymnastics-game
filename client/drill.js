// The conditioning corner on the screen: push-ups and a hollow hold on the mat, and the rope. Rules in shared/drill.js.
// Hands and feet are solved every frame: the palms are flat on the mat or round the rope, and the rest of her follows.
import * as THREE from 'three'; import { aim, Drill, WORKOUTS } from '/shared/drill.js'; import { $, C, clamp, ease, el, FloorPlay, KEYS, lerp, MAT, V } from './floorplay.js'; import { mix, pose, POSES } from './gymnast.js'; import { low } from './acts.js'; import { Climb } from './climb.js'; import { cue } from './teach.js'; import * as sticks from './sticks.js'; import * as sound from './sound.js';
const D = Math.PI / 180, M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
const PLANK = { curl: 4, hip: 1, knee: 0, ank: -4, armOut: 9, out: 1, head: -10, grip: 0 };
const SAG = pose({ curl: 0, hip: 3, knee: 2, ank: 60, arm: 176, armOut: 8, elb: 3, head: 2, out: 0 }), HOLLOW = pose({ curl: 24, hip: 22, knee: 0, ank: 60, arm: 172, armOut: 6, elb: 2, head: 12, out: 0 }), HIGH = pose({ curl: 44, hip: 48, knee: 0, ank: 60, arm: 164, armOut: 8, elb: 4, head: 22, out: 0 });
// Lays a hand flat: fingers along `fwd`, palm down.
export function flat(g, s, fwd) { const b = g.b['hand' + s], u = g.at('base3' + s).sub(g.at('hand' + s)).normalize(), n = g.at('tip3' + s).sub(g.at('base3' + s)); n.addScaledVector(u, -n.dot(u)).normalize(); const f = fwd.clone().normalize(), d = V(0, -1, 0); d.addScaledVector(f, -d.dot(f)).normalize(); const basis = (a, c, q) => q.setFromRotationMatrix(M.makeBasis(a, c, a.clone().cross(c))); const from = basis(u, n, q0), to = basis(f, d, q1); const turn = to.clone().multiply(from.clone().invert()); b.parent.getWorldQuaternion(q0); b.getWorldQuaternion(q1); b.quaternion.copy(q0.invert().multiply(turn).multiply(q1)); b.updateMatrixWorld(true); }
export class DrillPlay extends FloorPlay {
  constructor(o) { super(o); const g = $('gauge') ?? Object.assign(document.createElement('div'), { id: 'gauge', hidden: true }); if (!g.parentNode) document.body.append(g); this.box = g; }
  get kind_() { return 'drill'; } guide() {} floorMap() {} tilt() { return null; } under() { return 0; }
  // On the rope her feet are holding on, so nobody straightens them for her.
  neat(...a) { if (this.id !== 'rope') super.neat(...a); }
  get id() { return this.mode.drill ?? 'pushups'; }
  rules(o) { return new Drill({ ...o, id: this.id, aim: aim(this.mode.career, this.id) }); }
  start(mode) { this.rope = new Climb(); super.start(mode); this.box.replaceChildren(el('small', '', WORKOUTS[this.id].name), this.count = el('b', ''), el('span', 'arms', this.id === 'hollow' ? 'Core' : this.id === 'rope' ? 'Grip' : 'Arms'), this.bar = el('i'), ...(this.id === 'hollow' ? [this.lane = el('div', 'lane')] : [])); this.bar.append(el('u')); if (this.id === 'hollow') this.lane.append(el('s'), el('em')); $('goal').replaceChildren(el('small', '', 'Coach Dani asks for'), el('b', '', `${this.f.goal} ${WORKOUTS[this.id].unit[1]}`), el('span', '', WORKOUTS[this.id].say)); }
  help() { return ''; }
  eyes() { const h = this.id === 'rope' ? 1.5 : 0.95; this.eye.set(C[0] + 4, h, C[1] - 1.4); this.sight.set(C[0], 0.6, C[1]); this.side = 1; }
  shot(dt) {
    const f = this.f, last = this.last, soft = (q, s) => (last?.pose ? mix(last.pose, q, 1 - Math.exp(-dt / s)) : q), o = { x: C[0], z: C[1], y: 0.8, angle: 0, twist: 0, spin: 0, turn: 0, phase: 'drill', drill: this.id, foot: null }, calm = f.phase === 'rested' ? 1 - ease(f.t / 0.4) : 1, /* once she's stopped, she's still */ shake = Math.sin(f.clock * 31) * clamp(f.tired * 1.4 - 0.5) * 1.5 * calm;
    if (this.id === 'pushups') { const down = f.phase === 'rested' ? Math.max(f.d, ease(f.t / 0.8)) : f.d; o.bend = ease(down * 0.96 + 0.02) * 0.985; o.pose = pose({ ...PLANK, curl: 4 - 9 * clamp(f.tired * 1.6 - 0.8) + shake, head: -10 - 6 * o.bend }); return o; }
    if (this.id === 'hollow') { const h = f.phase === 'rested' ? f.h * (1 - ease(f.t / 0.7)) : f.h; o.pose = soft(h < 0.5 ? mix(SAG, HOLLOW, ease(h * 2)) : mix(HOLLOW, HIGH, ease(h * 2 - 1)), 0.05); o.pose.hipL += shake * 1.4; o.pose.hipR -= shake; o.pose.curl += shake; return o; }
    o.up = this.rope.step(f, dt); return o;
  }
  draw(o, dt) {
    const g = this.girl, x = C[0], z = C[1], feet = () => Math.min(g.at('toesL').y, g.at('toesR').y) - 0.018, floor = MAT;
    if (o.drill === 'pushups') {
      const e = 6 + 124 * o.bend, set = (i) => { const p = { ...o.pose }; for (const s of 'LR') { p['elb' + s] = e; p['arm' + s] = 90 - i - e * 0.54; } g.set(p); g.place(x + 1.0, 1, z, 0, (90 - i) * D); return Math.min(g.at('handL').y, g.at('handR').y) - 0.042 - feet(); }; let i = this.tilt_ ?? 18; for (let n = 0; n < 5; n++) { const d = set(i); if (Math.abs(d) < 0.002) break; i = clamp(i - Math.asin(clamp(d / 1.15, -0.5, 0.5)) / D, -8, 40); } set(i); this.tilt_ = i;
      const r = g.root.position; r.y += floor - feet(); r.z += z + 0.5 - (g.at('handL').z + g.at('handR').z) / 2; g.root.updateMatrixWorld(true); for (const s of 'LR') flat(g, s, V(s === 'L' ? 0.12 : -0.12, 0, 1));
    } else if (o.drill === 'hollow') { g.set(o.pose); g.place(x + 1.0, 1, z + 0.1, Math.PI, -Math.PI / 2); const y = Math.min(g.at('hips').y - 0.105, g.at('chest').y - 0.115, g.at('head').y - 0.1, g.at('footL').y - 0.05, g.at('footR').y - 0.05); g.root.position.y += floor - y; g.root.updateMatrixWorld(true); }
    else { this.rope.draw(g, x, z, floor, this.f); if (this.f.phase === 'work') this.f.at = g.root.position.y; }
    o.y = g.root.position.y - floor; o.x = g.root.position.x; o.z = g.root.position.z;
  }
  camera(o, dt, slow) { const rope = this.id === 'rope', e = rope ? V(C[0] + 3.5, 1.5 + (o.up ?? 0) * 0.86, C[1] - 1.9) : V(C[0] + 3.7, 0.95, C[1] + 1.0), l = rope ? V(C[0], 1.35 + (o.up ?? 0), C[1]) : V(C[0] + 0.8, 0.42, C[1] + 0.05), q = 1 - Math.exp(-dt * 4); this.eye.lerp(e, q); this.sight.lerp(l, 1 - Math.exp(-dt * 7)); this.aim(38, q); }
  prompt(f) {
    const k = this.id, w = WORKOUTS[k]; this.box.hidden = document.body.dataset.mode !== 'play'; this.count.textContent = `${k === 'rope' ? f.n.toFixed(1) : Math.floor(f.n)} / ${f.goal}`; this.count.className = f.n >= f.goal ? 'on' : ''; this.bar.firstElementChild.style.width = clamp(1 - f.tired) * 100 + '%'; this.bar.className = f.tired > 0.7 ? 'low' : ''; if (k === 'hollow') { this.lane.firstElementChild.style.cssText = `bottom:${(0.5 - f.band) * 100}%;height:${f.band * 200}%`; this.lane.lastElementChild.style.bottom = f.h * 100 + '%'; this.lane.className = 'lane' + (f.shaking ? ' off' : ''); }
    if (f.phase === 'rested') cue([]); else if (k === 'pushups') { const up = f.up || f.d >= 1; cue(up ? [{ b: 'free' }] : [{ b: 'back', hold: true }], up ? 'Push!' : f.d > 0 ? 'All the way down' : 'Down'); } else if (k === 'hollow') cue(f.h > 0.5 + f.band * 0.35 ? [{ b: 'free' }] : f.h < 0.5 - f.band * 0.35 || f.phase === 'ready' ? [{ b: 'back', hold: true }] : [], f.phase === 'ready' ? 'Squeeze up' : f.h > 0.5 + f.band * 0.35 ? 'Ease off' : f.h < 0.5 - f.band * 0.35 ? 'Squeeze' : 'Hold it there'); else if (f.phase === 'work' && f.tired > 0.72 && f.rest < 0.6) cue([{ b: 'back', hold: true }], f.locked ? 'Resting. Breathe' : 'Lock your feet and rest'); else cue([{ b: f.side === 1 ? 'left_' : 'right_' }], f.phase === 'ready' ? 'Reach up and pull' : 'Other hand', f.clock - f.moved < 0.3 ? 0.4 : 0); void w; void KEYS; void sticks; void POSES;
  }
  event(e) {
    if (e.e === 'rep') { sound.hit('step', 0.5, 0.8); this.word(e.q); } else if (e.e === 'half') this.shout('Chest to the floor'); else if (e.e === 'pull') { sound.hit('hands', 0.6, 1.15); this.fx.puff(this.girl.at(e.side > 0 ? 'handR' : 'handL'), 4, 0.4); } else if (e.e === 'slip') { sound.hit('step', 0.5, 0.6); this.shout(e.why); } else if (e.e === 'reached') { sound.hit('cheer', 0.4); this.shout('That’s what Coach asked for! Any more?'); } else if (e.e === 'set') { const at = this.mode; if (this.id !== 'rope') sound.hit('land', 0.4, 0.9); setTimeout(() => { if (this.mode === at && document.body.dataset.mode === 'play') this.career.workedOut(e.id, e.n, e.why); }, 1700); }
  }
}
