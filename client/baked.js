// Path-traced light for everything in the gym that never moves. tools/bakegym.py traces it in Blender's Cycles, from the very geometry the game
// builds (sent out by `pack`), and saves the shapes again with a place for each one in a picture of the light. `relight` swaps those in.
// If the gym has changed since the last bake, or the files are missing, the gym keeps its ordinary light.
import * as THREE from 'three'; import { LITGAIN } from './light.js';
const FILE = 'assets/gym.baked', LIGHT = 'assets/gym-light.webp', TINT = 'assets/gym-tint.webp';
const lamp = (m) => m.isMeshBasicMaterial || (m.emissiveIntensity > 0.8 && m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.3);
// Fixed, solid, and not a banner, a mirror or the springboard. The order is always the same, so an index means the same thing here and in Blender.
export const fixed = (root) => root.children.filter((o) => o.isMesh && !o.userData.fine && !o.isReflector && !o.material.transparent && (o.material.isMeshStandardMaterial || o.material.isMeshBasicMaterial) && !/^cloth/.test(o.material.customProgramCacheKey()));
// Small, busy things that never move either: their light is kept point by point (see VLIT in light.js).
export const fine = (root) => root.children.filter((o) => o.isMesh && o.userData.fine);
const kinds = (list) => { const m = []; for (const o of list) if (!m.includes(o.material)) m.push(o.material); return m; };
const count = (o) => (o.geometry.index ?? o.geometry.attributes.position).count * (o.isInstancedMesh ? o.count : 1);
const stamp = (list, small) => list.length + ':' + list.reduce((a, o) => a + count(o), 0) + ':' + small.reduce((a, o) => a + o.geometry.attributes.position.count, 0);

// The average colour of a surface: all that bounced light needs to know about it.
function mean(m) {
  const c = m.color.clone(), i = m.map?.image; if (!i?.width) return c.toArray();
  const k = document.createElement('canvas'); k.width = k.height = 16; const g = k.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16).data, s = [0, 0, 0], q = new THREE.Color(); for (let p = 0; p < d.length; p += 4) { q.setRGB(d[p] / 255, d[p + 1] / 255, d[p + 2] / 255, THREE.SRGBColorSpace); s[0] += q.r / 256; s[1] += q.g / 256; s[2] += q.b / 256; }
  return [c.r * s[0], c.g * s[1], c.b * s[2]];
}

// Mat covers and carpet are cut from a roll: the pattern keeps its real size on every side of every piece, and no two pieces match.
export function cut(root) {
  for (const o of root.children) {
    if (!o.isMesh || o.isInstancedMesh || !o.material.userData?.roll || /Cylinder|Capsule/.test(o.geometry.type)) continue; const G = o.geometry, p = G.attributes.position, n = G.attributes.normal, uv = new Float32Array(p.count * 2), q = o.position;
    for (let i = 0; i < p.count; i++) { const X = p.getX(i) + q.x, Y = p.getY(i) + q.y, Z = p.getZ(i) + q.z, a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); uv.set(b >= a && b >= c ? [X, Z] : a > c ? [Z, Y] : [X, Y], i * 2); }
    G.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
}

