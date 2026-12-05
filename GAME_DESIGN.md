# Chowder's Bowl — Game Design

How the game plays, in enough detail to build it. Sections marked **(built)** are in the first
playable slice. Sections marked **(planned)** are the design for the rest of the game, to be built
after Gate 2. Numbers are starting values; tuning changes are logged in `DECISIONS.md`.

---

## 1. The Game in One Paragraph

Someone in a trench coat steals Chowder's steel bowl and his bag of treats while he naps. Chowder
gives chase. Most of the game is a side-scrolling run through one long painted world: jump on
things, slide under things, sniff out buried treats, and build up to zoomies. When the story
calls for it, the same world becomes a match-three board (sorting spilled treats), a third-person
fight seen from behind Chowder (squirrels, toy weapons), and finally a tower-defence stand at the
bowl. There are no menus between them. At the end the thief is unmasked: a stack of squirrels in
a coat.

## 2. Structure

About 15 minutes for a first-time player. Two areas, played in order, no branching.

| # | Part | Kind of game | Length | In the slice? |
| - | ---- | ------------ | ------ | ------------- |
|   | **Area 1 — Find the bowl** | | | |
| 1 | Maple Street | Runner | 70 s | Yes |
| 2 | The torn sack | Match-three | 1 to 2 min | Yes |
| 3 | The park | Runner (faster) | 57 s | Yes |
| 4 | The dead-end alley | Third-person battle (skirmish) | 1 to 2 min | Yes |
|   | **Area 2 — Find the bad guy** | | | |
| 5 | Market street | Runner (new hazards) | 75 s | Planned |
| 6 | The riverside | Runner (hardest) | 75 s | Planned |
| 7 | The squirrels' stash | Match-three (blockers) | 2 min | Planned |
| 8 | The Great Oak | Short runner, then boss battle and the reveal | 3 min | Planned |
| 9 | Guard the bowl | Tower defence | 3 min | Planned |
| 10 | Home | Ending and tally | 20 s | Planned |

**Checkpoints** are saved at the start of each part. Reopening the page resumes at the start of the
part the player was in, with the treats they had at that checkpoint.

## 3. Hand-offs: Why Each Change of Game Happens

This is the rule the whole design hangs on: the player never chooses a mode. The world changes
around Chowder for a reason, the camera never cuts to a menu, and control comes back within about
two seconds.

| From | To | What happens in the world | Built? |
| ---- | -- | ------------------------- | ------ |
| Page load | Runner | Chowder is asleep on his cushion; the thief tiptoes past. Tap: he barks and runs. | Yes |
| Runner | Match-three | The thief's sack snags on a branch and tears. Treats pour into a heap on the path. Chowder skids to a stop; the heap settles into a grid. | Yes |
| Match-three | Runner | The goals are met; Chowder scoops up the treats, the thief is seen ducking into the park, and the run resumes faster. | Yes |
| Runner | Battle | Chowder smashes a crate and comes out wearing a tennis-ball launcher. The path ends in a walled alley; the thief goes over the fence, and squirrels pour back over it. The camera swings round behind Chowder. | Yes |
| Battle | Runner (Area 2) | The squirrels scatter; one drops a market-stall ticket. Chowder picks up the scent and runs. | Planned |
| Runner | Match-three 2 | The trail ends at a hollow stump crammed with stolen treats and acorns. Chowder digs in. | Planned |
| Match-three 2 | Runner | The last match uncovers the bowl's lid and a trail of coat buttons leading to the Great Oak. | Planned |
| Runner | Boss battle | Chowder corners the thief under the oak. The camera swings behind him again. | Planned |
| Boss battle | Tower defence | The coat falls apart: squirrels. Chowder grabs his bowl and bolts home; every squirrel in the park follows. He drops the bowl on its mat and turns to defend it. The camera lifts to look down on the yard. | Planned |
| Tower defence | Ending | The last squirrel gives up. Dinner. | Planned |

## 4. The Runner (built)

### 4.1 Controls

Chowder runs on his own. Two thumbs:

- **Right half of the screen: jump.** Hold longer to jump higher. **Hold while falling and his
  ears spread: he floats** (slower fall), which is how long gaps and sprinklers are crossed.
- **Left half: slide.** In the air it is a fast drop instead.
- Keyboard for testing: Space / Up / W to jump, Down / S to slide, Esc or P to pause.

Forgiveness built in: a jump pressed up to 0.13 s early still happens on landing; a jump pressed
up to 0.1 s after leaving a ledge still counts; hit boxes are smaller than the drawings; landing
**on top of** an obstacle is a little hop, not a hit.

### 4.2 Things on the course

