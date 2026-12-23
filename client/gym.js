// Aiken Gymnastics: a small-town club. Everything stands where the rules in shared/vault.js say it does (the board is x = 0).
import { mirror } from './post.js'; import * as THREE from 'three'; import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'; import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MAT, RUN, TABLE } from '/shared/vault.js'; import { furnish } from './rooms.js'; import { lit, volume } from './light.js';
const tl = new THREE.TextureLoader();
export function stuff(name, rep, o = {}) { const t = (k, srgb) => { const x = tl.load(`assets/${name}_${k}.jpg`); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...rep); x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace; return x; }, arm = t('arm'); return new THREE.MeshStandardMaterial({ map: o.plain ? null : t('diff', true), normalMap: t('nor'), roughnessMap: arm, aoMap: arm, ...o.mat }); }
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// Cloth hung from its top edge: it breathes in the moving air.
export function cloth(map, time, i = 0, o = {}) { const m = new THREE.MeshStandardMaterial({ ...(map ? { map } : {}), roughness: 0.95, side: THREE.DoubleSide, alphaTest: 0.5, ...o }); m.onBeforeCompile = (s) => { lit(s); s.uniforms.uWave = time; s.vertexShader = 'uniform float uWave;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `vec2 hv=vec2(0.); hv=uv; float hang=1.-hv.y, w0=uWave*1.3+${(i * 1.7).toFixed(2)}+position.x*2.6-position.y*1.9; vec3 objectNormal=normalize(vec3(-cos(w0)*.19*hang,cos(w0)*.12*hang,1.));`).replace('#include <begin_vertex>', 'vec3 transformed=position+vec3(0.,0.,(sin(w0)*.055+sin(w0*.43+1.)*.06)*hang);'); }; m.customProgramCacheKey = () => 'cloth' + i; return m; }
// Carpet up close: short loops that part this way and that where feet have brushed them, and a pale edge where the light skims the tips.
const PILE = `float ph(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.54);} float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}`;
// Where the floor is giving under her: x, z, and how deep (0 to 1).
export const dent = { value: new THREE.Vector3(0, 0, 0) };
export function carpet(shader) {
  shader.uniforms.uDent = dent;
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDent;\n' + PILE).replace('#include <opaque_fragment>', `{ vec3 w = worldAt(); if (abs(inverseTransformDirection(geometryNormal, viewMatrix).y) > .8) {
    float far1 = 1. - smoothstep(.0015, .006, fwidth(w.x) + fwidth(w.z)), far2 = 1. - smoothstep(.02, .09, fwidth(w.x) + fwidth(w.z));
    float loops = pn(w.xz * 420.) * .6 + pn(w.xz * 190. + 7.) * .4, tuft = pn(w.xz * 46.) * .55 + pn(w.xz * 17. + 3.) * .45, brush = pn(w.xz * vec2(1.1, 2.3) + pn(w.xz * .7) * 2.);
    outgoingLight *= 1. + (loops - .5) * .5 * far1 + (tuft - .5) * .22 * far2 + (brush - .5) * .17;
    float skim = pow(1. - abs(dot(normalize(vViewPosition), geometryNormal)), 3.); outgoingLight += diffuseColor.rgb * skim * .16;
    vec2 dd = w.xz - uDent.xy; float dg = exp(-dot(dd, dd) * 7.); outgoingLight *= 1. - uDent.z * dg * (.3 + dot(dd, vec2(1.5, 1.1))); } }
  #include <opaque_fragment>`);
}
// Without the finishing pass (Fast graphics) nothing reads the alpha, so it has to stay 1 or the page shows through. The lamps' own glint is kept small: the pass draws the real reflections.
const mirrored = (s) => { s.uniforms.mirror = mirror; s.fragmentShader = 'uniform float mirror;\n' + s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.;\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect *= 0.;\n#endif\nreflectedLight.indirectSpecular = min(reflectedLight.indirectSpecular, vec3(.35));'); };
// A floor polished enough to see her in. client/post.js reads how shiny it is from the alpha.
export const polish = (m, gloss) => { m.onBeforeCompile = (s) => { lit(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.a = 1. - ${gloss.toFixed(2)} * mirror;`); mirrored(s); }; m.customProgramCacheKey = () => 'polish' + gloss; return m; };
// The carpet over the springs: rolled out in strips, scuffed and chalky where people land.
export function spring(color, extra = {}) { const c = new THREE.Color(color), m = canvas(2048, 2048, (g, w, h) => { let s = 31; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const n = 7; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(20,30,60,${0.02 + (i % 2) * 0.05})`; g.fillRect((i * w) / n, 0, w / n, h); g.fillStyle = 'rgba(10,16,34,.34)'; g.fillRect((i * w) / n - 1.5, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect((i * w) / n + 2, 0, 1.5, h); } for (let i = 0; i < 90000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,20,.07)' : 'rgba(255,255,255,.12)'; g.fillRect(r() * w, r() * h, 2, 3); } for (let i = 0; i < 240; i++) { const k = r(), a = r() * 0.9 + 0.05, x = (i % 3 ? a + (r() - 0.5) * 0.1 : r()) * w, y = (i % 3 === 1 ? a : i % 3 === 2 ? 1 - a : r()) * h, q = 20 + k * 90, e = g.createRadialGradient(x, y, 0, x, y, q); e.addColorStop(0, `rgba(${k < 0.6 ? '18,26,52' : '255,255,255'},${0.05 + r() * 0.06})`); e.addColorStop(1, 'rgba(120,130,160,0)'); g.fillStyle = e; g.fillRect(x - q, y - q, q * 2, q * 2); } }); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.anisotropy = 16; const f = stuff('terry_cloth', [30, 30], { plain: true, mat: { color: c, roughness: 1, ...extra } }); f.map = m; f.onBeforeCompile = (s) => { lit(s); carpet(s); }; f.customProgramCacheKey = () => 'carpet'; return f; }
// Evening light coming in at the high windows, and dust turning in it.
function shafts(scene, cx, W, back) { const L = 9.5, v = [], uv = [], ix = [], d = [0.35, -5.6, 6.6]; for (let x = cx - W / 2 + 4; x < cx + W / 2 - 2; x += 6) for (let k = 0; k < 4; k++) { const n = v.length / 3, y = 6.5 - k * 0.32, s = 1.62; for (const [a, t] of [[-s, 0], [s, 0], [-s, 1], [s, 1]]) { v.push(x + a + d[0] * t, y + d[1] * t, back + 0.2 + d[2] * t); uv.push((a / s + 1) / 2, t); } ix.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;varying float d;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 v;varying float d;void main(){float x=v.x*3.,e=smoothstep(0.,.14,fract(x))*(1.-smoothstep(.86,1.,fract(x))),q=smoothstep(0.,.08,v.x)*(1.-smoothstep(.92,1.,v.x));float a=mix(e,q,v.y*.8)*pow(1.-v.y,1.6)*smoothstep(.4,3.,d);gl_FragColor=vec4(vec3(.78,.88,1.)*a*.055,1.);}' })); m.renderOrder = 5; m.castShadow = false; scene.add(m); }
// Project the high windows onto the mats and wood, in metres. No extra shadow map.
// Apply light before tone mapping so the existing fabric detail survives the highlights.
function daylight(material, wall = false, { gloss = 0, pile = false } = {}) {
  if (material.userData.sunny) return material; material.userData.sunny = true;
  material.onBeforeCompile = shader => {
    lit(shader);
    const code = wall ? `
      vec3 p = worldAt();
      float paneX = abs(mod(p.x + 30., 6.) - 3.);
      float spill = 1. - smoothstep(.0, 1.75, length(max(vec2(paneX-1.45,abs(p.y-6.)-.46),0.)));
      float shade = 1. - smoothstep(.0,.24,length(max(abs(p.xy-vec2(3.04,3.48))-vec2(5.51,.70),0.)));
      outgoingLight *= (.66 + .30*smoothstep(1.94,4.5,p.y)) * (1. - .55*shade);
      outgoingLight += diffuseColor.rgb * vec3(.34,.44,.58)*spill;
    ` : `
      vec3 p = worldAt();
      vec2 q = p.xy - (p.z + 18.5) * vec2(.35,-5.6)/6.6;
      float x = abs(mod(q.x+30.,6.)-3.);
      float edge = max(x-1.57,abs(q.y-6.)-.57);
      float light = 1. - smoothstep(-.12,.18,edge);
      float bars = .69 + .31*smoothstep(.0,.14,abs(x-.54));
      float bounce = 1. - smoothstep(-.2,1.4,edge);
      float bounds = 1. - smoothstep(22.5,23.,abs(q.x+6.));
      outgoingLight += diffuseColor.rgb * bounds * (vec3(1.24,1.04,.76)*light*bars + vec3(.13,.14,.16)*bounce);
      outgoingLight *= .64 + .36*smoothstep(.0,1.9,p.z+18.4);
    `;
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', code + '\n#include <opaque_fragment>\n' + (gloss ? `gl_FragColor.a = 1. - ${gloss.toFixed(2)} * mirror;` : '')); if (gloss) mirrored(shader);
    if (pile) carpet(shader);
  };
  material.customProgramCacheKey = () => `club-${wall ? 'wall' : 'daylight'}-${gloss}-${pile}`;
  return material;
}

function clubSign(g,w,h) {
  const ink = g.createLinearGradient(0,0,0,h);
  ink.addColorStop(0,'#203e79'); ink.addColorStop(1,'#091939');
  g.fillStyle=ink; g.fillRect(0,0,w,h);
  g.strokeStyle='#ecc366'; g.lineWidth=5; g.strokeRect(12,12,w-24,h-24);
  g.textAlign='center'; g.fillStyle='#fff8e7'; g.font='bold 137px Georgia';
  g.fillText('AIKEN GYMNASTICS',w/2,156,1500);
  g.fillStyle='#ecc366'; g.font='bold 36px sans-serif';
  g.fillText('A I K E N     /     S O U T H   C A R O L I N A',w/2,215);
  for(const x of [151,w-151]){
    g.beginPath(); g.arc(x,128,83,0,Math.PI*2); g.stroke();
    g.font='bold 145px Georgia'; g.fillText('A',x,175);
    for(const side of [-1,1]) g.fillRect(x+side*86-29,126,58,4);
  }
}

// Thin contact shadows below static equipment. Keep them off the collision meshes.
function contacts(add) {
  const map = canvas(128,128,(g,w,h)=>{
    const pixels=g.createImageData(w,h);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const d=Math.hypot(Math.max(0,Math.abs(x-63.5)-39),Math.max(0,Math.abs(y-63.5)-39));
      pixels.data[4*(y*w+x)+3]=Math.round(152*Math.exp(-d*d/75));
    }
    g.putImageData(pixels,0,0);
  });
  const mat=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  for(const [x,y,z,w,d] of [[TABLE.x+.36,.002,0,1.65,1.45],[5.9,.002,0,9.25,3.78],[.1,.002,0,1.85,1.1],[13.4,.002,-2,4,2.3],[-9.3,.122,-8,9.6,2.5],[-9.3,.122,-10.6,9.6,2.5]]){
    add(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),mat,x,y,z,{cast:false});
  }
}

export async function buildGym(renderer) {
  const bare = new URLSearchParams(location.search).has('nobake'), banners = { value: 0 }, scene = new THREE.Group(); // everything hangs off one group, so the gym can be put away when she travels
  const env = await new RGBELoader().loadAsync('assets/wrestling_gym.hdr'); env.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer); const shine = pm.fromEquirectangular(env).texture; env.dispose();
  const add = (geo, mat, x, y, z, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); m.castShadow = o.cast ?? true; m.receiveShadow = true; scene.add(m); return m; };
  const box = (w, h, d, r = 0.02) => (h <= 0.013 ? new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, h / 2, 0) : new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1))), cyl = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
  // Polished maple strips, with the lines of the basketball court it used to be.
  const maple = (w, d) => { const m = canvas(2048, 2048, (g, a, b) => { let s = 11; const r = () => (s = (s * 48271) % 2147483647) / 2147483647, n = 40, h = b / n; for (let i = 0; i < n; i++) { let x = -r() * 500; while (x < a) { const l = 260 + r() * 520, v = r(), t = [214 + v * 22 - 11, 172 + v * 24 - 12, 118 + v * 22 - 11]; g.fillStyle = `rgb(${t.map((q) => q | 0)})`; g.fillRect(x, i * h, l, h); g.globalAlpha = 0.1; for (let k = 0; k < 7; k++) { g.strokeStyle = r() < 0.6 ? '#8a5a2c' : '#fff0cf'; g.lineWidth = 0.6 + r() * 1.6; g.beginPath(); const y = i * h + r() * h; g.moveTo(x, y); g.bezierCurveTo(x + l * 0.3, y + (r() - 0.5) * 16, x + l * 0.6, y + (r() - 0.5) * 16, x + l, y); g.stroke(); } g.globalAlpha = 1; g.fillStyle = 'rgba(70,40,18,.5)'; g.fillRect(x, i * h, 1.6, h); x += l; } g.fillStyle = 'rgba(70,40,18,.42)'; g.fillRect(0, i * h, a, 1.6); } }); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(w / 3.2, d / 3.2); m.anisotropy = 16; const rough = canvas(512, 512, (g, a, b) => { g.fillStyle = '#5a5a5a'; g.fillRect(0, 0, a, b); let s = 5; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? 200 : 30},${120},0,${0.05 + r() * 0.07})`; const v = r() < 0.5 ? 190 : 40; g.strokeStyle = `rgba(${v},${v},${v},${0.05 + r() * 0.08})`; g.lineWidth = 1 + r() * 14; g.beginPath(); g.moveTo(r() * a, r() * b); g.lineTo(r() * a, r() * b); g.stroke(); } }); rough.colorSpace = THREE.NoColorSpace; rough.wrapS = rough.wrapT = THREE.RepeatWrapping; rough.repeat.set(w / 9, d / 9); return new THREE.MeshPhysicalMaterial({ map: m, roughnessMap: rough, roughness: 1, clearcoat: 0.55, clearcoatRoughness: 0.12 }); };
  const W = 50, DZ = 27, H = 8.2, cx = -6, cz = -5;
  // The room.
  add(new THREE.PlaneGeometry(W, DZ), daylight(maple(W, DZ), false, { gloss: 0.42 }), cx, 0, cz, { r: [-Math.PI / 2, 0, 0], cast: false });
  // Painted cinder block: cream above, a blue band behind the pads.
  const blocks = (bump) => canvas(1024, 1024, (g, w, h) => { g.fillStyle = bump ? '#fff' : '#ddd9cc'; g.fillRect(0, 0, w, h); for (let r = 0; r < 10; r++) for (let c = -1; c < 5; c++) { const x = c * 205 + (r % 2) * 102, y = r * 102.4, s = Math.sin(r * 12.9 + c * 78.2) * 0.5 + 0.5; if (!bump) { g.fillStyle = `rgba(90,80,60,${0.02 + s * 0.05})`; g.fillRect(x, y, 205, 102); } g.strokeStyle = bump ? '#555' : 'rgba(120,112,95,.42)'; g.lineWidth = bump ? 7 : 4; g.strokeRect(x, y, 205, 102.4); } });
  const bm = blocks(true), wm = blocks(false), wall = (w) => { const a = wm.clone(), b = bm.clone(); for (const t of [a, b]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 2, H / 2); } return new THREE.MeshStandardMaterial({ map: a, bumpMap: b, bumpScale: 1.2, roughness: 0.55 }); }, back = cz - DZ / 2, front = cz + DZ / 2;
  add(new THREE.PlaneGeometry(W, H), daylight(wall(W), true), cx, H / 2, back, { cast: false }); 
  add(new THREE.PlaneGeometry(DZ, H), wall(DZ), cx - W / 2, H / 2, cz, { r: [0, Math.PI / 2, 0], cast: false }); add(new THREE.PlaneGeometry(DZ, H), wall(DZ), cx + W / 2, H / 2, cz, { r: [0, -Math.PI / 2, 0], cast: false });
  const pad = stuff('fabric_leather_02', [2,2], {plain:true,mat:{color:'#152f69',roughness:.66,normalScale:new THREE.Vector2(.32,.32)}}), steel = new THREE.MeshStandardMaterial({ color: '#b9bec6', metalness: 0.9, roughness: 0.35 }), dark = new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.7 }), beamM = new THREE.MeshStandardMaterial({ color: '#8d9299', roughness: 0.6, metalness: 0.3 });
  for (let x = cx - W / 2 + 1; x < cx + W / 2; x += 2.02) add(box(1.98, 1.9, 0.09, 0.04), pad, x, 0.98, back + 0.05, { cast: false });
  add(new THREE.PlaneGeometry(W, DZ), new THREE.MeshStandardMaterial({ color: '#b9bcc0', roughness: 0.95 }), cx, H, cz, { r: [Math.PI / 2, 0, 0], cast: false });
  for (let x = cx - W / 2 + 3; x < cx + W / 2; x += 5.5) { add(box(0.18, 0.4, DZ, 0.02), beamM, x, H - 0.3, cz, { cast: false }); }
  // Lamps and high windows. The shine comes from the photographed gym; these give the light its direction.
  const glow = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff3dc', emissiveIntensity: 3.2 }), sky = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#cfe2ff', emissiveIntensity: 1.5 });
  for (let x = cx - W / 2 + 5.7; x < cx + W / 2; x += 5.5) for (const z of [-12, -5, 2]) { add(cyl(0.34, 0.2, 24, 0.2), dark, x, H - 0.75, z, { cast: false }); add(cyl(0.3, 0.02), glow, x, H - 0.86, z, { cast: false }); }
  for (let x = cx - W / 2 + 4; x < cx + W / 2 - 2; x += 6) { add(box(3.4, 1.3, 0.08), dark, x, 6, back + 0.04, { cast: false }); for (const i of [-1.08, 0, 1.08]) add(new THREE.PlaneGeometry(1, 1.14), sky, x + i, 6, back + 0.09, { cast: false }); }
  const key = new THREE.DirectionalLight('#fff0db', 1.12); key.position.set(4, 11, 7); key.target.position.set(2, 0, -0.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 26 }); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.02; key.shadow.radius = 5; scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#bcd3ff', 0.68); rim.position.set(-3, 7, -12); scene.add(rim, rim.target); if (bare) scene.add(new THREE.HemisphereLight('#f2f5ff', '#8c7558', 0.35));
  // Vault: runway, board, table, mats.
  const carpet = (c, rep) => stuff('terry_cloth', rep, { plain: true, mat: { color: c, roughness: 1 } });
  add(box(RUN + 4, 0.03, 1.05, 0.012), carpet('#2b56b8', [40, 2]), -(RUN + 4) / 2 + 0.6, 0.017, 0); for (const z of [-0.5, 0.5]) add(new THREE.PlaneGeometry(RUN + 4, 0.05), new THREE.MeshStandardMaterial({ color: '#f2f4f7', roughness: 0.9 }), -(RUN + 4) / 2 + 0.6, 0.034, z, { r: [-Math.PI / 2, 0, 0], cast: false });
  const board = new THREE.Group(); scene.add(board); board.position.set(0.05, 0, 0); const top = new THREE.Mesh(box(1.2, 0.045, 0.62, 0.02), carpet('#3d6fd6', [3, 2])); top.position.set(0, 0.13, 0); top.rotation.z = 0.13; const ply = new THREE.Mesh(box(1.22, 0.03, 0.64, 0.012), stuff('wood_floor', [1.5, 0.6], { mat: { color: '#e9cfa3' } })); ply.position.set(0, 0.1, 0); ply.rotation.z = 0.13; const base = new THREE.Mesh(box(1.1, 0.03, 0.6, 0.01), dark); base.position.y = 0.03; board.add(top, ply, base);
  for (const x of [0.2, 0.4]) for (const z of [-0.2, 0, 0.2]) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 20), steel); s.rotation.x = Math.PI / 2; for (let k = 0; k < 4; k++) { const c = s.clone(); c.position.set(x, 0.05 + k * 0.024 * (x + 0.75), z); board.add(c); } } board.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  const shape = new THREE.Shape(); shape.moveTo(-0.5, -0.3); shape.bezierCurveTo(-0.62, -0.18, -0.62, 0.0, -0.44, 0.03); shape.bezierCurveTo(-0.1, 0.1, 0.4, 0.13, 0.56, 0.12); shape.quadraticCurveTo(0.66, 0.11, 0.64, 0); shape.lineTo(0.6, -0.12); shape.lineTo(-0.3, -0.16); shape.closePath();
  const hide = stuff('fabric_leather_02', [2.2, 2.2], { plain: true, mat: { color: '#c3302f', roughness: 0.62 } }), tableTop = new THREE.ExtrudeGeometry(shape, { depth: 0.78, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 6, curveSegments: 24 }); tableTop.translate(0, 0, -0.39); add(tableTop, hide, TABLE.x + 0.3, TABLE.y - 0.13, 0);
  add(cyl(0.13, 0.95), pad, TABLE.x + 0.36, 0.5, 0); add(box(1.05, 0.09, 0.9, 0.03), dark, TABLE.x + 0.36, 0.06, 0); add(box(0.5, 0.08, 0.5, 0.03), dark, TABLE.x + 0.34, TABLE.y - 0.32, 0);
  const vinyl = stuff('fabric_leather_02', [5, 2.5], { plain: true, mat: { color: '#2a4fae', roughness: 0.55 } }), vinyl2 = vinyl.clone(); vinyl2.color.set('#e7ebf2');
  add(box(6.4, MAT, 2.6, 0.05), vinyl, 5.9, MAT / 2, 0); for (const z of [-1.15, 1.15]) add(box(6.38, 0.006, 0.22, 0.003), vinyl2, 5.9, MAT + 0.001, z, { cast: false });
  // Behind her: the sprung floor, beam and bars, so it's a gym and not a stage.
  add(box(13, 0.12, 13, 0.03), daylight(spring('#315eac'), false, { pile: true }), 4, 0.06, -10.2); const line = daylight(new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 0.95 })); for (const [w, d, x, z] of [[12, 0.06, 4, -4.2], [12, 0.06, 4, -16.2], [0.06, 12, -2, -10.2], [0.06, 12, 10, -10.2]]) add(box(w, 0.004, d, 0.001), line, x, 0.122, z, { cast: false });
  add(cyl(0.2, 0.75, 24, 0.27), steel, -23.4, 0.38, 2.6); add(cyl(0.25, 0.02), line, -23.4, 0.75, 2.6); // chalk
  for (let i = 0; i < 4; i++) add(box(2.6, 0.24, 1.3, 0.05), i % 2 ? hide : vinyl, 13.4, 0.14 + i * 0.25, -2 - (i % 2) * 0.06);
  // Telescoping collar, foot plate and the protective sleeve on the vault base.
  const foot = TABLE.x + .36;
  add(cyl(.22,.065,32,.18),steel,foot,.135,0);
  add(cyl(.17,.5,32,.156),pad,foot,.41,0);
  add(cyl(.168,.038,32),steel,foot,.66,0);
  add(cyl(.142,.21,32),steel,foot,.78,0);
  add(cyl(.17,.025,32),dark,foot,.87,0);
  const patch = canvas(384,80,(g,w,h)=>{
      g.fillStyle='#f6f3e8'; g.fillRect(0,0,w,h);
      g.fillStyle='#152c59'; g.font='900 italic 58px sans-serif'; g.textAlign='center';
      g.fillText('A I K E N',w/2,61);
    });
  const label = new THREE.MeshStandardMaterial({map:patch});
  for (const side of [-1,1]) {
    for(const end of [-1,1]) add(cyl(.032,.018,6),steel,foot+.42*end,.113,.35*side,{cast:false});
    add(new THREE.PlaneGeometry(.29,.061),label,
      foot+.04,TABLE.y-.19,.461*side,{r:[0,side<0?Math.PI:0,0],cast:false});
    // Reinforced binding and webbing carry handles on each side of the landing mat.
    add(box(6.3,.013,.008,.003),pad,5.9,.146,side*1.301,{cast:false});
    for(const x of [3.45,5.9,8.35]){
      add(box(.28,.035,.024,.01),dark,x,.082,side*1.31,{cast:false});
      for(const end of [-1,1]) add(box(.044,.073,.03,.005),pad,x+end*.14,.09,side*1.31,{cast:false});
    }
  }
  contacts(add);
  add(box(50,.095,.14), steel, cx,1.97,back+.07,{cast:false});
  add(box(50,.055,.12), hide, cx,2.08,back+.06,{cast:false});
  const sign = canvas(2048,256,clubSign);
  add(box(11.12,1.48,.12),dark,3,3.55,back+.07,{cast:false});
  add(new THREE.PlaneGeometry(11, 1.38), new THREE.MeshStandardMaterial({ map: sign, roughness: 0.8 }), 3, 3.55, back + 0.135, { cast: false });
  ['STATE 2019', 'REGIONALS 2021', 'STATE 2023', 'TEAM SPIRIT 2024', 'STATE 2025'].forEach((t, i) => { const [a, b] = t.split(/ (?=\d)/), m = canvas(256, 400, (g, w, h) => { g.fillStyle = ['#7c1f2b', '#1b2f6b', '#1f5a46'][i % 3]; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h - 60); g.lineTo(w / 2, h); g.lineTo(0, h - 60); g.fill(); g.save(); g.translate(10,10); g.scale(.92,.93);
    g.strokeStyle='#f6ce71'; g.lineWidth=5; g.stroke(); g.restore();
    g.fillStyle='#eec763'; g.textAlign='center'; g.font='bold 25px Georgia'; g.fillText('A I K E N', w/2,62);
    g.fillRect(47,78,w-94,3); g.font='40px sans-serif'; g.fillText('★',w/2,308);
    g.fillStyle = '#f4f1e6'; g.textAlign = 'center'; g.font = '700 34px Georgia'; g.fillText(a, w / 2, 130, w - 24); g.font = '700 76px Georgia'; g.fillText(b, w / 2, 230); }); add(new THREE.PlaneGeometry(1.1, 1.72, 10, 14), cloth(m, banners, i), -13 + i * 1.7, 3.6, back + 0.16, { cast: false }); });
  furnish({ scene, add, box, cyl, wall, pad, steel, dark, glow, carpet, vinyl, vinyl2, hide, line, H });
  // Continue the same window pattern over the practice carpet and both beam mats.
  for (const mesh of scene.children) {
    if (mesh.isMesh && mesh.position.x < -3 && mesh.position.z < -4 && mesh.position.y < .2 && mesh.material.isMeshStandardMaterial)
      daylight(mesh.material);
  } shafts(scene, cx, W, back); const wave = banners; return { root: scene, volume: bare ? null : await volume('assets/gym.light'), room: bare ? null : { min: [-31, 0, -18.5], max: [19, 8.2, 8.5], at: [-6, 2.4, -5], power: 1 }, gain: 13, env: shine, envPower: 0.42, turn: 0, bg: new THREE.Color('#1a1d22'), exposure: 1.35, board: top, ply, tableTop, key, tick(dt) { wave.value += dt; } };
}

