# Tracker

24 December 2026. ✅ built, tested, and looked at on screen · 🔨 partly there · ⬜ to do · 👀 needs a person to play it. The plan behind it: [PLAN.md](PLAN.md). What it should look like and how close it is: [GRAPHICS.md](GRAPHICS.md).

**Played by the owner, twice.** The first time they found it very hard, never got a vault trick, and couldn't turn round on the beam. The lessons, move list, new vaults and easier beam came from that. The second time they found a freeze on floor, a layout that was really a pike, a confusing key on the beam, limbs that kept moving after a failed hold, a rope that ran through her, and a teammate's bad stretch. All are fixed; **nobody has played it since**. Difficulty numbers come from simulated players. Speed on a real laptop or phone hasn't been measured.

## 1 · The events
- ✅ **Floor:** the whole 12 × 12 m mat, any direction, any number of passes. Tumbling, leaps, turns and dance
- ✅ **Beam:** 10 cm wide. A real balance to hold, steered with the left stick, an arc over her head
- ✅ **Bars:** swing built by pulling in at the bottom, releases, catches, handstand turns, dismounts
- ✅ **Vault:** one button, twelve vaults, all open from the start
- ✅ Mistakes have a body: a late call costs a wobble, then a stumble, then a fall. She takes steps to save it, and falls loosely when she can't
- ✅ Two scores: difficulty and execution, live in a meet. Every deduction can be watched where it happened
- ✅ **Over 200 moves**, with dance, circles and mounts animated by hand. Shows and meets check her stats
- ✅ **Lessons:** together, slowly, on your own. The coach can do every move in the book
- ✅ **Move list** with the keys, from the menu or mid-play (L)
- 👀 Do the lessons really teach? Is the beam still too hard?
- ⬜ Handspring step-out, counter-swings · ⬜ a simpler set of moves for phones
- 👀 Does the rhythm feel good in the hands, on keys, thumbs and gamepad?
- ⬜ Vault on two sticks · ⬜ moves that score more on the beat

## 2 · The career
- ✅ Eight divisions: Bronze, Silver, Gold, Platinum, Diamond, Sapphire, Elite, World
- ✅ The days before a meet: training, rest, team nights, energy and nerves
- ✅ Twelve small stories with two answers each; friendships with Imani, Lucy and Tess
- ✅ Team medals, awards, skill tree (40 skills), routine builder, gym upgrades
- ✅ Leotards, hair, skin and floor music to choose
- 👀 Is it too easy or too hard for a person?
- ✅ Event finals at the World Finals: score 12.3 on an event to be one of the eight, then one routine for the title
- ✅ Career always shows one thing to do next: learn this division's moves, earn stars, go to the meet. Moves proved in a lesson tick off Coach's list
- ✅ Lessons call the keys early enough for a real person to press them, and Coach spots her flips until she's on her own. `test/human.test.js` plays them with slow, average and quick reactions
- ⬜ A few elite moves (layout flyaways, a toe-on flyaway, Silivas) are still too tight in the slow step of their lessons

- ✅ **The story:** twelve chapters, scenes with choices, nobody can get stuck
- ✅ Meets show live standings, how far off Tess is, and what she needs on her last event
- ⬜ Vault isn't part of the story's meets yet: it has its own season
- ⬜ Some fast moves still jerk for a frame, mostly beam dismounts and the leg-up turn. (vault has the pointed-toe pass now)

## 3 · A gym to walk around
- ✅ Aiken Gymnastics: spring floor, three beams, bars, trampoline, foam pit, vault runway, locker room, coach's office, trophy case, leotard shop, conditioning corner. Walk up and start
- ✅ The trampoline: bounce, flip, twist. The pit forgives everything, and practice there counts toward new skills
- ✅ Coach Dani and teammates in the room, with something to say
- 👀 Is it easy to find your way, and does the camera behave?
- ✅ A real recorded walk, which breaks into a jog if she keeps going

## 4 · Her
- 🔨 **A new base model.** The owner picked her from two pictures on 24 December. See [GRAPHICS.md](GRAPHICS.md)
- ✅ The face in the game now: lashes and brows made of hairs; eyes that look around and blink; she smiles, grins, worries, concentrates and looks surprised
- ✅ Combed hair in a bun, ponytail or braid. The ponytail and braid swing when she flips
- ✅ Real skin detail for every skin tone, soft light on skin, a full ponytail, and about 2,400 cut crystals that show or hide with the leotard's pattern
- ✅ Make her your own in the Locker: eight face sliders, eye, skin and hair color, freckles, scrunchie. Drag to turn her round. Nothing leaves the device
- ⬜ Her hairline is a hard edge and the bun reads like a cap up close; her face is plain. The new model replaces both
- 👀 Does she look right to a real gymnast? Is the Locker fun?
- ✅ Jointed fingers, and forearms that twist. On the bars she holds the bar in her palm
- ✅ Four leotard patterns with crystals and trim
- ✅ At meets: chalking up, saluting, celebrating, being disappointed
- ✅ Between skills she catches her breath (harder when she's tired), lifts her arms ready, and shakes out her arms if she's kept waiting
- ✅ Shoulders and hips share the bend, so they stay round with her arms overhead or in a tuck
- ✅ Every floor, beam and bars move filmed and looked at, frame by frame. Fixed: a hunched arabesque, tucks that opened upside down, a giant lunge after beam landings, too deep a pike in giants. This was done against how the skills are described, not against footage
- ✅ She finishes pretty: a small one by herself, a big one with Space (LB on a gamepad)
- ✅ Push-ups, a hollow hold and a rope climb, made by hand
- ⬜ Up close, a fingertip or two still pokes through the bar
- ✅ Files are packed as they're sent: the gymnast is a 5 MB download, not 10
- ✅ Every movement runs into the next (`client/smooth.js`): no snapping, feet stay on the floor, ankles only bend the way ankles do
- ✅ She, Coach and teammates breathe, talk, warm up and clap (Mixamo, converted by `tools/mixamo.mjs`)
- ✅ Feet stay where they land. Toes point and knees lock in the air (`client/form.js`), and leaps open to a full split
- 👀 A real gymnast's eye on all of it: [GYMNAST_REVIEW.md](GYMNAST_REVIEW.md)

## 5 · Looks and cameras
- ✅ Front menu, HUD, seven arenas in their own colors
- ✅ Indirect light, contact shadows, reflections on the equipment, spring-floor texture
- 🔨 Crowds move and clap, but are made of simple shapes
- ✅ Light beams, banners and flags that move
- ✅ Meet introductions, automatic replay angles, close-ups after a stick, broadcast score graphics, photo mode
- ✅ Automatic graphics step down by themselves when the game runs slowly
- ⬜ Frame rate measured on a real laptop and phone (there's a Fast setting in Options)
- ✅ Polished floors reflect, carpet has a pile, light wraps round people, crisper picture, a picture for every venue

- ✅ Sound goes through a hall: echo, a low thump under landings, air rushing past, and music that dips while she's flying

## 6 · Later
- ⬜ Rooftops, beach and foam-pit freestyle · ⬜ two players taking turns · ⬜ daily challenge