// Everything fixed, as plain triangles in metres: position, normal, uv, wear. Then the small things point by point, and whatever only stands in the light's way (the beam, the bars, the trampolines).
export function pack(list, small = [], blocks = []) {
  const mats = kinds([...list, ...small, ...blocks]), total = list.reduce((a, o) => a + count(o), 0), v = new Float32Array(total * 12), tri = new Uint16Array(total / 3), P = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4(), R = new THREE.Matrix3(); let n = 0;
  for (const o of list) {
    const wear = o.geometry.attributes._wear; o.updateWorldMatrix(true, false); const G = o.geometry, p = G.attributes.position, nn = G.attributes.normal, uv = G.attributes.uv, ix = G.index, each = (ix ?? p).count, id = mats.indexOf(o.material);
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      M.copy(o.matrixWorld); if (o.isInstancedMesh) { const I = new THREE.Matrix4(); o.getMatrixAt(k, I); M.multiply(I); } R.getNormalMatrix(M);
      for (let i = 0; i < each; i++) { const j = ix ? ix.getX(i) : i; P.fromBufferAttribute(p, j).applyMatrix4(M); N.fromBufferAttribute(nn, j).applyMatrix3(R).normalize(); v.set([P.x, P.y, P.z, N.x, N.y, N.z, uv ? uv.getX(j) : 0, uv ? uv.getY(j) : 0, wear ? wear.getX(j) : 0, wear ? wear.getY(j) : 0, wear ? wear.getZ(j) : 0, wear ? wear.getW(j) : 1], n * 12); if (i % 3 === 0) tri[n / 3] = id; n++; }
    }
  }
  const loose = (L) => { const p = [], ix = [], id = []; let at = 0; for (const o of L) { o.updateWorldMatrix(true, false); R.getNormalMatrix(o.matrixWorld); const G = o.geometry, a = G.attributes.position, b = G.attributes.normal, I = G.index, k = mats.indexOf(o.material), c = (I ?? a).count; for (let i = 0; i < a.count; i++) { P.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); N.fromBufferAttribute(b, i).applyMatrix3(R).normalize(); p.push(P.x, P.y, P.z, N.x, N.y, N.z); } for (let i = 0; i < c; i++) ix.push(at + (I ? I.getX(i) : i)); for (let i = 0; i < c / 3; i++) id.push(k); at += a.count; } return { n: at, t: id.length, parts: [new Float32Array(p), new Uint32Array(ix), new Uint32Array(id)] }; }, F = loose(small), S = loose(blocks);
  const head = { stamp: stamp(list, small), verts: total, fine: [F.n, F.t], blocks: [S.n, S.t], mats: mats.map((m) => ({ color: mean(m), lamp: lamp(m), glow: m.isMeshBasicMaterial ? mean(m) : m.emissive.toArray().map((x) => x * m.emissiveIntensity) })) };
  const h = new TextEncoder().encode(JSON.stringify(head).padEnd(Math.ceil(JSON.stringify(head).length / 4) * 4)), all = [h, v, tri, new Uint8Array((4 - (tri.byteLength % 4)) % 4), ...F.parts, ...S.parts], out = new Uint8Array(4 + all.reduce((a, x) => a + x.byteLength, 0)); new DataView(out.buffer).setUint32(0, h.length, true); let to = 4; for (const x of all) { out.set(new Uint8Array(x.buffer, x.byteOffset, x.byteLength), to); to += x.byteLength; } return out;
}

export async function relight(root) {
  const list = fixed(root), small = fine(root); root.userData.fixed = list; root.userData.fine = small; if (new URLSearchParams(location.search).has('unbaked')) return false;
  try {
    const r = await fetch(FILE); if (!r.ok) return false; const b = await r.arrayBuffer(), hl = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl)));
    if (head.stamp !== stamp(list, small)) { console.warn('The gym has changed since its light was baked. Run tools/bakegym.py.', head.stamp, stamp(list, small)); return false; }
    const [map, tint] = await Promise.all([LIGHT, TINT].map(async (f) => { const t = await new THREE.TextureLoader().loadAsync(f); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.channel = 1; t.anisotropy = 4; return t; })); map.format = THREE.RedFormat;
    const mats = kinds(list), made = new Map(), dress = (i) => { if (!made.has(i)) { const m = mats[i], c = m.clone(); c.userData = { ...m.userData, baked: true }; c.onBeforeCompile = function (s, r) { m.onBeforeCompile.call(this, s, r); s.uniforms.bakedTint = { value: tint }; }; c.customProgramCacheKey = () => 'baked-' + m.customProgramCacheKey(); c.lightMap = map; c.lightMapIntensity = head.range * Math.PI; made.set(i, c); } return made.get(i); };
    let at = 4 + hl; const take = (T, n) => { const a = new T(b, at, n); at += a.byteLength; return a; };
    for (const g of head.groups) {
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(take(Float32Array, g.verts * 3), 3)); G.setAttribute('uv', new THREE.BufferAttribute(take(Float32Array, g.verts * 2), 2)); G.setAttribute('uv1', new THREE.BufferAttribute(take(Float32Array, g.verts * 2), 2)); G.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, g.verts * 4), 4, true)); const wear = take(Uint8Array, g.verts * 4); if (mats[g.mat].defines?.WORN) G.setAttribute('_wear', new THREE.BufferAttribute(wear, 4, true)); G.setIndex(new THREE.BufferAttribute(take(Uint32Array, g.index), 1));
      const m = new THREE.Mesh(G, dress(g.mat)); m.receiveShadow = true; m.castShadow = false; root.add(m); // its own shadows are already in the light
    }
    // The small things keep their shapes and gain their light.
    const worn = new Map(); LITGAIN.value = head.fine * Math.PI; for (const o of small) { o.geometry.setAttribute('vlit', new THREE.BufferAttribute(take(Uint8Array, o.geometry.attributes.position.count * 4), 4, true)); if (!worn.has(o.material)) { const m = o.material, c = m.clone(); c.defines = { ...m.defines, VLIT: 1 }; c.customProgramCacheKey = () => 'vlit-' + m.customProgramCacheKey(); worn.set(m, c); } o.material = worn.get(o.material); o.castShadow = false; }
    for (const o of list) if (!lamp(o.material)) root.remove(o); for (const o of [...root.children]) if (o.userData.contact) root.remove(o); return true;
  } catch (e) { console.warn('Baked light unavailable', e); return false; }
}
