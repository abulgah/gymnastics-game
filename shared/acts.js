// Moves made by hand for this game, because nobody has recorded them. How each one looks is in client/acts.js; this is what the rules need to know:
// how long it lasts, what it's worth, and where it takes her. `z` (metres along the way she's facing, ten a second) is measured from the
// animation itself by tools/acts.mjs, so the hand or foot that's holding her stays put.
import { STEPS as RECORDED } from './steps.js';
import { PATHS } from './paths.js';
const A = (name, kind, time, worth, pays, more = {}) => ({ name, kind, time, worth, pays, hand: true, ...more });
// kind: 'dance' stays on her feet, 'leap' flies, 'acro' goes over her hands or her head. `split`: the judges want full splits.
export const ACTS = {
  kick: A('High kick', 'dance', 1.2, 1, 0.1),
  arabesque: A('Arabesque', 'dance', 1.7, 1, 0.1),
  attitude: A('Attitude', 'dance', 1.7, 1, 0.1),
  needle: A('Needle scale', 'dance', 1.9, 2, 0.2),
  illusion: A('Illusion turn', 'dance', 1.5, 2, 0.3, { spins: 1 }),
  fwdroll: A('Forward roll', 'acro', 1.4, 1, 0.1),
  backroll: A('Backward roll', 'acro', 1.4, 1, 0.1),
  extroll: A('Back extension roll', 'acro', 2.1, 1, 0.2),
  cartwheel: A('Cartwheel', 'acro', 1.35, 1, 0.1),
  frontwalk: A('Front walkover', 'acro', 1.7, 1, 0.2),
  backwalk: A('Back walkover', 'acro', 1.7, 1, 0.2),
  tictoc: A('Tic-toc', 'acro', 2.2, 2, 0.3),
  handstand: A('Handstand', 'acro', 2.3, 1, 0.2),
  leap: A('Split leap', 'leap', 0.95, 2, 0.2, { split: true }),
  jete: A('Grand jete', 'leap', 0.95, 2, 0.2, { split: true }),
  tour: A('Tour jete', 'leap', 1.15, 2, 0.2, { split: true, half: true }),
  cat: A('Cat leap', 'leap', 0.9, 1, 0.1),
  hitch: A('Hitch kick', 'leap', 0.95, 1, 0.1),
  sissone: A('Sissone', 'leap', 0.95, 1, 0.2),
  sideleap: A('Side leap', 'leap', 0.95, 2, 0.2, { split: true }),
  switch: A('Switch leap', 'leap', 0.95, 2, 0.3, { split: true }),
  switchside: A('Switch side leap', 'leap', 0.95, 3, 0.4, { split: true }),
  ring: A('Ring leap', 'leap', 0.95, 3, 0.4, { split: true }),
  switchring: A('Switch ring leap', 'leap', 0.95, 4, 0.5, { split: true }),
  yangbo: A('Yang Bo', 'leap', 0.95, 5, 0.6, { split: true }),
  johnson: A('Johnson', 'leap', 0.95, 3, 0.4, { split: true }),
  sideaerial: A('Side aerial', 'acro', 1.15, 1, 0.3),
  frontaerial: A('Front aerial', 'acro', 1.2, 1, 0.3),
  diveroll: A('Dive roll', 'acro', 1.5, 1, 0.2),
};
for (const [id, a] of Object.entries(ACTS)) { const n = Math.ceil(a.time * 10) + 2; a.z = PATHS[id] ?? Array(n).fill(0); a.x = a.z.map(() => 0); a.turn = [a.half ? Math.PI : 0]; /* a tour jete leaves her facing back the way she came */ a.high = 1; }
export const STEPS = { ...RECORDED, ...ACTS };
for (const id of ['leap', 'jete', 'tour']) STEPS[id].split = true;
// Two extra buttons turn the same flicks into more sets: 0 is nothing held, 1 is Space (LB on a gamepad), 2 is E (RB).
export const SETS = {
  tap: [{ up: 'kick', left: 'arabesque', right: 'attitude' }, { up: 'needle', left: 'backwalk', right: 'frontwalk' }, { up: 'handstand', left: 'illusion', right: 'wolfturn' }],
  run: [{ up: 'leap', left: 'jete', right: 'tour' }, { up: 'switch', left: 'cat', right: 'hitch' }, { up: 'yangbo', left: 'jete', right: 'tour' }],
  runLoad: { up: 'diveroll', left: 'frontaerial', right: 'sideaerial' } };
// A second flick as she takes off changes her mind: a split leap becomes a ring, a switch leap becomes a Johnson.
export const VARY = { leap: { back: 'ring', right: 'sideleap', left: 'sissone' }, switch: { back: 'switchring', right: 'switchside', left: 'johnson' }, backwalk: { right: 'tictoc' }, fwdroll: { left: 'backroll', up: 'extroll' }, backroll: { up: 'extroll' } };
