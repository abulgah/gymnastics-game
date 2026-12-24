// Form: what a coach shouts all day. As soon as a foot leaves the ground its toes point and a slightly bent knee locks straight; just before it lands, both let go.
// It sits on top of every move, recorded or hand-made. Knees that are meant to be bent (a tuck, a wolf jump) are bent a lot, and those are left alone.
import * as THREE from 'three';
const X = new THREE.Vector3(1, 0, 0), D = Math.PI / 180, Q = () => new THREE.Quaternion(), clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const POINT = 60, TOES = 24, LOCK = [24, 64], SPLIT = /^(leap|jete|tour)$/, FULL = 172, BENT = /attitude|wolf|cat|stag|ring|sheep|passe|hitch|tic/;
export class Form {
  constructor(girl) { this.g = girl; this.on = true; this.w = { L: 0, R: 0 }; this.h = {}; this.down = {}; const g = girl, T = g.toDown, r = g.rest; this.line = {}; for (const s of 'LR') this.line[s] = { knee: r['leg' + s].clone().invert().multiply(T['leg' + s].clone().invert()).multiply(T['shin' + s]).multiply(r['shin' + s]), a: T['shin' + s].clone().multiply(r['shin' + s]), b: r['foot' + s].clone().invert(), toe: r['foot' + s].clone().invert().multiply(Q().setFromAxisAngle(X, TOES * D)).multiply(r['toes' + s]) }; for (const s of 'LR') this.line[s].point = this.line[s].a.clone().invert().multiply(Q().setFromAxisAngle(X, POINT * D)).multiply(r['foot' + s]); }
  // Degrees: how far the knee is bent, and how far the toes point (90 would be in line with the shin's far side).
  read(s) { const g = this.g, L = this.line[s], a = L.a.clone().multiply(g.b['foot' + s].quaternion).multiply(L.b); return { knee: (2 * Math.acos(Math.min(1, Math.abs(g.b['shin' + s].quaternion.dot(L.knee))))) / D, toe: Math.atan2(2 * (a.w * a.x + a.y * a.z), 1 - 2 * (a.x * a.x + a.y * a.y)) / D }; }
  // At the top of a leap both legs keep going until they're level: the recordings only open to about two thirds of a split.
  split() {
    const g = this.g, d = ['L', 'R'].map((s) => g.b['shin' + s].position.clone().applyQuaternion(g.b['leg' + s].quaternion).normalize()), a = d[0].angleTo(d[1]) / D, more = Math.max(0, FULL - a) * ease((a - 62) / 48); if (more < 0.5) return false;
    const n = d[0].clone().cross(d[1]).normalize(); for (const [i, s] of [[0, 'L'], [1, 'R']]) { const q = Q().setFromAxisAngle(n, (i ? 1 : -1) * more * 0.5 * D); g.b['leg' + s].quaternion.premultiply(q); g.b['seat' + s].quaternion.premultiply(q.slerp(Q(), 0.5)); } g.root.updateMatrixWorld(true); return true;
  }
  // `floor`: height of what's under her. `free`: this is a moment when form counts (not running, standing or landing). `id`: the move.
  step(dt, { floor, free, id = '', line = 1 }) {
    const g = this.g; let did = this.on && free && SPLIT.test(id) && this.split(); for (const s of 'LR') {
      const h = Math.min(g.b['toes' + s].matrixWorld.elements[13], g.b['foot' + s].matrixWorld.elements[13] - 0.05) - floor, was = this.h[s] ?? h, v = dt > 0 ? (h - was) / dt : 0; this.h[s] = h; if (v < -0.4 && h + v * 0.12 < 0.07) this.down[s] = true; else if (v > 0.25 || !free) this.down[s] = false; const up = free && h > 0.07 && !this.down[s]; this.w[s] += Math.max(-dt / 0.075, Math.min(dt / 0.09, (up ? 1 : 0) - this.w[s])); const w = ease(this.w[s]) * (.58 + .42 * clamp(line)); if (w < 0.004 || !this.on) continue; did = true;
      const L = this.line[s], shin = g.b['shin' + s].quaternion, foot = g.b['foot' + s].quaternion, r = this.read(s); if (!BENT.test(id)) shin.slerp(L.knee, w * (1 - ease((r.knee - LOCK[0]) / (LOCK[1] - LOCK[0])))); if (r.toe < POINT) foot.slerp(L.point, w); g.b['toes' + s].quaternion.slerp(L.toe, w);
    } if (did) g.root.updateMatrixWorld(true);
  }
}
