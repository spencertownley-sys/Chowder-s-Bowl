# Chowder's Bowl — Decisions Log

Every judgment call made while building, with the reason. Items marked **(open at Gate 2)** were
choices made so the slice could be built; all of them were confirmed at Gate 2 (see "Gate 2"
below). Everything decided during the hands-off build of the rest of the game is under "After
Gate 2", just above "Fixes worth remembering".

---

## Gate 1 (plan approval) — 5 December 2026

Answers as given by the owner:

| # | Question | Answer |
| - | -------- | ------ |
| 1 | Art style | Storybook ink and watercolour |
| 2 | Storyline | Replaced by the owner's notes: stolen bowl and treats; squirrels in a trench coat |
| 4 | Orientation | Landscape, two thumbs |
| 5 | Puzzle | Match-three instead of merge |
| 6 | Genres | Per the notes: side-scrolling runner as the spine, match-three, third-person battle, tower-defence finale |
| 7 | Scope | Small: two areas, about 15 minutes, four genres |
| 8 | Failing | No game over; mistakes cost seconds and treats |
| 9 | Reasons to return | None; story only |
| 10 | Chowder | Red collar, steel bowl, his person unnamed |
| 11 | Sound | Made in the browser, no audio files |
| 12 | Publishing | Create `main`; publish the plan and the game from it |
| 13 | Program pack | As in the Smoosh repository, minus the API document |
| 14 | Paid extras | "None: no Higgsfield credits, no analytics" (but see D1) |

## Resolving contradictions in the Gate 1 answers

**D1. Higgsfield is used for all art, although answer 14 said no Higgsfield credits. (open at
Gate 2)**
The written notes said "use higgsfield for all of the art". The notes were the more specific and
more recent instruction, and there is no way to use Higgsfield for all the art without spending
credits, so the notes won. Spend was kept low: 24.5 credits for 18 paintings (balance 511 to 487).
No analytics were added. The remaining art for the full game is estimated at about 25 credits.

**D2. The story follows the notes, not the "Bottomless Bowl" option that was ticked.**
The notes describe a complete, different story. They win.

**D3. The runner is the spine; the other genres are episodes.**
The notes say "mostly a Mario style side scrolling game with temple run/subway surfer style". Read
as: a side-on auto-runner (he runs by himself, like an endless runner) with platformer verbs
(jump on enemies, hit crates, optional high routes).

**D4. "Merge three candy crush style" is built as match-three.**
Answer 5 said match-three instead of merge, and the game named in the notes is a match-three.

**D5. Inspired-by, not copies.**
The games named in the notes are used as genre references only. All characters, art, levels,
names and sounds are original.

## Story and tone

**D6. The thief's identity is hidden until the boss fight.**
The notes say "at the end, the thief is a bunch of squirrels in a trench coat", which is a
reveal. The first thief painting showed a tail and whiskers, so it was re-rendered as a fully
covered figure (one extra painting). The original is kept for the reveal.

**D7. The thief is visible and being chased from the first second. (open at Gate 2)**
The notes say the first levels are about "finding the bowl". A visible thief gives the opening
its hook (something is happening, tap now) and explains the treats on the ground (the sack
leaks). "Finding" is carried by the thief escaping at the end of Area 1, after which Area 2 is a
hunt by scent.

**D8. Squirrels appear from the first minute as scavengers, then as henchmen.**
So the reveal is a surprise that was fairly hinted at, and so the runner has stompable enemies.

**D9. A squirrel skirmish closes Area 1. (open at Gate 2)**
The notes put the big battle at the end. The slice was required to show three genres with
hand-offs, and the fight is the most distinctive, so a short version (squirrels only, no boss)
ends Area 1. It also teaches the battle controls before the boss needs them.

**D10. "Guns and different weapons" are toys. (open at Gate 2)**
A tennis-ball launcher, a bone-a-rang, a squeaky chicken, a garden hose. This keeps the notes'
"big battle with guns and different weapons... punch and jump on the squirrels" while fitting a
storybook about a pet, and it gives a dog twist (he fetches his own ammunition). Nobody is hurt;
squirrels are flattened and scamper off.

**D11. The ending includes a kindness** (Chowder shares one biscuit with a squirrel). Tone.

## Play and feel

**D12. Auto-run with two inputs: right half jumps, left half slides.**
The simplest control that supports platformer verbs on a phone. No on-screen pad in the runner.

