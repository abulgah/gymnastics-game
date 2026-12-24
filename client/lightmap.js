// Light traced ahead of time, down to the shadow under a mat. tools/lightmap.mjs walks this same list of surfaces, traces
// them in Blender and saves a picture of the light (gym-lightmap.webp) and where each corner finds its light in it (gym-lightmap.bin).
// If the gym has changed since the last bake, the shapes won't match and that surface falls back to the coarser light volume.
import * as THREE from 'three';
import { LIT } from './light.js';

const box = new THREE.Box3(), size = new THREE.Vector3();
const big = (o) => { box.setFromObject(o).getSize(size); const s = size.toArray().sort((a, b) => b - a); return s[0] * s[1] > 0.3; };
// Fixed, solid, and large enough for the difference to show.
export function surfaces(root, skip = []) {
  const list = [], walk = (o) => {
    if (skip.includes(o)) return;
    const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && !o.isReflector && !o.userData.thin && m.isMeshStandardMaterial && !m.transparent && !m.alphaTest && !(m.emissiveIntensity > 0.5 && m.emissive.r > 0.1) && m.side === THREE.FrontSide && big(o)) list.push(o);
    for (const c of o.children) walk(c);
  };
  root.updateMatrixWorld(true); walk(root); return list;
}
const corners = (g) => (g.index ?? g.attributes.position).count;

export async function applyLightmap(list, url = 'assets/gym-lightmap') {
  try {
    const res = await fetch(url + '.bin'); if (!res.ok) return 0;
    const [buf, atlas] = await Promise.all([res.arrayBuffer(), new THREE.TextureLoader().loadAsync(url + '.webp')]);
    const head = new Uint32Array(buf, 0, 2), sizes = new Uint32Array(buf, 8, head[0]), uv = new Uint16Array(buf, 8 + head[0] * 4);
    atlas.flipY = false; atlas.channel = 1; atlas.colorSpace = THREE.NoColorSpace; atlas.anisotropy = 4; atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;
    LIT.lmMax.value = head[1] / 1000;
    const same = new Map(); let at = 0, fitted = 0;
    list.forEach((o, i) => {
      const n = sizes[i], from = at; at += (n ?? 0) * 2;
      if (n === undefined || corners(o.geometry) !== n) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.setAttribute('uv1', new THREE.BufferAttribute(uv.slice(from, from + n * 2), 2, true)); o.geometry = g;
      // A copy of the material, since something small elsewhere may share it without having baked light.
      if (!same.has(o.material)) { const c = o.material.clone(); c.onBeforeCompile = o.material.onBeforeCompile; c.customProgramCacheKey = o.material.customProgramCacheKey; c.lightMap = atlas; same.set(o.material, c); }
      o.material = same.get(o.material); fitted++;
    });
    if (fitted < list.length) console.warn(`Baked light fits ${fitted} of ${list.length} surfaces. Run tools/lightmap.mjs again.`);
    return fitted;
  } catch (e) { console.warn('Playing without baked light', e); return 0; }
}
