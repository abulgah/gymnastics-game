// A gymnast in the air. Once her hands or feet leave the ground nothing can change how much spin she has (angular momentum):
// she can only change her shape, and a smaller shape turns faster. That is the whole game, so it is real physics here.
// Units: metres, seconds, radians. Spin is kept per kilogram, so her size doesn't matter to the rules.
export const G = 9.81, TAU = Math.PI * 2, DT = 1 / 120;
// How hard each shape is to turn (m², about the hips), and how far the feet are below the hips.
export const SHAPES = { straight: { i: 0.27, legs: 0.86 }, tight: { i: 0.225, legs: 0.86 }, // tight: arms pulled in, a touch quicker
  pike: { i: 0.145, legs: 0.5 }, tuck: { i: 0.085, legs: 0.36 } };
const SNAP = 0.085; // seconds to get most of the way into a new shape

export function launch({ x = 0, y, vx, vy, angle = 0, spin, twist = 0 }) {
  return { x, y, vx, vy, angle, spin, twist: 0, twistRate: twist, shape: 'straight', i: SHAPES.straight.i, legs: SHAPES.straight.legs, t: 0, peak: y };
}
// One step in the air. `want` is the shape the player is holding.
export function fly(b, want, dt = DT) {
  const s = SHAPES[want] ?? SHAPES.straight, k = 1 - Math.exp(-dt / SNAP);
  b.shape = want; b.i += (s.i - b.i) * k; b.legs += (s.legs - b.legs) * k;
  b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.angle += (b.spin / b.i) * dt; b.twist += b.twistRate * dt; b.t += dt; b.peak = Math.max(b.peak, b.y);
  return b;
}
// How high the hips are when the feet touch: straight legs reach the floor only when they point at it.
export const touching = (b, floor = 0) => b.y - floor <= Math.max(0.3, b.legs * Math.cos(b.angle));
// How far she is from standing up, -PI..PI. Minus: short (hasn't finished the flip). Plus: over.
export const lean = (angle) => { const a = ((angle % TAU) + TAU) % TAU; return a > Math.PI ? a - TAU : a; };

// What the feet meet. `soft`: seconds between bending the knees and touching down (null: never bent them).
// The best landing is a touch short with a little spin left, so her weight arrives over her feet.
export const LANDINGS = ['stick', 'hop', 'step', 'steps', 'fall'];
export function land(b, soft = null, help = 0) {
  const left = b.spin / b.i, aim = -0.05 * left, off = lean(b.angle) - aim, open = (b.legs - SHAPES.tuck.legs) / (SHAPES.straight.legs - SHAPES.tuck.legs);
  let bad = Math.abs(off) * 2.1 + Math.max(0, 0.8 - open) * 0.9; // radians away from good, and still being folded up
  bad += soft === null ? 0.34 : Math.max(0, Math.abs(soft - 0.06) - 0.07) * 1.6; // knees: bend them just before the floor
  bad = Math.max(0, bad - help * 0.3);
  const grade = bad < 0.24 ? 0 : bad < 0.5 ? 1 : bad < 0.85 ? 2 : bad < 1.35 ? 3 : 4;
  return { grade, name: LANDINGS[grade], off, open, bad, way: off < 0 ? 'short' : 'over', spin: left };
}
