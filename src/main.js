// Chowder's Bowl: start-up, the frame loop, and the director that moves the
// story from one part to the next. There is no menu: the game opens on Chowder.

import { view, setupScreen, beginFrame } from './core/screen.js';
import { setupInput, setInputTarget } from './core/input.js';
import { loadAssets } from './core/assets.js';
import { unlock, setSound, music, sfx, resumeMusicAfterUnlock } from './core/audio.js';
import { loadSave, writeSave, resetSave } from './core/save.js';
import { text, panel, inCircle, pauseSpot, wash, INK, PAPER, RED } from './core/ui.js';
import { RunScene } from './scenes/run.js';
import { MatchScene } from './scenes/match.js';
import { BattleScene } from './scenes/battle.js';
import { BossScene } from './scenes/boss.js';
import { DefendScene } from './scenes/defend.js';
import { EndScene } from './scenes/end.js';

let scene = null, overlay = null;
let paused = false, pausedMusic = false, confirmRestart = false, loaded = false, failed = null;

const canvas = document.getElementById('game');
const ctx = setupScreen(canvas, () => {
  if (scene && scene.resize) scene.resize();
  if (overlay && overlay.resize) overlay.resize();
});
setupInput(canvas);

let save = loadSave();
const game = { treats: save.treats, balls: save.balls };
setSound(save.sound);
view.calm = !!save.calm; view.lefty = !!save.lefty;

const STAGES = ['run1', 'match1', 'run2', 'battle1', 'run3', 'run4', 'match2', 'run5', 'boss', 'defend', 'end'];

const dir = {
  // Remember where the player is, so closing the tab never loses more than a minute.
  checkpoint(stage) {
    save.stage = stage; save.treats = game.treats; save.balls = game.balls;
    writeSave(save);
  },
  openMatch(board, stage) { overlay = new MatchScene(game, dir, board || 1); dir.checkpoint(stage || 'match1'); },
  closeMatch() { overlay = null; scene.afterMatch(); },
  go(stage) { start(stage, true); },
  restart() { save = resetSave(save); game.treats = 0; game.balls = 0; start('run1'); },
};

function start(stage, arrived) {
  if (!STAGES.includes(stage)) stage = 'run1';
  overlay = null;
  if (stage === 'run1') { game.treats = 0; game.balls = 0; }
  if (stage === 'end') {
    // Only a real arrival counts as finishing: reopening the game on the last page does not.
    const best = (save.best && save.best.treats) || 0;
    game.bestBefore = arrived ? best : 0;
    if (arrived) { save.finished = (save.finished || 0) + 1; save.best = { treats: Math.max(best, game.treats) }; }
  }
  dir.checkpoint(stage);
  if (stage === 'battle1') scene = new BattleScene(game, dir, stage);
  else if (stage === 'boss') scene = new BossScene(game, dir);
  else if (stage === 'defend') scene = new DefendScene(game, dir);
  else if (stage === 'end') scene = new EndScene(game, dir);
  else scene = new RunScene(game, dir, stage);
}

// ---------------------------------------------------------------- pause sheet
function pauseRows() {
  const W = view.W, H = view.H, w = 260, h = 36, x = W / 2 - w / 2, y0 = H / 2 - 88, step = 43;
  return [
    { id: 'resume', x, y: y0, w, h, label: 'Keep playing' },
    { id: 'sound', x, y: y0 + step, w, h, label: save.sound ? 'Sound: on' : 'Sound: off' },
    { id: 'calm', x, y: y0 + step * 2, w, h, label: save.calm ? 'Calmer motion: on' : 'Calmer motion: off' },
    { id: 'lefty', x, y: y0 + step * 3, w, h, label: save.lefty ? 'Buttons: left-handed' : 'Buttons: right-handed' },
    { id: 'restart', x, y: y0 + step * 4, w, h, label: confirmRestart ? 'Tap again to start over' : 'Start the story again' },
  ];
}

function drawPause() {
  wash(ctx, '#fbf5e6', 0.8);
  text(ctx, 'Paused', view.W / 2, view.H / 2 - 116, { size: 32 });
  for (const r of pauseRows()) {
    panel(ctx, r.x, r.y, r.w, r.h, { r: 18, fill: r.id === 'resume' ? '#fff3c4' : PAPER });
    text(ctx, r.label, view.W / 2, r.y + r.h / 2 + 1, { size: 19, edge: false, color: r.id === 'restart' && confirmRestart ? RED : INK });
  }
  text(ctx, 'Your progress is saved on this device.', view.W / 2, view.H - 16, { size: 14, color: '#56617a' });
}

