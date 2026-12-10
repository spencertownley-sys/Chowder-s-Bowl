// Fits the game to the phone. The game is always landscape: 360 units tall and
// between 520 and 860 units wide. A phone held upright gets the picture turned
// on its side instead of a "please rotate" message, so play starts at once.

import { clamp } from './util.js';

export const view = {
  W: 780, H: 360, scale: 1, rotated: false, dpr: 1, ox: 0, oy: 0,
  safe: { l: 0, r: 0, t: 0, b: 0 },
  // Two comfort settings from the pause sheet. calm: no screen shake or page-turn squeeze.
  // lefty: thumbs swapped, so the busy buttons sit under the left hand.
  calm: false, lefty: false,
};

let canvas, ctx, onResize;

export function setupScreen(el, cb) {
  canvas = el;
  ctx = canvas.getContext('2d');
  onResize = cb;
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 120));
  if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  fit();
  return ctx;
}

function fit() {
  const vw = innerWidth, vh = innerHeight;
  const coarse = matchMedia('(pointer: coarse)').matches;
  view.rotated = coarse && vh > vw;
  const cw = view.rotated ? vh : vw;
  const ch = view.rotated ? vw : vh;
  view.W = Math.round(clamp((view.H * cw) / ch, 520, 860));
  view.scale = Math.min(cw / view.W, ch / view.H);
  const cssW = view.W * view.scale, cssH = view.H * view.scale;
  view.ox = (cw - cssW) / 2;
  view.oy = (ch - cssH) / 2;
  let dpr = Math.min(devicePixelRatio || 1, 3);
  if (cssW * dpr > 2400) dpr = 2400 / cssW;
  view.dpr = dpr;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  canvas.style.transform = view.rotated
    ? `translate(${vw - view.oy}px, ${view.ox}px) rotate(90deg)`
    : `translate(${view.ox}px, ${view.oy}px)`;
  // Notches and rounded corners, converted into game units.
  const cs = getComputedStyle(document.getElementById('safe'));
  const px = (v) => (parseFloat(v) || 0) / view.scale;
  const top = px(cs.paddingTop), right = px(cs.paddingRight);
  const bottom = px(cs.paddingBottom), left = px(cs.paddingLeft);
  view.safe = view.rotated
    ? { l: top, r: bottom, t: right, b: left }
    : { l: left, r: right, t: top, b: bottom };
  if (onResize) onResize();
}

// Call at the start of every frame so drawing uses game units.
export function beginFrame() {
  const k = view.scale * view.dpr;
  ctx.setTransform(k, 0, 0, k, 0, 0);
}

// Screen position of a touch -> position in game units.
export function toGame(clientX, clientY) {
  let u, v;
  if (view.rotated) {
    u = clientY - view.ox;
    v = innerWidth - view.oy - clientX;
  } else {
    u = clientX - view.ox;
    v = clientY - view.oy;
  }
  return { x: u / view.scale, y: v / view.scale };
}
