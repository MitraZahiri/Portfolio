"""Builds the back garden, where Pofi waits in one of five covered cages.

blender -b --factory-startup -t 8 -P tools/blender/garden.py -- [preview] [bake]
The plan (hedges, beds, cages) is in src/garden.json, which the game reads too.
"""
import json
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import ROOT, Part, add_points, at, bake_points, bar_between, leaf_on, shuffle, tube_between, vary  # noqa: E402

PI = math.pi
PLAN = json.load(open(os.path.join(ROOT, 'src', 'garden.json')))
B, WAY = PLAN['bounds'], PLAN['way']
X0, X1, Z0, Z1 = B['minX'], B['maxX'], B['minZ'], B['maxZ']
RAINBOW = ('red', 'flame', 'yellow', 'lime', 'blue', 'indigo', 'violet')
bpy.ops.wm.read_factory_settings(use_empty=True)
fine = Part('garden')
walls = Part('walls')
R = shuffle(23)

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
            fine.box('concrete', (xa + (xb - xa) * t + R.uniform(-0.06, 0.06), 0.02, za + (zb - za) * t), (R.uniform(0.6, 0.76), 0.07, R.uniform(0.6, 0.72)),
                     (R.uniform(-0.02, 0.02), R.uniform(-0.3, 0.3), R.uniform(-0.02, 0.02)), 0.02, 1)


slabs(((-10.6, WAY['z']), (-7.5, WAY['z']), (-2.6, -26.4), (-2.3, -24.0), (0.6, -23.6), (1.2, -32), (2.2, -36.8)))
slabs(((0.6, -23.6), (12.4, -24.2), (13.4, -30.4), (14.2, -36.8)))
slabs(((1.2, -32), (8.6, -33)))
slabs(((-7.5, WAY['z']), (-7.6, -31.4), (-6.4, -37)))

# ---------------------------------------------------------------- the back of the factory, under the roofs of outside.py
W, E, E2, MID = -11.4, 3.4, 16.2, 9.8
FACE = Z1 + 0.05


def top(x, low):
    return 7.4 + (x - W) * 3.5 / 14.8 if low else 19.4 - abs(x - MID) * 5 / 6.4


def prism(name, mat, outline, z0, z1):
    bm = bmesh.new()
    a, b = ([bm.verts.new((x, y, z)) for x, y in outline] for z in (z0, z1))
    bm.faces.new(a)
    bm.faces.new(b)
    for i in range(len(a)):
        j = (i + 1) % len(a)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    return name.place(bm, mat, (0, 0, 0), (0, 0, 0))


wide = (E2 - W) / 7
for i, c in enumerate(RAINBOW):
    a, b = W + wide * i, W + wide * (i + 1)
    edges = sorted({a, b, *(x for x in (E, MID) if a < x < b)})
    for x0, x1 in zip(edges, edges[1:]):
        low = (x0 + x1) / 2 < E
        prism(walls, f'plaster.{c}', [(x0, 0), (x1, 0), (x1, top(x1, low)), (x0, top(x0, low))], FACE, -20.38)
    if i:
        h = top(a, a < E)
        fine.box('iron', (a, h / 2, FACE - 0.04), (0.14, h, 0.1), bevel=0.01, segments=1)
fine.box('iron', ((W + E2) / 2, 7.0, FACE - 0.04), (E2 - W, 0.16, 0.1), bevel=0.01, segments=1)
fine.box('concrete', ((W + E2) / 2, 0.2, FACE - 0.05), (E2 - W, 0.46, 0.14), bevel=0.02, segments=1)
for x, y in ((-8.2, 4.4), (-1.6, 4.4), (2.0, 4.4), (6.4, 4.4), (13.4, 4.4), (6.6, 10.4), (13.0, 10.4)):  # windows of the hall
    for i in range(4):
        for j in range(4):
            fine.box('lens', (x - 0.9 + i * 0.6, y + j * 0.55, FACE - 0.03), (0.56, 0.51, 0.03), bevel=0)
    for i in range(5):
        fine.box('iron', (x - 1.2 + i * 0.6, y + 0.82, FACE - 0.07), (0.05, 2.25, 0.06), bevel=0)
    for j in range(5):
        fine.box('iron', (x, y - 0.28 + j * 0.55, FACE - 0.07), (2.45, 0.05, 0.06), bevel=0)
    fine.box('concrete', (x, y - 0.4, FACE - 0.1), (2.8, 0.14, 0.3), bevel=0.02, segments=1)

