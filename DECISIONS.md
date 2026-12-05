# Chowder's Bowl — Decisions Log

Every judgment call made while building, with the reason. Newest sections at the bottom. Items
marked **(open at Gate 2)** are choices made so the slice could be built; they are listed again in
the Gate 2 message and can still be changed cheaply.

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

## Fixes worth remembering

- The game failed to start because the screen set-up called its resize callback before later
  variables existed. Declarations were moved above it.
- White paper trapped between Chowder's legs was left opaque by the slicer; a per-sheet threshold
  for enclosed gaps fixed it.
- The first Chowder pose sheet had no collar; it was re-rendered with the collar stated for every
  pose.
- The treat icon overlapped the tally on the closing card; the icon is now placed from the
  measured width of the text.
