#!/usr/bin/env python3
"""Cuts the Higgsfield art sheets in art-src/ into game sprites.

Reads every sheet listed in SHEETS, removes the paper background where the
sheet has one, finds each separate drawing, and packs the results into a few
atlas images under assets/img/ plus assets/img/atlas.json.

Run from the repository root:  python3 tools/slice_art.py [art-src-dir]
Needs Pillow, numpy and scipy.
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1] if len(sys.argv) > 1 else "art-src"
OUT = "assets/img"

# name, file, layout rows (names left-to-right, top-to-bottom), options
#   scale: resize factor applied to every drawing in the sheet
#   row_align: keep each row's shared vertical extent (for animation frames)
#   grow: pixels used to join touching fragments into one drawing
#   hole: enclosed patches of bare paper bigger than this many pixels are cut out too
SHEETS = [
    dict(file="chowder_run", atlas="chowder", hole=350, scale=0.42, row_align=True, grow=3,
         names=[["run0", "run1", "run2", "run3"]]),
    dict(file="chowder_act2", atlas="chowder", hole=350, scale=0.42, grow=3,
         names=[["jump", "fall", "slide", "sleep"], ["bark", "stumble", "beg", "sniff"]]),
    dict(file="chowder_back", atlas="chowder", hole=350, scale=0.50, grow=3,
         names=[["b_idle", "b_run", "b_lean"], ["b_punch", "b_jump", "b_hit"]]),
    dict(file="chowder_ref", atlas="chowder", hole=350, scale=0.40, grow=3, names=[["stand"]]),
    dict(file="thief", atlas="cast", scale=0.38, grow=3, names=[["thief_run", "thief_front", "thief_climb"]]),
    dict(file="squirrels", atlas="cast", scale=0.62, grow=3,
         names=[["sq_run", "sq_acorn", "sq_arms"], ["sq_throw", "sq_hit", "sq_flat"]]),
    dict(file="treats", atlas="world", scale=0.36, grow=3,
         names=[["t_bone", "t_bacon", "t_cheese", "t_paw"], ["t_fish", "t_donut", "t_ball", "t_rang"]]),
    dict(file="props", atlas="world", scale=0.55, grow=3,
         names=[["trashcan", "hydrant", "crate", "gnome", "hurdle"],
                ["mailbox", "hedge", "bowl", "sack", "puddle"]]),
    dict(file="props2", atlas="world", scale=0.55, grow=3,
         names=[["plank", "awning", "branch", "acorn", "cushion"],
                ["blaster", "chicken", "zoomtag", "sprinkler", "skateboard"]]),
    dict(file="scenery1", atlas="scenery", scale=0.72, grow=3,
         names=[["house_yellow", "house_blue", "tree_round", "tree_tall"],
                ["fence", "lamp", "bush_pink", "laundry"]]),
    dict(file="scenery2", atlas="scenery", scale=0.72, grow=3,
         names=[["oak", "bench", "fountain", "kiosk"], ["wall", "lamp_basket", "tulips", "bandstand"]]),
    dict(file="title", atlas="scenery", scale=0.5, grow=3, names=[["title"]]),
    dict(file="props3", atlas="world", scale=0.55, grow=3,
         names=[["barrel", "cart", "bunting", "stone"], ["goose", "hose", "stump", "stall_awning"]]),
    dict(file="scenery3", atlas="scenery", scale=0.72, grow=3,
         names=[["stall_red", "stall_flowers", "townhouse", "clocktower"], ["willow", "reeds", "boat", "bridge"]]),
    dict(file="boss", atlas="cast", scale=0.8, grow=3,
         names=[["boss_arms", "boss_burst", "sq_tower", "sq_boss", "coat_empty"]]),
]

# Whole pictures: name, file, output width, patches.
# A patch (cx, cy, radius, shift) paints over a spot with sky copied from `shift`
# pixels to the side. The street painting has a sun, and because the far
# background repeats, two suns could be on screen at once.
PICTURES = [
    ("bg_street", "bg1", 1344, [(955, 84, 92, -190)]),
    ("bg_park", "bg2", 1344, None),
    ("arena", "arena", 1344, None),
    ("bg_market", "bg3", 1344, None),
    ("bg_river", "bg4", 1344, None),
    ("arena_oak", "arena_oak", 1344, None),
    ("garden", "garden", 1344, None),
]


def load(name):
    for ext in (".png", ".webp"):
        p = os.path.join(SRC, name + ext)
        if os.path.exists(p):
            return Image.open(p)
    raise FileNotFoundError(name)


def key_paper(im, hole=9000):
    """Turn a drawing on white paper into RGBA by removing the paper that
    connects to the image border, with a soft edge."""
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    lo = rgb.min(axis=2)
    sat = rgb.max(axis=2) - lo
    paper = (lo > 228) & (sat < 22)
    lab, n = ndimage.label(paper)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    # Any big paper area counts as background too (gaps enclosed by loose limbs).
    sizes = ndimage.sum(paper, lab, index=np.arange(n + 1))
    bg_ids = set(border.tolist()) | {i for i in range(1, n + 1) if sizes[i] > hole}
    bg_ids.discard(0)
    bg = np.isin(lab, list(bg_ids))
    alpha = np.where(bg, 0.0, 1.0)
    # Soft edge: pixels beside the background fade by how pale they are.
    near = ndimage.binary_dilation(bg, iterations=2) & ~bg
    pale = np.clip((250.0 - lo) / 70.0, 0.0, 1.0)
    alpha = np.where(near, pale, alpha)
    a = alpha[..., None]
    # Remove the white the paper mixed into the soft edge.
    safe = np.maximum(a, 0.05)
    col = np.clip((rgb - (1.0 - a) * 255.0) / safe, 0, 255)
    out = np.dstack([col, alpha * 255.0]).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def find_boxes(alpha, grow, want, min_area=40):
    """Find the `want` biggest drawings; loose bits (water drops, dizzy swirls)
    join the nearest drawing. Returns boxes plus a label image for masking."""
    mask = alpha > 24
    fat = ndimage.binary_dilation(mask, iterations=grow) if grow else mask
    lab, n = ndimage.label(fat)
    lab = np.where(mask, lab, 0)
    parts = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        part = lab[sl] == i
        area = int(part.sum())
        if area < min_area:
            continue
        ys, xs = np.where(part)
        y0, x0 = sl[0].start, sl[1].start
        parts.append([area, x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1, i])
    parts.sort(key=lambda p: -p[0])
    big, small = parts[:want], parts[want:]
    owner = np.zeros(n + 1, dtype=np.int32)
    for b in big:
        owner[b[5]] = b[5]
    for sm in small:
        cx, cy = (sm[1] + sm[3]) / 2, (sm[2] + sm[4]) / 2
        best, best_d = None, 1e9
        for b in big:
            dx = max(b[1] - cx, 0, cx - b[3])
            dy = max(b[2] - cy, 0, cy - b[4])
            d = (dx * dx + dy * dy) ** 0.5
            if d < best_d:
                best, best_d = b, d
        if best is not None and best_d < 0.35 * max(best[3] - best[1], best[4] - best[2]):
            owner[sm[5]] = best[5]
            best[1], best[2] = min(best[1], sm[1]), min(best[2], sm[2])
            best[3], best[4] = max(best[3], sm[3]), max(best[4], sm[4])
    lab = owner[lab]
    return [(b[1], b[2], b[3], b[4], lab, b[5]) for b in big]


def order_rows(boxes, rows):
    """Sort boxes into the expected grid by vertical centre, then by x."""
    boxes = sorted(boxes, key=lambda b: (b[1] + b[3]) / 2)
    out, k = [], 0
    for row in rows:
        chunk = sorted(boxes[k:k + len(row)], key=lambda b: b[0])
        out.append(chunk)
        k += len(row)
    return out


def cut_sheet(sheet):
    im = load(sheet["file"])
    if im.mode != "RGBA" or np.asarray(im)[..., 3].min() > 250:
        im = key_paper(im, sheet.get("hole", 9000))
    arr = np.asarray(im)
    want = sum(len(r) for r in sheet["names"])
    boxes = find_boxes(arr[..., 3], sheet.get("grow", 0), want)
    if len(boxes) != want:
        raise SystemExit(f"{sheet['file']}: found {len(boxes)} drawings, wanted {want}")
    sprites = {}
    for names, row in zip(sheet["names"], order_rows(boxes, sheet["names"])):
        top = min(b[1] for b in row)
        bot = max(b[3] for b in row)
        for name, (x0, y0, x1, y1, lab, i) in zip(names, row):
            if sheet.get("row_align"):
                y0, y1 = top, bot
            pad = 3
            x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
            x1, y1 = min(arr.shape[1], x1 + pad), min(arr.shape[0], y1 + pad)
            piece = arr[y0:y1, x0:x1].copy()
            # drop neighbours that poke into this box
            piece[..., 3] = np.where(lab[y0:y1, x0:x1] == i, piece[..., 3], 0)
            img = Image.fromarray(piece, "RGBA")
            s = sheet["scale"]
            img = img.resize((max(1, round(img.width * s)), max(1, round(img.height * s))), Image.LANCZOS)
            sprites[name] = img
    return sprites


def pack(sprites, max_w=2048):
    """Simple shelf packer. Returns (atlas image, {name: [x, y, w, h]})."""
    items = sorted(sprites.items(), key=lambda kv: -kv[1].height)
    x = y = shelf = 0
    pos, gap = {}, 2
    for name, img in items:
        if x + img.width > max_w:
            x, y, shelf = 0, y + shelf + gap, 0
        pos[name] = (x, y)
        x += img.width + gap
        shelf = max(shelf, img.height)
    w = max(p[0] + sprites[n].width for n, p in pos.items())
    h = y + shelf
    atlas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    frames = {}
    for name, (px, py) in pos.items():
        atlas.paste(sprites[name], (px, py))
        frames[name] = [px, py, sprites[name].width, sprites[name].height]
    return atlas, frames


def main():
    os.makedirs(OUT, exist_ok=True)
    groups = {}
    for sheet in SHEETS:
        groups.setdefault(sheet["atlas"], {}).update(cut_sheet(sheet))
    manifest = {"atlases": {}, "frames": {}, "pictures": {}}
    for atlas_name, sprites in groups.items():
        atlas, frames = pack(sprites)
        path = f"{OUT}/{atlas_name}.webp"
        atlas.save(path, "WEBP", quality=88, method=6, alpha_quality=92)
        manifest["atlases"][atlas_name] = f"{atlas_name}.webp"
        for name, f in frames.items():
            manifest["frames"][name] = [atlas_name] + f
        print(atlas_name, atlas.size, os.path.getsize(path) // 1024, "KB", len(frames), "sprites")
    for name, file, width, patches in PICTURES:
        im = load(file).convert("RGB")
        for cx, cy, rad, shift in patches or []:
            a = np.asarray(im).astype(np.float32)
            yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
            d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
            m = np.clip((rad - d) / (rad * 0.35), 0, 1)[..., None]
            src = np.roll(a, -shift, axis=1)
            im = Image.fromarray((a * (1 - m) + src * m).astype(np.uint8), "RGB")
        if im.width != width:
            im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        path = f"{OUT}/{name}.webp"
        im.save(path, "WEBP", quality=82, method=6)
        manifest["pictures"][name] = [f"{name}.webp", im.width, im.height]
        print(name, im.size, os.path.getsize(path) // 1024, "KB")
    # Ground strip: grass edge plus earth, softened so it sits under a black dog.
    g = load("ground").convert("RGB")
    ga = np.asarray(g).astype(np.float32)
    rows = np.where(ga.min(axis=2).mean(axis=1) < 235)[0]
    top = max(0, rows.min() - 2)
    strip = ga[top:top + 300]
    strip = strip * 0.72 + 255 * 0.28  # wash it paler
    gi = Image.fromarray(strip.astype(np.uint8), "RGB").resize((1344, 300), Image.LANCZOS)
    gi = key_paper(gi)
    path = f"{OUT}/ground.webp"
    gi.save(path, "WEBP", quality=84, method=6)
    manifest["pictures"]["ground"] = ["ground.webp", gi.width, gi.height]
    print("ground", gi.size, os.path.getsize(path) // 1024, "KB")
    with open(f"{OUT}/atlas.json", "w") as f:
        json.dump(manifest, f, separators=(",", ":"))


if __name__ == "__main__":
    main()