# ---------------------------------------------------------------- the garden walls, with a way in from the yard
H = 3.1
za, zb = WAY['z'] - WAY['hw'], WAY['z'] + WAY['hw']
for x, z, w, d in ((X0 - 0.2, (Z0 - 0.4 + za) / 2, 0.4, za - Z0 + 0.4), (X0 - 0.2, (zb - 20.4) / 2, 0.4, -20.4 - zb), (X1 + 0.2, (Z0 + Z1) / 2, 0.4, Z1 - Z0 + 0.8), ((X0 + X1) / 2, Z0 - 0.2, X1 - X0 + 0.8, 0.4),
                   ((E2 + X1) / 2 + 0.2, Z1 + 0.2, X1 - E2 + 0.4, 0.4)):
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

# ---------------------------------------------------------------- leaves
leaves = bmesh.new()


def leaf_at(p, n, size):
    leaf_on(leaves, R, p, n, size)


for x, z, hw, hd in PLAN['hedges']:
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(hw - 0.06, 1.0, hd - 0.06))
    for _ in range(5):
        long = [e for e in bm.edges if e.calc_length() > 0.4]
        if long:
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    for v in bm.verts:
        v.co += v.co.normalized() * 0.09 * noise.noise(v.co * 2.3 + Vector((x, 0, z)))
    fine.place(bm, 'grass.hedge', (x, 1.0, z), (0, 0, 0), 80)
    area = ((hw * 2 + hd * 2) * 2 * 2 + hw * hd * 4)
    for _ in range(int(area * 95)):
        side = R.uniform(0, hw * 4 + hd * 4 + hw * hd * 2)
        y = R.uniform(0.05, 2.0)
        if side < hw * 4:
            s = 1 if side < hw * 2 else -1
            leaf_at((x + R.uniform(-hw, hw), y, z + s * hd), (0, 0, s), 0.078)
        elif side < hw * 4 + hd * 4:
            s = 1 if side < hw * 4 + hd * 2 else -1
            leaf_at((x + s * hw, y, z + R.uniform(-hd, hd)), (s, 0, 0), 0.078)
        else:
            leaf_at((x + R.uniform(-hw, hw), 2.03, z + R.uniform(-hd, hd)), (0, 1, 0), 0.078)
# ivy on the walls
for k in range(17):
    side = k % 3
    along = R.uniform(0.04, 0.96)
    x = (X0 + 0.02, X1 - 0.02, X0 + (X1 - X0) * along)[side]
    z = (Z0 + (Z1 - Z0) * along, Z0 + (Z1 - Z0) * along, Z0 + 0.02)[side]
    n = ((1, 0, 0), (-1, 0, 0), (0, 0, 1))[side]
    tall, broad = R.uniform(1.6, 3.4), R.uniform(0.5, 1.5)
    for _ in range(int(tall * broad * 130)):
        y = R.uniform(0, 1) ** 1.3 * tall
        d = R.gauss(0, 0.42) * broad * (1.1 - 0.7 * y / tall)
        leaf_at((x + (d if side == 2 else 0) + n[0] * 0.05, y, z + (0 if side == 2 else d) + n[2] * 0.05), n, 0.075)

# ---------------------------------------------------------------- the tree
tx, tz = PLAN['tree'][:2]
fine.pipe('wood', [(tx, -0.1, tz), (tx + 0.1, 1.2, tz), (tx - 0.1, 2.4, tz + 0.1), (tx + 0.2, 3.4, tz)], 0.24, 0.5, 14)
for a, up, out in ((0.3, 2.3, 1.7), (1.7, 2.0, 1.9), (2.9, 2.5, 1.6), (4.1, 2.1, 1.8), (5.2, 2.7, 1.5), (0.9, 3.2, 1.0), (3.6, 3.3, 1.0)):
    end = (tx + math.cos(a) * out, up + 1.5, tz + math.sin(a) * out)
    fine.pipe('wood', [(tx, up, tz), (tx + math.cos(a) * out * 0.6, up + 0.5, tz + math.sin(a) * out * 0.6), end], 0.075, 0.4, 8)
    for _ in range(520):
        d = Vector((R.gauss(0, 1), R.gauss(0, 0.75), R.gauss(0, 1))).normalized()
        leaf_at(Vector(end) + d * R.uniform(0.55, 1.15), d, 0.085)
fine.place(leaves, 'grass.leaf', (0, 0, 0), (0, 0, 0), 180)

