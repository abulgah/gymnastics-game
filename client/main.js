import { contacts, portraitSet } from './lighting.js';
import { previewFrame } from './studio.js';
// Stick the Landing: the vault. The rules are in /shared; this file turns them into a gymnast, a camera, a score and a replay.
import * as THREE from 'three'; import { DT, SHAPES } from '/shared/flight.js'; import { MAT, RUN, TABLE, toFloor, Vault, VAULTS, FAST } from '/shared/vault.js'; import { robot } from '/shared/robot.js';
import { runPose } from './moves.js'; import { Gymnast, mix, pose, POSES } from './gymnast.js'; import { buildGym } from './gym.js'; import * as sound from './sound.js'; import { MEETS, standings } from '/shared/season.js'; import { FloorPlay } from './floorplay.js'; import { BarsPlay, BeamPlay, TrampPlay } from './apparatus.js'; import { Hub } from './hub.js'; import { HOME } from '/shared/hub.js'; import { bouncer } from '/shared/tramp.js'; import { C } from './floorplay.js'; import { Career } from './careerui.js'; import { arena, oaks } from './venues.js'; import { VENUES } from '/shared/career.js'; import { tumble } from '/shared/tumbler.js'; import { barsBot, beamBot } from '/shared/gymbot.js'; import * as sticks from './sticks.js';
const $ = (id) => document.getElementById(id), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
const saved = (() => { try { return JSON.parse(localStorage.getItem('stl')) ?? {}; } catch { return {}; } })(), book = { clean: {}, best: {}, tries: {}, meets: {}, day: 1, ...saved }, save = () => { try { localStorage.setItem('stl', JSON.stringify(book)); return true; } catch { return false; } };
const order = ['handspring', 'tuckfront', 'pikefront'], NEED = 3, open = (id) => { const i = order.indexOf(id); return i === 0 || (book.clean[order[i - 1]] ?? 0) >= NEED; }, helpFor = (id) => clamp(1 - (book.clean[id] ?? 0) * 0.25);
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.35;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 0.1, 160), size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, book.quality === 'low' ? 1 : book.quality === 'high' ? 2.5 : 1.75)); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
const [girl, gym] = await Promise.all([Gymnast.load(), buildGym(renderer), document.fonts?.load('italic 900 40px Barlow')]); scene.add(girl.root);
const contact=contacts(girl), portrait=portraitSet(gym.env);
scene.add(contact.mesh);
function quality() {
  gym.details.receiveShadow=book.quality!=='low';
  const res=book.quality==='low'?1024:book.quality==='high'?3072:2048;
  if(gym.key.shadow.mapSize.x!==res) {
    gym.key.shadow.mapSize.set(res,res);
    gym.key.shadow.map?.dispose(); gym.key.shadow.map=null;
  }
}
quality(); $('load').hidden = true;
// Travel: each venue is a group of its own, built on the first visit and hidden when she leaves.
const places = { gym: gym }, DRESS = { palmetto: { floor: '#1f7a63', edge: '#f4efdc', glow: '#5fe3b0', seats: '#16322c' }, state: {}, regionals: { floor: '#5a3fa0', edge: '#f2ecff', glow: '#a98bff', seats: '#221a3d' }, nationals: { floor: '#7a2348', edge: '#ffe9c9', glow: '#ff7a4d', seats: '#2a1626' }, selection: { floor: '#0e4f86', edge: '#e6f4ff', glow: '#37c0ff', seats: '#0f2233' }, continental: { floor: '#0f6b74', edge: '#ecfffb', glow: '#59ffd2', seats: '#10282d' }, worlds: { floor: '#1a1d4f', edge: '#ffd98a', glow: '#ffb73d', seats: '#241c12' } }, MAKE = { oaks: () => oaks(renderer), home: () => gym, ...Object.fromEntries(Object.entries(DRESS).map(([id, d]) => { const v = VENUES.find((x) => x.id === id); return [id, () => arena(renderer, { name: v.name, place: v.where, ...d })]; })) }; let here = null;
// Every picture a place asked for has arrived.
let waiting = 0; const M = THREE.DefaultLoadingManager, s0 = M.itemStart, e0 = M.itemEnd; M.itemStart = (u) => { waiting++; s0(u); }; M.itemEnd = (u) => { waiting--; e0(u); }; async function settled() { for (let i = 0; i < 200 && waiting > 0; i++) await new Promise((r) => setTimeout(r, 50)); }
async function travel(id) { if (!places[id]) { $('load').textContent = `On the way to ${VENUES.find((v) => v.id === id).name}…`; $('load').hidden = false; await new Promise((r) => setTimeout(r, 30)); try { places[id] = await MAKE[id](); await settled(); } finally { $('load').hidden = true; } } if (here) scene.remove(here.root); here = places[id]; scene.add(here.root); scene.environment = here.env; scene.environmentIntensity = here.envPower; scene.environmentRotation.y = here.turn; scene.background = here.bg; renderer.toneMappingExposure = here.exposure; }
await travel('gym');

