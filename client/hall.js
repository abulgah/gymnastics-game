// The building: roof, skylights, trusses, windows and lamps, and the equipment nobody is using just now.
// Sizes are metres. The light in here is traced once by tools/lightmap.mjs, so anything moved here needs a new bake.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { KIT_AT, ROOM } from '/shared/hub.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), HALF = Math.PI / 2;
const std = (color, roughness = 0.6, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
// Where daylight comes in. gym.js, the light bake and the sun all read these.
export const SKY = [{ x0: -26, x1: -14, z0: -12.5, z1: -2.5 }, { x0: -3, x1: 11, z0: -13, z1: -2.5 }];
export const SUN = V(-4, -12, -9).normalize();
export const ARCH = { x: -20, w: 9.2, sill: 2.3, spring: 3.5, top: 7.1 };
const HIGH = { x0: -9.6, x1: 17.4, y0: 5.55, y1: 7.15, n: 9 };

// Collects shapes by material and hands back one mesh for each, so a roof full of steel is a few draw calls.
export class Batch {
  constructor(root, { thin = false, cast = true } = {}) { Object.assign(this, { root, thin, cast }); this.bins = new Map(); }
  put(geo, mat, x = 0, y = 0, z = 0, r) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)));
    g.translate(x, y, z);
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push(g);
  }
  tube(mat, a, b, r, n = 8) {
    const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r, r, d.length(), n, 1, true).toNonIndexed();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    this.put(g, mat, ...a.clone().add(b).multiplyScalar(0.5).toArray());
  }
  box(mat, w, h, d, x, y, z, round = 0, r) {
    this.put(round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), mat, x, y, z, r);
  }
  done() {
    for (const [mat, list] of this.bins) {
      const m = new THREE.Mesh(mergeGeometries(list), mat);
      m.castShadow = this.cast; m.receiveShadow = true; m.userData.thin = this.thin; m.userData.whole = true; this.root.add(m);
    }
  }
}

