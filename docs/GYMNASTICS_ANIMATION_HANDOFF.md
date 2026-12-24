# Stick the Landing | Advanced gymnastics animation handoff

**Claude Code implementation brief · 24 December 2026 · [Reviewed revision f1104e9](https://github.com/abulgah/gymnastics-game/commit/f1104e92f7859f94d92acdbc546a8462bf5f15f8)**

## First playable milestone

Implement **round-off → back handspring → double back tuck** in the existing Three.js game. The game already recognizes this pass. Improve the motion while preserving the player's ability to open early, under-rotate, over-rotate, stick or fall. Deliver a working browser build, comparison footage and measurements. Continue through the apparatus backlog as each change passes tests. This is an implementation plan. No animation assets are bundled with it.

Check the working tree and current project instructions first. Read [PLAN](PLAN.md), [TRACKER](TRACKER.md) and [credits](../CREDITS.md). Preserve in-progress changes, existing saves, outfits, free roam, strength training, skill progression and controls. Keep analysis offline. The shipped game must run without Python, Blender, CUDA or network inference.

## 1. Reproduce the pass before editing

Use Node 20+ and the project lockfile. Run `npm ci` on a clean checkout, `npm test`, then `npm start`. Open [the test entry point](http://localhost:8150/?test) and inspect `window.__game`. Record a fixed full-body side view. Keep camera, input trace, seed, character and playback speed identical for comparisons.

Run this from the project root. It uses the input pattern in [the floor tests](../test/floor.test.js).

```sh
node --input-type=module -e "import {tumble} from './shared/tumbler.js'; const f=tumble([['right','left',{flips:2,shape:'tuck'}]],{limit:14,seed:1}); console.log(f.passes[0].skills.map(s=>s.name),f.l.grade)"
```

Expected at the reviewed revision: Round-off, Back handspring, Double back tuck, grade 0. All 50 Node tests passed in the baseline check. Browser visuals and hardware performance still need measurement.

| Observed event | Simulation clock (s) | Animation cue |
|---|---:|---|
| Hurdle | 1.417 | Reach into the round-off |
| First hands phase | 1.725 | Stagger palm plants, turn and join the legs |
| First punch | 2.242 | Load the feet and rebound continuously |
| Second hands phase | 2.317 | Backward reach, shoulder support, snap-down |
| Final punch | 2.833 | Compress and extend into the set |
| Air | 2.908 | Rise, tuck as commanded, open on release |
| Landing punch | 3.900 | Absorb impact according to the actual landing |
| Settle | 4.200 | Recover balance |
| Stand | 5.058 | Return to idle |

Measured by logging phase changes after each Floor.tick in the seed-1 run. The hands phase includes approach and exit. Pin palms only during actual support. Drive playback from live state, never these absolute timestamps.

## 2. Integrate with the existing code

| Source | Responsibility and change |
|---|---|
| [shared/floor.js](../shared/floor.js), [shared/flight.js](../shared/flight.js) | Keep the 120 Hz simulation authoritative for translation, rotation, twist, shape, ground contact and outcome. Separate any physics tuning from visual changes. |
| [client/floorplay.js](../client/floorplay.js) | Trace the hands, punch and air branches, airborne(), placement, tape and review. Sample the new pose before final placement. Preserve falls and replay. |
| [client/moves.js](../client/moves.js) | Keep over() as fallback. Introduce independently timed round-off and back handspring poses. Preserve cartwheel and dance branches. |
| [client/gymnast.js](../client/gymnast.js) | Reuse set(), frames(), clip(), place(), at(), sole(), freeze() and thaw() where applicable. Check rest axes and left/right bone names before retargeting. |
| [shared/tumbler.js](../shared/tumbler.js), [test/floor.test.js](../test/floor.test.js) | Reuse deterministic inputs. Add tests for openings, missed landings and transitions. |
| [client/apparatus.js](../client/apparatus.js), [client/main.js](../client/main.js) | Integrate beam, bars and vault at their existing rendering entry points in later milestones. |

**Critical integration detail.** The current clip path assigns body rotation and height from the clip. Feeding it a complete airborne flip can override live physics. During flight, sample local joint rotations or pose offsets. Apply simulated body angle, twist and position exactly once. Preserve accumulated rotation through both flips. Interpolating only start and end orientations loses full turns.

### Implementation order

1. Add an opt-in comparison switch with the existing renderer as fallback. Capture deterministic inputs and log phase, x/z, height, angle, spin, twist, inertia, active shape and landing result. Use the same simulation for both modes.
2. Author phase-relative poses. Distinguish sequential palm plants and half turn in the round-off from backward reach in the handspring. Match exit velocity into the next punch without idle frames.
3. Track palms and feet independently. At plant, save each surface point in apparatus coordinates. Use two-bone inverse kinematics with consistent elbow/knee bend directions, fade constraints at release and cap corrections to reachable lengths. Check existing floor and sole offsets to avoid correcting twice. Measure slip at the palm or sole surface rather than the wrist or ankle pivot.
4. In airborne(), blend set, compression, tight tuck, opening and preparation using existing inertia interpolation, vertical velocity and predicted floor time. Preserve late tuck and early opening responses. Match asymmetric arm timing to twist direction. Never assume the requested double succeeds.
5. Match ankles, knees, hips, torso and arms to impact speed and landing grade. Let failed landings proceed to the current step or ragdoll. Keep deductions visible. Record the final pose or enough state to reconstruct it deterministically in replay.
6. Use existing strength, skill and experience to vary arm steadiness, body tension and recovery. Preserve contact anchors. Avoid double-counting strength bonuses already applied by the rules. Test beginner and advanced saves.
7. Prefer the existing pose/clip format for runtime. Export animated GLB for Blender inspection or interchange where useful. Retain the existing mesh and skeleton.

## 3. Windows and NVIDIA reference workflow

1. Inventory the GPU with `nvidia-smi`, then check Python and Blender versions. Create an isolated environment. Follow [Sports2D installation and GPU instructions](https://github.com/davidpagnon/Sports2D#readme) for compatible packages. Record versions and verify actual inference uses CUDA. Use CPU when necessary. Continue hand-keyed work while resolving GPU issues.
2. Use permitted local footage. Prefer a static camera perpendicular to travel, visible floor, full body, real-time playback and high capture rate. For twists add front or rear views. Only triangulate synchronized, calibrated views of the same attempt. Compare separate attempts qualitatively.
3. Log source, permission, capture rate, playback rate, slow-motion factor, camera orientation, scale reference and event frames. A 240 fps capture played at 30 fps with all frames retained needs an 8× timing correction. With unknown timing, use shape only. Avoid deriving meters from an uncalibrated camera.
4. Export Sports2D trajectories (.trc or .c3d), angles (.mot) and a private overlay. Review inverted frames, left/right swaps, hidden wrists, sudden bone-length changes and angle wrap. Fix labels before smoothing. Hand-key uncertain intervals, occlusions and out-of-plane twist. Single-view depth is ambiguous.
5. In Blender, map tracked landmarks to the game rest pose, align axes and units, preserve limb lengths and separate root motion from joint motion. Preview front, rear and side. Bake local rotations with quaternion sign continuity, then resample by event. Inspect in Three.js.
6. Suggested tooling under `tools/motion/` includes an analyzer, Blender retarget script and pose exporter. Keep footage, weights and intermediate captures outside the public repo. Commit original pose data, permitted assets, scripts, fixtures and attribution. No real child's name, image or likeness in the repository. Follow the project camera and licensing rules. No purchases required.

Suggested interchange record for one skill. The sample timings are illustrative. Replace them with measurements. Use phase time u in [0,1] and normalized local x,y,z,w quaternions in the documented rig basis.

```json
{
  "version": 1,
  "skill": "back_handspring",
  "phase": "hands",
  "root": "simulation",
  "contacts": [{"point":"palmL","surface":"floor","startU":0.34,"endU":0.60}],
  "keys": [{"u":0,"rotation":{"chest":[0,0,0,1]}}],
  "review": "illustrative only"
}
```

Reject unknown bones, nonfinite values, reversed ranges and incomplete tracks. Fall back per skill if data is missing. If no usable footage is available, build original keys from the studies, test the full pass and label unmeasured choices.

## 4. Reference desk

Use these links for observation and measurements. Verify source permissions before automated extraction or redistribution. The multi-angle whip clip explicitly lists a side view. Other camera angles and access vary. No validated side-on recording of the complete pilot pass is supplied.

| Reference | What to inspect |
|---|---|
| [Three connected whips, front/side/rear](https://www.youtube.com/watch?v=bvKkj_9zklY) | Continuous rhythm, alignment and rebound. Whips have no palm support. |
| [Front layout, 240 fps](https://www.youtube.com/watch?v=vjKW0So8Emw) | Extension and opening. Avoid transferring front rotation directly to a back salto. |
| Manchester Metropolitan University [double twist](https://www.youtube.com/watch?v=T4L6iXZEi0M) and [2½ twists](https://www.youtube.com/watch?v=F2qWgL19sJc) | Shoulder, arm and hip sequencing around the long axis. These show twists, not a double back tuck. |
| [Beam step-out](https://www.youtube.com/watch?v=dWDrHKs5rD4), [bars routine](https://www.youtube.com/watch?v=AwuXO6h08Ec), [vault training](https://www.youtube.com/watch?v=2n654MJfAuU) | Apparatus-specific contact, swing rhythm and approach. A pit landing is unsuitable for judging floor impact. |
| GymneoTV [floor](https://www.gymneo.tv/en/catalog/gym-courses/slowmotion/floor-in-slow-motion/), [beam](https://www.gymneo.tv/en/catalog/gym-courses/slowmotion/poutre-au-ralenti/), [bars](https://www.gymneo.tv/en/catalog/gym-courses/slowmotion/uneven-bars-in-slow-motion/), [vault](https://www.gymneo.tv/en/catalog/gym-courses/slowmotion/saut-de-cheval-au-ralenti/) | Normal and slowed demonstrations. Some access requires subscription. |
| [Wikimedia vault footage](https://commons.wikimedia.org/wiki/File:Vaulting-gymnastics.webm) | Optional tracking trial. CC BY-SA 4.0, review attribution and share-alike requirements before reuse. |

### Biomechanics and limits

- [Double back takeoff study](https://ojs.ub.uni-konstanz.de/cpa/article/download/2934/2781/0). Eight female competitors averaged 4.05 m/s horizontal speed entering support, 2.30 m/s leaving, 3.54 m/s vertical takeoff and 0.120 s support. This historical group average spans 7.2 frames at 60 fps for support. With g = 9.81, ideal center-of-mass rise is v²/(2g) ≈ 0.64 m and time to equal height is 2v/g ≈ 0.72 s. Actual landing height varies.
- The seed-1 simulation launched at about 4.75 m/s vertically and stayed airborne about 0.992 s. Its final punch was 0.075 s. The simplified game body and phase boundaries may differ from measured center-of-mass and support definitions. Preserve gameplay for the first pass. Document later physics proposals with before/after completion rates.
- [Beam handspring comparison](https://pubmed.ncbi.nlm.nih.gov/33428547/) and [step-out angular momentum](https://pubmed.ncbi.nlm.nih.gov/39490046/). Check vertical travel, hand support and split recovery. Author separate two-foot and step-out variants.
- [Toe-on Tkachev study](https://pure.port.ac.uk/ws/portalfiles/portal/7033522/Biomechanical_evolution_of_the_Tkachev.pdf). Use Figure 2 for hip and shoulder opening relative to swing angle. Confirm angle conventions before converting values.
- [Giant into double layout](https://ojs.ub.uni-konstanz.de/cpa/article/view/6668), [Yurchenko preflight](https://pubmed.ncbi.nlm.nih.gov/16934817/) and [twist mechanics](https://www.lboro.ac.uk/microsites/ssehs/biomechanics/papers/twistfast99.pdf). Mark release, board/table support, twist onset and opening independently. Treat individual examples as references.

## 5. Acceptance and rollout

The contact tolerances below are proposed engineering targets for review, not published biomechanics standards.

| Check | Evidence to deliver |
|---|---|
| Gameplay parity | Replay identical inputs with both renderers. Compare phase transitions, names, spin, grade, deductions and score. Include short run-up, early open, late tuck, fall and clean pass. Require unchanged outcomes. |
| Contacts | Log each locked palm/sole's maximum horizontal slip and penetration. Start with ≤2 cm slip and ≤1 cm penetration during full support. Exclude deliberate toe roll and release. Show the worst frame if exceeded. |
| Visual continuity | Full-body side, front and rear captures at 1× and 0.25×. Verify two continuous backward rotations, no inverted limb swaps, arm snaps, mat clipping or pauses. Check live play against replay at identical simulation times. |
| Performance | Compare frame times on the same machine with the same camera and quality preset. Record median, p95, asset size and allocations. Check Fast mode and touch controls. Identify untested devices. |
| Regression | Run npm test before commits. Check dance, cartwheel, vault, beam, bars, free roam, training, saves and replay. Update TRACKER and credits as appropriate. |

### Expansion order

1. **Floor**. reuse the set/opening system for double pike and double layout, then full, double and triple twists, connected whips and Arabian double front. Verify names, rules and scoring support before exposing each skill.
2. **Beam**. back handspring to layout step-out, repeated step-outs, side and front aerials, switch leap and twisting dismount. Constrain each planted foot to the beam while retaining balance control.
3. **Bars**. kip cast handstand, backward giant, full pirouette, double layout dismount, Pak and Tkachev. Track each grip, release, clearance and regrasp independently. Respect missed catches and existing swing physics.
4. **Vault**. Yurchenko layout, full, double twist and front handspring front tuck. Separate hurdle, board compression, first flight, table block, second flight and landing. Keep player timing active.

For each milestone, report the commit, tests, measured results, playable launch steps, private comparison location and unresolved issues. Distinguish implemented skills from previews and planned work. Continue with supported skills while documenting rules changes needed for new ones.
