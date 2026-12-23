// Conditioning: the part of gymnastics nobody films. Three short workouts, each one a different kind of tired.
//   Push-ups: hold back to go down, let go at the bottom to push up. Steady ones cost less than rushed or shaky ones.
//   Hollow hold: hold back to squeeze up, let go to sink. Stay in the green while it gets harder to.
//   Rope climb: left, right, left, right. Hand over hand, not too fast. Hold back to lock her feet and rest.
// How long she lasts depends on her Strength, so a stronger girl really does do more of them.
import { DT } from './flight.js'; import { earns, gain, lift, WEIGHTS } from './strength.js'; import { Floor } from './floor.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// `aims`: what Coach asks for the first time, the second time, and so on. `stat`: what it makes better.
export const WORKOUTS = {
  pushups: { name: 'Push-ups', unit: ['push-up', 'push-ups'], stat: 'power', aims: [8, 12, 16, 20, 24], say: 'Arms and shoulders. It’s what holds her up on beam, bars and vault.' },
  hollow: { name: 'Hollow hold', unit: ['second', 'seconds'], stat: 'landing', aims: [12, 18, 25, 32, 40], say: 'Her core. Every flip, handstand and giant is this shape.' },
  rope: { name: 'Rope climb', unit: ['meter', 'meters'], stat: 'power', aims: [3, 4, 5, 6, 6], say: 'Grip and pull. You can’t learn a kip without it.' } };
