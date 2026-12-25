// Floor exercise on a real 12 x 12 metre floor. Two sticks, like a skateboarding game:
//   left (lx, ly) is where she's going, seen from behind her: walk, run and turn anywhere. At take-off, still pushing forward is high and easy; let go, or pull back, to spin harder. In the air, sideways twists.
//   right (rx, ry) is her body. Pull back to load, then flick: up into the air, left over the hands, right over the hands and turn around. Flick without loading and she dances, or leaps if she's running.
//     In the air: back is tuck, sideways is pike, let go is straight. Pulling back again before the floor bends her knees.
// A pass never stops between skills. The next one is called in the middle of this one: flick to carry on, or hold back to land. No answer, and all that speed has to go somewhere: she stumbles, and holding back saves it.
// No skill is chosen from a list. The name and the value come from what her body really did (name(), value()).
import { push, whirl } from './strength.js'; import { DT, G, TAU, SHAPES, launch, lean } from './flight.js'; import { timing } from './vault.js'; import { SETS, STEPS, VARY } from './acts.js'; import { Catch, stepping, W } from './balance.js'; import { judge } from './judge.js';
// Hammering: how many presses may pile up, and how many a second are forgotten. A quick pass needs about two a second.
const FUSS = { most: 3.4, calm: 2.4 };
// Landing: how far off balance (radians) she can still spring into the next skill, and how far is on her back or her front, whatever help she has.
const SPRING = 0.45, FLAT = 0.95;
export const EDGE = 6, FAST = 7.2, CONTACT = 0.075, CALL = 0.58, SPOT = 0.16, LIMIT = 70, KEEP = 1.7, THROW = 1.9; // metres from the middle to the line, m/s, how long her feet are down between skills, the best moment to call the next one (how far through going over the hands; seconds before the feet land from the air), seconds of music, how long a show's combo waits for her, and how much more spin a hard throw has (E with the flick: enough for a double with a straight body)
const TWO = Math.PI / 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), r2 = (x) => Math.round(x * 100) / 100, wrap = (a) => lean(a), HALVES = ['', 'half', 'full', '1½', 'double full', '2½', 'triple full', '3½', 'quadruple full'];
export const DANCE = { up: 'kick', left: 'arabesque', right: 'attitude' }, LEAPS = { up: 'leap', left: 'jete', right: 'tour' };
// What shape a flip was, from how long (seconds) she was folding. Anything longer than this shows, so it counts.
export const FOLDED = 0.06, shaped = (f) => (f.tuck > FOLDED && f.tuck >= f.pike ? 'tuck' : f.pike > FOLDED ? 'pike' : 'layout');
export function name(k) {
  if (k.name) return k.name;
  if (k.kind === 'hands') return k.from > 0 ? (k.turn ? 'Round-off' : 'Front handspring') : k.turn ? 'Back handspring half turn' : 'Back handspring'; if (k.kind === 'dance') return STEPS[k.id].name;
  if (k.kind === 'jump') { const s = k.shape ?? 'split', n = k.halves ?? 0; if (s === 'straddle' && n === 2) return 'Popa'; if (s === 'split' && n === 3) return 'Gogean'; return `${s[0].toUpperCase() + s.slice(1)} jump${n ? ' ' + (HALVES[n] ?? n / 2 + ' turns') : ''}`; }
  if (k.kind === 'turn') { const n = ['Half', 'Full', 'Double', 'Triple', 'Quadruple'][Math.floor(k.rounds)] ?? k.rounds + 'x'; return k.leg === 'wolf' ? (n === 'Full' ? 'Wolf turn' : `${n} wolf turn`) : k.leg === 'up' ? (k.rounds === 3 ? 'Mustafina' : `${n} turn, leg up`) : `${n} turn${k.rounds === 4 ? ' (Gomez)' : ''}`; }
  const way = k.from > 0 ? 'front' : 'back', many = ['', '', 'double ', 'triple '][k.flips] ?? `${k.flips}x `, twist = HALVES[k.halves] ?? `${k.halves / 2} twists`; if (!k.flips) return k.halves ? `Jump ${twist}` : 'Straight jump';
  if (k.arab) return `${k.flips > 1 ? 'Double ' : ''}${k.flips > 1 ? 'a' : 'A'}rabian${k.shape === 'tuck' ? '' : ' ' + k.shape}${k.halves > 1 ? ' and ' + (HALVES[k.halves - 1] ?? 'twists') : ''}`;
  if (way === 'back' && k.flips === 2 && !k.off) { if (k.shape === 'layout' && k.halves === 1) return 'Biles'; if (k.shape === 'tuck' && k.halves === 4) return 'Silivaş'; if (k.shape === 'layout' && k.halves === 4) return 'Moors'; }
  if (k.bars && k.flips === 1) return `${k.from > 0 ? 'Front flyaway' : 'Flyaway'} ${k.shape}${k.halves ? ' ' + twist : ''}`;
  if (k.gainer) return `Gainer ${many}back ${k.shape}`; if (k.beam && !k.off && k.shape === 'layout' && way === 'back' && k.flips === 1) return k.halves ? `Standing ${HALVES[k.halves]} twist` : 'Back layout step-out'; const s = `${many}${way} ${k.shape}${k.halves ? ' ' + twist : ''}`; return s[0].toUpperCase() + s.slice(1);
}
// What a skill pays in a show. Each extra flip is worth far more than the last; twists are worth more in a double. Meets use letters instead (judge.js).
export function value(k) {
  if (k.pays != null) return k.pays;
  if (k.kind === 'hands') return 0.1; if (k.kind === 'dance') return STEPS[k.id].pays ?? (STEPS[k.id].kind === 'leap' ? 0.2 : 0.1); if (k.kind === 'jump') return k.shape === 'straight' && !k.halves ? 0.05 : r2(0.2 + 0.1 * (k.halves ?? 0)); if (k.kind === 'turn') return r2(0.1 + 0.1 * Math.min(k.rounds, 5) + (k.leg ? 0.1 : 0)); if (!k.flips) return k.halves > 1 ? 0.1 : 0;
  return r2([0, 0.2, 0.8, 1.6][Math.min(3, k.flips)] + { tuck: 0, pike: 0.1, layout: 0.2 }[k.shape] * k.flips + k.halves * 0.1 * k.flips);
}
export class Floor {
  constructor({ help = 0, timed = false, stats = null, show = false, limit = show ? 90 : LIMIT, letters = [], level = 1, known = null, nerve = 0, limits = null, spot = null, hoist = 0, kindly = false } = {}) {
    this.kindly = kindly;
    this.spotter = spot; // the moves Coach is spotting her through, in a lesson
    this.strong = stats?.strength != null; this.limits = limits; // in her career: what she's strong enough for (shared/book.js). Without it, anything goes.
    this.nerve = nerve; this.perfect = 0; this.flex = ((stats?.flex ?? 5) - 5) / 5; this.wide = 1 - 0.3 * nerve;
    const s = (k) => ((stats?.[k] ?? 5) - 5) / 5; this.able = { top: FAST * (1 + 0.05 * s('speed')), up: 1 + 0.035 * s('power'), push: stats?.strength == null ? 1 + 0.035 * s('power') : push(stats.strength, hoist), /* `hoist`: Coach lifting her through it */ spin: 1 + 0.07 * s('spin'), steady: 1 - 0.3 * s('balance'), feet: 0.09 * s('landing'), tire: 1 - 0.4 * s('stamina') }; // stats: 0 to 10, and 5 is the plain rules. They nudge; timing still decides.
    Object.assign(this, { limit, show, letters, level, known, taken: [], points: 0, glow: 0, lit: 0, litTimes: 0, sticks: 0, idle: 0, linked: 0, misses: 0, keep: 0, cells: new Set(), beat: null, high: 0 });
    Object.assign(this, { help, timed, phase: 'stand', t: 0, clock: 0, x: -5.4, z: 5.4, dir: 0.75 * Math.PI, view: 0.75 * Math.PI, ran: 0, speed: 0, twist: 0, tired: 0, body: null, pulled: -9, was: 'mid', next: null, tap: null, soft: null, pass: [], done: [], passes: [], seen: {}, cuts: [], out: false, over: false, wobble: 0, tip: 0, events: [], seed: 7 });
  }
  say(e, more) { this.events.push({ e, ...more }); }
  // Every deduction remembers when it happened and which part of her it was, so the replay can point at it.
  cut(n, why, part = 'body') { if (n >= 0.05) this.cuts.push({ n: r2(n), why, part, at: this.clock }); }
  get facing() { return Math.cos(this.twist) >= 0 ? 1 : -1; }
  // Sticks to intentions: pulled back, or flicked somewhere soon after having been pulled back.
  read(i) {
    const zone = i.ry < -0.45 ? 'back' : i.ry > 0.55 ? 'up' : i.rx > 0.65 ? 'right' : i.rx < -0.65 ? 'left' : 'mid', fresh = zone !== this.was; if (this.was === 'back' && fresh) this.letGo = this.clock; if (zone === 'back' && fresh) this.pullAt = this.clock; this.was = zone; this.edge = fresh ? zone : null; this.mod = Math.min(2, Math.round(i.mod || 0)); this.tap = fresh && (zone === 'up' || zone === 'left' || zone === 'right') ? zone : null; if (zone === 'back') this.pulled = this.clock; if (this.fussing(fresh ? zone : 'mid')) { this.tap = null; return null; }
    return fresh && zone !== 'back' && zone !== 'mid' && this.clock - this.pulled < 0.24 ? zone : null;
  }
  // One press for each skill. Hammering the keys breaks her rhythm: until it stops, nothing more is heard, and the pass ends however she lands.
  fussing(zone) {
    this.fuss = Math.max(0, (this.fuss ?? 0) - (this.clock - (this.fussAt ?? this.clock)) * FUSS.calm); this.fussAt = this.clock; if (zone !== 'mid') this.fuss = Math.min(FUSS.most + 1, this.fuss + (zone === 'back' ? 0.5 : 1));
    if (!this.lost_ && this.fuss > FUSS.most) { this.lost_ = true; this.next = this.early = this.kept = null; this.say('cant', { why: 'Too many presses. One for each skill, in time with her' }); } else if (this.lost_ && this.fuss < 1) this.lost_ = false; return !!this.lost_;
  }
  tick(i, dt = DT) {
    i = this.stick = { lx: 0, ly: 0, rx: 0, ry: 0, mod: 0, ...i }; this.t += dt; this.clock += dt; if (this.lit > 0) this.lit = Math.max(0, this.lit - dt); const flick = this.read(i); if (!i.hold && this.was !== 'back') this.stale = false; this.zone = this.was; this[this.phase]?.(i, flick, dt); if (this.letters.length) this.reach(); const rest = this.phase === 'stand' || this.phase === 'settle';
    if (rest || this.phase === 'run') this.tired = Math.max(0, this.tired - dt * (rest ? 0.05 : 0.02)); if (this.phase === 'stand' && this.t > 1.2) this.idle += dt; if (!this.over) this.cells.add(Math.floor(clamp((this.x + EDGE) / 4, 0, 2.9)) * 3 + Math.floor(clamp((this.z + EDGE) / 4, 0, 2.9))); this.look(dt);
    // A show's combo stays alive while she keeps moving: dance it to the next corner and carry it into the next pass.
    if (this.show && this.pass.length && (rest || this.phase === 'run')) { this.keep -= dt * (this.phase === 'run' ? 0.45 : 1); if (this.keep <= 0) this.bank(); } else if (this.show) this.keep = KEEP;
    if (this.timed && !this.over && this.clock >= this.limit && (/stand|run/.test(this.phase) || (this.clock > this.limit + 3 && !/air|hands|hurdle|punch|leap|flight/.test(this.phase)))) { if (this.pass.length) this.bank(); this.finish(); }
  }
  finish() { this.over = true; this.to('end'); this.result = judge(this, this.level); this.say('end', { score: this.result }); }
  // Letters hang over the floor. Her hips have to pass through them.
  reach() { const y = this.phase === 'air' ? this.body.y : this.phase === 'dance' ? 1.2 : 0.86; for (const [n, [x, z, h]] of this.letters.entries()) if (!this.taken.includes(n) && Math.hypot(this.x - x, this.z - z) < 0.62 && Math.abs(y - h) < 0.46 && this.phase !== 'stand') { this.taken.push(n); this.say('letter', { n }); } }
  shine(n) { if (this.lit > 0) { if (n < -0.5) this.lit = this.glow = 0; return; } this.glow = clamp(this.glow + n); if (this.glow >= 1) { this.glow = 0; this.lit = 16; this.litTimes++; this.say('lit'); } }
  get tally() { return { points: this.points, letters: this.taken, lit: this.litTimes, sticks: this.sticks, skills: this.done, passes: this.passes, linked: this.linked, longest: this.longest ?? 0, high: this.high, perfect: this.perfect }; }
  to(phase) { this.phase = phase; this.t = 0; }
  get max() { return this.limits?.max ?? { halves: 99, flips: 99, rounds: 6 }; }
  // Which way is forward for the left stick: behind her while she moves, and down the longest line on the floor when she stops.
  far() { return Math.atan2(-Math.sign(this.x || -1) * 5.5 - this.x, -Math.sign(this.z || 1) * 5.5 - this.z); }
  look(dt) { const p = this.phase, busy = Math.hypot(this.stick.lx, this.stick.ly) > 0.3, to = ((p === 'stand' || p === 'settle') && !busy) || p === 'fall' ? this.far() : p === 'run' || p === 'hurdle' ? this.dir : null; if (to != null) { const d = wrap(to - this.view), rate = p === 'run' ? (Math.abs(d) > 2 ? 0 : 1.5) : 2.6; this.view += d * (1 - Math.exp(-dt * rate)); } }
  aim(i, dt, rate) { const m = Math.hypot(i.lx, i.ly); if (m < 0.3) return null; let want = this.view - Math.atan2(i.lx, i.ly); const near = wrap(this.far() - want); if (Math.abs(near) < 0.16 + 0.2 * this.help) want += near * (0.4 + 0.5 * this.help); const d = wrap(want - this.dir); this.dir += Math.sign(d) * Math.min(Math.abs(d), rate * dt); return Math.abs(d); }
  room() { const s = Math.sin(this.dir), c = Math.cos(this.dir), a = Math.abs(s) < 0.01 ? 99 : (Math.sign(s) * EDGE - this.x) / s, b = Math.abs(c) < 0.01 ? 99 : (Math.sign(c) * EDGE - this.z) / c; return Math.max(0, Math.min(a, b)); }
  // Metres of anything at all to land on ahead of her, over the line and all.
  get edges() { return !this.event; }
  left() { const s = Math.sin(this.dir), c = Math.cos(this.dir), to = (d, p) => (Math.abs(d) < 0.01 ? 99 : (Math.sign(d) * 6.95 - p) / d); return Math.max(0, Math.min(to(s, this.x), to(c, this.z))); }
  // Metres along the way she's going. The line only matters when she touches the floor outside it.
  move(d) { this.x = clamp(this.x + Math.sin(this.dir) * d, -6.95, 6.95); this.z = clamp(this.z + Math.cos(this.dir) * d, -6.95, 6.95); }
  touch() { const o = Math.max(Math.abs(this.x), Math.abs(this.z)) - EDGE; if (o > 0.02 && !this.out) { this.out = true; this.cut(o > 0.35 ? 0.3 : 0.1, o > 0.35 ? 'Both feet over the line' : 'A foot over the line', 'feet'); this.say('out'); } }
  stand(i, flick, dt) {
    this.speed = 0; const off = this.aim(i, dt, 11); if (off != null && off < 0.7 && this.room() > 0.45) { this.speed = 1.4; this.steps = this.ran = 0; this.to('run'); return this.say('run'); }
    if (this.rolls(i)) return; if (flick) this.loaded(flick); else if (this.tap) this.perform(SETS.tap[this.mod][this.tap]);
  }
  // Pulled back and flicked, standing still.
  loaded(flick) {
    if (flick === 'up') return this.hop(); if (flick === 'left') return this.perform('cartwheel'); this.spin('passe');
  }
  hop() { this.stale = !!this.stick.hold; this.j = { shape: 'straight', tw: 0, rate: 0 }; this.to('leap'); this.say('leap'); }
  spin(leg) { if (leg === 'wolf' && this.no('wolfturn')) leg = 'passe'; this.leg = leg; this.legUp = 0; this.half = false; this.spun = 0; this.tip = 0.02; this.tipping = 0; this.hand = 1; this.to('turn'); this.say('spin'); }
  // The extra button and a quick pull back, let go: down onto her back and over.
  rolls(i) { if (this.edge === 'back') this.rollMod = this.mod === 1; if (this.rollMod && this.was === 'mid' && this.letGo > this.pullAt && this.clock - this.letGo > 0.2 && this.clock - this.letGo < 0.4) { this.rollMod = false; this.perform('fwdroll'); return true; } return false; }
  // Not strong enough yet? Says why, once, and returns true.
  no(id) { const why = this.limits?.no(id); if (why) this.say('cant', why); return !!why; }
  run(i, flick, dt) {
    const m = Math.min(1, Math.hypot(i.lx, i.ly)), off = this.aim(i, dt, 9 - 6.6 * clamp(this.speed / FAST)), room = this.room(), brake = room < 0.35 + this.speed ** 2 / 26;
    if (off != null && !brake) this.speed += ((this.able.top + 0.2) * m * (off > 1 ? 0.25 : 1) - this.speed) * dt * (off > 1 ? 4 : 1.15) + (off <= 1 && this.speed < 1.6 ? 4 * m * dt : 0); /* off the mark at once */ else this.speed -= dt * (brake ? 13 : 6); const d = Math.max(0, this.speed) * dt; this.move(d); this.ran += d; this.steps += dt * (2.4 + this.speed * 0.36); if (Math.floor(this.steps) !== this.foot) { this.foot = Math.floor(this.steps); this.say('foot'); }
    if (this.speed < (off == null || brake ? 0.12 : 0.4)) return this.to('stand'); if (off == null && this.speed < 1 && (flick || this.tap)) { this.to('stand'); return this.stand(i, flick, dt); } /* as good as standing */ if (this.was === 'back' && this.speed > 2.2) { this.to('hurdle'); this.say('load'); } else if (this.tap && this.speed > 2.4) this.perform(SETS.run[this.mod][this.tap]); else if (this.tap) this.perform(SETS.tap[this.mod][this.tap]);
  }
  // Pulled back at a run: the hurdle step. The flick belongs where both feet come down.
  hurdle(i, flick, dt) { this.move(this.speed * dt); this.ran += this.speed * dt; if (flick && this.mod) return this.perform(SETS.runLoad[flick]); if (flick) return this.go(flick, timing(this.t - 0.3, (0.09 + 0.06 * this.help) * this.wide), i); if (this.t > 0.62) { this.speed *= 0.6; this.to('run'); } }
  // Dance. Each move is a recorded one, and it really takes her where the dancer went. Calling the next one before this one ends joins them.
  perform(id) { if (id === 'wolfturn') return this.spin('wolf'); while (this.no(id)) { id = this.limits.instead(id); if (!id) return; } const s = STEPS[id], q = this.beat ? clamp(1.15 - Math.abs(((this.clock - this.beat.at) / this.beat.every + 0.5) % 1 - 0.5) * 3) : 0.7, gap = this.clock - (this.danced ?? -9); this.d = { id, s, q, x: this.x, z: this.z, dir: this.dir, joined: gap < 0.45, speed: this.speed }; this.later = null; if (this.d.joined) this.linked++; this.to('dance'); this.say('dance', { id, q }); }
  dance(i, flick, dt) {
    const { s, x, z, dir } = this.d, u = Math.min(s.x.length - 1.001, this.t * 10), n = Math.floor(u), k = u - n, at = (l) => l[n] + (l[n + 1] - l[n]) * k, lx = at(s.x), lz = at(s.z), big = s.kind === 'leap' ? 0.75 + 0.07 * this.d.speed : 1; this.x = clamp(x + (Math.cos(dir) * lx + Math.sin(dir) * lz) * big, -6.95, 6.95); this.z = clamp(z + (Math.cos(dir) * lz - Math.sin(dir) * lx) * big, -6.95, 6.95); if (this.tap && this.t > s.time * 0.4) { this.later = this.tap; this.laterMod = this.mod; } this.touch();
    const other = this.edge && this.t < s.time * 0.38 && VARY[this.d.id]?.[this.edge]; if (other && !this.no(other)) { this.d.id = other; this.d.s = STEPS[other]; return this.say('swap', { id: other }); }
    if (this.t >= s.time - 0.1) { this.dir = dir + s.turn.at(-1); if (s.split && this.d.speed < 3.4 - 0.8 * this.flex) this.cut(0.1, `${s.name}: legs short of a full split`, 'knees'); this.q = this.d.q; this.k = { kind: 'dance', id: this.d.id }; this.add(this.k); this.danced = this.clock; this.l = { grade: 0, off: 0 }; if (this.later) { this.speed = 0; return this.perform(SETS[s.kind === 'leap' && this.room() > 3 ? 'run' : 'tap'][this.laterMod ?? 0][this.later]); } if (!this.show) this.bank(true); if (s.kind === 'leap' && Math.hypot(i.lx, i.ly) > 0.3) { this.speed = Math.max(2.4, this.d.speed * 0.8); this.steps = 0; this.to('run'); } else this.to('stand'); }
  }
  // Take-off. `q` 0..1: how well the flick matched the feet.
  go(where, q, i, extra = this.next ? this.next.mod === 1 : this.mod === 1, hard = this.next ? this.next.mod === 2 : this.mod === 2) {
     this.q = q; this.next = null; const from = this.facing; this.arab = false; this.say('go', { where, q }); this.soft = null; this.start = { twist: this.twist, from }; this.touch();
    if (where !== 'up') { this.k = { kind: 'hands', from, turn: where === 'right' }; if (extra && where === 'left' && from < 0 && !this.no('whip')) this.k = { ...this.k, whip: true, name: 'Whip back', worth: 1, pays: 0.2 }; this.last = 0.62 - 0.12 * (this.speed / FAST); this.to('hands'); return; }
    this.arab = extra && from < 0 && !this.no('arabian'); const p = this.power = clamp(0.64 * (this.speed / FAST) + 0.36 * q + 0.06 * this.help) * (1 - 0.22 * this.tired) + (this.lit > 0 ? 0.03 : 0), high = clamp(i.ly, -1, 1);
    this.told = false; const big = hard && !(this.event === 'beam' && !this.down) && !this.gainer && !this.no('throw') ? THROW : 1; this.body = launch({ x: 0, y: 0.98, vx: 1.2 + this.speed * 0.2, vy: (2.75 + 2.1 * p + 0.22 * high) * (from > 0 ? 0.96 : 1) * this.able.push, angle: 0.06, spin: (0.92 + 0.72 * p) * (0.92 - 0.14 * high) * this.able.spin * (this.strong ? (this.able.push > 1 && this.event === 'beam' && !this.down ? 1 : whirl(this.able.push)) : 1) * big });
    Object.assign(this.body, { twist: this.twist, wrap: 0, fold: { tuck: 0, pike: 0 }, least: 1 }); this.low = false; this.stale = !!i.hold; this.to('air');
  }
  // A flick a moment too soon isn't lost: it waits, and goes as soon as it can. It's never better than a bit off. A sideways one held down is a pike, so only a real flick counts.
  soon(open, near) { if (this.tap && near && !this.next) this.early = { where: this.tap, mod: this.mod, at: this.clock }; const e = this.early; if (!e || !open || this.next) return null; if (this.clock - e.at > 0.2 || (e.where !== 'up' && this.was === e.where)) { this.early = null; return null; } return e; }
  hurry(e) { this.call(e.where, 9, 0.08, 0.35); this.next.mod = e.mod; }
  // The next skill, called mid-skill. The first call is the one she commits to.
  call(where, late, room, least = 0) { this.early = null; if (this.next) return; const q = Math.max(least, timing(late, (room + 0.06 * this.help) * this.wide)); if (q > 0.88) this.perfect++; this.next = { where, q, mod: this.mod }; this.say('call', { where, q }); }
  hands(i, flick, dt) { const k = this.t / this.last; this.span = 1.95 * (0.8 + 0.2 * this.q); this.move((this.span / this.last) * dt); if (this.tap && k > 0.2) this.call(this.tap, this.t - CALL * this.last, 0.08); const e = this.soon(k > 0.2, k > 0.03 && k <= 0.2); if (e) this.hurry(e); if (!this.touched && k > 0.36) { this.touched = true; this.say('hands'); this.touch(); }
    if (k >= 1) { this.touched = false; if (this.k.turn) this.twist += Math.PI; const drag = (1.9 * Math.max(0, 0.72 - this.q) / 0.72) * (1 - 0.55 * this.help); /* a sloppy one bleeds the speed the next one needed */ this.speed = Math.max(2.2, Math.min(FAST, this.speed + (this.k.from > 0 ? 0.55 : 0.8) * this.q - 0.3 - drag)); if (drag > 0.55) { this.slowed = name(this.k); this.say('slow', { k: this.k }); } if (this.q < 0.35) this.cut(0.1, `${name(this.k)}: off the rhythm`, 'arms'); this.add(this.k); this.contact({ grade: 0, name: 'stick', off: 0, tw: 0 }); } }
  // Coach's hand on her back. In a lesson's first two steps he opens her up if she holds the shape too long, and stops a twist that's gone far enough.
  spotted() {
    const b = this.body, mv = this.spotter?.[this.pass.length] ?? this.spotter?.at(-1); if (!mv?.flips) return {}; const twist = mv.halves && Math.abs(b.twist - this.start.twist) + Math.abs(b.twistRate) * 0.05 >= mv.halves * Math.PI; if (!mv.shape || mv.shape === 'layout') return { twist };
    if (!b.helped && b.fold[mv.shape] > 0.14) { let { i, vy, y, angle } = b; const base = this.base(), want = SHAPES.straight.i; for (let n = 0; n < 400 && !(vy < 0 && y - base <= 0.84); n++) { i += (want - i) * (1 - Math.exp(-DT / 0.085)); vy -= G * DT; y += vy * DT; angle += (b.spin / i) * DT; } if (angle >= mv.flips * TAU - 0.12) { b.helped = true; b.spin *= clamp((mv.flips * TAU - b.angle) / Math.max(0.1, angle - b.angle), 0.75, 1); /* and steadies her if she's going too fast to stop */ } }
    return { twist, open: b.helped };
  }
  // A twist isn't free: she drops one arm, her body tips over a few degrees, and part of the flip turns into twist. So a flip with no spin in it hardly twists at all.
  // Real flight: her spin can't change in the air, only her shape. Twisting wraps the arms in, which also makes her flip a little quicker.
  air(i, flick, dt) {
    const b = this.body, z = this.was, left = this.floorIn(); if (z !== 'back') this.low = left < 0.34 && b.vy < 0; if (this.tap && b.vy < 0 && left < (this.tap === 'up' ? 0.42 : 0.34)) this.call(this.tap, left - SPOT, 0.09); { const open = b.vy < 0 && left < (this.early?.where === 'up' ? 0.42 : 0.34), e = this.soon(open, b.vy < 0 && !open && left < 0.52); if (e) this.hurry(e); } const full = this.max.flips < 2 && b.angle > TAU * 0.8, hand = this.spotted(), shape = this.next || full || hand.open || this.launching(b) || ((z === 'back' || z === 'left' || z === 'right') && this.opens(b)) ? 'straight' : z === 'back' && !this.low ? 'tuck' : z === 'left' || z === 'right' ? 'pike' : 'straight', s = SHAPES[shape], snap = 1 - Math.exp(-dt / 0.085);
    if (full && z === 'back' && !this.low && left > 0.3 && !this.told) { this.told = true; this.say('cant', this.limits.why('double')); }
    const gone = Math.abs(b.twist - this.start.twist) + Math.abs(b.twistRate) * 0.05, over = gone >= this.max.halves * Math.PI, ask = Math.abs(i.lx) > 0.3 ? i.lx : 0, tw = this.arab && gone < Math.PI ? 1 : over || hand.twist ? 0 : ask; if (over && ask && !this.told) { this.told = true; this.say('cant', this.limits.why('twist')); } b.wrap += ((tw ? 1 : 0) - b.wrap) * (1 - Math.exp(-dt / 0.08)); const want = shape === 'straight' ? s.i - 0.045 * b.wrap : s.i; b.i += (want - b.i) * snap; b.legs += (s.legs - b.legs) * snap; if (shape !== 'straight') b.fold[shape] += dt; b.least = Math.min(b.least, b.i);
    const long = clamp((b.i - 0.085) / 0.14); b.twistRate += (tw * 20.5 * this.able.spin * (0.4 + 0.6 * long) * (b.turn ??= clamp(0.62 + 0.3 * b.spin, 0.8, 1.06)) - b.twistRate) * (1 - Math.exp(-dt / (tw ? 0.09 : 0.05))); this.shape = shape;
    if (shape === 'straight') this.right(b, dt); b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.angle += (b.spin / b.i) * dt; b.twist += b.twistRate * dt; b.t += dt; b.peak = Math.max(b.peak, b.y); this.twist = b.twist; this.move(b.vx * dt); if (this.was === 'back' && this.low) this.soft ??= this.clock; else if (this.was !== 'back') this.soft = null;
    if (b.vy < 0 && b.y - this.base() <= Math.max(0.3, b.legs * Math.cos(b.angle))) this.landed();
  }
  // On the trampoline the key that starts a flip is also the key for a pike. Until it's let go, or clearly held on purpose, it only means the flip.
  // And on a keyboard, Down is what loads the jump: still holding it as she leaves the floor isn't asking for a tuck. She goes up tall first, and only tucks if it's pressed again or clearly held.
  launching(b) { if (this.stale && b.t > 0.3) this.stale = false; return !!this.stale && this.was === 'back'; }
  // A little help, in practice and shows only (`kindly`; a lesson has its coach, and judges allow none): stretched out in the air, she finds just enough spin (or loses it) to come round to her feet.
  eased() { return this.kindly && this.help > 0; }
  // And with plenty of help she opens out of a held tuck by herself, once she has a whole flip and no time for another.
  opens(b) { if (b.opened) return true; if (!this.eased() || this.help < 0.5 || b.t < 0.3) return false; const T = this.floorIn(), n = Math.floor((b.angle + (b.spin / 0.27) * T + 0.35) / TAU); return (b.opened = n >= 1 && b.angle + (b.spin / b.i) * Math.max(0, T - 0.14) < (n + 1) * TAU - 0.5); }
  right(b, dt) { if (!this.eased() || b.t < 0.15) return; const T = this.floorIn(), rate = b.spin / b.i, end = b.angle + rate * T, n = Math.max(1, Math.round(end / TAU)), miss = n * TAU - 0.05 * rate - end; if (n > this.max.flips || Math.abs(miss) > 2.2 || T < 0.05) return; b.lent ??= b.spin; const want = clamp((rate + miss / T) * b.i, b.lent * 0.72, b.lent * 1.55); b.spin += (want - b.spin) * (1 - Math.exp(-dt * 7)) * this.help; }
  // How well she knows this one, 0 to 1 (shared/skills.js). A skill she's done a hundred times is steadier, and nerves don't touch it.
  sure(k) { return k && this.known?.sure ? this.known.sure(k) : 0; }
  // How far below her starting height the floor is (nothing here; on beam and bars a dismount goes all the way down).
  base() { return 0; }
  floorIn() { const b = this.body; return (b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * G * (b.y - this.base() - 0.84)))) / G; }
  landed() {
    const b = this.body, rate = b.spin / b.i, flips = Math.round((b.angle - 0.06) / TAU), off = lean(b.angle) + 0.05 * rate, turned = b.twist - this.start.twist, halves = Math.round(Math.abs(turned) / Math.PI), tw = Math.abs(Math.abs(turned) - halves * Math.PI), open = (b.legs - 0.36) / 0.5;
    let bad = Math.abs(off) * 1.75 + Math.max(0, tw - 0.25) * 0.75 + Math.max(0, 0.8 - open) * 0.8 + (this.soft === null && !this.next ? 0.4 : 0); const sure = this.sure({ kind: 'salto', from: this.start.from, flips, halves, shape: shaped(b.fold), ...(this.down ? { off: true } : {}) }); bad = Math.max(0, bad - this.help * 0.32 - this.able.feet - 0.14 * sure + (sure ? 0 : 0.1 * this.nerve)); const lying = Math.max(Math.abs(off), Math.abs(lean(b.angle)) - 0.1), grade = lying > FLAT + (this.event === 'beam' ? 0.15 : 0) ? 4 : bad < 0.26 ? 0 : bad < 0.52 ? 1 : bad < 0.88 ? 2 : bad < 1.3 ? 3 : 4, f = b.fold, shape = shaped(f);
    const k = { kind: 'salto', from: this.start.from, flips, halves, shape, ...(this.arab && halves ? { arab: true } : {}), ...(this.gainer ? { gainer: true } : {}), ...(this.event === 'beam' ? { beam: true } : {}), ...(this.event === 'bars' ? { bars: true } : {}), ...(this.offName && !flips ? this.offName : {}) }; this.gainer = false; if (this.down) k.off = true; const n = name(k), l = { grade, bad, name: ['stick', 'hop', 'step', 'steps', 'fall'][grade], off, tw, way: off < 0 ? 'short' : 'over', open, rate, drop: b.vy, vx: b.vx, flat: lying > SPRING }; this.twist = this.start.twist + Math.sign(turned) * halves * Math.PI; this.speed *= 0.74; this.tired = clamp(this.tired + value(k) * 0.13 * this.able.tire); this.high = Math.max(this.high, b.peak); this.touch();
    if (grade === 4) return this.crash(k, l, `Fall on ${n.toLowerCase()}`);
    if (flips) { if (shape === 'layout' && f.tuck > 0.03) this.cut(0.1, `${n}: bent knees`, 'knees'); if (shape === 'tuck' && flips === 1 && b.least > 0.15) this.cut(0.1, `${n}: loose tuck`, 'knees'); if (tw > 0.45) this.cut(tw > 0.8 ? 0.3 : 0.1, `${n}: twist not finished`, 'hips'); if (Math.abs(lean(b.angle)) > 0.42) this.cut(Math.abs(lean(b.angle)) > 0.7 ? 0.3 : 0.1, `${n}: ${off < 0 ? 'landed short, chest down' : 'over-turned'}`, 'chest'); if (b.peak < 1.55 && this.level > 2) this.cut(0.1, `${n}: not enough height`, 'body'); }
    this.add(k); this.pass.at(-1).grade = grade; if (!grade) this.sticks++; this.shine([0.24, 0.14, 0.05, -0.1][grade]); this.say('land', { ...l, k }); this.contact(l);
  }
  // Down for real. Everything not banked is gone.
  crash(k, l, why) { this.cut(1, why, 'body'); this.lost = this.pass; if (this.timed && !this.show && this.pass.length) { /* the judges only lose the one she fell on: the ones she'd already landed count */ const p = this.pass.filter((x) => x.k !== k); for (const x of p) this.seen[x.name] = (this.seen[x.name] ?? 0) + 1; this.done.push(...p); if (p.length) this.passes.push({ skills: p, sum: r2(p.reduce((s, x) => s + x.v, 0)), points: 0 }); } this.pass = []; this.misses = 0; this.shine(-1); this.next = null; this.l = { ...l, grade: 4, name: 'fall' }; this.fell = k; this.body ??= { y: 0.8, vy: 0, vx: 1.5, spin: 0, i: 0.27, angle: 0 }; this.to('fall'); this.say('land', { ...this.l, k }); }
  add(k) { const n = name(k), learned = !this.known || this.known(n, k), times = this.pass.filter((x) => x.name === n).length + (this.seen[n] ?? 0), v = r2(value(k) * [1, 0.5, 0.2, 0][Math.min(3, times)] * (learned ? 1 : 0.5)), prev = this.pass.at(-1), link = prev && k.kind === 'salto' && prev.k.kind === 'salto' && k.flips && this.clock - prev.at < 2.2 ? 0.2 : 0; this.pass.push({ k, name: n, v, link, q: this.q, at: this.clock, early: !learned }); this.say('skill', { name: n, v, link, k, early: !learned }); if (k.kind !== 'jump') this.shine(this.q > 0.6 ? 0.06 : -0.03); }
  contact(l) { this.l = l; this.answered = !!this.next || this.was === 'back'; this.to('punch'); this.say('feet'); this.touch(); }
  // Feet on the floor. If the next skill has been called it goes straight on; holding back lands it; a flick a moment late still goes, badly.
  punch(i, flick, dt) {
    if (this.l.flat) { if (this.next) this.next = null; this.l.grade ||= 1; } // not over her feet: there's nothing to spring from, so she has to save it
    if (this.next && this.edges && this.left() < 1.2) { this.next = null; this.answered = true; this.say('cant', { why: 'No floor left. Land it, then turn around' }); } // out of floor: the pass ends here, on her feet
    this.move((this.next ? 2.7 : 2.7 * Math.exp(-this.t * 9)) * dt); if (this.tap && !this.next && !this.l.flat && this.t < 0.12 && this.l.grade < 3) { this.next = { where: this.tap, q: 0.3, mod: this.mod }; this.say('call', this.next); } if (this.was === 'back') this.answered = true;
    if (this.next && this.l.grade < 3) { if (this.t >= CONTACT) this.go(this.next.where, this.next.q * [1, 0.85, 0.6][this.l.grade], i); return; } this.next = null;
    if (this.l.grade) { if (this.t > 0.05) { const w = this.l.off < 0 ? -1 : 1, p = 0.27 * this.l.bad; this.stagger(w * p * 0.45, w * p * 0.55 * W, true); } return; }
    if (!this.answered && this.t > 0.12 && !(this.kindly && !this.timed && this.help >= 0.5 && this.pass.at(-1)?.k.kind === 'salto')) return this.trip(); /* in practice a flip that comes down well just lands */ if (this.t > 0.3) this.close();
  }
  stagger(c, v, safe) { this.save = new Catch(c, v, { steady: this.able.steady, safe }); this.to('saving'); }
  // No call and no landing: the speed carries her on. The first time in a pass she always stays up; how many steps it takes is up to physics, and to how soon you hold back.
  trip() { this.misses++; const k = this.pass.at(-1).k; this.missed = true; this.l = { grade: 2, bad: 1, off: 0.35, tw: 0, way: 'trip', name: 'steps' }; this.say('miss', { k, n: this.misses }); this.stagger(-0.06, 0.75 + 0.2 * this.speed + 0.35 * (this.misses - 1), this.misses < 2 || this.help > 0.4); }
  save_(dt) { const s = this.save, x = s.c + s.foot, r = s.tick(dt, this.was === 'back'); this.move((s.c + s.foot - x) * 1); if (s.landed) { s.landed = false; this.say('foot'); this.touch(); } return r; }
  get steadying() { return this.phase === 'saving' ? this.save : null; }
  close() { this.pretty = false; this.modWas = this.mod === 1; (this.l ??= { off: 0 }).grade ??= 0; this.misses = 0; this.settled = this.clock; if (!this.show) this.bank(true); this.keep = KEEP; this.speed = 0; this.next = null; this.out = false; this.to('settle'); }
  bank(moving = false) { const p = this.pass, sum = r2(p.reduce((s, x) => s + x.v + x.link, 0)); for (const x of p) this.seen[x.name] = (this.seen[x.name] ?? 0) + 1; this.done.push(...p); const times = p.length, points = Math.round(sum * 100) * 10 * times * (this.lit > 0 ? 2 : 1); this.points += points; this.longest = Math.max(this.longest ?? 0, times); this.passes.push({ skills: p, sum, points }); this.pass = []; this.say('bank', { sum, n: times, skills: p, points, doubled: this.lit > 0, moving }); }
  // She can go straight on from here: run, dance, turn.
  // The finish. The extra button on its own, once she's down and steady: arms up, chin up. The crowd loves it; the judges only care that she was steady.
  finish_() { const down = this.mod === 1 && !this.tap && this.was !== 'back', fresh = down && !this.modWas; this.modWas = this.mod === 1; if (!fresh || this.pretty || this.t < 0.2 || (this.l?.grade ?? 0) > 1) return; this.pretty = true; this.prettyAt = this.t; if (this.show) { this.points += 250; this.shine(0.08); } this.say('pretty', { points: this.show ? 250 : 0 }); }
  settle(i, flick, dt) { this.finish_(); if (this.pretty && this.t < this.prettyAt + 0.9 && Math.hypot(i.lx, i.ly) < 0.3 && !this.tap && !this.kept) return; if (this.tap) this.kept = { tap: this.tap, flick, mod: this.mod, at: this.clock }; if (this.t < 0.34) return; const e = this.kept; this.kept = null; if (e && this.clock - e.at < 0.3 && !this.over) { /* pressed while she was still landing: it waited, and goes now */ this.face(); this.to('stand'); this.mod = e.mod; return e.flick ? this.loaded(e.flick) : this.perform(SETS.tap[e.mod][e.tap]); } const busy = Math.hypot(i.lx, i.ly) > 0.3; if (this.t > 0.85 || (busy && this.t > 0.45) || (this.tap && !flick)) { this.face(); this.to('stand'); if (this.tap) this.perform(DANCE[this.tap]); } }
  face() { if (this.facing < 0) this.dir += Math.PI; this.dir = wrap(this.dir); this.twist = 0; }
  fall() { this.speed = 0; if (this.t > 2.3) { this.face(); this.out = false; this.body = null; this.to('stand'); } }
  // A jump from standing. What she's holding in the air is the shape: up is a split, back a tuck, right a straddle, left a pike, the extra button a wolf. Steering turns her.
  leap(i, flick, dt) {
    const j = this.j ??= { shape: 'straight', tw: 0, rate: 0 }, t = this.t; if (!this.mod) j.free = true; if (t > 0.1 && t < 0.4) { const arrow = { up: 'split', back: this.stale ? null : 'tuck', right: 'straddle', left: 'pike' }[this.was], s = this.mod === 1 && (j.free || (!arrow && t > 0.24)) ? 'wolf' : this.mod === 2 ? { up: 'ring', back: 'sheep' }[this.was] : arrow; if (s) j.shape = this.limits?.no(s + 'jump') ? 'split' : s; }
    const ask = t > 0.08 && t < 0.66 && Math.abs(i.lx) > 0.3 ? Math.sign(i.lx) : 0, most = Math.min(3, this.max.jump ?? 3) * Math.PI, left = most - Math.abs(j.tw) - Math.abs(j.rate) * 0.04; j.rate += ((left > 0 ? ask : 0) * 17.5 * this.able.spin - j.rate) * (1 - Math.exp(-dt / 0.05)); if (t > 0.72) j.rate = 0; j.tw += j.rate * dt;
    if (t < 0.88) return; const halves = Math.round(Math.abs(j.tw) / Math.PI), off = Math.abs(Math.abs(j.tw) - halves * Math.PI); this.k = { kind: 'jump', shape: j.shape, halves }; if (off > 0.5) this.cut(0.1, `${name(this.k)}: turn not finished`, 'hips'); if (halves % 2) this.about(); this.q = 1; this.add(this.k); this.l = { grade: 0, off: 0 }; this.j = null; this.close();
  }
  about() { this.dir = wrap(this.dir + Math.PI); }
  // A turn on one foot is a balance, like a manual: she tips, you catch her with the left stick. The longer you hold, the harder it gets.
  turn(i, flick, dt) {
    if (this.mod === 1 && this.leg === 'passe') this.legUp += dt; if (this.was === 'mid' && this.spun < 1.6 && this.t > 0.02) this.half = true; const speed = (7.6 - 0.35 * this.t) * clamp((this.t - 0.06) / 0.16); /* she winds up first */ this.spun += speed * dt; this.seed = (this.seed * 16807) % 2147483647; const gust = this.seed / 2147483647 - 0.5; this.tipping += (this.tip * (5 + this.t * 1.6) * (0.5 + 0.5 * this.able.steady) + gust * 3.2 * this.able.steady + i.lx * 3.4 - this.tipping * 1.1) * dt; this.tip += this.tipping * dt;
    const rounds = Math.floor((this.spun + 0.5) / TAU), let_go = this.was === 'mid' || this.was === 'up'; if (Math.abs(this.tip) > 1) { this.cut(0.3, 'Lost balance in a turn', 'feet'); if (!this.show) this.pass = []; this.say('wobble'); this.l = { grade: 2, off: this.tip, bad: 0.8 }; this.tip = 0; this.k = { kind: 'turn', rounds: 1, ...(this.leg === 'wolf' ? { leg: 'wolf' } : {}) }; return this.stagger(0.12, 0.45, true); }
    if (this.half && this.spun >= Math.PI - 0.1) { this.q = 1; this.k = { kind: 'turn', rounds: 0.5, ...(this.leg === 'wolf' ? { leg: 'wolf' } : {}) }; this.about(); this.add(this.k); this.l = { grade: 0, off: 0 }; this.tip = 0; return this.close(); }
    if (!this.half && ((let_go && rounds >= 1) || rounds >= this.max.rounds)) { this.q = 1; const up = this.legUp > this.t * 0.45 && !this.no('legup'); this.k = { kind: 'turn', rounds, ...(this.leg === 'wolf' ? { leg: 'wolf' } : up ? { leg: 'up' } : {}) }; const loose = Math.abs(this.spun - rounds * TAU); if (loose > 0.9) this.cut(0.1, 'Turn not finished square', 'hips'); this.add(this.k); this.l = { grade: 0, off: 0 }; this.tip = 0; this.close(); }
  }
  saving(i, flick, dt) { const r = this.save_(dt); if (r === 'fall') { const k = this.pass.at(-1)?.k ?? this.k, why = this.missed ? `Fell out of ${name(k).toLowerCase()}` : 'Could not hold the landing'; this.missed = false; return this.crash(k, { ...this.l, off: this.save.c > 0 ? 0.5 : -0.5, way: this.save.c > 0 ? 'over' : 'short', drop: -1, vx: this.save.v }, why); }
  if (r === 'up') { const c = stepping(this.save.steps), k = this.pass.at(-1)?.k ?? this.k; if (c.n && k?.kind !== 'turn') this.cut(c.n, `${this.missed ? 'Stumbled out of ' + name(k).toLowerCase() : name(k)}: ${c.why}`, 'feet'); this.say('saved', { steps: this.save.steps.length, n: c.n, missed: this.missed }); this.missed = false; this.l.grade = this.save.steps.length ? Math.min(3, this.save.steps.length) : this.l.grade; this.close(); }
  }
}
