// The parts between the skills. Nobody presses a button for these: she does them by herself, a different one each time, the way a gymnast fills the space.
// `finish`: after a landing she likes. `ready`: standing in the corner, getting set. `go`: up onto her toes and down into the first stride.
// They're only drawn. The rules never wait for them, and any key carries on from wherever she's got to.
import { film, P, WIDE } from './acts.js'; import { mix, POSES } from './gymnast.js';
export const TALL = P({ arm: 7, armOut: 11, elb: 11, curl: -4, head: -3, grip: 15, loose: 1 });
const W = { ...WIDE, show: 1 }, point = { hipR: 17, kneeR: 5, ankR: 46 }, reel = (time, keys) => ({ time, at: film(keys) });
const FINISH = {
  // Arms thrown open, one hand past her head, then up and round.
  bloom: reel(2.1, [[0, POSES.proud, {}], [0.16, P({ ...W, ...point, arm: 98, armOut: 76, curl: -13, head: -14 }), {}], [0.4, P({ ...point, armL: 176, armOutL: 46, elbL: 122, armR: 92, armOutR: 52, elbR: 9, show: 1, side: 6, curl: -7, head: -5 }), { tw: 8 }], [0.52, P({ ...point, armL: 184, armOutL: 47, elbL: 126, armR: 94, armOutR: 56, elbR: 9, show: 1, side: 8, curl: -9, head: -7 }), { tw: 9 }], [0.72, P({ hipR: 9, kneeR: 7, ankR: 30, armL: 170, armOutL: 16, elbL: 14, armR: 54, armOutR: 46, elbR: 12, show: 1, side: -3, curl: -8, head: -9 }), { tw: 2 }], [1, TALL, {}]]),
  // Arms cross in front of her, then open wide over a pointed foot.
  cross: reel(2, [[0, POSES.proud, {}], [0.22, P({ arm: 76, armOut: -6, elb: 66, show: 1, curl: 9, head: 11, hipL: 11, kneeL: 15, ankL: -4, hipR: 12, kneeR: 26, ankR: 34 }), { tw: -10 }], [0.44, P({ arm: 124, armOut: 48, elb: 7, show: 1, curl: -15, head: -15, hipL: -5, kneeL: 0, ankL: -5, hipR: 27, kneeR: 2, ankR: 50 }), { tw: 6 }], [0.64, P({ arm: 128, armOut: 50, elb: 8, show: 1, curl: -16, head: -14, hipL: -5, kneeL: 0, ankL: -5, hipR: 27, kneeR: 2, ankR: 50 }), { tw: 7 }], [1, TALL, {}]]),
  // The leg that's free floats up behind her.
  float: reel(1.8, [[0, POSES.proud, {}], [0.3, P({ ...W, hipL: 9, kneeL: 1, ankL: 0, hipR: -26, kneeR: 1, ankR: 60, curl: -16, head: -10 }), { a: 9 }], [0.5, P({ ...W, arm: 96, hipL: 11, kneeL: 0, ankL: 0, hipR: -34, kneeR: 0, ankR: 60, curl: -20, head: -13 }), { a: 11 }], [0.76, P({ arm: 62, armOut: 58, elb: 9, show: 1, hipL: 2, ankL: 0, hipR: -5, kneeR: 9, ankR: 40, curl: -8, head: -6 }), { a: 2 }], [1, TALL, {}]]),
  // Everything drops, and she rolls up through her back until her arms are the last thing to arrive.
  wave: reel(2.2, [[0, POSES.proud, {}], [0.22, P({ arm: 26, armOut: 24, elb: 14, show: 0.6, curl: 34, head: 24, hip: 20, knee: 32, ank: -12 }), {}], [0.42, P({ arm: 58, armOut: 34, elb: 22, show: 0.8, curl: 14, head: 15, hip: 6, knee: 14, ank: -8 }), {}], [0.62, P({ arm: 156, armOut: 32, elb: 8, show: 1, curl: -16, head: -13, ank: 16 }), {}], [0.76, P({ arm: 158, armOut: 34, elb: 8, show: 1, curl: -14, head: -13, ank: 5 }), {}], [1, TALL, {}]]),
  // Up to a pointed foot at the knee, one arm high and one to the side.
  passe: reel(1.9, [[0, POSES.proud, {}], [0.27, P({ armL: 166, armOutL: 13, elbL: 11, armR: 90, armOutR: 76, elbR: 8, show: 1, hipR: 60, kneeR: 106, ankR: 60, outR: 14, ankL: 16, side: -4, curl: -9, head: -7 }), {}], [0.5, P({ armL: 168, armOutL: 13, elbL: 10, armR: 92, armOutR: 78, elbR: 8, show: 1, hipR: 61, kneeR: 107, ankR: 60, outR: 14, ankL: 14, side: -5, curl: -10, head: -8 }), {}], [0.74, P({ ...W, ...point, armOut: 66 }), {}], [1, TALL, {}]]),
  // Nothing much: a breath, and her arms come down.
  breath: reel(1.1, [[0, POSES.proud, {}], [0.4, P({ arm: 92, armOut: 62, elb: 9, show: 1, curl: -6, head: -5 }), {}], [1, TALL, {}]]),
};
const READY = {
  // Arms float out as she comes up onto her toes; both sink together.
  rise: reel(2.6, [[0, TALL, {}], [0.4, P({ arm: 66, armOut: 58, elb: 10, show: 1, curl: -8, head: -8, ank: 30 }), {}], [0.56, P({ arm: 70, armOut: 62, elb: 10, show: 1, curl: -8, head: -8, ank: 32 }), {}], [1, TALL, {}]]),
  // Hands brush down her thighs while she looks at the far corner.
  brush: reel(2.2, [[0, TALL, {}], [0.3, P({ arm: 36, armOut: 2, elb: 44, curl: 5, head: 9, grip: 8, loose: 0.4, hipR: 3, kneeR: 8 }), {}], [0.62, P({ arm: 14, armOut: 3, elb: 10, curl: 7, head: 7, grip: 6, loose: 0.4, hipR: 3, kneeR: 8 }), {}], [1, TALL, {}]]),
  // Weight over to one side and back, shoulders dropping.
  settle: reel(2.4, [[0, TALL, {}], [0.35, P({ arm: 10, armOut: 16, elb: 14, side: 4, curl: 1, head: 4, hipR: 9, kneeR: 20, ankR: 14, grip: 14, loose: 1 }), {}], [0.7, P({ arm: 6, armOut: 13, elb: 9, side: -2, curl: -6, head: -6, grip: 9, loose: 1 }), {}], [1, TALL, {}]]),
  // The pose for whoever's watching.
  present: reel(3.4, [[0, TALL, {}], [0.2, P({ arm: 90, armOut: 66, elb: 9, show: 1, curl: -6, ...point }), {}], [0.36, { ...POSES.present }, {}], [0.76, { ...POSES.present, curl: -10 }, {}], [1, TALL, {}]]),
};
// Measured off film: one knee is pulled up as she rises, that side's arm stays low and the other floats forward; then she sits into the first stride.
const UPGO = reel(0.56, [[0, TALL, {}], [0.36, P({ armL: 54, armOutL: 12, elbL: 20, armR: 4, armOutR: 22, elbR: 8, loose: 0.7, curl: 2, head: -2, ankL: 36, kneeL: 3, hipL: 0, hipR: 47, kneeR: 94, ankR: 34 }), { a: -3 }], [0.66, P({ armL: 34, armOutL: 9, elbL: 26, armR: 16, armOutR: 10, elbR: 18, loose: 1, curl: 12, head: -5, hipL: 22, kneeL: 46, ankL: 6, hipR: 40, kneeR: 50, ankR: 6 }), { a: 5 }], [1, P({ armL: -18, elbL: 24, armR: 62, elbR: 48, loose: 1, curl: 12, head: -5, hipL: -6, kneeL: 26, ankL: 26, hipR: 34, kneeR: 40 }), { a: 11 }]]);
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, any = (l, not) => { const c = l.filter((n) => !not.includes(n)); return c[Math.floor(Math.random() * c.length)] ?? l[0]; };
export class Flair {
  constructor() { this.told = []; this.now = null; }
  // `good`: how the landing went (0 a stick, 1 a hop). `narrow`: on the beam, so nothing that needs a wide foot.
  start({ skill, narrow }) { const kind = skill?.kind, big = kind === 'salto' || kind === 'hands' || kind === 'bars'; const id = !big ? 'breath' : any(narrow ? ['bloom', 'cross', 'passe', 'wave'] : ['bloom', 'cross', 'float', 'wave', 'passe'], this.told); this.told = [id, ...this.told].slice(0, 2); this.now = id; return id; }
  stop() { this.now = null; }
  get length() { return this.now ? FINISH[this.now].time : 0; }
  finish(t) { const f = this.now && FINISH[this.now]; if (!f || t > f.time) return null; return f.at(t / f.time); }
  // Standing about: first the pose, then arms down, and after that one small thing after another. `t` is how long she's been standing there.
  ready(t) {
    if (t < (this.at ?? 0) || !this.id) { this.at = 0; this.end = this.n = 0; } if (t >= this.end) { this.id = this.n++ % 4 ? any(['rise', 'brush', 'settle'], [this.id]) : 'present'; this.at = t; this.end = t + READY[this.id].time + 0.5; }
    const r = READY[this.id]; return r.at(Math.min(1, (t - this.at) / r.time));
  }
  // The first moments of a run. Returns how much of her is still doing it.
  go(t) { if (t > UPGO.time) return null; return { q: UPGO.at(t / UPGO.time), k: 1 - ease((t - 0.3) / 0.26) }; }
}
export const only = (q) => mix(q, q, 0), endings = [P({ armL: 158, armOutL: 22, elbL: 8, armR: 84, armOutR: 76, elbR: 9, show: 1, curl: -12, head: -10, side: -5, ...point }), P({ arm: 160, armOut: 34, elb: 7, show: 1, curl: -14, head: -13, ...point }), P({ armL: 182, armOutL: 47, elbL: 124, armR: 92, armOutR: 74, elbR: 9, show: 1, side: 7, curl: -10, head: -6, ...point })];
export const FLAIR = { FINISH, READY, UPGO };