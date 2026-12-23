// The gymnast: loads her, dresses her, and puts her in a pose. A pose is a short list of joint angles in degrees, so any two can be blended.
import * as THREE from 'three'; import { lit } from './light.js'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { clone } from 'three/addons/utils/SkeletonUtils.js';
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
    const [g, at] = await Promise.all([new GLTFLoader().loadAsync('models/gymnast.glb'), fetch('models/gymnast.json').then((r) => r.json())]), clips = await fetch('models/moves.json').then((r) => r.json()); for (const c of Object.values(clips.clips)) { const b = Uint8Array.from(atob(c.q), (x) => x.charCodeAt(0)); c.data = Float32Array.from(new Int16Array(b.buffer), (v) => v / 32767); } const raw = clone(g.scene), girl = new Gymnast(g.scene, at, look); girl.clips = clips; girl.another = (l) => { const x = new Gymnast(clone(raw), at, l); x.clips = clips; return x; }; return girl;
  }
  constructor(scene, at, look) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.add(scene); scene.updateMatrixWorld(true); this.scene = scene; this.b = {}; this.rest = {}; this.dir = {}; this.d = {};
    scene.traverse((o) => { if (o.isBone) this.b[o.name] = o; if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.material = dress(o.material.name || o.name, at, look); } });
    for (const n in this.b) { this.rest[n] = this.b[n].getWorldQuaternion(Q()); this.d[n] = Q(); }
    const p = (n) => this.b[n].getWorldPosition(V()); this.hipsY = p('hips').y; this.from = p('hips');
    for (const s of 'LR') for (const [a, b] of [['arm', 'fore'], ['fore', 'hand'], ['hand', 'fingers'], ['leg', 'shin'], ['shin', 'foot'], ['foot', 'toes']]) this.dir[a + s] = p(b + s).sub(p(a + s)).normalize();
    this.toDown = {}; for (const n in this.dir) this.toDown[n] = Q().setFromUnitVectors(this.dir[n], /foot/.test(n) ? V(0, -0.35, 0.94).normalize() : down);
    this.now = { ...POSES.stand }; this.set(this.now);
  }
  // A different leotard: only the suit's three colours change.
  wear(l) { this.scene.traverse((o) => { if (o.isMesh && o.material.name === 'suit') { const u = o.material.userData.u; u.uA.value.set(l.main ?? LOOK.main); u.uB.value.set(l.trim ?? LOOK.trim); u.uC.value.set(l.legs ?? LOOK.legs); } }); }
  // Turns a joint: `delta` is how far the bone has turned from how she was modelled, seen from her own front.
  put(n, delta, parent) { this.d[n].copy(delta); this.b[n].quaternion.copy(this.rest[parent]).premultiply(this.d[parent]).invert().multiply(delta).multiply(this.rest[n]); }
  set(p) {
    this.now = p; const t = (a, b) => Q().setFromAxisAngle(a, b * D), f = {}; f.spine = t(X, p.curl * 0.42).multiply(t(Z, p.side * 0.5)); f.chest = t(X, p.curl * 0.85).multiply(t(Z, p.side)); if (p.turnTop) { f.spine.premultiply(t(Y, p.turnTop * 0.4)); f.chest.premultiply(t(Y, p.turnTop)); } f.neck = f.chest.clone().multiply(t(X, p.head * 0.5)); f.head = f.chest.clone().multiply(t(X, p.head));
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1; f['up' + s] = Math.min(1, Math.max(0, (p['arm' + s] - 60) / 120)); f['arm' + s] = f.chest.clone().multiply(t(X, -p['arm' + s])).multiply(t(Z, o * p['armOut' + s])); f['fore' + s] = f['arm' + s].clone().multiply(t(X, -p['elb' + s]));
      f['leg' + s] = t(X, -p['hip' + s]).multiply(t(Z, o * p['out' + s])); f['shin' + s] = f['leg' + s].clone().multiply(t(X, p['knee' + s])); f['foot' + s] = f['shin' + s].clone().multiply(t(X, p['ank' + s])); f['toe' + s] = Math.max(0, p['ank' + s]) * 0.35;
    } this.frames(f, p.grip);
  }
  // Every joint from a set of frames. A frame's own down points along the limb and its X is the hinge.
  frames(f, grip) {
    for (const [n, up] of [['spine', 'hips'], ['chest', 'spine'], ['neck', 'chest'], ['head', 'neck']]) this.put(n, f[n], up);
    for (const s of 'LR') {
      const o = s === 'L' ? 1 : -1, T = this.toDown; this.put('shoulder' + s, f.chest.clone().multiply(Q().setFromAxisAngle(Z, o * f['up' + s] * 24 * D)), 'chest'); this.put('arm' + s, f['arm' + s].clone().multiply(T['arm' + s]), 'shoulder' + s); this.put('fore' + s, f['fore' + s].clone().multiply(T['fore' + s]), 'arm' + s);
      const hand = f['fore' + s].clone().multiply(Q().setFromAxisAngle(Y, o * HAND * D)); this.put('hand' + s, hand.clone().multiply(T['hand' + s]), 'fore' + s); this.put('fingers' + s, hand.clone().multiply(Q().setFromAxisAngle(Z, -o * grip * D)).multiply(T['hand' + s]), 'hand' + s); this.put('thumb' + s, hand.multiply(T['hand' + s]), 'hand' + s);
      this.put('leg' + s, f['leg' + s].clone().multiply(T['leg' + s]), 'hips'); this.put('shin' + s, f['shin' + s].clone().multiply(T['shin' + s]), 'leg' + s); this.put('foot' + s, f['foot' + s], 'shin' + s); this.put('toes' + s, f['foot' + s].clone().multiply(Q().setFromAxisAngle(X, f['toe' + s] * D)), 'foot' + s);
    }
  }
  // A recorded move, `t` seconds in. Sets the joints; returns how her hips are turned (from where the move began) and how high they are.
  clip(name, t) {
    const c = this.clips.clips[name], u = Math.min(c.n - 1.001, Math.max(0, t * this.clips.rate)), i = Math.floor(u), k = u - i, B = this.clips.bones, at = (b) => { const a = c.data, w = B.length + 1, p = (i * w + b) * 4, q = p + w * 4; return new THREE.Quaternion(a[p], a[p + 1], a[p + 2], a[p + 3]).slerp(qa.set(a[q], a[q + 1], a[q + 2], a[q + 3]), k); }, f = {}; B.forEach((n, b) => (f[n] = at(b + 1)));
    for (const s of 'LR') { const a = va.set(0, -1, 0).applyQuaternion(qb.copy(f.chest).invert().multiply(f['arm' + s])); f['up' + s] = Math.min(1, Math.max(0, (a.y + 0.5) / 1.4)); f['toe' + s] = 8; } this.frames(f, 6); return { body: at(0).normalize(), y: c.y[i] + (c.y[i + 1] - c.y[i]) * k };
  }
  // Remember exactly how she is now, and ease from it into whatever comes next. This is what keeps one movement running into another.
  names() { return (this.list ??= Object.keys(this.b).filter((n) => n !== 'hips')); }
  freeze(a = new Float32Array(this.names().length * 4 + 11)) { let n = 0; for (const q of [this.root.quaternion, this.body.quaternion, ...this.names().map((k) => this.b[k].quaternion)]) { a[n++] = q.x; a[n++] = q.y; a[n++] = q.z; a[n++] = q.w; } a[n++] = this.root.position.x; a[n++] = this.root.position.y; a[n] = this.root.position.z; return a; }
  thaw(a, k = 1, joints = false) { let n = 0; for (const q of [this.root.quaternion, this.body.quaternion, ...this.names().map((m) => this.b[m].quaternion)]) { const skip = joints && n < 8; qa.set(a[n], a[n + 1], a[n + 2], a[n + 3]); n += 4; if (!skip) k === 1 ? q.copy(qa) : q.slerp(qa, k); } if (!joints) this.root.position.lerp(va.set(a[n], a[n + 1], a[n + 2]), k); this.root.updateMatrixWorld(true); }
  // Hips at (x, y, z), facing `turn`, tipped forward by `angle` and twisted by `twist` (radians).
  place(x, y, z, turn, angle = 0, twist = 0) { this.root.position.set(x, y, z); this.root.rotation.set(0, turn, 0); this.body.quaternion.setFromAxisAngle(X, angle).multiply(qb.setFromAxisAngle(Y, twist)); this.scene.position.copy(this.from).negate(); this.root.updateMatrixWorld(true); }
  at(n, to = V()) { return this.b[n].getWorldPosition(to); }
  // The lowest point of the feet (soles, not ankle bones).
  sole() { let y = 9; for (const s of 'LR') y = Math.min(y, this.at('toes' + s, va).y - 0.012, this.at('foot' + s, vb).y - 0.058); return y; }
}
// Materials. Patterns are drawn from where a point sits on her when she's standing (rest), so a leotard is just a few colours.
export const LOOK = { skin: '#c98f6d', hair: '#2a170d', eye: '#5a3a1e', main: '#16255e', trim: '#d8dcf0', legs: '#10131f', tie: '#c22a5e' };
const NOISE = `float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
function dress(kind, at, look) {
  const c = { ...LOOK, ...look }, col = (h) => new THREE.Color(h), g3 = (a) => V(a[0], a[2], -a[1]);
  const m = new THREE.MeshPhysicalMaterial({ side: kind === 'suit' || kind === 'hair' ? THREE.DoubleSide : THREE.FrontSide }); m.name = kind; const u = m.userData.u = { uEye: { value: g3(at.eyeL) }, uMouth: { value: g3(at.mouth) }, uNeck: { value: g3(at.neck) }, uCrown: { value: g3(at.crown) }, uA: { value: col(c.main) }, uB: { value: col(c.trim) }, uC: { value: col(c.legs) } };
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
      float sweep=r.y-.98-.22*(r.x+.05)-.05*sin(r.x*17.); float band=smoothstep(.0125,.0105,abs(sweep))+smoothstep(.0045,.0033,abs(sweep-.026)); vec3 lo=mix(uA,uA*vec3(.35,.45,.75),smoothstep(.02,-.22,sweep)); lo=mix(lo,uB,clamp(band,0.,1.)); lo=mix(lo,uB,sleeve*.0);
      float gem=step(.93,h1(floor(r*vec3(190.,190.,190.))))*smoothstep(.09,.0,sweep-.02)*step(.0,sweep-.03); lo=mix(lo,vec3(1.),gem*.8); rough=mix(rough,.12,gem);
      float edge=smoothstep(.006,.0045,neckline-r.y)*step(abs(r.x),.085)+smoothstep(.004,.003,abs(r.y-hipLine-.004)); lo=mix(lo,uB*.85,clamp(edge,0.,1.)); col=mix(lo,uC,leg); rough=mix(rough,.62,leg); col*=.93+.09*n3(r*420.);`; }
  else if (kind === 'hair' || kind === 'bun') { m.color = col(c.hair); m.roughness = 0.44;
    body = kind === 'hair' ? `vec3 k=r-uCrown; float a=atan(k.x,k.y*.6-k.z*.8); float s=n3(vec3(a*70.,length(k)*9.,2.))*.6+n3(vec3(a*190.,length(k)*16.,7.))*.4; float back=(-r.z+uEye.z)/.2; float line=(r.y-uEye.y)-(.049-.158*clamp(back*1.15-.12,0.,1.))+.010*abs(r.x)/.07; if(line<-.004+.011*(s-.5)+.004*n3(r*300.)) discard; col*=.45+1.2*s; rough=.36+.3*s; col=mix(col*.75,col,smoothstep(-.004,.02,line));`
      : `vec3 k=(r-uCrown)*60.; float s=n3(vec3(atan(k.x,k.y)*2.+length(k)*3.,k.z*4.+k.y*3.,1.))*.5+n3(k*vec3(6.,9.,6.))*.5; col*=.5+1.05*s;`; }
  else if (kind === 'tie') { m.color = col(c.tie); m.roughness = 0.75; m.sheen = 1; m.sheenColor = col('#ff9cc0'); }
  else { m.roughness = 0.08; m.clearcoat = 1; m.map = iris(c.eye); }
  m.onBeforeCompile = (s) => { lit(s); Object.assign(s.uniforms, u); s.vertexShader = 'varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=position;');
    s.fragmentShader = 'varying vec3 vRest; uniform vec3 uEye,uMouth,uNeck,uCrown,uA,uB,uC;\n' + NOISE + '\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n{ vec3 r=vRest; vec3 col=diffuseColor.rgb; float rough=roughnessFactor; ${body} diffuseColor.rgb=col; roughnessFactor=rough; }`); };
  m.customProgramCacheKey = () => 'gym-' + kind; return m;
}
function iris(colour) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#ece7e2'; g.fillRect(0, 0, 256, 256); const r = g.createRadialGradient(128, 128, 8, 128, 128, 62); r.addColorStop(0, colour); r.addColorStop(0.75, colour); r.addColorStop(1, '#17100b'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 60, 0, 7); g.fill();
  g.globalAlpha = 0.35; for (let i = 0; i < 90; i++) { const a = i * 2.399; g.strokeStyle = i % 2 ? '#d9a060' : '#1c1008'; g.beginPath(); g.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26); g.lineTo(128 + Math.cos(a) * 54, 128 + Math.sin(a) * 54); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#050404'; g.beginPath(); g.arc(128, 128, 25, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t;
}
