// Uneven bars. She's a pendulum with muscles. Nothing pushes her: the only way to go higher is to change shape at the right moment, exactly like a playground swing.
//   Hold back to pull in short through the bottom and up; let go to swing long on the way down. In at the bottom, out at the top, and every swing is bigger, until she goes right over: a giant.
//   Flick up to let go. Where she is in the swing decides what that is: low bar to high, high to low, over the top of the bar, or down. Pull back again to catch.
//   Flick right at the top to turn in handstand, which sends her back down the other way; flick left to turn into front giants. Steering makes it a full turn.
//   Low in the swing, right is a kip and left is a pullover: up to a front support, where every circle starts (circles.js). In the air after the last release it's the same as floor: back tucks, sideways twists, stretch for the mat.
import { DT, G, TAU, launch } from './flight.js'; import { Floor } from './floor.js'; import { timing } from './vault.js'; import { MOUNTS } from './mounts.js'; import { ACT, FLIGHTS, HANG, HOLD, LET_GO } from './circles.js'; export { ACT, FLIGHTS, HANG, HOLD, LET_GO };
export const BARS = { low: { x: -0.85, y: 1.7 }, high: { x: 0.85, y: 2.5 } }, LEN = 0.98, SHORT = 0.66, OWN = 0.17, QUARTER = Math.PI / 2; const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), r2 = (x) => Math.round(x * 100) / 100;
export class Bars extends Floor {
  constructor(o = {}) { super({ limit: 60, ...o }); this.event = 'bars'; this.letters = []; this.dir = this.view = QUARTER; this.z = 0; this.mounts = !!o.mounts; this.face = 1; if (o.mounts) this.wait(); else this.mount(); }
  // `face`: 1 looking away from the low bar, -1 looking back at it.
  wait() { Object.assign(this, { bar: 'low', a: 0, w: 0, r: LEN, off: 0, twist: 0, body: null, fly: null, idleSwings: 0, high_: false, down: false, dir: QUARTER, face: 1, x: -2.05, y: 0.9, spun: null, pir: 0, act: null }); this.to('ready'); }
  ready() { const id = this.tap && MOUNTS.bars.tap[this.mod]?.[this.tap]; if (!id || this.no(id)) return; this.m = { id, s: MOUNTS.all[id] }; this.to('mounting'); this.say('go', { where: 'up', q: 0.8 }); }
  mounting() { const { id, s } = this.m; if (this.t < s.time) return; this.q = 0.8; this.add({ kind: 'mount', id, name: s.name, worth: s.worth, pays: s.pays }); this.say('mount'); if (s.end === 'ready') { this.bank(true); return this.wait(); } if (s.end === 'support') return this.rest(); this.bar = 'high'; this.a = -0.5; this.w = id === 'highhang' ? 0.6 : 1.3; this.r = LEN; this.spot(); this.to('swing'); }
  base() { return -this.off; } touch() {} reach() {} look() {}
  mount() { Object.assign(this, { bar: 'low', a: -1.15, w: 0, r: LEN, off: 0, twist: 0, body: null, fly: null, over_: 0, best: 0, idleSwings: 0, high_: false, fresh_: true, down: false, dir: QUARTER, face: 1, spun: null, pir: 0, act: null }); if (this.mounts && !this.timed) return this.wait(); this.spot(); this.to('swing'); this.say('mount'); }
  // Her hips, from the bar, the angle and how long she is.
  spot() { const b = BARS[this.bar]; this.x = b.x + Math.sin(this.a) * this.r; this.y = b.y - Math.cos(this.a) * this.r; }
  get inertia() { return this.r * this.r + OWN; }
  // Up on straight arms with the bar at her hips. Everything round the bar starts here.
  rest() { const b = BARS[this.bar]; this.a = 0; this.w = 0; this.r = LEN; this.spun = null; this.pir = 0; this.act = null; this.x = b.x - 0.1 * this.face; this.y = b.y + 0.08; this.held = 0; this.to('support'); }
  support(i, flick, dt) {
    const t = this.t; if (this.pass.length && t > 1.6) this.bank(); if (this.was === 'back') this.held += dt; else if (this.was !== 'mid') this.held = 0;
    if (this.held > 0.7) { this.held = 0; this.a = -0.75 * this.face; this.w = 0; this.r = LEN; this.wWas = 0; this.idleSwings = 0; this.spot(); this.to('swing'); return this.say('drop'); }
    if (flick) return this.round(flick === 'up' && this.bar === 'high' ? 'casths' : HOLD.load[flick], i); if (this.tap) return this.round(HOLD.tap[this.mod][this.tap], i);
    if (this.was === 'mid' && this.held && this.clock - this.letGo > 0.2) { this.held = 0; this.round('cast', i); }
  }
  // Starts something round the bar, from support or (`from` > 0) from handstand.
  round(id, i, from = 0) { if (!id) return; if (id === 'casths' && Math.abs(i?.lx ?? 0) > 0.3) { const x = i.lx < 0 ? 'casths1' : 'casths2'; if (!this.no(x)) id = x; } if (this.no(id)) return; const s = ACT[id]; this.act = { id, s, beat: null, a0: this.a }; this.held = 0; this.to('circle'); this.t = from * s.time; this.say('circle', { id }); }
  circle(i, flick, dt) {
    const { id, s } = this.act, k = this.t / s.time, b = BARS[this.bar]; this.x = b.x - 0.1 * this.face; this.y = b.y;
    if (s.beat && this.act.beat === null && this.tap === 'up') { const late = this.t - s.beat * s.time; if (late > -0.45) { this.act.beat = timing(late, 0.16 + 0.12 * this.help); this.say('call', { where: 'up', q: this.act.beat }); } }
    if (s.fly && this.tap === 'up' && k > 0.55) { let to = s.fly[this.bar === 'low' ? 0 : 1]; if (to === 'toeshoot') to = Math.abs(i.lx) > 0.3 ? 'vanleeuwen' : this.mod === 2 ? 'maloney' : to; if (this.no(to)) return; const q = timing((k - 0.82) * s.time, 0.2 + 0.14 * this.help); this.add(this.kind(id, 0.8)); this.a = 1.9 * this.face; this.r = LEN; this.w = 3.9 * this.face; this.spot(); this.say('go', { where: 'up', q }); return this.shoot(to, q, this.face); }
    if (k < 1) return; const q = s.beat ? this.act.beat ?? 0 : 0.8;
    if (s.beat && q < 0.15) { if (this.help > 0.35 || this.level < 2) this.cut(0.1, `${s.name}: late with the pull`, 'arms'); else { this.cut(0.3, `${s.name}: didn’t get up to the bar`, 'arms'); this.a = 0.5 * this.face; this.w = 0; this.r = LEN; this.spot(); this.act = null; this.say('nokip'); return this.to('swing'); } }
    if (s.end === 'jump') { this.a = Math.PI; this.r = 0.85; this.spot(); this.w = 3; this.act = null; return this.shoot('jumphigh', 0.9, 1); }
    if (s.end === 'off') return this.leave(s);
    this.add(this.kind(id, q)); if (s.end === 'support') return this.rest();
    const d = this.face; if (id === 'casths1') this.face = -this.face; this.a = -(Math.PI - 0.07) * d; this.w = 1.35 * d; if (id === 'casths1') { this.a = -this.a; this.w = -this.w; } this.r = LEN; this.wWas = 0; this.idleSwings = 0; this.high_ = true; this.act = null; this.spot(); this.to('swing');
  }
  kind(id, q) { const s = ACT[id]; this.q = q; return { kind: 'bar', id, name: id === 'kip' && this.bar === 'high' ? 'Long hang kip' : s.name, worth: s.worth, pays: s.pays }; }
  // Off the bar feet first, no flip: lying back as she lets go, upright by the time she lands.
  leave(s) {
    this.down = true; this.off = 0; const d = this.face; this.dir = -QUARTER * d; this.twist = Math.PI; this.start = { twist: Math.PI, from: -1 }; this.q = 0.8; this.next = this.soft = null; this.speed = 2; this.offName = { name: s.name, worth: s.worth, pays: s.pays }; const b = BARS[this.bar]; this.x = b.x + 0.8 * d; this.y = b.y - 0.5; this.arab = false;
    this.body = launch({ x: 0, y: this.y, vx: -1.7, vy: 1.7, angle: 0.95, spin: 0 }); Object.assign(this.body, { twist: Math.PI, wrap: 0, fold: { tuck: 0, pike: 0 }, least: 1 }); this.low = false; this.act = null; this.body.spin = (-0.93 / Math.max(0.3, this.floorIn())) * 0.27; this.to('air');
  }
  swing(i, flick, dt) {
    const pull = this.was === 'back', to = pull ? SHORT : LEN, spin = this.w * this.inertia; this.r += (to - this.r) * (1 - Math.exp(-dt / 0.075)); let L = spin - G * this.r * Math.sin(this.a) * dt; L *= Math.exp(-dt * 0.05); this.w = L / this.inertia; const was = this.a, top = 7.6; this.w = clamp(this.w, -top, top);
    // Learning, she gets a little push when she pulls at the right time.
    if (this.help && pull && Math.cos(this.a) > 0.2 && Math.sign(this.w) === Math.sign(this.a || this.w)) this.w += Math.sign(this.w) * this.help * 0.5 * dt; this.a += this.w * dt; this.spot(); const up = Math.PI, way = Math.sign(this.w) || 1;
    if (!this.high_ && Math.abs(this.a) > QUARTER + 0.35) { this.high_ = true; this.trick('swingup'); } if (Math.sign(was) !== Math.sign(this.a) && Math.abs(this.a) < 1) this.say('swish', { v: Math.abs(this.w) });
    if (this.wWas && Math.sign(this.wWas) !== Math.sign(this.w) && Math.abs(this.a) < up - 0.2) { this.idleSwings++; if (this.idleSwings > 3 && this.idleSwings % 2 === 0 && this.high_) this.cut(0.3, 'Extra swing', 'hips'); } this.wWas = this.w; if (this.bar === 'low' && way < 0 && this.a < -2.45) this.w += 26 * dt; // on the low bar she casts to handstand and comes back down the right way
    // Straight up over the bar. Slow and stretched is a handstand; the turn belongs right here.
    const near = Math.abs(Math.abs(this.a) - up), side = this.tap === 'left' || this.tap === 'right', back = way === this.face; if (side && near < 0.7 && back && this.mod) return this.round(this.mod === 1 ? HOLD.top[this.tap] : HOLD.top2[this.tap], i, ACT[this.mod === 1 ? HOLD.top[this.tap] : HOLD.top2[this.tap]].top);
    if (side && near < 0.7) {
      const q = timing(near / Math.max(1.5, Math.abs(this.w)), 0.12 + 0.05 * this.help), full = Math.abs(i.lx) > 0.3; let id = !back && this.mod ? (this.mod === 1 ? 'healy' : 'ono') : full ? 'pirouette2' : 'pirouette'; if (id !== 'pirouette' && this.no(id)) id = 'pirouette'; if (near > 0.4) this.cut(near > 0.55 ? 0.3 : 0.1, 'Handstand turn: too far from vertical', 'arms'); this.q = q; this.trick(id, q);
      const half = id === 'pirouette'; this.spun = { t: 0, s: this.tap === 'left' ? 1 : -1, n: half ? 0.5 : 1 }; if (half) { this.face = -this.face; if (this.tap === 'right') { this.w *= -0.96; this.wWas = this.w; } } this.pir = -this.spun.s * this.spun.n * TAU;
    } else if (side && Math.abs(this.a) < 1.35) { const id = HOLD.hang[this.mod][this.tap]; if (this.pass.length) this.bank(); return this.round(id, i); }
    if (this.spun) { this.spun.t += dt; const k = Math.min(1, this.spun.t / 0.5); this.pir = this.spun.s * this.spun.n * TAU * (k * k * (3 - 2 * k) - 1); if (k >= 1) { this.spun = null; this.pir = 0; } }
    if (Math.abs(this.a) > up) { this.a -= way * TAU; this.idleSwings = 0; this.trick(way === this.face ? 'giant' : 'frontgiant', pull ? 0.3 : 0.9); if (pull) this.cut(0.1, 'Giant swing: legs not straight', 'knees'); } if (this.tap === 'up') this.release(i);
    if (this.pass.length && this.clock - this.pass.at(-1).at > 4) this.bank();
  }
  trick(id, q = 0.8) { const [n, l, v] = HANG[id]; this.q = q; this.add({ kind: 'bar', id, name: n, worth: l, pays: v }); }
  // Letting go. Steering or the extra buttons choose between flights that leave from the same place. `p`: how far round she is from the bottom, in the direction she's swinging.
  release(i) {
    const way = Math.sign(this.w) || 1, p = this.a * way < 0 ? this.a * way + TAU : this.a * way, hi = this.bar === 'high', speed = Math.abs(this.w) * this.r, go = (id, best, room) => { const q = timing(p - best, room + 0.12 * this.help); if (this.no(id)) return; this.say('go', { where: 'up', q }); this.next = null; this.shoot(id, q, way); }, turn = Math.abs(i.lx) > 0.3;
    if (!hi && way > 0 && p > 0.9 && p < 3) return go('shoot', 1.95, 0.45); if (hi && way < 0 && p > 0.7 && p < 2.05) return go(this.mod === 1 ? (turn ? 'ezhova' : 'straddleback') : this.mod === 2 ? 'bail' : turn ? 'bhardwaj' : 'pak', 1.5, 0.4); if (hi && p >= 2.05 && p < 3.9) return go(way !== this.face ? 'jaeger' : this.mod === 1 ? 'piketkachev' : turn ? 'gienger' : 'tkachev', LET_GO, 0.32);
    if (hi && way > 0 && p > 0.55 && p < 2.05) { const q = timing(p - 1.35, 0.34 + 0.12 * this.help); this.say('go', { where: 'up', q }); return this.dismount(q, p, speed); } this.say('no');
  }
  // Flight from bar to bar. She needs a certain speed to get there; if the swing didn't give it to her, she arrives short.
  shoot(id, q, way) {
    const S = FLIGHTS[id], b = BARS[S.to], T = S.T, land = S.same ? way * S.land : S.land, r = S.r ?? (id === 'bail' ? LEN : 0.9), x1 = b.x + Math.sin(land) * r, y1 = b.y - Math.cos(land) * r, vx = (x1 - this.x) / T, vy = (y1 - this.y) / T + 0.5 * G * T, have = Math.abs(this.w) * this.r + 0.6 * this.help, reach = S.need ? clamp((have / S.need) * (0.62 + 0.42 * q) * (0.97 + 0.03 * this.able.spin), 0, 1) : 1;
    this.fly = { id, to: S.to, T, q, way, reach, land, r, w: this.w, x0: this.x, y0: this.y, vx: vx * (0.55 + 0.45 * reach), vy: vy * (0.8 + 0.2 * reach), a0: this.a, tuck: 0, caught: null, face0: this.face, face1: S.ahead ? 1 : S.half ? -this.face : this.face }; this.act = null; this.to('flight');
  }
  flight(i, flick, dt) {
    const f = this.fly, t = this.t; this.x = f.x0 + f.vx * t; this.y = f.y0 + f.vy * t - 0.5 * G * t * t; if (this.was === 'back' && t < f.T * 0.55) f.tuck += dt; const late = t - f.T; if (this.was === 'back' && this.wasBack === false && t > f.T * 0.5 && f.caught === null) { f.caught = late; this.say('call', { where: 'catch', q: timing(late + 0.05, 0.13 * this.wide + 0.06 * this.help) }); } this.wasBack = this.was === 'back'; if (f.id === 'tkachev' && f.tuck > 0.1) f.id = 'jaeger';
    if (late >= 0) { const ok = f.reach > 0.86, held = f.caught !== null || this.was === 'back' || this.help > 0.55 || f.id === 'jumphigh'; if (ok && held) return this.grab(f); if (late > 0.12) return this.miss(ok ? 'Didn’t catch the bar' : 'Not enough swing to reach'); if (ok && this.was === 'back') return this.grab(f); }
  }
  grab(f) { const S = FLIGHTS[f.id]; this.bar = f.to; this.a = f.land; this.r = Math.max(0.9, f.r); /* she takes it folded up close, and is long again at once */ this.face = f.face1; const sharp = f.caught === null ? 0.3 : timing(f.caught + 0.05, 0.16 + 0.06 * this.help); this.w = S.same ? -Math.sign(f.land) * S.w : S.w; this.wWas = 0; if (sharp < 0.4 && f.id !== 'jumphigh') { this.cut(0.1, `${HANG[f.id][0]}: caught with bent arms`, 'arms'); this.w *= 0.6; } if (f.q < 0.35) this.cut(0.1, `${HANG[f.id][0]}: let go ${f.q < 0.15 ? 'far too early or late' : 'at the wrong moment'}`, 'hips'); this.idleSwings = 0; this.fly = null; this.spot(); this.to('swing'); this.say('catch', { q: sharp }); this.trick(f.id, (f.q + sharp) / 2); }
  miss(why) { const f = this.fly; this.body = { y: this.y, vy: f.vy - G * this.t, vx: f.vx, spin: 0, i: 0.27, angle: 0 }; this.k = { kind: 'bar', id: f.id, name: HANG[f.id][0] }; this.fly = null; this.crash(this.k, { off: 0, tw: 0, way: 'miss', drop: this.body.vy, vx: this.body.vx }, why); }
  // The last release: her speed and her spin are whatever the swing was. After this it's floor rules, from two and a half metres up.
  dismount(q, p, speed) {
    this.down = true; this.off = 0; this.offName = null; const v = Math.abs(this.w) * this.r, vx = Math.cos(this.a) * v, vy = Math.sin(this.a) * v; this.dir = -QUARTER; const tw = this.face > 0 ? Math.PI : 0; this.twist = tw; this.start = { twist: tw, from: -this.face }; this.q = q; this.arab = false; this.next = null; this.soft = null; this.speed = 3; const lift = 0.9 + 0.5 * q;
    this.body = launch({ x: 0, y: this.y, vx: -Math.max(1.35, vx * 0.55 + 0.7), vy: vy * 0.72 + lift, angle: p, spin: (0.62 + 0.08 * Math.abs(this.w) * (0.75 + 0.25 * q)) * this.able.spin * (this.mod === 2 && !this.no('throw') ? 2.52 : 1) }); Object.assign(this.body, { twist: tw, wrap: 0, fold: { tuck: 0, pike: 0 }, least: 1 }); this.low = false; this.to('air');
  }
  move(d) { this.x = clamp(this.x + Math.sin(this.dir) * d, -6, 6); }
  add(k) { if (this.down) { k.off = true; k.bars = true; } super.add(k); }
  settle(i, flick, dt) { if (this.t > 1.1) { if (this.timed) { if (this.pass.length) this.bank(); this.finish(); } else this.mount(); } }
  fall() { if (this.t > 2.6) { this.face = 1; this.mount(); } }
  stand() { this.mount(); }
  tick(i, dt = DT) { super.tick(i, dt); if (this.timed && !this.over && this.clock >= this.limit && /swing|support/.test(this.phase)) { if (this.pass.length) this.bank(); this.cut(0.5, 'No dismount', 'feet'); this.finish(); } }
}
