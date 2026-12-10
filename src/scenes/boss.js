// The fight under the Great Oak. The same controls as the alley, against one big
// figure in a trench coat: first it flings acorns, then it stomps, then the coat
// comes apart and the truth tumbles out.

import { view } from '../core/screen.js';
import { draw } from '../core/assets.js';
import { sfx, music } from '../core/audio.js';
import { text, INK, PAPER, RED } from '../core/ui.js';
import { clamp, lerp } from '../core/util.js';
import { BattleScene } from './battle.js';

const COAT_HP = 36;        // ball hits to make the coat wobble
const WOBBLE_HP = 54;      // hits to burst it (a punch counts 2, landing on it 4)
const KING_HP = 24;        // the squirrel in the hat
const SIDESTEP = 0.85;     // how fast the coat shuffles sideways (Chowder manages 1.55)
const BACK_Z = 0.84;       // where the coat stands to throw
const LAND_Z = 0.2;        // where a stomp lands: inside punching range
const STOMP_REACH = 0.5;   // how far to the side the stomp is felt
const LEAP_SECS = 0.95;
const DIZZY_SECS = 2.4;
const DIZZY_TAKES = 14;    // after this much in one dizzy spell it shakes itself awake
const BARK_NEEDS = 14;     // hits to fill the big bark
const WIN_TREATS = 40;     // the sack he was carrying
const SCRAMBLE = [[0.5, 'runner', -0.5], [0.9, 'runner', 0.5], [1.8, 'runner', 0], [2.8, 'thrower', -0.6], [3.6, 'runner', 0.3],
  [4.6, 'runner', -0.3], [5.8, 'thrower', 0.6], [6.6, 'runner', 0.7], [7.6, 'runner', -0.7], [8.8, 'runner', 0.1], [10, 'runner', -0.4], [11, 'runner', 0.4]];

export class BossScene extends BattleScene {
  constructor(game, dir) {
    super(game, dir, 'boss');
    this.backdrop = 'arena_oak';
    this.nextStage = 'defend';
    this.barkMax = BARK_NEEDS;
    this.wave = 0;
    this.between = 0;
    this.phase = 1;
    this.boss = { custom: true, heavy: true, kind: 'coat', x: 0, z: BACK_Z, r: 0.2, zr: 0.08, hp: COAT_HP, max: COAT_HP,
      state: 'idle', t: 0, st: 0, cool: 2.6, tx: 0, wander: 1, flash: 0, volley: 0, lift: 0 };
    this.enemies.push(this.boss);
    this.king = null;
    this.helpers = 5;
    this.coatAt = null; this.loot = null; this.ripple = null;
    this.say('The thief turns under the Great Oak. Aim for the coat!', 3.6);
    music('boss');
  }

  musicName() { return 'boss'; }

  set(e, state) { e.state = state; e.st = 0; }

  // ------------------------------------------------------------ the flow of the fight
  updateWaves(dt) {
    if (this.ripple) { this.ripple.t += dt; if (this.ripple.t > 0.6) this.ripple = null; }
    if (this.won >= 0) {
      this.won += dt;
      if (this.won > 4.4 && !this.left) { this.left = true; this.dir.go(this.nextStage); }
      return;
    }
    const loose = this.enemies.filter((e) => !e.custom && !e.dead).length;
    if (this.phase < 3) {
      // "Hands" hop out of the coat's pockets now and then, so there is always something to punch.
      const b = this.boss;
      this.helpers -= dt;
      if (this.helpers <= 0 && (b.state === 'idle' || b.state === 'wind')) {
        this.helpers = this.phase === 1 ? 6.5 : 7.5;
        if (loose < 2) { this.spawnFrom(b, 'runner', -0.5); if (this.phase === 1 && b.hp < COAT_HP / 2) this.spawnFrom(b, 'runner', 0.5); }
      }
    } else {
      this.waveT += dt;
      while (this.pending.length && this.pending[0][0] <= this.waveT) { const s = this.pending.shift(); this.spawn(s[1], s[2]); }
      if (!this.pending.length) {
        // Keep the scramble lively until the one in the hat is beaten.
        this.helpers -= dt;
        if (this.helpers <= 0 && loose < 3) { this.helpers = 2.6; this.spawn('runner', (this.rand() - 0.5) * 1.4); }
      }
    }
  }

  spawnFrom(b, type, tx) {
    this.spawn(type, tx);
    const e = this.enemies[this.enemies.length - 1];
    e.x = b.x; e.z = Math.min(1, b.z + 0.02); e.hop = 0.5;
  }

  dropAt(kind, x, z) { this.drops.push({ kind, x, z, wait: 0 }); }

