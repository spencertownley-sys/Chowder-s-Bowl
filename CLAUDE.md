# CLAUDE.md — Chowder's Bowl

Working notes for anyone (human or AI) building this game. Read this first, then `PRD.md`,
`GAME_DESIGN.md`, `ART_AND_STORY_DIRECTION.md` and `UI_UX_NOTES.md`. Judgment calls made along the
way are logged in `DECISIONS.md`: add to it whenever you make one.

---

## Project Overview

**Chowder's Bowl** is a short storybook game for phone browsers. Chowder, an all-black cocker
spaniel, wakes to find a figure in a trench coat making off with his steel bowl and his bag of
treats. The player chases the thief through one continuous painted world.

- **Spine:** a side-scrolling auto-runner (jump on things, slide under things, collect treats).
- **Woven in:** match-three boards, a third-person battle seen from behind Chowder, and a
  tower-defence finale.
- **No menus.** There is no home screen and no level select. Every change of game happens because
  of something in the story.
- **No game over.** Mistakes cost seconds and treats.
- **Ending:** the thief is a stack of squirrels in a trench coat. Keep that hidden until the boss
  reveal.

Live: https://spencertownley-sys.github.io/Chowder-s-Bowl/

## Stack

| Layer      | Choice                                             | Why                                                        |
| ---------- | -------------------------------------------------- | ---------------------------------------------------------- |
| Language   | Plain JavaScript, ES modules                       | No build step; GitHub Pages serves the files as they are.  |
| Rendering  | One `<canvas>`, 2D context                         | Enough for painted sprites; works on every phone browser.  |
| Art        | Higgsfield paintings, sliced into WebP atlases     | Chosen at Gate 1. Sources kept in `art-src/`.              |
| Sound      | Web Audio, synthesised in code                     | No audio files (Gate 1).                                   |
| Saving     | `localStorage`, key `chowders-bowl-save-v1`        | On-device progress, no accounts.                           |
| Offline    | `manifest.webmanifest` + `sw.js` (network first)   | Installable; new versions appear without clearing caches.  |
| Hosting    | GitHub Pages from `main`, under `/Chowder-s-Bowl/` | Static only.                                               |
| Tests      | `node --test`, Playwright robot playtest           | Rules are tested without a browser; the robot plays it all.|

There are **no runtime dependencies** and no `package.json`. Tools need Node 22+, Python 3 with
Pillow, NumPy and SciPy (art slicing only), and Playwright (playtest only).

## File & Folder Structure

```
index.html              The page: one canvas, the font, the manifest link.
manifest.webmanifest    Install details (landscape, relative start_url).
sw.js                   Offline cache. CORE must list every file the game loads.
icons/                  App icons.
assets/
  img/                  Built atlases + atlas.json (made by tools/slice_art.py — do not hand-edit).
  fonts/                Patrick Hand (OFL), bundled so nothing loads from another site.
art-src/                The original paintings from Higgsfield, compressed. Input to the slicer.
src/
  main.js               Boot, the director (story order + checkpoints), pause sheet, frame loop.
  core/
    screen.js           Canvas sizing, safe areas, portrait rotation, touch-to-game coordinates.
    input.js            Pointer and keyboard routing to the current scene.
    assets.js           Loads atlases; draw(ctx, name, x, y, height, options).
    audio.js            Sound effects and music, all synthesised.
    save.js             Load / write / reset the save.
    ui.js               Text, panels, buttons, captions, the treat counter, colours.
    match3.js           Match-three rules. Pure functions, no drawing. Tested.
    util.js             Seeded random numbers, easing.
  data/
    level.js            The runner course, placed by time so the first minute is beat-by-beat.
  scenes/
    run.js              The runner (and the theft, sack spill, alley hand-offs).
    match.js            The match-three board, drawn over the paused runner.
    battle.js           The third-person fight.
    end.js              The closing card.
tests/                  node --test files.
tools/
  slice_art.py          art-src/ -> assets/img/ (keys out the paper, packs atlases).
  playtest.js           A robot plays the whole game in a phone-sized browser and screenshots it.
  check.mjs             Syntax, relative paths, offline list, sprite names, tests.
planning/index.html     The original Gate 1 plan (kept for the record).
PRD.md, GAME_DESIGN.md, ART_AND_STORY_DIRECTION.md, UI_UX_NOTES.md, DECISIONS.md, README.md
```

## Build Steps

Phase 1 (the slice) is done: steps 1 to 6. Phase 2 is steps 7 to 12, to be built hands-off after
Gate 2. After every step: run `node tools/check.mjs`, run the robot playtest, look at its
screenshots, commit, push, and confirm the live link.

