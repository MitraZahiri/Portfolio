"""Builds the powder paint factory: the grey room.

blender -b --factory-startup -t 8 -P tools/blender/factory.py -- [preview] [bake] [export]
Writes tools/blender/factory.blend, which can be opened and changed by hand.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import ROOT, Part, at, bar_between, shuffle, srgb, tube_between  # noqa: E402

W, D, H = 20, 18, 7
PI = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)

room = Part('static')
traces = Part('traces')  # pictures on the walls and the floor, from tools/traces
shell = Part('shell')  # floor, walls and ceiling: these get a real light picture
R = shuffle(4)

# ---------------------------------------------------------------- the shell
shell.box('concrete', (0, -0.1, 0), (W, 0.2, D), bevel=0)
shell.box('concrete', (0, H + 0.1, 0), (W, 0.2, D), bevel=0)
for x, z, sx, sz in ((0, -D / 2 - 0.1, W, 0.2), (0, D / 2 + 0.1, W, 0.2), (-W / 2 - 0.1, 0, 0.2, D), (W / 2 + 0.1, 0, 0.2, D)):
    shell.box('brick', (x, 4.3, z), (sx, 5.4, sz), bevel=0)
    shell.box('paintwall.teal', (x, 0.8, z), (sx, 1.6, sz), bevel=0)
    inx, inz = (0.1 if sx < 1 else 0), (0.1 if sz < 1 else 0)
    # the visitor comes in through the wall in front, so nothing may cross the gate there
    for px, wide in ((-5.9, 8.2), (5.9, 8.2)) if z > 9 else ((x, sx + inx),):
        room.box('concrete', (px, 1.63, z), (wide, 0.09, sz + inz), bevel=0.015, segments=1)
        room.box('concrete', (px, 0.08, z), (wide, 0.16, sz + inz), bevel=0.02, segments=1)


def column(x, z, along):
    """A riveted steel I-beam standing against the wall"""
    a, b = ((0.34, 0.03), (0.03, 0.26)) if along == 'x' else ((0.03, 0.34), (0.26, 0.03))
    n = (0, 0.13) if along == 'x' else (0.13, 0)
    for s in (-1, 1):
        room.box('paint.green', (x + n[0] * s, H / 2, z + n[1] * s), (a[0], H, a[1]), bevel=0.006, segments=1)
    room.box('paint.green', (x, H / 2, z), (b[0], H, b[1]), bevel=0.004, segments=1)
    room.box('iron', (x, 0.03, z), (0.46, 0.06, 0.46), bevel=0.01)
    face = -1 if (z > 0 if along == 'x' else x > 0) else 1
    for y in (0.35, 0.55, 5.7, 5.9, 6.1):
        for s in (-0.11, 0.11):
            p = (x + s, y, z + face * 0.15) if along == 'x' else (x + face * 0.15, y, z + s)
            room.rod('iron', p, 0.022, 0.025, (PI / 2, 0, 0) if along == 'x' else (0, 0, PI / 2), 8)


for x in (-6, -2, 2, 6):
    column(x, -D / 2 + 0.16, 'x')
    column(x, D / 2 - 0.16, 'x')
for z in (-6, 0.4, 6.6):
    column(-W / 2 + 0.16, z, 'z')
    column(W / 2 - 0.16, z, 'z')

for x in (-6, -2, 2, 6):  # roof trusses
    room.box('paint.green', (x, 6.78, 0), (0.22, 0.16, D), bevel=0.008, segments=1)
    room.box('paint.green', (x, 6.05, 0), (0.16, 0.1, D), bevel=0.008, segments=1)
    z = -D / 2
    up = False
    while z < D / 2 - 0.1:
        bar_between(room, 'paint.green', (x, 6.1 if up else 6.7, z), (x, 6.7 if up else 6.1, z + 0.9), 0.07, 0.05)
        z += 0.9
        up = not up

# the gate, shut behind whoever came in (outside.py builds the side that opens)
gate = Part('gate')
for s in (-1, 1):
    gate.box('paint.green', (s * 0.9, 2.05, 8.93), (1.78, 4.1, 0.06), bevel=0.01)
    for y in (0.14, 1.4, 2.7, 3.96):
        gate.box('paint.green', (s * 0.9, y, 8.885), (1.74, 0.14, 0.05), bevel=0.01, segments=1)
    for x in (0.1, 1.7):
        gate.box('paint.green', (s * x, 2.05, 8.885), (0.13, 4.0, 0.05), bevel=0.01, segments=1)
    for y in (0.77, 2.05, 3.33):
        bar_between(gate, 'paint.green', (s * 0.16, y - 0.52, 8.885), (s * 1.64, y + 0.52, 8.885), 0.08, 0.03)
    gate.box('steel.steel', (s * 0.24, 1.25, 8.84), (0.04, 0.34, 0.04), bevel=0.008)
gate.box('iron', (0, 4.2, 8.87), (3.66, 0.14, 0.12), bevel=0.01)

# a drain with an iron grating, running across the floor
room.box('iron', (0, 0.004, 2.1), (W - 1, 0.02, 0.34), bevel=0.004, segments=1)
for i in range(94):
    room.box('iron', (-9.35 + i * 0.2, 0.018, 2.1), (0.05, 0.02, 0.28), bevel=0)

# ---------------------------------------------------------------- the mixer
mx, mz = 0, -1.5
room.box('concrete', (mx, 0.09, mz), (3.3, 0.18, 3.3), bevel=0.05, segments=3)
for sx in (-1, 1):
    for sz in (-1, 1):
        x, z = mx + sx * 1.12, mz + sz * 1.02
        room.box('paint.dark', (x, 0.92, z), (0.17, 1.5, 0.17), bevel=0.015)
        room.box('iron', (x, 0.2, z), (0.36, 0.05, 0.36), bevel=0.01)
        room.bolts('steel.steel', (x, 0.235, z), 0.19, 4, 0.024, start=PI / 4)
for sz in (-1, 1):
    bar_between(room, 'paint.dark', (mx - 1.1, 0.32, mz + sz * 1.0), (mx + 1.1, 1.15, mz + sz * 1.0), 0.09, 0.03) if sz < 0 else None
room.lathe('paint.red', (mx, 0, mz), [(0.2, 0.62), (0.24, 0.62), (0.3, 0.72), (1.16, 1.3), (1.24, 1.42), (1.25, 1.55), (1.25, 2.86), (1.24, 2.93),
                                      (1.16, 3.1), (0.98, 3.27), (0.7, 3.4), (0.4, 3.46), (0, 3.47)], sides=72)
for y, r in ((1.46, 1.27), (2.12, 1.26), (2.9, 1.28)):
    room.ring('paint.red', (mx, y, mz), r, 0.05, sides=72, tube=8, flat=0.7)
room.bolts('steel.brass', (mx, 1.5, mz), 1.315, 40, 0.024)
room.bolts('steel.brass', (mx, 2.95, mz), 1.31, 40, 0.024)
room.rod('steel.steel', (mx, 0.56, mz), 0.26, 0.1, sides=32)
room.rod('iron', (mx, 0.44, mz), 0.2, 0.16, sides=28)
# motor and gearbox on top
room.box('paint.green', (mx, 3.62, mz), (0.62, 0.34, 0.62), bevel=0.05, segments=3)
room.bolts('steel.steel', (mx, 3.47, mz), 0.47, 10, 0.03)
room.rod('paint.green', (mx, 4.08, mz), 0.25, 0.6, sides=36, edge=0.05)
for i in range(18):
    a = 2 * PI * i / 18
    room.box('paint.green', (mx + math.cos(a) * 0.265, 4.08, mz + math.sin(a) * 0.265), (0.05, 0.46, 0.012), (0, -a, 0), 0.003, 1)
room.rod('paint.green', (mx, 4.41, mz), 0.21, 0.08, sides=32, edge=0.03)
# a round hatch on its hinge
hx, hz = mx - 0.62, mz + 0.5
room.rod('paint.cream', (hx, 3.36, hz), 0.27, 0.09, (0.33, 0, 0.36), 30, 0.02)
room.ring('steel.steel', (hx, 3.42, hz), 0.12, 0.016, (0.33, 0, 0.36), 24, 8)
# the extraction duct rising to the roof
room.pipe('steel.steel', [(mx + 0.62, 3.2, mz - 0.45), (mx + 0.62, 5.3, mz - 0.45), (mx + 0.62, 5.3, -8.15)], 0.24, 0.45, 26, collars=0.55)
# dials
for dx, dy, r in ((-1.0, 1.78, 0.13), (1.0, 1.78, 0.13), (0.0, 3.02, 0.1)):
    a = math.atan2(dx, 1.0)
    px, pz = mx + math.sin(a) * 1.27, mz + math.cos(a) * 1.27
    room.rod('steel.brass', (px, dy, pz), r, 0.09, (PI / 2, 0, 0) if dx == 0 else (PI / 2, a, 0), 28)
    f = (px + math.sin(a) * 0.05, dy, pz + math.cos(a) * 0.05)
    room.rod('paint.white', f, r * 0.84, 0.012, (PI / 2, a, 0), 28)
    room.box('paint.dark', (f[0] + math.sin(a) * 0.012, dy + 0.02, f[2] + math.cos(a) * 0.012), (0.01, r * 1.1, 0.006), (0, a, 0.7), 0)
# the gear bracket and three feed tubes; the glass and the powder in them belong to the game
room.box('paint.dark', (mx, 2.38, mz + 1.24), (2.2, 0.16, 0.05), bevel=0.01)
for i in range(7):  # one for every colour of the rainbow, in an arc (the same numbers as TUBES in src/layout.js)
    a = (i - 3) * 0.21
    x, z = mx + math.sin(a) * 1.62, mz + math.cos(a) * 1.62
    room.box('iron', (mx + math.sin(a) * 1.4, 0.56, mz + math.cos(a) * 1.4), (0.08, 0.08, 0.5), (0, a, 0), 0.01)
    for y in (0.64, 1.56):
        room.rod('steel.brass', (x, y, z), 0.155, 0.06, sides=26)
        room.bolts('steel.steel', (x, y + 0.034, z), 0.137, 6, 0.011)
    room.pipe('steel.brass', [(x, 1.58, z), (x, 1.7, z), (mx + math.sin(a) * 1.2, 1.7, mz + math.cos(a) * 1.2)], 0.035, 0.08, 10)
    for q in (0.6, 2.2, 3.9, 5.4):
        room.rod('steel.steel', (x + math.cos(q) * 0.142, 1.1, z + math.sin(q) * 0.142), 0.008, 0.9, sides=6)
room.heap('powder.white', (mx, 0.18, mz), 0.75, 0.24, 1)
gears = []
for n, (x, y, z, r, t, c) in {'gear_a': (-0.92, 2.42, -0.17, 0.58, 22, 'paint.blue'), 'gear_b': (-0.02, 2.42, -0.17, 0.25, 10, 'paint.yellow'),
                              'gear_c': (0.79, 2.42, -0.17, 0.49, 19, 'paint.green')}.items():
    g = Part(n, (x, y, z))
    g.gear(c, (x, y, z), r, t, spokes=5 if r > 0.3 else 3)
    room.rod('steel.steel', (x, y, z - 0.12), 0.055, 0.2, (PI / 2, 0, 0), 16)

# ---------------------------------------------------------------- the lever
lx, lz = 2.35, 0.35
room.lathe('paint.dark', (lx, 0, lz), [(0, 0), (0.31, 0), (0.31, 0.05), (0.2, 0.1), (0.15, 0.3), (0.14, 0.55), (0.17, 0.62), (0, 0.62)], sides=32)
room.bolts('steel.steel', (lx, 0.06, lz), 0.25, 6, 0.024)
for s in (-1, 1):
    room.rod('paint.red', (lx + s * 0.085, 0.76, lz), 0.2, 0.03, (0, 0, PI / 2), 36)
    for i in range(-3, 4):
        a = i * 0.24
        room.box('paint.red', (lx + s * 0.085, 0.76 + math.cos(a) * 0.215, lz + math.sin(a) * 0.215), (0.03, 0.04, 0.03), (a, 0, 0), 0.004, 1)
arm = Part('lever_arm', (lx, 0.75, lz))
arm.box('steel.steel', (lx, 1.17, lz), (0.05, 0.9, 0.035), bevel=0.012)
arm.rod('steel.brass', (lx, 0.75, lz), 0.06, 0.24, (0, 0, PI / 2), 20)
arm.lathe('paint.yellow', (lx, 1.55, lz), [(0, 0), (0.035, 0.0), (0.045, 0.05), (0.04, 0.14), (0.055, 0.2), (0.05, 0.25), (0, 0.27)], sides=20)
arm.pipe('steel.steel', [(lx, 1.5, lz + 0.03), (lx, 1.56, lz + 0.09), (lx, 1.72, lz + 0.09)], 0.009, 0.04, 8)

# ---------------------------------------------------------------- red: a glass hopper shut by a valve
rx, rz = -9.5, -3
for y in (2.14, 3.36):
    room.box('iron', (rx - 0.2, y, rz), (0.5, 0.05, 0.6), bevel=0.01)
    bar_between(room, 'iron', (rx - 0.45, y - 0.42, rz), (rx + 0.0, y - 0.02, rz), 0.05, 0.05)
room.lathe('steel.steel', (rx, 2.1, rz), [(0, 0), (0.1, 0), (0.12, 0.03), (0.38, 0.04), (0.38, 0.12), (0, 0.12)], sides=36)
room.lathe('steel.steel', (rx, 3.28, rz), [(0, 0), (0.38, 0), (0.38, 0.07), (0.3, 0.12), (0.12, 0.22), (0.08, 0.3), (0, 0.3)], sides=36)
room.bolts('steel.brass', (rx, 3.36, rz), 0.34, 8, 0.02)
for a in (0.8, 2.36, 3.93, 5.5):
    room.rod('steel.steel', (rx + math.cos(a) * 0.36, 2.76, rz + math.sin(a) * 0.36), 0.013, 1.1, sides=8)
room.pipe('paint.red', [(rx, 2.12, rz), (rx, 0.3, rz), (rx, 0.3, rz + 2.3), (rx, 0.0, rz + 2.3)], 0.1, 0.18, 18)
room.lathe('paint.red', (rx, 1.27, rz), [(0.1, 0), (0.15, 0.04), (0.16, 0.18), (0.15, 0.32), (0.1, 0.36)], sides=28)
for y in (1.24, 1.66):
    room.rod('paint.red', (rx, y, rz), 0.18, 0.05, sides=28)
room.rod('steel.brass', (rx + 0.13, 1.45, rz), 0.07, 0.12, (0, 0, PI / 2), 20)
valve = Part('valve', (-9.3, 1.45, rz))
vx = -9.3
valve.ring('paint.yellow', (vx, 1.45, rz), 0.33, 0.028, (0, 0, PI / 2), 48, 10)
for i in range(5):
    a = 2 * PI * i / 5
    valve.pipe('paint.yellow', [(vx - 0.02, 1.45, rz), (vx - 0.045, 1.45 + math.cos(a) * 0.17, rz + math.sin(a) * 0.17),
                               (vx, 1.45 + math.cos(a) * 0.33, rz + math.sin(a) * 0.33)], 0.018, 0.1, 10)
valve.rod('steel.brass', (vx - 0.02, 1.45, rz), 0.055, 0.1, (0, 0, PI / 2), 18)

# ---------------------------------------------------------------- blue: a bucket on a hoist
bx, bz = 7.6, -5.6
bucket = Part('bucket', (bx, 4.3, bz))
bucket.lathe('steel.steel', (bx, 4.0, bz), [(0, 0.02), (0.29, 0.02), (0.3, 0), (0.32, 0.02), (0.35, 0.2), (0.365, 0.21), (0.36, 0.23), (0.41, 0.56), (0.435, 0.58),
                                           (0.43, 0.605), (0.4, 0.6), (0.4, 0.57), (0.31, 0.05), (0, 0.05)], sides=44)
bucket.pipe('steel.steel', [(bx - 0.42, 4.5, bz), (bx - 0.4, 4.85, bz), (bx, 5.02, bz), (bx + 0.4, 4.85, bz), (bx + 0.42, 4.5, bz)], 0.013, 0.22, 8)
for s in (-1, 1):
    bucket.rod('steel.steel', (bx + s * 0.42, 4.5, bz), 0.035, 0.04, (0, 0, PI / 2), 12)
bucket.heap('powder.blue', (bx, 4.46, bz), 0.385, 0.2, 5, sides=40)
bucket.heap('powder.blue', (bx + 0.16, 4.52, bz + 0.3), 0.15, 0.06, 6)
room.box('paint.yellow', (7.0, 6.72, bz), (2.2, 0.16, 0.14), bevel=0.01)
room.rod('paint.yellow', (bx, 6.5, bz), 0.17, 0.1, (PI / 2, 0, 0), 30)
room.rod('paint.yellow', (6.4, 6.5, bz), 0.17, 0.1, (PI / 2, 0, 0), 30)
for x in (bx, 6.4):
    for s in (-0.075, 0.075):
        room.box('iron', (x, 6.55, bz + s), (0.1, 0.4, 0.02), bevel=0.004, segments=1)
chain = Part('chain', (6.4, 0, bz))
y = 1.36
i = 0
while y < 6.45:
    chain.ring('steel.steel', (6.4, y, bz), 0.036, 0.0105, (PI / 2, 0, 0) if i % 2 else (0, 0, PI / 2), 12, 6)
    y += 0.056
    i += 1
chain.ring('paint.yellow', (6.4, 1.2, bz), 0.12, 0.022, (PI / 2, 0, 0), 32, 10)

# ---------------------------------------------------------------- yellow: under a loaded cart
cx, cz = 4.6, 5
cart = Part('cart', (cx, 0, cz))
for s in (-0.55, 0.55):
    cart.box('paint.dark', (cx, 0.27, cz + s), (1.56, 0.12, 0.09), bevel=0.012)
    for w in (-0.5, 0.5):
        cart.lathe('iron', (cx + w, 0.17, cz + s - 0.05), [(0, 0), (0.17, 0), (0.17, 0.02), (0.14, 0.03), (0.14, 0.09), (0.05, 0.1), (0.05, 0.12), (0, 0.12)], (PI / 2, 0, 0), 32)
for x in (-0.7, 0, 0.7):
    cart.box('paint.dark', (cx + x, 0.27, cz), (0.09, 0.1, 1.1), bevel=0.01)
for i in range(6):
    cart.box('wood', (cx - 0.65 + i * 0.26, 0.355, cz), (0.245, 0.045, 1.56), bevel=0.008)
for s in (-1, 1):  # the push bar
    cart.pipe('paint.yellow', [(cx - 0.74, 0.3, cz + s * 0.6), (cx - 0.78, 1.12, cz + s * 0.6), (cx - 0.78, 1.12, cz)], 0.026, 0.12, 12)
rnd = shuffle(9)
for layer in range(5):  # tubes of oil paint, as long as an arm
    for i in range(5 - layer % 2):
        cart.tube('yellow', (cx + 0.02 + rnd.uniform(-0.04, 0.04), 0.51 + layer * 0.205, cz - 0.54 + (i + layer % 2 * 0.5) * 0.27), 0.13, 1.12, (PI if (i + layer) % 2 else 0) + rnd.uniform(-0.03, 0.03))
for s in (-0.55, 0.55):
    room.box('iron', (6.6, 0.035, cz + s), (5.6, 0.07, 0.06), bevel=0.012)
    room.box('iron', (6.6, 0.01, cz + s), (5.6, 0.02, 0.14), bevel=0.004, segments=1)
for i in range(9):
    room.box('wood', (4.1 + i * 0.62, 0.008, cz), (0.16, 0.03, 1.6), bevel=0.006, segments=1)
room.box('paint.yellow', (9.38, 0.36, cz), (0.14, 0.2, 1.5), bevel=0.02)
for s in (-0.55, 0.55):
    bar_between(room, 'iron', (9.32, 0.0, cz + s), (9.38, 0.36, cz + s), 0.12, 0.12)
spill = Part('spill', (cx, 0, cz))
spill.heap('powder.yellow', (cx, 0.0, cz), 1.32, 0.12, 3, sides=54, sharp=2.4)
spill.heap('powder.yellow', (cx - 0.75, 0.0, cz + 0.95), 0.52, 0.13, 8, sides=36)
spill.tube('yellow', (cx - 0.1, 0.12, cz + 1.0), 0.13, 0.95, 2.7, squeezed=0.45)

# ---------------------------------------------------------------- air ducts and the cyclone
room.pipe('steel.steel', [(9.7, 5.3, -8.3), (-8.2, 5.3, -8.3), (-8.2, 5.3, -7.9)], 0.33, 0.4, 30, collars=0.9)
cy = (-8.4, -7.5)
room.lathe('paint.cream', (cy[0], 0, cy[1]), [(0.12, 1.55), (0.16, 1.55), (0.72, 3.5), (0.74, 3.56), (0.74, 4.9), (0.7, 4.95), (0.3, 5.02), (0, 5.02)], sides=48)
for yy, r in ((3.53, 0.76), (4.88, 0.76)):
    room.ring('paint.cream', (cy[0], yy, cy[1]), r, 0.035, sides=48, tube=8)
    room.bolts('steel.steel', (cy[0], yy + 0.04, cy[1]), r, 20, 0.018)
for a in range(4):
    q = PI / 4 + a * PI / 2
    bar_between(room, 'paint.dark', (cy[0] + math.cos(q) * 0.82, 0, cy[1] + math.sin(q) * 0.82), (cy[0] + math.cos(q) * 0.74, 3.7, cy[1] + math.sin(q) * 0.74), 0.09, 0.09)


def drum(x, z, mat, powder=None, seed=0):
    room.lathe(mat, (x, 0, z), [(0, 0.03), (0.4, 0.03), (0.42, 0), (0.43, 0.02), (0.41, 0.05), (0.41, 0.36), (0.435, 0.39), (0.41, 0.42), (0.41, 0.74), (0.435, 0.77),
                                (0.41, 0.8), (0.41, 1.1), (0.43, 1.13), (0.42, 1.15), (0.395, 1.13), (0.39, 1.02), (0, 1.02)], sides=44)
    if powder:
        room.heap(f'powder.{powder}', (x, 0.99, z), 0.4, 0.26, seed, sides=36)
    else:
        room.rod('wet.orange', (x, 1.06, z), 0.4, 0.03, sides=36)


drum(cy[0], cy[1], 'paint.dark', 'white', 11)
drum(-9.0, 1.6, 'paint.blue', 'blue', 12)
drum(-9.05, 2.7, 'paint.orange')
drum(-8.1, 2.25, 'paint.red', 'red', 13)

for (x, zz), more in (((-9.0, 1.6), (('red', 0.3, 0.9), ('yellow', 2.2, 0.7), ('white', 4.0, 0.8))), ((-9.05, 2.7), (('teal', 0.9, 0.85), ('violet', 3.4, 0.95)))):
    for c, a, up in more:  # big brushes, put down in the middle of something
        room.brush(c, (x - math.cos(a) * 0.2, 0.75, zz - math.sin(a) * 0.2), (x + math.cos(a) * 0.42, 1.15 + up, zz + math.sin(a) * 0.42), 0.045)

# pipes along the walls
room.pipe('paint.blue', [(-9.72, 4.6, 8.8), (-9.72, 4.6, -6.4)], 0.07, 0.2, 14, collars=1.6)
room.pipe('paint.yellow', [(-9.72, 4.35, 8.8), (-9.72, 4.35, -2.0), (-9.72, 3.55, -2.4), (-9.5, 3.55, -3)], 0.05, 0.2, 12)
room.pipe('paint.red', [(9.72, 0, -2.2), (9.72, 4.7, -2.2), (9.72, 4.7, 8.8)], 0.08, 0.3, 16, collars=1.5)
room.pipe('steel.brass', [(9.76, 4.95, 8.8), (9.76, 4.95, -4.2), (9.76, 0, -4.2)], 0.04, 0.2, 12)

# the switch cabinet
room.box('paint.green', (9.72, 1.75, -3.3), (0.36, 1.3, 0.9), bevel=0.02)
for zz in (-3.52, -3.08):
    room.box('paint.green', (9.53, 1.75, zz), (0.03, 1.2, 0.42), bevel=0.01)
    room.rod('steel.steel', (9.5, 1.75, zz + 0.14), 0.02, 0.05, (0, 0, PI / 2), 12)
for i, c in enumerate(('red', 'yellow', 'green')):
    room.rod(f'paint.{c}', (9.5, 2.18, -3.65 + i * 0.13), 0.032, 0.04, (0, 0, PI / 2), 18)

# ---------------------------------------------------------------- the coating line: things hung up to be painted
room.box('paint.yellow', (-0.9, 4.5, -7.15), (11.6, 0.05, 0.16), bevel=0.008, segments=1)
room.box('paint.yellow', (-0.9, 4.58, -7.15), (11.6, 0.14, 0.03), bevel=0.004, segments=1)
for x in (-6, -2, 2):
    room.box('iron', (x, 5.3, -7.15), (0.05, 1.5, 0.05), bevel=0.005, segments=1)


def hook(x, y):
    room.rod('iron', (x, 4.42, -7.15), 0.05, 0.05, (PI / 2, 0, 0), 16)
    room.rod('steel.steel', (x, (4.42 + y) / 2, -7.15), 0.008, 4.42 - y, sides=6)


def hung(mat, pts, r=0.018):
    for a, b in zip(pts, pts[1:]):
        tube_between(room, mat, a, b, r, 12)


z = -7.15
# a bicycle frame
hook(-5.35, 3.86)
hook(-4.55, 3.92)
bb, seat, head1, head2, axle = (-4.95, 3.1, z), (-5.25, 3.78, z), (-4.42, 3.84, z), (-4.36, 3.62, z), (-5.62, 3.18, z)
hung('paint.red', [seat, bb, head2, head1, seat], 0.021)
for s in (-0.05, 0.05):
    hung('paint.red', [(axle[0], axle[1], z + s), (bb[0], bb[1], z + s * 0.5)], 0.011)
    hung('paint.red', [(axle[0], axle[1], z + s), (seat[0], seat[1] - 0.05, z + s * 0.5)], 0.01)
    hung('paint.red', [(head2[0], head2[1], z + s * 0.6), (-4.16, 3.1, z + s)], 0.013)
room.rod('steel.steel', bb, 0.035, 0.12, (PI / 2, 0, 0), 18)
# a chair
hook(-3.0, 4.0)
c0 = (-3.0, 3.1)
for sx in (-0.19, 0.19):
    hung('paint.blue', [(c0[0] + sx, 2.78, z + 0.2), (c0[0] + sx, 3.24, z + 0.17)], 0.014)
    hung('paint.blue', [(c0[0] + sx, 2.78, z - 0.22), (c0[0] + sx, 3.24, z - 0.18), (c0[0] + sx, 3.98, z - 0.24)], 0.014)
hung('paint.blue', [(c0[0] - 0.19, 3.98, z - 0.24), (c0[0] + 0.19, 3.98, z - 0.24)], 0.014)
room.box('paint.blue', (c0[0], 3.25, z), (0.42, 0.025, 0.4), bevel=0.01)
room.box('paint.blue', (c0[0], 3.8, z - 0.225), (0.38, 0.2, 0.02), (-0.08, 0, 0), 0.008)
# a garden gate with a curl in it
hook(2.6, 4.12)
hook(3.6, 4.12)
hung('paint.yellow', [(2.5, 4.1, z), (3.7, 4.1, z), (3.7, 2.9, z), (2.5, 2.9, z), (2.5, 4.1, z)], 0.02)
for i in range(1, 6):
    hung('paint.yellow', [(2.5 + i * 0.2, 2.9, z), (2.5 + i * 0.2, 3.5, z)], 0.01)
hung('paint.yellow', [(2.5, 3.5, z), (3.7, 3.5, z)], 0.014)
for s in (-1, 1):
    hung('paint.yellow', [(3.1 + s * (0.04 + 0.018 * k) * math.cos(k * 0.5) + s * 0.27, 3.79 + (0.04 + 0.018 * k) * math.sin(k * 0.5), z) for k in range(13)], 0.011)
# pan lids
for i, r in enumerate((0.22, 0.17, 0.13)):
    x = -1.75 + i * 0.5
    hook(x, 3.9)
    room.lathe(('paint.orange', 'paint.teal', 'paint.cream')[i], (x, 3.9 - r, z), [(0, 0.05), (r * 0.6, 0.04), (r, 0), (r + 0.01, -0.012), (0, -0.012)], (PI / 2, 0, 0), 36)

# ---------------------------------------------------------------- the bench where colours are weighed
bnx, bnz = -5, -8.05
for i in range(4):
    room.box('wood', (bnx, 0.98, bnz - 0.36 + i * 0.24), (3.4, 0.07, 0.232), bevel=0.01)
for x in (-1.55, 1.55):
    for s in (-0.36, 0.36):
        room.box('paint.green', (bnx + x, 0.47, bnz + s), (0.08, 0.95, 0.08), bevel=0.01)
    room.box('paint.green', (bnx + x, 0.3, bnz), (0.06, 0.06, 0.72), bevel=0.008)
room.box('wood', (bnx, 0.3, bnz), (3.2, 0.05, 0.6), bevel=0.01)
# balance scales
sx, sz = -4.35, bnz + 0.05
room.box('steel.brass', (sx, 1.045, sz), (0.36, 0.05, 0.2), bevel=0.012)
room.lathe('steel.brass', (sx, 1.06, sz), [(0, 0), (0.05, 0), (0.025, 0.05), (0.018, 0.2), (0.022, 0.4), (0.03, 0.44), (0, 0.47)], sides=20)
tube_between(room, 'steel.brass', (sx - 0.3, 1.52, sz), (sx + 0.3, 1.44, sz), 0.012)
for s, yy, c in ((-1, 1.52, 'red'), (1, 1.44, None)):
    px = sx + s * 0.3
    for a in (0, 2.09, 4.19):
        tube_between(room, 'steel.brass', (px, yy, sz), (px + math.cos(a) * 0.12, yy - 0.28, sz + math.sin(a) * 0.12), 0.0035, 5)
    room.lathe('steel.brass', (px, yy - 0.31, sz), [(0, 0), (0.08, 0.005), (0.135, 0.035), (0.13, 0.04), (0.07, 0.014), (0, 0.01)], sides=28)
    if c:
        room.heap(f'powder.{c}', (px, yy - 0.3, sz), 0.1, 0.06, 21)
# tins of powder, a book, a cassette player
for i, (x, zz, c, p) in enumerate(((-6.45, 0.2, 'yellow', 'yellow'), (-6.2, -0.1, 'blue', 'blue'), (-5.98, 0.22, 'red', 'red'), (-3.6, -0.15, 'green', 'green'), (-3.42, 0.15, 'orange', 'orange'))):
    room.lathe(f'paint.{c}', (x, 1.015, bnz + zz), [(0, 0), (0.095, 0), (0.1, 0.01), (0.1, 0.2), (0.105, 0.21), (0.095, 0.215), (0.09, 0.15), (0, 0.15)], sides=30)
    room.heap(f'powder.{p}', (x, 1.15, bnz + zz), 0.092, 0.06, 30 + i, sides=24)
for s in (-1, 1):
    room.box('paint.white', (-5.42 + s * 0.12, 1.035 + 0.008, bnz + 0.14), (0.235, 0.03, 0.31), (0, 0, s * -0.09), 0.006)
room.lathe('paint.cream', (-3.9, 1.015, bnz + 0.12), [(0, 0), (0.06, 0), (0.065, 0.13), (0.058, 0.13), (0.055, 0.1), (0, 0.1)], sides=24)
for i, c in enumerate(('red', 'blue', 'yellow', 'teal', 'orange')):
    a = i * 1.27
    room.brush(c, (-3.9 - math.cos(a) * 0.03, 1.05, bnz + 0.12 - math.sin(a) * 0.03), (-3.9 + math.cos(a) * 0.09, 1.36 + 0.03 * (i % 3), bnz + 0.12 + math.sin(a) * 0.09), 0.011)
traces.picture('hello', (-5.62, 1.06, bnz + 0.02), 0.27, 0.27, turn=0.3, curl=0.03)
px, py, pz = -5.05, 1.15, bnz - 0.18
room.box('paint.red', (px, py, pz), (0.46, 0.27, 0.13), bevel=0.02, segments=3)
for s in (-1, 1):
    room.rod('paint.dark', (px + s * 0.145, py - 0.01, pz + 0.066), 0.075, 0.02, (PI / 2, 0, 0), 28)
    room.ring('steel.steel', (px + s * 0.145, py - 0.01, pz + 0.074), 0.075, 0.006, (PI / 2, 0, 0), 28, 6)
room.box('paint.dark', (px, py - 0.03, pz + 0.066), (0.12, 0.08, 0.012), bevel=0.005)
room.pipe('steel.steel', [(px - 0.18, py + 0.12, pz), (px - 0.18, py + 0.22, pz), (px + 0.18, py + 0.22, pz), (px + 0.18, py + 0.12, pz)], 0.01, 0.04, 8)
tube_between(room, 'steel.steel', (px + 0.2, py + 0.13, pz - 0.04), (px + 0.38, py + 0.62, pz - 0.05), 0.004, 6)
# a stool
for a in range(4):
    q = PI / 4 + a * PI / 2
    tube_between(room, 'paint.yellow', (-4.9 + math.cos(q) * 0.22, 0, -6.9 + math.sin(q) * 0.22), (-4.9 + math.cos(q) * 0.13, 0.64, -6.9 + math.sin(q) * 0.13), 0.014)
room.ring('paint.yellow', (-4.9, 0.25, -6.9), 0.185, 0.01, sides=32, tube=8)
room.rod('wood', (-4.9, 0.66, -6.9), 0.18, 0.045, sides=32)

# ---------------------------------------------------------------- the library of colours
shx = 9.55
for zz in (-1.6, 0.0, 1.6):
    for s in (-0.22, 0.2):
        room.box('paint.dark', (shx + s, 1.3, 1.9 + zz), (0.05, 2.6, 0.05), bevel=0.005, segments=1)
rnd = shuffle(31)
names = ['red', 'orange', 'yellow', 'green', 'teal', 'blue', 'white', 'cream', 'dark']
k = 0
for y in (0.35, 0.95, 1.55, 2.15):
    room.box('wood', (shx, y, 1.9), (0.5, 0.04, 3.36), bevel=0.006, segments=1)
    zz = 0.38
    while zz < 3.45:
        r = rnd.uniform(0.07, 0.115)
        h = rnd.uniform(0.2, 0.38)
        if rnd.random() < 0.86:
            c = names[(k + (rnd.random() < 0.3)) % len(names)]
            x = shx - 0.1 + rnd.uniform(-0.04, 0.04)
            room.lathe(f'powder.{c}', (x, y + 0.02, zz), [(0, 0), (r * 0.94, 0), (r, 0.015), (r, h * 0.74), (0, h * 0.8)], sides=22)
            room.lathe('steel.steel', (x, y + 0.02 + h * 0.76, zz), [(0, 0), (r * 0.8, 0), (r * 0.84, 0.01), (r * 0.84, 0.05), (r * 0.78, 0.06), (0, 0.06)], sides=22)
            k += 1
        zz += r * 2 + rnd.uniform(0.03, 0.09)

# ---------------------------------------------------------------- pallets of sacks


def pallet(x, z, layers, turn, colour, seed):
    c, s = math.cos(turn), math.sin(turn)
    put = lambda a, b: (x + a * c + b * s, z - a * s + b * c)
    for b in (-0.36, 0, 0.36):
        px, pz = put(0, b)
        room.box('wood', (px, 0.06, pz), (1.2, 0.1, 0.09), (0, turn, 0), 0.008, 1)
    for i in range(7):
        px, pz = put(-0.54 + i * 0.18, 0)
        room.box('wood', (px, 0.125, pz), (0.13, 0.025, 0.86), (0, turn, 0), 0.005, 1)
    rnd = shuffle(seed)
    for l in range(layers):
        n = 4 - l % 2
        if l * 0.21 > 0.9:  # no higher than its wall in src/layout.js
            break
        for i in range(n):
            if l == layers - 1 and i == seed % n:
                continue
            px, pz = put(rnd.uniform(-0.05, 0.05), (i - (n - 1) / 2) * 0.27)
            room.tube(MIX[(seed + l + i) % len(MIX)] if (l + i) % 3 == 2 else colour, (px, 0.27 + l * 0.21, pz), 0.13, 1.0, turn + rnd.uniform(-0.04, 0.04) + (PI if (i + l) % 2 else 0))


MIX = ['red', 'teal', 'yellow', 'violet', 'blue', 'orange', 'white', 'lime']
pallet(-8.7, 5.4, 6, 0.08, 'blue', 2)
pallet(-8.6, 7.4, 4, -0.1, 'red', 3)
pallet(-6.7, 8.0, 3, 0.05, 'yellow', 5)
pallet(4.2, -8.0, 4, 0.06, 'green', 7)

# paint that ran out and never dried
for x, zz, r, c, k in ((-7.35, 4.6, 0.5, 'blue', 41), (-7.2, 6.75, 0.4, 'red', 42), (3.0, -7.5, 0.4, 'teal', 43), (-8.0, 0.95, 0.42, 'violet', 44), (-9.3, -0.7, 0.4, 'red', 46), (8.85, 3.95, 0.3, 'orange', 47)):
    room.heap(f'wet.{c}', (x, 0, zz), r, 0.016, k, sides=44, sharp=5)
    for j in range(5):
        a = R.uniform(0, 2 * PI)
        d = r * R.uniform(1.15, 1.7)
        room.heap(f'wet.{c}', (x + math.cos(a) * d, 0, zz + math.sin(a) * d), R.uniform(0.02, 0.07), 0.008, k + j, rings=3, sides=14, sharp=4)
# drawings that were not good enough
for x, zz, n, wide in ((9.25, -7.9, 11, 0.5), (-6.3, -6.2, 3, 0.35), (8.6, 6.2, 5, 0.45)):
    for i in range(n):
        q = 0.085 + 0.03 * R.random()
        room.crumple((x + R.uniform(-wide, wide), q * 0.8 + (0.13 if i % 4 == 3 else 0), zz + R.uniform(-wide, wide)), q, i + n)
# a pencil and a brush as tall as a door, left against the wall
room.pencil('yellow', (9.72, 1.95, 6.95), (9.05, 0.02, 7.05), 0.05)
room.brush('blue', (-3.62, 0.0, 8.4), (-3.3, 1.8, 8.8), 0.05)


def easel(x, z, turn, name):
    """Three legs, and a canvas that is still being painted"""
    c, s = math.cos(turn), math.sin(turn)
    p = lambda a, y, b: (x + a * c + b * s, y, z - a * s + b * c)  # b: towards whoever paints
    for k in (-1, 1):
        bar_between(room, 'wood', p(k * 0.42, 0, 0.18), p(k * 0.06, 1.95, -0.14), 0.05, 0.03)
    bar_between(room, 'wood', p(0, 0, -0.5), p(0, 1.9, -0.17), 0.05, 0.03)
    room.box('wood', p(0, 0.74, 0.1), (0.95, 0.04, 0.1), (0, turn, 0), 0.006, 1)
    lean = 0.16
    n = Vector((s * math.cos(lean), math.sin(lean), c * math.cos(lean)))
    mid = Vector(p(0, 1.22, 0.075))
    rot = (Matrix.Rotation(turn, 3, 'Y') @ Matrix.Rotation(-lean, 3, 'X')).to_euler()
    room.box('canvas.cream', mid, (0.94, 0.94, 0.04), rot, 0.005, 1)
    traces.picture(name, mid + n * 0.026, 0.92, 0.92, n)


easel(9.0, 7.75, -2.35, 'moon')


def studio(x, z, turn, sheets, tints):
    """Somebody sat here on the floor and painted"""
    c, s = math.cos(turn), math.sin(turn)
    p = lambda a, y, b: (x + a * c + b * s, y, z - a * s + b * c)
    for i, name in enumerate(sheets):
        w = 0.62 if i == 0 else 0.5
        traces.picture(name, p((i - 0.5) * 0.66, 0.006 + i * 0.004, R.uniform(-0.12, 0.12)), w, w, turn=turn + R.uniform(-0.4, 0.4), curl=0.05)
    # a box of watercolours
    room.box('paint.white', p(-0.05, 0.012, 0.52), (0.42, 0.024, 0.2), (0, turn, 0), 0.005, 1)
    room.box('paint.dark', p(-0.05, 0.05, 0.4), (0.42, 0.015, 0.14), (-1.1, turn, 0), 0.004, 1)
    for i in range(12):
        room.box(f'wet.{WET[i]}', p(-0.215 + (i % 6) * 0.066, 0.026, 0.475 + (i // 6) * 0.09), (0.054, 0.012, 0.072), (0, turn, 0), 0.003, 1)
    room.lathe('steel.steel', p(0.32, 0, 0.5), [(0, 0.004), (0.06, 0.004), (0.065, 0), (0.07, 0.14), (0.063, 0.14), (0.06, 0.1), (0, 0.1)], sides=22)  # a tin of water
    room.brush(tints[0], p(0.3, 0.03, 0.5), p(0.42, 0.4, 0.56), 0.013)
    room.brush(tints[1], p(0.33, 0.03, 0.49), p(0.26, 0.38, 0.4), 0.011)
    room.brush(tints[2], p(-0.55, 0.014, 0.55), p(-0.3, 0.014, 0.3), 0.012)
    for i, tint in enumerate(tints):
        q = turn + R.uniform(-1.2, 1.2)
        room.tube(tint, p(0.55 + 0.1 * (i % 2), 0.034, 0.1 + i * 0.17), 0.032, 0.25, q, 12, 0.35 if i == 1 else 0)
    room.heap(f'wet.{tints[1]}', p(0.34, 0, 0.22), 0.06, 0.012, len(sheets), rings=4, sides=16, sharp=3)


WET = ['red', 'flame', 'yellow', 'lime', 'teal', 'blue', 'indigo', 'violet', 'orange', 'brass', 'dark', 'white']
studio(-3.0, -5.75, 0.5, ('pofi', 'hand'), ('red', 'blue', 'yellow'))
studio(3.5, -3.6, -0.7, ('factory', 'swatches'), ('orange', 'teal', 'violet'))
studio(-6.4, 3.25, 1.2, ('poppies', 'dancer'), ('red', 'lime', 'indigo'))
studio(8.1, 1.7, -1.4, ('tape', 'moon'), ('flame', 'teal', 'blue'))
studio(2.75, 6.1, 0.3, ('dancer', 'pofi'), ('violet', 'yellow', 'red'))
# and sheets that slid away
for i, (x, z, name) in enumerate(((-1.9, 2.9, 'swatches'), (1.5, 1.2, 'poppies'), (4.0, 0.6, 'hand'), (-4.4, -0.6, 'factory'), (-4.9, 4.3, 'tape'), (6.3, -1.6, 'moon'), (6.0, -7.4, 'dancer'),
                                  (-2.4, 4.6, 'pofi'), (0.9, 5.2, 'hello'), (7.6, -3.2, 'poppies'), (-5.7, -2.6, 'hello'), (2.4, 3.4, 'tape'), (-8.7, 4.1, 'swatches'))):
    traces.picture(name, (x, 0.005, z), 0.42 if name == 'hello' else 0.52, 0.42 if name == 'hello' else 0.52, turn=i * 2.4, curl=0.06)
    c = MIX[i % len(MIX)]
    room.heap(f'wet.{c}', (x + 0.45 * math.cos(i), 0, z + 0.45 * math.sin(i)), R.uniform(0.05, 0.13), 0.008, i, rings=3, sides=22, sharp=5)
    if i % 3 == 0:
        room.pencil(c, (x - 0.4, 0.012, z + 0.1), (x - 0.22, 0.012, z - 0.16), 0.012)
# sketches pinned over the bench
for x, y, q, name, k in ((-6.35, 2.15, 0.05, 'factory', 0.5), (-5.72, 2.32, -0.07, 'hand', 0.44), (-3.6, 2.2, 0.06, 'poppies', 0.48), (-4.25, 2.02, -0.04, 'tape', 0.36), (-2.95, 2.4, -0.09, 'swatches', 0.4)):
    traces.picture(name, (x, y, -8.988), k, k, (0, 0, 1), q)
    room.rod('paint.red', (x, y + k * 0.45, -8.975), 0.013, 0.014, (PI / 2, 0, 0), 10)

# ---------------------------------------------------------------- illumination on the walls: old gold and lapis over the brick
BH = 0.38
for x0, z0, x1, z1, n in ((-10, 9, -10, -9, (1, 0, 0)), (10, -9, 10, 9, (-1, 0, 0)), (-10, -9, 10, -9, (0, 0, 1)), (-10, 9, -1.82, 9, (0, 0, -1)), (1.82, 9, 10, 9, (0, 0, -1))):
    long = math.hypot(x1 - x0, z1 - z0)
    k = round(long / (BH * 3.06))
    for i in range(k):
        t = (i + 0.5) / k
        traces.picture('band', (x0 + (x1 - x0) * t + n[0] * 0.007, 1.37, z0 + (z1 - z0) * t + n[2] * 0.007), long / k, BH, n)


def shamsa(name, x, y, z, r, n):
    """A sun, with a small one over and under it"""
    p = lambda yy: (x + n[0] * 0.007, yy, z + n[2] * 0.007)
    traces.picture(name, p(y), r * 2, r * 2, n)
    for s in (-1, 1):
        traces.picture('shamsa2' if name == 'shamsa1' else 'shamsa1', p(y + s * r * 1.24), r * 0.44, r * 0.44, n)


shamsa('shamsa1', 0, 3.42, -9, 1.12, (0, 0, 1))
for x in (-4, 4):
    shamsa('shamsa2', x, 3.55, -9, 0.75, (0, 0, 1))
for z, name in ((3.5, 'shamsa1'), (7.8, 'shamsa2')):
    shamsa(name, -10, 3.02, z, 0.85, (1, 0, 0))
for z, name in ((-7.5, 'shamsa2'), (3.5, 'shamsa1'), (7.8, 'shamsa2')):
    shamsa(name, 10, 3.4 if z == 3.5 else 3.02, z, 0.62 if z == 3.5 else 0.85, (-1, 0, 0))
shamsa('shamsa1', 0, 5.2, 9, 0.62, (0, 0, -1))
for x in (-4, 4):
    shamsa('shamsa2', x, 4.05, 9, 0.85, (0, 0, -1))

# ---------------------------------------------------------------- the hard places (their walls for the game are in src/layout.js)
# red: fallen pipes across the corner of the valve, just high enough to duck under
for y, r, c in ((1.36, 0.1, 'paint.yellow'), (1.66, 0.07, 'steel.steel'), (1.9, 0.045, 'paint.blue')):
    room.pipe(c, [(-9.95, y, -5.25), (-7.4, y, -5.25), (-7.4, y, -0.55), (-9.95, y, -0.55)], r, 0.24, 16, collars=1.1)
for zz in (-5.05, -0.75):
    room.box('paint.dark', (-7.4, 1.0, zz), (0.07, 2.0, 0.07), bevel=0.008)
    room.box('iron', (-7.4, 0.02, zz), (0.26, 0.04, 0.26), bevel=0.006)

# orange: the old drying oven, a tunnel one metre thirty high
for zz in (7.09, 8.51):
    room.box('paint.cream', (5.7, 0.68, zz), (4.8, 1.36, 0.1), bevel=0.012)
    for i in range(7):
        room.box('paint.green', (3.36 + i * 0.78, 0.68, zz + (-0.07 if zz < 8 else 0.07)), (0.08, 1.4, 0.06), bevel=0.008, segments=1)
    room.box('iron', (5.7, 0.05, zz), (4.86, 0.1, 0.16), bevel=0.01)
room.box('paint.cream', (8.05, 0.68, 7.8), (0.1, 1.36, 1.4), bevel=0.012)
for i in range(10):  # plates with gaps, so stripes of light fall in
    room.box('steel.steel', (3.5 + i * 0.49, 1.34, 7.8), (0.35, 0.05, 1.5), bevel=0.008, segments=1)
room.box('paint.orange', (3.32, 1.4, 7.8), (0.1, 0.2, 1.62), bevel=0.02)
for zz in (7.12, 8.48):
    room.box('paint.orange', (3.32, 0.68, zz), (0.1, 1.36, 0.2), bevel=0.02)
room.pipe('steel.steel', [(7.6, 1.34, 8.2), (7.6, 3.0, 8.2), (7.6, 3.0, 8.95)], 0.13, 0.25, 20, collars=0.6)

# indigo: a store with a shutter that does not wait
for x, wide in ((-4.75, 0.7), (-2.85, 0.7)):
    room.box('paint.cream', (x, 1.25, 6.55), (wide, 2.5, 0.1), bevel=0.012)
for x in (-5.05, -2.55):
    room.box('paint.cream', (x, 1.25, 7.65), (0.1, 2.5, 2.2), bevel=0.012)
    for zz in (6.55, 7.6, 8.62):
        room.box('paint.green', (x, 1.27, zz), (0.16, 2.54, 0.12), bevel=0.01, segments=1)
room.box('paint.green', (-3.8, 2.33, 6.53), (2.6, 0.42, 0.34), bevel=0.03)
for x in (-4.42, -3.18):
    room.box('steel.steel', (x, 1.07, 6.47), (0.07, 2.14, 0.06), bevel=0.008)
shutter = Part('shutter', (-3.8, 0, 6.55))
for i in range(15):
    shutter.box('paint.blue', (-3.8, 0.075 + i * 0.142, 6.55), (1.2, 0.138, 0.05), bevel=0.018)
shutter.box('paint.yellow', (-3.8, 0.04, 6.52), (1.2, 0.08, 0.05), bevel=0.01)
# and the button that lifts it, on the other side of the hall
room.box('paint.yellow', (9.47, 1.42, -3.3), (0.1, 0.26, 0.26), bevel=0.015)
button = Part('button', (9.4, 1.42, -3.3))
button.rod('paint.red', (9.4, 1.42, -3.3), 0.085, 0.07, (0, 0, PI / 2), 28, 0.02)

# violet: a passage behind two fat steam pipes that leak
for y in (0.36, 1.0):
    room.pipe('paint.cream', [(-2.35, y, -7.1), (3.3, y, -7.1), (3.3, y, -8.95)], 0.3, 0.42, 26, collars=0.9)
    room.rod('iron', (-2.38, y, -7.1), 0.34, 0.07, (0, 0, PI / 2), 26)
    room.bolts('steel.steel', (-2.42, y, -7.1), 0.29, 8, 0.022, axis='x')
for x, y in ((-1.65, 0.36), (-1.65, 1.0), (-0.05, 0.36), (-0.05, 1.0)):
    room.rod('paint.red', (x, y, -7.42), 0.09, 0.12, (PI / 2, 0, 0), 20)
room.pipe('paint.red', [(1.35, 1.2, -7.1), (1.35, 1.5, -7.1), (1.35, 1.5, -7.42)], 0.07, 0.12, 16)
for x in (-1.65, -0.05, 1.35):
    room.box('paint.red', (x, 1.31, -7.1), (0.5, 0.012, 0.2), bevel=0)

# ---------------------------------------------------------------- lamps
LAMPS = [(0.6, 5.55, 3.2, 0.42), (-7.0, 4.7, -3.0, 0.3), (7.0, 4.7, 3.5, 0.3), (4.9, 4.7, -5.4, 0.3), (-5.4, 4.7, 5.6, 0.3), (-4.0, 4.9, -6.3, 0.26)]
for x, y, zz, r in LAMPS:
    room.lathe('paint.green', (x, y, zz), [(r, 0), (r * 1.02, 0.01), (r * 0.94, r * 0.28), (r * 0.6, r * 0.56), (r * 0.26, r * 0.7), (r * 0.24, r * 1.02), (0, r * 1.04)], sides=44)
    room.lathe('paint.white', (x, y, zz), [(r * 0.985, 0.005), (r * 0.92, r * 0.27), (r * 0.58, r * 0.54), (0.03, r * 0.62)], sides=44)
    room.lathe('glow', (x, y + r * 0.08, zz), [(0, 0), (r * 0.15, 0.02), (r * 0.21, r * 0.2), (r * 0.12, r * 0.42), (0, r * 0.44)], sides=20)
    tube_between(room, 'paint.dark', (x, y + r, zz), (x, H, zz), 0.01, 6)

# ================================================================ put together
objects = {p.name: p.join() for p in Part.all}


def trim_shell(o):
    """Keeps only what is seen from inside, and lays the six sides out on one light picture"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    out = [f for f in bm.faces if f.normal.dot(Vector((0, 0, H / 2)) - f.calc_center_median()) < 0.5 or abs(f.normal.dot(f.calc_center_median() - Vector((0, 0, H / 2)))) > 10.05]
    bmesh.ops.delete(bm, geom=out, context='FACES')
    uv = bm.loops.layers.uv.new('Light')
    for f in bm.faces:
        n = f.normal
        for l in f.loops:
            x, y, z = l.vert.co
            if n.z > 0.5:
                u, v = x + 10, y + 9
            elif n.z < -0.5:
                u, v = x + 30, y + 9
            elif abs(n.y) > 0.5:
                u, v = x + (10 if n.y < 0 else 30), 18 + z
            else:
                u, v = y + (9 if n.x > 0 else 29), 25 + z
            l[uv].uv = (u / 40, v / 32)
    bm.to_mesh(o.data)
    bm.free()


