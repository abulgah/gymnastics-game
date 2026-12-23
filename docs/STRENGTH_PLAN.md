# Strength, tycoon style: the plan

**The loop:** train → get stronger → jump higher, so harder skills become possible → win at meets → buy better equipment → train faster.

## 1. Strength is a number that keeps growing
- Starts at 100 and replaces the 3 to 10 Strength stat. The other stats stay as they are.
- Every workout adds points: about 6 a push-up, 16 a meter of rope, 2.5 a second of hollow hold. A first set is worth about 50.
- Old saves are converted to the points their level is worth, and any stars spent on Strength come back.

## 2. Strength changes the jump, not just the menu
Measured in the game's own physics, with a gymnast who does everything else right (100% is a trained gymnast's push off the floor today):

Built and measured: a skill works from the strength in this table, done right, and doesn't below roughly the row before it.

| Skill | Strength |
|---|---|
| Front tuck | 200 |
| Back tuck | 300 |
| Pikes | 400 |
| Layouts | 600 |
| Full twist | 1,000 |
| Double tuck | 2,000 |
| Double pike | 2,500 |
| Double layout, layout on the beam | 5,000 |
| Full twist on the beam | 8,000 |

- A weak push is a lower flip and a slower one. A strong push is all height, so nothing she can do gets harder as she grows.
- Doubles can be done a little early if everything is perfect. Meets still ask for the full strength.
- Vault doesn't use strength: anyone can learn all twelve.
- Too weak means she comes up low and lands short. Strong enough means there is time. The tuck and the landing are still the player's.
- In lessons Coach lifts her through the first two steps, so a beginner can always learn a skill. "On your own" uses her real strength.
- When she's short because she's weak, the game says so ("Strength 140. This wants about 300") with a button straight to the workout.

## 3. Multipliers
| Equipment | Multiplier | Cost |
|---|---|---|
| Basic conditioning mat | 1× | free |
| Upgraded conditioning station | 1.5× | $300 |
| Professional training equipment | 2× | $900 |
| Elite training center | 3× | $2,500 |
| Olympic training facility | 5× | $6,000 |

| Ankle weights | Multiplier | Best once she has | Cost |
|---|---|---|---|
| 1 lb | 1.25× | 100 | $60 |
| 2 lb | 1.6× | about 3,000 | $200 |
| 3 lb | 2× | about 9,000 | $500 |

They multiply together. Each pair takes a fixed amount off what she can do, so heavy ones cost a weak gymnast most of her reps and a strong one hardly any. Picking the right pair is a real choice.

## 4. The gym fund
Meets and shows pay into it, more in higher divisions and more for medals. Repeating a meet pays half, and every chapter of the story adds some. It fits the story, where the gym can't afford new springs. Stars stay for the other stats and the leotards.

## 5. What you see
- The conditioning corner fills up with each tier, and she wears the ankle weights.
- Points fly up with every rep, with the multiplier next to them.
- A bar to the next skill: "160 more for a back layout".

## Pace
Played through by numbers (test/strength.test.js): 15 to 23 extra sets in the whole story, 20 to 30 seconds each, never more than 7 between two skills, and fewer for somebody who wins medals. A person still has to say whether it feels like a chore.
