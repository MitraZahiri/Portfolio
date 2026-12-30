"""Paints what Mitra left behind: illumination for the walls, sketches for the floor, small pictures for the stones.

python tools/traces/paint.py OUT_FOLDER [name ...]
Uses FLUX.2 klein in a ComfyUI on this computer, like tools/plants/paint.py. atlas.py puts the pictures together.
"""
import json
import os
import sys
import time
import urllib.parse

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'plants'))
from paint import ask, paint  # noqa: E402

GILD = 'Ottoman and Persian manuscript illumination (tezhip), burnished gold leaf, deep lapis blue, small coral red, turquoise and white hatayi flowers, fine curling rumi vines, thin dark outlines, hand painted gouache, very detailed, flat front view, no text, no letters'
PAPER = 'one flat sheet of cream sketchbook paper that fills the whole frame, scanned straight from above, no text, no letters, no border, no hands, no pencils'
STONE = 'naive hand painted acrylic picture with visible brush strokes, simple bold shapes, bright colours, centred with empty space around it, isolated on a plain pure white background, no shadow, no text, no frame'
WHAT = {
    'shamsa1': f'one round sunburst medallion, perfectly symmetrical, sixteen pointed lobes with fine gold rays, centred with empty space around it, isolated on a plain pure white background, {GILD}',
    'shamsa2': f'one round flower medallion, perfectly symmetrical, twelve lobes, turquoise and lapis with gold rosette in the middle, fine rays around it, centred with empty space around it, isolated on a plain pure white background, {GILD}',
    'band': f'macro view of a wide horizontal ornamental border, lapis blue ground filled with golden vines and flowers from edge to edge, {GILD}',
    'pofi': f'loose pencil and charcoal sketch of a small black dog with long hanging ears, white chest and a thin white line on the forehead, sitting and looking up, {PAPER}',
    'factory': f'loose ink and watercolour sketch of an old brick factory with a gabled hall, a round clock and three tall chimneys, paint bleeding at the edges, {PAPER}',
    'hand': f'pencil study of a robot hand with joints and small gears, some construction lines, smudges, {PAPER}',
    'moon': f'watercolour painting of a big pale moon over dark blue roofs, wet paint bleeding, {PAPER}',
    'swatches': f'rows of small watercolour test swatches in every colour of the rainbow, some mixed and bleeding into each other, drips, {PAPER}',
    'poppies': f'loose watercolour of red poppies and blue cornflowers with pencil lines still visible, {PAPER}',
    'tape': f'ink sketch with orange and teal watercolour of an old cassette tape with its tape pulled out in curls, blank label, {PAPER}',
    'dancer': f'five quick charcoal gesture sketches of a dancer without a face, moving lines, {PAPER}',
    's_dog': f'the face of a small black dog with long hanging ears and a white nose stripe, {STONE}',
    's_moon': f'a sleeping yellow crescent moon with three stars, {STONE}',
    's_fish': f'an orange fish with blue fins, {STONE}',
    's_bird': f'a round blue bird with a red breast, {STONE}',
    's_flower': f'a red tulip with two green leaves, in the style of Iznik tiles, {STONE}',
    's_house': f'a small crooked house with a rainbow above it, {STONE}',
    's_snail': f'a snail whose shell is a rainbow spiral, {STONE}',
    's_eye': f'a sun with a calm face and wavy orange rays, {STONE}',
}

if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:] or [*WHAT]
    os.makedirs(out, exist_ok=True)
    seed = int(os.environ.get('SEED', 11))
    jobs = {n: paint(f'meetravani_{n}', WHAT[n], *((1536, 512) if n == 'band' else (1024, 1024)), seed) for n in names}
    for name, job in jobs.items():
        while not (done := json.loads(ask(f'/history/{job}'))):
            time.sleep(1)
        for image in done[job]['outputs'].get('13', {}).get('images', []):
            with open(os.path.join(out, f'{name}.png'), 'wb') as f:
                f.write(ask('/view?' + urllib.parse.urlencode(image)))
        print(name, done[job]['status']['status_str'], flush=True)
