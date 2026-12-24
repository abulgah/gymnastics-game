# Stick the Landing · Game plan

*Working title. The gymnast this is for gets to pick the real one.*

22 December 2026. A gymnastics game for a girl who does gymnastics. It has to feel right to someone who knows what a tight hollow and a stuck landing feel like, and still be fun in the first minute for someone who doesn't.

## The idea in one line

**You don't press a button to do a flip. You run, punch, pull into a tuck, and decide when to open.** Open too early and you're short; too late and you over-rotate. It's what a real gymnast learns, and it's a skill in the player's hands.

## What other sports games taught us

| Game | What makes it good | What goes wrong | What we take |
|---|---|---|---|
| **Skate** | Pull back, flick: the stick does what the feet do. Getting better is *you* getting better; the skater has no stats | Smaller list of tricks, slower start | A few skills with real depth, all in the player's hands |
| **Tony Hawk's Pro Skater** | Two-minute runs, chains where every extra trick risks everything, "one more go" | The list of tricks grew until it was clutter | Ninety-second shows, ten goals per place, letters, combos, stars to train with, restart in one second |
| **OlliOlli World** | A well-timed landing scores more, but a poor one doesn't stop your flow. Forgiving and deep at once | Long tutorials | Landings graded, not pass or fail. Teach by doing, one thing at a time |
| **EA's football games** | Real presentation, seasons, rivals, stakes | Players complain of samey seasons, busywork and menus | A season with a story and a goal at every meet. Few menus. Nothing to buy, ever |
| **Pro Gymnast Simulator** | The physics is funny and satisfying once it clicks | Controls people call unintuitive and punishing | Real physics, but the game quietly helps, and helps less as you improve |
| **Older Olympic games** | Each apparatus plays differently | Timed button prompts: you watch the button, not the gymnast | No floating prompts to chase. You watch *her*, and listen. After each flick one word says how the timing was |

Sources are at the end.

### How those games are laid out, and what we built from it

| Part | Who does it well | Here |
|---|---|---|
| **Menu** | Few choices, and the first one is always "carry on" | Continue, Chapters, Free roam, Quick play, Learn, Gymnast, Options |
| **Learning** | Skate 3 has a school you can leave and come back to. OlliOlli World teaches one thing, then a level that needs it | Five basics in Learn, and each story chapter teaches two or three moves, then puts on a show or a meet that uses them |
| **Career** | Tony Hawk's Underground goes from nobody to pro, with a friend who turns rival. FIFA's The Journey puts scenes and choices between matches | Twelve chapters. Tess, Imani, Lucy, Pip and Coach Dani have their own threads. A lost meet gets a little easier each try, so the story never stops |
| **Free roam** | Skate's open city: people with challenges, and spots to make your own | The gym: dares, records, hidden scrunchies, a map |

## How it plays

**The bar (owner, 22 December): the mechanical depth and satisfaction of Skate and Tony Hawk's Pro Skater.** The first version ran on one button. That was too shallow, so the controls were rebuilt around two sticks.

**From Skate: your thumb is her body**

| | On the ground | In the air |
|---|---|---|
| **Right stick** | Pull back to load. Flick **up**: into the air. **Left**: over the hands. **Right**: over the hands and turn around | Back: tuck. Sideways: pike. Let go: stretch out |
| **Left stick** | Forward: run. At take-off, still pushing is high and easy; letting go or pulling back spins harder | Sideways: twist |

- **No skill is picked from a list.** The game works out what her body really did and names it. "Double back tuck full" happens because you turned over twice and twisted once.
- **Training helps, timing decides.** Stars raise six numbers a little. A double needs speed, a well-timed flick, a harder throw and a clean opening from you; a triple needs all of that and a fully trained gymnast.

**From Tony Hawk: the pass is a combo**
- **Tumbling never pauses (owner, 22 December).** You call the next skill in the middle of this one: while her hands are down, or just before her feet land. Good timing puts more power into the next skill. Call nothing and she trips. Hold back to land instead. Her feet are down for less than a tenth of a second between skills.
- The pass is only yours once she's standing. **Fall and you lose all of it.**
- Repeats are worth less each time, so you have to learn more skills. Flip straight into flip earns a link bonus.
- A turn on one foot is a balance, like a manual: hold it longer for more, and steer to stay up.
- Each place has ten goals. The screen shows one next goal and one line on how to do it.

**What makes it gymnastics and not a skateboard:** the floor is 17 metres and you can run out of it; she tires; a routine needs a jump, a turn, a front and a back flip; and there are two scores, difficulty and execution. Greed costs you execution.

| Event | What it feels like | How the same two sticks work |
|---|---|---|
| **Floor** | A tumbling line that keeps growing | As above. Built first, because it's where linking lives |
| **Vault** | Eight seconds of nerve | One button today. Moves to the sticks next: flick off the board, flick off the table |
| **Bars** | Flying | Pump with the right stick, let go at the right moment, catch by reaching |
| **Beam** | Holding your breath | The turn's balance, all the time, with the floor's flicks on a 10 cm line |

**Help that fades.** At first the game forgives late flicks and lands small mistakes for you. It fades as you finish goals. In front of judges there's none.

**Falling is never the end.** She lands soft, laughs or shakes it off, and you're standing on the runway again a second later. No injuries.

## Why you'd keep playing for months

