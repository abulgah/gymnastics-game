import test from 'node:test'; import assert from 'node:assert/strict';
import { Floor } from '../shared/floor.js'; import { DT, launch } from '../shared/flight.js';
// Somebody hammering the arrows, always running, turned back towards the middle near the edge. Returns the longest string of tumbling skills and the worst lean she sprang on from.
function hammer(keys, o, seed) {
  let a = seed; const R = () => (a = (a * 48271) % 2147483647) / 2147483647, f = new Floor(o), lean = (x) => Math.abs(Math.atan2(Math.sin(x), Math.cos(x))); let k = null, next = 0, most = 0, worst = 0, tilt = null;
  const landed = f.landed.bind(f), go = f.go.bind(f); f.landed = () => { landed(); tilt = lean(f.body.angle); }; f.go = (...x) => { if (f.phase === 'punch' && tilt !== null) worst = Math.max(worst, tilt); tilt = null; return go(...x); };
  for (let n = 0; n < 30 / DT; n++) { if (n * DT >= next) { k = R() < 0.75 ? keys[Math.floor(R() * keys.length)] : null; next = n * DT + 0.05 + R() * 0.1; } const w = f.view - Math.atan2(-f.x, -f.z), out = Math.max(Math.abs(f.x), Math.abs(f.z)) > 4; f.tick({ lx: out ? Math.sin(w) : 0, ly: out ? Math.cos(w) : 1, rx: 0, ry: 0, ...k }); f.events.length = 0; most = Math.max(most, f.pass.filter((x) => /salto|hands/.test(x.k.kind)).length); }
  return { most, worst };
}
const U = { ry: 1 }, D = { ry: -1 }, L = { rx: -1 }, R_ = { rx: 1 };
test('hammering the buttons doesn\u2019t keep her tumbling, and she never springs on from her back', () => {
  let long = 0, n = 0; for (const o of [{ help: 1, kindly: true }, { help: 0.5, kindly: true }, { help: 0 }]) for (const keys of [[U, D], [U, D, L, R_]]) for (let s = 1; s <= 12; s++) { const r = hammer(keys, o, s * 77); n++; if (r.most >= 4) long++; assert.ok(r.worst < 0.7, `sprang on from ${r.worst.toFixed(2)}`); } assert.ok(long <= n / 20, `${long} of ${n} got four or more`);
});
test('coming down on her back is a fall, however much help she has', () => {
  for (const angle of [Math.PI, Math.PI * 1.45, Math.PI * 2.6]) { const f = new Floor({ help: 1, kindly: true }); f.body = Object.assign(launch({ x: 0, y: 0.4, vx: 1, vy: -3, angle, spin: 0 }), { twist: 0, wrap: 0, fold: { tuck: 0, pike: 0 }, least: 1 }); f.start = { twist: 0, from: 1 }; f.next = { where: 'up', q: 1, mod: 0 }; f.to('air'); f.landed(); assert.equal(f.phase, 'fall', `${angle}`); assert.equal(f.next, null); }
});
