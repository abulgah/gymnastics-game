// Traces the gym's light in Blender: node tools/lightmap.mjs export <dir>, then
//   blender -b --factory-startup -P tools/lightmap.py -- <dir> [size] [samples]     (needs: pip install xatlas numpy pillow)
// Run it after moving walls, lamps, mats or anything big.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; const { chromium } = createRequire('/')('playwright');
const dir = process.argv[3] ?? 'bake', port = 8612, srv = spawn(process.execPath, ['server.mjs'], { env: { ...process.env, PORT: port }, stdio: 'ignore' }); fs.mkdirSync(dir, { recursive: true });
try {
  await new Promise((r) => setTimeout(r, 700)); const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 64, height: 36 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:${port}/?test&nobake`); await p.waitForFunction(() => window.__game, null, { timeout: 120000 }); await p.waitForTimeout(2500);
  const out = await p.evaluate(async () => {
    const THREE = await import('three'), g = window.__game; g.go(0.01); g.use('floor'); for (const n of ['beam', 'bars', 'tramp']) g.plays[n].kit.updateMatrixWorld(true); g.gym.root.updateMatrixWorld(true);
    const seen = new Map(), mats = [], pic = (t) => { const k = document.createElement('canvas'); k.width = k.height = 16; const x = k.getContext('2d'); x.drawImage(t.image, 0, 0, 16, 16); const d = x.getImageData(0, 0, 16, 16).data, s = [0, 0, 0]; for (let i = 0; i < 1024; i += 4) for (let j = 0; j < 3; j++) s[j] += (d[i + j] / 255) ** 2.2 / 256; return s; };
    const mean = (m) => { if (!seen.has(m)) { const t = m.map?.image?.width ? pic(m.map) : [1, 1, 1], e = m.emissiveMap?.image?.width ? pic(m.emissiveMap) : [1, 1, 1], k = (m.emissiveIntensity ?? 0) * (m.userData.power ?? 1); seen.set(m, mats.length); mats.push({ c: [m.color.r * t[0], m.color.g * t[1], m.color.b * t[2]], e: m.emissive ? [m.emissive.r * e[0] * k, m.emissive.g * e[1] * k, m.emissive.b * e[2] * k] : [0, 0, 0], metal: m.metalness ?? 0 }); } return seen.get(m); };
    const pos = [], tri = [], V = new THREE.Vector3(), M = new THREE.Matrix4(), I4 = new THREE.Matrix4(), put = (o, mx) => { const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, m = mean(o.material); for (let i = 0; i < n; i++) { V.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(mx); pos.push(V.x, V.y, V.z); if (i % 3 === 2) tri.push(m); } return n; };
    const sizes = g.fixed.map((o) => put(o, o.matrixWorld)), own = tri.length, sky = [], people = g.hub.people.map((q) => q.m.root), walk = (o) => {
      if (people.includes(o) || g.fixed.includes(o) && !o.children.length || !o.visible) return; const m = o.material;
      if (o.isMesh && !g.fixed.includes(o) && !o.isSkinnedMesh && !o.isReflector && m.color && !m.isShaderMaterial && !m.transparent) { const a = tri.length; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I4); put(o, M.multiplyMatrices(o.matrixWorld, I4)); } else put(o, o.matrixWorld); if (m.userData.power && m.emissiveMap) sky.push([a, tri.length]); }
      o.children.forEach(walk); };
    walk(g.gym.root); for (const n of ['beam', 'bars', 'tramp']) walk(g.plays[n].kit);
    const { SUN } = await import('/hall.js'), f = new Uint8Array(new Float32Array(pos).buffer); let s = ''; for (let i = 0; i < f.length; i += 30000) s += String.fromCharCode(...f.subarray(i, i + 30000));
    return { info: { sizes, own, sky, mats, tri, sun: SUN.toArray() }, pos: btoa(s) };
  });
  fs.writeFileSync(path.join(dir, 'pos.f32'), Buffer.from(out.pos, 'base64')); fs.writeFileSync(path.join(dir, 'scene.json'), JSON.stringify(out.info)); console.log(out.info.sizes.length, 'surfaces,', out.info.own, 'triangles to light,', out.info.tri.length, 'in all'); await b.close();
} finally { srv.kill(); }
