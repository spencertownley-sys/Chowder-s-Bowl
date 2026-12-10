# Chowder's Bowl — Visual Style, Storyline & Higgsfield Art Direction

How the game looks, what happens in it, and exactly how the art is made so that new pieces match
the old ones. All art in the game is painted with Higgsfield (decided at Gate 1) and then cut up
by `tools/slice_art.py`.

---

## 1. Visual Style Direction

**Storybook ink and watercolour.** Loose black ink line, soft watercolour washes, plenty of white
paper showing. It should look like a picture book about a real dog, read aloud at bedtime.

| Element | Direction |
| ------- | --------- |
| Line | Loose, slightly wobbly black ink. Never vector-clean. |
| Colour | Pale washes for the world; bright, saturated colour only on things the player touches (treats, obstacles, buttons) and on Chowder's red collar. |
| Light | Morning on Maple Street, midday in the park, peach dusk in the alley, golden evening for Area 2, lantern-lit night for the finale. The day passes as the story does. |
| Paper | Cream `#fbf5e6`. It is the colour of panels, captions and letterbox bars, so the interface feels like part of the page. |
| Lettering | Patrick Hand (hand-printed, friendly, very readable). Ink colour `#2b2a33`. |
| Accent | Collar red `#d8433b`, used sparingly: the collar, the treat tally, the thing to press next. |
| Motion | Squash and stretch, bobbing, tilting and dust puffs done in code, on top of a four-frame gallop. |

**Style phrase used at the start of every prompt:**

> Children's storybook illustration, loose black ink line with soft watercolor wash on white paper.

## 2. The Cast

### Chowder

An all-black American cocker spaniel. Long wavy feathered ears that hang low, domed head, short
muzzle, docked stub tail, feathered legs and chest, a little chubby and low to the ground. **Red
collar with a round steel tag.** Warm brown eyes with a white glint, pink tongue. Eager, greedy,
brave, easily distracted by food.

His bowl is plain **steel**. His person is never named and never shown beyond the house.

### The thief

A short, lumpy, oddly wobbly figure in a tan trench coat, brown fedora, round dark glasses,
gloves and big boots, carrying the steel bowl and a burlap sack lettered DOG TREATS. **Nothing
about the figure shows what is inside the coat** until the boss fight. (The first painting showed
a tail and whiskers; it was redone. The original is kept as `art-src/thief_reveal.webp` for the
reveal.)

### The squirrels

Red squirrels in little bandit masks. Poses: running, carrying an acorn, arms up, throwing, hit,
flattened. They are comic, not frightening, and they are never hurt: they are flattened, they
see stars, they scamper off.

## 3. Readability Rules for a Black Dog

A black dog on a painted background is the main visual risk in this game. These rules are not
optional.

1. **The world is pale.** Backgrounds are painted "very light, low contrast, washed out and airy"
   and are drawn with a further cream wash over them in the running lane.
2. **Nothing dark behind the lane.** Decorative scenery is drawn at 60 to 80 per cent strength.
   Only things the player must react to are drawn at full strength, with a ground shadow.
3. **A paper halo.** A soft cream glow is drawn behind Chowder every frame, so his outline holds
   even against a tree trunk.
4. **Slate, not flat black.** His coat is painted with cool slate-blue highlights along the back,
   ears and legs so the shape has form.
5. **Three bright anchors:** the red collar, the pink tongue, the white glint in his eye. The
   collar must be visible in every pose (re-render any sheet where it is missing).
6. **He is the darkest thing on screen.** No other character or obstacle is black. The thief's
   coat is tan; squirrels are red; obstacles are mid-tones.
7. **Dark scenes get lighter ground.** In the dusk alley the cobbles are pale sand; in the night
   finale the path will be moonlit cream.

The robot playtest screenshots are checked against these rules after every change.

## 4. How the Art Is Made

### 4.1 Models

