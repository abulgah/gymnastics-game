// A player made of numbers for the floor. A plan is a list of passes; a pass is a list of moves: 'right' and 'left' (over the hands),
// or { flips, shape, halves, high } for the air. `slop`: seconds of random error in every decision.
import { DT, G, SHAPES, TAU } from './flight.js'; import { CALL, Floor, LONG, SPOT } from './floor.js';
// How hard to throw it: a tuck needs little, a layout or a second flip needs a lot.
const lean = (m) => typeof m === 'string' ? 1 : m.high ?? (m.flips > 1 ? (m.shape === 'tuck' ? -0.2 : -1) : m.shape === 'tuck' ? 1 : m.shape === 'pike' ? 0.8 : m.halves ? 0.35 : -0.8);
export function tumble(plan, { slop = 0, help = 0, seed = 1, runup = null, timed = false, limit = 90, ...more } = {}) {
  const f = new Floor({ help, timed, ...more }); let a = seed * 7919 + 3; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, err = () => (rnd() + rnd() + rnd() - 1.5) * 1.15 * slop, log = [];
  let n = 0, m = -1, i = {}, flickAt = null, mv = null, air = null, queued = null;
  const RIGHT = { up: { rx: 0, ry: 1 }, left: { rx: -1, ry: 0 }, right: { rx: 1, ry: 0 } }, next = () => plan[n]?.[m + 1], dir = (x) => typeof x === 'string' ? x : 'up';
  while (f.clock < limit + 20 && !f.over) {
    const p = f.phase; i = { lx: 0, ly: 0, rx: 0, ry: 0 };
    if (p === 'stand') { if (n >= plan.length) { if (!timed) break; } else if (plan[n] === 'jump' || plan[n]?.[0] === 'turn') { if (f.t < 0.1) i.ry = -1; else Object.assign(i, plan[n] === 'jump' ? RIGHT.up : RIGHT.right); } else if (!f.walking) i.ly = 1; }
    else if (p === 'turn') { const want = plan[n][1]; i.rx = f.spun < want * TAU - 0.15 ? 1 : 0; i.lx = Math.max(-1, Math.min(1, -(f.tip * 3.5 + f.tipping * 1.1))); }
    else if (p === 'run') { i.ly = 1; const go = (Array.isArray(runup) ? runup[n] : runup) ?? 6.2; if ((f.way > 0 ? f.u : LONG - f.u) >= go) { i.ry = -1; flickAt = f.clock + 0.3 + err(); } }
    else if (p === 'hurdle') { i.ly = 1; if (f.clock >= flickAt) { m++; mv = plan[n][m]; Object.assign(i, RIGHT[dir(mv)]); i.ly = lean(mv); air = null; } else i.ry = -1; }
    else if (p === 'hands') { const nx = next(); if (!nx) i.ry = f.t > f.last * 0.6 ? -1 : 0; else { flickAt ??= f.clock - f.t + CALL * f.last + err(); if (f.clock >= flickAt && !queued) { queued = nx; Object.assign(i, RIGHT[dir(nx)]); } } }
    else if (p === 'air') {
      const b = f.body, nx = next(); air ??= { e: err(), te: err(), le: err(), open: null, stop: null }; const goal = mv.flips * TAU, shape = mv.shape ?? 'layout', fold = shape === 'tuck' ? { ry: -1 } : shape === 'pike' ? { rx: 1 } : {};
      if (shape !== 'layout' && air.open === null) { const q = { ...b }; while (!(q.vy < 0 && q.y <= 0.84)) { q.i += (SHAPES.straight.i - q.i) * (1 - Math.exp(-DT / 0.085)); q.vy -= G * DT; q.y += q.vy * DT; q.angle += (q.spin / q.i) * DT; } if (q.angle >= goal - 0.3) air.open = f.clock + air.e; }
      if (air.open === null ? shape !== 'layout' : f.clock < air.open) Object.assign(i, fold);
      if (mv.halves && air.stop === null) { const drift = b.twistRate * 0.05; if (Math.abs(b.twist + drift - f.start.twist) >= mv.halves * Math.PI) air.stop = f.clock + air.te; } if (mv.halves && (air.stop === null || f.clock < air.stop)) i.lx = 1;
      if (nx) { if (!queued && b.vy < 0 && f.floorIn() < SPOT + Math.max(-0.12, air.le)) { queued = nx; Object.assign(i, { rx: 0, ry: 0 }, RIGHT[dir(nx)]); } }
      else if (f.floorIn() < 0.09 + Math.max(-0.05, air.le) && b.vy < 0 && f.low !== undefined && !(i.rx || (i.ry && !f.low))) i.ry = -1;
    } else if (p === 'punch') { if (queued) i.ly = lean(queued); else i.ry = -1; }
    else if (p === 'settle' || p === 'fall') flickAt = null;
    log.push(i); f.tick(i); if (p === 'hurdle' && f.phase !== p) flickAt = null; if (p === 'punch' && (f.phase === 'hands' || f.phase === 'air')) { m++; mv = queued; queued = air = flickAt = null; } if (f.phase !== p && (f.phase === 'settle' || f.phase === 'fall')) { n++; m = -1; queued = null; }
  }
  f.log = log; return f;
}
