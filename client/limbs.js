// Limbs have weight: none of them goes from still to full speed between one picture and the next. A pose is allowed to ask for that; this is what turns it into something a body could do.
// Whenever a joint is told to change speed too suddenly, the difference is taken up here as an offset, and the offset is let go like a well-damped spring. It adds nothing when the movement was smooth to begin with.
import * as THREE from 'three';
const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), q = Q(), was = Q(), d = V(), jump = V(), a = V();
export const ARMS = ['armL', 'armR', 'foreL', 'foreR'], LEGS = ['legL', 'legR', 'shinL', 'shinR', 'footL', 'footR'], HEAD = ['neck', 'head', 'handL', 'handR', 'twistL', 'twistR'];
const LIMIT = 8.5, QUICK = 20; // radians a second a joint may gain in a sixtieth; how quickly the offset is let go
const vec = (r, out) => { const s = r.w < 0 ? -1 : 1, n = Math.hypot(r.x, r.y, r.z), t = 2 * Math.atan2(n, r.w * s); return n < 1e-9 ? out.set(0, 0, 0) : out.set(r.x, r.y, r.z).multiplyScalar((s * t) / n); };
export class Limbs {
  constructor(girl) { this.g = girl; this.j = {}; }
  reset() { this.j = {}; }
  // `take`: the joints that may be eased just now (her head and wrists always may). The rest only let go of what they had. `slack`: more than 1 lets quick feet be quick, as in a sprint.
  step(dt, take, floor = null, slack = 1) {
    if (!(dt > 0)) return; const g = this.g, beat = g.beat ?? 0; if (beat - (this.beat ?? beat) > 1) this.reset(); /* somebody else was moving her in between */ this.beat = beat; const most = slack * LIMIT * Math.max(0.35, Math.min(2, dt * 60)); let on = false;
    for (const n of [...ARMS, ...LEGS, ...HEAD]) {
      const b = g.b[n], s = this.j[n]; if (!s) { this.j[n] = { to: b.quaternion.clone(), v: V(), o: V(), ov: V(), n: 0, hot: 0 }; continue; }
      vec(q.copy(b.quaternion).multiply(was.copy(s.to).invert()), d).divideScalar(dt); s.to.copy(b.quaternion); jump.copy(s.v).sub(d); const m = jump.length(); s.v.copy(d);
      const easing = s.o.lengthSq() + s.ov.lengthSq() > 1e-4, far = s.o.length(), W = QUICK / (1 + 0.55 * far), /* a long way to go takes longer */ e = Math.exp(-W * dt); if (easing) { a.copy(s.ov).addScaledVector(s.o, W).multiplyScalar(dt); s.o.add(a).multiplyScalar(e); s.ov.addScaledVector(a, -W).multiplyScalar(e); }
      // For three pictures after it starts it takes up everything, so a jump and the stop that follows it cancel out. Then it only lets go, or a run would keep it busy for ever.
      const seeing = easing && s.hot-- > 0, start = !seeing && m > most && (take.includes(n) || HEAD.includes(n)); if (start) s.hot = 3;
      if (s.n++ > 1 && (start || (seeing && m > most * 0.25))) { jump.multiplyScalar(seeing ? 1 : 1 - most / m); s.ov.add(jump); s.o.addScaledVector(jump, dt); }
      const r = s.o.length(); if (r < 1e-3 && s.ov.length() < 0.02) { s.o.set(0, 0, 0); s.ov.set(0, 0, 0); continue; } if (r > 2.4) s.o.multiplyScalar(2.4 / r); on = true;
    }
    if (!on) return; if (!LEGS.some((n) => this.j[n].o.lengthSq() > 1e-6)) floor = null; /* only her legs can lift her or sink her */ const before = floor == null ? 9 : g.sole() - floor;
    for (const n in this.j) { const o = this.j[n].o, r = o.length(); if (r > 1e-3) g.b[n].quaternion.premultiply(q.setFromAxisAngle(a.copy(o).divideScalar(r), r)); }
    g.root.updateMatrixWorld(true); if (floor == null) return; const now = g.sole() - floor; if (before < 0.03) g.root.position.y += Math.max(0, before) - now; else if (now < 0) g.root.position.y -= now; g.root.updateMatrixWorld(true);
  }
}
