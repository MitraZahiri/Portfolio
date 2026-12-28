"""Cuts the painted plants out of their white paper, and makes the tiles, the sky and the far trees.

python tools/plants/atlas.py FOLDER   (the one paint.py wrote to)
Needs NumPy, Pillow and SciPy. Writes to public/room, and the places in the picture to src/plants.json.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'blender'))
import textures  # noqa: E402

ROOT = os.path.join(HERE, '..', '..')
OUT = os.path.join(ROOT, 'public', 'room')
FROM = sys.argv[1]
CELL, ACROSS, DOWN, PAD = 512, 4, 5, 10
# name: how much of the picture is below the ground (blades that hang lower than the roots)
STANDS = {'tuft1': 0.2, 'tuft2': 0.24, 'tuft3': 0.05, 'weeds': 0.25, 'daisies': 0.2, 'fern': 0.12,
          'red': 0, 'flame': 0, 'yellow': 0, 'lime': 0, 'blue': 0, 'indigo': 0, 'violet': 0}
LIES = ['spray1', 'spray2', 'spray3', 'ivy1', 'ivy2']
PALE = {'weeds'}  # white petals: only the paper around them goes


def photo(name):
    return np.asarray(Image.open(os.path.join(FROM, f'{name}.png')).convert('RGB'), np.float32) / 255


def ramp(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cut(name):
    img = photo(name)
    lo, hi = img.min(2), img.max(2)
    paper = ramp(0.80, 0.94, lo) * ramp(0.16, 0.07, hi - lo)
    paper = np.maximum(paper, ramp(0.52, 0.66, lo) * ramp(0.07, 0.03, hi - lo))  # the faint shadow on it
    if name in PALE:
        marks, _ = ndimage.label(paper > 0.5)
        rim = np.unique(np.concatenate([marks[0], marks[-1], marks[:, 0], marks[:, -1]]))
        around = ndimage.binary_dilation(np.isin(marks, rim[rim > 0]), iterations=2)
        # and what shows between the blades, which is flatter and whiter than any petal
        inner, n = ndimage.label(paper > 0.5)
        light = ndimage.mean(lo, inner, range(1, n + 1))
        paper = paper * np.maximum(around, ndimage.binary_dilation(np.isin(inner, 1 + np.flatnonzero(np.asarray(light) > 0.9)), iterations=1))
    a = 1 - paper
    marks, n = ndimage.label(a > 0.35)  # crumbs
    if n:
        size = ndimage.sum_labels(np.ones_like(a), marks, range(1, n + 1))
        a = a * np.isin(marks, 1 + np.flatnonzero(size > 60))
    colour = np.clip((img - (1 - a[..., None])) / np.maximum(a[..., None], 0.08), 0, 1)
    ys, xs = np.nonzero(a > 0.35)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    # what is see-through takes the colour of the nearest leaf, so no white rim is left at a distance
    solid = a > 0.9
    # (its own rim is pale as well: a leaf is only asked where it is dark enough to be one)
    near = ndimage.distance_transform_edt(~((a > 0.97) & (lo < 0.5)), return_distances=False, return_indices=True)
    colour = np.where((a > 0.985)[..., None] & ((lo < 0.62) | (ndimage.minimum_filter(a, 5) > 0.97))[..., None], colour, colour[near[0], near[1]])
    room = CELL - 2 * PAD
    k = room / max(y1 - y0, x1 - x0)
    size = (max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k)))
    c = Image.fromarray((colour[y0:y1, x0:x1] * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    m = Image.fromarray((a[y0:y1, x0:x1] * 255).astype(np.uint8)).resize(size, Image.LANCZOS)
    cell = Image.new('RGBA', (CELL, CELL), (*(int(v * 255) for v in colour[solid].mean(0)), 0))
    left, top = (CELL - size[0]) // 2, CELL - size[1] - (0 if name in STANDS else PAD)
    cell.paste(c, (left, top))
    alpha = Image.new('L', (CELL, CELL))
    alpha.paste(m, (left, top))
    cell.putalpha(alpha)
    return cell


def seamless(img, wide=170):
    """Laid over itself, half a picture further, wherever the edge is near; and evenly lit"""
    even = ndimage.gaussian_filter(img.mean(2), 110, mode='reflect')
    img = np.clip(img * (even.mean() / even)[..., None], 0, 1)
    n = len(img)
    at = np.minimum(np.arange(n), np.arange(n)[::-1])
    for axis in (0, 1):
        k = ramp(0, wide, at.astype(np.float32) - 8)
        rough = ndimage.gaussian_filter(np.random.default_rng(axis).standard_normal((n, n)), 9, mode='wrap')
        k = np.clip((k[:, None] if axis == 0 else k[None]) + rough / rough.std() * 0.13 * (ramp(0, 60, at)[:, None] if axis == 0 else ramp(0, 60, at)[None]), 0, 1)[..., None]
        img = img * k + np.roll(img, n // 2, axis) * (1 - k)
    return img


def tile(source, name, strength, rough, gain=1.0):
    img = seamless(photo(source))
    grey = img.mean(2)
    height = np.clip(0.5 + (grey - ndimage.gaussian_filter(grey, 24, mode='wrap')) * 1.6, 0, 1)
    textures.save(name, np.clip(img * gain, 0, 1), ndimage.gaussian_filter(height, 1, mode='wrap'), strength, 0, rough, 0)


def panorama(names):
    """The sky all around: two photographs, melted into each other"""
    w, h, melt = 2048, 768, 300
    parts = [photo(n)[:h, :w] for n in names]
    k = ramp(0, melt, np.arange(melt))[None, :, None]
    row = [parts[0][:, melt // 2:-melt // 2]]
    out = []
    for i, p in enumerate(parts):
        q = parts[(i + 1) % len(parts)]
        out += [p[:, melt:w - melt], p[:, w - melt:] * (1 - k) + q[:, :melt] * k]
    del row
    img = Image.fromarray((np.concatenate(out, 1) * 255).astype(np.uint8))
    img.resize((4096, 900), Image.LANCZOS).save(os.path.join(OUT, 'sky.webp'), quality=82, method=6)


def horizon(names):
    """Far trees, standing on the lower edge, without the sky behind them"""
    strips = []
    for n in names:
        img = photo(n)
        lo, hi = img.min(2), img.max(2)
        a = 1 - ramp(0.70, 0.88, lo)
        # from the ground up: whatever lies below the first leaf from the top is tree
        rows = np.flatnonzero((a > 0.6).mean(1) > 0.97)
        base = rows.min() if len(rows) else len(img) - 1
        near = ndimage.distance_transform_edt(a < 0.9, return_distances=False, return_indices=True)
        c = np.where((a > 0.9)[..., None], img, img[near[0], near[1]])
        cut_at = min(base + 12, len(img))
        top = max(0, cut_at - 540)
        print(n, 'ground at', base, 'of', len(img))
        strips.append(np.dstack([c, a])[top:cut_at])
    tall = max(len(s) for s in strips)
    strips = [np.pad(s, ((tall - len(s), 0), (0, 0), (0, 0))) for s in strips]
    melt = 120
    k = ramp(0, melt, np.arange(melt))[None, :, None]
    out = []
    for i, p in enumerate(strips):
        q = strips[(i + 1) % len(strips)]
        out += [p[:, melt:-melt], p[:, -melt:] * (1 - k) + q[:, :melt] * k]
    img = Image.fromarray((np.clip(np.concatenate(out, 1), 0, 1) * 255).astype(np.uint8), 'RGBA')
    img.resize((4096, 256), Image.LANCZOS).save(os.path.join(OUT, 'trees.webp'), quality=84, method=6, exact=True)


names = [*STANDS, *LIES]
sheet = Image.new('RGBA', (CELL * ACROSS, CELL * DOWN))
for i, name in enumerate(names):
    sheet.paste(cut(name), (i % ACROSS * CELL, i // ACROSS * CELL))
sheet.save(os.path.join(OUT, 'plants.webp'), quality=86, method=6, exact=True)
json.dump({'across': ACROSS, 'down': DOWN, 'cells': {n: i for i, n in enumerate(names)}, 'sunk': STANDS}, open(os.path.join(ROOT, 'src', 'plants.json'), 'w'), indent=1)
if 'only-plants' not in sys.argv:
    tile('lawn1', 'ground', 3, 0.95)
    tile('lawn2', 'earth', 3.5, 0.95)
    tile('soil', 'soil', 4, 0.96)
    tile('bark', 'bark', 5, 0.94)
    tile('hedge', 'hedge', 3, 0.9)
    tile('roof', 'roof', 3.5, 0.72)
    tile('stone', 'stone', 3, 0.9, 0.8)
    panorama(['sky1', 'sky2'])
    horizon(['trees1', 'trees2'])
