// The vault: run, punch the board, block off the table, fly, stick. One action all the way through, timed to what you see and hear.
import { DT, G, fly, land, launch, touching, TAU } from './flight.js';
export const RUN = 21, BOARD = 0, TABLE = { x: 1.25, y: 1.25 }, MAT = 0.2, FAST = 7.2; // metres; the board is where x = 0
// `turns`: whole flips after the hands leave the table. `need`: the spin that makes it work from a good block. `worth`: start value.
export const VAULTS = {
  handspring: { name: 'Handspring', shape: 'tight', turns: 0, spin: 0.83, worth: 9, help: 1 },
  pikefront: { name: 'Handspring front pike', shape: 'pike', turns: 1, spin: 1.8, worth: 9.6, help: 0.5 },
  tuckfront: { name: 'Handspring front tuck', shape: 'tuck', turns: 1, spin: 1.3, worth: 9.4, help: 0.6 },
};
// How good a timed push was: 1 on the dot, falling away on both sides. `room`: seconds of leeway.
export const timing = (late, room = 0.07) => Math.exp(-((late / room) ** 2) / 2);

// Seconds until the hips are `y` high on the way down.
export const toFloor = (b, y) => (b.vy + Math.sqrt(Math.max(0, b.vy ** 2 + 2 * G * (b.y - y)))) / G;

export class Vault {
  constructor(id = 'handspring', { help = 0 } = {}) { this.id = id; this.v = VAULTS[id]; this.help = help; this.reset(); }
  reset() { Object.assign(this, { phase: 'ready', t: 0, x: -RUN, speed: 0, step: 0, stepAt: 0, beat: 0, punch: 0, block: 0, punched: false, pushedFoot: -1, body: null, soft: null, result: null, pushed: null, was: false, events: [] }); }
  say(e, more) { this.events.push({ e, ...more }); }
  // held: is the action held down. shape: the shape asked for while in the air (the vault's own unless the player picks another).
  tick(held, shape = this.v.shape, dt = DT) {
    const press = held && !this.was; this.was = held; this.t += dt;
    if (this.phase === 'ready') { if (press) { this.phase = 'run'; this.t = 0; this.say('go'); } return; }
    if (this.phase === 'run') return this.run(press, dt);
    if (this.phase === 'toTable') { if (press) this.pushed = this.t; if (this.t >= 0.3) { this.phase = 'table'; this.t = 0; this.pushed = this.pushed === null ? null : this.pushed - 0.3; this.say('hands'); } return; }
    if (this.phase === 'table') { if (press && this.pushed === null) this.pushed = this.t; if (this.t >= 0.17) this.off(); return; }
    if (this.phase === 'air') {
      // Holding folds her up. Close to the floor a new press bends the knees instead: folding again there would never be what anyone meant.
      const b = this.body; if (press) this.low = toFloor(b, MAT + 0.8) < 0.32; const hold = held && !this.low; fly(b, hold ? shape : 'straight', dt);
      if (hold) this.used = Math.max(this.used, b.i < 0.2 ? 1 : 0); this.tapped = press ? b.t : this.tapped;
      if (b.vy < 0 && touching(b, MAT)) this.down();
    }
  }
  // Each footfall is a beat. Pushing on the beat builds speed; steps get quicker as she does. Reaching the board, one more push is the punch.
  run(press, dt) {
    const gap = 0.36 - 0.17 * (this.speed / FAST); this.stepAt += dt;
    if (press && this.x > -1.1) { this.punch = timing((-0.12 - this.x) / Math.max(2, this.speed), 0.055); this.punched = true; }
    else if (press) { // One push per footfall. A tap between steps, or a second one, breaks her rhythm: mashing is slower than doing nothing.
      const late = this.stepAt < gap / 2, d = late ? this.stepAt : gap - this.stepAt, foot = this.step + (late ? 0 : 1), q = foot === this.pushedFoot ? 0 : timing(d, Math.max(0.04, gap * 0.17)); this.pushedFoot = foot; this.beat = q; this.speed += q > 0.4 ? 0.2 + 0.8 * q : -0.45; this.say('push', { q }); }
    if (this.stepAt >= gap) { this.stepAt -= gap; this.step++; this.say('foot', { side: this.step % 2 }); }
    this.speed = Math.min(FAST, Math.max(3.4, this.speed + (3.4 + this.help * 1.6 - this.speed) * dt * 0.35)); this.x += this.speed * dt;
    if (this.x >= BOARD) { this.x = 0; this.phase = 'toTable'; this.t = 0; this.pushed = null; if (!this.punched) this.punch = 0.25; this.say('board', { q: this.punch }); }
  }
  // Leaving the table. Speed, punch and block together make the height and the spin.
  off() {
    this.block = this.pushed === null ? 0.2 : timing(this.pushed - 0.03, 0.06); const run = this.speed / FAST, up = 0.32 * run + 0.3 * this.punch + 0.38 * this.block;
    this.power = Math.min(1, up + this.help * 0.12); const p = this.power;
    this.body = launch({ x: TABLE.x + 0.2, y: TABLE.y + 0.92, vx: 2 + 1.5 * run, vy: 1.5 + 1.95 * p, angle: Math.PI, spin: this.v.spin * (0.72 + 0.32 * p) });
    this.phase = 'air'; this.low = false; this.used = 0; this.tapped = null; this.t = 0; this.say('off', { power: p });
  }
  down() {
    const b = this.body, soft = this.tapped === null ? null : b.t - this.tapped, turned = b.angle - Math.PI, goal = Math.PI + this.v.turns * TAU;
    const l = land(b, soft, this.help); if (Math.abs(turned - goal) > Math.PI * 0.75) { l.grade = 4; l.name = 'fall'; l.way = turned < goal ? 'short' : 'over'; }
    this.phase = 'done'; this.result = { ...l, ...judge(this, l) }; this.say('land', this.result);
  }
}
// The judges' sheet: every tenth taken off has a reason and a moment.
export function judge(v, l) {
  const cuts = [], cut = (n, why) => { if (n >= 0.05) cuts.push({ n: Math.round(n * 20) / 20, why }); };
  cut((1 - v.punch) * 0.2, 'Late or early on the board'); cut((1 - v.block) * 0.4, 'Weak push off the table'); cut((1 - v.power) * 0.4, 'Not enough height');
  if (v.v.turns && !v.used) cut(0.5, 'No clear ' + v.v.shape); cut(Math.max(0, 0.8 - l.open) * 0.6, 'Still folded at the landing');
  cut([0, 0.1, 0.2, 0.3, 1][l.grade], ['', 'Small hop', 'A step', 'Several steps', 'Fall'][l.grade]);
  return { cuts, score: Math.max(0, Math.round((v.v.worth - cuts.reduce((s, c) => s + c.n, 0)) * 1000) / 1000) };
}
