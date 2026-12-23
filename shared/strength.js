// Strength, the tycoon part. Points that only go up: every workout adds some, better equipment and ankle weights multiply them, and meets and shows pay for the equipment.
// Strength isn't a key to a door. It's how hard she pushes the floor away: more of it is more height, and more height is more time to finish the flip. The flip is still yours to do.
export const FIRST = 100;
// [points, how strong that is on the 0 to 10 scale the rest of the game uses]. 5 is the plain rules.
const CURVE = [[0, 1.5], [100, 2.2], [300, 3], [800, 4], [2000, 5], [3500, 6], [5000, 7], [8000, 8], [12000, 9], [20000, 10], [50000, 11]];
const along = (x, L, a, b) => { if (x <= L[0][a]) return L[0][b]; for (let i = 1; i < L.length; i++) if (x <= L[i][a]) return L[i - 1][b] + ((x - L[i - 1][a]) / (L[i][a] - L[i - 1][a])) * (L[i][b] - L[i - 1][b]); return L.at(-1)[b]; };
export const lift = (points) => along(points, CURVE, 0, 1), pointsAt = (level) => Math.round(along(level, CURVE, 1, 0));
// How hard she leaves the floor for a flip: 1 is the plain rules. Low strength is low flips, so she runs out of air before she's round.
// A weak push turns her more slowly too. A strong one is all height: the same turn with more time in it, so nothing she can already do gets harder.
export const whirl = (u) => (u < 1 ? u : 1 / u);
// `spot`, 0 to 1: Coach's hands on her back make up what's missing (the first steps of a lesson).
const PUSH = [[0, 0.45], [100, 0.52], [200, 0.69], [300, 0.74], [400, 0.8], [600, 0.9], [1000, 0.95], [2000, 0.98], [2500, 1], [5000, 1.05], [8000, 1.12], [20000, 1.14], [50000, 1.16]];
export const push = (points, spot = 0) => { const u = along(points, PUSH, 0, 1); return u < 1 ? u + (1 - u) * spot : u; };
// The gym's conditioning corner. Each one multiplies everything she earns there.
export const GEAR = [ { name: 'Basic conditioning mat', x: 1, cost: 0, what: 'A mat and a rope. It’s where everyone starts.' }, { name: 'Upgraded conditioning station', x: 1.5, cost: 300, what: 'Dumbbells, a box to jump on and medicine balls.' }, { name: 'Professional training equipment', x: 2, cost: 900, what: 'A proper rig: pull-up bar, rings and bands.' }, { name: 'Elite training center', x: 3, cost: 2500, what: 'A cable tower and a big screen on the wall.' }, { name: 'Olympic training facility', x: 5, cost: 6000, what: 'Everything the national team has. In Aiken.' } ];
// Ankle weights. More from every rep, but fewer reps before she's finished, so the heavy pairs only pay once she's strong enough to wear them. `load`: how much weaker they make her, in levels.
export const WEIGHTS = [ { name: 'No weights', x: 1, load: 0, cost: 0 }, { name: '1 lb ankle weights', x: 1.25, load: 1, cost: 60, best: 'Good from the start.' }, { name: '2 lb ankle weights', x: 1.6, load: 3, cost: 200, best: 'Best from about 3,000 strength.' }, { name: '3 lb ankle weights', x: 2, load: 4.5, cost: 500, best: 'Best from about 9,000 strength.' } ];
const EACH = { pushups: 6, hollow: 2.5, rope: 16 }; // points for one push-up, one second, one meter
// Old saves had a level and no points; this gives them the points that level is worth.
export function ready(c) { c.strength ??= Math.max(FIRST, (c.stats?.power ?? 3) > 3 ? pointsAt(c.stats.power) : FIRST); c.gear ??= 0; c.weights ??= 0; c.wearing ??= 0; if (c.fund == null) { c.fund = 0; for (const m of Object.values(c.medals ?? {})) c.fund += [0, 150, 200, 300][m] ?? 0; } if (c.stats) c.stats.power = Math.min(10, Math.max(3, Math.floor(lift(c.strength) + 1e-9))); return c; }
export function gain(c, points) { ready(c); const n = Math.round(points); c.strength += n; ready(c); return n; }
export const times = (c, wear = c.wearing ?? 0) => (GEAR[c.gear ?? 0]?.x ?? 1) * (WEIGHTS[wear]?.x ?? 1);
export const earns = (c, id, n, wear) => Math.round(EACH[id] * n * times(c, wear));
// Buying the next one. Equipment goes up a tier at a time, and so do the weights.
export const nextGear = (c) => GEAR[(c.gear ?? 0) + 1] ?? null, nextWeights = (c) => WEIGHTS[(c.weights ?? 0) + 1] ?? null;
export function upgrade(c, what) { ready(c); const g = what === 'gear' ? nextGear(c) : nextWeights(c); if (!g || c.fund < g.cost) return null; c.fund -= g.cost; c[what]++; if (what === 'weights') c.wearing = c.weights; return g; }
// What a meet or a show puts in the gym fund. Doing the same meet again pays half.
export function pay(c, n) { ready(c); c.fund += n; return n; }
export const meetPay = (div, medal, team, again = false) => Math.round((120 * (1 + div) * [0.5, 1.5, 2, 3][medal] + (team === 3 ? 50 * (1 + div) : 0)) * (again ? 0.5 : 1)), showPay = (points) => Math.min(200, 30 + Math.round(points / 100));
// How strong she should be for a skill. Below it she comes up low, and has less time than the skill needs.
export function wantsStrength(e) {
  const k = e?.k, w = e?.wants?.power ? pointsAt(e.wants.power) : 0; if (!k) return w; let own = 0; if (k.kind === 'hands' && k.name !== 'Cartwheel') own = k.turn ? 100 : 200;
  if (k.kind === 'salto' && k.flips && e.event !== 'bars') { const t = k.halves ?? 0; if (e.event === 'beam' && !k.off && k.shape === 'layout' && !k.arab) own = t > 1 ? 8000 : 5000; else if (e.event === 'beam' && t === 0 && k.flips === 1 && k.from < 0 && (k.off ? k.shape === 'layout' : k.shape === 'pike')) own = k.off ? 1500 : 600; else own = k.flips > 2 ? 12000 : k.flips > 1 ? (k.shape === 'layout' || t > 1 ? 5000 : k.shape === 'pike' ? 2500 : 2000) : t > 2 ? 1500 : t > 1 ? 1000 : k.shape === 'layout' ? 600 : k.shape === 'pike' ? 400 : k.from > 0 ? 200 : 300; } return Math.max(w, own);
}
// Is she too weak for it? How much it wants, or 0.
export const short = (c, e) => { if (!e || e.event === 'vault') return 0; /* a vault is speed and timing: anyone may learn those */ const w = wantsStrength(e); return (c?.strength ?? FIRST) < w ? w : 0; };
// The road: what strength opens next.
export const ROAD = [[100, 'Round-off'], [200, 'Front tuck'], [300, 'Back tuck'], [400, 'Pikes'], [600, 'Layouts'], [1000, 'Full twist'], [1500, 'Double twist'], [2000, 'Double tuck'], [2500, 'Double pike'], [5000, 'Double layout'], [12000, 'Triples'], [20000, 'As strong as they come']];
export const ahead = (points) => { const i = ROAD.findIndex(([n]) => n > points); return i < 0 ? null : { at: ROAD[i][0], name: ROAD[i][1], from: ROAD[i - 1]?.[0] ?? 0 }; };
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
