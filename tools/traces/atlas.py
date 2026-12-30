"""Puts what paint.py made into one picture for the game.

python tools/traces/atlas.py FOLDER   (the one paint.py wrote to)
Writes public/room/traces.webp, and the places in it to src/traces.json. Needs NumPy, Pillow and SciPy.
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
FROM = sys.argv[1]
WIDE, PAD = 2048, 4
PAPERS = ['pofi', 'factory', 'hand', 'moon', 'swatches', 'poppies', 'tape', 'dancer']
STONES = ['s_dog', 's_moon', 's_fish', 's_bird', 's_flower', 's_house', 's_snail', 's_eye']
RNG = np.random.default_rng(5)


def photo(name):
    return np.asarray(Image.open(os.path.join(FROM, f'{name}.png')).convert('RGB'), np.float32) / 255


def ramp(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(h, w, size):
    n = ndimage.gaussian_filter(RNG.standard_normal((h, w)), size, mode='wrap')
    return n / n.std()


def bleed(img, a):
    """What is see-through takes the nearest colour, so no white rim is left"""
    near = ndimage.distance_transform_edt(a < 0.97, return_distances=False, return_indices=True)
    return img[near[0], near[1]]


def worn(a, much):
    """Old paint on a rough wall: it has come off in spots"""
    h, w = a.shape
    n = noise(h, w, 9) * 0.55 + noise(h, w, 2) * 0.5 + noise(h, w, 45) * 0.45
    return a * (1 - ramp(1.3 - much, 2.1 - much, n) * 0.9)


def cut(img):
    """Takes the white paper away, but only the paper around the picture"""
    lo, hi = img.min(2), img.max(2)
    paper = (lo > 0.8) & (hi - lo < 0.1)
    marks, _ = ndimage.label(paper)
    rim = np.unique(np.concatenate([marks[0], marks[-1], marks[:, 0], marks[:, -1]]))
    around = np.isin(marks, rim[rim > 0])
    a = ndimage.gaussian_filter((~ndimage.binary_dilation(around, iterations=2)).astype(np.float32), 1.2)
    spots, n = ndimage.label(a > 0.4)
    size = ndimage.sum_labels(np.ones_like(a), spots, range(1, n + 1))
    a = a * np.isin(spots, 1 + np.flatnonzero(size > 400))
    ys, xs = np.nonzero(a > 0.4)
    m = max(ys.max() - ys.min(), xs.max() - xs.min()) // 2 + 4
    cy, cx = (ys.max() + ys.min()) // 2, (xs.max() + xs.min()) // 2
    img, a = (np.pad(v, [(m, m), (m, m)] + [(0, 0)] * (v.ndim - 2), mode='edge' if v.ndim == 3 else 'constant')[cy:cy + 2 * m, cx:cx + 2 * m] for v in (img, a))
    return bleed(img, a), a


def medallion(name, folds, heart=None):
    """One wedge of the painting, mirrored all the way round: as exact as a compass would draw it"""
    img, a = cut(photo(name))
    if heart:  # its middle was left white
        k, m = len(a) * 0.3, len(a) / 2
        inner = photo(heart)[362:662, 362:662]
        y, x = np.mgrid[0:len(a), 0:len(a)] - m
        at = [(v / k + 0.5) * 299 for v in (y, x)]
        rosette = np.dstack([ndimage.map_coordinates(inner[..., c], at, order=1, mode='nearest') for c in range(3)])
        img = np.where((np.hypot(x, y) < len(a) * 0.142)[..., None], rosette, img)
        a = np.maximum(a, np.hypot(x, y) < len(a) * 0.2)
    n, size = len(a), 1016
    y, x = (np.mgrid[0:size, 0:size] + 0.5) / size * 2 - 1
    r, t = np.hypot(x, y), np.arctan2(y, x)
    step = np.pi / folds
    t = np.abs((t + step) % (2 * step) - step) - np.pi / 2
    at = [(r * np.sin(t) + 1) / 2 * n - 0.5, (r * np.cos(t) + 1) / 2 * n - 0.5]
    img = np.dstack([ndimage.map_coordinates(img[..., k], at, order=1, mode='nearest') for k in range(3)])
    a = ndimage.map_coordinates(a, at, order=1, mode='constant') * (r < 1)
    return img, worn(a, 0.15)


def band(wide, high):
    img = photo('band')
    h, w = img.shape[:2]
    k = min(h, int(w / 1.5 * high * 2 / wide / 1.0))
    top = (h - k) // 2
    half = np.asarray(Image.fromarray((img[top:top + k, :int(w / 1.5)] * 255).astype(np.uint8)).resize((wide // 2, high), Image.LANCZOS), np.float32) / 255
    img = np.concatenate([half, half[:, ::-1]], 1)  # ends as it begins
    line = np.minimum(np.arange(high), np.arange(high)[::-1])[:, None, None]
    img = np.where(line < 16, np.array([0.72, 0.53, 0.2]), img)
    img = np.where((line > 15) & (line < 20), np.array([0.13, 0.1, 0.08]), img)
    return img, worn(np.ones(img.shape[:2], np.float32), 0.0)


def paper(img):
    h, w = img.shape[:2]
    line = np.minimum(np.minimum(*np.mgrid[0:h, 0:w]), np.minimum(*(np.mgrid[0:h, 0:w][:, ::-1, ::-1])))
    a = ramp(0, 5, line + noise(h, w, 6) * 1.2)
    return img * (0.97 + 0.03 * noise(h, w, 60)[..., None]).clip(0.88, 1.04), a


def hello(size):
    """A page of an exercise book with the first words anybody writes on a computer"""
    page = Image.new('RGB', (size, size), '#efe7d2')
    pen = ImageDraw.Draw(page)
    for k in range(0, size, 17):
        pen.line([(k, 0), (k, size)], fill='#cfd6d6')
        pen.line([(0, k), (size, k)], fill='#cfd6d6')
    for y, big, text, ink in ((44, 25, 'print("hello, world")', '#1f3f8c'), (112, 34, 'hello, world!', '#a3271c'), (182, 25, 'merhaba dünya', '#1f3f8c'), (244, 21, '>>> it answered :)', '#2b2b2b')):
        pen.text((24, y), text, font=ImageFont.truetype('segoepr.ttf', big), fill=ink)
    return paper(np.asarray(page, np.float32) / 255)


def small(name, size):
    img = Image.open(os.path.join(FROM, f'{name}.png')).convert('RGB').crop((70, 50, 974, 954)).resize((size, size), Image.LANCZOS)
    return np.asarray(img, np.float32) / 255


def shrink(pair, size):
    img, a = pair
    return tuple(np.asarray(Image.fromarray((v * 255).clip(0, 255).astype(np.uint8)).resize((size, size), Image.LANCZOS), np.float32) / 255 for v in (img, a))


pieces = [('shamsa1', medallion('shamsa1', 8, 'shamsa2')), ('shamsa2', medallion('shamsa2', 8)), ('band', band(1016, 332))]
for name in STONES:
    img, a = shrink(cut(photo(name)), 332)
    pieces.append((name, (img, worn(a, -0.1))))
pieces.append(('hello', hello(332)))
pieces += [(name, paper(small(name, 504))) for name in PAPERS]

x = y = tall = 0
places = {}
for name, (img, a) in pieces:
    h, w = a.shape
    if x + w + 2 * PAD > WIDE:
        x, y, tall = 0, y + tall, 0
    places[name] = (x + PAD, y + PAD, w, h)
    x, tall = x + w + 2 * PAD, max(tall, h + 2 * PAD)
high = y + tall
sheet = np.zeros((high, WIDE, 4), np.float32)
for name, (img, a) in pieces:
    x, y, w, h = places[name]
    cell = np.pad(np.dstack([img, a]), ((PAD, PAD), (PAD, PAD), (0, 0)), mode='edge')
    sheet[y - PAD:y + h + PAD, x - PAD:x + w + PAD] = cell
Image.fromarray((sheet * 255).clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(ROOT, 'public', 'room', 'traces.webp'), quality=84, method=6, exact=True)
# left, top, right and bottom, from 0 to 1, counted from the upper left corner
json.dump({n: [round(v, 5) for v in (x / WIDE, y / high, (x + w) / WIDE, (y + h) / high)] for n, (x, y, w, h) in places.items()},
          open(os.path.join(ROOT, 'src', 'traces.json'), 'w'), indent=1)
print(WIDE, high, os.path.getsize(os.path.join(ROOT, 'public', 'room', 'traces.webp')) // 1024, 'KB')
