import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const surface = (color, roughness = .6, metalness = 0) =>
  new T.MeshStandardMaterial({color, roughness, metalness});

// One batch per finish. Dimensions and positions are in world metres.
function millwork(root) {
  const batches = new Map();
  const dummy = new T.Object3D();
  function panel(m, x, y, z, w, h, d, angle = 0) {
    dummy.position.set(x,y,z);
    dummy.rotation.set(angle,0,0);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    if (!batches.has(m)) batches.set(m,[]);
    batches.get(m).push(dummy.matrix.clone());
  }
  function finish() {
    const cube = new T.BoxGeometry();
    for (const [m, matrices] of batches) {
      const group = new T.InstancedMesh(cube,m,matrices.length);
      matrices.forEach((matrix,i) => group.setMatrixAt(i,matrix));
      group.receiveShadow = true;
      root.add(group);
    }
  }
  return {panel,finish};
}

export async function studio(root, canvas, wood) {
  const {panel,finish} = millwork(root);
  const graphite = surface('#172534',.46,.35), navy = surface('#122d48');
  const brass = surface('#d7994b',.32,.58);
  const strip = new T.MeshBasicMaterial({color:new T.Color('#ffdb95').multiplyScalar(2.4)});
  // Acoustic battens, recessed coves and a continuous padded dado.
  panel(navy,-6,3.49,-18.466,50,3.02,.06);
  for (const y of [2,4.98]) {
    panel(graphite,-6,y,-18.38,50,.12,.21);
    panel(strip,-6,y+.016,-18.267,50,.025,.01);
  }
  for (let i=0;i<250;i++) {
    const x=-30.9+i*.2;
    if (x < -14.3 || x > 9.4 || (x > -5.2 && x < -3.1))
      panel(wood,x,3.48,-18.37,.132,2.84,.13);
  }
  for (let i=0;i<8;i++) {
    const x=-27+i*6;
    panel(graphite,x,5.32,-18.33,3.68,.075,.32);
    for (const dx of [-1.74,1.74]) panel(graphite,x+dx,6,-18.39,.08,1.36,.18);
  }
  // Open-web trusses under the existing roof beams.
  for(let x=-28;x<19;x+=5.5) {
    panel(graphite,x,7.03,-5,.11,.11,27);
    for(let i=0;i<24;i++) panel(graphite,x,7.37,-17.9375+i*1.125,.055,.055,1.32,i%2 ? .55 : -.55);
  }
  for (const z of [-15,-8,-1,6]) panel(graphite,-6,7.13,z,50,.075,.075);
  // Conditioning bay uses the existing wall-bar collision footprint.
  panel(navy,-30.93,1.86,3,.1,3.72,5.5);
  panel(brass,-30.82,2.79,3,.12,.032,5.5);
  const sign = (text,w,h,x,y,z,angle) => {
    const map=canvas(2048,256,(g,W,H)=>{
      g.fillStyle='#102944'; g.fillRect(0,0,W,H);
      g.fillStyle='#f5b95e';
      for(let i=0;i<3;i++){
        g.save();g.translate(75+52*i,62);g.transform(1,0,-.33,1,0,0);
        g.fillRect(0,0,35,132);g.restore();
      }
      g.fillStyle='#f4f7ff';g.textAlign='center';
      g.font='italic 900 176px Barlow, sans-serif';
      g.fillText(text,1110,188,1590);
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.55}));
    mesh.position.set(x,y,z);mesh.rotation.y=angle;root.add(mesh);
  };
  await document.fonts.load('italic 900 40px Barlow');
  sign('AIKEN GYMNASTICS',11.9,1.65,3,3.5,-18.29,0);
  sign('CONDITIONING',4.6,.64,-30.8,3.22,3,Math.PI/2);
  // East wall behind the end of the main tumbling diagonal.
  const pad=surface('#173965',.58);
  panel(graphite,18.97,1,-5,.05,2,27);
  for(let i=0;i<18;i++) panel(pad,18.91,.99,-17.75+1.5*i,.105,1.93,1.48);
  panel(navy,18.96,3.5,-5,.06,3,27);
  for(const y of [2,5]){
    panel(graphite,18.9,y,-5,.18,.12,27);
    panel(strip,18.8,y,-5,.02,.023,27);
  }
  for(let i=0;i<135;i++) {
    const z=-18.4+i*.2;
    if(z < -15 || z > -5.5) panel(wood,18.88,3.5,z,.13,2.84,.132);
  }
  sign('AIKEN   /   SC',7.6,1.18,18.8,3.48,-10.2,-Math.PI/2);
  finish();
  const mirror=new Reflector(new T.PlaneGeometry(2.59,1.89),{textureWidth:512,textureHeight:384,multisample:0,clipBias:.003,color:0xdde5ea});
  mirror.position.set(-29.79,1.25,10.9);
  mirror.rotation.y=Math.PI/2;
  // Keep the environment-mapped backing for distant views and probe captures.
  const reflect=mirror.onBeforeRender;
  mirror.onBeforeRender=function(renderer,scene,camera,...args){
    const close=camera.isPerspectiveCamera && camera.position.z>8.45 && camera.position.distanceTo(this.position)<7;
    this.material.colorWrite=this.material.depthWrite=close;
    if(close) reflect.call(this,renderer,scene,camera,...args);
  };
  root.add(mirror);
}