// Profiled steel sheet, folded for real so it catches the light rib by rib. Faces down.
function deck(x0, x1, z0, z1, y) {
  const pitch = 0.3, rise = 0.07, prof = [[0, 0], [0.13, 0], [0.165, rise], [0.265, rise]], pos = [], uv = [], pts = [];
  for (let z = z0; z < z1; z += pitch) for (const [d, h] of prof) if (z + d < z1) pts.push([z + d, y + h]);
  pts.push([z1, y]);
  for (let i = 1; i < pts.length; i++) {
    const [a, ya] = pts[i - 1], [b, yb] = pts[i];
    for (const [x, z, h] of [[x0, a, ya], [x1, a, ya], [x1, b, yb], [x0, a, ya], [x1, b, yb], [x0, b, yb]]) { pos.push(x, h, z); uv.push(x, z); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}

export function archShape(o) {
  const s = new THREE.Path(), h = o.w / 2; s.moveTo(o.x - h, o.sill); s.lineTo(o.x + h, o.sill); s.lineTo(o.x + h, o.spring);
  s.absellipse(o.x, o.spring, h, o.top - o.spring, 0, Math.PI, false); s.lineTo(o.x - h, o.sill); return s;
}

export function hall({ root, canvas, wall, H }) {
  const { x0, x1, z0, z1 } = ROOM, thin = new Batch(root, { thin: true, cast: false }), solid = new Batch(root, { cast: false });
  const white = std('#eef0ef', 0.5), sheet = std('#c9ced1', 0.5, { metalness: 0.15 }), red = std('#c5371f', 0.42), frame = std('#c9a272', 0.5);

  // Back wall, cut out for the arched window and the row of high ones. The holes have real depth.
  const face = new THREE.Shape([[x0, 0], [x1, 0], [x1, H], [x0, H]].map(([x, y]) => new THREE.Vector2(x, y)));
  face.holes.push(archShape(ARCH));
  const step = (HIGH.x1 - HIGH.x0) / HIGH.n, panes = [];
  for (let i = 0; i < HIGH.n; i++) panes.push([HIGH.x0 + i * step + 0.18, HIGH.x0 + (i + 1) * step - 0.18]);
  for (const [a, b] of panes) face.holes.push(new THREE.Path([[a, HIGH.y0], [b, HIGH.y0], [b, HIGH.y1], [a, HIGH.y1]].map(([x, y]) => new THREE.Vector2(x, y))));
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(face, { depth: 0.42, bevelEnabled: false, curveSegments: 40 }), wall);
  back.position.z = z0 - 0.42; back.receiveShadow = true; root.add(back);
  // Timber window frames.
  const Z = z0 - 0.2, bar = (a, b, y0, y1, d = 0.1) => thin.box(frame, b - a, y1 - y0, d, (a + b) / 2, (y0 + y1) / 2, Z);
  const L = ARCH.x - ARCH.w / 2, arcY = (x) => ARCH.spring + (ARCH.top - ARCH.spring) * Math.sqrt(Math.max(0, 1 - ((x - ARCH.x) / (ARCH.w / 2)) ** 2));
  for (let i = 0; i <= 8; i++) { const x = L + (ARCH.w * i) / 8; bar(x - 0.035, x + 0.035, ARCH.sill, Math.max(ARCH.spring, arcY(x)), i % 2 ? 0.08 : 0.13); }
  for (const y of [ARCH.sill + 0.04, 3.5, 4.7, 5.9]) { const w = y <= ARCH.spring ? ARCH.w / 2 : (ARCH.w / 2) * Math.sqrt(1 - ((y - ARCH.spring) / (ARCH.top - ARCH.spring)) ** 2); bar(ARCH.x - w, ARCH.x + w, y - 0.035, y + 0.035); }
  for (let i = 0; i < 40; i++) { const p = (k) => { const a = (Math.PI * k) / 40; return V(ARCH.x + Math.cos(a) * (ARCH.w / 2 - 0.04), ARCH.spring + Math.sin(a) * (ARCH.top - ARCH.spring - 0.04), Z); }; thin.tube(frame, p(i), p(i + 1), 0.06, 6); }
  for (const [a, b] of panes) { for (const x of [a + 0.03, (a + b) / 2, b - 0.03]) bar(x - 0.03, x + 0.03, HIGH.y0, HIGH.y1); for (const y of [HIGH.y0 + 0.03, HIGH.y1 - 0.03]) bar(a, b, y - 0.03, y + 0.03); }
  // What's outside: a photographed park, bright and out of focus the way it is from indoors.
  const view = new THREE.TextureLoader().load('assets/oaks.jpg'); view.colorSpace = THREE.SRGBColorSpace; view.wrapS = THREE.RepeatWrapping; view.repeat.set(0.44, 0.3); view.offset.set(0.12, 0.45);
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 6, 10), std('#000', 1, { emissive: '#f4f8ff', emissiveMap: view, emissiveIntensity: 1.9 })); outside.material.userData.power = 2;
  outside.position.set((x0 + x1) / 2, 4.6, z0 - 2.6); outside.userData.thin = true; root.add(outside);

  // The roof: folded sheet with two holes in it.
  const cutZ = [Math.min(...SKY.map((s) => s.z0)), Math.max(...SKY.map((s) => s.z1))], roof = [];
  roof.push([x0, x1, z0, cutZ[0]], [x0, x1, cutZ[1], z1]);
  let x = x0; for (const s of SKY) { roof.push([x, s.x0, ...cutZ], [s.x0, s.x1, cutZ[0], s.z0], [s.x0, s.x1, s.z1, cutZ[1]]); x = s.x1; } roof.push([x, x1, ...cutZ]);
  for (const [a, b, c, d] of roof) if (b - a > 0.05 && d - c > 0.05) solid.put(deck(a, b, c, d, H), sheet);
  // Skylights: a white well, glazing bars, and the sky.
  const clouds = canvas(1024, 1024, (g, w, h) => {
    const a = g.createLinearGradient(0, 0, w * 0.4, h); a.addColorStop(0, '#6fa8e4'); a.addColorStop(1, '#b4d6f5'); g.fillStyle = a; g.fillRect(0, 0, w, h);
    let s = 17; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let c = 0; c < 15; c++) { const cx = r() * w, cy = r() * h, S = 60 + r() * 130; for (let i = 0; i < 46; i++) { const px = cx + (r() - 0.5) * S * 3, py = cy + (r() - 0.5) * S, q = S * (0.2 + r() * 0.5), e = g.createRadialGradient(px, py, 0, px, py, q); e.addColorStop(0, 'rgba(255,255,255,.26)'); e.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = e; g.fillRect(px - q, py - q, q * 2, q * 2); } }
  });
  const sky = std('#000', 1, { emissive: '#ffffff', emissiveMap: clouds, emissiveIntensity: 1.25 }); sky.userData.power = 2.6;
  for (const s of SKY) {
    const w = s.x1 - s.x0, d = s.z1 - s.z0, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2, up = 1.15;
    for (const k of [-1, 1]) { solid.box(white, w + 0.24, up + 0.1, 0.12, cx, H + up / 2 - 0.02, cz + k * (d / 2 + 0.06)); solid.box(white, 0.12, up + 0.1, d, cx + k * (w / 2 + 0.06), H + up / 2 - 0.02, cz); }
    const nx = Math.round(w / 1.55), nz = Math.round(d / 2.6);
    for (let i = 0; i <= nx; i++) thin.box(white, 0.07, 0.16, d, s.x0 + (w * i) / nx, H + up, cz);
    for (let i = 0; i <= nz; i++) thin.box(white, w, 0.1, 0.07, cx, H + up, s.z0 + (d * i) / nz);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.2, d + 0.2).rotateX(HALF), sky); m.position.set(cx, H + up + 0.12, cz); m.userData.thin = m.userData.sky = true; root.add(m);
  }

  // Three-chord trusses, wall to wall, on white posts.
  for (let i = 0; i < 9; i++) {
    const tx = -28.2 + i * 5.5, a = z0 + 0.12, b = z1 - 0.12, yt = H - 0.14, yb = H - 1.15, n = 20, dz = (b - a) / n, s = 0.46;
    for (const k of [-1, 1]) thin.tube(red, V(tx + k * s, yt, a), V(tx + k * s, yt, b), 0.058, 10);
    thin.tube(red, V(tx, yb, a), V(tx, yb, b), 0.07, 10);
    for (let j = 0; j < n; j++) {
      const p = a + j * dz, m = p + dz / 2;
      for (const k of [-1, 1]) { thin.tube(red, V(tx + k * s, yt, p), V(tx, yb, m), 0.027, 6); thin.tube(red, V(tx, yb, m), V(tx + k * s, yt, p + dz), 0.027, 6); }
      thin.tube(red, V(tx - s, yt, p), V(tx + s, yt, p), 0.022, 6); thin.tube(red, V(tx - s, yt, p), V(tx + s, yt, p + dz), 0.018, 6);
    }
    // Pairs of flat lamps hang just under the bottom chord.
  }
  const lamp = std('#fff', 1, { emissive: '#fff1dc', emissiveIntensity: 2.6 }), case_ = std('#dfe2e4', 0.4, { metalness: 0.3 });
  lamp.userData.power = 2.6;
  for (let i = 0; i < 9; i++) for (const z of [-15.2, -9.6, -4, 1.6, 6.2]) {
    const tx = -28.2 + i * 5.5; for (const k of [-0.2, 0.2]) { thin.box(case_, 0.34, 0.05, 1.24, tx + k, 6.84, z); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.18).rotateX(HALF), lamp); m.position.set(tx + k, 6.812, z); m.userData.thin = true; root.add(m); }
  }
  // Perforated sound panels between the trusses, where there's roof above them.
  const holes = canvas(128, 128, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#6d7072'; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { g.beginPath(); g.arc(16 + a * 32, 16 + b * 32, 8, 0, 7); g.fill(); } }); holes.wrapS = holes.wrapT = THREE.RepeatWrapping;
  const perf = std('#dfe1df', 0.7, { map: holes });
  const baffle = (a, b, cx) => { const g = new THREE.BoxGeometry(1.5, 0.06, b - a), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) * 4, P.getZ(i) * 4); solid.put(g, perf, cx, H - 0.5, (a + b) / 2); };
  for (let i = 0; i < 8; i++) { const cx = -25.45 + i * 5.5, over = SKY.find((s) => cx > s.x0 - 1 && cx < s.x1 + 1); if (over) baffle(over.z1 + 0.5, z1 - 0.5, cx); else baffle(z0 + 0.5, z1 - 0.5, cx); }

  // White acoustic lining above the pads, in tall panels with shadow gaps.
  const lining = std('#d5d8da', 0.8);
  for (let i = 0; i < 24; i++) solid.box(lining, 1.04, 2.9, 0.05, x1 - 0.03, 3.62, z0 + 0.62 + i * 1.12, 0, [0, HALF, 0]);
  const kit = new Batch(root, { thin: true }); equip({ thin: kit, solid, canvas, white, red, root });
  thin.done(); solid.done(); kit.done();
}

