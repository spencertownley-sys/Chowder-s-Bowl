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
- When a special toy is picked up, FIRE shows its picture and how many throws are left (for the
  garden hose, how many seconds of water).

### Screen: The boss (the Great Oak)

- The same layout as the fight, under the oak at dusk.
- Top centre: three short bars instead of wave dots: the coat, the wobbling coat, the squirrel in
  the hat. They empty left to right.
- A fourth, smaller button, **BARK**, sits between JUMP and PUNCH. It is dim while a red ring
  fills around it, and turns butter-yellow and pulses when ready.
- Before a stomp, a red dashed ring on the ground shows where it will land; "JUMP!" appears over
  Chowder if he is standing in it.
- Stars circle the coat while it is dizzy: that is the moment to punch.

### Screen: Pause sheet

- Paper wash over the frozen game. "Paused".
- Five buttons, stacked: **Keep playing** (butter) · **Sound: on/off** · **Calmer motion:
  on/off** · **Buttons: right-handed/left-handed** · **Start the story again** (asks "Tap again to
  start over" before doing it).
- Small print: "Your progress is saved on this device."
- Also opens by itself when the page is hidden (a call, a switch of app).

### Screen: Guard the bowl (tower defence)

- The garden from above; the bowl on its mat at the left; a pale dirt path winding in from the
  gate on the right.
- Seven dashed rings marked "+" beside the path. Tap one: four cards appear next to it, each with
  a picture, one word (shoots, slows, bang!, blocks) and a price in treats. A card you cannot
  afford is grey with a red price. Tap anywhere else to close.
- Tap a toy that is already built to see its reach for a moment.
- Chowder stands on the path inside a red dashed ring (his biting reach) and a pale patch so a
  black dog reads on a green lawn. Touch or drag anywhere: he runs to the nearest bit of path.
- BARK, bottom-right, with a ring that refills over 12 seconds.
- Top-left: treats (the same counter as ever). Top centre: five wave dots; between waves, "More
  on the way in 5".
- Squirrels with more than three hits show a small red bar once hurt. Slowed ones drip; stunned
  ones see stars.

### Screen: The ending

- Maple Street at evening. No buttons for 11 seconds: the bowl fills, a squirrel creeps in,
  Chowder shares one biscuit. Three captions. "tap to skip" in small print.
- Then a card drops in: "The End", the treat count in red, three paws (filled or dashed
  outlines), a line of praise, what the next paw needs, the best count before today, and one
  butter button: **Play again**.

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
- On the pause sheet: **Calmer motion** (no screen shake, no page-turn squeeze, no speed lines)
  and **Buttons: left-handed** (jump and slide swap thumbs; the fight's buttons and the BARK
  buttons move to the left; the puzzle's board and goal card swap sides).

## 7. Known Rough Edges

- Chowder's stumble and bark are single drawings; they read as poses more than animation.
- The thief's fence climb uses two drawings.
- In the garden, squirrels and toys are the side-view drawings standing on a top-down lawn, like
  paper cut-outs. It reads fine, but it is a shortcut.
- Nobody has played it on a real phone yet: thumb reach and difficulty are tuned by robot.
