// The moves animated by hand. Each is a list of moments: [time 0..1, joints, body]. Between moments every joint follows a smooth curve that
// never overshoots, so nothing snaps. body: `a` tips her forward and over (degrees), `tw` turns her about her own length.
// Whatever part of her is lowest rests on the floor, so a hand, a foot or a rounded back can hold her. `fly`: [from, to, height] is a real arc.
import { mix, pose, POSES, ZERO } from './gymnast.js';
import { ACTS } from '/shared/acts.js';
const UP = { arm: 172, armOut: 8, elb: 3 }, WIDE = { arm: 88, armOut: 76, elb: 5, grip: 6 }, rest = { ...POSES.ready, curl: 0 }, P = (o) => pose({ out: 1, ank: 0, ...o });
const dip = P({ curl: 8, hip: 42, knee: 62, ank: -16, arm: 24, armOut: 24, elb: 14 }), land = P({ curl: 10, hip: 44, knee: 60, ank: -14, arm: 74, armOut: 34, elb: 8 });
// Over the hands, front leg first. A back walkover is the same thing run backwards.
const WALK = [
  [0, rest, { a: 0 }], [0.13, P({ ...UP, hipL: 38, kneeL: 6, ankL: 40, hipR: -4, curl: -4 }), { a: -2 }],
  [0.27, P({ ...UP, hipL: 62, kneeL: 32, hipR: -12, kneeR: 2, ankR: 40, head: -14 }), { a: 34 }],
  [0.4, P({ ...UP, hipL: 104, kneeL: 8, ankL: 20, hipR: -52, kneeR: 0, ankR: 60, head: -28 }), { a: 108 }],
  [0.53, P({ ...UP, hipL: 66, knee: 0, ank: 60, hipR: -72, head: -30, curl: -10 }), { a: 176 }],
  [0.66, P({ ...UP, hipL: 44, kneeL: 0, ankL: 60, hipR: -74, kneeR: 16, ankR: 24, head: -34, curl: -44 }), { a: 246 }],
  [0.78, P({ ...UP, hipL: 40, kneeL: 0, ankL: 60, hipR: -58, kneeR: 14, ankR: -4, head: -34, curl: -50 }), { a: 302 }],
  [0.9, P({ ...UP, hipL: 26, kneeL: 4, ankL: 40, hipR: -14, kneeR: 4, head: -16, curl: -22 }), { a: 346 }], [1, rest, { a: 360 }]];
