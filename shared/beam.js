// Balance beam: five metres long, ten centimetres wide, as high as her chest. Everything the floor taught her, on a line, and she has to stay on top of it.
//   Left stick up and down walks; left stick sideways is balance: she is always tipping a little, and you catch it. Flick without loading to dance (right, and hold: a turn), or to leap if she's walking.
//   Pull back then flick: left is a back handspring, right is a cartwheel, up is a back tuck. Call the next one in the middle, just like on floor. Off the end, up is the way down.
import { TAU } from './flight.js'; import { Floor, name, value } from './floor.js'; import { SETS, STEPS } from './acts.js';
import { MOUNTS } from './mounts.js';
export const CLIMB = 2.5, STAND_OFF = 0.44; /* seconds to get back up, and how far from the beam she stands to do it */ export const TOP = 1.25, LONG = 2.5, WIDE = 0.05, BACK = 1.55; /* metres; BACK is a back handspring, feet to feet: trained women measure 1.48 to 1.65 (Rev Bras Med Esporte 19(4), 2013) */ const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), QUARTER = Math.PI / 2;
export class Beam extends Floor {
  // `mounts`: she starts on the mat beside the beam and chooses how to get on. `calm`: how much the beam forgives, easier in the lower divisions.
  constructor(o = {}) { super({ limit: 60, ...o }); this.event = 'beam'; this.calm = [0.3, 0.3, 0.42, 0.55, 0.7, 0.85, 1][this.level] ?? 1; this.savedAt = -9; this.x = -2; this.z = 0; this.dir = this.view = QUARTER; this.tip = 0.05; this.tipping = 0; this.shaky = 0; this.down = false; this.letters = []; if (o.mounts) this.wait(); }
  wait() { this.waiting = true; this.x = -3.3; this.down = true; this.dir = this.view = QUARTER; this.twist = 0; this.tip = this.tipping = 0; this.to('ready'); }
  // Getting on. Each way up is one arrow, with Space or E for the harder ones.
  ready(i, flick) { const id = flick ? MOUNTS.beam.load[this.mod]?.[flick] : this.tap ? MOUNTS.beam.tap[this.mod]?.[this.tap] : null; if (!id || this.no(id)) return; this.m = { id, s: MOUNTS.all[id] }; this.to('mounting'); this.say('go', { where: 'up', q: 0.8 }); }
  mounting(i, flick, dt) { const { id, s } = this.m; if (this.t < s.time) return; this.waiting = false; this.down = false; this.x = s.x1; this.z = 0; this.dir = this.view = QUARTER; this.tip = 0.04; this.tipping = 0; this.shaky = 0.4; this.speed = 0; this.q = 0.8; this.add({ kind: 'mount', id, name: s.name, worth: s.worth, pays: s.pays }); this.l = { grade: 0, off: 0 }; this.say('mount'); if (!this.show) this.bank(true); this.to('stand'); }
  base() { return this.down ? -TOP : 0; }
  far() { return Math.sin(this.dir) >= 0 ? QUARTER : -QUARTER; }
  look() { this.view = /stand|run|dance|turn/.test(this.phase) ? this.dir : this.view; }
  touch() {} reach() {}
  room() { return Math.sin(this.dir) > 0 ? LONG - this.x : this.x + LONG; }
  move(d) { this.x += Math.sin(this.dir) * d; if (!this.down && this.phase !== 'air') this.x = clamp(this.x, -LONG - 0.3, LONG + 0.3); }
  // Balance: an upside-down pendulum again, sideways this time. A clean skill hardly moves her; a bad one throws her at the edge.
  sway(i, dt, hard = 1) {
    this.seed = (this.seed * 16807) % 2147483647; const gust = this.seed / 2147483647 - 0.5, free = 1 - 0.55 * this.help, c = this.calm; this.tipping += (this.tip * 3.1 * hard * this.able.steady * free * c + gust * 2.6 * hard * this.able.steady * c + i.lx * 4.2 - this.tipping * (1.5 + 1.6 * (1 - c))) * dt; this.tip += this.tipping * dt; const a = Math.abs(this.tip);
    if (a > 0.62 && !this.shook) { this.shook = true; this.cut(0.1, 'Wobble', 'hips'); this.say('sway'); } if (a > 0.86 && this.shook === true) { this.shook = 2; this.cut(0.2, 'Big wobble', 'hips'); } if (a < 0.25) this.shook = false; if (a > 1) { if (c < 0.8 && this.clock - this.savedAt > 5) { this.savedAt = this.clock; const s = Math.sign(this.tip); this.tip = s * 0.8; this.tipping = -s * 1.5; this.cut(0.5, 'Grabbed the beam to stay on', 'arms'); this.say('close'); return false; } this.slip('Fell off the beam'); return true; }
  }
  slip(why) { this.side = Math.sign(this.tip) || 1; this.crash(this.k ?? { kind: 'dance', id: 'kick' }, { off: 0, tw: 0, way: 'off', drop: 0, vx: 0 }, why); }
  stand(i, flick, dt) {
    if (this.sway({ ...i }, dt, this.shaky > 0 ? 1.25 : 0.8)) return; this.shaky = Math.max(0, this.shaky - dt); if (flick) return this.load(flick, i); if (this.rolls(i)) return; if (this.tap === 'right' && !this.mod) return this.spin('passe'); if (this.tap) return this.perform(SETS.tap[this.mod][this.tap]);
    // Turning round: S any time, even a quick tap while she's walking, or just keep pushing forward at the end. One press is one turn.
    this.wantsTurn(i);    this.atEnd = this.room() <= 0.32; this.pushing = this.atEnd && i.ly > 0.4 ? (this.pushing ?? 0) + dt : 0; if ((this.turnAt != null && this.clock - this.turnAt < 0.7 && this.t > 0.12 && this.was === 'mid') || this.pushing > 0.3) { this.pushing = 0; this.turnAt = null; this.to('pivot'); return this.say('about'); }
    if (i.ly > 0.4 && this.room() > 0.25) { this.speed = 0.6; this.steps = this.ran = 0; this.to('run'); }
  }
  wantsTurn(i) { if (i.ly > -0.3) this.turnHeld = false; else if (i.ly < -0.4 && !this.turnHeld && this.was === 'mid' && this.clock - this.pulled > 0.24) { this.turnHeld = true; this.turnAt = this.clock; } }
  // Half a turn, up on her toes.
  pivot(i, flick, dt) { this.wantsTurn(i); this.turnAt = null; if (this.sway(i, dt, 0.35)) return; if (this.t >= 0.75) { this.dir = Math.atan2(Math.sin(this.dir + Math.PI), Math.cos(this.dir + Math.PI)); this.to('stand'); } }
  about() { this.dir = Math.atan2(Math.sin(this.dir + Math.PI), Math.cos(this.dir + Math.PI)); }
  // Going over needs beam to go over on.
  perform(id) { const s = STEPS[id], z = s?.kind === 'acro' ? s.z.at(-1) : s?.kind === 'leap' ? 1.35 : 0, on = this.x + Math.sin(this.dir) * z; if (Math.abs(on) > LONG - 0.02) { this.say('noroom', { back: z < 0 }); this.speed = 0; return this.to('stand'); } super.perform(id); }
  run(i, flick, dt) {
    if (this.sway(i, dt, 0.95)) return; this.wantsTurn(i); const go = this.turnAt == null && i.ly > 0.3 && this.room() > 0.22; this.speed += ((go ? 1.9 : 0) - this.speed) * dt * (go ? 2 : 9); this.move(this.speed * dt); this.ran += this.speed * dt; this.steps += dt * (1.3 + this.speed * 0.7); if (Math.floor(this.steps) !== this.foot) { this.foot = Math.floor(this.steps); this.say('foot'); }
    if (flick) return this.load(flick, i); if (this.tap) return this.perform(SETS[this.room() > 1.5 && this.speed > 1 ? 'run' : 'tap'][this.mod][this.tap]); if (this.speed < 0.35) this.to('stand');
  }
  // From standing, handsprings and tucks go backwards; a cartwheel goes the way she's facing. Close to the end, up is the dismount.
  load(flick, i) {
    this.q = 0.75; const end = LONG - Math.abs(this.x) < 0.75, facing = this.room() < 0.75, m = this.mod;
    if (facing && flick === 'right') return this.film(m ? 'offhandstand' : 'offroundoff'); if (facing && flick === 'up' && m === 2) { this.gainer = !this.no('gainer'); if (this.gainer) { this.down = true; this.speed = 4.6; this.twist = Math.PI; this.dir += Math.PI; this.go('up', 0.85, { ...i, ly: Math.abs(i.ly) < 0.3 ? 0.8 : i.ly }, false); /* she goes on facing the way she's travelling, and turns over backwards: so to the rules she's travelling backwards */ this.body.vx = -1.7; this.flipWay = 1; return; } }
    if (m === 1 && flick === 'up') return this.hop(); if (flick === 'right' && m) return this.perform(m === 1 ? 'sideaerial' : 'frontaerial'); if (m === 2 && flick === 'left') { if (this.no('bmfhs') || this.room() < 1.5) return this.say('noroom', {}); this.speed = 3.6; return this.go('left', 0.8, i, false); }
    const extra = (m === 1 && flick === 'left' && !this.no('onodi')) || (m === 2 && flick === 'up'); if (flick === 'up' || flick === 'left') { if (flick === 'up' && end && this.room() < 0.75) { this.down = true; this.speed = 4.6; return this.go('up', 0.8, i); } this.dir += Math.PI; this.twist = Math.PI; if (flick === 'up' && this.room() < 0.75) this.down = true; } if (flick === 'right' && this.room() < 1.5) return this.wob(0.5); this.speed = 3.6; this.go(flick, 0.8, i, extra);
  }
  // Off the end with her hands on the beam.
  film(id) { if (this.no(id)) return; this.m = { id, s: MOUNTS.all[id] }; this.from0 = this.x; this.to('leaving'); this.say('go', { where: 'right', q: 0.8 }); }
  leaving() { const { id, s } = this.m; if (this.t < s.time * s.air) return; this.down = true; this.x += Math.sin(this.dir) * s.go; this.q = 0.8; this.add({ kind: 'mount', id, name: s.name, worth: s.worth, pays: s.pays, off: true }); this.say('land', { grade: 0, k: this.k ?? { flips: 0 } }); this.l = { grade: 0, off: 0 }; this.close(); }
  // Called skills use the same moment as on floor. The last flip goes off the end if there's no beam left under it.
  go(where, q, i, extra = this.next?.mod === 1, hard = this.next?.mod === 2) { if (where !== 'up' && !this.down && this.room() < (this.facing < 0 ? BACK + 0.05 : 1.25)) { this.next = null; this.wob(0.5); return this.close(); } if (where === 'up' && !this.down && this.room() < 1.1) this.down = true; this.speed = this.down ? 5.2 : Math.min(this.speed, 4.2); super.go(where, q, this.down && this.facing > 0 && Math.abs(i.ly) < 0.3 ? { ...i, ly: 0.8 } : i, where === 'up' && extra, hard); if (where === 'up') { const b = this.body; b.vx = this.down ? Math.max(2.1, this.room() / 0.75 + 0.6) : 0.75; if (!this.down) b.vy *= 1.03; } else { this.last = 0.66; if (this.k.turn && this.k.from > 0) this.k = { ...this.k, name: 'Cartwheel' }; else if (extra && where === 'left' && this.k.from < 0) { this.last = 0.8; this.k = { ...this.k, turn: true, name: 'Onodi', worth: 4, pays: 0.4 }; } } }
  hands(i, flick, dt) { const k = this.t / this.last; this.span = this.k.from < 0 ? BACK : 1.15; this.move((this.span / this.last) * dt); if (this.tap && k > 0.2) this.call(this.tap, this.t - 0.58 * this.last, 0.08); if (!this.touched && k > 0.36) { this.touched = true; this.say('hands'); } if (k >= 1) { this.touched = false; if (this.k.turn) this.twist += Math.PI; if (this.q < 0.35) this.cut(0.1, `${name(this.k)}: off the rhythm`, 'arms'); this.add(this.k); this.wob((1 - this.q) * 0.75); this.contact({ grade: 0, name: 'stick', off: 0, tw: 0 }); } }
  add(k) { if (this.down) k.off = true; super.add(k); }
  // A landing that would be a step on floor is a wobble up here.
  stagger(c, v, safe) { if (this.down) return super.stagger(c, v, safe); this.wob(clamp((this.l.bad ?? 0.6) * 0.95, 0.3, 0.98)); this.close(); }
  trip() { if (this.down) return super.trip(); this.misses++; this.say('miss', { k: this.pass.at(-1).k, n: this.misses }); this.wob(0.62 + 0.12 * this.misses); this.close(); }
  wob(n) { this.seed = (this.seed * 16807) % 2147483647; const s = this.seed % 2 ? 1 : -1; this.tip = clamp(this.tip * 0.3 + s * n * 0.42, -0.7, 0.7); this.tipping = s * n * 1.15 * (1 - 0.45 * this.help) * (1 - 0.35 * this.sure(this.pass.at(-1)?.k)); this.shaky = 0.8; }
  punch(i, flick, dt) { if (!this.down && this.sway(i, dt, 0.8)) return; const x = this.x; super.punch(i, flick, dt); if (!this.down && this.phase === 'punch') this.x = x + (this.x - x) * 0.2; }
  settle(i, flick, dt) { if (this.down) { if (this.t > 1.1) { if (this.timed) { if (this.pass.length) this.bank(); this.finish(); } else this.mount(); } return; } if (this.sway(i, dt, 0.9)) return; super.settle(i, flick, dt); }
  dance(i, flick, dt) { const x = this.x, s = this.d.s, leap = s.kind === 'leap'; if (this.sway(i, dt, 0.7)) return; const dir = this.dir; super.dance(i, flick, dt); if (this.phase === 'fall') return; if (leap) { const k = clamp(this.t / s.time); if (this.phase === 'dance') this.x = clamp(this.d.x + Math.sin(this.d.dir) * 1.35 * k, -LONG, LONG); else { this.x = clamp(this.d.x + Math.sin(this.d.dir) * 1.35, -LONG, LONG); this.wob(0.35); } } else if (s.kind !== 'acro') this.x = this.d.x; else if (this.phase !== 'dance') this.wob(0.25); this.z = 0; this.dir = this.d?.dir ?? dir; }
  turn(i, flick, dt) { if (this.calm < 1) this.tipping *= Math.exp(-dt * 2.2 * (1 - this.calm)); super.turn(i, flick, dt); if (this.phase === 'saving' || (this.phase === 'settle' && this.l?.grade === 2)) { this.phase = 'stand'; this.wob(0.8); } }
  leap(i, flick, dt) { super.leap(i, flick, dt); if (this.phase !== 'leap') this.wob(0.3); }
  fall() { if (this.t > 2.6) this.down ? this.mount() : this.climb(); }
  // Back to the beam from wherever she came off, and up again. As in a real meet, the clock waits for her.
  climb() { const side = (Math.sign(this.z) || this.side) ?? 1, from = { x: this.x, z: this.z, dir: this.dir }, x = clamp(this.x, -1.9, 1.9), far = Math.hypot(x - from.x, side * STAND_OFF - from.z); this.up = { side, from, x, z: side * STAND_OFF, far, walk: far < 0.12 ? 0.3 : 0.45 + far / 1.25 }; this.speed = 0; this.twist = 0; this.body = null; this.to('climbing'); }
  climbing(i, flick, dt) { if (this.timed) this.limit += dt; const u = this.up; if (this.t < u.walk + CLIMB) return; this.x = u.x; this.mount(); }
  mount() { if (this.down && this.waiting !== undefined && !this.timed) return this.wait(); this.x = clamp(this.x, -1.9, 1.9); if (this.down) this.x = -2; this.z = 0; this.down = false; this.dir = this.view = QUARTER; this.twist = 0; this.tip = 0.04; this.tipping = 0; this.speed = 0; this.body = null; this.shook = false; this.misses = 0; this.say('mount'); this.to('stand'); }
}
