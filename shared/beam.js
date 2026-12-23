// Balance beam: five metres long, ten centimetres wide, as high as her chest. Everything the floor taught her, on a line, and she has to stay on top of it.
//   Left stick up and down walks; left stick sideways is balance: she is always tipping a little, and you catch it. Flick without loading to dance (right, and hold: a turn), or to leap if she's walking.
//   Pull back then flick: left is a back handspring, right is a cartwheel, up is a back tuck. Call the next one in the middle, just like on floor. Off the end, up is the way down.
import { TAU } from './flight.js'; import { Floor, name, value } from './floor.js'; import { STEPS } from './steps.js';
export const TOP = 1.25, LONG = 2.5, WIDE = 0.05; const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), QUARTER = Math.PI / 2;
export class Beam extends Floor {
  constructor(o = {}) { super({ limit: 60, ...o }); this.event = 'beam'; this.x = -2; this.z = 0; this.dir = this.view = QUARTER; this.tip = 0.05; this.tipping = 0; this.shaky = 0; this.down = false; this.letters = []; }
  base() { return this.down ? -TOP : 0; }
  far() { return Math.sin(this.dir) >= 0 ? QUARTER : -QUARTER; }
  look() { this.view = /stand|run|dance|turn/.test(this.phase) ? this.dir : this.view; }
  touch() {} reach() {}
  room() { return Math.sin(this.dir) > 0 ? LONG - this.x : this.x + LONG; }
  move(d) { this.x += Math.sin(this.dir) * d; if (!this.down && this.phase !== 'air') this.x = clamp(this.x, -LONG - 0.3, LONG + 0.3); }
  // Balance: an upside-down pendulum again, sideways this time. A clean skill hardly moves her; a bad one throws her at the edge.
  sway(i, dt, hard = 1) {
    this.seed = (this.seed * 16807) % 2147483647; const gust = this.seed / 2147483647 - 0.5, free = 1 - 0.55 * this.help; this.tipping += (this.tip * 3.1 * hard * this.able.steady * free + gust * 2.6 * hard * this.able.steady + i.lx * 4.2 - this.tipping * 1.5) * dt; this.tip += this.tipping * dt; const a = Math.abs(this.tip);
    if (a > 0.62 && !this.shook) { this.shook = true; this.cut(0.1, 'Wobble', 'hips'); this.say('sway'); } if (a > 0.86 && this.shook === true) { this.shook = 2; this.cut(0.2, 'Big wobble', 'hips'); } if (a < 0.25) this.shook = false; if (a > 1) { this.slip('Fell off the beam'); return true; }
  }
  slip(why) { this.side = Math.sign(this.tip) || 1; this.crash(this.k ?? { kind: 'dance', id: 'kick' }, { off: 0, tw: 0, way: 'off', drop: 0, vx: 0 }, why); }
  stand(i, flick, dt) {
    if (this.sway({ ...i }, dt, this.shaky > 0 ? 1.25 : 0.8)) return; this.shaky = Math.max(0, this.shaky - dt); if (flick) return this.load(flick, i); if (this.tap === 'right') { this.spun = 0; this.tip *= 0.5; this.hand = 1; this.to('turn'); return this.say('spin'); } if (this.tap) return this.perform(this.tap === 'up' ? 'kick' : 'arabesque');
    if (Math.abs(i.ly) > 0.4) { if (i.ly < 0) { if (this.t < 0.25) return; this.dir += Math.PI; this.dir = Math.atan2(Math.sin(this.dir), Math.cos(this.dir)); this.say('about'); this.t = 0; if (this.turns++ > 3) this.turns = 0; return; } if (this.room() > 0.25) { this.speed = 0.6; this.steps = this.ran = 0; this.to('run'); } }
  }
  run(i, flick, dt) {
    if (this.sway(i, dt, 0.95)) return; const go = i.ly > 0.3 && this.room() > 0.22; this.speed += ((go ? 1.9 : 0) - this.speed) * dt * (go ? 2 : 9); this.move(this.speed * dt); this.ran += this.speed * dt; this.steps += dt * (1.3 + this.speed * 0.7); if (Math.floor(this.steps) !== this.foot) { this.foot = Math.floor(this.steps); this.say('foot'); }
    if (flick) return this.load(flick, i); if (this.tap) return this.perform(this.room() > 1.5 && this.speed > 1 ? 'leap' : this.tap === 'left' ? 'arabesque' : 'kick'); if (this.speed < 0.35) this.to('stand');
  }
  // From standing, handsprings and tucks go backwards; a cartwheel goes the way she's facing. Close to the end, up is the dismount.
  load(flick, i) {
    this.q = 0.75; const end = LONG - Math.abs(this.x) < 0.75; if (flick === 'up' || flick === 'left') { if (flick === 'up' && end && this.room() < 0.75) { this.down = true; this.speed = 4.6; return this.go('up', 0.8, i); } this.dir += Math.PI; this.twist = Math.PI; if (flick === 'up' && this.room() < 0.75) this.down = true; } if (flick === 'right' && this.room() < 1.5) return this.wob(0.5); this.speed = 3.6; this.go(flick, 0.8, i);
  }
  // Called skills use the same moment as on floor. The last flip goes off the end if there's no beam left under it.
  go(where, q, i) { if (where !== 'up' && !this.down && this.room() < 1.25) { this.next = null; this.wob(0.5); return this.close(); } if (where === 'up' && !this.down && this.room() < 1.1) this.down = true; this.speed = this.down ? 5.2 : Math.min(this.speed, 4.2); super.go(where, q, i); if (where === 'up') { const b = this.body; b.vx = this.down ? Math.max(2.1, this.room() / 0.75 + 0.6) : 0.75; if (!this.down) b.vy *= 1.03; } else { this.last = 0.66; if (this.k.turn) this.k = { ...this.k, name: 'Cartwheel' }; } }
  hands(i, flick, dt) { const k = this.t / this.last; this.move((1.15 / this.last) * dt); if (this.tap && k > 0.2) this.call(this.tap, this.t - 0.58 * this.last, 0.08); if (!this.touched && k > 0.36) { this.touched = true; this.say('hands'); } if (k >= 1) { this.touched = false; if (this.k.turn) this.twist += Math.PI; if (this.q < 0.35) this.cut(0.1, `${name(this.k)}: off the rhythm`, 'arms'); this.add(this.k); this.wob((1 - this.q) * 0.75); this.contact({ grade: 0, name: 'stick', off: 0, tw: 0 }); } }
  add(k) { if (this.down) k.off = true; super.add(k); }
  // A landing that would be a step on floor is a wobble up here.
  stagger(c, v, safe) { if (this.down) return super.stagger(c, v, safe); this.wob(clamp((this.l.bad ?? 0.6) * 0.95, 0.3, 0.98)); this.close(); }
  trip() { if (this.down) return super.trip(); this.misses++; this.say('miss', { k: this.pass.at(-1).k, n: this.misses }); this.wob(0.62 + 0.12 * this.misses); this.close(); }
  wob(n) { this.seed = (this.seed * 16807) % 2147483647; const s = this.seed % 2 ? 1 : -1; this.tip = clamp(this.tip * 0.3 + s * n * 0.42, -0.7, 0.7); this.tipping = s * n * 1.15 * (1 - 0.45 * this.help); this.shaky = 0.8; }
  punch(i, flick, dt) { if (!this.down && this.sway(i, dt, 0.8)) return; const x = this.x; super.punch(i, flick, dt); if (!this.down && this.phase === 'punch') this.x = x + (this.x - x) * 0.2; }
  settle(i, flick, dt) { if (this.down) { if (this.t > 1.1) { if (this.timed) { if (this.pass.length) this.bank(); this.finish(); } else this.mount(); } return; } if (this.sway(i, dt, 0.9)) return; super.settle(i, flick, dt); }
  dance(i, flick, dt) { const x = this.x, s = this.d.s, leap = s.kind === 'leap'; if (this.sway(i, dt, 0.7)) return; const dir = this.dir; super.dance(i, flick, dt); if (this.phase === 'fall') return; if (leap) { const k = clamp(this.t / s.time); if (this.phase === 'dance') this.x = clamp(this.d.x + Math.sin(this.d.dir) * 1.35 * k, -LONG, LONG); else { this.x = clamp(this.d.x + Math.sin(this.d.dir) * 1.35, -LONG, LONG); this.wob(0.35); } } else this.x = this.d.x; this.z = 0; this.dir = this.d?.dir ?? dir; }
  turn(i, flick, dt) { super.turn(i, flick, dt); if (this.phase === 'saving' || (this.phase === 'settle' && this.l?.grade === 2)) { this.phase = 'stand'; this.wob(0.8); } }
  leap(i, flick) { super.leap(i, flick); if (this.phase !== 'leap') this.wob(0.3); }
  fall() { if (this.t > 2.6) this.mount(); }
  mount() { this.x = clamp(this.x, -1.9, 1.9); if (this.down) this.x = -2; this.z = 0; this.down = false; this.dir = this.view = QUARTER; this.twist = 0; this.tip = 0.04; this.tipping = 0; this.speed = 0; this.body = null; this.shook = false; this.misses = 0; this.say('mount'); this.to('stand'); }
}
