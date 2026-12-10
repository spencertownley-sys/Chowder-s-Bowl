// The last page. Back where it began: the bowl is filled, one small squirrel
// gets one biscuit, and then the count of what Chowder kept.

import { view } from '../core/screen.js';
import { draw, picture } from '../core/assets.js';
import { music, sfx } from '../core/audio.js';
import { text, panel, caption, wash, INK, PAPER, RED, SLATE } from '../core/ui.js';
import { clamp, lerp, easeOut, easeOutBack, rng } from '../core/util.js';
import { G } from '../data/level.js';

const CARD_AT = 11;                 // seconds of story before the tally (a tap skips ahead)
export const PAWS = [0, 450, 800];  // treats needed for one, two and three paws
const PRAISE = ['A good dog.', 'A very good dog.', 'The best dog. Obviously.'];
const LINES = [
  [0.5, 3.6, 'The bowl is home, and full to the brim.'],
  [4.0, 7.0, 'One small squirrel stays behind. It looks hungry.'],
  [7.4, 10.6, 'Chowder shares. Just the one.'],
];

export const pawsFor = (treats) => (treats >= PAWS[2] ? 3 : treats >= PAWS[1] ? 2 : 1);

export class EndScene {
  constructor(game, dir) {
    this.game = game; this.dir = dir;
    this.t = 0; this.cardT = -1;
    this.allowPause = false;
    this.rand = rng(99);
    this.pour = [];
    this.paws = pawsFor(game.treats);
    music('home');
  }

  musicName() { return 'home'; }

  get card() { return this.cardT >= 0; }

  spot() { return { x: view.W / 2 - 90, y: 14 + view.safe.t + 180, w: 180, h: 36 }; }

  down(p) {
    if (!this.card) { if (this.t > 0.8) this.t = Math.max(this.t, CARD_AT); return; }
    const s = this.spot();
    if (this.cardT > 0.8 && p.x > s.x && p.x < s.x + s.w && p.y > s.y - 6 && p.y < s.y + s.h + 6) { sfx('bark'); this.dir.restart(); }
  }

  key(code, isDown) {
    if (!isDown || (code !== 'Enter' && code !== 'Space')) return;
    if (!this.card) this.t = Math.max(this.t, CARD_AT); else if (this.cardT > 0.8) this.dir.restart();
  }

  update(dt) {
    this.t += dt;
    if (this.t >= CARD_AT) { if (this.cardT < 0) { this.cardT = 0; this.paws = pawsFor(this.game.treats); sfx('win'); } this.cardT += dt; }
    // Treats tumble out of the sack into the bowl.
    if (this.t > 0.6 && this.t < 3.2 && this.pour.length < 40 && this.rand() < dt * 16) {
      this.pour.push({ t: 0, kind: ['t_bone', 't_bacon', 't_cheese', 't_paw', 't_fish'][Math.floor(this.rand() * 5)], dx: (this.rand() - 0.5) * 22, spin: (this.rand() - 0.5) * 10 });
      sfx('treat', this.pour.length);
    }
    for (const p of this.pour) p.t += dt;
    if (!this.gave && this.t > 8.3) { this.gave = true; sfx('fetch'); }
  }

  draw(ctx) {
    const W = view.W, H = view.H, t = this.t;
    // The street outside Chowder's house, where the story started.
    const img = picture('bg_street');
    const w = (img.width / img.height) * H;
    for (let x = -w * 0.1; x < W; x += w) ctx.drawImage(img, x, 0, w + 1, H);
    ctx.globalAlpha = 0.78;
    draw(ctx, 'house_blue', W * 0.2, G - 2, 220);
    draw(ctx, 'tree_round', W * 0.86, G - 2, 190);
    draw(ctx, 'lamp', W * 0.66, G - 2, 150);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(251,245,230,0.22)'; ctx.fillRect(0, 0, W, G);
    const gimg = picture('ground');
    const tw = 430, th = (gimg.height / gimg.width) * tw;
    for (let x = 0; x < W; x += tw) ctx.drawImage(gimg, x, G - 12, tw + 1, th);
    // Evening light.
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, 'rgba(255,170,110,0.26)'); sky.addColorStop(1, 'rgba(255,220,170,0.08)');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    const bx = W * 0.5, cx = W * 0.34;
    const full = clamp((t - 0.8) / 2.4, 0, 1);

    // Cushion and dog.
    draw(ctx, 'cushion', cx - 40, G + 3, 30);
    this.halo(ctx, cx, G - 30, 70);
    if (this.card && this.cardT > 0.5) draw(ctx, 'sleep', cx - 40, G - 6 + Math.sin(t * 2) * 0.8, 30);
    else if (t > 7.6 && t < 9) draw(ctx, 'sniff', cx + 26 + Math.sin(t * 9) * 2, G, 56);
    else draw(ctx, t < 3.4 ? 'beg' : 'stand', cx, G, t < 3.4 ? 74 : 72);

