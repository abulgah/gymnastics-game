import test from 'node:test';
import assert from 'node:assert/strict';
import { profile, outfit, colors } from '../shared/style.js';
import { fresh, LOOKS, stars } from '../shared/career.js';

test('old careers keep their original colors and earned leotards', () => {
  const c = fresh(), p = profile(c.profile);
  assert.equal(p.skin, colors.skin);
  for (const look of LOOKS) {
    const kit = outfit(p, look);
    assert.equal(kit.main, look.main ?? colors.main);
    assert.equal(kit.trim, look.trim ?? colors.trim);
  }
});

test('bad cosmetic data falls back safely', () => {
  assert.deepEqual(profile(null), profile());
  assert.deepEqual(profile({hairdo:'unknown', skin:'#ff', nickname:33, finish: []}), profile());
  assert.equal(profile({nickname:' 12345678901234567 '}).nickname, '1234567890123456');
});

test('changing presets preserves the custom design, athlete and career', () => {
  const c = fresh(); c.medals.state = 3;
  const n = stars(c);
  c.profile = profile({hairdo:'Braid',eye:'#887733', main:'#21ab34', pattern:'Chevron', emblem:'Star'});
  const restored = profile(JSON.parse(JSON.stringify(c)).profile);
  const preset = outfit(restored, LOOKS[1]);
  assert.equal(preset.hairdo,'Braid');
  assert.equal(preset.eye,'#887733');
  assert.equal(preset.emblem,'None');
  assert.equal(outfit(restored,null).pattern,'Chevron');
  assert.equal(restored.main,'#21ab34');
  assert.equal(stars(c), n);
});

test('the studio cancels drafts and saves a custom design separately from earned outfits', async t => {
  const { studio } = await import('../client/studio.js');
  class Element {
    children = []; style = {};
    constructor(tag){ this.tag = tag; }
    append(...nodes){ this.children.push(...nodes); }
    replaceChildren(...nodes){ this.children=nodes; }
    setAttribute(){}
    remove(){ this.removed=true; }
    all(){ return [this,...this.children.flatMap(n=>n.all())].filter(n=>!n.removed); }
    querySelector(tag){ return this.all().find(n=>n.tag===tag); }
  }
  globalThis.document = {createElement:tag=>new Element(tag)};
  t.after(()=>{ delete globalThis.document; });
  let root, saved, worn;
  const career = { c:fresh(), girl:{wear:p=>{worn=p;}}, appearance:()=>profile(), page:(kind,r)=>{root=r;},
    closet(){this.preview=null;}, wear(id){this.c.look=id;}, save(){saved=JSON.stringify(this.c);} };
  const click = label => root.all().find(n=>n.tag==='button' && n.textContent===label).onclick();
  studio(career); click('Braid'); click('Back');
  assert.equal(career.c.profile,undefined);
  studio(career); click('Bow'); click('Design'); click('Chevron'); click('Star');
  assert.equal(worn.pattern,'Chevron');
  click('Kit'); click('Wraps'); click('Practice kit'); click('Finish'); click('Flourish'); click('Save');
  const c = JSON.parse(saved);
  assert.equal(c.look,'custom'); assert.equal(c.profile.emblem,'Star');
  assert.equal(c.profile.training,'Practice kit'); assert.equal(c.profile.finish,'Flourish');
  assert.equal(c.profile.accessory,'Bow'); assert.equal(c.profile.wrist,'Wraps');
});
