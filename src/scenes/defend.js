// Guard the bowl. The camera looks down on Chowder's garden: one winding path
// from the gate to the bowl, toys set up beside it with treats, and Chowder
// himself to drag wherever the trouble is. A squirrel that gets through carries
// off treats; nothing ends the game.

import { view } from '../core/screen.js';
import { draw, picture } from '../core/assets.js';
import { sfx, music } from '../core/audio.js';
import { text, panel, button, inCircle, treatCounter, pauseButton, caption, hint, INK, PAPER, RED, SLATE } from '../core/ui.js';
import { clamp, lerp, easeOut, rng } from '../core/util.js';

// The path, gate to bowl, as fractions of the screen. A smooth curve is drawn through these.
const PATH = [[1.07, 0.27], [0.9, 0.27], [0.78, 0.42], [0.8, 0.66], [0.66, 0.78], [0.53, 0.62], [0.55, 0.36], [0.42, 0.24], [0.29, 0.36], [0.31, 0.62], [0.19, 0.72]];
// Rings where a toy can go.
const SPOTS = [[0.93, 0.5], [0.69, 0.22], [0.665, 0.52], [0.42, 0.5], [0.42, 0.84], [0.17, 0.42], [0.31, 0.86]];
const FREE_SPOT = 5;        // Chowder's own launcher starts here, by the bowl

const TOYS = {
  launcher: { cost: 60, icon: 'blaster', word: 'shoots', range: 105, every: 0.7, hurt: 1 },
  sprinkler: { cost: 45, icon: 'sprinkler', word: 'slows', range: 84, slow: 0.5 },
  mine: { cost: 25, icon: 'chicken', word: 'bang!', trigger: 44, range: 88, hurt: 4, stun: 1.3 },
  gnome: { cost: 40, icon: 'gnome', word: 'blocks', hp: 14 },
};
const TOY_ORDER = ['launcher', 'sprinkler', 'mine', 'gnome'];

// speed in units a second; takes = treats carried off from the bowl; gives = treats for beating it
const KINDS = {
  runner: { sprite: 'sq_run', h: 30, hp: 3, speed: 46, takes: 10, gives: 3 },
  scout: { sprite: 'sq_run', h: 23, hp: 2, speed: 78, takes: 10, gives: 3 },
  tough: { sprite: 'sq_acorn', h: 36, hp: 10, speed: 34, takes: 10, gives: 6 },
  king: { sprite: 'sq_boss', h: 52, hp: 80, speed: 25, takes: 30, gives: 40 },
};

// Each wave: a line of story, then groups of [start second, kind, how many, seconds apart].
const WAVES = [
  { say: 'Here they come! Tap a ring to set up a toy.', groups: [[0, 'runner', 8, 1.5]] },
  { say: 'Quick ones! A sprinkler slows them down.', groups: [[0, 'runner', 6, 1.3], [4, 'scout', 5, 0.9]] },
  { say: 'Big ones. A gnome will hold them up.', groups: [[0, 'tough', 3, 2.4], [1.5, 'runner', 8, 1.0], [9, 'scout', 6, 0.7]] },
  { say: 'More! A squeaky chicken goes off with a bang.', groups: [[0, 'scout', 7, 0.6], [2, 'tough', 4, 1.8], [6, 'runner', 10, 0.85]] },
  { say: 'The one in the hat is back. Everything you have got!', groups: [[0, 'runner', 9, 0.85], [3, 'king', 1, 0], [5, 'tough', 5, 1.6], [10, 'scout', 10, 0.55]] },
];

const INTRO_SECS = 6.5;      // two lines of story before the first squirrel
const REST_SECS = 7;         // breather between waves, for building
const CHOWDER_SPEED = 250;   // units a second
const BITE_REACH = 38;
const BITE_EVERY = 0.35;     // seconds
const BITE_HURT = 1;
const BARK_EVERY = 12;       // seconds between barks
const BARK_STUN = 2.2;
const BARK_SHOVE = 34;       // units back down the path
const SHOT_SPEED = 430;
const SPOT_R = 17;

