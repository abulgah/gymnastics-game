// Some graphics cards refuse a material that others draw happily, and then she's simply not there: feet marks on the floor and nobody above them.
// This notices, and gives her a plain material instead. It listens for the card's own error, and it also asks the card whether any of her was drawn, because some fail without a word.
// F9 switches the plain look on and off by hand and says what was found.
import * as THREE from 'three';
export class Rescue {
  constructor(renderer, scene, cam, girl) {
    this.r = renderer; this.scene = scene; this.cam = cam; this.girl = girl; this.gl = renderer.getContext(); this.found = []; this.plain = false; this.blank = this.seen = 0; this.trial = null; this.fine = new Map(); this.v = new THREE.Vector3();
    renderer.debug.onShaderError = (gl, program, vs, fs) => { const why = [gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)].map((s) => (s ?? '').trim()).filter(Boolean).join(' / ').slice(0, 400) || 'no reason given'; this.refused(program, why); };
    renderer.domElement.addEventListener('webglcontextlost', () => this.tell('The graphics card stopped drawing the game. Reload the page.', true));
    addEventListener('keydown', (e) => { if (e.code !== 'F9' || e.repeat) return; e.preventDefault(); this.trial = null; this.byHand = true; this.dress(!this.plain); this.tell(this.plain ? 'Simple look on.' : 'Detailed look on.'); });
    this.watch(girl.parts.suit ?? girl.parts.skin);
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
  // Ask the card whether a single point of her was drawn. The answer arrives a few frames later.
  watch(o) {
    const gl = this.gl; if (!o || !gl.createQuery) return; let on = false; this.q = null;
    o.onBeforeRender = () => { if (this.q || this.done || on) return; this.q = gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED, this.q); on = true; };
    o.onAfterRender = () => { if (on) { gl.endQuery(gl.ANY_SAMPLES_PASSED); on = false; this.asked = true; } };
  }
  // Only counts while she's near the middle of the picture and close by.
  inView() { if (!this.girl.root.visible) return false; this.girl.at('chest', this.v); const far = this.v.distanceTo(this.cam.position); this.v.project(this.cam); return far < 9 && Math.abs(this.v.x) < 0.7 && Math.abs(this.v.y) < 0.7 && this.v.z < 1; }
  step(dt) {
    const gl = this.gl; if (this.done || !this.q || !this.asked || !gl.getQueryParameter(this.q, gl.QUERY_RESULT_AVAILABLE)) return; const drawn = !!gl.getQueryParameter(this.q, gl.QUERY_RESULT); gl.deleteQuery(this.q); this.q = null; this.asked = false; if (this.byHand) return;
    if (!this.inView()) { this.blank = 0; return; }
    if (this.trial != null) { this.trial++; if (drawn) { this.trial = null; this.done = true; this.found.push('her detailed look was accepted but never appeared'); this.tell('Your graphics card wasn’t drawing her detailed look, so she has a simpler one.'); } else if (this.trial > 20) { this.trial = null; this.blank = -1e9; this.dress(false); } return; } // it wasn't the material: she's behind something
    if (drawn) { this.blank = 0; return; } if (++this.blank > 30) { this.blank = 0; this.trial = 0; this.dress(true); }
  }
  card() { const e = this.gl.getExtension('WEBGL_debug_renderer_info'); return e ? this.gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; }
  tell(line, stay = false) {
    let b = document.getElementById('rescue'); if (!b) { b = document.createElement('div'); b.id = 'rescue'; b.setAttribute('role', 'status'); b.style.cssText = 'position:fixed;left:12px;bottom:12px;max-width:min(460px,90vw);padding:12px 14px;background:#0d1730ee;color:#fff;font:14px/1.4 system-ui,sans-serif;border-left:4px solid #ffc233;z-index:99;user-select:text;overflow-wrap:anywhere'; document.body.append(b); }
    b.textContent = `${line} Graphics card: ${this.card()}. ${this.found.length ? 'Found: ' + this.found.slice(0, 3).join(' | ') : 'No errors reported.'} (F9 switches her look)`; clearTimeout(this.timer); if (!stay) this.timer = setTimeout(() => b.remove(), 20000);
  }
}
