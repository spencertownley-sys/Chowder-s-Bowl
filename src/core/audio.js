// All sound is made in the browser with the Web Audio API. There are no audio files.

let ac = null, master = null, musicGain = null;
let enabled = true;
let musicMode = null, musicTimer = null, step = 0, nextTime = 0;

export function setSound(on) {
  enabled = on;
  if (master) master.gain.value = on ? 0.9 : 0;
}

// Browsers only allow sound after a touch, so this is called from the first tap.
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = enabled ? 0.9 : 0;
    master.connect(ac.destination);
    musicGain = ac.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);
  }
  if (ac.state === 'suspended') ac.resume();
}

function tone(freq, dur, type, vol, when, slideTo, dest) {
  if (!ac) return;
  const t = (when || ac.currentTime);
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, freq, q, when) {
  if (!ac) return;
  const t = when || ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
  const g = ac.createGain();
  g.gain.value = vol || 0.2;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

const SFX = {
  treat: (n) => tone(880 + ((n || 0) % 6) * 90, 0.07, 'triangle', 0.14),
  jump: () => tone(300, 0.16, 'square', 0.07, 0, 620),
  glide: () => tone(520, 0.2, 'sine', 0.05, 0, 700),
  slide: () => noise(0.18, 0.12, 700, 0.6),
  land: () => noise(0.06, 0.1, 300, 0.7),
  stomp: () => { tone(220, 0.12, 'square', 0.12, 0, 90); noise(0.08, 0.15, 500, 1); },
  stumble: () => { tone(240, 0.25, 'sawtooth', 0.1, 0, 80); noise(0.2, 0.15, 400, 0.6); },
  smash: () => { noise(0.16, 0.25, 900, 0.5); tone(140, 0.12, 'square', 0.1, 0, 60); },
  crate: () => { noise(0.1, 0.2, 1400, 0.8); tone(660, 0.1, 'triangle', 0.12, 0, 990); },
  dig: () => { noise(0.25, 0.2, 350, 0.9); },
  zoom: () => { for (let i = 0; i < 6; i++) tone(440 * Math.pow(1.19, i), 0.09, 'square', 0.07, ac.currentTime + i * 0.05); },
  bark: () => {
    if (!ac) return;
    for (const off of [0, 0.17]) {
      const t = ac.currentTime + off;
      tone(520, 0.11, 'sawtooth', 0.22, t, 190);
      tone(260, 0.11, 'square', 0.1, t, 120);
      noise(0.09, 0.2, 1100, 1.4, t);
    }
  },
  clang: () => { tone(1180, 0.5, 'triangle', 0.14); tone(1770, 0.4, 'sine', 0.1); tone(740, 0.5, 'sine', 0.08); },
  swap: () => tone(500, 0.06, 'sine', 0.1, 0, 640),
  nope: () => tone(200, 0.14, 'square', 0.07, 0, 150),
  match: (n) => { const f = 520 * Math.pow(1.122, Math.min(n || 0, 10)); tone(f, 0.12, 'triangle', 0.16); tone(f * 1.5, 0.14, 'sine', 0.08, ac.currentTime + 0.05); },
  special: () => { tone(400, 0.3, 'sawtooth', 0.09, 0, 1400); noise(0.25, 0.12, 2400, 0.7); },
  squeak: () => tone(900, 0.12, 'square', 0.08, 0, 1500),
  fire: () => { tone(320, 0.09, 'square', 0.1, 0, 140); noise(0.05, 0.16, 1800, 0.8); },
  hit: () => { tone(700, 0.08, 'square', 0.1, 0, 300); noise(0.06, 0.14, 900, 1); },
  punch: () => { noise(0.09, 0.3, 260, 0.8); tone(150, 0.1, 'square', 0.14, 0, 70); },
  fetch: () => { tone(660, 0.07, 'triangle', 0.14); tone(990, 0.1, 'triangle', 0.14, ac.currentTime + 0.07); },
  ouch: () => tone(420, 0.2, 'sawtooth', 0.1, 0, 210),
  boom: () => { noise(0.4, 0.35, 220, 0.5); tone(1200, 0.3, 'square', 0.07, 0, 300); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, ac.currentTime + i * 0.11)); },
  page: () => noise(0.3, 0.1, 2600, 0.4),
  hose: () => noise(0.14, 0.07, 3200, 0.5),
  thud: () => { noise(0.3, 0.4, 160, 0.6); tone(90, 0.3, 'sine', 0.2, 0, 40); },
  pop: () => { tone(500, 0.1, 'triangle', 0.14, 0, 1200); noise(0.05, 0.12, 2400, 1); },
  buy: () => { tone(660, 0.06, 'triangle', 0.12); tone(880, 0.09, 'triangle', 0.12, ac.currentTime + 0.06); },
};

