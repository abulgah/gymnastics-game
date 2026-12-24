// If a graphics card refuses one of her materials, she gets a plain one instead of not being drawn, and the card's reason is shown.
// F9 switches the plain look on and off by hand and says what was found.
import * as THREE from 'three';
export class Rescue {
  constructor(renderer, scene, cam, girl) {
    this.r = renderer; this.scene = scene; this.cam = cam; this.girl = girl; this.gl = renderer.getContext(); this.found = []; this.plain = false; this.fine = new Map();
    renderer.debug.onShaderError = (gl, program, vs, fs) => { const why = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].map((s) => (s ?? '').trim()).filter(Boolean).join(' / ').slice(0, 400) || 'no reason given'; this.refused(program, why); };
    renderer.domElement.addEventListener('webglcontextlost', () => this.tell('The graphics card stopped drawing the game. Reload the page.', true));
    addEventListener('keydown', (e) => { if (e.code !== 'F9' || e.repeat) return; e.preventDefault(); this.dress(!this.plain); this.tell(this.plain ? 'Simple look on.' : 'Detailed look on.'); });
  }
  refused(program, why) {
    const hit = []; this.scene.traverse((o) => { if (o.isMesh && !Array.isArray(o.material) && this.r.properties.get(o.material).currentProgram?.program === program) hit.push(o); });
    this.found.push(`${hit[0]?.material.name || hit[0]?.name || 'a material'}: ${why}`); console.error('Material refused:', this.found.at(-1)); for (const o of hit) if (o.isSkinnedMesh) this.swap(o, o.material.userData.simple ? 2 : 1); if (hit.some((o) => o.isSkinnedMesh)) this.tell('Your graphics card refused part of her detailed look, so she has a simpler one.');
  }
  // 1: lit but simple. 2: no lighting at all, which every card can draw.
  swap(o, level) {
    const m = this.fine.get(o) ?? o.material; if (!this.fine.has(o)) this.fine.set(o, m); const u = m.userData.u, p = new (level > 1 ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: m.map ?? null, side: m.side, transparent: m.transparent, alphaTest: m.alphaTest, depthWrite: m.depthWrite, opacity: m.opacity });
    p.name = m.name; p.userData = { ...m.userData, simple: level }; p.color = m.name === 'suit' && u ? u.uA.value : m.name === 'eye' ? new THREE.Color('#efe9e2') : m.color; /* the same colour object, so the Locker still changes it */ o.material = p;
  }
  dress(plain) { this.plain = plain; for (const o of Object.values(this.girl.parts)) { if (plain) this.swap(o, 1); else if (this.fine.has(o)) { o.material = this.fine.get(o); this.fine.delete(o); } } }
  card() { const e = this.gl.getExtension('WEBGL_debug_renderer_info'); return e ? this.gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; }
  tell(line, stay = false) {
    let b = document.getElementById('rescue'); if (!b) { b = document.createElement('div'); b.id = 'rescue'; b.setAttribute('role', 'status'); b.style.cssText = 'position:fixed;left:12px;bottom:12px;max-width:min(460px,90vw);padding:12px 14px;background:#0d1730ee;color:#fff;font:14px/1.4 system-ui,sans-serif;border-left:4px solid #ffc233;z-index:99;user-select:text;overflow-wrap:anywhere'; document.body.append(b); }
    b.textContent = `${line} Graphics card: ${this.card()}. ${this.found.length ? 'Found: ' + this.found.slice(0, 3).join(' | ') : 'No errors reported.'} (F9 switches her look)`; clearTimeout(this.timer); if (!stay) this.timer = setTimeout(() => b.remove(), 20000);
  }
}
