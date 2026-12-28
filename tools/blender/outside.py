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
from kit import FLIP, ROOT, Part, at, bar_between, shuffle, srgb, tube_between  # noqa: E402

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


def pilaster(x, z, y0, y1, w=0.55):
    big.box('brick', (x, (y0 + y1) / 2, z), (w, y1 - y0, 0.3), bevel=0)
    fine.box('concrete', (x, y1 + 0.06, z + 0.02), (w + 0.14, 0.14, 0.42), bevel=0.02, segments=1)


# ---------------------------------------------------------------- the yard
for x, z, wide, deep in ((0, 39.15, 64, 59.7), (-21.2, -5.85, 21.6, 30.3), (21.2, -5.85, 21.6, 30.3)):  # the hall has its own floor
    big.box('concrete', (x, -0.15, z), (wide, 0.3, deep), bevel=0)
for x in (-1.0, 1.0):  # rails that run in under the gate
    fine.box('steel.steel', (x * 0.72, 0.035, 34), (0.07, 0.09, 49), bevel=0.012, segments=1)
for i in range(58):
    fine.box('wood', (R.uniform(-0.05, 0.05), 0.012, 10.4 + i * 0.84), (2.3, 0.05, 0.24), (0, R.uniform(-0.03, 0.03), 0), 0.015, 1)

# ---------------------------------------------------------------- the main hall, with the gate
TOP = 8.6
for x0, x1, y0, y1 in ((-11.4, -1.8, 0, TOP), (1.8, 11.4, 0, TOP), (-1.8, 1.8, 4.15, TOP)):
    big.box('brick', ((x0 + x1) / 2, (y0 + y1) / 2, 9.38), (x1 - x0, y1 - y0, 0.44), bevel=0)
big.box('brick', (11.2, TOP / 2, -3.2), (0.4, TOP, 24.8), bevel=0)
big.box('brick', (-11.2, TOP / 2, -3.2), (0.4, TOP, 24.8), bevel=0)
big.box('concrete', (0, TOP, -3), (22.8, 0.2, 24.8), bevel=0)
for s in (-1, 1):  # a painted foot, as in the room behind it
    big.box('paintwall.teal', (s * 6.62, 0.75, FRONT), (9.56, 1.5, 0.08), bevel=0)
    fine.box('concrete', (s * 6.62, 1.54, FRONT + 0.03), (9.56, 0.1, 0.16), bevel=0.02, segments=1)
TEETH, WIDE = 4, 22.8 / 4
for i in range(TEETH):  # the saw-tooth roof
    x = -11.4 + i * WIDE
    prism(big, 'brick', [(x, TOP), (x + WIDE, TOP), (x + 0.5, TOP + 3.1), (x, TOP + 3.1)], 9.16, 9.6)
    a, b = Vector((x + 0.3, TOP + 3.16, 0)), Vector((x + WIDE + 0.1, TOP + 0.02, 0))
    slope = math.atan2(b.y - a.y, b.x - a.x)
    big.box('iron', ((a.x + b.x) / 2, (a.y + b.y) / 2, -2.9), ((b - a).length + 0.2, 0.12, 25.4), (0, 0, slope), bevel=0)
    fine.box('concrete', ((a.x + b.x) / 2 + 0.06, (a.y + b.y) / 2 + 0.12, 9.42), ((b - a).length + 0.3, 0.14, 0.62), (0, 0, slope), 0.02, 1)
    fine.box('concrete', (x + 0.25, TOP + 3.2, 9.42), (0.72, 0.16, 0.62), bevel=0.02, segments=1)
    for k in range(5):
        window(x - 0.02, TOP + 1.75, 6.4 - k * 4.6, 4.2, 2.3, '-x', 7, 3, 0, False)
    fine.rod('iron', (x + 1.45, TOP + 1.05, FRONT + 0.02), 0.52, 0.1, (PI / 2, 0, 0), 32)
    fine.rod('lens', (x + 1.45, TOP + 1.05, FRONT + 0.05), 0.42, 0.08, (PI / 2, 0, 0), 32)
    for r in (0, PI / 2):
        fine.box('iron', (x + 1.45, TOP + 1.05, FRONT + 0.11), (0.9, 0.05, 0.04), (0, 0, r), 0)
big.box('concrete', (0, TOP - 0.05, 9.44), (23.1, 0.3, 0.6), bevel=0)
for x in (-11.1, -7.6, -4.1, 4.1, 7.6, 11.1):
    pilaster(x, FRONT + 0.1, 0, TOP - 0.3)
