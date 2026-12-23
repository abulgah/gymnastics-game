// What a coach says about her body, not about the keys. For every lesson on the career path: two or three cues, each tied to the moment it matters, and the mistake everyone makes.
// Moments: round (hands turning), hands, set (just left the floor), shape, twist, spot (looking for the floor), land; start, mid, end of anything drawn as one movement; up (the start of a jump);
// bottom, top and down of a swing; fly (between bars); board and table on vault; walk and about on beam.
const F = (bad, at) => ({ bad, at });
export const FORM = {
  // Bronze
  'floor.roundoff': F('Hands go down side by side, so she never turns. Reach long, second hand turned in.', { round: 'Long lunge, reach far out, second hand turned in', land: 'Feet snap down together, chest up, arms by her ears' }),
  'floor.ftuck': F('Diving forward. Her hips have to go up before she goes over.', { set: 'Arms up, hips up. Tall before she tucks', shape: 'Chin in, heels to her bottom, hold her shins', land: 'Open early, knees soft, chest up' }),
  'floor.kick': F('Leaning back to get the leg higher. Stand tall and let the leg do it.', { mid: 'Both knees straight, hips square', end: 'Bring the leg down slowly. Don’t drop it' }),
  'floor.splitj': F('Dropping her chest to meet her legs. The legs come up to her.', { up: 'Push the floor away through her toes', mid: 'Both legs open the same amount, chest up' }),
  'floor.turn1': F('Letting her heel drop. She stops as soon as it touches.', { mid: 'High on her toes, one straight line from foot to head', end: 'Finish tall, then lower the heel' }),
  'beam.walk': F('Looking down at her feet. Eyes on the end of the beam.', { walk: 'Eyes on the end of the beam, toes turned out a little', about: 'Up on both toes, squeeze her legs together, then turn' }),
  'beam.bmsupport': F('Bent elbows. She sinks onto the beam instead of holding herself up.', { start: 'Jump, then push down hard with her hands', mid: 'Straight arms, shoulders over her hands' }),
  'beam.kick': F('Her standing knee bends. That’s where the wobble starts.', { mid: 'Standing leg locked, tummy tight', end: 'Close the leg down with control, back in line' }),
  'beam.cartwheel': F('Hips drift off to one side. Everything has to stay above the beam.', { round: 'Hand, hand, foot, foot, all on one line', land: 'Finish tall and tight, eyes on the end of the beam' }),
  'beam.offroundoff': F('Throwing her hands past the end. They go on the beam, close to the end.', { mid: 'Straight arms, push the beam away', land: 'Feet together, bend her knees, chest up' }),
  'vault.handspring': F('Bent arms on the table. She sinks and loses all her height.', { board: 'Arms up, chest in, heels drive up behind her', table: 'Straight arms. Push through the shoulders, not the elbows', land: 'Knees soft, chest up, hold it' }),
  'floor.bhs': F('Jumping straight up. She has to sit back and jump long.', { round: 'Feet snap in under her, arms already going up', hands: 'Jump back long, arms by her ears, look for her hands', land: 'Push off her hands and snap her feet down' }),
  // Silver
  'floor.btuck': F('Throwing her head back. It kills the height. Eyes forward until she tucks.', { set: 'Arms up by her ears, eyes forward', shape: 'Bring her knees up to her chest, not her chest to her knees', land: 'Kick open, see the floor, knees soft' }),
  'floor.leap': F('Bending the front knee and never straightening it.', { start: 'Push off the back foot, front leg brushes straight up', mid: 'Hips square, back leg as high as the front', end: 'Land toe, ball, heel, with a soft knee' }),
  'floor.fhs': F('Shoulders slide past her hands. Then there’s nothing left to push with.', { hands: 'Straight arms, quick push from the shoulders, heels drive over', land: 'Stay stretched, arms up, hips forward' }),
  'floor.arabesque': F('Letting her chest fall as the leg goes up.', { start: 'Chest up first, then the leg lifts behind', mid: 'Both knees straight, shoulders level' }),
  'beam.turn1': F('Swinging her arms to get round. Turn from a tight middle.', { mid: 'High on her toes, tummy tight, hips over her foot', end: 'Look for the end of the beam and stop there' }),
  'beam.leap': F('Looking down in the air. Her chest follows her eyes.', { start: 'Leap up, not along', mid: 'Legs split evenly, eyes on the end of the beam', end: 'Foot straight down on the line, soft knee' }),
  'beam.bhs': F('Hands land wide. On four inches they have to be close together.', { hands: 'Hands close, straight arms, squeeze her legs', land: 'Feet on the line, hips tucked under, arms up' }),
  'beam.offftuck': F('Leaning out over the end before she jumps.', { set: 'Jump up off the end, not out', shape: 'Chin in, heels to her bottom', land: 'Open early. The floor is further down than it feels' }),
  'vault.tuckfront': F('Tucking before she’s off the table. Push first, then tuck.', { table: 'Finish the push with straight arms', shape: 'Chin in, tight and small', land: 'Open tall, then soft knees' }),
  'bars.jumpsup': F('Folding over the bar. Hold it up at arm’s length.', { start: 'Jump and press down on the bar', mid: 'Straight arms, thighs on the bar, legs together' }),
  'bars.backhip': F('Hips slip off the bar, so she drops instead of turning.', { start: 'Shoulders go back first, bar tight to her hips', mid: 'Tight hollow shape. Don’t throw her head', end: 'Shift her wrists and push up to straight arms' }),
  'bars.glidekip': F('Pulling too early. The glide has to finish first.', { start: 'Push the hips back, glide long, toes just off the mat', mid: 'Stretch right out, then toes to the bar', end: 'Slide the bar up her legs, shoulders over the top' }),
  // Gold
  'bars.kip': F('Bending her arms to pull up. It’s all timing and straight arms.', { start: 'Long arms, let the swing finish', mid: 'Toes to the bar. Slide it up her legs like trousers', end: 'Shift her wrists, shoulders over the bar' }),
  'bars.cast': F('Arching her back to get higher. Push down on the bar instead.', { start: 'Shoulders lean over the bar', mid: 'Push down, hollow tummy, legs glued together' }),
  'bars.underswing': F('Letting her hips fall away from the bar.', { start: 'Lean back, bar stays close to her hips', mid: 'Shoot her toes up and out', land: 'Let go stretched, land with knees soft' }),
  'bars.casths': F('Shoulders go back as the feet go up. They stay out over the bar.', { start: 'Shoulders over the bar, big push down', mid: 'Hips up over her hands, tummy pulled in', end: 'Push tall through the shoulders. Ribs in, toes up' }),
  'bars.giant': F('Bending her knees at the bottom. Judges see it every time.', { down: 'Push away from the bar. Long as she can be', bottom: 'Tight arch, then kick into a hollow. That’s the tap', top: 'Shift the wrists and finish in a straight handstand' }),
  'bars.shoot': F('Letting go without turning over far enough, so the high bar’s out of reach.', { bottom: 'Drive her toes up through the bottom', fly: 'Push back off the bar, eyes on the high bar, hands open' }),
  'bars.fly1': F('Letting go early. She flies out flat, with no height.', { bottom: 'Big tap, toes drive up', shape: 'Let go, then knees up to her chest', land: 'See the mat, open, knees soft' }),
  'floor.blayout': F('Arching to get round. It turns from the toes, not the back.', { set: 'Tall jump, arms up, chest in', spot: 'Squeezed tight from hands to toes', land: 'Heels under her, chest up' }),
  'floor.flayout': F('Folding at the hips to get round faster.', { hands: 'Quick push, feet land in front of her', set: 'Jump tall, heels drive up behind', land: 'Stay long, then soften her knees' }),
  'beam.bhs2': F('Rushing the second one before the first is on the line.', { hands: 'Straight arms, hands close, legs tight', land: 'Arms up, hips under, freeze' }),
  'beam.offtuck': F('Turning the handspring into the tuck too soon. Feet down first, then up.', { hands: 'Long and tight, feet snap down near the end', set: 'Arms up, jump tall, eyes forward', land: 'Open and look for the mat, knees soft' }),
  'vault.tsuktuck': F('Hands on together, so she only gets halfway round.', { board: 'Quarter turn on, first hand reaches, second hand follows', table: 'Finish the half turn and push off with straight arms', shape: 'Chest up as she leaves, then knees in', land: 'Open and see the mat, knees soft' }),
  // Platinum
  'floor.bfull': F('Twisting off the floor. Jump first, then twist.', { set: 'Jump tall, both arms up, square hips', twist: 'One arm drops, wrap in tight, body stays straight', land: 'Arms open to stop the twist, knees soft' }),
  'floor.switch': F('The first kick is low, so the split never gets there.', { start: 'Front leg kicks up straight, then swings back', mid: 'The split opens after the switch, hips square', end: 'Soft landing, back leg still high' }),
  'beam.btuck': F('Chest drops as she jumps, so she lands low.', { set: 'Deep knees, arms up fast, jump straight up', shape: 'Knees up to her chest, hold tight', land: 'Feet on the line, chest up, arms out in front' }),
  'beam.switch': F('Hips twist open. Then her foot misses the line.', { start: 'Kick straight, along the line of the beam', mid: 'Legs switch, hips stay square', end: 'Foot straight down, knee soft' }),
  'bars.clearhip': F('Bar touches her hips. In this one it never does.', { start: 'Shoulders drop back fast, arms straight', mid: 'Hollow, bar near her hips but clear of them', end: 'Open the shoulders and push up to handstand' }),
  'bars.toeon': F('Feet slip off early. Keep pressing until she’s nearly over.', { start: 'Toes on the bar, legs straight, tummy pulled in', mid: 'Push the bar with her toes, pull with her hands', end: 'Toes leave together and shoot up to handstand' }),
  'bars.pirouette': F('Turning late. It should be finished in handstand, not on the way down.', { bottom: 'Good tap, so there’s time at the top', top: 'Shift onto one straight arm and turn as she arrives' }),
  'bars.fly4': F('Twisting before she lets go.', { bottom: 'Big tap, toes up', twist: 'Long body first, then wrap in and twist', land: 'Arms open, find the mat, knees soft' }),
  'vault.yurtuck': F('Undercutting the round-off: feet land too far under her on the board.', { board: 'Arms up fast, reach back long for the table', table: 'Shoulders open, quick push, straight arms', shape: 'Chest up, then knees to her chest', land: 'Open, see the mat, knees soft' }),
  // Diamond
  'floor.dtuck': F('Pulling her head back to rush it. Height first, then a tight tuck.', { set: 'Jump tall, arms up, hips rise', shape: 'Hands on her shins, squeeze small for both flips', land: 'Open on the second flip and see the floor' }),
  'floor.popa': F('Starting the turn with her shoulders before she’s left the floor.', { up: 'Jump straight up, then turn', mid: 'Legs up to her hands, hips tucked under, chest tall' }),
  'beam.sideaerial': F('Looking for the beam with her hands. Lift the hips and trust the kick.', { start: 'Long lunge, back leg drives hard', mid: 'Hips high over the beam, legs in a wide split', end: 'First foot close under her, chest up' }),
  'beam.offdtuck': F('A slow handspring. The speed for the double comes from there.', { hands: 'Fast and long, snap the feet down', set: 'Up before round. Arms by her ears', shape: 'Tight tuck, hands on her shins', land: 'Open late in the second flip, knees soft' }),
  'bars.toeshoot': F('Letting go while she’s still under the bar.', { start: 'Toes on, legs straight, deep fold', mid: 'Press through her toes', fly: 'Push back off the low bar and reach for the high one' }),
  'bars.pak': F('Arching so early that she drops short of the low bar.', { bottom: 'Strong tap, toes lead', fly: 'Stretched body, chest open, look back for the low bar' }),
  'bars.tkachev': F('Letting go too late. She has to pass back over the bar.', { bottom: 'Big arch, then kick the toes up', fly: 'Push the bar away, legs open, chest rises, hands reach down' }),
  'bars.flyd': F('Pulling the tuck in before she’s let go.', { bottom: 'Biggest tap of the routine', shape: 'Tiny tuck, hands on her shins', land: 'See the mat, open, knees soft' }),
  'vault.yurlayout': F('Piking at the hips to get round. The push does the work.', { board: 'Reach back long, heels drive over', table: 'Quick push, chest rises', spot: 'Straight from shoulders to toes, legs together', land: 'Chest up, knees soft' }),
  // Elite
  'floor.dfull': F('Twisting too early and losing the height.', { set: 'Jump tall before anything else', shape: 'Tight tuck, elbows in', twist: 'Twist with one shoulder, knees together', land: 'Open and find the floor, chest up' }),
  'floor.dlayout': F('Her hips fold on the second flip. Stay long.', { set: 'Tallest jump she’s got, toes lead', spot: 'Long, tight and hollow, legs glued', land: 'Chest up, knees soft' }),
  'beam.full': F('Turning her shoulders as she jumps. The beam goes sideways.', { set: 'Straight up off both feet, hips square', twist: 'Wrap in tight right above the beam', land: 'Arms open, feet on the line' }),
  'beam.arabian': F('Turning on the beam instead of in the air.', { set: 'Jump up and back, then half turn', shape: 'Now it’s a front tuck. Chin in, squeeze', land: 'She can’t see the beam yet. Chest up, feet on the line' }),
  'bars.shaposh': F('Letting go too low. She needs to be on the way up.', { start: 'Shoulders drop back, bar close to her hips', mid: 'Open hard through the shoulders', fly: 'Drive back and up, hands ready for the high bar' }),
  'bars.stalder': F('Feet brush the bar. Fold deeper.', { start: 'Straddle in, press her legs down past the bar', mid: 'Deep fold, straight arms, bottom away from the bar', end: 'Open hips and shoulders together into handstand' }),
  'bars.jaeger': F('Letting go flat, so the bar’s behind her.', { bottom: 'Heels drive back and up behind her', fly: 'Legs open, chest lifts, see the bar and reach' }),
  'bars.gienger': F('Turning before she’s let go.', { bottom: 'Strong tap, toes up', fly: 'Flip first, half turn after, eyes on the bar' }),
  'vault.yurfull': F('Twisting off the table. Leave it straight, then twist.', { table: 'Quick push, chest up, arms straight', twist: 'One arm drops across, long tight body', land: 'Arms open to stop the twist, knees soft' }),
  'floor.silivas': F('Loose legs. Two flips and two twists need one tight shape.', { set: 'Jump tall. No twist yet', shape: 'Tightest tuck she has, ankles together', twist: 'Elbows in, twist through both flips', land: 'Everything opens at once, chest up' }),
  'vault.yurdouble': F('Arms wide in the twist. It slows her right down.', { table: 'Fastest push of all, straight arms', twist: 'Arms wrapped tight, legs squeezed together', land: 'Open early to stop the twist, knees soft' }),
};
const third = (k) => (k >= 0.8 ? 'end' : k >= 0.45 ? 'mid' : k >= 0.15 ? 'start' : null);
const flying = (b, shape, left) => { const s = b.fold; if (b.t > 0.02 && b.t < 0.2 && Math.max(s.tuck, s.pike) < 0.04) return 'set'; if ((shape === 'tuck' && s.tuck > 0.16 && left > 0.2) || (shape === 'pike' && s.pike > 0.16 && left > 0.2)) return 'shape'; if (b.wrap > 0.8) return 'twist'; return b.vy < 0 && left < 0.26 ? 'spot' : null; };
// Which moment is this? From the rules alone, so tests can check that every cue really comes up.
export function moment(f) {
  switch (f.phase) {
    case 'hands': return f.t / f.last > 0.42 ? (f.k?.turn ? 'round' : 'hands') : null;
    case 'air': return flying(f.body, f.shape, f.floorIn());
    case 'settle': return f.t > 0.12 && (f.done.length || f.pass.length) ? 'land' : null;
    case 'dance': return third(f.t / f.d.s.time); case 'circle': return third(f.t / f.act.s.time);
    case 'mounting': return third(f.t / f.m.s.time); case 'leaving': return third(f.t / (f.m.s.time * f.m.s.air));
    case 'leap': return f.t > 0.38 ? 'mid' : f.t > 0.1 ? 'up' : null; case 'turn': return f.spun > 4.6 ? 'end' : f.t > 0.3 ? 'mid' : null;
    case 'swing': { const a = Math.abs(f.a); return a < 0.3 && Math.abs(f.w) > 2.5 ? 'bottom' : a > 2.85 ? 'top' : a > 1.3 && a < 2.2 && f.a * f.w < 0 ? 'down' : null; }
    case 'flight': return f.t > 0.18 ? 'fly' : null; case 'run': return f.event === 'beam' && f.ran > 0.5 ? 'walk' : null; case 'pivot': return f.t > 0.3 ? 'about' : null; default: return null;
  }
}
// The same for the vault, which has its own rules.
export function vaultMoment(v) {
  if (v.phase === 'toTable') return v.t > 0.13 ? 'board' : null; if (v.phase === 'table') return v.t > 0.05 ? 'table' : null; if (v.phase === 'done') return 'land'; if (v.phase !== 'air') return null;
  const b = v.body; if (v.v.halves && b.twistRate > 5) return 'twist'; if (/tuck|pike/.test(v.v.shape) && b.i < 0.17) return 'shape'; return b.vy < 0 && b.t > 0.4 && !(v.v.halves && !v.used) ? 'spot' : null;
}
// Everything without cues of its own still gets the right general one for the moment.
const ANY = { round: 'Hands turn, legs snap together on top', set: 'Arms up by her ears. She jumps up first, then flips', twist: 'Arms wrapped in tight. That’s what twists her', spot: 'Opened out, and she’s looking at the floor', land: 'Knees bend, chest up, arms still. That’s a stick',
  up: 'Push the floor away through her toes', bottom: 'Long and hollow through the bottom, toes leading', fly: 'Hands open early, eyes on the bar', board: 'Arms up, heels drive over', table: 'Straight arms, quick push from the shoulders', about: 'Up on her toes, squeeze, turn' };
