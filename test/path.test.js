import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOK, PATH, entry, nextLesson } from '../shared/book.js';

const ids = (Array.isArray(PATH) ? PATH : Object.values(PATH)).flatMap((d) => (Array.isArray(d) && typeof d[0] === 'string' && !d[0].includes('.') ? d.slice(1) : d.list ?? d.ids ?? d)).flat();

test('every lesson on the path is a move in the book, once', () => {
  assert.ok(ids.length > 20); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(entry(id), `${id} is not in the book`);
  assert.ok(BOOK.length > 200);
});
test('the first lesson is the round-off, and the path ends', () => {
  const of = (x) => x?.id ?? x; assert.equal(of(nextLesson({})), 'floor.roundoff');
  const done = {}; for (let n = 0; n < 500; n++) { const e = of(nextLesson(done)); if (!e) break; assert.ok(!done[e], `${e} came round again`); done[e] = 1; }
  assert.equal(Object.keys(done).length, ids.length);
});
