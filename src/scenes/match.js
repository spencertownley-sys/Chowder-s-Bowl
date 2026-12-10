// The match-three board. It opens on top of the chase when the thief's sack tears,
// so the world behind it is still the same street. Swap two treats to line up three.
// Dog twists: squirrels sit on treats, Chowder's bark scares them off and shakes a
// row loose, and his nose sniffs out a move if you get stuck.

import { view } from '../core/screen.js';
import { draw, frame } from '../core/assets.js';
import { sfx, music } from '../core/audio.js';
import { text, panel, button, inCircle, treatCounter, pauseButton, caption, wash, INK, PAPER, RED } from '../core/ui.js';
import { clamp, lerp, easeOut, easeOutBack, rng } from '../core/util.js';
import { makeBoard, play, blast, findMove, shuffle, adjacent, validSwap } from '../core/match3.js';

const COLS = 7, ROWS = 6;
const CH = 0.25;
const BARK_FULL = 18;

// The two boards. Goals are either a kind of treat, cracked acorns, or coat buttons dropped out.
// Numbers were tuned with a simulated player (see DECISIONS.md).
const BOARDS = {
  1: { kinds: ['t_bone', 't_bacon', 't_cheese', 't_paw', 't_fish'], moves: 16, squirrelEvery: 3,
    goals: [{ kind: 0, need: 15 }, { kind: 1, need: 15 }],
    intro: 'Line up 3 to rescue the treats!', done: 'Treats rescued!' },
  2: { kinds: ['t_bone', 't_bacon', 't_cheese', 't_paw', 't_donut'], moves: 22, squirrelEvery: 4,
    make: { acorns: 5, buttons: 2, buttonRow: 1 },
    goals: [{ kind: 4, need: 14 }, { special: 'acorn', need: 5 }, { special: 'button', need: 2 }],
    intro: 'Crack the acorns. Drop the coat buttons out of the bottom!', done: 'The trail is clear!' },
};

export class MatchScene {
  constructor(game, dir, which) {
    this.game = game; this.dir = dir;
    const B = this.def = BOARDS[which] || BOARDS[1];
    this.kinds = B.kinds;
    this.rand = rng((Date.now() & 0xffff) + 5);
    this.board = makeBoard(COLS, ROWS, B.kinds.length, this.rand, B.make);
    this.goals = B.goals.map((g) => ({ ...g, got: 0 }));
    this.bonus = Math.min(4, Math.floor(game.treats / 60));
    this.moves = B.moves + this.bonus;
    this.used = 0;
    this.bark = 0;
    this.squirrels = [];           // { id (tile id), age, t }
    this.tiles = new Map();        // tile id -> drawing state
    this.queue = [];               // animation steps waiting to play
    this.cur = null;
    this.t = 0; this.idle = 0; this.intro = 0; this.outro = -1;
    this.sel = -1; this.drag = null; this.hintMove = null;
    this.pops = []; this.sparks = [];
    this.note = null; this.counterPop = 0; this.cascade = 0;
    this.barkFx = 0; this.begT = -1;
    this.allowPause = true;
    this.layout();
    this.board.cells.forEach((cell, i) => {
      const p = this.cellXY(i);
      this.tiles.set(cell.id, { id: cell.id, cell, x: view.W * 0.3 + this.rand() * 120, y: view.H + 40, tx: p.x, ty: p.y, s: 1, born: -i * 0.012 });
    });
    music('match');
  }

  layout() {
    const W = view.W, H = view.H;
    this.cs = Math.min(46, Math.floor((H - 52) / ROWS));
    this.bw = this.cs * COLS; this.bh = this.cs * ROWS;
    this.bx = Math.round(W / 2 - this.bw / 2 + (view.lefty ? -24 : 24));
    this.by = Math.round((H - this.bh) / 2 + 14);
    this.barkBtn = { x: view.lefty ? Math.max(52 + view.safe.l, this.bx - 62) : Math.min(W - 52 - view.safe.r, this.bx + this.bw + 62), y: H - 70, r: 34 };
  }

  resize() {
    this.layout();
    this.board.cells.forEach((cell, i) => { const t = this.tiles.get(cell.id); const p = this.cellXY(i); if (t) { t.tx = p.x; t.ty = p.y; } });
  }

