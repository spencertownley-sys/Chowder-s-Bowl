// The alley fight, seen from behind Chowder. Left thumb drags to move; right thumb
// has FIRE (toy tennis-ball launcher), PUNCH and JUMP. Treats are his health.
// Dog twist: the balls bounce back, and catching one ("Fetch!") reloads it at once.

import { view } from '../core/screen.js';
import { draw, picture } from '../core/assets.js';
import { sfx, music } from '../core/audio.js';
import { text, button, inCircle, treatCounter, pauseButton, caption, hint, INK, PAPER, RED } from '../core/ui.js';
import { clamp, lerp, easeOut, rng } from '../core/util.js';
import { keys } from '../core/input.js';

const WAVES = [
  { say: 'Squirrels! Hold FIRE and let them have it.',
    spawns: [[0.6, 'runner', -0.3], [1.9, 'runner', 0.4], [3.1, 'runner', 0], [4.4, 'runner', -0.6], [5.2, 'runner', 0.6]] },
  { say: 'Acorn bowlers at the back. JUMP the acorns.',
    spawns: [[0.5, 'thrower', -0.45], [1.6, 'runner', 0.5], [2.8, 'runner', -0.1], [4.0, 'thrower', 0.5], [5.0, 'runner', 0.2], [6.2, 'runner', -0.6], [7.2, 'runner', 0.6]] },
  { say: 'Here they all come! PUNCH the close ones.',
    spawns: [[0.4, 'runner', -0.5], [0.9, 'runner', 0.5], [1.8, 'thrower', 0], [2.6, 'runner', -0.2], [3.2, 'runner', 0.3], [4.2, 'thrower', -0.6], [4.8, 'runner', 0.7],
      [5.6, 'runner', -0.7], [6.2, 'runner', 0], [7.0, 'runner', 0.4], [7.6, 'runner', -0.4], [8.6, 'runner', 0.1]] },
];

const BITE_SHARE = 0.04;   // a bite carries off this share of the treats (at least 4); beat the squirrel to get them back
const HOSE_SECS = 6;       // seconds of water in one hose pickup
const HOSE_HURT = 4;       // hits per second on anything in the stream
const BARK_HURT = 3;       // what the big bark does to everything on the field

const reach = (e) => e.r || 0.13;

export class BattleScene {
  constructor(game, dir, stage) {
    this.game = game; this.dir = dir; this.stage = stage || 'battle1';
    this.rand = rng(4242);
    this.c = { x: 0, vx: 0, jump: -1, punch: -1, hitT: 0, dazed: 0, anim: 0, air: false, punched: false };
    this.ammoMax = 6 + Math.min(4, game.balls || 0);
    this.ammo = this.ammoMax;
    this.regen = 0; this.fireCool = 0; this.fireHeld = false;
    this.special = null;
    this.enemies = []; this.balls = []; this.acorns = []; this.drops = []; this.parts = []; this.pops = [];
    this.wave = -1; this.waveT = 0; this.pending = []; this.between = 1.2;
    this.t = 0; this.intro = 0; this.won = -1;
    this.stick = null; this.shake = 0; this.counterPop = 0;
    this.msg = null;
    this.usedFire = false; this.usedMove = false;
    this.backdrop = 'arena'; this.nextStage = 'run3';
    this.bark = 0; this.barkMax = 0;   // the big bark is switched on by the boss fight
    this.allowPause = true;
    this.layout();
    music('battle');
  }

  layout() {
    const W = view.W, H = view.H;
    const r = view.safe.r, b = view.safe.b;
    // Buttons under the right thumb, or mirrored under the left.
    const bx = (d) => (view.lefty ? d + view.safe.l : W - d - r);
    this.btn = {
      fire: { x: bx(62), y: H - 62 - b, r: 38 },
      punch: { x: bx(150), y: H - 44 - b, r: 28 },
      jump: { x: bx(52), y: H - 150 - b, r: 28 },
      bark: { x: bx(134), y: H - 124 - b, r: 24 },
    };
    this.horizon = H * 0.42;
    this.near = H - 24;
    this.imgH = Math.max((H - this.horizon) * 2 + 4, W * 0.5595);
    this.imgW = this.imgH * (1344 / 752);
  }

  resize() { this.layout(); }

