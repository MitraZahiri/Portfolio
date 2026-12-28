"""Builds the whole factory as it is seen from the yard, before anyone goes in.

blender -b --factory-startup -t 8 -P tools/blender/outside.py -- [preview] [bake]
Uses the same coordinates as the grey room: its front wall stands at z = 9, and the gate is in that wall.
Writes tools/blender/outside.blend, which can be opened and changed by hand.
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import BAKE, RANGE, ROOT, Part, add_points, at, bake_points, bar_between, choose, crown_shade, fade, path, shuffle, srgb, tube_between  # noqa: E402

PI = math.pi
PLAN = json.load(open(os.path.join(ROOT, 'src', 'garden.json')))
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
for x, z, wide, deep in ((9, 39.15, 110, 59.7), (-28.3, -5.85, 35.4, 30.3), (37.3, -5.85, 53.4, 30.3), (-28.9, -33, 34.2, 24), (40.8, -33, 46.4, 24), (2.65, -43, 28.9, 4)):
    big.box('ground', (x, -0.15, z), (wide, 0.3, deep), bevel=0)
for x in (-1.0, 1.0):  # rails that run in under the gate
    fine.box('steel.steel', (x * 0.72, 0.035, 34), (0.07, 0.09, 49), bevel=0.012, segments=1)
for i in range(58):
    fine.box('wood', (R.uniform(-0.05, 0.05), 0.012, 10.4 + i * 0.84), (2.3, 0.05, 0.24), (0, R.uniform(-0.03, 0.03), 0), 0.015, 1)

# where feet have gone: out of the gate, round the corner and along the wall to the garden
ways = Part('ways')
path(ways, 'earth', [(0, 10.3), (-0.5, 14.5), (-5, 17.2), (-13, 16.4), (-18, 11), (-18.2, -10), (-17.6, -22), (-15, -27), (-11.5, -27)], 0.85, R)
path(ways, 'earth', [(0.3, 13), (0.6, 22), (0.2, 40), (0, 60)], 1.5, R, 0.006)
path(ways, 'earth', [(0.6, 20), (10, 23.5), (24, 27), (35, 27), (35, 21)], 1.1, R, 0.01)
path(ways, 'earth', [(9, 23), (15.5, 17), (16.2, 9), (16.2, 4)], 0.9, R, 0.008)
path(ways, 'earth', [(15.6, 9), (13, 7), (11.2, 6.5)], 0.6, R, 0.012)

# ---------------------------------------------------------------- three buildings of brick, joined to one L
# On the left the paint house (the grey room is inside, and this is the way in), then a low wing with glass
# on its roof, and on the right the great hall, which comes forward. Its doors are still locked.
W, E = -11.4, 10.6          # the paint house
WING, HX0, HX1 = 3.0, 26.0, 44.0  # the face of the wing; the two sides of the great hall
HZ0, HZ1 = -14.0, 20.0
BACK = -20.4
LOW, EAVE, RIDGE = 6.7, 9.6, 14.8
RAINBOW = ('red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet')
BRICK, STONE, ROOF = 'redbrick', 'stone', 'roof'
MID = (HX0 + HX1) / 2


def pillar(x, z, top, wide=1.0, cap=True):
    """A corner of stone that stands a little higher than the wall"""
    fine.box(STONE, (x, top / 2, z), (wide, top, wide), bevel=0.05)
    fine.box(STONE, (x, 0.3, z), (wide + 0.22, 0.62, wide + 0.22), bevel=0.05)
    if cap:
        fine.box(STONE, (x, top + 0.1, z), (wide + 0.36, 0.24, wide + 0.36), bevel=0.05)
        fine.box(STONE, (x, top + 0.36, z), (wide + 0.14, 0.34, wide + 0.14), bevel=0.06)
        fine.box(ROOF, (x, top + 0.58, z), (wide + 0.3, 0.12, wide + 0.3), bevel=0.02)


def on(side, x, z):
    """Writes on a wall that faces +z, +x or -x: along it, up, out of it"""
    if side == 'z':
        return lambda u, y, d: (x + u, y, z + d), lambda a, h, t: (a, h, t)
    s = 1 if side == 'x' else -1
    return lambda u, y, d: (x + s * d, y, z - s * u), lambda a, h, t: (t, h, a)


def arched_door(x, z, wide, high, side='z', colour='green'):
    """Two old leaves under a round arch of stone. high: up to the top of the arch"""
    at_, size = on(side, x, z)
    half, rise = wide / 2, wide * 0.3
    r = (half * half + rise * rise) / (2 * rise)
    spring, cy = high - rise, high - r
    span = math.asin(half / r)
    curve = lambda u, more=0.0: cy + math.sqrt(max((r + more) ** 2 - u * u, 0))
    n = 12
    boards = n * 2
    for k in range(boards):  # upright boards
        u0, u1 = -half + wide * k / boards, -half + wide * (k + 1) / boards
        top = min(curve(u0), curve(u1))
        fine.box(f'paint.{colour}', at_((u0 + u1) / 2, top / 2 + 0.02, 0.05), size(wide / boards - 0.012, top, 0.07), bevel=0.008, segments=1)
    for s in (-1, 1):
        for y in (0.32, spring * 0.52, spring - 0.12):
            fine.box(f'paint.{colour}', at_(s * half / 2, y, 0.11), size(half - 0.1, 0.17, 0.05), bevel=0.01, segments=1)
            fine.box('iron', at_(s * (half - 0.35), y, 0.145), size(0.62, 0.06, 0.02), bevel=0.004, segments=1)
        fine.box('steel.steel', at_(s * 0.16, 1.2, 0.15), size(0.05, 0.36, 0.06), bevel=0.01, segments=1)
        for k in range(int(spring / 0.42) + 1):  # stones up the side, one long, one short
            w = 0.5 if k % 2 else 0.34
            fine.box(STONE, at_(s * (half + w / 2 - 0.04), 0.21 + k * 0.42, 0.09), size(w, 0.405, 0.3), bevel=0.02, segments=1)
    fine.box('paint.dark', at_(0, spring / 2, 0.095), size(0.03, spring + rise, 0.02), bevel=0)
    fine.box('iron', at_(0.05, 1.5, 0.15), size(0.5, 0.05, 0.05), bevel=0.008, segments=1)  # the bar, and its lock
    fine.box('steel.brass', at_(0, 1.4, 0.19), size(0.15, 0.17, 0.07), bevel=0.02, segments=1)
    stones = 11
    for k in range(stones):
        a = -span + 2 * span * (k + 0.5) / stones
        long = 0.5 if k == stones // 2 else 0.38
        m = r + long / 2 - 0.03
        turn = -a if side == 'z' else 0
        rot = (0, 0, turn) if side == 'z' else ((-a if side == 'x' else a), 0, 0)
        fine.box(STONE, at_(math.sin(a) * m, cy + math.cos(a) * m, 0.1), size(2 * span * (r + long / 2) / stones - 0.012, long, 0.32), rot, 0.02, 1)
    fine.box(STONE, at_(0, 0.05, 0.35), size(wide + 0.9, 0.16, 0.9), bevel=0.03, segments=1)


def small_door(x, z, side, colour):
    at_, size = on(side, x, z)
    fine.box(f'paint.{colour}', at_(0, 1.3, 0.06), size(1.3, 2.5, 0.08), bevel=0.015, segments=1)
    for y, h in ((0.62, 0.8), (1.75, 1.1)):
        for u in (-0.3, 0.3):
            fine.box(f'paint.{colour}', at_(u, y, 0.11), size(0.48, h, 0.04), bevel=0.015, segments=1)
    for s in (-1, 1):
        fine.box(STONE, at_(s * 0.79, 1.3, 0.08), size(0.28, 2.6, 0.26), bevel=0.02, segments=1)
    fine.box(STONE, at_(0, 2.72, 0.1), size(2.1, 0.34, 0.34), bevel=0.03, segments=1)
    fine.box(STONE, at_(0, 0.05, 0.3), size(1.9, 0.16, 0.8), bevel=0.03, segments=1)
    fine.lathe('steel.brass', at_(0.5, 1.22, 0.16), [(0, -0.05), (0.045, -0.03), (0.045, 0.03), (0, 0.05)], sides=14)


def pane(x, y, z, w, h, side='z', cols=4, rows=4, lit=0.0):
    """A window with a stone above and below it"""
    window(x, y, z, w, h, side, cols, rows, lit, False)
    at_, size = on(side, x, z)
    fine.box(STONE, at_(0, y + h / 2 + 0.2, 0.06), size(w + 0.5, 0.36, 0.26), bevel=0.03, segments=1)
    fine.box(STONE, at_(0, y - h / 2 - 0.12, 0.11), size(w + 0.4, 0.2, 0.36), bevel=0.03, segments=1)
    for s in (-1, 1):
        fine.box(BRICK, at_(s * (w / 2 + 0.13), y, 0.03), size(0.24, h, 0.1), bevel=0.01, segments=1)


def courses(a, b, side, y=0.0):
    """The foot of a wall, and a band of stone under its roof. a, b: from and to, along it"""
    (x0, z0), (x1, z1) = a, b
    out = {'z': (0, 0.06), 'x': (0.06, 0), '-x': (-0.06, 0)}[side]
    x, z = (x0 + x1) / 2 + out[0], (z0 + z1) / 2 + out[1]
    along = abs(x1 - x0) + abs(z1 - z0)
    size = (lambda h, t: (along, h, t)) if side == 'z' else (lambda h, t: (t, h, along))
    return x, z, size


# --- the paint house
for x0, x1, foot in ((W, -1.8, 0), (-1.8, 1.8, 4.15), (1.8, E, 0)):
    prism(big, BRICK, [(x0, foot), (x1, foot), (x1, LOW), (x0, LOW)], 9.16, FRONT)
big.box(BRICK, (W + 0.2, LOW / 2, (FRONT + BACK) / 2), (0.4, LOW, FRONT - BACK), bevel=0)
big.box(BRICK, (E - 0.2, LOW / 2, (FRONT + WING) / 2), (0.4, LOW, FRONT - WING), bevel=0)
# --- the wing
prism(big, BRICK, [(E, 0), (HX0, 0), (HX0, LOW), (E, LOW)], WING - 0.4, WING)
big.box(BRICK, ((17.4 + HX0) / 2, LOW / 2, BACK + 0.2), (HX0 - 17.4, LOW, 0.4), bevel=0)
big.box(BRICK, (HX0 - 0.2, LOW / 2, (BACK + HZ0) / 2), (0.4, LOW, HZ0 - BACK), bevel=0)
# one flat roof over both
for x0, x1, z1 in ((W, E, FRONT), (E, HX0, WING)):
    big.box(ROOF, ((x0 + x1) / 2, LOW + 0.02, (z1 + BACK) / 2), (x1 - x0, 0.2, z1 - BACK), bevel=0)
for a, b, side in (((W, FRONT), (E, FRONT), 'z'), ((W, FRONT), (W, BACK), '-x'), ((E, FRONT), (E, WING), 'x'), ((E, WING), (HX0, WING), 'z')):
    x, z, size = courses(a, b, side)
    fine.box(STONE, (x, LOW + 0.14, z), size(0.3, 0.62), bevel=0.04, segments=1)
    fine.box(STONE, (x, LOW - 0.36, z), size(0.16, 0.2), bevel=0.03, segments=1)
    if side == 'z' and a[0] == W:  # not across the gate
        for x0, x1 in ((W, -2.3), (2.3, E)):
            fine.box(STONE, ((x0 + x1) / 2, 0.26, z), (x1 - x0, 0.54, 0.24), bevel=0.04, segments=1)
    else:
        fine.box(STONE, (x, 0.26, z), size(0.54, 0.24), bevel=0.04, segments=1)
for x, z in ((W + 0.1, FRONT - 0.1), (E - 0.1, FRONT - 0.1), (W + 0.1, BACK + 0.4)):
    pillar(x, z, 7.3, 1.05)
for z in (2.1, -5.4, -12.9):
    pillar(W, z, LOW - 0.2, 0.7, False)
pane(-6.9, 3.0, FRONT, 2.7, 2.3, cols=5, lit=0.25)
pane(6.4, 3.0, FRONT, 2.7, 2.3, cols=5)
for z in (5.7, -1.6, -9.1, -16.6):
    pane(W, 3.4, z, 3.0, 2.2, '-x', 6, 4)
small_door(E, 6.5, 'x', 'blue')
arched_door(16.2, WING, 3.3, 3.9)
pane(22.2, 3.3, WING, 2.5, 2.1, cols=5, lit=0.2)
fine.pipe('iron', [(12.2, LOW - 0.2, WING + 0.2), (12.2, 0.3, WING + 0.2)], 0.07, 0.1, 10, collars=1.6)
fine.pipe('iron', [(-3.9, LOW - 0.2, FRONT + 0.2), (-3.9, 0.3, FRONT + 0.2)], 0.07, 0.1, 10, collars=1.6)

# the glass on the roof: three wedges that look to the front
TEETH = [(1.0, 0), (9.4, 0), (17.8, 0)]
for x0, _ in TEETH:
    x1, z1, z0, y0, y1 = x0 + 7.4, 1.6, -6.4, LOW + 0.1, LOW + 4.3
    for x in (x0, x1):
        prism_x(big, ROOF, [(z1, y0), (z1, y0 + 0.5), (z0, y1), (z0, y0)], x - 0.08, x + 0.08)
    big.box(ROOF, ((x0 + x1) / 2, (y0 + y1) / 2, z0), (x1 - x0, y1 - y0, 0.16), bevel=0)
    slope = Vector((0, y1 - y0 - 0.5, z0 - z1))
    long, lean = slope.length, math.atan2(slope.y, -slope.z)
    base = Vector((0, y0 + 0.5, z1))
    fine.box('iron', ((x0 + x1) / 2, y0 + 0.27, z1), (x1 - x0, 0.5, 0.14), bevel=0.01, segments=1)
    cols, rows = 8, 6
    for i in range(cols):
        for j in range(rows):
            if R.random() < 0.05:
                continue
            p = base + slope * ((j + 0.5) / rows)
            fine.box('lens.teal' if R.random() > 0.06 else 'glow', (x0 + (i + 0.5) * (x1 - x0) / cols, p.y, p.z), ((x1 - x0) / cols - 0.03, 0.03, long / rows - 0.03), (lean, 0, 0), 0)
    for i in range(cols + 1):
        p = base + slope * 0.5
        fine.box('steel.steel', (x0 + i * (x1 - x0) / cols, p.y + 0.03, p.z), (0.07 if i % 4 else 0.13, 0.09, long), (lean, 0, 0), 0)
    for j in range(rows + 1):
        p = base + slope * (j / rows)
        fine.box('steel.steel', ((x0 + x1) / 2, p.y + 0.02, p.z), (x1 - x0, 0.08, 0.07), (lean, 0, 0), 0)
    fine.box('iron', ((x0 + x1) / 2, y1 + 0.05, z0), (x1 - x0 + 0.3, 0.14, 0.34), bevel=0.01, segments=1)

# --- the great hall
prism(big, BRICK, [(HX0, 0), (HX1, 0), (HX1, EAVE), (MID, RIDGE), (HX0, EAVE)], HZ0, HZ1)
pitch = (RIDGE - EAVE) / (MID - HX0)
for s in (-1, 1):
    a, b = (MID + s * 9.5, EAVE - 0.5 * pitch + 0.14), (MID, RIDGE + 0.14)
    sheet(big, ROOF, a, b, HZ0 - 0.4, HZ1 + 0.5, 0.2)
    sheet(fine, STONE, (a[0], a[1] - 0.12), (b[0], b[1] - 0.12), HZ1 + 0.1, HZ1 + 0.52, 0.42)
    fine.pipe('iron', [(MID + s * 9.6, EAVE - 0.3, HZ1), (MID + s * 9.6, EAVE - 0.3, HZ0)], 0.1, 0.1, 10, collars=3)
fine.rod('iron', (MID, RIDGE + 0.24, (HZ0 + HZ1) / 2), 0.15, HZ1 - HZ0 + 0.9, (PI / 2, 0, 0), 12)
for x in (HX0, HX1):
    for z in (HZ1 - 0.1, HZ0 + 0.1):
        pillar(x, z, EAVE + 0.9, 1.5)
    side = '-x' if x == HX0 else 'x'
    x_, z_, size = courses((x, HZ1), (x, HZ0), side)
    fine.box(STONE, (x_, 0.3, z_), size(0.62, 0.26), bevel=0.04, segments=1)
    fine.box(STONE, (x_, EAVE - 0.5, z_), size(0.24, 0.24), bevel=0.03, segments=1)
    for z in (13.6, 8.0) if x == HX0 else (15.4, 10.2, 5.0, -5.0, -10.2):
        pane(x, 5.4, z, 3.0, 2.7, side, 5, 4, 0.12)
for u0, u1 in ((HX0, 31.4), (38.6, HX1)):
    fine.box(STONE, ((u0 + u1) / 2, 0.3, HZ1 + 0.06), (u1 - u0, 0.62, 0.26), bevel=0.04, segments=1)
arched_door(HX1, 0.0, 3.4, 4.4, 'x')
arched_door(HX0, 17.0, 2.4, 3.4, '-x')
arched_door(MID, HZ1, 5.2, 5.6)
# the long lantern on the ridge
prism(big, ROOF, [(MID - 2.0, RIDGE - 1.0), (MID + 2.0, RIDGE - 1.0), (MID + 2.0, RIDGE + 0.9), (MID, RIDGE + 1.95), (MID - 2.0, RIDGE + 0.9)], -1.0, 14.0)
for s in (-1, 1):
    window(MID + s * 2.0, RIDGE + 0.32, 6.5, 14.2, 0.95, 'x' if s > 0 else '-x', 20, 1, 0.1, False)
    lean = math.atan2(1.05, 2.0)
    fine.box(ROOF, (MID + s * 1.08, RIDGE + 1.5, 6.5), (2.5, 0.12, 15.8), (0, 0, -s * lean), 0.01, 1)
window(MID, RIDGE + 0.42, 14.02, 2.6, 0.9, 'z', 4, 1, 0, False)
# the small tower behind it, with two vents
big.box(BRICK, (MID, RIDGE + 1.1, -7.5), (4.4, 4.6, 4.6), bevel=0)
fine.box(STONE, (MID, RIDGE + 3.45, -7.5), (4.9, 0.26, 5.1), bevel=0.04, segments=1)
pane(MID, RIDGE + 1.9, -5.2, 2.0, 1.4, cols=4, rows=3)
for x in (MID - 1.0, MID + 1.0):
    fine.lathe('steel.steel', (x, RIDGE + 3.5, -7.5), [(0.5, 0), (0.42, 0.3), (0.42, 1.3), (0.72, 1.5), (0.78, 2.1), (0.72, 2.7), (0.45, 2.9), (0.45, 3.2), (0.6, 3.3), (0.6, 3.5), (0, 3.6)], sides=32)

# the clock in the gable
AT = (MID, 11.75, HZ1)
fine.rod(STONE, AT, 1.42, 0.4, (PI / 2, 0, 0), 56, 0.05)
fine.rod('glow', (AT[0], AT[1], AT[2] + 0.17), 1.14, 0.1, (PI / 2, 0, 0), 56, 0.005)
fine.ring('iron', (AT[0], AT[1], AT[2] + 0.23), 1.14, 0.06, (PI / 2, 0, 0), 56, 8)
for k in range(12):
    a = PI * k / 6
    fine.box('paint.night', (AT[0] + math.sin(a) * 0.93, AT[1] + math.cos(a) * 0.93, AT[2] + 0.24), (0.08 if k % 3 else 0.12, 0.24 if k % 3 else 0.32, 0.03), (0, 0, -a), 0)
for a, long, w in ((-0.95, 0.62, 0.1), (0.95, 0.88, 0.07)):  # ten past ten, for ever
    fine.box('paint.night', (AT[0] + math.sin(a) * long * 0.42, AT[1] + math.cos(a) * long * 0.42, AT[2] + 0.27), (w, long, 0.03), (0, 0, -a), 0)

# --- three tall chimneys behind them
STACKS = ((13.6, -15.5), (19.4, -16.0), (25.2, -16.5))
for x, z in STACKS:
    fine.box(BRICK, (x, 5.0, z), (3.9, 7.0, 3.9), bevel=0.04)
    fine.box(STONE, (x, 8.6, z), (4.2, 0.3, 4.2), bevel=0.05)
    r = lambda y: 1.62 - 0.6 * (y - 8.6) / 19
    fine.lathe(BRICK, (x, 0, z), [(r(8.7), 8.7)] + [(r(y), y) for y in np.linspace(9.5, 24.2, 12)], sides=48)
    fine.lathe('paint.white', (x, 0, z), [(r(24.2) + 0.02, 24.2), (r(26.2) + 0.02, 26.2)], sides=48)
    fine.lathe(BRICK, (x, 0, z), [(r(26.2), 26.2), (1.25, 26.45), (1.25, 27.0), (0.78, 27.0), (0.78, 25), (0, 25)], sides=48)
    for y in (12, 16, 20):
        fine.ring('iron', (x, y, z), r(y) + 0.02, 0.045, sides=48, tube=6)
    for k in range(38):  # irons to climb up on
        y = 9.2 + k * 0.44
        fine.box('iron', (x, y, z + r(y) + 0.09), (0.4, 0.03, 0.16), bevel=0)

# ---------------------------------------------------------------- the names, on dark boards
font = bpy.data.fonts.load('C:/Windows/Fonts/BebasNeue-Regular.ttf')  # OFL


def sign(word, cx, y, z, size, gap, colours):
    letters = []
    for char in word:
        curve = bpy.data.curves.new('name', 'FONT')
        curve.body, curve.font, curve.size, curve.extrude, curve.bevel_depth = char, font, size, 0.05, 0.01
        curve.align_y, curve.resolution_u, curve.bevel_resolution = 'CENTER', 5, 1
        text = bpy.data.objects.new('name', curve)
        bpy.context.scene.collection.objects.link(text)
        bpy.context.view_layer.update()
        bm = bmesh.new()
        bm.from_mesh(bpy.data.meshes.new_from_object(text.evaluated_get(bpy.context.evaluated_depsgraph_get())))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bpy.data.objects.remove(text)
        xs = [v.co.x for v in bm.verts]
        letters.append((bm, min(xs), max(xs) - min(xs)))
    wide = sum(l[2] for l in letters) + gap * (len(word) - 1)
    print('NAME', word, round(wide, 2))
    fine.box('paint.night', (cx, y, z + 0.13), (wide + size * 0.6, size * 0.92, 0.1), bevel=0.01, segments=1)
    for s in (-1, 1):
        fine.box('iron', (cx, y + s * size * 0.48, z + 0.15), (wide + size * 0.66, 0.07, 0.16), bevel=0.01, segments=1)
    x = cx - wide / 2
    for k, (bm, left, w) in enumerate(letters):
        fine.place(bm, f'paint.{colours[k % len(colours)]}', (x - left, y, z + 0.24), (0, 0, 0), 30)
        x += w + gap


sign('MEETRAVANI', MID, 8.3, HZ1, 2.2, 0.42, ('cream',))
sign('COLOURS', 0, 5.65, FRONT, 1.25, 0.24, RAINBOW)  # seven letters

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
    for k in range(10):  # stones up the side
        w = 0.52 if k % 2 else 0.36
        fine.box(STONE, (s * (1.8 + w / 2), 0.21 + k * 0.42, FRONT + 0.04), (w, 0.405, 0.2), bevel=0.02, segments=1)
fine.box('concrete', (0, 4.18, 9.3), (3.9, 0.12, 0.7), bevel=0.02, segments=1)
for k in range(9):  # and over it
    fine.box(STONE, (-1.92 + k * 0.48, 4.7, FRONT + 0.05), (0.465, 0.62 if k == 4 else 0.5, 0.22), (0, 0, -(k - 4) * 0.03), 0.02, 1)
fine.box('concrete', (0, -0.02, 9.6), (3.8, 0.06, 1.3), bevel=0.02, segments=1)
# a lamp over it, on a bent arm
fine.pipe('paint.green', [(0, 6.35, FRONT), (0, 6.75, FRONT + 0.5), (0, 6.75, FRONT + 1.25), (0, 6.55, FRONT + 1.25)], 0.03, 0.2, 10)
LAMP = (0, 6.27, FRONT + 1.25)
for mat, k in (('paint.green', 1.0), ('paint.white', 0.96)):
    r = 0.38 * k
    fine.lathe(mat, LAMP, [(r, 0), (r * 0.94, 0.1), (r * 0.6, 0.21), (r * 0.26, 0.27), (0, 0.3)], sides=36)
fine.lathe('glow', LAMP, [(0, 0), (0.08, 0.02), (0.1, 0.1), (0, 0.16)], sides=16)

# ---------------------------------------------------------------- wires, and what was left lying in the yard
poles = ((-20, 22), (-36, 36))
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
    wire((poles[0][0] + dx, 7.7, poles[0][1]), (W + 0.6, 6.4 + dx * 0.5, FRONT + 0.2), 0.7)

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

# what grows here is planted by the game (src/plants.js); this is only what it takes from the light
shade = Part('shade')
for tree in PLAN['trees'][1:]:
    crown_shade(shade, R, *tree)
for x, z, r in PLAN['bushes']:
    fine.lathe('hedge', (x, 0, z), [(r * 0.62, 0), (r * 0.74, r * 0.3), (r * 0.55, r * 0.6), (0, r * 0.75)], sides=14)

# a broken wall around the yard
for side in (-43, 62):
    z = -43.0
    while z < 58:
        h = 2.3 + R.uniform(-0.12, 0.1) - (R.random() < 0.18) * R.uniform(0.6, 1.3)
        big.box('brick', (side, h / 2, z + 2), (0.36, h, 4), bevel=0)
        fine.box('concrete', (side, 1.35, z), (0.6, 2.7, 0.6), bevel=0.03, segments=1)
        z += 4
for k in range(26):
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
    if (n.y > 0.9 and c.z > 3 and c.x < 17) or c.z < -0.01 or (n.z < -0.5 and c.z < 3) or (n.x > 0.9 and c.x < 3 and c.y > -10):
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
    for name, eye, target in (('far', (10, 6.4, 62), (14, 9.6, 0)), ('mid', (4, 2.6, 27), (4, 4.6, 5)), ('right', (22, 3.4, 40), (33, 6, 14))):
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
    fade(objects['ways'])

    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.select_set(o.name != 'shade')
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'outside.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=16,
                              export_draco_normal_quantization=9, export_draco_texcoord_quantization=15, export_draco_color_quantization=10)
    sys.exit(0)  # the saved file keeps its real materials
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tools', 'blender', 'outside.blend'), compress=True)