  cellXY(i) {
    return { x: this.bx + (i % COLS) * this.cs + this.cs / 2, y: this.by + ((i / COLS) | 0) * this.cs + this.cs / 2 };
  }

  cellAt(p) {
    const c = Math.floor((p.x - this.bx) / this.cs), r = Math.floor((p.y - this.by) / this.cs);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return -1;
    return r * COLS + c;
  }

  get busy() { return this.cur !== null || this.queue.length > 0 || this.intro < 1 || this.outro >= 0 || this.begT >= 0; }
  get won() { return this.goals.every((g) => g.got >= g.need); }

  // ------------------------------------------------------------ input
  down(p) {
    if (this.busy) return;
    if (inCircle(p, this.barkBtn.x, this.barkBtn.y, this.barkBtn.r + 8)) { this.doBark(); return; }
    const i = this.cellAt(p);
    if (i < 0) { this.sel = -1; return; }
    this.idle = 0; this.hintMove = null;
    if (this.sel >= 0 && this.sel !== i && adjacent(this.board, this.sel, i)) { this.trySwap(this.sel, i); this.sel = -1; return; }
    this.sel = i;
    this.drag = { id: p.id, from: i };
  }

  move(p) {
    if (!this.drag || p.id !== this.drag.id || this.busy) return;
    const dx = p.x - p.sx, dy = p.y - p.sy;
    if (Math.abs(dx) < 15 && Math.abs(dy) < 15) return;
    const from = this.drag.from;
    const c = from % COLS, r = (from / COLS) | 0;
    let to = -1;
    if (Math.abs(dx) > Math.abs(dy)) { if (dx > 0 && c < COLS - 1) to = from + 1; else if (dx < 0 && c > 0) to = from - 1; } else if (dy > 0 && r < ROWS - 1) to = from + COLS; else if (dy < 0 && r > 0) to = from - COLS;
    this.drag = null; this.sel = -1;
    if (to >= 0) this.trySwap(from, to);
  }

  up(p) { if (this.drag && p.id === this.drag.id) this.drag = null; }

  trySwap(i, j) {
    const b = this.board;
    const a = b.cells[i], c = b.cells[j];
    if (a.lock || c.lock) { sfx('squeak'); this.note = { words: 'A squirrel is sitting on that one!', t: 0 }; return; }
    if (a.special === 'acorn' || c.special === 'acorn') { sfx('nope'); this.note = { words: 'Acorns will not budge. Match next to one to crack it.', t: 0 }; return; }
    const ta = this.tiles.get(a.id), tc = this.tiles.get(c.id);
    const pa = this.cellXY(i), pc = this.cellXY(j);
    if (!validSwap(b, i, j)) {
      sfx('nope');
      this.queue.push({ type: 'move', dur: 0.12, set: () => { ta.tx = pc.x; ta.ty = pc.y; tc.tx = pa.x; tc.ty = pa.y; } });
      this.queue.push({ type: 'move', dur: 0.12, set: () => { ta.tx = pa.x; ta.ty = pa.y; tc.tx = pc.x; tc.ty = pc.y; } });
      return;
    }
    sfx('swap');
    const steps = play(b, i, j, this.rand);
    this.moves--; this.used++;
    this.cascade = 0;
    this.queue.push({ type: 'move', dur: 0.13, set: () => { ta.tx = pc.x; ta.ty = pc.y; tc.tx = pa.x; tc.ty = pa.y; } });
    this.pushSteps(steps);
    this.queue.push({ type: 'after', dur: 0.01, set: () => this.afterMove() });
  }

  pushSteps(steps) {
    for (const s of steps) {
      this.queue.push({ type: 'clear', dur: 0.2, set: () => this.applyClear(s) });
      this.queue.push({ type: 'fall', dur: 0.24, set: () => this.applyFall(s) });
    }
  }

