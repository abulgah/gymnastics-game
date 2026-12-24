// Light that has bounced. tools/bake.mjs traces every lamp and window around the gym once and saves what arrives at each spot (client/assets/gym.light); here every surface, and she herself, looks up what reaches it from each side. Reflections come from pictures taken inside the room, and are slid so they line up with its walls.
import * as THREE from 'three';
const val = (value) => ({ value }), none = () => { const t = new THREE.Data3DTexture(new Uint16Array(4), 1, 1, 1); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.needsUpdate = true; return t; };
export const LIT = { giR: val(none()), giG: val(none()), giB: val(none()), giMin: val(new THREE.Vector3()), giSpan: val(new THREE.Vector3(1, 1, 1)), giOn: val(0), giGain: val(1), boxMin: val(new THREE.Vector3()), boxMax: val(new THREE.Vector3()), boxAt: val(new THREE.Vector3()), boxOn: val(0) };
export const lit = (s) => { Object.assign(s.uniforms, LIT); };
const K = THREE.ShaderChunk, swap = (k, a, b) => { if (!K[k].includes(a)) throw new Error('light.js: three.js changed ' + k); K[k] = K[k].replace(a, b); };
swap('envmap_physical_pars_fragment', '#ifdef USE_ENVMAP', `
uniform highp sampler3D giR, giG, giB; uniform vec3 giMin, giSpan, boxMin, boxMax, boxAt; uniform float giOn, giGain, boxOn;
vec3 worldAt() { return cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition; }
vec3 bounced(vec3 n) { vec3 p = (worldAt() + n * .42 - giMin) / giSpan; vec4 k = vec4(1., n); vec4 r = texture(giR, p), g = texture(giG, p), b = texture(giB, p); return giGain * max(vec3(dot(r, k), dot(g, k), dot(b, k)), .12 * vec3(r.x, g.x, b.x)); }
vec3 slide(vec3 d) { if (boxOn < .5) return d; vec3 p = clamp(worldAt(), boxMin + .01, boxMax - .01), a = (boxMax - p) / d, b = (boxMin - p) / d, m = max(a, b); return p + d * min(min(m.x, m.y), m.z) - boxAt; }
#ifdef USE_ENVMAP`);
swap('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * normalize( slide( reflectVec ) ), roughness );');
// Surfaces with baked light (client/baked.js) already hold every lamp, window and bounce. All that's left to add is the shadow of whatever moves.
swap('lights_fragment_maps', 'vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;', `float bakedShade = 1.;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
{ DirectionalLightShadow q = directionalLightShadows[ 0 ]; if ( receiveShadow ) bakedShade = getShadow( directionalShadowMap[ 0 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 0 ] ); }
#endif
vec3 lightMapIrradiance = lightMapTexel.r * lightMapTexel.r * lightMapTexel.r * texture2D( bakedTint, vLightMapUv ).rgb * lightMapIntensity * mix( .5, 1., bakedShade ); reflectedLight.directDiffuse *= 0.; reflectedLight.directSpecular *= 0.;`);
swap('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );', '#ifndef USE_LIGHTMAP\niblIrradiance += giOn > .5 ? bounced( inverseTransformDirection( geometryNormal, viewMatrix ) ) : getIBLIrradiance( geometryNormal );\n#endif');
swap('lightmap_pars_fragment', 'uniform float lightMapIntensity;', 'uniform float lightMapIntensity;\n\tuniform sampler2D bakedTint;');
THREE.MeshStandardMaterial.prototype.onBeforeCompile = lit;
export async function volume(file) {
  const b = await (await fetch(file)).arrayBuffer(), h = new Float32Array(b, 0, 9), [nx, ny, nz] = h, n = nx * ny * nz * 4, tex = (i) => { const t = new THREE.Data3DTexture(new Uint16Array(b, 36 + i * n * 2, n), nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { r: tex(0), g: tex(1), b: tex(2), min: new THREE.Vector3(h[3], h[4], h[5]), span: new THREE.Vector3(h[6], h[7], h[8]) };
}
// Everything a place needs to light what's in it.
export function enter(p) { const v = p.volume; LIT.giOn.value = v ? 1 : 0; if (v) { LIT.giGain.value = p.gain ?? 1; LIT.giR.value = v.r; LIT.giG.value = v.g; LIT.giB.value = v.b; LIT.giMin.value.copy(v.min); LIT.giSpan.value.copy(v.span); } LIT.boxOn.value = p.room ? 1 : 0; if (p.room) { LIT.boxMin.value.set(...p.room.min); LIT.boxMax.value.set(...p.room.max); LIT.boxAt.value.set(...p.room.at); } }
// Take the six pictures reflections are made from.
export function picture(renderer, scene, at, hide = []) { const was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), c = new THREE.CubeCamera(0.1, 90, rt); c.position.set(...at); const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; c.update(renderer, scene); renderer.toneMapping = tone; hide.forEach((o, i) => { o.visible = was[i]; }); const pm = new THREE.PMREMGenerator(renderer), e = pm.fromCubemap(rt.texture).texture; rt.dispose(); return e; }