| Use | Higgsfield model | Notes |
| --- | ---------------- | ----- |
| Characters (Chowder, thief, squirrels) | `nano_banana_2_1` | Always pass the Chowder reference painting (or the thief's) as an image reference, so the character stays the same from sheet to sheet. |
| Props, treats, scenery sheets, signs | `auto` with transparent background, medium quality | Ask for a tidy grid with generous space between drawings. |
| Backgrounds | `auto`, 21:9 for scrolling, 16:9 for the arena | Ask for edges that look alike so the picture can repeat. |

### 4.2 Prompt patterns

**Character reference (done once):**

> [style phrase] Character design of Chowder, an all-black American cocker spaniel: full body,
> exact side profile facing right, standing on all four legs. Long wavy feathered ears hanging low,
> domed head, short muzzle, short docked stub tail, feathered legs and chest, slightly chubby and
> low to the ground. The coat is solid black, painted with cool slate-blue watercolor highlights
> along the back, the ear and the legs so the shape reads clearly. Bright red collar with a small
> round steel tag. Warm brown eye with a white glint, pink tongue showing, happy eager expression.
> Plain pure white background, no ground shadow.

**Pose sheet (with the reference attached):**

> Using the attached character exactly (the same all-black cocker spaniel, same proportions, same
> red collar with steel tag, same loose ink line and watercolor storybook style with slate-blue
> highlights), draw an animation sprite sheet of N frames ... in a single row, evenly spaced, all
> the same size, exact side profile facing right, on a plain pure white background. Frame 1: ...
> IMPORTANT: in every single pose he wears his bright red collar.

**Prop sheet:**

> Sprite sheet of N separate side-view video game props arranged in a tidy C by R grid with
> generous empty space between them, transparent background. Children's storybook style: black ink
> outline with watercolor fill. Top row: ...; Bottom row: ... No text, no shadows, no frame, no
> ground.

**Scrolling background:**

> Wide side-scrolling video game background, children's storybook illustration in loose ink line
> and very pale watercolor wash on paper. [The place, flat from the side.] Everything is very
> light, low contrast, washed out and airy with lots of white paper showing. The bottom quarter is
> an even pale wash with no objects. No characters, no animals, no text. The left and right edges
> look similar so the image can repeat.

### 4.3 From painting to game

1. Save the painting into `art-src/` as WebP.
2. Add it to the `SHEETS` (or `PICTURES`) table in `tools/slice_art.py` with the names of its
   drawings in reading order.
3. Run `python3 tools/slice_art.py art-src`. The tool removes the white paper, finds each
   drawing, and packs everything into `assets/img/*.webp` plus `atlas.json`. It prints how many
   drawings it found in each sheet: if that is not the number expected, re-render the sheet.
4. Run `node tools/check.mjs` and the robot playtest.

### 4.4 What exists so far

| Sheet | Drawings |
| ----- | -------- |
| Chowder, side view | 4-frame gallop, jump, fall, slide, sleep, bark, stumble, beg, sniff, stand |
| Chowder, from behind | idle, run, lean, punch, jump, hit (with the launcher harness) |
| Cast | Thief (run, front, climbing), squirrels (6 poses) |
| Boss | The coat with arms raised, the coat bursting, the stack of squirrels, the squirrel in the hat, the empty coat |
| Treats | bone, bacon, cheese, paw biscuit, fish, doughnut, tennis ball, bone-a-rang |
| Props | bin, hydrant, crate, gnome, hurdle, mailbox, hedge, bowl, sack, puddle, plank, awning, branch, acorn, cushion, launcher, squeaky chicken, zoomies tag, sprinkler, skateboard, barrel, cart, bunting, stepping stone, goose, garden hose, hollow stump, stall awning |
| Scenery | two houses, two trees, fence, lamp, bush, laundry line, oak, bench, fountain, kiosk, wall, basket lamp, tulips, bandstand, title sign, two market stalls, townhouse, clock tower, willow, reeds, rowing boat, bridge |
| Backgrounds | Maple Street, the park, the alley arena, the ground strip, market street, the riverside, the Great Oak arena, the garden from above |

Total cost: 32 Higgsfield credits for 25 paintings (24.5 for the first 18, then 7.5 for the seven
Area 2 paintings, against a Gate 2 allowance of 40 more).

### 4.5 What was not painted, and what stands in

The full game was finished with seven new paintings instead of the fourteen to eighteen estimated.
These were drawn in code or reused instead:

- **Chowder from above** (tower defence): the side-view drawings are used on the top-down lawn,
  like paper cut-outs, with a pale patch under him.
- **Toys from above:** the existing sprinkler, launcher (on a crate), squeaky chicken and gnome.
- **The garden path, the mat, water, the scent trail, coat buttons, the hose stream:** drawn in
  code.
- **Cracked acorn:** the whole acorn with a crack line drawn over it.
- **Home at dinner time:** the ending is staged on Maple Street with the house, cushion, bowl and
  sack already painted.

## 5. Storyline

### 5.1 Premise

Chowder loves two things: his steel bowl, and what goes in it. One morning, while he naps on his
red cushion, a figure in a trench coat tiptoes out of the garden with the bowl under one arm and
the whole bag of treats over a shoulder.

### 5.2 Area 1 — Find the bowl

1. **Maple Street.** Chowder wakes, barks and gives chase. The thief's sack leaks treats, which is
   why the street is full of them.
2. **The torn sack.** The sack snags and tears; a heap of treats pours out. Chowder cannot run past
   a heap of treats. Squirrels turn up to help themselves. (First hint that squirrels are
   involved.)
3. **The park.** The thief cuts through the park. Squirrels now throw acorns from the walls: they
   are on the thief's side. Chowder finds a tennis-ball launcher in a crate.
4. **The alley.** A dead end. The thief goes over the fence and a gang of squirrels comes back over
   it. Chowder sees them off, but the thief is gone. "Why are squirrels guarding a bowl thief?"

### 5.3 Area 2 — Find the bad guy

5. **Market street.** Chowder follows his nose through the market at golden hour.
6. **The riverside.** The scent runs along the river, over stepping stones, past angry geese.
7. **The squirrels' stash.** A hollow stump crammed with stolen treats and acorns, and two
   buttons off a trench coat. The trail leads on.
8. **The Great Oak.** Chowder corners the thief. The fight knocks the hat off: a squirrel. The coat
   bursts: squirrels, all the way down. Chowder takes back his bowl.
9. **Guard the bowl.** Just when it seems to be over: the bowl is home on its mat, and every
   squirrel in the park comes up the garden path after it. He defends his dinner.
10. **Home.** The squirrels give up. The sack is tipped into the bowl. One small squirrel stays
    behind, looking hungry, and gets one biscuit, pushed over by a black nose. The end.

### 5.4 How the story is told

- **No cutscenes longer than three seconds** and none that take control away without something to
  watch.
- **One line at a time**, in a paper ribbon at the top of the screen, at most twelve words.
- **The world carries the plot:** treats on the ground because the sack leaks; squirrels gradually
  shifting from scavengers to henchmen; buttons on the trail.
- **Tone:** warm, a little dry, never mean. Nobody is hurt. Weapons are toys.
