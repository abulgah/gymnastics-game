// The story: from a girl who has never been inside a gym to the World Finals. Twelve chapters; each is a short list of beats, and there is always exactly one beat to do next.
// A beat is one of:  scene (people talking; `to` = walk up to someone first)   lesson (learn a move)   do (land something, on your own)   show (a score to beat)   meet (a place to finish)   go (visit a place in the gym)
// Nobody can get stuck: every try at a show or a meet asks a little less than the last one.
import { aim } from './drill.js'; import { entry } from './book.js'; import { fmt, gain, short } from './strength.js';
const some = (p, f) => !!p?.skills?.some((x) => f(x.k)), feet = (p) => (p.skills.at(-1)?.grade ?? 0) <= 3;
const L = (lesson, title, how) => ({ lesson, at: lesson.split('.')[0], title, how }), S = (...scene) => ({ scene }), N = (...scene) => ({ scene, night: true }), T = (to, title, ...scene) => ({ to, at: to, title, scene }), P = (say, does, then) => ({ say, does, then });
const D = (id, event, title, how, ok) => ({ id, do: event, at: event, title, how, ok }), M = (meet, place, title) => ({ meet, place, at: 'meets', title }), SH = (show, points, title, how) => ({ show, points, at: show === 'gym' ? 'floor' : 'meets', title, how }), G = (go, title, how) => ({ go, at: go, title, how }), W = (drill, title, how) => ({ drill, at: 'train', title, how });
export const CHAPTERS = [
  { id: 'door', name: 'The open door', div: 0, line: 'She can’t even do a round-off.', beats: [
    N(['', 'Aiken, South Carolina. Nine at night. Every light on the street is off except one.'], ['dani', 'We’re closed, honey.'], ['you', 'The door was open. I heard the springs.'], ['dani', 'Ever been in a gym before?'], ['you', 'I do cartwheels. In the yard. The dog’s seen them.'], ['dani', 'Well, if the dog’s seen them. What’s your name?'], ['you', '{name}.'], ['dani', 'Come over here, {name}. Shoes off.']),
    T('dani', 'Walk over to Coach Dani', ['dani', 'Five minutes, then I’m locking up. There’s one move everything else is made of. Know which one?'], ['you', 'The backflip?'], ['dani', 'The round-off. No round-off, no backflip. No anything. Go stand on that floor.']),
    L('floor.roundoff', 'Learn a round-off', 'The blue floor. Coach does it with you.'),
    S(['dani', 'Huh.'], ['you', 'Was that bad?'], ['dani', 'That was awful. It was also a round-off. Took me two weeks.'], ['you', 'So can I do another one?'], ['dani', 'Walk the beam for me first. End to end and back. I want to see something.']),
    L('beam.walk', 'Walk the beam and turn round', 'Ten centimeters wide. Push against the tip to stay up. S turns her round at the end.'),
    S(['dani', 'You looked at the end of it the whole time. Not at your feet.'], ['you', 'Is that wrong?'], ['dani', 'No. Nobody had to tell you, that’s all.'], ['dani', 'Beginners’ class is four o’clock tomorrow. They’re all about seven. You’ll hate it.', [P('“I’ll be here at three.”', { stamina: 0.5 }, '“Door’s open at two.” She’s smiling before she turns round.'), P('“Seven? I’m going to look ridiculous.”', { calm: 0.5 }, '“Completely ridiculous. That’s the good part. See you at four.”')]]) ] },
  { id: 'class', name: 'The beginners’ class', div: 0, line: 'Tallest kid in the room, by a foot.', beats: [
    S(['pip', 'Are you the teacher?'], ['you', 'No. I’m in your class.'], ['pip', 'But you’re OLD.'], ['imani', 'Pip! Be nice. Hi, I’m Imani. This is Lucy. We’re on the team. She’s humming, just let her.'], ['lucy', 'Hm hm hmm. Sorry. Hi.'], ['imani', 'Dani says you walked in off the street and did a round-off. Nobody does that.'], ['you', 'It was awful.'], ['imani', 'Oh, I know. She did an impression.']),
    L('floor.kick', 'Learn a high kick', 'No pulling back: just flick. Dance is half of floor.'),
    L('floor.splitj', 'Learn a split jump', 'On the floor, from standing.'),
    T('pip', 'See what Pip wants', ['pip', 'I can do a somersault in the air. On the trampoline. Can YOU?'], ['you', 'Not yet.'], ['pip', 'You just go up and be a ball.'], ['you', 'That’s it?'], ['pip', 'And then stop being a ball. That’s the important bit.']),
    L('floor.ftuck', 'Learn a front tuck', 'Go up, be a ball, stop being a ball.'),
    T('dani', 'Tell Coach Dani', ['dani', 'I saw. So did half the parents. One of them dropped her coffee.'], ['dani', 'Friday the beginners do ninety seconds each for the moms and dads. You’re last.'], ['you', 'Because I’m the best?'], ['dani', 'Because you’re the tallest, and nobody can see past you.']),
    SH('gym', 1200, 'Friday: your first show', 'Ninety seconds. Join up the moves you know.'),
    S(['pip', 'You did the ball!'], ['dani', '{name}. Got a minute?'], ['dani', 'I don’t put people on the team after two weeks. I’ve never done it. I want you to know that.'], ['you', 'Okay.'], ['dani', 'Practice is Monday, Wednesday, Friday. Team practice. Don’t be late.'], ['lucy', 'Hm hm HMMM!'], ['imani', 'That’s her happy one.']) ] },
  { id: 'borrowed', name: 'A borrowed leotard', div: 0, line: 'Three weeks to the first meet. No leotard.', beats: [
    S(['imani', 'What are you wearing to the Home Meet?'], ['you', 'This? A T-shirt?'], ['imani', 'Oh no. Oh, no no no. Lucy! Emergency!'], ['lucy', 'My old one’s in the locker room. It’s got a hole, but it’s a lucky hole.']),
    G('locker', 'Get ready at the mirror', 'The locker room is at the front of the gym. Hair, face, colors: make her yours.'),
    T('dani', 'Coach is pointing at the corner', ['dani', 'Before beam, conditioning. Everybody. Every day.'], ['you', 'Is that the fun part?'], ['imani', 'It’s the part where you find out who your friends are.'], ['dani', 'Skills are just shapes. You need to be strong enough to hold the shape.']),
    W('pushups', 'Conditioning: push-ups', 'The corner with the rope. Down, chest to the mat, and up.'),
    L('beam.cartwheel', 'Learn a cartwheel on the beam', 'Same as the floor. Just narrower, and higher, and worse.'),
    L('beam.offroundoff', 'Learn a dismount', 'Every beam routine has to end somewhere.'),
    L('vault.handspring', 'Learn to vault', 'Run, punch the board, push off the table. Coach counts you in.'),
    T('imani', 'Imani has a question', ['imani', 'Scared?'], ['you', 'No. Yes. What if I fall off in front of everybody?'], ['imani', 'Then you get back on in front of everybody. I fell off three times at my first one. Know what people remember?'], ['you', 'What?'], ['imani', 'That I bowed.', [P('Laugh', { imani: 1 }, 'You laugh so hard that Coach makes you both do handstands.'), P('“Teach me the bow.”', { calm: 1 }, 'It takes ten minutes. There’s a hand flourish. You feel a lot better.')]]),
    M('home', 99, 'The Home Meet'),
    S(['dani', 'Your first scoresheet. Keep it. You’ll want it one day.'], ['you', 'It isn’t very good.'], ['dani', 'It’s a number. The first one doesn’t have to be good. It has to be first.'], ['', 'That night it goes on the wall over her bed, with a piece of athletic tape.']) ] },
  { id: 'red', name: 'The girl in red', div: 1, line: 'Someone out there has never lost.', beats: [
    S(['lucy', 'Hm. Hmm. Hm.'], ['you', 'Is that the scared one?'], ['imani', 'Palmetto Open’s in a month. Riverbend goes to Palmetto.'], ['you', 'Who’s Riverbend?'], ['lucy', 'Red leotards. They’ve got a girl called Tess Marlowe. She hasn’t lost since she was nine.'], ['imani', 'She does a double. She eats a banana first and then she just does a double.']),
    T('dani', 'Ask Coach about a back tuck', ['you', 'I want to go backwards.'], ['dani', 'Everybody does, until they’re upside down.'], ['dani', 'Handspring first. Round-off, jump back, find the floor with your hands. You’ll hate not being able to see it. That goes away.']),
    W('hollow', 'Conditioning: hollow hold', 'On your back, arms and legs off the floor. Every backflip is this shape.'),
    L('floor.bhs', 'Learn a back handspring', 'Out of the round-off: call it while your hands are down.'),
    L('floor.btuck', 'Learn a back tuck', 'Round-off, then up. Hold the tuck, then let go.'),
    L('beam.turn1', 'Learn a full turn on the beam', 'One foot. All the way round.'),
    L('vault.tuckfront', 'Learn a flip off the vault', 'Hold on as you leave the table. Let go to open.'),
    M('palmetto', 6, 'The Palmetto Open'),
    S(['tess', 'You’re the one from Aiken. The one who started, what, this year?'], ['you', 'In September.'], ['tess', 'That’s annoying.', [P('“Your double was amazing.”', { tess: 1 }, '“I know,” she says. Then, much quieter: “Thanks.”'), P('“I’ll beat you at State.”', { tess: 0.5, calm: 0.5 }, 'She looks you up and down. “Nobody’s ever said that to me. Okay. Try.”')]], ['imani', 'Did you just make friends with Tess Marlowe?'], ['you', 'I honestly couldn’t tell.']) ] },
  { id: 'floor', name: 'Save the floor', div: 1, line: 'Forty-one years old, and held up with tape.', beats: [
    S(['', 'Tuesday. A noise like a cannon, and then no noise at all.'], ['dani', 'Everybody off the floor. Off, please. Slowly.'], ['lucy', 'I only jumped on it.'], ['dani', 'It’s not you, Lucy. That spring’s older than your mother.'], ['dani', 'The rest of them won’t last the winter. And there’s no money for new ones. So.'], ['pip', 'So what happens?'], ['', 'Coach Dani doesn’t answer, and Pip goes and sits very close to her.']),
    T('imani', 'Imani has a plan', ['imani', 'The town show. Under the oaks. Blankets, lemonade, painted horses. We tumble, people pay.'], ['you', 'For ninety seconds of tumbling?'], ['imani', 'For ninety seconds of GOOD tumbling. You’re closing.']),
    L('floor.leap', 'Learn a split leap', 'Something the back row can see.'),
    D('rbt', 'floor', 'Join three: round-off, handspring, back tuck', 'Call each one in the middle of the one before.', (p) => { const n = p.skills.map((x) => x.k); return feet(p) && n.some((k, i) => k.kind === 'salto' && k.from < 0 && i >= 2); }),
    SH('oaks', 4000, 'The show under the oaks', 'Longer passes multiply. New moves pay more than repeats.'),
    S(['imani', 'Four thousand, one hundred and twelve dollars! And a button!'], ['dani', 'I counted it twice. I counted the button twice.'], ['dani', 'You’ve been here five months, {name}. That’s your floor now as much as mine.'], ['pip', 'Can we jump on it?'], ['dani', 'Everybody jump on it.']) ], gift: { kit: 'springs', say: 'New springs are in. Everybody goes a little higher.' } },
  { id: 'three', name: 'Three events', div: 2, line: 'She’s been hiding from the bars.', beats: [
    S(['dani', 'State’s a team score. Floor, beam, and bars.'], ['you', 'I don’t do bars.'], ['dani', 'I’ve noticed. You go and get water every time we roll them out. You’re the best-hydrated girl in the county.']),
    L('bars.jumpsup', 'Learn to get up on the bar', 'It’s only a jump. Start there.'),
    L('bars.backhip', 'Learn a back hip circle', 'All the way round the bar, on your hips.'),
    T('lucy', 'Lucy’s sitting on her own', ['lucy', 'I ripped. Look at my hands.'], ['you', 'Lucy! Does it hurt?'], ['lucy', 'Only when I hum. If I can’t go, they’re a score short. Because of me.', [P('“Then I’ll be good enough for both of us.”', { lucy: 1, power: 0.5 }, 'She holds up a taped hand and you very carefully high-five it.'), P('“Let’s tell Coach. Together.”', { lucy: 1, calm: 0.5 }, 'Coach tapes it properly. “Two days. Then you’re back up there.”')]]),
    W('rope', 'Conditioning: climb the rope', 'Hand over hand. It’s how you get strong enough for a kip.'),
    S(['lucy', 'You did the rope! Nobody does the rope the first time!'], ['you', 'I can’t feel my hands.'], ['dani', 'Good. Now you’re ready for a kip.']),
    L('bars.kip', 'Learn a kip', 'Everybody’s least favorite. Everybody’s first big one.'),
    L('bars.giant', 'Learn a giant', 'All the way round, long as you can be.'),
    L('bars.fly1', 'Learn a flyaway', 'Let go. That’s the whole move: let go.'),
    G('office', 'Build your State routine', 'Coach’s desk. Pick the pieces you trust.'),
    M('state', 5, 'The State Championships'),
    S(['tess', 'You said you’d beat me at State.'], ['you', 'I said I’d try.'], ['tess', 'That’s not what you said.'], ['tess', 'I’m going to come and train at yours on Saturdays. Our gym’s got no windows. Don’t make it weird.'], ['you', 'It’s already weird.']) ] },
  { id: 'lost', name: 'Lost in the air', div: 3, line: 'One day it just isn’t there.', beats: [
    S(['', 'A Thursday. An ordinary back flip, one she’s done two hundred times.'], ['', 'She goes up, and halfway round she doesn’t know which way down is.'], ['dani', '{name}? Hey. Look at me. You okay?'], ['you', 'I got lost. I was in the air and I got LOST.'], ['dani', 'I know. I saw. We’re done with flips today.'], ['you', 'Regionals is in five weeks!'], ['dani', 'And we’re done with flips today.']),
    T('tess', 'Tess wants to tell you something', ['tess', 'It happened to me. Last year.'], ['you', 'You? You’ve never…'], ['tess', 'Four months. I told everybody it was my ankle.'], ['you', 'What did you do?'], ['tess', 'Went back to the beginning. Like, the beginning beginning. It was humiliating. It worked.', [P('“Thank you for telling me.”', { tess: 1.5 }, '“If you tell anyone I’ll say you’re lying.” She sits with you until your ride comes.'), P('“What if it doesn’t come back?”', { tess: 1, calm: 0.5 }, '“Then you’ll be really, really good at round-offs. But it does.”')]]),
    T('pip', 'Go back to the beginners', ['pip', 'You’re in our class AGAIN?'], ['you', 'I’m starting over for a bit.'], ['pip', 'Okay. I’ll help you. First you need a round-off.'], ['you', 'Show me how you do it.'], ['pip', 'No. YOU show ME.']),
    D('again', 'floor', 'Show Pip a round-off', 'Just that. Nothing after it. Land it and stand still.', (p) => feet(p) && p.skills.length === 1 && some(p, (k) => k.name === 'Round-off')),
    D('soft', 'pit', 'One flip into the foam', 'Nothing hurts in here. Any flip at all.', (p) => some(p, (k) => k.flips)),
    L('floor.blayout', 'Learn a back layout', 'Slower than a tuck. You can see the whole room go by.'),
    S(['you', 'I could see it. I could see the floor the whole time!'], ['dani', 'There she is.'], ['pip', 'I taught her that.'], ['dani', 'Yes, you did.']),
    L('floor.bfull', 'Learn a full twist', 'You’re not lost now. You’re steering.'),
    M('regionals', 5, 'The Regional Championships'),
    S(['imani', 'NATIONALS! We’re going to NATIONALS! I’m going to be sick! In a good way!'], ['lucy', 'I already was. Twice.'], ['dani', 'In September she couldn’t do a round-off. I’d just like somebody to write that down.']) ] },
  { id: 'offer', name: 'The offer', div: 4, line: 'A glass building, and her name on a locker.', beats: [
    S(['renn', '{name}. I’m Marian Renn. I run the National Academy.'], ['renn', 'Forty coaches. A pit the size of this building. We’d like you to start on Monday.'], ['you', 'What about Coach Dani?'], ['renn', 'She’s a very good beginners’ coach.'], ['', 'It’s meant kindly. That’s what makes it so awful.']),
    T('dani', 'Talk to Coach Dani', ['you', 'Did you hear?'], ['dani', 'She asked me first. That’s how it’s done.'], ['you', 'What did you say?'], ['dani', 'I said it’s your life, and that she’d be lucky to have you. Both true.'], ['dani', 'I can teach you a double. After that we’d be learning together. You should know that.', [P('“Then let’s learn together.”', { imani: 1, lucy: 1, calm: 1 }, 'She has to go and check something in the storeroom. She’s in there for a while.'), P('“Let me try it for one week.”', { tess: 0.5, spin: 1, stamina: 0.5 }, 'The pit is enormous. Nobody hums. By Friday you’ve learned a lot, and you come home.')]]),
    W('pushups', 'Conditioning: get stronger for the double', 'More than last time. A double is a strong girl’s flip.'),
    L('floor.dtuck', 'Learn a double tuck', 'Go up. Be a ball. Twice.'),
    L('vault.yurtuck', 'Learn a Yurchenko', 'Round-off onto the board. Backwards onto the table. Yes, really.'),
    L('bars.clearhip', 'Learn a clear hip circle', 'Round the bar without touching it.'),
    T('tess', 'Tess has news', ['tess', 'Renn asked me too.'], ['you', 'And?'], ['tess', 'I said I already had somewhere to go on Saturdays.']),
    M('nationals', 4, 'The National Finals'),
    S(['renn', 'I owe your coach an apology. Which gym was it again?'], ['you', 'Aiken. It’s got windows.']) ] },
  { id: 'list', name: 'The list', div: 5, line: 'Six names. Eleven girls.', beats: [
    S(['', 'The Sapphire Cup. When it’s over, somebody will pin a list to a door.'], ['tess', 'There might only be one spot. For both of us.'], ['you', 'I know.'], ['tess', 'I want it to be me.'], ['you', 'I know. I want it to be me too.'], ['tess', 'Okay. Good. Pass the chalk.']),
    L('floor.switch', 'Learn a switch leap', 'One leg goes, changes its mind, and the other one gets there first.'),
    L('bars.toeshoot', 'Learn a toe shoot', 'Feet on the bar, round, and fly up to the high one.'),
    L('bars.tkachev', 'Learn a Tkachev', 'Let go, fly backwards over the bar, and catch it.'),
    T('tess', 'Tess is stuck', ['tess', 'I can’t catch it. I’ve missed nine in a row.'], ['you', 'You’re letting go early.'], ['tess', 'Why would you TELL me that?', [P('“Because I want to beat you at your best.”', { tess: 1.5 }, 'She catches the next one. She looks furious about how happy she is.'), P('“Because we’re a team on Saturdays.”', { tess: 1, imani: 0.5 }, '“It’s Wednesday,” says Tess. She catches the next one.')]]),
    M('selection', 4, 'The Sapphire Cup'),
    S(['', 'A door. A list. Everybody pretending not to run.'], ['tess', 'I can’t look. You look.'], ['you', 'Marlowe.'], ['tess', 'Okay. Okay! And?'], ['you', '…And me.'], ['', 'There’s a noise from Tess Marlowe that nobody in gymnastics has ever heard before.']) ] },
  { id: 'colors', name: 'New colors', div: 6, line: 'Your rival carries your bag now.', beats: [
    S(['dani', 'One suitcase each. Imani, that’s four.'], ['imani', 'I’m her manager.'], ['lucy', 'We made you a tape. It’s forty minutes of me humming.'], ['you', 'Lucy, that’s the best thing I own.']),
    W('rope', 'Conditioning: the rope, with Tess watching', 'Higher than last time. She’s counting out loud.'),
    L('beam.btuck', 'Learn a back tuck on the beam', 'Up, round, and find ten centimeters of wood.'),
    L('bars.jaeger', 'Learn a Jaeger', 'Let go, front flip, catch.'),
    L('vault.yurfull', 'Learn a full-twisting Yurchenko', 'The one the big girls do. You’re one of the big girls.'),
    G('shop', 'Pick a leotard for the national team', 'By the front wall. Something you can see from space.'),
    M('continental', 3, 'The Continental Cup'),
    S(['tess', 'They play the song and you just have to STAND there. What do you do with your hands?'], ['you', 'You were crying.'], ['tess', 'I was sweating. From my eyes. It’s a condition.'], ['dani', 'One more, girls. The big one.']) ] },
  { id: 'crown', name: 'The Crown', div: 7, line: 'Everybody in the world who’s any good at this.', beats: [
    N(['', 'The night before she flies. The gym’s dark. One light on.'], ['dani', 'Door was open.'], ['you', 'I heard the springs.'], ['dani', 'Come on, then. Shoes off.']),
    L('floor.dfull', 'Learn the last big one', 'Two flips and a twist. Fifteen months ago you couldn’t do a round-off.'),
    L('beam.full', 'Learn a full twist on the beam', 'Nobody at Aiken has ever done this.'),
    T('pip', 'Pip has something for you', ['pip', 'It’s a drawing. That’s you. That’s the ball.'], ['you', 'Where are you?'], ['pip', 'I’m the one telling you when to stop being a ball.']),
    M('worlds', 3, 'The World Finals'),
    { scene: [['', 'It’s very quiet, for a place with fourteen thousand people in it.'], ['tess', 'Hey. Aiken. Look up.'], ['', 'Row three. A sign with glitter, a painted horse, and an apostrophe in the wrong place.'], ['dani', 'So. That’s a round-off.']], gold: [['', 'They say her name. Then Aiken. Then South Carolina.'], ['tess', 'World champion. That’s so annoying.'], ['', 'Row three. A sign with glitter, a painted horse, and an apostrophe in the wrong place.'], ['dani', 'So. That’s a round-off.']] } ] },
  { id: 'little', name: 'Somebody little', div: 7, line: 'Nine at night. The door’s open.', beats: [
    N(['', 'Aiken, South Carolina. Nine at night. Every light on the street is off except one.'], ['pip', 'There’s a girl outside. She’s been there ages. She’s just looking.'], ['you', 'We’re closed.'], ['', 'She goes and opens the door anyway.'], ['you', 'Hey. Ever been in a gym before?'], ['pip', 'She says she does cartwheels. For her cat.'], ['you', 'Well, if the cat’s seen them. Shoes off. Watch this first.']),
    D('teach', 'floor', 'Show her a round-off', 'The first one. The one everything else is made of.', (p) => feet(p) && some(p, (k) => k.name === 'Round-off')),
    S(['pip', 'She says can she do another one.'], ['dani', 'Class is four o’clock tomorrow. You’ll need a teacher for it.'], ['you', 'Who?'], ['dani', 'I’ve got somebody in mind. She was awful when she got here.'], ['', 'Zero to hero. And back to the start, which turns out to be the best part.']) ] } ];
