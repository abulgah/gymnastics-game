// Floor exercise. Two sticks, like a skateboarding game:
//   right (rx, ry) is her body: pull back to load, flick to go. Up: into the air. Left: over the hands. Right: over the hands and turn around.
//     In the air: back is tuck, sideways is pike, let go is straight. Pulling back again before the floor bends her knees, and loads the next flick.
//   left (lx, ly) is where she's going: forward runs. At take-off, still pushing forward is high and easy; let go, or pull back, to spin harder. In the air, sideways twists.
// A pass never stops between skills. The next one is called in the middle of this one: flick to carry on, or hold back to land. Her feet arrive either way, and with no answer she trips.
// No skill is chosen from a list. The name and the value come from what her body really did (name(), value()).
import { DT, G, TAU, SHAPES, launch, lean } from './flight.js'; import { timing } from './vault.js';
export const LONG = 16.6, FAST = 7.2, CONTACT = 0.075, CALL = 0.58, SPOT = 0.16, LIMIT = 60; // metres corner to corner, m/s, how long her feet are down between skills, the best moment to call the next one (how far through going over the hands; seconds before the feet land from the air), seconds of music
const TWO = Math.PI / 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), r2 = (x) => Math.round(x * 100) / 100;
const HALVES = ['', 'half', 'full', '1½', 'double full', '2½', 'triple full', '3½', 'quadruple full'];
export function name(k) {
  if (k.kind === 'hands') return k.from > 0 ? (k.turn ? 'Round-off' : 'Front handspring') : k.turn ? 'Back handspring half turn' : 'Back handspring';
  if (k.kind === 'jump') return 'Split jump'; if (k.kind === 'turn') return k.rounds < 2 ? 'Full turn' : k.rounds === 2 ? 'Double turn' : k.rounds === 3 ? 'Triple turn' : `${k.rounds} turns`;
  const way = k.from > 0 ? 'front' : 'back', many = ['', '', 'double ', 'triple '][k.flips] ?? `${k.flips}x `, twist = HALVES[k.halves] ?? `${k.halves / 2} twists`; if (!k.flips) return k.halves ? `Jump ${twist}` : 'Straight jump';
  const s = `${many}${way} ${k.shape}${k.halves ? ' ' + twist : ''}`; return s[0].toUpperCase() + s.slice(1);
}
// Difficulty in points. Each extra flip is worth far more than the last; twists are worth more in a double.
export function value(k) {
  if (k.kind === 'hands') return 0.1; if (k.kind === 'jump') return 0.2; if (k.kind === 'turn') return r2(0.1 + 0.1 * Math.min(k.rounds, 5)); if (!k.flips) return k.halves > 1 ? 0.1 : 0;
  return r2([0, 0.2, 0.8, 1.6][Math.min(3, k.flips)] + { tuck: 0, pike: 0.1, layout: 0.2 }[k.shape] * k.flips + k.halves * 0.1 * k.flips);
}
export class Floor {
  constructor({ help = 0, timed = false, stats = null, show = false, limit = show ? 90 : LIMIT, letters = [] } = {}) {
    const s = (k) => ((stats?.[k] ?? 5) - 5) / 5; this.able = { top: FAST * (1 + 0.05 * s('speed')), up: 1 + 0.035 * s('power'), spin: 1 + 0.07 * s('spin'), steady: 1 - 0.3 * s('balance'), feet: 0.09 * s('landing'), tire: 1 - 0.4 * s('stamina') }; // stats: 0 to 10, and 5 is the plain rules. They nudge; timing still decides.
    Object.assign(this, { limit, show, letters, taken: [], points: 0, glow: 0, lit: 0, litTimes: 0, sticks: 0 }); Object.assign(this, { help, timed, phase: 'stand', t: 0, clock: 0, u: 0.5, way: 1, speed: 0, twist: 0, tired: 0, body: null, pulled: -9, was: 'mid', next: null, tap: null, soft: null, pass: [], done: [], passes: [], seen: {}, cuts: [], out: false, over: false, wobble: 0, tip: 0, events: [], seed: 7 });
  }
  say(e, more) { this.events.push({ e, ...more }); }
  cut(n, why) { if (n >= 0.05) this.cuts.push({ n: r2(n), why, at: this.clock }); }
  get facing() { return Math.cos(this.twist) >= 0 ? 1 : -1; }
  // Sticks to intentions: pulled back, or flicked somewhere soon after having been pulled back.
  read(i) {
    const zone = i.ry < -0.45 ? 'back' : i.ry > 0.55 ? 'up' : i.rx > 0.65 ? 'right' : i.rx < -0.65 ? 'left' : 'mid', fresh = zone !== this.was; this.was = zone; this.tap = fresh && (zone === 'up' || zone === 'left' || zone === 'right') ? zone : null; if (zone === 'back') { if (fresh) this.pulledAt = this.clock; this.pulled = this.clock; }
    return fresh && zone !== 'back' && zone !== 'mid' && this.clock - this.pulled < 0.24 ? zone : null;
  }
  tick(i, dt = DT) {
    i = this.stick = { lx: 0, ly: 0, rx: 0, ry: 0, ...i }; this.t += dt; this.clock += dt; if (this.lit > 0) this.lit = Math.max(0, this.lit - dt); const flick = this.read(i); this.zone = this.was; this[this.phase]?.(i, flick, dt); if (this.letters.length) this.reach();
    if (this.phase === 'stand' || this.phase === 'settle') this.tired = Math.max(0, this.tired - dt * 0.05);
    if (this.timed && !this.over && this.clock >= this.limit && (this.phase === 'stand' || this.phase === 'run')) { this.over = true; this.phase = 'end'; this.t = 0; this.result = this.score(); this.say('end', { score: this.result }); }
  }
  // Letters hang along the diagonal. Her hips have to pass through them.
  reach() { const y = this.phase === 'air' ? this.body.y : 0.86; for (const [n, [u, h]] of this.letters.entries()) if (!this.taken.includes(n) && Math.abs(this.u - u) < 0.5 && Math.abs(y - h) < 0.42 && this.phase !== 'stand') { this.taken.push(n); this.say('letter', { n }); } }
  shine(n) { if (this.lit > 0) { if (n < -0.5) this.lit = this.glow = 0; return; } this.glow = clamp(this.glow + n); if (this.glow >= 1) { this.glow = 0; this.lit = 16; this.litTimes++; this.say('lit'); } }
  get tally() { return { points: this.points, letters: this.taken, lit: this.litTimes, sticks: this.sticks, skills: this.done, passes: this.passes }; }
  to(phase) { this.phase = phase; this.t = 0; }
  stand(i, flick, dt) {
    const home = this.u < LONG / 2 ? 0.5 : LONG - 0.5; this.walking = Math.abs(this.u - home) > 0.05; if (this.walking) this.u += Math.sign(home - this.u) * Math.min(Math.abs(home - this.u), dt * 2.6);
    if (i.ly > 0.4) { this.way = this.u < LONG / 2 ? 1 : -1; this.twist = 0; this.speed = 1.5; this.steps = 0; this.to('run'); this.say('run'); }
    else if (flick === 'up') { this.to('leap'); this.say('leap'); } else if (flick) { this.spun = 0; this.tip = 0.02 * (flick === 'left' ? -1 : 1); this.tipping = 0; this.hand = flick === 'left' ? -1 : 1; this.to('turn'); this.say('spin'); }
  }
  run(i, flick, dt) {
    if (i.ly > 0.2) this.speed += (this.able.top + 0.2 - this.speed) * dt * 1.15; else this.speed -= dt * 5; this.move(this.speed * dt); this.steps += dt * (2.4 + this.speed * 0.36); if (Math.floor(this.steps) !== this.foot) { this.foot = Math.floor(this.steps); this.say('foot'); }
    if (this.speed < 1.2) return this.to('stand'); if (this.room() < 0.6) { this.speed = 0; return this.to('stand'); }
    if (this.was === 'back') { this.to('hurdle'); this.say('load'); } else if (flick) this.go(flick, 0.3, i);
  }
  // Pulled back at a run: the hurdle step. The flick belongs where both feet come down.
  hurdle(i, flick, dt) { this.move(this.speed * dt); if (flick) return this.go(flick, timing(this.t - 0.3, 0.09 + 0.06 * this.help), i); if (this.t > 0.62) { this.speed *= 0.6; this.to('run'); } }
  room() { return this.way > 0 ? LONG - this.u : this.u; }
  move(d) { this.u += d * this.way; const out = this.u < 0 || this.u > LONG; if (out && !this.out) { this.out = true; this.cut(0.1, 'Out of bounds'); this.say('out'); } }
  // Take-off. `q` 0..1: how well the flick matched the feet.
  go(where, q, i) {
    this.q = q; this.next = null; const from = this.facing; this.say('go', { where, q }); this.soft = null; this.start = { twist: this.twist, from };
    if (where !== 'up') {
      this.k = { kind: 'hands', from, turn: where === 'right' }; this.last = 0.62 - 0.12 * (this.speed / FAST); this.to('hands'); return;
    }
    const p = this.power = clamp(0.64 * (this.speed / FAST) + 0.36 * q + 0.06 * this.help) * (1 - 0.22 * this.tired) + (this.lit > 0 ? 0.03 : 0), high = clamp(i.ly, -1, 1);
    this.body = launch({ x: 0, y: 0.98, vx: 1.2 + this.speed * 0.2, vy: (2.75 + 2.1 * p + 0.22 * high) * (from > 0 ? 0.96 : 1) * this.able.up, angle: 0.06, spin: (0.92 + 0.72 * p) * (0.92 - 0.14 * high) * this.able.spin });
    Object.assign(this.body, { twist: this.twist, wrap: 0, fold: { tuck: 0, pike: 0 } }); this.low = false; this.to('air');
  }
  // The next skill, called mid-skill. The first call is the one she commits to.
  call(where, late, room) { if (this.next) return; const q = timing(late, room + 0.06 * this.help); this.next = { where, q }; this.say('call', { where, q }); }
  hands(i, flick, dt) { const k = this.t / this.last; this.move((1.95 / this.last) * dt * (0.8 + 0.2 * this.q)); if (this.tap && k > 0.2) this.call(this.tap, this.t - CALL * this.last, 0.08); if (!this.touched && k > 0.36) { this.touched = true; this.say('hands'); }
    if (k >= 1) { this.touched = false; if (this.k.turn) this.twist += Math.PI; this.speed = Math.min(FAST, this.speed + (this.k.from > 0 ? 0.55 : 0.8) * this.q - 0.3); if (this.q < 0.35) this.cut(0.1, `${name(this.k)}: off the rhythm`); this.add(this.k); this.contact({ grade: 0, name: 'stick', off: 0, tw: 0 }); } }
  // Real flight: her spin can't change in the air, only her shape. Twisting wraps the arms in, which also makes her flip a little quicker.
  air(i, flick, dt) {
    const b = this.body, z = this.was, left = this.floorIn(); if (z !== 'back') this.low = left < 0.34 && b.vy < 0; if (this.tap && b.vy < 0 && left < (this.tap === 'up' ? 0.42 : 0.34)) this.call(this.tap, left - SPOT, 0.09); const shape = this.next ? 'straight' : z === 'back' && !this.low ? 'tuck' : z === 'left' || z === 'right' ? 'pike' : 'straight', s = SHAPES[shape], snap = 1 - Math.exp(-dt / 0.085);
    const tw = Math.abs(i.lx) > 0.3 ? i.lx : 0; b.wrap += ((tw ? 1 : 0) - b.wrap) * (1 - Math.exp(-dt / 0.08)); const want = shape === 'straight' ? s.i - 0.045 * b.wrap : s.i; b.i += (want - b.i) * snap; b.legs += (s.legs - b.legs) * snap; if (shape !== 'straight') b.fold[shape] += dt;
    const long = clamp((b.i - 0.085) / 0.14); b.twistRate += (tw * 20.5 * this.able.spin * (0.4 + 0.6 * long) - b.twistRate) * (1 - Math.exp(-dt / (tw ? 0.09 : 0.05))); this.shape = shape;
    b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.angle += (b.spin / b.i) * dt; b.twist += b.twistRate * dt; b.t += dt; b.peak = Math.max(b.peak, b.y); this.twist = b.twist; this.move(b.vx * dt); this.down(i);
    if (b.vy < 0 && b.y <= Math.max(0.3, b.legs * Math.cos(b.angle))) this.landed();
  }
  floorIn() { const b = this.body; return (b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * G * (b.y - 0.84)))) / G; }
  down() { if (this.was === 'back' && this.low) this.soft ??= this.clock; else if (this.was !== 'back') this.soft = null; }
  landed() {
    const b = this.body, rate = b.spin / b.i, flips = Math.round((b.angle - 0.06) / TAU), off = lean(b.angle) + 0.05 * rate, turned = b.twist - this.start.twist, halves = Math.round(Math.abs(turned) / Math.PI), tw = Math.abs(Math.abs(turned) - halves * Math.PI), open = (b.legs - 0.36) / 0.5;
    let bad = Math.abs(off) * 1.75 + Math.max(0, tw - 0.25) * 0.75 + Math.max(0, 0.8 - open) * 0.8 + (this.soft === null && !this.next ? 0.4 : 0); bad = Math.max(0, bad - this.help * 0.32 - this.able.feet); const grade = bad < 0.26 ? 0 : bad < 0.52 ? 1 : bad < 0.88 ? 2 : bad < 1.3 ? 3 : 4, f = b.fold, shape = f.tuck > 0.12 && f.tuck >= f.pike ? 'tuck' : f.pike > 0.12 ? 'pike' : 'layout';
    const k = { kind: 'salto', from: this.start.from, flips, halves, shape }, l = { grade, name: ['stick', 'hop', 'step', 'steps', 'fall'][grade], off, tw, way: off < 0 ? 'short' : 'over', open }; this.twist = this.start.twist + Math.sign(turned) * halves * Math.PI; this.speed *= 0.74; this.tired = clamp(this.tired + value(k) * 0.13 * this.able.tire);
    if (grade === 4) { this.cut(1, `Fall on ${name(k).toLowerCase()}`); this.lost = this.pass; this.pass = []; this.shine(-1); this.next = null; this.l = l; this.fell = k; this.to('fall'); this.say('land', { ...l, k }); return; }
    this.cut([0, 0.1, 0.2, 0.4][grade], `${name(k)}: ${['', 'small hop', 'a step', 'several steps'][grade]}`); this.add(k); this.pass.at(-1).grade = grade; if (!grade) this.sticks++; this.shine([0.24, 0.14, 0.05, -0.15][grade]); this.say('land', { ...l, k }); this.contact(l);
  }
  add(k) { const n = name(k), times = this.pass.filter((x) => x.name === n).length + (this.seen[n] ?? 0), v = r2(value(k) * [1, 0.5, 0.2, 0][Math.min(3, times)]), prev = this.pass.at(-1), link = prev && k.kind === 'salto' && prev.k.kind === 'salto' && k.flips ? 0.2 : 0; this.pass.push({ k, name: n, v, link, q: this.q }); this.say('skill', { name: n, v, link, k }); if (k.kind !== 'jump') this.shine(this.q > 0.6 ? 0.06 : -0.03); }
  contact(l) { this.l = l; this.answered = !!this.next || this.was === 'back' || l.grade > 1; this.to('punch'); this.say('feet'); }
  // Feet on the floor. If the next skill has been called it goes straight on; holding back lands it; a flick a moment late still goes, badly.
  punch(i, flick, dt) {
    this.move((this.next ? 2.7 : 2.7 * Math.exp(-this.t * 9)) * dt); if (this.tap && !this.next && this.t < 0.12 && this.l.grade < 3) { this.next = { where: this.tap, q: 0.3 }; this.say('call', this.next); } if (this.was === 'back') this.answered = true;
    if (this.next && this.l.grade < 3) { if (this.t >= CONTACT) this.go(this.next.where, this.next.q * [1, 0.85, 0.6][this.l.grade], i); return; }
    if (!this.answered && this.t > 0.12) return this.trip(); if (this.t > 0.3) this.bank();
  }
  // All that speed and nowhere to put it. While she's still learning she staggers out of it; later she goes down.
  trip() {
    const k = this.pass.at(-1).k, down = this.help < 0.5; this.l = { grade: down ? 4 : 3, name: down ? 'fall' : 'steps', off: 0.35, tw: 0, way: 'trip' }; this.say('land', { ...this.l, k });
    if (!down) { this.cut(0.4, `Tripped out of ${name(k).toLowerCase()}`); return this.bank(); } this.cut(1, `Tripped after ${name(k).toLowerCase()}`); this.lost = this.pass; this.pass = []; this.shine(-1); this.fell = k; this.body = { y: 0.8 }; this.to('fall');
  }
  bank() { const p = this.pass, sum = r2(p.reduce((s, x) => s + x.v + x.link, 0)); for (const x of p) this.seen[x.name] = (this.seen[x.name] ?? 0) + 1; this.done.push(...p); const times = p.length, points = Math.round(sum * 100) * 10 * times * (this.lit > 0 ? 2 : 1); this.points += points; this.passes.push({ skills: p, sum, points }); this.pass = []; this.next = null; this.speed = 0; this.out = false; this.to('settle'); this.say('bank', { sum, n: times, skills: p, points, doubled: this.lit > 0 }); }
  settle() { if (this.t > 0.85) { this.twist = 0; this.to('stand'); } }
  fall() { if (this.t === 0) return; this.speed = 0; if (this.t > 1.5) { this.twist = 0; this.out = false; this.to('stand'); } }
  leap(i, flick) { this.k = { kind: 'jump' }; if (this.t > 0.62) { this.q = 1; this.add(this.k); this.bank(); } }
  // A turn on one foot is a balance, like a manual: she tips, you catch her with the left stick. The longer you hold, the harder it gets.
  turn(i, flick, dt) {
    const speed = 7.6 - 0.35 * this.t; this.spun += speed * dt; this.seed = (this.seed * 16807) % 2147483647; const gust = this.seed / 2147483647 - 0.5; this.tipping += (this.tip * (5 + this.t * 1.6) * (0.5 + 0.5 * this.able.steady) + gust * 3.2 * this.able.steady + i.lx * 3.4 - this.tipping * 1.1) * dt; this.tip += this.tipping * dt;
    const rounds = Math.floor((this.spun + 0.5) / TAU), let_go = this.was === 'mid' || this.was === 'up'; if (Math.abs(this.tip) > 1 - 0) { this.cut(0.3, 'Lost balance in a turn'); this.pass = []; this.say('wobble'); this.speed = 0; this.l = { grade: 2, off: 0 }; return this.to('settle'); }
    if ((let_go && rounds >= 1) || rounds >= 6) { this.q = 1; this.k = { kind: 'turn', rounds }; const loose = Math.abs(this.spun - rounds * TAU); if (loose > 0.9) this.cut(0.1, 'Turn not finished square'); this.add(this.k); this.l = { grade: 0, off: 0 }; this.bank(); }
  }
  score() {
    const best = [...this.done].sort((a, b) => b.v - a.v).slice(0, 8), d = r2(best.reduce((s, x) => s + x.v, 0) + this.done.reduce((s, x) => s + x.link, 0)), cuts = [...this.cuts], has = (f) => this.done.some((x) => f(x.k));
    if (!has((k) => k.kind === 'jump')) cuts.push({ n: 0.5, why: 'No leap or jump' }); if (!has((k) => k.kind === 'turn')) cuts.push({ n: 0.5, why: 'No turn' }); if (!has((k) => k.kind === 'salto' && k.from > 0 && k.flips) || !has((k) => k.kind === 'salto' && k.from < 0 && k.flips)) cuts.push({ n: 0.5, why: 'Needs a front and a back flip' });
    const e = r2(Math.max(0, 10 - cuts.reduce((s, c) => s + c.n, 0))); return { d, e, total: r2(d + e), cuts, best };
  }
}
