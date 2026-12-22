# Stick the Landing

A gymnastics game for a girl who does gymnastics. *Working title: she gets to pick the real one.*

![Handspring front tuck, the replay and the judges' card](docs/screens/first-vault.jpg)

## Play it

1. Install [Node](https://nodejs.org) (version 20 or newer).
2. In this folder run `npm install`, then `npm start`.
3. Open http://localhost:8150.

**One control:** the space bar, a tap, or a gamepad button.
- **Tap** on each footstep to build speed, and tap as you hit the board.
- **Tap** when your hands touch the table. **Hold** to tuck or pike, **let go** to open.
- **Tap** just before your feet touch, to bend your knees.

## What's there now

- **The vault**, with three skills. Land one cleanly three times to learn the next.
- **Real flight:** once she leaves the table, only her shape changes how fast she turns.
- **A score that explains itself**, and a slow-motion replay.
- **A first season:** four meets, six other gymnasts, a rival called Tess.

Not there yet: floor, beam, bars, choosing her look, bigger arenas. **Nobody has played it on a real phone, tablet or laptop yet**, and nobody has listened to the sound.

The plan, and what we learned from other sports games: [docs/PLAN.md](docs/PLAN.md). Credits: [CREDITS.md](CREDITS.md).

## For developers

- `shared/`: the rules, the same in Node and the browser. `flight.js` (physics), `vault.js` (the event and its judges), `season.js`, `robot.js` (a player made of numbers, for tests and tuning).
- `client/`: three.js. `gymnast.js` (poses and materials), `gym.js` (the place), `main.js` (animation, camera, cards).
- `npm test` before every commit. Add `?test` to the address for `window.__game`.
- `tools/gymnast.py` rebuilds her in Blender; `tools/fetch.py` fetches the textures; `tools/stride.py` measures the run.
- Rules we keep: see "Rules we keep" in the plan. No real child's photo, name or likeness in this repository, ever.
