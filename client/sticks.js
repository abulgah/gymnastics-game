// Two sticks from whatever is there: a gamepad, two thumbs on glass, or a keyboard (WASD and the arrows) with a mouse as the right stick.
// A tap or flick quicker than one frame still counts: letting go waits until the game has seen it once.
const fresh = new Set(), leaving = new Set(), keys = new Map(), touch = { l: null, r: null }, R = 58; let order = 0, seen = 'keys'; const used = new Set(); export const kind = () => seen; export const anyone = { press: null };
const MAP = { KeyW: 'lu', KeyS: 'ld', KeyA: 'll', KeyD: 'lr', ArrowUp: 'ru', ArrowDown: 'rd', ArrowLeft: 'rl', ArrowRight: 'rr', Space: 'm1', KeyE: 'm2' };
// Space and E (LB and RB) change what the arrows mean. A tap on one of them counts for a moment after letting go, so nobody has to press two keys at exactly the same time.
export const press = (m) => { latch = [m, performance.now() + 1300]; seen = 'touch'; }; let latch = [0, 0]; // the two buttons on a touch screen: tap one, then flick
let modAt = [0, -9e9]; const GRACE = 160;
addEventListener('keydown', (e) => { const k = MAP[e.code]; if (k?.[0] === 'm' && e.target?.closest?.('button,input,#page:not([hidden])')) return; if (!k || e.repeat) { if (k) e.preventDefault(); return; } e.preventDefault(); keys.set(k, ++order); fresh.add(k); leaving.delete(k); seen = 'keys'; anyone.press?.(); }); addEventListener('keyup', (e) => { const k = MAP[e.code]; if (fresh.has(k)) leaving.add(k); else keys.delete(k); });
const clear = () => { keys.clear(); touch.l = touch.r = null; }; addEventListener('blur', clear); document.addEventListener('visibilitychange', () => document.hidden && clear());
addEventListener('pointerdown', (e) => { if (e.target.closest?.('button,#card')) return; const side = e.pointerType === 'mouse' || e.clientX > innerWidth / 2 ? 'r' : 'l'; if (e.pointerType !== 'mouse') seen = 'touch'; touch[side] = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; anyone.press?.(); });
addEventListener('pointermove', (e) => { for (const s of 'lr') { const t = touch[s]; if (t?.id !== e.pointerId) continue; let dx = e.clientX - t.x0, dy = e.clientY - t.y0; const d = Math.hypot(dx, dy); if (d > R) { t.x0 += dx * (1 - R / d); t.y0 += dy * (1 - R / d); dx *= R / d; dy *= R / d; } t.x = dx / R; t.y = -dy / R; t.moved = true; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { for (const s of 'lr') if (touch[s]?.id === e.pointerId) { if (touch[s].moved) touch[s].id = null; else touch[s] = null; } });
// On a keyboard the key pressed last wins, so rolling from one arrow to the next is a flick.
const axis = (s) => { const v = { u: 0, d: 0, l: 0, r: 0 }; for (const k in v) v[k] = keys.get(s + k) ?? 0; const y = v.u || v.d ? (v.u > v.d ? 1 : -1) : 0, x = v.l || v.r ? (v.r > v.l ? 1 : -1) : 0; return s === 'r' && x && y ? (Math.max(v.u, v.d) > Math.max(v.l, v.r) ? [0, y] : [x, 0]) : [x, y]; };
export function read() {
  let [lx, ly] = axis('l'), [rx, ry] = axis('r'), mod = keys.has('m2') && (keys.get('m2') > (keys.get('m1') ?? 0)) ? 2 : keys.has('m1') ? 1 : 0; if (touch.l) [lx, ly] = [touch.l.x, touch.l.y]; if (touch.r) [rx, ry] = [touch.r.x, touch.r.y];
  for (const g of navigator.getGamepads?.() ?? []) { if (!g || g.axes.length < 4) continue; const a = g.axes.map((v) => (Math.abs(v) < 0.18 ? 0 : v)); if (a.slice(0, 4).some(Boolean)) seen = 'pad'; if (a[0] || a[1]) [lx, ly] = [a[0], -a[1]]; if (a[2] || a[3]) [rx, ry] = [a[2], -a[3]]; if (g.buttons[4]?.pressed) mod = 1; else if (g.buttons[5]?.pressed) mod = 2; if (mod && !keys.size) seen = 'pad'; const b = g.buttons.some((x) => x.pressed); if (b && !used.has(g.index)) { used.add(g.index); anyone.press?.(); } if (!b) used.delete(g.index); }
  fresh.clear(); for (const k of leaving) keys.delete(k); leaving.clear(); for (const s of 'lr') if (touch[s]) { if (touch[s].id === null) touch[s] = null; else touch[s].moved = false; }
  const now = performance.now(); if (!mod && now < latch[1]) mod = latch[0]; if (mod) modAt = [mod, now]; else if (now - modAt[1] < GRACE) mod = modAt[0]; return { lx, ly, rx, ry, mod, hold: keys.has('rd') };
}
export const thumbs = () => touch;
// A knock you can feel, on a gamepad that has motors in it.
export function thump(strong, ms = 120) { if (seen !== 'pad') return; for (const g of navigator.getGamepads?.() ?? []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strong), weakMagnitude: Math.min(1, strong * 0.6) })?.catch?.(() => {}); }