for x in (-9.35, -5.85, 5.85, 9.35):
    window(x, 3.3, FRONT, 2.3, 2.7, cols=5, rows=6)

# the name, in iron letters that stand off the wall
font = bpy.data.fonts.load('C:/Windows/Fonts/BebasNeue-Regular.ttf')  # OFL
curve = bpy.data.curves.new('name', 'FONT')
curve.body, curve.font, curve.size, curve.extrude, curve.bevel_depth = 'MEETRAVANI', font, 2.5, 0.07, 0.012
curve.align_x, curve.align_y, curve.space_character, curve.resolution_u, curve.bevel_resolution = 'CENTER', 'CENTER', 1.28, 5, 1
text = bpy.data.objects.new('name', curve)
bpy.context.scene.collection.objects.link(text)
bpy.context.view_layer.update()
me = bpy.data.meshes.new_from_object(text.evaluated_get(bpy.context.evaluated_depsgraph_get()))
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
NAME_Y = 6.55
fine.place(bm, 'paint.white', (0, NAME_Y, FRONT + 0.34), (0, 0, 0), 30)
bpy.data.objects.remove(text)
for y in (NAME_Y - 0.55, NAME_Y + 0.5):
    fine.box('iron', (0, y, FRONT + 0.2), (13.6, 0.07, 0.07), bevel=0.01, segments=1)
for i in range(9):
    for y in (NAME_Y - 0.55, NAME_Y + 0.5):
        fine.box('iron', (-6.4 + i * 1.6, y, FRONT + 0.1), (0.05, 0.05, 0.2), bevel=0)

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

# ---------------------------------------------------------------- the tower on the left; the attic is on top
TX, TZ, TW, TD, TH = -16.6, 1.0, 10.2, 12.0, 17.5
F = TZ + TD / 2
big.box('brick', (TX, TH / 2, TZ), (TW, TH, TD), bevel=0)
prism(big, 'brick', [(TX - TW / 2, TH), (TX + TW / 2, TH), (TX, TH + 4.4)], TZ - TD / 2, F)
for s in (-1, 1):
    slope = math.atan2(-4.4 * s, TW / 2)
    big.box('iron', (TX + s * (TW / 4 + 0.12), TH + 2.14, TZ), (math.hypot(TW / 2, 4.4) + 0.5, 0.16, TD + 0.8), (0, 0, slope), bevel=0)
for y in (4.4, 8.8, 13.2, TH):
    big.box('concrete', (TX, y, TZ), (TW + 0.24, 0.26, TD + 0.24), bevel=0)
for x in (-4.8, -1.62, 1.62, 4.8):
    pilaster(TX + x, F + 0.08, 0, TH - 0.2, 0.6)
for row, y in enumerate((2.3, 6.6, 11.0, 15.35)):
    for i, x in enumerate((-3.2, 0, 3.2)):
        if row == 0 and i == 1:
            continue
        window(TX + x, y, F, 1.9, 2.6, cols=4, rows=6, lit={(3, 1): 0.95, (2, 2): 0.3}.get((row, i), 0))
for y in (11.0, 15.35):
    for z in (-3.2, 0.4, 4.0):
        window(TX + TW / 2, y, TZ + z, 1.9, 2.6, 'x', 4, 6)
# someone is up there
AT = (TX, TH + 1.75, F)
fine.rod('concrete', AT, 1.12, 0.22, (PI / 2, 0, 0), 48, 0.03)
fine.rod('glow', (AT[0], AT[1], AT[2] + 0.08), 0.92, 0.1, (PI / 2, 0, 0), 48, 0.005)
for r in (0, PI / 4, PI / 2, -PI / 4):
    fine.box('iron', (AT[0], AT[1], AT[2] + 0.16), (1.84, 0.055, 0.05), (0, 0, r), 0)
