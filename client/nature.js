// What a body does by itself, on top of any move, drawn or recorded. Nothing stops all at once: a hand trails the arm that swings it and arrives a moment later, the fingers after the hand,
// the head a touch behind the chest. And nobody stands perfectly still: she sways, corrects, breathes. A hand that's holding something, or flat on the floor, does none of this.
import * as THREE from 'three';
const D = Math.PI / 180, Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), a = V(), q1 = Q(), q2 = Q(), smooth = (x, lo, hi) => { x = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return x * x * (3 - 2 * x); };
// bone, what swings it, how many seconds it trails by, and the most it gives (degrees)
const TRAIL = []; for (const s of 'LR') { TRAIL.push(['hand' + s, 'fore' + s, 0.024, 17, s]); for (const n of '2345') TRAIL.push(['base' + n + s, 'hand' + s, 0.013 + 0.0015 * n, 13, s]); } TRAIL.push(['neck', 'chest', 0.014, 5], ['head', 'chest', 0.02, 7]);
const ALL = ['spine', 'chest', ...TRAIL.map((t) => t[0])];
export class Nature {
  constructor(girl) { this.g = girl; this.on = true; this.t = Math.random() * 60; this.was = {}; this.turn = {}; this.lag = {}; this.src = {}; this.out = {}; this.free = { L: 0, R: 0 }; this.at = {}; for (const t of TRAIL) this.lag[t[0]] = V(); for (const n of ALL) { this.src[n] = Q(); this.out[n] = Q().set(9, 9, 9, 9); } }
  step(dt) {
    const g = this.g, b = g.b; if (!this.on || dt <= 0) return; this.t += dt; g.root.updateMatrixWorld(true);
    // If nobody has posed her since last time (the game is paused), start from what she had before this was added.
    for (const n of ALL) { if (b[n].quaternion.equals(this.out[n])) b[n].quaternion.copy(this.src[n]); else this.src[n].copy(b[n].quaternion); } g.root.updateMatrixWorld(true);
    const spin = {}; let cut = false; for (const n of ['foreL', 'foreR', 'handL', 'handR', 'chest']) { const now = b[n].getWorldQuaternion(Q()), old = this.was[n]; this.was[n] = now; const w = (this.turn[n] ??= V()); if (!old) { cut = true; continue; } q1.copy(now).multiply(q2.copy(old).invert()); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); const r = 2 * Math.acos(Math.min(1, q1.w)); if (r > 1.1) { cut = true; continue; } a.set(q1.x, q1.y, q1.z).normalize().multiplyScalar(r > 1e-5 ? r / dt : 0); w.lerp(a, 1 - Math.exp(-dt / 0.03)); spin[n] = w; }
    const low = Math.min(...['footL', 'footR', 'base3L', 'base3R'].map((n) => b[n].getWorldPosition(a).y)); for (const s of 'LR') { const p = b['base3' + s].getWorldPosition(V()), o = this.at[s]; this.at[s] = p; const v = o ? p.distanceTo(o) / dt : 0; if (v > 25) cut = true; this.free[s] += (smooth(v, 0.35, 1.3) * smooth(p.y - low, 0.05, 0.3) - this.free[s]) * (1 - Math.exp(-dt / 0.05)); }
    if (cut) { for (const n in this.turn) this.turn[n].set(0, 0, 0); for (const n in this.lag) this.lag[n].set(0, 0, 0); }
    // Small corrections, three slow waves that never line up. `sway` says how much: 0 when she's holding on to something.
    const up = Math.min(this.at.L.y, this.at.R.y) - Math.min(g.at('footL').y, g.at('footR').y), k = (g.sway ?? 0) * smooth(up, 0.35, 0.75); /* none with her hands on the floor */ if (k > 0) { const t = this.t, x = 0.5 * Math.sin(t * 1.31) + 0.32 * Math.sin(t * 2.17 + 1) + 0.2 * Math.sin(t * 4.6 + 2), z = 0.5 * Math.sin(t * 0.93 + 4) + 0.3 * Math.sin(t * 1.77) + 0.16 * Math.sin(t * 5.3), br = Math.sin(t * 1.9); b.spine.quaternion.multiply(q1.setFromEuler(E.set((0.5 * x) * k * D, 0, 0.75 * z * k * D))); b.chest.quaternion.multiply(q1.setFromEuler(E.set((-0.7 * br - 0.3 * x) * k * D, 0.6 * z * k * D, -0.5 * z * k * D))); }
    for (const [n, by, late, most, s] of TRAIL) {
      const w = spin[by], l = this.lag[n], f = s ? this.free[s] * (1 - 0.6 * (g.easy ?? 0)) : 1; a.set(0, 0, 0); if (w && !cut) { a.copy(w).multiplyScalar(-late * f); const m = a.length() / D; if (m > 1e-4) a.multiplyScalar((most * Math.tanh(m / most)) / m); } l.lerp(a, 1 - Math.exp(-dt / 0.028)); const r = l.length(); if (r < 1e-4) continue;
      const up = b[n].parent.getWorldQuaternion(q2); a.copy(l).normalize().applyQuaternion(q1.copy(up).invert()); b[n].quaternion.premultiply(q1.setFromAxisAngle(a, r));
    }
    for (const n of ALL) this.out[n].copy(b[n].quaternion); g.root.updateMatrixWorld(true);
  }
}
const E = new THREE.Euler();