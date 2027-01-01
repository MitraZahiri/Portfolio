"""Smaller pictures for phones.

    python tools/phone.py

A phone has little memory for pictures, and the browser closes the page when it is full.
Writes public/room/small/ from public/room/. Run it again whenever one of those pictures is new.
The pictures in AS_THEY_ARE are used by phones as they are.
"""
from pathlib import Path

from PIL import Image

ROOM = Path(__file__).resolve().parent.parent / 'public' / 'room'
OUT = ROOM / 'small'
AS_THEY_ARE = {'around', 'light', 'meadow'}  # small already, or numbers and not pictures
OUT.mkdir(exist_ok=True)

before = after = 0
for file in sorted(ROOM.glob('*.webp')):
    if file.stem in AS_THEY_ARE:
        continue
    picture = Image.open(file)
    picture = picture.convert('RGBA' if picture.mode == 'RGBA' else 'RGB')
    w, h = picture.size
    small = picture.resize((w // 2, h // 2), Image.Resampling.LANCZOS)
    # Light that is stored in a picture shows every block of the packing
    small.save(OUT / file.name, quality=92 if file.stem == 'outside' else 80, method=6)
    before += file.stat().st_size
    after += (OUT / file.name).stat().st_size
print(f'{before / 1e6:.1f} MB -> {after / 1e6:.1f} MB')
