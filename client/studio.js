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

// Oak battens standing off a dark felt backing: 88 mm wide, 32 mm apart, their front edges eased. The grain keeps its real size, and no two are cut from the same place.
function battens(root, mat, list, place) {
  const pos=[], nor=[], uv=[], col=[], ix=[], half=.044, deep=.045, ease=.004, low=2.065, high=4.915, rows=9;
  const line=[[-half,.003],[-half,deep-ease],[-half+ease,deep],[half-ease,deep],[half,deep-ease],[half,.003]];
  let seed=17; const r=()=>(seed=(seed*48271)%2147483647)/2147483647;
  for(const at of list) {
    const u0=r(), v0=r(), way=r()<.5?-1:1, tone=.84+r()*.26, warm=(r()-.5)*.09; let run=0;
    for(let f=0;f<line.length-1;f++) {
      const a=line[f], b=line[f+1], dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy), n=pos.length/3;
      for(let k=0;k<=rows;k++) for(const [p,s] of [[a,run],[b,run+len]]) {
        const y=low+(high-low)*k/rows; pos.push(...place(at+p[0],y,p[1])); nor.push(...place(-dy/len,0,dx/len,true));
        uv.push(u0+s/1.3,(way*y)/1.3+v0); col.push(tone*(1+warm),tone,tone*(1-warm));
      }
      for(let k=0;k<rows;k++) { const q=n+k*2; ix.push(q,q+1,q+3,q,q+3,q+2); }
      run+=len;
    }
  }
  const g=new T.BufferGeometry();
  for(const [name,data,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]]) g.setAttribute(name,new T.Float32BufferAttribute(data,size));
  g.setIndex(ix); const m=new T.Mesh(g,mat); m.userData.fine=true; m.castShadow=m.receiveShadow=true; root.add(m);
}

export async function studio(root, canvas) {
  const {panel,finish} = millwork(root);
  const graphite = surface('#172534',.46,.35), navy = surface('#274566');
  const brass = surface('#d7994b',.32,.58);
  const strip = new T.MeshBasicMaterial({color:new T.Color('#ffdb95').multiplyScalar(2.4)});
  // Acoustic battens, recessed coves and a continuous padded dado.
  panel(navy,-6,3.49,-18.466,50,3.02,.06);
  for (const y of [2,4.98]) {
    panel(graphite,-6,y,-18.38,50,.12,.21);
    panel(strip,-6,y+.016,-18.267,50,.025,.01);
  }
  const loader=new T.TextureLoader(), grain=k=>{const t=loader.load('assets/slat_'+k+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=16;return t;};
  const oak=new T.MeshStandardMaterial({map:grain('diff'),normalMap:grain('nor'),normalScale:new T.Vector2(.6,.6),roughness:.52,vertexColors:true}), felt=surface('#14161a',.97);
  oak.map.colorSpace=T.SRGBColorSpace;
  const north=[], east=[];
  for(const [a,b] of [[-30.9,-14.3],[-5.2,-3.1],[9.4,18.85]]) {
    panel(felt,(a+b)/2,3.49,-18.43,b-a,2.9,.03);
    for(let x=a+.06;x<b-.05;x+=.12) north.push(x);
  }
  battens(root,oak,north,(a,y,d,turn)=>turn?[a,0,d]:[a,y,-18.415+d]);
  for (let i=0;i<8;i++) {
    const x=-27+i*6;
    panel(graphite,x,5.32,-18.33,3.68,.075,.32);
    for (const dx of [-1.74,1.74]) panel(graphite,x+dx,6,-18.39,.08,1.36,.18);
  }
  for (const z of [-15,-8,-1,6]) panel(graphite,-6,7.13,z,50,.075,.075);
  // Conditioning bay uses the existing wall-bar collision footprint.
  panel(navy,-30.93,1.86,3,.1,3.72,5.5);
  panel(brass,-30.82,2.79,3,.12,.032,5.5);
  // East wall behind the end of the main tumbling diagonal.
  panel(graphite,18.97,1,-5,.05,2,27);
  panel(navy,18.96,3.5,-5,.06,3,27);
  for(const y of [2,5]){
    panel(graphite,18.9,y,-5,.18,.12,27);
    panel(strip,18.8,y,-5,.02,.023,27);
  }
  for(const [a,b] of [[-18.4,-15],[-5.5,8.45]]) {
    panel(felt,18.915,3.5,(a+b)/2,.03,2.9,b-a);
    for(let z=a+.06;z<b-.05;z+=.12) east.push(z);
  }
  battens(root,oak,east,(a,y,d,turn)=>turn?[-d,0,a]:[18.9-d,y,a]);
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
      m.name=o.name; m.userData.fine=!/^(duct|cardboard)/.test(o.name); if(o.name==='duct') Object.assign(m.material,{roughnessMap:null,roughness:.62,metalness:.7,envMapIntensity:.75}); // dull zinc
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
    if(!o.isMesh || o.userData.fine || o.isInstancedMesh || o.isReflector || o.material.transparent ||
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