**D13. Ear-float.** Holding jump while falling slows the fall. A dog-shaped version of a familiar
platformer move, and it lets later levels ask for more than timing.

**D14. No pits in the runner.** A fall would need a restart point, which fights "no game over".
Obstacles cause stumbles instead.

**D15. A stumble costs up to 3 treats and about one second, with 1.3 s of safety afterwards.**
Enough to sting, not enough to spiral.

**D16. Landing on top of an obstacle is a hop, not a hit.** Near-misses should feel lucky, not
unfair.

**D17. First-use cues slow time to about a third and light up half the screen.** Teaches without
stopping the game or showing a page of instructions.

**D18. If the player does nothing for 6 seconds on the first screen, Chowder wakes by himself.**
Nobody should be stuck on the first screen.

**D19. Run speeds 230 and 262 units per second; street 70 s, park 57 s.** Tuned by robot and by
eye. The robot stumbles 1 to 3 times per run.

**D20. Zoomies last 5 s at 1.6 times speed and smash through obstacles.** The power fantasy
moment; placed at 0:45 so it lands inside the first minute.

**D21. Match-three: 7 by 6 board, 5 kinds, rescue 15 + 15 in 16 moves.** A simulated random player
clears a median of 16 of each in 16 moves, so the goal is fair for someone paying attention.

**D22. Treats from the run buy bonus moves (1 per 60, up to 4).** Links the genres. The first
version gave too many (the robot always had the maximum), so the rate was cut.

**D23. Out of moves: beg for 5 more at a cost of 10 treats, as often as needed.** "No game over"
applied to a puzzle.

**D24. BARK clears squirrels and the best row; fills after 18 treats cleared.** The dog twist and
a comeback tool.

**D25. Spare match moves become tennis balls for the fight.** Another link between genres.

**D26. Battle is lane-style third person:** Chowder moves left and right only; enemies come down
the alley. Full 3D movement is beyond a small scope and worse on two thumbs.

**D27. Fetch-to-reload.** Fired balls bounce back and can be caught. If he is down to one ball, a
spare rolls in every 1.4 s so the player is never empty-handed.

**D28. Treats are health in battle; at zero he is dazed, not defeated.**

**D29. Checkpoints at the start of each part; resuming restores the treats held at that
checkpoint.**

## Look and readability

**D30. Pale world, dark dog.** The full set of rules is in `ART_AND_STORY_DIRECTION.md` section 3.

**D31. Decorative scenery is drawn faint; things to react to are drawn at full strength with a
shadow.** A playtest screenshot showed scenery and obstacles were being confused.

**D32. One sun.** The street background repeats mirrored; its sun is painted out by the slicer so
two never show.

**D33. The title is a sign in the garden,** on screen for the first few seconds, instead of a
title screen.

**D34. Chowder is drawn at a quarter of his painted size** (about 60 units long on a 360-unit
screen). Big enough to love, small enough to see ahead.

## Technology

**D35. Plain JavaScript modules and one canvas; no framework, no build step.** GitHub Pages serves
the repository as it is; a solo developer can open any file and change it.

**D36. Landscape always; an upright phone gets the picture turned sideways** rather than a "please
rotate" screen, which would break "playing within seconds".

**D37. Fixed 360-unit-tall game space, 520 to 860 wide.** One layout for every phone; wider phones
see further ahead.

**D38. All sound synthesised with Web Audio,** including a small looping tune per kind of game.
(Gate 1 answer 11.)

**D39. One bundled font (Patrick Hand, Open Font License).** No request to another site; works
offline.

**D40. Art sources are kept in the repository (`art-src/`, 4.6 MB)** so the atlases can be rebuilt
without paying to re-render. The game itself downloads about 1.5 MB.

**D41. Offline cache is network-first.** Players always get the newest version when online; the
saved copy is only for when there is no connection. Avoids "stuck on an old version".

**D42. Save format is one small JSON object under one key,** versioned in the key name.

**D43. A test hook (`window.__cb`) and `?stage=` address option are left in the published game.**
They let the robot playtest run against the live site. They do nothing unless used.

**D44. Development happens on a branch; `main` is updated to publish.** GitHub Pages for this
repository only accepts deployments from `main` (Gate 1 answer 12 approved creating it).

**D45. Checks run on every push to `main` and on pull requests:** syntax, relative paths, offline
file list, sprite names, rule tests, and the robot playtest.

