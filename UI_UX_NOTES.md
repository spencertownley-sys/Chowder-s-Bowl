# Chowder's Bowl — UI/UX Design Notes

How the game is laid out and how it responds to touch. For rules and numbers see
`GAME_DESIGN.md`; for the look see `ART_AND_STORY_DIRECTION.md`.

---

## 1. Design Philosophy

1. **The first screen is the game.** No title screen, no "Play" button, no loading tips. The
   title is a wooden sign standing in Chowder's garden.
2. **There is nowhere to go but forward.** No hub, no map, no level select. The only sheet that
   ever covers the game is Pause.
3. **Two thumbs, big targets.** Landscape, held like a controller. Nothing important sits in the
   middle of the screen where thumbs do not reach, and nothing sits under a thumb that the player
   needs to see.
4. **Teach at the moment of need.** One word, one glowing region, the world slowed for a breath.
   Never a tutorial page.
5. **The interface is part of the picture book.** Cream paper panels, ink outlines, hand
   lettering.
6. **Kind failure.** No "Game Over", no red crosses, no lives. Chowder yelps, shakes it off and
   carries on.

## 2. Design System

| Token | Value | Use |
| ----- | ----- | --- |
| Ink | `#2b2a33` | Outlines, text |
| Paper | `#fbf5e6` | Panels, captions, letterbox bars, page background |
| Collar red | `#d8433b` | The one accent: tallies, the thing to press next |
| Slate | `#56617a` | Secondary text |
| Butter | `#fff3c4` | Primary button fill |
| Font | Patrick Hand, bundled | Everything. Sizes in game units: 34 title, 24 tally, 20 buttons, 18 to 19 captions, 14 small print |
| Panel | Paper fill, 2-unit ink outline, corner radius 14 to 18, soft drop shadow | Counters, captions, sheets |
| Round button | Circle, ink outline, pastel fill, label inside | Battle controls, BARK |
| Touch target | At least 44 by 44 CSS pixels, usually far more | Run controls are half the screen each |
| Game units | Screen is 360 units tall, 520 to 860 wide | All layout |

**Safe areas.** The treat counter and pause button move inward by the phone's notch and
rounded-corner insets. On screens wider than 860 units or narrower than 520, paper-coloured bars
fill the remainder.

**Orientation.** The game is landscape. On a touch device held upright, the whole picture is
turned on its side so it still fills the screen; the player simply turns the phone. There is no
"please rotate" screen to dismiss.

## 3. Screen-by-Screen Descriptions

### Screen: The garden (first screen)

- Chowder asleep on a red cushion at the left; his house behind; the thief tiptoeing right.
- The title sign stands in the garden at the right edge.
- Caption ribbon, top centre: "Someone is sneaking off with Chowder's bowl..."
- Hint, mid screen: "Tap to wake Chowder!" (pulses).
- Treat counter top-left (0), pause button top-right.
- A tap anywhere wakes him. If nothing is tapped for 6 seconds he wakes on his own (the bowl
  clangs).

### Screen: The run

```
+--------------------------------------------------------------------------+
| (bone) 157                    [ caption ribbon ]                    (||) |
|                                                                          |
|                                                    pale scenery          |
|                                                                thief ->  |
|          Chowder ->        treats . . .     [obstacle]                   |
|==========================================================================|
|  SLIDE (left half)                                   JUMP (right half)   |
+--------------------------------------------------------------------------+
```

- Chowder sits about a quarter of the way in from the left, so the player sees well ahead.
- "SLIDE" and "JUMP" are printed faintly in the earth at the bottom corners for the first run and
  fade once each has been used a few times.
- First-use cues: the relevant half glows, a big word appears ("JUMP", "SLIDE", "DIG"), time slows
  to about a third until the player acts or the moment passes.
- Feedback: treats pop into the counter (it bounces), dust on landing, a yelp and scattered treats
  on a stumble, speed lines and a warm tint during zoomies.

### Screen: The treat board (match-three)

- The run freezes behind a paper wash; the heap of treats tumbles into a 7 by 6 grid in the middle
  of the screen.