| Thing | What the player does | Dog twist |
| ----- | -------------------- | --------- |
| Hurdles, hydrants, bins, gnomes, hedges, walls | Jump | Landing on top is a hop |
| Laundry lines, low branches | Slide under | His ears flatten |
| Sprinklers | Jump and ear-float across the spray | Ear-float |
| Squirrels on the path | Jump on them for treats and a bounce; chains build a combo | They are the story's henchmen |
| Squirrels on walls | They bowl acorns; jump the acorn or stomp the thrower | |
| Scent curls over a mound | Slide across it to dig up a burst of treats | Nose and digging |
| Treat crates | Jump up into them | |
| Planks and awnings | Optional high road with more treats | |
| Zoomies tag | 5 seconds of zoomies: 1.6 times the speed, smash through obstacles, treats fly to him | Zoomies |
| Puddles | Harmless splash | |

There are **no pits** and nothing that ends the run.

### 4.3 Failing

Hitting an obstacle is a **stumble**: Chowder yelps, drops up to 3 treats (they scatter and are
gone), slows for about a second, and cannot be hit again for 1.3 s. That is the whole penalty. The
thief stays a fixed distance ahead on screen, so the chase always feels alive but is never lost.

### 4.4 The first 60 seconds, beat by beat (built)

| Time | What happens | What it teaches |
| ---- | ------------ | --------------- |
| 0:00 | The page opens on the garden. Chowder is asleep on a red cushion. A figure in a trench coat tiptoes past with a steel bowl and a sack. One line: "Someone is sneaking off with Chowder's bowl..." and a hint: "Tap to wake Chowder!" The title is painted on a wooden sign in the garden, not on a title screen. | Tap anywhere |
| 0:01 to 0:04 | Tap (or wait 6 s): Chowder leaps up and barks; the thief jumps and bolts; Chowder runs. | You are playing |
| 0:05 | A trail of treats along the path. | Collecting feels good |
| 0:09 | First hurdle. Time slows, the right side of the screen glows: "JUMP". An arc of treats shows the path of the jump. | Jump |
| 0:11 | A hydrant, no hint. | Jump again, unaided |
| 0:14 | A laundry line. Time slows, the left side glows: "SLIDE". | Slide |
| 0:17 | Another laundry line, no hint. | |
| 0:19 | Scent curls over a mound: "DIG". Sliding across it throws up a fountain of treats. | Nose and digging |
| 0:22 | A squirrel on the path with an arc of treats over it. | Stomp |
| 0:28 | Treat crates overhead. | Jump into things |
| 0:31 | Planks: a high road. | Optional routes |
| 0:36 | A mix of what has been learned, closer together. | Combining |
| 0:45 | A glowing tag: zoomies. Five seconds of smashing through everything. | Zoomies |
| 0:50 to 0:60 | The street tightens: jump-slide pairs, two squirrels in a row. | The real game |
| 1:10 | The sack tears. | First hand-off |

### 4.5 Difficulty curve

- **Maple Street (230 units/s):** one idea at a time, at least 1.2 s between obstacles after the
  tutorial beats.
- **The park (262 units/s):** pairs and triples 0.8 to 1.0 s apart, sprinklers that need the
  ear-float, squirrels that throw acorns from walls.
- **Market street (planned, 285):** rolling barrels, awnings that bounce him, moving carts.
- **Riverside (planned, 300):** stepping stones (floating matters), geese that swoop (slide),
  obstacle chains 0.65 s apart. The hardest running in the game.

Target for an average first-time player: 3 to 6 stumbles per run. The robot playtest stumbles 1
to 3 times per run at present, which is about right for a careful player.

## 5. Match-Three (built: the torn sack)

### 5.1 Rules

- A 7 by 6 board of five kinds of treat (bone, bacon, cheese, paw biscuit, fish).
- Drag a treat onto its neighbour (or tap one, then the other). If that makes a line of three or
  more, they clear, everything above falls, and new treats drop in. If not, they swap back.
- **Four in a line** leaves a **bone-a-rang**, which clears its whole row or column when matched.
- **Five in a line, or an L or T**, leaves a **tennis ball**. Swap it with any treat and Chowder
  fetches every treat of that kind.
- The board never starts with a match and is reshuffled if no move exists.

### 5.2 Goal and moves

- Rescue **15 bones and 15 bacon** in **16 moves**. One bonus move for every 60 treats collected
  on the run, up to 4. (Collecting well on the run makes the puzzle kinder: the genres feed each
  other.)
- Tuned by simulation: a player choosing moves at random averages 16 of each goal kind in 16
  moves, so a player paying attention wins comfortably but not thoughtlessly.

### 5.3 Dog twists

- **Squirrels.** Every 3 moves a squirrel hops onto a tile and sits on it. That tile cannot move.
  If it is still there 3 moves later it runs off with 4 of Chowder's treats. Make a match that
  includes its tile (the treat under it still counts), or sweep it with a bone-a-rang, to shoo it.
- **BARK.** Clearing treats fills a bark meter (18 treats). Tap BARK: every squirrel is blown off
  the board and the best row is cleared.
- **Sniff.** After 5 seconds without a move, a scent trail drifts from Chowder's nose to a good
  move.
- **Begging.** Out of moves? Chowder does his best begging face: 5 more moves for 10 treats. This
  can be repeated; there is no losing.
