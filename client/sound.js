// Recorded sounds. Nothing here is made in code.
let ctx, buffers = {}, files = {}; const list = fetch('assets/audio/manifest.json').then((r) => r.ok ? r.json() : {}).then((j) => (files = j.sounds ?? {})).catch(() => {});
export function wake() { fade(); if (ctx) return ctx.resume(); ctx = new (window.AudioContext ?? window.webkitAudioContext)(); list.then(() => { for (const k in files) for (const f of files[k]) fetch('assets/audio/' + f.file).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => { (buffers[k] ??= []).push(b); if (k === 'room') room(b); }).catch(() => {}); }); }
// The sports hall itself, quietly, all the time.
function room(b) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0.12; s.connect(g).connect(ctx.destination); s.start(); }
export function hit(k, gain = 1, rate = 1, wait = 0) { const l = buffers[k]; if (!ctx || !l?.length) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = gain; s.connect(g).connect(ctx.destination); s.start(ctx.currentTime + wait); }
export function play(e, v) {
  if (e.e === 'foot') hit('step', 0.35 + 0.3 * (v.speed / 7)); else if (e.e === 'board') hit('board', 0.7 + 0.4 * e.q); else if (e.e === 'hands') hit('hands', 0.7);
  else if (e.e === 'land') { hit(e.grade === 0 ? 'stick' : e.grade === 4 ? 'fall' : 'land', 1); if (e.grade === 0) hit('cheer', 0.55, 1, 0.3); else if (e.grade <= 2) hit('clap', 0.4, 1, 0.5); else if (e.grade === 4) hit('aww', 0.25, 1, 0.3); }
}
// Music: one track at a time, faded, under everything else. M turns it off.
const tapes = {}; let want = null, muted = (() => { try { return localStorage.getItem('stl-quiet') === '1'; } catch { return false; } })(); const LOUD = { menu: 0.28, gym: 0.34, oaks: 0.32, arena: 0.34 };
function fade() { let busy = false; for (const k in tapes) { const t = tapes[k], goal = k === want && !muted ? LOUD[k] ?? 0.3 : 0; if (goal && t.paused) t.play().catch(() => {}); t.volume = Math.max(0, Math.min(1, t.volume + Math.sign(goal - t.volume) * Math.min(0.02, Math.abs(goal - t.volume)))); if (!goal && t.volume === 0 && !t.paused) t.pause(); if (t.volume !== goal) busy = true; } if (busy) setTimeout(fade, 40); }
export function music(k) { want = k; if (!tapes[k]) { const t = tapes[k] = new Audio(`assets/music/${k}.mp3`); t.loop = true; t.volume = 0; t.preload = 'auto'; } fade(); }
export function quiet(v = !muted) { muted = v; try { localStorage.setItem('stl-quiet', v ? '1' : '0'); } catch { /* fine */ } fade(); return muted; } export const isQuiet = () => muted;
