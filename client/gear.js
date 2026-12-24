import {canvas,stuff} from './gym.js';
import {installRack} from './studio.js';
// The conditioning corner filling up: what the gym fund has bought so far, along the back of the corner. Each tier adds to the last.
// And the weights round her ankles. Where the solid things stand is in shared/hub.js (GEAR_AT).
import * as THREE from 'three'; import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'; import { words } from './rooms.js';
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }), HALF = Math.PI / 2;
const steel = std('#c7ccd4', { metalness: 0.9, roughness: 0.3 }), frame = std('#1c2130', { metalness: 0.6, roughness: 0.42 }), rubber = std('#17181c', { roughness: 0.85 }), wood = std('#c79a62', { roughness: 0.55 }), red = std('#b3262c', { roughness: 0.5 }), blue = std('#2b56b8', { roughness: 0.55 }), gold = std('#d9a53a', { metalness: 0.8, roughness: 0.3 });
const tier = () => { const g = new THREE.Group(), add = (geo, m, x, y, z, r) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); o.castShadow = o.receiveShadow = true; g.add(o); return o; }; return { g, add }; };
const box = (w, h, d, r = 0.015) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), cyl = (r, h, n = 24) => new THREE.CylinderGeometry(r, r, h, n);
// Either side of the locker room door, backs to the wall: x runs along it, z comes out into the gym.
export function gearKit() {
  const root = new THREE.Group(), T = [tier(), tier(), tier(), tier()]; root.userData.tiers = T.map((t) => t.g); for (const t of T) root.add(t.g); T[0].g.position.x = 9.9; let { add } = T[0];
  // 1.5x: dumbbells on a rack, two boxes to jump on, medicine balls.
  for (const y of [0.36, 0.72]) { add(box(1.3, 0.04, 0.32), frame, 0, y, 0, [0.16, 0, 0]); for (let i = 0; i < 5; i++) { const x = -0.5 + i * 0.25, r = 0.05 + i * 0.006; add(cyl(0.014, 0.2, 12), steel, x, y + 0.08, 0, [HALF, 0, 0]); for (const s of [-1, 1]) add(cyl(r, 0.07, 6), rubber, x, y + 0.08, s * 0.1, [HALF, 0, 0]); } } for (const s of [-0.62, 0.62]) add(box(0.06, 0.84, 0.36), frame, s, 0.42, 0);
  installRack(T[0].g, [...T[0].g.children]);
  // Reinforced training blocks, printed on the aisle side only.
  const padded=(w,h,d,y,color,accent)=>{
    const cover=stuff('fabric_leather_02',[1.6,1.2],{plain:true,mat:{color,roughness:.64}});
    add(box(w,h,d,.032),cover,1.35,y,0);
    const map=canvas(512,320,(g,W,H)=>{
      g.strokeStyle=accent; g.lineWidth=7;
      g.beginPath(); g.roundRect(6,8,W-12,H-16,22); g.stroke();
      g.setLineDash([5,4]); g.lineWidth=2; g.strokeStyle='#f4f5ef';
      g.beginPath(); g.roundRect(17,19,W-34,H-38,16); g.stroke();
      g.fillStyle=accent;g.fillRect(48,48,12,H-96);
      g.fillStyle='#f4f5ef';g.font='italic 900 155px Barlow, sans-serif';
      g.fillText(String(Math.round(h*100)),88,225);
      g.font='italic 900 46px Barlow, sans-serif';g.fillText('CM',264,224);
      g.fillStyle='#101722';g.beginPath();g.roundRect(350,123,118,60,25);g.fill();
      g.strokeStyle=accent;g.setLineDash([]);g.stroke();
    });
    add(new THREE.PlaneGeometry(w-.055,h-.055),new THREE.MeshStandardMaterial({map,alphaTest:.45,roughness:.7}),1.35,y,d/2+.001);
  };
  padded(.7,.45,.6,.225,'#193353','#edaf52');
  padded(.6,.30,.5,.6,'#215471','#9adfea');
  for(const [x,z,r,m] of [[2,-.1,.17,red],[2,.28,.14,blue],[2.36,.05,.12,rubber]]){
    add(new THREE.SphereGeometry(r,28,20),m,x,r,z);
    add(new THREE.TorusGeometry(r,.004,6,32),frame,x,r,z,[HALF,0,.22]);
  }
  // 2x: the rig. Posts, a pull-up bar, rings on straps, bands.
  ({ add } = T[1]); for (const x of [3.0, 5.2]) for (const z of [-0.3, 0.75]) add(box(0.08, 2.7, 0.08, 0.006), red, x, 1.35, z); for (const z of [-0.3, 0.75]) { add(box(2.3, 0.08, 0.08, 0.006), red, 4.1, 2.66, z); add(cyl(0.017, 2.2, 16), steel, 4.1, 2.3, z, [0, 0, HALF]); } for (const x of [3.0, 5.2]) for (const y of [0.2, 2.66]) add(box(0.07, 0.07, 1.05, 0.006), red, x, y, 0.22);
  for (const x of [3.85, 4.35]) { add(box(0.03, 0.95, 0.004, 0.001), rubber, x, 2.16, 0.22); add(new THREE.TorusGeometry(0.105, 0.015, 14, 40), wood, x, 1.6, 0.22); } add(box(0.5, 0.04, 0.04, 0.004), red, 4.1, 2.64, 0.22); for (const [i, m] of [red, blue, gold].entries()) { const b = add(new THREE.TorusGeometry(0.2, 0.013, 8, 32), m, 5.2, 1.2, 0.02 + i * 0.16, [0, HALF, 0]); b.scale.set(0.45, 1.5, 1); }
  // 3x: a cable tower and a screen that counts for her.
  ({ add } = T[2]); add(box(0.55, 2.2, 0.5), frame, 6.1, 1.1, 0); for (let i = 0; i < 11; i++) add(box(0.34, 0.055, 0.03), i > 6 ? gold : steel, 6.1, 0.34 + i * 0.075, 0.262); add(cyl(0.05, 0.05, 20), steel, 6.1, 1.98, 0.3, [HALF, 0, 0]); add(cyl(0.006, 0.6, 8), rubber, 6.1, 1.66, 0.33); add(cyl(0.014, 0.34, 12), steel, 6.1, 1.36, 0.33, [0, 0, HALF]);
  add(box(1.5, 0.9, 0.06), frame, 10.9, 2.0, -0.32); const scr = add(new THREE.PlaneGeometry(1.4, 0.8), new THREE.MeshStandardMaterial({ map: words('×3', 700, 400, { bg: '#081427', ink: '#7fe8ff' }), emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.25 }), 10.9, 2.0, -0.285); scr.material.emissiveMap = scr.material.map; root.userData.screen = scr;
  // 5x: the national team's corner. Flags of light, a gold line, and a proper sign.
  ({ add } = T[3]); add(box(4.3, 0.3, 0.05), std('#0b1430', { roughness: 0.4 }), 5.0, 3.1, -0.33); const sign = add(new THREE.PlaneGeometry(4.1, 0.25), new THREE.MeshStandardMaterial({ map: words('OLYMPIC TRAINING FACILITY', 1640, 100, { bg: '#0b1430', ink: '#ffcf5c' }), emissive: '#ffffff', emissiveIntensity: 0.6 }), 5.0, 3.1, -0.3); sign.material.emissiveMap = sign.material.map; add(box(4.3, 0.03, 0.03, 0.004), gold, 5.0, 2.91, -0.32);
  add(box(0.5, 0.5, 1.5, 0.05), rubber, 6.85, 0.28, 0.5); add(box(0.08, 1.15, 0.6), frame, 6.85, 0.75, -0.25, [-0.2, 0, 0]); add(box(0.5, 0.34, 0.04), new THREE.MeshStandardMaterial({ color: '#0a1626', emissive: '#3bd0ff', emissiveIntensity: 0.6 }), 6.85, 1.38, -0.32, [-0.3, 0, 0]);
  return root;
}
export function fit(root, n) { root.userData.tiers.forEach((g, i) => { g.visible = i < n; }); const s = root.userData.screen; if (s && n >= 3 && s.userData.n !== n) { s.userData.n = n; s.material.map = s.material.emissiveMap = words(n > 3 ? '×5' : '×3', 700, 400, { bg: '#081427', ink: n > 3 ? '#ffcf5c' : '#7fe8ff' }); s.material.needsUpdate = true; } }
// Ankle cuffs: a soft band with a strap, on the lower end of each shin, so they go where her legs go.
const CUFF = ['', '#3fa66b', '#2b56b8', '#b3262c'];
export function cuffs(girl) {
  const L = []; girl.root.updateMatrixWorld(true);
  for (const s of 'LR') { const shin = girl.b['shin' + s], foot = girl.b['foot' + s], g = new THREE.Group(), m = std('#fff', { roughness: 0.85 }), len = foot.position.length(), k = 1 / shin.getWorldScale(new THREE.Vector3()).x; g.position.copy(foot.position).multiplyScalar(1 - (0.05 * k) / len); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), foot.position.clone().normalize()); g.scale.setScalar(k);
    const P = [[0.034, -0.036], [0.047, -0.034], [0.054, -0.02], [0.054, 0.02], [0.047, 0.034], [0.034, 0.036]].map(([x, y]) => new THREE.Vector2(x, y)), band = new THREE.Mesh(new THREE.LatheGeometry(P, 36), m), strap = new THREE.Mesh(new THREE.TorusGeometry(0.0545, 0.005, 6, 36), rubber); strap.rotation.x = HALF; strap.scale.z = 1.6; for (const o of [band, strap]) { o.castShadow = true; g.add(o); } shin.add(g); L.push({ g, m }); }
  return (n) => { for (const { g, m } of L) { g.visible = n > 0; if (n) { m.color.set(CUFF[n]); g.scale.y = Math.abs(g.scale.x) * (0.8 + 0.2 * n); } } };
}
