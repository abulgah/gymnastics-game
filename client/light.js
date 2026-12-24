// Light that has bounced. tools/bake.mjs traces every lamp and window around the gym once and saves what arrives at each spot (client/assets/gym.light); here every surface, and she herself, looks up what reaches it from each side. Reflections come from pictures taken inside the room, and are slid so they line up with its walls.
import * as THREE from 'three';
const val = (value) => ({ value }), none = () => { const t = new THREE.Data3DTexture(new Uint16Array(4), 1, 1, 1); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.needsUpdate = true; return t; };
export const LIT = { giR: val(none()), giG: val(none()), giB: val(none()), giMin: val(new THREE.Vector3()), giSpan: val(new THREE.Vector3(1, 1, 1)), giOn: val(0), giGain: val(1), boxMin: val(new THREE.Vector3()), boxMax: val(new THREE.Vector3()), boxAt: val(new THREE.Vector3()), boxOn: val(0), night: val(0), nightTo: val(0), lampAt: val(new THREE.Vector3(0, 7, 0)) };
// What years of use look like (tools/surfaces.py): smudges, scratches and chalk dust, a metre or so square.
const GRIT = { grit: val(null), litGain: val(1) }; export const LITGAIN = GRIT.litGain;
export const lit = (s) => { if (!GRIT.grit.value) { const t = GRIT.grit.value = new THREE.TextureLoader().load('assets/grit.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } Object.assign(s.uniforms, LIT, GRIT); };
const K = THREE.ShaderChunk, swap = (k, a, b) => { if (!K[k].includes(a)) throw new Error('light.js: three.js changed ' + k); K[k] = K[k].replace(a, b); };
swap('envmap_physical_pars_fragment', '#ifdef USE_ENVMAP', `
uniform highp sampler3D giR, giG, giB; uniform vec3 giMin, giSpan, boxMin, boxMax, boxAt; uniform float giOn, giGain, boxOn, night, nightTo; uniform vec3 lampAt;
vec3 worldAt() { return cameraPosition - transpose(mat3(viewMatrix)) * vViewPosition; }
vec3 bounced(vec3 n) { vec3 p = (worldAt() + n * .42 - giMin) / giSpan; vec4 k = vec4(1., n); vec4 r = texture(giR, p), g = texture(giG, p), b = texture(giB, p); vec3 c = max(vec3(dot(r, k), dot(g, k), dot(b, k)), .12 * vec3(r.x, g.x, b.x)); float m = max(c.r, max(c.g, c.b)); /* in a sunbeam the light in the air is ten times the room's: let her glow, not burn */ if (m > 2.6) c *= (2.6 + 2.2 * (1. - exp(-(m - 2.6) / 9.))) / m; return giGain * c; }
// Baked light doesn't know about bumps. The light in the air does: how much more or less of it a bump catches than the flat wall would.
float leaning(vec3 a, vec3 b) { if (giOn < .5) return 1.; vec3 p = (worldAt() + a * .42 - giMin) / giSpan; vec4 w = .3 * texture(giR, p) + .55 * texture(giG, p) + .15 * texture(giB, p); return clamp(max(dot(w, vec4(1., a + (b - a) * 2.3)), .15 * w.x) / max(dot(w, vec4(1., a)), .55 * w.x + 1e-5), .4, 1.7); }
vec3 slide(vec3 d) { if (boxOn < .5) return d; vec3 p = clamp(worldAt(), boxMin + .01, boxMax - .01), a = (boxMax - p) / d, b = (boxMin - p) / d, m = max(a, b); return p + d * min(min(m.x, m.y), m.z) - boxAt; }
#ifdef USE_ENVMAP`);
swap('envmap_physical_pars_fragment', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );', 'vec4 envMapColor = textureCubeUV( envMap, envMapRotation * normalize( mix( normalize( slide( reflectVec ) ), reflectVec, smoothstep( .35, .7, roughness ) ) ), roughness );');
// Surfaces with baked light (client/baked.js) already hold every lamp, window and bounce. All that's left to add is the shadow of whatever moves.
swap('lights_fragment_maps', 'vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;', `float bakedShade = 1.;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
{ DirectionalLightShadow q = directionalLightShadows[ 0 ]; if ( receiveShadow ) bakedShade = getShadow( directionalShadowMap[ 0 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 0 ] ); }
#endif
vec3 lightMapIrradiance = lightMapTexel.r * lightMapTexel.r * lightMapTexel.r * texture2D( bakedTint, vLightMapUv ).rgb * lightMapIntensity * mix( .5, 1., bakedShade );
#ifdef USE_NORMALMAP
lightMapIrradiance *= leaning( inverseTransformDirection( nonPerturbedNormal, viewMatrix ), inverseTransformDirection( geometryNormal, viewMatrix ) );
#endif
reflectedLight.directDiffuse *= 0.; reflectedLight.directSpecular *= 0.;`);
// Small, busy shapes have the same light, kept at each of their points instead of in a picture.
swap('lights_fragment_maps', 'iblIrradiance += getIBLIrradiance( geometryNormal );', '#ifdef VLIT\n{ float litShade = 1.;\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n{ DirectionalLightShadow q = directionalLightShadows[ 0 ]; if ( receiveShadow ) litShade = getShadow( directionalShadowMap[ 0 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 0 ] ); }\n#endif\nreflectedLight.directDiffuse *= 0.; reflectedLight.directSpecular *= 0.; vec3 litV = max( vLit, vec3( 0. ) ); irradiance += litV * litV * litV * litGain * mix( .5, 1., litShade ); }\n#elif !defined( USE_LIGHTMAP )\niblIrradiance += giOn > .5 ? bounced( inverseTransformDirection( geometryNormal, viewMatrix ) ) : getIBLIrradiance( geometryNormal );\n#endif');
swap('lightmap_pars_fragment', 'uniform float lightMapIntensity;', 'uniform float lightMapIntensity;\n\tuniform sampler2D bakedTint;');
K.lightmap_pars_fragment += '\n#ifdef VLIT\ncentroid varying vec3 vLit; uniform float litGain;\n#endif\n#ifdef WORN\ncentroid varying vec4 vWear; uniform sampler2D grit;\n#endif\n';
K.uv_pars_vertex += '\n#ifdef VLIT\nattribute vec3 vlit; centroid varying vec3 vLit;\n#endif\n#ifdef WORN\nattribute vec4 _wear; centroid varying vec4 vWear;\n#endif\n'; K.uv_vertex += '\n#ifdef VLIT\nvLit = vlit;\n#endif\n#ifdef WORN\nvWear = _wear;\n#endif\n';
// Wear (tools/equipment.py says where: x an edge that gets knocked, y chalk, z dirt, w how open it is to the room). WORN is 1 for soft covers, 2 for paint over steel, 3 for the rest.
K.color_fragment += `
#ifdef WORN
vec3 wp = worldAt(), wn = abs( inverseTransformDirection( normalize( vNormal ), viewMatrix ) ); vec2 wu = wn.y > wn.x && wn.y > wn.z ? wp.xz : wn.x > wn.z ? wp.zy : wp.xy;
vec3 g1 = texture2D( grit, wu * .83 ).rgb, g2 = texture2D( grit, wu * .21 + .37 ).rgb, g3 = texture2D( grit, wu.yx * 3.1 + .13 ).rgb;
float wDirt = WORN_K * clamp( vWear.z * smoothstep( .2, .85, g2.r ) + .06 * smoothstep( .55, .9, g2.r ), 0., 1. ), wChalk = WORN_K * clamp( vWear.y * ( .16 + .95 * smoothstep( .3, .95, g3.b * .5 + g1.b * .35 + g2.b * .25 ) ), 0., 1. ), wScuff = g1.g * smoothstep( .3, .7, g2.r ), wEdge = smoothstep( .45, .95, vWear.x * ( .45 + .5 * g1.r + .6 * g1.g ) );
diffuseColor.rgb *= mix( vec3( 1. ), vec3( .60, .57, .53 ), wDirt * .62 );
#if WORN == 1
diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * .86 + .012, clamp( wEdge * .7 + wScuff * .35, 0., 1. ) );
#elif WORN == 2
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .42, .42, .43 ), wEdge * .8 );
#endif
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .80, .79, .77 ), wChalk * .42 );
#endif
`;
K.roughnessmap_fragment += `
#ifdef WORN
roughnessFactor = clamp( roughnessFactor + ( g1.r - .5 ) * .08 + wScuff * .12 + wDirt * .12, .05, 1. ); roughnessFactor = mix( roughnessFactor, .95, wChalk * .85 );
#if WORN == 2
roughnessFactor = mix( roughnessFactor, .38, wEdge * .8 );
#endif
#endif
`;
K.metalnessmap_fragment += '\n#ifdef WORN\n#if WORN == 2\nmetalnessFactor = mix( metalnessFactor, .85, wEdge * .8 );\n#endif\nmetalnessFactor *= 1. - wChalk;\n#endif\n';
K.aomap_fragment += '\n#ifdef WORN\nreflectedLight.indirectDiffuse *= vWear.w; reflectedLight.indirectSpecular *= .25 + .75 * vWear.w;\n#endif\n';
// Block walls with real depth: look into the joints from the side and the near edge hides them. The height is in the blue of the roughness picture; the joints are about a centimetre deep.
for (const [k, a] of [['map_fragment', 'map, vMapUv'], ['normal_fragment_maps', 'normalMap, vNormalMapUv'], ['roughnessmap_fragment', 'roughnessMap, vRoughnessMapUv'], ['aomap_fragment', 'aoMap, vAoMapUv']]) { if (!K[k].includes(`texture2D( ${a} )`)) throw new Error('three.js changed: ' + k); K[k] = K[k].replaceAll(`texture2D( ${a} )`, `texture2D( ${a} + DEEPER )`); }
K.map_fragment = `
#ifdef DEEP
vec2 deeper = vec2( 0. ); { float far = length( vViewPosition ), near = 1. - smoothstep( 9., 15., far ); if ( near > 0. ) {
vec3 N = normalize( vNormal ), V = vViewPosition / far, e1 = -dFdx( vViewPosition ), e2 = -dFdy( vViewPosition ); vec2 s1 = dFdx( vMapUv ), s2 = dFdy( vMapUv ); vec3 c1 = cross( e2, N ), c2 = cross( N, e1 ), T = c1 * s1.x + c2 * s2.x, B = c1 * s1.y + c2 * s2.y; float big = inversesqrt( max( max( dot( T, T ), dot( B, B ) ), 1e-20 ) );
vec2 go = -vec2( dot( T, V ), dot( B, V ) ) * big / max( abs( dot( N, V ) ), .22 ) * .5 * .011 * near / 12.; float was = 0.;
for ( int i = 0; i < 12; i ++ ) { float low = 1. - textureGrad( roughnessMap, vMapUv + deeper, s1, s2 ).b, t = float( i ) / 12.; if ( low <= t ) { float over = t - low, under = was; deeper -= go * over / max( over + under, 1e-4 ); break; } was = low - t; deeper += go; }
} }
#define DEEPER deeper
#else
#define DEEPER 0.
#endif
` + K.map_fragment;
// One lamp in the dark (client/night.js). Whatever the room would have looked like turns to moonlight; the lamp is worked out here, with her shadow in it. Anything that shines red stays on: exit signs do.
K.opaque_fragment = `
#if defined( STANDARD ) && defined( USE_ENVMAP )
if ( night > 0. ) { vec3 nw = worldAt(), nn = inverseTransformDirection( geometryNormal, viewMatrix ), nd = lampAt - nw; float nr = length( nd ), off = night * smoothstep( nightTo - .6, nightTo, 5.5 * floor( length( nw.xz - lampAt.xz ) / 5.5 ) + 5.5 ); nd /= nr; float ns = 1.;
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
{ DirectionalLightShadow q = directionalLightShadows[ 0 ]; if ( receiveShadow ) ns = getShadow( directionalShadowMap[ 0 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 0 ] ); }
#endif
float cone = smoothstep( .80, .955, nd.y ), low = length( nw.xz - lampAt.xz ); vec3 pool = vec3( 1., .78, .50 ) * ( 88. * cone * max( dot( nn, nd ), 0. ) * ns / ( nr * nr ) + .30 * exp( -low / 5.5 ) * ( .75 - .35 * nn.y ) );
vec3 dark = outgoingLight * vec3( .034, .052, .094 ) + diffuseColor.rgb * pool * .3183 + totalEmissiveRadiance * step( totalEmissiveRadiance.b * 4., totalEmissiveRadiance.r ); outgoingLight = mix( outgoingLight, dark, off ); }
#endif
` + K.opaque_fragment;
THREE.MeshStandardMaterial.prototype.onBeforeCompile = lit;
export async function volume(file) {
  const b = await (await fetch(file)).arrayBuffer(), h = new Float32Array(b, 0, 9), [nx, ny, nz] = h, n = nx * ny * nz * 4, tex = (i) => { const t = new THREE.Data3DTexture(new Uint16Array(b, 36 + i * n * 2, n), nx, ny, nz); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  return { r: tex(0), g: tex(1), b: tex(2), min: new THREE.Vector3(h[3], h[4], h[5]), span: new THREE.Vector3(h[6], h[7], h[8]) };
}
// Everything a place needs to light what's in it.
export function enter(p) { const v = p.volume; LIT.giOn.value = v ? 1 : 0; if (v) { LIT.giGain.value = p.gain ?? 1; LIT.giR.value = v.r; LIT.giG.value = v.g; LIT.giB.value = v.b; LIT.giMin.value.copy(v.min); LIT.giSpan.value.copy(v.span); } LIT.boxOn.value = p.room ? 1 : 0; if (p.room) { LIT.boxMin.value.set(...p.room.min); LIT.boxMax.value.set(...p.room.max); LIT.boxAt.value.set(...p.room.at); } }
// Take the six pictures reflections are made from.
export function picture(renderer, scene, at, hide = []) { const was = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; }); const rt = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: false }), c = new THREE.CubeCamera(0.1, 90, rt); c.position.set(...at); const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; c.update(renderer, scene); renderer.toneMapping = tone; hide.forEach((o, i) => { o.visible = was[i]; }); const pm = new THREE.PMREMGenerator(renderer), e = pm.fromCubemap(rt.texture).texture; rt.dispose(); return e; }