- Left: a goal card ("Rescue": bone 15, bacon 15; "Moves": 16). Below it stands Chowder, watching.
- Right: the round BARK button, which fills like a meter and pulses when ready.
- Drag a treat onto its neighbour, or tap one then the other. A swap that makes no match slides
  back with a soft "nope".
- Squirrels hop onto tiles; a small tally above BARK shows how many are sitting on the board.
- A sniff trail from Chowder's nose points to a move after 5 seconds of waiting.
- Out of moves: a small card, Chowder begging, "5 more moves for 10 treats".
- Finish: goals tick, spare moves fly off as tennis balls, the board scoops away and the run
  resumes.

### Screen: The fight (third-person)

- Chowder from behind, bottom centre. The alley recedes to a fence.
- Left: a movement ring appears wherever the left thumb lands ("Drag here to move" the first
  time).
- Right: FIRE (large, bottom-right corner), PUNCH (left of it), JUMP (above it).
- Top-left: treats (health); under it a row of tennis-ball pips (ammunition).
- Top centre: three dots for the three waves, and one-line captions.
- A dashed ring on the ground shows where a returning ball will land.
- When a special toy is picked up, FIRE shows its picture and how many throws are left.

### Screen: Pause sheet

- Paper wash over the frozen game. "Paused".
- Three buttons, stacked: **Keep playing** (butter) · **Sound: on/off** · **Start the story
  again** (asks "Tap again to start over" before doing it).
- Small print: "Your progress is saved on this device."
- Also opens by itself when the page is hidden (a call, a switch of app).

### Screen: The closing card (slice only)

- "To be continued...", two lines of story, the treat tally in red, "Play again from the start".
- In the full game this is replaced by the ending scene and final tally.

### Screen: Guard the bowl (planned)

- The garden from above; the bowl on its mat at the left; the path winding in from the gate.
- Marked build spots along the path. Tap one: four choices fan out with their prices in treats.
- Chowder can be dragged along the path. BARK button bottom-right on a timer.
- Top-left: treats (the same counter as ever). Top centre: wave dots.

## 4. Navigation Structure

```
Page opens
   |
   v
[ The story, start to finish, one continuous scene ]  <----+
   |          ^                                           |
   | pause    | keep playing                              |
   v          |                                           |
[ Pause sheet ] -- start the story again -----------------+
   |
   (end of story)
   v
[ Ending ] -- play again --------------------------------> start
```

That is all of it. There is no other screen.

## 5. Key Interaction Patterns

- **Tap, hold, drag.** No double taps, no long-press menus, no pinches, no swipes that could be
  mistaken for a browser gesture. The page has scrolling, zooming, text selection and the
  long-press callout switched off.
- **Hold matters in the run** (higher jump, ear-float) and for FIRE. Everything else acts on touch
  down, not on release, so it feels immediate.
- **Multi-touch:** each finger is tracked separately, so sliding with the left thumb while the
  right is still down works.
- **Buffered input:** a jump pressed just before landing is remembered.
- **Captions never block input** and disappear by themselves.
- **Resuming:** reopening the page shows the scene at the last checkpoint, already running after a
  short beat. No "Continue?" prompt.

## 6. Accessibility Notes

- All text is at least 14 game units (about 14 CSS pixels on the smallest phones) and dark ink on
  cream paper.
- Match-three treats differ in **shape as well as colour** (bone, wavy strip, wedge, round paw
  biscuit, fish, ring).
- Nothing depends on sound. Every sound has a visible partner.
- No time limits in match-three. No fail states anywhere.
- No flashing. Screen shake is small and brief.
- One-handed play is possible in match-three. The run and the fight need two thumbs.
- Planned for the full game, on the pause sheet: **Calmer motion** (no shake, no slow-motion
  cues) and **Swap sides** (left-handed controls).

## 7. Known Rough Edges in the Slice

- On 4:3 tablets the first battle caption briefly overlaps the tennis-ball pips.
- Chowder's stumble and bark are single drawings; they read as poses more than animation.
- The thief's fence climb uses two drawings.