  // Depth 0 is right in front of the camera, 1 is the fence at the back.
  proj(x, z) {
    const p = 1 / (1 + 2.4 * z), p1 = 1 / 3.4;
    const n = (p - p1) / (1 - p1);
    const halfFar = this.imgW * 0.2, halfNear = view.W * 0.44;
    return { x: view.W / 2 + x * (halfFar + (halfNear - halfFar) * n), y: this.horizon + (this.near - this.horizon) * n, s: 0.3 + 0.7 * n };
  }

  say(words, secs) { this.msg = { words, t: 0, secs: secs || 3 }; }

  // ------------------------------------------------------------ input
  down(p) {
    const b = this.btn;
    if (inCircle(p, b.fire.x, b.fire.y, b.fire.r + 10)) { this.firePointer = p.id; this.fireHeld = true; return; }
    if (inCircle(p, b.punch.x, b.punch.y, b.punch.r + 10)) { this.punch(); return; }
    if (inCircle(p, b.jump.x, b.jump.y, b.jump.r + 10)) { this.jump(); return; }
    if (this.barkMax && inCircle(p, b.bark.x, b.bark.y, b.bark.r + 8)) { this.bigBark(); return; }
    if ((view.lefty ? p.x > view.W * 0.4 : p.x < view.W * 0.6) && !this.stick) this.stick = { id: p.id, ox: p.x, oy: p.y, x: p.x };
  }

  move(p) { if (this.stick && p.id === this.stick.id) { this.stick.x = p.x; this.usedMove = true; } }

  up(p) {
    if (this.stick && p.id === this.stick.id) this.stick = null;
    if (p.id === this.firePointer) { this.firePointer = null; this.fireHeld = false; }
  }

  key(code, isDown) {
    if (!isDown) return;
    if (code === 'KeyX' || code === 'KeyK') this.punch();
    if (code === 'ArrowUp' || code === 'KeyW') this.jump();
    if (code === 'KeyB') this.bigBark();
  }

  get canAct() { return this.c.dazed <= 0 && this.won < 0 && this.intro >= 1; }

  punch() {
    const c = this.c;
    if (!this.canAct || c.punch >= 0 || c.air) return;
    c.punch = 0; c.punched = false;
    sfx('punch');
  }

  jump() {
    const c = this.c;
    if (!this.canAct || c.air) return;
    c.air = true; c.jump = 0; c.punch = -1;
    sfx('jump');
  }

  // Beating squirrels fills the bark. One tap and everything on the field gets the full woof.
  bigBark() {
    if (!this.barkMax || this.bark < this.barkMax || !this.canAct) return;
    this.bark = 0; this.barkWave = 0; this.shake = 0.35;
    sfx('bark'); sfx('boom');
    for (const a of this.acorns) a.gone = true;
    for (const e of this.enemies.slice()) if (!e.dead) this.hurt(e, BARK_HURT);
    this.bark = 0;
  }

  // The garden hose: hold FIRE for a steady stream straight ahead. It soaks, shoves and stops acorns.
  hose(dt) {
    const sp = this.special, c = this.c;
    this.hoseOn = true; this.usedFire = true;
    sp.n -= dt;
    this.hoseTick = (this.hoseTick || 0) + dt;
    if (this.hoseTick > 0.11) { this.hoseTick = 0; sfx('hose'); }
    for (const e of this.enemies) {
      if (e.dead || Math.abs(e.x - c.x) > 0.08 + reach(e)) continue;
      e.soak = (e.soak || 0) + dt * HOSE_HURT;
      if (!e.heavy) e.z = Math.min(1, e.z + 0.3 * dt);
      if (e.soak >= 1) { e.soak -= 1; this.hurt(e, 1); }
    }
    for (const a of this.acorns) if (Math.abs(a.x - c.x) < 0.16) a.gone = true;
    if (sp.n <= 0) this.special = null;
  }