  // ------------------------------------------------------------ the coat and the king
  updateCustom(e, dt) {
    e.st += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.kind === 'coat') this.updateCoat(e, dt); else this.updateKing(e, dt);
  }

  updateCoat(e, dt) {
    const c = this.c;
    if (e.dead) { e.deadT += dt; return; }
    switch (e.state) {
      case 'idle':
        e.wander -= dt;
        if (e.wander <= 0) { e.wander = 0.9 + this.rand() * 0.6; e.tx = clamp(c.x * 0.4 + (this.rand() - 0.5) * 1.5, -0.7, 0.7); }
        e.x += clamp((e.tx - e.x) * 6, -1, 1) * (this.phase === 1 ? SIDESTEP : SIDESTEP * 1.3) * dt;
        e.cool -= dt;
        if (e.cool <= 0) this.set(e, this.phase === 2 && e.volley >= 1 ? 'crouch' : 'wind');
        break;
      case 'wind':
        if (e.st > 0.55) {
          this.volley(e);
          e.volley++;
          e.cool = this.phase === 1 ? (e.hp < COAT_HP / 2 ? 1.7 : 2.4) : 1.3;
          this.set(e, 'idle');
        }
        break;
      case 'crouch':
        if (e.st > 0.5) { e.from = { x: e.x, z: e.z }; e.land = { x: clamp(c.x, -0.7, 0.7), z: LAND_Z }; this.set(e, 'leap'); sfx('jump'); }
        break;
      case 'leap': {
        const k = Math.min(1, e.st / LEAP_SECS);
        e.x = lerp(e.from.x, e.land.x, k); e.z = lerp(e.from.z, e.land.z, k);
        e.lift = Math.sin(k * Math.PI) * 150;
        if (k >= 1) {
          e.lift = 0; this.shake = 0.4; sfx('thud');
          this.ripple = { x: e.x, t: 0 };
          if (!c.air && c.dazed <= 0 && Math.abs(c.x - e.x) < STOMP_REACH) this.ouch(Math.max(5, Math.round(this.game.treats * 0.04)), false);
          this.set(e, 'dizzy'); e.took = 0;
          if (!this.toldPunch) { this.toldPunch = true; this.say('It is dizzy. PUNCH it, or JUMP on it!', 2.6); }
        }
        break;
      }
      case 'dizzy':
        if (e.st > DIZZY_SECS || e.took >= DIZZY_TAKES) this.set(e, 'back');
        break;
      case 'back': {
        const k = Math.min(1, e.st / 1.1);
        e.z = lerp(LAND_Z, BACK_Z, k);
        if (k >= 1) { e.volley = 0; e.cool = 0.9; this.set(e, 'idle'); }
        break;
      }
      case 'stagger':
        if (e.st > 1.8) {
          this.phase = 2; e.hp = e.max = WOBBLE_HP; e.volley = 0; e.cool = 1;
          this.set(e, 'idle');
          this.dropAt('hose', e.x > 0 ? -0.45 : 0.45, 0.5);
          this.say('Now it stomps! JUMP as it lands.', 3.4);
        }
        break;
      case 'burst':
        e.z = lerp(e.z, 0.5, Math.min(1, dt * 2));
        if (e.st > 2.7) {
          e.dead = true; e.deadT = 9; e.gone = true;
          this.coatAt = { x: e.x + 0.16, z: e.z + 0.03 };
          this.phase = 3; this.wave = 2; this.waveT = 0; this.pending = SCRAMBLE.slice(); this.helpers = 2;
          this.king = { custom: true, kind: 'king', x: e.x, z: e.z, r: 0.13, hp: KING_HP, max: KING_HP, state: 'dodge', t: 0, st: 0, cool: 2.2, throws: 0, flash: 0, hitT: 0 };
          this.enemies.push(this.king);
          this.dropAt('chicken', -e.x * 0.5, 0.45);
          this.say('Scramble! The one in the hat has your bowl.', 3.6);
        }
        break;
    }
  }

  // Two patterns: a spread around Chowder (jump it), or a wall with one gap (find the gap or jump).
  volley(e) {
    const c = this.c;
    const z = e.z - 0.03;
    if (e.volley % 3 === 2) {
      const slots = 8, gap = 1 + Math.floor(this.rand() * (slots - 3));
      for (let i = 0; i < slots; i++) if (i !== gap && i !== gap + 1) this.acorns.push({ x: -0.84 + i * 0.24, z, vz: -0.52 });
    } else {
      for (const dx of [-0.28, 0, 0.28]) this.acorns.push({ x: clamp(c.x + dx, -0.9, 0.9), z, vz: -0.72 });
    }
    sfx('squeak');
  }

  updateKing(e, dt) {
    const c = this.c;
    if (e.dead) { e.deadT += dt; e.z += 0.5 * dt; return; }
    if (e.state === 'dodge') {
      e.z = lerp(e.z, 0.6, Math.min(1, dt * 2));
      e.x = lerp(e.x, Math.sin(e.t * 2.1) * 0.62, Math.min(1, dt * 4));
      e.cool -= dt;
      if (e.cool <= 0) {
        e.cool = 1.9; e.throws++;
        if (e.throws % 3 === 0) this.set(e, 'dash');
        else { for (const dx of [0, this.rand() < 0.5 ? -0.25 : 0.25]) this.acorns.push({ x: clamp(c.x + dx, -0.9, 0.9), z: e.z - 0.03, vz: -0.8 }); sfx('squeak'); }
      }
    } else if (e.state === 'dash') {
      e.z -= 0.75 * dt;
      e.x += clamp(c.x - e.x, -1, 1) * 0.9 * dt;
      if (e.z <= 0.1) {
        e.z = 0.1;
        if (Math.abs(e.x - c.x) < 0.2 && !c.air && c.dazed <= 0) this.ouch(Math.max(6, Math.round(this.game.treats * 0.05)), false);
        this.set(e, 'flee');
      }
    } else {
      e.z += 0.55 * dt;
      if (e.z >= 0.6) this.set(e, 'dodge');
    }
  }

  hurtCustom(e, dmg, squash) {
    if (this.won >= 0) return;
    if (e.kind === 'coat') {
      if (e.state === 'stagger' || e.state === 'burst') return;
      dmg = Math.min(dmg, squash ? 4 : 3);
      e.hp -= dmg; e.flash = 0.18; e.took = (e.took || 0) + dmg;
      sfx(squash ? 'stomp' : 'hit');
      // Treats shake out of its pockets with every hit.
      this.game.treats += dmg; this.counterPop = 1;
      this.pops.push({ words: '+' + dmg, x: e.x, z: e.z, t: 0 });
      if (e.hp > 0) return;
      e.hp = 0; e.lift = 0;
      if (this.phase === 1) {
        this.set(e, 'stagger');
        this.say('The coat wobbles. Something inside is squeaking...', 3);
      } else {
        this.set(e, 'burst');
        this.acorns.length = 0; this.shake = 0.5; sfx('boom'); sfx('pop');
        this.say('SQUIRRELS! A whole stack of them in one coat!', 4.2);
      }
      return;
    }
    e.hp -= Math.min(dmg, 2); e.flash = 0.25;
    sfx(squash ? 'stomp' : 'hit');
    this.game.treats += 2; this.counterPop = 1;
    this.pops.push({ words: '+2', x: e.x, z: e.z, t: 0 });
    if (e.state === 'dash') this.set(e, 'flee');
    if (e.hp > 0) return;
    // The hat comes off; so does the bowl.
    e.dead = true; e.deadT = 0; e.squash = !!squash;
    this.won = 0; this.phase = 4;
    this.loot = { x: e.x, z: Math.min(0.5, e.z), t: 0 };
    this.acorns.length = 0; this.pending = [];
    for (const o of this.enemies) if (!o.custom && !o.dead) { o.type = 'runner'; o.state = 'out'; o.hitT = 0; }
    this.game.treats += WIN_TREATS; this.counterPop = 1;
    this.say('Got it! The bowl, and every last treat.', 4.2);
    sfx('win'); sfx('clang');
    this.dir.checkpoint(this.nextStage);
  }

  // ------------------------------------------------------------ drawing
  drawGround(ctx) {
    const b = this.boss;
    // Where the stomp will land, so there is time to jump or get clear.
    if (!b.dead && (b.state === 'crouch' || b.state === 'leap')) {
      const lx = b.state === 'leap' ? b.land.x : clamp(this.c.x, -0.7, 0.7);
      const p = this.proj(lx, 0.12), q = this.proj(lx + STOMP_REACH, 0.06);
      const k = b.state === 'leap' ? b.st / LEAP_SECS : 0;
      ctx.fillStyle = `rgba(216,67,59,${0.1 + 0.16 * k})`;
      ctx.strokeStyle = 'rgba(216,67,59,0.75)'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.abs(q.x - p.x), 30, 0, 0, 6.3); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    }
    if (this.ripple) {
      const p = this.proj(this.ripple.x, 0.14), k = this.ripple.t / 0.6;
      ctx.strokeStyle = `rgba(120,90,60,${0.7 * (1 - k)})`; ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 40 + k * view.W * 0.4, 12 + k * 46, 0, 0, 6.3); ctx.stroke();
    }
    if (this.coatAt) {
      const p = this.proj(this.coatAt.x, this.coatAt.z);
      draw(ctx, 'coat_empty', p.x, p.y + 4, 92 * p.s);
    }
    if (this.loot) {
      const l = this.loot, p = this.proj(l.x, l.z);
      this.glow(ctx, p.x, p.y - 20 * p.s, 90 * p.s);
      draw(ctx, 'sack', p.x + 34 * p.s, p.y, 62 * p.s);
      draw(ctx, 'bowl', p.x - 14 * p.s, p.y - Math.abs(Math.sin(this.t * 5)) * 6, 40 * p.s);
    }
  }

  drawCustom(ctx, e) {
    const p = this.proj(e.x, Math.min(1, e.z));
    if (e.kind === 'king') {
      const h = 88 * p.s;
      if (e.dead) {
        const k = Math.min(1, e.deadT / 0.8);
        if (k < 1) draw(ctx, 'sq_boss', p.x, p.y - h * 0.5 - Math.sin(k * Math.PI) * 70 * p.s, h, { ay: 0.5, rot: k * 8, alpha: 1 - k });
        return;
      }
      this.shadow(ctx, p.x, p.y, 24 * p.s);
      const bob = Math.abs(Math.sin(e.t * 10)) * 8 * p.s;
      draw(ctx, 'sq_boss', p.x, p.y - bob, h, e.flash > 0 ? { sy: 0.88, sx: 1.1 } : { flip: e.state === 'flee' });
      return;
    }
    if (e.dead) return;
    const h = 270 * p.s;
    const lift = e.lift * (0.4 + p.s);
    this.shadow(ctx, p.x, p.y, 70 * p.s * (1 - e.lift / 400));
    if (e.state === 'burst') {
      const jx = e.st < 1.3 ? (Math.random() - 0.5) * 8 : 0;
      if (e.st < 1.3) draw(ctx, 'boss_burst', p.x + jx, p.y, h * 1.02);
      else {
        // The coat slides off, and for a second the stack just stands there.
        draw(ctx, 'coat_empty', p.x + 60 * p.s, p.y + 4, 92 * p.s);
        draw(ctx, 'sq_tower', p.x, p.y, h * 0.95, { rot: Math.sin(e.st * 9) * 0.1 * (e.st - 1.3) });
      }
      return;
    }
    let name = 'thief_front', hh = h, rot = 0;
    const o = {};
    if (e.state === 'wind' || e.state === 'leap' || e.state === 'crouch') { name = 'boss_arms'; hh = h * 1.12; }
    if (this.phase === 2 || e.state === 'stagger') rot = Math.sin(e.t * 6) * (e.state === 'stagger' ? 0.16 : 0.06);
    if (e.state === 'dizzy') rot = Math.sin(e.t * 9) * 0.1;
    if (e.state === 'crouch') o.sy = 1 - 0.2 * Math.min(1, e.st / 0.5);
    if (e.flash > 0) { o.sy = (o.sy || 1) * 0.95; o.sx = 1.05; }
    if (rot) o.rot = rot;
    draw(ctx, name, p.x, p.y - lift, hh, o);
    if (e.state === 'dizzy') for (let i = 0; i < 4; i++) text(ctx, '*', p.x + Math.cos(e.t * 6 + i * 1.57) * 44 * p.s, p.y - h - 4 + Math.sin(e.t * 6 + i * 1.57) * 8, { size: 24, color: '#d9a400' });
  }

  drawExtraHud(ctx) {
    const b = this.boss, c = this.c;
    // One loud word at the right moment teaches the stomp better than a sentence.
    if (!b.dead && b.state === 'leap' && b.st > LEAP_SECS - 0.5 && Math.abs(c.x - b.land.x) < STOMP_REACH && !c.air) {
      const p = this.proj(c.x, 0.06);
      text(ctx, 'JUMP!', p.x, p.y - 150, { size: 30 + Math.sin(this.t * 20) * 3, color: RED });
    }
  }

  // Three bars: the coat, the wobbling coat, the squirrel in the hat.
  drawProgress(ctx) {
    const W = view.W, w = 46, y = 17 + view.safe.t;
    const fill = [
      this.phase === 1 ? this.boss.hp / this.boss.max : 0,
      this.phase === 1 ? 1 : this.phase === 2 ? this.boss.hp / this.boss.max : 0,
      this.phase < 3 ? 1 : this.king && !this.king.dead ? this.king.hp / this.king.max : 0,
    ];
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - (w * 3 + 12) / 2 + i * (w + 6);
      ctx.fillStyle = PAPER; ctx.fillRect(x, y, w, 9);
      ctx.fillStyle = i === 2 ? '#c8642f' : '#b99a62'; ctx.fillRect(x, y, w * clamp(fill[i], 0, 1), 9);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.strokeRect(x, y, w, 9);
    }
  }
}
