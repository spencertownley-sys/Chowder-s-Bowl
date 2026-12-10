// The chase: a side-scrolling auto-runner. Right thumb jumps, left thumb slides.
// One continuous world holds the whole story; the match-three board and the
// alley fight both start from moments inside this scene.

import { view } from '../core/screen.js';
import { draw, picture, spriteW, frame } from '../core/assets.js';
import { sfx, music } from '../core/audio.js';
import { text, caption, hint, treatCounter, pauseButton, INK, PAPER } from '../core/ui.js';
import { clamp, lerp, easeOut, rng } from '../core/util.js';
import { G, SPEED1, SPEED2, SPEED3, SPEED4, SPEED5, START_X, HURDLES, WAKE_DIST, ROLL_SPEED, GOOSE_SPEED, buildLevel, buildLevel2, buildScenery } from '../data/level.js';

const CH = 0.25;        // Chowder's painted pixels -> game units
const GRAV = 2000;
const JUMP = 640;
const KINDS = ['t_bone', 't_bacon', 't_cheese', 't_paw', 't_fish'];

const CUES = {
  jump: { side: 'right', words: 'Tap this side to JUMP' },
  slide: { side: 'left', words: 'Hold this side to SLIDE' },
  dig: { side: 'left', words: 'Smell that? SLIDE over it to dig' },
  stomp: { side: 'right', words: 'Jump ON the squirrel' },
  crate: { side: 'right', words: 'Jump up and bonk the box' },
  float: { side: 'right', words: 'Keep holding JUMP to float on your ears' },
  roller: { side: 'right', words: 'JUMP the barrel, or land on it' },
  bounce: { side: 'right', words: 'Jump onto the awning. Boing!' },
  goose: { side: 'left', words: 'SLIDE under the goose' },
  stones: { side: 'right', words: 'Hop the stones. Hold JUMP to float' },
};

// The two halves of the story. Each is one continuous world with a match-three
// stop in the middle and a fight at the far end.
const AREAS = {
  1: { id: 1, build: buildLevel, first: 'run1', matchStage: 'match1', afterStage: 'run2', next: 'battle1', board: 1,
    speed0: SPEED1, speed1: SPEED2, bgs: ['bg_street', 'bg_park'] },
  2: { id: 2, build: buildLevel2, first: 'run3', matchStage: 'match2', afterStage: 'run5', next: 'boss', board: 2,
    speed0: SPEED3, speed1: SPEED5, bgs: ['bg_market', 'bg_river'] },
};
const AREA2_STAGES = ['run3', 'run4', 'match2', 'run5'];

// What a stumble costs: about a twentieth of what he is carrying, and never less than 3.
export const stumbleCost = (treats) => Math.min(treats, Math.max(3, Math.round(treats * 0.05)));

export class RunScene {
  constructor(game, dir, start) {
    this.game = game;
    this.dir = dir;
    const A = this.area = AREAS[AREA2_STAGES.includes(start) ? 2 : 1];
    this.level = A.build();
    this.scenery = buildScenery(this.level);
    this.ents = this.level.ents;
    this.i0 = 0;
    this.c = {
      x: START_X, y: G, prevY: G, vy: 0, ground: true, plat: null,
      slide: false, slideT: 0, slideHeld: false, jumpHeld: false, fast: false,
      buffer: 0, coyote: 0, glide: 0, gliding: false,
      hurt: 0, zoom: 0, anim: 0, speedK: 1, gear: false, combo: 0,
    };
    this.thief = { x: START_X + 118, mode: 'sneak', t: 0 };
    this.t = 0; this.stateT = 0;
    this.speed = A.speed0;
    this.gap = 0.4;
    this.parts = []; this.acorns = []; this.pile = []; this.pops = [];
    this.used = { jump: 0, slide: 0 };
    this.cue = null;
    this.msg = null;
    this.shake = 0; this.counterPop = 0; this.treatNote = 0;
    this.spilled = false; this.timeScale = 1;
    this.rand = rng(77);
    this.state = 'sleep';
    this.allowPause = true;
    const L = this.level;
    if (A.id === 2) {
      // The thief is out of sight until the Great Oak; Chowder already has his launcher.
      this.thief.hidden = true; this.thief.x = 1e9;
      this.used.jump = this.used.slide = 9;
      this.c.gear = true;
      this.state = 'sniff';
      if (start === 'run4') { this.c.x = L.riverX + 10; this.passedRiver = true; this.speed = SPEED4; this.state = 'run'; this.c.speedK = 0.4; }
    }
    if (start === A.matchStage || start === A.afterStage) {
      this.c.x = L.spillX - 70;
      if (A.id === 1) { this.thief.x = L.spillX + 150; this.thief.mode = 'tug'; }
      this.spilled = true; this.passedRiver = true;
      this.used.jump = this.used.slide = 9;
      if (start === A.matchStage) { this.state = 'spill'; this.stateT = 1.0; this.spillSaid = true; if (A.id === 1) this.makePile(true); } else { this.state = 'resume'; }
    }
    while (this.i0 < this.ents.length && this.ents[this.i0].x < this.c.x - 400) this.i0++;
    // The painted title sign stands at the right edge of the very first screen.
    const sign = this.ents.find((e) => e.type === 'title');
    if (sign) sign.x = START_X + view.W * 0.74 - 118;
    this.camX = this.c.x - view.W * 0.26;
    music(start === 'run1' ? null : 'run');
  }

  // ------------------------------------------------------------ input
  down(p) {
    if (this.state === 'sleep') { this.wake(false); return; }
    if (this.state !== 'run') return;
    // Left thumb slides, right thumb jumps; the pause sheet can swap them.
    if ((p.x < view.W * 0.5) !== view.lefty) { this.slidePointer = p.id; this.pressSlide(); } else { this.jumpPointer = p.id; this.pressJump(); }
  }

  up(p) {
    if (p.id === this.slidePointer) { this.slidePointer = null; this.c.slideHeld = false; }
    if (p.id === this.jumpPointer) { this.jumpPointer = null; this.releaseJump(); }
  }

  key(code, isDown) {
    if (this.state === 'sleep' && isDown) { this.wake(false); return; }
    const jump = code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
    const slide = code === 'ArrowDown' || code === 'KeyS';
    if (this.state !== 'run') { if (!isDown) { if (jump) this.releaseJump(); if (slide) this.c.slideHeld = false; } return; }
    if (jump) { if (isDown) this.pressJump(); else this.releaseJump(); }
    if (slide) { if (isDown) this.pressSlide(); else this.c.slideHeld = false; }
  }

