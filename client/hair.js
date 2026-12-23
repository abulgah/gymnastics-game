import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = THREE.Vector3, tau = 2*Math.PI;
// Sweep tapered locks as a batch. The thin locks follow the shape of the main
// bundle, so the silhouette stays irregular without transparent sorting.
function locks(braided) {
  const pieces = [];
  function lock(path, radius, tint, sides = 6) {
    const n = braided ? 56 : 28;
    const curve = new THREE.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>path(i/n)));
    const geo = new THREE.TubeGeometry(curve,n,1,sides,false);
    const p = geo.attributes.position, c = [], v = new V();
    for(let i=0;i<=n;i++) {
      const center = curve.getPointAt(i/n);
      for(let j=0;j<=sides;j++) {
        const k=i*(sides+1);
        v.fromBufferAttribute(p,k+j).sub(center).multiplyScalar(radius(i/n)).add(center);
        p.setXYZ(k+j,...v);
        c.push(tint,tint,tint);
      }
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    geo.computeVertexNormals(); pieces.push(geo);
  }
  function spine(t) {
    return new V(.009*Math.sin(6*t)*t, .028*Math.sin(Math.min(1,t*3.6)*Math.PI)-.216*t*t,
      -.105*(1-Math.exp(-5*t))-.019*t+.009*Math.sin(8*t));
  }
  if (braided) {
    for(let i=0;i<3;i++) {
      const path=t=>{
        const s=t*t, phase=s*4.6*tau+i*tau/3;
        const reach=.015*(1-.62*s)*(1-THREE.MathUtils.smoothstep(s,.83,.9));
        return spine(t).add(new V(reach*Math.sin(phase),0,reach*.57*Math.sin(2*phase)));
      };
      lock(path,t=>.015*(1-.68*t**3),.83+i*.16,10);
    }
  } else {
    lock(spine,t=>.022*(1-t**3)+.001,.68,12);
    for(let i=0;i<36;i++) {
      const a=i*2.39996, length=.83+.17*(.5+.5*Math.cos(i*7.7)), fine=i>23;
      lock(t=>{
        const q=t*length, phase=a+q*.83+.27*Math.sin(q*7+i);
        const spread=(.012+.014*Math.sin(Math.PI*q)+.005*q)*(fine?1.33:1);
        const y=spread*Math.sin(phase);
        return spine(q).add(new V(spread*Math.cos(phase),y*(1-q),y*q));
      }, t=>(fine ? .00115 : .009)*(1-.99*t**2.5),.58+.94*(.5+.5*Math.sin(a*3.7)),fine?3:6);
    }
  }
  return mergeGeometries(pieces);
}

