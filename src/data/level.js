// The whole chase is one continuous painted world, laid out here by hand.
// Positions are worked out from "seconds of running" so the rhythm is easy to tune.

import { rng, pick } from '../core/util.js';

export const G = 298;            // ground line (game units from the top; the screen is 360 tall)
export const SPEED1 = 230;       // street chase speed, units per second
export const SPEED2 = 262;       // park chase speed
export const START_X = 200;      // Chowder's cushion

// Ground obstacles: sprite, drawn height, and how much of the drawing is solid.
export const HURDLES = {
  hurdle: { h: 30, solidW: 0.7, solidH: 0.8 },
  hydrant: { h: 36, solidW: 0.6, solidH: 0.85 },
  trashcan: { h: 44, solidW: 0.7, solidH: 0.85 },
  gnome: { h: 38, solidW: 0.6, solidH: 0.85 },
  hedge: { h: 40, solidW: 0.75, solidH: 0.8 },
  wall: { h: 34, solidW: 0.85, solidH: 0.85 },
  sprinkler: { h: 38, solidW: 0.55, solidH: 0.75 },
};

function builder() {
  const ents = [];
  const add = (e) => { ents.push(e); return e; };
  const line = (x, n, gap, y) => { for (let i = 0; i < n; i++) add({ type: 'treat', x: x + i * (gap || 26), y: y === undefined ? G - 16 : y }); };
  const arc = (cx, width, height, n) => {
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0.5 : i / (n - 1);
      add({ type: 'treat', x: cx - width / 2 + width * u, y: G - 18 - height * 4 * u * (1 - u) });
    }
  };
  return { ents, add, line, arc };
}

