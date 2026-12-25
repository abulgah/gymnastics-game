// Coming to a stop. Someone who's running doesn't freeze and glide: the foot that's in the air comes down where she's going to stand, and the other steps up next to it.
// Both feet are placed on the ground here, and her legs follow them. Where she'll stand is worked out from how much further she'll travel.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export class Halt {
  constructor(girl, stand) { this.g = girl; this.at = { L: [0.075, 0.12], R: [-0.075, 0.12] }; if (stand) this.learn(stand); }
  // Where her feet are when she's simply standing: to her side, and in front of her hips.
  learn({ x, z, dir }) { const s = Math.sin(dir), c = Math.cos(dir); for (const k of 'LR') { const t = this.g.at('toes' + k), a = t.x - x, b = t.z - z; this.at[k] = [a * c - b * s, a * s + b * c]; } }
  get on() { return !!this.f; }
  // How far she has settled, 0..1.
  get k() { return this.f ? ease(this.f.t / (this.f.long + 0.04)) : 0; }
  // `next`: the foot that comes down first. `speed`: how fast she's going.
  begin(next, speed) { const first = 0.11 + 0.018 * Math.min(4, speed), long = first + 0.2 + 0.01 * Math.min(4, speed); this.f = { t: 0, first, long, next, from: null }; }
  drop() { this.f = null; }
  // Setting off again before she had stopped: what was left of the step goes into the new one.
  fade(dt) {
    if (this.f || !this.left) return; let any = false; for (const s of 'LR') { const o = this.left[s]; if (!o) continue; o.v.multiplyScalar(Math.exp(-dt / 0.06)).addScaledVector(o.o, -dt / 0.0036 / 4); o.o.addScaledVector(o.v, dt); if (o.o.length() > 0.004) { any = true; this.g.reach(s, false, o.o.clone(), 0.6); } } if (!any) this.left = null;
  }
  // `end`: where her hips will be once she's still, and which way she'll face. Returns false once it's over.
  step(dt, floor, end) {
    const f = this.f, g = this.g; if (!f) return false; const high = (s) => Math.min(g.at('foot' + s).y - 0.058, g.at('toes' + s).y - 0.012) - floor;
    if (!f.from) { f.from = {}; for (const s of 'LR') f.from[s] = f.seen?.[s] ?? g.at('toes' + s).clone().setY(Math.max(0, high(s))); }
    f.t += dt; const S = Math.sin(end.dir), C = Math.cos(end.dir);
    for (const s of 'LR') {
      const a = f.from[s], [side, front] = this.at[s], x = end.x + side * C + front * S, z = end.z - side * S + front * C, lead = s === f.next, t0 = lead ? 0 : f.first * 0.8, t1 = lead ? f.first : f.long, q = Math.min(1, Math.max(0, (f.t - t0) / (t1 - t0))), k = ease(q), far = Math.hypot(x - a.x, z - a.z), drop = lead ? 1 - k : 1 - ease(f.t / Math.max(0.05, t0));
      const lift = a.y * drop + Math.min(0.07, 0.02 + far * 0.12) * Math.sin(Math.PI * q) * (lead ? 0.4 : 1), toe = g.at('toes' + s), gone = Math.max(0, 1 - Math.max(0, f.t - f.long) / 0.3);
      const off = V((a.x + (x - a.x) * k - toe.x) * gone, lift - high(s), (a.z + (z - a.z) * k - toe.z) * gone), was = this.left?.[s]; g.reach(s, false, off, 0.6); (this.left ??= {})[s] = { o: off, v: was && dt > 0 ? off.clone().sub(was.o).divideScalar(dt).clampLength(0, 3) : V(0, 0, 0) };
    }
    if (f.t > f.long + 0.3) this.f = this.left = null; return true;
  }
}
