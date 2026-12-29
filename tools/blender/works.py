"""Builds the works: the hall in the low wing where colours are mixed and filled into jars.

blender -b --factory-startup -t 8 -P tools/blender/works.py -- [preview] [bake]
The plan is in src/works.json, which the game reads too. The lift that comes up here is in cellar.py.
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
H, HIGH, B = P['hall'], P['high'], P['belt']
X0, X1, Z0, Z1 = H['minX'], H['maxX'], H['minZ'], H['maxZ']
LZ, LHW, LD = LIFT['z'], LIFT['hw'], LIFT['door']
RAINBOW = ('red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet')
BASES = ('red', 'yellow', 'blue')
FACE = (PI / 2, 0, 0)
SIDE = (0, 0, PI / 2)
bpy.ops.wm.read_factory_settings(use_empty=True)
shell = Part('shell')
fine = Part('static')
hue = Part('hue')  # what never lost its colour, or nobody could tell red from blue in here
R = shuffle(23)
sky = bpy.data.materials.new('night.sky')  # the game paints the evening on it
sky.use_nodes = True
sky.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (0.05, 0.1, 0.24, 1)
sky.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.2


def wall(mat, x0, x1, y0, y1, z0, z1):
    shell.box(mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)), bevel=0)


# ---------------------------------------------------------------- the hall
T = 0.4
wall('stone', X0 - T, X1 + T, -0.2, 0, Z0 - T, Z1 + T)
wall('plaster', X1, X1 + T, 0, HIGH, Z0 - T, Z1 + T)
wall('plaster', X0, X1, 0, HIGH, Z1, Z1 + T)
wall('plaster', X0, X1, 0, HIGH, Z0 - T, Z0)
for z0, z1, y0 in ((Z0 - T, LZ - LHW, 0), (LZ - LHW, LZ + LHW, LD), (LZ + LHW, Z1 + T, 0)):
    wall('plaster', X0 - T, X0, y0, HIGH, z0, z1)
SKY = (-17.5, -11.6, -5.7, 0.2)  # four windows in the roof
SW, SX = 1.5, (12.2, 23.8)
edges = [Z0 - T] + [v for z in SKY for v in (z - SW / 2, z + SW / 2)] + [Z1 + T]
for a, b in zip(edges[::2], edges[1::2]):
    wall('concrete', X0 - T, X1 + T, HIGH, HIGH + 0.2, a, b)
for z in SKY:
    wall('concrete', X0 - T, SX[0], HIGH, HIGH + 0.2, z - SW / 2, z + SW / 2)
    wall('concrete', SX[1], X1 + T, HIGH, HIGH + 0.2, z - SW / 2, z + SW / 2)
    shell.box('night.sky', ((SX[0] + SX[1]) / 2, HIGH + 0.35, z), (SX[1] - SX[0], 0.02, SW), bevel=0)
    for k in range(13):
        fine.box('iron', (SX[0] + (SX[1] - SX[0]) * k / 12, HIGH + 0.2, z), (0.05, 0.12, SW), bevel=0)
    fine.box('iron', ((SX[0] + SX[1]) / 2, HIGH + 0.2, z), (SX[1] - SX[0], 0.1, 0.05), bevel=0)
for x, s in ((X0, 1), (X1, -1)):  # tiles up to the shoulder, as where people work with wet paint
    for z0, z1 in ((Z0, LZ - LHW - 0.12), (LZ + LHW + 0.12, Z1)) if s > 0 else ((Z0, Z1),):
        fine.box('paint.white', (x + s * 0.012, 0.75, (z0 + z1) / 2), (0.024, 1.5, z1 - z0), bevel=0)
        fine.box('paint.sea', (x + s * 0.016, 1.53, (z0 + z1) / 2), (0.032, 0.08, z1 - z0), bevel=0)
for z, s in ((Z0, 1), (Z1, -1)):
    fine.box('paint.white', ((X0 + X1) / 2, 0.75, z + s * 0.012), (X1 - X0, 1.5, 0.024), bevel=0)
    fine.box('paint.sea', ((X0 + X1) / 2, 1.53, z + s * 0.016), (X1 - X0, 0.08, 0.032), bevel=0)
for z in (-14.6, -8.6, -2.7):  # trusses across the hall
    for y in (5.0, 5.95):
        fine.box('paint.sea', ((X0 + X1) / 2, y, z), (X1 - X0, 0.12, 0.14), bevel=0)
    n = 12
    for k in range(n):
        x = X0 + (X1 - X0) * k / n
        w = (X1 - X0) / n
        bar_between(fine, 'paint.sea', (x, 5.0 if k % 2 else 5.95, z), (x + w, 5.95 if k % 2 else 5.0, z), 0.06, 0.06)
    for x, s in ((X0, 1), (X1, -1)):
        fine.box('paint.sea', (x + s * 0.1, 2.5, z), (0.18, 5.0, 0.24), bevel=0.01, segments=1)

for cx, cz in P['chimneys']:  # the three chimneys come down through the hall
    fine.lathe('brick', (cx, 0, cz), [(1.28, 0), (1.28, 0.5), (1.16, 0.58), (1.05, HIGH)], sides=30)
    for y in (1.4, 2.9, 4.4):
        fine.ring('iron', (cx, y, cz), 1.15 - y * 0.017, 0.03, sides=36, tube=6, flat=2)
cx, cz = P['chimneys'][0]
fine.box('iron', (cx, 0.95, cz + 1.2), (0.8, 0.9, 0.2), bevel=0.03)  # its little door
fine.rod('steel.brass', (cx + 0.28, 0.95, cz + 1.33), 0.03, 0.06, FACE, 12)

# ---------------------------------------------------------------- the belt
bx, by, bw = B['x'], B['y'], B['hw']
b0, b1 = B['from'], B['to']
fine.box('paint.dark', (bx, by - 0.02, (b0 + b1) / 2), (bw * 2, 0.03, b1 - b0), bevel=0)
fine.box('paint.dark', (bx, by - 0.24, (b0 + b1) / 2), (bw * 2, 0.02, b1 - b0), bevel=0)
for z in (b0, b1):
    fine.rod('steel.steel', (bx, by - 0.13, z), 0.125, bw * 2 + 0.04, SIDE, 24)
for s in (-1, 1):
    fine.box('paint.sea', (bx + s * (bw + 0.05), by - 0.1, (b0 + b1) / 2), (0.07, 0.22, b1 - b0 + 0.1), bevel=0.01, segments=1)
    fine.rod('steel.steel', (bx + s * (bw + 0.02), by + 0.13, (b0 + b1) / 2), 0.012, b1 - b0 - 0.5, FACE, 8)
    for k in range(9):
        z = b0 + 0.4 + (b1 - b0 - 0.8) * k / 8
        fine.box('iron', (bx + s * (bw + 0.04), (by - 0.2) / 2, z), (0.07, by - 0.2, 0.09), bevel=0.008, segments=1)
        fine.box('iron', (bx + s * (bw + 0.05), 0.02, z), (0.18, 0.04, 0.2), bevel=0.006, segments=1)
for k in range(34):
    fine.rod('steel.steel', (bx, by - 0.1, b0 + 0.3 + k * (b1 - b0 - 0.6) / 33), 0.04, bw * 2, SIDE, 10)
# where the empty jars come from
fine.box('paint.sea', (bx, 1.9, b0 - 0.95), (1.5, 1.3, 1.7), bevel=0.05)
fine.box('paint.sea', (bx, 0.45, b0 - 0.95), (1.3, 0.9, 1.5), bevel=0.04)
for s in (-1, 1):
    fine.box('paint.sea', (bx + s * 0.62, 1.1, b0 - 0.95), (0.26, 0.5, 1.7), bevel=0.02)
fine.lathe('steel.steel', (bx, 2.55, b0 - 0.95), [(0.3, 0), (0.3, 0.1), (0.7, 0.75), (0.74, 0.77), (0.7, 0.8), (0.28, 0.12), (0, 0.12)], sides=36)
for k in range(5):
    fine.rod('steel.brass', (bx - 0.77, 1.5 + k * 0.2, b0 - 0.35), 0.025, 0.04, SIDE, 6)
sx, sy, sz = P['start']
fine.box('iron', (sx + 0.24, sy, sz), (0.16, 0.42, 0.34), bevel=0.02)  # the switch of the belt
fine.box('paint.yellow', (sx + 0.15, sy, sz), (0.03, 0.34, 0.26), bevel=0.01)
lever = Part('start', (sx + 0.12, sy, sz))
lever.rod('steel.steel', (sx + 0.1, sy, sz), 0.04, 0.08, SIDE, 16)
lever.box('steel.steel', (sx + 0.05, sy + 0.1, sz), (0.022, 0.24, 0.035), bevel=0.006, segments=1)
lever.rod('paint.red', (sx, sy + 0.2, sz), 0.026, 0.12, SIDE, 14)
# the eye at its end: a gate that looks at every jar
for s in (-1, 1):
    fine.box('paint.cream', (bx + s * 0.6, 1.1, b1 - 0.35), (0.22, 2.2, 0.4), bevel=0.03)
fine.box('paint.cream', (bx, 2.06, b1 - 0.35), (1.0, 0.3, 0.4), bevel=0.03)
fine.lathe('steel.brass', (bx, 1.9, b1 - 0.35), [(0.07, -0.16), (0.12, -0.12), (0.12, 0), (0, 0)], sides=24)
fine.box('iron', (bx + 0.95 + 0.35, 0.5, b1 + 0.35), (0.9, 1.0, 1.0), bevel=0.02)  # the bin for what went wrong
fine.pipe('steel.steel', [(bx + 0.3, by - 0.2, b1 + 0.25), (bx + 0.6, by - 0.05, b1 + 0.35), (bx + 1.0, 1.0, b1 + 0.35)], 0.14, 0.1, 16)

# ---------------------------------------------------------------- red, yellow and blue
for i, z in enumerate(P['spouts']):
    c = f'paint.{BASES[i]}'
    for sx_ in (-1, 1):
        for sz_ in (-1, 1):
            fine.box('iron', (bx + sx_ * 0.92, 1.75, z + sz_ * 0.62), (0.11, 3.5, 0.11), bevel=0.01, segments=1)
            fine.box('iron', (bx + sx_ * 0.92, 0.03, z + sz_ * 0.62), (0.26, 0.06, 0.26), bevel=0.01, segments=1)
        fine.box('iron', (bx + sx_ * 0.92, 3.3, z), (0.09, 0.12, 1.24), bevel=0.006, segments=1)
        bar_between(fine, 'iron', (bx + sx_ * 0.92, 2.2, z - 0.6), (bx + sx_ * 0.92, 3.25, z + 0.6), 0.03, 0.05)
    for sz_ in (-1, 1):
        fine.box('iron', (bx, 3.3, z + sz_ * 0.62), (1.84, 0.12, 0.09), bevel=0.006, segments=1)
    hue.lathe(c, (bx, 0, z), [(0.13, 1.95), (0.15, 1.97), (0.17, 2.3), (0.86, 3.3), (0.9, 3.4), (0.9, 4.55), (0.84, 4.68), (0.3, 4.9), (0.28, 4.95), (0, 4.95)], sides=44)
    for y in (3.42, 3.98, 4.54):
        fine.ring('steel.steel', (bx, y, z), 0.9, 0.022, sides=44, tube=6)
    fine.lathe('steel.brass', (bx, 0, z), [(0.1, 1.72), (0.13, 1.72), (0.15, 1.98), (0.1, 1.98)], sides=28)
    fine.bolts('steel.steel', (bx, 3.41, z), 0.93, 16, 0.02)
    fine.box('iron', (bx - 0.88, 3.98, z), (0.05, 0.9, 0.34), bevel=0.01, segments=1)  # a window to look in; the powder in it comes from the game
    fine.pipe('steel.steel', [(bx, 4.9, z), (bx, 5.5, z), (bx + 2.0, 5.5, z), (bx + 2.0, HIGH, z)], 0.13, 0.25, 16, 1.0)
    # the handle in front of it, joined to the slide by a rod
    px, py, pz = P['pulls'][i]
    fine.box('iron', (px, 0.6, pz), (0.09, 1.2, 0.09), bevel=0.01)
    fine.box('iron', (px, 0.03, pz), (0.32, 0.06, 0.32), bevel=0.01)
    fine.box('iron', (px, py, pz), (0.12, 0.16, 0.16), bevel=0.02)
    fine.pipe('steel.steel', [(px, py + 0.02, pz), (px, 2.0, pz), (bx - 0.14, 2.0, pz)], 0.016, 0.08, 8)
    pull = Part(f'pull{i}', (px, py, pz))
    pull.rod('steel.steel', (px, py, pz), 0.035, 0.24, FACE, 16)
    pull.box('steel.steel', (px - 0.02, py + 0.18, pz + 0.12), (0.03, 0.36, 0.02), bevel=0.006, segments=1)
    pull.lathe(c, (px - 0.02, py + 0.36, pz + 0.12), [(0, -0.05), (0.04, -0.035), (0.055, 0), (0.04, 0.035), (0, 0.05)], sides=20)
# the round signs that show what is wanted hang between them; the game puts the colour in
for x, y, z in P['signs']:
    fine.lathe('steel.brass', (x, y, z), [(0, 0), (0.62, 0), (0.68, 0.03), (0.68, 0.12), (0.62, 0.15), (0.6, 0.06), (0, 0.06)], (0, 0, PI / 2), 48)
    for s in (-1, 1):
        fine.rod('iron', (x + 0.03, (y + 0.6 + HIGH) / 2, z + s * 0.35), 0.014, HIGH - y - 0.6, sides=8)

# ---------------------------------------------------------------- the shelf for the finished jars
hx, hy, hz = P['shelf']
fine.box('wood', (hx + 1.4, hy - 0.05, hz), (3.7, 0.06, 0.46), bevel=0.01)
fine.box('wood', (hx + 1.4, 0.45, hz), (3.6, 0.05, 0.42), bevel=0.01)
for x in (hx - 0.4, hx + 1.4, hx + 3.2):
    fine.box('iron', (x, 0.64, hz), (0.05, 1.28, 0.42), bevel=0.006, segments=1)
for k in range(5):
    fine.lathe('steel.brass', (hx + k * 0.7, hy - 0.02, hz), [(0.17, 0), (0.18, 0.012), (0.17, 0.024), (0, 0.024)], sides=28)


def jar(part, x, y, z, colour, full=0.8, lid=True):
    part.lathe(colour, (x, y, z), [(0, 0.012), (0.105, 0.012), (0.115, 0.03), (0.115, 0.03 + 0.24 * full), (0, 0.04 + 0.24 * full)], sides=16)
    part.ring('paint.white', (x, y + 0.012, z), 0.108, 0.012, sides=16, tube=5)
    part.ring('paint.white', (x, y + 0.31, z), 0.09, 0.012, sides=16, tube=5)
    if lid:
        part.rod('steel.brass', (x, y + 0.335, z), 0.095, 0.05, sides=16)


for k in range(9):  # old jars, forgotten below
    jar(fine, hx - 0.2 + k * 0.38, 0.475, hz - 0.02, f'paint.{R.choice(RAINBOW)}', R.uniform(0.2, 0.9))

# ---------------------------------------------------------------- the store along the far wall
gx = P['boxes'][11][0]
for z in [-11.6 + k * 2.4 for k in range(6)]:
    for s in (-1, 1):
        fine.box('iron', (gx + s * 0.32, 1.35, z), (0.05, 2.7, 0.06), bevel=0.006, segments=1)
for j in range(4):
    fine.box('wood', (gx, 0.3 + j * 0.72, -5.6), (0.74, 0.05, 12.1), bevel=0.006, segments=1)
    for k in range(34):
        if R.random() < 0.2:
            continue
        z = -11.4 + k * 0.345
        jar(fine, gx - 0.14 + R.uniform(-0.05, 0.05), 0.325 + j * 0.72, z, f'paint.{RAINBOW[min(6, int(k / 34 * 7))]}', R.uniform(0.45, 0.95))
for k in range(4):
    bar_between(fine, 'iron', (gx + 0.33, 0.3, -11.6 + k * 2.4 + 1.2), (gx + 0.33, 2.5, -11.6 + k * 2.4 + 3.6), 0.03, 0.02)

# ---------------------------------------------------------------- what stands around
for i, (x, z) in enumerate(((11.35, -2.4), (11.35, -1.6), (11.4, -0.8), (11.35, 0.0))):
    fine.lathe(f'paint.{("red", "yellow", "blue", "sea")[i]}', (x, 0, z), [(0, 0), (0.33, 0), (0.34, 0.03), (0.33, 0.33), (0.35, 0.35), (0.33, 0.37), (0.33, 0.66), (0.35, 0.68), (0.33, 0.7), (0.33, 0.98), (0.34, 1.0), (0.31, 0.97), (0, 0.97)], sides=30)
for (x, z, n, turn) in ((11.6, -19.0, 4, 0.1), (21.8, -19.2, 5, 0), (22.95, -19.25, 4, 0.12)):  # sacks on pallets
    for k in range(5):
        fine.box('wood', (x - 0.44 + k * 0.22, 0.13, z), (0.12, 0.03, 1.0), bevel=0.004, segments=1)
    for k in (-1, 0, 1):
        fine.box('wood', (x, 0.06, z + k * 0.42), (1.0, 0.1, 0.09), bevel=0.004, segments=1)
    for j in range(n):
        for s in (-1, 1):
            fine.sack((x + R.uniform(-0.03, 0.03), 0.24 + j * 0.165, z + s * 0.25), (0.92, 0.18, 0.5), turn + R.uniform(-0.05, 0.05), (0, 0), R.randrange(99), R.choice(BASES))
fine.box('steel.steel', (16.4, 0.86, -19.75), (1.4, 0.05, 0.6), bevel=0.01)  # a scale on a table
for sx_ in (-1, 1):
    fine.box('iron', (16.4 + sx_ * 0.62, 0.42, -19.75), (0.06, 0.84, 0.5), bevel=0.006, segments=1)
fine.box('paint.sea', (16.4, 1.0, -19.8), (0.4, 0.22, 0.3), bevel=0.04)
fine.lathe('steel.brass', (16.4, 1.12, -19.8), [(0.03, 0), (0.03, 0.12), (0.22, 0.14), (0.25, 0.18), (0.22, 0.16), (0, 0.15)], sides=30)
for i, z in enumerate(P['spouts']):  # powder that fell beside, years ago
    fine.heap(f'powder.{BASES[i]}', (bx - 0.62, 0, z + 0.2), 0.32, 0.1, i)
    fine.heap(f'powder.{BASES[i]}', (bx + 0.7, 0, z - 0.1), 0.42, 0.16, i + 5)
for x in (13.1, 15.9):  # yellow lines, where to walk
    for z0, z1 in ((-13.9, -12.2), (-10.3, 0.9)) if x < 14 else ((-13.9, 0.9),):
        fine.box('paint.yellow', (x, 0.003, (z0 + z1) / 2), (0.09, 0.006, z1 - z0), bevel=0)
rail = 5.0 - 0.12
fine.box('iron', (21.4, rail, (Z0 + Z1) / 2), (0.12, 0.2, Z1 - Z0), bevel=0)  # a hoist on its rail
fine.box('paint.yellow', (21.4, rail - 0.24, -13.4), (0.4, 0.3, 0.6), bevel=0.03)
tube_between(fine, 'steel.steel', (21.4, rail - 0.4, -13.4), (21.4, 2.4, -13.4), 0.012, 8)
fine.ring('iron', (21.4, 2.3, -13.4), 0.09, 0.022, FACE, 24, 8)
fine.pipe('paint.sea', [(X0 + 0.3, 4.6, Z0 + 0.25), (X0 + 0.3, 4.6, Z1 - 0.3), (X1 - 0.3, 4.6, Z1 - 0.3), (X1 - 0.3, 4.6, Z0 + 0.3)], 0.17, 0.4, 18, 2.6)
for lx, ly, lz in P['lamps']:
    fine.lathe('paint.sea', (lx, ly, lz), [(0.42, 0), (0.43, 0.012), (0.3, 0.16), (0.1, 0.27), (0.06, 0.4), (0, 0.4)], sides=36)
    fine.lathe('paint.white', (lx, ly, lz), [(0.41, 0.004), (0.29, 0.15), (0, 0.22)], sides=36)
    fine.rod('iron', (lx, (ly + 0.4 + HIGH) / 2, lz), 0.014, HIGH - ly - 0.4, sides=8)

# ================================================================ put together
objects = {p.name: p.join() for p in Part.all}
bm = bmesh.new()  # only what can be seen from inside
bm.from_mesh(objects['shell'].data)
gone = []
for f in bm.faces:
    p = f.calc_center_median() + f.normal * 0.05
    x, y, z = p.x, p.z, -p.y
    if not ((X0 < x < X1 and 0 < y < HIGH + 0.34 and Z0 < z < Z1) or (X0 - T <= x < X0 and 0 < y < LD and abs(z - LZ) < LHW)):
        gone.append(f)
bmesh.ops.delete(bm, geom=gone, context='FACES')
bm.to_mesh(objects['shell'].data)
bm.free()
add_points(objects['shell'], 0.42)
add_points(objects['static'], 0.9)
print('TRIANGLES', sum(len(p.vertices) - 2 for o in objects.values() for p in o.data.polygons))

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.world = bpy.data.worlds.new('dark')
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0


def light(name, kind, energy, colour, pos, **more):
    l = bpy.data.lights.new(name, kind)
    l.energy, l.color = energy, colour
    for k, v in more.items():
        setattr(l, k, v)
    o = bpy.data.objects.new(name, l)
    o.location = at(*pos)
    scene.collection.objects.link(o)


for i, (x, y, z) in enumerate(P['lamps']):
    light(f'lamp{i}', 'SPOT', 900, (1, 0.83, 0.6), (x, y + 0.02, z), spot_size=2.7, spot_blend=0.6, shadow_soft_size=0.14)
for i, z in enumerate(SKY):  # the evening looks in through the roof
    light(f'sky{i}', 'AREA', 170, (0.5, 0.68, 1), (18, HIGH + 0.1, z), shape='RECTANGLE', size=11, size_y=1.2)
light('shelf', 'SPOT', 160, (1, 0.85, 0.65), (hx + 1.4, 3.8, hz - 1.5), spot_size=1.5, spot_blend=0.8, shadow_soft_size=0.1)
light('door', 'SPOT', 120, (1, 0.8, 0.55), (X0 + 0.6, LD + 0.9, LZ), spot_size=2.4, spot_blend=0.8, shadow_soft_size=0.1)

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if 'preview' in args:
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens_unit, cam.data.angle = 'FOV', math.radians(80)
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = 0.4
    scene.cycles.samples, scene.cycles.use_denoising = 12, True
    scene.render.resolution_x, scene.render.resolution_y = 800, 450
    for name, eye, target in (('door', (11.2, 1.9, -11.2), (18, 1.6, -7)), ('line', (14.6, 1.9, -7.4), (18.6, 1.9, -3.6)), ('end', (15.4, 1.9, -3.4), (15.6, 1.2, 2.4)), ('back', (15.5, 2.2, 0.4), (17.5, 1.6, -14))):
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
    for o in objects.values():
        bake_points(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'works.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=15,
                              export_draco_normal_quantization=8, export_draco_texcoord_quantization=13, export_draco_color_quantization=10)
