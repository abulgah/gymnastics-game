// Climbing the rope. Her hands and feet really hold it: each one takes a spot and stays there while the rest of her moves past, and her arms and
// legs are worked out from that. The rope runs in front of her body and between her knees, never through her. Rules in shared/drill.js.
import * as THREE from 'three'; import { pose } from './gymnast.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M = new THREE.Matrix4(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
// Heights are from her hips. HOLD: where the top hand is once she has pulled up to it. REACH: as far up as she can get it. PUSH: feet, legs long. LOCK: feet, resting.
const HOLD = 0.53, REACH = 0.85, PUSH = -0.62, LOCK = -0.45, STAND = 0.713, GAP = 0.165, SOLE = 0.058, FOOT = 0.056;
const frame = (down, hinge) => { const y = down.clone().negate(), x = hinge.clone().addScaledVector(y, -hinge.dot(y)).normalize(); return Q().setFromRotationMatrix(M.makeBasis(x, y, x.clone().cross(y))); };
// Two bones of length a and b from the middle of a joint to `to`, bending towards `pole`.
function two(to, a, b, pole) { const L = clamp(to.length(), Math.abs(a - b) + 0.01, (a + b) * 0.998), d = to.clone().normalize(), c = (a * a + L * L - b * b) / (2 * a * L), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), up = d.clone().multiplyScalar(c).addScaledVector(side, Math.sqrt(1 - c * c)); return [up, d.clone().multiplyScalar(L).addScaledVector(up, -a).normalize()]; }
export class Climb {
  constructor() { this.up = 0; this.v = 0; this.n = 0; this.t = 9; this.moved = 0; this.hold = 0; this.lean = 0; this.twist = 0; this.hand = { L: { a: HOLD, b: HOLD }, R: { a: 0.33, b: 0.33 } }; this.foot = { a: STAND, b: PUSH, h: PUSH }; for (const s of 'LR') Object.assign(this.hand[s], { h: this.hand[s].a, off: 0 }); }
  step(f, dt) {
    const H = this.hand, F = this.foot, go = (o, b, slide) => { o.a = o.h; o.b = b; o.slide = slide; }; this.t += dt;
    if (f.phase === 'work' && f.moved !== this.moved) {
      if (f.n > this.n) { const s = f.side > 0 ? 'R' : 'L', o = s === 'R' ? 'L' : 'R'; for (const k of [s, o]) go(H[k], k === s ? f.n + HOLD : H[k].b, k !== s); this.side = s; go(F, f.n + PUSH); this.locked = false; }
      else { for (const s of 'LR') go(H[s], H[s].b - (this.n - f.n), true); go(F, F.b - (this.n - f.n)); }
      this.t = 0; this.moved = f.moved; this.n = f.n;
    }
    if (f.phase === 'work' && f.n > 0 && !!f.locked !== !!this.locked && this.t > 0.3) { this.locked = !!f.locked; go(F, f.n + (this.locked ? LOCK : PUSH)); this.ft = 0; } this.ft = (this.ft ?? 9) + dt;
    const k = ease(this.t / 0.2), kf = this.ft < this.t ? ease(this.ft / 0.3) : ease((this.t - 0.03) / 0.21);
    if (f.phase === 'rested') { // sliding down, hands and feet keeping hold of the rope
      if (!this.rel) { this.rel = { L: H.L.h - this.up, R: H.R.h - this.up, f: F.h - this.up }; this.from = this.up; this.v = 0; } const T = 0.5 + this.from * 0.22; this.up = this.from * (1 - ease((f.t - 0.12) / T)); const q = ease(f.t / 0.35); for (const s of 'LR') { H[s].h = this.up + this.rel[s]; H[s].off = 0; } F.h = this.up + lerp(this.rel.f, PUSH + 0.06, q); this.hold = Math.min(this.hold, ease(this.up / 0.3)); this.lean += (this.hold - this.lean) * (1 - Math.exp(-dt / 0.1)); this.twist *= Math.exp(-dt / 0.1); return this.up;
    }
    const want = this.t > 0.1 ? this.n : Math.min(this.n, this.up + 0.02); for (let i = 0; i < 4; i++) { this.v += (196 * (want - this.up) - 28 * this.v) * dt / 4; this.up += this.v * dt / 4; }
    for (const s of 'LR') { const o = H[s]; o.h = Math.min(lerp(o.a, o.b, k), this.up + REACH); o.off = o.slide ? 0 : Math.sin(Math.PI * k); }
    F.h = clamp(lerp(F.a, F.b, kf), this.up - 0.64, this.up - 0.3); this.hold += ((f.n > 0 ? 1 : 0) - this.hold) * (1 - Math.exp(-dt / 0.07)); this.lean += (this.hold - this.lean) * (1 - Math.exp(-dt / 0.12)); this.twist += ((this.side ? (this.side === 'R' ? 1 : -1) * Math.sin(Math.PI * clamp(this.t / 0.45)) : 0) - this.twist) * (1 - Math.exp(-dt / 0.05)); return this.up;
  }
  // (x, z): the rope. She faces along +x.
  draw(g, x, z, floor, f) {
    const on = this.lean, y0 = floor + STAND, hips = V(x - GAP, y0 + this.up, z), tw = this.twist, H = this.hand; g.set(pose({ curl: 5 * on, side: -5 * tw, turnTop: 9 * tw, head: -16 - 6 * on, hip: 10, knee: 10, arm: 120, elb: 40, grip: 76 })); g.place(hips.x, hips.y, hips.z, Math.PI / 2, -0.09 * on);
    const F = g.f, inv = g.scene.getWorldQuaternion(Q()).invert(), loc = (v) => v.applyQuaternion(inv), len = (a, b) => g.at(a).distanceTo(g.at(b)), hands = {};
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1, h = H[s], rel = h.h - this.up, up = lerp(8, 58, ease((rel - 0.15) / 0.6)) * Math.PI / 180, u = V(Math.cos(up), Math.sin(up), 0.12 * o).normalize(), n = V(0, 0, o); n.addScaledVector(u, -n.dot(u)).normalize();
      const at = V(x - 0.02 * h.off, y0 + h.h, z - o * 0.07 * h.off), wrist = at.addScaledVector(u, -len('hand' + s, 'base3' + s) - 0.018).addScaledVector(n, -0.048); hands[s] = { u, n };
      for (let i = 0; i < 3; i++) { const [a, b] = two(loc(wrist.clone().sub(g.at('arm' + s))), len('arm' + s, 'fore' + s), len('fore' + s, 'hand' + s), V(o * 0.9, -0.5, 0)), X = b.clone().cross(a); F['arm' + s] = frame(a, X); F['fore' + s] = frame(b, X); F['up' + s] = clamp((a.y + 0.5) / 1.4); g.frames(F, g.grip); g.root.updateMatrixWorld(true); }
      const c = this.hold, stand = V(hips.x + 0.01, floor + SOLE, z - o * 0.1), held = V(x - 0.045, y0 + this.foot.h, z - o * FOOT), foot = stand.lerp(held, c), [a, b] = two(loc(foot.sub(g.at('leg' + s))), len('leg' + s, 'shin' + s), len('shin' + s, 'foot' + s), V(o * lerp(0.1, 0.62, c), 0.15, 1)), X = a.clone().cross(b); F['leg' + s] = frame(a, X); F['shin' + s] = frame(b, X);
      // Insides of her feet together on the rope, toes pointing down past it.
      const toe = V(o * lerp(0.1, 0.05, c), lerp(0, -0.95, c), 1).normalize(), fy = V(0, 1, 0).addScaledVector(toe, -toe.y).normalize(); F['foot' + s] = Q().setFromRotationMatrix(M.makeBasis(fy.clone().cross(toe), fy, toe)); F['toe' + s] = 14 * c;
    }
    g.frames(F, g.grip); g.root.updateMatrixWorld(true);
    // Palms round the rope, and the forearms rolling along with them.
    for (const s of 'LR') { const b = g.b['hand' + s], u = g.at('base3' + s).sub(g.at('hand' + s)).normalize(), n = g.at('tip3' + s).sub(g.at('base3' + s)); n.addScaledVector(u, -n.dot(u)).normalize(); const B = (p, q) => Q().setFromRotationMatrix(M.makeBasis(p, q, p.clone().cross(q))), turn = B(hands[s].u, hands[s].n).multiply(B(u, n).invert()), par = b.parent.getWorldQuaternion(Q()), now = b.getWorldQuaternion(Q()); b.quaternion.copy(par.invert().multiply(turn).multiply(now)); b.updateMatrixWorld(true); }
  }
}
