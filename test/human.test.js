// Can a person do the lessons? Nobody presses a key the instant it lights up: it takes about a fifth of a second. The lesson's second step runs at 0.45 of
// full speed, Coach calls things a little early (0.09 s) and spots her, and this player presses `late` seconds of game time after each cue appears.
import test from 'node:test'; import assert from 'node:assert/strict'; import { BOOK, entry, PATH } from '../shared/book.js'; import { Coach, setup } from '../shared/coach.js'; import { DT } from '../shared/flight.js'; import { Vault, VAULTS } from '../shared/vault.js';
const zone = (i) => ((i.ry ?? 0) < -0.45 ? 'back' : i.ry > 0.55 ? 'up' : i.rx > 0.65 ? 'right' : i.rx < -0.65 ? 'left' : 'mid'), GO = { up: { ry: 1 }, left: { rx: -1 }, right: { rx: 1 }, back: { ry: -1 } }, LEAD = 0.09;
function play(e, late) {
  const c = new Coach(e, LEAD), f = setup(e, { help: 1, spot: c.seq.concat(e.do.air ?? []) }), q = []; f.events = [];
  while (f.clock < 30) {
    const w = c.now(f); let i = { ...w.i }; if (w.soon?.b && w.soon.in <= LEAD) i = { ...i, rx: 0, ry: 0, mod: w.soon.mod || 0, ...GO[w.soon.b] };
    q.push({ ...GO[zone(i)], ...(i.mod ? { mod: i.mod } : {}), ly: i.ly < -0.4 ? -1 : i.ly > 0.5 ? 1 : 0, turn: w.steer ? +w.steer : 0 }); while (q.length > late / DT + 1) q.shift();
    const { turn, ...g } = q[0]; g.lx = turn || (w.i.lx ?? 0) * (e.event === 'beam' || f.phase === 'run' ? 1 : 0.7); f.tick(g); f.events.length = 0;
    if (c.won(f)) return true; if (f.phase === 'fall' || (f.phase === 'settle' && f.t > 0.7) || (f.phase === 'stand' && f.t > 0.5 && f.done.length && !e.do.walk)) return false;
  } return false;
}
for (const [ms, late] of [[130, 0.06], [220, 0.1], [310, 0.14]]) test(`Bronze, Silver and Gold can be learned by someone who reacts in ${ms} ms`, () => { const bad = PATH.slice(0, 3).flatMap((p) => p.ids).filter((id) => !id.startsWith('vault') && !play(entry(id), late)); assert.deepEqual(bad, []); });
test('and nearly everything else in the book can, too', () => { const L = BOOK.filter((e) => e.event !== 'vault'), bad = L.filter((e) => !play(e, 0.1)).map((e) => e.id); assert.ok(bad.length <= 5, bad.join()); });
test('on her own, nobody spots her', () => { const f = setup(entry('floor.btuck'), { help: 0.45 }); f.body = { spin: 9, i: 0.1, fold: { tuck: 1 }, twist: 0, twistRate: 0 }; assert.deepEqual(f.spotted(), {}); });
test('vault: a push a bit off is enough while she is learning, and not once she has learned', () => { const hit = (help, off) => { const v = new Vault('tuckfront', { help }); v.phase = 'table'; v.speed = 6; v.punch = 1; v.pushed = 0.03 + off; v.off(); return v.block; }; assert.ok(hit(1, 0.1) > 0.6); assert.ok(hit(0, 0.1) < 0.3); assert.ok(VAULTS.tuckfront); });
