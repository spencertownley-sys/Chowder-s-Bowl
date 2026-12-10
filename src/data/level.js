// The whole chase is one continuous painted world, laid out here by hand.
// Positions are worked out from "seconds of running" so the rhythm is easy to tune.

import { rng, pick } from '../core/util.js';

export const G = 298;            // ground line (game units from the top; the screen is 360 tall)
export const SPEED1 = 230;       // street chase speed, units per second
export const SPEED2 = 262;       // park chase speed
export const SPEED3 = 285;       // market street
export const SPEED4 = 300;       // riverside
export const SPEED5 = 305;       // the dash to the Great Oak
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
  cart: { h: 50, solidW: 0.78, solidH: 0.8 },
};

// Barrels and geese start moving when Chowder is this far away, and are placed
// so that they reach him roughly where the course says.
export const WAKE_DIST = 600;
export const ROLL_SPEED = 120, GOOSE_SPEED = 130;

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
  const hurdle = (x, sprite) => add({ type: 'hurdle', sprite, x });
  const over = (x, sprite) => add({ type: 'over', sprite, x });
  const sq = (x) => add({ type: 'sq', x });
  const crate = (x, y) => add({ type: 'crate', x, y: y === undefined ? G - 96 : y });
  const plat = (x, y) => add({ type: 'plat', x, y, w: 84 });
  const cue = (x, kind, until) => add({ type: 'cue', x, kind, until });
  const deco = (x, sprite, h, alpha) => add({ type: 'deco', sprite, x, h, alpha: alpha === undefined ? 0.75 : alpha });
  return { ents, add, line, arc, hurdle, over, sq, crate, plat, cue, deco };
}

export function buildLevel() {
  const { ents, add, line, arc, hurdle, over, sq, crate, plat, cue, deco } = builder();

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
  const street = [['house_yellow', 150], ['house_blue', 176], ['tree_round', 150], ['tree_tall', 176], ['bush_pink', 54], ['lamp', 120], ['tree_round', 132]];
  const park = [['oak', 176], ['bandstand', 160], ['fountain', 112], ['kiosk', 132], ['tree_round', 150], ['lamp_basket', 128], ['tulips', 34], ['bench', 46], ['oak', 150]];
  return { ents, spillX, gearX, alleyX, mixX: spillX + 120, water: [], sets: [[0, street], [spillX + 520, park]] };
}