**D46. Program pack contents:** `PRD.md`, `CLAUDE.md`, `GAME_DESIGN.md`,
`ART_AND_STORY_DIRECTION.md`, `UI_UX_NOTES.md`, `README.md`, plus this log. No API document
(answer 13; and there is no API).

## Gate 2 (first playable build) — 10 December 2026

The owner replied "Approved" to the Gate 2 message, taking all nineteen proposed picks:

1. Higgsfield for the remaining art, up to 40 more credits.
2. Weapons stay toys.
3. The thief stays visible from the first second.
4. The alley skirmish stays, and the boss follows later.
5. Stumbles cost about 5% of the treats carried (at least 3); squirrel bites about 4%, won back by
   beating that squirrel.
6. Run controls stay as they are.
7. Area 2 places: market street at golden hour, the riverside, a stash in a hollow stump, the
   Great Oak.
8. Second match-three with acorn blockers and something to bring to the bottom.
9. Boss in three phases: acorns, wobble and stomp, the reveal and a scramble.
10. Tower defence in the garden: sprinklers, ball launchers, squeaky mines, gnomes; drag Chowder;
    five waves; a squirrel at the bowl takes 10 treats.
11. Ending: the bowl is filled, one biscuit is shared, a treat count and one to three paws, no
    leaderboard.
12. Music stays, with an off switch.
13. An upright phone gets the picture turned on its side.
14. Pause sheet gains "calmer motion" and "swap sides".
15. Painted Chowder is kept as he is.
16. Caption tone stays.
17. About 15 minutes in total.
18. Each finished part goes straight to the live link with no review step.
19. Art sources and the robot's address shortcut stay in the repository and the live game.

## After Gate 2 (hands-off build)

### Area 2 runs

**D47. Area 2 reuses the Area 1 structure:** run, puzzle stop, run, fight. One `RunScene` class
drives both from a small table of areas. Less code, and the second half feels familiar but
harder.

**D48. No thief to chase in Area 2; a scent trail instead.** The thief escaped at the alley, so
green scent curls are drawn ahead of Chowder and the opening line is "The thief got away. His
smell did not." It keeps the "why am I running" answer on screen without bringing the coat back
before the boss.

**D49. Market hazards: rolling barrels, bouncy awnings, carts, bunting.** Barrels roll toward
Chowder (jump them, or smash them by landing on them or with zoomies). Awnings throw him up to a
high arc of treats. "Wet paint" from the plan was dropped: a slippery landing is hard to read on a
phone and hard to be fair about.

**D50. The river is crossed on rafts of three stones, 200 units wide, not single stepping
stones.** Single 84-unit stones were tried first; a floated jump overshot them and it felt like
luck. The wide raft catches both a plain jump and a floated one.

**D51. Falling in the river is a stumble, not a pit.** Chowder wades: one stumble, a splash,
slower going to the far bank. Keeps D14 (no pits, no restarts).

**D52. Geese can be slid under or landed on.** Sliding is the taught answer; landing on one is a
bounce and a honk, for players who jump at everything.

**D53. Stumble cost formula:** `max(3, 5% of treats)`, capped at what he has. Bite: `max(4, 4%)`.
Begging in the puzzle: `max(10, 4%)`. Fixed costs had stopped mattering by Area 2.

**D54. A separate 27-second dash to the Great Oak** sits between the second puzzle and the boss,
at the highest speed in the game and with a dusk tint, so the boss does not start cold from a
puzzle.

### Second match-three

**D55. Coat buttons instead of the "bowl lid".** A dog bowl has no lid, and buttons off a trench
coat point at the thief. Same mechanic: bring them to the bottom row and they drop out.

**D56. Five treat kinds, not six.** A simulated player needed a median of about 50 moves with six
kinds and top-row buttons. Doughnuts replace fish instead of joining them.

**D57. Board 2 numbers:** 5 acorns (two cracks each), 14 doughnuts, 2 buttons starting in the
second row, 22 moves, a squirrel every fourth move. A thinking simulated player finishes in a
median of 17 moves; a random one in 44. Begging covers the gap, so nobody is stuck.

**D58. Acorns crack from a match beside them or a bone-a-rang sweep, never from a swap.** They
cannot be moved at all. Simple to explain in one caption.

### Boss

**D59. The boss is a subclass of the alley fight** (`BossScene extends BattleScene`). Same
controls, ball physics and Chowder; only the enemy and the flow change. The alley fight gained a
few hooks for it.

