# Stick the Landing

A gymnastics game for a girl who does gymnastics. *Working title: she gets to pick the real one.*

![A show under the oaks](docs/screens/oaks.jpg)

![The career](docs/screens/career.jpg)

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
- **Tumbling doesn't stop.** Call the next skill while she's still in the middle of this one, or she trips. Your first real pass: run, **↓ →** for the round-off, **←** while her hands are down, **↑** while her hands are down again, then hold **↓** to tuck.
- To finish, hold **↓** to land.

**Vault, on one button** (space, tap, or a gamepad button): tap on each footstep, tap on the board, tap on the table, hold to tuck, let go to open, tap before landing.

## What's there now

- **Career:** two show venues with ten goals each, then the State Championships and the National Finals. Goals and medals earn stars. Stars open venues and leotards, and train her speed, power, spin, balance, landing and stamina.
- **Shows:** 90 seconds of combos for points, letters to collect and a spotlight that doubles your score.
- **Meets:** two 60-second routines, judged on difficulty and execution, against six other gymnasts.
- **Free practice** at any venue you've opened.
- **Vault:** three skills and a first season of four meets with a rival called Tess.
- **Real flight:** once she leaves the ground, only her shape changes how fast she turns.
- **Slow-motion replays.**

**Career → My gymnast** opens the 3D studio. Choose a nickname, face, colors and hairstyle. Design a leotard, preview the warm-up kit, choose a floor finish and check medals. Save keeps changes in this browser. Back discards a draft. To return to your design after using an earned outfit, choose Design → Wear my design → Save.

Not there yet: beam, bars, vault on two sticks. M turns the music off. **Nobody has played it on a real phone, tablet or laptop yet**, and nobody has listened to the sound.

The plan, and what we learned from other sports games: [docs/PLAN.md](docs/PLAN.md). What's done and what's next: [docs/TRACKER.md](docs/TRACKER.md). Credits: [CREDITS.md](CREDITS.md).

## For developers

- `shared/`: the rules, the same in Node and the browser. `flight.js` (physics), `floor.js` (two sticks to tumbling, names, values), `career.js` (venues, goals, stars, training, medals), `goals.js`, `vault.js`, `season.js`, `tumbler.js` and `robot.js` (players made of numbers, for tests and tuning).
- `client/`: three.js. `gymnast.js` (poses and materials), `gym.js` (home gym), `venues.js` (oaks and arenas), `careerui.js` (career screens), `fx.js` (chalk and sparks), `moves.js` (run and handsprings), `sticks.js` (input), `floorplay.js` (floor), `main.js` (vault, season, menus).
- `npm test` before every commit. Add `?test` to the address for `window.__game`.
- `tools/gymnast.py` rebuilds her in Blender; `tools/fetch.py` fetches the textures; `tools/stride.py` measures the run.
- Rules we keep: see "Rules we keep" in the plan. No real child's photo, name or likeness in this repository, ever.
