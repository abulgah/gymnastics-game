import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const root = new URL('../client/', import.meta.url), raw = fs.readFileSync(new URL('assets/gym.baked', root)), size = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + size));
test('the baked gym is whole: every group is there, and every corner points at a real one', () => {
  assert.equal(raw.length, 4 + size + head.groups.reduce((a, g) => a + g.verts * 36 + g.index * 4, 0) + head.dots * 4); let at = 4 + size;
  for (const g of head.groups) { at += g.verts * 36; for (let i = 0; i < g.index; i += 1) assert.ok(raw.readUInt32LE(at + i * 4) < g.verts); at += g.index * 4; }
});
test('every surface has a place inside the light picture', () => {
  assert.ok(head.range > 0); assert.equal(fs.readFileSync(new URL('assets/gym-light.webp', root)).subarray(8, 12).toString(), 'WEBP'); let at = 4 + size;
  for (const g of head.groups) { for (let i = 0; i < g.verts * 2; i++) { const u = raw.readFloatLE(at + g.verts * 20 + i * 4); assert.ok(u >= -0.001 && u <= 1.001); } at += g.verts * 36 + g.index * 4; }
});
test('the props are credited', () => { const c = fs.readFileSync(new URL('../CREDITS.md', root), 'utf8'), p = fs.readFileSync(new URL('../tools/props.py', root), 'utf8'); for (const [, n] of p.matchAll(/^    '(\w+)': \(/gm)) assert.ok(c.includes(n), n); });
