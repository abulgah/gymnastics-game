# Stick the Landing

A gymnastics game for a girl who does gymnastics. *Working title: she gets to pick the real one.*

![Handspring front tuck, the replay and the judges' card](docs/screens/first-vault.jpg)

## Play it

1. Install [Node](https://nodejs.org) (version 20 or newer).
2. In this folder run `npm install`, then `npm start`.
3. Open http://localhost:8150.

**Floor, on two sticks** (keyboard, two thumbs on a touch screen, or a gamepad):

| | Keyboard | Touch | Gamepad |
|---|---|---|---|
| Run, steer, twist | W, A and D | left thumb | left stick |
| Pull back and flick | ↓ then ↑ ← or → | right thumb | right stick |

- Hold **W** to run. Pull back (**↓**), then flick: **→** round-off, **←** handspring, **↑** into the air.
- In the air hold **↓** to tuck, let go to open, then pull back again just before her feet touch.
- Flick again as she lands and the skills link. Your first real pass: **↓ →, ↓ ←, ↓ ↑**.

**Vault, on one button** (space, tap, or a gamepad button): tap on each footstep, tap on the board, tap on the table, hold to tuck, let go to open, tap before landing.

## What's there now

- **Floor:** free practice with a coach's list of 12 goals, and a 60-second routine with difficulty and execution scores.
- **Vault:** three skills and a first season of four meets with a rival called Tess.
- **Real flight:** once she leaves the ground, only her shape changes how fast she turns.
- **Slow-motion replays.**

Not there yet: music, beam, bars, choosing her look, bigger arenas. **Nobody has played it on a real phone, tablet or laptop yet**, and nobody has listened to the sound.

The plan, and what we learned from other sports games: [docs/PLAN.md](docs/PLAN.md). What's done and what's next: [docs/TRACKER.md](docs/TRACKER.md). Credits: [CREDITS.md](CREDITS.md).

## For developers

- `shared/`: the rules, the same in Node and the browser. `flight.js` (physics), `floor.js` (two sticks to tumbling, names, values), `goals.js`, `vault.js`, `season.js`, `tumbler.js` and `robot.js` (players made of numbers, for tests and tuning).
- `client/`: three.js. `gymnast.js` (poses and materials), `gym.js` (the place), `moves.js` (run and handsprings), `sticks.js` (input), `floorplay.js` (floor), `main.js` (vault, season, menus).
- `npm test` before every commit. Add `?test` to the address for `window.__game`.
- `tools/gymnast.py` rebuilds her in Blender; `tools/fetch.py` fetches the textures; `tools/stride.py` measures the run.
- Rules we keep: see "Rules we keep" in the plan. No real child's photo, name or likeness in this repository, ever.
