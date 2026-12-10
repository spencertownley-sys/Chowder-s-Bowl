# Chowder's Bowl — Game Design

How the game plays, in enough detail to build it. Everything described here is built and live.
Numbers are the current values in the code; tuning changes are logged in `DECISIONS.md`.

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

| # | Part | Kind of game | Length | Checkpoint |
| - | ---- | ------------ | ------ | ---------- |
|   | **Area 1 — Find the bowl** | | | |
| 1 | Maple Street | Runner | 70 s | `run1` |
| 2 | The torn sack | Match-three | 1 to 2 min | `match1` |
| 3 | The park | Runner (faster) | 57 s | `run2` |
| 4 | The dead-end alley | Third-person battle (skirmish) | 1 to 2 min | `battle1` |
|   | **Area 2 — Find the bad guy** | | | |
| 5 | Market street | Runner (barrels, awnings, carts) | 62 s | `run3` |
| 6 | The riverside | Runner (rafts, geese; the hardest) | 59 s | `run4` |
| 7 | The squirrels' stash | Match-three (acorns, coat buttons) | 2 min | `match2` |
| 8 | The dash to the Great Oak | Runner (short, fastest) | 27 s | `run5` |
| 9 | The Great Oak | Boss battle and the reveal | 1.5 to 3 min | `boss` |
| 10 | Guard the bowl | Tower defence | 2 to 3 min | `defend` |
| 11 | Home | Ending and tally | 15 s | `end` |

**Checkpoints** are saved at the start of each part. Reopening the page resumes at the start of the
part the player was in, with the treats they had at that checkpoint.

## 3. Hand-offs: Why Each Change of Game Happens

This is the rule the whole design hangs on: the player never chooses a mode. The world changes
around Chowder for a reason, the camera never cuts to a menu, and control comes back within about
two seconds.

| From | To | What happens in the world |
| ---- | -- | ------------------------- |
| Page load | Runner | Chowder is asleep on his cushion; the thief tiptoes past. Tap: he barks and runs. |
| Runner | Match-three | The thief's sack snags on a branch and tears. Treats pour into a heap on the path. Chowder skids to a stop; the heap settles into a grid. |
| Match-three | Runner | The goals are met; Chowder scoops up the treats, the thief is seen ducking into the park, and the run resumes faster. |
| Runner | Battle | Chowder smashes a crate and comes out wearing a tennis-ball launcher. The path ends in a walled alley; the thief goes over the fence, and squirrels pour back over it. The camera swings round behind Chowder. |
| Battle | Runner (Area 2) | The squirrels scatter. The thief is gone but his smell is not: Chowder puts his nose down and follows a scent trail into the market. |
| Runner | Match-three 2 | The trail ends at a hollow stump crammed with stolen treats, acorns and two coat buttons. Chowder digs in. |
| Match-three 2 | Runner | The coat buttons drop out of the board: the trail leads to the Great Oak, and dusk is falling. |
| Runner | Boss battle | Chowder corners the thief under the oak. The thief turns to fight; the camera swings behind Chowder again. |
| Boss battle | Tower defence | The coat bursts: squirrels. The one in the hat drops the bowl and the sack. Cut to home: the bowl is on its mat, and every squirrel in the park is at the garden gate. The camera looks down on the garden. |
| Tower defence | Ending | The squirrels give up. The bowl is filled; one small squirrel gets one biscuit. |

## 4. The Runner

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
| Rolling barrels (market) | Jump them; land on one or hit it in zoomies and it smashes into treats | |
| Stall awnings (market) | Land on one for a big bounce up to a high arc of treats | |
| Carts, bunting (market) | Jump the cart, slide under the bunting | |
| Rafts of stepping stones (river) | Jump from the bank to the raft; hold to float if the gap is long | Ear-float |
| Geese (river) | They fly in low: slide under, or land on one for a honk and a bounce | |
| The scent trail (all of Area 2) | Green curls drawn ahead of Chowder: there is no thief to chase, so the smell leads | Nose |

There are **no pits** and nothing that ends the run. Missing a raft means wading: one stumble, a
splash, and slower going until the far bank.

### 4.3 Failing

Hitting an obstacle is a **stumble**: Chowder yelps, drops about 5% of the treats he is carrying
(never fewer than 3; they scatter and are gone), slows for about a second, and cannot be hit again
for 1.3 s. A fixed cost stopped mattering once he was carrying hundreds, so it grows with the pile. That is the whole penalty. The
thief stays a fixed distance ahead on screen, so the chase always feels alive but is never lost.

### 4.4 The first 60 seconds, beat by beat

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
- **Market street (285 units/s):** rolling barrels coming the other way, awnings that bounce him,
  carts and bunting in jump-then-slide pairs.
- **Riverside (300):** two ponds crossed on rafts (the second needs two hops), geese that fly in
  low, and the tightest obstacle chains in the game.
- **The dash to the Great Oak (305):** a 27-second sprint at dusk that mixes everything, then the
  thief.

Target for an average first-time player: 3 to 6 stumbles per run. The robot playtest stumbles
about a dozen times over the whole game, which is about right for a careful player.

