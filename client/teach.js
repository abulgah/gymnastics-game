// A lesson. Three steps, the way a real coach does it: first together, with the clock stopping until the right key is down; then slowly, with the cues; then on her own.
import { entry, keys, throwIt } from '/shared/book.js'; import { guide } from '/shared/career.js'; import { Coach, setup, why } from '/shared/coach.js'; import * as sticks from './sticks.js'; import * as sound from './sound.js';
const $ = (id) => document.getElementById(id), el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x.filter((y) => y != null && y !== '')); return e; };
const NAMES = { keys: { back: '↓', up: '↑', left: '←', right: '→', m1: 'Space', m2: 'E', go: 'W', steer: 'A or D', stop: 'S', free: 'let go', left_: 'A', right_: 'D' }, pad: { back: 'R stick ↓', up: 'R stick ↑', left: 'R stick ←', right: 'R stick →', m1: 'LB', m2: 'RB', go: 'L stick ↑', steer: 'L stick ↔', stop: 'L stick ↓', free: 'let go', left_: 'L stick ←', right_: 'L stick →' }, touch: { back: 'pull down', up: 'flick up', left: 'flick left', right: 'flick right', m1: 'Space', m2: 'E', go: 'left thumb up', steer: 'left thumb sideways', stop: 'left thumb down', free: 'let go', left_: 'left thumb left', right_: 'left thumb right' } };
export const cap = (b) => NAMES[sticks.kind()][b] ?? b;
// A row of key caps from book.js, with what each one does underneath.
export const caps = (L, notes = true) => el('span', 'caps', ...L.map((c) => { if (c.plus) return el('i', 'plus', '+'); const k = el('span', 'cap' + (c.hold ? ' hold' : ''), el('kbd', '', cap(c.b))); if (notes && (c.note || c.hold)) k.append(el('small', '', [c.hold && c.b !== 'free' ? 'hold' : '', c.note].filter(Boolean).join(': '))); return k; }));
let shown = ''; export function cue(L, say = '', ring = null, calm = false) { const box = $('cue'), id = JSON.stringify([L, say, calm, sticks.kind()]); if (id !== shown) { shown = id; box.hidden = !L.length && !say; box.className = calm ? 'calm' : ''; box.replaceChildren(...(L.length ? [caps(L, false)] : []), el('b', '', say)); } box.style.setProperty('--near', ring == null ? 0 : Math.max(0, 1 - ring / 0.7)); }
// The panel at the side: what's being taught, how far through she is, and the whole recipe.
export function panel(o) { const p = $('lesson'); if (!o) { p.hidden = true; return cue([]); } p.hidden = false; const b = (t, f, c = '') => { const x = el('button', c, t); x.onclick = () => { x.blur(); sound.wake(); f(); }; return x; };
  p.replaceChildren(el('small', '', 'Lesson'), el('h3', '', o.e.name), el('ol', 'steps', ...['Together', 'Slowly', 'On your own'].map((t, i) => el('li', i < o.stage ? 'done' : i === o.stage ? 'on' : '', t))), caps(keys(o.e)), el('p', o.good ? 'good' : '', o.say), el('div', 'dots', ...o.buttons.map(([t, f, c]) => b(t, f, c)))); }
