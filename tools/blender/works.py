"""Builds the works: the great hall over the lift. Two lines that carry ten metres of cloth each, with the way
between them, walls full of poems, code and illumination, computers, instruments, and a door to a small room.

blender -b --factory-startup -t 8 -P tools/blender/works.py -- [preview] [bake]
The plan is in src/works.json, which the game reads too. The lift that comes up here is in cellar.py,
the pictures are made by tools/traces/walls.py.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import ROOT, Part, add_points, at, bake_points, bar_between, shuffle, tube_between  # noqa: E402

PI = math.pi
P = json.load(open(os.path.join(ROOT, 'src', 'works.json')))
LIFT = json.load(open(os.path.join(ROOT, 'src', 'cellar.json')))['lift']
SHAPES = json.load(open(os.path.join(ROOT, 'src', 'gallery.json')))
H, HIGH, B, ST = P['hall'], P['high'], P['belt'], P['stations']
DOOR, DEN = P['door'], P['den']
DX0, DX1, DZ0, DZ1, DH = DEN['minX'], DEN['maxX'], DEN['minZ'], DEN['maxZ'], DEN['high']
X0, X1, Z0, Z1 = H['minX'], H['maxX'], H['minZ'], H['maxZ']
MX, MZ = (X0 + X1) / 2, (Z0 + Z1) / 2
LZ, LHW, LD = LIFT['z'], LIFT['hw'], LIFT['door']
RAINBOW = ('red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet')
FACE = (PI / 2, 0, 0)
SIDE = (0, 0, PI / 2)
bpy.ops.wm.read_factory_settings(use_empty=True)
shell = Part('shell')
fine = Part('static')
walls = Part('walls')  # what is painted and hung on them never lost its colour
R = shuffle(31)
sky = bpy.data.materials.new('night.sky')  # the game paints the evening on it
sky.use_nodes = True
sky.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (0.05, 0.1, 0.24, 1)
sky.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.2


def wall(mat, x0, x1, y0, y1, z0, z1):
    shell.box(mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)), bevel=0)


# ---------------------------------------------------------------- the hall
T = 0.4
wall('concrete', X0 - T, X1 + T, -0.2, 0, Z0 - T, Z1 + T)
for z0, z1, y0 in ((Z0 - T, DOOR['z'] - DOOR['hw'], 0), (DOOR['z'] - DOOR['hw'], DOOR['z'] + DOOR['hw'], DOOR['high']), (DOOR['z'] + DOOR['hw'], Z1 + T, 0)):
    wall('plaster', X1, X1 + T, y0, HIGH, z0, z1)
# the small room behind the door
wall('concrete', X1 + T, DX1 + T, -0.2, 0, DZ0 - T, DZ1 + T)
wall('plaster', X1 + T, DX1 + T, DH, DH + 0.2, DZ0 - T, DZ1 + T)
wall('plaster', DX1, DX1 + T, 0, DH, DZ0 - T, DZ1 + T)
wall('plaster', X1 + T, DX1, 0, DH, DZ0 - T, DZ0)
wall('plaster', X1 + T, DX1, 0, DH, DZ1, DZ1 + T)
for z0, z1, y0 in ((DZ0, DOOR['z'] - DOOR['hw'], 0), (DOOR['z'] - DOOR['hw'], DOOR['z'] + DOOR['hw'], DOOR['high']), (DOOR['z'] + DOOR['hw'], DZ1, 0)):
    wall('plaster', X1 + T - 0.02, X1 + T, y0, DH, z0, z1)
wall('plaster', X0, X1, 0, HIGH, Z1, Z1 + T)
wall('plaster', X0, X1, 0, HIGH, Z0 - T, Z0)
for z0, z1, y0 in ((Z0 - T, LZ - LHW, 0), (LZ - LHW, LZ + LHW, LD), (LZ + LHW, Z1 + T, 0)):
    wall('plaster', X0 - T, X0, y0, HIGH, z0, z1)
COLS = P['columns']['x']
SKY = [(a + b) / 2 for a, b in zip(COLS, COLS[1:])]  # five long windows in the roof
SW, SZ = 3.0, (-17.6, 0.8)
edges = [X0 - T] + [v for x in SKY for v in (x - SW / 2, x + SW / 2)] + [X1 + T]
for a, b in zip(edges[::2], edges[1::2]):
    wall('concrete', a, b, HIGH, HIGH + 0.2, Z0 - T, Z1 + T)
for x in SKY:
    wall('concrete', x - SW / 2, x + SW / 2, HIGH, HIGH + 0.2, Z0 - T, SZ[0])
    wall('concrete', x - SW / 2, x + SW / 2, HIGH, HIGH + 0.2, SZ[1], Z1 + T)
    shell.box('night.sky', (x, HIGH + 0.35, sum(SZ) / 2), (SW, 0.02, SZ[1] - SZ[0]), bevel=0)
    for k in range(17):
        fine.box('iron', (x, HIGH + 0.18, SZ[0] + (SZ[1] - SZ[0]) * k / 16), (SW, 0.14, 0.06), bevel=0)
    for k in (-0.5, 0.5):
        fine.box('iron', (x + k * SW / 3, HIGH + 0.18, sum(SZ) / 2), (0.05, 0.1, SZ[1] - SZ[0]), bevel=0)
# a painted shoulder, and a line over it, as in every factory of that time
for z, s in ((Z0, 1), (Z1, -1)):
    fine.box('paint.sea', (MX, 0.55, z + s * 0.01), (X1 - X0, 1.1, 0.02), bevel=0)
    fine.box('paint.dark', (MX, 1.12, z + s * 0.014), (X1 - X0, 0.05, 0.028), bevel=0)
    fine.box('concrete', (MX, 0.06, z + s * 0.03), (X1 - X0, 0.12, 0.06), bevel=0.01, segments=1)
for z0, z1 in ((Z0, DOOR['z'] - DOOR['hw'] - 0.12), (DOOR['z'] + DOOR['hw'] + 0.12, Z1)):
    fine.box('paint.sea', (X1 - 0.01, 0.55, (z0 + z1) / 2), (0.02, 1.1, z1 - z0), bevel=0)
for z0, z1 in ((Z0, LZ - LHW - 0.12), (LZ + LHW + 0.12, Z1)):
    fine.box('paint.sea', (X0 + 0.01, 0.55, (z0 + z1) / 2), (0.02, 1.1, z1 - z0), bevel=0)

LOW, TOP = 6.35, 7.6
for x in COLS:  # riveted columns, and a truss over each pair
    for z in P['columns']['z']:
        for s in (-1, 1):
            fine.box('paint.sea', (x + s * 0.13, LOW / 2, z), (0.035, LOW, 0.28), bevel=0)
            fine.box('iron', (x + s * 0.13, 0.35, z), (0.06, 0.7, 0.32), bevel=0.006, segments=1)
        fine.box('paint.sea', (x, LOW / 2, z), (0.26, LOW, 0.03), bevel=0)
        fine.box('concrete', (x, 0.05, z), (0.62, 0.1, 0.62), bevel=0.02, segments=1)
        for k in range(12):
            for s in (-1, 1):
                fine.rod('iron', (x + s * 0.152, 0.8 + k * 0.48, z + (0.09 if k % 2 else -0.09)), 0.016, 0.02, SIDE, 6)
        for s in (-1, 1):  # knees
            bar_between(fine, 'paint.sea', (x, LOW - 1.1, z), (x, LOW, z + s * 1.1), 0.07, 0.07)
    for y in (LOW, TOP):
        for s in (-1, 1):
            fine.box('paint.sea', (x + s * 0.06, y, MZ), (0.05, 0.13, Z1 - Z0), bevel=0)
    n = 18
    w = (Z1 - Z0) / n
    for k in range(n):
        z = Z0 + w * k
        bar_between(fine, 'paint.sea', (x, LOW if k % 2 else TOP, z), (x, TOP if k % 2 else LOW, z + w), 0.05, 0.05)
for z in P['columns']['z']:  # the rails of a crane
    fine.box('iron', (MX, LOW - 0.16, z), (X1 - X0, 0.22, 0.12), bevel=0)
cx = 46.2
for s in (-1, 1):
    fine.box('paint.yellow', (cx + s * 0.35, LOW + 0.1, MZ), (0.16, 0.34, 12.8), bevel=0.01, segments=1)
fine.box('paint.yellow', (cx, LOW - 0.2, -5.2), (0.9, 0.4, 0.8), bevel=0.04)
for s in (-1, 1):
    tube_between(fine, 'steel.steel', (cx + s * 0.08, LOW - 0.3, -5.2), (cx + s * 0.05, 4.3, -5.2), 0.012, 6)
fine.ring('iron', (cx, 4.16, -5.2), 0.11, 0.028, FACE, 24, 8)
for z, y in ((Z0 + 0.22, 6.9), (Z0 + 0.5, 7.1), (Z1 - 0.24, 7.3)):
    fine.pipe('steel.steel' if y == 7.1 else 'paint.sea', [(X0, y, z), (X1, y, z)], 0.09 if y == 7.1 else 0.15, 0.2, 14, 4)
for x in (17.5, 29.2, 41.2, 58.6):
    fine.pipe('steel.steel', [(x, 6.9, Z0 + 0.22), (x, 6.9, Z0 + 0.12), (x, 0.2, Z0 + 0.12)], 0.05, 0.08, 10, 2.2)

# ---------------------------------------------------------------- the line
by, bw, b0, b1 = B['y'], B['hw'], B['from'], B['to']
L = b1 - b0
for bz, way, out in ((B['z'], 1, Z1 - 0.3), (P['other'], -1, Z0 + 0.3)):  # their pipes go to the walls, so that the middle stays free
    fine.box('paint.dark', ((b0 + b1) / 2, by - 0.03, bz), (L, 0.03, bw * 2), bevel=0)
    fine.box('paint.dark', ((b0 + b1) / 2, by - 0.3, bz), (L, 0.02, bw * 2), bevel=0)
    for s in (-1, 1):
        fine.box('paint.yellow', ((b0 + b1) / 2, by - 0.11, bz + s * (bw + 0.05)), (L, 0.24, 0.08), bevel=0.012, segments=1)
        fine.rod('steel.steel', ((b0 + b1) / 2, by + 0.02, bz + s * (bw + 0.05)), 0.018, L, SIDE, 8)
        for k in range(18):
            x = b0 + 0.6 + (L - 1.2) * k / 17
            fine.box('iron', (x, (by - 0.2) / 2, bz + s * (bw + 0.02)), (0.1, by - 0.2, 0.08), bevel=0.008, segments=1)
            fine.box('iron', (x, 0.02, bz + s * (bw + 0.03)), (0.22, 0.04, 0.2), bevel=0.006, segments=1)
            fine.bolts('steel.steel', (x, by - 0.11, bz + s * (bw + 0.095)), 0.045, 4, 0.009, axis='z')
    for k in range(60):
        fine.rod('steel.steel', (b0 + 0.3 + k * (L - 0.6) / 59, by - 0.13, bz), 0.05, bw * 2, FACE, 10)
    for x, s in ((b0 - 0.9, -1), (b1 + 0.9, 1)):  # the two machines at its ends: out of one, into the other
        fine.box('paint.sea', (x, 0.28, bz), (1.9, 0.56, 3.0), bevel=0.03)
        fine.box('paint.sea', (x, 1.55, bz), (1.9, 1.36, 3.0), bevel=0.06)
        for q in (-1, 1):
            fine.box('paint.sea', (x, 0.75, bz + q * 1.35), (1.9, 0.4, 0.3), bevel=0.02)
            fine.box('iron', (x, 2.55, bz + q * 1.25), (0.5, 0.75, 0.1), bevel=0.02)
            fine.rod('steel.brass', (x, 2.75, bz + q * 1.34), 0.12, 0.08, FACE, 20)
        fine.box('paint.dark', (x, 0.72, bz), (1.7, 0.3, 2.4), bevel=0)
        fine.rod('canvas.white', (x, 2.75, bz), 0.42, 2.25, FACE, 40)  # the roll of cloth on top
        fine.rod('wood', (x, 2.75, bz), 0.07, 2.6, FACE, 16)
        fine.rod('steel.steel', (x - s * 0.96, 0.95, bz), 0.07, 2.4, FACE, 18)
        for k in range(6):
            fine.rod('steel.brass', (x - 0.6 + k * 0.24, 1.5, bz - 1.52), 0.03, 0.05, FACE, 6)
        fine.box('paint.cream', (x, 1.75, bz - 1.505), (0.9, 0.28, 0.02), bevel=0.005, segments=1)
        fine.box('paint.yellow', (x, 1.05, bz - 1.505), (1.7, 0.1, 0.02), bevel=0)
        fine.pipe('steel.steel', [(x + s * 0.6, 2.2, bz + way * 0.6), (x + s * 0.6, 3.6, bz + way * 0.6), (x + s * 0.6, 3.6, out)], 0.09, 0.3, 14, 2.4)
sx, sy, sz = P['start']
fine.box('iron', (sx, 0.5, sz + 0.12), (0.1, 1.0, 0.1), bevel=0.01)
fine.box('iron', (sx, 0.02, sz + 0.12), (0.34, 0.04, 0.3), bevel=0.01)
fine.box('paint.yellow', (sx, sy, sz + 0.12), (0.34, 0.42, 0.16), bevel=0.03)
fine.rod('paint.dark', (sx, sy, sz + 0.035), 0.09, 0.02, FACE, 24)
button = Part('start', (sx, sy, sz))
button.rod('paint.red', (sx, sy, sz), 0.07, 0.07, FACE, 28)

# ---------------------------------------------------------------- the walls: poems, code and paintings
LOOK = {'n': ((0, 0, 1), lambda a, d: (a, Z0 + d)), 's': ((0, 0, -1), lambda a, d: (a, Z1 - d)), 'e': ((-1, 0, 0), lambda a, d: (X1 - d, a)), 'w': ((1, 0, 0), lambda a, d: (X0 + d, a))}


def hang(name, side, along, y, wide, frame=None, deep=0.012):
    """frame: a tint, then it is a picture in a frame; without one it is painted on the wall"""
    facing, put = LOOK[side]
    high = wide / SHAPES[name][4]
    if frame:
        deep = 0.05
        x, z = put(along, 0.02)
        flat = side in 'ns'
        fine.box('wood', (x, y, z), (wide + 0.1, high + 0.1, 0.04) if flat else (0.04, high + 0.1, wide + 0.1), bevel=0.004, segments=1)
        for s in (-1, 1):
            for size, dy, da in (((wide + 0.26, 0.13), s * (high + 0.13) / 2, 0), ((0.13, high + 0.02), 0, s * (wide + 0.13) / 2)):
                x, z = put(along + da, 0.045)
                walls.box(frame, (x, y + dy, z), (size[0], size[1], 0.09) if flat else (0.09, size[1], size[0]), bevel=0.02)
    x, z = put(along, deep)
    walls.picture(name, (x, y, z), wide, high, facing, sheet='gallery')


for name, x in (('p_tongues', 14.4), ('c_python', 20.4), ('p_adam', 26.4), ('c_cpp', 44.0), ('p_cure', 50.2), ('p_night', 56.4)):
    hang(name, 'n', x, 4.4, 5.6)
for name, x in (('p_root', 14.0), ('c_js', 20.2), ('p_sleep', 26.6), ('c_love', 43.4), ('p_yunus', 49.6), ('p_helpless', 55.9)):
    hang(name, 's', x, 4.4, 5.6)
hang('hafez', 'n', 32.4, 4.35, 3.0, 'wood')
hang('t_hafez', 'n', 32.4, 2.88, 2.9)
hang('saadi', 'n', 37.8, 4.35, 3.0, 'steel.brass')
hang('t_saadi', 'n', 37.8, 2.92, 2.9)
hang('rumi', 'w', MZ, 4.75, 5.6, 'steel.brass')  # at the end of the way between the lines
hang('t_rumi', 'w', MZ, 3.12, 2.9)
hang('mine', 'w', MZ, 2.7, 2.9)
hang('mine', 'n', 35.1, 2.46, 2.9)
hang('mine', 'e', MZ, 1.48, 2.9)
mx, my, mz, mw = P['me']  # a frame; the game puts a picture made of code into it
mh = mw * 1.2
fine.box('powder.dark', (mx, my, Z0 + 0.02), (mw + 0.1, mh + 0.1, 0.04), bevel=0.004, segments=1)
for s in (-1, 1):
    walls.box('wood', (mx, my + s * (mh + 0.1) / 2, Z0 + 0.045), (mw + 0.2, 0.1, 0.09), bevel=0.02)
    walls.box('wood', (mx + s * (mw + 0.1) / 2, my, Z0 + 0.045), (0.1, mh, 0.09), bevel=0.02)
hang('bloom', 'e', MZ, 4.72, 8.0)

# ---------------------------------------------------------------- illumination, as in the first room: old gold and lapis
def band(x0, z0, x1, z1, n, y, high):
    long = math.hypot(x1 - x0, z1 - z0)
    k = max(1, round(long / (high * 3.06)))
    for i in range(k):
        t = (i + 0.5) / k
        walls.picture('band', (x0 + (x1 - x0) * t + n[0] * 0.036, y, z0 + (z1 - z0) * t + n[2] * 0.036), long / k, high, n)


def shamsa(name, x, y, z, r, n):
    walls.picture(name, (x + n[0] * 0.012, y, z + n[2] * 0.012), r * 2, r * 2, n)


low, tall = 0.61, 0.9
band(X0, Z0, X1, Z0, (0, 0, 1), low, tall)
band(X1, Z1, X0, Z1, (0, 0, -1), low, tall)
band(X0, Z1, X0, LZ + LHW + 0.14, (1, 0, 0), low, tall)
band(X0, LZ - LHW - 0.14, X0, Z0, (1, 0, 0), low, tall)
band(X1, Z0, X1, DOOR['z'] - DOOR['hw'] - 0.14, (-1, 0, 0), low, tall)
band(X1, DOOR['z'] + DOOR['hw'] + 0.14, X1, Z1, (-1, 0, 0), low, tall)
for i, x in enumerate((41.6, 44.0, 46.4)):  # where the stones were
    shamsa('shamsa1' if i % 2 else 'shamsa2', x, 1.94, Z0, 0.62, (0, 0, 1))
for x in (14.0, 26.6, 43.4, 55.9):
    shamsa('shamsa2', x, 1.94, Z1, 0.62, (0, 0, -1))
for z in (-18.2, 1.0):
    shamsa('shamsa1', X0, 3.6, z, 1.25, (1, 0, 0))
shamsa('shamsa2', X1, 4.3, 1.4, 1.5, (-1, 0, 0))

# ---------------------------------------------------------------- the door, its screen, and what is behind it
dz, dw, dh = DOOR['z'], DOOR['hw'], DOOR['high']
for x, s in ((X1, -1), (X1 + T, 1)):
    for q in (-1, 1):
        fine.box('steel.brass', (x + s * 0.03, dh / 2, dz + q * (dw + 0.06)), (0.06, dh, 0.12), bevel=0.01, segments=1)
    fine.box('steel.brass', (x + s * 0.03, dh + 0.06, dz), (0.06, 0.12, dw * 2 + 0.24), bevel=0.01, segments=1)
leaf = Part('door', (X1 + 0.2, 0, dz))
leaf.box('paint.blue', (X1 + 0.2, dh / 2, dz), (0.1, dh, dw * 2), bevel=0.01)
for s in (-1, 1):
    for y in (0.1, dh / 2, dh - 0.1):
        leaf.box('steel.brass', (X1 + 0.2 + s * 0.056, y, dz), (0.02, 0.08, dw * 2 - 0.04), bevel=0.004, segments=1)
seal = Part('seal', (X1 + 0.2, 0, dz))  # the suns on it go up with it, and never lost their colour
for s in (-1, 1):
    for y in (0.7, 1.9):
        seal.picture('shamsa1' if y > 1 else 'shamsa2', (X1 + 0.2 + s * 0.058, y, dz), 1.05, 1.05, (s, 0, 0))
sy, sw, sh = DOOR['screen']
fine.box('powder.dark', (X1 - 0.03, sy, dz), (0.06, sh + 0.16, sw + 0.16), bevel=0.02)
for k in (-1, 0, 1):  # three small boxes, one for each computer
    fine.box('steel.brass', (X1 - 0.05, sy - sh / 2 - 0.16, dz + k * sw / 3), (0.08, 0.1, 0.3), bevel=0.01, segments=1)
DM = (DZ0 + DZ1) / 2
for a in ((X1 + T, DZ0, DX1, DZ0, (0, 0, 1)), (DX1, DZ0, DX1, DZ1, (-1, 0, 0)), (DX1, DZ1, X1 + T, DZ1, (0, 0, -1)), (X1 + T, DZ1, X1 + T, dz + dw + 0.14, (1, 0, 0)), (X1 + T, dz - dw - 0.14, X1 + T, DZ0, (1, 0, 0))):
    x0, z0, x1, z1, n = a
    band(x0, z0, x1, z1, n, 0.42, 0.5)
    band(x0, z0, x1, z1, n, DH - 0.35, 0.5)
shamsa('shamsa1', DX1, 1.95, DM, 0.95, (-1, 0, 0))
walls.picture('shamsa2', ((DX0 + DX1) / 2, 0.008, DM), 4.2, 4.2, (0, 1, 0))
for name, x, y, z, side in P['panels']:  # frames for pictures that are made of code
    flat = side != 'w'
    n = {'s': (0, 0, 1), 'n': (0, 0, -1), 'w': (-1, 0, 0)}[side]
    w, h = 1.05, 1.4
    q = (x - n[0] * 0.03, y, z - n[2] * 0.03)
    fine.box('powder.dark', q, (w + 0.16, h + 0.16, 0.05) if flat else (0.05, h + 0.16, w + 0.16), bevel=0.015)
    fine.pipe('paint.dark', [(q[0], y + h / 2, q[2]), (q[0], DH, q[2])], 0.012, 0.02, 6)
lamp = ((DX0 + DX1) / 2, DH - 0.7, DM)
fine.lathe('steel.brass', lamp, [(0.36, 0), (0.37, 0.012), (0.26, 0.16), (0.08, 0.26), (0, 0.3)], sides=36)
fine.rod('iron', (lamp[0], DH - 0.2, lamp[2]), 0.012, 0.4, sides=8)

# ---------------------------------------------------------------- computers, and an instrument beside each
def rug(x, z, wide, deep, tint, edge):
    fine.box(f'canvas.{edge}', (x, 0.006, z), (wide, 0.012, deep), bevel=0)
    fine.box(f'canvas.{tint}', (x, 0.009, z), (wide - 0.24, 0.014, deep - 0.24), bevel=0)
    fine.box(f'canvas.{edge}', (x, 0.012, z), (wide - 0.5, 0.012, deep - 0.5), bevel=0)
    fine.box(f'canvas.{tint}', (x, 0.015, z), (wide - 0.58, 0.012, deep - 0.58), bevel=0)


for i, name in enumerate(('python', 'js', 'cpp')):
    x, y, z = ST[name]['at']
    fine.box('wood', (x, 0.76, z + 0.45), (1.8, 0.05, 0.95), bevel=0.012)
    for s in (-1, 1):
        fine.box('wood', (x + s * 0.82, 0.37, z + 0.45), (0.06, 0.74, 0.85), bevel=0.008, segments=1)
    fine.box('powder.cream', (x, 0.83, z + 0.38), (0.6, 0.1, 0.52), bevel=0.02)  # the computer under its screen
    fine.box('powder.dark', (x + 0.12, 0.83, z + 0.115), (0.24, 0.012, 0.01), bevel=0)
    for s in (-1, 1):  # a bezel around the glass, which the game draws
        fine.box('powder.cream', (x + s * 0.3, y, z + 0.03), (0.07, 0.54, 0.1), bevel=0.015)
        fine.box('powder.cream', (x, y + s * 0.235, z + 0.03), (0.66, 0.07, 0.1), bevel=0.015)
    fine.box('powder.cream', (x, y, z + 0.3), (0.62, 0.5, 0.46), bevel=0.04)
    fine.box('powder.dark', (x, y, z + 0.055), (0.56, 0.42, 0.02), bevel=0)
    fine.box('powder.cream', (x, 0.805, z - 0.13 + 0.24 - 0.12), (0.58, 0.035, 0.2), (0.06, 0, 0), 0.01)
    for r in range(4):
        for k in range(13):
            fine.box('powder.white' if (r + k) % 7 else 'paint.red', (x - 0.25 + k * 0.0415, 0.83, z - 0.075 + r * 0.043), (0.034, 0.016, 0.034), (0.06, 0, 0), 0.004, 1)
    fine.crumple((x - 0.7, 0.83, z + 0.4), 0.05, i)
    for k in range(4):
        fine.box(f'paint.{RAINBOW[(k * 2 + i) % 7]}', (x + 0.68, 0.805 + k * 0.032, z + 0.45), (0.2, 0.03, 0.27), (0, R.uniform(-0.2, 0.2), 0), 0.003, 1)
    fine.lathe('paint.red' if i == 1 else 'paint.blue', (x - 0.52, 0.785, z + 0.2), [(0, 0), (0.036, 0), (0.04, 0.09), (0.036, 0.09), (0.034, 0.02), (0, 0.02)], sides=20)
    fine.lathe('wood', (x - 0.15, 0, z - 0.85), [(0, 0.5), (0.19, 0.5), (0.19, 0.45), (0.05, 0.44), (0.04, 0.05), (0.2, 0.03), (0.2, 0)], sides=24)  # a stool

x, y, z = ST['setar']['at']
rug(x, z - 0.1, 2.2, 1.5, 'red', 'yellow')
for s in (-1, 1):
    bar_between(fine, 'wood', (x + s * 0.2, 0.02, z), (x + s * 0.08, 0.75, z + 0.3), 0.035, 0.035)
bar_between(fine, 'wood', (x, 0.02, z + 0.55), (x, 0.8, z + 0.28), 0.035, 0.035)
fine.box('wood', (x, 0.26, z + 0.02), (0.4, 0.03, 0.12), bevel=0.006, segments=1)
lean = 0.24
fine.lathe('powder.glove', (x, 0.29, z + 0.1), [(0, 0), (0.08, 0.02), (0.125, 0.09), (0.13, 0.16), (0.1, 0.25), (0.05, 0.33), (0.022, 0.38), (0.02, 0.4)], (lean, 0, 0), 28, (1, 1, 0.8))
fine.lathe('powder.cream', (x, 0.29, z + 0.092), [(0, 0.03), (0.075, 0.045), (0.112, 0.1), (0.116, 0.16), (0.088, 0.24), (0.04, 0.32), (0, 0.34)], (lean, 0, 0), 28, (1, 1, 0.84))
tip = Vector((x, 0.29, z + 0.1)) + Vector((0, math.cos(lean), math.sin(lean))) * 1.08
root = Vector((x, 0.29, z + 0.1)) + Vector((0, math.cos(lean), math.sin(lean))) * 0.36
bar_between(fine, 'powder.boot', root, tip, 0.032, 0.03)
for k in range(4):
    off = Vector((-0.009 + k * 0.006, 0, -0.02))
    tube_between(fine, 'steel.brass', root + off - (tip - root) * 0.38 + Vector((0, 0, -0.09)), tip + off, 0.0016, 4)
    fine.rod('wood', tip - (tip - root) * (0.03 + 0.03 * k) + Vector((0.035 if k % 2 else -0.035, 0, 0)), 0.009, 0.05, SIDE, 8)
for k in range(12):
    p = root.lerp(tip, 0.06 + k * 0.07)
    fine.box('powder.cream', p, (0.036, 0.004, 0.034), (lean, 0, 0), 0)

x, y, z = ST['daf']['at']
rug(x, z - 0.1, 2.2, 1.5, 'blue', 'yellow')
for s in (-1, 1):
    bar_between(fine, 'iron', (x + s * 0.24, 0.02, z + 0.3), (x + s * 0.2, 1.0, z + 0.12), 0.025, 0.025)
fine.box('iron', (x, 0.95, z + 0.1), (0.5, 0.025, 0.14), bevel=0.004, segments=1)
fine.lathe('powder.glove', (x, 1.25, z + 0.06), [(0.285, -0.035), (0.3, -0.035), (0.3, 0.035), (0.285, 0.035), (0.285, -0.035)], FACE, 48)
fine.rod('powder.cream', (x, 1.25, z + 0.032), 0.288, 0.006, FACE, 48, edge=0.001)
for k in range(24):
    a = k * PI / 12
    fine.ring('steel.brass', (x + math.cos(a) * 0.268, 1.25 + math.sin(a) * 0.268, z + 0.075), 0.012, 0.0022, (0.4, 0, a), 10, 5)

x, y, z = ST['tombak']['at']
rug(x, z - 0.1, 2.0, 1.5, 'green', 'yellow')
fine.lathe('powder.glove', (x, 0, z + 0.25), [(0, 0.46), (0.24, 0.46), (0.25, 0.42), (0.24, 0.4), (0.05, 0.38), (0.05, 0.05), (0.22, 0.03), (0.22, 0)], sides=28)
fine.lathe('powder.glove', (x, 0.46, z + 0.25), [(0.115, 0), (0.12, 0.02), (0.075, 0.12), (0.062, 0.19), (0.08, 0.24), (0.135, 0.3), (0.15, 0.36), (0.15, 0.44), (0.14, 0.455)], sides=40)
for h in (0.31, 0.34, 0.41):
    fine.ring('steel.brass', (x, 0.46 + h, z + 0.25), 0.148 if h > 0.32 else 0.14, 0.004, sides=36, tube=6)
fine.lathe('powder.cream', (x, 0.46, z + 0.25), [(0.15, 0.44), (0.144, 0.456), (0, 0.458)], sides=40)

x, y, z = ST['gramophone']['at']
rug(x, z + 0.1, 2.0, 1.7, 'red', 'blue')
fine.lathe('wood', (x, 0, z - 0.25), [(0, 0.76), (0.42, 0.76), (0.44, 0.74), (0.42, 0.71), (0.07, 0.69), (0.05, 0.5), (0.08, 0.3), (0.05, 0.12), (0.26, 0.04), (0.28, 0)], sides=40)
fine.box('wood', (x, 0.86, z - 0.25), (0.44, 0.2, 0.44), bevel=0.02)
fine.box('steel.brass', (x, 0.775, z - 0.25), (0.47, 0.025, 0.47), bevel=0.008)
pipe = [(x + 0.02, 0.98, z - 0.43), (x + 0.02, 1.2, z - 0.47), (x + 0.02, 1.3, z - 0.32)]
fine.pipe('steel.brass', pipe, 0.022, 0.1, 14)
horn = Vector((0.12, 0.42, 0.9)).normalized()
q = Vector((0, 1, 0)).rotation_difference(horn).to_euler()
fine.lathe('steel.brass', pipe[-1], [(0.022, 0), (0.035, 0.1), (0.06, 0.22), (0.11, 0.34), (0.19, 0.43), (0.31, 0.49), (0.33, 0.488), (0.305, 0.475), (0.18, 0.415), (0.1, 0.32), (0.05, 0.2), (0.02, 0.05)], q, 48)
fine.pipe('steel.steel', [(x + 0.17, 0.99, z - 0.4), (x + 0.17, 1.03, z - 0.3), (x + 0.08, 1.005, z - 0.2)], 0.008, 0.04, 8)
fine.pipe('steel.steel', [(x + 0.22, 0.86, z - 0.25), (x + 0.32, 0.86, z - 0.25), (x + 0.32, 0.78, z - 0.25)], 0.009, 0.03, 8)
record = Part('record', (x - 0.02, 0.975, z - 0.23))
record.lathe('paint.dark', (x - 0.02, 0.965, z - 0.23), [(0, 0), (0.165, 0), (0.168, 0.004), (0.165, 0.008), (0.056, 0.008)], sides=48)
record.lathe('paint.red', (x - 0.02, 0.965, z - 0.23), [(0.056, 0.008), (0.056, 0.0095), (0, 0.0095)], sides=32)
record.rod('steel.brass', (x - 0.02, 0.982, z - 0.23), 0.005, 0.025, sides=10)
record.box('paint.cream', (x + 0.01, 0.9755, z - 0.23), (0.03, 0.001, 0.014), bevel=0)

x, y, z = ST['scope']['at']
fine.box('wood', (x + 0.4, 0.88, z - 0.34), (2.9, 0.06, 0.86), bevel=0.012)
for a in (-1.0, 0.4, 1.8):
    fine.box('iron', (x + a, 0.43, z - 0.34), (0.06, 0.86, 0.76), bevel=0.006, segments=1)
fine.box('wood', (x + 0.4, 0.3, z - 0.34), (2.8, 0.04, 0.7), bevel=0.006, segments=1)
fine.box('powder.sea', (x, y, z - 0.29), (0.62, 0.44, 0.52), bevel=0.02)
fine.box('powder.steel', (x, y, z - 0.028), (0.59, 0.41, 0.02), bevel=0.008)
fine.box('powder.dark', (x - 0.1, y + 0.02, z - 0.016), (0.36, 0.3, 0.012), bevel=0.01)
for j in range(4):
    for k in range(2):
        fine.rod('powder.dark', (x + 0.15 + k * 0.08, y + 0.14 - j * 0.09, z), 0.022, 0.035, FACE, 18)
        fine.box('powder.white', (x + 0.15 + k * 0.08, y + 0.15 - j * 0.09, z + 0.018), (0.004, 0.018, 0.002), bevel=0)
fine.pipe('steel.steel', [(x - 0.22, y + 0.2, z - 0.4), (x - 0.22, y + 0.28, z - 0.4), (x + 0.22, y + 0.28, z - 0.4), (x + 0.22, y + 0.2, z - 0.4)], 0.012, 0.05, 8)
fine.pipe('powder.dark', [(x + 0.2, y - 0.17, z), (x + 0.3, 0.93, z + 0.03), (x + 0.6, 0.92, z - 0.02), (x + 0.86, 0.93, z - 0.05)], 0.006, 0.1, 6)
x, y, z = ST['meter']['at']
fine.box('powder.dark', (x, y, z - 0.05), (0.22, 0.28, 0.09), (-0.16, 0, 0), 0.015)
fine.rod('powder.white', (x, y - 0.068, z + 0.012), 0.034, 0.02, (PI / 2 - 0.16, 0, 0), 24)
for c, s in (('red', 1), ('blue', -1)):
    fine.pipe(f'paint.{c}', [(x + s * 0.06, y - 0.11, z + 0.02), (x + s * 0.12, 0.925, z + 0.1), (x + s * 0.3, 0.92, z - 0.05), (x + 0.3 + s * 0.12, 0.92, z - 0.25)], 0.005, 0.08, 6)
    fine.rod(f'paint.{c}', (x + 0.3 + s * 0.12, 0.925, z - 0.3), 0.009, 0.14, FACE, 10)
for k in range(5):  # valves for a radio, and a soldering iron
    fine.lathe('steel.brass', (x + 0.5 + k * 0.09, 0.91, z - 0.3 + (k % 2) * 0.1), [(0, 0), (0.022, 0), (0.022, 0.03), (0.026, 0.04), (0.026, 0.09), (0.012, 0.11), (0, 0.115)], sides=14)

# ---------------------------------------------------------------- what stands around
for (x0, z0, n) in ((12.5, -18.8, 3), (13.8, -18.8, 2), (57.1, -18.9, 4), (58.2, -18.9, 3), (57.4, 1.6, 3), (58.4, 1.6, 2)):  # rolls of cloth on pallets
    for k in range(6):
        fine.box('wood', (x0 - 0.5 + k * 0.2, 0.13, z0), (0.13, 0.03, 1.5), bevel=0.004, segments=1)
    for k in (-1, 0, 1):
        fine.box('wood', (x0, 0.06, z0 + k * 0.6), (1.1, 0.1, 0.09), bevel=0.004, segments=1)
    row = 0
    for j in range(n):
        for k in range(3 - j % 2):
            r = 0.17
            c = R.choice(('white', 'white', 'red', 'blue', 'yellow', 'green'))
            fine.rod(f'canvas.{c}', (x0 - 0.34 + (j % 2) * 0.17 + k * 0.35, 0.32 + j * 0.3, z0 + R.uniform(-0.05, 0.05)), r, 1.45, FACE, 22)
for i, c in enumerate(('red', 'yellow', 'blue')):
    fine.lathe(f'paint.{c}', (12.5 + i * 0.72, 0, 2.7 - (i % 2) * 0.35), [(0, 0), (0.31, 0), (0.32, 0.03), (0.31, 0.33), (0.33, 0.35), (0.31, 0.37), (0.31, 0.66), (0.33, 0.68), (0.31, 0.7), (0.31, 0.96), (0.32, 0.98), (0.29, 0.95), (0, 0.95)], sides=30)
bz = B['z']
for i in range(26):  # pots and drops of paint along the line
    x = R.uniform(24, 47)
    s = R.choice((-1, 1))
    c = R.choice(RAINBOW)
    if i < 12:
        fine.lathe('powder.white', (x, 0, bz + s * (bw + R.uniform(0.45, 0.65))), [(0, 0), (0.05, 0), (0.06, 0.11), (0.056, 0.11), (0.05, 0.03)], sides=16)
        walls.lathe(f'wet.{c}', (x, 0, bz + s * (bw + 0.55)), [(0.052, 0.085), (0, 0.085)], sides=16)
    walls.lathe(f'wet.{c}', (x + R.uniform(-0.3, 0.3), 0, bz + s * (bw + R.uniform(0.35, 1.6))), [(R.uniform(0.03, 0.12), 0.002), (0.02, 0.005), (0, 0.006)], sides=14, scale=(1, 1, R.uniform(0.5, 1.4)))
for z in (-9.7, -7.1):  # yellow lines, where to walk
    fine.box('paint.yellow', (MX, 0.003, z), (39, 0.006, 0.1), bevel=0)
for lx, ly, lz in P['lamps']:
    fine.lathe('paint.sea', (lx, ly, lz), [(0.46, 0), (0.47, 0.012), (0.33, 0.18), (0.1, 0.3), (0.06, 0.44), (0, 0.44)], sides=36)
    fine.lathe('paint.white', (lx, ly, lz), [(0.45, 0.004), (0.32, 0.17), (0, 0.24)], sides=36)
    fine.rod('iron', (lx, (ly + 0.44 + HIGH) / 2, lz), 0.014, HIGH - ly - 0.44, sides=8)

# ================================================================ put together
objects = {p.name: p.join() for p in Part.all}
bm = bmesh.new()  # only what can be seen from inside
bm.from_mesh(objects['shell'].data)
gone = []
for f in bm.faces:
    p = f.calc_center_median() + f.normal * 0.05
    x, y, z = p.x, p.z, -p.y
    if not ((X0 < x < X1 and 0 < y < HIGH + 0.34 and Z0 < z < Z1) or (X0 - T <= x < X0 and 0 < y < LD and abs(z - LZ) < LHW)
            or (DX0 - 0.01 < x < DX1 and 0 < y < DH and DZ0 < z < DZ1) or (X1 <= x <= DX0 and 0 < y < DOOR['high'] and abs(z - DOOR['z']) < DOOR['hw'])):
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(objects['shell'].data)
bm.free()
add_points(objects['shell'], 0.55)
add_points(objects['static'], 1.6)
print('TRIANGLES', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objects.items()})

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.world = bpy.data.worlds.new('dark')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0


def light(name, kind, energy, colour, pos, target=None, **more):
    l = bpy.data.lights.new(name, kind)
    l.energy, l.color = energy, colour
    for k, v in more.items():
        setattr(l, k, v)
    o = bpy.data.objects.new(name, l)
    o.location = at(*pos)
    if target:
        o.rotation_euler = (at(*target) - at(*pos)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)


for i, (x, y, z) in enumerate(P['lamps']):
    light(f'lamp{i}', 'SPOT', 1500, (1, 0.83, 0.6), (x, y + 0.02, z), spot_size=2.7, spot_blend=0.6, shadow_soft_size=0.14)
for i, x in enumerate(SKY):  # the evening looks in through the roof
    light(f'sky{i}', 'AREA', 420, (0.5, 0.68, 1), (x, HIGH + 0.1, sum(SZ) / 2), shape='RECTANGLE', size=2.8, size_y=18)
for i, x in enumerate((14.4, 20.4, 26.4, 32.4, 38, 44, 50.2, 56.4)):  # what is written can be read
    light(f'north{i}', 'AREA', 170, (1, 0.9, 0.74), (x, 7.0, Z0 + 3.0), (x, 3.6, Z0), shape='RECTANGLE', size=3.4, size_y=0.3)
    light(f'south{i}', 'AREA', 170, (1, 0.9, 0.74), (x, 7.0, Z1 - 3.0), (x, 3.6, Z1), shape='RECTANGLE', size=3.4, size_y=0.3)
light('bloom', 'AREA', 420, (1, 0.9, 0.76), (X1 - 4.5, 7.2, MZ), (X1, 4, MZ), shape='RECTANGLE', size=6, size_y=0.5)
light('rumi', 'AREA', 260, (1, 0.9, 0.76), (X0 + 3.2, 7.2, MZ), (X0, 4.2, MZ), shape='RECTANGLE', size=5, size_y=0.3)
light('den', 'POINT', 300, (1, 0.83, 0.6), (lamp[0], lamp[1] - 0.05, lamp[2]), shadow_soft_size=0.2)
light('door', 'AREA', 90, (1, 0.9, 0.76), (X1 - 3, 5.8, DOOR['z']), (X1, 1.4, DOOR['z']), shape='RECTANGLE', size=2.4, size_y=0.3)
for i, x in enumerate((15, 23, 31, 39, 47, 55)):  # and the illumination low on the walls
    light(f'lown{i}', 'AREA', 60, (1, 0.9, 0.76), (x, 3.4, Z0 + 3.4), (x, 0.6, Z0), shape='RECTANGLE', size=5, size_y=0.3)
    light(f'lows{i}', 'AREA', 60, (1, 0.9, 0.76), (x, 3.4, Z1 - 3.4), (x, 0.6, Z1), shape='RECTANGLE', size=5, size_y=0.3)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if 'preview' in args:
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens_unit, cam.data.angle = 'FOV', math.radians(80)
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = 0.4
    scene.cycles.samples, scene.cycles.use_denoising = 10, True
    scene.render.resolution_x, scene.render.resolution_y = 800, 450
    only = [a[5:] for a in args if a.startswith('only=')]
    for name, eye, target in (('aisle', (13.6, 2.0, -8.4), (40, 2.0, -8.4)), ('back', (30, 1.8, -8.4), (10, 3.4, -8.4)), ('newdoor', (54, 2.2, -11), (60.6, 2, -15.5)), ('den', (61.6, 1.8, -13.2), (66, 1.5, -17)), ('dado', (44, 1.7, -15.5), (44, 1.4, -20.9)), ('door', (11.4, 2.2, -11.25), (30, 2.4, -9)), ('south', (29, 2.2, -10.6), (24, 2.3, 4)), ('music', (22, 1.7, 0.4), (23.2, 0.9, 3)), ('north', (30, 2, -12.8), (31, 2.6, -20.9)), ('gram', (20.9, 1.5, -16.9), (20.4, 1, -18.9)), ('scope', (35.5, 1.5, -18), (35.5, 1.1, -19.6)), ('js', (36.6, 1.6, 0.6), (36.6, 1, 3))):
        if only and name not in only:
            continue
        cam.location = at(*eye)
        cam.rotation_euler = (at(*target) - at(*eye)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(ROOT, '.playwright-mcp', f'works-{name}.png')
        bpy.ops.render.render(write_still=True)

if 'bake' in args:
    scene.cycles.samples = 110
    scene.cycles.use_adaptive_sampling = False
    for m in bpy.data.materials:
        b = m.node_tree.nodes.get('Principled BSDF')
        if not b:
            continue
        for k in list(b.inputs['Metallic'].links):
            m.node_tree.links.remove(k)
        b.inputs['Metallic'].default_value = 0
    for name, o in sorted(objects.items(), key=lambda x: x[0] in ('walls', 'seal')):
        if name in ('walls', 'seal'):  # last, and as if nothing were cut out: a clear corner would take no light, and the whole picture would be dark
            for m in o.data.materials:
                shader = m.node_tree.nodes['Principled BSDF']
                for name, plain in (('Alpha', 1), ('Base Color', (0.8, 0.8, 0.8, 1))):
                    for k in list(shader.inputs[name].links):
                        m.node_tree.links.remove(k)
                    shader.inputs[name].default_value = plain
        bake_points(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'works.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=15,
                              export_draco_normal_quantization=8, export_draco_texcoord_quantization=13, export_draco_color_quantization=10)