# grass
grass = bmesh.new()
solid = PLAN['hedges'] + PLAN['beds'] + [[x, z, 0.75, 0.6] for x, z in PLAN['cages']]
for _ in range(3000):
    x, z = R.uniform(X0, X1), R.uniform(Z0, Z1 - 0.2)
    if any(abs(x - h[0]) < h[2] and abs(z - h[1]) < h[3] for h in solid):
        continue
    for _ in range(R.randint(4, 9)):
        a, h, w = R.uniform(0, 2 * PI), R.uniform(0.06, 0.24), R.uniform(0.008, 0.016)
        px, pz, c, s = x + R.gauss(0, 0.1), z + R.gauss(0, 0.1), math.cos(a), math.sin(a)
        lean = h * R.uniform(0.1, 0.6)
        grass.faces.new([grass.verts.new(q) for q in ((px - s * w, 0, pz + c * w), (px + s * w, 0, pz - c * w), (px + c * lean, h, pz + s * lean))])
fine.place(grass, 'grass.leaf', (0, 0, 0), (0, 0, 0), 180)


# ---------------------------------------------------------------- flowers, in rows of one colour each
def flower(x, z, y0, colour, tall):
    lean = R.uniform(-0.06, 0.06)
    tube_between(fine, 'grass.hedge', (x, y0, z), (x + lean, y0 + tall, z), 0.007, 4)
    turn = R.uniform(0, 1)
    fine.lathe(f'powder.{colour}', (x + lean, y0 + tall, z), [(0, -0.01), (0.03, 0.0), (0.075, 0.035), (0.045, 0.03), (0, 0.022)], (R.uniform(-0.5, 0.5), turn, R.uniform(-0.5, 0.5)), 7)
    fine.rod('powder.yellow', (x + lean, y0 + tall + 0.03, z), 0.018, 0.02, sides=6)


for x, z, hw, hd in PLAN['beds']:
    for s in (-1, 1):
        fine.box('wood', (x, 0.17, z + s * hd), (hw * 2 + 0.1, 0.38, 0.07), bevel=0.01, segments=1)
        fine.box('wood', (x + s * hw, 0.17, z), (0.07, 0.38, hd * 2), bevel=0.01, segments=1)
    fine.box('concrete', (x, 0.14, z), (hw * 2 - 0.05, 0.36, hd * 2 - 0.05), bevel=0.02)
    long = hw > hd
    for k in range(int(hw * hd * 4 * 11)):
        t = R.random()
        px, pz = (x - hw + 0.15 + t * (hw * 2 - 0.3), z + R.uniform(-hd + 0.12, hd - 0.12)) if long else (x + R.uniform(-hw + 0.12, hw - 0.12), z - hd + 0.15 + t * (hd * 2 - 0.3))
        flower(px, pz, 0.3, RAINBOW[min(6, int(t * 7))], R.uniform(0.22, 0.5))
for _ in range(90):  # and wild ones
    x, z = R.uniform(X0 + 0.5, X1 - 0.5), R.uniform(Z0 + 0.4, Z1 - 1)
    if not any(abs(x - h[0]) < h[2] + 0.1 and abs(z - h[1]) < h[3] + 0.1 for h in solid):
        flower(x, z, 0, R.choice(RAINBOW), R.uniform(0.16, 0.34))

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
    for _ in range(4):
        flower(x + R.uniform(-0.09, 0.09), z + R.uniform(-0.09, 0.09), 0.27, c, R.uniform(0.2, 0.45))
# a watering can and a wheelbarrow
wx, wz = 5.9, -22.6
fine.lathe('paint.blue', (wx, 0, wz), [(0, 0), (0.15, 0), (0.15, 0.3), (0.12, 0.32), (0.12, 0.28), (0, 0.28)], sides=22)
fine.pipe('paint.blue', [(wx + 0.14, 0.08, wz), (wx + 0.3, 0.2, wz), (wx + 0.42, 0.38, wz)], 0.022, 0.05, 8)
fine.pipe('paint.blue', [(wx - 0.15, 0.08, wz), (wx - 0.3, 0.25, wz), (wx - 0.1, 0.42, wz), (wx + 0.1, 0.31, wz)], 0.014, 0.1, 8)
bx, bz = -3.4, -30.0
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
prism(shade, 'plaster.wall', [(W, 0), (E, 0), (E, top(E, True)), (W, 7.4)], -20.36, 9.6)
prism(shade, 'plaster.wall', [(E, 0), (E2, 0), (E2, 14.4), (MID, 19.4), (E, 14.4)], -20.36, 9.6)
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
    for name, eye, target in (('door', (-15, 2.2, -27.4), (-4, 1.4, -27)), ('top', (3, 17, -52), (3, 0, -30)), ('cage', (-1, 1.8, -37.5), (6, 4, -21))):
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
        bake_points(o)
        if n == 'garden':
            vary(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects.values():
        o.hide_render = False
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'garden.glb'), use_selection=True, export_format='GLB', export_image_format='NONE',
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True, export_animations=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=15,
                              export_draco_normal_quantization=8, export_draco_texcoord_quantization=13, export_draco_color_quantization=9)
