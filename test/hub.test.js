import test from 'node:test'; import assert from 'node:assert/strict';
import { blocked, clear, HOME, line, PEOPLE, ROOMS, SPOTS, Walker } from '../shared/hub.js'; import { bouncer } from '../shared/tramp.js';
test('she can walk from the front doors to everything in the gym, and never into a wall', () => {
  const key = (x, z) => Math.round(x / 0.25) + ',' + Math.round(z / 0.25), seen = new Set(), todo = [[-3.5, 11.5]]; for (let c; (c = todo.pop()); ) { const [x, z] = c, k = key(x, z); if (seen.has(k) || blocked(x, z, 0.26)) continue; seen.add(k); todo.push([x + 0.25, z], [x - 0.25, z], [x, z + 0.25], [x, z - 0.25]); }
  const near = (s, r) => [...seen].some((k) => { const [x, z] = k.split(',').map((n) => n * 0.25); return Math.hypot(x - s.x, z - s.z) < r; }); for (const s of SPOTS) { assert.ok(near(s, s.r * 0.7), s.id); } for (const p of PEOPLE) assert.ok(near(p, 1), p.id);
  for (const r of ROOMS) assert.ok(near({ x: (r.x0 + r.x1) / 2, z: 10 }, 1), r.id); for (const x of [-31.4, 19.4]) assert.ok(![...seen].some((k) => Math.abs(k.split(',')[0] * 0.25 - x) < 0.3));
});
test('walking: forward is away from the camera, walls stop her, and the nearest thing is offered', () => {
  const w = new Walker(-3.5, 11.6, Math.PI); for (let i = 0; i < 240; i++) w.tick({ lx: 0, ly: 1, rx: 0, ry: 0 }, 1 / 60); assert.ok(w.z < 6 && Math.abs(w.x + 3.5) < 0.6, `${w.x} ${w.z}`); for (let i = 0; i < 1500; i++) w.tick({ lx: Math.sin(i / 90), ly: 1, rx: 0, ry: 0 }, 1 / 60, PEOPLE), assert.ok(!blocked(w.x, w.z, 0.17), `${w.x} ${w.z}`);
  Object.assign(w, { x: HOME.beam[0], z: HOME.beam[1] + 0.8 }); assert.equal(w.near().id, 'beam'); for (const p of PEOPLE) for (let d = 0; d < 8; d++) for (let n = 0; n < 9; n++) assert.ok(line(p.id, d, n).length > 1);
});
test('the trampoline: bounces build, flips land, and the pit forgives everything', () => {
  const T = { flips: 1, shape: 'tuck' }, f = bouncer([{ where: 'left', ...T }, { where: 'right', ...T }, { where: 'left', flips: 2, shape: 'tuck' }, { where: 'left', flips: 1, halves: 2 }]); const names = f.done.map((x) => x.name); assert.ok(f.high > 3.4, 'high ' + f.high); for (const n of ['Back tuck', 'Front tuck', 'Double back tuck', 'Back layout full']) assert.ok(names.includes(n), n + ' in ' + names);
  const p = bouncer([{ where: 'left', flips: 2, shape: 'tuck' }, { where: 'right', flips: 1, halves: 1 }], { pit: true, slop: 0.05 }); assert.equal(p.cuts.length, 0); assert.ok(p.passes.length >= 2);
});
test('trampoline skills count toward the skill tree, but the last one has to be on the floor', async () => {
  const { practise, need, nodeFor } = await import('../shared/skills.js'), { fresh } = await import('../shared/career.js'); const c = fresh(), T = [{ q: 1, name: 'Back tuck', k: { kind: 'salto', from: -1, flips: 1, halves: 0, shape: 'tuck' } }]; const n = nodeFor(T[0].k), id = n.id; c.skill ??= {}; for (const k of n.needs) c.skill[k] = 9; for (let i = 0; i < 40; i++) practise(c, T, 'floor', true, true); assert.equal(c.skill[id], need(c) - 1); practise(c, T, 'floor', true); assert.equal(c.skill[id], need(c)); const f = bouncer([{ where: 'left', flips: 1, shape: 'tuck' }], { skill: {} }); assert.ok(f.passes.length);
});
test('no camera ends up inside a wall', () => { for (let a = 0; a < 6.28; a += 0.1) for (const [x, z] of Object.values(HOME)) { const ex = x + Math.sin(a) * 9, ez = z + Math.cos(a) * 9, k = clear(x, z, ex, ez); assert.ok(!blocked(x + (ex - x) * k, z + (ez - z) * k, 0.2, true) || k === 0, `${x},${z} at ${a.toFixed(1)}`); assert.ok(k > 0.12, `${x},${z} at ${a.toFixed(1)} is too close: ${k}`); } });
