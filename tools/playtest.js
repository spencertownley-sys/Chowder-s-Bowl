#!/usr/bin/env node
// Plays the whole game in a phone-sized landscape browser with a small robot
// player, takes screenshots along the way, and fails on any page error.
//
//   node tools/playtest.js [url] [--out dir] [--stage run1] [--speed 2] [--portrait] [--until stage] [--treats n] [--plan a,b|none]
//
// The robot presses the same touch points a thumb would. It is a decent player,
// not a perfect one, so the report also shows how often it stumbled.

const { chromium } = require('playwright');
const fs = require('fs');

const args = process.argv.slice(2);
const flag = (name, dflt) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : dflt; };
const url = (args[0] && !args[0].startsWith('--') ? args[0] : 'http://localhost:8765/Chowder-s-Bowl/');
const out = flag('out', 'playtest-shots');
const stage = flag('stage', '');
const speed = Number(flag('speed', '2'));
const until = flag('until', 'end');
const portrait = args.includes('--portrait');
const plan = flag('plan', '');          // tower-defence build order, or 'none' to stand and watch
const treats = flag('treats', null);    // start a --stage test with this many treats

// Runs inside the page, once per frame.
function robot() {
  const cb = window.__cb;
  const canvas = document.getElementById('game');
  const held = {};
  const stats = { stumbles: 0, taps: 0 };
  window.__robot = stats;
  // Game units -> screen position, matching src/core/screen.js.
  const toClient = (x, y) => {
    const v = cb.view, u = x * v.scale, w = y * v.scale;
    return v.rotated ? { x: innerWidth - v.oy - w, y: v.ox + u } : { x: v.ox + u, y: v.oy + w };
  };
  const fire = (type, id, x, y) => {
    const c = toClient(x, y);
    const target = type === 'pointerdown' ? canvas : window;
    target.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: c.x, clientY: c.y, bubbles: true, pointerType: 'touch' }));
  };
  const press = (id, x, y) => { if (!held[id]) { held[id] = { x, y }; fire('pointerdown', id, x, y); stats.taps++; } };
  const release = (id) => { if (held[id]) { fire('pointerup', id, held[id].x, held[id].y); delete held[id]; } };
  const tap = (id, x, y) => { press(id, x, y); setTimeout(() => release(id), 60); };
  let m3 = null, lastHurt = 0, dragT = 0, endTapped = false;
  import('./src/core/match3.js').then((m) => { m3 = m; });

  function playRun(s) {
    const W = cb.view.W, H = cb.view.H, c = s.c;
    if (s.state === 'sleep') { if (s.stateT > 1.2) tap(1, W * 0.7, H * 0.5); return; }
    if (c.hurt > 1.2 && lastHurt <= 1.2) stats.stumbles++;
    lastHurt = c.hurt;
    if (s.state !== 'run') { release(2); release(3); return; }
    const speedNow = s.speed * (c.zoom > 0 ? 1.6 : 1);
    let wantJump = false, wantSlide = false, holdJump = false;
    // The river: dry land is the bank or a raft of stones.
    const water = s.level.water || [];
    const dry = (x) => !water.some((z) => x > z.x0 + 6 && x < z.x1 - 6)
      || s.ents.some((e) => e.type === 'plat' && e.stone && Math.abs(e.x - x) < e.w / 2 + 6);
    if (water.length && c.zoom <= 0) {
      if (c.ground && !c.wet && !dry(c.x + 34)) wantJump = true;
      if (!c.ground) {
        // Where would he come down if he stopped floating now?
        const fall = Math.max(0, (298 - 8) - c.y), v = Math.max(0, c.vy);
        const tFall = (-v + Math.sqrt(v * v + 2 * 2000 * fall)) / 2000 + (c.vy < 0 ? -c.vy / 2000 + Math.sqrt(2 * (fall + (c.vy * c.vy) / 4000) / 2000) - (-v + Math.sqrt(v * v + 2 * 2000 * fall)) / 2000 : 0);
        if (!dry(c.x + speedNow * tFall)) holdJump = true;
      }
    }
    for (let i = s.i0; i < s.ents.length; i++) {
      const e = s.ents[i];
      const dx = e.x - c.x;
      if (dx > 420) break;
      if (e.gone || dx < -120) continue;
      if (c.zoom > 0 && e.type !== 'over') continue;
      if (e.type === 'hurdle' && !e.sprite.startsWith('sprink')) { if (dx > 20 && dx < speedNow * 0.3) wantJump = true; if (dx > -40 && dx < speedNow * 0.3) holdJump = true; }
      if (e.type === 'hurdle' && e.sprite === 'sprinkler') { if (dx > 20 && dx < speedNow * 0.22) wantJump = true; if (dx > -60 && dx < 260) holdJump = true; }
      if (e.type === 'over') { if (dx > -90 && dx < 130) wantSlide = true; }
      if (e.type === 'mound' && !e.dug) { if (dx > -30 && dx < 60) wantSlide = true; }
      if (e.type === 'sq' && !e.flat && !e.fled) { const lead = (speedNow + 70) * 0.56; if (dx > lead - 30 && dx < lead) wantJump = true; }
      if (e.type === 'thrower' && !e.flat) { if (dx > 30 && dx < speedNow * 0.34) wantJump = true; }
      if (e.type === 'crate') { if (dx > 60 && dx < 110 && e.y > 180) wantJump = true; }
      if (e.type === 'roller') { const v = speedNow + (e.live ? 120 : 0); if (dx > 20 && dx < v * 0.3) wantJump = true; if (dx > -40 && dx < v * 0.3) holdJump = true; }
      if (e.type === 'goose' && !e.away) { const v = speedNow + (e.live ? 130 : 0); if (dx > -50 && dx < v * 0.42) wantSlide = true; }
      if (e.type === 'bounce') { if (dx > speedNow * 0.5 && dx < speedNow * 0.58) wantJump = true; if (dx > -20 && dx < speedNow * 0.6) holdJump = true; }
    }
    for (const a of s.acorns) { const dx = a.x - c.x; if (a.roll && dx > 20 && dx < (speedNow + 105) * 0.22) wantJump = true; }
    if (wantSlide && c.ground) { release(3); press(2, W * 0.2, H * 0.7); } else if (!wantSlide) release(2);
    if (wantJump && c.ground && !wantSlide) { release(3); press(3, W * 0.8, H * 0.7); } else if (held[3] && !holdJump && c.vy > -200) release(3);
    if (c.ground && held[3] && !wantJump && !holdJump) release(3);
    if (!c.ground && holdJump && !held[3] && c.vy > 0 && !wantSlide) press(3, W * 0.8, H * 0.7);
  }

  function playMatch(o) {
    if (!m3 || o.busy) return;
    if (o.bark >= 18 && (o.squirrels.length || Math.random() < 0.02)) { tap(4, o.barkBtn.x, o.barkBtn.y); return; }
    dragT++;
    if (dragT < 20) return;      // think for a moment, like a person
    dragT = 0;
    // Prefer a move that clears treats we still need.
    const b = o.board;
    let best = null, bestScore = -1;
    for (let i = 0; i < b.cells.length; i++) {
      for (const j of [i + 1, i + b.cols]) {
        if (j >= b.cells.length || (j === i + 1 && i % b.cols === b.cols - 1)) continue;
        if (!m3.validSwap(b, i, j)) continue;
        // Try the move on a copy of the board and see what it would do for the goals.
        const copy = structuredClone(b);
        const rows = (bd) => bd.cells.reduce((t, c, k) => t + (c.special === 'button' ? Math.floor(k / bd.cols) : 0), 0);
        const before = rows(copy);
        let score = Math.random();
        for (const st of m3.play(copy, i, j, Math.random) || []) {
          score += (st.cracked || []).length * 2;
          for (const c of st.cleared) {
            const g = o.goals.find((q) => q.got < q.need && (c.cell.special === 'acorn' || c.cell.special === 'button' ? q.special === c.cell.special : q.kind === c.cell.kind && !c.cell.special));
            if (g) score += g.special === 'button' ? 8 : g.special ? 3 : 1;
          }
        }
        score += Math.max(0, rows(copy) - before) * 1.5;
        if (score > bestScore) { bestScore = score; best = [i, j]; }
      }
    }
    if (!best) return;
    const p = o.cellXY(best[0]), q = o.cellXY(best[1]);
    press(5, p.x, p.y);
    setTimeout(() => { fire('pointermove', 5, q.x, q.y); }, 40);
    setTimeout(() => release(5), 90);
  }

  function playBattle(s) {
    const W = cb.view.W, H = cb.view.H, c = s.c;
    if (s.won >= 0 || s.intro < 1) { release(6); release(7); return; }
    press(7, s.btn.fire.x, s.btn.fire.y);
    // Chase returning balls first, otherwise line up with the nearest squirrel.
    let tx = null, best = 9;
    for (const b of s.balls) if (b.ret && b.t > 0.3) { tx = b.x1; best = 0; }
    if (tx === null) for (const e of s.enemies) { if (e.dead) continue; if (e.z < best) { best = e.z; tx = e.x; } }
    for (const d of s.drops) if (d.z < 0.3) tx = d.x;
    if (tx === null) tx = 0;
    const ox = W * 0.22, oy = H * 0.72;
    press(6, ox, oy);
    const d = Math.max(-1, Math.min(1, (tx - c.x) * 6));
    fire('pointermove', 6, ox + d * 44, oy);
    for (const e of s.enemies) if (!e.dead && e.z < 0.26 && Math.abs(e.x - c.x) < 0.25 && c.punch < 0 && !c.air) { tap(8, s.btn.punch.x, s.btn.punch.y); break; }
    for (const a of s.acorns) if (a.z < 0.3 && Math.abs(a.x - c.x) < 0.16 && !c.air) { tap(9, s.btn.jump.x, s.btn.jump.y); break; }
    if (s.boss) {
      const b = s.boss;
      if (!b.dead && b.state === 'leap' && b.st > 0.6 && Math.abs(c.x - b.land.x) < 0.55 && !c.air) tap(9, s.btn.jump.x, s.btn.jump.y);
      if (s.bark >= s.barkMax && s.enemies.filter((e) => !e.dead).length >= 2) tap(10, s.btn.bark.x, s.btn.bark.y);
    }
  }

  // Tower defence: build on every free ring while treats allow, keep Chowder on the leader, bark at crowds.
  const plan = (window.__plan || 'launcher,sprinkler,launcher,gnome,launcher,mine').split(',');
  let lastBuild = 0;
  function playDefend(s) {
    if (s.won >= 0) { release(6); return; }
    const now = performance.now();
    if (plan[0] !== 'none' && now - lastBuild > 500 / (cb.speed || 1)) {
      const want = plan[s.built % plan.length];
      if (s.menu >= 0) {
        const b = s.menuButtons().find((m) => m.kind === want);
        tap(11, b.x + b.w / 2, b.y + b.h / 2); lastBuild = now;
      } else if (s.wave >= 0) {
        const free = s.spots.findIndex((sp) => !sp.toy);
        if (free >= 0 && cb.game.treats >= 60) { tap(11, s.spots[free].x, s.spots[free].y); lastBuild = now; }
      }
    }
    let lead = null, live = 0;
    for (const q of s.sqs) { if (q.dead) continue; live++; if (!lead || q.d > lead.d) lead = q; }
    if (lead && plan[0] !== 'none') { press(6, lead.x, lead.y); fire('pointermove', 6, lead.x, lead.y); }
    if (s.barkCool <= 0 && live >= 3 && plan[0] !== 'none') tap(10, s.btnBark.x, s.btnBark.y);
  }

  function frame() {
    try {
      if (cb.loaded && !cb.paused) {
        const s = cb.scene, o = cb.overlay;
        const name = s.constructor.name;
        if (o) playMatch(o);
        else if (name === 'RunScene') playRun(s);
        else if (name === 'BattleScene' || name === 'BossScene') playBattle(s);
        else if (name === 'DefendScene') playDefend(s);
        else if (name === 'EndScene' && window.__robotRestart && !endTapped && s.cardT > 1.5) { endTapped = true; const sp = s.spot(); tap(1, sp.x + 20, sp.y + 20); }
      }
    } catch (err) { console.error('robot: ' + err.message); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: portrait ? { width: 390, height: 844 } : { width: 844, height: 390 },
    deviceScaleFactor: 2, hasTouch: true, isMobile: true,
  });
  const page = await context.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push('page error: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') problems.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => problems.push('request failed: ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`http ${r.status()}: ${r.url()}`); });
  await page.goto(url + (stage ? '?stage=' + stage : ''));
  await page.waitForFunction(() => window.__cb && window.__cb.loaded, null, { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/00-first-screen.png` });
  await page.evaluate((sp) => { window.__cb.speed = sp; }, speed);
  await page.evaluate((a) => { window.__plan = a.plan; if (a.treats !== null) window.__cb.game.treats = Number(a.treats); }, { plan, treats });
  await page.evaluate(robot);

  const started = Date.now();
  let lastKey = '', n = 1, lastShot = 0, done = false;
  const log = [];
  while (!done && Date.now() - started < 780000) {
    await page.waitForTimeout(200);
    const st = await page.evaluate(() => {
      const cb = window.__cb, s = cb.scene, o = cb.overlay;
      return {
        scene: s.constructor.name, state: s.state || (s.phase !== undefined ? 'part' + s.phase + (s.boss && !s.boss.dead ? '-' + s.boss.state : '') : ''), overlay: !!o, treats: cb.game.treats,
        wave: s.wave, x: s.c ? Math.round(s.c.x) : 0, card: !!s.card, moves: o ? o.moves : null, won: o ? o.outro >= 0 : (s.won >= 0),
        stage: JSON.parse(localStorage.getItem('chowders-bowl-save-v1') || '{}').stage, robot: window.__robot,
      };
    });
    const key = `${st.scene}/${st.state}/${st.overlay}/${st.wave}/${st.won}`;
    const now = Date.now();
    if (key !== lastKey || now - lastShot > (st.scene === 'EndScene' ? 2400 : 9000)) {
      if (key !== lastKey) log.push(`${((now - started) / 1000).toFixed(1)}s  ${key}  treats=${st.treats} x=${st.x} saved=${st.stage}`);
      const label = key.replace(/[^a-zA-Z0-9]+/g, '-');
      await page.waitForTimeout(key !== lastKey ? 350 : 0);
      await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${label}.png` });
      lastKey = key; lastShot = Date.now();
    }
    if ((st.scene === 'EndScene' && st.card) || (st.stage === until && until !== 'end')) {
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-finish.png` });
      log.push(`finished: treats=${st.treats} robot=${JSON.stringify(st.robot)}`);
      done = true;
    }
  }
  console.log(log.join('\n'));
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'No page errors.');
  await browser.close();
  if (!done) { console.log('Did not reach the end in time.'); process.exit(1); }
  if (problems.length) process.exit(1);
})();