  applyClear(s) {
    this.cascade++;
    sfx(s.lines.length ? 'special' : 'match', this.cascade);
    for (const line of s.lines) {
      const p = this.cellXY(line.index);
      this.sparks.push({ line: line.special, x: p.x, y: p.y, t: 0 });
    }
    let n = 0;
    for (const c of s.cracked || []) {
      const t = this.tiles.get(c.id);
      if (t) { t.cracked = true; t.jolt = 1; }
      sfx('crate');
    }
    for (const c of s.cleared) {
      const t = this.tiles.get(c.cell.id);
      if (t) { t.dying = 0.0001; }
      if (c.cell.special === 'acorn' || c.cell.special === 'button') {
        const goal = this.goals.find((g) => g.special === c.cell.special);
        if (goal && goal.got < goal.need) { goal.got++; goal.pop = 1; }
        const p = this.cellXY(c.index);
        if (c.cell.special === 'button') { sfx('fetch'); this.pops.push({ words: 'A coat button!', x: p.x, y: p.y - 10, t: 0 }); } else { sfx('crate'); n += 2; this.pops.push({ words: 'crack!', x: p.x, y: p.y - 10, t: 0 }); }
      } else if (c.cell.special !== 'ball') {
        n++;
        const goal = this.goals.find((g) => g.kind === c.cell.kind);
        if (goal && goal.got < goal.need) { goal.got++; goal.pop = 1; }
      }
      if (c.cell.lock) this.knockSquirrel(c.cell.id, true);
    }
    this.game.treats += n; this.counterPop = 1;
    this.bark = Math.min(BARK_FULL, this.bark + n);
    if (this.cascade > 1) {
      const p = this.cellXY(s.cleared[0].index);
      this.pops.push({ words: ['', '', 'Nice!', 'Good dog!', 'WOW!', 'ZOOMIES!'][Math.min(5, this.cascade)], x: p.x, y: p.y, t: 0 });
    }
    for (const m of s.made) {
      const p = this.cellXY(m.index);
      this.tiles.set(m.cell.id, { id: m.cell.id, cell: m.cell, x: p.x, y: p.y, tx: p.x, ty: p.y, s: 0, grow: 0 });
    }
  }

  applyFall(s) {
    for (const f of s.falls) {
      const t = this.tiles.get(f.id);
      if (!t) continue;
      const p = this.cellXY(f.to);
      t.tx = p.x; t.ty = p.y;
    }
    for (const f of s.fresh) {
      const p = this.cellXY(f.index);
      this.tiles.set(f.cell.id, { id: f.cell.id, cell: f.cell, x: p.x, y: p.y - f.drop * this.cs - 10, tx: p.x, ty: p.y, s: 1 });
    }
  }

  afterMove() {
    if (this.won) { this.finish(); return; }
    // Squirrels that have sat too long run off with some treats.
    for (const q of [...this.squirrels]) {
      q.age++;
      if (q.age >= 3) {
        const lose = Math.min(4, this.game.treats);
        this.game.treats -= lose;
        this.knockSquirrel(q.id, false);
        sfx('squeak');
        this.note = { words: `A squirrel ran off with ${lose} treats!`, t: 0 };
      }
    }
    if (this.used % this.def.squirrelEvery === 0) this.addSquirrel();
    if (!findMove(this.board)) {
      shuffle(this.board, this.rand);
      this.board.cells.forEach((cell, i) => { const t = this.tiles.get(cell.id); const p = this.cellXY(i); t.tx = p.x; t.ty = p.y; });
      this.note = { words: 'No moves left: Chowder noses the pile about.', t: 0 };
      this.queue.push({ type: 'move', dur: 0.4, set: () => {} });
    }
    if (this.moves <= 0) {
      // No game over: Chowder begs, the moves come back, and it costs some treats.
      this.begT = 0;
      const cost = Math.min(this.game.treats, Math.max(10, Math.round(this.game.treats * 0.04)));
      this.game.treats -= cost;
      this.note = { words: `Out of moves! Chowder begs for 5 more${cost ? ' (it costs ' + cost + ' treats)' : ''}.`, t: 0 };
      sfx('bark');
    }
  }

  addSquirrel() {
    const b = this.board;
    const free = [];
    b.cells.forEach((c, i) => { if (!c.lock && !c.special) free.push(i); });
    if (!free.length || this.squirrels.length >= 3) return;
    const i = free[Math.floor(this.rand() * free.length)];
    b.cells[i].lock = true;
    this.squirrels.push({ id: b.cells[i].id, age: 0, t: 0 });
    sfx('squeak');
    if (!this.toldSquirrel) { this.toldSquirrel = true; this.note = { words: 'Squirrels! Match their treat, or fill the BARK meter.', t: 0 }; }
  }

