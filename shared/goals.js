// Coach Dani's list: one thing to try next, always. `ok` gets a banked pass, or a finished routine's score. `how` teaches it in one line.
const flips = (p) => p.skills?.filter((x) => x.k.kind === 'salto' && x.k.flips) ?? [], has = (p, f) => flips(p).some((x) => f(x.k)), hands = (p, from, turn) => p.skills?.some((x) => x.k.kind === 'hands' && x.k.from === from && x.k.turn === turn);
export const GOALS = [
  { id: 'flip', name: 'Your first flip', how: 'Run. Pull back, flick up. Pull back again to tuck, let go to open up.', ok: (p) => flips(p).length > 0 },
  { id: 'round', name: 'Round-off, back handspring', how: 'Run. Pull back, flick right. While your hands are on the floor, flick left. Then pull back to land.', ok: (p) => hands(p, 1, true) && hands(p, -1, false) },
  { id: 'pass', name: 'Round-off, back handspring, back tuck', how: 'Don’t stop: right, left, up. Each flick goes in the middle of the skill before it. Then hold back to tuck.', ok: (p) => hands(p, -1, false) && has(p, (k) => k.from < 0) },
  { id: 'stick', name: 'Stick a flip', how: 'Let go early enough to stretch out, then pull back just before your feet touch.', ok: (p) => flips(p).some((x) => x.grade === 0) && p.skills.at(-1).grade === 0 },
  { id: 'turn', name: 'A double turn', how: 'Standing still: pull back, flick right and hold it. Steer left and right to stay up.', ok: (p) => p.skills?.some((x) => x.k.kind === 'turn' && x.k.rounds >= 2) },
  { id: 'layout', name: 'A back layout', how: 'Stop pushing forward as you flick up, to spin harder. Then stay long: no tuck.', ok: (p) => has(p, (k) => k.shape === 'layout' && k.from < 0) },
  { id: 'full', name: 'A full twist', how: 'In a layout, push your steering hand sideways. Let go when you’ve come all the way round.', ok: (p) => has(p, (k) => k.halves >= 2) },
  { id: 'link', name: 'Link two flips', how: 'Let go to open, then flick up again just before your feet touch.', ok: (p) => p.skills?.some((x) => x.link > 0) },
  { id: 'double', name: 'A double back', how: 'All your speed, a perfect flick, let go of forward, and tuck until you see the floor twice.', ok: (p) => has(p, (k) => k.flips >= 2) },
  { id: 'big', name: 'A pass worth 1.2', how: 'Harder skills, or more flips linked together. Only what you land counts.', ok: (p) => (p.sum ?? 0) >= 1.2 },
  { id: 'routine', name: 'A 12.0 routine', how: 'Three or four different passes, a jump and a turn. Repeats are worth less.', ok: (p) => (p.total ?? 0) >= 12 },
  { id: 'fullin', name: 'A double with a twist', how: 'Everything at once. Twist early, then hold the tuck.', ok: (p) => has(p, (k) => k.flips >= 2 && k.halves >= 2) },
];
export const met = (p, got) => GOALS.filter((g) => !got[g.id] && g.ok(p));
