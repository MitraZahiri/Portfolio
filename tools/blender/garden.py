"""Builds the back garden, a maze where Pofi waits in one of five covered cages.

blender -b --factory-startup -t 8 -P tools/blender/garden.py -- [preview] [bake]
The plan (hedges, beds, cages) is in src/garden.json, which the game reads too;
tools/maze.mjs draws it.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import ROOT, Part, add_points, at, bake_points, bar_between, crown_shade, shuffle, tube_between  # noqa: E402

PI = math.pi
PLAN = json.load(open(os.path.join(ROOT, 'src', 'garden.json')))
B, WAY = PLAN['bounds'], PLAN['way']
X0, X1, Z0, Z1 = B['minX'], B['maxX'], B['minZ'], B['maxZ']
RAINBOW = ('red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet')
bpy.ops.wm.read_factory_settings(use_empty=True)
fine = Part('garden')
walls = Part('walls')
traces = Part('traces')  # the pictures on the stones, from tools/traces
R = shuffle(23)
TOLD = shuffle(8)  # which stones are painted
STONES = ['s_dog', 's_moon', 's_fish', 's_bird', 's_flower', 's_house', 's_snail', 's_eye']
told = []

# ---------------------------------------------------------------- the ground, a little uneven
bm = bmesh.new()
STEP = 0.42
nx, nz = int((X1 - X0 + 1.2) / STEP), int((Z1 - Z0 + 0.6) / STEP)
grid = [[bm.verts.new((X0 - 0.6 + i * STEP, 0.035 * noise.noise(Vector((i * 0.3, j * 0.3, 0))) - 0.01, Z1 - j * STEP)) for i in range(nx + 1)] for j in range(nz + 1)]
for j in range(nz):
    for i in range(nx):
        bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
fine.place(bm, 'ground', (0, 0, 0), (0, 0, 0), 80)
if fine.pieces[0].data.polygons[0].normal.z < 0:
    fine.pieces[0].data.flip_normals()


def slabs(points):
    """Stepping stones along a line"""
    for (xa, za), (xb, zb) in zip(points, points[1:]):
        n = max(1, int(math.hypot(xb - xa, zb - za) / 0.82))
        for k in range(n):
            t = (k + 0.5) / n
            x, z = xa + (xb - xa) * t + R.uniform(-0.06, 0.06), za + (zb - za) * t
            size = (R.uniform(0.6, 0.76), 0.07, R.uniform(0.6, 0.72))
            lean = (R.uniform(-0.02, 0.02), R.uniform(-0.3, 0.3), R.uniform(-0.02, 0.02))
            fine.box('concrete', (x, 0.02, z), size, lean, 0.02, 1)
            if len(told) % 2 == 0 or TOLD.random() < 0.15:
                traces.picture(STONES[(len(told) * 3 // 2) % 8], (x, 0.063, z), 0.5, 0.5, turn=lean[1] + TOLD.choice((0, 0, PI / 2, PI, -PI / 2)) + TOLD.uniform(-0.3, 0.3))
            told.append((x, z))


slabs(((X0 + 0.6, WAY['z']), (X0 + 1.9, WAY['z'])))
for xa, za, xb, zb in PLAN['stones']:
    slabs(((xa, za), (xb, zb)))

# ---------------------------------------------------------------- the back of the factory, under the roofs of outside.py
W, E2, TOP = -11.4, 17.4, 6.7
FACE = Z1 + 0.05
CELLAR = json.load(open(os.path.join(ROOT, 'src', 'cellar.json')))['stair']
D0, D1, DH = CELLAR['x'] - CELLAR['door'], CELLAR['x'] + CELLAR['door'], 2.3  # the way down to the basement
for x0, x1, y0 in ((W, D0, 0), (D1, E2, 0), (D0, D1, DH)):
    walls.box('redbrick', ((x0 + x1) / 2, (y0 + TOP) / 2, (FACE - 20.38) / 2), (x1 - x0, TOP - y0, -20.38 - FACE), bevel=0)
fine.box('stone', ((W + E2) / 2, TOP + 0.14, FACE + 0.1), (E2 - W + 0.2, 0.3, 0.7), bevel=0.04, segments=1)
fine.box('stone', ((W + E2) / 2, TOP - 0.36, FACE - 0.05), (E2 - W, 0.2, 0.2), bevel=0.03, segments=1)
for x0, x1 in ((W, D0 - 0.28), (D1 + 0.28, E2)):
    fine.box('stone', ((x0 + x1) / 2, 0.27, FACE - 0.05), (x1 - x0, 0.56, 0.2), bevel=0.03, segments=1)
for x, s in ((D0, -1), (D1, 1)):
    fine.box('stone', (x + s * 0.15, DH / 2, FACE - 0.07), (0.3, DH, 0.28), bevel=0.03, segments=1)
    leaf = Part('hatch_l' if s < 0 else 'hatch_r', (x, 0, FACE - 0.03))  # two small leaves of iron
    half = CELLAR['door']
    leaf.box('iron', (x - s * half / 2, DH / 2 + 0.03, FACE - 0.03), (half - 0.015, DH - 0.07, 0.04), bevel=0.006, segments=1)
    for y in (0.3, 1.15, 2.05):
        leaf.box('iron', (x - s * half / 2, y, FACE - 0.065), (half - 0.03, 0.09, 0.03), bevel=0.006, segments=1)
        for k in range(5):
            leaf.rod('steel.steel', (x - s * (0.09 + k * (half - 0.18) / 4), y, FACE - 0.085), 0.017, 0.02, (PI / 2, 0, 0), 8)
    leaf.box('steel.brass', (x - s * (half - 0.09), 1.15, FACE - 0.1), (0.04, 0.3, 0.05), bevel=0.01)
fine.box('stone', ((D0 + D1) / 2, DH + 0.17, FACE - 0.08), (D1 - D0 + 0.7, 0.34, 0.3), bevel=0.04, segments=1)
fine.box('stone', ((D0 + D1) / 2, 0.02, FACE - 0.42), (D1 - D0 + 0.5, 0.06, 0.8), bevel=0.02, segments=1)
sign = (D1 + 0.72, 1.62, FACE - 0.03)  # a plate with a lightning on it
fine.box('paint.yellow', sign, (0.44, 0.52, 0.02), bevel=0.01, segments=1)
for dx, dy, turn in ((-0.03, 0.1, -0.35), (0.03, -0.09, -0.35)):
    fine.box('paint.dark', (sign[0] + dx, sign[1] + dy, sign[2] - 0.016), (0.06, 0.24, 0.01), (0, 0, turn), 0)
fine.box('paint.dark', (sign[0], sign[1] + 0.005, sign[2] - 0.016), (0.17, 0.045, 0.01), (0, 0, 0.4), 0)
LX, LY = (D0 + D1) / 2, DH + 0.78  # the lamp over it: the game lets it flicker
fine.pipe('iron', [(LX, LY + 0.1, FACE + 0.02), (LX, LY + 0.22, FACE - 0.18), (LX, LY + 0.12, FACE - 0.34)], 0.018, 0.1, 8)
fine.lathe('paint.green', (LX, LY - 0.02, FACE - 0.34), [(0.2, 0), (0.21, 0.01), (0.12, 0.1), (0.04, 0.14), (0, 0.14)], sides=28)
Part('doorlamp', (LX, LY, FACE - 0.34)).lathe('paint.white', (LX, LY - 0.05, FACE - 0.34), [(0, -0.07), (0.05, -0.05), (0.065, 0), (0.04, 0.06), (0, 0.07)], sides=20)
for k in range(6):
    fine.box('stone', (W + 0.4 + k * (E2 - W - 0.8) / 5, TOP / 2 - 0.2, FACE - 0.06), (0.8, TOP - 0.5, 0.3), bevel=0.04, segments=1)
for x in (-2.7, 2.9, 8.8, 14.4):  # windows of the paint house
    for i in range(5):
        for j in range(4):
            if R.random() > 0.08:
                fine.box('lens.teal', (x - 1.2 + i * 0.6, 2.6 + j * 0.55, FACE - 0.03), (0.56, 0.51, 0.03), bevel=0)
    fine.box('paint.dark', (x, 3.42, FACE - 0.01), (3, 2.2, 0.02), bevel=0)
    for i in range(6):
        fine.box('iron', (x - 1.5 + i * 0.6, 3.42, FACE - 0.07), (0.05, 2.25, 0.06), bevel=0)
    for j in range(5):
        fine.box('iron', (x, 2.32 + j * 0.55, FACE - 0.07), (3.05, 0.05, 0.06), bevel=0)
    fine.box('stone', (x, 2.18, FACE - 0.12), (3.5, 0.2, 0.36), bevel=0.03, segments=1)
    fine.box('stone', (x, 4.72, FACE - 0.08), (3.5, 0.36, 0.26), bevel=0.03, segments=1)
fine.pipe('iron', [(5.9, TOP - 0.1, FACE - 0.16), (5.9, 0.2, FACE - 0.16)], 0.07, 0.1, 10, collars=1.6)

# ---------------------------------------------------------------- the garden walls, with a way in from the yard
H = 3.1
za, zb = WAY['z'] - WAY['hw'], WAY['z'] + WAY['hw']
for x, z, w, d in ((X0 - 0.2, (Z0 - 0.4 + za) / 2, 0.4, za - Z0 + 0.4), (X0 - 0.2, (zb - 20.4) / 2, 0.4, -20.4 - zb), (X1 + 0.2, (Z0 + Z1) / 2, 0.4, Z1 - Z0 + 0.8), ((X0 + X1) / 2, Z0 - 0.2, X1 - X0 + 0.8, 0.4)):
    walls.box('brick', (x, H / 2, z), (w, H, d), bevel=0)
    fine.box('concrete', (x, H + 0.06, z), (w + 0.16, 0.14, d + 0.1), bevel=0.02, segments=1)
for z, s in ((za - 0.12, -1), (zb + 0.12, 1)):  # two posts, and the iron leaves that were left open long ago
    fine.box('brick', (X0 - 0.2, 1.65, z), (0.62, 3.3, 0.5), bevel=0.01, segments=1)
    fine.box('concrete', (X0 - 0.2, 3.36, z), (0.8, 0.16, 0.68), bevel=0.03, segments=1)
    fine.lathe('concrete', (X0 - 0.2, 3.44, z), [(0.12, 0), (0.1, 0.08), (0.2, 0.2), (0.22, 0.32), (0.14, 0.46), (0, 0.5)], sides=20)
    hinge = Vector((X0 - 0.48, 0, z - s * 0.2))
    along = Vector((-0.93, 0, s * 0.36)).normalized()
    for k in range(8):
        p = hinge + along * (0.04 + k * 0.13)
        tall = 1.9 + 0.35 * math.sin(k / 7 * PI / 2)
        fine.rod('iron', (p.x, tall / 2 + 0.06, p.z), 0.013, tall, sides=6)
        fine.lathe('iron', (p.x, tall + 0.05, p.z), [(0.012, 0), (0.028, 0.03), (0, 0.12)], sides=6)
    for y in (0.16, 1.0, 1.85):
        bar_between(fine, 'iron', hinge + Vector((0, y, 0)), hinge + along * 0.98 + Vector((0, y, 0)), 0.035, 0.03)
arch = [(X0 - 0.2, 3.3 + 0.75 * math.sin(PI * k / 12), WAY['z'] - (WAY['hw'] + 0.1) * math.cos(PI * k / 12)) for k in range(13)]
for dx in (-0.12, 0.12):
    fine.pipe('iron', [(x + dx, y, z) for x, y, z in arch], 0.02, 0.05, 8)

# ---------------------------------------------------------------- the dense inside of the hedges
# Everything that grows is planted by the game (src/plants.js); here is only what keeps the light away.
HALF = PLAN['tall'] / 2 - 0.04
for x, z, hw, hd in PLAN['hedges']:
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(hw - 0.1, HALF, hd - 0.1))
    for _ in range(5):
        long = [e for e in bm.edges if e.calc_length() > 0.4]
        if long:
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    for v in bm.verts:
        v.co += Vector((v.co.x / hw, v.co.y / HALF, v.co.z / hd)).normalized() * 0.1 * noise.noise(v.co * 2.3 + Vector((x, 0, z)))
    fine.place(bm, 'hedge', (x, HALF, z), (0, 0, 0), 80)

# ---------------------------------------------------------------- the beds
for x, z, hw, hd in PLAN['beds']:
    for s in (-1, 1):
        fine.box('wood', (x, 0.17, z + s * hd), (hw * 2 + 0.1, 0.38, 0.07), bevel=0.01, segments=1)
        fine.box('wood', (x + s * hw, 0.17, z), (0.07, 0.38, hd * 2), bevel=0.01, segments=1)
    bm = bmesh.new()
    nx, nz = max(2, int(hw * 2 / 0.16)), max(2, int(hd * 2 / 0.16))
    top = [[bm.verts.new((x - hw + 2 * hw * i / nx, 0.3 + 0.07 * noise.noise(Vector((i * 0.6 + x, j * 0.6, z))), z - hd + 2 * hd * j / nz)) for i in range(nx + 1)] for j in range(nz + 1)]
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((top[j][i], top[j + 1][i], top[j + 1][i + 1], top[j][i + 1]))
    o = fine.place(bm, 'soil', (0, 0, 0), (0, 0, 0), 80)
    if o.data.polygons[0].normal.z < 0:
        o.data.flip_normals()

# ---------------------------------------------------------------- what stands around
gx, gz, ghw, ghd = PLAN['greenhouse']  # an old greenhouse without its glass
for s in (-1, 1):
    for k in range(5):
        z = gz - ghd + k * ghd / 2
        fine.box('paint.white', (gx + s * ghw, 1.0, z), (0.06, 2.0, 0.06), bevel=0.006, segments=1)
        bar_between(fine, 'paint.white', (gx + s * ghw, 2.0, z), (gx, 2.9, z), 0.05, 0.05)
    for y in (0.05, 0.9, 2.0):
        fine.box('paint.white', (gx + s * ghw, y, gz), (0.06, 0.06, ghd * 2), bevel=0.006, segments=1)
    for y in (0.05, 0.9, 2.0):
        fine.box('paint.white', (gx, y, gz + s * ghd), (ghw * 2, 0.06, 0.06), bevel=0.006, segments=1)
fine.box('paint.white', (gx, 2.9, gz), (0.07, 0.07, ghd * 2), bevel=0.006, segments=1)
for k in range(9):
    x, z, c = gx + R.uniform(-1.2, 1.2), gz + R.uniform(-1.7, 1.7), RAINBOW[k % 7]
    fine.lathe(f'paint.{c}', (x, 0, z), [(0, 0), (0.13, 0), (0.18, 0.28), (0.2, 0.28), (0.2, 0.33), (0.16, 0.33), (0.15, 0.27), (0, 0.27)], sides=18)
    fine.rod('soil', (x, 0.27, z), 0.15, 0.03, sides=14)
# a watering can and a wheelbarrow
wx, wz = PLAN['trees'][0][0] + 1.9, PLAN['trees'][0][1] - 2.2
fine.lathe('paint.blue', (wx, 0, wz), [(0, 0), (0.15, 0), (0.15, 0.3), (0.12, 0.32), (0.12, 0.28), (0, 0.28)], sides=22)
fine.pipe('paint.blue', [(wx + 0.14, 0.08, wz), (wx + 0.3, 0.2, wz), (wx + 0.42, 0.38, wz)], 0.022, 0.05, 8)
fine.pipe('paint.blue', [(wx - 0.15, 0.08, wz), (wx - 0.3, 0.25, wz), (wx - 0.1, 0.42, wz), (wx + 0.1, 0.31, wz)], 0.014, 0.1, 8)
bx, bz = PLAN['trees'][0][0] - 2.1, PLAN['trees'][0][1] + 1.7
fine.box('paint.red', (bx, 0.42, bz), (0.62, 0.05, 0.9), bevel=0.01)
for s in (-1, 1):
    fine.box('paint.red', (bx + s * 0.34, 0.56, bz), (0.05, 0.32, 0.95), (0, 0, -s * 0.25), 0.01)
    bar_between(fine, 'wood', (bx + s * 0.1, 0.3, bz - 0.8), (bx + s * 0.32, 0.5, bz + 1.1), 0.05, 0.05)
    fine.box('iron', (bx + s * 0.25, 0.2, bz + 0.4), (0.04, 0.42, 0.04), bevel=0)
    fine.box('paint.red', (bx, 0.56, bz + s * 0.46), (0.66, 0.3, 0.05), (s * 0.3, 0, 0), 0.01)
fine.ring('iron', (bx, 0.2, bz - 0.75), 0.17, 0.035, (0, 0, PI / 2), 24, 8)
fine.heap('concrete', (bx, 0.44, bz), 0.34, 0.24, 5)

# ---------------------------------------------------------------- five cages, each under a cloth
CW, CD, CH = 1.1, 0.8, 0.95
for i, (x, z) in enumerate(PLAN['cages']):
    fine.box('wood', (x, 0.05, z), (CW + 0.1, 0.1, CD + 0.1), bevel=0.012)
    for y in (0.12, CH):
        for s in (-1, 1):
            fine.box('iron', (x, y, z + s * CD / 2), (CW, 0.035, 0.035), bevel=0.006, segments=1)
            fine.box('iron', (x + s * CW / 2, y, z), (0.035, 0.035, CD), bevel=0.006, segments=1)
    for k in range(9):
        fine.rod('iron', (x - CW / 2 + k * CW / 8, (CH + 0.1) / 2, z - CD / 2), 0.011, CH - 0.1, sides=6)
        tube_between(fine, 'iron', (x - CW / 2 + k * CW / 8, CH, z - CD / 2), (x - CW / 2 + k * CW / 8, CH, z + CD / 2), 0.009, 6)
    for k in range(7):
        for s in (-1, 1):
            fine.rod('iron', (x + s * CW / 2, (CH + 0.1) / 2, z - CD / 2 + k * CD / 6), 0.011, CH - 0.1, sides=6)
    fine.sack((x - 0.1, 0.13, z - 0.1), (0.7, 0.07, 0.5), 0.1, seed=i + 40)
    front = z + CD / 2
    door = Part(f'door{i}', (x - CW / 2, 0, front))
    for k in range(9):
        door.rod('iron', (x - CW / 2 + 0.02 + k * (CW - 0.04) / 8, (CH + 0.1) / 2, front), 0.011, CH - 0.14, sides=6)
    for y in (0.17, 0.52, CH - 0.05):
        door.box('iron', (x, y, front), (CW - 0.03, 0.03, 0.02), bevel=0.004, segments=1)
    door.box('steel.brass', (x + CW / 2 - 0.08, 0.52, front + 0.03), (0.09, 0.12, 0.04), bevel=0.01)
    # the cloth hangs over it in folds
    cloth = Part(f'cloth{i}', (x, 0, z))
    bm = bmesh.new()
    n = 44
    rows = []
    for r in range(15):
        row = []
        for k in range(n):
            a = 2 * PI * k / n
            c, s = math.cos(a), math.sin(a)
            q = max(abs(c), abs(s))
            ex, ez = c / q * (CW / 2 + 0.05), s / q * (CD / 2 + 0.05)
            if r < 6:  # the top
                t = r / 5
                p = (ex * t, CH + 0.05 - 0.03 * math.sin(t * PI), ez * t)
            else:
                t = (r - 5) / 9
                fold = math.sin(k * 2 * PI * 11 / n + i) * 0.05 * t + 0.07 * t + 0.03 * noise.noise(Vector((c * 2, s * 2, i + t)))
                p = (ex + c * fold, CH + 0.05 - (CH - 0.03 + 0.05 * math.sin(k * 1.3 + i)) * t, ez + s * fold)
            row.append(bm.verts.new((x + p[0], max(0.02, p[1]), z + p[2])))
        rows.append(row)
    for a, b in zip(rows, rows[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    bmesh.ops.remove_doubles(bm, verts=rows[0], dist=0.01)
    cloth.place(bm, f'canvas.{RAINBOW[(i * 2) % 7]}', (0, 0, 0), (0, 0, 0), 80)

# ================================================================ put together
objects = {p.name: p.join() for p in Part.all}
for o in objects.values():  # leaves and petals have no tile, so they need no place on one
    plain = {i for i, m in enumerate(o.data.materials) if m.name.startswith(('grass', 'powder'))}
    uv = o.data.uv_layers['UVMap'].data
    for f in o.data.polygons:
        if f.material_index in plain:
            for l in f.loop_indices:
                uv[l].uv = (0, 0)
add_points(objects['traces'], 0.3)
add_points(objects['walls'], 0.6)
add_points(objects['garden'], 1.1)
print('TRIANGLES', sum(len(p.vertices) - 2 for o in objects.values() for p in o.data.polygons))

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.world = bpy.data.worlds.new('day')
scene.world.use_nodes = True
back = scene.world.node_tree.nodes['Background']
back.inputs[0].default_value, back.inputs[1].default_value = (0.62, 0.72, 0.9, 1), 0.38
l = bpy.data.lights.new('sun', 'SUN')
l.energy, l.color, l.angle = 1.7, (1, 0.87, 0.72), 0.04
sun = bpy.data.objects.new('sun', l)
sun.rotation_euler = at(0.7, -0.8, -0.5).to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(sun)
shade = Part('shade')  # the factory itself, only for its shadow
for x0, x1, high, z0, z1 in ((-11.4, 10.6, 6.7, -20.36, 9.6), (10.6, 26, 6.7, -20.36, 3), (26, 44, 12.5, -14, 20)):
    shade.box('redbrick', ((x0 + x1) / 2, high / 2, (z0 + z1) / 2), (x1 - x0, high, z1 - z0), bevel=0)
for x, z in ((13.6, -15.5), (19.4, -16), (25.2, -16.5)):
    shade.rod('redbrick', (x, 16, z), 1.3, 22, sides=20)
for tree in PLAN['trees']:
    if math.hypot(tree[0] - 3, tree[1] + 30) < 32:
        crown_shade(shade, R, *tree)
shade.join()

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if 'preview' in args:
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens_unit, cam.data.angle = 'FOV', math.radians(80)
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.exposure = 0.6
    scene.cycles.samples, scene.cycles.use_denoising = 12, True
    scene.render.resolution_x, scene.render.resolution_y = 960, 540
    for name, eye, target in (('door', (-9.6, 1.8, -25.2), (-8, 1.5, -21)), ('top', (3, 14, -46), (3, 0, -26)), ('cage', (-1, 1.8, -37.5), (6, 4, -21))):
        cam.location = at(*eye)
        cam.rotation_euler = (at(*target) - at(*eye)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(ROOT, '.playwright-mcp', f'garden-{name}.png')
        bpy.ops.render.render(write_still=True)

if 'bake' in args:
    scene.cycles.samples = 16 if 'draft' in args else 64
    scene.cycles.use_adaptive_sampling = False
    for m in bpy.data.materials:
        b = m.node_tree.nodes['Principled BSDF']
        for k in list(b.inputs['Metallic'].links):
            m.node_tree.links.remove(k)
        b.inputs['Metallic'].default_value = 0
    cloths = [o for n, o in objects.items() if n.startswith('cloth')]
    for n, o in objects.items():  # the cages are lit as if their cloths were already gone
        for c in cloths:
            c.hide_render = not n.startswith('cloth')
        objects['traces'].hide_render = n != 'traces'
        bake_points(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.hide_render = False
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'garden.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=15,
                              export_draco_normal_quantization=8, export_draco_texcoord_quantization=13, export_draco_color_quantization=9)
