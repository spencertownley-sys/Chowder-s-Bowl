// Match-three rules with no drawing, so they can be tested on their own.
//
// A board is { cols, rows, kinds, cells } where cells[row * cols + col] is
// { id, kind, special, lock } or null. Kinds are numbers 0..kinds-1.
// Specials:
//   'rang-h' / 'rang-v'  bone-a-rang: clears its whole row / column when matched
//   'ball'               tennis ball: swap it with a treat to fetch every treat of that kind
// lock: a squirrel is sitting on the treat, so the player cannot move it.

let nextId = 1;

export function makeBoard(cols, rows, kinds, rand) {
  const b = { cols, rows, kinds, cells: new Array(cols * rows).fill(null) };
  for (let i = 0; i < b.cells.length; i++) {
    let kind;
    do { kind = Math.floor(rand() * kinds); } while (wouldMatch(b, i, kind));
    b.cells[i] = { id: nextId++, kind, special: null, lock: false };
  }
  if (!findMove(b)) return makeBoard(cols, rows, kinds, rand);
  return b;
}

function wouldMatch(b, i, kind) {
  const c = i % b.cols, r = (i / b.cols) | 0;
  const k = (cc, rr) => { const x = b.cells[rr * b.cols + cc]; return x ? x.kind : -1; };
  if (c >= 2 && k(c - 1, r) === kind && k(c - 2, r) === kind) return true;
  if (r >= 2 && k(c, r - 1) === kind && k(c, r - 2) === kind) return true;
  return false;
}

const kindAt = (b, c, r) => {
  if (c < 0 || r < 0 || c >= b.cols || r >= b.rows) return -1;
  const x = b.cells[r * b.cols + c];
  return x && x.special !== 'ball' ? x.kind : -1;
};

// Every straight run of three or more: [{ cells: [index...], kind, dir }]
export function findRuns(b) {
  const runs = [];
  for (let r = 0; r < b.rows; r++) {
    let start = 0;
    for (let c = 1; c <= b.cols; c++) {
      const same = c < b.cols && kindAt(b, c, r) !== -1 && kindAt(b, c, r) === kindAt(b, start, r);
      if (!same) {
        if (c - start >= 3 && kindAt(b, start, r) !== -1) {
          const cells = [];
          for (let k = start; k < c; k++) cells.push(r * b.cols + k);
          runs.push({ cells, kind: kindAt(b, start, r), dir: 'h' });
        }
        start = c;
      }
    }
  }
  for (let c = 0; c < b.cols; c++) {
    let start = 0;
    for (let r = 1; r <= b.rows; r++) {
      const same = r < b.rows && kindAt(b, c, r) !== -1 && kindAt(b, c, r) === kindAt(b, c, start);
      if (!same) {
        if (r - start >= 3 && kindAt(b, c, start) !== -1) {
          const cells = [];
          for (let k = start; k < r; k++) cells.push(k * b.cols + c);
          runs.push({ cells, kind: kindAt(b, c, start), dir: 'v' });
        }
        start = r;
      }
    }
  }
  return runs;
}

export function adjacent(b, i, j) {
  const ci = i % b.cols, ri = (i / b.cols) | 0, cj = j % b.cols, rj = (j / b.cols) | 0;
  return Math.abs(ci - cj) + Math.abs(ri - rj) === 1;
}

function swapCells(b, i, j) {
  const t = b.cells[i]; b.cells[i] = b.cells[j]; b.cells[j] = t;
}

// Would swapping i and j do anything?
export function validSwap(b, i, j) {
  const a = b.cells[i], c = b.cells[j];
  if (!a || !c || a.lock || c.lock || !adjacent(b, i, j)) return false;
  if (a.special === 'ball' || c.special === 'ball') return true;
  swapCells(b, i, j);
  const ok = findRuns(b).some((run) => run.cells.includes(i) || run.cells.includes(j));
  swapCells(b, i, j);
  return ok;
}

// The first useful move, or null. Used for the sniff hint and for reshuffling.
export function findMove(b) {
  for (let i = 0; i < b.cells.length; i++) {
    const c = i % b.cols, r = (i / b.cols) | 0;
    if (c + 1 < b.cols && validSwap(b, i, i + 1)) return [i, i + 1];
    if (r + 1 < b.rows && validSwap(b, i, i + b.cols)) return [i, i + b.cols];
  }
  return null;
}

// Mix the treats until there are no ready-made matches and at least one move.
export function shuffle(b, rand) {
  for (let tries = 0; tries < 200; tries++) {
    for (let i = b.cells.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      swapCells(b, i, j);
    }
    if (findRuns(b).length === 0 && findMove(b)) return;
  }
}