let event = 'floor', floor, id = 'handspring', v, held = false, bank = 0, meet = null, menu = false, lock = false, tape = [], replay = null, over = 0, script = null, off = null, hop = 0;
function start(next = id) { id = next; v = new Vault(id, { help: meet ? 0 : helpFor(id) }); menu = lock = false; tape = []; replay = null; over = 0; off = null; script = null; $('card').hidden = $('replay').hidden = true; skills(); say(); }
function skills() { $('season').textContent = meet ? 'Leave meet' : 'Season'; $('skills').replaceChildren(...order.map((k, i) => { const b = document.createElement('button'), n = Math.min(NEED, book.clean[order[i - 1]] ?? 0); b.textContent = open(k) ? VAULTS[k].name : `${VAULTS[k].name} · land ${NEED - n} more`; b.disabled = !open(k); b.setAttribute('aria-pressed', k === id); b.onclick = () => { start(k); b.blur(); }; return b; })); }
let told = ''; function say(t = '') { if (t !== told) $('say').textContent = told = t; }
// What to tell someone who is still learning this vault. It stops after a few tries.
function hint() {
  const learning = (book.tries[id] ?? 0) < 6, flips = VAULTS[id].turns > 0; if (replay) return ''; if (menu) return ''; if (v.phase === 'ready') return meet ? `${MEETS[meet.i].name} · vault ${meet.scores.length + 1} of 2. Press space or tap when you’re ready` : 'Press space or tap to run';
  if (!learning || meet) return ''; if (v.phase === 'run') return v.x > -5 ? 'Tap as you hit the board' : 'Tap on each footstep to build speed'; if (v.phase === 'toTable') return 'Hands down… push!';
  if (v.phase === 'air') return flips && toFloor(v.body, MAT + 0.8) > 0.42 ? `Hold to ${VAULTS[id].shape}. Let go to open` : 'Tap to bend your knees as you land'; return '';
}
const WORDS = { stick: 'Stuck it!', hop: 'Small hop', step: 'One step', steps: 'Saved it', fall: 'Up you get' };
function finish() {
  const r = v.result; book.tries[id] = (book.tries[id] ?? 0) + 1; const was = helpFor(id); if (r.grade <= 1) book.clean[id] = (book.clean[id] ?? 0) + 1; const best = r.score > (book.best[id] ?? 0) && r.grade < 4; if (best) book.best[id] = r.score; save();
  const next = order[order.indexOf(id) + 1], news = next && (book.clean[id] ?? 0) === NEED && r.grade <= 1 ? `You've learned the ${VAULTS[next].name.toLowerCase()}.` : r.grade <= 1 && was > 0 && helpFor(id) === 0 ? 'No more help on this one. It’s all you now.' : best ? 'Your best yet.' : r.grade === 4 ? (r.way === 'short' ? 'A bit short. Hold on longer.' : 'Over-rotated. Open sooner.') : '';
  const li = row, ul = el('ul', '', ''); ul.append(li('Start value', v.v.worth.toFixed(1)), ...r.cuts.map((c) => li(c.why, '−' + c.n.toFixed(2)))); if (!r.cuts.length) ul.append(li('No deductions', '0'));
  $('card').replaceChildren(el('h2', '', WORDS[r.name]), el('div', 'score', r.score.toFixed(2)), ul, el('p', '', news)); $('card').hidden = false; $('replay').hidden = false; skills();
  if (meet) { meet.scores.push(r.score); if (meet.scores.length === 2) { $('replay').hidden = true; const m = meet; lock = true; setTimeout(() => meet === m && results(), hand ? 0 : 2600); } }
}
const el = (t, c, x) => Object.assign(document.createElement(t), { className: c, textContent: x }), row = (a, b, c = '') => { const e = el('li', c, ''); e.append(el('span', '', a), el('span', '', b)); return e; }, nth = (n) => n + (['th', 'st', 'nd', 'rd'][n] ?? 'th');
const button = (t, f) => { const b = el('button', '', t); b.onclick = () => { f(); b.blur(); }; return b; };
// The season: which meets are open, how they went, and what coach says about the next one.
function season() {
  meet = null; start(); menu = true; const next = MEETS.findIndex((m) => !book.meets[m.id]?.passed), i = next < 0 ? MEETS.length - 1 : next, ul = el('ul', '', '');
  ul.append(...MEETS.map((m, k) => { const b = book.meets[m.id]; return row(m.name, b ? `${nth(b.place)} · ${b.score.toFixed(2)}` : k === i ? 'Next' : 'Locked', k === i ? 'you' : ''); }));
  $('card').replaceChildren(el('h2', '', 'First season'), el('p', '', next < 0 ? 'Season complete. Beat your own scores.' : `Coach Dani: “${MEETS[i].coach}”`), ul, el('p', '', `Two vaults, no help. Finish in the top three or average ${MEETS[i].goal.toFixed(2)}.`), button(`Go to ${MEETS[i].name}`, () => { meet = { i, scores: [] }; start(); }), button('Practice', () => start())); $('card').hidden = false;
}
function results() {
  const m = MEETS[meet.i], s = standings(meet.i, book.day, meet.scores), old = book.meets[m.id]; book.day++; if (!old || s.mine > old.score) book.meets[m.id] = { place: s.place, score: s.mine, passed: s.passed || old?.passed }; else old.passed ||= s.passed; save(); meet = null; menu = true; $('replay').hidden = true;
  const ul = el('ul', '', ''); ul.append(...s.all.map((x, i) => row(`${i + 1}  ${x.name}`, x.score.toFixed(2), x.you ? 'you' : ''))); $('card').replaceChildren(el('h2', '', s.place <= 3 ? `${nth(s.place)} place!` : `${nth(s.place)} place`), ul, el('p', '', s.passed ? m.win : `You need the top three or ${m.goal.toFixed(2)}. Coach Dani: “Good. Now we know what to work on.”`), el('p', '', `Aiken team: ${s.team.toFixed(2)}`), button('Continue', season)); $('card').hidden = false; skills(); if (s.place === 1) sound.hit('cheer', 0.8);
}
// Which event is on: the floor (two sticks) or the vault (one button).
async function go(which) {
  event = which; document.body.dataset.event = which; $('page').hidden = true; for (const k of ['goal', 'combo', 'beat', 'cheer', 'clock', 'keys']) $(k).replaceChildren(); $('balance').hidden = $('hud').hidden = true; document.body.classList.remove('lit'); say('');
  $('season').hidden = $('skills').hidden = which !== 'vault'; if (which === 'vault') { await travel('gym'); document.body.dataset.mode = 'play'; sound.music('gym'); gym.key.position.set(4, 11, 7); gym.key.target.position.set(2, 0, -0.5); gym.key.target.updateMatrixWorld(); start(); }
}
const leave = () => { if (event === 'hub' || !career.inside || !$('page').hidden) { if (!$('page').hidden && career.inside) return walk(); go('floor'); $('card').hidden = $('replay').hidden = $('do').hidden = true; career.inside = false; use('floor'); return career.front(); } const at = event; replay = null; walk(at); }, tour = () => { career.inside = false; go('floor'); $('card').hidden = $('replay').hidden = true; career.front(); }; $('toCareer').onclick = () => { $('toCareer').blur(); sound.wake(); leave(); };
const note = () => { $('music').textContent = sound.isQuiet() ? 'Music off' : 'Music on'; }; $('music').onclick = () => { sound.quiet(); note(); $('music').blur(); }; note(); addEventListener('keydown', (e) => { if (e.target.matches?.('input') && e.code !== 'Escape') return; if (e.code === 'KeyM') { sound.quiet(); note(); } if (e.code === 'Escape') { if(career.preview) career.closet(); else leave(); } });
sticks.anyone.press = () => sound.wake();
// The vault's input: one action. Space, a tap, or a gamepad button.
const down = (e) => { if (e?.target?.closest?.('button')) return; sound.wake(); if (event !== 'vault') return; if (menu || lock) return; if (replay) { start(); return; } if (v.phase === 'done') { if (over > 1.1) start(); return; } held = true; }, up = () => { held = false; };
addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up); addEventListener('keydown', (e) => { if (!e.target.closest?.('#studio') && e.code === 'Space' && !e.repeat) { e.preventDefault(); down(); } }); addEventListener('keyup', (e) => { if (e.code === 'Space') up(); });
let pad = false; function gamepad() { const b = [...(navigator.getGamepads?.() ?? [])].some((g) => g?.buttons.slice(0, 4).some((x) => x.pressed)); if (b !== pad) { pad = b; b ? down() : up(); } }
$('season').onclick = () => { season(); $('season').blur(); };
$('replay').onclick = () => { $('replay').blur(); if (event !== 'vault') return floor.watch(); $('card').hidden = $('replay').hidden = true; replay = { t: tape.at(0)?.t ?? 0, end: tape.at(-1)?.t ?? 0 }; const a = tape.find((f) => f.phase === 'toTable'); if (a) replay.t = a.t - 0.9; };

