import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {control,flightLine,settle} from '../client/execution.js';
import {fresh,form} from '../shared/career.js';

test('trained form changes recovery without changing career data',()=>{
  const c=fresh(), beginner=control({stats:form(c)});
  for(const k in c.stats) c.stats[k]=10;
  const saved=structuredClone(c), experienced=control({career:c});
  const pose=()=>({side:0,armOutL:32,armOutR:32,curl:1});
  const a=settle(pose(),beginner.form,.12), b=settle(pose(),experienced.form,.12);
  assert.ok(a.side>b.side && a.curl>b.curl);
  assert.deepEqual(c,saved);
  assert.ok(Math.abs(settle(pose(),beginner.form,2).side)<.001);
});

test('flight corrections preserve tuck and touchdown, and respect fatigue',()=>{
  const c=fresh();
  for(const k in c.stats)c.stats[k]=10; c.strength=20000;
  const trained=control({stats:form(c)});
  c.energy=0;
  const tired=control({stats:form(c)});
  assert.ok(tired.line<trained.line && tired.form<trained.form);
  const pose={ankL:52,ankR:52,outL:1,outR:1,kneeL:0,kneeR:0,elbL:4,elbR:4};
  for(const [fold,prep] of [[1,0],[0,1]]){
    const q={...pose};
    flightLine(q,0,fold,prep,.2);
    assert.deepEqual(q,pose);
  }
  const q={...pose};
  flightLine(q,0,0,0,.2);
  assert.ok(q.ankL<pose.ankL && q.kneeL>pose.kneeL);
});

test('conditioning prop is a local, metre-scale binary glTF with a baked shadow',()=>{
  const read=n=>readFileSync(new URL('../client/models/'+n,import.meta.url));
  const data=read('rack.glb');
  assert.equal(data.toString('ascii',0,4),'glTF');
  assert.equal(data.length,data.readUInt32LE(8));
  const model=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
  assert.equal(model.meshes.length,1);
  const parts=model.meshes[0].primitives;
  const vertices=parts.map(p=>model.accessors[p.attributes.POSITION]);
  assert.ok(Math.max(...vertices.map(a=>a.max[1]))<1);
  assert.ok(Math.max(...vertices.map(a=>a.max[0]))>.85);
  assert.ok(data.length<1e6);
  assert.equal(read('rack-ao.png').toString('ascii',1,4),'PNG');
});

test('strength from completed sets improves control even with unchanged star stats',()=>{
  const c=fresh();
  c.strength=100;
  const a=control({stats:form(c)});
  c.strength=5000;
  const b=control({stats:form(c)});
  assert.ok(b.form>a.form && b.line>a.line);
  c.strength=50000;
  const peak=control({stats:form(c)});
  assert.ok(peak.form<=1 && peak.line<=1);
});
