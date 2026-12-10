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
- **Guard the bowl:** tap a ring to set up a toy, drag Chowder along the path, tap BARK.

The whole story takes about 15 minutes. The pause button has a sound switch, calmer motion, and
left-handed buttons.

Your progress is saved on your device. To install it like an app, use "Add to Home Screen" in your
browser's menu; after that it also works offline.

On a computer: Space jumps, Down slides, arrows move, X punches, B barks, Esc pauses.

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

**The full game is built and live:**

- [x] The first 60 seconds
- [x] Maple Street run
- [x] The torn sack (match-three)
- [x] The park run
- [x] The alley fight (third-person)
- [x] Market street and riverside runs
- [x] The squirrels' stash (match-three with acorns and coat buttons)
- [x] The Great Oak boss and the reveal
- [x] Guard the bowl (tower defence)
- [x] The ending, with a treat count and one to three paws
- [x] Save and resume, pause, sound switch, calmer motion, left-handed buttons, install and offline

Not yet done: nobody has played it on a real phone. Difficulty and thumb reach were tuned with a
robot player and screenshots.

## Development

There is no build step and nothing to install to run the game. Serve the folder that **contains**
this repository, so the game sits under `/Chowder-s-Bowl/` exactly as it does when published:

```bash
cd .. && python3 -m http.server 8765
```

Then open `http://localhost:8765/Chowder-s-Bowl/`.

Add `?stage=match1` (or `run2`, `battle1`, `run3`, `run4`, `match2`, `run5`, `boss`, `defend`,
`end`) to the address to jump to a checkpoint.

**Checks (no browser needed):**

```bash
node tools/check.mjs
```

**Robot playtest** (needs Playwright; plays the whole game at phone size and saves screenshots):

```bash
node tools/playtest.js --out playtest-shots
```

Options: `--portrait` (upright phone), `--stage run2` (start from a checkpoint), `--until boss`
(stop at a checkpoint), `--speed 3` (faster), `--treats 400` (start a stage test with that many
treats), `--plan none` (watch the tower defence without playing), or pass the live address as the
first argument to test the published game.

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
