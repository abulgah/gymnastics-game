# Stick the Landing | Game feel development tracker

24 December 2026 · [Project tracker](TRACKER.md) · [Animation handoff](GYMNASTICS_ANIMATION_HANDOFF.md) · [Plan](PLAN.md)

**Next task for Claude Code** · Retest the floor freeze and the first-time player experience on the current playable branch. Then fix the most disruptive reproducible issue. Use the existing pass as a regression test.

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
