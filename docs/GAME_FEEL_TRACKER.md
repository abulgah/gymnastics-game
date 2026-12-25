# Stick the Landing | Game feel development tracker

24 December 2026 · [Project tracker](TRACKER.md) · [Animation handoff](GYMNASTICS_ANIMATION_HANDOFF.md) · [Plan](PLAN.md)

**Next task for Claude Code** · Retest the floor freeze and the first-time player experience on the current playable branch. Then fix the most disruptive reproducible issue. Use the existing pass as a regression test.

**Animation work in progress** · [SAM 3D Body pilot](#sam-3d-body-pilot) covers the offline workflow and comparison against the existing pass.

## What is already built

Checked 24 December against [visuals/aaa-lighting at d4cef22](https://github.com/abulgah/gymnastics-game/tree/d4cef226c10e6e4f7703967a2afc7ddac84292f6) and [claude/tycoon-strength at f9d7ca7](https://github.com/abulgah/gymnastics-game/tree/f9d7ca7509ab23064ce46e2e6ca4781b3fe039ab). These branches differ. Check the active checkout and local changes before editing. If a feature appears missing, compare branches before rebuilding it. Use the older animation handoff for reference and measurement. Its original gap list predates the work below.

- [x] Dedicated round-off, measured back handspring and planted contacts in [moves.js](https://github.com/abulgah/gymnastics-game/blob/d4cef226c10e6e4f7703967a2afc7ddac84292f6/client/moves.js) and [floorplay.js](https://github.com/abulgah/gymnastics-game/blob/d4cef226c10e6e4f7703967a2afc7ddac84292f6/client/floorplay.js) on the lighting branch.
- [x] The [branch tracker](https://github.com/abulgah/gymnastics-game/blob/d4cef226c10e6e4f7703967a2afc7ddac84292f6/docs/TRACKER.md) records movement smoothing, foot placement, form corrections, finishes, coach demonstrations, lessons, a move list, twelve vaults, teammate animations, hall acoustics and automatic graphics adjustment.
- [x] The [tycoon tracker](https://github.com/abulgah/gymnastics-game/blob/f9d7ca7509ab23064ce46e2e6ca4781b3fe039ab/docs/TRACKER.md) reports fixes after a second owner playtest. Verify them on the active branch. Preserve the strength economy and separate save.

Checked above means present in code or documented by the branch. Human acceptance remains open.

## First playtest and regression checklist

- [ ] **A. Retest owner feedback.** Repeat floor passes and retries, compare layout with pike, turn on beam, fail a hold, climb the rope and watch the teammate stretch. Record which issues still reproduce and on which commit.
- [ ] **B. Test learning.** Ask a new player to complete a vault trick and turn on beam using only in-game help. Record attempts, missed cues and whether they can repeat unaided. Recheck slow lessons for layout flyaways, toe-on flyaway and Silivas with the existing human reaction tests.
- [ ] **C. Inspect known motion defects.** Step through beam dismounts and the leg-up turn frame by frame. Capture the last good frame and first bad frame. Check pose, root and contact changes before adjusting blending.
- [ ] **D. Verify the existing pass.** Run → hurdle → round-off → back handspring → back tuck → stick → salute. Repeat with the double back tuck. Compare normal and quarter speed from the side and gameplay views. Record inputs, speed, contact drift and grade for a stick, step and fall. Check backward exit, uninterrupted rebound, opening, sound and recovery against the replay. Fix only demonstrated defects.
- [ ] **E. Prioritize findings.** Address freezes and lost input first, then teaching failures, visible motion breaks and polish. Keep progress moving on independent items while waiting for device or gymnast feedback.

## Priorities and proposed 100-hour budget

Hours are planning estimates. Charge regression work to the relevant rows. Check current code and reuse working systems before implementing anything twice.

| Order | Area | Hours | Main question |
|---|---|---:|---|
| 1 | Animation and transitions | 30 | Does the pass look continuous? |
| 2 | Momentum and equipment | 20 | Can you see where force comes from and where it goes? |
| 3 | Controls and coaching | 15 | Can a player repeat a success and correct a mistake? |
| 4 | Sound | 10 | Can you hear the difference between a stick and a step? |
| 5 | Living gym | 10 | Do teammates have believable activities between interactions? |
| 6 | Camera | 5 | Can you see the next contact while steering? |
| 7 | Physical progression | 5 | Can you recognize improvement without the stats screen? |
| 8 | Performance and playtesting | 5 | Does it respond consistently on real devices? |

## Implementation checklist

### 1. Animation and transitions

- [ ] Inspect `client/floorplay.js` and `client/moves.js`. Verify the dedicated round-off is selected in play and replay. Use cleared motion references and the handoff's offline workflow.
- [ ] Verify the existing anchors hold through support and release on push-off. Track drift frame by frame and compare against baseline. Blend shoulders, spine and hips through entry, inversion, snap-down and rebound.
- [ ] Vary form with entry speed, fatigue and skill. Verify the same move from a slow entry, a full run and a linked pass. Keep flight responsive to player input.

#### SAM 3D Body pilot

**In progress locally, reported by the owner on 24 December.** The GitHub review through [c5377e4](https://github.com/abulgah/gymnastics-game/commit/c5377e4e43858f0f835829289ab3190bfcb13dc1) did not confirm the local implementation or its results. Inspect existing scripts, outputs and uncommitted changes first. Reuse working steps and record their paths below. Count this pilot within the animation allocation.

**First comparison** · Use the [existing connected round-off → back handspring → double back tuck](https://github.com/abulgah/gymnastics-game/commit/959a5968724530196ea988b01f0c8f55bbe4f88c). That commit reports up to 1.1 cm of planted contact slip. Reproduce it on the active rig and record the measurement method before comparing. Preserve the current animation as a fallback.

[Meta's SAM 3D Body](https://github.com/facebookresearch/sam-3d-body) estimates body pose and shape from individual images. Treat each frame as an estimate. Check continuity, contacts and trajectory across the entire sequence before using it in play.

**Offline workflow**

- [ ] **Prepare footage.** Choose a cleared, full-body side view with visible floor and minimal camera motion. Keep source timestamps, frame rate, camera angle and use permissions. Mark hand plants, push-off, snap-down, takeoff, opening and touchdown. Keep private footage and model weights out of Git.
- [ ] **Extract poses.** Run SAM 3D Body offline on the NVIDIA workstation. Track the same athlete throughout. Cache timestamped joints, model version, settings and failed frames so cleanup can resume without rerunning inference.
- [ ] **Correct frame errors.** Normalize axes, scale and floor height. Fit one skeleton with fixed bone lengths. Review left/right swaps, inverted frames, hidden limbs, depth ambiguity and implausible rotations. Use manual keyframes or another angle where the pose is ambiguous.
- [ ] **Smooth motion over time.** Remove isolated jumps and jitter while preserving fast rotation, snap-down and exact contact frames. Check for a lost rotation or a delayed opening after smoothing.
- [ ] **Retarget in Blender.** Map the estimated skeleton to the game rig, align rest poses and respect joint limits. Use inverse kinematics to pin each palm or foot during its own support interval. Release on push-off and check for sliding or penetration.
- [ ] **Preserve gameplay physics.** Separate body pose from world travel. Compare the reference arc and rotation with the simulation. Keep launch, tuck, opening, twist, landing grade and recovery responsive to the player. Avoid applying root movement twice.
- [ ] **Export and integrate.** Bake only the useful motion, reduce redundant keys and export in the existing runtime format. Verify play and replay with no Python, Blender, CUDA or remote inference dependency.

**Acceptance checks**

- [ ] Compare source, current game and candidate side by side at normal speed and quarter speed. Align by takeoff and keep the original time scale so timing errors remain visible. Review the inverted and landing frames with a gymnast when available.
- [ ] Log contact timing error in frames, maximum planted drift in cm per limb, visible jitter, floor penetration and any rotation errors. Measure drift from the first planted position to the furthest point during each contact. Compare baseline and candidate with identical inputs, rig, camera and frame rate.
- [ ] Test slow and fast entries, early and late openings, a stick, a step and a fall. Check replay agreement, scoring, responsiveness, asset size and frame time. Run the existing regression tests and record results.
- [ ] Adopt the candidate only where it improves the observed movement without worsening contact stability or controls. Keep better existing phases. If the result is inconclusive, record the failed phase and next correction.

| Follow-up skill | What to inspect |
|---|---|
| Round-off and back handspring | Sequential hand placement, spinal arch, shoulder push, snap-down and rebound |
| Double back tuck | Tall set, compact shape, two complete rotations and opening timing |
| Uneven bars | Shoulder alignment, grip continuity, release and recatch |
| Balance beam | Supporting foot, hip alignment and balance corrections |
| Leaps | Split angle, hip orientation, pointed toes and landing line |
| Landings | Ankle, knee and hip compression, weight transfer and recovery |

For each trial, log the clip ID, code revision, rig, model settings, baseline and candidate measurements, review location and decision. Link only shareable evidence.

### 2. Momentum and equipment

- [ ] Trace speed, takeoff and rotation in `shared/floor.js` and `shared/flight.js`. Make acceleration, loading, shoulder push, rebound and ankle/knee/hip absorption readable. Preserve player control over tuck and opening.
- [ ] Start with local spring-floor compression and rebound. Compare light and heavy contacts. Keep soles on the visible surface and reproduce the response in replay.
- [ ] Extend to mat compression, springboard travel, bars bending and settling after release, subtle beam flex, displaced foam and chalk transfer. Check grip alignment and performance per apparatus.

### 3. Controls and coaching

- [ ] Inspect `client/sticks.js` and the existing next-skill queue. Log early, on-time and late inputs. Tune the buffer and assistance using player trials. Verify one gesture triggers one skill and retry clears pending input.
- [ ] Show which skill registered. Give one specific correction based on the recorded cause, such as “Over-rotated. Open sooner.” Keep prompts clear of the gymnast. Offer optional vibration on supported controllers.
- [ ] Add a one-action practice retry that preserves the chosen pass and resets the starting position without duplicating rewards or advancing the season.

### 4. Sound

- [ ] Listen to existing cues first. Layer foot, palm, spring and landing sounds by surface and intensity. Check synchronization at normal speed and prevent duplicate triggers during replay.
- [ ] Add exertion, fabric, cable tension, distant practice and room reflections. Let crowd reactions follow the outcome. Test headphones, phone speakers, mute and volume controls.

### 5. Living gym

- [ ] Give teammates a cycle of warming up, waiting, practicing, resting and talking. Vary skills by level. Add spotting, coach challenges and persistent progress over training days.
- [ ] Walk every route and enter each station while teammates are active. Check for blocked equipment, interrupted conversations and frame drops. Reduce distant animation cost first.

### 6. Camera

- [ ] Smooth free roam and anticipate floor travel. Test diagonal runs, corners and direction changes. Keep the landing area visible without changing steering mid-pass.
- [ ] Use stable beam framing, full swing coverage on bars and a readable runway-to-flight transition on vault. Reserve broadcast cuts for intros, replays and completed attempts.

### 7. Physical progression

- [ ] Compare Bronze and Elite with the same outfit, approach and inputs. Show leg power in elevation, shoulder strength in blocking, core control in shape and flexibility in extension.
- [ ] Show balance through recovery, endurance through late-routine form and confidence through preparation. Check existing training bonuses to avoid counting attributes twice. Verify old saves still load.

### 8. Performance and human testing

- [ ] Run `npm test` before implementation commits. Add repeatable tests for queue timing, touchdown grades, retry state and replay consistency. Keep automated results separate from human observations.
- [ ] Measure normal and Fast settings on a laptop and a phone. Record device, browser, median and 95th percentile frame time during the same pass and in a busy gym. Compare before and after.
- [ ] Try keyboard, touch and gamepad. Ask a new player to link the pass, explain a miss and retry without help. Record attempts to first success and confusing moments. Have a gymnast review the motion.
- [ ] If a device or player is unavailable, mark that check **Needs playtest** and continue independent work. Preserve free roam, career, customization and training throughout.

## Progress log

Check off verified items and append a row after each implementation session. Include evidence and the next concrete action. Keep private footage and personal details out of the public repo.

| Date | Task | Status | Evidence | Next action |
|---|---|---|---|---|
| 2026-12-24 | Planning | Branch review complete | d4cef22 and f9d7ca7 | Retest owner feedback (A) |
| 2026-12-24 | SAM 3D Body | Started locally, validation pending | Owner report and connected pass 959a596 | Locate local outputs and compare one pass |
| 2026-12-24 | Stumble after a front handspring (A) | Fixed | ac2d218. 7,500 random-input runs: no freezes; back to a calm stand within 3.5 s on floor, 3.9 s on beam, 3.3 s on bars | Owner playtest |
| 2026-12-24 | Owner feedback retest (A) | Partly done | Stumble recovery checked, see above | Still to retest: layout against pike, beam turn, failed hold, rope climb, teammate stretch |
| 2026-12-24 | Career opening | Done | e718f8e | Owner playtest |
| 2026-12-24 | Easy moves: kick, handstand, cartwheel, needle | Done | 5a8681d | Front handspring, arabesque, walkovers, rolls, pullover |
| 2026-12-24 | SAM 3D Body pilot | Working locally | Front aerial in 4df6322. Planted-foot slip in tested moves went from 7-26 cm to 1.6 cm or less | Use the other captures for jumps, leaps and the back tuck |
| 2026-12-24 | Hands, presenting pose, follow-through and balance | Done | 20c44c1. 4,500 random frames without bad values | Owner playtest |
| 2026-12-24 | Automatic preps and finishes, relaxed hands when running | Done | client/flair.js. Run-up timing and knee lift measured from film; finishes modelled on the same routine and known technique. Drawing only, so rules and controls are unchanged. 121 tests pass; 16,000 random frames without bad values | Owner playtest |
| 2026-12-24 | Body parts dip under the floor for a few frames in some falls | Open | Seen in seeded random play, and in 20c44c1 as well, so not new. Up to 28 cm | Keep hands, head and feet above the mat in falls |
| 2026-12-24 | Moves flow into each other | Done | fb257c1 and the commit that adds this row. Arms, back and head keep their speed between moves; the pop at takeoff and the drop on landing are gone from leaps and jumps; three finishes now step, lunge or sink, with the holding foot slipping 0.2 cm or less | Owner playtest |
| 2026-12-24 | Floor run and hurdle matched to film | Done | Arm swing measured from three filmed run-ups (about 25 degrees behind her to 85 in front, elbows 10-65). The hurdle is lower and reaches forward, adjusted by eye. 121 tests pass; 18,000 random frames without bad values | Compare the landings and the dance between passes |
| 2026-12-24 | Landing finishes against film | Open | On film she rebounds into a small hop before stepping into a lunge. Ours goes straight to the step | Add the rebound |
| 2026-12-24 | Getting back on the beam after a fall | Open | She stands up beside the beam and is on top of it one frame later (a jump of 1.3-1.8 m). Not new | Animate the climb back on |
| 2026-12-24 | Easy moves: front handspring | Done | 99ec24c. Timing and body angles from a published study of the skill ([PMC3590826](https://pmc.ncbi.nlm.nih.gov/articles/PMC3590826/)). Planted hands and feet slip 0 cm | Owner playtest |
| 2026-12-24 | Easy moves: arabesque, front and back walkover | Done | b7a8123. Known technique with the balance worked out, not measured from film. The standing foot stays put through the hand-over to the next move | Owner playtest |
| 2026-12-24 | Easy moves: forward, back and extension rolls; hands under weight | Done | 264b673. Known technique. Palms now lie flat on the mat or beam, and she no longer hovers up to 6 cm above it on her back. 121 tests pass; 10,000 random frames on floor, beam, bars and trampoline without bad values | Owner playtest |
| 2026-12-24 | Career opening | Done, first version | A separate 15-second film (`client/assets/opening.mp4`, made by `tools/opening.py`) with 4 shots: street, gym hall, chalk, from behind. Tested as a new player: sound, captions, title, skip, and the older in-game scene as a fallback. Three more shots (feet, beam, face) can be added later | Owner playtest |
| 2026-12-24 | Getting back on the beam after a fall | Done | She walks back to where she came off, jumps to front support, steps one foot up and turns as she stands. Known technique, not measured. The routine clock waits for her. The 1.3-1.8 m jump is gone | Owner playtest |
| 2026-12-24 | Easy moves: pullover, from a hang and from the floor | Done | Known technique, with the arm angles solved so the bar slides from her chest to the crease of her hips. Before, her hips hung well below the bar as she went over. From the floor one leg now kicks up first | Owner playtest |
| 2026-12-24 | Dance jumps and turns: getting in and out of them | Done | Known technique. Jumps land softly with her arms opening instead of in a deep squat. Turns wind up first, finish in a small lunge and close; a wolf turn rises on the leg she turned on. The jerk after a turn is about a quarter of what it was | Owner playtest |
| 2026-12-24 | Beam: hands and feet on the beam | Done | Measured in play. In two-handed moves one hand used to land up to 37 cm beside the beam. Now every hand and foot that is holding her comes in over it | Owner playtest |
| 2026-12-24 | Skips between moves | Done | Measured in 12,000 frames of random play: 37 skips over 12 cm on beam before, none after. Also fixed: a leap changed in mid-air dropped her 25 cm for one frame, and a move started while she walked snapped back | Owner playtest |
| 2026-12-24 | Bars: catching the bar after a release | Done | Measured in play. Her hands used to be up to 38 cm from the bar when she "caught" it, and she jumped there in one frame. Now they reach it during the last part of every flight | Owner playtest |
| 2026-12-24 | Falls, getting up, and grabbing a pullover from a swing | Done | Measured in play. Her head and hands stop at the mat now, not only her feet; getting up no longer pops her 25 cm; the pullover no longer yanks her | Owner playtest |
| 2026-12-24 | Basic flips: tucks and layouts, front and back | Done | From known technique. In a tuck she holds her shins, palms on and fingers round them, and folds tighter. In a layout her arms lift, come down to her sides, and open for the landing | Owner playtest |
| 2026-12-24 | Split leap and grand jete | Done | From known technique. Both were recordings with bent knees and no takeoff. Now she pushes off one foot, opens to a full split and lands on one foot. The grand jete unfolds its front leg | Owner playtest |
| 2026-12-24 | Tour jete and attitude | Done | From known technique. The tour jete kicks, turns half way round and splits; the attitude rises onto her toes with the back leg high and holds. No dance move uses the old recordings any more | Owner playtest |
| 2026-12-24 | Casts on bars, and every move that starts with one | Done | From known technique. Her shoulders lean out ahead of the bar while her legs are up behind her, and come back over it for the handstand | Owner playtest |
| 2026-12-24 | Running feet | Done | Each step pins the foot that landed until she has passed over it. Typical slide while planted: floor 55 to 2 cm/s, vault runway 576 (measured with the pin off) to 0 | Owner playtest |
| 2026-12-24 | Snap into and out of the tuck | Done | Her hands take about 0.17 s to reach her shins and 0.24 s to let go. Largest arm turn in one frame: 116 to about 21 degrees | Owner playtest |
| 2026-12-24 | Floor camera losing her by the walls | Done | One pass from eight starting directions, chest in view in every frame checked | Try other places and passes |
| 2026-12-24 | Leotards: fabric and crystals | Done | Softer, less shiny knit on every design. Crystals flash and go out as she turns (none lit before, about 50 now). Rows of small crystals on the home sash and the white and gold design | Other designs could use rows too; owner playtest |
| 2026-12-24 | A frozen frame where one move joins the next | Done | Each joint keeps its speed through the join. In one roundoff, handspring, tuck pass: frozen frames 6 to 0, sudden jumps 30 to 15 | Right foot still whips as it leaves the floor into the roundoff; some standing gestures slide her feet |
| 2026-12-24 | Run, walk and hands with the new body (owner: "the run looks really weird", "fix how she regularly holds her hands") | Done | The run is built from her real leg lengths: foot under her at the speed she moves, bent arms, about 4 cm of rise and fall. Used in the gym, floor and vault run-up. Hands hang with a soft curl; palms turn in when she runs. Long straight tumbler's arms only in shows and meets | Owner playtest |
| 2026-12-24 | Slow to answer the movement key (owner) | Done | The hop that starts a run is now once, at the opening of a show or meet; it was every run. In the gym, 2 m/s after 0.22 s, was 0.83 | Owner playtest |
| 2026-12-24 | Jump went straight into a tuck and crashed (owner) | Done | Down still held from loading no longer counts as a tuck for 0.3 s. In practice and shows she finds her feet on a stretched flip, and opens by herself if there is no time for another. Lessons and meets unchanged | Owner playtest; check it isn't too easy |

**24 December 2026, player invisible from the second visit on (owner).** Fixed. The walk-in film shown on later visits hides her while teammates are on screen; skipping it then left her hidden everywhere, with only the foot shadows. `Opening.end()` shows her again, and `step()` in `main.js` shows her whenever no film is playing. Checked with a real key press, a click and by letting it run out, then in free roam, floor, beam and bars.

Also that day: `client/rescue.js` gives her a plain material if a graphics card refuses hers (F9 switches it by hand). `START_GAME.bat` no longer downloads anything: three.js is in `vendor/`. All 226 floor, beam and bar moves run through the demo player with the same result on the old and new bodies.

**25 December 2026, every animation checked on the new body (owner).** `client/limbs.js` (new): a joint told to change speed too suddenly takes the difference up as an offset and lets it go like a spring; used in the gym, on every event and on vault. Her walk is worked out from her own legs (`walkPose` in `client/moves.js`), not from a recording; `pace()` in `shared/stride.js` gives step length and rate for walking and running. Sudden joint jumps over all 226 floor, beam and bar moves (demo player, more than 18 degrees gained in one frame): floor 148 to 15 (none over 20 degrees), beam 179 to 14, bars 22 to 0. Left: beam cartwheel, gainer dismount and the illusion.
 Vault landings now go through `Smooth` as well (`landing` in `client/main.js`): she used to tip about 32 degrees in one frame on touching down.

**25 December 2026, walk and jog, last jerks, arena (owner).** Her hips and shoulders turn and tip against each other when she walks and runs (`hipTurn`, `hipDrop`, `topTurn` in `client/gymnast.js`); taller walk at 1.25 m/s, jog at 3.6 instead of 4.3. The gainer dismount goes on facing forwards. On the beam her hands and feet are brought over it from 60 cm up instead of 16 (`narrow` in `client/apparatus.js`). No floor, beam or bar move now gains more than 20 degrees in a frame. Arena (`client/venues.js`): dark stands, seated crowd, upper tier with lamps, flares, soft background (`depth`). On software drawing it costs about 16% more per frame on Fast and 30% more on High; not measured on a real graphics card.

**25 December 2026, crimson leotard (owner).** Crimson has its own pattern (`cut: 4` in `client/gymnast.js`, `fan` and `dust_`): five rows of crystals fanning up from the waist to the shoulders, dense loose crystals under the collar, plain sleeves, three rows on the back. Its sheen is tinted red so the arena lamps don't turn it pink.

**25 December 2026, played through with real keys (owner).** Stopping: `client/halt.js` puts down the foot that's in the air and brings the other up beside it, in the gym and on the floor (feet slid 62 cm in the gym, now 13); on the floor she now slows right down instead of stopping dead from 1 m/s. Hands: palms turn to the floor over a few frames (`press` in `client/gymnast.js`) and wrists are eased like her head (`client/limbs.js`); 67 floor and beam moves turned a hand by more than 20 degrees in a frame, up to 159, now 5 do, 25 at most. Vault: she eases from standing into the run, and the sprint's foot jerks went from 8 to 0 (2 before a round-off entry). Checks of moves should include her hands from now on.

**25 December 2026, a way off every event, and no more button mashing (owner).** A Leave button (`#leave`, `quit` in `client/main.js`) is always on screen on floor, beam, bars, trampoline, pit and vault, and goes back to the gym; in a show or meet it opens the Time out menu first. Esc opens the same menu, which now says "Leave the beam" and so on. Hammering: with help on she could spring into the next skill from up to 68 degrees off upright. Now more than 0.45 rad off balance (`SPRING` in `shared/floor.js`) she has to save it, and about 0.95 rad (`FLAT`, a little more on beam) is a fall whatever the help. Presses that pile up faster than she can use them (`FUSS`) are ignored until they stop, with a message. All 226 moves give the same result with the demo player. Tests: `test/mash.test.js`.