def add_points(o, longest=0.6):
    """Light is stored on the corners, so long pieces need corners along the way"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for _ in range(5):
        long = [e for e in bm.edges if e.calc_length() > longest]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    bm.to_mesh(o.data)
    bm.free()


trim_shell(objects['shell'])
add_points(objects['static'])
add_points(objects['traces'], 0.2)  # a face without a corner inside its edge stays black
add_points(objects['gate'], 0.35)
for n in ('gear_a', 'gear_b', 'gear_c', 'lever_arm', 'valve', 'shutter', 'button'):
    add_points(objects[n], 0.1 if n != 'shutter' else 0.25)
tris = {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objects.items()}
print('TRIANGLES', tris, sum(tris.values()))

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.world = bpy.data.worlds.new('dark')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.5, 0.6, 0.75, 1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.0
key = None
for i, (x, y, zz, r) in enumerate(LAMPS):
    l = bpy.data.lights.new(f'lamp{i}', 'SPOT')
    l.color = srgb('#ffcf96')[:3]
    l.energy = 1500 if i == 0 else 620
    l.spot_size, l.spot_blend = 2.5, 0.6
    l.shadow_soft_size = 0.09
    o = bpy.data.objects.new(l.name, l)
    o.location = at(x, y - 0.02, zz)
    scene.collection.objects.link(o)
    key = key or o
# a cold breath of light high under the roof, so nothing is ever black
fill = bpy.data.lights.new('fill', 'AREA')
fill.energy, fill.size, fill.size_y, fill.shape, fill.color = 420, 14, 12, 'RECTANGLE', (0.62, 0.76, 1)
fo = bpy.data.objects.new('fill', fill)
fo.location = at(0, 6.0, 0)
scene.collection.objects.link(fo)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
cam.data.lens_unit, cam.data.angle = 'FOV', math.radians(82)
scene.collection.objects.link(cam)
scene.camera = cam
scene.view_settings.view_transform = 'AgX'


def look(eye, target):
    cam.location = at(*eye)
    cam.rotation_euler = (at(*target) - at(*eye)).to_track_quat('-Z', 'Y').to_euler()


args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if 'preview' in args:
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 960, 540
    views = [a for a in args if len(a) == 1] or 'abcdef'  # some of them, by their letter
    for name, eye, target in (('a', (0, 2.2, 8.4), (0, 1.8, -3)), ('b', (0.5, 2.4, -3.2), (-6, 1.4, -8)), ('c', (-3, 2.4, 1), (8, 1.4, 2.5)), ('d', (-3.5, 2.2, 0), (-9, 1, 4.5)), ('e', (4, 2, 1), (8.5, 1.2, 7.5)), ('f', (-1.5, 2, -3.6), (-3, 0, -5.8))):
        if name not in views:
            continue
        look(eye, target)
        scene.render.filepath = os.path.join(ROOT, '.playwright-mcp', f'blend-{name}.png')
        bpy.ops.render.render(write_still=True)
OUT = os.path.join(ROOT, 'tools', 'blender', 'out')
RANGE = 3.0  # light up to this strength is kept; stored as a square root
if 'bake' in args:
    os.makedirs(OUT, exist_ok=True)
    scene.cycles.samples = 24 if 'draft' in args else 160
    scene.cycles.use_adaptive_sampling = False
    for m in bpy.data.materials:  # metal has no diffuse light of its own to store
        b = m.node_tree.nodes['Principled BSDF']
        for l in list(b.inputs['Metallic'].links):
            m.node_tree.links.remove(l)
        b.inputs['Metallic'].default_value = 0

    def choose(*names):
        bpy.ops.object.select_all(action='DESELECT')
        for n in names:
            objects[n].select_set(True)
        bpy.context.view_layer.objects.active = objects[names[0]]

    bake = dict(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    # what can be moved must not leave its shadow behind, and what is painted on a wall has none
    for n in ('cart', 'bucket', 'spill', 'traces'):
        objects[n].hide_render = True
    size = (1600, 1280)
    picture = 'corners' not in args  # 'corners' keeps the light picture of last time
    img = bpy.data.images.new('light', *size, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    shell_o = objects['shell']
    for m in shell_o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = img
        m.node_tree.nodes.active = n
    # the tiles read the first set of coordinates, the light picture the second
    shell_o.data.uv_layers['UVMap'].active_render = True
    shell_o.data.uv_layers.active = shell_o.data.uv_layers['Light']
    choose('shell')
    if picture:
        bpy.ops.object.bake(target='IMAGE_TEXTURES', margin=6, use_clear=True, **bake)
        px = np.empty(size[0] * size[1] * 4, np.float32)
        img.pixels.foreach_get(px)
        np.save(os.path.join(OUT, 'light.npy'), px.reshape(size[1], size[0], 4)[::-1, :, :3])

    def corners(name):
        o = objects[name]
        layer = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        o.data.color_attributes.active_color = layer
        choose(name)
        bpy.ops.object.bake(target='VERTEX_COLORS', **bake)
        c = np.empty(len(o.data.vertices) * 4, np.float32)
        layer.data.foreach_get('color', c)
        c = c.reshape(-1, 4)
        print('LIGHT', name, np.percentile(c[:, :3], (5, 50, 95, 99)).round(3))
        # a point buried inside another piece is black: it takes the light of its neighbours
        e = np.empty(len(o.data.edges) * 2, np.int32)
        o.data.edges.foreach_get('vertices', e)
        a, b = e.reshape(-1, 2).T
        for _ in range(4):
            dark = c[:, :3].max(1) < 0.006
            total, count = np.zeros((len(c), 3)), np.zeros(len(c))
            for i, j in ((a, b), (b, a)):
                ok = ~dark[j]
                np.add.at(total, i[ok], c[j[ok], :3])
                np.add.at(count, i[ok], 1)
            fix = dark & (count > 0)
            c[fix, :3] = total[fix] / count[fix, None] * 0.7
        c[:, :3] = np.sqrt(np.clip(c[:, :3] / RANGE, 0, 1))
        c[:, 3] = 1
        layer.data.foreach_set('color', c.ravel())
    corners('static')
    objects['traces'].hide_render = False
    corners('traces')
    objects['traces'].hide_render = True
    objects['spill'].hide_render = False
    corners('spill')  # the cart will roll away from it
    objects['cart'].hide_render = objects['bucket'].hide_render = False
    objects['bucket'].location.z -= 2.2  # lit as it hangs halfway down
    for n in objects:
        if n not in ('static', 'shell', 'spill', 'traces'):
            corners(n)
    objects['bucket'].location.z += 2.2
    objects['traces'].hide_render = False

    bpy.ops.object.select_all(action='SELECT')
    for o in bpy.data.objects:
        if o.type != 'MESH':
            o.select_set(False)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'factory.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=15,
                              export_draco_normal_quantization=9, export_draco_texcoord_quantization=14, export_draco_color_quantization=10)

if 'around' in args:  # what shiny things see
    cam.data.type = 'PANO'
    cam.data.panorama_type = 'EQUIRECTANGULAR'
    look((1.5, 2.0, 3.6), (1.5, 2.0, -5))
    scene.cycles.samples, scene.cycles.use_denoising = 96, True
    scene.render.resolution_x, scene.render.resolution_y = 512, 256
    scene.view_settings.view_transform = 'Standard'
    scene.render.filepath = os.path.join(ROOT, 'tools', 'blender', 'out', 'around.png')
    bpy.ops.render.render(write_still=True)
    cam.data.type = 'PERSP'
    scene.view_settings.view_transform = 'AgX'

look((0, 2.2, 8.4), (0, 1.8, -3))
if 'bake' in args:
    sys.exit(0)  # the saved file keeps its real materials
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tools', 'blender', 'factory.blend'), compress=True)