export const REWARD = 3, begin = (c, name = '') => (c.story = { ch: 0, beat: 0, name: clean(name), tries: {}, picks: {}, stars: 0, live: true });
export const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Rookie';
export const chapter = (c) => CHAPTERS[c.story?.ch ?? 0], finished = (c) => (c.story?.ch ?? 0) >= CHAPTERS.length;
// The beat she's on. Lessons she's already done are behind her. Looking never changes anything: `catchUp` is what moves the bookmark.
export function beat(c) { const s = c.story; if (!s) return null; for (let ch = s.ch, n = s.beat; ch < CHAPTERS.length; ) { const b = CHAPTERS[ch].beats[n]; if (!b) { ch++; n = 0; continue; } if (b.lesson && c.lessons?.[b.lesson]) { n++; continue; } return b; } return null; }
export function catchUp(c) { const s = c.story; let end = null; for (let b; s && (b = CHAPTERS[s.ch]?.beats[s.beat]) && b.lesson && c.lessons?.[b.lesson]; ) end = step(c) ?? end; if (end) s.ended = end.id; }
// The town chips in: every chapter puts something in the gym fund, more as word gets round.
export const chapterPay = (ch) => 100 * (1 + ch.div);
function step(c) { const s = c.story, was = CHAPTERS[s.ch]; s.beat++; if (s.beat < was.beats.length) return null; s.ch++; s.beat = 0; s.stars += REWARD; gain(c, 0); c.fund += chapterPay(was); if (was.gift?.kit) { c.kit ??= {}; if (!c.kit[was.gift.kit]) { c.kit[was.gift.kit] = true; (c.given ??= {})[was.gift.kit] = true; } } return was; }
// Move on. Returns the chapter that just ended, if one did.
export const onward = (c) => step(c);
const fill = (c, t) => t.replaceAll('{name}', c.story.name);
// Who says what: [{ who, text, picks }]
export const lines = (c, b) => (b.gold && c.medals?.worlds === 3 ? b.gold : b.scene).map(([who, text, picks]) => ({ who, text: fill(c, text), picks }));
export function choose(c, p) { const s = c.story; s.picks[`${s.ch}.${s.beat}`] = p.say; for (const [k, v] of Object.entries(p.does)) { if (k in (c.friends ?? {})) c.friends[k] = Math.min(5, c.friends[k] + v); else if (k === 'power') gain(c, 60 * v); else (c.xp ??= {})[k] = (c.xp[k] ?? 0) + v; } return p.then; }
const key = (c) => `${c.story.ch}.${c.story.beat}`, tried = (c) => c.story.tries[key(c)] ?? 0;
// What this try asks for: a bit less each time.
export const need = (c, b = beat(c)) => (b?.show ? Math.round((b.points * Math.max(0.25, 1 - tried(c) * 0.2)) / 50) * 50 : b?.meet ? b.place + 2 * tried(c) : 0);
const nth = (n) => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
// The one thing to do now, in words, and where in the gym it is.
export function objective(c) { const b = beat(c); if (!b) return null; const weak = b.lesson && short(c, entry(b.lesson)); if (weak) return { title: `Get strong enough: ${fmt(c.strength ?? 100)} of ${fmt(weak)}`, how: `${entry(b.lesson).name} is next. She needs strength ${fmt(weak)} to get up high enough.`, at: 'train', kind: 'train', b };
  const how = b.show ? `Score ${need(c, b).toLocaleString('en-US')}. ${b.how}` : b.meet ? (need(c, b) > 8 ? 'Front doors. Just finish it: that’s all anybody asks.' : `Front doors. Finish ${nth(need(c, b))} or better.`) : b.how ?? ''; return { title: b.title ?? 'Listen', how, at: b.at ?? null, kind: ['lesson', 'do', 'show', 'meet', 'go', 'drill'].find((k) => b[k]) ?? 'scene', b }; }
// Tell the story what just happened. True if that was the thing it was waiting for (and it has moved on).
export function hear(c, what) {
  catchUp(c); const b = beat(c); if (!b) return false; let ok = false;
  if (b.lesson) ok = what.lesson === b.lesson; else if (b.go) ok = what.go === b.go; else if (b.drill) { if (what.drill !== b.drill) return false; ok = what.n >= (what.aim ?? aim(c, b.drill)) * Math.max(0.2, 1 - tried(c) * 0.25); if (!ok) c.story.tries[key(c)] = tried(c) + 1; } else if (b.do) ok = what.event === b.do && !!what.pass?.skills?.length && b.ok(what.pass);
  else if (b.show && what.show === b.show) { ok = what.points >= need(c, b); if (!ok) c.story.tries[key(c)] = tried(c) + 1; } else if (b.meet && what.meet === b.meet) { ok = what.place <= need(c, b); if (!ok) c.story.tries[key(c)] = tried(c) + 1; else (c.passed ??= {})[b.meet] = true; }
  if (ok) { const end = step(c); c.story.ended = end ? end.id : c.story.ended; } return ok;
}
