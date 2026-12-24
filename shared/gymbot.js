// Simulated players for beam and bars, for the tests and for tuning. `slop`: seconds of random error in every decision.
import { DT, SHAPES, TAU } from './flight.js'; import { SPOT } from './floor.js'; import { BACK, Beam } from './beam.js'; import { Bars, LET_GO } from './bars.js';
const dice = (seed) => { let a = seed * 7919 + 3; const r = () => (a = (a * 16807) % 2147483647) / 2147483647; return (s) => (r() + r() + r() - 1.5) * 1.15 * s; }, FL = { up: { ry: 1 }, left: { rx: -1 }, right: { rx: 1 } };
// How she'd fly: fold, open in time, reach for the floor.
export function flying(f, mv, mem, err) { const b = f.body, i = {}; mem.e ??= err(); mem.le ??= err(); const fold = mv.shape === 'tuck' ? { ry: -1 } : mv.shape === 'pike' ? { rx: 1 } : {}; if (mv.shape && mv.shape !== 'layout' && mem.open == null) { const q = { ...b }, base = f.base(); while (!(q.vy < 0 && q.y - base <= 0.84)) { q.i += (SHAPES.straight.i - q.i) * (1 - Math.exp(-DT / 0.085)); q.vy -= 9.81 * DT; q.y += q.vy * DT; q.angle += (q.spin / q.i) * DT; } if (q.angle >= mv.flips * TAU - 0.3) mem.open = f.clock + mem.e; } if (mem.open == null ? mv.shape && mv.shape !== 'layout' : f.clock < mem.open) Object.assign(i, fold); if (mv.halves && mem.stop == null) { if (Math.abs(b.twist + b.twistRate * 0.05 - f.start.twist) >= mv.halves * Math.PI) mem.stop = f.clock + err(); else i.lx = 1; } else if (mv.halves && f.clock < mem.stop) i.lx = 1; if (f.floorIn() < 0.09 + Math.max(-0.05, mem.le) && b.vy < 0 && !(i.rx || (i.ry && !f.low))) i.ry = -1; return i; }
// Beam plan: moves like 'kick', 'arabesque', 'leap', 'turn', ['left', 'left'], ['up'], { off: { flips, shape, halves } }.
export function beamBot(plan, { slop = 0, seed = 1, react = 0.12, ...o } = {}) {
  const f = new Beam(o), d = dice(seed), err = () => d(slop), log = []; let n = 0, m = 0, mem = {}, sway = [], load = 0;
  while (!f.over && f.clock < 90) {
    let i = {}; const p = f.phase, mv = plan[n]; sway.push([f.tip, f.tipping]); const [t, v] = sway[Math.max(0, sway.length - 1 - Math.round(react / DT))], bal = Math.max(-1, Math.min(1, -(t * 3 + v * 1.2) + d(slop * 6)));
    if (p === 'stand' || p === 'run') {
      i.lx = bal; const along = f.x * Math.sin(f.dir), seq = Array.isArray(mv) ? mv : mv?.off ? mv.off.with ?? ['up'] : null, back = seq && seq[0] !== 'right', about = () => { i.ly = p === 'stand' && f.t > 0.3 ? -1 : 0; }, walk = () => { i.ly = 1; };
      if (!mv) { if (!f.timed) break; } else if (load || Math.abs(f.tip) < 0.35 || p === 'run') {
        const lo = back ? -2.45 + BACK * (mv.off ? seq.length - 1 : seq.length) + 0.4 : -9, hi = !back ? 0.6 : mv.off ? lo + 0.35 : 9, flick = (k) => { if (p === 'run') return; load++; if (load < 8) i.ry = -1; else { Object.assign(i, FL[k]); load = 0; m = 1; mem = {}; } };
        if (mv === 'leap') { if (along > 0.3) { if (along > 2) about(); else walk(); } else if (p === 'run' && f.speed > 1.2) { i.ry = 1; n++; } else walk(); }
        else if (seq) { if (load) flick(seq[0]); else if (along < lo) walk(); else if (along > hi) { if (along >= Math.min(2.2, -lo - 0.25)) about(); else walk(); } else flick(seq[0]); }
        else if (p === 'stand') { if (mv === 'turn') i.rx = 1; else { Object.assign(i, FL[{ kick: 'up', arabesque: 'left' }[mv]]); n++; } }
      }
    }
    else if (p === 'turn') { i.lx = Math.max(-1, Math.min(1, -(f.tip * 3.5 + f.tipping * 1.1))); i.rx = f.spun < TAU - 0.15 ? 1 : 0; if (!i.rx) n++; }
    else if (p === 'hands') { const seq = Array.isArray(mv) ? mv : mv?.off?.with ?? [], nx = seq[m]; mem.at ??= 0.58 * f.last + err(); if (nx) { if (f.t >= mem.at && !f.next) { Object.assign(i, FL[nx]); m++; mem = {}; } } else i.ry = f.t > f.last * 0.6 ? -1 : 0; }
    else if (p === 'air') i = flying(f, mv?.off ?? { flips: 1, shape: 'tuck' }, mem, err); else if (p === 'punch') { i.lx = bal; if (!f.next) i.ry = -1; } else if (p === 'settle') i.lx = bal; else if (p === 'saving') i.ry = -1; else if (p === 'dance') i.lx = bal;
    log.push(i); f.tick(i); if ((p === 'punch' && (f.phase === 'settle')) || (p !== 'fall' && f.phase === 'fall')) { n++; m = 0; load = 0; mem = {}; }
  } f.log = log; return f;
}
// Bars plan: 'shoot', 'giant', 'pirouette', 'tkachev', 'jaeger', 'pak', { off: {...} }. Between them she pumps.
export function barsBot(plan, { slop = 0, seed = 1, ...o } = {}) {
  const f = new Bars(o), d = dice(seed), err = () => d(slop), log = []; let n = 0, mem = {}, giants = 0, e = err();
  while (!f.over && f.clock < 90) {
    let i = {}; const p = f.phase, mv = plan[n];
    if (p === 'swing') {
      const way = Math.sign(f.w) || 1, a = f.a + f.w * e, ph = a * way, up = ph > 0 && ph < Math.PI; if (ph > -0.25 && ph < 1.7) i.ry = -1; const v = Math.abs(f.w) * f.r, wrong = f.bar === 'high' && ((mv === 'pak' && way > 0) || (mv?.off && way < 0)), want = mv === 'shoot' ? way > 0 && ph > 1.95 && ph < 2.6 && v > 2.4 : mv === 'pak' ? way < 0 && ph > 1.5 && ph < 2.2 && v > 2 : mv === 'tkachev' || mv === 'jaeger' ? ph > LET_GO - 0.1 && ph < LET_GO + 0.3 && v > 1.4 : mv?.off ? way > 0 && ph > 1.35 && ph < 1.7 && v > (mv.off.flips > 1 ? 4 : 2.8) : false;
      if ((mv === 'pirouette' || wrong) && ph > Math.PI - 0.16 && !f.spun) { i = { rx: 1 }; if (!wrong) n++; e = err(); } else if (mv === 'giant' && f.done.concat(f.pass).filter((x) => x.k.id === 'giant').length > giants) { giants++; n++; } else if (want && f.was !== 'up') { i = { ry: 1 }; mem = {}; }
    } else if (p === 'flight') { const F = f.fly; mem.c ??= err(); if (mv === 'jaeger' && f.t > 0.03 && f.t < 0.24) i.ry = -1; else if (f.t > F.T - 0.05 + mem.c) i.ry = -1; }
    else if (p === 'air') i = flying(f, mv?.off ?? { flips: 1 }, mem, err); else if (p === 'punch' || p === 'saving') i.ry = -1;
    const c = f.phase; log.push(i); f.tick(i); if ((c === 'flight' && f.phase !== 'flight') || (c === 'air' && f.phase !== 'air')) { n++; mem = {}; e = err(); } if (!mv && !f.timed && p === 'swing') break;
  } f.log = log; return f;
}
