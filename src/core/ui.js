// Shared drawing for words, paper panels, buttons and the treat counter.

import { view } from './screen.js';
import { draw } from './assets.js';

export const INK = '#2b2a33';
export const PAPER = '#fbf5e6';
export const RED = '#d8433b';
export const SLATE = '#56617a';
const FONT = '"Patrick Hand", "Comic Sans MS", "Trebuchet MS", sans-serif';

// Words with a paper-coloured edge so they read over any painting.
export function text(ctx, str, x, y, o) {
  o = o || {};
  ctx.font = `${o.size || 18}px ${FONT}`;
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = o.base || 'middle';
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  if (o.edge !== false) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = o.edgeW || Math.max(3, (o.size || 18) / 5);
    ctx.strokeStyle = o.edgeColor || PAPER;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = o.color || INK;
  ctx.fillText(str, x, y);
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A sheet of storybook paper with an ink edge.
export function panel(ctx, x, y, w, h, o) {
  o = o || {};
  ctx.save();
  ctx.shadowColor = 'rgba(43,42,51,0.18)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, o.r || 12);
  ctx.fillStyle = o.fill || PAPER;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, o.r || 12);
  ctx.lineWidth = o.lw || 2;
  ctx.strokeStyle = o.stroke || INK;
  ctx.stroke();
}

// Round on-screen button. Returns nothing; hit-testing is done by the scene.
export function button(ctx, x, y, r, label, o) {
  o = o || {};
  ctx.save();
  ctx.globalAlpha = o.alpha === undefined ? 0.92 : o.alpha;
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(43,42,51,0.25)'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - (o.pressed ? 0 : 1), r, 0, Math.PI * 2);
  ctx.fillStyle = o.fill || PAPER; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
  if (o.icon) draw(ctx, o.icon, x, y + (o.iconDy || 0), o.iconH || r * 1.1, { ay: 0.5 });
  if (label) text(ctx, label, x, y + (o.icon ? r * 0.62 : 0), { size: o.size || 14, color: o.color || INK, edge: !!o.icon });
}

export function inCircle(p, x, y, r) {
  const dx = p.x - x, dy = p.y - y;
  return dx * dx + dy * dy <= r * r;
}

// Treat counter, top-left. `pop` (0..1) makes it bounce when a treat lands.
export function treatCounter(ctx, n, pop) {
  const x = 14 + view.safe.l, y = 12 + view.safe.t;
  panel(ctx, x, y, 78, 28, { r: 14 });
  draw(ctx, 't_bone', x + 20, y + 14, 15 * (1 + (pop || 0) * 0.35), { ay: 0.5, rot: -0.2 });
  text(ctx, String(n), x + 52, y + 15, { size: 20, edge: false });
}

export const pauseSpot = () => ({ x: view.W - 26 - view.safe.r, y: 26 + view.safe.t, r: 15 });

export function pauseButton(ctx) {
  const p = pauseSpot();
  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
  ctx.fillStyle = PAPER; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.fillRect(p.x - 5, p.y - 6, 3.5, 12);
  ctx.fillRect(p.x + 1.5, p.y - 6, 3.5, 12);
  ctx.restore();
}

// A small caption ribbon near the top of the screen: the story in a few words.
export function caption(ctx, str, alpha, y) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.font = `19px ${FONT}`;
  // A long line on a narrow screen is set a little smaller rather than running off the paper.
  const raw = ctx.measureText(str).width, room = view.W - 56 - view.safe.l - view.safe.r;
  const size = raw > room ? Math.max(14, Math.floor(19 * room / raw)) : 19;
  const w = raw * (size / 19) + 36;
  const cy = y || 58 + view.safe.t;
  panel(ctx, view.W / 2 - w / 2, cy - 17, w, 34, { r: 17 });
  text(ctx, str, view.W / 2, cy + 1, { size, edge: false });
  ctx.restore();
}

// A hint bubble that points at where to touch.
export function hint(ctx, str, x, y, t) {
  const bob = Math.sin(t * 6) * 3;
  ctx.save();
  ctx.font = `17px ${FONT}`;
  const w = ctx.measureText(str).width + 26;
  panel(ctx, x - w / 2, y - 15 + bob, w, 30, { r: 15, fill: '#fff8d8' });
  text(ctx, str, x, y + 1 + bob, { size: 17, edge: false });
  ctx.restore();
}

// Soft watercolour wash over the whole screen.
export function wash(ctx, color, alpha) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, view.W, view.H);
  ctx.restore();
}
