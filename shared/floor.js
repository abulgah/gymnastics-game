// Floor exercise. Two sticks, like a skateboarding game:
//   right (rx, ry) is her body: pull back to load, flick to go. Up: into the air. Left: over the hands. Right: over the hands and turn around.
//     In the air: back is tuck, sideways is pike, let go is straight. Pulling back again before the floor bends her knees, and loads the next flick.
//   left (lx, ly) is where she's going: forward runs. At take-off, still pushing forward is high and easy; let go, or pull back, to spin harder. In the air, sideways twists.
// No skill is chosen from a list. The name and the value come from what her body really did (name(), value()).
import { DT, G, TAU, SHAPES, launch, lean } from './flight.js'; import { timing } from './vault.js';
export const LONG = 16.6, FAST = 7.2, SNAPT = 0.09, LIMIT = 60; // metres corner to corner, m/s, the best moment to flick after the feet touch, seconds of music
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
  constructor({ help = 0, timed = false } = {}) { Object.assign(this, { help, timed, phase: 'stand', t: 0, clock: 0, u: 0.5, way: 1, speed: 0, twist: 0, tired: 0, body: null, pulled: -9, was: 'mid', want: null, soft: null, pass: [], done: [], passes: [], seen: {}, cuts: [], out: false, over: false, wobble: 0, tip: 0, events: [], seed: 7 }); }
  say(e, more) { this.events.push({ e, ...more }); }
  cut(n, why) { if (n >= 0.05) this.cuts.push({ n: r2(n), why, at: this.clock }); }
  get facing() { return Math.cos(this.twist) >= 0 ? 1 : -1; }
  // Sticks to intentions: pulled back, or flicked somewhere soon after having been pulled back.
  read(i) {
    const zone = i.ry < -0.45 ? 'back' : i.ry > 0.55 ? 'up' : i.rx > 0.65 ? 'right' : i.rx < -0.65 ? 'left' : 'mid', fresh = zone !== this.was; this.was = zone; if (zone === 'back') { if (fresh) this.pulledAt = this.clock; this.pulled = this.clock; }
    return fresh && zone !== 'back' && zone !== 'mid' && this.clock - this.pulled < 0.24 ? zone : null;
  }
  tick(i, dt = DT) {
    i = this.stick = { lx: 0, ly: 0, rx: 0, ry: 0, ...i }; this.t += dt; this.clock += dt; const flick = this.read(i); this.zone = this.was; this[this.phase]?.(i, flick, dt);
    if (this.phase === 'stand' || this.phase === 'settle') this.tired = Math.max(0, this.tired - dt * 0.05);
    if (this.timed && !this.over && this.clock >= LIMIT && (this.phase === 'stand' || this.phase === 'run')) { this.over = true; this.phase = 'end'; this.t = 0; this.result = this.score(); this.say('end', { score: this.result }); }
  }
  to(phase) { this.phase = phase; this.t = 0; }
  stand(i, flick, dt) {
    const home = this.u < LONG / 2 ? 0.5 : LONG - 0.5; this.walking = Math.abs(this.u - home) > 0.05; if (this.walking) this.u += Math.sign(home - this.u) * Math.min(Math.abs(home - this.u), dt * 2.6);
    if (i.ly > 0.4) { this.way = this.u < LONG / 2 ? 1 : -1; this.twist = 0; this.speed = 1.5; this.steps = 0; this.to('run'); this.say('run'); }
    else if (flick === 'up') { this.to('leap'); this.say('leap'); } else if (flick) { this.spun = 0; this.tip = 0.02 * (flick === 'left' ? -1 : 1); this.tipping = 0; this.hand = flick === 'left' ? -1 : 1; this.to('turn'); this.say('spin'); }
  }
  run(i, flick, dt) {
    if (i.ly > 0.2) this.speed += (FAST + 0.2 - this.speed) * dt * 1.15; else this.speed -= dt * 5; this.move(this.speed * dt); this.steps += dt * (2.4 + this.speed * 0.36); if (Math.floor(this.steps) !== this.foot) { this.foot = Math.floor(this.steps); this.say('foot'); }
    if (this.speed < 1.2) return this.to('stand'); if (this.room() < 0.6) { this.speed = 0; return this.to('stand'); }
    if (this.was === 'back') { this.to('hurdle'); this.say('load'); } else if (flick) this.go(flick, 0.3, i);
  }
  // Pulled back at a run: the hurdle step. The flick belongs where both feet come down.
  hurdle(i, flick, dt) { this.move(this.speed * dt); if (flick) return this.go(flick, timing(this.t - 0.3, 0.09 + 0.06 * this.help), i); if (this.t > 0.62) { this.speed *= 0.6; this.to('run'); } }
  room() { return this.way > 0 ? LONG - this.u : this.u; }
  move(d) { this.u += d * this.way; const out = this.u < 0 || this.u > LONG; if (out && !this.out) { this.out = true; this.cut(0.1, 'Out of bounds'); this.say('out'); } }
  // Take-off. `q` 0..1: how well the flick matched the feet.
  go(where, q, i) {
    this.q = q; const from = this.facing; this.say('go', { where, q }); this.soft = null; this.start = { twist: this.twist, from };
    if (where !== 'up') {
      this.k = { kind: 'hands', from, turn: where === 'right' }; this.last = 0.66 - 0.12 * (this.speed / FAST); this.to('hands'); return;
    }
    const p = this.power = clamp(0.64 * (this.speed / FAST) + 0.36 * q + 0.06 * this.help) * (1 - 0.22 * this.tired), high = clamp(i.ly, -1, 1);
    this.body = launch({ x: 0, y: 0.98, vx: 1.2 + this.speed * 0.2, vy: (2.75 + 2.1 * p + 0.22 * high) * (from > 0 ? 0.96 : 1), angle: 0.06, spin: (0.92 + 0.72 * p) * (0.92 - 0.14 * high) });
    Object.assign(this.body, { twist: this.twist, wrap: 0, fold: { tuck: 0, pike: 0 } }); this.low = false; this.to('air');
  }
  hands(i, flick, dt) { const k = this.t / this.last; this.move((2.05 / this.last) * dt * (0.75 + 0.25 * this.q)); this.down(i); if (flick) this.want = { flick, at: this.clock }; if (!this.touched && k > 0.36) { this.touched = true; this.say('hands'); }
    if (k >= 1) { this.touched = false; if (this.k.turn) this.twist += Math.PI; this.speed = Math.min(FAST, this.speed + (this.k.from > 0 ? 0.55 : 0.8) * this.q - 0.3); if (this.q < 0.35) this.cut(0.1, `${name(this.k)}: off the rhythm`); this.add(this.k); this.contact({ grade: 0, name: 'stick', off: 0, tw: 0 }); } }
  // Real flight: her spin can't change in the air, only her shape. Twisting wraps the arms in, which also makes her flip a little quicker.
  air(i, flick, dt) {
    const b = this.body, z = this.was, left = this.floorIn(); if (z !== 'back') this.low = left < 0.34 && b.vy < 0; const shape = z === 'back' && !this.low ? 'tuck' : z === 'left' || z === 'right' ? 'pike' : 'straight', s = SHAPES[shape], snap = 1 - Math.exp(-dt / 0.085);
    const tw = Math.abs(i.lx) > 0.3 ? i.lx : 0; b.wrap += ((tw ? 1 : 0) - b.wrap) * (1 - Math.exp(-dt / 0.08)); const want = shape === 'straight' ? s.i - 0.045 * b.wrap : s.i; b.i += (want - b.i) * snap; b.legs += (s.legs - b.legs) * snap; if (shape !== 'straight') b.fold[shape] += dt;
    const long = clamp((b.i - 0.085) / 0.14); b.twistRate += (tw * 20.5 * (0.4 + 0.6 * long) - b.twistRate) * (1 - Math.exp(-dt / (tw ? 0.09 : 0.05))); this.shape = shape;
    b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.angle += (b.spin / b.i) * dt; b.twist += b.twistRate * dt; b.t += dt; b.peak = Math.max(b.peak, b.y); this.twist = b.twist; this.move(b.vx * dt); this.down(i); if (flick) this.want = { flick, at: this.clock };
    if (b.vy < 0 && b.y <= Math.max(0.3, b.legs * Math.cos(b.angle))) this.landed();
  }
  floorIn() { const b = this.body; return (b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * G * (b.y - 0.84)))) / G; }
  down() { if (this.was === 'back' && (this.phase === 'hands' || this.low)) this.soft ??= this.clock; else if (this.was !== 'back') this.soft = null; }
  landed() {
    const b = this.body, rate = b.spin / b.i, flips = Math.round((b.angle - 0.06) / TAU), off = lean(b.angle) + 0.05 * rate, turned = b.twist - this.start.twist, halves = Math.round(Math.abs(turned) / Math.PI), tw = Math.abs(Math.abs(turned) - halves * Math.PI), open = (b.legs - 0.36) / 0.5;
    let bad = Math.abs(off) * 1.75 + Math.max(0, tw - 0.25) * 0.75 + Math.max(0, 0.8 - open) * 0.8 + (this.soft === null ? 0.24 : 0); bad = Math.max(0, bad - this.help * 0.32); const grade = bad < 0.26 ? 0 : bad < 0.52 ? 1 : bad < 0.88 ? 2 : bad < 1.3 ? 3 : 4, f = b.fold, shape = f.tuck > 0.12 && f.tuck >= f.pike ? 'tuck' : f.pike > 0.12 ? 'pike' : 'layout';
    const k = { kind: 'salto', from: this.start.from, flips, halves, shape }, l = { grade, name: ['stick', 'hop', 'step', 'steps', 'fall'][grade], off, tw, way: off < 0 ? 'short' : 'over', open }; this.twist = this.start.twist + Math.sign(turned) * halves * Math.PI; this.speed *= 0.74; this.tired = clamp(this.tired + value(k) * 0.13);
    if (grade === 4) { this.cut(1, `Fall on ${name(k).toLowerCase()}`); this.lost = this.pass; this.pass = []; this.l = l; this.fell = k; this.to('fall'); this.say('land', { ...l, k }); return; }
    this.cut([0, 0.1, 0.2, 0.4][grade], `${name(k)}: ${['', 'small hop', 'a step', 'several steps'][grade]}`); this.add(k); this.pass.at(-1).grade = grade; this.say('land', { ...l, k }); this.contact(l);
  }
  add(k) { const n = name(k), times = this.pass.filter((x) => x.name === n).length + (this.seen[n] ?? 0), v = r2(value(k) * [1, 0.5, 0.2, 0][Math.min(3, times)]), prev = this.pass.at(-1), link = prev && k.kind === 'salto' && prev.k.kind === 'salto' && k.flips ? 0.2 : 0; this.pass.push({ k, name: n, v, link, q: this.q }); this.say('skill', { name: n, v, link, k }); }
  contact(l) { const i0 = this.stick; this.l = l; this.to('punch'); this.say('feet'); if (this.want && this.clock - this.want.at < 0.14) { const w = this.want; this.want = null; if (l.grade < 3) return this.go(w.flick, timing(-(SNAPT) - (this.clock - w.at) * 0.6, 0.08 + 0.06 * this.help), i0); } this.want = null; }
  // Feet on the floor: the moment that decides whether this is a landing or a link.
  punch(i, flick, dt) { this.move(this.speed * 0.35 * dt * Math.exp(-this.t * 8)); if (flick && this.l.grade < 3) return this.go(flick, timing(this.t - SNAPT, 0.07 + 0.06 * this.help) * [1, 0.85, 0.6][this.l.grade], i); if (this.t > 0.3) this.bank(); }
  bank() { const p = this.pass, sum = r2(p.reduce((s, x) => s + x.v + x.link, 0)); for (const x of p) this.seen[x.name] = (this.seen[x.name] ?? 0) + 1; this.done.push(...p); this.passes.push({ skills: p, sum }); this.pass = []; this.speed = 0; this.out = false; this.to('settle'); this.say('bank', { sum, n: p.length, skills: p }); }
  settle() { if (this.t > 0.85) { this.twist = 0; this.to('stand'); } }
  fall() { if (this.t === 0) return; this.speed = 0; if (this.t > 1.5) { this.twist = 0; this.out = false; this.to('stand'); } }
  leap(i, flick) { this.k = { kind: 'jump' }; if (this.t > 0.62) { this.q = 1; this.add(this.k); this.bank(); } }
  // A turn on one foot is a balance, like a manual: she tips, you catch her with the left stick. The longer you hold, the harder it gets.
  turn(i, flick, dt) {
    const speed = 7.6 - 0.35 * this.t; this.spun += speed * dt; this.seed = (this.seed * 16807) % 2147483647; const gust = this.seed / 2147483647 - 0.5; this.tipping += (this.tip * (5 + this.t * 1.6) + gust * 3.2 + i.lx * 3.4 - this.tipping * 1.1) * dt; this.tip += this.tipping * dt;
    const rounds = Math.floor((this.spun + 0.5) / TAU), let_go = this.was === 'mid' || this.was === 'up'; if (Math.abs(this.tip) > 1 - 0) { this.cut(0.3, 'Lost balance in a turn'); this.pass = []; this.say('wobble'); this.speed = 0; this.l = { grade: 2, off: 0 }; return this.to('settle'); }
    if ((let_go && rounds >= 1) || rounds >= 6) { this.q = 1; this.k = { kind: 'turn', rounds }; const loose = Math.abs(this.spun - rounds * TAU); if (loose > 0.9) this.cut(0.1, 'Turn not finished square'); this.add(this.k); this.l = { grade: 0, off: 0 }; this.bank(); }
  }
  score() {
    const best = [...this.done].sort((a, b) => b.v - a.v).slice(0, 8), d = r2(best.reduce((s, x) => s + x.v, 0) + this.done.reduce((s, x) => s + x.link, 0)), cuts = [...this.cuts], has = (f) => this.done.some((x) => f(x.k));
    if (!has((k) => k.kind === 'jump')) cuts.push({ n: 0.5, why: 'No leap or jump' }); if (!has((k) => k.kind === 'turn')) cuts.push({ n: 0.5, why: 'No turn' }); if (!has((k) => k.kind === 'salto' && k.from > 0 && k.flips) || !has((k) => k.kind === 'salto' && k.from < 0 && k.flips)) cuts.push({ n: 0.5, why: 'Needs a front and a back flip' });
    const e = r2(Math.max(0, 10 - cuts.reduce((s, c) => s + c.n, 0))); return { d, e, total: r2(d + e), cuts, best };
  }
}