## 5. Match-Three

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

### 5.4 Match-three 2: the squirrels' stash

The same board with three changes (board 2 in `src/scenes/match.js`):

- **Doughnuts** replace fish. Still five kinds: a sixth made the board too slow to finish.
- **Acorns** (5) sit in the board. They do not match and cannot be swapped. A match right beside
  one, or a bone-a-rang sweep across it, cracks it; a second cracks it open.
- **Coat buttons** (2) start in the second row and cannot be matched. Clear treats from under them
  and they sink; one that reaches the bottom row drops out of the board.

Goals: 14 doughnuts, all 5 acorns, both buttons, in 22 moves. A squirrel hops on every fourth
move. Begging costs 10 treats or 4% of the pile, whichever is more.

## 6. Third-Person Battle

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
- **Treats are health.** A squirrel that reaches Chowder bites, grabs about 4% of his treats (at
  least 4) and runs for the fence. Knock it down before it gets there to take them back.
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

### 6.4 The boss at the Great Oak

`src/scenes/boss.js`, built on the alley fight. Same controls, one big figure in a trench coat,
three bars at the top of the screen:

1. **The coat fights back** (36 hits). It shuffles side to side and flings acorns: a spread of
   three around Chowder (jump), and every third volley a wall with one gap (find the gap or jump).
   Squirrel "hands" hop out of its pockets to be punched. Every hit shakes a treat out of it.
2. **The coat wobbles** (54 hits). It throws once, then crouches and leaps at Chowder. A red ring
   shows where it will land, and "JUMP!" flashes if he is inside it. After landing it is dizzy for
   2.4 s and within reach: a punch counts double and landing on it counts four. It shakes itself
   awake after 14 hits in one spell.
3. **The reveal.** The coat bursts: a stack of squirrels, for one frozen second, then a scramble.
   The one in the hat (24 hits) weaves, throws acorns in pairs and dashes in to bite. Beat him and
   he drops the bowl and the sack (+40 treats).

New toys: the **garden hose** (dropped when the coat first wobbles; hold FIRE for 6 seconds of
water that hurts, shoves and stops acorns) and the **big bark** (a fourth button that fills as
hits land, 14 to fill; one tap hits everything on the field and clears the acorns in the air).

## 7. Tower Defence: Guard the Bowl

"Just when you think it is over": Chowder is home, the bowl is back on its mat, and every squirrel
in the park is coming up the garden path. `src/scenes/defend.js`.

- **View:** looking down on the garden. One winding path from the gate to the bowl.
- **Currency:** the treats collected over the whole game. This is what all that collecting was
  for, and what is left at the end is the final score.
- **Toys** (tap one of seven rings, pick one of four):

  | Toy | Cost | What it does |
  | --- | ---- | ------------ |
  | Tennis-ball launcher | 60 | Shoots the squirrel furthest along, every 0.7 s |
  | Sprinkler | 45 | Squirrels in its circle run at half speed |
  | Squeaky chicken | 25 | Sits on the path; the first squirrel to reach it sets off a squeak that hurts and stuns everything near, then it is gone |
  | Garden gnome | 40 | Stands on the path and blocks it until it is gnawed down |

  Chowder's own launcher is set down by the bowl for free, so nobody starts with nothing.
- **Chowder** is on the lawn too: touch or drag anywhere and he runs to the nearest bit of path
  and bites whatever is in reach. **BARK** (every 12 s) stuns every squirrel and shoves them back.
- **Squirrels:** runners, quick scouts, big ones carrying acorns, and in the last wave the one in
  the hat, who kicks gnomes over.
- **Five waves**, a 7-second breather between them. A squirrel that reaches the bowl carries off
  10 treats (the one in the hat, 30) rather than ending the game.
- **Balance** (robot, starting with 400 treats): building and biting ends with about 370; standing
  still ends with about 200.
- **Length:** 2 to 3 minutes.

## 7b. The Ending

`src/scenes/end.js`. Back on Maple Street: the sack is tipped into the bowl, one small squirrel
stays behind, Chowder nudges one biscuit across, and then the card: treats in the bowl, and one to
three paws (2 paws from 350 treats, 3 from 650; the robot player finishes with about 850). A tap skips the story to the card. "Play again"
starts the story over. The best count is kept on the device; there is no leaderboard.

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
{ stage, treats, balls, sound, calm, lefty, best, finished }
```

`stage` is the checkpoint name from the table in section 2. "Start the story again" on the pause
sheet clears everything except the three settings and the best count, and asks for a second tap
first.

## 10. Testing

- `node tools/check.mjs` — syntax, relative paths, offline list, sprite names, rule tests.
- `node tools/playtest.js` — a robot plays the whole game at phone size, screenshots every change
  of scene and fails on any page error. Add `--portrait` to test an upright phone, `--stage` to
  start from a checkpoint, `--treats` to start a stage test with a set number of treats, and
  `--plan none` to watch the tower defence without playing it.
- Every new part gets robot support in `tools/playtest.js` in the same commit.
