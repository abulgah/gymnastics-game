// A player made of numbers, for tests and tuning. `slop`: seconds of random error in every press.
import { DT, SHAPES, G } from './flight.js'; import { FAST, MAT, Vault } from './vault.js';
export function robot(id, { slop = 0, help = 0, seed = 1, fold = null } = {}) {
  let a = seed * 7919; const rand = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, err = () => (rand() + rand() + rand() - 1.5) * 1.15 * slop;
  const v = new Vault(id, { help }), taps = []; let held = false, until = 0, next = 0.05, plan = null, clock = 0, punched = false;
  const tap = (d = 0.03) => { held = true; until = clock + d; };
  while (v.phase !== 'done' && clock < 20) {
    if (held && clock >= until) held = false;
    if (v.phase === 'ready') tap(); else if (v.phase === 'run') {
      const gap = 0.36 - 0.17 * (v.speed / FAST), left = (-0.12 - v.x) / v.speed;
      if (v.x > -1.1) { if (!punched && left <= (plan ??= Math.max(-0.01, err())) + DT) { tap(); punched = true; } }
      else if (v.step !== next && v.stepAt >= 0) { if (Math.min(v.stepAt, gap - v.stepAt) <= 0.012 + Math.abs(err())) { tap(); next = v.step; } }
      if (v.x > -1.1 && !punched && plan === null) plan = 0;
    } else if (v.phase === 'toTable') { plan = null; } else if (v.phase === 'table') { if (v.pushed === null && v.t >= (plan ??= 0.03 + Math.abs(err()))) tap(); if (v.pushed !== null) plan = null; }
    else if (v.phase === 'air') {
      const b = v.body; if (!v.mind) v.mind = { open: err(), soft: err() };
      if (v.v.halves) { held = !v.mind.spun; if (!v.mind.spun && v.tw + b.twistRate * 0.05 >= v.v.halves * Math.PI + v.mind.open * 6) { v.mind.spun = true; held = false; } if (v.mind.spun) land(); }
      else { // fold at once, open when opening now would finish the flip at the floor
        const probe = { ...b }; let t = 0; while (probe.vy > -50 && !(probe.vy < 0 && probe.y - MAT <= 0.84)) { const k = 1 - Math.exp(-DT / 0.085); probe.i += (SHAPES.straight.i - probe.i) * k; probe.vy -= G * DT; probe.y += probe.vy * DT; probe.angle += (probe.spin / probe.i) * DT; t += DT; }
        const goal = Math.PI * 2 * (v.v.turns + 1), late = v.mind.late ??= { at: null }; if (late.at === null && probe.angle >= goal + 0.12 - 0.05 * probe.spin / 0.27) late.at = clock + v.mind.open;
        if (fold === false) late.at ??= clock; held = late.at === null || clock < late.at; if (!held && late.at !== null) land();
      }
      function land() { const left = (b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * G * (b.y - MAT - 0.84)))) / G; if (left <= 0.07 + v.mind.soft && !v.softened) { v.softened = true; until = clock + 9; } if (v.softened) held = true; }
    }
    v.log ??= []; const log = v.log; log.push(held); v.tick(held); v.log = log; clock += DT;
  }
  return v;
}
