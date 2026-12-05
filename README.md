# Chowder's Bowl

A short storybook game for your phone, starring Chowder, an all-black cocker spaniel. Someone has
stolen his bowl and his treats. He would like them back.

## Play

**https://spencertownley-sys.github.io/Chowder-s-Bowl/**

Open the link on a phone and turn it sideways. Tap to wake Chowder. That is all the instruction
there is.

- **Running:** right thumb jumps (hold for higher, keep holding to float on his ears), left thumb
  slides.
- **Treat board:** drag a treat onto its neighbour to line up three.
- **Fight:** left thumb moves; FIRE, PUNCH and JUMP on the right. Catch your own tennis balls to
  reload.

Your progress is saved on your device. To install it like an app, use "Add to Home Screen" in your
browser's menu; after that it also works offline.

On a computer: Space jumps, Down slides, arrows move, X punches, Esc pauses.

## Start here (for developers)

| Read | For |
| ---- | --- |
| `CLAUDE.md` | How the project is put together, conventions, build steps |
| `PRD.md` | What we are making and why |
| `GAME_DESIGN.md` | Rules, numbers, the first 60 seconds, every hand-off |
| `ART_AND_STORY_DIRECTION.md` | The look, the story, how the art is made |
| `UI_UX_NOTES.md` | Layout and touch behaviour |
| `DECISIONS.md` | Every judgment call and its reason |
| `planning/index.html` | The original plan (before approval; kept for the record) |

## Status

**First playable slice** (awaiting Gate 2 approval):

- [x] The first 60 seconds
- [x] Maple Street run
- [x] The torn sack (match-three)
- [x] The park run
- [x] The alley fight (third-person)
- [x] Save and resume, pause, sound switch, install and offline
- [ ] Area 2: market street and riverside runs
- [ ] The squirrels' stash (match-three with blockers)
- [ ] The Great Oak boss and the reveal
- [ ] Guard the bowl (tower defence)
- [ ] The ending

## Development

There is no build step and nothing to install to run the game. Serve the folder that **contains**
this repository, so the game sits under `/Chowder-s-Bowl/` exactly as it does when published:

```bash
cd .. && python3 -m http.server 8765
```

Then open `http://localhost:8765/Chowder-s-Bowl/`.

Add `?stage=match1` (or `run2`, `battle1`, `end`) to the address to jump to a checkpoint.

**Checks (no browser needed):**

```bash
node tools/check.mjs
```

**Robot playtest** (needs Playwright; plays the whole game at phone size and saves screenshots):

```bash
node tools/playtest.js --out playtest-shots
```

Options: `--portrait` (upright phone), `--stage run2` (start from a checkpoint), `--speed 3`
(faster), or pass the live address as the first argument to test the published game.

**Rebuilding the art** (needs Python 3 with Pillow, NumPy and SciPy):

```bash
python3 tools/slice_art.py art-src
```

**Publishing:** anything pushed to `main` is published to GitHub Pages by
`.github/workflows/pages.yml`.

## Credits

- Design and code: a solo project, built with AI coding tools.
- Art: painted with Higgsfield; sources in `art-src/`.
- Lettering: Patrick Hand by Patrick Wagesreiter, SIL Open Font License.
- Chowder: himself.
