import { studio } from './studio.js';
import { profile, outfit } from '../shared/style.js';
// The career on screen: the tour, a venue's goals, the show's result, training, leotards and medals. The rules are in shared/career.js.
import { earned, fresh, LOOKS, open, podium, points, stars, STATS, TOP, train, VENUES } from '/shared/career.js'; import * as sound from './sound.js';
const $ = (id) => document.getElementById(id), el = (t, c, ...x) => { const e = document.createElement(t); if (c) e.className = c; e.append(...x); return e; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => { sound.wake(); f(); }; return b; }, num = (n) => n.toLocaleString('en-US'), MEDAL = ['', 'Bronze', 'Silver', 'Gold'];
export class Career {
  constructor({ book, save, girl, floor, travel, play }) { Object.assign(this, { book, save, girl, floor, travel, play }); const f = fresh(); book.career = { ...f, ...book.career, stats: { ...f.stats, ...book.career?.stats } }; this.c = book.career; for (const id in book.goals ?? {}) this.c.got[id] ??= true; this.wear(this.c.look); this.at = VENUES[0]; }
  wear(id, practice = false) { const l = id === 'custom' ? null : LOOKS.find((x) => x.id === id) ?? LOOKS[0];
    const p = outfit(profile(this.c.profile), l);
    if (practice && p.training === 'Practice kit') p.main = p.practice;
    this.girl.wear(p); this.c.look = l?.id ?? 'custom'; }
  page(...x) { const p = $('page'); p.replaceChildren(...x); p.hidden = false; p.scrollTop = 0; document.body.dataset.mode = 'menu'; sound.music('menu'); }
  bank() { const n = points(this.c), d = el('div', 'bank', el('b', '', `★ ${stars(this.c)}`)); d.append(btn(n ? `Train · ${n} to spend` : 'Train', () => this.training(), n ? 'hot' : ''), btn('Leotards', () => this.closet())); return d; }
  // The tour: every stop as a big picture.
  tour() {
    this.preview = null; this.wear(this.c.look);
    const cards = VENUES.map((v) => { const ok = open(this.c, v), n = v.goals.filter((g) => this.c.got[g.id]).length, m = this.c.medals[v.id], b = el('button', 'stop' + (ok ? '' : ' shut')); b.style.backgroundImage = `url(assets/venues/${v.id}.jpg)`; b.disabled = !ok; b.append(el('span', 'where', v.where), el('strong', '', v.name), el('span', 'did', !ok ? (stars(this.c) < v.need ? `${v.need} stars to open` : 'Win a medal at State first') : v.kind === 'meet' ? (m ? `${MEDAL[m]} medal` : 'Medals') : `${n} of ${v.goals.length} goals`)); b.onclick = () => { sound.wake(); this.venue(v); }; return b; });
    this.page(el('header', 'top', el('h2', '', 'Career'), this.bank()), el('div', 'stops', ...cards), el('footer', '', btn('My gymnast', () => studio(this), 'hot'), btn('Free practice', () => this.practice()), btn('Vault', () => this.play('vault'))));
  }
  venue(v) {
    this.at = v; const list = el('ul', 'goals', ...v.goals.map((g) => { const li = el('li', this.c.got[g.id] ? 'done' : '', el('b', '', g.name), el('span', '', g.how)); return li; })), best = this.c.best[v.id];
    const body = v.kind === 'meet' ? el('div', 'brief', el('p', 'say', 'Representing Aiken · ' + (this.c.profile?.nickname || 'You')), el('p', 'say', v.say), el('p', '', 'Two routines of sixty seconds. The better one counts. The judges add difficulty to execution, and they want a jump, a turn, a front flip and a back flip.'), el('ul', 'field', ...v.field.map(([n, g]) => el('li', '', el('b', '', n), el('span', '', g))))) : el('div', 'brief', el('p', 'say', v.say), list);
    this.page(el('header', 'top', btn('Back', () => this.tour()), el('h2', '', v.name), best ? el('span', 'best', `Best ${v.kind === 'meet' ? best.toFixed(2) : num(best)}`) : ''), body, el('footer', '', btn(v.kind === 'meet' ? 'Start the meet' : 'Start the show', () => (v.kind === 'meet' ? this.meet(v) : this.show(v)), 'go'), btn('Practice here', () => this.practice(v))));
  }
  async show(v) { await this.leave(v); this.c.shows++; this.floor.start({ kind: 'show', venue: v, career: this.c }); }
  async practice(v = this.at) { await this.leave(v); this.wear(this.c.look, true); this.floor.start({ kind: 'practice', venue: v, career: this.c }); }
  async meet(v) { await this.leave(v); this.round = { v, scores: [] }; this.floor.start({ kind: 'meet', venue: v, career: this.c }); }
  async leave(v) { this.wear(this.c.look); this.at = v; await this.travel(v); $('page').hidden = true; document.body.dataset.mode = 'play'; sound.music(v.track); }
  // Something was banked, or the show ended. Returns the goals it earned.
  check(what) { const g = earned(this.c, this.floor.mode.venue, what); for (const x of g) this.c.got[x.id] = true; if (g.length) this.save(); return g; }
  end(run, score) {
    const { kind, venue: v } = this.floor.mode;
    if (kind === 'show') { const old = this.c.best[v.id] ?? 0, best = run.points > old; if (best) this.c.best[v.id] = run.points; this.save(); const now = this.floor.won, n = points(this.c);
      this.page(el('header', 'top', el('h2', '', v.name), this.bank()), el('div', 'result', el('div', 'big', num(run.points)), el('p', '', best && old ? 'Your best show here.' : old && !best ? `Your best here is ${num(old)}.` : ''), el('ul', 'goals', ...(now.length ? now.map((g) => el('li', 'done new', el('b', '', g.name), el('span', '', '+1 star'))) : [el('li', '', el('b', '', 'No new goals this time'), el('span', '', `Next: ${v.goals.find((g) => !this.c.got[g.id])?.name ?? 'every goal here is done'}`))]))), el('footer', '', btn('Go again', () => this.show(v), 'go'), btn('Goals', () => this.venue(v)), ...(n ? [btn(`Train · ${n} to spend`, () => this.training(), 'hot')] : []), btn('Career', () => this.tour()))); return; }
    const r = this.round; r.scores.push(score.total); this.floor.screen?.(score.total.toFixed(2), `Routine ${r.scores.length}`); const cuts = el('ul', 'field', el('li', '', el('b', '', 'Difficulty'), el('span', '', score.d.toFixed(2))), el('li', '', el('b', '', 'Execution'), el('span', '', score.e.toFixed(2))), ...score.cuts.slice(0, 6).map((c) => el('li', '', el('b', '', c.why), el('span', '', '−' + c.n.toFixed(1)))));
    this.page(el('header', 'top', el('h2', '', `Routine ${r.scores.length} of 2`)), el('div', 'result', el('div', 'big', score.total.toFixed(2)), cuts), el('footer', '', r.scores.length < 2 ? btn('Second routine', async () => { await this.leave(v); this.floor.start({ kind: 'meet', venue: v, career: this.c }); }, 'go') : btn('See the results', () => this.podium(), 'go')));
  }
  podium() {
    const { v, scores } = this.round, mine = Math.max(...scores), p = podium(v, this.c.day++, mine), old = this.c.medals[v.id] ?? 0; this.c.medals[v.id] = Math.max(old, p.medal); this.c.best[v.id] = Math.max(this.c.best[v.id] ?? 0, mine); this.save(); if (p.medal) sound.hit('cheer', 1); const up = this.c.medals[v.id] - old, next = VENUES[VENUES.indexOf(v) + 1];
    this.page(el('header', 'top', el('h2', '', p.medal ? `${MEDAL[p.medal]} medal` : `${p.place}th place`), this.bank()), el('div', 'result', p.medal ? el('div', `medal m${p.medal}`, String(p.place)) : '', el('ul', 'field', ...p.all.map((x, i) => el('li', x.you ? 'you' : '', el('b', '', `${i + 1}  ${x.you && this.c.profile?.nickname || x.name}`), el('span', '', x.score.toFixed(2))))), el('p', 'say', p.medal ? v.beat : v.lost), up > 0 ? el('p', 'plus', `+${up} star${up > 1 ? 's' : ''}`) : ''), el('footer', '', btn('Career', () => this.tour(), 'go'), btn('Try again', () => this.venue(v)), ...(p.medal && next && open(this.c, next) ? [btn(`On to ${next.name}`, () => this.venue(next))] : [])));
  }
  training() {
    const n = points(this.c); this.page(el('header', 'top', btn('Back', () => this.tour()), el('h2', '', 'Training'), el('span', 'best', n === 1 ? '1 star to spend' : `${n} stars to spend`)), el('div', 'stats', ...STATS.map((s) => { const v = this.c.stats[s.id], bar = el('div', 'pips', ...Array.from({ length: TOP }, (_, i) => el('i', i < v ? 'on' : ''))), b = btn('+', () => { if (train(this.c, s.id)) { this.save(); sound.hit('stick', 0.5); this.training(); } }); b.disabled = !n || v >= TOP; b.setAttribute('aria-label', `Train ${s.name}`); return el('div', 'stat', el('b', '', s.name), el('span', '', s.what), bar, b); })), el('p', 'say', 'Stars help her. Timing still decides.'));
  }
  closet() { const n = stars(this.c); this.page(el('header', 'top', btn('Back', () => this.tour()), el('h2', '', 'Leotards')), el('div', 'looks', ...LOOKS.map((l) => { const b = btn('', () => { this.wear(l.id); this.save(); this.closet(); }, 'look'); b.disabled = n < l.stars; b.setAttribute('aria-pressed', this.c.look === l.id); const s = el('i', 'swatch'); s.style.background = `linear-gradient(112deg, ${l.main ?? '#17307a'} 0 44%, ${l.trim ?? '#f2f4fa'} 44% 52%, ${l.main ?? '#17307a'} 52% 68%, ${l.legs ?? '#20222a'} 68%)`; b.append(s, el('b', '', l.name), el('span', '', n < l.stars ? `${l.stars} stars` : this.c.look === l.id ? 'Wearing' : 'Wear it')); return b; }))); }
}
