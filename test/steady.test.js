import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { MOST, steady, twist } from '../shared/steady.js';
const M = JSON.parse(fs.readFileSync(new URL('../client/models/moves.json', import.meta.url))), W = M.bones.length + 1, load = (c) => { const b = Buffer.from(c.q, 'base64'); return Float32Array.from({ length: b.length / 2 }, (_, i) => b.readInt16LE(i * 2) / 32767); };
const at = (d, i, bone) => [...d.subarray((i * W + M.bones.indexOf(bone) + 1) * 4, (i * W + M.bones.indexOf(bone) + 2) * 4)], most = (d, n, bone) => Math.max(...Array.from({ length: n - 1 }, (_, i) => twist(at(d, i, bone), at(d, i + 1, bone))));
const points = ([x, y, z, w]) => [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)];
test('the leg never spins about its own length, in any recorded move', () => {
  assert.ok(most(load(M.clips.kick), M.clips.kick.n, 'legR') > 2, 'the raw high kick has the fault');
  for (const [id, c] of Object.entries(M.clips)) { const raw = load(c), d = steady(raw.slice(), c.n, M.bones); for (const b of ['legL', 'legR']) { const m = most(d, c.n, b); assert.ok(m <= MOST * 1.02, `${id} ${b} ${(m * 57.3).toFixed(0)}`); for (let i = 0; i < c.n; i++) { const p = points(at(raw, i, b)), q = points(at(d, i, b)); assert.ok(Math.hypot(...p.map((v, k) => v - q[k])) < 0.01, `${id} ${b} still points the same way`); } } }
});