export class DefendScene {
  constructor(game, dir) {
    this.game = game; this.dir = dir;
    this.rand = rng(777);
    this.t = 0; this.allowPause = true;
    this.sqs = []; this.shots = []; this.pops = []; this.rings = []; this.runaways = [];
    this.spots = SPOTS.map((s) => ({ fx: s[0], fy: s[1], toy: null }));
    this.wave = -1; this.waveT = 0; this.queue = []; this.rest = INTRO_SECS; this.won = -1;
    this.menu = -1;
    this.barkCool = 3; this.barkT = -1;
    this.c = { x: 0, y: 0, tx: 0, ty: 0, face: -1, anim: 0, bite: 0, chomp: 0, moving: false };
    this.drag = null; this.counterPop = 0; this.shake = 0;
    this.built = 0; this.dragged = false; this.lost = 0;
    this.msg = null;
    this.total = 0;
    this.layout();
    // Chowder sets his own launcher down by the bowl: one free toy to start with.
    this.spots[FREE_SPOT].toy = { kind: 'launcher', cool: 0, face: 1 };
    const p = this.at(this.total * 0.86);
    this.c.x = this.c.tx = p.x; this.c.y = this.c.ty = p.y;
    this.say('Home! The bowl is back on its mat.', 3);
    music('defend');
  }

  musicName() { return 'defend'; }

  say(words, secs) { this.msg = { words, t: 0, secs: secs || 3 }; }

