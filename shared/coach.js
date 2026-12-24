// Coach. For every move in the book it knows what to press at every moment, given where she is right now. The same answer does three jobs:
// it's the cue on the screen, it's the demonstration ("Show me"), and played by the tests it proves that every lesson can be done.
import { DT, fly, SHAPES, TAU } from './flight.js'; import { CALL, Floor, name, SPOT } from './floor.js'; import { STEPS } from './acts.js'; import { Beam, LONG, BACK } from './beam.js'; import { Bars, LEN } from './bars.js'; import { hard, throwIt } from './book.js';
const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), GO = { up: { ry: 1 }, left: { rx: -1 }, right: { rx: 1 }, back: { ry: -1 } }, HOLDS = { split: 'up', tuck: 'back', straddle: 'right', pike: 'left' };
// The rules, with her already in the right place to start this one.
export function setup(e, o = {}) {
  const d = e.do; if (e.event === 'floor') return new Floor(o); if (e.event === 'beam') return new Beam({ ...o, mounts: !!d.mount }); const f = new Bars({ ...o, mounts: !!d.mount }); if (d.mount) return f; f.bar = d.bar ?? 'low';
  if (d.from === 'support') f.rest(); else if (d.from === 'giant') { const w = d.back ? -1 : 1; f.face = d.front ? -w : w; f.a = -(PI - 0.07) * w; f.w = 1.35 * w; f.r = LEN; f.high_ = true; f.spot(); } else f.spot(); return f;
}
const e2 = (e) => e.k.flips > 1 && e.k.shape === 'layout', did = (f) => f.done.concat(f.pass), target = (e) => (e.k.name ?? name(e.k));
export class Coach {
  // `lead`: how many seconds early to call things, so that a person who sees it and then presses is on time. None when he's playing it himself.
  constructor(e, lead = 0) { this.e = e; this.lead = lead; this.fresh(); }
  fresh() { this.air = null; this.pull = 0; this.turned = false; this.walked = 0; }
  // Has she done it? A flip has to be landed, not just thrown.
  won(f) {
    const d = this.e.do, L = did(f); if (d.walk) return this.turned && this.walked > 1.2; if (d.turn && f.phase === 'turn') return false; const want = target(this.e), n = L.filter((x) => x.name === want).length; if (n < (d.t?.filter((x) => x === d.t.at(-1)).length ?? 1)) return false;
    if (f.phase === 'fall' || (this.e.k.kind === 'salto' && !this.e.k.beam && f.l?.grade === 4)) return false; return !/punch|saving|air|hands|flight|circle/.test(f.phase);
  }
  // What to press now. { i: the sticks, say: what it is, soon: { b, mod, in } the next press and how far away it is }
  now(f) {
    const d = this.e.do, p = f.phase, out = { i: {}, say: '', soon: null }, { i } = out, press = (b, say, mod = 0) => { Object.assign(i, GO[b]); if (mod) i.mod = mod; out.say = say; return out; }, wait = (b, sec, say, mod = 0) => { out.soon = { b, mod, in: Math.max(0, sec) }; out.say = say; return out; };
    const steady = (n = 1) => { if (this.e.event === 'beam') i.lx = clamp(-(f.tip * 3 + f.tipping * 1.2) * n, -1, 1); }, along = this.e.event === 'beam' ? f.x * Math.sin(f.dir) : 0; steady();
    const mod = d.mod ?? 0, going = () => { i.ly = 1; out.say = this.e.event === 'beam' ? 'Walk' : 'Run!'; if (this.e.event === 'floor') { const w = f.view - f.far(); i.lx = Math.sin(w) * 0.9; } return out; };
    // Pull back a moment, then flick.
    const load = (b, m = 0, say = 'Now flick') => { if (f.was !== 'back' || this.pull < 0.1) { this.pull = f.was === 'back' ? this.pull + DT : 0; return press('back', 'Pull back to get ready', m); } this.pull = 0; return press(b, say, m); }, lean = (o_) => { const a = d.t?.[0] ?? d.off; if (o_.i.ry === 1 && a?.flips) o_.i.ly = throwIt(a); return o_; };
    if (d.walk) return this.walk(f, out, going);
    if (p === 'ready') return d.load ? load(d.load, 0, 'And up!') : press(d.tap, 'Up you get', mod);
    if (p === 'fall' || p === 'mounting' || p === 'leaving') return out;
    if (p === 'saving') return press('back', 'Hold on! Save it');
    if (p === 'flight') { const t = f.fly.T - 0.05 - f.t; return t > 0 ? wait('back', t, 'Reach for the bar…') : press('back', 'Catch!'); }
    if (p === 'circle') {
      const { s, id } = f.act; if (s.beat && f.act.beat === null) { const t = s.beat * s.time - f.t; return t > 0 ? wait('up', t, 'Toes to the bar…') : press('up', 'Pull! Bar up your legs'); }
      if (d.fly && id === d.id) { /* below */ } if (d.fly && s.fly) { const t = 0.82 * s.time - f.t; if (d.fsteer) i.lx = 1; if (t > 0) { delete i.lx; return wait('up', t, 'Round you go… get ready to let go', d.fmod ?? 0); } return press('up', 'Let go!', d.fmod ?? 0); } out.say = s.end === 'support' ? 'Round and up' : 'Keep going'; return out;
    }
    if (p === 'support') { if (d.from !== 'support') return out; if (did(f).some((x) => x.name === target(this.e))) return out; if (d.quick) { if (this.pull < 0.12 && !this.tapped) { this.pull += DT; return press('back', 'Tap back to cast'); } this.tapped = true; return out; } if (d.steer) { i.lx = d.steer; out.steer = d.steer; /* this way round, not either */ } return d.load ? load(d.load, 0, 'Round!') : press(d.tap, 'Go', mod); }
    if (p === 'swing') return this.swing(f, out, press, wait);
    if (p === 'air') return this.flying(f, out, press, wait);
    if (p === 'punch') { if (f.next) i.ly = typeof this.at(f) === 'object' ? throwIt(this.at(f)) : 1; else return press('back', 'Hold it…'); return out; }
    if (p === 'hands') { const nx = this.seq[f.pass.length + 1]; if (!nx) return f.t > f.last * 0.6 ? press('back', 'Land it!') : wait('back', f.last * 0.6 - f.t, 'Feet together…'); if (typeof nx === 'object') i.ly = throwIt(nx); /* how hard she pushes forward sets the spin, so it's held from here */ if (f.next) { out.say = 'Good!'; return out; } const [b, m] = this.key(nx), t = CALL * f.last - f.t; return t > 0 ? wait(b, t, 'Hands down…', m) : press(b, typeof nx === 'object' ? 'Up!' : 'And again!', m); }
    if (p === 'hurdle') { const first = d.runload ?? this.key(this.seq[0])[0], m = d.runload ? mod : 0, t = (d.runload ? 0.2 : 0.3) - f.t, mv = this.seq[0]; i.ly = mv && typeof mv === 'object' ? throwIt(mv) : 1; if (t > 0) { press('back', 'Hold it… feet together', m); out.soon = { b: first, mod: m, in: t }; return out; } return press(first, 'Now!', m); }
    if (p === 'leap') { const t = f.t, j = f.j; if (!d.jump) return out; const b = d.jump === 'ring' ? 'up' : d.jump === 'sheep' ? 'back' : HOLDS[d.jump], m = d.jump === 'wolf' ? 1 : d.jump === 'ring' || d.jump === 'sheep' ? 2 : 0; if (d.halves && t > 0.08 && t < 0.66 && Math.abs(j?.tw ?? 0) + Math.abs(j?.rate ?? 0) * (0.04 + this.lead) < d.halves * PI) { i.lx = 1; out.steer = true; } if (t > 0.06 && t < 0.45 && (b || m)) { if (b) press(b, 'Hold the shape', m); else { i.mod = m; out.say = 'Hold the shape'; } } else if (t <= 0.06 && (b || m)) wait(b, 0.06 - t, 'Up…', m); return out; }
    if (p === 'turn') { if (this.e.event !== 'beam') i.lx = 0; i.lx = clamp(-(f.tip * 3.5 + f.tipping * 1.1), -1, 1); if (d.turn < 1) return out; if (f.spun < d.turn * TAU - 0.15) return press('right', `Keep holding… ${Math.floor(f.spun / TAU * 2) / 2}`, d.leg === 'up' ? 1 : d.leg === 'wolf' ? 2 : 0); out.say = 'Let go'; return out; }
    if (p === 'dance') { const id = f.d.id, v = d.vary && { ...VARY_[id] }?.[d.vary], w = f.d.s.time * 0.1; if (v && id !== this.e.k.id && (this.e.k.id === v)) return f.t < w ? wait(d.vary, w - f.t, 'Straight away…') : press(d.vary, 'Change!'); return out; }
    if (p === 'settle' || (p === 'stand' && this.won(f))) return out;
    if (p === 'stand' || p === 'run') return this.start(f, out, { press, load, lean, going, along, mod });
    return out;
  }
  get seq() { const d = this.e.do; return d.t ?? (d.off ? [...(d.with ?? []), d.off] : []); }
  key(x) { return typeof x === 'object' ? ['up', x.arab ? 1 : hard(x) ? 2 : 0] : x === 'whip' || x === 'onodi' ? ['left', 1] : [x, 0]; }
  // The move she's in the middle of going into.
  at(f) { return this.seq[f.pass.length] ?? null; }
  start(f, out, { press, load, lean, going, along, mod }) {
    const d = this.e.do, beam = this.e.event === 'beam', still = f.phase === 'stand', { i } = out; if (beam && still && Math.abs(f.tip) > 0.4 && !this.pull) { out.say = 'Get your balance first'; return out; }
    const stop = () => { out.say = 'Stop here'; return out; }, to = (a, b = 9) => { if (along < a) return going(); if (along > b) { if (still) i.ly = -1; out.say = 'Turn round first'; return out; } return still ? null : stop(); };
    if (d.leap || d.runload) { if (beam && d.runload) return to(-2, 0) ?? load(d.runload, mod); if (beam && along > 0.2) return to(-9, 0.2); const fast = beam ? f.speed > 1.2 : f.ran >= 4 && f.speed > 3.4; if (still || !fast) return going(); if (d.leap) { going(); return press(d.leap, 'Leap!', mod); } going(); return press('back', 'Pull back', mod); }
    if (d.roll) { if (beam) { const s = d.vary === 'left' ? to(0.3) : to(-2, 0.2); if (s) return s; } if (this.pull < 0.1) { this.pull += DT; return press('back', 'Down and tuck', 1); } out.say = 'And roll'; if (!f.rollMod) this.pull = 0; return out; }
    if (d.jump) return load('up', beam ? 1 : 0, 'Jump!'); if (d.turn) return d.leg === 'wolf' ? press('right', 'Down low and spin', 2) : d.from === 'tap' ? press('right', 'Spin') : load('right', 0, 'Spin');
    if (d.film || d.gainer) return to(LONG - 0.55) ?? lean(load(d.film ? d.load : 'up', d.gainer ? 2 : mod, 'Go!')); if (d.off && !d.with) return to(LONG - 0.55) ?? lean(load('up', 0, 'Up!')); if (d.off) return to(-0.9, -0.5) ?? load(d.with[0], 0, 'Reach back');
    if (d.t && !beam) { if (still || f.ran < (d.t.at(-1).flips > 1 ? 7.4 : 6) || f.speed < 2.4) return going(); going(); return press('back', 'Pull back'); }
    if (d.t) { const [b, m] = this.key(d.t[0]), n = d.t.length, back = d.t[0] !== 'right', arab = d.t[0].arab; return (back ? to(-2.05 + (d.t[0] === 'left' ? BACK : 1.15) * n) : to(-9, 0.6)) ?? lean(load(b, arab ? 2 : m, back ? 'Reach back' : 'Go!')); }
    const id = d.vary ? 'backwalk' : this.e.k.id, z = STEPS[id]?.kind === 'acro' ? STEPS[id].z.at(-1) : 0; if (beam) { const s = d.k === 'hands' ? to(-9, 0.6) : to(z < 0 ? -2.35 - z : -9, z > 0 ? 2.35 - z : 9); if (s) return s; } return d.load ? load(d.load, mod, 'Go!') : press(d.tap, 'Now', mod);
  }
  walk(f, out, going) { if (this.dir0 === undefined) this.dir0 = Math.sign(Math.sin(f.dir)); const back = Math.sign(Math.sin(f.dir)) !== this.dir0; if (back) { this.turned = true; this.walked = Math.max(this.walked, LONG - f.x * this.dir0); } if (f.phase === 'pivot') { out.say = 'Round you go'; return out; } if (!back && f.room() < 0.45) { if (f.phase === 'stand') out.i.ly = -1; out.say = 'Turn round'; return out; } going(); if (Math.abs(f.tip) > 0.45) out.say = f.tip > 0 ? 'Lean left' : 'Lean right'; return out; }
  // Swinging: short through the bottom, long on the way down.
  swing(f, out, press, wait) {
    const d = this.e.do, { i } = out, way = Math.sign(f.w) || 1, ph = f.a * way, v = Math.abs(f.w) * f.r, L = did(f), big = L.filter((x) => /giant/.test(x.k.id)).length, done = this.e.k.kind !== 'salto' && L.some((x) => x.name === target(this.e)); if (done) return out;
    if (d.from === 'hang') return Math.abs(f.a) < 1.3 ? press(d.tap, 'Go', d.mod ?? 0) : out; const lap = !d.round || !(d.fly || d.air) || big >= (d.round === true && e2(this.e) ? 2 : 1);
    if (d.top && ph > PI - 0.5) { if (d.steer) { i.lx = d.steer; out.steer = d.steer; /* this way round, not either */ } return ph > PI - 0.14 ? press(d.top, 'Turn!', d.mod ?? 0) : wait(d.top, (PI - 0.14 - ph) / Math.max(0.6, Math.abs(f.w)), 'Tall handstand…', d.mod ?? 0); }
    if (d.fly && lap && ph > 0.6 && way === (d.back ? -1 : 1)) { const t = (d.fly - ph) / Math.max(1, Math.abs(f.w)); if (d.steer) { i.lx = d.steer; out.steer = d.steer; /* this way round, not either */ } if (t <= 0) return press('up', 'Let go!', d.mod ?? (d.air && hard(d.air) ? 2 : 0)); if (ph > 1.7 || t < 0.12) return wait('up', t, 'Ready to let go…', d.mod ?? 0); press('back', 'Pull in short'); out.soon = { b: 'up', mod: d.mod ?? 0, in: t }; return out; }
    if (ph > -0.25 && ph < 1.7) return press('back', 'Pull in short through the bottom'); if (ph <= -0.25) return wait('back', (-0.25 - ph) / Math.max(1, Math.abs(f.w)), 'Long and stretched on the way down'); out.say = 'Let go of the pull: stretch tall'; return out;
  }
  // In the air: hold the shape until opening now would bring her down on her feet, stop the twist when it's done, then reach for the floor.
  flying(f, out, press, wait) {
    const b = f.body, mv = this.at(f) ?? this.e.do.air ?? this.e.do.off ?? {}, mem = this.air?.b === b ? this.air : (this.air = { b, open: false, stop: false }), { i } = out, shape = mv.shape ?? 'layout', land = f.floorIn(), nx = this.seq[f.pass.length + 1];
    if (shape !== 'layout' && !mem.open) { const q = { ...b, fold: { ...b.fold } }, base = f.base(); for (let s = 0; s < this.lead; s += DT) fly(q, shape, DT); /* she stays folded until the call is heard */ while (!(q.vy < 0 && q.y - base <= 0.84)) { q.i += (SHAPES.straight.i - q.i) * (1 - Math.exp(-DT / 0.085)); q.vy -= 9.81 * DT; q.y += q.vy * DT; q.angle += (q.spin / q.i) * DT; } if (q.angle >= mv.flips * TAU - 0.3 && b.fold[shape] > 0.2 - this.lead) mem.open = true; }
    if (mv.halves && !mem.stop) { if (Math.abs(b.twist + b.twistRate * (0.05 + this.lead) - f.start.twist) >= mv.halves * PI) mem.stop = true; else if (!(mv.arab && mv.halves < 2)) { i.lx = 1; out.steer = true; out.say = 'Twist'; } }
    if (b.vy < 0 && land < 0.09 + this.lead && (shape === 'layout' || mem.open)) { if (nx) { const [k, m] = this.key(nx); return press(k, 'Again!', m); } if (f.was === 'back' && !f.low) { out.say = 'Let go'; return out; } return press('back', 'Bend your knees'); }
    if (shape !== 'layout' && !mem.open) return press(shape === 'tuck' ? 'back' : 'right', shape === 'tuck' ? 'Hold your tuck' : 'Hold your pike'); if (shape !== 'layout' || mv.halves) out.say = out.steer ? 'Twist' : 'Open! Look for the floor'; else out.say = 'Stay long and tight'; if (!out.steer) wait('back', land - 0.09, out.say); return out;
  }
}
import { VARY as VARY_ } from './acts.js';
// Coach plays it all by himself. `through`: 'keys' rounds the sticks to what a keyboard can do.
export function demo(e, { limit = 25, keys = true, steer = true, ...o } = {}) {
  const f = setup(e, o), c = new Coach(e), log = []; f.events = []; while (f.t >= 0 && f.clock < limit) { const w = c.now(f), i = { ...w.i }; log.push(i); f.tick(i); if (f.phase === 'fall' || c.won(f)) break; } f.log = log; f.won = c.won(f); return f;
}
// What went wrong, in Coach's words. `ev` is everything the rules said during the try.
export function why(e, f, ev) {
  const has = (n) => ev.some((x) => x.e === n), get = (n) => ev.filter((x) => x.e === n), names = did(f).concat(f.lost ?? []).map((x) => x.name), want = target(e), land = get('land').at(-1), sal = e.k.kind === 'salto', d = e.do, last = names.at(-1);
  if (has('noroom')) return 'You ran out of beam. Walk to the other end first.'; if (has('nokip')) return 'The pull came too late. Press up as her toes reach the bar.'; if (has('no')) return 'You let go too early in the swing.';
  if (has('slow') && sal && (!land || land.way === 'short' || land.k.flips < e.k.flips)) return 'Flick each move just as her hands touch down. Too early or too late and she slows.';
  if (f.phase === 'fall' && f.cuts.at(-1)?.why === 'Fell off the beam') return 'She tipped off. Watch the arrow at the top and press the other way, little taps.'; if (f.cuts.some((c) => /Didn’t catch/.test(c.why))) return 'Hold back to catch, just before she reaches the bar.'; if (f.cuts.some((c) => /Not enough swing/.test(c.why))) return 'She needs a bigger swing. Hold back through the bottom, let go at the top.';
  if (has('miss') && d.t) { const n = names.length; return n && n < d.t.length ? 'Good start! The next flick comes while her hands are on the floor.' : 'Hold back as her feet come down, to land it.'; }
  if (land && sal) { const k = land.k; if (land.name === 'fall' || land.grade > 2) return land.way === 'short' ? 'Not all the way round. ' + (e.k.shape === 'tuck' ? 'Hold the tuck a little longer.' : 'Lean back more as she takes off.') : land.way === 'over' ? 'Too far round. Let go of the shape a bit sooner.' : 'Bend her knees just before the floor.'; if (k.flips < e.k.flips) return 'Only one flip that time. More speed, and keep holding the shape.'; if (k.shape !== e.k.shape) return e.k.shape === 'tuck' ? 'That was a ' + k.shape + '. Hold back as soon as she’s in the air.' : e.k.shape === 'pike' ? 'That was a ' + k.shape + '. Hold right in the air for a pike.' : 'Stay straight: hold nothing in the air.'; if (k.halves !== e.k.halves) return k.halves < e.k.halves ? 'Not enough twist. Steer straight after take-off and keep holding.' : 'Too much twist. Let go of the steering sooner.'; }
  if (last && last !== want) return `That was a ${last[0].toLowerCase() + last.slice(1)}. Close! Look at the keys and try again.`; return 'Not yet. Watch the keys light up and follow along.';
}
