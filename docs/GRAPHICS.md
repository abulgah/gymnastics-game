# Graphics goals

Updated 24 December 2026. What the owner wants the game to look like, and where each part really stands. The full list of everything else is in the [tracker](TRACKER.md).

✅ in the game and looked at on screen by Claude · 🔨 partly there · ⬜ not started · 👀 needs a person's eyes · ❔ not measured

## The goal

**Realistic, crisp and clean.** Semi-realistic at the least, with realism as the direction. The gymnast comes first: **her base model is the one place not to cut corners.**

In the owner's words, over several messages:
- "Animation realism: pointed toes, straight legs, proper body shapes and convincing landings."
- "Re-look at the app layout, graphics detail (keeping in mind the realism goal) and animations. Make it crisp and clean."
- "Ensure the game runs smoothly on tablets and ordinary laptops."
- "Create a great gymnast picture we can use as the base model. I don't want to sacrifice there."

## Her: the new base model

The gymnast in the game now is built from MakeHuman's free body. She moves well, but up close her face is plain and her hair reads like a swim cap. She is being replaced.

| Step | Now |
|---|---|
| Two gymnasts to choose from, teenagers, both invented | ✅ The owner picked the first: fair skin, freckles, auburn bun |
| Clean pictures of her for modelling: whole body, face, both sides, back | ✅ |
| A detailed 3D head and body made from those pictures | ✅ Made in Tripo. Not in the game yet |
| A skeleton in the body | ✅ Mixamo bone names. Tried in Blender in a split, straddle, squat and tuck. The head has none |
| Fitted to the game's skeleton, so all 238 moves still work | ⬜ |
| Blinking, looking around, smiling, worrying | ⬜ The current model has these; the new one must too |
| Skin, hair, eye and leotard colors still changeable | ⬜ The same |
| Swinging ponytail and braid | ⬜ The same |
| Light enough for a tablet: a detailed one up close, a lighter one far away | ⬜ |

How she was made: the pictures were drawn from a written description by FLUX.2 klein (Apache 2.0) on our own machine. She isn't based on any real person, and no photo was used. She wears a long-sleeved top and full-length leggings.

To be fitted next, by Claude Code on the owner's computer: her head and rigged body, with notes, in the private repo `gymnastics-game-assets`, folder `tripo-gymnast/teen`.

Two earlier adult models are in the folder above it, for reference. That head is very good, and showed that a detailed head sits well on the game's body. The body has one painted-on skin with a yellow neck, so its leotard and skin color can't change.

## Where everything else stands

| Goal | Now | What is true today |
|---|---|---|
| **Movement** | | |
| Pointed toes, straight knees, full splits | ✅ | In the air on every event. 👀 No gymnast has checked them |
| Convincing landings | 🔨 | Feet stay down and knees give. A few beam dismounts and the leg-up turn still jerk for a frame |
| Hands on the equipment | 🔨 | On the bars, a fingertip or two pokes through. On the rope, her thumb sticks out |
| **The hall** | | |
| Lighting, shiny floors, contact shadows | ✅ | Baked bounce light, reflections in the floor, soft shade where things touch |
| Floors, mats and equipment up close | ✅ | Scanned materials, carpet pile, spring floor that gives |
| The crowd | 🔨 | It moves, claps and takes pictures, but the people are made of simple shapes. Real-looking spectators are next |
| Coach and teammates | 🔨 | They share the gymnast's old body and face, so they gain when she does |
| Venues | ✅ | Seven arenas in their own colors, and a picture for each |
| **Picture** | | |
| Crisp and clean image, natural color | ✅ | Sharpening, AgX color, soft glow, background blur in close-ups |
| Menus and layout | 👀 | Redone with the story. The owner hasn't said how it feels |
| **Speed** | | |
| Smooth on laptops and tablets | ❔ | **Never measured on a real one.** Automatic lowers the graphics when it runs slowly, and there is a Fast setting |

## Next, in order

1. Finish her pictures, then the new model, fitted and moving.
2. A crowd that looks like people.
3. The last jerks in beam dismounts, and fingers on the bars.
4. Measure the speed on a real computer, and set the amount of detail from that.

## Rules for anything we add

- No real child's photo, name or likeness, ever.
- Dressed for the sport and fully covered. Cameras stay at TV distance, never low or close.
- Free licences only, recorded in [CREDITS](../CREDITS.md). Money and Tripo credits need the owner's yes.
- Nothing is marked ✅ until it has been seen in the running game.
