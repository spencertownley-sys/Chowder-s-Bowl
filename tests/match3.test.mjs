// Run with: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBoard, findRuns, findMove, play, shuffle, validSwap } from '../src/core/match3.js';
import { rng } from '../src/core/util.js';

test('a new board has no ready-made matches and at least one move', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const b = makeBoard(7, 6, 5, rng(seed));
    assert.equal(findRuns(b).length, 0);
    assert.ok(findMove(b));
  }
});

test('a swap that matches nothing is refused and leaves the board alone', () => {
  const b = makeBoard(7, 6, 5, rng(7));
  const before = JSON.stringify(b.cells);
  let refused = 0;
  for (let i = 0; i < b.cells.length - 1; i++) {
    if (i % b.cols === b.cols - 1) continue;
    if (!validSwap(b, i, i + 1)) { assert.equal(play(b, i, i + 1, rng(1)), null); refused++; }
  }
  assert.ok(refused > 0);
  assert.equal(JSON.stringify(b.cells), before);
});

test('playing moves always leaves a full, settled board', () => {
  const rand = rng(99);
  const b = makeBoard(7, 6, 5, rand);
  let moves = 0, specials = 0;
  for (let n = 0; n < 300; n++) {
    let m = findMove(b);
    if (!m) { shuffle(b, rand); m = findMove(b); }
    const steps = play(b, m[0], m[1], rand);
    assert.ok(steps && steps.length > 0);
    for (const s of steps) specials += s.made.length;
    assert.ok(b.cells.every((c) => c !== null), 'no holes');
    assert.equal(findRuns(b).length, 0, 'no matches left standing');
    moves++;
  }
  assert.equal(moves, 300);
  assert.ok(specials > 0, 'long matches make specials');
});

test('a bone-a-rang clears its whole row', () => {
  const b = makeBoard(7, 6, 5, rng(3));
  // Build a row by hand: kinds laid out so nothing else matches.
  const layout = [
    [0, 1, 2, 3, 4, 0, 1],
    [2, 3, 4, 0, 1, 2, 3],
    [4, 0, 1, 2, 3, 4, 0],
    [1, 2, 3, 4, 0, 1, 2],
    [3, 4, 0, 0, 2, 3, 4],
    [0, 1, 2, 3, 0, 0, 1],
  ];
  layout.forEach((row, r) => row.forEach((k, c) => { b.cells[r * 7 + c].kind = k; b.cells[r * 7 + c].special = null; }));
  b.cells[5 * 7 + 5].special = 'rang-h';
  // Move the 0 at row 4, col 3 down... it sits above col 3 of the bottom row.
  // Swap bottom row col 3 (kind 3) with the 0 above it to make 0,0,0 at cols 3-5... first set up:
  b.cells[5 * 7 + 3].kind = 3; b.cells[4 * 7 + 3].kind = 0;
  const steps = play(b, 4 * 7 + 3, 5 * 7 + 3, rng(5));
  assert.ok(steps);
  const first = steps[0].cleared.map((c) => c.index).filter((k) => k >= 35);
  assert.equal(first.length, 7, 'whole bottom row cleared');
});

test('the second board: acorns and coat buttons are placed, and nothing matches at the start', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const b = makeBoard(7, 6, 5, rng(seed), { acorns: 6, buttons: 2 });
    assert.equal(b.cells.filter((c) => c.special === 'acorn').length, 6);
    assert.equal(b.cells.filter((c) => c.special === 'button').length, 2);
    assert.ok(b.cells.slice(0, 7).filter((c) => c.special === 'button').length === 2, 'buttons start in the top row');
    assert.equal(findRuns(b).length, 0);
    assert.ok(findMove(b));
  }
});

test('acorns never move by hand, crack twice, and buttons only leave at the bottom', () => {
  const rand = rng(5);
  const b = makeBoard(7, 6, 5, rand, { acorns: 6, buttons: 2 });
  b.buttonsWaiting = 1;
  let cracked = 0, acornsCleared = 0, buttonsOut = 0;
  for (let n = 0; n < 400; n++) {
    const all = () => {
      const out = [];
      for (let i = 0; i < b.cells.length; i++) {
        if (i % b.cols < b.cols - 1 && validSwap(b, i, i + 1)) out.push([i, i + 1]);
        if (i + b.cols < b.cells.length && validSwap(b, i, i + b.cols)) out.push([i, i + b.cols]);
      }
      return out;
    };
    let list = all();
    if (!list.length) { shuffle(b, rand); list = all(); }
    const mv = list[Math.floor(rand() * list.length)];
    for (const k of mv) assert.notEqual(b.cells[k].special, 'acorn', 'an acorn was offered as a move');
    for (const step of play(b, mv[0], mv[1], rand)) {
      cracked += step.cracked.length;
      for (const c of step.cleared) {
        if (c.cell.special === 'acorn') { acornsCleared++; assert.ok(c.cell.hp <= 0); }
        if (c.cell.special === 'button') {
          buttonsOut++;
          assert.ok(step.dropped, 'a button was cleared by something other than reaching the bottom');
          assert.equal((c.index / b.cols) | 0, b.rows - 1);
        }
      }
    }
    assert.ok(b.cells.every((c) => c), 'board has a hole');
    assert.equal(findRuns(b).length, 0);
    const bottom = b.cells.slice((b.rows - 1) * b.cols);
    assert.ok(!bottom.some((c) => c.special === 'button'), 'a button is still sitting on the bottom row');
  }
  assert.equal(acornsCleared, 6);
  assert.equal(cracked, 6);
  assert.equal(buttonsOut, 3);
});
