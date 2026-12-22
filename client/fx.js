// Chalk, and sparks when the spotlight is on her. One cloud of soft dots.
import * as THREE from 'three'; const N = 260;
export class Fx {
  constructor(scene) {
    this.p = Array.from({ length: N }, () => ({ life: 0, max: 1, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0 })); this.n = 0; const g = this.geo = new THREE.BufferGeometry(); for (const [k, w] of [['position', 3], ['tint', 4], ['size', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * w), w));
    this.dots = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 tint; attribute float size; varying vec4 c; void main(){ c=tint; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=size*900./-m.z; }', fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d); gl_FragColor=vec4(c.rgb,c.a*a*a); }' })); this.dots.frustumCulled = false; scene.add(this.dots);
  }
  add(at, v, life, size, tint, grow = 0, fall = 0) { const p = this.p[this.n = (this.n + 1) % N]; Object.assign(p, { life, max: life, x: at.x, y: at.y, z: at.z, vx: v[0], vy: v[1], vz: v[2], s: size, tint, g: grow, fall }); }
  puff(at, n = 12, f = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = (0.3 + Math.random() * 0.8) * f; this.add(at, [Math.cos(a) * r, 0.12 + Math.random() * 0.35 * f, Math.sin(a) * r], 0.5 + Math.random() * 0.6, 0.05 + Math.random() * 0.06, [1, 0.99, 0.96, 0.2], 0.3); } }
  spark(at) { this.add(at, [(Math.random() - 0.5) * 0.5, (Math.random() - 0.3) * 0.5, (Math.random() - 0.5) * 0.5], 0.45 + Math.random() * 0.35, 0.03 + Math.random() * 0.025, [1, 0.76 + Math.random() * 0.2, 0.3, 0.95], 0, 1.2); }
  step(dt) { const a = this.geo.attributes; this.p.forEach((p, i) => { if (p.life > 0) { p.life -= dt; const d = Math.exp(-dt * 2.4); p.vx *= d; p.vz *= d; p.vy = p.vy * d - (p.fall ?? 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } const k = Math.max(0, p.life / p.max); a.position.setXYZ(i, p.x, k ? p.y : -9, p.z); a.size.setX(i, k ? p.s + p.g * (1 - k) : 0); const t = p.tint ?? [0, 0, 0, 0]; a.tint.setXYZW(i, t[0], t[1], t[2], t[3] * k); }); for (const k in a) a[k].needsUpdate = true; }
}