// Pleated ribbon loops, folded at the knot, and two notched tails.
function ribbonShape() {
  const coords=[], indices=[];
  for(const side of [-1,1]) for(const tail of [false,true]) {
    const start=coords.length/3;
    for(let i=0;i<=28;i++) for(let j=0;j<=8;j++) {
      const t=i/28,v=j/4-1, arc=Math.sin(Math.PI*t);
      const x=tail ? .004+.030*t+.013*v : .004+.053*arc+.003*v*arc;
      const y=tail ? .034-.054*t+.011*v+.009*(1-Math.abs(v))*t**8
        : .032+.012*arc+(.004+.013*arc)*v+.003*Math.sin(v*5+t*4);
      const z=tail ? .012-.013*t+.004*Math.cos(t*8+v) : .013+.016*Math.sin(t*tau)+.004*Math.cos(v*5);
      coords.push(x*side,y,z);
      const k=start+i*9+j;
      if(i && j) indices.push(k-10,k-9,k,k-10,k,k-1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  g.setIndex(indices); g.computeVertexNormals(); return g;
}

let ribbons, plait, loose;
export function accessories(head,at) {
  const anchor=new THREE.Group();
  anchor.position.set(at.crown[0],at.crown[2]+.01,-at.crown[1]-.014);
  head.attach(anchor);
  const hair=new THREE.MeshStandardMaterial({roughness:.48,vertexColors:true});
  const ribbon=new THREE.MeshPhysicalMaterial({roughness:.46,sheen:.45,side:THREE.DoubleSide});
  const bow=new THREE.Mesh(ribbons ??= ribbonShape(),ribbon);
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.012,14,10),ribbon);
  knot.position.set(0,.032,.014); knot.scale.set(.8,1.2,.92); bow.add(knot);
  const tail=new THREE.Group(),braid=new THREE.Mesh(plait ??= locks(true),hair),pony=new THREE.Mesh(loose ??= locks(false),hair);
  const tie=new THREE.Mesh(new THREE.TorusGeometry(.011,.003,8,20),ribbon);
  tie.rotation.x=Math.PI/2; tie.position.set(-.004,-.173,-.111); braid.add(tie);
  anchor.add(bow,tail); tail.add(braid,pony);
  const prev=new V(),velocity=new V(),pos=new V(),delta=new V(),q=new THREE.Quaternion();
  const tilt=new V(),rate=new V();
  let ready=false;
  const wear=p=>{
    hair.color.set(p.hair); ribbon.color.set(p.tie); ribbon.sheenColor.copy(ribbon.color);
    bow.visible=p.accessory==='Bow';
    braid.visible=p.hairdo==='Braid'; pony.visible=p.hairdo==='Ponytail';
    tail.visible=braid.visible||pony.visible;
  };
  wear.step=dt=>{
    if(!tail.visible) { ready=false; return; }
    anchor.getWorldPosition(pos);
    anchor.getWorldQuaternion(q).invert();
    if(!ready || dt>.1 || !(dt>.0001) || pos.distanceToSquared(prev)>.64) {
      prev.copy(pos); velocity.setScalar(0); rate.setScalar(0); tilt.setScalar(0);
      tail.rotation.set(0,0,0); ready=true; return;
    }
    delta.subVectors(pos,prev).divideScalar(dt); prev.copy(pos);
    pos.copy(delta).sub(velocity).divideScalar(dt).clampLength(0,38);
    velocity.copy(delta);
    pos.y+=9.81; pos.applyQuaternion(q);
    const drag=braid.visible ? .65 : 1;
    const pitch=THREE.MathUtils.clamp(pos.z*.015*drag,-.25,.48);
    const roll=THREE.MathUtils.clamp(-pos.x*.012*drag,-.45,.45);
    for(let time=dt;time>0;time-=1/120) {
      const h=Math.min(time,1/120);
      rate.x+=((pitch-tilt.x)*148-rate.x*14)*h;
      rate.z+=((roll-tilt.z)*148-rate.z*14)*h;
      tilt.addScaledVector(rate,h);
    }
    tail.rotation.set(tilt.x,0,tilt.z);
  };
  return wear;
}
// Wrist wraps stay on the forearms. The duffel appears only in the kit preview.
export function kit(girl) {
  const duffel = new THREE.Group(), fabric = new THREE.MeshStandardMaterial({roughness:.7});
  const trim = new THREE.MeshStandardMaterial({roughness:.5});
  const cuffs = [];
  for (const s of 'LR') {
    const fore = girl.b['fore'+s], wrist = girl.b['hand'+s].getWorldPosition(new THREE.Vector3());
    const axis = fore.getWorldPosition(new THREE.Vector3()).sub(wrist).normalize();
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.026,.022,.043,18),trim);
    cuff.position.copy(wrist).addScaledVector(axis,.027);
    cuff.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis);
    fore.attach(cuff); cuffs.push(cuff);
  }
  girl.root.add(duffel);
  const bag = new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.32,24),fabric);
  bag.rotation.z = Math.PI/2; duffel.add(bag);
  for (const sign of [-1,1]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(.105,.009,8,32),trim);
    band.rotation.y = Math.PI/2; band.position.x = sign*.095; duffel.add(band);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.095,.008,8,20,Math.PI),trim);
    handle.position.set(0,.082,sign*.057); duffel.add(handle);
  }
  duffel.visible = false;
  girl.duffel = duffel;
  return p => {
    for (const cuff of cuffs) cuff.visible = p.wrist === 'Wraps';
    fabric.color.set(p.bag ?? '#16255e'); trim.color.set(p.tie);
  };
}
