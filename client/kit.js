// The equipment built by tools/equipment.py, and what it's made of. Meshes there are named group|finish; this turns the finishes into materials.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const tl = new THREE.TextureLoader(), wrap = (file, rep = [1, 1], srgb = false) => { const t = tl.load(`assets/${file}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const HUE = { blue: '#45699a', sky: '#6c9cc0', navy: '#2c4468', red: '#a63a34', white: '#dcdcd6', tan: '#b08a5c', black: '#17181b', teal: '#2d7f86', purple: '#5d4a86', gold: '#e6ad55', sign: '#234264', suede: '#cfa878' };
const made = new Map(), pics = {}, pic = (k, ...a) => (pics[k] ??= wrap(k, ...a)), one = 1 / 1.2;
// 1: soft covers that crease, 2: paint that chips down to steel, 3: the rest.
const std = (worn, o, k = 1) => { const m = new THREE.MeshStandardMaterial(o); m.defines = { ...m.defines, WORN: worn, WORN_K: k.toFixed(2) }; return m; }, two = (x, y = x) => new THREE.Vector2(x, y);
const metal = (color, roughness, o = {}) => std(3, { color, roughness, metalness: 0.92, ...o });
function make(name) {
  const [kind, tint] = name.split('_'), color = HUE[tint] ?? '#888';
  switch (kind) {
    case 'vin': return std(1, { color, roughness: 1.35, normalMap: pic('vinyl_nor', [one, one]), roughnessMap: pic('vinyl_arm', [one, one]) });
    case 'trim': return std(1, { color: tint === 'ply' ? '#ffffff' : new THREE.Color(color).multiplyScalar(1.22), map: pic('trim_diff', [1, 1], true), normalMap: pic('trim_nor'), roughnessMap: pic('trim_arm'), normalScale: two(1.1), roughness: 1.1 });
    case 'paint': return std(2, { color: tint === 'navy' ? '#1d2c4a' : tint === 'red' ? '#b3372b' : color, roughness: 0.42, metalness: 0.08 });
    case 'suede': return std(3, { color, roughness: 0.96, normalMap: pic('terry_cloth_nor', [7, 7]), normalScale: two(0.35) }, 0.4);
    case 'carpet': return std(3, { color: '#3a68a6', roughness: 1, normalMap: pic('terry_cloth_nor', [7, 7]) });
    case 'cloth': return std(1, { color, roughness: 0.94, normalMap: pic('terry_cloth_nor', [7, 7]), normalScale: two(0.5) });
    case 'ply': return std(3, { map: pic('veneer_diff', [1.4, 1.4], true), roughness: 0.55 });
    case 'rail': return std(3, { color: '#f0d3a8', map: pic('veneer_diff', [1.4, 1.4], true), roughness: 0.6 }, 0.35);
    case 'rope': return std(3, { color: '#c0a277', roughness: 1 });
    case 'chalk': return std(3, { color: '#e9e8e4', roughness: 1 });
    case 'chrome': return metal('#d4d7db', 0.16); case 'steel': return metal('#a9adb3', 0.38); case 'alu': return metal('#b7bbc0', 0.46); case 'wire': return metal('#8f949b', 0.42);
    case 'rubber': return std(3, { color: '#1b1c1f', roughness: 0.86 });
    case 'sign': return std(3, { color, roughness: 0.5 }, 0.3);
    case 'foam': return std(3, { color, roughness: 0.9 });
    case 'plastic': return std(3, { color, roughness: 0.34 });
    default: return std(3, { color, roughness: 0.6 });
  }
}
export const finish = (name) => { if (!made.has(name)) made.set(name, Object.assign(make(name), { name })); return made.get(name); };
let parts = null;
export const equipment = () => (parts ??= new GLTFLoader().loadAsync('models/equipment.glb').then(({ scene }) => { const L = []; scene.traverse((o) => { if (o.isMesh) L.push(o); }); return L.map((o) => { const [group, mat] = (o.userData.name ?? o.name).split('|'); return { group: group.replace('~', ''), small: group.endsWith('~'), geometry: o.geometry, mat }; }); }));
// Everything in some groups, as meshes. Small hardware throws no shadow: nobody could see it.
export function build(list, groups, into = new THREE.Group()) { for (const p of list) if (groups.includes(p.group)) { const m = new THREE.Mesh(p.geometry, finish(p.mat)); m.name = p.group + ' ' + p.mat; m.castShadow = !p.small && !/^trim/.test(p.mat); m.receiveShadow = true; m.userData.small = p.small; into.add(m); } return into; }