  knockSquirrel(id, reward) {
    const k = this.squirrels.findIndex((q) => q.id === id);
    if (k < 0) return;
    this.squirrels.splice(k, 1);
    const t = this.tiles.get(id);
    const cell = this.board.cells.find((c) => c && c.id === id);
    if (cell) cell.lock = false;
    if (t) {
      this.sparks.push({ squirrel: true, x: t.x, y: t.y, t: 0, dir: reward ? -1 : 1 });
      if (reward) { this.game.treats += 3; this.pops.push({ words: '+3', x: t.x, y: t.y - 20, t: 0 }); }
    }
  }

  doBark() {
    if (this.bark < BARK_FULL) { this.note = { words: 'Clear treats to fill the BARK meter.', t: 0 }; sfx('nope'); return; }
    this.bark = 0; this.barkFx = 1; this.idle = 0; this.hintMove = null;
    sfx('bark');
    for (const q of [...this.squirrels]) this.knockSquirrel(q.id, true);
    // The bark shakes loose the row holding the most treats we still need.
    let bestRow = 0, best = -1;
    for (let r = 0; r < ROWS; r++) {
      let n = 0;
      for (let c = 0; c < COLS; c++) {
        const cell = this.board.cells[r * COLS + c];
        if (cell.special === 'ball' || cell.special === 'button') continue;
        if (this.goals.some((g) => g.got < g.need && (cell.special === 'acorn' ? g.special === 'acorn' : g.kind === cell.kind))) n++;
      }
      if (n > best) { best = n; bestRow = r; }
    }
    const idx = [];
    for (let c = 0; c < COLS; c++) idx.push(bestRow * COLS + c);
    this.cascade = 0;
    this.pushSteps(blast(this.board, idx, this.rand));
    this.queue.push({ type: 'after', dur: 0.01, set: () => { if (this.won) this.finish(); else if (!findMove(this.board)) this.afterMove(); } });
  }

  finish() {
    this.outro = 0;
    this.left = this.moves;
    this.game.balls = (this.game.balls || 0) + this.left;
    sfx('win');
  }

  // ------------------------------------------------------------ update
  update(dt) {
    this.t += dt;
    if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / 0.9);
    if (this.counterPop > 0) this.counterPop = Math.max(0, this.counterPop - dt * 4);
    if (this.barkFx > 0) this.barkFx = Math.max(0, this.barkFx - dt * 2);
    if (this.note) { this.note.t += dt; if (this.note.t > 2.8) this.note = null; }
    for (const g of this.goals) if (g.pop) g.pop = Math.max(0, g.pop - dt * 4);
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    for (const s of this.sparks) s.t += dt;
    this.sparks = this.sparks.filter((s) => s.t < 0.6);
    for (const q of this.squirrels) q.t += dt;

    // Play queued animation steps one after another.
    if (!this.cur && this.queue.length && this.intro >= 1) { this.cur = this.queue.shift(); this.cur.t = 0; this.cur.set(); }
    if (this.cur) { this.cur.t += dt; if (this.cur.t >= this.cur.dur) this.cur = null; }

    for (const t of this.tiles.values()) {
      if (t.born !== undefined && t.born < 1) { t.born += dt / 0.55; if (t.born <= 0) continue; }
      const k = Math.min(1, dt * 16);
      t.x = lerp(t.x, t.tx, k); t.y = lerp(t.y, t.ty, k);
      if (t.grow !== undefined && t.grow < 1) { t.grow = Math.min(1, t.grow + dt * 5); t.s = easeOutBack(t.grow); }
      if (t.jolt > 0) t.jolt = Math.max(0, t.jolt - dt * 4);
      if (t.dying) { t.dying += dt / 0.2; if (t.dying >= 1) this.tiles.delete(t.id); }
    }

