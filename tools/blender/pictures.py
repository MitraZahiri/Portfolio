"""Turns what Blender wrote into tools/blender/out into the small pictures the game loads."""
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT, ROOM = os.path.join(HERE, 'out'), os.path.join(HERE, '..', '..', 'public', 'room')
RANGE = 3.0

light = np.load(os.path.join(OUT, 'light.npy'))
print('light', np.percentile(light, (5, 50, 95, 99.5)).round(3))
img = Image.fromarray((np.sqrt(np.clip(light / RANGE, 0, 1)) * 255 + 0.5).astype(np.uint8))
# each side is softened on its own, so light never leaks from one to the next
w, h = img.size
X, Y = [0, 0.5, 1], [0, 7 / 32, 14 / 32, 1]
for x0, x1 in zip(X, X[1:]):
    for y0, y1 in zip(Y, Y[1:]):
        box = (round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))
        img.paste(img.crop(box).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(1.1)), box)
img.save(os.path.join(ROOM, 'light.webp'), quality=90, method=6)
outside = os.path.join(OUT, 'outside.npy')
if os.path.exists(outside):
    img = Image.fromarray((np.sqrt(np.clip(np.load(outside) / RANGE, 0, 1)) * 255 + 0.5).astype(np.uint8))
    img.filter(ImageFilter.MedianFilter(3)).save(os.path.join(ROOM, 'outside.webp'), quality=86, method=6)
meadow = os.path.join(OUT, 'ground.npy')
if os.path.exists(meadow):
    d = np.load(meadow)
    lit = Image.fromarray((np.sqrt(np.clip(d[..., :3] / RANGE, 0, 1)) * 255 + 0.5).astype(np.uint8)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    lit.putalpha(Image.fromarray((d[..., 3] * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)))
    lit.save(os.path.join(ROOM, 'meadow.webp'), quality=88, method=6, exact=True)
Image.open(os.path.join(OUT, 'around.png')).convert('RGB').save(os.path.join(ROOM, 'around.webp'), quality=85)
for who in ('woman', 'man'):
    f = os.path.join(OUT, f'{who}.png')
    if os.path.exists(f):
        Image.open(f).save(os.path.join(ROOM, f'{who}.webp'), quality=84, method=6)
