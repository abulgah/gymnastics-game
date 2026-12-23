// The judges. Arcade is for shows: it's in floor.js, and it's points. Competition is here: a difficulty score with nothing on top, and an execution score that starts at ten.
// It's modelled on how women's artistic gymnastics is really scored (letters for skills, the best eight count, half a point for each requirement, a tenth, three, five or a whole point off).
// It is a simplified version, not the rule book: the letters below are ours, set close to the real ones.
import { STEPS } from './acts.js';
const r2 = (x) => Math.round(x * 100) / 100, flip = (k) => k.kind === 'salto' && k.flips, hands = (k) => (k.kind === 'hands' && !k.whip) || (k.kind === 'dance' && STEPS[k.id]?.kind === 'acro' && !/roll|aerial/.test(k.id));
export const LETTERS = '-ABCDEFGHIJ';
export function letter(k) {
  if (k.worth != null) return k.worth; if (k.kind === 'dance') return STEPS[k.id]?.worth ?? (STEPS[k.id]?.kind === 'leap' ? 2 : 1); if (hands(k)) return 1; if (k.kind === 'jump') return k.shape === 'sheep' ? 4 : k.shape === 'ring' ? 2 : [k.shape === 'straight' ? 0 : 1, k.shape === 'straight' ? 1 : 2, 3, 4][Math.min(3, k.halves ?? 0)]; if (k.kind === 'turn') return Math.min(5, k.rounds < 1 ? 1 : [0, 1, 2, 3, 5][Math.min(4, k.rounds)] + (k.leg === 'up' && k.rounds > 1 ? (k.rounds === 3 ? 2 : 1) : k.leg === 'wolf' && k.rounds > 1 ? 1 : 0)); if (!k.flips) return 0;
  if (k.gainer) return k.flips > 1 ? 7 : 3; const s = { tuck: 0, pike: 0, layout: 1 }[k.shape]; if (k.arab) return Math.min(10, k.flips === 1 ? 2 : 5 + Math.ceil((k.halves - 1) / 2)); if (k.flips === 1) return Math.min(8, (k.from > 0 ? 1 + s : 1) + [0, 1, 1, 2, 2, 3, 4, 5, 6][Math.min(8, k.halves)]); if (k.flips === 2) return Math.min(10, s ? [5, 7, 7, 8, 9][k.halves] ?? 10 : ([4, 5, 5, 6, 8][k.halves] ?? 9) + (k.from > 0 ? 1 : 0)); return 10;
}
const some = (L, f) => L.some((x) => f(x.k)), kinds = (L, f) => new Set(L.filter((x) => f(x.k)).map((x) => x.name)).size, inLine = (p, n) => p.skills.filter((x) => flip(x.k)).length >= n;
// Half a point each. They get harder as she moves up.
const LEAP = (k) => k.kind === 'jump' || (k.kind === 'dance' && STEPS[k.id]?.kind === 'leap');
const NEED = {
  leap: { name: 'A leap or a split jump', ok: (f) => some(f.done, LEAP) }, turn: { name: 'A full turn on one foot', ok: (f) => some(f.done, (k) => k.kind === 'turn' && k.rounds >= 1) }, hands: { name: 'Two skills over the hands in one pass', ok: (f) => f.passes.some((p) => p.skills.filter((x) => hands(x.k)).length >= 2) }, flip: { name: 'A flip', ok: (f) => some(f.done, flip) },
  both: { name: 'A front flip and a back flip', ok: (f) => some(f.done, (k) => flip(k) && k.from > 0) && some(f.done, (k) => flip(k) && k.from < 0) }, passage: { name: 'Two different leaps or dance moves joined together', ok: (f) => f.linked >= 1 }, full: { name: 'A flip with a full twist', ok: (f) => some(f.done, (k) => flip(k) && k.halves >= 2) }, double: { name: 'A double flip', ok: (f) => some(f.done, (k) => k.flips >= 2) }, line: { name: 'Two flips in one pass', ok: (f) => f.passes.some((p) => inLine(p, 2)) } };
// Beam and bars ask for their own four things.
const salto = (f) => some(f.done, flip), OTHER = {
  beam: [{ name: 'A leap or a split jump', ok: (f) => some(f.done, LEAP) }, { name: 'A full turn on one foot', ok: (f) => some(f.done, (k) => k.kind === 'turn' && k.rounds >= 1) }, { name: 'Two skills in a row, up on the beam', ok: (f) => f.passes.some((p) => p.skills.filter((x) => !x.k.off && (hands(x.k) || flip(x.k))).length >= 2) }, { name: 'A flip to get down', ok: (f) => some(f.done, (k) => k.off && flip(k)) }],
  bars: [{ name: 'A flight from one bar to the other', ok: (f) => some(f.done, (k) => k.id === 'shoot' || k.id === 'pak') }, { name: 'Let go and catch the same bar', ok: (f) => some(f.done, (k) => k.id === 'tkachev' || k.id === 'jaeger') }, { name: 'A turn in handstand', ok: (f) => some(f.done, (k) => k.id === 'pirouette') }, { name: 'A flip to get down', ok: (f) => some(f.done, (k) => k.off && flip(k)) }] };
export const LEVELS = [null, ['leap', 'turn', 'hands', 'flip'], ['leap', 'turn', 'hands', 'both'], ['leap', 'turn', 'both', 'passage'], ['passage', 'turn', 'both', 'full'], ['passage', 'both', 'full', 'double'], ['passage', 'both', 'full', 'double'], ['passage', 'both', 'full', 'double']];
export const needs = (level, event = 'floor') => OTHER[event] ?? LEVELS[level].map((id) => ({ id, ...NEED[id] }));
export const counting = (done) => { const seen = new Set(), L = []; for (const x of [...done].map((x) => ({ ...x, l: letter(x.k) })).sort((a, b) => b.l - a.l)) if (x.l && !seen.has(x.name)) { seen.add(x.name); L.push(x); } return L.slice(0, 8); }; // each skill counts once
export function judge(f, level = 1) {
  const best = counting(f.done), met = needs(level, f.event).map((n) => ({ name: n.name, ok: n.ok(f) })), joined = f.done.filter((x) => x.link).length, bonus = r2(Math.min(0.6, joined * 0.1)), d = r2(best.reduce((s, x) => s + x.l / 10, 0) + met.filter((m) => m.ok).length * 0.5 + bonus), cuts = [...f.cuts];
  if (f.event !== 'bars' && f.idle > 6) cuts.push({ n: f.idle > 14 ? 0.3 : 0.1, why: 'Long waits between passes', kind: 'art' }); if (!f.event && f.cells.size < 5) cuts.push({ n: 0.1, why: 'Stayed in one part of the floor', kind: 'art' }); if (kinds(f.done, (k) => k.kind === 'dance') < 2 && level > 1 && f.event !== 'bars') cuts.push({ n: 0.2, why: 'Not enough dance between passes', kind: 'art' });
  if (best.length < 5) cuts.push({ n: r2((5 - best.length) * 0.6), why: `Short routine: ${best.length} skill${best.length === 1 ? '' : 's'} counted`, kind: 'art' });
  const e = r2(Math.max(0, 10 - cuts.reduce((s, c) => s + c.n, 0))); return { d, e, total: r2(d + e), cuts, best, met, bonus, level };
}
