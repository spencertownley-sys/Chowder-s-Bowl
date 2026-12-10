# Chowder's Bowl — Product Requirements Document

**Version:** 1.0 (written after Gate 1 approval, 5 December 2026)
**Status:** Approved direction. The first playable slice is built; the full game follows after Gate 2.
**Live game:** https://spencertownley-sys.github.io/Chowder-s-Bowl/
**Original plan (superseded where it differs from this document):** `planning/index.html`

---

## 1. Overview

### 1.1 Problem Statement

Small mobile games usually open on a menu, pick one genre and stay there. We want a short, free,
no-account game for a phone browser that drops the player straight into play and moves between
several familiar kinds of game without ever leaving its story.

### 1.2 Proposed Solution

**Chowder's Bowl** is a storybook game about Chowder, an all-black cocker spaniel, whose steel food
bowl and bag of treats are stolen while he naps. The player chases the thief through one continuous
painted world. Most of the game is a side-scrolling runner (jump on things, slide under things,
grab treats). At story moments the same world turns into a match-three board, a third-person fight
seen from behind Chowder, and finally a tower-defence stand at his bowl. There is no menu and no
level-select screen: every change of game has a reason inside the story.

At the very end the thief is revealed to be a pile of squirrels in a trench coat. Until then the
thief is a hidden figure; the squirrels that harass Chowder along the way are the clue.

### 1.3 Goals

1. **Playing within seconds.** The first screen is the game. The first tap wakes Chowder and the
   chase starts; the player is steering within about 4 seconds of the page loading.
2. **One world, four kinds of game.** Runner (the spine), match-three, third-person battle and
   tower defence, each entered through an in-world event, never a menu.
3. **Fun-hard, never punishing.** There is no game over. Mistakes cost seconds and treats.
4. **Familiar controls with a dog twist** in every genre (ear-float, digging by scent, zoomies,
   barking, fetching your own ammunition, begging for more moves).
5. **A black dog that always reads on screen.**
6. **Small enough for one developer** working with AI coding tools: about 15 minutes of play, two
   areas, static files only.

### 1.4 Non-Goals

- Accounts, a backend, leaderboards, analytics, ads or purchases.
- Daily rewards, streaks or other reasons to return (decided at Gate 1: story only).
- A hub, home screen or level-select.
- A portrait layout. The game is landscape; a phone held upright shows the same landscape picture
  turned on its side.
- Native app-store builds.

---

## 2. Target Users

**Primary: the casual phone player.** Opens a link from a friend, has a few minutes, plays with two
thumbs. Has played an endless runner and a match-three before, so needs almost no teaching.

**Secondary: Chowder's family and friends.** They know the real dog. The game should feel like him:
the black coat, the red collar, the steel bowl, the ears.

Both play in a mobile browser first. Desktop works with a keyboard and mouse but is not the target.

---

## 3. User Stories & Requirements

| # | As a player I want... | Requirement |
| - | --------------------- | ----------- |
| 1 | to be playing straight away | No menu, no splash video. First input within about 4 s; auto-wake at 6 s if the player does nothing. |
| 2 | to learn by doing | Each control is taught by one hint at the moment it is first needed; the world slows briefly the first time. No tutorial screens. |
| 3 | to never lose my progress | Progress is saved on the device at each story checkpoint. Reopening the page resumes at the last checkpoint. |
| 4 | a fair challenge | No game over. A stumble costs up to 3 treats and about a second. Running out of match-three moves costs 10 treats for 5 more moves. In fights, treats are health and at zero Chowder is only dazed. |
| 5 | to always see my dog | Chowder is the darkest thing on screen, on pale backgrounds, with a soft paper halo and bright accents. |
| 6 | the changes of game to make sense | Every hand-off is an event in the story (see `GAME_DESIGN.md` section 3). |
| 7 | to play offline after the first visit | Installable PWA with an offline cache. |
| 8 | sound that I can turn off | All sound is synthesised in the browser; one switch on the pause sheet, remembered on the device. |

**Technical requirements**

- Static files only (HTML, CSS, JavaScript, images, one font). No build step.
- Hosted on GitHub Pages under `/Chowder-s-Bowl/`, so **every path is relative**.
- Works on current iOS Safari and Android Chrome. Touch first; keyboard supported for testing.
- First load under about 2 MB.

---

## 4. Feature List

### Phase 1 — First playable slice (built)

- The real first 60 seconds: theft, wake-up bark, title on the garden sign, first jump, slide, dig,
  stomp, treat boxes, planks and the first zoomies.
- Street chase, then the torn-sack match-three, then the park chase, then the alley fight
  (third-person), then a "to be continued" card.
- Storybook ink-and-watercolour art for every character, prop and background.
- Save and resume, pause sheet, sound switch, PWA install and offline play.
- Robot playtest script and automated checks.

### Phase 2 — Full game (built after Gate 2 approval)

- Area 2: two more chase levels with new hazards, a second match-three with blockers, the boss
  fight at the Great Oak with the reveal and more weapons, and the tower-defence finale.
- A proper ending, the final treat tally and a one-to-three paw rating.
- Difficulty tuning passes with the robot player, and two comfort options on the pause sheet
  (calmer motion, left-handed buttons).
- Not done: extra animation frames, and a play-through on a real phone.

### Out of Scope

Listed under Non-Goals above, plus: multiplayer, user-generated levels, localisation.

---

## 5. Success Metrics

There is no analytics, so success is judged by hand:

1. A new player is steering Chowder within 5 seconds of the page loading, without reading
   instructions.
2. A new player finishes the slice without getting stuck and without asking what to do.
3. The robot playtest (`tools/playtest.js`) completes the whole game with no page errors on every
   change.
4. Chowder is easy to pick out in every screenshot the playtest takes.
5. The full game takes about 15 minutes for a first-time player.

---

## 6. Assumptions & Risks

| Risk | Mitigation |
| ---- | ---------- |
| A black dog disappears against art | Readability rules in `ART_AND_STORY_DIRECTION.md` section 3: pale washes behind the path, paper halo, slate highlights, red collar. |
| Four genres is a lot of code for one developer | One shared engine core; each genre is one scene file; the runner carries most of the play time. |
| AI-generated art drifts in style between sheets | One reference painting of Chowder is passed to every later Chowder request; one style phrase is reused in every prompt. |
| Sprite animation from generated sheets looks stiff | Four-frame gallop plus squash, bob and tilt done in code. |
| Touch controls feel unfair | Jump buffering, ledge grace time, generous hit boxes, and landing on top of an obstacle is a hop, not a hit. |
| Browser blocks sound until a touch | The first tap (waking Chowder) unlocks audio. |
| Cartoon weapons misread | Weapons are toys: a tennis-ball launcher, a bone-a-rang, a squeaky chicken. No realistic firearms. Open decision at Gate 2. |

---

## 7. Decisions

Every judgment call, with the reason, is in `DECISIONS.md`. The headline decisions from Gate 1:

- Art: storybook ink and watercolour, made with Higgsfield.
- Orientation: landscape, two thumbs.
- Spine: side-scrolling runner. Also: match-three, third-person battle, tower defence.
- Story: stolen bowl and treats; the thief turns out to be squirrels in a trench coat.
- Scope: two areas, about 15 minutes.
- Failing: no game over; mistakes cost seconds and treats.
- Reasons to return: none, story only.
- Sound: made in the browser, no audio files.

## 8. Open Questions

None blocking. Gate 2 was approved on 10 December 2026 with all nineteen picks as proposed; the
rest of the game was then built hands-off, and every judgment call made on the way is in
`DECISIONS.md` under "After Gate 2".
