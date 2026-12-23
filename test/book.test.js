import test from 'node:test'; import assert from 'node:assert/strict';
import { BOOK, entry, keys, lacks, limits } from '../shared/book.js'; import { demo } from '../shared/coach.js'; import { SETS, STEPS, VARY } from '../shared/acts.js'; import { MOUNTS } from '../shared/mounts.js'; import { ACT, HANG } from '../shared/circles.js'; import { VAULTS } from '../shared/vault.js';
import { Floor } from '../shared/floor.js'; import { DT } from '../shared/flight.js';
test('Coach can do every move in the book by following his own cues, so every lesson is possible', () => { for (const e of BOOK) if (e.event !== 'vault') assert.ok(demo(e, { help: 1 }).won, e.id); });
test('the first lessons work without any help too', () => { for (const id of ['floor.roundoff', 'floor.bhs', 'floor.ftuck', 'floor.splitj', 'beam.walk', 'beam.cartwheel', 'bars.backhip', 'bars.kip', 'bars.giant']) assert.ok(demo(entry(id)).won, id); });
test('every move has keys to press, a name of its own on its event, and a letter', () => { const seen = new Set(); for (const e of BOOK) { assert.ok(keys(e).length, e.id); assert.ok(keys(e).every((c) => c.plus || c.b), e.id); assert.ok(!seen.has(e.id), e.id); seen.add(e.id); assert.ok(e.group && e.name && typeof e.letter === 'string'); } assert.ok(BOOK.length > 200); });
test('nothing the buttons can do is missing from the list', () => {
  const has = (n) => BOOK.some((e) => e.id.split('.')[1] === n || e.k?.id === n); for (const m of Object.values(MOUNTS.beam.tap).concat(MOUNTS.bars.tap, MOUNTS.beam.load)) for (const id of Object.values(m)) assert.ok(has(id), id);
  for (const id in ACT) assert.ok(has(id), id); for (const id in HANG) if (!/swingup|jumphigh/.test(id)) assert.ok(has(id), id); for (const id in VAULTS) assert.ok(has(id), id);
  for (const s of [...SETS.tap, ...SETS.run, SETS.runLoad, ...Object.values(VARY)]) for (const id of Object.values(s)) if (STEPS[id] && id !== 'jete') assert.ok(has(id), id);
});
test('a new gymnast can do every beginner move in a show, and is told what a hard one needs', () => {
  const s = Object.fromEntries(['speed', 'power', 'flex', 'balance', 'landing', 'spin'].map((k) => [k, 3])), L = limits(s); for (const id of ['floor.roundoff', 'floor.bhs', 'floor.ftuck', 'floor.btuck', 'floor.turn1', 'beam.cartwheel', 'bars.kip', 'bars.backhip', 'bars.giant', 'vault.handspring']) assert.equal(lacks(entry(id).wants, s).length, 0, id);
  assert.match(L.no('tkachev').why, /Strength 2,000/); assert.equal(L.max.flips, 1); assert.equal(limits({ ...s, power: 5 }).max.flips, 2); assert.equal(limits(Object.fromEntries(Object.keys(s).map((k) => [k, 10]))).no('intkachev'), null);
});
test('in a show she can only do what she is strong enough for', () => {
  const stats = { power: 3, spin: 3, flex: 3, balance: 3 }, f = demo(entry('floor.dtuck'), { help: 1, limits: limits(stats) }); assert.ok(!f.done.concat(f.pass).some((x) => x.k.flips > 1)); const g = new Floor({ limits: limits(stats) }); g.tick({ mod: 1, ry: 1 }); assert.equal(g.d.id, 'kick'); assert.ok(g.events.some((e) => e.e === 'cant' && /Flexibility/.test(e.why))); for (let t = 0; t < 1; t += DT) g.tick({});
});