export const PULL = 0.3, TOPR = 6; // metres: one pull, and the top of the rope
// How strong she is for a workout, in levels: her strength, less what's round her ankles.
export const strongFor = (c, wear = c?.wearing ?? 0) => Math.max(3, c?.strength != null ? lift(c.strength) : c?.stats?.power ?? 3) - (WEIGHTS[wear]?.load ?? 0);
const lasts = { pushups: (p) => Math.max(3, 6 + 2.2 * p), rope: (p) => Math.max(3, 5 + 1.5 * p), hollow: () => 1 };
// Coach asks for a bit more every time she makes it, but never more than she has in her, and less with weights on.
export const aim = (c, id) => { const L = WORKOUTS[id].aims, n = L[Math.min(L.length - 1, c?.drill?.[id] ?? 0)], own = strongFor(c, 0), now = strongFor(c); if (id === 'hollow') return n; const k = lasts[id](now) / lasts[id](own); return Math.max(id === 'rope' ? 1.5 : 2, id === 'rope' ? Math.round(n * k * 2) / 2 : Math.floor(Math.min(n, lasts.pushups(own) * 0.75) * k)); };
export class Drill extends Floor {
  constructor({ id = 'pushups', aim: goal = null, load = 0, ...o } = {}) { super(o); this.event = 'drill'; this.id = id; this.w = WORKOUTS[id]; this.goal = goal ?? this.w.aims[0]; this.load = load; const own = o.stats?.strength != null ? Math.max(3, lift(o.stats.strength)) : o.stats?.power ?? 5; this.lasts = lasts[id](own - load); this.core = clamp(o.stats?.landing ?? 5, 0, 11); Object.assign(this, { x: 0, z: 0, dir: Math.PI / 2, view: Math.PI / 2, n: 0, tired: 0, d: 0, low: 0, h: 0.5, hv: 0, strain: 0, side: 0, moved: -9, rest: 0, lean: 0, told: false }); this.to('ready'); }
  look() {} touch() {} reach() {} room() { return 9; }
  tick(i, dt = DT) { const t = this.tired; super.tick(i, dt); if (this.phase !== 'work') this.tired = t; } // the floor's rules would let her get her breath back
  get done_() { return this.id === 'hollow' ? Math.floor(this.n + 1e-6) : Math.round(this.n * 10) / 10; }
  ready(i) { const go = this.id === 'rope' ? Math.abs(i.lx) > 0.5 || Math.abs(i.rx) > 0.5 : this.was === 'back' || i.ly < -0.5; if (go && this.t > 0.3) { this.to('work'); this.say('start'); } }
  work(i, flick, dt) { const hold = this.was === 'back' || i.ly < -0.5; this[this.id](i, hold, dt); if (!this.told && this.n >= this.goal) { this.told = true; this.say('reached'); } }
  // `d`: how far down she is, 0 to 1.
  pushups(i, hold, dt) {
    const weak = 1 - 0.45 * this.tired; if (hold && !this.up) { this.d = Math.min(1, this.d + 1.9 * dt); this.low = Math.max(this.low, this.d); if (this.d >= 1) { this.stay = (this.stay ?? 0) + dt; this.tired += dt * 0.05; } }
    else if (this.d > 0) { if (!this.up) { this.up = true; this.deep = this.low; this.late = this.stay ?? 0; } this.d = Math.max(0, this.d - 2.1 * weak * dt); if (!this.d) { const full = this.deep > 0.82; if (full) { this.n++; const q = this.late < 0.35 ? 1 : 0.5; this.tired += (q > 0.7 ? 1 : 1.35) / this.lasts; this.say('rep', { n: this.n, q }); } else { this.tired += 0.03; this.say('half'); } this.low = this.stay = 0; this.up = false; } }
    if (this.tired >= 1) this.stop('Her arms are finished.'); else if (this.d === 0) { this.idle_ = (this.idle_ ?? 0) + dt; if (this.idle_ > 6 && this.n) this.stop('That’s where she stops today.'); } else this.idle_ = 0;
  }
  get band() { return Math.max(0.09, 0.17 + 0.009 * this.core - 0.011 * this.load); }
  // `h`: too low (0), just right (a half), too high (1).
  hollow(i, hold, dt) {
    const fast = 0.3 + 0.011 * this.t; this.hv += ((hold ? fast : -fast) - this.hv) * (1 - Math.exp(-dt / 0.13)); this.h = clamp(this.h + this.hv * dt); const off = Math.abs(this.h - 0.5) > this.band; if (off) { this.strain += (dt / 1.7) * (1 + 0.12 * this.load); if (!this.shaking) this.say('shake'); } else { this.strain = Math.max(0, this.strain - dt * 0.3); const was = Math.floor(this.n); this.n += dt; if (Math.floor(this.n) !== was) this.say('second', { n: Math.floor(this.n) }); }
    this.shaking = off; this.tired = clamp(Math.max(this.strain, this.n / (this.goal * 1.6))); if (this.strain >= 1) this.stop('Her back’s off the shape. Set her down.'); else if (this.n >= this.goal + 10) this.stop('That’s plenty!');
  }
  rope(i, hold, dt) {
    const x = Math.abs(i.lx) > 0.5 ? Math.sign(i.lx) : Math.abs(i.rx) > 0.5 ? Math.sign(i.rx) : 0, gap = this.clock - this.moved, fresh = x && x !== this.heldSide; this.heldSide = x; this.locked = hold && !x;
    if (fresh) { if (x === this.side) this.slip('Other hand'); else if (gap < 0.24) this.slip('Too fast'); else { this.side = x; this.moved = this.clock; this.n = Math.min(TOPR, this.n + PULL); this.tired += 1 / this.lasts; this.say('pull', { n: this.n, side: x }); if (this.n >= TOPR - 1e-6) return this.stop('She touches the beam at the top!'); } }
    if (this.locked) { if (this.tired > this.rest) this.tired = Math.max(this.rest, this.tired - 0.16 * dt); if (!this.resting) { this.resting = true; this.rest = Math.min(0.75, this.rest + 0.12); } } else { this.resting = false; this.tired += 0.025 * dt; }
    if (this.tired >= 1) this.stop('Her hands let go. Down she comes.');
  }
  slip(why) { this.n = Math.max(0, this.n - 0.12); this.tired += 0.04; this.moved = this.clock; this.say('slip', { why }); }
  stop(why) { if (this.phase !== 'work') return; this.why = why; this.ok = this.n >= this.goal - 1e-6; this.to('rested'); this.say('set', { id: this.id, n: this.done_, ok: this.ok, why }); }
  rested() {}
}
// What a finished set does for her. Every rep is strength, times the equipment, times the ankle weights. Reaching what Coach asked raises the bar for next time. A hollow hold is good for her Form as well.
export function finishSet(c, id, n, cap = 10) {
  const w = WORKOUTS[id], want = aim(c, id), ok = n >= want, was = c.strength ?? 100, form = c.stats[w.stat] ?? 3; c.drill ??= {}; c.drillBest ??= {}; const best = n > (c.drillBest[id] ?? 0); if (best) c.drillBest[id] = n; if (ok) c.drill[id] = (c.drill[id] ?? 0) + 1; const got = gain(c, earns(c, id, n));
  if (w.stat !== 'power' && form < cap) { c.xp ??= {}; c.xp[w.stat] = (c.xp[w.stat] ?? 0) + (ok ? 1 : n >= want / 2 ? 0.5 : 0); if (c.xp[w.stat] >= 2) { c.xp[w.stat] = 0; c.stats[w.stat] = form + 1; (c.free ??= {})[w.stat] = (c.free[w.stat] ?? 0) + 1; } }
  return { ok, want, best, was, now: c.strength, got, form: c.stats[w.stat] > form && w.stat !== 'power' ? c.stats[w.stat] : 0 };
}
// Somebody at the keys, near enough: used by the tests. `react`: seconds behind.
export function drillBot(id, o = {}, react = 0.22) {
  const f = new Drill({ id, ...o }), log = [], late = []; let key = {}; for (let t = 0; t < 120 && f.phase !== 'rested'; t += DT) { let want = {}; if (id === 'pushups') want = f.d < 0.98 && !f.up ? { ry: -1 } : {}; else if (id === 'hollow') want = f.phase === 'ready' || f.h + f.hv * 0.2 < 0.5 ? { ry: -1 } : {}; else want = f.tired > 0.85 || (f.resting && f.tired > f.rest + 0.03) ? { ry: -1 } : f.clock - f.moved > 0.3 ? { lx: f.side === 1 ? -1 : 1 } : {}; late.push(want); key = late.length > react / DT ? late.shift() : {}; f.tick(key); log.push(key); } return { f, log };
}