    // The sack, tipped over the bowl.
    const tip = easeOut(clamp((t - 0.3) / 0.5, 0, 1)) * (1 - clamp((t - 3.3) / 0.5, 0, 1));
    draw(ctx, 'sack', bx + 52, G - tip * 34, 58, { rot: -1.9 * tip, ay: 0.9 });
    for (const p of this.pour) {
      if (p.t > 0.5) continue;
      const k = p.t / 0.5;
      draw(ctx, p.kind, lerp(bx + 30, bx + p.dx * 0.5, k), lerp(G - 78, G - 26, k * k), 15, { ay: 0.5, rot: p.spin * p.t });
    }
    // The bowl, heaped higher as the sack empties.
    const heap = [[-16, 0, 't_bone'], [14, 1, 't_cheese'], [-2, -1, 't_bacon'], [-10, -9, 't_paw'], [9, -9, 't_fish'], [0, -17, 't_bone'], [-6, -24, 't_donut']];
    const shown = Math.round(full * heap.length);
    draw(ctx, 'bowl', bx, G + 2, 34);
    for (let i = 0; i < shown; i++) draw(ctx, heap[i][2], bx + heap[i][0], G - 26 + heap[i][1], 17, { ay: 0.5, rot: (i % 3 - 1) * 0.4 });

    // The squirrel who stayed.
    if (t > 3.6) {
      const k = easeOut(clamp((t - 3.6) / 1.6, 0, 1));
      const sx = lerp(W + 30, W * 0.7, k), hop = t > 8.4 ? Math.abs(Math.sin((t - 8.4) * 7)) * 9 * clamp(10.5 - t, 0, 1) : 0;
      ctx.fillStyle = 'rgba(60,50,40,0.18)'; ctx.beginPath(); ctx.ellipse(sx, G + 1, 15, 4, 0, 0, 6.3); ctx.fill();
      if (k < 1) draw(ctx, 'sq_run', sx, G - Math.abs(Math.sin(t * 12)) * 4, 30, { flip: true });
      else draw(ctx, t > 8.3 ? 'sq_arms' : 'sq_throw', sx, G - hop, 34, { flip: true });
      // One biscuit, nudged across.
      if (t > 7.6) {
        const q = easeOut(clamp((t - 7.6) / 0.7, 0, 1));
        if (t < 8.3) draw(ctx, 't_bone', lerp(bx + 4, sx - 8, q), G - 8 - Math.sin(q * Math.PI) * 16, 17, { ay: 0.5, rot: q * 6 });
        else draw(ctx, 't_bone', sx - 2, G - 40 - hop, 15, { ay: 0.5, rot: -0.3 });
      }
    }

    if (t < 0.6) wash(ctx, PAPER, 1 - t / 0.6);
    if (!this.card) {
      for (const [a, b, words] of LINES) if (t > a && t < b) caption(ctx, words, Math.min((t - a) * 4, (b - t) * 3));
      if (t > 2) text(ctx, 'tap to skip', W - 50 - view.safe.r, H - 14, { size: 13, color: SLATE, alpha: 0.7 });
      return;
    }
    this.drawCard(ctx);
  }

  halo(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 6, x, y, r);
    g.addColorStop(0, 'rgba(255,252,240,0.55)'); g.addColorStop(1, 'rgba(255,252,240,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
  }

  drawCard(ctx) {
    const W = view.W, H = view.H, g = this.game;
    wash(ctx, PAPER, 0.35 * clamp(this.cardT * 2, 0, 1));
    const k = easeOutBack(clamp(this.cardT / 0.5, 0, 1));
    const pw = Math.min(430, W - 50), ph = 224, top = 14 + view.safe.t + (1 - k) * -260;
    panel(ctx, W / 2 - pw / 2, top, pw, ph, { r: 18 });
    text(ctx, 'The End', W / 2, top + 28, { size: 32, edge: false });
    const tally = `${g.treats} treats in the bowl`;
    ctx.font = '24px "Patrick Hand", sans-serif';
    const tw = ctx.measureText(tally).width;
    draw(ctx, 't_bone', W / 2 - tw / 2 - 8, top + 61, 22, { ay: 0.5, rot: -0.2 });
    text(ctx, tally, W / 2 + 18, top + 62, { size: 24, edge: false, color: RED });
    // Paws pop in one at a time.
    for (let i = 0; i < 3; i++) {
      const on = i < this.paws, q = clamp((this.cardT - 0.7 - i * 0.35) / 0.3, 0, 1);
      const x = W / 2 + (i - 1) * 54, y = top + 101;
      if (on && q > 0) draw(ctx, 't_paw', x, y, 38 * easeOutBack(q), { ay: 0.5, rot: (i - 1) * 0.15 });
      else { ctx.strokeStyle = 'rgba(43,42,51,0.3)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, y, 17, 0, 6.3); ctx.stroke(); ctx.setLineDash([]); }
    }
    text(ctx, PRAISE[this.paws - 1], W / 2, top + 138, { size: 20, edge: false });
    const more = this.paws < 3 ? `${PAWS[this.paws]} treats earns another paw.` : '';
    const best = g.bestBefore > 0 ? `Best before today: ${g.bestBefore}.` : '';
    text(ctx, [more, best].filter(Boolean).join('  '), W / 2, top + 161, { size: 15, edge: false, color: SLATE });
    const s = this.spot();
    if (k < 0.99) return;
    panel(ctx, s.x, s.y, s.w, s.h, { r: 18, fill: '#fff3c4' });
    text(ctx, 'Play again', W / 2, s.y + s.h / 2 + 1, { size: 20, edge: false, color: INK });
  }
}
