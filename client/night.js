// Nine at night, and every light in the gym is off except one. The switch itself is in light.js (`night`): it darkens whatever the room's light left on a surface to moonlight,
// and lays one warm pool under the lamp. Lights up, and they come back on a bank at a time, outward from her.
import * as THREE from 'three'; import { LIT } from './light.js'; import * as sound from './sound.js';
const REACH = 46, BANK = 5.5;
export class Night {
  constructor(gym) {
    this.root = gym.root; this.key = gym.key; this.on = false; this.wave = 0; this.bank = 0; const g = this.kit = new THREE.Group(); g.visible = false; this.root.add(g);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.2, 4.8) })); bulb.rotation.x = Math.PI / 2; g.add(bulb);
    // The beam, and the dust in it.
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 3.3, 7.1, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying float h, e; void main(){ h = uv.y; vec4 m = modelViewMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); e = abs(dot(n, normalize(-m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float h, e; void main(){ gl_FragColor = vec4(vec3(1., .80, .52) * pow(e, 2.2) * pow(h, 1.7) * .085, 1.); }' })); beam.position.y = -3.55; beam.renderOrder = 5; g.add(beam);
    const n = 90, p = new Float32Array(n * 3); let s = 7; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const y = r() * 6.6, a = r() * 6.28, d = Math.sqrt(r()) * (0.3 + 0.41 * y); p.set([Math.cos(a) * d, -y - 0.2, Math.sin(a) * d], i * 3); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.dust = new THREE.Points(G, new THREE.PointsMaterial({ color: '#ffdfae', size: 0.008, transparent: true, opacity: 0.3, depthWrite: false })); g.add(this.dust);
    // What shines by itself, and so would go on shining: the picture outside the doors and the daylight in the air.
    this.own = []; this.root.traverse((o) => { if (o.parent === g || !o.isMesh) return; const m = o.material; if (m.isMeshBasicMaterial && m.map) this.own.push([m, m.color.clone()]); else if (m.isShaderMaterial && m.transparent && o.renderOrder === 5) (this.air ??= []).push(o); });
  }
  // The lamp hangs over (x, z).
  fall(x, z) { this.on = true; this.up = false; this.wave = 0; LIT.night.value = 1; LIT.nightTo.value = 0; LIT.lampAt.value.set(x, 7.3, z); this.kit.position.set(x, 7.3, z); this.kit.visible = true; this.was ??= [this.key.position.clone(), this.key.target.position.clone()]; this.aim(); this.shine(0.035); for (const o of this.air ?? []) o.visible = false; }
  aim() { const l = LIT.lampAt.value; this.key.position.set(l.x + 0.05, 12, l.z + 0.4); this.key.target.position.set(l.x, 0, l.z); this.key.target.updateMatrixWorld(); }
  // Outside it goes blue as well as dark.
  shine(k) { const b = 1 - k; for (const [m, c] of this.own) m.color.setRGB(c.r * k * (1 - 0.75 * b), c.g * k * (1 - 0.55 * b), c.b * k); }
  // Somebody finds the switch.
  lift(now = false) { if (!this.on) return; if (now) return this.day(); this.up = true; this.bank = -1; }
  day() { this.on = this.up = false; LIT.night.value = 0; this.kit.visible = false; this.shine(1); for (const o of this.air ?? []) o.visible = true; if (this.was) { this.key.position.copy(this.was[0]); this.key.target.position.copy(this.was[1]); this.key.target.updateMatrixWorld(); this.was = null; this.dawn?.(); } }
  step(dt) {
    if (!this.on) return; this.dust.rotation.y += dt * 0.025; this.dust.position.y = 0.12 * Math.sin((this.t = (this.t ?? 0) + dt) * 0.21); if (!this.up) return this.aim();
    this.wave += dt * 17; const b = Math.floor(this.wave / BANK); if (b !== this.bank && b < 6) { this.bank = b; sound.hit('board', 0.3 - 0.04 * b, 0.55); } LIT.nightTo.value = this.wave; this.shine(Math.min(1, 0.035 + this.wave / 30)); if (this.wave > REACH) this.day();
  }
}