  // ------------------------------------------------------------ the path
  layout() {
    const W = view.W, H = view.H;
    const P = PATH.map(([fx, fy]) => ({ x: fx * W, y: fy * H }));
    const pts = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < 22; j++) {
        const t = j / 22, t2 = t * t, t3 = t2 * t;
        pts.push({
          x: 0.5 * (2 * p1.x + (p2.x - p0.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (3 * p1.x - p0.x - 3 * p2.x + p3.x) * t3),
          y: 0.5 * (2 * p1.y + (p2.y - p0.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (3 * p1.y - p0.y - 3 * p2.y + p3.y) * t3),
        });
      }
    }
    pts.push({ x: P[P.length - 1].x, y: P[P.length - 1].y });
    let d = 0;
    pts[0].d = 0;
    for (let i = 1; i < pts.length; i++) { d += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].d = d; }
    // After a turn of the phone the path is a different length: keep everyone the same way along it.
    const k = this.total ? d / this.total : 1;
    for (const s of this.sqs) s.d *= k;
    this.pts = pts; this.total = d;
    this.bowl = pts[pts.length - 1];
    for (const s of this.spots) {
      s.x = s.fx * W; s.y = s.fy * H;
      const n = this.nearest(s.x, s.y);
      s.d = n.d; s.px = n.x; s.py = n.y;
    }
    this.btnBark = { x: view.lefty ? 46 + view.safe.l : W - 46 - view.safe.r, y: H - 46 - view.safe.b, r: 30 };
    const c = this.c;
    if (k !== 1) { const n = this.nearest(c.x, c.y); c.x = c.tx = n.x; c.y = c.ty = n.y; }
  }

  resize() { this.layout(); }

  at(d) {
    const pts = this.pts;
    if (d <= 0) return pts[0];
    if (d >= this.total) return pts[pts.length - 1];
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].d <= d) lo = mid; else hi = mid; }
    const a = pts[lo], b = pts[hi], k = (d - a.d) / (b.d - a.d || 1);
    return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), d };
  }

  nearest(x, y) {
    let best = this.pts[0], bd = Infinity;
    for (const p of this.pts) { const q = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (q < bd) { bd = q; best = p; } }
    return best;
  }

  // ------------------------------------------------------------ input
  menuButtons() {
    if (this.menu < 0) return [];
    const s = this.spots[this.menu], bw = 52, gap = 5, n = TOY_ORDER.length;
    const w = n * bw + (n - 1) * gap;
    const x0 = clamp(s.x - w / 2, 8 + view.safe.l, view.W - 8 - view.safe.r - w);
    const y = s.y > view.H * 0.5 ? s.y - SPOT_R - 70 : s.y + SPOT_R + 8;
    return TOY_ORDER.map((kind, i) => ({ kind, x: x0 + i * (bw + gap), y, w: bw, h: 62 }));
  }

  down(p) {
    if (this.won >= 0) return;
    if (this.menu >= 0) {
      for (const b of this.menuButtons()) {
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { this.build(this.spots[this.menu], b.kind); return; }
      }
      this.menu = -1;
    }
    const bb = this.btnBark;
    if (inCircle(p, bb.x, bb.y, bb.r + 8)) { this.bark(); return; }
    for (let i = 0; i < this.spots.length; i++) {
      const s = this.spots[i];
      if (!inCircle(p, s.x, s.y, SPOT_R + 10)) continue;
      if (s.toy) s.showT = 2; else { this.menu = i; sfx('swap'); }
      return;
    }
    this.drag = p.id; this.steer(p);
  }

  move(p) { if (p.id === this.drag) this.steer(p); }

  up(p) { if (p.id === this.drag) this.drag = null; }

  key(code, isDown) {
    if (!isDown) return;
    if (code === 'KeyB' || code === 'Space') this.bark();
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
    if (n >= 0 && this.menu >= 0) this.build(this.spots[this.menu], TOY_ORDER[n]);
  }

  // Chowder runs to the bit of path nearest the finger.
  steer(p) {
    const n = this.nearest(p.x, p.y);
    this.c.tx = n.x; this.c.ty = n.y; this.dragged = true;
  }

  build(spot, kind) {
    const toy = TOYS[kind];
    if (spot.toy) return;
    if (this.game.treats < toy.cost) { sfx('nope'); this.pops.push({ words: 'Not enough treats', x: spot.x, y: spot.y - 26, t: 0, color: RED }); return; }
    this.game.treats -= toy.cost;
    spot.toy = { kind, cool: 0.3, face: -1, hp: toy.hp || 0, t: 0 };
    spot.showT = 1.6;
    this.menu = -1; this.built++;
    sfx('buy');
    this.pops.push({ words: '-' + toy.cost, x: spot.x, y: spot.y - 30, t: 0, color: SLATE });
  }

  bark() {
    if (this.barkCool > 0 || this.won >= 0) return;
    this.barkCool = BARK_EVERY; this.barkT = 0; this.shake = 0.3;
    sfx('bark');
    for (const s of this.sqs) {
      if (s.dead) continue;
      s.stun = Math.max(s.stun, s.kind === 'king' ? BARK_STUN * 0.5 : BARK_STUN);
      s.d = Math.max(0, s.d - (s.kind === 'king' ? BARK_SHOVE * 0.3 : BARK_SHOVE));
    }
  }

  // ------------------------------------------------------------ update
  update(dt) {
    this.t += dt;
    if (this.msg) { this.msg.t += dt; if (this.msg.t > this.msg.secs) this.msg = null; }
    if (this.shake > 0) this.shake -= dt;
    if (this.counterPop > 0) this.counterPop = Math.max(0, this.counterPop - dt * 4);
    if (this.barkT >= 0) { this.barkT += dt; if (this.barkT > 0.7) this.barkT = -1; }
    if (this.barkCool > 0) this.barkCool -= dt;
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1.1);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < 0.5);
    for (const s of this.spots) if (s.showT > 0) s.showT -= dt;

    this.updateWaves(dt);
    this.updateSquirrels(dt);
    this.updateToys(dt);
    this.updateChowder(dt);

    for (const r of this.runaways) { r.t += dt; r.x -= 150 * dt; r.y -= 60 * dt; }
    this.runaways = this.runaways.filter((r) => r.t < 2);
    this.sqs = this.sqs.filter((s) => !(s.dead && s.deadT > 0.6) && !s.gone);
  }

  updateWaves(dt) {
    if (this.won >= 0) {
      this.won += dt;
      if (this.won > 4 && !this.left) { this.left = true; this.dir.go('end'); }
      return;
    }
    if (this.rest > 0) {
      this.rest -= dt;
      if (this.wave < 0 && !this.told && this.rest < INTRO_SECS - 3.1) { this.told = true; this.say('Uh oh. Every squirrel in the park is at the gate.', 3.2); sfx('squeak'); }
      if (this.rest > 0) return;
      this.wave++;
      if (this.wave >= WAVES.length) {
        this.won = 0; this.menu = -1;
        this.say('They give up! The bowl is safe.', 4);
        sfx('win');
        this.dir.checkpoint('end');
        return;
      }
      const w = WAVES[this.wave];
      this.queue = [];
      for (const [t0, kind, n, gap] of w.groups) for (let i = 0; i < n; i++) this.queue.push([t0 + i * gap, kind]);
      this.queue.sort((a, b) => a[0] - b[0]);
      this.waveT = 0;
      this.say(w.say, 4);
      return;
    }
    this.waveT += dt;
    while (this.queue.length && this.queue[0][0] <= this.waveT) this.spawn(this.queue.shift()[1]);
    if (!this.queue.length && !this.sqs.some((s) => !s.dead)) this.rest = this.wave === WAVES.length - 1 ? 1 : REST_SECS;
  }

  spawn(kind) {
    const k = KINDS[kind];
    this.sqs.push({ kind, k, d: 0, hp: k.hp, stun: 0, hitT: 0, wet: 0, x: this.pts[0].x, y: this.pts[0].y, face: -1,
      ox: (this.rand() - 0.5) * 12, oy: (this.rand() - 0.5) * 10, t: this.rand() * 6, dead: false, deadT: 0 });
    if (kind === 'king') sfx('thud');
  }

  updateSquirrels(dt) {
    for (const s of this.sqs) {
      s.t += dt;
      if (s.dead) { s.deadT += dt; continue; }
      if (s.hitT > 0) s.hitT -= dt;
      if (s.wet > 0) s.wet -= dt;
      let speed = s.k.speed;
      if (s.stun > 0) { s.stun -= dt; speed = 0; }
      for (const sp of this.spots) {
        const toy = sp.toy;
        if (!toy) continue;
        if (toy.kind === 'sprinkler') {
          const r = TOYS.sprinkler.range;
          if ((s.x - sp.x) * (s.x - sp.x) + (s.y - sp.y) * (s.y - sp.y) < r * r) { speed *= TOYS.sprinkler.slow; s.wet = 0.25; }
        } else if (toy.kind === 'gnome') {
          const gap = sp.d - s.d;
          if (gap > -4 && gap < 16) {
            // The one in the hat just kicks gnomes over. Everyone else has to gnaw.
            if (s.kind === 'king') toy.hp = 0; else if (s.stun <= 0) { speed = 0; toy.hp -= dt; toy.shook = 0.15; }
          }
        }
      }
      s.d += speed * dt;
      const p = this.at(s.d);
      const nx = p.x + s.ox, ny = p.y + s.oy;
      if (Math.abs(nx - s.x) > 0.05) s.face = nx < s.x ? -1 : 1;
      s.moving = speed > 0;
      s.x = nx; s.y = ny;
      if (s.d >= this.total) this.steal(s);
    }
    for (const sp of this.spots) {
      const toy = sp.toy;
      if (toy && toy.kind === 'gnome') {
        if (toy.shook > 0) toy.shook -= dt;
        if (toy.hp <= 0) { sp.toy = null; sfx('smash'); this.pops.push({ words: 'bonk', x: sp.px, y: sp.py - 30, t: 0 }); }
      }
    }
  }

  // Through to the bowl: off it goes with a mouthful. Costly, never fatal.
  steal(s) {
    const lose = Math.min(s.k.takes, this.game.treats);
    this.game.treats -= lose; this.lost += lose;
    s.gone = true;
    this.shake = 0.2; this.counterPop = 1;
    sfx('ouch');
    if (lose) this.pops.push({ words: '-' + lose, x: this.bowl.x, y: this.bowl.y - 34, t: 0, color: RED });
    this.runaways.push({ sprite: s.k.sprite, h: s.k.h, x: s.x, y: s.y, t: 0 });
  }

  hurt(s, n) {
    if (s.dead) return;
    s.hp -= n; s.hitT = 0.16;
    if (s.hp > 0) return;
    s.dead = true; s.deadT = 0;
    this.game.treats += s.k.gives; this.counterPop = 1;
    this.pops.push({ words: '+' + s.k.gives, x: s.x, y: s.y - s.k.h, t: 0 });
    sfx('hit');
  }

  updateToys(dt) {
    for (const sp of this.spots) {
      const toy = sp.toy;
      if (!toy) continue;
      toy.t = (toy.t || 0) + dt;
      if (toy.kick > 0) toy.kick -= dt;
      if (toy.kind === 'launcher') {
        toy.cool -= dt;
        if (toy.cool > 0) continue;
        const r = TOYS.launcher.range;
        let best = null;
        for (const s of this.sqs) {
          if (s.dead || (s.x - sp.x) * (s.x - sp.x) + (s.y - sp.y) * (s.y - sp.y) > r * r) continue;
          if (!best || s.d > best.d) best = s;
        }
        if (!best) continue;
        toy.cool = TOYS.launcher.every; toy.face = best.x < sp.x ? -1 : 1; toy.kick = 0.12;
        this.shots.push({ x: sp.x + toy.face * 10, y: sp.y - 22, to: best, tx: best.x, ty: best.y - 12 });
        sfx('pop');
      } else if (toy.kind === 'mine') {
        const m = TOYS.mine;
        if (!this.sqs.some((s) => !s.dead && Math.hypot(s.x - sp.px, s.y - sp.py) < m.trigger)) continue;
        sp.toy = null;
        this.rings.push({ x: sp.px, y: sp.py, r: m.range, t: 0, words: 'SQUEAK!' });
        this.shake = 0.3; sfx('boom');
        for (const s of this.sqs) if (!s.dead && Math.hypot(s.x - sp.px, s.y - sp.py) < m.range) { s.stun = Math.max(s.stun, m.stun); this.hurt(s, m.hurt); }
      }
    }
    for (const b of this.shots) {
      if (!b.to.dead && !b.to.gone) { b.tx = b.to.x; b.ty = b.to.y - 12; }
      const dx = b.tx - b.x, dy = b.ty - b.y, dist = Math.hypot(dx, dy), step = SHOT_SPEED * dt;
      if (dist <= step + 4) { b.done = true; this.hurt(b.to, TOYS.launcher.hurt); } else { b.x += (dx / dist) * step; b.y += (dy / dist) * step; }
    }
    this.shots = this.shots.filter((b) => !b.done);
  }

  updateChowder(dt) {
    const c = this.c;
    const dx = c.tx - c.x, dy = c.ty - c.y, dist = Math.hypot(dx, dy);
    c.moving = dist > 2;
    if (c.moving) {
      const step = Math.min(dist, CHOWDER_SPEED * dt);
      c.x += (dx / dist) * step; c.y += (dy / dist) * step;
      if (Math.abs(dx) > 1) c.face = dx < 0 ? -1 : 1;
      c.anim += dt * 13;
    }
    if (c.chomp > 0) c.chomp -= dt;
    c.bite -= dt;
    if (c.bite > 0 || this.won >= 0) return;
    let best = null, bd = BITE_REACH;
    for (const s of this.sqs) { if (s.dead) continue; const q = Math.hypot(s.x - c.x, s.y - c.y); if (q < bd) { bd = q; best = s; } }
    if (!best) return;
    c.bite = BITE_EVERY; c.chomp = 0.18;
    if (!c.moving) c.face = best.x < c.x ? -1 : 1;
    this.hurt(best, BITE_HURT);
    sfx('punch');
  }

  // ------------------------------------------------------------ drawing
  draw(ctx) {
    const W = view.W, H = view.H, c = this.c;
    ctx.save();
    if (this.shake > 0 && !view.calm) ctx.translate((Math.random() - 0.5) * 16 * this.shake, (Math.random() - 0.5) * 12 * this.shake);
    const img = picture('garden');
    const sc = Math.max(W / img.width, H / img.height) * 1.03;
    ctx.drawImage(img, (W - img.width * sc) / 2, (H - img.height * sc) / 2, img.width * sc, img.height * sc);

    this.drawPath(ctx);
    for (let i = 0; i < this.spots.length; i++) this.drawSpot(ctx, this.spots[i], i);

    // The mat and the bowl at the end of the path.
    const b = this.bowl;
    ctx.fillStyle = '#b98a4e'; ctx.strokeStyle = 'rgba(43,42,51,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(b.x, b.y + 2, 30, 15, 0, 0, 6.3); ctx.fill(); ctx.stroke();
    draw(ctx, 'bowl', b.x, b.y + 9, 22);
    if (this.game.treats > 0) { draw(ctx, 't_bone', b.x - 5, b.y - 9, 11, { ay: 0.5, rot: -0.4 }); draw(ctx, 't_paw', b.x + 7, b.y - 10, 11, { ay: 0.5 }); }

    // Everything that stands on the lawn, nearest the bottom drawn last.
    const list = [];
    for (const s of this.sqs) list.push({ y: s.y, s });
    for (const sp of this.spots) if (sp.toy) list.push({ y: sp.toy.kind === 'gnome' ? sp.py : sp.y, sp });
    list.push({ y: c.y, c: true });
    list.sort((p, q) => p.y - q.y);
    for (const it of list) {
      if (it.s) this.drawSquirrel(ctx, it.s);
      else if (it.sp) this.drawToy(ctx, it.sp);
      else this.drawChowder(ctx);
    }
    for (const r of this.runaways) {
      const a = clamp(1.6 - r.t, 0, 1);
      draw(ctx, r.sprite, r.x, r.y - Math.abs(Math.sin(r.t * 16)) * 5, r.h, { flip: true, alpha: a });
      draw(ctx, 't_bone', r.x - 4, r.y - r.h - 2, 12, { ay: 0.5, alpha: a });
    }
    for (const s of this.shots) draw(ctx, 't_ball', s.x, s.y, 10, { ay: 0.5, rot: this.t * 14 });
    for (const r of this.rings) {
      const k = r.t / 0.5;
      ctx.strokeStyle = `rgba(255,190,50,${1 - k})`; ctx.lineWidth = 8 * (1 - k) + 2;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r * easeOut(k), 0, 6.3); ctx.stroke();
      text(ctx, r.words, r.x, r.y - 26 - k * 16, { size: 24, color: RED, alpha: 1 - k });
    }
    if (this.barkT >= 0) {
      const k = this.barkT / 0.7;
      ctx.strokeStyle = `rgba(216,67,59,${0.7 * (1 - k)})`; ctx.lineWidth = 7 * (1 - k) + 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(c.x, c.y - 14, Math.max(0, k - i * 0.12) * W * 0.7, 0, 6.3); ctx.stroke(); }
      text(ctx, 'WOOF!', c.x, c.y - 62 - k * 20, { size: 34, color: RED, alpha: 1 - k });
    }
    for (const p of this.pops) text(ctx, p.words, p.x, p.y - easeOut(Math.min(1, p.t)) * 22, { size: 18, color: p.color || INK, alpha: clamp(2.6 - p.t * 2.6, 0, 1) });
    ctx.restore();
    this.drawHud(ctx);
  }

  drawPath(ctx) {
    const pts = this.pts;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const trace = () => { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); };
    trace(); ctx.strokeStyle = 'rgba(120,96,60,0.35)'; ctx.lineWidth = 31; ctx.stroke();
    trace(); ctx.strokeStyle = '#dcc596'; ctx.lineWidth = 27; ctx.stroke();
    trace(); ctx.strokeStyle = '#ead9b0'; ctx.lineWidth = 19; ctx.stroke();
    // Paw prints of everyone who has ever used this path.
    ctx.fillStyle = 'rgba(150,120,80,0.35)';
    for (let d = 30; d < this.total; d += 46) { const p = this.at(d); ctx.beginPath(); ctx.arc(p.x + ((d / 46) % 2 ? 5 : -5), p.y, 2.4, 0, 6.3); ctx.fill(); }
    ctx.lineCap = 'butt';
  }

  drawSpot(ctx, s, i) {
    if (s.toy) {
      if (s.showT > 0 && TOYS[s.toy.kind].range) {
        const a = Math.min(1, s.showT) * 0.5, cx = s.toy.kind === 'mine' ? s.px : s.x, cy = s.toy.kind === 'mine' ? s.py : s.y;
        ctx.fillStyle = `rgba(255,255,255,${a * 0.3})`; ctx.strokeStyle = `rgba(43,42,51,${a})`; ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.arc(cx, cy, TOYS[s.toy.kind].range, 0, 6.3); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
      }
      return;
    }
    const open = this.menu === i;
    const pulse = this.built === 0 && this.wave >= 0 ? Math.sin(this.t * 6 + i) * 2.5 : 0;
    ctx.fillStyle = open ? 'rgba(255,243,196,0.9)' : 'rgba(251,245,230,0.55)';
    ctx.strokeStyle = 'rgba(43,42,51,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(s.x, s.y, SPOT_R + pulse, 0, 6.3); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    text(ctx, '+', s.x, s.y, { size: 22, edge: false, color: 'rgba(43,42,51,0.75)' });
  }

  shadow(ctx, x, y, r) {
    ctx.fillStyle = 'rgba(50,70,40,0.25)';
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.38, 0, 0, 6.3); ctx.fill();
  }

  drawToy(ctx, sp) {
    const toy = sp.toy;
    if (toy.kind === 'launcher') {
      this.shadow(ctx, sp.x, sp.y + 6, 17);
      draw(ctx, 'crate', sp.x, sp.y + 10, 22);
      const kick = toy.kick > 0 ? 3 : 0;
      draw(ctx, 'blaster', sp.x - toy.face * kick, sp.y - 8, 19, { flip: toy.face < 0 });
    } else if (toy.kind === 'sprinkler') {
      const r = TOYS.sprinkler.range;
      ctx.fillStyle = 'rgba(150,205,245,0.16)'; ctx.beginPath(); ctx.arc(sp.x, sp.y, r, 0, 6.3); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 10; i++) {
        const a = this.t * 2.4 + i * 0.63, k = ((this.t * 1.3 + i * 0.37) % 1);
        ctx.beginPath(); ctx.arc(sp.x + Math.cos(a) * r * k, sp.y + Math.sin(a) * r * k * 0.9, 2.2 * (1 - k) + 0.8, 0, 6.3); ctx.fill();
      }
      this.shadow(ctx, sp.x, sp.y + 8, 15);
      draw(ctx, 'sprinkler', sp.x, sp.y + 10, 26);
    } else if (toy.kind === 'mine') {
      // The chicken waits on the path itself.
      this.shadow(ctx, sp.px, sp.py + 3, 13);
      draw(ctx, 'chicken', sp.px, sp.py + 5 - Math.abs(Math.sin(toy.t * 4)) * 2, 17);
    } else {
      const jig = toy.shook > 0 ? Math.sin(this.t * 60) * 2.5 : 0;
      this.shadow(ctx, sp.px, sp.py + 3, 13);
      draw(ctx, 'gnome', sp.px + jig, sp.py + 5, 38);
      const k = toy.hp / TOYS.gnome.hp;
      if (k < 1) this.bar(ctx, sp.px, sp.py - 40, k);
    }
  }

  bar(ctx, x, y, k) {
    ctx.fillStyle = PAPER; ctx.fillRect(x - 12, y, 24, 4);
    ctx.fillStyle = RED; ctx.fillRect(x - 12, y, 24 * clamp(k, 0, 1), 4);
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(x - 12, y, 24, 4);
  }

  drawSquirrel(ctx, s) {
    const k = s.k;
    if (s.dead) {
      const q = s.deadT / 0.6;
      draw(ctx, 'sq_hit', s.x, s.y - k.h * 0.5 - Math.sin(q * Math.PI) * 26, k.h, { ay: 0.5, rot: q * 7, alpha: 1 - q });
      return;
    }
    this.shadow(ctx, s.x, s.y, k.h * 0.36);
    const bob = s.moving ? Math.abs(Math.sin(s.t * 13)) * 4 : 0;
    const o = { flip: s.face < 0 };
    if (s.hitT > 0) { o.sy = 0.86; o.sx = 1.12; }
    draw(ctx, k.sprite, s.x, s.y - bob, k.h, o);
    if (s.wet > 0) { ctx.fillStyle = 'rgba(120,180,235,0.9)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(s.x - 8 + i * 8, s.y - k.h - 3 + ((s.t * 30 + i * 5) % 9), 1.7, 0, 6.3); ctx.fill(); } }
    if (s.stun > 0) for (let i = 0; i < 3; i++) text(ctx, '*', s.x + Math.cos(s.t * 7 + i * 2.1) * 10, s.y - k.h - 4 + Math.sin(s.t * 7 + i * 2.1) * 3, { size: 14, color: '#d9a400' });
    if (s.hp < k.hp && k.hp > 3) this.bar(ctx, s.x, s.y - k.h - 8, s.hp / k.hp);
  }

  drawChowder(ctx) {
    const c = this.c;
    // A pale ring under him: a black dog on a green lawn needs help to stand out.
    ctx.fillStyle = 'rgba(255,252,240,0.5)'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 27, 11, 0, 0, 6.3); ctx.fill();
    ctx.strokeStyle = 'rgba(216,67,59,0.55)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.ellipse(c.x, c.y, BITE_REACH, BITE_REACH * 0.42, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
    const name = c.chomp > 0 ? 'bark' : c.moving ? 'run' + (Math.floor(c.anim) % 4) : 'stand';
    const h = name === 'stand' ? 40 : name === 'bark' ? 40 : 34;
    draw(ctx, name, c.x + (c.chomp > 0 ? c.face * 4 : 0), c.y + 4, h, { flip: c.face < 0 });
  }

  drawHud(ctx) {
    const W = view.W, H = view.H;
    treatCounter(ctx, this.game.treats, this.counterPop);
    pauseButton(ctx);
    for (let i = 0; i < WAVES.length; i++) {
      ctx.beginPath(); ctx.arc(W / 2 - 32 + i * 16, 22 + view.safe.t, 5, 0, 6.3);
      ctx.fillStyle = i < this.wave || this.won >= 0 ? RED : i === this.wave ? '#f0b8a0' : PAPER; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    }
    if (this.msg) caption(ctx, this.msg.words, Math.min(this.msg.t * 4, (this.msg.secs - this.msg.t) * 3), 54 + view.safe.t);
    else if (this.rest > 0 && this.wave >= 0 && this.wave < WAVES.length - 1 && this.won < 0) text(ctx, 'More on the way in ' + Math.ceil(this.rest), W / 2, 46 + view.safe.t, { size: 16 });
    if (this.won >= 0) return;

    const bb = this.btnBark, ready = this.barkCool <= 0;
    button(ctx, bb.x, bb.y, bb.r, 'BARK', { size: 16, fill: ready ? '#ffd27a' : '#eee7d6', alpha: ready ? 0.95 : 0.6 });
    if (!ready) {
      ctx.strokeStyle = RED; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(bb.x, bb.y, bb.r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - this.barkCool / BARK_EVERY)); ctx.stroke(); ctx.lineCap = 'butt';
    }

    if (this.menu >= 0) {
      for (const b of this.menuButtons()) {
        const toy = TOYS[b.kind], can = this.game.treats >= toy.cost;
        panel(ctx, b.x, b.y, b.w, b.h, { r: 10, fill: can ? '#fff8d8' : '#e9e3d4' });
        draw(ctx, toy.icon, b.x + b.w / 2, b.y + 17, b.kind === 'gnome' ? 26 : 22, { ay: 0.5, alpha: can ? 1 : 0.55 });
        text(ctx, toy.word, b.x + b.w / 2, b.y + 37, { size: 13, edge: false, color: SLATE });
        draw(ctx, 't_bone', b.x + 13, b.y + 51, 9, { ay: 0.5, rot: -0.2 });
        text(ctx, String(toy.cost), b.x + b.w / 2 + 6, b.y + 51, { size: 15, edge: false, color: can ? INK : RED });
      }
    } else if (this.wave >= 0 && this.built === 0) {
      const s = this.spots[3];
      hint(ctx, 'Tap a ring to set up a toy', s.x, s.y + 40, this.t);
    } else if (this.wave >= 0 && !this.dragged && this.built > 0) {
      hint(ctx, 'Drag along the path: Chowder bites!', clamp(this.c.x + 40, 150, W - 150), this.c.y - 58, this.t);
    }
  }
}
