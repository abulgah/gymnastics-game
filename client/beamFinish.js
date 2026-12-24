import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { canvas, stuff } from './gym.js';

// Tile across one metre of suede. Keep the seam below the contact surface.
export function beamSuede() {
  const map = canvas(1024, 128, (ctx,w,h) => {
    let seed = 29;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const grain = ctx.createImageData(w,h);
    for (let i=0; i<w*h; i++) {
      const v = random()*20-10;
      grain.data.set([217+v,166+v,116+v,255],4*i);
    }
    ctx.putImageData(grain,0,0);
    ctx.fillStyle = '#69350f60';
    ctx.fillRect(0,h-18,w,3);
    ctx.fillStyle = '#fff0ca99';
    for (let x=0; x<w; x+=8) ctx.fillRect(x,h-16,5,1.6);
  });
  map.wrapS = T.RepeatWrapping;
  map.repeat.x = 5;
  return stuff('terry_cloth',[30,1],{plain:true,mat:{
    map,roughness:.94,normalScale:new T.Vector2(.42,.42)
  }});
}

export function installSupports(root, fallback, pad) {
  const shadow = canvas(128,256,(g,w,h)=>{
    g.filter='blur(8px)';
    g.fillStyle='#030e29';
    g.fillRect(42,24,44,h-48);
    for (const y of [22,202]) g.fillRect(34,y,60,32);
  });
  const mat = new T.MeshBasicMaterial({ map:shadow,transparent:true,opacity:.54,depthWrite:false });
  const plane = new T.PlaneGeometry(.39,1.54).rotateX(-Math.PI/2);
  for (const x of [-1.75,1.75]) {
    const s = new T.Mesh(plane,mat);
    s.position.set(x,pad+.001,0);
    root.add(s);
  }
  new GLTFLoader().load('models/beam.glb', ({scene})=>{
    scene.name='Beam supports';
    scene.position.y=pad;
    scene.traverse(o=>{ if(o.isMesh) o.castShadow=o.receiveShadow=true; });
    root.add(scene);
    for (const part of fallback) {
      root.remove(part);
      part.geometry.dispose();
    }
    for (const material of new Set(fallback.map(m=>m.material))) material.dispose();
  },undefined,()=>console.warn('Keeping basic beam supports'));
}
