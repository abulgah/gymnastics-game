// The trampoline, and the little one beside the foam pit. The bed gives back most of what she brings it, and a flick at the bottom adds the rest. In the air it's the floor's rules: only her shape changes how fast she turns.
//   Flick up: bounce higher. Flick left: back flip. Flick right: front flip. Hold back in the air to tuck, sideways for a pike, let go to open. Hold back on the bed to stop.
import { DT, G, launch } from './flight.js'; import { Floor, name, shaped } from './floor.js'; import { timing } from './vault.js';
export const BED = 0.32, DEEP = 0.5, TOPV = 8.3, FOAM = 0.62; const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export class Tramp extends Floor {
  constructor({ pit = false, ...o } = {}) { super(o); this.pit = pit; this.event = pit ? 'pit' : 'tramp'; this.home = pit ? -Math.PI / 2 : Math.PI / 2; this.x = this.z = 0; this.dir = this.view = this.home; this.vin = 0; this.count = 0; this.bounces = 0; }
  look() {} touch() {} room() { return 9; }
  stand(i, flick) { this.speed = 0; this.count = this.bounces = 0; if (flick || this.tap) { this.vin = 2.6; this.next = { where: 'up', q: 0.8 }; this.to('bed'); this.say('go', { where: 'up', q: 0.8 }); } }
  bed(i, flick) {
    if (this.tap && !this.next) { const q = timing(this.t - BED / 2, 0.1 + 0.06 * this.help); this.next = { where: this.tap, q }; this.say('call', { where: this.tap, q }); } if (this.t < BED) return; const n = this.next; this.next = null;
    if (!n && this.was === 'back') { this.vin = 0; this.l = { grade: 0, off: 0 }; return this.pass.length ? this.close() : this.to('stand'); } this.off(n, i);
  }
  get sink() { return this.phase === 'bed' ? DEEP * (0.25 + 0.75 * clamp(this.vin / TOPV)) * Math.sin(Math.PI * clamp(this.t / BED)) : 0; }
  // A long body turns about two thirds of the way round before she's back on the bed, however high she goes. Leaning back as she leaves makes that a whole flip; folding up makes it more.
  off(n, i) {
    this.face(); this.dir = this.home; const q = n?.q ?? 0, where = n?.where ?? 'up', v = clamp(this.vin * 0.8 + 2.4 * q, 2.6, TOPV) * this.able.up, flip = where !== 'up', from = where === 'left' ? -1 : 1, T = (2 * v) / G; this.bounces++; this.q = q; this.away = this.pit && flip; if (from < 0) { this.dir = this.home + Math.PI; this.twist = Math.PI; } this.start = { twist: this.twist, from };
    this.body = launch({ x: 0, y: 0.9, vx: 0, vy: v, angle: 0.06, spin: flip ? ((0.27 * Math.PI * 2 * 0.62) / T) * (1 + 0.56 * clamp(-i.ly)) * this.able.spin : 0 }); Object.assign(this.body, { twist: this.twist, wrap: 0, fold: { tuck: 0, pike: 0 }, least: 1 }); if (this.away) this.body.vx = (3.9 / (T + 0.1)) * from; this.key = flip ? where : null; this.low = false; this.say('go', { where, q }); this.to('air');
  }
  launching(b) { if (this.key && (this.was !== this.key || b.t > 0.32)) this.key = null; return !!this.key; }
  base() { return this.away ? -FOAM : 0; }
  landed() {
    const b = this.body; this.vin = Math.abs(b.vy); if (Math.abs(b.spin) < 0.01 || this.away) this.soft ??= 0; if (!this.away) return super.landed();
    const flips = Math.round((b.angle - 0.06) / (Math.PI * 2)), halves = Math.round(Math.abs(b.twist - this.start.twist) / Math.PI), f = b.fold, k = { kind: 'salto', from: this.start.from, flips, halves, shape: shaped(f) }; this.high = Math.max(this.high, b.peak); this.add(k); this.pass.at(-1).grade = 0; this.say('foam', { v: -b.vy, name: name(k) }); this.bank(); this.to('foam');
  }
  // Up to her waist in foam, then climbing out.
  foam() { this.speed = 0; if (this.t > 1.7) { this.away = false; this.x = this.z = 0; this.twist = 0; this.dir = this.home; this.vin = 0; this.to('stand'); } }
  contact(l) { this.l = l; this.vin *= [1, 0.93, 0.8, 0.6][l.grade] ?? 0.4; this.to('bed'); this.say('feet'); const k = this.pass.at(-1)?.k; if (k?.flips && ++this.count >= 10) { this.say('ten'); this.next = null; this.close(); } }
  settle(i, flick, dt) { if (this.t > 0.7) { this.face(); this.dir = this.home; this.count = 0; this.to('stand'); } }
  fall() { this.speed = 0; if (this.t > 2.3) { this.twist = 0; this.x = this.z = 0; this.dir = this.home; this.body = null; this.vin = 0; this.to('stand'); } }
}
// A player made of numbers: a list of { where, flips, halves, shape } to do once she's high enough.
export function bouncer(plan, { slop = 0, pit = false, high = 3, seed = 1, ...o } = {}) {
  const f = new Tramp({ pit, ...o }), log = [], todo = [...plan]; let i = 0, cur = null, tapped = false, a = seed * 9973 % 2147483647; const r = () => ((a = (a * 48271) % 2147483647) / 2147483647 - 0.5) * 2 * slop;
  for (let n = 0; n < 120 * 60 && (cur || todo.length || !/stand/.test(f.phase)); n++) {
    let s = { lx: 0, ly: 0, rx: 0, ry: 0 }; if (f.phase === 'stand' && f.t > 0.4 && todo.length) s.ry = 1;
    else if (f.phase === 'bed') { if (!tapped && f.t > BED / 2 + r()) { tapped = true; cur = f.bounces >= high ? todo.shift() ?? null : { where: 'up' }; if (!cur) s.ry = -1; } if (tapped && cur) { s = { ...s, ...{ up: { ry: 1 }, left: { rx: -1 }, right: { rx: 1 } }[cur.where], ly: cur.flips > 1 || (cur.flips && !cur.shape) ? -1 : 0 }; } else if (tapped) s.ry = -1; }
    else if (f.phase === 'air') { tapped = false; const b = f.body, left = f.floorIn(), done = b.angle + (b.spin / 0.27) * left + 0.3 > (cur?.flips ?? 0) * Math.PI * 2; if (cur?.shape && b.t > 0.06 && !done) s = cur.shape === 'tuck' ? { ...s, ry: -1 } : { ...s, rx: 1 }; if (cur?.halves && Math.abs(b.twist - f.start.twist) < cur.halves * Math.PI - 0.62) s.lx = 1; if (left < 0.1 && f.vin >= 0) s.ry = -1; }
    f.tick(s, DT); log.push(s);
  } return Object.assign(f, { log });
}