fine.ring('iron', (AT[0], AT[1], AT[2] + 0.15), 0.93, 0.05, (PI / 2, 0, 0), 48, 8)
fine.ring('iron', (AT[0], AT[1], AT[2] + 0.15), 0.42, 0.03, (PI / 2, 0, 0), 36, 8)
fine.box('paint.dark', (TX, 1.3, F + 0.02), (1.3, 2.6, 0.08), bevel=0.02)
fine.box('concrete', (TX, 2.72, F + 0.1), (1.8, 0.2, 0.36), bevel=0.02)
# an iron stair climbing the side that faces the hall
sx, y, z, way = TX + TW / 2 + 0.55, TOP + 0.6, F - 1, -1
while y < TH - 1:
    top, end = y + 2.6, z + way * 4.2
    for dx in (-0.42, 0.42):
        bar_between(fine, 'iron', (sx + dx, y, z), (sx + dx, top, end), 0.05, 0.16)
        bar_between(fine, 'iron', (sx + dx, y + 1, z), (sx + dx, top + 1, end), 0.035, 0.035)
    for k in range(13):
        t = (k + 0.5) / 13
        fine.box('iron', (sx, y + 2.6 * t, z + way * 4.2 * t), (0.84, 0.03, 0.24), bevel=0)
    fine.box('iron', (sx, top, end + way * 0.5), (1.0, 0.05, 1.1), bevel=0)
    y, z, way = top, end, -way
# the water tank behind
WX, WZ = -25.5, -6
for a in range(6):
    c, s = math.cos(a * PI / 3), math.sin(a * PI / 3)
    tube_between(fine, 'iron', (WX + c * 3.0, 0, WZ + s * 3.0), (WX + c * 2.2, 15, WZ + s * 2.2), 0.13, 8)
    c2, s2 = math.cos((a + 1) * PI / 3), math.sin((a + 1) * PI / 3)
    for y in (4.5, 9.5):
        k = 3.0 - 0.8 * y / 15
        tube_between(fine, 'iron', (WX + c * k, y, WZ + s * k), (WX + c2 * k, y, WZ + s2 * k), 0.06, 6)
        k2 = 3.0 - 0.8 * (y + 5) / 15
        tube_between(fine, 'iron', (WX + c * k, y, WZ + s * k), (WX + c2 * k2, y + 5, WZ + s2 * k2), 0.03, 6)
fine.lathe('iron', (WX, 15, WZ), [(0, -1.2), (1.6, -0.7), (2.7, 0), (2.75, 0.1), (2.75, 4), (2.85, 4.05), (1.4, 5), (0, 5.5)], sides=44)
for y in (0.2, 2, 3.9):
    fine.ring('iron', (WX, 15 + y, WZ), 2.76, 0.05, sides=44, tube=6)

# ---------------------------------------------------------------- the low wing on the right
LX, LW, LH, LF = 17.9, 13.0, 6.2, 6.4
big.box('brick', (LX, LH / 2, LF - 6), (LW, LH, 12), bevel=0)
big.box('concrete', (LX, LH + 0.12, LF - 6), (LW + 0.4, 0.3, 12.4), bevel=0)
for i in range(5):
    pilaster(LX - LW / 2 + 0.4 + i * (LW - 0.8) / 4, LF + 0.08, 0, LH - 0.15)
for i in range(4):
    x = LX - LW / 2 + 0.4 + (i + 0.5) * (LW - 0.8) / 4
    if i == 2:  # a loading door with a canopy
        fine.box('concrete', (x, 0.55, LF + 0.7), (3.0, 1.1, 1.4), bevel=0.03)
        for k in range(17):
            fine.box('paint.blue', (x, 1.25 + k * 0.16, LF + 0.03 + (k % 2) * 0.012), (2.3, 0.155, 0.05), bevel=0.01, segments=1)
        fine.box('iron', (x, 4.35, LF + 0.8), (3.0, 0.08, 1.7), (0.12, 0, 0), 0.01, 1)
        for s in (-1, 1):
            tube_between(fine, 'iron', (x + s * 1.35, 5.3, LF + 0.1), (x + s * 1.35, 4.27, LF + 1.5), 0.02, 6)
    else:
        window(x, 3.2, LF, 2.2, 3.2, cols=5, rows=7)
for x in (13.6, 16.2, 21.0):  # vents that turned with the wind
    fine.rod('steel.steel', (x, LH + 0.7, 3), 0.28, 0.9, sides=24)
    fine.lathe('steel.steel', (x, LH + 1.1, 3), [(0.3, 0), (0.52, 0.2), (0.55, 0.45), (0.38, 0.75), (0, 0.9)], sides=24)