// Stock equipment, set out along the front of the hall. shared/hub.js says where, so she walks round it.
function equip({ thin, solid, canvas, white, red, root }) {
  const steel = std('#c4c9cf', 0.25, { metalness: 0.92 }), beech = std('#cfa36c', 0.5), cream = std('#e6d9b0', 0.55), cover = std('#b8242b', 0.5), blue = std('#2453a8', 0.55), black = std('#22252b', 0.6), rope = std('#d8c7a0', 0.9);
  const big = new Batch(root), at = (id) => KIT_AT[id];
  const mat = (w, h, d, x, y, z, m = cover, side = cream) => { big.box(m, w, h * 0.5, d, x, y + h * 0.75, z, 0.03); big.box(side, w - 0.006, h * 0.5, d - 0.006, x, y + h * 0.25, z, 0.02); };
  { // Parallel bars.
    const [x, z] = at('pbars'); mat(5, 0.2, 2.6, x, 0, z, blue, blue);
    for (const k of [-1, 1]) { thin.box(beech, 3.5, 0.055, 0.045, x, 1.95, z + k * 0.24, 0.02); for (const s of [-1, 1]) { thin.tube(steel, V(x + s * 1.15, 1.1, z + k * 0.24), V(x + s * 1.15, 1.93, z + k * 0.24), 0.02, 12); thin.tube(red, V(x + s * 1.15, 0.24, z + k * 0.24), V(x + s * 1.15, 1.2, z + k * 0.24), 0.036, 14); } }
    for (const s of [-1, 1]) thin.box(red, 0.1, 0.07, 1.1, x + s * 1.15, 0.25, z, 0.015); for (const k of [-1, 1]) thin.box(red, 2.4, 0.06, 0.09, x, 0.25, z + k * 0.46, 0.015);
  }
  { // Rings on their tall frame.
    const [x, z] = at('rings'), top = 5.75; mat(4, 0.2, 2.2, x, 0, z, blue, blue);
    for (const s of [-1, 1]) { thin.tube(red, V(x + s * 1.5, 0.05, z), V(x + s * 1.1, 4.9, z), 0.055, 14); thin.tube(red, V(x + s * 1.1, 4.9, z), V(x + s * 0.55, top, z), 0.05, 14); thin.tube(steel, V(x + s * 1.1, 4.9, z), V(x + s * 2.2, 0.03, z + 1.35), 0.006, 6); thin.tube(steel, V(x + s * 1.1, 4.9, z), V(x + s * 2.2, 0.03, z - 1.35), 0.006, 6); thin.box(black, 0.34, 0.05, 0.34, x + s * 1.5, 0.03, z, 0.02);
      thin.tube(steel, V(x + s * 0.25, top, z), V(x + s * 0.25, 3.5, z), 0.005, 6); thin.box(rope, 0.035, 0.6, 0.006, x + s * 0.25, 3.22, z); thin.put(new THREE.TorusGeometry(0.105, 0.014, 12, 40), beech, x + s * 0.25, 2.82, z); }
    thin.tube(red, V(x - 0.55, top, z), V(x + 0.55, top, z), 0.05, 14);
  }
  { // Pommel horse.
    const [x, z] = at('pommel'); thin.put(new THREE.CapsuleGeometry(0.175, 1.25, 10, 28), std('#8d5a35', 0.55), x, 1.0, z, [0, 0, HALF]);
    for (const s of [-1, 1]) { thin.put(new THREE.TorusGeometry(0.11, 0.017, 12, 24, Math.PI), beech, x + s * 0.21, 1.17, z, [0, HALF, 0]); thin.tube(steel, V(x + s * 0.32, 0.9, z), V(x + s * 0.55, 0.04, z + 0.36), 0.027, 12); thin.tube(steel, V(x + s * 0.32, 0.9, z), V(x + s * 0.55, 0.04, z - 0.36), 0.027, 12); thin.box(black, 0.09, 0.05, 0.9, x + s * 0.55, 0.03, z, 0.015); }
  }
  { // Vaulting boxes, drilled beech, one with a padded top.
    const [x, z] = at('boxes'), drilled = canvas(512, 256, (g, w, h) => { g.fillStyle = '#d6ab70'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(120,76,34,${0.05 + (i % 5) * 0.02})`; g.beginPath(); const y = (i * 53) % h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 6, w * 0.7, y - 6, w, y + 3); g.stroke(); } g.fillStyle = '#2a1a0c'; for (let a = 0; a < 8; a++) for (const b of [64, 192]) { g.beginPath(); g.arc(32 + a * 64, b, 9, 0, 7); g.fill(); } }), ply = std('#fff', 0.5, { map: drilled });
    for (const [dx, n] of [[0, 4], [1.5, 2]]) { for (let i = 0; i < n; i++) big.box(ply, 1.25 - i * 0.03, 0.265, 0.72 - i * 0.03, x + dx, 0.135 + i * 0.27, z, 0.012); big.box(cover, 1.2 - n * 0.03, 0.09, 0.7 - n * 0.03, x + dx, 0.045 + n * 0.27, z, 0.035); }
  }
  { // Crash mats, stacked.
    const [x, z] = at('stack'); for (let i = 0; i < 3; i++) mat(2.9, 0.3, 1.9, x + ((i * 7) % 3 - 1) * 0.05, i * 0.305, z, i === 1 ? blue : cover, cream);
  }
  { // Chalk stand.
    const [x, z] = at('chalk'); thin.tube(white, V(x, 0.02, z), V(x, 0.72, z), 0.045, 16); thin.put(new THREE.CylinderGeometry(0.3, 0.2, 0.18, 32), white, x, 0.8, z); thin.put(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 28), black, x, 0.015, z);
    for (let i = 0; i < 5; i++) thin.box(white, 0.09, 0.05, 0.05, x + Math.cos(i * 1.3) * 0.13, 0.9, z + Math.sin(i * 1.3) * 0.13, 0.008, [0.2 * i, i, 0]);
  }
  big.done();
}