- Spare moves at the end become extra tennis balls for the fight that follows.

### 5.4 Match-three 2: the squirrels' stash (planned)

Six treat kinds (adds the doughnut). **Acorns** sit in the board and do not match; clear a match
beside one twice to crack it. Three squirrels at a time. Goal: 20 doughnuts, crack 8 acorns, and
bring the **bowl lid** from the top row to the bottom in 22 moves.

## 6. Third-Person Battle (built: the alley skirmish)

### 6.1 View and controls

Seen from behind Chowder, looking down a walled alley. Squirrels come from the far fence toward
the camera.

- **Left thumb:** drag anywhere on the left half to move left and right.
- **FIRE (hold):** the tennis-ball launcher on his back.
- **PUNCH:** a paw swipe for squirrels that get close.
- **JUMP:** hop over rolling acorns; landing on a squirrel flattens it.
- Keyboard: arrows / A D to move, Space to fire, X or K to punch, Up or W to jump.

### 6.2 Dog twists

- **Fetch to reload.** There are 6 tennis balls (more if moves were left over in the match-three).
  Fired balls bounce back down the alley. Move under one to catch it: "Fetch!" A missed ball is lost,
  but when he is down to his last ball a spare rolls in every second and a half, so he is never
  left with nothing. Shooting well means playing fetch with yourself.
- **Treats are health.** A squirrel that reaches Chowder bites, grabs 4 treats and runs for the
  fence. Knock it down before it gets there to take them back.
- **No game over.** At zero treats Chowder is dazed for a moment and carries on.
- **Toy weapons only.** Squirrels on the fence drop pick-ups when knocked off: the **squeaky
  chicken** (thrown; a squeak that flattens everything near it) and the **bone-a-rang** (three
  throws that curve across the alley and back).

### 6.3 Enemies and waves

| Enemy | Behaviour | Hits to beat |
| ----- | --------- | ------------ |
| Runner squirrel | Zigzags down the alley, bites, steals, flees | 1 |
| Acorn thrower | Stays back and bowls acorns that must be jumped | 2 |

Three waves, each introduced by one line of text: runners only; runners with throwers; everything
at once, faster.

### 6.4 The boss at the Great Oak (planned)

The figure in the coat, three phases, about 3 minutes:

1. **The coat fights back.** Arms fling acorns in spreads; "hands" (squirrels) leap out and run at
   Chowder. Tennis balls stagger the coat.
2. **The coat wobbles.** It lurches side to side and stomps, sending a shock ripple to jump. Hit
   the hat to knock it loose.
3. **The reveal.** The hat comes off: a squirrel. The coat splits and the whole stack tumbles out.
   A scramble fight against all of them with every weapon available.

New toy weapons for the boss, found in crates around the oak: the **garden hose** (a short-range
stream that pushes squirrels back), the **squeaky chicken** and the **bone-a-rang** from before,
and the **big bark** (charges as squirrels are beaten; clears the screen).

## 7. Tower Defence: Guard the Bowl (planned)

"Just when you think it is over": Chowder is home, the bowl is back on its mat, and every squirrel
in the park is coming up the garden path.

- **View:** looking down on the garden. One winding path from the gate to the bowl.
- **Currency:** the treats collected over the whole game. This is what all that collecting was
  for.
- **Defences** (tap a marked spot, pick one of four):
  - **Sprinkler:** slows squirrels in its circle.
  - **Tennis-ball launcher:** shoots the nearest squirrel.
  - **Squeaky toy mine:** one loud squeak, then it needs rebuilding.
  - **Garden gnome:** blocks the path until it is knocked over.
- **Chowder** is on the field too: drag him anywhere on the path. He bites whatever reaches him,
  and BARK (on a timer) stuns everything on screen.
- **Five waves**, the last led by the squirrel in the hat. A squirrel that reaches the bowl
  carries off 10 treats rather than ending the game; the tally at the end counts what is left.
- **Length:** about 3 minutes.

## 8. Treats: the One Number

Treats are the only counter in the game and they tie the genres together:

- Collected on runs.
- Bonus moves in match-three; the price of begging.
- Health in battles.
- Currency in tower defence.
- The final tally and paw rating at the end.

## 9. Saving

`localStorage` key `chowders-bowl-save-v1`:

```
{ stage, treats, balls, sound, best, finished }
```

`stage` is the checkpoint name (`run1`, `match1`, `run2`, `battle1`, `end`, and later parts).
"Start the story again" on the pause sheet clears everything except the sound setting, and asks
for a second tap first.

## 10. Testing

- `node tools/check.mjs` — syntax, relative paths, offline list, sprite names, rule tests.
- `node tools/playtest.js` — a robot plays the whole game at phone size, screenshots every change
  of scene and fails on any page error. Add `--portrait` to test an upright phone, `--stage` to
  start from a checkpoint.
- Every new part gets robot support in `tools/playtest.js` in the same commit.