# three silos, one for each colour, and the pipes that feed the hall
SILOS = ((14.6, -10.5, 'red'), (19.8, -10.5, 'blue'), (25.0, -10.5, 'yellow'))
for x, z, c in SILOS:
    fine.lathe('steel.steel', (x, 0, z), [(2.3, 0), (2.3, 15.2), (2.36, 15.25), (1.2, 16.4), (0.4, 16.8), (0, 16.8)], sides=56)
    for k in range(9):
        fine.ring('steel.steel', (x, 1.2 + k * 1.7, z), 2.3, 0.05, sides=56, tube=6)
    fine.lathe(f'paint.{c}', (x, 11.6, z), [(2.31, 0), (2.335, 0.02), (2.335, 2.2), (2.31, 2.22)], sides=56)
    for dx in (-0.22, 0.22):
        tube_between(fine, 'iron', (x + dx, 0, z + 2.5), (x + dx, 16, z + 2.5), 0.025, 6)
    for k in range(38):
        fine.box('iron', (x, 0.4 + k * 0.41, z + 2.5), (0.44, 0.025, 0.025), bevel=0)
    fine.pipe('steel.steel', [(x, 16.7, z), (x, 18.2, z), (10, 18.2, z), (10, 9.5, z)], 0.2, 0.7, 14)

# the chimney
CX, CZ = 8.6, -17
fine.lathe('brick', (CX, 0, CZ), [(2.1, 0), (2.1, 3), (1.95, 3.2)] + [(1.95 - 0.7 * k / 24, 3.2 + 26.3 * k / 24) for k in range(1, 25)]
           + [(1.5, 29.7), (1.5, 30.6), (1.3, 30.8), (1.1, 30.8), (1.1, 29.5)], sides=44)
for k in range(7):
    y = 6 + k * 3.7
    fine.ring('iron', (CX, y, CZ), 1.97 - 0.7 * (y - 3.2) / 26.3, 0.05, sides=44, tube=6)

# ducts on the front of the hall, rain pipes, wires
fine.pipe('steel.steel', [(10.3, 0, FRONT + 0.75), (10.3, 7.4, FRONT + 0.75), (10.3, 9.0, FRONT + 0.75), (10.3, 9.0, 6.5)], 0.3, 0.6, 24, collars=1.3)
for x in (-11.1, -4.1, 4.1):
    fine.pipe('iron', [(x + 0.42, 0.1, FRONT + 0.3), (x + 0.42, 0.4, FRONT + 0.12), (x + 0.42, TOP, FRONT + 0.12)], 0.06, 0.1, 10, collars=1.8)
poles = ((17.5, 24.5), (31.5, 27))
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
    wire((poles[0][0] + dx, 7.7, poles[0][1]), (11.0, 8.2 + dx, FRONT + 0.3), 0.5)

# ---------------------------------------------------------------- what was left lying in the yard
for i, (x, z, c, lie) in enumerate(((-3.3, 11.2, 'red', 0), (-3.95, 11.7, 'dark', 0), (-3.2, 12.0, 'blue', 0), (3.6, 11.1, 'yellow', 0), (5.0, 13.3, 'dark', 1),
                                    (12.6, 10.4, 'red', 0), (13.3, 10.0, 'dark', 0), (12.9, 11.2, 'yellow', 1), (-12.8, 10.6, 'blue', 0), (-13.6, 10.2, 'dark', 0))):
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


pallet(6.9, 11.3, 0.12, 8, 60)
pallet(8.5, 11.2, -0.1, 4, 80)
pallet(-6.6, 11.0, 0.05, 6, 90)
pallet(-8.2, 11.6, 0.7, 0, 0)
for x, z, r, h, c, s in ((-0.9, 10.6, 0.5, 0.05, 'red', 3), (0.35, 10.75, 0.75, 0.05, 'blue', 4), (1.35, 10.5, 0.42, 0.045, 'yellow', 5), (6.4, 12.2, 0.7, 0.16, 'white', 6)):
    fine.heap(f'powder.{c}', (x, 0, z), r, h, s)  # it leaks out from under the gate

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


for x0, x1, z in ((-11.2, -2.4, 9.85), (2.4, 11.2, 9.85), (-21.6, -11.8, F + 0.25), (11.7, 24.2, LF + 0.25)):
    x = x0
    while x < x1:
        tuft(x, z + R.uniform(0, 0.25), R.randint(5, 16), R.uniform(0.25, 0.75))
        x += R.uniform(0.25, 1.3)
for _ in range(330):
    x, z = R.uniform(-27, 27), R.uniform(12, 52)
    if abs(x) > 1.6 or R.random() < 0.35:
        tuft(x, z, R.randint(4, 14), R.uniform(0.12, 0.6))
fine.place(bm, 'grass.weed', (0, 0, 0), (0, 0, 0), 180)

