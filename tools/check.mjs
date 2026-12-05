#!/usr/bin/env node
// Quick checks that need no browser. Run before every commit:  node tools/check.mjs
//   1. every JavaScript file parses
//   2. no path starts with "/" (the game is served from /Chowder-s-Bowl/, so paths must be relative)
//   3. the offline list in sw.js names every file the game needs
//   4. every sprite the code draws exists in the atlas
//   5. the match-three rules pass their tests

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const problems = [];
const js = [...walk('src'), 'sw.js', ...walk('tools').filter((f) => /\.(js|mjs)$/.test(f)), ...walk('tests')];

for (const f of js) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { problems.push(`${f} does not parse:\n${e.stderr}`); }
}

const absolute = /(?:src|href)=["']\/(?!\/)|from\s+["']\/|import\(["']\/|fetch\(["']\/|url\(["']?\/(?!\/)|["']\/(?:assets|src|icons)\//;
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', ...walk('src')]) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    if (absolute.test(line)) problems.push(`${f}:${i + 1} has a path starting with "/": ${line.trim()}`);
  });
}

const sw = readFileSync('sw.js', 'utf8');
for (const f of [...walk('src'), ...walk('assets/img'), ...walk('assets/fonts').filter((x) => x.endsWith('.woff2'))]) {
  if (!sw.includes(`'./${f.replaceAll('\\', '/')}'`)) problems.push(`sw.js does not list ${f}, so it would be missing offline`);
}

const atlas = JSON.parse(readFileSync('assets/img/atlas.json', 'utf8'));
const known = new Set([...Object.keys(atlas.frames), ...Object.keys(atlas.pictures)]);
for (const f of walk('src')) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/\b(?:draw|spriteW|frame)\(\s*(?:ctx\s*,\s*)?'([a-z0-9_]+)'/g)) {
    if (!known.has(m[1])) problems.push(`${f} draws '${m[1]}', which is not in assets/img/atlas.json`);
  }
  for (const m of src.matchAll(/\bpicture\('([a-z0-9_]+)'/g)) {
    if (!atlas.pictures[m[1]]) problems.push(`${f} uses picture '${m[1]}', which is not in assets/img/atlas.json`);
  }
}

try { execFileSync(process.execPath, ['--test', ...walk('tests')], { stdio: 'pipe' }); }
catch (e) { problems.push(`tests failed:\n${e.stdout}`); }

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`All checks passed (${js.length} script files, ${known.size} drawings).`);
