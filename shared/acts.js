// Moves made by hand for this game, because nobody has recorded them. How each one looks is in client/acts.js; this is what the rules need to know:
// how long it lasts, what it's worth, and where it takes her. `z` (metres along the way she's facing, ten a second) is measured from the
// animation itself by tools/acts.mjs, so the hand or foot that's holding her stays put.
import { STEPS as RECORDED } from './steps.js';
import { PATHS } from './paths.js';
const A = (name, kind, time, worth, pays, more = {}) => ({ name, kind, time, worth, pays, hand: true, ...more });
// kind: 'dance' stays on her feet, 'leap' flies, 'acro' goes over her hands or her head. `split`: the judges want full splits.
export const ACTS = {
  kick: A('High kick', 'dance', 1.2, 1, 0.1),
  needle: A('Needle scale', 'dance', 1.9, 2, 0.2),
  wolfturn: A('Wolf turn', 'dance', 2.2, 3, 0.3, { spins: 2 }),
  frontwalk: A('Front walkover', 'acro', 1.7, 1, 0.2),
  backwalk: A('Back walkover', 'acro', 1.7, 1, 0.2),
  handstand: A('Handstand', 'acro', 2.3, 1, 0.2),
  straddle: A('Straddle jump', 'leap', 1.05, 1, 0.2, { still: true }),
  switch: A('Switch leap', 'leap', 0.95, 3, 0.4, { split: true }),
  wolfjump: A('Wolf jump', 'leap', 0.95, 1, 0.2),
  ring: A('Ring leap', 'leap', 0.95, 4, 0.5, { split: true }),
  sideaerial: A('Side aerial', 'acro', 1.15, 4, 0.5),
  frontaerial: A('Front aerial', 'acro', 1.2, 4, 0.5),
  diveroll: A('Dive roll', 'acro', 1.5, 1, 0.2),
};
for (const [id, a] of Object.entries(ACTS)) { const n = Math.ceil(a.time * 10) + 2; a.z = PATHS[id] ?? Array(n).fill(0); a.x = a.z.map(() => 0); a.turn = [0]; a.high = 1; }
export const STEPS = { ...RECORDED, ...ACTS };
for (const id of ['leap', 'jete', 'tour']) STEPS[id].split = true;
// The extra button (space, LB, or Extra on a touch screen) turns the same six flicks into a second set.
export const MORE = {
  tap: { up: 'needle', left: 'backwalk', right: 'frontwalk' },       // standing
  load: { up: 'straddle', left: 'handstand', right: 'wolfturn' },    // standing, pulled back first
  run: { up: 'switch', left: 'wolfjump', right: 'ring' },            // running
  runLoad: { up: 'diveroll', left: 'frontaerial', right: 'sideaerial' } }; // running, pulled back first