- **Learn skills the real way.** Cartwheel → round-off → back handspring → back tuck → layout → full twist. You unlock the next one by *landing* the last, in the foam pit first, then the soft mat, then the hard floor.
- **Build your own routine.** Pick skills and connections and watch the start value climb. A clean easy routine can beat a messy hard one.
- **The career (built).** Aiken Gymnastics → a show under the oaks → State → Nationals. Shows are for points and goals; meets are for medals. Next places to add: a night show downtown, Regionals, then the world stage.
- **Seasons, later.** Small-town gym → local meets → State → Regionals → Nationals → the world stage. Each season has six to eight meets, a goal, a coach, teammates and a rival who might turn into a friend. Team score matters: sometimes your safe routine is what the team needs.
- **Meets feel different.** A squeaky school gym, a big arena, a bad warm-up, last to go with the team half a point behind.
- **The judges show their work.** After each routine you see every deduction, with the exact frame it happened. It turns "why did I get a 9.1?" into "I'll fix my knees".
- **Slow-motion replays** of your best skills, from the angles TV uses. Save them.
- **Style:** design leotards, hair, music and your salute.
- **Quick fun:** a new daily challenge, open gym with no score, and two people taking turns on one screen. Dad can play too.

## Looks

Realistic, crisp and clean, in small rooms, so nearly everything goes into the gymnast, the light and the movement. The goals in detail, and where each one stands: [GRAPHICS.md](GRAPHICS.md).
- **Equipment you'd recognise:** sprung floor with its white border, vault table and springboard, beam, uneven bars with cables, chalk bowl, foam pit, crash mats.
- **Movement:** recorded motion on the ground (Carnegie Mellon's free library has real cartwheels, handsprings, flips and a gymnast's leaps), real physics in the air, and hands and feet pinned to whatever they touch.
- **Camera:** follows like TV coverage, dips on the punch, widens in the air, settles for the landing and moves in for a stuck one. Meets open with the hall and her chalking up; after each routine her best skill plays twice from different cameras, then the score. Photo mode (P) stops time anywhere.
- **Sound:** the board, the squeak of the bars, hands on leather, a crowd holding its breath, then the thump of a stuck landing.

## Rules we keep

- No ads, no purchases, no chat with strangers, nothing collected about the player.
- **No weight, diet or body scores.** The coach talks about strength, courage and practice.
- The gymnasts are invented people. We never build one from a photo of a real child.
- Dressed for the sport, long-sleeved leotard with full-length leggings. Cameras show the whole body the way TV does, never low or close.
- Our own level names, meets and logos. No real federation, Olympic or brand marks.
- Free assets with their licences recorded. Nothing bought without asking.
- Completely separate from BLACKOUT.

## Building order

| Step | What you can play | Done when |
|---|---|---|
| **1. The feel** | One vault, one flip, over and over, in a bare gym | It's fun with no score |
| **2. Vault** | Run, board, table, flight, stick, a score with reasons, replay | Someone lands a skill in ten minutes that they couldn't at the start |
| **3. Floor, on two sticks** | Tumbling passes that link, jumps and turns, then music | A full routine takes 60 to 90 seconds and no two feel the same |
| **4. First season** | Skill ladder, routine builder, three meets, a rival | You want to play the next meet |
| **5. Beam**, then **6. Bars** | The other two events | All-around competition works |
| **7. The big stage** | Later seasons, arenas, daily challenge, two players taking turns | |

After each step a real gymnast tries it. If she's bored or confused, that comes before anything new.

## How it's made

A web game (three.js), like BLACKOUT: it runs on a laptop, tablet or phone from a link, with nothing to install. The rules and physics are separate from the drawing and are tested automatically.

## Sources

Layout and story: Skate 3 ([school](https://www.ludo.guide/guide/skate-3/skate-school-tutorial), [review](https://gamesradar.com/skate-3-review), [hands-on](https://gamespot.com/articles/skate-3-updated-hands-on/1100-6250799/)), Tony Hawk's Underground ([overview](https://en.wikipedia.org/wiki/Tony_Hawk%27s_Underground), [review](https://www.gamespot.com/reviews/tony-hawks-underground-review/1900-6077497/)), FIFA's The Journey ([interview](https://www.engadget.com/2017/08/24/fifa-18-the-journey-alex-hunter-interview/), [guide](https://www.redbull.com/gb-en/fifa-19-the-journey-tips-guide)), OlliOlli World ([review](https://gamespot.com/reviews/olliolli-world-review-half-pipe-heaven/1900-6417822/), [tips](https://gamesradar.com/olliolli-world-tips)).

Skate: [EA's own guide](https://www.ea.com/games/skate/skate/news/get-control), [how its controls were made](https://www.gamedeveloper.com/game-platforms/ea-s-blackwood-text-based-prototype-perfected-i-skate-i-s-control-scheme), [review](https://www.gamesradar.com/uk/skate-review/). OlliOlli World: [interview with its makers](https://wireframe.raspberrypi.com/articles/olliolli-world-roll7-on-making-a-bigger-better-skateboarding-game), [review](https://www.destructoid.com/review-olliolli-world-pc-version/). EA football career mode: [player forum](https://forums.ea.com/discussions/fc-27-career-mode-en/ea-fc-27-career-mode-review-%E2%80%94-frustrating-career-mode/13770135). Pro Gymnast Simulator: [review](https://www.thexboxhub.com/pro-gymnast-simulator-review/), [summary of player reviews](https://vaporlens.app/app/1214520/pro_gymnast_simulator). Beijing 2008: [review](https://cheatcc.com/articles/beijing-2008-review-for-xbox-360-x360-xbox360/). Scoring: [FIG rules](https://www.gymnastics.sport/rules/). Motion: [Carnegie Mellon library](https://github.com/sfd158/cmu-mocap). The notes on Tony Hawk's games and on older Olympic games' prompts are partly from general knowledge, not a source.
