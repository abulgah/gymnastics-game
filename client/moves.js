// Movement that isn't a single pose: the run, and going over the hands.
import { STRIDE } from '/shared/stride.js'; import { mix, pose, POSES } from './gymnast.js';
// A real sprinter's stride (shared/stride.js); u is 0..2, a footfall at each whole number. The faster she goes, the bigger it gets.
const ride = (k, u) => { const l = STRIDE[k], n = l.length, x = (((u / 2) * n + 8) % n + n) % n, i = Math.floor(x); return l[i] + (l[(i + 1) % n] - l[i]) * (x - i); };
export function runPose(u, k) { const o = { curl: 8, side: 4 * Math.sin(u * Math.PI), head: -10, grip: 34, out: 1 }; for (const s of 'LR') { o['hip' + s] = 6 + (ride('hip' + s, u) - 6) * (0.85 + 0.35 * k); o['knee' + s] = Math.max(2, ride('knee' + s, u) * (0.85 + 0.2 * k)); o['ank' + s] = ride('ank' + s, u); o['arm' + s] = ride('arm' + s, u) * (1.1 + 0.6 * k) + 8; o['elb' + s] = ride('elb' + s, u); o['armOut' + s] = 6 + ride('armOut' + s, u) * 0.6; } return pose(o); }

const P = { lunge: pose({ curl: 14, arm: 165, armOut: 6, elb: 4, hipL: 48, kneeL: 42, hipR: -22, kneeR: 10, ankR: 30, head: -16 }), split: pose({ curl: -4, arm: 176, armOut: 8, elb: 3, hipL: -8, hipR: -62, knee: 3, ank: 58, head: -24, grip: -8 }),
  sit: pose({ curl: -4, hip: 26, knee: 44, ank: 4, arm: 158, armOut: 9, elb: 5, head: -14 }), arch: pose({ curl: -34, hip: -26, knee: 24, ank: 50, arm: 172, armOut: 8, elb: 3, head: -34, out: 1, grip: -6 }), stretch: pose({ curl: -6, hip: -4, arm: 178, armOut: 8, elb: 2, knee: 0, ank: 60, head: -22, out: 0, grip: -8 }), snap: pose({ curl: 26, hip: 46, knee: 8, ank: 40, arm: 140, armOut: 10, elb: 4, head: 0, out: 1 }), arrive: pose({ curl: 14, hip: 26, knee: 28, ank: -4, arm: 150, armOut: 12, elb: 6, head: -4, out: 2 }) };
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, chain = (k, l) => { for (let i = l.length - 1; i > 0; i--) if (k >= l[i - 1][0]) return mix(P[l[i - 1][1]], P[l[i][1]], ease((k - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return P[l[0][1]]; };
const curve = (k, l) => { for (let i = 1; i < l.length; i++) if (k <= l[i][0]) { const [a, x] = l[i - 1], [b, y] = l[i]; return x + (y - x) * ((k - a) / (b - a)); } return l.at(-1)[1]; };
// k 0..1 through a round-off or handspring: how far round she is, the pose, her hips above the floor, and how firmly the hands are down.
export function over(k, back) {
  const angle = back ? curve(k, [[0, 0.08], [0.1, 0.5], [0.38, 2.35], [0.5, 3.15], [0.62, 3.95], [1, 6.0]]) : curve(k, [[0, 0.2], [0.14, 0.75], [0.36, 2.35], [0.5, 3.12], [0.62, 3.95], [1, 6.0]]);
  return { angle, pose: chain(k, back ? [[0, 'sit'], [0.13, 'arch'], [0.42, 'arch'], [0.52, 'stretch'], [0.76, 'snap'], [1, 'arrive']] : [[0, 'lunge'], [0.16, 'lunge'], [0.36, 'split'], [0.54, 'stretch'], [0.76, 'snap'], [1, 'arrive']]), y: curve(k, [[0, 0.72], [0.2, 0.74], [0.4, 0.86], [0.55, 0.92], [0.78, 0.9], [1, 0.76]]), hand: ease((k - 0.3) / 0.08) * (1 - ease((k - 0.54) / 0.07)) };
}
