// The last page of this first build: a "to be continued" card, then back to the start.

import { view } from '../core/screen.js';
import { draw, picture } from '../core/assets.js';
import { music, sfx } from '../core/audio.js';
import { text, panel, wash, INK, RED } from '../core/ui.js';
import { clamp, easeOutBack } from '../core/util.js';

export class EndScene {
  constructor(game, dir) {
    this.game = game; this.dir = dir;
    this.t = 0;
    this.allowPause = false;
    music('match');
  }

  spot() { return { x: view.W / 2 - 110, y: view.H - 92, w: 220, h: 46 }; }

  down(p) {
    const s = this.spot();
    if (this.t > 1 && p.x > s.x && p.x < s.x + s.w && p.y > s.y - 6 && p.y < s.y + s.h + 6) { sfx('bark'); this.dir.restart(); }
  }

  key(code, isDown) { if (isDown && this.t > 1 && (code === 'Enter' || code === 'Space')) this.dir.restart(); }

  update(dt) { this.t += dt; }

  draw(ctx) {
    const W = view.W, H = view.H;
    const img = picture('bg_park');
    const w = Math.max(W, (img.width / img.height) * H);
    ctx.drawImage(img, (W - w) / 2, 0, w, (img.height / img.width) * w);
    wash(ctx, '#fbf5e6', 0.45);
    const k = easeOutBack(clamp(this.t / 0.5, 0, 1));
    const pw = Math.min(520, W - 60) * k, ph = 250 * k;
    panel(ctx, W / 2 - pw / 2, 36 + (250 - ph) / 2, pw, ph, { r: 18 });
    if (k < 0.95) return;
    text(ctx, 'To be continued...', W / 2, 72, { size: 34, edge: false });
    text(ctx, 'The thief got away over the fence, bowl and all.', W / 2, 108, { size: 18, edge: false, color: '#56617a' });
    text(ctx, "But a dog's nose never loses a scent.", W / 2, 130, { size: 18, edge: false, color: '#56617a' });
    const tally = `${this.game.treats} treats rescued`;
    ctx.font = '24px "Patrick Hand", sans-serif';
    const tw = ctx.measureText(tally).width;
    draw(ctx, 't_bone', W / 2 - tw / 2 - 8, 168, 22, { ay: 0.5, rot: -0.2 });
    text(ctx, tally, W / 2 + 18, 169, { size: 24, edge: false, color: RED });
    draw(ctx, 'sniff', W / 2 - pw / 2 + 62, 282, 44);
    const s = this.spot();
    panel(ctx, s.x, s.y, s.w, s.h, { r: 23, fill: '#fff3c4' });
    text(ctx, 'Play again from the start', W / 2, s.y + s.h / 2 + 1, { size: 20, edge: false, color: INK });
    text(ctx, 'First playable build: the full story is still to come.', W / 2, H - 22, { size: 14, color: '#56617a' });
  }
}