const zone = (i) => ((i.ry ?? 0) < -0.45 ? 'back' : i.ry > 0.55 ? 'up' : i.rx > 0.65 ? 'right' : i.rx < -0.65 ? 'left' : 'mid');
export const HELLO = ['Do it with me. Time stops until you press the right key, so there’s no rush.', 'Now you’re doing it. I’ve slowed it down, and I’ll call the keys.', 'All yours, full speed. The keys are here if you forget.'];
// Slowly, the keys are called a little ahead: seeing one and pressing it takes about a fifth of a second, and the clock runs at 0.45 of full speed.
const EARLY = 0.09;
// What to look at when Coach shows her: the picture stops on each shape that makes the move work. [when, what to say, id]
const LOOK = {
  hands: (f, k) => (f.t / f.last > 0.42 ? ['hands', k.from > 0 ? 'Hands down, arms by her ears, legs driving over' : k.turn ? 'Hands turn, legs snap together on top' : 'Long body, straight arms, push through the shoulders'] : null),
  air: (f) => { const b = f.body, s = b.fold; if (b.t > 0.07 && b.t < 0.2 && Math.max(s.tuck, s.pike) < 0.04) return ['set', 'Arms up by her ears. She jumps up first, then flips']; if (s.tuck > 0.16) { if (f.shape === 'tuck') return ['tuck', 'Knees to her chest. Small is fast']; } if (s.pike > 0.16 && f.shape === 'pike') return ['pike', 'Folded at the hips, knees straight']; if (b.wrap > 0.8) return ['twist', 'Arms wrapped in tight. That’s what twists her']; if (b.vy < 0 && f.floorIn() < 0.2) return ['spot', 'Opened out, and she’s looking at the floor']; return null; },
  settle: (f) => (f.t > 0.12 && f.pass.concat(f.done).some((x) => x.k.kind === 'salto') ? ['land', 'Knees bend, chest up, arms still. That’s a stick'] : null),
  leap: (f) => (f.t > 0.4 ? ['leap', 'The shape opens at the very top, toes pointed'] : null), turn: (f) => (f.t > 0.3 ? ['turn', 'Up on her toes, tall, tummy tight'] : null),
  dance: (f) => (f.t / f.d.s.time > 0.5 ? ['dance', f.d.s.kind === 'leap' ? 'Legs split at the top, chest up' : f.d.s.kind === 'acro' ? 'Strong arms, straight legs' : 'Hold the shape. Straight knee, pointed toes'] : null),
  swing: (f) => (Math.abs(f.a) < 0.3 && Math.abs(f.w) > 2.5 ? ['swing', 'Long and hollow through the bottom, toes leading'] : null), flight: (f) => (f.t > 0.18 ? ['fly', 'Hands open early, eyes on the bar'] : null), circle: (f) => (f.t > 0.3 ? ['circle', 'Arms straight, hips glued to the shape'] : null) };
