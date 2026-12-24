// Light that has bounced. tools/bake.mjs traces every lamp and window around the gym once and saves what arrives at each spot (client/assets/gym.light); here every surface, and she herself, looks up what reaches it from each side. Reflections come from pictures taken inside the room, and are slid so they line up with its walls.
import * as THREE from 'three';
const val = (value) => ({ value }), none = () => { const t = new THREE.Data3DTexture(new Uint16Array(4), 1, 1, 1); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.needsUpdate = true; return t; };
export const LIT = { giR: val(none()), giG: val(none()), giB: val(none()), giMin: val(new THREE.Vector3()), giSpan: val(new THREE.Vector3(1, 1, 1)), giOn: val(0), giGain: val(1), boxMin: val(new THREE.Vector3()), boxMax: val(new THREE.Vector3()), boxAt: val(new THREE.Vector3()), boxOn: val(0), lmMax: val(1), lmGain: val(1), lmOn: val(1) };
export const lit = (s) => { Object.assign(s.uniforms, LIT); };
const K = THREE.ShaderChunk, swap = (k, a, b) => { if (!K[k].includes(a)) throw new Error('light.js: three.js changed ' + k); K[k] = K[k].replace(a, b); };
swap('envmap_physical_pars_fragment', '#ifdef USE_ENVMAP', `
uniform highp sampler3D giR, giG, giB; uniform vec3 giMin, giSpan, boxMin, boxMax, boxAt; uniform float giOn, giGain, boxOn;
#ifdef USE_LIGHTMAP
uniform float lmMax, lmGain, lmOn;
#endif
vec3 worldAt() { return cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition; }
vec3 bounced(vec3 n) { vec3 p = (worldAt() + n * .42 - giMin) / giSpan; vec4 k = vec4(1., n); vec4 r = texture(giR, p), g = texture(giG, p), b = texture(giB, p); return giGain * max(vec3(dot(r, k), dot(g, k), dot(b, k)), .12 * vec3(r.x, g.x, b.x)); }
vec3 slide(vec3 d) { if (boxOn < .5) return d; vec3 p = clamp(worldAt(), boxMin + .01, boxMax - .01), a = (boxMax - p) / d, b = (boxMin - p) / d, m = max(a, b); return p + d * min(min(m.x, m.y), m.z) - boxAt; }
#ifdef USE_ENVMAP`);
swap('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * normalize( slide( reflectVec ) ), roughness );');
swap('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );',  `
#ifdef USE_LIGHTMAP
 if (lmOn > .5) {
  // The picture holds how much light lands here; the volume says which way it mostly comes from, so weave and grain still show.
  vec3 raw = lightMapTexel.rgb; raw *= raw * lmMax * lmGain;
  vec3 flat_ = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
  vec3 lean = bounced(inverseTransformDirection(normal, viewMatrix)) / max(bounced(inverseTransformDirection(flat_, viewMatrix)), vec3(.02));
  iblIrradiance += raw * clamp(lean, .6, 1.5);
 } else
#endif
 {
  vec3 soft = giOn > .5 ? bounced( inverseTransformDirection( geometryNormal, viewMatrix ) ) : getIBLIrradiance( geometryNormal );
  #ifdef PERSON
  // The coarse volume makes people as blue as the mats. Keep a hint of it, and leave room for the lamps to model her.
  soft = mix( vec3( dot( soft, vec3( .33 ) ) ) * vec3( 1.03, 1., .96 ), soft, .4 ) * .62;
  #endif
  iblIrradiance += soft;
 }`);
swap('lights_fragment_maps', 'irradiance += lightMapIrradiance;', '');
THREE.MeshStandardMaterial.prototype.onBeforeCompile = lit;
export async function volume(file) {
  const b = await (await fetch(file)).arrayBuffer(), h = new Float32Array(b, 0, 9), [nx, ny, nz] = h, n = nx * ny * nz * 4, tex = (i) => { const t = new THREE.Data3DTexture(new Uint16Array(b, 36 + i * n * 2, n), nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { r: tex(0), g: tex(1), b: tex(2), min: new THREE.Vector3(h[3], h[4], h[5]), span: new THREE.Vector3(h[6], h[7], h[8]) };
}
// Everything a place needs to light what's in it.
export function enter(p) { const v = p.volume; LIT.giOn.value = v ? 1 : 0; if (v) { LIT.giGain.value = p.gain ?? 1; LIT.giR.value = v.r; LIT.giG.value = v.g; LIT.giB.value = v.b; LIT.giMin.value.copy(v.min); LIT.giSpan.value.copy(v.span); } LIT.boxOn.value = p.room ? 1 : 0; LIT.lmOn.value = p.baked ? 1 : 0; LIT.lmGain.value = p.gain ?? 1; if (p.room) { LIT.boxMin.value.set(...p.room.min); LIT.boxMax.value.set(...p.room.max); LIT.boxAt.value.set(...p.room.at); } }
// Take the six pictures reflections are made from.
export function picture(renderer, scene, at, hide = []) { const was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: false }), c = new THREE.CubeCamera(0.1, 90, rt); c.position.set(...at); const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; c.update(renderer, scene); renderer.toneMapping = tone; hide.forEach((o, i) => { o.visible = was[i]; }); const pm = new THREE.PMREMGenerator(renderer), e = pm.fromCubemap(rt.texture).texture; rt.dispose(); return e; }