// Do the player's swap and work out everything that follows.
// Returns null for a swap that does nothing, otherwise a list of steps:
//   { cleared: [{ index, cell }], made: [{ index, special }], falls: [{ id, from, to }], fresh: [{ index, cell, drop }] }
export function play(b, i, j, rand) {
  if (!validSwap(b, i, j)) return null;
  swapCells(b, i, j);
  let pending = null; // cells to clear from a tennis-ball swap
  const a = b.cells[i], c = b.cells[j];
  if (a.special === 'ball' || c.special === 'ball') {
    pending = new Set();
    if (a.special === 'ball' && c.special === 'ball') {
      for (let k = 0; k < b.cells.length; k++) pending.add(k);
    } else {
      const ballAt = a.special === 'ball' ? i : j;
      const other = a.special === 'ball' ? c : a;
      pending.add(ballAt);
      for (let k = 0; k < b.cells.length; k++) {
        if (b.cells[k] && b.cells[k].special !== 'ball' && b.cells[k].kind === other.kind) pending.add(k);
      }
    }
  }
  return settle(b, pending, i, j, rand);
}

// Clear the given cells outright (Chowder's bark shaking a row loose), then settle.
export function blast(b, indices, rand) {
  return settle(b, new Set(indices), -1, -1, rand);
}

function settle(b, pending, i, j, rand) {
  const steps = [];
  for (let guard = 0; guard < 50; guard++) {
    const clear = pending || new Set();
    const made = [];
    if (!pending) {
      const runs = findRuns(b);
      if (runs.length === 0) break;
      const taken = new Set();
      for (const run of runs) {
        for (const k of run.cells) clear.add(k);
        // Does this run cross another one (an L or T shape)?
        const cross = runs.some((o) => o !== run && o.kind === run.kind && o.cells.some((k) => run.cells.includes(k)));
        let special = null;
        if (run.cells.length >= 5 || cross) special = 'ball';
        else if (run.cells.length === 4) special = run.dir === 'h' ? 'rang-h' : 'rang-v';
        if (!special) continue;
        // Put the special where the player's finger was if we can, else mid-run.
        let at = run.cells.find((k) => (k === i || k === j) && guard === 0);
        if (at === undefined) at = run.cells[(run.cells.length / 2) | 0];
        if (cross) {
          const o = runs.find((o2) => o2 !== run && o2.kind === run.kind && o2.cells.some((k) => run.cells.includes(k)));
          at = run.cells.find((k) => o.cells.includes(k));
        }
        if (taken.has(at)) continue;
        taken.add(at);
        made.push({ index: at, special, kind: run.kind });
      }
    }
    pending = null;
    // Bone-a-rangs caught in the clear take their line with them.
    let grew = true;
    const fired = new Set();
    while (grew) {
      grew = false;
      for (const k of [...clear]) {
        const cell = b.cells[k];
        if (!cell || fired.has(k) || !cell.special || cell.special === 'ball') continue;
        fired.add(k);
        const col = k % b.cols, row = (k / b.cols) | 0;
        if (cell.special === 'rang-h') for (let x = 0; x < b.cols; x++) { if (!clear.has(row * b.cols + x)) { clear.add(row * b.cols + x); grew = true; } }
        if (cell.special === 'rang-v') for (let y = 0; y < b.rows; y++) { if (!clear.has(y * b.cols + col)) { clear.add(y * b.cols + col); grew = true; } }
      }
    }
    const step = { cleared: [], made: [], falls: [], fresh: [], lines: [...fired].map((k) => ({ index: k, special: b.cells[k].special })) };
    const keep = new Map(made.map((m) => [m.index, m]));
    for (const k of clear) {
      const cell = b.cells[k];
      if (!cell) continue;
      step.cleared.push({ index: k, cell: { ...cell } });
      const m = keep.get(k);
      if (m && !fired.has(k)) {
        // The treat under the player's finger turns into the special instead of leaving.
        b.cells[k] = { id: nextId++, kind: m.kind, special: m.special, lock: false };
        step.made.push({ index: k, special: m.special, cell: b.cells[k] });
      } else {
        b.cells[k] = null;
      }
    }
    // Treats fall down, new ones drop in from the top.
    for (let col = 0; col < b.cols; col++) {
      let write = b.rows - 1;
      for (let row = b.rows - 1; row >= 0; row--) {
        const k = row * b.cols + col;
        const cell = b.cells[k];
        if (!cell) continue;
        const to = write * b.cols + col;
        if (to !== k) { b.cells[to] = cell; b.cells[k] = null; step.falls.push({ id: cell.id, from: k, to }); }
        write--;
      }
      const missing = write + 1;
      for (let row = write; row >= 0; row--) {
        const cell = { id: nextId++, kind: Math.floor(rand() * b.kinds), special: null, lock: false };
        b.cells[row * b.cols + col] = cell;
        step.fresh.push({ index: row * b.cols + col, cell, drop: missing });
      }
    }
    steps.push(step);
  }
  return steps;
}
