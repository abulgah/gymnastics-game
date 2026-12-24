// Getting on, and the ways off that go over the hands. How they look is in client/mounts.js.
const M = (name, time, worth, pays, more = {}) => ({ name, time, worth, pays, x1: -1.9, ...more });
const all = {
  // beam
  bmsupport: M('Jump to front support', 2.6, 1, 0.1), bmsit: M('Leg over to straddle sit', 2.8, 1, 0.1), bmsquat: M('Squat-on mount', 1.7, 1, 0.1), bmwolf: M('Wolf jump mount', 1.7, 2, 0.2), bmstraddle: M('Straddle jump mount', 1.7, 2, 0.2), bmpress: M('Press handstand mount', 3.4, 3, 0.4),
  bmhspring: M('Front handspring mount', 1.9, 4, 0.5), bmaerial: M('Side aerial mount', 1.8, 5, 0.6), bmback: M('Back tuck mount', 1.8, 5, 0.6), bmrobhs: M('Round-off, back handspring mount', 2.4, 5, 0.6), bmcandle: M('Candle mount', 3.2, 4, 0.5),
  offroundoff: M('Round-off dismount', 1.5, 1, 0.1, { air: 0.86, go: 1.75 }), offhandstand: M('Handstand dismount', 2.3, 1, 0.1, { air: 0.88, go: 1.2 }),
  // bars. `end`: how she finishes.
  jumpsup: M('Jump to front support', 1.2, 0, 0.05, { end: 'support' }), glidekip: M('Glide kip mount', 2.45, 1, 0.1, { end: 'support' }), pullmount: M('Pullover mount', 2.0, 1, 0.1, { end: 'support' }), glidestand: M('Glide swing', 1.9, 0, 0.05, { end: 'ready' }), jammount: M('Jam kip mount', 2.45, 1, 0.1, { end: 'support' }),
  highhang: M('Jump to high bar', 1.1, 1, 0.1, { end: 'high' }), overstraddle: M('Straddle over the low bar', 1.35, 3, 0.4, { end: 'high' }), overtuck: M('Front tuck over the low bar', 1.45, 4, 0.5, { end: 'high' }), overround: M('Round-off over the low bar', 2.0, 5, 0.7, { end: 'high' }) };
export const MOUNTS = { all,
  beam: { tap: [{ up: 'bmsupport', left: 'bmsquat', right: 'bmsit' }, { up: 'bmstraddle', left: 'bmpress', right: 'bmwolf' }, { up: 'bmhspring', left: 'bmback', right: 'bmaerial' }], load: [{ up: 'bmcandle', left: 'bmrobhs', right: 'bmrobhs' }, {}, {}] },
  bars: { tap: [{ up: 'jumpsup', left: 'pullmount', right: 'glidekip' }, { up: 'highhang', left: 'glidestand', right: 'jammount' }, { up: 'overstraddle', left: 'overround', right: 'overtuck' }] } };
