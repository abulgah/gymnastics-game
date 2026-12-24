# Aiken Gymnastics | Visual and movement review

Built on [the workout and campaign branch at 0721dea](https://github.com/abulgah/gymnastics-game/commit/0721dea67c19a619cb1467409c40e66d39efe594). This is an incremental graphics and animation upgrade. The rendering engine, game rules, saves and training economy remain in place.

[Watch the eight-second gameplay capture](session.mp4) · [Blender prop render](rack.jpg) · [Asset credits](../../CREDITS.md)

## Matched game frames

These are 960 × 540 Chromium screenshots of the playable client at matching camera coordinates or simulation times. The review script positions the camera manually in the first two rows, so the vault controls remain on screen. Both copies have the first equipment upgrade enabled in an isolated browser profile.

| View | Before | After |
|---|---|---|
| Conditioning station | ![Original equipment](strength-before.jpg) | ![Three-tier rack and marked training blocks](strength.jpg) |
| Spring floor | ![Original training hall](floor-before.jpg) | ![Wall panels and open roof trusses](floor.jpg) |
| Vault approach | ![Teammate intersects the runner in projection](approach-before.jpg) | ![Clear runway silhouette](approach.jpg) |
| Front tuck | ![Original flight](vault-before.jpg) | ![Front tuck under the new roof](vault.jpg) |

The first rack capture showed a white rectangle under the feet. Correcting premultiplied alpha restored the baked contact shading. The first landing camera lost the feet as it crossed behind the athlete. The revised shot keeps the approach side, pulls back and aims lower. The new side wall covers the previously bare end of the tumbling diagonal.

| Workout | In play |
|---|---|
| [Walk to the conditioning corner](walk.jpg) | [Push-up](pushups.jpg) · [Rope climb](rope.jpg) · [Hollow hold](hollow.jpg) |
| [Floor pass](pass.jpg) | [Landing after the camera revision](recovery.jpg) |
| [Low rail](bars.jpg) | [High rail](swing.jpg) |
| [Locker mirror](mirror.jpg) | [Vault replay](replay.jpg) · [State stands](stands.jpg) |

The arena frame checks seating with the camera placed manually after a venue change. Practice messages carry over in that frame. The session video samples the WebGL canvas only, without the HTML controls or sound. It predates the last change to the printed training blocks. It contains 96 frames at 640 × 360, five 60 Hz simulation steps per frame, encoded at 12 fps.

## What changed

- The Blender rack replaces the old rack inside the same first equipment tier. The old geometry stays available while loading or on failure. Sales, earnings, weights, progression and collision footprints use the original code.
- The gym uses instanced acoustic slats, roof trusses, light strips, padded walls and a live locker mirror. Nearby views trigger the mirror pass. Fixed fixtures are combined by material and spatial cell. One instanced mesh adds curved seats across the competition stands. The pit uses a cloth normal map.
- The pose solver adjusts two joints per limb with bounded reach and preserves the wrist or foot orientation. It targets each palm after swing blending and briefly anchors the support foot while walking, running on floor or settling. The existing spring response and fall rules remain authoritative.
- Flight line and landing corrections use the strength curve and current form, flexibility, balance and air awareness. Existing physics still sets the jump height. Deductions and unlocks are unchanged. Vault replay interpolates recorded joint rotations and root displacement and follows an arc into landing.
- Existing MakeHuman, Poly Haven, CMU and converted Mixamo assets remain in use. No raw private animation files were added. The new rack, panels, seating and training block graphics are original project work.

## Verification and remaining issues

112 Node tests passed. Chromium exercised the hub, workouts, bars, floor, vault and replay. In a 3.8-second bars sequence, the two palm centers stayed within 0.01 mm of the target rail line over 424 pinned samples. The comparison uses the same rail flex and angle as the renderer. It verifies numerical alignment only. It cannot establish skin clearance, finger pressure, release timing or a correct one-hand pirouette.

The athlete still needs close-up joint and finger review, especially during regrips. Abrupt turns can release a foot lock. The floor overlay competes with the landing pose. The crowd remains stylized and some props still use simple shapes. The new surfaces reuse existing indirect light probes. The rack has a separate AO bake. This is not a full hall rebake or a completed photoreal character pass.

The test environment used software WebGL and omitted music files from its local checkout. The repository audio is unchanged. No laptop GPU frame rate, phone performance, human playtest or full campaign playthrough is claimed.

## Reproduce

Run `npm ci`, `npm test` and `npm start` in the repository root. The default server listens on port 8151. The Python review tools use Playwright with Chromium. Set CHROME to a browser executable or install Playwright Chromium. GAME overrides the local URL. Use a disposable browser profile for tests.

- `python tools/review.py` captures the scenes. Set CAPTURES to a scratch directory to keep existing evidence.
- `python tools/record.py` writes the session clip using FFmpeg.
- `python tools/profile.py` samples 300 foreground frame intervals per scenario after warmup. Use a desktop GPU and keep the window visible. Check the reported adapter, drawing buffer size, median, p95, p99 and frames over 20 ms. A 60 Hz frame budget is 16.67 ms. Repeat on the actual target system before claiming stable 60 FPS.
- `blender -b -t 6 --python-exit-code 1 -P tools/studio.py` regenerates the GLB, AO texture and product shot. Use a Blender build with Cycles and OpenImageDenoise. This run used Blender's bpy 4.3.0 package on Python 3.11, adaptive sampling, a 32-sample ceiling, OIDN and AgX. The studio still is an offline render. The game uses Three.js.
