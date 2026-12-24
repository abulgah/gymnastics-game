// What keeps one movement running into the next. Every frame a move says where she should be: her hips, which way she's turned, and every joint.
// When one move takes over from another those never quite agree, so this remembers how far off she was, keeps that difference, and lets it fade away.
// Nothing ever has to know what came before it. It also notices by itself when something jumps that shouldn't.
import * as THREE from 'three'; import { low } from './acts.js';
const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), ID = Q(), q0 = Q(), q1 = Q(), v0 = V(), v1 = V();
// The big joints, and how far each may turn in one sixtieth of a second beyond what it was already doing (radians).
const WATCH = { armL: 0.42, armR: 0.42, legL: 0.3, legR: 0.3, shinL: 0.42, shinR: 0.42, footL: 0.35, footR: 0.35, foreL: 0.5, foreR: 0.5, chest: 0.2 }, TURN = 0.32, SHIFT = 0.075;
const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))), fade = (x) => { x = Math.min(1, Math.max(0, x)); return 1 - x * x * x * (x * (6 * x - 15) + 10); };
export class Smooth {
  constructor(girl) { this.g = girl; this.names = girl.names(); this.reset(); }
  reset() { this.raw = this.was = this.off = null; this.t = this.s = 0; this.want = this.gap = 0; }
  // Start fading over `s` seconds from however she looks now.
  from(s) { this.want = Math.max(this.want, s); }
  read(to) { const g = this.g, r = (to ??= { at: V(), turn: Q(), j: this.names.map(Q), v: V() }); r.at.copy(g.root.position); r.turn.copy(g.root.quaternion).multiply(g.body.quaternion); this.names.forEach((n, i) => r.j[i].copy(g.b[n].quaternion)); return r; }
  // `floor`: the height of whatever she's standing on. `hold`: a point her palms must stay on.
  step(dt, { floor = null, hold = null } = {}) {
    const g = this.g; g.root.updateMatrixWorld(true); const now = this.read(this.spare), raw = this.raw, was = this.was; this.spare = null; const k60 = Math.max(0.35, dt * 60);
    if (raw && !raw.fresh && !this.want && dt) {
      let jump = angle(now.turn, raw.turn) - (raw.w ?? 0) > TURN * k60; if (!jump) { v0.copy(now.at).sub(raw.at).sub(raw.v); jump = v0.length() > SHIFT * k60; } if (!jump) this.names.forEach((n, i) => { const m = WATCH[n]; if (m && !jump) jump = angle(now.j[i], raw.j[i]) - (raw.jw?.[i] ?? 0) > m * k60; }); if (jump) this.want = 0.13;
    }
    const fresh = !!(this.want && was && raw);
    if (this.want && was) {
      this.s = this.want; this.t = 0; const o = (this.off ??= { at: V(), turn: Q(), j: this.names.map(Q) }); o.high = (this.gap ?? 0) > 0.05; o.at.copy(was.at).add(raw.v).sub(now.at); if (o.at.length() > 1.6) { this.off = null; } else { o.turn.copy(was.turn).multiply(q0.copy(now.turn).invert()); this.names.forEach((n, i) => o.j[i].copy(was.j[i]).multiply(q0.copy(now.j[i]).invert())); let far = 0; this.names.forEach((n, i) => { if (WATCH[n]) far = Math.max(far, angle(was.j[i], now.j[i])); }); this.s = Math.max(this.s, Math.min(0.26, far * 0.1), Math.min(0.4, o.at.length() * 0.6)); /* a limb with a long way to go gets longer to get there, and so does all of her */ }
    }
    this.want = 0; now.w = raw ? angle(now.turn, raw.turn) : 0; now.jw = raw ? this.names.map((n, i) => (WATCH[n] ? angle(now.j[i], raw.j[i]) : 0)) : null; now.v.set(0, 0, 0); if (raw) { now.v.copy(now.at).sub(raw.at); if (now.v.length() > 0.25) now.v.setLength(0.02); }
    // The step from one move to the next isn't speed. Taken for speed, it would be put right a frame later, and she'd skip.
    if ((now.fresh = fresh)) { now.v.copy(raw.v); now.w = raw.w; now.jw = raw.jw; }
    if (this.off) {
      const k = fade(this.t / this.s), o = this.off; this.t += dt; if (k < 0.002) this.off = null; else {
        const clear = floor == null ? 0 : low(g).y - floor; q1.copy(ID).slerp(o.turn, k).multiply(now.turn); g.body.quaternion.copy(g.root.quaternion).invert().multiply(q1); this.names.forEach((n, i) => g.b[n].quaternion.copy(q1.copy(ID).slerp(o.j[i], k).multiply(now.j[i]))); g.root.position.addScaledVector(o.at, k); g.root.updateMatrixWorld(true);
        // Feet that were on the floor stay on it, and nothing goes through it. If she was in the air she comes down to it, and isn't snatched.
        if (floor != null) { const gap = low(g).y - floor, up = clear < 0.03 ? Math.max(0, clear) - gap : gap < 0 ? -gap : 0; if (up) g.root.position.y += up < 0 && o.high ? up * (1 - k) : up; }
        if (hold) { v1.copy(g.palm('L')).add(g.palm('R')).multiplyScalar(0.5); g.root.position.x += (hold.x - v1.x) * (1 - k * k); g.root.position.y += (hold.y - v1.y) * (1 - k * k); }
        g.root.updateMatrixWorld(true);
      }
    }
    this.gap = floor == null ? 9 : low(g).y - floor; this.spare = raw; this.raw = now; const shown = (this.shown = this.shown ?? this.read()); this.read(shown); this.was = shown;
  }
}
