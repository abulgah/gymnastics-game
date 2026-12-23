import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PerspectiveCamera, Vector3, Group, ShaderLib, MeshStandardMaterial } from 'three';
import { contacts, gymDetails, portraitSet, windowLight } from '../client/lighting.js';
import { Gymnast, POSES } from '../client/gymnast.js';
import { profile } from '../shared/style.js';
import { previewFrame } from '../client/studio.js';

test('the real rig accepts cosmetics and fits the preview camera', async (t) => {
  t.after(()=>{delete globalThis.innerWidth; delete globalThis.innerHeight;});
  const model = ext => readFileSync(new URL('../client/models/gymnast.'+ext,import.meta.url));
  const glb = await new GLTFLoader().parseAsync(new Uint8Array(model('glb')).buffer,'');
  const girl = new Gymnast(glb.scene,JSON.parse(model('json')),{});
  const mats = {};
  glb.scene.traverse(o => { if (o.material?.userData.u) mats[o.material.name]=o; });
  for (const hairdo of ['Ponytail','Braid','Bun']) {
    girl.wear(profile({hairdo, accessory:'Bow', skin:'#563422', pattern:'Chevron', finish:'Victory'}));
    assert.equal(mats.skin.material.color.getHexString(),'563422');
    assert.equal(mats.bun.visible,hairdo==='Bun');
    assert.equal(mats.suit.material.userData.u.uStyle.value.x,1);
    for (const pose of Object.values(POSES)) {
      girl.set(pose); girl.place(4,.9,-10.2,.12);
      assert(Number.isFinite(girl.sole()));
    }
  }
  girl.wear(profile({hairdo:'Ponytail'}));
  girl.animateDetail(2.4,1/60,true);
  assert.equal(girl.lids.length,2);
  assert.equal(girl.lids[0].value,1);
  assert(girl.smile.value>0);
  girl.animateDetail(3,1/60);
  assert.equal(girl.lids[1].value,0);
  const stamp=contacts(girl);
  for (const [w,h,left,width,height] of [[390,844,0,390,338],[1024,720,440,584,720],[844,390,370,474,390]]) {
    globalThis.innerWidth=w; globalThis.innerHeight=h;
    for (const zoom of [true,false]) {
      const state={view:{getBoundingClientRect:()=>({left,top:0,width,height})},angle:.12,zoom};
      const camera=previewFrame(state,girl,new PerspectiveCamera(38,w/h,.1,160),1);
      camera.updateMatrixWorld();
      stamp.update(true);
      assert(stamp.mesh.instanceMatrix.array.every(Number.isFinite));
      const head=girl.b.head.getWorldPosition(new Vector3()).project(camera);
      const x=(head.x+1)*w/2, y=(1-head.y)*h/2;
      assert(x>left && x<left+width && y>0 && y<height-52);
    }
  }
});

test('gym detail uses one batch and the daylight shader hooks into Three lighting',()=>{
  const root=new Group(), detail=gymDetails(root);
  assert.equal(root.children.length,1);
  assert(detail.count>200);
  assert(detail.instanceMatrix.array.every(Number.isFinite));
  const shader={...ShaderLib.standard};
  windowLight(new MeshStandardMaterial()).onBeforeCompile(shader);
  assert.match(shader.fragmentShader,/reflectedLight.directDiffuse\*=/);
  assert.match(shader.vertexShader,/gymPoint=\(modelMatrix/);
  const studio=portraitSet(null);
  assert.equal(studio.children.filter(o=>o.castShadow).length,1);
});