  pressJump() { this.c.buffer = 0.13; this.c.jumpHeld = true; }

  releaseJump() {
    const c = this.c;
    c.jumpHeld = false;
    if (!c.ground && c.vy < -260) c.vy = -260;
  }

  pressSlide() {
    const c = this.c;
    c.slideHeld = true;
    if (c.ground) this.startSlide(); else c.fast = true;
  }

  startSlide() {
    const c = this.c;
    if (c.slide) return;
    c.slide = true; c.slideT = 0;
    this.used.slide++;
    sfx('slide');
    if (this.cue && ['slide', 'dig', 'goose'].includes(this.cue.kind)) this.cue.done = true;
  }

  // ------------------------------------------------------------ story beats
  wake(auto) {
    this.state = 'wake'; this.stateT = 0;
    if (auto) sfx('clang');
    sfx('bark');
    this.thief.mode = 'startle';
    this.pops.push({ words: 'WOOF!', x: this.c.x + 30, y: G - 78, t: 0, size: 34 });
    this.say("Hey! That's Chowder's bowl!", 2.6);
  }

  say(words, secs) { this.msg = { words, t: 0, secs: secs || 2.4 }; }

  makePile(instant) {
    const L = this.level;
    const sx = this.thief.x - 26, sy = G - 74;
    for (let i = 0; i < 30; i++) {
      const tx = L.spillX - 10 + this.rand() * 130 - (i % 3) * 6;
      const row = i < 14 ? 0 : i < 24 ? 1 : 2;
      this.pile.push({
        kind: KINDS[i % 5], sx, sy, tx, ty: G - 6 - row * 9 - this.rand() * 4,
        t: instant ? 1 : -i * 0.018, rot: (this.rand() - 0.5) * 1.6,
      });
    }
  }

  // Called by the director when the match-three board is finished.
  afterMatch() {
    this.state = 'resume'; this.stateT = 0;
    this.pile.length = 0;
    this.dir.checkpoint(this.area.afterStage);
  }

  // ------------------------------------------------------------ rewards and knocks
  give(n, x, y) {
    this.game.treats += n;
    this.counterPop = 1;
    this.treatNote = (this.treatNote + 1) % 6;
    sfx('treat', this.treatNote);
    for (let i = 0; i < Math.min(n, 8); i++) {
      this.parts.push({ sprite: 't_bone', x, y, vx: (this.rand() - 0.3) * 160, vy: -160 - this.rand() * 160, g: 500, life: 0.5, h: 13, rot: this.rand() * 6 });
    }
  }

  stumble() {
    const c = this.c;
    if (c.hurt > 0 || c.zoom > 0) return;
    c.hurt = 1.3; c.speedK = 0.35; c.slide = false;
    const lose = stumbleCost(this.game.treats);
    this.game.treats -= lose;
    for (let i = 0; i < Math.min(lose, 10); i++) {
      this.parts.push({ sprite: 't_bone', x: c.x, y: c.y - 30, vx: -120 - this.rand() * 160, vy: -260 - this.rand() * 120, g: 900, life: 0.9, h: 14, rot: this.rand() * 6, spin: 8 });
    }
    this.gap = Math.min(1, this.gap + 0.3);
    this.shake = 0.28;
    sfx('stumble');
    if (lose) this.pops.push({ words: '-' + lose, x: c.x, y: c.y - 70, t: 0, size: 22, color: '#d8433b' });
  }