  fire() {
    const c = this.c;
    if (this.special) {
      const sp = this.special;
      if (sp.type === 'chicken') this.balls.push({ kind: 'chicken', x: c.x, z: 0.08, t: 0, x0: c.x, x1: this.aimX(0.55), z1: 0.55 });
      else this.balls.push({ kind: 'rang', x: c.x, z: 0.1, vz: 1.5, out: true, hit: new Set() });
      sfx('special');
      if (--sp.n <= 0) this.special = null;
      this.fireCool = 0.5;
      return;
    }
    if (this.ammo <= 0) { if (this.fireCool <= 0) { sfx('nope'); this.fireCool = 0.3; } return; }
    this.ammo--;
    this.usedFire = true;
    this.fireCool = 0.3;
    // A little aim help: lean the shot toward the nearest squirrel roughly ahead.
    let vx = 0, best = 0.3;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.abs(e.x - c.x);
      if (d < best) { best = d; vx = ((e.x - c.x) / Math.max(0.15, e.z)) * 1.7; }
    }
    this.balls.push({ kind: 'ball', x: c.x, z: 0.1, vx: clamp(vx, -1.2, 1.2), vz: 1.7 });
    sfx('fire');
  }

  aimX(z) {
    let best = null, bd = 9;
    for (const e of this.enemies) { if (e.dead) continue; const d = Math.abs(e.z - z) + Math.abs(e.x - this.c.x) * 0.5; if (d < bd) { bd = d; best = e; } }
    return best ? best.x : this.c.x;
  }

  // ------------------------------------------------------------ update
  update(dt) {
    const c = this.c;
    this.t += dt;
    if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / 0.4);
    if (this.msg) { this.msg.t += dt; if (this.msg.t > this.msg.secs) this.msg = null; }
    if (this.shake > 0) this.shake -= dt;
    if (this.counterPop > 0) this.counterPop = Math.max(0, this.counterPop - dt * 4);
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    for (const p of this.parts) { p.t += dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter((p) => p.t < p.life);

    if (this.barkWave !== undefined) { this.barkWave += dt; if (this.barkWave > 0.6) this.barkWave = undefined; }
    this.updateWaves(dt);

    // Chowder.
    if (c.hitT > 0) c.hitT -= dt;
    if (c.dazed > 0) c.dazed -= dt;
    let want = 0;
    if (this.stick) want = clamp((this.stick.x - this.stick.ox) / 44, -1, 1);
    if (keys.has('ArrowLeft') || keys.has('KeyA')) want = -1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) want = 1;
    if (!this.canAct) want = 0;
    c.vx = lerp(c.vx, want * 1.55, Math.min(1, dt * 12));
    c.x = clamp(c.x + c.vx * dt, -0.9, 0.9);
    c.anim += dt * (0.4 + Math.abs(c.vx) * 1.2);
    if (c.air) {
      c.jump += dt;
      if (c.jump >= 0.66) {
        c.air = false; c.jump = -1; this.shake = 0.12; sfx('land');
        for (const e of this.enemies.slice()) if (!e.dead && e.z < 0.24 && Math.abs(e.x - c.x) < 0.11 + reach(e)) this.hurt(e, 9, true);
      }
    }
    if (c.punch >= 0) {
      c.punch += dt;
      if (!c.punched && c.punch > 0.09) {
        c.punched = true;
        for (const e of this.enemies.slice()) if (!e.dead && e.z < 0.3 && Math.abs(e.x - c.x) < 0.14 + reach(e)) { this.hurt(e, 2); if (!e.heavy) e.z += 0.22; }
      }
      if (c.punch > 0.3) c.punch = -1;
    }
    this.fireCool -= dt;
    const firing = (this.fireHeld || keys.has('Space')) && this.canAct;
    this.hoseOn = false;
    if (this.special && this.special.type === 'hose') { if (firing) this.hose(dt); } else if (firing && this.fireCool <= 0) this.fire();
    if (this.ammo < 2) { this.regen += dt; if (this.regen > 1.4) { this.regen = 0; this.ammo++; } } else this.regen = 0;

    this.updateEnemies(dt);
    this.updateShots(dt);

    // Weapon pickups slide toward Chowder and wait for him.
    for (const d of this.drops) {
      d.z = Math.max(0.08, d.z - 0.32 * dt);
      if (d.z <= 0.08) {
        d.wait += dt;
        if (Math.abs(d.x - c.x) < 0.2) {
          d.gone = true; sfx('fetch');
          this.special = { type: d.kind, n: d.kind === 'hose' ? HOSE_SECS : 3 };
          this.pops.push({ words: d.kind === 'hose' ? 'Garden hose! Hold FIRE.' : d.kind === 'chicken' ? 'Squeaky chicken x3!' : 'Bone-a-rang x3!', x: d.x, z: 0.1, t: 0 });
        }
      }
      if (d.wait > (d.kind === 'hose' ? 14 : 7)) d.gone = true;
    }
    this.drops = this.drops.filter((d) => !d.gone);
    this.enemies = this.enemies.filter((e) => !(e.dead && e.deadT > 0.8));
  }

  // Waves of squirrels come over the fence.
  updateWaves(dt) {
    if (this.won < 0) {
      if (this.between > 0) {
        this.between -= dt;
        if (this.between <= 0) {
          this.wave++;
          if (this.wave >= WAVES.length) { this.won = 0; this.say('The squirrels scatter! But why are they guarding a bowl thief?', 4); sfx('win'); this.dir.checkpoint(this.nextStage); } else { this.waveT = 0; this.pending = WAVES[this.wave].spawns.slice(); this.say(WAVES[this.wave].say, 3.4); }
        }
      } else {
        this.waveT += dt;
        while (this.pending.length && this.pending[0][0] <= this.waveT) { const s = this.pending.shift(); this.spawn(s[1], s[2]); }
        if (!this.pending.length && this.enemies.every((e) => e.dead)) this.between = 1.6;
      }
    } else {
      this.won += dt;
      if (this.won > 3.4 && !this.left) { this.left = true; this.dir.go(this.nextStage); }
    }
  }

  spawn(type, x) {
    const fast = this.wave === 2 ? 1.2 : 1;
    this.enemies.push({
      type, x: x * 0.4, tx: x, z: 1, hp: type === 'thrower' ? 2 : 1, state: 'in', t: this.rand() * 6,
      speed: (type === 'thrower' ? 0.24 : 0.19 + this.rand() * 0.07) * fast, stopZ: 0.55 + this.rand() * 0.15,
      cool: 1.4, wind: 0, hitT: 0, carry: 0, hop: 0.5,
    });
    sfx('squeak');
  }

  updateEnemies(dt) {
    const c = this.c;
    for (const e of this.enemies.slice()) {
      e.t += dt;
      if (e.custom) { this.updateCustom(e, dt); continue; }
      if (e.dead) { e.deadT += dt; e.z += 0.5 * dt; continue; }
      if (e.hitT > 0) { e.hitT -= dt; continue; }
      if (e.hop > 0) e.hop -= dt;
      if (e.z > 0.8) e.x = lerp(e.x, e.tx, Math.min(1, dt * 2));
      if (e.type === 'runner') {
        if (e.state === 'in') {
          e.z -= e.speed * dt;
          if (e.z < 0.7) e.x += clamp(c.x - e.x, -1, 1) * 0.45 * dt + Math.sin(e.t * 3) * 0.12 * dt;
          if (e.z <= 0.1) {
            e.z = 0.1;
            if (Math.abs(e.x - c.x) < 0.2) {
              if (!c.air && c.dazed <= 0) { this.bite(e); }
            } else e.x += clamp(c.x - e.x, -1, 1) * 0.9 * dt;
          }
        } else {
          e.z += 0.36 * dt;
          if (e.z >= 1) { e.dead = true; e.deadT = 1; e.escaped = true; }
        }
      } else if (e.state === 'in') {
        e.z -= e.speed * dt;
        if (e.z <= e.stopZ) e.state = 'stand';
      } else {
        e.x += clamp(c.x - e.x, -1, 1) * 0.16 * dt;
        e.cool -= dt;
        if (e.cool <= 0 && e.wind <= 0) e.wind = 0.5;
        if (e.wind > 0) {
          e.wind -= dt;
          if (e.wind <= 0) { e.cool = 2.4; this.acorns.push({ x: e.x, z: e.z - 0.03, vz: -0.72 }); sfx('squeak'); }
        }
      }
    }
    for (const a of this.acorns) {
      a.z += a.vz * dt;
      if (a.z <= 0.09 && !a.gone) {
        a.gone = true;
        if (Math.abs(a.x - c.x) < 0.14 && !c.air && c.dazed <= 0) this.ouch(3, false);
      }
    }
    this.acorns = this.acorns.filter((a) => !a.gone);
  }

  bite(e) {
    const took = this.ouch(Math.max(4, Math.round(this.game.treats * BITE_SHARE)), true);
    e.state = 'out'; e.carry = took;
  }

  // Chowder loses treats instead of health. At zero he is dazed for a moment; there is no game over.
  ouch(n, stolen) {
    const c = this.c;
    const lose = Math.min(n, this.game.treats);
    this.game.treats -= lose;
    c.hitT = 0.5; this.shake = 0.25;
    sfx('ouch');
    const p = this.proj(c.x, 0.06);
    if (lose) this.pops.push({ words: '-' + lose, sx: p.x, sy: p.y - 110, t: 0, color: RED });
    if (!stolen) for (let i = 0; i < lose; i++) this.parts.push({ sprite: 't_bone', x: p.x, y: p.y - 60, vx: (this.rand() - 0.5) * 300, vy: -300 - this.rand() * 150, t: 0, life: 0.8, h: 16 });
    if (this.game.treats <= 0 && lose === 0) { c.dazed = 1.5; this.pops.push({ words: 'dizzy...', sx: p.x, sy: p.y - 120, t: 0 }); }
    return lose;
  }

  hurt(e, dmg, squash) {
    if (this.barkMax) this.bark = Math.min(this.barkMax, this.bark + 1);
    if (e.custom) { this.hurtCustom(e, dmg, squash); return; }
    e.hp -= dmg;
    e.hitT = 0.22;
    sfx(squash ? 'stomp' : 'hit');
    if (e.hp > 0) return;
    e.dead = true; e.deadT = 0; e.squash = !!squash;
    const gain = (e.type === 'thrower' ? 4 : 2) + e.carry;
    this.game.treats += gain; this.counterPop = 1;
    this.pops.push({ words: e.carry ? `+${gain} got them back!` : '+' + gain, x: e.x, z: e.z, t: 0 });
    if (e.type === 'thrower' && !this.special && this.drops.length === 0 && this.wave >= 1) {
      this.drops.push({ kind: this.wave === 1 ? 'chicken' : (this.rand() < 0.5 ? 'rang' : 'chicken'), x: e.x, z: e.z, wait: 0 });
    }
  }

  updateShots(dt) {
    const c = this.c;
    for (const b of this.balls) {
      if (b.kind === 'ball') {
        if (b.ret) {
          b.t += dt / 0.85;
          b.x = lerp(b.x0, b.x1, b.t); b.z = lerp(b.z0, 0.07, b.t);
          if (b.t >= 1) {
            b.gone = true;
            if (Math.abs(b.x1 - c.x) < 0.2 && c.dazed <= 0) { this.ammo = Math.min(this.ammoMax, this.ammo + 1); sfx('fetch'); this.pops.push({ words: 'Fetch!', x: c.x, z: 0.12, t: 0 }); }
          }
          continue;
        }
        b.x += b.vx * dt; b.z += b.vz * dt;
        let hit = false;
        for (const e of this.enemies) {
          if (e.dead || Math.abs(e.z - b.z) > (e.zr || 0.06) || Math.abs(e.x - b.x) > reach(e)) continue;
          this.hurt(e, 1); hit = true; break;
        }
        if (hit || b.z >= 1) {
          // Every ball comes bouncing back: be under it to fetch it.
          b.ret = true; b.t = 0; b.x0 = b.x; b.z0 = Math.min(1, b.z);
          b.x1 = clamp(b.x + (this.rand() - 0.5) * 0.5, -0.85, 0.85);
        }
      } else if (b.kind === 'rang') {
        b.z += (b.out ? b.vz : -b.vz) * dt;
        if (b.z >= 1) { b.out = false; b.hit.clear(); }
        if (!b.out && b.z <= 0.08) b.gone = true;
        for (const e of this.enemies) {
          if (e.dead || b.hit.has(e) || Math.abs(e.z - b.z) > 0.07 || Math.abs(e.x - b.x) > 0.05 + reach(e)) continue;
          b.hit.add(e); this.hurt(e, 1);
        }
      } else {
        b.t += dt / 0.7;
        b.x = lerp(b.x0, b.x1, b.t); b.z = lerp(0.08, b.z1, b.t);
        if (b.t >= 1) {
          b.gone = true; sfx('boom'); this.shake = 0.3;
          this.boom = { x: b.x, z: b.z, t: 0 };
          for (const e of this.enemies.slice()) if (!e.dead && Math.abs(e.x - b.x) < 0.45 && Math.abs(e.z - b.z) < 0.3) this.hurt(e, 2);
        }
      }
    }
    this.balls = this.balls.filter((b) => !b.gone);
    if (this.boom) { this.boom.t += dt; if (this.boom.t > 0.5) this.boom = null; }
  }

  // ------------------------------------------------------------ drawing
  draw(ctx) {
    const W = view.W, H = view.H, c = this.c;
    ctx.save();
    if (this.intro < 1) {
      // The page finishes turning: the alley opens out from edge-on.
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      const k = easeOut(this.intro);
      if (view.calm) ctx.globalAlpha = k; else { ctx.translate(W / 2, 0); ctx.scale(Math.max(0.001, k), 1); ctx.translate(-W / 2, 0); }
    }
    if (this.shake > 0 && !view.calm) ctx.translate((Math.random() - 0.5) * 30 * this.shake, (Math.random() - 0.5) * 20 * this.shake);
    ctx.drawImage(picture(this.backdrop), W / 2 - this.imgW / 2, this.horizon - this.imgH / 2, this.imgW, this.imgH);
    ctx.fillStyle = 'rgba(251,245,230,0.12)'; ctx.fillRect(0, 0, W, H);
    this.drawGround(ctx);

    const list = [];
    for (const e of this.enemies) list.push({ z: e.z, e });
    for (const d of this.drops) list.push({ z: d.z, d });
    for (const a of this.acorns) list.push({ z: a.z, a });
    for (const b of this.balls) list.push({ z: b.z, b });
    list.sort((p, q) => q.z - p.z);
    for (const it of list) {
      if (it.e) this.drawEnemy(ctx, it.e);
      else if (it.d) {
        const p = this.proj(it.d.x, it.d.z);
        this.glow(ctx, p.x, p.y - 22 * p.s, 34 * p.s);
        draw(ctx, it.d.kind === 'chicken' ? 'chicken' : it.d.kind === 'hose' ? 'hose' : 't_rang', p.x, p.y - 12 * p.s + Math.sin(this.t * 6) * 3, 34 * p.s, { ay: 0.5 });
      } else if (it.a) {
        const p = this.proj(it.a.x, it.a.z);
        this.shadow(ctx, p.x, p.y, 12 * p.s);
        draw(ctx, 'acorn', p.x, p.y - 10 * p.s, 26 * p.s, { ay: 0.5, rot: this.t * 14 });
      } else this.drawShot(ctx, it.b);
    }
    if (this.boom) {
      const p = this.proj(this.boom.x, this.boom.z), k = this.boom.t / 0.5;
      ctx.strokeStyle = `rgba(255,200,60,${1 - k})`; ctx.lineWidth = 10 * (1 - k) + 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 10, 150 * k * p.s + 10, 60 * k * p.s + 6, 0, 0, 6.3); ctx.stroke();
      text(ctx, 'SQUEAK!', p.x, p.y - 40 - k * 20, { size: 30, color: RED, alpha: 1 - k });
    }

    if (this.hoseOn) this.drawHose(ctx);
    this.drawChowder(ctx);
    if (this.barkWave !== undefined) {
      const q = this.proj(c.x, 0.06), k = this.barkWave / 0.6;
      ctx.strokeStyle = `rgba(216,67,59,${0.8 * (1 - k)})`; ctx.lineWidth = 8 * (1 - k) + 2;
      for (let i = 0; i < 3; i++) { const r = Math.max(0, k - i * 0.12) * W * 0.9; ctx.beginPath(); ctx.ellipse(q.x, q.y - 40, r, r * 0.45, 0, Math.PI, Math.PI * 2); ctx.stroke(); }
      text(ctx, 'WOOF!', q.x, q.y - 150 - k * 30, { size: 40, color: RED, alpha: 1 - k });
    }

    for (const p of this.parts) draw(ctx, p.sprite, p.x, p.y, p.h, { ay: 0.5, rot: p.t * 9, alpha: clamp((p.life - p.t) * 3, 0, 1) });
    for (const p of this.pops) {
      let x = p.sx, y = p.sy;
      if (x === undefined) { const q = this.proj(p.x, p.z); x = q.x; y = q.y - 70 * q.s; }
      text(ctx, p.words, x, y - easeOut(p.t) * 26, { size: 22, color: p.color || INK, alpha: clamp(2.5 - p.t * 2.5, 0, 1) });
    }
    ctx.restore();
    if (this.intro < 1) return;
    this.drawHud(ctx);
  }

  // Things lying on the ground behind everyone (the boss fight uses this).
  drawGround() {}

  drawHose(ctx) {
    const c = this.c;
    const a = this.proj(c.x, 0.1), b = this.proj(c.x, 1);
    const y0 = a.y - 58, y1 = b.y - 14;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(120,190,240,0.85)'); g.addColorStop(1, 'rgba(190,225,250,0.35)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(a.x - 9, y0); ctx.lineTo(a.x + 9, y0); ctx.lineTo(b.x + 4, y1); ctx.lineTo(b.x - 4, y1); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 7; i++) {
      const k = ((this.t * 2.6 + i / 7) % 1), kk = k * k;
      const x = lerp(a.x, b.x, kk) + Math.sin(i * 7 + this.t * 20) * 6 * (1 - kk), y = lerp(y0, y1, kk);
      ctx.beginPath(); ctx.arc(x, y, 3.2 * (1 - kk) + 1, 0, 6.3); ctx.fill();
    }
  }

  shadow(ctx, x, y, r) {
    ctx.fillStyle = 'rgba(60,50,40,0.2)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, r, r * 0.28, 0, 0, 6.3); ctx.fill();
  }

  glow(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,236,150,0.9)'); g.addColorStop(1, 'rgba(255,236,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
  }

  drawEnemy(ctx, e) {
    if (e.custom) { this.drawCustom(ctx, e); return; }
    const p = this.proj(e.x, Math.min(1, e.z));
    const h = 70 * p.s;
    if (e.dead) {
      if (e.escaped) return;
      const k = e.deadT / 0.8;
      if (e.squash) draw(ctx, 'sq_flat', p.x, p.y, 20 * p.s, { alpha: 1 - k });
      else draw(ctx, 'sq_hit', p.x, p.y - h * 0.5 - Math.sin(k * Math.PI) * 60 * p.s, h * 1.1, { ay: 0.5, rot: k * 7, alpha: 1 - k });
      return;
    }
    const hopY = e.hop > 0 ? Math.sin((e.hop / 0.5) * Math.PI) * 50 * p.s : 0;
    this.shadow(ctx, p.x, p.y, 20 * p.s);
    let name = 'sq_arms';
    if (e.hitT > 0) name = 'sq_hit';
    else if (e.type === 'thrower') name = e.wind > 0 ? 'sq_arms' : 'sq_throw';
    else if (e.state === 'out') name = 'sq_acorn';
    const bob = e.state === 'stand' ? 0 : Math.abs(Math.sin(e.t * 11)) * 8 * p.s;
    draw(ctx, name, p.x, p.y - bob - hopY, h, { flip: e.state === 'out' });
    if (e.carry) draw(ctx, 't_bone', p.x, p.y - h - bob, 16 * p.s + 6, { ay: 0.5 });
    if (e.type === 'thrower' && e.hp === 2) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(p.x, p.y - h - 6, 3, 0, 6.3); ctx.fill(); }
  }

  drawShot(ctx, b) {
    const p = this.proj(b.x, Math.min(1, b.z));
    if (b.kind === 'ball') {
      const lift = b.ret ? Math.sin(b.t * Math.PI) * 120 : 34 * p.s;
      this.shadow(ctx, p.x, p.y, 10 * p.s);
      if (b.ret) {
        // Landing marker so you can get under it.
        const q = this.proj(b.x1, 0.07);
        ctx.strokeStyle = 'rgba(160,190,40,0.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.ellipse(q.x, q.y, 24, 8, 0, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
      }
      draw(ctx, 't_ball', p.x, p.y - lift, 26 * p.s + 4, { ay: 0.5, rot: this.t * 12 });
    } else if (b.kind === 'rang') {
      draw(ctx, 't_rang', p.x, p.y - 36 * p.s, 40 * p.s + 6, { ay: 0.5, rot: this.t * 20 });
    } else {
      const lift = Math.sin(b.t * Math.PI) * 110;
      this.shadow(ctx, p.x, p.y, 14 * p.s);
      draw(ctx, 'chicken', p.x, p.y - lift - 10, 40 * p.s + 8, { ay: 0.5, rot: b.t * 10 });
    }
  }

  drawChowder(ctx) {
    const c = this.c;
    const p = this.proj(c.x, 0.06);
    const jumpH = c.air ? Math.sin((c.jump / 0.66) * Math.PI) * 86 : 0;
    const halo = ctx.createRadialGradient(p.x, p.y - 52, 10, p.x, p.y - 52, 86);
    halo.addColorStop(0, 'rgba(255,252,240,0.5)'); halo.addColorStop(1, 'rgba(255,252,240,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p.x, p.y - 52, 86, 0, 6.3); ctx.fill();
    this.shadow(ctx, p.x, p.y, 44 * (1 - jumpH / 200));
    let name = 'b_idle', h = 108, opts = {};
    if (c.dazed > 0 || c.hitT > 0.25) { name = 'b_hit'; h = 92; } else if (c.air) { name = 'b_jump'; h = 132; } else if (c.punch >= 0) { name = 'b_punch'; h = 134; } else if (Math.abs(c.vx) > 0.25) {
      name = Math.floor(c.anim * 6) % 2 ? 'b_run' : 'b_lean';
      h = 104;
      // The painted lean is to the left; mirror it when he runs right.
      opts.flip = name === 'b_lean' ? c.vx > 0 : false;
    }
    if (c.hitT > 0 && Math.floor(c.hitT * 16) % 2) opts.alpha = 0.5;
    if (this.fireCool > 0.2 && !this.special) opts.sy = 0.96;
    draw(ctx, name, p.x, p.y - jumpH + 4, h, opts);
    if (c.dazed > 0) for (let i = 0; i < 3; i++) text(ctx, '*', p.x + Math.cos(this.t * 6 + i * 2.1) * 30, p.y - 100 + Math.sin(this.t * 6 + i * 2.1) * 8, { size: 22, color: '#d9a400' });
  }

  drawExtraHud() {}

  // Wave pips.
  drawProgress(ctx) {
    const W = view.W;
    for (let i = 0; i < WAVES.length; i++) {
      ctx.beginPath(); ctx.arc(W / 2 - 16 + i * 16, 22 + view.safe.t, 5, 0, 6.3);
      ctx.fillStyle = i < this.wave || this.won >= 0 ? RED : i === this.wave ? '#f0b8a0' : PAPER; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }

  drawHud(ctx) {
    const W = view.W, H = view.H, b = this.btn;
    treatCounter(ctx, this.game.treats, this.counterPop);
    pauseButton(ctx);
    this.drawProgress(ctx);
    // On a narrow screen the caption drops a line so it clears the row of tennis balls.
    if (this.msg) caption(ctx, this.msg.words, Math.min(this.msg.t * 4, (this.msg.secs - this.msg.t) * 3), (W < 700 ? 82 : 54) + view.safe.t);
    if (this.won >= 0) return;
    // Buttons.
    const sp = this.special;
    const spLabel = sp ? (sp.type === 'hose' ? Math.ceil(sp.n) + ' s' : 'x' + sp.n) : 'FIRE';
    const spIcon = sp ? (sp.type === 'chicken' ? 'chicken' : sp.type === 'hose' ? 'hose' : 't_rang') : 't_ball';
    button(ctx, b.fire.x, b.fire.y, b.fire.r, spLabel, { pressed: this.fireHeld, icon: spIcon, iconH: sp ? 26 : 30, iconDy: -8, size: 15, fill: this.ammo > 0 || sp ? '#fff3c4' : '#e6e0d2' });
    button(ctx, b.punch.x, b.punch.y, b.punch.r, 'PUNCH', { size: 14, fill: '#ffd9d2' });
    button(ctx, b.jump.x, b.jump.y, b.jump.r, 'JUMP', { size: 14, fill: '#d9ecff' });
    if (this.barkMax) {
      // The big bark fills as a ring and lights up when it is ready.
      const full = this.bark >= this.barkMax, k = this.bark / this.barkMax;
      button(ctx, b.bark.x, b.bark.y, b.bark.r, 'BARK', { size: 13, fill: full ? '#ffd27a' : '#eee7d6', alpha: full ? 0.95 : 0.5 });
      ctx.strokeStyle = RED; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(b.bark.x, b.bark.y, b.bark.r + (full ? 5 + Math.sin(this.t * 8) * 2 : 4), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    }
    // Ammo: tennis balls in a row under the treat counter.
    for (let i = 0; i < this.ammoMax; i++) {
      const x = 24 + view.safe.l + i * 14, y = 54 + view.safe.t;
      if (i < this.ammo) draw(ctx, 't_ball', x, y, 12, { ay: 0.5 });
      else { ctx.strokeStyle = 'rgba(43,42,51,0.4)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.3); ctx.stroke(); }
    }
    // Thumb stick, shown where the left thumb is.
    if (this.stick) {
      const s = this.stick;
      ctx.strokeStyle = 'rgba(43,42,51,0.45)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(s.ox, s.oy, 40, 0, 6.3); ctx.stroke();
      ctx.fillStyle = 'rgba(251,245,230,0.85)';
      ctx.beginPath(); ctx.arc(s.ox + clamp(s.x - s.ox, -44, 44), s.oy, 18, 0, 6.3); ctx.fill(); ctx.stroke();
    } else if (!this.usedMove && this.wave >= 0) {
      hint(ctx, 'Drag here to move', view.lefty ? view.W - 120 - view.safe.r : 120 + view.safe.l, H - 60, this.t);
    }
    this.drawExtraHud(ctx);
    if (!this.usedFire && (this.wave >= 0 || this.barkMax) && this.enemies.length) {
      const pulse = b.fire.r + 8 + Math.sin(this.t * 7) * 4;
      ctx.strokeStyle = 'rgba(216,67,59,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(b.fire.x, b.fire.y, pulse, 0, 6.3); ctx.stroke();
    }
  }
}
