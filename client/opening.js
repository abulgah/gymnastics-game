// Coming in through the door. The first time it's a scene of its own: nine at night, one light on, a girl who heard the springs. After that it's a few seconds of the gym getting on with its day,
// and the last shot is the one you play from, so there's no moment where the film stops and the game starts. Any button skips it.
import { pace } from '/shared/stride.js'; import { $, clamp, ease, el, V } from './floorplay.js'; import * as sticks from './sticks.js'; import * as sound from './sound.js';
const lerp = (a, b, k) => a + (b - a) * k, X = -3.5, at = (a, b, k) => V(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
const LAMP = [-2.4, -0.7];
// Each shot: seconds, where she walks (from, to, and when she sets off), the camera, and what's written on it.
const FIRST = [
  { d: 6.2, z: [12.5, 9.3, 2.7], cam: (u) => [at([X + 1.35, 1.5, 18], [X + 0.85, 1.42, 15.7], u), V(X + 0.1, 1.25, 7), 38], cap: 'Aiken, South Carolina. Nine at night.', from: 1.1, cue: [[1.2, 0.2], [2, 0.16], [2.75, 0.13]] },
  { d: 3.8, z: [10.4, 6.2, 0], cam: (u, z) => [V(-1.25, 1.3, z - 0.75), V(X, 1.16, z - 0.12), 34], cap: 'Every light on the street is off except one.', from: 0.3 },
  { d: 4.4, z: [7.2, 3.1, 0], cam: (u, z) => [V(X + 0.42, 1.36, z - 2.25 + 0.35 * u), V(X, 1.3, z), 27], face: { up: 0.45, open: 0.16, smile: 0.12 } },
  { d: 6.4, z: [3.5, 1.7, 0, 1.7], cam: (u) => [at([X - 0.9, 1.55, 7.7], [X - 1.9, 5.1, 7.9], ease(u)), at([X + 0.9, 1.1, -2], [X + 1.4, 0.4, -2.4], ease(u)), 50], title: true, from: 1 } ];
const IN = [
  { d: 2.5, who: 'imani', cam: (u) => [at([-10.1, 1.75, -4.9], [-10.7, 1.7, -5.4], u), V(-13.1, 1.25, -8), 34] },
  { d: 2.4, who: 'lucy', cam: (u) => [at([9.3, 0.75, -5.2], [9.8, 0.68, -5.5], u), V(12, 0.48, -7.4), 34] },
  { d: 2.8, who: 'dani', alone: true, cam: (u) => [at([-3.9, 1.35, -4.7], [-3.6, 1.4, -5], u), V(-1.7, 1.28, -2.3), 32] },
  { d: 3.6, z: [12.4, 9.1, 0], play: true, cam: (u, z) => [at([X + 1.15, 0.34, 0], [X + 0.6, 0.9, 0], u).setZ(z + 1.75), V(X, 0.62 + 0.4 * u, z - 0.6), 42] } ];
// The very first time it's a real film (tools/opening.py), not the game's own pictures. If it won't play, the scene above is shown instead. Times are in seconds.
const REEL = { src: 'assets/opening.mp4', cues: [[0.9, 'cap', 'Aiken, South Carolina. Nine at night.'], [3.3], [4.2, 'cap', 'One light is still on.'], [6.6], [11, 'title']] };
export class Opening {
  constructor(hub, night) { Object.assign(this, { hub, night }); hub.night = night; addEventListener('keydown', (e) => { if (hub.film && !e.repeat) this.skip(); }); addEventListener('pointerdown', () => { if (hub.film) this.skip(); }); }
  // `words`: { small, big, say }. Resolves when she's yours.
  play(first, words) {
    const h = this.hub; if (globalThis.__still) return Promise.resolve(); h.hush(); this.first = first; this.words = words; const here = h.here.map((p) => p.id), mates = here.includes('imani') || here.includes('lucy'); this.shots = first ? FIRST : IN.filter((S) => !S.who || (here.includes(S.who) && !(S.alone && mates))); /* nobody films an empty mat */ this.n = -1; this.age = 0; h.film = this; document.body.dataset.scene = 'film'; $('do').hidden = $('mark').hidden = $('quest').hidden = true; $('say').textContent = ''; h.ring.visible = false; Object.assign(h.w, { x: X, z: 12.9, dir: Math.PI, view: Math.PI, speed: 0 });
    if (first) { this.night.fall(...LAMP); sound.still(); this.roll(); } if (!this.reel) this.next(); return new Promise((r) => { this.over = r; });
  }
  roll() { if (this.broken) return; const v = this.reel = el('video'); Object.assign(v, { id: 'reel', src: REEL.src, muted: sound.isQuiet(), volume: 0.8, playsInline: true, preload: 'auto' }); v.setAttribute('aria-hidden', 'true'); v.onerror = () => this.cut(); this.cue = 0; $('chapter').hidden = true; document.body.append(v); v.play().catch(() => { v.muted = true; /* no sound without a click first */ v.play().catch(() => {}); }); }
  // The film couldn't be shown: use the game's own scene.
  cut() { if (!this.reel) return; this.reel.remove(); this.reel = null; this.broken = true; this.age = 0; if (this.hub.film) this.next(); }
  watch(dt) { const v = this.reel, t = v.currentTime; this.age += dt; if (v.ended) return this.end(); if (!t && this.age > 6) return this.cut(); while (REEL.cues[this.cue]?.[0] <= t) { const [, what, text] = REEL.cues[this.cue++]; this.write(what, text); } }
  get only() { return this.first ? ['dani'] : null; }
  next() { const S = this.shots[++this.n]; this.t = 0; this.cues = 0; this.hub.last = null; if (!S) return this.end(); if (!S.title && this.first) this.write(); if (this.n === 0 && !this.first) this.write('title'); this.pose(0, S); }
  write(what, text) { const e = $('chapter'), w = this.words; if (!what) { e.hidden = true; return; } e.className = 'over ' + what; e.replaceChildren(...(what === 'cap' ? [el('span', '', text)] : [el('small', '', w.small), el('b', '', w.big), el('span', '', w.say ?? '')]), el('i', '', { keys: 'Any key to skip', pad: 'A to skip', touch: 'Tap to skip' }[sticks.kind()])); e.hidden = false; }
  skip() { if (this.age > 0.6) this.end(); }
  end() { const h = this.hub; if (!h.film) return; h.film = null; h.girl.root.visible = true; /* skipped during a shot of somebody else, she was still hidden */ if (this.reel) { const v = this.reel; this.reel = null; v.classList.add('gone'); const down = setInterval(() => { v.volume = Math.max(0, v.volume - 0.05); }, 60); setTimeout(() => { clearInterval(down); v.pause(); v.remove(); }, 1300); } const Z = this.shots.at(-1).z; Object.assign(h.w, { x: X, z: Z[1], dir: Math.PI, view: Math.PI, speed: 0 }); h.career.dim?.(1); $('chapter').hidden = true; $('chapter').className = ''; delete document.body.dataset.scene; const [e, l] = h.behind(); h.eye.copy(e); h.sight.copy(l); h.wait = 0.35; h.near = undefined; h.pressed = true; this.over?.(); }
  pose(dt, S) {
    const h = this.hub, w = h.w, Z = S.z; w.x = X; w.dir = w.view = Math.PI; if (!Z) { h.girl.root.visible = false; w.z = 12.9; w.speed = 0; return; } h.girl.root.visible = true; const [a, b, off, stop = S.d] = Z, v = (a - b) / (stop - off), want = this.t > off && this.t < stop ? v : 0; if (!dt) { w.z = a; w.speed = off ? 0 : v; } w.speed += (want - w.speed) * (1 - Math.exp(-dt * 9)); const foot = Math.floor(w.steps); w.z = Math.max(b, w.z - w.speed * dt); w.steps += dt * (w.speed > 0.05 ? pace(w.speed).rate : 0); if (Math.floor(w.steps) !== foot && dt) sound.hit('step', this.first ? 0.2 : 0.16);
  }
  step(dt, who) {
    if (this.reel) return this.watch(dt);
    const h = this.hub, S = this.shots[this.n]; this.t += dt; this.age += dt; if (this.t >= S.d) { this.next(); if (!h.film) return; return this.step(0, who); }
    this.pose(dt, S); if (S.z) h.stride(dt); h.girl.feel(S.face ?? { smile: this.first ? 0.05 : 0.4 }); h.crowd(dt, false, who); const u = this.t / S.d, [e, l, f] = S.cam(u, h.w.z), c = h.cam; let fov = f;
    if (S.play) { const k = ease((u - 0.35) / 0.65), [E, L] = h.behind(); e.lerp(E, k); l.lerp(L, k); fov = lerp(f, 46, k); } if (c.aspect < 1) fov *= 1.4; c.position.copy(e); c.lookAt(l); if (Math.abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix(); }
    if (S.cap && !this.said_(S) && this.t > S.from) { this.said = S; this.write('cap', S.cap); } if (S.title && !this.said_(S) && this.t > S.from) { this.said = S; this.write('title'); } if (S.cue && this.cues < S.cue.length && this.t > S.cue[this.cues][0]) sound.hit('board', S.cue[this.cues++][1], 0.75); if (S.play && u > 0.45 && !$('chapter').hidden) this.write();
    h.career.dim?.(this.n === 0 ? ease(this.t / (this.first ? 1.6 : 0.6)) : 1);
  }
  said_(S) { return this.said === S; }
}