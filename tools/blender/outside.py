"""Builds the whole factory as it is seen from the yard, before anyone goes in.

blender -b --factory-startup -t 8 -P tools/blender/outside.py -- [preview] [bake]
Uses the same coordinates as the grey room: its front wall stands at z = 9, and the gate is in that wall.
Writes tools/blender/outside.blend, which can be opened and changed by hand.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import BAKE, RANGE, ROOT, Part, add_points, at, bake_points, bar_between, choose, fade, leaf_on, path, shuffle, srgb, tube_between, vary  # noqa: E402

PI = math.pi
FRONT = 9.6  # the face of the front wall
bpy.ops.wm.read_factory_settings(use_empty=True)
big = Part('big')  # ground, walls and roofs: these get a real light picture
fine = Part('fine')
R = shuffle(11)


def prism(part, mat, outline, z0, z1):
    """outline: (x, y) points, pushed from z0 to z1"""
    bm = bmesh.new()
    a, b = ([bm.verts.new((x, y, z)) for x, y in outline] for z in (z0, z1))
    bm.faces.new(a)
    bm.faces.new(b)
    for i in range(len(a)):
        j = (i + 1) % len(a)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    part.place(bm, mat, (0, 0, 0), (0, 0, 0))


def window(x, y, z, w, h, side='z', cols=4, rows=5, lit=0.0, sill=True):
    """An iron window lying on a wall that faces +z, or +x / -x. lit: how many of the panes still glow"""
    def put(mat, u, v, d, size, bevel=0.0):
        sw, sh, sd = size
        if side == 'z':
            fine.box(mat, (x + u, y + v, z + d), (sw, sh, sd), bevel=bevel, segments=1)
        else:
            s = 1 if side == 'x' else -1
            fine.box(mat, (x + s * d, y + v, z - s * u), (sd, sh, sw), bevel=bevel, segments=1)
    pw, ph = w / cols, h / rows
    for i in range(cols):
        for j in range(rows):
            glow = R.random() < lit
            if not glow and R.random() < 0.1:
                continue  # a broken pane
            put('glow' if glow else 'lens', -w / 2 + pw * (i + 0.5), -h / 2 + ph * (j + 0.5), 0.02, (pw * 0.97, ph * 0.97, 0.012))
    put('paint.dark', 0, 0, 0.0, (w, h, 0.02))
    for i in range(cols + 1):
        put('iron', -w / 2 + pw * i, 0, 0.05, (0.07 if i in (0, cols) else 0.035, h, 0.07))
    for j in range(rows + 1):
        put('iron', 0, -h / 2 + ph * j, 0.05, (w, 0.07 if j in (0, rows) else 0.035, 0.07))
    if sill:
        put('concrete', 0, -h / 2 - 0.12, 0.09, (w + 0.36, 0.16, 0.24), 0.02)
        put('concrete', 0, h / 2 + 0.17, 0.05, (w + 0.36, 0.26, 0.16), 0.02)


def prism_x(part, mat, outline, x0, x1):
    """The same, lying along x. outline: (z, y) points"""
    bm = bmesh.new()
    a, b = ([bm.verts.new((x, y, z)) for z, y in outline] for x in (x0, x1))
    bm.faces.new(a)
    bm.faces.new(b)
    for i in range(len(a)):
        j = (i + 1) % len(a)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    part.place(bm, mat, (0, 0, 0), (0, 0, 0))


def sheet(part, mat, a, b, z0, z1, thick=0.12):
    """A flat piece of roof from a to b, both (x, y), and from z0 to z1"""
    slope = math.atan2(b[1] - a[1], b[0] - a[0])
    part.box(mat, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (z0 + z1) / 2), (math.hypot(b[0] - a[0], b[1] - a[1]), thick, abs(z1 - z0)), (0, 0, slope), bevel=0)


# ---------------------------------------------------------------- the yard
# the hall and the garden have floors of their own
for x, z, wide, deep in ((0, 39.15, 92, 59.7), (-28.3, -5.85, 35.4, 30.3), (28.3, -5.85, 35.4, 30.3), (-28.9, -33, 34.2, 24), (31.8, -33, 28.4, 24), (2.65, -43, 28.9, 4)):
    big.box('ground', (x, -0.15, z), (wide, 0.3, deep), bevel=0)
for x in (-1.0, 1.0):  # rails that run in under the gate
    fine.box('steel.steel', (x * 0.72, 0.035, 34), (0.07, 0.09, 49), bevel=0.012, segments=1)
for i in range(58):
    fine.box('wood', (R.uniform(-0.05, 0.05), 0.012, 10.4 + i * 0.84), (2.3, 0.05, 0.24), (0, R.uniform(-0.03, 0.03), 0), 0.015, 1)

# where feet have gone: out of the gate, round the corner and along the wall to the garden
ways = Part('ways')
path(ways, 'earth', [(0, 10.3), (-0.5, 14.5), (-5, 17.2), (-13, 16.4), (-18, 11), (-18.2, -10), (-17.6, -22), (-15, -27), (-11.5, -27)], 0.85, R)
path(ways, 'earth', [(0.3, 13), (0.6, 22), (0.2, 40), (0, 60)], 1.5, R, 0.006)
path(ways, 'earth', [(1, 16.5), (9, 18.6), (14.7, 18), (14.7, 16.7)], 0.7, R, 0.01)

# ---------------------------------------------------------------- the low hall with the gate; the high one leans over it
W, E = -11.4, 3.4  # its two sides
LOW, HIGH = 7.4, 10.9  # its roof climbs from the first to the second
BACK = -20.4
RAINBOW = ('red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet')
BAY = (FRONT - BACK) / 7
WALL, TALL = 'plaster.wall', 'plaster.sun'
# the plinth it stands on
for x, z, wide, deep in ((-12.5, -5.0, 2.4, 33.0), (-7.9, 10.55, 7.0, 1.9), (12.3, 13.1, 18.6, 7.0)):
    big.box('concrete', (x, 0.14, z), (wide, 0.34, deep), bevel=0)
    fine.box('concrete', (x, 0.32, z + deep / 2), (wide + 0.1, 0.12, 0.3), bevel=0.02, segments=1)
fine.box('concrete', (-13.65, 0.32, -5.0), (0.3, 0.12, 33.1), bevel=0.02, segments=1)

up = (HIGH - LOW) / (E - W)
for i, c in enumerate(RAINBOW):  # seven upright bands, with the gate cut out of them
    cuts = [W + (E - W) * k / 7 for k in (i, i + 1)]
    edges = sorted({*cuts, *(x for x in (-1.8, 1.8) if cuts[0] < x < cuts[1])})
    for x0, x1 in zip(edges, edges[1:]):
        foot = 4.15 if -1.8 <= (x0 + x1) / 2 <= 1.8 else 0
        prism(big, f'plaster.{c}', [(x0, foot), (x1, foot), (x1, LOW + (x1 - W) * up), (x0, LOW + (x0 - W) * up)], 9.16, FRONT)
for x in (W + 0.12, *(W + (E - W) * k / 7 for k in range(1, 7)), E - 0.12):  # upright irons on the end wall
    top = LOW + (x - W) * up
    foot = 5.0 if abs(x) < 2 else 0  # nothing stands in the gate
    fine.box('iron', (x, (top + foot) / 2, FRONT + 0.06), (0.13, top - foot, 0.1), bevel=0.01, segments=1)
fine.box('iron', ((W + E) / 2 - 0.5, 5.02, FRONT + 0.05), (E - W - 1, 0.14, 0.1), bevel=0.01, segments=1)
for x in (-9.75, -6.5):
    window(x, 2.7, FRONT, 2.3, 2.3, cols=5, rows=4)

for i, c in enumerate(RAINBOW):  # seven bays, one for every colour, up the wall and over the roof
    z1 = FRONT - BAY * i
    z0, mid = z1 - BAY, z1 - BAY / 2
    big.box(f'plaster.{c}', (W + 0.2, LOW / 2, mid), (0.4, LOW, BAY), bevel=0)
    window(W, 3.75, mid, 2.9, 1.9, '-x', 9, 2)
    fine.box(f'paint.{c}', (W - 0.06, 1.62, mid), (0.1, 1.9, 2.9), bevel=0.01, segments=1)
    for k in range(5):
        fine.box('iron', (W - 0.12, 1.62, mid - 1.3 + k * 0.65), (0.05, 1.9, 0.07), bevel=0, segments=1)
    fine.box('iron', (W - 0.34, 5.12, mid), (0.75, 0.07, 3.5), (0, 0, 0.32), 0.01, 1)  # a small hood
    fine.box('concrete', (W - 0.1, LOW / 2, z1 if i else z1 - 0.2), (0.44, LOW, 0.42), bevel=0.02, segments=1)
    over = 0.7
    sheet(big, f'paint.{c}', (W - over, LOW - over * up + 0.1), (E, HIGH + 0.1), z0, z1 + (0.55 if i == 0 else 0))
    for z in (z1, z1 - BAY / 3, z1 - BAY * 2 / 3):
        sheet(fine, 'iron' if z == z1 else f'paint.{c}', (W - over, LOW - over * up + 0.2), (E, HIGH + 0.2), z - 0.06, z + 0.06, 0.1)
sheet(fine, 'iron', (W - 0.75, LOW - 0.75 * up + 0.06), (E, HIGH + 0.06), FRONT + 0.52, FRONT + 0.64, 0.34)
fine.pipe('iron', [(W - 0.8, LOW - 0.12, FRONT + 0.5), (W - 0.8, LOW - 0.12, BACK)], 0.1, 0.1, 10, collars=2.4)  # the gutter
for z in (FRONT - 0.2, FRONT - BAY * 3, FRONT - BAY * 6):
    fine.pipe('iron', [(W - 0.8, LOW - 0.15, z), (W - 0.8, LOW - 0.6, z), (W - 0.34, LOW - 1.1, z), (W - 0.34, 0.3, z)], 0.07, 0.2, 10, collars=1.6)

# ---------------------------------------------------------------- the high hall
E2, MID = 16.2, 9.8
EAVE, RIDGE = 14.4, 19.4
pitch = (RIDGE - EAVE) / (MID - E)
prism(big, TALL, [(E, 0), (E2, 0), (E2, EAVE), (MID, RIDGE), (E, EAVE)], 9.16, FRONT)
big.box(TALL, (E + 0.2, (HIGH + EAVE) / 2 - 0.3, (FRONT + BACK) / 2), (0.4, EAVE - HIGH + 0.6, FRONT - BACK), bevel=0)
big.box(TALL, (E2 - 0.2, EAVE / 2, (FRONT + BACK) / 2), (0.4, EAVE, FRONT - BACK), bevel=0)
for i in range(7):
    z = FRONT - BAY * (i + 0.5)
    window(E, 12.7, z, 2.2, 1.7, '-x', 4, 3, 0.75 if i == 4 else 0)
    fine.box('iron', (E - 0.05, (HIGH + EAVE) / 2, z + BAY / 2 - (0.12 if i == 0 else 0)), (0.12, EAVE - HIGH, 0.2), bevel=0.01, segments=1)
SHEETS = 14
long = (FRONT + 0.6 - BACK) / SHEETS
for s in (-1, 1):
    a, b = (MID + s * 7.1, EAVE - 0.7 * pitch + 0.1), (MID, RIDGE + 0.1)
    sheet(big, 'paint.sea', a, b, BACK, FRONT + 0.6, 0.14)
    if s < 0:
        for k in range(1, SHEETS):
            sheet(fine, 'iron' if k % 2 else 'paint.sea', (a[0], a[1] + 0.12), (b[0], b[1] + 0.12), BACK + long * k - 0.06, BACK + long * k + 0.06, 0.1)
    sheet(fine, 'iron', (a[0], a[1] - 0.04), (b[0], b[1] - 0.04), FRONT + 0.58, FRONT + 0.7, 0.38)
fine.rod('iron', (MID, RIDGE + 0.2, (FRONT + 0.6 + BACK) / 2), 0.17, FRONT + 0.6 - BACK, (PI / 2, 0, 0), 12)
for x in (E + 0.12, 7.4, 12.2, 14.2, E2 - 0.12):
    top = EAVE + (6.4 - abs(x - MID)) * pitch
    y0 = 4.8 if 8 < x < 16 else 0
    fine.box('iron', (x, (top + y0) / 2, FRONT + 0.06), (0.13, top - y0, 0.1), bevel=0.01, segments=1)
fine.box('iron', (MID, EAVE - 0.1, FRONT + 0.06), (12.7, 0.2, 0.14), bevel=0.01, segments=1)
fine.pipe('steel.steel', [(6.9, 8.4, FRONT + 0.35), (E2 + 0.4, 8.4, FRONT + 0.35), (E2 + 0.4, 8.4, 4)], 0.14, 0.4, 12, collars=1.7)
window(13.2, 11.6, FRONT, 1.5, 2.2, cols=3, rows=4)
window(9.8, 11.6, FRONT, 1.5, 2.2, cols=3, rows=4, lit=0.35)

# someone is up there, under the roof
AT = (MID, 16.35, FRONT)
fine.rod('iron', AT, 1.26, 0.24, (PI / 2, 0, 0), 48, 0.03)
fine.rod('glow', (AT[0], AT[1], AT[2] + 0.09), 1.06, 0.1, (PI / 2, 0, 0), 48, 0.005)
for r in (0, PI / 4, PI / 2, -PI / 4):
    fine.box('iron', (AT[0], AT[1], AT[2] + 0.17), (2.12, 0.06, 0.05), (0, 0, r), 0)
fine.ring('iron', (AT[0], AT[1], AT[2] + 0.16), 1.07, 0.06, (PI / 2, 0, 0), 48, 8)
fine.ring('iron', (AT[0], AT[1], AT[2] + 0.16), 0.48, 0.035, (PI / 2, 0, 0), 36, 8)

for z, c in ((3.2, 'red'), (-7.4, 'yellow')):  # two little houses on the roof
    x0, x1, half = 4.9, 9.0, 1.45
    y0, y1 = EAVE + (x0 - E) * pitch, 18.0
    prism_x(big, TALL, [(z - half, y0 - 0.4), (z + half, y0 - 0.4), (z + half, y1), (z, y1 + 1.05), (z - half, y1)], x0, x1)
    window(x0, (y0 + y1) / 2 + 0.15, z, 1.9, 1.7, '-x', 4, 3, 0.4 if c == 'red' else 0, False)
    lean = math.atan2(1.05, half)
    for s in (-1, 1):
        big.box(f'paint.{c}', ((x0 + x1) / 2 - 0.35, y1 + 0.47, z + s * (half / 2 + 0.12)), (x1 - x0 + 0.5, 0.12, math.hypot(half, 1.05) + 0.45), (s * lean, 0, 0), bevel=0)
        fine.box('iron', (x0 - 0.56, y1 + 0.46, z + s * (half / 2 + 0.12)), (0.1, 0.26, math.hypot(half, 1.05) + 0.45), (s * lean, 0, 0), 0.01, 1)

# ---------------------------------------------------------------- the two chimneys
CX, CZ = 5.75, 12.4
fine.lathe('paint.red', (CX, 0.3, CZ), [(1.62, 0), (1.62, 0.35), (1.5, 0.4), (1.5, 2.4), (1.66, 2.45), (1.66, 2.65), (1.5, 2.7), (1.5, 4.7), (1.72, 4.75), (1.72, 5.0), (1.2, 5.05)], sides=56)
fine.lathe('paint.dark', (CX, 5.3, CZ), [(1.12, 0), (1.12, 6.6)], sides=44)
for k in range(18):
    a = 2 * PI * k / 18
    fine.box('steel.steel', (CX + math.cos(a) * 1.34, 8.5, CZ + math.sin(a) * 1.34), (0.1, 6.5, 0.1), (0, -a, 0), 0)
for k in range(6):
    fine.ring('steel.steel', (CX, 5.75 + k * 1.15, CZ), 1.36, 0.07, sides=48, tube=6)
fine.lathe('paint.flame', (CX, 11.7, CZ), [(1.2, 0), (1.5, 0.05), (1.5, 0.3), (1.38, 0.35), (1.34, 3), (1.3, 6), (1.27, 8.2), (1.42, 8.25), (1.42, 8.5), (1.26, 8.55), (1.22, 11.4), (1.42, 11.5), (1.42, 11.9), (1.16, 11.95), (1.05, 11.9), (1.05, 10.6), (0, 10.6)], sides=56)
fine.lathe('paint.red', (MID + 0.4, 16.5, -12.5), [(1.15, 0), (1.12, 5), (1.3, 5.05), (1.3, 5.3), (1.1, 5.35), (1.05, 10.4), (1.24, 10.5), (1.24, 10.85), (1.0, 10.9), (0.9, 10.8), (0.9, 9.8), (0, 9.8)], sides=44)
for a in (0.6, 2.7, 4.8):  # what holds the front one up
    tube_between(fine, 'iron', (CX + math.cos(a) * 1.4, 20, CZ + math.sin(a) * 1.4), (CX + math.cos(a) * 1.4 * (1 if a > 3 else 2.2), EAVE + 1.2, FRONT + 0.1), 0.03, 6)

# ---------------------------------------------------------------- the small house beside them, with a tank on its flat roof
SX0, SX1, SZ, SH = 8.6, 17.4, 15.0, 4.7
big.box('plaster.sea', ((SX0 + SX1) / 2, SH / 2, (SZ + FRONT) / 2), (SX1 - SX0, SH, SZ - FRONT), bevel=0)
big.box('concrete', ((SX0 + SX1) / 2, SH + 0.1, (SZ + FRONT) / 2 + 0.1), (SX1 - SX0 + 0.5, 0.42, SZ - FRONT + 0.4), bevel=0)
for x in (SX0 + 0.15, 13.0, SX1 - 0.15):
    fine.box('concrete', (x, SH / 2, SZ + 0.05), (0.36, SH, 0.2), bevel=0.02, segments=1)
window(10.8, 2.85, SZ, 2.0, 1.6, cols=4, rows=3, lit=0.3)
window(SX0, 2.85, 12.6, 1.8, 1.6, '-x', cols=4, rows=3)
fine.box('paint.red', (14.7, 1.6, SZ + 0.04), (1.5, 2.7, 0.1), bevel=0.02)
fine.box('concrete', (14.7, 3.05, SZ + 0.1), (1.9, 0.2, 0.36), bevel=0.02)
fine.box('steel.steel', (15.2, 1.6, SZ + 0.14), (0.06, 0.3, 0.06), bevel=0.01)
window(16.4, 2.85, SZ, 0.9, 1.6, cols=2, rows=3)
TX, TZ = 13.4, 12.0
fine.lathe('steel.steel', (TX, SH + 0.35, TZ), [(0, 0), (1.0, 0), (1.05, 0.1), (1.05, 2.1), (0.8, 2.4), (0, 2.6)], sides=40)
for k in range(12):
    a = 2 * PI * k / 12
    fine.box('iron', (TX + math.cos(a) * 1.4, SH + 1.6, TZ + math.sin(a) * 1.4), (0.06, 2.7, 0.06), (0, -a, 0), 0)
for y in (0.6, 1.6, 2.9):
    fine.ring('iron', (TX, SH + y, TZ), 1.4, 0.045, sides=36, tube=6)
fine.pipe('steel.steel', [(TX, SH + 2.8, TZ), (TX, SH + 3.4, TZ), (TX, SH + 3.4, FRONT + 0.1)], 0.13, 0.3, 12)
for a, b in (((SX0, SZ), (SX1, SZ)), ((SX0, SZ), (SX0, FRONT))):  # a rail around the roof
    n = 5
    for k in range(n + 1):
        x, z = a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n
        fine.box('iron', (x, SH + 0.8, z), (0.05, 1.1, 0.05), bevel=0)
    for y in (0.85, 1.32):
        bar_between(fine, 'iron', (a[0], SH + y, a[1]), (b[0], SH + y, b[1]), 0.045, 0.045)

# the open shed on the far side
sheet(big, 'paint.blue', (E2, 9.4), (25.2, 6.5), -8, 11.4)
for k in range(11):
    sheet(fine, 'iron', (E2, 9.5), (25.2, 6.6), -8 + k * 1.93, -7.88 + k * 1.93, 0.08)
sheet(fine, 'iron', (E2, 9.3), (25.2, 6.4), 11.36, 11.5, 0.34)
for z in (-7, -1, 5, 11):
    fine.box('iron', (24.6, 3.3, z), (0.24, 6.6, 0.24), bevel=0.01, segments=1)
    bar_between(fine, 'iron', (24.6, 5.0, z), (22.6, 7.2, z), 0.1, 0.1)
    if z < 11:
        tube_between(fine, 'iron', (24.6, 0.2, z), (24.6, 6.2, z + 6), 0.04, 6)
        tube_between(fine, 'iron', (24.6, 6.2, z), (24.6, 0.2, z + 6), 0.04, 6)

# the water tank behind
WX, WZ = -24.5, -26
for a in range(6):
    c, s = math.cos(a * PI / 3), math.sin(a * PI / 3)
    tube_between(fine, 'iron', (WX + c * 3.0, 0, WZ + s * 3.0), (WX + c * 2.2, 13, WZ + s * 2.2), 0.13, 8)
    c2, s2 = math.cos((a + 1) * PI / 3), math.sin((a + 1) * PI / 3)
    for y in (4, 8.4):
        k, k2 = 3.0 - 0.8 * y / 13, 3.0 - 0.8 * (y + 4.4) / 13
        tube_between(fine, 'iron', (WX + c * k, y, WZ + s * k), (WX + c2 * k, y, WZ + s2 * k), 0.06, 6)
        tube_between(fine, 'iron', (WX + c * k, y, WZ + s * k), (WX + c2 * k2, y + 4.4, WZ + s2 * k2), 0.03, 6)
fine.lathe('paint.blue', (WX, 13, WZ), [(0, -1.2), (1.6, -0.7), (2.7, 0), (2.75, 0.1), (2.75, 4), (2.85, 4.05), (1.4, 5), (0, 5.5)], sides=44)
for y in (0.2, 2, 3.9):
    fine.ring('iron', (WX, 13 + y, WZ), 2.76, 0.05, sides=44, tube=6)

# ---------------------------------------------------------------- the name: iron letters that stand off the wall, one colour each
font = bpy.data.fonts.load('C:/Windows/Fonts/BebasNeue-Regular.ttf')  # OFL
NAME_Y, letters = 6.12, []
for k, char in enumerate('MEETRAVANI'):
    curve = bpy.data.curves.new('name', 'FONT')
    curve.body, curve.font, curve.size, curve.extrude, curve.bevel_depth = char, font, 2.15, 0.08, 0.012
    curve.align_y, curve.resolution_u, curve.bevel_resolution = 'CENTER', 5, 1
    text = bpy.data.objects.new('name', curve)
    bpy.context.scene.collection.objects.link(text)
    bpy.context.view_layer.update()
    bm = bmesh.new()
    me = bpy.data.meshes.new_from_object(text.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    bpy.data.objects.remove(text)
    xs = [v.co.x for v in bm.verts]
    letters.append((bm, min(xs), max(xs) - min(xs)))
GAP = 0.44
wide = sum(l[2] for l in letters) + GAP * 9
x = -4.3 - wide / 2
print('NAME', round(x, 2), round(x + wide, 2))
fine.box('paint.night', (-4.3, NAME_Y, FRONT + 0.15), (wide + 0.7, 1.86, 0.08), bevel=0.01, segments=1)  # a dark board, so it reads from the yard
for y in (NAME_Y - 0.5, NAME_Y + 0.45):
    fine.box('iron', (-4.3, y, FRONT + 0.2), (wide + 0.5, 0.07, 0.07), bevel=0.01, segments=1)
for k, (bm, left, w) in enumerate(letters):
    fine.place(bm, f'paint.{RAINBOW[k % 7]}', (x - left, NAME_Y, FRONT + 0.36), (0, 0, 0), 30)
    for y in (NAME_Y - 0.5, NAME_Y + 0.45):
        fine.box('iron', (x + w / 2, y, FRONT + 0.1), (0.05, 0.05, 0.2), bevel=0)
    x += w + GAP

# the gate: two leaves on a rail. They are apart, so the game can slide them
for s, name in ((-1, 'leaf_l'), (1, 'leaf_r')):
    leaf = Part(name)
    z = FRONT + 0.24
    leaf.box('paint.green', (s * 0.96, 2.1, z), (1.9, 4.2, 0.06), bevel=0.01)
    for y in (0.12, 1.42, 2.76, 4.08):
        leaf.box('paint.green', (s * 0.96, y, z + 0.05), (1.9, 0.16, 0.06), bevel=0.012, segments=1)
    for x in (0.09, 1.83):
        leaf.box('paint.green', (s * x, 2.1, z + 0.05), (0.15, 4.2, 0.06), bevel=0.012, segments=1)
    for y in (0.77, 2.09, 3.42):
        bar_between(leaf, 'paint.green', (s * 0.16, y - 0.52, z + 0.05), (s * 1.76, y + 0.52, z + 0.05), 0.09, 0.03)
    leaf.box('steel.steel', (s * 0.25, 1.25, z + 0.13), (0.05, 0.42, 0.05), bevel=0.01)
    for x in (0.35, 1.55):
        leaf.box('iron', (s * x, 4.28, z), (0.1, 0.34, 0.05), bevel=0.01, segments=1)
        leaf.rod('iron', (s * x, 4.44, z), 0.1, 0.06, (PI / 2, 0, 0), 20)
fine.box('iron', (0, 4.34, FRONT + 0.2), (8.2, 0.1, 0.05), bevel=0.01, segments=1)
for s in (-1, 1):  # the thickness of the wall beside the way in
    fine.box('concrete', (s * 1.82, 2.08, 9.3), (0.14, 4.16, 0.7), bevel=0.02, segments=1)
    for y in range(6):  # black and yellow, chipped
        fine.box('paint.yellow' if y % 2 else 'paint.dark', (s * 2.03, 0.18 + y * 0.3, FRONT + 0.03), (0.3, 0.29, 0.05), bevel=0.004, segments=1)
fine.box('concrete', (0, 4.18, 9.3), (3.9, 0.12, 0.7), bevel=0.02, segments=1)
fine.box('concrete', (0, -0.02, 9.6), (3.8, 0.06, 1.3), bevel=0.02, segments=1)
# a lamp over it, on a bent arm
fine.pipe('paint.green', [(0, 4.85, FRONT), (0, 5.2, FRONT + 0.5), (0, 5.2, FRONT + 1.15), (0, 5.0, FRONT + 1.15)], 0.03, 0.2, 10)
LAMP = (0, 4.72, FRONT + 1.15)
for mat, k in (('paint.green', 1.0), ('paint.white', 0.96)):
    r = 0.38 * k
    fine.lathe(mat, LAMP, [(r, 0), (r * 0.94, 0.1), (r * 0.6, 0.21), (r * 0.26, 0.27), (0, 0.3)], sides=36)
fine.lathe('glow', LAMP, [(0, 0), (0.08, 0.02), (0.1, 0.1), (0, 0.16)], sides=16)

# ---------------------------------------------------------------- wires, and what was left lying in the yard
poles = ((25.5, 27), (38, 30))
for x, z in poles:
    lean = R.uniform(-0.02, 0.02)
    fine.rod('wood', (x, 4.4, z), 0.13, 8.9, (0, 0, lean), 12)
    for y in (7.5, 8.2):
        fine.box('wood', (x, y, z), (1.9, 0.1, 0.1), bevel=0.01, segments=1)
        for dx in (-0.8, -0.35, 0.35, 0.8):
            fine.rod('paint.white', (x + dx, y + 0.13, z), 0.04, 0.14, sides=8)


def wire(a, b, sag):
    a, b = Vector(a), Vector(b)
    fine.pipe('paint.dark', [a.lerp(b, t / 14) - Vector((0, sag * 4 * (t / 14) * (1 - t / 14), 0)) for t in range(15)], 0.016, 0.01, 4)


for dx in (-0.8, -0.35, 0.35, 0.8):
    wire((poles[0][0] + dx, 8.4, poles[0][1]), (poles[1][0] + dx, 8.4, poles[1][1]), 0.7)
for dx in (-0.35, 0.35):
    wire((poles[0][0] + dx, 7.7, poles[0][1]), (E2 - 0.4, 9.6 + dx, FRONT + 0.2), 0.7)

for x, z, c, lie in ((-3.1, 12.3, 'red', 0), (-3.8, 12.7, 'dark', 0), (-3.0, 13.1, 'blue', 0), (3.4, 14.2, 'yellow', 1), (18.6, 9.4, 'violet', 0), (19.3, 9.0, 'dark', 0),
                     (19.0, 10.1, 'yellow', 0), (21.6, 9.6, 'lime', 0), (22.3, 9.9, 'flame', 0), (-15.2, 4.4, 'blue', 0), (-15.7, 3.7, 'dark', 0), (-16.4, 6.2, 'red', 1)):
    rot = (PI / 2, R.uniform(0, 3), 0) if lie else (0, R.uniform(0, 3), 0)
    y = 0.3 if lie else 0.45
    fine.lathe(f'paint.{c}', (x, y, z), [(0, -0.44), (0.27, -0.44)] + [(0.29, -0.42 + 0.14 * k) for k in range(7)] + [(0.27, 0.44), (0.27, 0.41), (0, 0.41)], rot, 32)
    if not lie:
        for h in (0.02, 0.3, 0.6, 0.88):
            fine.ring(f'paint.{c}', (x, h, z), 0.29, 0.016, sides=32, tube=6)


def pallet(x, z, turn, bags, seed):
    m = Matrix.Rotation(turn, 4, 'Y')
    for k in range(7):
        p = m @ Vector((-0.54 + k * 0.18, 0.14, 0))
        fine.box('wood', (x + p.x, 0.14, z + p.z), (0.12, 0.022, 0.9), (0, turn, 0), 0.004, 1)
    for k in (-0.4, 0, 0.4):
        p = m @ Vector((0, 0, k))
        fine.box('wood', (x + p.x, 0.07, z + p.z), (1.2, 0.1, 0.09), (0, turn, 0), 0.006, 1)
    for k in range(bags):
        p = m @ Vector((-0.27 if k % 2 else 0.27, 0, 0.02))
        fine.sack((x + p.x, 0.25 + (k // 2) * 0.15, z + p.z), (0.52, 0.17, 0.82), turn, seed=seed + k)


pallet(-6.6, 12.6, 0.12, 8, 60)
pallet(-8.4, 12.9, -0.1, 4, 80)
pallet(20.4, 6.2, 0.05, 6, 90)
pallet(-15.0, 0.6, 0.7, 0, 0)
for x, z, r, h, c, s in ((-1.25, 10.6, 0.42, 0.05, 'red', 3), (-0.7, 10.8, 0.4, 0.045, 'flame', 8), (-0.2, 10.6, 0.45, 0.05, 'yellow', 5), (0.25, 10.85, 0.4, 0.05, 'lime', 9),
                         (0.65, 10.6, 0.5, 0.05, 'blue', 4), (1.1, 10.8, 0.36, 0.045, 'indigo', 10), (1.45, 10.55, 0.38, 0.045, 'violet', 11)):
    fine.heap(f'powder.{c}', (x, 0, z), r, h, s)  # it leaks out from under the gate
for x, z, r, h, s in ((2.9, 17.2, 0.75, 0.75, 6), (6.2, 17.6, 0.95, 0.6, 7), (-15.8, 9.6, 1.0, 0.55, 12)):
    fine.heap('concrete', (x, 0, z), r, h, s)

# weeds along the walls and in the cracks
bm = bmesh.new()


def tuft(x, z, n, tall):
    for _ in range(n):
        a, h, w = R.uniform(0, 2 * PI), tall * R.uniform(0.4, 1), R.uniform(0.012, 0.026)
        px, pz = x + R.gauss(0, 0.12), z + R.gauss(0, 0.12)
        c, s = math.cos(a), math.sin(a)
        lean = h * R.uniform(0.1, 0.55)
        p = [(px - s * w, 0, pz + c * w), (px + s * w, 0, pz - c * w), (px + c * lean * 0.4 + s * w * 0.7, h * 0.65, pz + s * lean * 0.4 - c * w * 0.7), (px + c * lean, h, pz + s * lean)]
        bm.faces.new([bm.verts.new(q) for q in p])


for x0, x1, z in ((-11.2, -4.4, 11.65), (2.4, 21.0, 16.75)):
    x = x0
    while x < x1:
        tuft(x, z + R.uniform(0, 0.25), R.randint(5, 16), R.uniform(0.25, 0.75))
        x += R.uniform(0.25, 1.3)
z = 9.0
while z > -21:
    tuft(-13.95 - R.uniform(0, 0.25), z, R.randint(5, 16), R.uniform(0.25, 0.8))
    z -= R.uniform(0.25, 1.1)
for k in range(2300):  # more of it where people walk
    x, z = (R.uniform(-26, -13.9), R.uniform(-42, 18)) if k % 3 == 0 else (R.uniform(-41, 41), R.uniform(-43, 56))
    if (-14.2 < x < 21.8 and -41 < z < 17) or (abs(x + 18) < 0.8 and -20 < z < 11):
        continue
    if abs(x) > 1.6 or R.random() < 0.35:
        tuft(x, z, R.randint(4, 14), R.uniform(0.12, 0.6))
fine.place(bm, 'grass.weed', (0, 0, 0), (0, 0, 0), 180)

# bushes that nobody has cut for years, and ivy on the corner
leaves = bmesh.new()
for x, z, r in ((-23.5, 13, 1.1), (-25, 11.4, 0.8), (-22.4, -4.5, 1.2), (-24, -6.2, 0.9), (-21.8, -17, 1.0), (-13.4, -36, 1.0), (-16, -41, 1.3), (24.6, 19, 1.0), (27, 17.6, 1.3), (-31, 24, 1.4), (30, 6, 1.4), (19.6, -26, 1.1)):
    for _ in range(int(330 * r * r)):
        d = Vector((R.gauss(0, 1), abs(R.gauss(0, 0.8)), R.gauss(0, 1))).normalized()
        k = r * R.uniform(0.72, 1.05) * (1 + 0.25 * math.sin(d.x * 5 + z) * math.cos(d.z * 4 + x))
        leaf_on(leaves, R, (x + d.x * k, d.y * k * 0.95 + 0.05, z + d.z * k), d, 0.1)
    fine.lathe('grass.hedge', (x, 0, z), [(r * 0.62, 0), (r * 0.74, r * 0.3), (r * 0.55, r * 0.6), (0, r * 0.75)], sides=14)
for z0, tall in ((8.2, 5.2), (-3.4, 3.8), (-12, 4.6), (-19.6, 5.6)):
    for _ in range(420):
        y = R.uniform(0, 1) ** 1.4 * tall
        leaf_on(leaves, R, (W - 0.38, y + 0.3, z0 + R.gauss(0, 0.5) * (1.15 - y / tall)), (-1, 0, 0), 0.095)
fine.place(leaves, 'grass.leaf', (0, 0, 0), (0, 0, 0), 180)

# a broken wall around the yard
for s in (-1, 1):
    z = -43.0
    while z < 58:
        h = 2.3 + R.uniform(-0.12, 0.1) - (R.random() < 0.18) * R.uniform(0.6, 1.3)
        big.box('brick', (s * 43, h / 2, z + 2), (0.36, h, 4), bevel=0)
        fine.box('concrete', (s * 43, 1.35, z), (0.6, 2.7, 0.6), bevel=0.03, segments=1)
        z += 4
for k in range(21):
    x = -41 + k * 4.1
    h = 2.3 + R.uniform(-0.12, 0.1) - (R.random() < 0.2) * R.uniform(0.5, 1.1)
    big.box('brick', (x, h / 2, -44.6), (4.1, h, 0.36), bevel=0)
    fine.box('concrete', (x - 2, 1.35, -44.6), (0.6, 2.7, 0.6), bevel=0.03, segments=1)

# ================================================================ put together
objects = {p.name: p.join() for p in Part.all}
bm = bmesh.new()
bm.from_mesh(objects['big'].data)
# nobody sees what lies under the ground, behind the buildings or inside the hall
gone = []
for f in bm.faces:
    c, n = f.calc_center_median(), f.normal
    if (n.y > 0.9 and c.z > 3) or c.z < -0.01 or (n.z < -0.5 and c.z < 3) or (n.x > 0.9 and c.x < 3):
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(objects['big'].data)
bm.free()


add_points(objects['fine'], 1.3)
for n in ('leaf_l', 'leaf_r', 'ways'):
    add_points(objects[n], 0.4)
print('TRIANGLES', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objects.items()})

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.world = bpy.data.worlds.new('dusk')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']
sky.inputs[0].default_value, sky.inputs[1].default_value = (0.62, 0.72, 0.9, 1), 0.38


def light(name, kind, place, energy, colour, **more):
    l = bpy.data.lights.new(name, kind)
    l.energy, l.color = energy, colour
    for k, v in more.items():
        setattr(l, k, v)
    o = bpy.data.objects.new(name, l)
    o.location = at(*place)
    scene.collection.objects.link(o)
    return o


sun = light('sun', 'SUN', (0, 30, 0), 1.7, (1, 0.87, 0.72), angle=0.04)
sun.rotation_euler = (at(0.7, -0.8, -0.5)).to_track_quat('-Z', 'Y').to_euler()  # from the left; the garden has the same one
light('gate', 'POINT', (LAMP[0], LAMP[1] - 0.12, LAMP[2]), 260, srgb('#ffcf96')[:3], shadow_soft_size=0.1)
light('attic', 'POINT', (AT[0], AT[1], AT[2] + 1.0), 60, srgb('#ffcf96')[:3], shadow_soft_size=0.5)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
cam.data.lens_unit, cam.data.sensor_fit, cam.data.angle = 'FOV', 'VERTICAL', math.radians(52)
scene.collection.objects.link(cam)
scene.camera = cam
scene.view_settings.view_transform = 'AgX'


def look(eye, target):
    cam.location = at(*eye)
    cam.rotation_euler = (at(*target) - at(*eye)).to_track_quat('-Z', 'Y').to_euler()


args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if 'preview' in args:
    scene.cycles.samples, scene.cycles.use_denoising = 14, True
    scene.render.resolution_x, scene.render.resolution_y = 960, 540
    for name, eye, target in (('far', (3, 5.5, 47), (3.4, 10, 0)), ('mid', (-6, 2.6, 25), (0, 4.6, 9))):
        look(eye, target)
        scene.render.filepath = os.path.join(ROOT, '.playwright-mcp', f'outside-{name}.png')
        bpy.ops.render.render(write_still=True)

OUT = os.path.join(ROOT, 'tools', 'blender', 'out')
if 'bake' in args:
    os.makedirs(OUT, exist_ok=True)
    scene.cycles.samples = 16 if 'draft' in args else 48
    scene.cycles.use_adaptive_sampling = False
    for m in bpy.data.materials:  # metal has no diffuse light of its own to store
        b = m.node_tree.nodes['Principled BSDF']
        for l in list(b.inputs['Metallic'].links):
            m.node_tree.links.remove(l)
        b.inputs['Metallic'].default_value = 0

    side = 3072
    img = bpy.data.images.new('light', side, side, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    o = objects['big']
    o.data.uv_layers.new(name='Light')
    o.data.uv_layers.active = o.data.uv_layers['Light']
    choose(o)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=0.003, scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    for f in o.data.polygons:  # the ground is large and plain: it gets a smaller share of the picture
        if abs(f.center.z) < 0.01:
            for l in f.loop_indices:
                o.data.uv_layers['Light'].data[l].uv *= 0.75
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(margin=0.003, rotate=True, scale=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.data.uv_layers['UVMap'].active_render = True
    for m in o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = img
        m.node_tree.nodes.active = n
    objects['ways'].hide_render = True  # it is thin air at its edges, so it must not darken the grass below
    bpy.ops.object.bake(target='IMAGE_TEXTURES', margin=8, use_clear=True, **BAKE)
    objects['ways'].hide_render = False
    px = np.empty(side * side * 4, np.float32)
    img.pixels.foreach_get(px)
    np.save(os.path.join(OUT, 'outside.npy'), px.reshape(side, side, 4)[::-1, :, :3])

    for name in ('fine', 'leaf_l', 'leaf_r', 'ways'):
        bake_points(objects[name])
    vary(objects['fine'])
    fade(objects['ways'])

    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'outside.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=16,
                              export_draco_normal_quantization=9, export_draco_texcoord_quantization=15, export_draco_color_quantization=10)
    sys.exit(0)  # the saved file keeps its real materials
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tools', 'blender', 'outside.blend'), compress=True)