# a broken wall around the yard
for s in (-1, 1):
    z = 13.0
    while z < 58:
        h = 2.3 + R.uniform(-0.12, 0.1) - (R.random() < 0.18) * R.uniform(0.6, 1.3)
        big.box('brick', (s * 30, h / 2, z + 2), (0.36, h, 4), bevel=0)
        fine.box('concrete', (s * 30, 1.35, z), (0.6, 2.7, 0.6), bevel=0.03, segments=1)
        z += 4

# ================================================================ put together
objects = {p.name: p.join() for p in Part.all}
bm = bmesh.new()
bm.from_mesh(objects['big'].data)
# nobody sees what lies under the ground, behind the buildings or inside the hall
gone = []
for f in bm.faces:
    c, n = f.calc_center_median(), f.normal
    if n.z < -0.5 or n.y > 0.9 or (c.z < -0.01) or (n.z > 0.5 and c.z < TOP + 0.05 and c.z > 0.1 and abs(c.x) < 11 and c.y > -9):
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(objects['big'].data)
bm.free()


def add_points(o, longest):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for _ in range(6):
        long = [e for e in bm.edges if e.calc_length() > longest]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    bm.to_mesh(o.data)
    bm.free()


add_points(objects['fine'], 1.3)
for n in ('leaf_l', 'leaf_r'):
    add_points(objects[n], 0.4)
print('TRIANGLES', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in objects.items()})

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.world = bpy.data.worlds.new('dusk')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']
sky.inputs[0].default_value, sky.inputs[1].default_value = (0.62, 0.72, 0.9, 1), 0.34


def light(name, kind, place, energy, colour, **more):
    l = bpy.data.lights.new(name, kind)
    l.energy, l.color = energy, colour
    for k, v in more.items():
        setattr(l, k, v)
    o = bpy.data.objects.new(name, l)
    o.location = at(*place)
    scene.collection.objects.link(o)
    return o


sun = light('sun', 'SUN', (0, 30, 0), 1.5, (1, 0.86, 0.7), angle=0.05)
sun.rotation_euler = (at(0.86, -0.5, -0.62)).to_track_quat('-Z', 'Y').to_euler()  # low, from the left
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
    for name, eye, target in (('far', (-9, 5.5, 50), (0, 8.6, 0)), ('mid', (-1.5, 1.8, 24), (0, 4.6, 9))):
        look(eye, target)
        scene.render.filepath = os.path.join(ROOT, '.playwright-mcp', f'outside-{name}.png')
        bpy.ops.render.render(write_still=True)

OUT = os.path.join(ROOT, 'tools', 'blender', 'out')
RANGE = 3.0  # light up to this strength is kept; stored as a square root
if 'bake' in args:
    os.makedirs(OUT, exist_ok=True)
    scene.cycles.samples = 16 if 'draft' in args else 72
    scene.cycles.use_adaptive_sampling = False
    for m in bpy.data.materials:  # metal has no diffuse light of its own to store
        b = m.node_tree.nodes['Principled BSDF']
        for l in list(b.inputs['Metallic'].links):
            m.node_tree.links.remove(l)
        b.inputs['Metallic'].default_value = 0

    def choose(o):
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o

    bake = dict(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    side = 2048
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
    o.data.uv_layers['UVMap'].active_render = True
    for m in o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = img
        m.node_tree.nodes.active = n
    bpy.ops.object.bake(target='IMAGE_TEXTURES', margin=8, use_clear=True, **bake)
    px = np.empty(side * side * 4, np.float32)
    img.pixels.foreach_get(px)
    np.save(os.path.join(OUT, 'outside.npy'), px.reshape(side, side, 4)[::-1, :, :3])

    for name in ('fine', 'leaf_l', 'leaf_r'):
        o = objects[name]
        layer = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        o.data.color_attributes.active_color = layer
        choose(o)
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
            dark = c[:, :3].max(1) < 0.02
            total, count = np.zeros((len(c), 3)), np.zeros(len(c))
            for i, j in ((a, b), (b, a)):
                ok = ~dark[j]
                np.add.at(total, i[ok], c[j[ok], :3])
                np.add.at(count, i[ok], 1)
            fix = dark & (count > 0)
            c[fix, :3] = total[fix] / count[fix, None] * 0.75
        c[:, :3] = np.sqrt(np.clip(c[:, :3] / RANGE, 0, 1))
        c[:, 3] = 1
        layer.data.foreach_set('color', c.ravel())

    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'outside.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=16,
                              export_draco_normal_quantization=9, export_draco_texcoord_quantization=15, export_draco_color_quantization=10)
    sys.exit(0)  # the saved file keeps its real materials
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tools', 'blender', 'outside.blend'), compress=True)