const HAND = P({ ...UP, arm: 179, knee: 0, ank: 60, head: -26, curl: -5, out: 0, grip: -8 });
export const KEYS_ = {
  kick: [[0, P(WIDE), {}], [0.2, P({ ...WIDE, hipR: -26, kneeR: 8, ankR: 60, hipL: 2, curl: -2 }), { a: 4 }], [0.48, P({ ...WIDE, hipR: 158, kneeR: 0, ankR: 60, hipL: -5, kneeL: 0, curl: 2, head: -6 }), { a: -5 }], [0.6, P({ ...WIDE, hipR: 152, kneeR: 0, ankR: 60, hipL: -5, kneeL: 0, curl: 2, head: -6 }), { a: -5 }], [0.86, P({ ...WIDE, hipR: 14, kneeR: 2, ankR: 55 }), {}], [1, P(WIDE), {}]],
  needle: [[0, rest, {}], [0.16, P({ ...UP, hipR: -18, ankR: 60 }), { a: 4 }], [0.42, P({ arm: 128, armOut: 4, elb: 6, hipL: 128, kneeL: 2, hipR: -52, kneeR: 0, ankR: 60, curl: 16, head: 10, grip: 30 }), { a: 126 }], [0.68, P({ arm: 126, armOut: 4, elb: 6, hipL: 131, kneeL: 1, hipR: -56, kneeR: 0, ankR: 60, curl: 18, head: 12, grip: 30 }), { a: 130 }], [0.88, P({ ...WIDE, hipL: 30, hipR: -34, ankR: 60 }), { a: 26 }], [1, rest, {}]],
  wolfturn: [[0, rest, { tw: 0 }], [0.17, P({ ...WIDE, hipL: 112, kneeL: 134, ankL: -24, hipR: 88, kneeR: 0, ankR: 60, curl: 22, armOut: 58 }), { a: 14, tw: -14 }], [0.27, P({ arm: 82, armOut: 40, elb: 24, hipL: 116, kneeL: 138, ankL: -24, hipR: 88, kneeR: 0, ankR: 60, curl: 26 }), { a: 16, tw: 110 }], [0.78, P({ arm: 82, armOut: 30, elb: 34, hipL: 116, kneeL: 138, ankL: -24, hipR: 88, kneeR: 0, ankR: 60, curl: 26 }), { a: 16, tw: 690 }], [0.87, P({ ...WIDE, hipL: 88, kneeL: 104, hipR: 60, kneeR: 40, ankL: -20, curl: 16 }), { a: 10, tw: 720 }], [1, rest, { tw: 720 }]],
  frontwalk: WALK, backwalk: WALK.map(([t, p, b]) => [1 - t, p, { a: b.a - 360 }]).reverse(),
  handstand: [[0, rest, { a: 0 }], [0.1, P({ ...UP, hipL: 40, ankL: 40 }), { a: -2 }], [0.2, WALK[2][1], { a: 34 }], [0.3, WALK[3][1], { a: 108 }], [0.4, HAND, { a: 178 }], [0.5, HAND, { a: 180 }], [0.62, HAND, { a: 180 }], [0.74, WALK[3][1], { a: 108 }], [0.86, WALK[2][1], { a: 32 }], [1, rest, { a: 0 }]],
  straddle: [[0, rest, {}], [0.2, dip, { a: 8 }], [0.34, P({ ...UP, ank: 60, knee: 0 }), { a: 0 }], [0.55, P({ arm: 96, armOut: 50, elb: 2, hip: 98, outL: 66, outR: 66, knee: 0, ank: 60, curl: 12 }), { a: 16 }], [0.76, P({ ...WIDE, hip: 14, knee: 8, ank: 34 }), { a: 3 }], [0.86, land, { a: 6 }], [1, rest, {}]],
  switch: [[0, P({ ...WIDE, hipL: 20, kneeL: 24, hipR: -16, kneeR: 18 }), { a: 6 }], [0.16, P({ ...WIDE, hipL: 6, kneeL: 34, ankL: -8, hipR: -20, kneeR: 40 }), { a: 6 }], [0.36, P({ ...WIDE, hipR: 58, kneeR: 0, hipL: -28, kneeL: 0, ank: 60 }), { a: 2 }], [0.58, P({ ...WIDE, hipL: 92, hipR: -86, knee: 0, ank: 60, curl: -10, head: -6 }), { a: 2 }], [0.76, P({ ...WIDE, hipL: 34, kneeL: 6, ankL: 30, hipR: -52, kneeR: 8, ankR: 60 }), { a: 4 }], [0.88, P({ ...WIDE, hipL: 24, kneeL: 34, ankL: -10, hipR: -22, kneeR: 20 }), { a: 5 }], [1, P(WIDE), {}]],
  wolfjump: [[0, P({ ...WIDE, hipL: 20, kneeL: 24, hipR: -16, kneeR: 18 }), { a: 6 }], [0.18, dip, { a: 8 }], [0.34, P({ ...UP, ank: 60 }), {}], [0.55, P({ ...WIDE, hipL: 100, kneeL: 0, ankL: 60, hipR: 104, kneeR: 136, ankR: 60, curl: 16 }), { a: 12 }], [0.76, P({ ...WIDE, hip: 14, knee: 8, ank: 34 }), { a: 3 }], [0.87, land, { a: 6 }], [1, P(WIDE), {}]],
  ring: [[0, P({ ...WIDE, hipL: 20, kneeL: 24, hipR: -16, kneeR: 18 }), { a: 6 }], [0.16, P({ ...WIDE, hipR: 6, kneeR: 34, ankR: -8, hipL: -10, kneeL: 40 }), { a: 6 }], [0.36, P({ ...UP, hipL: 56, kneeL: 4, hipR: -36, kneeR: 8, ank: 60 }), {}], [0.58, P({ arm: 176, armOut: 26, elb: 6, hipL: 84, kneeL: 0, hipR: -88, kneeR: 104, ank: 60, curl: -46, head: -46 }), { a: 4 }], [0.77, P({ ...WIDE, hipL: 34, kneeL: 6, ankL: 30, hipR: -50, kneeR: 24, ankR: 60 }), { a: 4 }], [0.88, P({ ...WIDE, hipL: 24, kneeL: 34, ankL: -10, hipR: -22, kneeR: 20 }), { a: 5 }], [1, P(WIDE), {}]],
  sideaerial: [[0, P({ ...UP, hipL: 34, kneeL: 10, hipR: -14 }), { a: 6, tw: 0 }], [0.17, P({ arm: 60, armOut: 40, elb: 30, hipL: 50, kneeL: 46, ankL: -10, hipR: -16, ankR: 40 }), { a: 26, tw: 34 }], [0.34, P({ arm: 30, armOut: 30, elb: 70, hipL: 10, kneeL: 4, outL: 22, outR: 76, ank: 60 }), { a: 96, tw: 88 }], [0.52, P({ arm: 30, armOut: 34, elb: 70, outL: 74, outR: 76, knee: 0, ank: 60 }), { a: 180, tw: 90 }], [0.7, P({ arm: 40, armOut: 44, elb: 50, outL: 78, outR: 14, knee: 0, ankL: 60, ankR: 10 }), { a: 276, tw: 88 }], [0.84, P({ ...WIDE, hipR: 26, kneeR: 30, hipL: -20, ankL: 40 }), { a: 338, tw: 40 }], [1, P({ ...UP, armOut: 22 }), { a: 360, tw: 0 }]],
  frontaerial: [[0, P({ ...UP, hipL: 30, kneeL: 10, hipR: -14 }), { a: 4 }], [0.18, P({ arm: 70, armOut: 40, hipL: 60, kneeL: 46, ankL: -6, hipR: -20, ankR: 50 }), { a: 34 }], [0.35, P({ arm: 10, armOut: 46, hipL: 84, kneeL: 6, hipR: -60, kneeR: 0, ank: 60, head: -20 }), { a: 118 }], [0.52, P({ arm: -10, armOut: 52, hipL: 66, hipR: -74, knee: 0, ank: 60, curl: -18, head: -30 }), { a: 200 }], [0.68, P({ arm: 20, armOut: 60, hipL: 44, kneeL: 0, hipR: -66, kneeR: 12, ankL: 60, ankR: 10, curl: -42, head: -34 }), { a: 288 }], [0.84, P({ ...WIDE, hipL: 34, ankL: 50, hipR: -20, kneeR: 12, curl: -24, head: -20 }), { a: 342 }], [1, P({ ...UP, armOut: 22 }), { a: 360 }]],
  diveroll: [[0, P({ ...UP, hip: 20, knee: 30 }), { a: 4 }], [0.13, dip, { a: 14 }], [0.28, P({ arm: 160, armOut: 8, elb: 3, hip: 10, knee: 0, ank: 60 }), { a: 70 }], [0.4, P({ arm: 165, armOut: 8, elb: 10, hip: 40, knee: 0, ank: 60, curl: 30, head: 30 }), { a: 138 }], [0.52, P({ arm: 120, armOut: 14, elb: 50, hip: 104, knee: 40, ank: 50, curl: 74, head: 44 }), { a: 212 }], [0.66, P({ arm: 84, armOut: 8, elb: 40, hip: 126, knee: 134, ank: 20, curl: 72, head: 36 }), { a: 298 }], [0.8, P({ arm: 92, armOut: 12, elb: 8, hip: 116, knee: 128, ank: -22, curl: 44, head: 6 }), { a: 362 }], [0.92, P({ arm: 140, armOut: 10, hip: 34, knee: 42, ank: -12 }), { a: 364 }], [1, rest, { a: 360 }]],
  // Turning round on the beam: up on her toes, arms overhead, half a turn.
  pivot: [[0, P(WIDE), { tw: 0 }], [0.25, P({ ...UP, ank: 44, hipL: 10, hipR: -8, out: -3 }), { tw: 20 }], [0.72, P({ ...UP, ank: 46, hipL: -8, hipR: 10, out: -3 }), { tw: 180 }], [1, P(WIDE), { tw: 180 }]],
};
export const FLY = { straddle: [0.28, 0.8, 0.4], switch: [0.24, 0.8, 0.36], wolfjump: [0.28, 0.8, 0.38], ring: [0.24, 0.8, 0.38], sideaerial: [0.27, 0.68, 0.3], frontaerial: [0.27, 0.66, 0.3], diveroll: [0.18, 0.37, 0.22] };
// Metres a second she travels while she's in the air.
export const GO = { straddle: 0, switch: 2.6, wolfjump: 1.6, ring: 2.4, sideaerial: 1.5, frontaerial: 1.5, diveroll: 2.9 };
// Smooth curves through the moments, one for every joint: flat at a peak, never past it.
const NAMES = [...Object.keys(ZERO), 'a', 'tw'];
export function curve(T, Y) {
  const n = T.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = T[i + 1] - T[i]; d[i] = (Y[i + 1] - Y[i]) / h[i]; }
  for (let i = 0; i < n; i++) m[i] = i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (t) => { if (t <= T[0]) return Y[0]; if (t >= T[n - 1]) return Y[n - 1]; let i = 0; while (T[i + 1] < t) i++; const s = (t - T[i]) / h[i], s2 = s * s, s3 = s2 * s; return Y[i] * (2 * s3 - 3 * s2 + 1) + m[i] * h[i] * (s3 - 2 * s2 + s) + Y[i + 1] * (3 * s2 - 2 * s3) + m[i + 1] * h[i] * (s3 - s2); };
}
export const film = (L) => { const T = L.map((k) => k[0]), C = Object.fromEntries(NAMES.map((n) => [n, curve(T, L.map(([, p, b]) => p[n] ?? b?.[n] ?? 0))])); return (t) => { const o = {}; for (const n of NAMES) o[n] = C[n](t); return o; }; };
const reels = {}; export const act = (id, k) => (reels[id] ??= film(KEYS_[id]))(Math.min(1, Math.max(0, k)));
const D = Math.PI / 180;
// Puts girl `g` in move `id`, `k` of the way through, with her hips' height worked out from what's touching the floor. Returns that height.
export function show(g, id, k, x, z, turn, floor = 0) {
  const at = (u) => { const q = act(id, u); g.set(q); g.place(x, 1, z, turn, q.a * D, q.tw * D); return 1 + floor - low(g).y; }, F = FLY[id]; let y;
  if (F && k > F[0] && k < F[1]) { const S = ((g.take ??= {})[id] ??= [at(F[0]) - floor, at(F[1]) - floor]), s = (k - F[0]) / (F[1] - F[0]); at(k); y = floor + S[0] + (S[1] - S[0]) * s + 4 * F[2] * s * (1 - s); const under = low(g); y = Math.max(y, 1 + floor - under.y); } else y = at(k);
  g.root.position.y = y; g.root.updateMatrixWorld(true); return y;
}
// The lowest part of her, and where it is.
const PARTS = [['toesL', 0.012], ['toesR', 0.012], ['footL', 0.058], ['footR', 0.058], ['base3L', 0.022], ['base3R', 0.022], ['handL', 0.03], ['handR', 0.03], ['foreL', 0.04], ['foreR', 0.04], ['shinL', 0.055], ['shinR', 0.055], ['head', 0.1], ['neck', 0.07], ['chest', 0.11], ['spine', 0.1], ['hips', 0.12]];
export function low(g) { let best = null; for (const [n, r] of PARTS) { const p = g.at(n), y = p.y - r; if (!best || y < best.y) best = { n, y, x: p.x, z: p.z }; } return best; }
// For tools/acts.mjs: how far she goes, with whatever holds her staying still.
export function path(g, id) {
  const T = ACTS[id].time, N = 120, F = FLY[id], out = []; let z = 0, was = null; for (let i = 0; i <= N; i++) { const k = i / N, fly = F && k > F[0] && k < F[1]; show(g, id, k, 0, 0, 0); const at = Object.fromEntries(PARTS.map(([n]) => [n, g.at(n).z])), l = low(g).n; if (was) z += fly ? (GO[id] * T) / N : was.at[was.l] - at[was.l]; out.push(z); was = { at, l }; }
  return Array.from({ length: Math.ceil(T * 10) + 2 }, (_, i) => +out[Math.min(N, Math.round((i / 10 / T) * N))].toFixed(3));
}
export { mix };
