// Loads the painted art and draws pieces of it.
// Every path is relative so the game works from the /Chowder-s-Bowl/ subpath.

const BASE = './assets/img/';
let manifest = null;
const images = {};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Could not load ' + src));
    im.src = src;
  });
}

export async function loadAssets() {
  manifest = await (await fetch(BASE + 'atlas.json')).json();
  const jobs = [];
  for (const [name, file] of Object.entries(manifest.atlases)) {
    jobs.push(loadImage(BASE + file).then((im) => { images[name] = im; }));
  }
  for (const [name, info] of Object.entries(manifest.pictures)) {
    jobs.push(loadImage(BASE + info[0]).then((im) => { images[name] = im; }));
  }
  await Promise.all(jobs);
  if (document.fonts && document.fonts.load) {
    try { await document.fonts.load('20px "Patrick Hand"'); } catch (e) { /* fallback font is fine */ }
  }
}

export function picture(name) { return images[name]; }

// Width that a sprite takes when drawn `h` units tall.
export function spriteW(name, h) {
  const f = manifest.frames[name];
  return (f[3] / f[4]) * h;
}

export function frame(name) { return manifest.frames[name]; }

// Draw a sprite `h` units tall. (x, y) is the anchor: bottom-centre by default.
// opts: flip, ax, ay (anchor as fractions), rot (radians), alpha, sx, sy (squash).
export function draw(ctx, name, x, y, h, opts) {
  const f = manifest.frames[name];
  if (!f) return;
  const o = opts || {};
  const w = (f[3] / f[4]) * h;
  const ax = o.ax === undefined ? 0.5 : o.ax;
  const ay = o.ay === undefined ? 1 : o.ay;
  const plain = !o.flip && !o.rot && o.sx === undefined && o.sy === undefined;
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  if (plain) {
    ctx.drawImage(images[f[0]], f[1], f[2], f[3], f[4], x - w * ax, y - h * ay, w, h);
  } else {
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.flip ? -1 : 1) * (o.sx === undefined ? 1 : o.sx), o.sy === undefined ? 1 : o.sy);
    ctx.drawImage(images[f[0]], f[1], f[2], f[3], f[4], -w * ax, -h * ay, w, h);
    ctx.restore();
  }
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
}
