import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { PerspectiveCamera, Vector3 } from 'three';
import { Gymnast, POSES } from '../client/gymnast.js';
import { profile } from '../shared/style.js';
import { previewFrame } from '../client/studio.js';

test('the real rig accepts cosmetics and fits the preview camera', async (t) => {
  // Stub only the canvas drawing operations used to paint the iris texture.
  const ctx = {fillRect(){},beginPath(){},arc(){},fill(){},moveTo(){},lineTo(){},stroke(){},
    createRadialGradient(){return {addColorStop(){}};}};
  globalThis.document = {createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{ delete globalThis.document; delete globalThis.innerWidth; delete globalThis.innerHeight; });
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
  for (const [w,h,left,width,height] of [[390,844,0,390,338],[1024,720,440,584,720],[844,390,370,474,390]]) {
    globalThis.innerWidth=w; globalThis.innerHeight=h;
    for (const zoom of [true,false]) {
      const state={view:{getBoundingClientRect:()=>({left,top:0,width,height})},angle:.12,zoom};
      const camera=previewFrame(state,girl,new PerspectiveCamera(38,w/h,.1,160),1);
      camera.updateMatrixWorld();
      const head=girl.b.head.getWorldPosition(new Vector3()).project(camera);
      const x=(head.x+1)*w/2, y=(1-head.y)*h/2;
      assert(x>left && x<left+width && y>0 && y<height-52);
    }
  }
});