export function buildLevel() {
  const { ents, add, line, arc } = builder();
  const hurdle = (x, sprite) => add({ type: 'hurdle', sprite, x });
  const over = (x, sprite) => add({ type: 'over', sprite, x });
  const sq = (x) => add({ type: 'sq', x });
  const crate = (x, y) => add({ type: 'crate', x, y: y === undefined ? G - 96 : y });
  const plat = (x, y) => add({ type: 'plat', x, y, w: 84 });
  const cue = (x, kind, until) => add({ type: 'cue', x, kind, until });
  const deco = (x, sprite, h, alpha) => add({ type: 'deco', sprite, x, h, alpha: alpha === undefined ? 0.75 : alpha });

  // ---------- Home yard ----------
  deco(70, 'house_yellow', 190, 1);
  deco(430, 'fence', 46, 0.8); deco(545, 'fence', 46, 0.8);
  add({ type: 'title', x: 700 });
  deco(960, 'fence', 46, 0.8); deco(1075, 'fence', 46, 0.8);
  deco(1210, 'mailbox', 60, 0.9);

  // ---------- Street: the first minute, beat by beat ----------
  const a = (t) => START_X + SPEED1 * t;
  line(a(1.2), 9);                                         // 0:05 a trail of treats: running already feels good
  cue(a(3.7), 'jump', a(5.0)); hurdle(a(5.0), 'hurdle'); arc(a(5.0), 150, 78, 7);   // 0:09 first jump
  hurdle(a(7.3), 'hydrant'); arc(a(7.3), 150, 78, 7);                               // 0:11 again, no hint
  cue(a(8.7), 'slide', a(9.9)); over(a(9.9), 'laundry'); line(a(9.9) - 52, 5, 26, G - 10); // 0:14 first slide
  over(a(12.2), 'laundry'); line(a(12.2) - 52, 5, 26, G - 10);
  cue(a(13.5), 'dig', a(14.6)); add({ type: 'mound', x: a(14.6) });                  // 0:19 dig: sliding is also a reward
  line(a(15.4), 4);
  cue(a(16.2), 'stomp', a(18.2)); sq(a(18.6));                                      // 0:22 first squirrel
  hurdle(a(20.2), 'trashcan'); arc(a(20.2), 160, 84, 7);
  sq(a(22.4));
  cue(a(22.9), 'crate', a(24.0)); crate(a(24.0)); crate(a(24.9));                    // 0:28 treat boxes
  plat(a(26.6), G - 62); line(a(26.6) - 26, 3, 26, G - 62 - 16);                    // 0:31 up onto planks
  plat(a(27.5), G - 112); crate(a(27.5) + 60, G - 112 - 60);
  hurdle(a(27.3), 'gnome'); hurdle(a(28.1), 'trashcan');
  line(a(29.0), 4);
  over(a(30.4), 'laundry'); hurdle(a(31.5), 'hurdle'); arc(a(31.5), 150, 78, 5);     // 0:35 slide, then jump
  add({ type: 'mound', x: a(33.3) });
  hurdle(a(34.6), 'hedge'); arc(a(34.6), 170, 86, 7);
  sq(a(37.2)); sq(a(38.0)); line(a(36.0), 4, 26, G - 70);                           // 0:41 two in a row: stomp chain
  line(a(38.2), 5);
  add({ type: 'zoom', x: a(40.2), y: G - 26 });                                     // 0:45 ZOOMIES
  hurdle(a(41.2), 'trashcan'); hurdle(a(42.0), 'gnome'); hurdle(a(42.9), 'trashcan');
  sq(a(44.6)); sq(a(45.2)); sq(a(45.8));
  hurdle(a(46.4), 'hurdle'); hurdle(a(47.2), 'trashcan');
  line(a(41.0), 60, 30);
  arc(a(51.2), 180, 60, 7);
  hurdle(a(53.0), 'hurdle'); hurdle(a(53.95), 'hydrant');                            // double jump rhythm
  over(a(55.6), 'laundry'); hurdle(a(56.6), 'hydrant'); over(a(57.7), 'laundry');    // slide, jump, slide
  line(a(55.6) - 40, 4, 26, G - 10); line(a(57.7) - 40, 4, 26, G - 10);
  sq(a(60.4)); crate(a(60.0)); crate(a(60.8));
  hurdle(a(61.9), 'hedge'); add({ type: 'puddle', x: a(62.9) }); hurdle(a(63.8), 'gnome'); sq(a(65.6));
  add({ type: 'mound', x: a(66.3) });
  arc(a(67.6), 200, 70, 8);
  const spillX = Math.round(a(69.5));
  deco(spillX + 190, 'lamp_basket', 150, 1);
  deco(spillX + 330, 'wall', 44, 0.8); deco(spillX + 520, 'tulips', 30, 0.85);

  // ---------- Park ----------
  const b = (t) => spillX + SPEED2 * t;
  line(b(1.6), 8);
  hurdle(b(4.3), 'wall'); arc(b(4.3), 170, 84, 7);
  hurdle(b(6.2), 'sprinkler'); arc(b(6.2), 170, 84, 5);
  over(b(8.0), 'branch'); line(b(8.0) - 52, 5, 26, G - 10);
  hurdle(b(10.2), 'wall'); add({ type: 'thrower', x: b(10.2), y: G - 30 });           // acorn thrower on a wall
  add({ type: 'mound', x: b(12.2) });
  crate(b(13.2)); crate(b(14.0));
  cue(b(14.6), 'float', b(16.6));
  hurdle(b(16.0), 'sprinkler'); hurdle(b(16.0) + 74, 'sprinkler'); hurdle(b(16.0) + 148, 'sprinkler'); // too wide to jump: float on your ears
  line(b(16.0) - 30, 9, 26, G - 104);
  sq(b(18.9)); sq(b(19.6));
  hurdle(b(21.2), 'wall'); add({ type: 'thrower', x: b(21.2), y: G - 30 });
  plat(b(23.2), G - 62); plat(b(24.0), G - 116); plat(b(24.9), G - 62);
  line(b(23.2) - 26, 3, 26, G - 78); crate(b(24.0), G - 116 - 64); line(b(24.9) - 26, 3, 26, G - 78);
  hurdle(b(23.7), 'hydrant'); hurdle(b(24.5), 'wall');
  over(b(26.6), 'branch'); hurdle(b(27.5), 'wall'); over(b(28.5), 'branch');
  line(b(26.6) - 40, 4, 26, G - 10); line(b(28.5) - 40, 4, 26, G - 10);
  add({ type: 'zoom', x: b(30.4), y: G - 26 });
  hurdle(b(31.3), 'trashcan'); hurdle(b(32.0), 'gnome'); sq(b(33.6)); sq(b(34.1)); hurdle(b(34.0), 'hurdle');
  hurdle(b(35.0), 'trashcan'); sq(b(36.6)); sq(b(37.0));
  line(b(31.0), 56, 30);
  hurdle(b(39.6), 'sprinkler'); sq(b(41.4)); sq(b(42.1));
  hurdle(b(43.4), 'wall'); add({ type: 'thrower', x: b(43.4), y: G - 30 });
  add({ type: 'mound', x: b(45.2) });
  over(b(46.4), 'branch'); hurdle(b(47.3), 'hurdle'); over(b(48.3), 'branch');
  hurdle(b(49.6), 'sprinkler'); hurdle(b(49.6) + 74, 'sprinkler'); hurdle(b(49.6) + 148, 'sprinkler');
  line(b(49.6) - 30, 9, 26, G - 104);
  arc(b(52.4), 200, 70, 8);
  const gearX = Math.round(b(54.2));
  add({ type: 'gear', x: gearX });
  const alleyX = Math.round(b(56.4));
  // The alley: shop backs, clutter, and a tall fence at the dead end.
  deco(alleyX - 330, 'kiosk', 150, 0.9);
  deco(alleyX - 120, 'crate', 40, 0.9); deco(alleyX - 84, 'crate', 30, 0.9);
  deco(alleyX + 60, 'trashcan', 48, 0.9);
  for (let i = 0; i < 5; i++) deco(alleyX + 330 + i * 150, 'fence', 150, 1);

  ents.sort((p, q) => p.x - q.x);
  return { ents, spillX, gearX, alleyX };
}

// Soft far scenery that drifts by behind the path. Purely decorative.
export function buildScenery(level) {
  const r = rng(20261205);
  const street = [['house_yellow', 150], ['house_blue', 176], ['tree_round', 150], ['tree_tall', 176], ['bush_pink', 54], ['lamp', 120], ['tree_round', 132]];
  const park = [['oak', 176], ['bandstand', 160], ['fountain', 112], ['kiosk', 132], ['tree_round', 150], ['lamp_basket', 128], ['tulips', 34], ['bench', 46], ['oak', 150]];
  const out = [];
  // Scenery scrolls at half speed, so its coordinates cover half the level length.
  const end = level.alleyX * 0.5 + 900;
  const change = level.spillX * 0.5 + 260;
  let x = 380, last = '';
  while (x < end) {
    let item;
    do { item = pick(x < change ? street : park, r); } while (item[0] === last);
    last = item[0];
    out.push({ sprite: item[0], h: item[1], x });
    x += 150 + r() * 170;
  }
  return out;
}
