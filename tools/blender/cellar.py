"""Builds the basement: a nitrogen plant, down a stair from the garden.

blender -b --factory-startup -t 8 -P tools/blender/cellar.py -- [preview] [bake]
The plan is in src/cellar.json, which the game reads too. The floor is at 0 here; the game sinks it.
The light is worked out twice: with the lamps on (red, green, blue) and off (kept in the alpha).
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import ROOT, Part, add_points, at, bake_points, bar_between, shuffle, tube_between  # noqa: E402

PI = math.pi
P = json.load(open(os.path.join(ROOT, 'src', 'cellar.json')))
H, S, HIGH, DEEP = P['hall'], P['stair'], P['high'], -P['floor']
X0, X1, Z0, Z1 = H['minX'], H['maxX'], H['minZ'], H['maxZ']
L = P['lift']
LX0, LX1, LZ, LHW, LS, LD = L['x0'], L['x1'], L['z'], L['hw'], L['side'], L['door']
WAY, LTOP = L['way'], L['way'] + 2.75
RAINBOW = ('red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet')
bpy.ops.wm.read_factory_settings(use_empty=True)
shell = Part('shell')
fine = Part('static')
cold = Part('cold')  # frost will creep along these
art = Part('art')  # illumination on the walls: it never lost its colour
R = shuffle(11)
FACE = (PI / 2, 0, 0)  # turns something that stands on y so that it looks along z


def wall(mat, x0, x1, y0, y1, z0, z1):
    shell.box(mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)), bevel=0)


# ---------------------------------------------------------------- the hall
T = 0.4
SX0, SX1 = S['x'] - S['hw'], S['x'] + S['hw']
wall('concrete', X0 - T, X1 + T, -0.2, 0, Z0 - T, Z1 + T)
wall('concrete', X0 - T, X1 + T, HIGH, HIGH + 0.2, Z0 - T, Z1 + T)
wall('brick', X0 - T, X0, 0, HIGH, Z0 - T, Z1 + T)
for z0, z1, y0 in ((Z0 - T, LZ - LHW, 0), (LZ - LHW, LZ + LHW, LD), (LZ + LHW, Z1 + T, 0)):  # with the way into the lift
    wall('brick', X1, X1 + T, y0, HIGH, z0, z1)
wall('brick', X0, X1, 0, HIGH, Z1, Z1 + T)
wall('brick', X0, SX0, 0, HIGH, Z0 - T, Z0)
wall('brick', SX1, X1, 0, HIGH, Z0 - T, Z0)
wall('brick', SX0, SX1, S['head'], HIGH, Z0 - T, Z0)
for x0, x1, z, s in ((X0, SX0, Z0, 1), (SX1, X1, Z0, 1), (X0, X1, Z1, -1)):  # a foot of painted plaster, as in every old plant
    fine.box('paint.green', ((x0 + x1) / 2, 0.62, z + s * 0.012), (x1 - x0, 1.24, 0.024), bevel=0)
    fine.box('paint.dark', ((x0 + x1) / 2, 1.27, z + s * 0.014), (x1 - x0, 0.06, 0.028), bevel=0)
for x, s, z0, z1 in ((X0, 1, Z0, Z1), (X1, -1, Z0, LZ - LHW - 0.1), (X1, -1, LZ + LHW + 0.1, Z1)):
    fine.box('paint.green', (x + s * 0.012, 0.62, (z0 + z1) / 2), (0.024, 1.24, z1 - z0), bevel=0)
    fine.box('paint.dark', (x + s * 0.014, 1.27, (z0 + z1) / 2), (0.028, 0.06, z1 - z0), bevel=0)
for x in (-7.4, -3.6, 2.2, 5.8):  # beams that carry the factory
    fine.box('iron', (x, HIGH - 0.03, (Z0 + Z1) / 2), (0.32, 0.05, Z1 - Z0), bevel=0)
    fine.box('iron', (x, HIGH - 0.2, (Z0 + Z1) / 2), (0.05, 0.32, Z1 - Z0), bevel=0)
    fine.box('iron', (x, HIGH - 0.36, (Z0 + Z1) / 2), (0.32, 0.05, Z1 - Z0), bevel=0)
for x in (-3.6, 2.2):  # and two columns under them
    fine.box('iron', (x, HIGH / 2 - 0.2, -8.4), (0.05, HIGH - 0.4, 0.34), bevel=0.006, segments=1)
    for s in (-1, 1):
        fine.box('iron', (x, HIGH / 2 - 0.2, -8.4 + s * 0.17), (0.34, HIGH - 0.4, 0.04), bevel=0.006, segments=1)
    fine.box('concrete', (x, 0.12, -8.4), (0.62, 0.24, 0.62), bevel=0.03, segments=1)
    for k in range(6):
        fine.box('paint.yellow' if k % 2 else 'paint.dark', (x, 0.42 + k * 0.2, -8.4), (0.36, 0.2, 0.4), bevel=0.004, segments=1)

# ---------------------------------------------------------------- illumination over the green, as in the room above
def band(x0, z0, x1, z1, n):
    long = math.hypot(x1 - x0, z1 - z0)
    k = max(1, round(long / 1.3))
    for i in range(k):
        t = (i + 0.5) / k
        x, z = x0 + (x1 - x0) * t + n[0] * 0.01, z0 + (z1 - z0) * t + n[2] * 0.01
        art.picture('band', (x, 1.54, z), long / k, 0.42, n)
        c = RAINBOW[len(art.pieces) // 2 % 7]  # and a line of powder paint in the seven colours under it
        art.box(f'paint.{c}', (x, 1.275, z), (long / k, 0.075, 0.05) if n[2] else (0.05, 0.075, long / k), bevel=0)


for a in ((X0, Z0, SX0, Z0, (0, 0, 1)), (SX1, Z0, X1, Z0, (0, 0, 1)), (X1, Z1, X0, Z1, (0, 0, -1)), (X0, Z1, X0, Z0, (1, 0, 0)), (X1, Z0, X1, LZ - LHW - 0.12, (-1, 0, 0)), (X1, LZ + LHW + 0.12, X1, Z1, (-1, 0, 0))):
    band(*a)
for name, x, y, z, r, n in (('shamsa1', -5.5, 2.62, Z0, 0.82, (0, 0, 1)), ('shamsa2', -3.6, 2.62, Z0, 0.56, (0, 0, 1)), ('shamsa1', -1.7, 2.62, Z0, 0.82, (0, 0, 1)), ('shamsa2', 4.95, 2.62, Z0, 0.6, (0, 0, 1)),
                            ('shamsa2', -8.6, 2.2, Z1, 0.44, (0, 0, -1)), ('shamsa1', -5.6, 2.2, Z1, 0.44, (0, 0, -1)), ('shamsa2', 1.4, 2.2, Z1, 0.44, (0, 0, -1)), ('shamsa1', 5.4, 2.2, Z1, 0.44, (0, 0, -1)),
                            ('shamsa1', X0, 2.2, -12.2, 0.44, (1, 0, 0)), ('shamsa2', X0, 2.2, -8.6, 0.44, (1, 0, 0)), ('shamsa1', X0, 2.2, -5.8, 0.44, (1, 0, 0)), ('shamsa2', X0, 2.2, -1.2, 0.44, (1, 0, 0)),
                            ('shamsa2', X1, 2.2, -8.4, 0.44, (-1, 0, 0)), ('shamsa1', X1, 2.2, -5.0, 0.44, (-1, 0, 0)), ('shamsa2', X1, 2.2, -1.6, 0.44, (-1, 0, 0))):
    art.picture(name, (x + n[0] * 0.012, y, z + n[2] * 0.012), r * 2, r * 2, n)

# ---------------------------------------------------------------- the stair
steps = 22
rise, run = DEEP / steps, (S['foot'] - S['top']) / steps
GATE = -20.95
TOP = DEEP + S['head']
for s in (-1, 1):
    x = S['x'] + s * (S['hw'] + 0.15)
    wall('brick', x - 0.15, x + 0.15, -0.1, TOP + 0.1, S['wall'], S['foot'] - T)
wall('concrete', SX0, SX1, DEEP - 0.3, DEEP, GATE, S['top'])
wall('concrete', SX0 - 0.1, SX1 + 0.1, TOP, TOP + 0.2, S['wall'], S['top'] + 0.1)
for k in range(steps):
    y, z = DEEP - (k + 1) * rise, S['top'] + (k + 0.5) * run
    fine.box('concrete', (S['x'], y - 0.2, z), (S['hw'] * 2, 0.4, run + 0.02), bevel=0.012, segments=1)
    fine.box('iron', (S['x'], y - 0.015, z - run / 2 + 0.03), (S['hw'] * 2 - 0.1, 0.04, 0.05), bevel=0.006, segments=1)
slope = math.atan2(DEEP, S['foot'] - S['top'])
long = math.hypot(DEEP, S['foot'] - S['top'])
shell.box('concrete', (S['x'], TOP - DEEP / 2 + 0.1 / math.cos(slope), (S['top'] + S['foot']) / 2), (S['hw'] * 2 + 0.2, 0.2, long), (slope, 0, 0), bevel=0)
for s in (-1, 1):  # handrails
    x = S['x'] + s * (S['hw'] - 0.09)
    fine.pipe('steel.brass', [(x, DEEP + 0.95, S['top'] - 0.5), (x, DEEP + 0.95, S['top']), (x, 0.95, S['foot']), (x, 0.95, S['foot'] + 0.35), (x, 0.2, S['foot'] + 0.35)], 0.022, 0.12, 8)
    for k in range(5):
        t = (k + 0.5) / 5
        fine.box('iron', (x + s * 0.045, DEEP + 0.92 - DEEP * t, S['top'] + (S['foot'] - S['top']) * t), (0.09, 0.03, 0.03), bevel=0)

# ---------------------------------------------------------------- 1: the compressor
fx, fy, fz = P['flywheel']
cz = -3.55
fine.box('concrete', (fx, 0.12, cz), (3.4, 0.24, 1.7), bevel=0.03)
fine.box('paint.teal', (fx, 0.78, cz), (1.5, 1.08, 0.95), bevel=0.09, segments=3)
fine.box('paint.teal', (fx, 0.32, cz), (1.8, 0.2, 1.2), bevel=0.04)
fine.lathe('paint.teal', (fx, fy, cz + 0.1), [(0, -0.75), (0.3, -0.75), (0.34, -0.7), (0.34, 0.5), (0, 0.5)], FACE, 32)
for s in (-1, 1):  # two cylinders with ribs, leaning apart
    lean = (0, 0, -s * 0.5)
    up = Vector((math.sin(s * 0.5), math.cos(s * 0.5), 0))
    foot = Vector((fx + s * 0.32, 1.2, cz))
    fine.rod('paint.teal', foot + up * 0.38, 0.25, 0.8, lean, 28)
    for k in range(8):
        fine.rod('iron', foot + up * (0.14 + k * 0.085), 0.36, 0.03, lean, 28, 0.006)
    fine.rod('paint.red', foot + up * 0.86, 0.33, 0.14, lean, 28, 0.03)
    fine.bolts('steel.steel', foot + up * 0.94, 0.24, 6, 0.022)
    rod = Part('rod_a' if s < 0 else 'rod_b', tuple(foot + up * 0.92))
    rod.rod('steel.steel', foot + up * 1.06, 0.05, 0.4, lean, 18)
    rod.rod('steel.brass', foot + up * 1.28, 0.09, 0.08, lean, 18)
wheel = Part('flywheel', (fx, fy, fz))
wheel.ring('iron', (fx, fy, fz), 1.02, 0.085, FACE, 72, 12, 1.4)
wheel.ring('steel.steel', (fx, fy, fz - 0.03), 1.1, 0.02, FACE, 72, 6, 4)
wheel.rod('iron', (fx, fy, fz), 0.2, 0.34, FACE, 28)
wheel.rod('steel.steel', (fx, fy, fz - 0.05), 0.08, 0.42, FACE, 20)
for k in range(6):
    a = k * PI / 3 + PI / 2
    tube_between(wheel, 'iron', (fx + 0.15 * math.cos(a), fy + 0.15 * math.sin(a), fz), (fx + 0.98 * math.cos(a), fy + 0.98 * math.sin(a), fz), 0.045, 12)
wheel.box('paint.white', (fx, fy + 1.03, fz - 0.08), (0.2, 0.17, 0.12), bevel=0.02)  # the mark
fine.rod('steel.steel', (fx, fy, (fz + cz) / 2), 0.075, 1.0, FACE, 20)
fine.box('iron', (fx, fy + 1.42, fz + 0.3), (0.06, 0.06, 0.7), bevel=0.008)  # a hand that shows where the top is
fine.box('iron', (fx, 1.95 + 0.4, fz + 0.62), (0.06, 0.86, 0.06), bevel=0.008)
fine.lathe('paint.red', (fx, fy + 1.24, fz - 0.06), [(0, 0), (0.09, 0.16), (0, 0.18)], sides=4)
# the bottle that keeps the air
fine.lathe('paint.blue', (-9.7, 0.25, -3.6), [(0, 0), (0.35, 0.03), (0.52, 0.18), (0.55, 0.35), (0.55, 2.35), (0.5, 2.55), (0.32, 2.7), (0, 2.75)], sides=36)
for k in range(3):
    a = k * 2 * PI / 3
    fine.box('iron', (-9.7 + 0.42 * math.cos(a), 0.17, -3.6 + 0.42 * math.sin(a)), (0.1, 0.34, 0.1), bevel=0.01)
for y in (0.75, 1.55, 2.35):
    fine.ring('iron', (-9.7, y, -3.6), 0.55, 0.018, sides=40, tube=6)
fine.pipe('steel.steel', [(fx - 0.85, 2.0, cz), (fx - 0.85, 2.75, cz), (-9.7, 2.75, cz), (-9.7, 2.6, cz)], 0.06, 0.2, 14, 0.9)


def housing(x, y, z, r, foot=None):
    """An empty clock: the game puts the dial and its needle in. Looks along -z"""
    fine.lathe('steel.brass', (x, y, z + 0.05), [(0, -0.05), (r + 0.02, -0.05), (r + 0.045, -0.02), (r + 0.045, 0.06), (r + 0.015, 0.085), (r, 0.06), (0, 0.05)], (-PI / 2, 0, 0), 40)
    if foot is not None:
        fine.rod('steel.brass', (x, (y - r + foot) / 2, z + 0.06), 0.022, y - r - foot, sides=12)


ax, ay, az = P['air']
housing(ax, ay, az, 0.24)
fine.pipe('steel.brass', [(ax, ay, az + 0.1), (ax, ay, -3.6), (-9.2, ay, -3.6)], 0.022, 0.1, 10)
fine.box('iron', (ax, ay / 2 - 0.12, az + 0.1), (0.05, ay - 0.24, 0.05), bevel=0.006)

# ---------------------------------------------------------------- two dryers on the way
for x, c in ((-4.65, 'yellow'), (-3.75, 'yellow')):
    fine.lathe(f'paint.{c}', (x, 0.3, -0.9), [(0, 0), (0.25, 0.03), (0.36, 0.14), (0.38, 0.3), (0.38, 1.7), (0.33, 1.9), (0.2, 2.0), (0, 2.03)], sides=32)
    for k in range(3):
        a = k * 2 * PI / 3 + 0.5
        fine.box('iron', (x + 0.28 * math.cos(a), 0.2, -0.9 + 0.28 * math.sin(a)), (0.07, 0.4, 0.07), bevel=0.008, segments=1)
    fine.ring('iron', (x, 0.62, -0.9), 0.38, 0.016, sides=32, tube=6)
    fine.ring('iron', (x, 1.95, -0.9), 0.38, 0.016, sides=32, tube=6)
fine.pipe('steel.steel', [(fx + 0.85, 2.0, cz), (fx + 0.85, 2.6, cz), (-4.65, 2.6, cz), (-4.65, 2.6, -0.9), (-4.65, 2.3, -0.9)], 0.06, 0.2, 14, 0.9)
fine.pipe('steel.steel', [(-4.65, 2.45, -0.9), (-3.75, 2.45, -0.9), (-3.75, 2.3, -0.9)], 0.05, 0.12, 12)
fine.pipe('steel.steel', [(-3.75, 0.45, -0.9), (-3.3, 0.45, -0.9), (-3.3, 0.45, -2.7), (-3.3, 1.2, -2.7), (2.05, 1.2, -2.7), (2.05, 2.75, -2.7), (2.05, 2.75, -1.2), (0.0, 2.75, -1.2), (0.0, 2.75, 0.2)], 0.07, 0.2, 16, 1.0)

# ---------------------------------------------------------------- 2: three valves, joined by chains
for i, ((x, y, z), (dx, dy, dz)) in enumerate(zip(P['valves'], P['dials'])):
    c = ('red', 'yellow', 'blue', 'lime')[i]
    fine.lathe('iron', (x, y, -2.7), [(0, -0.2), (0.15, -0.2), (0.17, -0.12), (0.17, 0.12), (0.15, 0.2), (0, 0.2)], (0, 0, PI / 2), 24)
    for s in (-1, 1):
        fine.rod('iron', (x + s * 0.24, y, -2.7), 0.13, 0.05, (0, 0, PI / 2), 24)
    fine.rod('steel.steel', (x, y, -2.86), 0.035, 0.32, FACE, 14)
    fine.box('iron', (x, 0.52, -2.7), (0.08, 1.04, 0.08), bevel=0.008)
    fine.box('iron', (x, 0.03, -2.7), (0.34, 0.06, 0.34), bevel=0.01)
    v = Part(f'valve{i}', (x, y, z))
    v.ring(f'paint.{c}', (x, y, z), 0.23, 0.024, FACE, 44, 10)
    v.rod('iron', (x, y, z), 0.05, 0.08, FACE, 18)
    for k in range(4):
        a = k * PI / 2 + PI / 2
        tube_between(v, 'paint.white' if k == 0 else f'paint.{c}', (x, y, z), (x + 0.23 * math.cos(a), y + 0.23 * math.sin(a), z), 0.022 if k == 0 else 0.016, 10)
    v.gear('steel.steel', (x, y, z + 0.09), 0.1, 14, 0.03, 0)
    housing(dx, dy, dz, 0.24, y + 0.12)
for (xa, y, z), (xb, _, _) in zip(P['valves'], P['valves'][1:]):
    for s in (-1, 1):  # the chain, link by link, above and below
        n = 34
        for k in range(n):
            u = xa + (xb - xa) * (k + 0.5) / n
            fine.box('steel.steel', (u, y + s * 0.125, z + 0.09), ((xb - xa) / n * 0.82, 0.03, 0.026 if k % 2 else 0.014), bevel=0.003, segments=1)

# ---------------------------------------------------------------- 3: the cold tower
tx, tz = -0.4, 0.45
fine.rod('concrete', (tx, 0.1, tz), 1.0, 0.2, sides=40)
cold.lathe('steel.steel', (tx, 0.2, tz), [(0, 0), (0.7, 0), (0.78, 0.08), (0.78, 2.5), (0.6, 2.72), (0.6, 3.25), (0.45, 3.45), (0.2, 3.55), (0, 3.57)], sides=48)
for y in (0.55, 1.2, 1.85, 2.5):
    cold.ring('steel.steel', (tx, y, tz), 0.78, 0.022, sides=48, tube=8)
for s in (-1, 1):  # a ladder on its side
    fine.box('paint.yellow', (tx + 0.98, 1.75, tz + s * 0.2), (0.04, 3.4, 0.04), bevel=0.006, segments=1)
for k in range(11):
    tube_between(fine, 'paint.yellow', (tx + 0.98, 0.35 + k * 0.29, tz - 0.2), (tx + 0.98, 0.35 + k * 0.29, tz + 0.2), 0.014, 8)
gx, gy, gz = P['glass']
for y in (gy - 0.06, gy + 1.26):  # what holds the glass
    fine.box('steel.brass', (gx, y, gz), (0.26, 0.09, 0.2), bevel=0.02)
    fine.rod('steel.brass', (gx, y, (gz + tz - 0.76) / 2 - 0.02), 0.04, 0.26, FACE, 14)
for s in (-1, 1):
    fine.rod('steel.brass', (gx + s * 0.11, gy + 0.6, gz), 0.01, 1.3, sides=8)
# the white box beside it, where the cold is kept in
fine.box('paint.white', (-2.35, 1.75, 0.7), (1.5, 3.3, 1.3), bevel=0.04)
fine.box('iron', (-2.35, 0.06, 0.7), (1.6, 0.12, 1.4), bevel=0.02)
for y in (0.7, 1.75, 2.8):
    fine.box('steel.steel', (-2.35, y, 0.7), (1.54, 0.05, 1.34), bevel=0.01, segments=1)
for x in (-2.95, -1.75):
    for y in (0.25, 1.2, 2.3, 3.25):
        fine.rod('steel.steel', (x, y, 0.03), 0.025, 0.04, FACE, 6)
for y in (0.9, 1.6, 2.4):
    cold.pipe('steel.steel', [(-1.62, y, 0.45), (-1.1, y, 0.45)], 0.07, 0.1, 14)
    cold.ring('iron', (-1.36, y, 0.45), 0.075, 0.03, (0, 0, PI / 2), 24, 8)

# the tank where the nitrogen waits
cold.lathe('paint.white', (3.3, 1.15, -0.1), [(0, -1.5), (0.35, -1.47), (0.62, -1.3), (0.74, -1.05), (0.74, 1.05), (0.62, 1.3), (0.35, 1.47), (0, 1.5)], (0, 0, PI / 2), 44)
for x in (2.4, 4.2):
    fine.box('iron', (x, 0.3, -0.1), (0.16, 0.6, 1.15), bevel=0.02)
    cold.ring('steel.steel', (x, 1.15, -0.1), 0.745, 0.02, (0, 0, PI / 2), 44, 6)


def letters(word, cx, y, z, size, mat, turn=PI):
    curve = bpy.data.curves.new('name', 'FONT')
    curve.body, curve.size, curve.extrude, curve.align_x = word, size, 0.008, 'CENTER'
    curve.resolution_u = 3
    o = bpy.data.objects.new('name', curve)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    bpy.data.objects.remove(o)
    fine.place(bm, mat, (cx, y, z), (0, turn, 0), 30)


letters('N', 3.42, 1.02, -0.86, 0.62, 'paint.blue')
letters('2', 3.06, 0.93, -0.86, 0.34, 'paint.blue')
cold.pipe('steel.steel', [(0.3, 0.75, 0.3), (1.2, 0.75, 0.3), (1.2, 1.15, 0.3), (1.2, 1.15, -0.1), (1.9, 1.15, -0.1)], 0.075, 0.18, 16, 0.7)
cold.pipe('steel.steel', [(3.3, 1.8, -0.1), (3.3, 2.7, -0.1), (3.3, 2.7, -5.2), (3.3, 2.3, -5.8), (3.3, 1.6, -5.8)], 0.075, 0.25, 16, 0.8)
cold.pipe('steel.steel', [(0.1, 3.2, 0.45), (1.4, 3.2, 0.45), (3.3, 3.2, 0.45), (3.3, 2.4, 0.2)], 0.05, 0.25, 12, 0.8)

# ---------------------------------------------------------------- 4: turbine and generator on one shaft
gz_ = -5.8
fine.box('concrete', (5.0, 0.14, gz_), (4.4, 0.28, 1.6), bevel=0.03)
for z in (gz_ - 0.45, gz_ + 0.45):
    fine.box('iron', (5.0, 0.36, z), (4.1, 0.16, 0.16), bevel=0.01)
AXLE = 1.05
fine.lathe('paint.red', (3.55, AXLE, gz_), [(0, -0.55), (0.28, -0.55), (0.34, -0.45), (0.42, -0.4), (0.66, 0.1), (0.7, 0.15), (0.7, 0.4), (0.6, 0.48), (0.2, 0.5), (0, 0.5)], (0, 0, -PI / 2), 44)
fine.bolts('steel.steel', (3.93, AXLE, gz_), 0.65, 14, 0.026, 'x')
fine.box('paint.red', (3.55, 0.5, gz_), (0.6, 0.3, 0.7), bevel=0.03)
fine.lathe('paint.blue', (5.95, AXLE, gz_), [(0, -0.95), (0.3, -0.95), (0.56, -0.85), (0.62, -0.75), (0.62, 0.75), (0.56, 0.85), (0.3, 0.95), (0, 0.95)], (0, 0, -PI / 2), 44)
for k in range(16):  # ribs
    a = k * 2 * PI / 16
    fine.box('paint.blue', (5.95, AXLE + 0.65 * math.cos(a), gz_ + 0.65 * math.sin(a)), (1.4, 0.09, 0.03), (a, 0, 0), 0.006, 1)
fine.box('paint.blue', (5.95, 0.5, gz_), (1.3, 0.3, 0.8), bevel=0.03)
fine.box('iron', (5.95, 1.8, gz_), (0.5, 0.26, 0.36), bevel=0.02)
rotor = Part('rotor', (4.6, AXLE, gz_))  # the coupling can be seen turning
rotor.rod('steel.steel', (4.6, AXLE, gz_), 0.09, 1.1, (0, 0, PI / 2), 24)
for dx in (-0.09, 0.09):
    rotor.rod('steel.steel', (4.6 + dx, AXLE, gz_), 0.36, 0.09, (0, 0, PI / 2), 40, 0.01)
for k in range(8):
    a = k * PI / 4
    rotor.box('paint.yellow' if k % 2 else 'paint.dark', (4.6, AXLE + 0.365 * math.cos(a), gz_ + 0.365 * math.sin(a)), (0.3, 0.02, 0.2), (a, 0, 0), 0.004, 1)
fine.pipe('iron', [(3.55, 1.6, gz_), (3.9, 2.2, gz_ + 0.1), (3.9, HIGH, gz_ + 0.1)], 0.16, 0.25, 20, 0.8)
x, y, z = P['throttle']
fine.pipe('steel.steel', [(3.6, AXLE, gz_ - 0.6), (3.6, AXLE, -6.78), (x, AXLE + 0.1, -6.78), (x, y, -6.78)], 0.045, 0.12, 12)
fine.box('iron', (x, 0.52, -6.74), (0.09, 1.04, 0.09), bevel=0.01)
fine.box('iron', (x, 0.03, -6.74), (0.4, 0.06, 0.36), bevel=0.01)
fine.rod('steel.steel', (x, y, -6.8), 0.035, 0.24, FACE, 14)
th = Part('throttle', (x, y, z))
th.ring('paint.red', (x, y, z), 0.27, 0.028, FACE, 44, 10)
th.rod('iron', (x, y, z), 0.06, 0.1, FACE, 18)
for k in range(3):
    a = k * 2 * PI / 3 + PI / 2
    tube_between(th, 'paint.white' if k == 0 else 'paint.red', (x, y, z), (x + 0.27 * math.cos(a), y + 0.27 * math.sin(a), z), 0.02, 10)
housing(*P['steam'], 0.3, y + 0.14)

# ---------------------------------------------------------------- 5: the switchboard
mx, my, mz = P['main']
for k in range(3):
    px = mx + (k - 1) * 1.24
    fine.box('stone', (px, 1.35, Z0 + 0.13), (1.2, 2.3, 0.08), bevel=0.02)
    for s in (-1, 1):
        fine.rod('steel.brass', (px + s * 0.5, 0.32, Z0 + 0.19), 0.03, 0.05, FACE, 8)
        fine.rod('steel.brass', (px + s * 0.5, 2.38, Z0 + 0.19), 0.03, 0.05, FACE, 8)
fine.box('iron', (mx, 0.09, Z0 + 0.2), (3.8, 0.18, 0.4), bevel=0.02)
fine.box('steel.brass', (mx, 2.56, Z0 + 0.16), (3.8, 0.07, 0.12), bevel=0.01)
for side in (-1, 1):  # knife switches of copper, for show
    for k in range(3):
        kx = mx + side * 1.24 + (k - 1) * 0.3
        for y in (0.85, 1.4):
            fine.box('steel.brass', (kx, y, Z0 + 0.2), (0.07, 0.1, 0.08), bevel=0.008, segments=1)
        fine.box('steel.brass', (kx, 1.13, Z0 + 0.25), (0.035, 0.62, 0.02), (0.12, 0, 0), 0.004, 1)
        fine.rod('paint.dark', (kx, 1.47, Z0 + 0.31), 0.025, 0.16, sides=12)
for vx, vy, vz in P['volts']:
    fine.lathe('steel.brass', (vx, vy, Z0 + 0.17), [(0, 0), (0.21, 0), (0.22, 0.02), (0.22, 0.06), (0.195, 0.075), (0.19, 0.06), (0, 0.05)], FACE, 36)
main = Part('main', (mx, my - 0.25, Z0 + 0.24))
for s in (-1, 1):
    main.box('steel.brass', (mx + s * 0.16, my, Z0 + 0.3), (0.045, 0.6, 0.03), bevel=0.006, segments=1)
    fine.box('steel.brass', (mx + s * 0.16, my - 0.25, Z0 + 0.21), (0.1, 0.12, 0.12), bevel=0.01, segments=1)
    fine.box('steel.brass', (mx + s * 0.16, my - 0.72, Z0 + 0.21), (0.1, 0.12, 0.12), bevel=0.01, segments=1)
main.box('iron', (mx, my + 0.28, Z0 + 0.3), (0.42, 0.06, 0.05), bevel=0.01)
main.rod('paint.red', (mx, my + 0.36, Z0 + 0.3), 0.04, 0.34, (0, 0, PI / 2), 18)
for k in range(9):  # thick cables, up and away to every part of the factory
    kx = mx - 1.4 + k * 0.35
    fine.pipe(f'paint.{("dark", "red", "blue")[k % 3]}', [(kx, 2.55, Z0 + 0.12), (kx, HIGH - 0.45 - 0.05 * (k % 3), Z0 + 0.12), (kx, HIGH - 0.45 - 0.05 * (k % 3), Z0 + 0.6 + k * 0.09), ((X1 - 0.3) if k % 2 else X0 + 0.3, HIGH - 0.45 - 0.05 * (k % 3), Z0 + 0.6 + k * 0.09)], 0.024, 0.15, 7)

# ---------------------------------------------------------------- the corner of what comes later: a computer, and something under a cloth
sx, sy, sz = P['screen']
fine.box('wood', (6.75, 0.76, -12.5), (1.5, 0.06, 0.8), bevel=0.01)
for ex in (-0.68, 0.68):
    for ez in (-0.32, 0.32):
        fine.box('wood', (6.75 + ex, 0.37, -12.5 + ez), (0.07, 0.74, 0.07), bevel=0.008, segments=1)
fine.box('paint.cream', (sx, sy - 0.02, sz - 0.3), (0.56, 0.46, 0.5), bevel=0.04)
fine.box('paint.cream', (sx, sy, sz - 0.03), (0.6, 0.5, 0.06), bevel=0.02)
fine.box('paint.cream', (sx, 0.82, sz - 0.25), (0.62, 0.08, 0.5), bevel=0.015)
fine.box('paint.cream', (sx, 0.81, sz + 0.2), (0.56, 0.04, 0.2), (0.08, 0, 0), 0.01)
for j in range(4):
    for i in range(12):
        fine.box('paint.dark', (sx - 0.23 + i * 0.042, 0.837 - j * 0.003, sz + 0.13 + j * 0.043), (0.034, 0.014, 0.034), bevel=0.003, segments=1)
rx, rz = 6.8, -9.45
fine.rod('iron', (rx, 0.2, rz), 0.5, 0.4, sides=32)
fine.rod('paint.flame', (rx, 0.55, rz), 0.34, 0.34, sides=32)
j1, j2, j3 = Vector((rx, 0.95, rz)), Vector((rx - 0.1, 1.75, rz + 0.15)), Vector((rx - 0.75, 1.45, rz - 0.1))
for q in (j1, j2):
    fine.rod('iron', q, 0.17, 0.4, FACE, 28)
bar_between(fine, 'paint.flame', j1, j2, 0.24, 0.22)
bar_between(fine, 'paint.flame', j2, j3, 0.18, 0.16)
fine.lathe('iron', j3, [(0, -0.09), (0.09, -0.07), (0.11, 0), (0.09, 0.07), (0, 0.09)], sides=24)
for k, (dy, dz) in enumerate(((0.05, -0.06), (0.06, 0), (0.05, 0.06), (-0.05, 0.02))):  # a hand, half open
    a = j3 + Vector((-0.06, dy, dz))
    b = a + Vector((-0.13, 0.03 if k < 3 else -0.03, 0))
    c = b + Vector((-0.08, -0.06 if k < 3 else 0.05, 0))
    tube_between(fine, 'steel.steel', a, b, 0.02, 10)
    tube_between(fine, 'steel.steel', b, c, 0.016, 10)
fine.pipe('paint.dark', [(sx, 0.9, sz - 0.5), (7.7, 0.9, -12.9), (7.75, 0.1, -12.4), (7.7, 0.05, -11), (rx + 0.4, 0.1, rz)], 0.025, 0.2, 8)
import bmesh  # noqa: E402
bm = bmesh.new()  # the cloth has slipped off the arm
n, rows = 48, []
for r in range(13):
    row = []
    for k in range(n):
        a, t = 2 * PI * k / n, r / 12
        c, s = math.cos(a), math.sin(a)
        fold = 0.07 * t * math.sin(k * 2 * PI * 9 / n) + 0.05 * noise.noise(Vector((c * 2, s * 2, t * 3)))
        rad = 0.15 + 0.36 * t ** 0.6 + fold
        y = 1.93 - 0.05 * t - 1.75 * max(0, t - 0.2) ** 0.9 * (0.72 + 0.28 * c)
        row.append(bm.verts.new((rx + 0.06 + c * rad, max(0.42, y), rz + 0.1 + s * rad)))
    rows.append(row)
bm.faces.new(rows[0])
for a, b in zip(rows, rows[1:]):
    for k in range(n):
        bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
fine.place(bm, 'canvas.cream', (0, 0, 0), (0, 0, 0), 80)

# ---------------------------------------------------------------- what stands around
for i in range(8):  # bottles, each with its own shoulder
    bx, bz = -10.62 + (i % 2) * 0.27, -10.1 + i * 0.42
    fine.lathe('iron', (bx, 0, bz), [(0, 0), (0.115, 0), (0.12, 0.03), (0.12, 1.2)], sides=20)
    fine.lathe(f'paint.{RAINBOW[i % 7]}', (bx, 1.2, bz), [(0.121, 0), (0.115, 0.1), (0.06, 0.2), (0.035, 0.22), (0.035, 0.3), (0, 0.31)], sides=20)
for y in (0.5, 1.05):
    fine.box('iron', (-10.2, y, -8.6), (0.03, 0.05, 3.5), bevel=0)
for px, pz, c in ((7.2, 1.1, 'yellow'), (-10.2, 0.6, 'red'), (-10.25, 1.3, 'blue')):
    fine.lathe(f'paint.{c}', (px, 0, pz), [(0, 0), (0.29, 0), (0.3, 0.03), (0.29, 0.3), (0.31, 0.32), (0.29, 0.34), (0.29, 0.6), (0.31, 0.62), (0.29, 0.64), (0.29, 0.88), (0.3, 0.9), (0.27, 0.87), (0, 0.87)], sides=30)
fine.pipe('iron', [(X0 + 0.25, 3.0, Z0 + 0.2), (X0 + 0.25, 3.0, Z1 - 0.2), (X1 - 0.25, 3.0, Z1 - 0.2), (X1 - 0.25, 3.0, Z0 + 0.3)], 0.09, 0.3, 14, 2.4)
fine.pipe('steel.steel', [(X0 + 0.2, 2.72, Z0 + 0.2), (X0 + 0.2, 2.72, Z1 - 0.18), (X1 - 0.2, 2.72, Z1 - 0.18)], 0.045, 0.2, 10, 2.4)
for lx, ly, lz in P['lamps']:  # enamel shades; the game lights the bulbs
    fine.lathe('paint.green', (lx, ly, lz), [(0.3, 0), (0.31, 0.01), (0.22, 0.12), (0.08, 0.2), (0.05, 0.3), (0, 0.3)], sides=32)
    fine.lathe('paint.white', (lx, ly, lz), [(0.295, 0.004), (0.21, 0.11), (0.0, 0.17)], sides=32)
    fine.rod('iron', (lx, (ly + 0.3 + HIGH) / 2, lz), 0.012, HIGH - ly - 0.3, sides=8)
fine.box('iron', (0.4, HIGH - 0.02, -7.0), (1.5, 0.05, 1.5), bevel=0)  # a shaft up to the light, behind bars
for k in range(7):
    fine.box('paint.dark', (-0.2 + k * 0.2, HIGH - 0.06, -7.0), (0.03, 0.04, 1.4), bevel=0)

# ---------------------------------------------------------------- the lift, up into the works
shaft = Part('shaft')
lm = (LX0 + LX1) / 2


def side(mat, x0, x1, y0, y1, z0, z1):
    shaft.box(mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), bevel=0)


for s in (-1, 1):
    a, b = sorted((LZ + s * LS, LZ + s * (LS + 0.3)))
    side('brick', LX0 - T, LX1 + T, 0, LTOP, a, b)
    for x in (LX0 + 0.07, LX1 - 0.07):  # rails
        shaft.box('steel.steel', (x, LTOP / 2, LZ + s * (LS - 0.03)), (0.05, LTOP, 0.05), bevel=0)
for x0, y0, y1 in ((LX0 - T, 0, 0), (LX1, WAY, WAY)):  # one opening below on the left, one above on the right
    for s in (-1, 1):
        a, b = sorted((LZ + s * LHW, LZ + s * LS))
        side('brick', x0, x0 + T, 0, LTOP, a, b)
    if y0:
        side('brick', x0, x0 + T, 0, y0 - 0.12, LZ - LHW, LZ + LHW)
        side('concrete', x0, x0 + T, y0 - 0.12, y0, LZ - LHW, LZ + LHW)
    side('brick', x0, x0 + T, y0 + LD, LTOP, LZ - LHW, LZ + LHW)
side('concrete', LX0 - T, LX1, -0.1, 0, LZ - LS, LZ + LS)
side('concrete', LX0, LX1, LTOP, LTOP + 0.1, LZ - LS, LZ + LS)
for x, y, s in ((X1, 0, -1), (LX1 + T, WAY, 1)):  # an iron frame with warning stripes
    for k in (-1, 1):
        shaft.box('iron', (x + s * 0.03, y + LD / 2 + 0.05, LZ + k * (LHW + 0.06)), (0.09, LD + 0.1, 0.13), bevel=0.01, segments=1)
        for j in range(7):
            shaft.box('paint.yellow' if j % 2 else 'paint.dark', (x + s * 0.08, y + 0.15 + j * 0.3, LZ + k * (LHW + 0.06)), (0.012, 0.3, 0.12), bevel=0)
    shaft.box('iron', (x + s * 0.03, y + LD + 0.12, LZ), (0.11, 0.24, LHW * 2 + 0.26), bevel=0.012, segments=1)
    shaft.lathe('steel.brass', (x + s * 0.06, y + LD + 0.4, LZ), [(0, 0), (0.09, 0), (0.1, 0.03), (0.08, 0.08), (0.055, 0.09), (0, 0.06)], (0, 0, -s * PI / 2), 24)  # what holds the lamp over it
for name, x, y in (('gate_low', X1 + 0.2, 0), ('gate_high', LX1 + 0.2, WAY)):  # a lattice that folds to one side
    g = Part(name, (x, y, LZ - LHW))
    n = 6
    for k in range(n + 1):
        z = LZ - LHW + 0.02 + (LHW * 2 - 0.04) * k / n
        g.box('steel.brass', (x, y + LD / 2, z), (0.022, LD - 0.08, 0.026), bevel=0)
        if k < n:
            w = (LHW * 2 - 0.04) / n
            for j in range(6):
                for u, v in ((0, 1), (1, 0)):
                    bar_between(g, 'iron', (x + 0.014 * (1 if u else -1), y + 0.12 + j * 0.36, z + u * w), (x + 0.014 * (1 if u else -1), y + 0.42 + j * 0.36, z + v * w), 0.006, 0.02)
    for h in (0.04, LD - 0.04):
        shaft.box('iron', (x, y + h - (0.03 if h < 1 else -0.03), LZ), (0.07, 0.02, LHW * 2), bevel=0)
cabin = Part('cabin', (lm, 0, LZ))
cw, cd = LX1 - LX0 - 0.06, LS * 2 - 0.14
cabin.box('iron', (lm, -0.03, LZ), (cw, 0.1, cd), bevel=0)
for k in range(9):
    cabin.box('wood', (lm, 0.022, LZ - cd / 2 + cd * (k + 0.5) / 9), (cw - 0.04, 0.02, cd / 9 - 0.012), bevel=0.004, segments=1)
cabin.box('wood', (lm, 2.4, LZ), (cw, 0.06, cd), bevel=0.01, segments=1)
cabin.box('iron', (lm, 2.46, LZ), (0.14, 0.12, cd), bevel=0.01, segments=1)
for s in (-1, 1):
    z = LZ + s * (cd / 2 - 0.02)
    for x in (lm - cw / 2 + 0.03, lm + cw / 2 - 0.03):
        cabin.box('iron', (x, 1.2, z), (0.06, 2.36, 0.06), bevel=0.006, segments=1)
    for k in range(9):
        cabin.box('wood', (lm - cw / 2 + 0.06 + (cw - 0.12) * (k + 0.5) / 9, 0.5, z), ((cw - 0.12) / 9 - 0.008, 0.94, 0.03), bevel=0.006, segments=1)
    cabin.box('steel.brass', (lm, 0.99, z - s * 0.01), (cw - 0.1, 0.05, 0.06), bevel=0.01, segments=1)
    for k in range(1, 12):
        cabin.rod('iron', (lm - cw / 2 + 0.03 + (cw - 0.06) * k / 12, 1.69, z), 0.009, 1.38, sides=6)
    cabin.box('iron', (lm, 1.7, z), (cw - 0.1, 0.03, 0.02), bevel=0)
cabin.rod('steel.steel', (lm - 0.03, 4.9, LZ), 0.018, 4.8, sides=8)  # its ropes
cabin.rod('steel.steel', (lm + 0.03, 4.9, LZ), 0.018, 4.8, sides=8)
cabin.lathe('steel.brass', (lm, 2.28, LZ), [(0.13, 0), (0.14, 0.01), (0.09, 0.07), (0.03, 0.1), (0, 0.1)], sides=24)
kz = LZ - cd / 2 + 0.07
cabin.box('steel.brass', (lm, 1.3, kz), (0.2, 0.34, 0.09), bevel=0.02)  # the box with the handle
crank = Part('crank', (lm, 1.3, kz + 0.06))
crank.rod('steel.steel', (lm, 1.3, kz + 0.07), 0.035, 0.07, FACE, 18)
crank.box('steel.brass', (lm, 1.38, kz + 0.1), (0.032, 0.2, 0.018), bevel=0.006, segments=1)
crank.rod('paint.red', (lm, 1.47, kz + 0.14), 0.022, 0.09, FACE, 14)

# ================================================================ put together
objects = {p.name: p.join() for p in Part.all}
bm = bmesh.new()  # only what can be seen from inside
bm.from_mesh(objects['shell'].data)
gone = []
for f in bm.faces:
    p = f.calc_center_median() + f.normal * 0.05
    x, y, z = p.x, p.z, -p.y
    if not ((X0 < x < X1 and 0 < y < HIGH and Z0 < z < Z1) or (SX0 < x < SX1 and 0 < y < TOP and z <= Z0) or (X1 <= x < LX0 and 0 < y < LD and abs(z - LZ) < LHW)):
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(objects['shell'].data)
bm.free()
bm = bmesh.new()  # and of the shaft, its frames kept
bm.from_mesh(objects['shaft'].data)
gone = []
for f in bm.faces:
    q = f.calc_center_median()
    p = q + f.normal * 0.02
    x, y, z = p.x, p.z, -p.y
    if f.calc_area() > 0.2 and not (LX0 < x < LX1 and 0 < y < LTOP and abs(z - LZ) < LS) and not (LX1 <= x < LX1 + T and WAY < y < WAY + LD and abs(z - LZ) < LHW):
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(objects['shaft'].data)
bm.free()
add_points(objects['shell'], 0.36)
add_points(objects['shaft'], 0.4)
add_points(objects['cabin'], 0.5)
add_points(objects['static'], 0.9)
add_points(objects['cold'], 0.5)
add_points(objects['art'], 0.8)
print('TRIANGLES', sum(len(p.vertices) - 2 for o in objects.values() for p in o.data.polygons), {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objects.items()})

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.world = bpy.data.worlds.new('dark')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0


def light(name, kind, energy, colour, pos, down=True, **more):
    l = bpy.data.lights.new(name, kind)
    l.energy, l.color = energy, colour
    for k, v in more.items():
        setattr(l, k, v)
    o = bpy.data.objects.new(name, l)
    o.location = at(*pos)
    scene.collection.objects.link(o)
    return o


on = [light(f'lamp{i}', 'SPOT', 470, (1, 0.8, 0.55), (x, y + 0.02, z), spot_size=2.75, spot_blend=0.7, shadow_soft_size=0.1) for i, (x, y, z) in enumerate(P['lamps'])]
on += [light('cabin', 'POINT', 26, (1, 0.8, 0.55), (lm, 2.12, LZ), shadow_soft_size=0.06), light('landing', 'SPOT', 90, (1, 0.8, 0.55), (X1 - 0.5, LD + 0.9, LZ), spot_size=2.4, spot_blend=0.8, shadow_soft_size=0.1)]
on += [light('threshold', 'POINT', 60, (1, 0.83, 0.6), (LX1 + T + 0.9, WAY + 2.0, LZ), shadow_soft_size=0.2)]  # the hall above
on += [light(f'shaft{k}', 'POINT', 22, (1, 0.8, 0.55), (lm + 0.3, y, LZ + 0.6), shadow_soft_size=0.1) for k, y in enumerate((3.6, WAY + 0.9, WAY + 2.3))]
for i, (x, z, s) in enumerate(((-3.6, Z0, 1), (-7, Z1, -1), (3.4, Z1, -1))):  # the illumination is worth a lamp of its own
    o = light(f'art{i}', 'AREA', 70, (1, 0.86, 0.66), (x, HIGH - 0.5, z + s * 2.2), shape='RECTANGLE', size=6, size_y=0.3)
    o.rotation_euler = (at(x, 2.1, z) - at(x, HIGH - 0.5, z + s * 2.2)).to_track_quat('-Z', 'Y').to_euler()
    on.append(o)
on.append(light('fill', 'AREA', 80, (0.75, 0.85, 1), (-1.5, HIGH - 0.45, -6), shape='RECTANGLE', size=17, size_y=13))
day = light('day', 'AREA', 260, (0.8, 0.9, 1), (S['x'], DEEP + 1.3, GATE - 0.25), shape='RECTANGLE', size=1.4, size_y=2.2)
day.rotation_euler = (at(S['x'], 0.5, -14) - at(S['x'], DEEP + 1.3, GATE)).to_track_quat('-Z', 'Y').to_euler()
off = [day, light('shaft', 'SPOT', 260, (0.7, 0.85, 1), (0.4, HIGH - 0.1, -7), spot_size=1.15, spot_blend=0.5, shadow_soft_size=0.35),
       light('hush', 'AREA', 34, (0.7, 0.85, 1), (-1.5, HIGH - 0.45, -6), shape='RECTANGLE', size=17, size_y=13)]


def lamps(lit):
    for o in on:
        o.hide_render = not lit


args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if 'preview' in args:
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens_unit, cam.data.angle = 'FOV', math.radians(80)
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = 0.6
    scene.cycles.samples, scene.cycles.use_denoising = 14, True
    scene.render.resolution_x, scene.render.resolution_y = 960, 540
    only = [a[5:] for a in args if a.startswith('only=')]
    for name, eye, target, lit in (('brick', (-1.5, 1.9, -8.6), (-3.6, 1.8, -13.4), True), ('south', (-6, 2.0, -8), (-3, 1.8, 2), True), ('lift', (3.6, 1.8, -9.6), (8.2, 1.2, -11.2), True), ('cabin', (8.1, 1.7, -11.0), (9.6, 1.0, -11.6), True), ('stair', (-8.0, 2.3, -13.0), (-3.5, 1.0, -3), True), ('plant', (-1, 2.2, -8.2), (0.6, 1.3, 0), True), ('wheel', (-5.6, 1.9, -8.6), (-6.9, 1.3, -3), True),
                                   ('turbine', (2.8, 2.0, -9.6), (5.2, 1.0, -5.5), True), ('board', (0.8, 1.9, -8.6), (3.6, 1.2, -13), True), ('dark', (-8.0, 2.3, -13.0), (-3.5, 1.0, -3), False)):
        if only and name not in only:
            continue
        lamps(lit)
        cam.location = at(*eye)
        cam.rotation_euler = (at(*target) - at(*eye)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(ROOT, '.playwright-mcp', f'cellar-{name}.png')
        bpy.ops.render.render(write_still=True)

if 'bake' in args:
    scene.cycles.samples = 16 if 'draft' in args else 110
    scene.cycles.use_adaptive_sampling = False
    for m in bpy.data.materials:
        b = m.node_tree.nodes['Principled BSDF']
        for k in list(b.inputs['Metallic'].links):
            m.node_tree.links.remove(k)
        b.inputs['Metallic'].default_value = 0
    for name, o in sorted(objects.items(), key=lambda x: x[0] == 'art'):
        if name == 'art':  # last, and as if nothing were cut out: a clear corner would take no light, and the whole picture would be dark
            for m in o.data.materials:
                shader = m.node_tree.nodes['Principled BSDF']
                for what, plain in (('Alpha', 1), ('Base Color', (0.8, 0.8, 0.8, 1))):
                    for k in list(shader.inputs[what].links):
                        m.node_tree.links.remove(k)
                    shader.inputs[what].default_value = plain
        dark = None
        for lit in (False, True):
            lamps(lit)
            bake_points(o)
            layer = o.data.color_attributes.active_color
            c = np.empty(len(o.data.vertices) * 4, np.float32)
            layer.data.foreach_get('color', c)
            c = c.reshape(-1, 4)
            if not lit:
                dark = np.sqrt(((c[:, :3] ** 2) @ np.array((0.2126, 0.7152, 0.0722), np.float32)))
                o.data.color_attributes.remove(layer)
            else:
                c[:, 3] = dark
                layer.data.foreach_set('color', c.ravel())
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'cellar.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=15,
                              export_draco_normal_quantization=8, export_draco_texcoord_quantization=13, export_draco_color_quantization=10)