    if (this.begT >= 0) {
      this.begT += dt;
      if (this.begT > 1.6) { this.begT = -1; this.moves += 5; }
    }
    if (this.outro >= 0) {
      this.outro += dt;
      if (this.outro > 2.6 && !this.closed) { this.closed = true; this.dir.closeMatch(); }
    }
    if (!this.busy) {
      this.idle += dt;
      if (this.idle > 5 && !this.hintMove) this.hintMove = findMove(this.board);
    }
  }

  // ------------------------------------------------------------ drawing
  draw(ctx) {
    const W = view.W, H = view.H, cs = this.cs;
    const fade = this.outro >= 0 ? clamp(1 - (this.outro - 2.1) / 0.5, 0, 1) : easeOut(this.intro);
    wash(ctx, '#fbf5e6', 0.72 * fade);
    ctx.save();
    ctx.globalAlpha = fade;
    if (this.barkFx > 0) ctx.translate((Math.random() - 0.5) * 8 * this.barkFx, (Math.random() - 0.5) * 6 * this.barkFx);
    panel(ctx, this.bx - 8, this.by - 8, this.bw + 16, this.bh + 16, { r: 14 });
    for (let i = 0; i < COLS * ROWS; i++) {
      if (((i % COLS) + ((i / COLS) | 0)) % 2) continue;
      const p = this.cellXY(i);
      ctx.fillStyle = 'rgba(86,97,122,0.07)';
      ctx.fillRect(p.x - cs / 2, p.y - cs / 2, cs, cs);
    }
    // Tiles are clipped to the board so new ones slide in from under the top edge.
    ctx.save();
    ctx.beginPath(); ctx.rect(this.bx - 4, this.intro < 1 ? -50 : this.by - 4, this.bw + 8, H + 100); ctx.clip();
    const selCell = this.sel >= 0 ? this.board.cells[this.sel] : null;
    for (const t of this.tiles.values()) {
      if (t.born !== undefined && t.born <= 0) continue;
      let s = t.s * (t.dying ? 1 - t.dying : 1);
      const hinted = this.hintMove && this.hintMove.some((i) => this.board.cells[i] && this.board.cells[i].id === t.id);
      if (hinted) s *= 1 + Math.sin(this.t * 8) * 0.09;
      if (selCell && selCell.id === t.id) { s *= 1.12; ctx.fillStyle = 'rgba(216,67,59,0.18)'; ctx.fillRect(t.tx - cs / 2, t.ty - cs / 2, cs, cs); }
      this.drawTile(ctx, t, s);
    }
    ctx.restore();
    // Squirrels sitting on treats.
    for (const q of this.squirrels) {
      const t = this.tiles.get(q.id);
      if (!t) continue;
      const k = easeOut(clamp(q.t / 0.4, 0, 1));
      const x = lerp(W + 30, t.x, k), y = lerp(t.y - 60, t.y + cs * 0.42, k) - Math.sin(k * Math.PI) * 40;
      draw(ctx, 'sq_acorn', x + 4, y + (q.age >= 2 ? Math.sin(this.t * 30) * 1.5 : 0), cs * 0.92, { flip: true });
    }
    for (const s of this.sparks) {
      const k = s.t / 0.6;
      if (s.line) {
        ctx.strokeStyle = `rgba(216,67,59,${1 - k})`; ctx.lineWidth = 8 * (1 - k) + 2; ctx.lineCap = 'round';
        ctx.beginPath();
        if (s.line === 'rang-h') { ctx.moveTo(this.bx, s.y); ctx.lineTo(this.bx + this.bw, s.y); } else { ctx.moveTo(s.x, this.by); ctx.lineTo(s.x, this.by + this.bh); }
        ctx.stroke();
        draw(ctx, 't_rang', s.line === 'rang-h' ? lerp(this.bx, this.bx + this.bw, k) : s.x, s.line === 'rang-h' ? s.y : lerp(this.by, this.by + this.bh, k), cs * 0.6, { ay: 0.5, rot: k * 14 });
      } else if (s.squirrel) {
        draw(ctx, 'sq_hit', s.x + s.dir * k * 160, s.y - Math.sin(k * Math.PI) * 60, cs, { ay: 0.5, rot: k * 6 * s.dir, alpha: 1 - k * 0.5 });
      }
    }
    for (const p of this.pops) text(ctx, p.words, p.x, p.y - easeOut(p.t) * 24, { size: 22, color: RED, alpha: clamp(2.5 - p.t * 2.5, 0, 1) });

    this.drawSide(ctx);
    ctx.restore();

    treatCounter(ctx, this.game.treats, this.counterPop);
    pauseButton(ctx);
    if (this.intro < 1 || this.t < 3.6) caption(ctx, this.def.intro, Math.min(1, (3.6 - this.t) * 2), 30 + view.safe.t);
    else if (this.note) caption(ctx, this.note.words, Math.min(this.note.t * 4, (2.8 - this.note.t) * 3), 30 + view.safe.t);
    if (this.outro >= 0 && this.outro < 2.2) {
      const k = easeOutBack(clamp(this.outro / 0.4, 0, 1));
      panel(ctx, W / 2 - 150 * k, H / 2 - 44 * k, 300 * k, 88 * k, { r: 18, fill: '#fff8d8' });
      if (k > 0.9) {
        text(ctx, this.def.done, W / 2, H / 2 - 12, { size: 30, edge: false });
        text(ctx, this.left > 0 ? `${this.left} spare move${this.left === 1 ? '' : 's'} = ${this.left} extra tennis ball${this.left === 1 ? '' : 's'}` : 'Right on the last move!', W / 2, H / 2 + 20, { size: 17, edge: false, color: '#56617a' });
      }
    }
  }

  drawTile(ctx, t, s) {
    const cs = this.cs, cell = t.cell;
    if (s <= 0.01) return;
    if (cell.special === 'ball') {
      const g = ctx.createRadialGradient(t.x, t.y, 2, t.x, t.y, cs * 0.6);
      g.addColorStop(0, 'rgba(255,236,150,0.9)'); g.addColorStop(1, 'rgba(255,236,150,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t.x, t.y, cs * 0.6, 0, 6.3); ctx.fill();
      draw(ctx, 't_ball', t.x, t.y, cs * 0.8 * s, { ay: 0.5, rot: Math.sin(this.t * 3) * 0.3 });
      return;
    }
    if (cell.special === 'acorn') {
      const jx = t.jolt > 0 ? Math.sin(this.t * 60) * 3 * t.jolt : 0;
      ctx.fillStyle = 'rgba(120,90,60,0.16)'; ctx.fillRect(t.x - cs / 2 + 2, t.y - cs / 2 + 2, cs - 4, cs - 4);
      draw(ctx, 'acorn', t.x + jx, t.y, cs * 0.84 * s, { ay: 0.5 });
      if (t.cracked) {
        ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(t.x + jx - 2, t.y - cs * 0.3); ctx.lineTo(t.x + jx + 4, t.y - cs * 0.1); ctx.lineTo(t.x + jx - 4, t.y + cs * 0.06); ctx.lineTo(t.x + jx + 3, t.y + cs * 0.28); ctx.stroke();
      }
      return;
    }
    if (cell.special === 'button') {
      // A big brown coat button, and a nudge downward: this one has to fall out of the bottom.
      const r = cs * 0.36 * s;
      ctx.fillStyle = '#8a5a34'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(t.x, t.y - 2, r, 0, 6.3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#b98a52'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(t.x, t.y - 2, r * 0.68, 0, 6.3); ctx.stroke();
      ctx.fillStyle = INK;
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(t.x + dx * r * 0.24, t.y - 2 + dy * r * 0.24, r * 0.11, 0, 6.3); ctx.fill(); }
      const bob = Math.sin(this.t * 5) * 2;
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.moveTo(t.x - 6, t.y + cs * 0.3 + bob); ctx.lineTo(t.x + 6, t.y + cs * 0.3 + bob); ctx.lineTo(t.x, t.y + cs * 0.3 + 7 + bob); ctx.fill();
      return;
    }
    const name = this.kinds[cell.kind];
    const f = frame(name);
    const h = Math.min(cs * 0.8, (cs * 0.86 * f[4]) / f[3]) * s;
    if (cell.special) {
      // A bone-a-rang treat: ringed, with arrows showing which line it clears.
      ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -this.t * 20;
      ctx.beginPath(); ctx.arc(t.x, t.y, cs * 0.44 * s, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = RED;
      const a = cs * 0.46 * s;
      const tri = (x, y, dx, dy) => { ctx.beginPath(); ctx.moveTo(x + dx * 7, y + dy * 7); ctx.lineTo(x - dy * 5, y + dx * 5); ctx.lineTo(x + dy * 5, y - dx * 5); ctx.fill(); };
      if (cell.special === 'rang-h') { tri(t.x - a, t.y, -1, 0); tri(t.x + a, t.y, 1, 0); } else { tri(t.x, t.y - a, 0, -1); tri(t.x, t.y + a, 0, 1); }
    }
    draw(ctx, name, t.x, t.y, h, { ay: 0.5 });
  }

  drawSide(ctx) {
    const H = view.H, cs = this.cs;
    const lx = view.lefty ? Math.min(view.W - 70 - view.safe.r, this.bx + this.bw + 86) : Math.max(70 + view.safe.l, this.bx - 86);
    // Goals and moves on a little card.
    const gap = this.goals.length > 2 ? 26 : 30, cardH = 58 + this.goals.length * gap;
    panel(ctx, lx - 54, this.by - 2, 108, cardH, { r: 12 });
    text(ctx, this.goals.length > 2 ? 'To do' : 'Rescue', lx, this.by + 14, { size: 16, edge: false, color: '#56617a' });
    this.goals.forEach((g, i) => {
      const y = this.by + 38 + i * gap, k = 1 + (g.pop || 0) * 0.3;
      if (g.special === 'button') {
        ctx.fillStyle = '#8a5a34'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(lx - 26, y, 9 * k, 0, 6.3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK; for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(lx - 26 + dx * 2.5, y + dy * 2.5, 1.2, 0, 6.3); ctx.fill(); }
      } else draw(ctx, g.special === 'acorn' ? 'acorn' : this.kinds[g.kind], lx - 26, y, 20 * k, { ay: 0.5 });
      const left = g.need - g.got;
      text(ctx, left > 0 ? String(left) : 'done!', lx + 16, y + 1, { size: left > 0 ? 24 : 18, edge: false, color: left > 0 ? INK : '#3d8a4e' });
    });
    const my = this.by + 42 + this.goals.length * gap;
    text(ctx, 'Moves', lx - 18, my, { size: 15, edge: false, color: '#56617a' });
    text(ctx, String(this.moves), lx + 26, my, { size: 24, edge: false, color: this.moves <= 3 ? RED : INK });
    // Chowder watches from the side. He begs when you run out and sniffs out a move when you stall.
    const pose = this.begT >= 0 || this.outro >= 0 ? 'beg' : this.barkFx > 0 ? 'bark' : this.hintMove ? 'sniff' : 'stand';
    const ch = pose === 'stand' ? 66 : frame(pose)[4] * CH * 0.92;
    const cy = H - 14;
    const halo = ctx.createRadialGradient(lx, cy - 30, 6, lx, cy - 30, 60);
    halo.addColorStop(0, 'rgba(255,252,240,0.9)'); halo.addColorStop(1, 'rgba(255,252,240,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(lx, cy - 30, 60, 0, 6.3); ctx.fill();
    draw(ctx, pose, lx, cy + (pose === 'beg' ? Math.sin(this.t * 10) * 1.5 : 0), ch, view.lefty ? { flip: true } : undefined);
    if (this.hintMove) {
      // The scent trail from his nose to the move.
      const p = this.cellXY(this.hintMove[0]);
      ctx.strokeStyle = 'rgba(120,170,90,0.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([3, 6]); ctx.lineDashOffset = -this.t * 24;
      ctx.beginPath(); ctx.moveTo(lx + 30, cy - 8);
      ctx.quadraticCurveTo((lx + p.x) / 2, cy + 6, p.x, p.y + cs * 0.3); ctx.stroke(); ctx.setLineDash([]);
    }
    // Bark button with its meter.
    const b = this.barkBtn, full = this.bark >= BARK_FULL;
    const pulse = full ? 1 + Math.sin(this.t * 8) * 0.06 : 1;
    button(ctx, b.x, b.y, b.r * pulse, 'BARK', { fill: full ? '#ffe9a8' : PAPER, size: 18, color: full ? RED : '#9a958a' });
    ctx.strokeStyle = full ? RED : '#56617a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(b.x, b.y - 1, b.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (this.bark / BARK_FULL)); ctx.stroke();
    if (this.squirrels.length) {
      draw(ctx, 'sq_arms', b.x, b.y - b.r - 16, 34);
      text(ctx, 'x' + this.squirrels.length, b.x + 26, b.y - b.r - 28, { size: 17 });
    }
  }
}
