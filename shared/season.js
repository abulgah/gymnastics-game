// The first season: four meets at small-town gyms. Two vaults each, averaged. Everyone here is invented.
export const FIELD = [ // skill: her usual score at the first meet. steady: how much it wanders. Tess is the rival: she gets better when you do.
  { name: 'Tess Marlowe', gym: 'Riverbend', skill: 8.55, steady: 0.14, rival: true }, { name: 'Imani Cole', gym: 'Willow Creek', skill: 8.35, steady: 0.2, mate: true }, { name: 'Lucy Tran', gym: 'Willow Creek', skill: 8.1, steady: 0.12, mate: true },
  { name: 'Harper Quinn', gym: 'Northside', skill: 8.4, steady: 0.32 }, { name: 'Ana Reyes', gym: 'Riverbend', skill: 8.2, steady: 0.18 }, { name: 'June Albright', gym: 'Mill Street', skill: 7.9, steady: 0.25 } ];
export const MEETS = [
  { id: 'home', name: 'Home Opener', at: 'Willow Creek', lift: 0, goal: 8.2, coach: 'It’s our own gym. Run it like Tuesday.', win: 'Tess Marlowe came over to say nice vault. She looked like she meant it.' },
  { id: 'fall', name: 'Fall Classic', at: 'Mill Street', lift: 0.2, goal: 8.5, coach: 'New floor, same runway. Trust your steps.', win: 'Tess has started a front tuck. She told you so herself. Twice.' },
  { id: 'river', name: 'Riverbend Invitational', at: 'Riverbend', lift: 0.45, goal: 8.8, coach: 'This is Tess’s gym. They’ll cheer for her. Let them.', win: 'Tess: “Same time at State?” You: “Bring snacks.”' },
  { id: 'state', name: 'State Qualifier', at: 'Capitol Arena', lift: 0.72, goal: 9.05, coach: 'You belong here. Chalk up, breathe, go.', win: 'You’re going to State. Imani is screaming. Coach is pretending not to cry.' } ];
const rng = (seed) => { let a = (seed * 48271 + 11) % 2147483647; return () => { a = (a * 48271) % 2147483647; return a / 2147483647; }; };
// The others' scores for one meet: the same seed gives the same day.
export function field(meet, seed) { const r = rng(seed + 1), m = MEETS[meet]; r(); return FIELD.map((g) => { const n = (r() + r() + r() - 1.5) * 1.3, off = r() < 0.12 ? 0.6 : 0; return { ...g, score: Math.round(Math.min(9.75, Math.max(6.5, g.skill + m.lift * (g.rival ? 1.1 : 1) + n * g.steady - off)) * 1000) / 1000 }; }); }
// Your two vaults and where that puts you. Passing means a top-three finish or the goal score: one bad day with a good vault can still be saved.
export function standings(meet, seed, scores) {
  const mine = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 1000) / 1000, all = [...field(meet, seed), { name: 'You', gym: 'Willow Creek', score: mine, you: true }].sort((a, b) => b.score - a.score || (a.you ? -1 : 1));
  const place = all.findIndex((x) => x.you) + 1, team = Math.round(all.filter((x) => x.mate || x.you).reduce((s, x) => s + x.score, 0) * 1000) / 1000; return { all, place, mine, team, passed: place <= 3 || mine >= MEETS[meet].goal };
}