  dust(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      this.parts.push({ x, y, vx: -40 - this.rand() * 120, vy: -20 - this.rand() * 90, g: 200, life: 0.35 + this.rand() * 0.25, r: 2 + this.rand() * 4, color: color || 'rgba(190,170,140,0.7)' });
    }
  }

  smash(e, x, y) {
    e.gone = true;
    this.parts.push({ sprite: e.sprite || 'sq_hit', x, y, vx: 240 + this.rand() * 160, vy: -380 - this.rand() * 120, g: 900, life: 1.1, h: e.drawH || 30, rot: 0, spin: 9, bottom: true });
    this.give(2, x, y - 20);
    this.shake = 0.15;
    sfx('smash');
  }

  // ------------------------------------------------------------ update
  update(dt) {
    const L = this.level, c = this.c;
    dt *= this.timeScale;
    this.t += dt; this.stateT += dt; this.thief.t += dt;
    if (this.msg) { this.msg.t += dt; if (this.msg.t > this.msg.secs) this.msg = null; }
    if (this.shake > 0) this.shake -= dt;
    if (this.counterPop > 0) this.counterPop = Math.max(0, this.counterPop - dt * 4);
    for (const p of this.pops) p.t += dt;
    this.pops = this.pops.filter((p) => p.t < 1);
    this.updateParts(dt);
    for (const t of this.pile) t.t = Math.min(1, t.t + dt * 2.2);

    switch (this.state) {
      case 'sleep':
        this.thief.x += 14 * dt;
        if (this.stateT > 6) this.wake(true);
        break;
      case 'wake':
        if (this.stateT > 0.18) this.thief.x += 330 * dt;
        if (this.stateT > 0.8) { this.state = 'run'; this.thief.mode = 'run'; music('run'); }
        break;
      case 'sniff':
        // Area 2 opens with a nose to the ground, then he is off.
        if (this.stateT < 0.1 && !this.msg) this.say('The thief got away. His smell did not. Follow that nose!', 3);
        if (this.stateT > 1.5) { this.state = 'run'; c.speedK = 0.4; sfx('bark'); }
        break;
      case 'run':
        this.runUpdate(dt);
        if (this.area.id === 2 && !this.passedRiver && c.x >= L.riverX) {
          this.passedRiver = true; this.speed = SPEED4;
          this.dir.checkpoint('run4');
          this.say('The scent runs down to the river.', 2.6);
        }
        if (!this.spilled && c.x >= L.spillX - 240) {
          this.spilled = true; this.state = 'spill'; this.stateT = 0; this.cue = null;
          this.releaseAll();
        } else if (this.spilled && c.x >= L.alleyX - 210) {
          this.state = 'alley'; this.stateT = 0; this.releaseAll();
        }
        break;
      case 'spill': {
        this.coast(dt, L.spillX - 70);
        if (!this.spillSaid && this.stateT > 0.2) {
          this.spillSaid = true;
          if (this.area.id === 1) {
            this.makePile(false); sfx('crate'); this.shake = 0.2;
            this.say("The sack tore! Chowder's treats are everywhere.", 3);
          } else {
            sfx('dig');
            this.say("A hollow stump, stuffed with Chowder's treats!", 3);
          }
        }
        if (this.stateT > 1.7 && Math.abs(c.x - (L.spillX - 70)) < 4) {
          this.state = 'board'; this.stateT = 0;
          this.dir.openMatch(this.area.board, this.area.matchStage);
        }
        break;
      }
      case 'board':
        break;
      case 'resume':
        if (this.stateT < 0.1 && !this.msg) {
          sfx('bark');
          if (this.area.id === 1) { this.say("He's loose! After him!", 2.2); this.thief.mode = 'run'; } else this.say('Coat buttons! The trail leads to the Great Oak.', 2.8);
        }
        if (this.area.id === 1) this.thief.x += 380 * dt;
        if (this.stateT > 0.7) { this.state = 'run'; this.speed = this.area.speed1; c.speedK = 0.6; music('run'); }
        break;
      case 'alley': {
        this.coast(dt, L.alleyX - 40);
        if (this.area.id === 2) {
          // Cornered: the thief is waiting under the oak.
          if (this.stateT > 0.5 && this.thief.hidden) {
            this.thief.hidden = false; this.thief.x = L.alleyX + 150; this.thief.mode = 'front'; this.thief.t = 0;
            sfx('bark');
            this.say('Cornered at the Great Oak! The thief turns to fight.', 2.6);
          }
          if (this.stateT > 3.0) { this.state = 'swing'; this.stateT = 0; sfx('page'); }
          break;
        }
        if (this.stateT > 0.5 && this.thief.mode !== 'climb') {
          this.thief.mode = 'climb'; this.thief.t = 0;
          this.say('A dead end! The thief scrambles over the fence...', 2.4);
        }
        if (this.stateT > 2.0 && !this.popped) {
          this.popped = true; sfx('squeak'); sfx('bark');
          this.say('...and squirrels come pouring over after him!', 2.4);
          for (let i = 0; i < 4; i++) this.parts.push({ sprite: 'sq_arms', x: this.thief.x + 20 + i * 14, y: G - 150, vx: -130 - i * 60, vy: -260 - i * 30, g: 800, life: 1.6, h: 30, land: true });
        }
        if (this.stateT > 3.3) { this.state = 'swing'; this.stateT = 0; sfx('page'); }
        break;
      }
      case 'swing':
        if (this.stateT > 0.4) { this.state = 'done'; this.dir.go(this.area.next); }
        break;
    }
    const target = c.x - view.W * 0.26;
    this.camX = this.state === 'sleep' ? target : lerp(this.camX, target, Math.min(1, dt * 12));
  }

  releaseAll() {
    const c = this.c;
    c.slideHeld = false; c.jumpHeld = false; c.fast = false; c.buffer = 0;
    this.slidePointer = this.jumpPointer = null;
    this.timeScale = 1;
  }

  // Chowder skids to a stop at a story beat (no player input).
  coast(dt, targetX) {
    const c = this.c;
    c.slide = false;
    if (!c.ground) {
      c.vy += GRAV * dt; c.y += c.vy * dt;
      if (c.y >= G) { c.y = G; c.ground = true; c.vy = 0; }
    }
    const left = targetX - c.x;
    if (left > 2) {
      const v = Math.max(40, Math.min(this.speed, left * 4));
      c.x += Math.min(left, v * dt);
      c.anim += dt * (v / 230);
      if (c.ground && left < 120 && this.rand() < 0.5) this.dust(c.x + 10, G - 2, 1);
      this.skid = true;
    } else {
      this.skid = false;
    }
    if (c.hurt > 0) c.hurt -= dt;
    c.zoom = 0;
    if (this.area.id !== 1) return;
    const cap = this.state === 'spill' ? this.level.spillX + 150 : this.level.alleyX + 240;
    this.thief.x = Math.min(this.thief.x + 300 * dt, cap);
    if (this.state === 'spill' && this.thief.x >= cap) this.thief.mode = 'tug';
  }

  runUpdate(dt) {
    const c = this.c, L = this.level, W = view.W;
    if (c.hurt > 0) c.hurt -= dt;
    if (c.zoom > 0) { c.zoom -= dt; if (c.zoom <= 0) this.pops.push({ words: 'phew!', x: c.x, y: c.y - 70, t: 0, size: 18 }); }
    c.speedK += (1 - c.speedK) * Math.min(1, dt * 2.4);
    const speed = this.speed * c.speedK * (c.zoom > 0 ? 1.6 : 1);
    c.x += speed * dt;
    c.anim += dt * (speed / 230);
    this.gap = Math.max(0, this.gap - dt * 0.035);

    // Jump: a small grace time after leaving a ledge and before landing keeps it fair.
    c.buffer -= dt; c.coyote -= dt;
    if (c.buffer > 0 && (c.ground || c.coyote > 0)) {
      c.vy = -JUMP; c.ground = false; c.plat = null; c.coyote = 0; c.buffer = 0;
      c.slide = false; c.glide = 0.6; c.fast = false;
      this.used.jump++;
      sfx('jump');
      if (this.cue && ['jump', 'stomp', 'crate', 'float', 'roller', 'bounce', 'stones'].includes(this.cue.kind)) this.cue.done = true;
    }
    c.prevY = c.y;
    if (!c.ground) {
      c.gliding = false;
      if (c.fast) { c.vy = Math.max(c.vy, 620); c.vy += GRAV * dt; } else if (c.vy > 0 && c.jumpHeld && c.glide > 0) {
        // Ears out: a cocker spaniel floats, a little.
        c.glide -= dt; c.gliding = true;
        c.vy = Math.min(c.vy + GRAV * 0.25 * dt, 85);
      } else {
        c.vy += GRAV * dt;
      }
      c.y += c.vy * dt;
      if (c.y >= G) { c.y = G; this.land(); }
    } else if (c.plat && Math.abs(c.x - c.plat.x) > c.plat.w / 2 + 12) {
      c.plat = null; c.ground = false; c.coyote = 0.1; c.vy = 0;
    }
    if (c.slide) {
      c.slideT += dt;
      if (this.rand() < 0.6) this.dust(c.x - 16, c.y - 2, 1);
      if ((!c.slideHeld && c.slideT > 0.42) || c.slideT > 1.3) c.slide = false;
    }

    // The thief keeps just ahead, until the story stops him.
    if (this.area.id === 1) {
      const cap = this.spilled ? L.alleyX + 240 : L.spillX + 150;
      this.thief.x = Math.min(c.x + W * (0.5 + 0.1 * this.gap), cap);
      this.thief.mode = this.thief.x >= cap ? (this.spilled ? 'run' : 'tug') : 'run';
    }

    // The river: wading is slow and costs a stumble. Stones and ears keep him dry.
    const wet = c.ground && !c.plat && c.zoom <= 0 && L.water.some((z) => c.x > z.x0 + 6 && c.x < z.x1 - 6);
    if (wet) {
      if (!c.wet) {
        c.wet = true; sfx('slide');
        this.dust(c.x, G - 2, 14, 'rgba(120,160,205,0.85)');
        if (c.hurt <= 0) { this.stumble(); this.pops.push({ words: 'splash!', x: c.x + 30, y: G - 84, t: 0, size: 20, color: '#3f6f9f' }); }
      }
      c.speedK = Math.min(c.speedK, 0.62);
      c.slide = false;
    } else c.wet = false;

    const top = c.y - (c.slide ? 22 : 44);
    const stompable = (eTop) => c.vy > 0 && c.prevY <= eTop + 9;
    while (this.i0 < this.ents.length && this.ents[this.i0].x < this.camX - 260) this.i0++;
    this.timeScale = 1;
    for (let i = this.i0; i < this.ents.length; i++) {
      const e = this.ents[i];
      if (e.x > this.camX + W + 320) break;
      if (e.gone) continue;
      const dx = e.x - c.x;
      switch (e.type) {
        case 'treat': {
          if (e.x > this.thief.x - 16) break;      // not dropped yet
          if (e.born === undefined) e.born = this.area.id === 1 ? this.t : -9;
          const reach = c.zoom > 0 ? 80 : 24;
          const dy = e.y - (c.y - 24);
          if (Math.abs(dx) < reach && Math.abs(dy) < (c.zoom > 0 ? 130 : 30)) { e.gone = true; this.give(1, e.x, e.y); }
          break;
        }
        case 'cue':
          if (!e.seen && dx < 0) {
            e.seen = true;
            const need = e.kind === 'jump' || e.kind === 'stomp' || e.kind === 'crate' ? this.used.jump < 3 : e.kind === 'slide' ? this.used.slide < 2 : true;
            if (need) this.cue = { kind: e.kind, until: e.until, done: false, first: !this.cueSeen?.[e.kind] };
            (this.cueSeen = this.cueSeen || {})[e.kind] = true;
          }
          break;
        case 'hurdle': {
          const def = HURDLES[e.sprite];
          const half = (spriteW(e.sprite, def.h) * def.solidW) / 2;
          const eTop = G - def.h * def.solidH;
          e.drawH = def.h;
          if (Math.abs(dx) < half + 13 && c.y > eTop + 3) {
            if (c.zoom > 0) this.smash(e, e.x, G);
            else if (stompable(eTop)) { c.y = eTop; c.vy = c.jumpHeld ? -470 : -330; c.glide = 0.4; c.fast = false; sfx('land'); this.dust(e.x, eTop, 3); } else if (c.hurt <= 0) {
              this.stumble();
              e.gone = true;
              this.parts.push({ sprite: e.sprite, x: e.x, y: G, vx: 120, vy: -200, g: 900, life: 0.9, h: def.h, rot: 0, spin: 5, bottom: true });
            }
          }
          break;
        }
        case 'over': {
          const w = e.sprite === 'laundry' ? 172 : e.sprite === 'bunting' ? 106 : 104;
          if (Math.abs(dx) < w * 0.33 + 12 && top < G - 30 && c.y > G - 96) {
            if (c.zoom > 0) { e.sprite2 = e.sprite; this.smash(e, e.x, G - 30); } else if (c.hurt <= 0) { this.stumble(); e.swing = 1; }
          }
          break;
        }
        case 'sq': {
          if (!e.live && e.x - this.camX < W + 50) e.live = true;
          if (e.flat) { e.flatT += dt; if (e.flatT > 1.2) e.gone = true; break; }
          if (e.live) e.x -= (e.fled ? -420 : 70) * dt;
          if (e.fled) { if (e.x - this.camX > W + 80) e.gone = true; break; }
          const eTop = G - 26;
          if (Math.abs(dx) < 26 && c.y > eTop - 2 && top < G) {
            if (c.zoom > 0) this.smash(e, e.x, G);
            else if (stompable(eTop)) this.stomp(e, e.x, eTop);
            else if (c.hurt <= 0) { this.stumble(); e.fled = true; sfx('squeak'); }
          }
          break;
        }
        case 'thrower': {
          if (e.flat) { e.flatT += dt; if (e.flatT > 1.2) e.gone = true; break; }
          e.cool = (e.cool || 0) - dt;
          if (dx < 470 && dx > 170 && e.cool <= 0 && (e.thrown || 0) < 2) {
            e.cool = 1.15; e.thrown = (e.thrown || 0) + 1; e.arm = 0.3;
            this.acorns.push({ x: e.x - 12, y: e.y - 30, vx: -150, vy: -170, roll: false });
            sfx('squeak');
          }
          if (e.arm > 0) e.arm -= dt;
          const eTop = e.y - 28;
          if (Math.abs(dx) < 26 && c.y > eTop - 2 && top < e.y) {
            if (c.zoom > 0) this.smash(e, e.x, e.y);
            else if (stompable(eTop)) this.stomp(e, e.x, eTop);
          }
          break;
        }
        case 'crate':
          if (Math.abs(dx) < 32 && c.y > e.y - 22 && top < e.y + 20) {
            e.gone = true; this.give(6, e.x, e.y); sfx('crate'); this.shake = 0.12;
            for (let k = 0; k < 6; k++) this.parts.push({ x: e.x, y: e.y, vx: (this.rand() - 0.5) * 300, vy: -100 - this.rand() * 200, g: 900, life: 0.6, r: 4, color: '#b98a52', square: true });
            if (c.vy < 0) c.vy = 40;
          }
          break;
        case 'plat':
          if (!c.ground && c.vy > 0 && (!c.fast || e.stone) && c.prevY <= e.y + 2 && c.y >= e.y && Math.abs(dx) < e.w / 2 + 12) { c.y = e.y; c.plat = e; this.land(); }
          break;
        case 'bounce':
          if (!c.ground && c.vy > 0 && c.prevY <= e.y + 2 && c.y >= e.y && Math.abs(dx) < e.w / 2 + 12) {
            c.y = e.y; c.vy = -900; c.glide = 0.6; c.fast = false; e.boing = 0.3;
            sfx('jump'); sfx('special');
            this.pops.push({ words: 'boing!', x: e.x, y: e.y - 40, t: 0, size: 22, color: '#d8433b' });
          }
          if (e.boing > 0) e.boing -= dt;
          break;
        case 'roller': {
          if (!e.live && dx < WAKE_DIST) e.live = true;
          if (e.live) e.x -= ROLL_SPEED * dt;
          e.drawH = 38;
          const eTop = G - 33;
          if (Math.abs(dx) < 28 && c.y > eTop + 3) {
            if (c.zoom > 0) { e.sprite = 'barrel'; this.smash(e, e.x, G); } else if (stompable(eTop)) {
              // Landing on a barrel pops it open.
              e.sprite = 'barrel'; this.smash(e, e.x, G);
              c.y = eTop; c.vy = c.jumpHeld ? -520 : -360; c.glide = 0.4; c.fast = false;
            } else if (c.hurt <= 0) {
              this.stumble(); e.gone = true;
              this.parts.push({ sprite: 'barrel', x: e.x, y: G, vx: 160, vy: -240, g: 900, life: 0.9, h: 38, rot: 0, spin: 7, bottom: true });
            }
          }
          break;
        }
        case 'goose': {
          if (!e.live && dx < WAKE_DIST) { e.live = true; sfx('squeak'); }
          if (e.away) { e.x += 80 * dt; e.y -= 260 * dt; if (e.y < -60) e.gone = true; break; }
          if (e.live) e.x -= GOOSE_SPEED * dt;
          if (Math.abs(dx) < 30) {
            const wingTop = e.y - 16;
            if (c.zoom > 0) { e.away = true; this.give(2, e.x, e.y); } else if (c.vy > 0 && c.prevY <= wingTop + 9 && c.y > wingTop - 2) {
              // Coming down on a goose: it honks off and he gets a bounce.
              e.away = true; c.y = wingTop; c.vy = c.jumpHeld ? -560 : -420; c.glide = 0.5; c.fast = false;
              this.give(4, e.x, e.y); sfx('stomp'); sfx('squeak');
              this.pops.push({ words: 'HONK!', x: e.x, y: e.y - 40, t: 0, size: 20 });
            } else if (top < e.y + 12 && c.y > e.y - 14 && c.hurt <= 0) {
              this.stumble(); e.away = true; sfx('squeak');
              this.pops.push({ words: 'HONK!', x: e.x, y: e.y - 40, t: 0, size: 20 });
            }
          }
          break;
        }
        case 'mound':
          if (!e.dug && c.slide && c.ground && Math.abs(dx) < 26) {
            e.dug = true; this.give(8, e.x, G - 10); sfx('dig');
            this.dust(e.x, G - 4, 12, 'rgba(140,100,60,0.85)');
            this.pops.push({ words: 'dug up!', x: e.x, y: G - 60, t: 0, size: 18 });
          }
          break;
        case 'zoom':
          if (Math.abs(dx) < 30 && Math.abs(e.y - (c.y - 22)) < 60) {
            e.gone = true; c.zoom = 5; c.hurt = 0; sfx('zoom');
            this.pops.push({ words: 'ZOOMIES!', x: c.x + 60, y: G - 110, t: 0, size: 34, color: '#d8433b' });
          }
          break;
        case 'puddle':
          if (!e.hit && c.ground && c.zoom <= 0 && Math.abs(dx) < 20) {
            e.hit = true; c.speedK = 0.55; sfx('slide');
            this.dust(e.x, G - 2, 10, 'rgba(120,150,190,0.8)');
          }
          break;
        case 'gear':
          if (Math.abs(dx) < 30) {
            e.gone = true; c.gear = true; sfx('crate'); sfx('zoom');
            this.pops.push({ words: 'Fetch-o-matic!', x: c.x + 50, y: G - 110, t: 0, size: 26, color: '#d8433b' });
            this.say('A tennis-ball launcher. Chowder approves.', 2.6);
          }
          break;
      }
      // Slow the world a little the very first time a hint is on screen, so the lesson lands.
      if (this.cue && this.cue.first && !this.cue.done && (this.cue.kind === 'jump' || this.cue.kind === 'slide')
        && (e.type === 'hurdle' || e.type === 'over') && dx > 60 && dx < 170) this.timeScale = 0.35;
    }
    if (this.cue && (this.cue.done || c.x > this.cue.until + 30)) {
      if (this.cue.done) this.cue = null; else if (c.x > this.cue.until + 30) this.cue = null;
    }

    // Acorns bounce in, then roll along the path.
    for (const a of this.acorns) {
      if (!a.roll) { a.vy += 900 * dt; a.y += a.vy * dt; if (a.y >= G - 7) { a.y = G - 7; a.roll = true; a.vx = -105; } }
      a.x += a.vx * dt;
      const dx = a.x - c.x;
      if (Math.abs(dx) < 20 && c.y > a.y - 10 && top < a.y + 6) {
        if (c.zoom > 0 || stompable(a.y - 8)) { a.gone = true; this.give(1, a.x, a.y); if (c.zoom <= 0) { c.vy = -380; sfx('stomp'); } } else if (c.hurt <= 0) { a.gone = true; this.stumble(); }
      }
      if (a.x < this.camX - 60) a.gone = true;
    }
    this.acorns = this.acorns.filter((a) => !a.gone);
  }

  land() {
    const c = this.c;
    c.ground = true; c.vy = 0; c.combo = 0; c.fast = false; c.gliding = false;
    sfx('land');
    this.dust(c.x, c.y - 2, 2);
    if (c.slideHeld) this.startSlide();
  }

  stomp(e, x, y) {
    const c = this.c;
    e.flat = true; e.flatT = 0;
    c.combo++;
    c.y = y; c.vy = c.jumpHeld ? -620 : -470; c.glide = 0.5; c.fast = false;
    this.give(3 + c.combo, x, y);
    sfx('stomp');
    if (c.combo > 1) this.pops.push({ words: 'x' + c.combo + '!', x, y: y - 40, t: 0, size: 24, color: '#d8433b' });
    if (this.cue && this.cue.kind === 'stomp') this.cue.done = true;
  }

  updateParts(dt) {
    for (const p of this.parts) {
      p.life -= dt;
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.spin) p.rot += p.spin * dt;
      if (p.land && p.y > G) { p.y = G; p.vy = 0; p.vx = 0; }
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  // ------------------------------------------------------------ drawing
  draw(ctx) {
    const W = view.W, H = view.H, L = this.level, c = this.c;
    let cam = this.camX;
    const shakeX = this.shake > 0 && !view.calm ? (Math.random() - 0.5) * 8 * this.shake * 4 : 0;
    cam += shakeX;
    ctx.save();
    if (this.state === 'swing' || this.state === 'done') {
      // The camera swings round behind Chowder: the page turns edge-on.
      const k = this.state === 'done' ? 1 : easeOut(clamp(this.stateT / 0.4, 0, 1));
      const px = c.x - cam;
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      if (view.calm) ctx.globalAlpha = 1 - k; else { ctx.translate(px, 0); ctx.scale(Math.max(0.001, 1 - k), 1); ctx.translate(-px, 0); }
    }

    // Far painting, drifting slowly. Street fades into park.
    const mix = clamp((c.x - L.mixX) / 700, 0, 1);
    this.drawFar(ctx, this.area.bgs[0], cam, 1);
    if (mix > 0) this.drawFar(ctx, this.area.bgs[1], cam, mix);

    // Middle scenery, kept pale so Chowder stays the darkest thing on the page.
    ctx.globalAlpha = 0.78;
    for (const s of this.scenery) {
      const sx = s.x - cam * 0.5;
      if (sx < -160 || sx > W + 160) continue;
      draw(ctx, s.sprite, sx, G - 2, s.h);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(251,245,230,0.22)';
    ctx.fillRect(0, 0, W, G);

    // Ground strip (mirrored tiles so the join never shows).
    const gimg = picture('ground');
    const tw = 430, th = (gimg.height / gimg.width) * tw;
    let first = Math.floor(cam / tw);
    for (let k = first; k * tw - cam < W; k++) {
      const x = k * tw - cam;
      if (k % 2 === 0) ctx.drawImage(gimg, x, G - 12, tw + 1, th);
      else { ctx.save(); ctx.translate(x + tw, G - 12); ctx.scale(-1, 1); ctx.drawImage(gimg, 0, 0, tw + 1, th); ctx.restore(); }
    }

    // The river, where the bank dips away.
    for (const z of L.water) {
      const x0 = z.x0 - cam, x1 = z.x1 - cam;
      if (x1 < -20 || x0 > W + 20) continue;
      const g = ctx.createLinearGradient(0, G - 6, 0, H);
      g.addColorStop(0, '#cfe3ef'); g.addColorStop(1, '#a9c9de');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x0 - 8, G - 8); ctx.quadraticCurveTo(x0 + 6, G + 4, x0 + 16, H); ctx.lineTo(x1 - 16, H); ctx.quadraticCurveTo(x1 - 6, G + 4, x1 + 8, G - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(43,42,51,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        for (let x = x0 + 14; x <= x1 - 14; x += 8) {
          const y = G + 6 + k * 18 + Math.sin(x * 0.05 + this.t * (2 + k) + k * 2) * 2.5;
          if (x === x0 + 14) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    const vis = [];
    for (let i = this.i0; i < this.ents.length; i++) {
      const e = this.ents[i];
      if (e.x > cam + W + 320) break;
      if (!e.gone) vis.push(e);
    }
    // Scenery standing beside the path.
    for (const e of vis) {
      const x = e.x - cam;
      if (e.type === 'deco') draw(ctx, e.sprite, x, G - 5, e.h, { alpha: e.alpha });
      else if (e.type === 'title') {
        ctx.fillStyle = '#8a6a44';
        ctx.fillRect(x - 70, G - 60, 7, 56); ctx.fillRect(x + 63, G - 60, 7, 56);
        draw(ctx, 'title', x, G - 30, 128);
      } else if (e.type === 'over' && e.sprite === 'branch') draw(ctx, 'oak', x + 84, G - 3, 210);
    }
    for (const e of vis) {
      const x = e.x - cam;
      switch (e.type) {
        case 'plat':
          if (e.stone) {
            for (let k = -1; k <= 1; k++) draw(ctx, 'stone', x + k * 62, e.y - 6 + Math.abs(k) * 2, 38, { ay: 0, flip: k === 0 });
          } else draw(ctx, 'plank', x, e.y - 3, 31, { ay: 0 });
          break;
        case 'bounce':
          draw(ctx, 'stall_awning', x, G + 1, 62, { sy: e.boing > 0 ? 1 - Math.sin((e.boing / 0.3) * Math.PI) * 0.22 : 1 });
          break;
        case 'roller':
          this.shadow(ctx, x, G, 18);
          draw(ctx, 'barrel', x, G - 19, 38, { ay: 0.5, rot: e.live ? -e.x * 0.05 : 0 });
          break;
        case 'goose':
          this.shadow(ctx, x, G, 16);
          draw(ctx, 'goose', x, e.y + Math.sin(this.t * 9 + e.x) * 4, 46, { ay: 0.5, sy: 1 + Math.sin(this.t * 18) * 0.06, rot: e.away ? 0.5 : 0, flip: !!e.away });
          break;
        case 'puddle': draw(ctx, 'puddle', x, G + 5, 13); break;
        case 'mound': this.drawMound(ctx, e, x); break;
        case 'hurdle': {
          const def = HURDLES[e.sprite];
          this.shadow(ctx, x, G, spriteW(e.sprite, def.h) * 0.5);
          draw(ctx, e.sprite, x, G + 1, def.h);
          break;
        }
        case 'over':
          if (e.sprite === 'laundry' || e.sprite === 'bunting') draw(ctx, e.sprite, x, G, 100, { rot: e.swing ? Math.sin(this.t * 20) * 0.03 : 0 });
          else draw(ctx, 'branch', x, G - 30, 54, { flip: true });
          break;
        case 'treat':
          if (e.born !== undefined) {
            const k = clamp((this.t - e.born) / 0.25, 0, 1);
            const bob = Math.sin(this.t * 5 + e.x * 0.05) * 2;
            draw(ctx, 't_bone', lerp(this.thief.x - cam - 20, x, k), lerp(G - 70, e.y, k) + bob - Math.sin(k * Math.PI) * 26, 14, { ay: 0.5, rot: -0.3 });
          }
          break;
        case 'crate': draw(ctx, 'crate', x, e.y + Math.sin(this.t * 3 + e.x) * 2, 38, { ay: 0.5 }); break;
        case 'zoom': this.drawGlow(ctx, x, e.y, 26); draw(ctx, 'zoomtag', x, e.y + Math.sin(this.t * 6) * 3, 34, { ay: 0.5 }); break;
        case 'gear':
          this.shadow(ctx, x, G, 20); draw(ctx, 'crate', x, G, 34);
          this.drawGlow(ctx, x, G - 62, 24); draw(ctx, 'blaster', x, G - 62 + Math.sin(this.t * 5) * 3, 30, { ay: 0.5 });
          break;
        case 'sq':
          if (e.flat) draw(ctx, 'sq_flat', x, G, 9);
          else { this.shadow(ctx, x, G, 14); draw(ctx, 'sq_run', x, G - Math.abs(Math.sin(this.t * 14 + e.x)) * 5, 28, { flip: !e.fled }); }
          break;
        case 'thrower':
          if (e.flat) draw(ctx, 'sq_flat', x, e.y, 9);
          else draw(ctx, e.arm > 0 ? 'sq_arms' : 'sq_throw', x, e.y + 1, 32);
          break;
      }
    }
    for (const a of this.acorns) draw(ctx, 'acorn', a.x - cam, a.y, 15, { ay: 0.5, rot: -a.x * 0.08 });

    // The spilled treats.
    for (const t of this.pile) {
      if (t.t <= 0) continue;
      const k = easeOut(t.t);
      draw(ctx, t.kind, lerp(t.sx, t.tx, k) - cam, lerp(t.sy, t.ty, k) - Math.sin(k * Math.PI) * 70, 17, { ay: 0.5, rot: t.rot * k });
    }

    // Area 2: the scent he is following, curling away along the path.
    if (this.area.id === 2 && this.thief.hidden && (this.state === 'run' || this.state === 'sniff')) {
      ctx.strokeStyle = 'rgba(120,170,90,0.5)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        const from = c.x - cam + 44;
        for (let x = from; x < W + 10; x += 9) {
          const y = G - 30 - i * 9 + Math.sin(x * 0.03 + cam * 0.03 - this.t * 4 + i * 1.7) * 6;
          if (x === from) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    // Dusk gathers on the way to the oak (kept light, for a black dog).
    if (this.area.id === 2 && this.spilled) {
      ctx.fillStyle = `rgba(110,96,170,${0.13 * clamp((c.x - L.spillX) / 1500, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }

    this.drawThief(ctx, cam);
    if (this.state !== 'board') this.drawChowder(ctx, cam);

    for (const p of this.parts) {
      const x = p.x - cam;
      const a = clamp(p.life * 3, 0, 1);
      if (p.sprite) draw(ctx, p.sprite, x, p.y, p.h, { ay: p.bottom || p.land ? 1 : 0.5, rot: p.rot || 0, alpha: a });
      else {
        ctx.globalAlpha = a; ctx.fillStyle = p.color;
        if (p.square) ctx.fillRect(x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        else { ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.3); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
    }
    for (const p of this.pops) {
      text(ctx, p.words, p.x - cam, p.y - easeOut(p.t) * 26, { size: p.size, color: p.color || INK, alpha: clamp(2.5 - p.t * 2.5, 0, 1) });
    }
    ctx.restore();

    // Zoomies: speed lines.
    if (c.zoom > 0 && !view.calm) {
      ctx.strokeStyle = 'rgba(86,97,122,0.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const y = 40 + ((i * 53 + this.t * 60) % (G - 60));
        const x = W - ((this.t * 900 + i * 173) % (W + 200));
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y); ctx.stroke();
      }
    }
    if (this.state === 'swing' || this.state === 'done') return;
    this.drawHud(ctx);
  }

  drawFar(ctx, name, cam, alpha) {
    const img = picture(name);
    const h = view.H, w = (img.width / img.height) * h;
    const off = cam * 0.12;
    ctx.globalAlpha = alpha;
    for (let k = Math.floor(off / w); k * w - off < view.W; k++) {
      const x = k * w - off;
      if (k % 2 === 0) ctx.drawImage(img, x, 0, w + 1, h);
      else { ctx.save(); ctx.translate(x + w, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, w + 1, h); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
  }

  shadow(ctx, x, y, r) {
    ctx.fillStyle = 'rgba(60,50,40,0.16)';
    ctx.beginPath(); ctx.ellipse(x, y + 2, r, r * 0.22, 0, 0, 6.3); ctx.fill();
  }

  drawGlow(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,236,150,0.9)'); g.addColorStop(1, 'rgba(255,236,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
  }

  drawMound(ctx, e, x) {
    if (e.dug) {
      ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.ellipse(x, G + 2, 20, 5, 0, 0, 6.3); ctx.fill();
      return;
    }
    ctx.fillStyle = '#b08458'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x - 24, G + 1); ctx.quadraticCurveTo(x - 10, G - 20, x, G - 16); ctx.quadraticCurveTo(x + 12, G - 20, x + 24, G + 1); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Scent curls: only a dog would notice.
    ctx.strokeStyle = 'rgba(120,170,90,0.75)'; ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      for (let k = 0; k <= 10; k++) {
        const yy = G - 20 - k * 3.4;
        const xx = x + i * 9 + Math.sin(this.t * 3 + k * 0.7 + i) * 3.5;
        if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
  }

  drawThief(ctx, cam) {
    const th = this.thief, x = th.x - cam;
    if (th.hidden || x > view.W + 120 || x < -120) return;
    if (th.mode === 'front') {
      this.shadow(ctx, x, G, 34);
      draw(ctx, 'boss_arms', x, G + Math.sin(th.t * 6) * 1.5, 118 * easeOut(clamp(th.t / 0.3, 0, 1)), { rot: Math.sin(th.t * 5) * 0.03 });
      return;
    }
    const t = th.t;
    if (th.mode !== 'climb') this.shadow(ctx, x, G, 30);
    if (th.mode === 'climb') {
      // Up the fence, then over the top and down the far side.
      if (t < 0.6) draw(ctx, 'thief_run', x + t * 30, G - easeOut(t / 0.6) * 78, 106, { rot: -0.25 });
      else if (t < 1.5) {
        const k = (t - 0.6) / 0.9;
        ctx.save();
        ctx.beginPath(); ctx.rect(x - 90, 0, 240, G - 118); ctx.clip();
        draw(ctx, 'thief_climb', x + 30, G - 62 + k * k * 130, 112);
        ctx.restore();
      }
    } else if (th.mode === 'sneak') {
      draw(ctx, 'thief_run', x, G - Math.abs(Math.sin(t * 5)) * 3, 106, { rot: Math.sin(t * 5) * 0.03 });
    } else if (th.mode === 'startle') {
      draw(ctx, 'thief_run', x, G - Math.sin(clamp(this.stateT / 0.3, 0, 1) * Math.PI) * 26, 106, { rot: 0.1 });
    } else if (th.mode === 'tug') {
      draw(ctx, 'thief_run', x + Math.sin(t * 9) * 4, G, 106, { rot: 0.12 + Math.sin(t * 9) * 0.06 });
    } else {
      draw(ctx, 'thief_run', x, G - Math.abs(Math.sin(t * 13)) * 9, 106, { rot: 0.1 + Math.sin(t * 13) * 0.04 });
    }
  }

  drawChowder(ctx, cam) {
    const c = this.c, x = c.x - cam;
    const hOf = (n) => frame(n)[4] * CH;
    // A soft patch of bare paper behind him so a black dog always reads.
    const halo = ctx.createRadialGradient(x, c.y - 30, 6, x, c.y - 30, 56);
    halo.addColorStop(0, 'rgba(255,252,240,0.6)'); halo.addColorStop(1, 'rgba(255,252,240,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, c.y - 30, 56, 0, 6.3); ctx.fill();
    this.shadow(ctx, x, c.ground ? c.y : G, 24 * clamp(1 - (G - c.y) / 260, 0.4, 1));
    if (this.state === 'sleep') {
      draw(ctx, 'cushion', x, G + 3, 30);
      draw(ctx, 'sleep', x, G - 6 + Math.sin(this.t * 2) * 0.8, hOf('sleep'));
      const k = (this.t * 0.7) % 1;
      text(ctx, 'z', x + 30 + k * 14, G - 40 - k * 26, { size: 14 + k * 10, alpha: 1 - k, color: '#56617a' });
      return;
    }
    if (this.state === 'wake') {
      draw(ctx, 'cushion', START_X - cam, G + 3, 30);
      draw(ctx, 'bark', x, G, hOf('bark'), { sy: 1 + Math.sin(this.stateT * 30) * 0.03 });
      return;
    }
    let name, opts = {};
    const blink = c.hurt > 0 && Math.floor(c.hurt * 14) % 2 === 0;
    if (blink) opts.alpha = 0.45;
    const stopped = (this.state === 'spill' || this.state === 'alley') && !this.skid;
    if (this.state === 'sniff') {
      draw(ctx, 'sniff', x + Math.sin(this.t * 9) * 2, G, hOf('sniff'));
      return;
    }
    if (stopped) name = this.state === 'alley' && this.stateT > 2.0 ? 'bark' : this.area.id === 2 && this.state === 'spill' ? 'sniff' : 'stand';
    else if (c.hurt > 0.95) name = 'stumble';
    else if (c.slide) name = 'slide';
    else if (!c.ground) {
      name = c.vy < 0 || c.gliding ? 'jump' : 'fall';
      if (c.gliding) opts.sy = 1 + Math.sin(this.t * 34) * 0.05;
    } else name = 'run' + (Math.floor(c.anim * 13) % 4);
    if (c.zoom > 0 && !stopped) {
      for (let i = 3; i >= 1; i--) draw(ctx, name, x - i * 22, c.y, hOf(name), { alpha: 0.16 });
    }
    const h = name === 'stand' ? 72 : hOf(name);
    draw(ctx, name, x + (name.startsWith('run') ? 4 : 0), c.y + (name === 'slide' ? 2 : 0) + (c.wet ? 9 : 0), h, opts);
    if (c.wet) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, G + 6, 30 + Math.sin(this.t * 10) * 4, 5, 0, 0, 6.3); ctx.stroke();
    }
    if (c.gear && !c.slide) draw(ctx, 'blaster', x - 8, c.y - (c.ground ? 50 : 46), 16, { ay: 0.5 });
  }

  drawHud(ctx) {
    const W = view.W, H = view.H, c = this.c;
    treatCounter(ctx, this.game.treats, this.counterPop);
    pauseButton(ctx);
    if (c.zoom > 0) {
      const w = 120, x = W / 2 - w / 2, y = 20 + view.safe.t;
      ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.rect(x, y, w, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d8433b'; ctx.fillRect(x + 1, y + 1, (w - 2) * clamp(c.zoom / 5, 0, 1), 8);
    }
    if (this.state === 'sleep') {
      caption(ctx, "Someone is sneaking off with Chowder's bowl...", clamp(this.stateT * 3, 0, 1));
      hint(ctx, 'Tap to wake Chowder!', W / 2, H * 0.44, this.t);
      return;
    }
    if (this.msg) caption(ctx, this.msg.words, Math.min(this.msg.t * 4, (this.msg.secs - this.msg.t) * 3));
    if (this.state !== 'run') return;
    // Ghost labels for the two thumbs until both have been used a few times.
    if (this.used.jump < 3 || this.used.slide < 2) {
      const a = 0.4 + Math.sin(this.t * 3) * 0.08;
      text(ctx, view.lefty ? 'JUMP' : 'SLIDE', 54 + view.safe.l, H - 20, { size: 16, alpha: a });
      text(ctx, view.lefty ? 'SLIDE' : 'JUMP', W - 54 - view.safe.r, H - 20, { size: 16, alpha: a });
    }
    if (this.cue && !this.cue.done) {
      const def = CUES[this.cue.kind];
      const right = (def.side === 'right') !== view.lefty;
      const hx = right ? W * 0.76 : W * 0.24;
      const pulse = 24 + Math.sin(this.t * 7) * 5;
      ctx.strokeStyle = 'rgba(216,67,59,0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(right ? W - 70 - view.safe.r : 70 + view.safe.l, H - 64, pulse, 0, 6.3); ctx.stroke();
      hint(ctx, def.words, clamp(hx, 150, W - 150), H * 0.36, this.t);
    }
  }
}