// Photographed props, set out by tools/props.py. They stand where they're put, so their light is baked with the room's.
export async function props(root) {
  try {
    const {scene}=await new GLTFLoader().loadAsync('models/props.glb'), list=[];
    scene.updateMatrixWorld(true);
    scene.traverse(o=>{if(o.isMesh) list.push(o);});
    for(const o of list) {
      const m=new T.Mesh(o.geometry.applyMatrix4(o.matrixWorld),o.material);
      m.name=o.name; if(o.name==='duct') Object.assign(m.material,{roughnessMap:null,roughness:.62,metalness:.7,envMapIntensity:.75}); // dull zinc
      m.castShadow=m.receiveShadow=true; root.add(m);
    }
  } catch(e) { console.warn('Props unavailable',e); }
}

export async function installRack(root, fallback) {
  try {
    const [{scene:rack},map]=await Promise.all([new GLTFLoader().loadAsync('models/rack.glb'),new T.TextureLoader().loadAsync('models/rack-ao.png')]);
    rack.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});
    // Fit the original Tier 1 pad. The tier controls visibility and collisions.
    rack.scale.set(.78,.95,.84);
    root.remove(...fallback);
    const contact = new T.Mesh(new T.PlaneGeometry(2.4,1),new T.MeshBasicMaterial({map,blending:T.MultiplyBlending,premultipliedAlpha:true,transparent:true,depthWrite:false,toneMapped:false}));
    contact.rotation.x=-Math.PI/2;contact.position.y=.004;
    rack.add(contact);root.add(rack);
  } catch(e) { console.warn('Conditioning props unavailable',e); }
}

// Only called on fixed architecture, before adding moving apparatus or people.
// Split by cell to retain frustum culling. Reuse the original material and UVs.
export function batchFixtures(root, merge) {
  const bins=new Map();
  for (const o of root.children) {
    if(!o.isMesh || o.isInstancedMesh || o.isReflector || o.material.transparent ||
       o.material.side!==T.FrontSide || !o.geometry.attributes.uv) continue;
    const key=[o.material.uuid,o.castShadow,o.receiveShadow,!!o.geometry.index,
      Math.floor(o.position.x/12),Math.floor(o.position.z/10)].join('/');
    if(!bins.has(key)) bins.set(key,[]);
    bins.get(key).push(o);
  }
  for(const list of bins.values()) {
    if(list.length<3) continue;
    const first=list[0];
    const shapes=list.map(o=>{
      o.updateMatrix();
      return o.geometry.clone().applyMatrix4(o.matrix);
    });
    const geometry=merge(shapes,false);
    if(!geometry) continue;
    const group=new T.Mesh(geometry,first.material);
    group.castShadow=first.castShadow;
    group.receiveShadow=first.receiveShadow;
    root.remove(...list);
    root.add(group);
  }
}
