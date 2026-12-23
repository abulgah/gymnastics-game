// Something that gives and comes back: the sprung floor, the beam. A weight on a spring, solved exactly so any frame rate looks the same.
export class Spring {
  constructor(hz, damp = 0.28, most = 0.03) { this.w = hz * Math.PI * 2; this.z = damp; this.most = most; this.y = 0; this.v = 0; }
  // `hit`: how hard, 0 to 1. A full one goes nearly all the way down.
  hit(k) { this.v -= Math.min(1, k) * this.most * this.w * 1.45; }
  step(dt) { for (let n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; n > 0; n--) { this.v += (-this.w * this.w * this.y - 2 * this.z * this.w * this.v) * h; this.y += this.v * h; } if (this.y < -this.most) { this.y = -this.most; this.v = Math.max(0, this.v); } if (Math.abs(this.y) < 1e-5 && Math.abs(this.v) < 1e-4) this.y = this.v = 0; return this.y; }
}
