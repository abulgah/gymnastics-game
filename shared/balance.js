// What a body does when a landing goes wrong. She is an upside-down pendulum: her weight sits `c` metres ahead of her feet and moves at `v`.
// The place she has to put a foot to stop is called the capture point: c + v / W. If it's under her feet, ankles and arms hold it and she stays put.
// If it isn't, she has to step there, and she can only step so far, so quickly. Miss it twice and the next step is longer. That's all a stumble is.
import { G } from './flight.js';
export const TALL = 0.92, W = Math.sqrt(G / TALL), TOE = 0.13, HEEL = -0.07, REACH = 0.62;
export class Catch {
  // `safe`: the first mistake of a pass always ends on her feet. `steady` 0.6 to 1: how well trained her balance is (smaller is better).
  constructor(c, v, { steady = 1, safe = false } = {}) { Object.assign(this, { c, v, steady, safe, steps: [], foot: 0, lift: 0, swing: null, wait: 0, t: 0, side: 0 }); }
  get point() { return this.c + this.v / W; }
  tick(dt, braced = false) {
    this.t += dt; const p = this.point, press = Math.min(TOE, Math.max(HEEL, p * 2.2)); this.v += W * W * (this.c - press) * dt; this.v *= Math.exp(-dt * (braced ? 3.4 : 0.5)); this.c += this.v * dt; if (this.safe) this.c = Math.min(0.46, Math.max(-0.4, this.c));
    if (this.swing) { const s = this.swing; s.t += dt; this.lift = Math.sin(Math.min(1, s.t / s.time) * Math.PI); if (s.t >= s.time) { this.c -= s.to; this.foot += s.to; this.steps.push(s.to); this.swing = null; this.lift = 0; this.side ^= 1; this.wait = 0; this.landed = true; } }
    else if (p > TOE + 0.012 || p < HEEL - 0.012) { this.wait += dt; if (this.wait > (braced ? 0.045 : 0.085) * this.steady) { const time = 0.19, edge = p > 0 ? TOE : HEEL, need = edge + (p - edge) * Math.exp(W * time) * (braced ? 0.74 : 1), reach = REACH * (p > 0 ? 1 : 0.8) * (braced ? 1.15 : 1); this.swing = { t: 0, time, to: Math.sign(need) * Math.min(reach, Math.abs(need) + 0.015) }; } }
    if (!this.safe && (Math.abs(this.c) > (this.c > 0 ? 0.54 : 0.44) || this.steps.length > 4)) return 'fall'; if (this.safe && this.t > 1.6) return 'up'; return this.t > 0.3 && !this.swing && Math.abs(this.point) < 0.05 && Math.abs(this.v) < 0.14 ? 'up' : null;
  }
}
// What the judges take for it: a tenth for a small step or hop, three for one longer than her shoulders are wide, never more than eight in all.
export function stepping(steps) { const n = steps.reduce((s, d) => s + (Math.abs(d) > 0.5 ? 0.3 : 0.1), 0), big = steps.some((d) => Math.abs(d) > 0.5); return { n: Math.min(0.8, n), why: !steps.length ? 'fought for balance' : steps.length === 1 ? (big ? 'a big step' : 'a small step') : `${steps.length} steps` }; }