function setPaused(on) {
  paused = on; confirmRestart = false;
  if (on) { pausedMusic = true; music(null); } else if (pausedMusic) { pausedMusic = false; if (scene && scene.musicName) music(scene.musicName()); else music(overlay ? 'match' : scene instanceof BattleScene ? 'battle' : 'run'); }
}

// ---------------------------------------------------------------- input router
setInputTarget({
  down(p) {
    unlock(); resumeMusicAfterUnlock();
    if (!loaded) return;
    if (paused) {
      for (const r of pauseRows()) {
        if (p.x < r.x || p.x > r.x + r.w || p.y < r.y || p.y > r.y + r.h) continue;
        if (r.id === 'resume') setPaused(false);
        else if (r.id === 'sound') { save.sound = !save.sound; setSound(save.sound); writeSave(save); if (save.sound) sfx('bark'); }
        else if (r.id === 'calm') { save.calm = view.calm = !save.calm; writeSave(save); sfx('swap'); }
        else if (r.id === 'lefty') {
          save.lefty = view.lefty = !save.lefty; writeSave(save); sfx('swap');
          // Buttons move straight away, so the change shows behind the sheet.
          if (scene && scene.resize) scene.resize();
          if (overlay && overlay.resize) overlay.resize();
        }
        else if (confirmRestart) { paused = false; pausedMusic = false; confirmRestart = false; dir.restart(); } else confirmRestart = true;
        return;
      }
      confirmRestart = false;
      return;
    }
    const top = overlay || scene;
    const ps = pauseSpot();
    if (top && top.allowPause && inCircle(p, ps.x, ps.y, ps.r + 10) && !(scene instanceof RunScene && scene.state === 'sleep')) { setPaused(true); return; }
    if (top && top.down) top.down(p);
  },
  move(p) { const top = overlay || scene; if (!paused && top && top.move) top.move(p); },
  up(p) {
    // Releases always reach the scene, so a held slide or FIRE never sticks.
    if (scene && scene.up) scene.up(p);
    if (overlay && overlay.up) overlay.up(p);
  },
  key(code, isDown) {
    if (isDown) { unlock(); resumeMusicAfterUnlock(); }
    if (!loaded) return;
    if (isDown && (code === 'Escape' || code === 'KeyP')) { if ((overlay || scene).allowPause || paused) setPaused(!paused); return; }
    if (paused) return;
    const top = overlay || scene;
    if (top && top.key) top.key(code, isDown);
  },
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && loaded && !paused && (overlay || scene).allowPause && !(scene instanceof RunScene && scene.state === 'sleep')) setPaused(true);
});

// ---------------------------------------------------------------- frame loop
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
  last = now;
  beginFrame();
  if (!loaded) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, view.W, view.H);
    text(ctx, failed ? "Couldn't load the pictures. Check your connection and reload." : "Chowder's Bowl", view.W / 2, view.H / 2 - 10, { size: failed ? 18 : 40, edge: false });
    if (!failed) text(ctx, 'fetching...', view.W / 2, view.H / 2 + 30, { size: 18, edge: false, color: '#56617a' });
  } else {
    if (!paused) {
      // __cb.speed is a test hook: the playtest script runs the game faster by taking extra steps.
      for (let i = 0; i < (window.__cb.speed || 1); i++) {
        scene.update(dt);
        if (overlay) overlay.update(dt);
      }
    }
    scene.draw(ctx);
    if (overlay) overlay.draw(ctx);
    if (paused) drawPause();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

loadAssets().then(() => {
  const wanted = new URLSearchParams(location.search).get('stage');
  start(wanted || save.stage || 'run1');
  loaded = true;
}).catch((err) => { failed = err; console.error(err); });

// Test hooks (used by tools/playtest.js). Harmless in normal play.
window.__cb = {
  game, view, dir, speed: 1,
  get scene() { return scene; },
  get overlay() { return overlay; },
  get paused() { return paused; },
  get loaded() { return loaded; },
};

// Offline play once the game has been opened once.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
