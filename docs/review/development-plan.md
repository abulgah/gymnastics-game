# Stick the Landing: review and development plan

24 December 2026. Reviews the most recently changed version on GitHub: branch `visuals/aaa-lighting`, commit 59d528b.

## Where it stands

All 122 automated tests pass. Scores are one reviewer's judgement against the reference pictures and the EA FC / Skate / Uncharted / UFC goal.

| Area | Score | Why |
|---|---|---|
| Gym | 7/10 | Wood, brick, light shafts and reflections look good. Some corners are nearly black, and floor reflections are noisy at the edges |
| Arenas | 6/10 | The World Finals has the dark, spotlit mood of the references. The crowd is simple toy-like figures |
| Gymnast | 5/10 | Good hair colour, freckles and eyes. Close up she is still a game doll: smooth skin, plastic leotard, flat white crystals |
| Coach and teammates | 4/10 | Plainer than the player, and they share the frame with her |
| Movement | 6/10 | Handspring shapes and bar swings are convincing. Changes of shape in the air are too sudden |
| Equipment contact | 6/10 | Bar grip stays within about 1 cm. On the vault her fingers disappear into the table |
| Camera | 4/10 | Can lose the landing completely (fault 1) |
| Depth and career | 8/10 | Four events, over 200 moves, twelve vaults, story, meets, strength, lessons |
| Ease of learning | 4/10, unproven | The one recorded player found it very hard. Lessons were added since and nobody has retested them |
| Phones and speed | Unknown | Never measured on a real device. 54.6 MB to download, 1.2 million triangles drawn in the gym |

## Faults found

1. **The landing goes black.** On a round-off, back handspring and double back tuck from the normal starting spot, the camera ends up behind the wall and the screen is black as she lands. A single back tuck sends the camera to the same place.
2. **Tuck snaps shut.** Her forearms turn about 100 degrees in one frame as she goes from the set into the tuck.
3. **Hands inside the vault table.** The palm reference point is 5.6 to 7 cm below the surface during the push.
4. **Feet slide** in the run (typically 49 cm/s, worst tenth above 439) and while she saves a landing.
5. **Phone shows keyboard instructions.** Tapping a menu button doesn't count as touch, so the first hints say WASD, Space and E.
6. **Phone layout.** The hint overlaps the right thumb pad, and a teammate can stand behind the buttons.
7. **Coach's face is nearly black** in the first story scene.
8. **Practice without a venue breaks a landing.** Normal play supplies one, so this is only a safety fix.

## The plan

### 1. Fix what spoils play
- [ ] Faults 1 to 8, with an automated check that the gymnast stays in view through every landing.
- Done when: twenty passes toward every corner keep her visible throughout.

### 2. One gymnast, one version
- [ ] Keep the auburn hair and freckles already chosen, on the more detailed adult model from `claude/graphics-reference-quality`.
- [ ] Bring over its vault hand contact, smoother start to falls and venue fix. Drop its gym: this version's replaces it.
- [ ] Keep all new work on one branch.
- Done when: she blinks, smiles, changes hair and does every move with no regressions.

### 3. Easy to learn
- [ ] One-button retry of the same pass, and one clear reason after each miss, such as "Open sooner".
- [ ] Two new players try a first flip, a vault trick and a beam turn with only in-game help.
- Done when: both manage all three within ten minutes.

### 4. Runs well
- [ ] Measure on one laptop, one tablet and one phone.
- [ ] Lighter models at a distance, smaller textures, and loading places only when needed.
- Done when: 60 frames a second on the laptop, 30 on the phone, and under 25 MB before first play.

### 5. The perfect pass
- [ ] Run, round-off, back handspring, double back tuck, stick, salute: a smooth set into the tuck, visible push from the floor, weight through ankles, knees and hips.
- [ ] The same standard for one vault, one bars routine and one beam routine, with equipment that bends and settles.
- Done when: no sudden joint jumps, planted feet drift under 2 cm, and a gymnast approves it.

### 6. The reference look
- [ ] Leotard fabric, crystals that catch light, skin and eyes for close-ups, a mouth that opens.
- [ ] Coach and teammates on the new body, then a believable crowd.
- [ ] Bring the World Finals lighting mood to every arena.
- Done when: a game frame beside the four reference pictures holds up to the owner.

### 7. More game
- [ ] Vault in the story's meets, sound pass, livelier gym, daily challenge, two players taking turns.

## Not checked
Sound, gamepad, real devices, the opening film, eight of the ten places, and most of the moves. Moves were run by the game's own test player, not by hand.