**D60. Three phases with one clear rule each:** dodge the acorns; jump the stomp and punch while
it is dizzy; chase the one in the hat. The plan's "hit the hat to knock it loose" was dropped: aim
that fine is not possible with a drag-to-move thumb.

**D61. The stomp is telegraphed twice:** a red ring where it will land, and the word "JUMP!" over
Chowder if he is inside it. Walking out of the ring also works.

**D62. The coat can only take 14 hits per dizzy spell.** Without this the robot emptied the whole
second bar in one spell. With it the phase lasts three or four stomps.

**D63. Boss toughness: 36, 54 and 24 hits** for the three bars, after robot runs. The robot (a
sharp shot) wins in about a minute; a person should take closer to two.

**D64. Every hit on the coat shakes out a treat,** and the hat squirrel drops the sack (+40). The
boss should feel like getting the treats back, not like spending them.

**D65. New toys: the garden hose and the big bark.** The hose is 6 seconds of held water that
hurts, shoves and stops acorns. The big bark is a fourth button that fills with hits. The plan's
"crates around the oak" became simple drops: fewer things to aim at.

**D66. No squirrel face before the burst.** In the second phase the coat only wobbles and the
caption says "Something inside is squeaking..."; the hands that hop out of its pockets are just
more squirrels, as in the alley.

### Tower defence

**D67. No new paintings for the garden's contents.** Side-view squirrels, toys and Chowder stand
on the top-down lawn like paper cut-outs. It saved about ten paintings and reads clearly.

**D68. Tap a ring, pick one of four.** No drag-and-drop building, no upgrades, no selling. Four
toys with one word each (shoots, slows, bang!, blocks).

**D69. Chowder's own launcher starts by the bowl for free.** A player who arrives with no treats
still has something, and it shows what a toy does before the first purchase.

**D70. What is left is the score.** Toys cost treats and treats are the final count, so building
is a real choice. Balanced so that playing properly ends about level (400 treats in, about 370
out) and ignoring it loses about half.

**D71. Chowder bites lightly (1 hit every 0.35 s).** At first he bit hard enough to win alone
while standing still, which made the toys pointless.

**D72. The one in the hat kicks gnomes over.** Otherwise a wall of gnomes trivialises the last
wave.

**D73. Squirrels come in five waves of 8, 11, 17, 21 and 25,** with a 7-second breather. Runners
(3 hits), scouts (2, fast), big ones (10, slow), the hat (80).

**D74. The cut to home is a caption, not a run.** "Home! The bowl is back on its mat." A third
run home was cut to keep the game near 15 minutes.

### Ending and extras

**D75. The ending is staged on Maple Street with art already painted.** The sack is tipped into
the bowl rather than a hand filling it: the person stays unnamed and unseen, as chosen at Gate 1.

**D76. Paw rating: 1 paw always, 2 from 350 treats, 3 from 650.** The robot, a careful player,
finishes a full run with about 850 treats and 12 stumbles; three paws is set at about three
quarters of that. The card says what the next paw needs.

**D77. A personal best is kept on the device** ("Best before today"). Not a leaderboard, not a
reason-to-return system; one number.

**D78. "Swap sides" is worded "Buttons: left-handed / right-handed"** on the pause sheet. In the
puzzle the whole layout mirrors, so the BARK button stays under the busy thumb.

**D79. "Calmer motion" removes screen shake, the page-turn squeeze between scenes, and speed
lines.** There is no slow motion in the game to remove.

**D80. Three more tunes** (boss, garden, home), made the same way as the first three.

**D81. Art spend after Gate 2: 7.5 credits for seven paintings** (market, river, oak arena,
garden, one prop sheet, one scenery sheet, one boss sheet), against an allowance of 40.

## Fixes worth remembering

- The game failed to start because the screen set-up called its resize callback before later
  variables existed. Declarations were moved above it.
- White paper trapped between Chowder's legs was left opaque by the slicer; a per-sheet threshold
  for enclosed gaps fixed it.
- The first Chowder pose sheet had no collar; it was re-rendered with the collar stated for every
  pose.
- The treat icon overlapped the tally on the closing card; the icon is now placed from the
  measured width of the text.
- The second puzzle's test failed because the test's player always took the first move it found
  (top-left), so buttons on the right never fell. The test now picks moves at random.
- The offline list missed the four new background pictures; the check script caught it.
- The end card showed one paw for 612 treats in a test, because the rating was worked out before
  the test set the treats. It is now worked out when the card appears.