export class Lesson {
  constructor(play, id) { this.p = play; this.e = entry(id); this.stage = 0; this.tries = 0; this.demo = false; this.over = 0; this.fresh(); this.show(HELLO[0]); }
  rules(o) { return setup(this.e, { ...o, help: this.stage < 2 ? 1 : Math.max(0.45, o.help), limits: null, spot: this.stage < 2 && !this.demo ? this.c.seq.concat(this.e.do.air ?? []) : null }); }
  fresh() { this.c = new Coach(this.e, this.stage === 1 && !this.demo ? EARLY : 0); this.ev = []; this.sig = ''; this.used = null; this.w = this.last = null; this.stuck = false; this.seen = new Set(); this.hold = 0; }
  get speed() { return this.done ? 1 : this.demo ? 0.6 : [0.6, 0.45, 1][this.stage]; }
  show(say, good = false) {
    const car = this.p.career, go = (id) => () => car.learn(id), nx = guide({ ...car.c, lessons: { ...car.c.lessons, [this.e.id]: true } }), end = this.done; this.said = say;
    panel({ e: this.e, stage: end ? 3 : this.stage, say, good, buttons: end ? [[nx.kind === 'lesson' ? nx.title.replace('Learn: ', 'Next: ') : nx.title, () => car.onward(nx), 'hot'], ['Again', go(this.e.id)], ['All lessons', () => car.lessons()]] : [[this.demo ? 'Watching…' : 'Show me', () => { this.demo = true; this.again(); this.show('Watch this one. I’ll stop on the shapes that matter, and the keys light up as I press them.'); }], ...(this.stage ? [['Together again', () => { this.stage = 0; this.demo = false; this.again(); this.show(HELLO[0]); }]] : [['Skip ahead', () => { this.stage++; this.demo = false; this.again(); this.show(HELLO[this.stage]); }]]), ['Leave', () => car.lessons()]] });
  }
  again() { this.over = 0; this.fresh(); this.p.reset(); }
  hear(e) { this.ev.push(e); }
  // One tick's worth of sticks, or null to hold time still.
  input(got) {
    const f = this.p.f; if (this.hold > 0) return null; if (this.demo && !this.over) { const l = LOOK[f.phase]?.(f, f.k ?? {}); if (l && !this.seen.has(l[0])) { this.seen.add(l[0]); this.look = l[1]; this.hold = 1.5; return null; } } if (this.over) return this.demo || !this.stage ? this.c.now(f).i : got; const w = (this.w ??= this.c.now(f)); if (this.demo) return this.take();
    if (this.stage) { this.w = null; if (this.stage === 1 && w.i.lx && !w.steer && Math.abs(got.lx) < 0.3 && f.phase !== 'run') got = { ...got, lx: w.i.lx * 0.7 }; this.last = w; return got; }
    // Together: is the right thing pressed?
    const z = zone(w.i), m = w.i.mod ?? 0, turn = w.i.ly < -0.4 && z === 'mid', go = z === 'mid' && !m && w.i.ly > 0.5, side = !!w.steer, sig = [z, m, side, go, turn].join(); const mine = zone(got); if (this.used && mine !== this.used) this.used = null;
    const tap = z !== 'mid' && z !== 'back', hold = f.phase === 'leap' || f.phase === 'turn'; if (sig !== this.sig) { this.sig = sig; this.need = tap && !hold && this.used === z; } if (this.need && !this.used) this.need = false;
    const ok = !this.need && (z === 'mid' || mine === z) && (!m || got.mod === m) && (!side || (w.steer === true ? Math.abs(got.lx) > 0.3 : got.lx * w.steer > 0.3)) && (!go || got.ly > 0.3) && (!turn || got.ly < -0.3); this.stuck = !ok; this.last = w; if (!ok) return null; if (z !== 'mid') this.used = z; return this.take();
  }
  take() { const w = this.w; this.last = w; this.w = null; return w.i; }
  // After each frame: is it done, has it gone wrong, and what does the cue say?
  step(dt) {
    const f = this.p.f; if (this.hold > 0) { this.hold -= dt; return cue([], this.look, null, true); } if (this.done) return cue([]); if (this.over) { this.over -= dt; cue([]); if (this.over <= 0) this.next(); return; }
    if (this.c.won(f)) { this.ok = true; this.over = 1.5; if (!this.demo) this.p.cheering = 2.6; sound.hit('cheer', 0.4); return; }
    const n = f.done.length + f.pass.length, idle = this.e.event !== 'bars' && n > 0 && !this.e.do.walk && ((f.phase === 'stand' && f.t > 0.5) || (f.phase === 'settle' && f.t > 0.7)), off = this.e.event === 'bars' && ((f.phase === 'settle' && f.t > 0.6) || (n && f.clock > 16) || (f.phase === 'ready' && n)); if ((f.phase === 'fall' && f.t > 1.2) || idle || off) { this.ok = false; this.why = why(this.e, f, this.ev); this.over = 0.5; return; }
    const w = this.last; if (!w || (this.stage === 2 && !this.demo)) return cue([]); const early = this.stage === 1 && !this.demo && w.soon?.b && w.soon.in <= EARLY, i = early ? { ...w.i, rx: 0, ry: 0, mod: w.soon.mod || 0 } : w.i, z = early ? w.soon.b : zone(i), m = i.mod ?? 0, L = []; const add = (b) => { if (L.length) L.push({ plus: true }); L.push({ b }); }; if (i.ly < -0.4) add('stop'); else if (i.ly > 0.5 && ((z === 'mid' && !m) || (z === 'up' && /hurdle|stand|run|hands/.test(f.phase)))) add('go'); if (w.steer) add(w.steer === true ? 'steer' : w.steer < 0 ? 'left_' : 'right_'); if (m) add(m === 1 ? 'm1' : 'm2'); if (z !== 'mid') add(z);
    if (!L.length && w.soon) { if (w.soon.mod) add(w.soon.mod === 1 ? 'm1' : 'm2'); if (w.soon.b) add(w.soon.b); return cue(L, w.say, w.soon.in, true); } cue(L, this.need ? `Let go, then: ${w.say}` : w.say, w.soon?.in ?? null);
  }
  next() {
    if (this.demo) { this.demo = false; this.again(); return this.show('Your turn. ' + HELLO[this.stage]); }
    if (!this.ok) { this.tries++; const down = this.tries >= 3 && this.stage > 0; if (down) { this.stage--; this.tries = 0; } const say = this.why; this.again(); return this.show(down ? `${say} Let’s take it one step slower.` : say); }
    this.tries = 0; this.stage++; if (this.stage < 3) { this.again(); return this.show(['', 'That’s it! ', 'You did that yourself! '][this.stage] + HELLO[this.stage], true); }
    this.done = true; const won = this.p.career.learned(this.e.id); this.show(`${won ? '★ A star! ' : ''}You can do it: ${this.e.name.toLowerCase()}. ${this.e.tip}`.trim(), true);
  }
}
export { throwIt };
