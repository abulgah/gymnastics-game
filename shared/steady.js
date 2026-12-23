// Recorded legs, made steady. When a straight leg points nearly straight up, motion capture can't tell which way the kneecap faces, and the
// recording spins the leg about its own length: 80 degrees a frame at the top of a high kick. Where the leg points is always right, so that is kept.
// The spin is kept only where it's believable, and carried smoothly across the frames where it isn't.
const mul = ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z];
const inv = ([x, y, z, w]) => [-x, -y, -z, w], unit = (q) => { const l = Math.hypot(...q) || 1; return q.map((v) => v / l); };
const spin = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3), down = [0, -1, 0], about = (t) => [0, Math.sin(t / 2), 0, Math.cos(t / 2)], near = (t) => Math.atan2(Math.sin(t), Math.cos(t));
// The smallest turn that takes direction a to direction b.
const arc = (a, b) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + d + 1e-9]); };
export const MOST = (30 * Math.PI) / 180; // the most a real thigh turns about its own length in one frame (a thirtieth of a second)
// How far the leg spins about its own length between two frames, beyond what pointing somewhere new explains.
export const twist = (p, q) => { const t = mul(inv(mul(arc(spin(p, down), spin(q, down)), p)), q); return Math.abs(near(2 * Math.atan2(t[1], t[3]))); };
// `data`: quaternions, `w` joints to a frame, the first being the whole body. `bones`: the names of the rest.
export function steady(data, n, bones) {
  const w = bones.length + 1, get = (i, b) => { const p = (i * w + b) * 4; return unit([data[p], data[p + 1], data[p + 2], data[p + 3]]); }, put = (i, b, q) => { const p = (i * w + b) * 4; for (let k = 0; k < 4; k++) data[p + k] = q[k]; };
  for (const s of 'LR') {
    const [leg, shin, foot] = ['leg', 'shin', 'foot'].map((k) => bones.indexOf(k + s) + 1), raw = Array.from({ length: n }, (_, i) => get(i, leg)); if (!raw.slice(1).some((q, i) => twist(raw[i], q) > MOST)) { ankle(get, put, n, shin, foot); continue; }
    const base = [raw[0]]; for (let i = 1; i < n; i++) base.push(unit(mul(arc(spin(base[i - 1], down), spin(raw[i], down)), base[i - 1])));
    const turn = raw.map((q, i) => { const t = mul(inv(base[i]), q); return near(2 * Math.atan2(t[1], t[3])); }), bad = turn.map((t, i) => (i && Math.abs(near(t - turn[i - 1])) > MOST) || (i < n - 1 && Math.abs(near(turn[i + 1] - t)) > MOST));
    const good = [...turn.keys()].filter((i) => !bad[i]); if (!good.length) good.push(0); let was = turn[good[0]]; const at = new Map(good.map((i) => [i, (was += near(turn[i] - was))]));
    let even = turn.map((_, i) => { const a = good.findLast((g) => g <= i) ?? good[0], b = good.find((g) => g >= i) ?? good.at(-1); return a === b ? at.get(a) : at.get(a) + ((at.get(b) - at.get(a)) * (i - a)) / (b - a); });
    for (let r = 0; r < 2 || (r < 80 && even.some((v, i) => i && Math.abs(v - even[i - 1]) > MOST * 0.6)); r++) even = even.map((v, i) => ((even[i - 1] ?? v) + 2 * v + (even[i + 1] ?? v)) / 4);
    for (let i = 0; i < n; i++) { const q = unit(mul(base[i], about(even[i]))), fix = mul(q, inv(raw[i])), S = get(i, shin), F = get(i, foot); put(i, leg, q); put(i, shin, unit(mul(fix, S))); put(i, foot, unit(mul(fix, F))); }
    ankle(get, put, n, shin, foot);
  }
  return data;
}
// How an ankle is bent, seen from the shin: how far the toes point down (degrees, minus is flexed up) and how far they swing sideways.
export const bend = (shin, foot) => { const t = spin(mul(inv(shin), foot), [0, 0, 1]), deg = 180 / Math.PI; return [Math.atan2(-t[1], t[2]) * deg, Math.asin(Math.max(-1, Math.min(1, t[0]))) * deg]; };
export const POINT = 72, FLEX = -38, SIDE = 16; // as far as an ankle goes
// The recordings sometimes lose the foot and turn it right round backwards. Frames no ankle could make are filled in from the good ones either side,
// the rest are kept to what a foot can do, and then it's eased so it never jumps.
function ankle(get, put, n, shin, foot) {
  const seen = Array.from({ length: n }, (_, i) => bend(get(i, shin), get(i, foot))), good = [...seen.keys()].filter((i) => seen[i][0] > -60 && seen[i][0] < 100 && Math.abs(seen[i][1]) < 45), to = (v, a, b) => Math.max(a, Math.min(b, v));
  let A = seen.map((_, i) => { const a = good.findLast((g) => g <= i) ?? good[0], b = good.find((g) => g >= i) ?? good.at(-1); if (a == null) return [50, 0]; const k = a === b ? 0 : (i - a) / (b - a); return [0, 1].map((j) => seen[a][j] + (seen[b][j] - seen[a][j]) * k); }).map(([p, s]) => [to(p, FLEX, POINT), to(s, -SIDE, SIDE)]);
  for (let r = 0; r < 4; r++) A = A.map((q, i) => q.map((v, k) => ((A[i - 1] ?? q)[k] + 2 * v + (A[i + 1] ?? q)[k]) / 4));
  A.forEach(([p, s], i) => { const x = (p * Math.PI) / 360, y = (s * Math.PI) / 360; put(i, foot, unit(mul(get(i, shin), mul([Math.sin(x), 0, 0, Math.cos(x)], [0, Math.sin(y), 0, Math.cos(y)])))); });
}
