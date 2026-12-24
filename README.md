# Stick the Landing

[Gym upgrade, gameplay footage and matched frames](docs/studio/README.md)

**This is the tycoon version** (branch `claude/tycoon-strength`), for comparing with `claude/coach-and-moves`. Strength is points that keep growing: workouts earn them, ankle weights and equipment multiply them, meets and shows pay for the equipment, and how high she flips depends on them. It uses its own port and its own save, so both versions can sit side by side. Rules in `shared/strength.js`, the reasoning in `docs/STRENGTH_PLAN.md`.

A gymnastics game for a girl who does gymnastics. *Working title: she gets to pick the real one.*

![A show under the oaks](docs/screens/oaks.jpg)

![The front page](docs/screens/front.jpg)

![Walking around the gym](docs/screens/gym.jpg)

Pick **Free roam** and wander around the gym. Walk up to a beam, the foam pit, the trophy case or a teammate, and press E (or tap).

## Play it

**Windows**  
Extract the full ZIP (right-click, Extract All) and double-click `START_GAME.bat`. Nothing to install: the first start fetches what it needs, which takes a minute or two and needs the internet once. Keep the black window open while playing; close it to stop. If the browser does not open, visit http://127.0.0.1:8151/ . If Windows shows a blue warning, choose More info, then Run anyway.

**Manual launch**

1. Install [Node](https://nodejs.org) (version 20 or newer).
2. In this folder run `npm install`, then `npm start`.
3. Open http://localhost:8151.

**Start the story**, or pick **Learn** for the basics. Coach does each move with you: first time stops until you press the right key, then it runs slowly, then you're on your own. **Move list** (or **L** while playing) shows the keys for every move, and each one has a Teach me button.

**Floor, on two sticks** (keyboard, two thumbs on a touch screen, or a gamepad):

| | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Run, steer, twist | W, A and D | left thumb | left stick |
| Pull back and flick | ↓ then ↑ ← or → | right thumb | right stick |
| Change what the flicks do | hold Space or E | Space and E buttons | LB or RB |

- **Floor:** hold **W** to run and steer anywhere on the mat. Pull back (**↓**), then flick: **→** round-off, **←** handspring, **↑** into the air. In the air hold **↓** to tuck, let go to open, then pull back again just before her feet touch. Call the next skill in the middle of this one. Flick without pulling back to dance and leap.
- **Beam:** walk with the left stick, and push it against the tip to stay up. The same flicks do turns, leaps, cartwheels and handsprings. At the end, press **S** to turn round.
- **Bars:** hold **↓** through the bottom of the swing and up, let go at the top. Flick **↑** to let go of the bar, hold **↓** to catch. Up on the bar, pull back and flick for circles and handstands.

**Esc** pauses. **Tab** opens the map of the gym. **E** talks to people and starts things.

**Vault, on one button** (space, tap, or a gamepad button): tap on each footstep, tap on the board, tap on the table, hold to tuck, let go to open, tap before landing.

## What's there now

- **Floor, beam, bars and vault**, with real flight and swing: only her shape changes how fast she turns.
- **A story in twelve chapters**, from an open door and a borrowed leotard to the World Finals, with friends, a rival, a coach and choices.
- **Free roam:** the whole gym, 19 dares from the people in it, records to beat and 12 lost scrunchies to find.
- **A career in eight divisions**, Bronze to World, with training days, friends, choices, team medals, a skill tree and a routine builder.
- **Lessons and a move list:** over 200 moves, each with its keys and a coach who can show you. In shows and meets, the harder ones need her to be strong, springy or steady enough.
- **Shows:** 90 seconds of combos for points, letters to collect and a spotlight that doubles your score.
- **Conditioning you play**: push-ups, a hollow hold and the rope. That's how she gets strong enough for the hard moves. Twelve clean repeats make a skill second nature.
- **Judges** who show you every deduction, in slow motion.

Tap Space after a clean landing to finish pretty. M turns the music off. The full set of moves is meant for a keyboard or gamepad. Touch has the basics.

The plan, and what we learned from other sports games: [docs/PLAN.md](docs/PLAN.md). What's done and what's next: [docs/TRACKER.md](docs/TRACKER.md). What it should look like, and how close it is: [docs/GRAPHICS.md](docs/GRAPHICS.md). Credits: [CREDITS.md](CREDITS.md).

## For developers

- `shared/`: the rules, the same in Node and the browser. `flight.js` (physics), `floor.js` (two sticks to tumbling, names, values), `career.js` (venues, goals, stars, training, medals), `skills.js` (the skill tree), `drill.js` (conditioning), `judge.js`, `balance.js`, `beam.js`, `bars.js`, `gymbot.js` (players made of numbers for beam and bars), `goals.js`, `acts.js` and `mounts.js` (dance, jumps, ways on), `book.js` (every move, its keys and what it needs), `coach.js` (how to do each one, for lessons), `story.js` (chapters), `roam.js` (dares, records, lost things), `vault.js`, `season.js`, `tumbler.js` and `robot.js` (players made of numbers, for tests and tuning).
- `client/`: three.js. `gymnast.js` (poses and materials), `gym.js` (home gym), `venues.js` (oaks and arenas), `careerui.js` (career screens), `fx.js` (chalk and sparks), `moves.js` (run and handsprings), `sticks.js` (input), `floorplay.js` (floor), `apparatus.js` (beam and bars), `acts.js` (hand-made animation), `teach.js` (lessons), `storyui.js` (chapters, map), `hub.js` (walking the gym), `form.js` (pointed toes, straight legs, full splits), `ragdoll.js` (falls), `main.js` (vault, places, start).
- `npm test` before every commit. Add `?test` to the address for `window.__game`.
- `tools/skin.py` prepares her skin and hair pictures, `tools/gymnast.py` rebuilds her in Blender; `tools/fetch.py` fetches the textures; `tools/stride.py` measures the run.
- Rules we keep: see "Rules we keep" in the plan. No real child's photo, name or likeness in this repository, ever.