### Step 1: Shell and core (done)
Canvas, screen sizing with portrait rotation, input, asset loader, audio, save, UI helpers.

### Step 2: Art pipeline (done)
Chowder reference painting, sprite sheets, props, scenery, backgrounds; `tools/slice_art.py`.

### Step 3: Runner and the first 60 seconds (done)
`src/data/level.js` street course; theft, wake, jump, slide, dig, stomp, crates, planks, zoomies.

### Step 4: Match-three and its hand-off (done)
Rules in `core/match3.js` with tests; board scene; torn-sack spill in and "scoop up" out.

### Step 5: Park run, alley, battle (done)
Faster second run, gear crate, dead-end alley, third-person fight, "to be continued" card.

### Step 6: PWA, pause sheet, robot playtest, publish (done)

### Step 7: Area 2 runner levels
Market street and riverside courses in `src/data/level.js` (split into one function per course).
New hazards: rolling barrels (jump), market awnings (bounce), washing lines (slide), wet paint
(slippery landing). New backgrounds and scenery sheets.

### Step 8: Match-three number 2 — the squirrels' stash
Six treat kinds, acorn blockers that need a match beside them, two goals plus "free the bowl
lid". Same `MatchScene` class with a level description object.

### Step 9: Great Oak run and the boss
Short climb-and-run to the oak. Boss battle in `battle.js` with a boss entity: the trench coat,
three phases, the reveal when the coat comes apart. New toy weapons.

### Step 10: Tower-defence finale
New `src/scenes/defend.js`: one winding path to the bowl, four tower kinds bought with treats,
five waves, Chowder himself as a movable defender.

### Step 11: Ending and tally
Bowl back on its mat, final treat count, a paw rating, "play again".

### Step 12: Tuning and polish
Difficulty passes with the robot and by hand; more animation frames where thin; reduced-motion
and left-handed options on the pause sheet; final checks on the live link.

## Conventions

- **Every path is relative** (`./assets/...`). The site lives under `/Chowder-s-Bowl/`. The check
  script fails on a leading `/`.
- **Game units.** The screen is always 360 units tall and 520 to 860 wide depending on the phone.
  Lay out from `view.W`, `view.H` and `view.safe`; never from pixels.
- **Sprites** are drawn with `draw(ctx, name, x, y, height, opts)`, anchored bottom-centre unless
  told otherwise. Names come from `tools/slice_art.py`.
- **Scenes** are classes with `update(dt)`, `draw(ctx)`, `down/move/up(pointer)`, `key(code, isDown)`
  and an `allowPause` flag. Scenes never start each other; they call the director in `main.js`
  (`dir.go`, `dir.openMatch`, `dir.closeMatch`, `dir.checkpoint`, `dir.restart`).
- **Rules separate from drawing** where it is cheap (match-three is fully separate and tested).
- **Tuning numbers** live at the top of the file that uses them, in capitals, with units.
- **Words on screen** are short, warm and plain. No jargon, no "level 1-2", no "game over".
- **Comments** say why, not what.
- **When you add a file**, add it to `CORE` in `sw.js` (the check script will tell you).
- **Commits** are small and describe the player-visible change.

## Environment Variables

None. There is no server, no keys and no analytics. Higgsfield is used through the assistant's
connector at authoring time only; nothing in the shipped game talks to it.

## Gotchas & Watch-Outs

- **Pages only deploys from `main`.** Work happens on the development branch, then `main` is
  updated to publish.
- **Audio needs a touch first.** The first tap (waking Chowder) unlocks it. Never play sound on
  load.
- **Portrait phones:** the canvas is turned 90 degrees with CSS and touches are remapped in
  `screen.js`. Anything that reads `clientX/clientY` must go through `toGame()`.
- **`setupScreen()` calls its resize callback straight away**, so anything the callback touches
  must already be declared.
- **Chowder is black.** Never put a dark, saturated shape behind the running lane. See the
  readability rules in `ART_AND_STORY_DIRECTION.md` section 3.
- **Generated sheets vary.** After re-rendering art, run the slicer and check its printed count
  of drawings per sheet; then run `node tools/check.mjs`.
- **The thief's identity is a secret** until the boss. No squirrel tail or face on the coat
  figure before then (`art-src/thief_reveal.webp` is kept for the reveal only).
- **The robot playtest is a decent player, not a perfect one.** A few stumbles are normal. A
  timeout or a page error is a failure.
- **Service worker during local testing:** it only registers on https, so localhost never
  serves stale files.

## Out of Scope for This Build

Accounts, servers, analytics, ads, purchases, leaderboards, daily rewards, a hub or level-select
screen, a portrait layout, realistic firearms, audio files, multiplayer, localisation, app-store
builds.
