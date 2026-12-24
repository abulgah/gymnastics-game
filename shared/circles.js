// Everything on bars that has a name. The rules for doing them are in bars.js.
// Skills with no flips of their own: what they're called, what the judges give (A is 1), what a show pays.
export const HANG = {
  swingup: ['Swing up', 0, 0.05], giant: ['Giant swing', 2, 0.2], frontgiant: ['Front giant', 2, 0.3], handstand: ['Handstand', 1, 0.1], pirouette: ['Giant, half turn', 2, 0.2], pirouette2: ['Giant, full turn', 3, 0.3], healy: ['Healy', 4, 0.5], ono: ['Ono', 5, 0.6],
  shoot: ['Shoot to high bar', 3, 0.4], jumphigh: ['Jump to high bar', 0, 0.05], toeshoot: ['Toe shoot', 2, 0.3], shaposh: ['Shaposhnikova', 4, 0.6], maloney: ['Maloney', 4, 0.6], vanleeuwen: ['Van Leeuwen', 5, 0.8], chow: ['Stalder Shaposhnikova', 4, 0.7], inshap: ['In-bar Shaposhnikova', 5, 0.8],
  pak: ['Pak salto', 4, 0.5], straddleback: ['Straddle back', 2, 0.3], bail: ['Bail to handstand', 4, 0.6], ezhova: ['Ezhova', 4, 0.6], bhardwaj: ['Bhardwaj', 5, 0.9],
  tkachev: ['Tkachev', 4, 0.6], piketkachev: ['Piked Tkachev', 5, 0.8], jaeger: ['Jaeger', 4, 0.7], gienger: ['Gienger', 4, 0.7], hindorff: ['Hindorff', 5, 0.9], church: ['Church', 5, 1], ricna: ['Ricna', 5, 0.9], intkachev: ['In-bar Tkachev', 5, 0.9] };
// What she does round the bar with her hands holding on. `end`: where it leaves her. `beat`: when to flick up to help it (0..1). `top`: where it starts if she's already in handstand.
// `fly`: what letting go near the end turns into, on the low bar and on the high one. How each one looks is in client/bars.js.
const A = (name, time, worth, pays, end, more = {}) => ({ name, time, worth, pays, end, ...more });
export const ACT = {
  kip: A('Kip', 1.6, 1, 0.2, 'support', { beat: 0.55 }), jamkip: A('Jam kip', 1.6, 1, 0.2, 'support', { beat: 0.55 }), pullover: A('Pullover', 1.6, 1, 0.1, 'support'),
  cast: A('Cast', 0.95, 0, 0.05, 'support'), casths: A('Cast to handstand', 1.25, 1, 0.2, 'handstand'), casths1: A('Cast handstand, half turn', 1.7, 2, 0.3, 'handstand'), casths2: A('Cast handstand, full turn', 2, 3, 0.4, 'handstand'),
  backhip: A('Back hip circle', 1.35, 1, 0.1, 'support'), fronthip: A('Front hip circle', 1.15, 1, 0.1, 'support'), mill: A('Mill circle', 1.9, 1, 0.1, 'support'), basket: A('Single-leg basket', 1.8, 1, 0.1, 'support'),
  clearhip: A('Clear hip circle', 1.6, 2, 0.3, 'handstand', { top: 0.24, fly: ['shaposh', 'hindorff'] }), toeon: A('Toe-on circle', 1.8, 2, 0.3, 'handstand', { top: 0.26, fly: ['toeshoot', 'church'] }), stalder: A('Stalder', 1.8, 3, 0.4, 'handstand', { top: 0.26, fly: ['chow', 'ricna'] }), inbar: A('In-bar circle', 1.8, 3, 0.4, 'handstand', { top: 0.26, fly: ['inshap', 'intkachev'] }),
  squaton: A('Cast, squat on', 1.5, 0, 0.1, 'jump'), underswing: A('Underswing dismount', 0.95, 1, 0.1, 'off'), soleoff: A('Sole circle dismount', 1.45, 1, 0.2, 'off') };
// Which arrow is which. Up in a front support, pulled back first, and near the top of a giant; then with Space, then with E.
export const HOLD = { tap: [{ up: 'casths', left: 'clearhip', right: 'toeon' }, { up: 'mill', left: 'stalder', right: 'inbar' }, { up: 'underswing', left: 'basket', right: 'soleoff' }], load: { up: 'squaton', left: 'backhip', right: 'fronthip' }, hang: [{ right: 'kip', left: 'pullover' }, { right: 'jamkip', left: 'pullover' }, { right: 'kip', left: 'pullover' }], top: { left: 'stalder', right: 'inbar' }, top2: { left: 'clearhip', right: 'toeon' } };
// Letting go for a release move: 140 degrees round from the bottom. Olympic women measure 136, give or take 6, are in the air for half a second and pass about 0.7 m over the bar (Kerwin, Irwin and Exell, ISBS 2007).
export const LET_GO = 2.45;
// Flights: which bar, how long, where in the swing she catches, how much speed it needs, her speed after, and whether she's turned round. `r`: how close to the bar her hips are when she catches.
const F = (to, T, land, need, w, more = {}) => ({ to, T, land, need, w, ...more }), UPTO = [F('high', 0.6, -0.95, 3.1, 1.4, { ahead: true })];
export const FLIGHTS = { shoot: UPTO[0], jumphigh: F('high', 0.5, -0.7, 0, 1.2, { ahead: true }), ...Object.fromEntries(['toeshoot', 'shaposh', 'maloney', 'vanleeuwen', 'chow', 'inshap'].map((k) => [k, UPTO[0]])),
  pak: F('low', 0.6, 0.7, 2.6, -1.6), straddleback: F('low', 0.55, 0.9, 1.6, -1.2), bail: F('low', 0.6, -Math.PI + 0.12, 1.8, 1.3, { ahead: true }), ezhova: F('low', 0.6, 0.8, 2.2, -1.4, { half: true }), bhardwaj: F('low', 0.64, 0.7, 3, -1.6),
  ...Object.fromEntries(['tkachev', 'piketkachev', 'jaeger', 'gienger', 'hindorff', 'church', 'ricna', 'intkachev'].map((k) => [k, F('high', 0.62, -1.75, k === 'tkachev' || k === 'jaeger' ? 1.55 : 1.7, 1.1, { same: true, half: k === 'gienger' })])), ...Object.fromEntries(['tkachev', 'hindorff', 'ricna'].map((k) => [k, F('high', 0.56, -1.25, k === 'tkachev' ? 1.55 : 1.7, 4.2, { same: true, half: false, r: 0.6 })])) };
