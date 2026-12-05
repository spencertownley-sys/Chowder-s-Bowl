// Touch, mouse and keyboard input, reported in game units.
// The current scene receives down / move / up calls plus key presses.

import { toGame } from './screen.js';

export const pointers = new Map(); // id -> { id, x, y, sx, sy, t }
export const keys = new Set();
let target = null;

export function setInputTarget(t) { target = t; }

export function setupInput(el) {
  const down = (e) => {
    e.preventDefault();
    const g = toGame(e.clientX, e.clientY);
    const p = { id: e.pointerId, x: g.x, y: g.y, sx: g.x, sy: g.y, t: performance.now() };
    pointers.set(p.id, p);
    if (target && target.down) target.down(p);
  };
  const move = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const g = toGame(e.clientX, e.clientY);
    p.x = g.x; p.y = g.y;
    if (target && target.move) target.move(p);
  };
  const up = (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    if (target && target.up) target.up(p);
  };
  el.addEventListener('pointerdown', down, { passive: false });
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (target && target.key) target.key(e.code, true);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (target && target.key) target.key(e.code, false);
  });
  addEventListener('blur', () => { pointers.clear(); keys.clear(); });
}
