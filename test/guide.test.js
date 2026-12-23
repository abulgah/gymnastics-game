// Career always has exactly one next thing, and following it gets a new player from nothing to every meet.
import test from 'node:test'; import assert from 'node:assert/strict'; import { fresh, guide, open, stars, VENUES } from '../shared/career.js'; import { gain } from '../shared/strength.js'; import { BOOK, PATH, PROVES } from '../shared/book.js';
test('following Coach from an empty save reaches the Home Meet, and then every other one', () => {
  const c = { ...fresh(), lessons: {} }, log = []; assert.equal(guide(c).id, 'floor.roundoff'); let did = 0;
  for (; did < 900; did++) { const g = guide(c); assert.ok(g.title && g.say, 'something to do'); if (g.kind === 'free') break; if (g.kind === 'train') { gain(c, 200); continue; } log.push(g.kind);
    if (g.kind === 'lesson') { assert.ok(!c.lessons[g.id]); c.lessons[g.id] = true; if (PROVES[g.id]) c.got[PROVES[g.id]] = true; }
    if (g.kind === 'show') { assert.ok(open(c, g.venue)); c.shows++; const left = VENUES.filter((v) => open(c, v)).flatMap((v) => v.goals).find((x) => !c.got[x.id]); if (left) c.got[left.id] = true; else assert.fail(`stuck at ${stars(c)} stars: ${g.title}`); }
    if (g.kind === 'meet') { assert.ok(open(c, g.venue)); c.medals[g.venue.id] = 3; c.team[g.venue.id] = 3; } }
  assert.equal(guide(c).kind, 'free'); assert.ok(log.indexOf('show') < 5, 'a show early on'); });
test('the Home Meet opens from the Bronze lessons alone', () => { const c = { ...fresh(), lessons: {} }; for (const id of PATH[0].ids) { c.lessons[id] = true; if (PROVES[id]) c.got[PROVES[id]] = true; } assert.ok(open(c, VENUES.find((v) => v.id === 'home'))); assert.equal(guide({ ...c, shows: 1 }).kind, 'meet'); });
test('every goal a lesson ticks off exists', () => { for (const id of Object.keys(PROVES)) assert.ok(BOOK.find((e) => e.id === id), id); });
