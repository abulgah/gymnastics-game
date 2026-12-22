import { colors, options } from '../shared/style.js';
import { accessories, kit } from './hair.js';
// The gymnast: loads her, dresses her, and puts her in a pose. A pose is a short list of joint angles in degrees, so any two can be blended.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const D = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
// curl: rounding the back. hip, knee, elbow: bend. ankle: 60 is pointed toes. arm: 0 by her sides, 90 in front, 180 by her ears. *Out: sideways.
export const ZERO = { curl: 0, side: 0, head: 0, hipL: 0, hipR: 0, outL: 3, outR: 3, kneeL: 2, kneeR: 2, ankL: 0, ankR: 0, armL: 0, armR: 0, armOutL: 8, armOutR: 8, elbL: 8, elbR: 8, grip: 12 };
export const pose = (o) => { const p = { ...ZERO }; for (const k in o) if (k in p) p[k] = o[k]; else for (const s of 'LR') p[k + s] = o[k]; return p; };
export const mix = (a, b, k) => { const o = {}; for (const n in ZERO) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
export const POSES = {
  stand: pose({}), salute: pose({ curl: -10, arm: 168, armOut: 16, elb: 4, head: -10, out: 1, grip: 4 }), ready: pose({ curl: 2, arm: 172, armOut: 6, elb: 2, out: 1 }),
  straight: pose({ curl: -3, arm: 170, armOut: 8, elb: 4, ank: 60, knee: 0, out: 0 }), tight: pose({ curl: 5, arm: 62, armOut: 10, elb: 105, ank: 60, knee: 0, out: 0, hip: 3 }),
  open: pose({ curl: 6, hip: 14, arm: 120, armOut: 32, elb: 6, ank: 42, knee: 3, out: 1 }), tuck: pose({ curl: 62, hip: 128, knee: 138, arm: 78, armOut: 9, elb: 48, ank: 52, head: 22, out: 5, grip: 50 }),
  pike: pose({ curl: 58, hip: 118, knee: 2, arm: 104, armOut: 7, elb: 10, ank: 60, head: 16, out: 0, grip: 40 }), hands: pose({ curl: -8, hip: -6, arm: 178, armOut: 9, elb: 3, ank: 60, knee: 0, head: -26, out: 0, grip: -8 }),
  reach: pose({ curl: -10, hip: -16, arm: 165, armOut: 9, elb: 4, ank: 55, knee: 4, head: -20, grip: 0 }), punch: pose({ curl: 4, hip: 22, knee: 34, arm: 130, armOut: 14, elb: 14, ank: 5 }),
  absorb: pose({ curl: 26, hip: 84, knee: 88, ank: -26, arm: 82, armOut: 22, elb: 10, head: -8, out: 8 }), sit: pose({ curl: 26, hip: 82, knee: 34, ank: 35, arm: -38, armOut: 26, elb: 10, head: -4, out: 9 }), proud: pose({ curl: -7, arm: 160, armOut: 34, elb: 3, head: -12, out: 2, grip: 2 }),
};
const HAND = -55, down = V(0, -1), qa = Q(), qb = Q(), va = V(), vb = V();
export class Gymnast {
  static async load(look = {}) {
    const [g, at] = await Promise.all([new GLTFLoader().loadAsync('models/gymnast.glb'), fetch('models/gymnast.json').then((r) => r.json())]); return new Gymnast(g.scene, at, look);
  }
  constructor(scene, at, look) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.add(scene); scene.updateMatrixWorld(true); this.scene = scene; this.b = {}; this.rest = {}; this.dir = {}; this.d = {};
    scene.traverse((o) => { if (o.isBone) this.b[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.material = dress(o.material.name || o.name, at, look); } });
    for (const n in this.b) { this.rest[n] = this.b[n].getWorldQuaternion(Q()); this.d[n] = Q(); }
    const p = (n) => this.b[n].getWorldPosition(V()); this.hipsY = p('hips').y; this.from = p('hips');
    for (const s of 'LR') for (const [a, b] of [['arm', 'fore'], ['fore', 'hand'], ['hand', 'fingers'], ['leg', 'shin'], ['shin', 'foot'], ['foot', 'toes']]) this.dir[a + s] = p(b + s).sub(p(a + s)).normalize();
    this.toDown = {}; for (const n in this.dir) this.toDown[n] = Q().setFromUnitVectors(this.dir[n], /foot/.test(n) ? V(0, -0.35, 0.94).normalize() : down);
    this.kit = kit(this); this.kit(LOOK);
    this.accessories = accessories(this.b.head, at);
    this.accessories({ ...LOOK, ...look });
    this.now = { ...POSES.stand }; this.set(this.now);
  }
  wear(l) {
    const p = { ...LOOK, ...l };
    this.kit(p); this.accessories(p);
    this.duffel.visible = !!p.showBag;
    this.finishPose = p.finish === 'Victory' ? pose({ arm: 142, armOut: 52, head: -9 })
      : p.finish === 'Flourish' ? pose({ armL: 169, armR: 6, armOutL: 18, armOutR: 85, side: -6, head: -7 }) : POSES.proud;
    this.scene.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material, u = m.userData.u;
      if (!u) return;
      if (m.name === 'suit') {
        u.uJacket.value = p.jacket ? 1 : 0;
        u.uA.value.set(p.jacket ? p.warmup : p.main); u.uB.value.set(p.trim); u.uC.value.set(p.legs);
        u.uStyle.value.set(...['pattern','crystals','emblem'].map(k => Math.max(0, options[k].indexOf(p[k]))));
      } else if (m.name === 'skin') {
        m.color.set(p.skin); u.uB.value.set(p.hair);
        u.uFace.value = p.face === 'Soft' ? .09 : p.face === 'Defined' ? -.08 : 0;
      } else if (m.name === 'hair' || m.name === 'bun') {
        m.color.set(p.hair);
        if (m.name === 'bun') o.visible = !p.hairdo || p.hairdo === 'Bun';
      } else if (m.name === 'tie') m.color.set(p.tie);
      else if (m.map && this.eyeColor !== p.eye) { m.map.dispose(); m.map = iris(p.eye); }
    });
    this.eyeColor = p.eye;
  }
  // Turns a joint: `delta` is how far the bone has turned from how she was modelled, seen from her own front.
  put(n, delta, parent) { this.d[n].copy(delta); this.b[n].quaternion.copy(this.rest[parent]).premultiply(this.d[parent]).invert().multiply(delta).multiply(this.rest[n]); }
  set(p) {
    this.now = p; const t = (a, b) => qa.setFromAxisAngle(a, b * D);
    const spine = Q().setFromAxisAngle(X, p.curl * 0.42 * D).multiply(Q().setFromAxisAngle(Z, p.side * 0.5 * D)), chest = Q().setFromAxisAngle(X, p.curl * 0.85 * D).multiply(Q().setFromAxisAngle(Z, p.side * D));
    this.put('spine', spine, 'hips'); this.put('chest', chest, 'spine'); const neck = chest.clone().multiply(t(X, p.head * 0.5)); this.put('neck', neck, 'chest'); this.put('head', chest.clone().multiply(t(X, p.head)), 'neck');
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1, up = Math.min(1, Math.max(0, (p['arm' + s] - 60) / 120)); this.put('shoulder' + s, chest.clone().multiply(t(Z, o * up * 24)), 'chest');
      const arm = chest.clone().multiply(Q().setFromAxisAngle(X, -p['arm' + s] * D)).multiply(Q().setFromAxisAngle(Z, o * p['armOut' + s] * D)); this.put('arm' + s, arm.clone().multiply(this.toDown['arm' + s]), 'shoulder' + s);
      const fore = arm.multiply(Q().setFromAxisAngle(X, -p['elb' + s] * D)); this.put('fore' + s, fore.clone().multiply(this.toDown['fore' + s]), 'arm' + s); fore.multiply(Q().setFromAxisAngle(Y, o * HAND * D)); this.put('hand' + s, fore.clone().multiply(this.toDown['hand' + s]), 'fore' + s);
      const curl = fore.clone().multiply(Q().setFromAxisAngle(Z, -o * p.grip * D)).multiply(this.toDown['hand' + s]); this.put('fingers' + s, curl, 'hand' + s); this.put('thumb' + s, fore.multiply(this.toDown['hand' + s]), 'hand' + s);
      const leg = Q().setFromAxisAngle(X, -p['hip' + s] * D).multiply(Q().setFromAxisAngle(Z, o * p['out' + s] * D)); this.put('leg' + s, leg.clone().multiply(this.toDown['leg' + s]), 'hips'); const shin = leg.multiply(Q().setFromAxisAngle(X, p['knee' + s] * D)); this.put('shin' + s, shin.clone().multiply(this.toDown['shin' + s]), 'leg' + s);
      const foot = shin.multiply(Q().setFromAxisAngle(X, p['ank' + s] * D)); this.put('foot' + s, foot, 'shin' + s); this.put('toes' + s, foot.clone().multiply(t(X, Math.max(0, p['ank' + s]) * 0.35)), 'foot' + s);
    }
  }
  // Hips at (x, y, z), facing `turn`, tipped forward by `angle` and twisted by `twist` (radians).
  place(x, y, z, turn, angle = 0, twist = 0) { this.root.position.set(x, y, z); this.root.rotation.set(0, turn, 0); this.body.quaternion.setFromAxisAngle(X, angle).multiply(qb.setFromAxisAngle(Y, twist)); this.scene.position.copy(this.from).negate(); this.root.updateMatrixWorld(true); }
  at(n, to = V()) { return this.b[n].getWorldPosition(to); }
  // The lowest point of the feet (soles, not ankle bones).
  sole() { let y = 9; for (const s of 'LR') y = Math.min(y, this.at('toes' + s, va).y - 0.012, this.at('foot' + s, vb).y - 0.058); return y; }
}
// Materials. Patterns are drawn from where a point sits on her when she's standing (rest), so a leotard is just a few colours.
export const LOOK = colors;
const NOISE = `float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function dress(kind, at, look) {
  const c = { ...LOOK, ...look }, col = (h) => new THREE.Color(h), g3 = (a) => V(a[0], a[2], -a[1]);
  const m = new THREE.MeshPhysicalMaterial({ side: kind === 'suit' || kind === 'hair' ? THREE.DoubleSide : THREE.FrontSide }); m.name = kind; const u = m.userData.u = { uJacket: { value: 0 }, uStyle: { value: V() }, uFace: { value: 0 }, uEye: { value: g3(at.eyeL) }, uMouth: { value: g3(at.mouth) }, uNeck: { value: g3(at.neck) }, uCrown: { value: g3(at.crown) }, uA: { value: col(c.main) }, uB: { value: col(c.trim) }, uC: { value: col(c.legs) } };
  let body = '';
  if (kind === 'skin') { m.color = col(c.skin); m.roughness = 0.52; m.sheen = 0.35; m.sheenRoughness = 0.6; m.sheenColor = col('#ff9a78'); u.uB.value = col(c.hair);
    body = `vec3 e=vec3(abs(r.x)-uEye.x,r.y-uEye.y,r.z-uEye.z); float front=smoothstep(-.03,.0,e.z);
      float ba=e.x*28.; float by=.0215+.0035*(1.-ba*ba*.9)-.004*max(0.,ba); float hairs=.6+.4*n3(vec3(r.x*900.,r.y*260.,1.)); float brow=smoothstep(.0042,.0014,abs(e.y-by))*smoothstep(.021,.014,abs(e.x-.001))*front; col=mix(col,uB*.4,brow*hairs);
      float lid=smoothstep(.0045,.0,abs(length(e.xy*vec2(.62,1.25))-.0088))*step(-.0005,e.y)*front; col=mix(col,vec3(.05,.03,.025),lid*.55);
      vec3 q=r-uMouth; float lx=abs(q.x)/.0205; float lip=smoothstep(1.,.86,lx)*smoothstep(.0088*(1.-lx*lx*.75)+.0012,.0066*(1.-lx*lx*.75),abs(q.y+.0005))*smoothstep(-.02,.0,q.z); col=mix(col,vec3(.52,.17,.15),lip*.5); rough=mix(rough,.34,lip);
      float blush=exp(-dot((r-vec3(sign(r.x)*.036,uEye.y-.030,uEye.z+.004))*vec3(1.,1.2,1.),(r-vec3(sign(r.x)*.036,uEye.y-.030,uEye.z+.004)))/.00032); col=mix(col,col*vec3(1.12,.74,.68),blush*.55);
      col*=.94+.12*n3(r*140.); col=mix(col,col*vec3(1.05,.86,.8),.35*smoothstep(.45,.75,n3(r*26.)));`; }
  else if (kind === 'suit') { m.roughness = 0.42; m.sheen = 0.5; m.sheenRoughness = 0.4; m.sheenColor = col('#5c6cc0'); m.metalness = 0;
    body = `float neckline=uNeck.y-.006+.05*smoothstep(.0,.075,abs(r.x))*step(r.z,uNeck.z-.0)-.034*(1.-smoothstep(.0,.07,abs(r.x)))*smoothstep(-.02,.03,r.z-uNeck.z); if(r.y>neckline && abs(r.x)<.085) discard;
      float hipLine=.70+.055*smoothstep(.02,.13,abs(r.x)); float leg=smoothstep(.0015,-.0015,r.y-hipLine); float sleeve=smoothstep(.13,.36,abs(r.x))*step(.8,r.y+abs(r.x)*.4);
      float sweep=r.y-.98-.22*(r.x+.05)-.05*sin(r.x*17.); if(uStyle.x>.5 && uStyle.x<1.5) sweep=r.y-.96-.64*abs(r.x);
      if(uStyle.x>1.5 && uStyle.x<2.5) sweep=r.y-.96-.06*sin(25.*r.x);
      float band=smoothstep(.0125,.0105,abs(sweep))+smoothstep(.0045,.0033,abs(sweep-.026)); vec3 lo=mix(uA,uA*vec3(.35,.45,.75),smoothstep(.02,-.22,sweep)); lo=mix(lo,uB,clamp(band,0.,1.)); if(uStyle.x>1.5) lo=uStyle.x>2.5 ? uA : mix(uA,uB,smoothstep(-.17,.18,sweep));
      vec2 badge=(r.xy-vec2(.066,1.083))/.023;
      float a=atan(badge.x,badge.y);
      float emblem=uStyle.z<1.5 ? length(badge)-(.72+.26*cos(5.*a)) : abs(badge.x)+abs(badge.y)-1.;
      if(uStyle.z>.5 && r.z>uNeck.z) lo=mix(lo,uB,1.-smoothstep(-.05,.04,emblem));
      float gem=step(uStyle.y>1.5 ? .75 : .93,h1(floor(r*vec3(190.,190.,190.))))*smoothstep(.09,.0,sweep-.02)*step(.0,sweep-.03); if(uStyle.y==1.) gem=0.; lo=mix(lo,vec3(1.),gem*.8); rough=mix(rough,.12,gem);
      if(uJacket>.5) {
        float zip=(1.-smoothstep(.002,.004,abs(r.x)))*step(uNeck.z,r.z);
        float stripe=(1.-smoothstep(.006,.009,abs(r.y-1.03)))*step(abs(r.x),.16);
        lo=mix(uA,uB,max(zip,stripe)); rough=.68;
      }
      float edge=smoothstep(.006,.0045,neckline-r.y)*step(abs(r.x),.085)+smoothstep(.004,.003,abs(r.y-hipLine-.004)); lo=mix(lo,uB*.85,clamp(edge,0.,1.)); col=mix(lo,uC,leg); rough=mix(rough,.62,leg); col*=.93+.09*n3(r*420.);`; }
  else if (kind === 'hair' || kind === 'bun') { m.color = col(c.hair); m.roughness = 0.44;
    body = kind === 'hair' ? `vec3 k=r-uCrown; float a=atan(k.x,k.y*.6-k.z*.8); float s=n3(vec3(a*70.,length(k)*9.,2.))*.6+n3(vec3(a*190.,length(k)*16.,7.))*.4; float back=(-r.z+uEye.z)/.2; float line=(r.y-uEye.y)-(.049-.158*clamp(back*1.15-.12,0.,1.))+.010*abs(r.x)/.07; if(line<-.004+.011*(s-.5)+.004*n3(r*300.)) discard; col*=.45+1.2*s; rough=.36+.3*s; col=mix(col*.75,col,smoothstep(-.004,.02,line));`
      : `vec3 k=(r-uCrown)*60.; float s=n3(vec3(atan(k.x,k.y)*2.+length(k)*3.,k.z*4.+k.y*3.,1.))*.5+n3(k*vec3(6.,9.,6.))*.5; col*=.5+1.05*s;`; }
  else if (kind === 'tie') { m.color = col(c.tie); m.roughness = 0.75; m.sheen = 1; m.sheenColor = col('#ff9cc0'); }
  else { m.roughness = 0.08; m.clearcoat = 1; m.map = iris(c.eye); }
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = 'uniform float uFace; uniform vec3 uEye; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;' + (kind === 'skin' ? 'transformed.x*=1.+uFace*smoothstep(.0,.05,uEye.y-position.y)*(1.-smoothstep(.065,.12,uEye.y-position.y));' : ''));
    s.fragmentShader = 'varying vec3 vRest; uniform float uJacket; uniform vec3 uStyle,uEye,uMouth,uNeck,uCrown,uA,uB,uC;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 r=vRest; vec3 col=diffuseColor.rgb; float rough=roughnessFactor; ${body} diffuseColor.rgb=col; roughnessFactor=rough; }`); };
  m.customProgramCacheKey = () => 'gym-' + kind; return m;
}
function iris(colour) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#ece7e2'; g.fillRect(0, 0, 256, 256); const r = g.createRadialGradient(128, 128, 8, 128, 128, 62); r.addColorStop(0, colour); r.addColorStop(0.75, colour); r.addColorStop(1, '#17100b'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 60, 0, 7); g.fill();
  g.globalAlpha = 0.35; for (let i = 0; i < 90; i++) { const a = i * 2.399; g.strokeStyle = i % 2 ? '#d9a060' : '#1c1008'; g.beginPath(); g.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26); g.lineTo(128 + Math.cos(a) * 54, 128 + Math.sin(a) * 54); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#050404'; g.beginPath(); g.arc(128, 128, 25, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t;
}