export function general(m, f) {
  if (m === 'hands') return f.k?.from > 0 ? 'Hands down, arms by her ears, legs driving over' : 'Long body, straight arms, push through the shoulders'; if (m === 'shape') return (f.shape ?? f.v?.shape) === 'pike' ? 'Folded at the hips, knees straight' : 'Knees to her chest. Small is fast';
  if (m === 'mid') return { turn: 'Up on her toes, tall, tummy tight', leap: 'The shape opens at the very top, toes pointed', circle: 'Straight arms, tight tummy, toes together', dance: { leap: 'Legs split at the top, chest up', acro: 'Strong arms, straight legs' }[f.d?.s.kind] ?? 'Hold the shape. Straight knee, pointed toes' }[f.phase] ?? null; return ANY[m] ?? null;
}
// The cue for this moment of this move, or nothing.
export const formAt = (id, m, f) => (m ? (FORM[id] ? FORM[id].at[m] ?? null : general(m, f)) : null);
// After a miss: what her body did. The keys that fix it come from Coach's why(). Only says what the rules really saw; otherwise the mistake everyone makes with this one.
export function body(e, f, ev = []) {
  const land = ev.filter((x) => x.e === 'land').at(-1), k = land?.k, common = FORM[e.id]?.bad ?? '', slow = ev.filter((x) => x.e === 'slow').at(-1);
  if (slow && e.k?.kind === 'salto' && (!land || land.way === 'short' || k?.flips < e.k.flips)) return 'She lost her speed on the way in, so there wasn’t enough height left for the flip.';
  if (f.phase === 'fall' && f.cuts?.at(-1)?.why === 'Fell off the beam') return 'Her hips drifted off the line of the beam, and the rest of her followed.';
  if (land && k?.kind === 'salto' && e.k?.kind === 'salto') {
    if (k.halves < e.k.halves) return 'Her arms opened before the twist was finished.'; if (k.halves > e.k.halves) return 'She stayed wrapped up too long, so she kept on twisting.';
    if (k.flips < e.k.flips) return 'She ran out of turn before the flips were done.'; if (land.grade > 2 && land.way === 'short') return e.k.shape === 'layout' ? 'She didn’t turn all the way over, so her weight stayed behind her feet.' : 'She opened up too early, so she came down with her chest low.'; if (land.grade > 2 && land.way === 'over') return e.k.shape === 'layout' ? 'She turned too far and her weight went past her feet.' : 'She stayed folded too long, and her weight went past her feet.';
    if (k.shape !== e.k.shape) return e.k.shape === 'layout' ? 'She bent when she should have stayed long.' : `She never got into a ${e.k.shape}.`;
  }
  return common;
}