// ---------------------------------------------------------------------------
// Area 2: market street, the riverside, then the dash to the Great Oak.
// The thief is out of sight; Chowder is following his nose.
export function buildLevel2() {
  const { ents, add, line, arc, hurdle, over, sq, crate, plat, cue, deco } = builder();
  const water = [];
  const thrower = (x, y) => add({ type: 'thrower', x, y });
  const mound = (x) => add({ type: 'mound', x });
  const zoom = (x) => add({ type: 'zoom', x, y: G - 26 });
  // A barrel rolls toward Chowder; a goose flies at head height. Both are placed by where they meet him.
  const roller = (x, speed) => add({ type: 'roller', x: x + (WAKE_DIST / (speed + ROLL_SPEED)) * ROLL_SPEED });
  const goose = (x, speed) => add({ type: 'goose', x: x + (WAKE_DIST / (speed + GOOSE_SPEED)) * GOOSE_SPEED, y: G - 44 });
  // A market awning that throws him high into the air.
  const bounce = (x) => { add({ type: 'bounce', x, y: G - 46, w: 80 }); arc(x + 138, 250, 205, 9); };
  // A stretch of river with rafts of stepping stones (offsets from the near bank). The rafts are
  // wide enough to catch both a plain jump and a floated one, so the crossing is fair by feel.
  const pond = (x0, w, stones) => {
    water.push({ x0, x1: x0 + w });
    let from = x0 - 14;
    for (const sx of [...stones, w + 14]) {
      const to = x0 + sx;
      arc((from + to) / 2, to - from - 40, 74, 5);
      from = to;
    }
    for (const sx of stones) add({ type: 'plat', x: x0 + sx, y: G - 8, w: 200, stone: true });
  };

  // ---------- Market street ----------
  const m = (t) => START_X + SPEED3 * t;
  deco(m(0.5), 'stall_flowers', 120, 0.85);
  line(m(1.4), 8);
  hurdle(m(3.6), 'trashcan'); arc(m(3.6), 170, 84, 7);
  cue(m(4.4), 'roller', m(6.4)); roller(m(6.4), SPEED3);                          // first barrel
  over(m(8.6), 'bunting'); line(m(8.6) - 52, 5, 26, G - 10);
  hurdle(m(10.6), 'cart'); arc(m(10.6), 200, 96, 7);
  sq(m(12.6)); sq(m(13.3));
  cue(m(13.9), 'bounce', m(15.4)); bounce(m(15.4));                                // first awning
  crate(m(18.2)); crate(m(19.0));
  roller(m(20.8), SPEED3); over(m(22.4), 'bunting'); line(m(22.4) - 52, 5, 26, G - 10);
  hurdle(m(24.2), 'cart'); thrower(m(24.2), G - 40);                               // a squirrel on a fruit cart
  mound(m(26.4));
  plat(m(27.8), G - 62); plat(m(28.6), G - 116); plat(m(29.5), G - 62);
  line(m(27.8) - 26, 3, 26, G - 78); crate(m(28.6), G - 116 - 64); line(m(29.5) - 26, 3, 26, G - 78);
  hurdle(m(28.3), 'hydrant'); hurdle(m(29.1), 'trashcan');
  roller(m(31.4), SPEED3); roller(m(32.6), SPEED3);                                // two barrels in a row
  over(m(34.4), 'bunting'); hurdle(m(35.4), 'hydrant'); over(m(36.4), 'bunting');  // slide, jump, slide
  line(m(34.4) - 40, 4, 26, G - 10); line(m(36.4) - 40, 4, 26, G - 10);
  bounce(m(38.2));
  zoom(m(41.2));
  hurdle(m(42.1), 'cart'); hurdle(m(42.9), 'trashcan'); sq(m(44.4)); sq(m(44.9)); hurdle(m(44.7), 'gnome');
  hurdle(m(45.8), 'cart'); sq(m(47.2)); sq(m(47.7)); hurdle(m(47.4), 'trashcan');
  line(m(41.8), 58, 30);
  hurdle(m(49.4), 'cart'); thrower(m(49.4), G - 40);
  sq(m(51.2)); sq(m(51.8));
  roller(m(53.4), SPEED3); over(m(55.0), 'bunting'); hurdle(m(56.0), 'trashcan');
  line(m(55.0) - 40, 4, 26, G - 10);
  crate(m(57.4)); crate(m(58.2));
  arc(m(59.8), 200, 70, 8);
  const riverX = Math.round(m(61.5));
  deco(riverX - 200, 'stall_red', 120, 0.85); deco(riverX + 160, 'reeds', 60, 0.9);

  // ---------- Riverside ----------
  const r = (t) => riverX + SPEED4 * t;
  line(r(1.4), 8);
  cue(r(2.4), 'goose', r(4.4)); goose(r(4.4), SPEED4); line(r(4.4) - 60, 5, 26, G - 10);   // first goose
  hurdle(r(6.2), 'hedge'); arc(r(6.2), 170, 86, 7);
  cue(r(7.2), 'stones', r(9.0)); pond(r(9.0), 470, [235]);                         // first stepping stone
  sq(r(12.0)); sq(r(12.6));
  over(r(14.2), 'branch'); line(r(14.2) - 52, 5, 26, G - 10);
  goose(r(16.0), SPEED4);
  pond(r(17.6), 760, [235, 525]);
  crate(r(21.4)); crate(r(22.2));
  mound(r(23.6));
  hurdle(r(25.0), 'wall'); thrower(r(25.0), G - 30);
  goose(r(27.2), SPEED4); hurdle(r(28.4), 'hydrant');                              // slide, then jump
  pond(r(30.0), 470, [235]);
  plat(r(33.2), G - 62); plat(r(34.0), G - 116); crate(r(34.0), G - 116 - 64); line(r(33.2) - 26, 3, 26, G - 78);
  hurdle(r(33.7), 'hedge');
  zoom(r(36.4));
  hurdle(r(37.3), 'hedge'); hurdle(r(38.1), 'gnome'); sq(r(39.4)); sq(r(39.9)); hurdle(r(39.7), 'wall');
  hurdle(r(40.8), 'trashcan'); sq(r(41.8)); sq(r(42.3));
  line(r(37.0), 52, 30);
  pond(r(44.0), 760, [235, 525]);
  goose(r(47.6), SPEED4); over(r(48.9), 'branch'); hurdle(r(50.0), 'wall');
  sq(r(51.6)); sq(r(52.2)); sq(r(52.8));
  pond(r(54.2), 470, [235]);
  arc(r(57.0), 200, 70, 8);
  const spillX = Math.round(r(59.0));                                              // the hollow stump
  deco(spillX + 56, 'stump', 74, 1);
  deco(spillX + 250, 'tree_tall', 176, 0.8);

  // ---------- The dash to the Great Oak ----------
  const o = (t) => spillX + SPEED5 * t;
  line(o(1.6), 8);
  sq(o(3.6)); sq(o(4.2)); sq(o(4.8));
  hurdle(o(6.4), 'wall'); thrower(o(6.4), G - 30);
  roller(o(8.6), SPEED5); over(o(10.2), 'branch');
  hurdle(o(11.4), 'hedge'); sq(o(12.8)); sq(o(13.4));
  crate(o(14.8)); crate(o(15.6));
  hurdle(o(17.0), 'wall'); thrower(o(17.0), G - 30);
  roller(o(19.0), SPEED5); roller(o(20.2), SPEED5);
  over(o(21.8), 'branch'); sq(o(23.0)); sq(o(23.6));
  arc(o(25.0), 200, 70, 8);
  const alleyX = Math.round(o(27.0));                                              // under the oak
  deco(alleyX + 250, 'oak', 330, 1);
  deco(alleyX - 150, 'lamp_basket', 128, 0.9);

  ents.sort((p, q) => p.x - q.x);
  const market = [['stall_red', 118], ['townhouse', 188], ['stall_flowers', 118], ['clocktower', 196], ['lamp', 120], ['townhouse', 170], ['tree_round', 140]];
  const river = [['willow', 170], ['reeds', 60], ['boat', 44], ['bridge', 70], ['willow', 146], ['reeds', 48], ['tree_tall', 170]];
  const woods = [['oak', 190], ['tree_tall', 176], ['tree_round', 150], ['oak', 160], ['bush_pink', 54]];
  return { ents, riverX, spillX, alleyX, mixX: riverX, water, sets: [[0, market], [riverX + 200, river], [spillX + 300, woods]] };
}

// Soft far scenery that drifts by behind the path. Purely decorative.
export function buildScenery(level) {
  const r = rng(20261205);
  const out = [];
  // Scenery scrolls at half speed, so its coordinates cover half the level length.
  const end = level.alleyX * 0.5 + 900;
  let x = 380, last = '';
  while (x < end) {
    let item, set = level.sets[0][1];
    for (const [from, items] of level.sets) if (x >= from * 0.5) set = items;
    do { item = pick(set, r); } while (item[0] === last);
    last = item[0];
    out.push({ sprite: item[0], h: item[1], x });
    x += 150 + r() * 170;
  }
  return out;
}