const lerp = (a, b, k) => a + (b - a) * k;
// Where she is this instant: hips, tilt and joints. `foot`: stand on this height. `hand`: pin the hands here.
function shot(dt) {
  const f = { y: 0.8, z: 0, angle: 0, twist: 0, phase: v.phase, x: v.x };
  if (v.phase === 'ready') return { ...f, pose: mix(POSES.stand, POSES.ready, 0.5 - 0.5 * Math.cos(Math.min(1, v.t / 1.2) * Math.PI)), foot: 0.03, breath: Math.sin(clock * 1.7) };
  if (v.phase === 'run') { const k = clamp((v.speed - 2) / (FAST - 2)), gap = 0.36 - 0.17 * (v.speed / FAST), p = v.step % 2 + v.stepAt / gap, near = ease((v.x + 1.7) / 1.7), run = runPose(p, k); return { ...f, angle: 0.12 + 0.1 * k - near * 0.14, pose: mix(run, POSES.punch, near), foot: 0.03 + 0.05 * Math.max(0, Math.sin((p % 1) * Math.PI * 1.25 - 0.8)) * (1 - near) + near * (0.13 * near + 0.24 * near * (1 - near)) }; }
  const H = [TABLE.x + 0.12, TABLE.y - 0.02];
  if (v.phase === 'toTable') { const k = v.t / 0.3, a = 0.06 + 2.2 * k ** 1.15; return { ...f, x: lerp(0, 0.72, k), y: lerp(0.92, 1.72, Math.sin(k * Math.PI / 2)), angle: a, pose: mix(POSES.punch, POSES.reach, ease(k * 1.6)), hand: k > 0.72 ? [H, ease((k - 0.72) / 0.28)] : null }; }
  if (v.phase === 'table') { const k = clamp(v.t / 0.17); return { ...f, x: 1, y: 2, angle: lerp(2.26, Math.PI, k), pose: mix(POSES.reach, POSES.hands, ease(k * 1.4)), hand: [H, 1] }; }
  const b = v.body;
  if (v.phase === 'air') { off ??= { t: 0, from: last }; const k = ease(b.t / 0.2), sh = VAULTS[id].shape, fold = clamp((SHAPES.straight.i - b.i) / (SHAPES.straight.i - SHAPES[sh].i)), left = toFloor(b, MAT + 0.8), base = mix(POSES.straight, POSES.open, ease(b.t / 0.35)), prep = ease(1 - left / 0.22); let p = mix(base, POSES[sh], fold); if (prep > 0) p = mix(p, pose({ curl: 10, hip: 24, knee: 16, ank: 8, arm: 105, armOut: 24, elb: 6, out: 4 }), prep * (1 - fold)); return { ...f, x: lerp(off.from.x, b.x, k), y: lerp(off.from.y, b.y, k), angle: b.angle, twist: b.twist, pose: mix(last.pose, p, 1 - Math.exp(-dt / 0.03)) }; }
  // Down. How it ends depends on how it landed.
  over += dt; const r = v.result, t = over, lean = r.off, g = r.grade, way = Math.sign(r.off) || 1, soften = ease(t / 0.13), rise = ease((t - 0.32 - g * 0.12) / 0.55); f.x = b.x;
  if (g === 4) { const k = ease(t / 0.5), sit = r.way === 'short', p = sit ? POSES.sit : pose({ curl: 14, hip: 92, knee: 96, arm: 88, elb: 6, head: -30, ank: 40, out: 7 }); return { ...f, x: b.x + (sit ? -0.25 : 0.35) * k, y: lerp(Math.min(b.y, MAT + 0.8), MAT + (sit ? 0.12 : 0.43), k), angle: lerp(lean, sit ? -0.3 : 1.42, k), pose: mix(last.pose, p, 1 - Math.exp(-dt / 0.07)) }; }
  const travel = [0, 0.16, 0.42, 0.85][g], steps = g >= 2 ? ease((t - 0.18) / (0.35 * g)) : ease((t - 0.16) / 0.24), p = mix(mix(last.pose, POSES.absorb, 1 - Math.exp(-dt / 0.045)), POSES.proud, rise); if (g >= 2 && steps > 0 && steps < 1) { const s = Math.sin(steps * Math.PI * (g - 1)), a = s > 0 ? 'L' : 'R'; p['hip' + a] += 30 * Math.abs(s); p['knee' + a] += 26 * Math.abs(s); }
  return { ...f, x: b.x + way * travel * steps, angle: lerp(lean, 0, ease(t / 0.4)) + way * 0.05 * g * Math.sin(clamp(t / 0.7) * Math.PI), pose: p, foot: MAT + (g === 1 ? 0.09 * Math.sin(clamp((t - 0.16) / 0.24) * Math.PI) : 0) };
}
let last = { x: -RUN, y: 0.8, z: 0, angle: 0, twist: 0, pose: POSES.stand };
function draw(f) {
  girl.set(f.pose); girl.place(f.x, f.y, f.z, Math.PI / 2, f.angle, f.twist);
  if (f.foot != null) { f.y += f.foot - girl.sole(); girl.place(f.x, f.y, f.z, Math.PI / 2, f.angle, f.twist); }
  if (f.hand) { const l = girl.at('handL'), r = girl.at('handR'), [[hx, hy], k] = f.hand; f.x += (hx - (l.x + r.x) / 2) * k; f.y += (hy + 0.05 - Math.min(l.y, r.y)) * k; girl.place(f.x, f.y, f.z, Math.PI / 2, f.angle, f.twist); }
}
// The camera behaves like television: ahead of her on the runway, side-on for the flight, round to the front for the landing.
const eye = V(-RUN - 4, 1.9, 4), look = V(-RUN + 2, 1, 0); let fov = 38, shake = 0;
function camera(f, dt, slow = false) {
  let e, l, z, k = 3.2; const x = f.x;
  if (slow) { const u = f.phase === 'air' || f.phase === 'done'; e = u ? V(5.4 + (x - 3) * 0.25, 1.9, 6.4) : V(1.7, 1.75, 5.6); l = V(x + 0.2, clamp(f.y, 0.9, 2.6), 0); z = 27; k = 5; }
  else if (f.phase === 'ready') { e = V(-RUN + 4.6, 1.55, 2.3); l = V(-RUN + 0.5, 0.95, 0); z = 32; }
  else if (f.phase === 'run') { const n = ease((x + 11) / 8); e = V(lerp(x + 5.2, 1.6, n), lerp(1.5, 1.9, n), lerp(3.1, 7.4, n)); l = V(lerp(x + 0.4, -0.2, n), lerp(0.95, 1.35, n), 0); z = 36; k = 4; }
  else if (f.phase === 'done') { e = V(x + 3.9, 1.5, 3.3); l = V(x - 0.1 + 0.42, 0.98, 0); z = 30; k = 2.4; }
  else { e = V(2.6 + x * 0.2, 1.9, 7.4); l = V(x + 0.45, clamp(f.y, 1.2, 2.6), 0); z = 27; k = 6; }
  if (cam.aspect < 1) z *= 1.5; const q = 1 - Math.exp(-dt * k); eye.lerp(e, q); look.lerp(l, 1 - Math.exp(-dt * k * 1.8)); fov += (z - fov) * q; shake *= Math.exp(-dt * 9);
  cam.position.copy(eye); cam.position.y += Math.sin(performance.now() / 19) * shake; cam.lookAt(look); if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
let clock = 0, press = 0; const at = V();
function step(real) {
  here.tick(real, floor.cheering > 0); if (event === 'hub') { if (!$('page').hidden) { hub.crowd(real, false); return idle(real); } hub.step(real); const a = Math.round(hub.w.x / 2) * 2, b = Math.round(hub.w.z / 2) * 2; if (hub.lx !== a || hub.lz !== b) { hub.lx = a; hub.lz = b; aimLight(a, b); } return; } if (here === gym) hub.crowd(real, false); if (event !== 'vault') { if (!$('page').hidden) return idle(real); return floor.step(real); }
  gamepad(); const near = v.phase === 'air' && v.help > 0.2 && toFloor(v.body, MAT + 0.8) < 0.34; const dt = Math.min(real, 0.05) * (near ? 0.55 : 1);
  if (replay) { replay.t += dt * (replay.t > replay.end - 1.4 ? 0.8 : 0.32); let i = tape.findIndex((f) => f.t >= replay.t); if (i < 0) { replay = null; $('card').hidden = $('replay').hidden = false; return; } const f = { ...tape[i], foot: null, hand: null }; draw(f); camera(f, real, true); return; }
  bank += dt; while (bank >= DT) { bank -= DT; v.tick(script ? script.shift() ?? false : held); }
  for (const e of v.events.splice(0)) { sound.play(e, v); if (e.e === 'board') { press = 1; shake = 0.012; } if (e.e === 'land') { shake = 0.02 + 0.01 * e.grade; } }
  press *= Math.exp(-dt * 14); gym.board.position.y = 0.13 - press * 0.05; gym.ply.position.y = 0.1 - press * 0.05;
  const f = shot(dt); draw(f); last = f; clock += dt; if (v.phase !== 'ready') tape.push({ ...f, t: clock }); if (tape.length > 2400) tape.shift(); if (v.phase === 'done' && over >= 0.95 && !v.told) { v.told = true; finish(); }
  camera(f, real); say(hint()); $('speed').style.opacity = v.phase === 'run' ? 1 : 0; $('speed').firstElementChild.style.width = `${clamp((v.speed - 2) / (FAST - 2)) * 100}%`;
}
// Behind the menus: she stands on whichever floor she's at, and the camera drifts.
let drift = 0, scene_ = ''; function idle(dt) { drift += dt; girl.set(mix(POSES.stand, POSES.proud, 0.04 + 0.03 * Math.sin(drift * 1.4))); girl.place(4, 0.9, -10.2, 0.9, 0, 0); girl.place(4, 0.9 + 0.122 - girl.sole(), -10.2, 0.9, 0, 0); const a = 0.72 + 0.22 * Math.sin(drift * 0.1); const side = cam.aspect > 1 ? 1.15 : 0; cam.position.set(4 + Math.sin(a) * 4.6, 1.55, -10.2 + Math.cos(a) * 4.6); cam.lookAt(4 - Math.cos(a) * side, 1.12, -10.2 + Math.sin(a) * side); if (cam.fov !== 34) { cam.fov = 34; cam.updateProjectionMatrix(); } }
const plays = { floor: new FloorPlay({ girl, cam, scene }), beam: new BeamPlay({ girl, cam, scene }), bars: new BarsPlay({ girl, cam, scene }), tramp: new TrampPlay({ girl, cam, scene }), pit: new TrampPlay({ girl, cam, scene }, true) }, MID = [...C]; floor = plays.floor;
// Which of her events is on: the apparatus rolls out, and that event's rules and cameras take over.
function use(k) {
  floor = plays[k]; event = k; document.body.dataset.event = k; const home = here === gym, at = (n) => (home ? HOME[n] : MID); C[0] = at(k)[0]; C[1] = at(k)[1]; for (const n of ['beam', 'bars', 'tramp', 'pit']) { const kit = plays[n].kit; kit.visible = home || n === k; kit.position.x = at(n)[0]; kit.position.z = at(n)[1]; }
  if (plays.floor.gold) plays.floor.gold.visible = k === 'floor'; plays.floor.chalk.visible = false; floor.career = career; floor.screen = here.screen; if (home) aimLight(C[0], C[1]); return floor;
}
// The lamp that throws the shadows follows whoever is on.
function aimLight(x, z) { gym.key.position.set(x + 4, 12, z + 9); gym.key.target.position.set(x, 0, z); gym.key.target.updateMatrixWorld(); }
const career = new Career({ book, save, girl, floor, travel: async (v) => { event = floor === plays.floor ? 'floor' : event; await travel(v.id); use(floor.kind_); floor.screen = here.screen; }, play: go, use, hub: (at) => walk(at), look: (k) => (scene_ = k), options: { quality: (q) => { if (q) { book.quality = q; save(); size(); quality(); } return book.quality ?? 'auto'; } } }); floor.career = career; start(); await career.travel(VENUES[0]);
// Walking around. Every door and every piece of equipment leads somewhere.
const PAGES = { tree: 'tree', train: 'training', locker: 'closet', office: 'builder', case: 'trophies', meets: 'tour', team: 'team', shop: 'shop' }, hub = new Hub({ girl, cam, gym, career, act: (id) => { $('do').hidden = true; $('say').textContent = ''; hub.quiet = 0; if (id === 'vault') return go('vault'); if (PAGES[id]) return career[PAGES[id]](); career.practice(VENUES[0], id); } }); plays.pit.foamAt = (x, z, v) => hub.pit.userData.splash(x, z, v);
async function walk(at) { career.preview=null; career.practiceLook=false; career.wear(); await travel('gym'); use('floor'); event = 'hub'; document.body.dataset.event = document.body.dataset.mode = 'hub'; $('page').hidden = $('card').hidden = $('replay').hidden = $('season').hidden = $('skills').hidden = true; for (const k of ['goal', 'combo', 'beat', 'cheer', 'clock', 'keys', 'cut', 'todo']) $(k).replaceChildren(); $('balance').hidden = $('hud').hidden = $('judges').hidden = true; $('speed').style.opacity = 0; document.body.classList.remove('lit'); hub.enter(at); sound.music('gym'); }
$('do').onclick = () => { $('do').blur(); hub.press(); }; addEventListener('keydown', (e) => { if (event === 'hub' && !e.repeat && $('page').hidden && ['KeyE', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); hub.press(); } });
tour(); let then = performance.now(), hand = false; function display(now,dt) {
  const preview=career.preview;
  const world=preview ? portrait : scene;
  if(girl.root.parent!==world) world.add(girl.root,contact.mesh);
  const view=preview ? previewFrame(preview,girl,cam,drift) : cam;
  girl.animateDetail(now,dt,!!preview || (!$('page').hidden && scene_==='won') || (event==='floor' && floor.f?.phase==='end'));
  contact.update(!!preview || event==='floor' || !$('page').hidden);
  const exposure=renderer.toneMappingExposure;
  if(preview) renderer.toneMappingExposure=1.18;
  renderer.render(world,view);
  renderer.toneMappingExposure=exposure;
}
renderer.setAnimationLoop(now=>{
  if(hand)return;
  const dt=Math.max(0,(now-then)/1000);
  step(dt); then=now; display(now/1000,dt);
});
// For tests and pictures (?test): run the clock by hand and let the robot play.
if (new URLSearchParams(location.search).has('test')) window.__game = { career, travel, to: go, tour, get here() { return here; }, use, get floor() { return floor; }, beam(plan, o) { const r = beamBot(plan, { ...o, timed: floor.timed, help: floor.f.help, level: floor.f.level, stats: floor.mode.stats, nerve: floor.mode.nerve }); floor.script = r.log; return r; }, bounce(plan, o) { const r = bouncer(plan, { ...o, pit: floor.pit, help: floor.f.help, stats: floor.mode.stats }); floor.script = r.log; return r; }, hub, walk, bars(plan, o) { const r = barsBot(plan, { ...o, timed: floor.timed, help: floor.f.help, level: floor.f.level, stats: floor.mode.stats, nerve: floor.mode.nerve }); floor.script = r.log; return r; }, tumble(plan, o) { const f = floor.f, r = tumble(plan, { ...o, help: f.help, timed: floor.timed, show: f.show, stats: floor.mode.stats ?? floor.mode.career?.stats, nerve: floor.mode.nerve, letters: f.letters, level: f.level, known: f.known }); floor.script = r.log; return r; },  get v() { return v; }, get phase() { return v.phase; }, start, season, book, girl, cam, scene, renderer, robot(k, o) { start(k); const r = robot(k, { ...o, help: v.help }); script = r.log; return r.result; }, go(s, fps = 60) { hand = true; for (let i = 0; i < s * fps; i++) step(1 / fps); display(drift+clock,1/fps); }, until(fn, most = 20) { hand = true; for (let i = 0; i < most * 60 && !fn(floor.f); i++) step(1 / 60); renderer.render(scene, cam); }, replay: () => $('replay').onclick(), aim(e, l, z = 30) { cam.position.set(...e); cam.lookAt(...l); cam.fov = z; cam.updateProjectionMatrix(); renderer.render(scene, cam); } };
