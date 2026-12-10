// Progress is kept on the device only (local storage). No accounts.

const KEY = 'chowders-bowl-save-v1';

const fresh = () => ({ stage: 'run1', treats: 0, balls: 0, sound: true, calm: false, lefty: false, best: {}, finished: 0 });

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    return Object.assign(fresh(), JSON.parse(raw));
  } catch (e) {
    return fresh();
  }
}

export function writeSave(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: play on without saving */ }
}

export function resetSave(keep) {
  const s = fresh();
  if (keep) { s.sound = keep.sound; s.calm = keep.calm; s.lefty = keep.lefty; s.finished = keep.finished; s.best = keep.best; }
  writeSave(s);
  return s;
}
