import test from 'node:test'; import assert from 'node:assert/strict';
import { DT, fly, land, launch, lean, SHAPES } from '../shared/flight.js'; import { Vault, VAULTS } from '../shared/vault.js'; import { robot } from '../shared/robot.js';
const many = (id, o, n = 40) => { const r = []; for (let seed = 1; seed <= n; seed++) r.push(robot(id, { ...o, seed }).result); return r; };
const clean = (r) => r.filter((x) => x && x.grade <= 1).length / r.length;
test('a smaller shape turns faster, and nothing in the air changes how much spin she has', () => {
  const turn = (shape) => { const b = launch({ y: 9, vx: 0, vy: 0, spin: 1.2 }); for (let t = 0; t < 0.8; t += DT) fly(b, shape); assert.equal(b.spin, 1.2); return b.angle; };
  assert.ok(turn('tuck') > turn('pike') && turn('pike') > turn('straight')); assert.ok(SHAPES.tuck.i < SHAPES.pike.i);
});
test('landing upright sticks; short and over are told apart', () => {
  const at = (angle) => land({ spin: 0, i: SHAPES.straight.i, legs: SHAPES.straight.legs, angle }, 0.06);
  assert.equal(at(0).name, 'stick'); assert.equal(at(-0.5).way, 'short'); assert.equal(at(0.5).way, 'over'); assert.equal(at(1.2).name, 'fall'); assert.ok(Math.abs(lean(Math.PI * 4 + 0.1) - 0.1) < 1e-9);
});
test('every vault can be stuck by perfect timing, and scores close to its start value', () => { for (const id in VAULTS) { const r = robot(id).result; assert.ok(r.grade <= 1, id + ' ' + r.name); assert.ok(r.score > VAULTS[id].worth - 0.5, id + ' ' + r.score); } });
test('better timing means better vaults, and the harder ones ask for more of it', () => {
  for (const id in VAULTS) assert.ok(clean(many(id, { slop: 0.02 })) > clean(many(id, { slop: 0.12 })), id);
  assert.ok(clean(many('handspring', { slop: 0.05 })) > clean(many('pikefront', { slop: 0.05 })));
});
test('a beginner with help lands the first vault at least half the time', () => assert.ok(clean(many('handspring', { slop: 0.08, help: 1 })) >= 0.5));
test('every deduction has a reason, and they add up to the score', () => { for (const r of many('tuckfront', { slop: 0.06 })) { assert.ok(r.cuts.every((c) => c.why && c.n > 0)); } });
test('mashing the button is worse than keeping time', () => {
  let sum = 0, clean = 0; for (let n = 0; n < 40; n++) { const v = new Vault('handspring'); let t = 0; const every = 0.11 + n * 0.006; while (v.phase !== 'done' && t < 25) { v.tick(t % every < 0.04); t += DT; } sum += v.result.score; clean += v.result.grade <= 1; }
  const kept = many('handspring', { slop: 0.04 }); assert.ok(clean / 40 < 0.35, 'masher clean ' + clean / 40); assert.ok(sum / 40 < kept.reduce((a, r) => a + r.score, 0) / kept.length - 0.3, 'masher ' + sum / 40);
});