export function sfx(name, arg) {
  if (!ac || !enabled) return;
  const f = SFX[name];
  if (f) f(arg);
}

// A tiny step sequencer. Each tune is a bass line and a melody on a major or minor scale.
const TUNES = {
  run: { bpm: 138, root: 262, scale: [0, 2, 4, 7, 9, 12, 14, 16],
    lead: [0, 2, 4, 2, 5, 4, 2, -1, 0, 2, 4, 5, 6, 5, 4, -1, 3, 4, 5, 4, 2, 3, 4, -1, 2, 1, 0, 1, 2, -1, 0, -1],
    bass: [0, -1, 0, -1, 3, -1, 3, -1, 0, -1, 0, -1, 4, -1, 4, -1] },
  match: { bpm: 100, root: 294, scale: [0, 2, 4, 7, 9, 12, 14, 16],
    lead: [4, -1, 2, -1, 3, 2, 0, -1, 2, -1, 4, -1, 5, 4, 2, -1],
    bass: [0, -1, -1, -1, 3, -1, -1, -1, 2, -1, -1, -1, 4, -1, -1, -1] },
  battle: { bpm: 152, root: 220, scale: [0, 2, 3, 5, 7, 8, 10, 12],
    lead: [0, 0, 4, 0, 5, 4, 2, -1, 0, 0, 4, 0, 6, 5, 4, -1, 2, 2, 5, 2, 6, 5, 4, 2, 4, 3, 2, 1, 0, -1, 0, -1],
    bass: [0, 0, -1, 0, 0, -1, 0, -1, 3, 3, -1, 3, 4, 4, -1, 4] },
  boss: { bpm: 164, root: 196, scale: [0, 2, 3, 5, 7, 8, 11, 12],
    lead: [0, -1, 0, 4, 6, 4, 0, -1, 2, -1, 2, 5, 7, 5, 2, -1, 0, 4, 7, 4, 6, 5, 4, 2, 3, 2, 1, 2, 0, -1, 0, -1],
    bass: [0, 0, 0, -1, 0, 0, 4, -1, 2, 2, 2, -1, 3, 3, 4, -1] },
  defend: { bpm: 126, root: 233, scale: [0, 2, 4, 5, 7, 9, 11, 12],
    lead: [0, -1, 2, 4, -1, 4, 2, -1, 3, -1, 5, 4, -1, 2, 0, -1, 4, -1, 5, 7, -1, 7, 5, -1, 4, 2, 3, 1, 0, -1, -1, -1],
    bass: [0, -1, 4, -1, 0, -1, 4, -1, 3, -1, 5, -1, 4, -1, 2, -1] },
  home: { bpm: 84, root: 262, scale: [0, 2, 4, 7, 9, 12, 14, 16],
    lead: [2, -1, 4, -1, 5, -1, 4, 2, 3, -1, 2, -1, 0, -1, -1, -1, 2, -1, 4, -1, 6, -1, 5, 4, 3, -1, 4, -1, 5, -1, -1, -1],
    bass: [0, -1, -1, -1, 3, -1, -1, -1, 2, -1, -1, -1, 0, -1, -1, -1] },
};

export function music(mode) {
  if (mode === musicMode) return;
  musicMode = mode;
  step = 0;
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!mode || !ac) return;
  nextTime = ac.currentTime + 0.08;
  musicTimer = setInterval(tick, 40);
}

function tick() {
  if (!ac || !musicMode) return;
  const tune = TUNES[musicMode];
  const sixteenth = 60 / tune.bpm / 2;
  while (nextTime < ac.currentTime + 0.14) {
    const l = tune.lead[step % tune.lead.length];
    const b = tune.bass[step % tune.bass.length];
    const hz = (deg, oct) => tune.root * oct * Math.pow(2, tune.scale[deg] / 12);
    if (l >= 0) tone(hz(l, 1), sixteenth * 0.9, 'triangle', 0.5, nextTime, 0, musicGain);
    if (b >= 0) tone(hz(b, 0.5), sixteenth * 1.6, 'sine', 0.7, nextTime, 0, musicGain);
    if (step % 2 === 1) noiseTick(nextTime);
    nextTime += sixteenth;
    step++;
  }
}

function noiseTick(t) {
  const len = Math.floor(ac.sampleRate * 0.03);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = 0.25;
  const f = ac.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = 5000;
  src.connect(f); f.connect(g); g.connect(musicGain);
  src.start(t);
}

export function resumeMusicAfterUnlock() {
  if (musicMode && !musicTimer && ac) {
    const m = musicMode; musicMode = null; music(m);
  }
}
