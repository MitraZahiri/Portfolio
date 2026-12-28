"""Small helpers for building in Blender with the game's own coordinates: x right, y up, z towards you."""
import json
import math
import os
import random

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TILES = os.path.join(ROOT, 'public', 'room')
TINTS = json.load(open(os.path.join(ROOT, 'src', 'tints.json')))
# How many metres one tile covers
SIZE = {'brick': (1.76, 1.5), 'paintwall': (1.76, 1.5), 'concrete': (4.5, 4.5), 'paint': (1.7, 1.7), 'iron': (1.3, 1.3),
        'steel': (0.9, 0.9), 'wood': (1.1, 1.1), 'sack': (0.8, 0.8), 'canvas': (0.6, 0.6), 'plaster': (7, 7)}
FLIP = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))  # game -> Blender


def at(x, y, z):
    return Vector((x, -z, y))


def srgb(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


def material(name):
    """'paint.red' = the paint tile, tinted red. 'powder.red', 'glow' and 'lens' have no tile."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    b = nodes['Principled BSDF']
    tile, _, tint = name.partition('.')
    if tile in ('powder', 'grass'):
        b.inputs['Base Color'].default_value = srgb(TINTS[tint])
        b.inputs['Roughness'].default_value = 1
        return m
    if tile == 'lens':
        b.inputs['Base Color'].default_value = srgb('#1b2a2c')
        b.inputs['Roughness'].default_value = 0.08
        return m
    if tile == 'glow':
        b.inputs['Emission Color'].default_value = srgb('#ffd9a0')
        b.inputs['Emission Strength'].default_value = 6
        return m

    def picture(suffix, colour):
        n = nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(os.path.join(TILES, f'{tile}{suffix}.webp'), check_existing=True)
        n.image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        return n
    col, nor, mask = picture('', True), picture('_n', False), picture('_m', False)
    split = nodes.new('ShaderNodeSeparateColor')
    links.new(mask.outputs[0], split.inputs[0])
    mul = nodes.new('ShaderNodeMix')
    mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
    links.new(split.outputs[0], mul.inputs[0])
    links.new(col.outputs[0], mul.inputs[6])
    mul.inputs[7].default_value = srgb(TINTS.get(tint, '#ffffff'))
    links.new(mul.outputs[2], b.inputs['Base Color'])
    links.new(split.outputs[1], b.inputs['Roughness'])
    links.new(split.outputs[2], b.inputs['Metallic'])
    bump = nodes.new('ShaderNodeNormalMap')
    links.new(nor.outputs[0], bump.inputs[1])
    links.new(bump.outputs[0], b.inputs['Normal'])
    return m


def lay_tiles(bm, tile):
    """Projects the tile straight onto each face, in metres, so its scale is the same everywhere."""
    su, sv = SIZE.get(tile, (1, 1))
    uv = bm.loops.layers.uv.get('UVMap') or bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        n = f.normal
        a = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            p = l.vert.co
            u, v = ((p.y, p.z), (p.x, p.z), (p.x, p.y))[a]
            l[uv].uv = (u / su, v / sv)


class Part:
    """Everything that moves together. Pieces are written in the room's coordinates."""

    all = []

    def __init__(self, name, pivot=(0, 0, 0)):
        self.name, self.pivot, self.pieces = name, pivot, []
        Part.all.append(self)

    def take(self, bm, mat, smooth=40):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.normal_update()
        lay_tiles(bm, mat.partition('.')[0])
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(smooth))
        me.materials.append(material(mat))
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        self.pieces.append(o)
        return o

    # --- shapes ---
    def box(self, mat, pos, size, rot=(0, 0, 0), bevel=0.012, segments=2):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, verts=bm.verts, vec=size)
        if bevel:
            b = min(bevel, min(size) * 0.45)
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=segments, affect='EDGES', profile=0.6)
        return self.place(bm, mat, pos, rot)

    def lathe(self, mat, pos, profile, rot=(0, 0, 0), sides=40, scale=(1, 1, 1)):
        """profile: [(radius, height)...] from bottom to top"""
        bm = bmesh.new()
        rings = []
        for r, y in profile:
            if r < 1e-5:
                rings.append([bm.verts.new((0, y, 0))])
            else:
                rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / sides), y, r * math.sin(2 * math.pi * i / sides))) for i in range(sides)])
        for a, b in zip(rings, rings[1:]):
            for i in range(sides):
                j = (i + 1) % sides
                if len(a) == 1 and len(b) == 1:
                    continue
                if len(a) == 1:
                    bm.faces.new((a[0], b[i], b[j]))
                elif len(b) == 1:
                    bm.faces.new((a[i], a[j], b[0]))
                else:
                    bm.faces.new((a[i], a[j], b[j], b[i]))
        bmesh.ops.scale(bm, verts=bm.verts, vec=scale)
        return self.place(bm, mat, pos, rot)

    def rod(self, mat, pos, r, h, rot=(0, 0, 0), sides=20, edge=None):
        """A cylinder centred on pos, along y, with softened edges"""
        e = min(r, h) * 0.12 if edge is None else edge
        return self.lathe(mat, pos, [(0, -h / 2), (r - e, -h / 2), (r, -h / 2 + e), (r, h / 2 - e), (r - e, h / 2), (0, h / 2)], rot, sides)

    def ring(self, mat, pos, r, thick, rot=(0, 0, 0), sides=40, tube=10, flat=1.0):
        bm = bmesh.new()
        grid = [[bm.verts.new(((r + thick * math.cos(b)) * math.cos(a), thick * flat * math.sin(b), (r + thick * math.cos(b)) * math.sin(a)))
                 for b in (2 * math.pi * k / tube for k in range(tube))] for a in (2 * math.pi * i / sides for i in range(sides))]
        for i in range(sides):
            for k in range(tube):
                bm.faces.new((grid[i][k], grid[(i + 1) % sides][k], grid[(i + 1) % sides][(k + 1) % tube], grid[i][(k + 1) % tube]))
        return self.place(bm, mat, pos, rot)

    def pipe(self, mat, points, r, bend=0.25, sides=14, collars=0):
        """A tube through the points with round corners. collars: a ring every so many metres"""
        pts = [Vector(p) for p in points]
        path = [pts[0]]
        for a, b, c in zip(pts, pts[1:], pts[2:]):
            d = min(bend, (b - a).length * 0.49, (c - b).length * 0.49)
            s, e = b + (a - b).normalized() * d, b + (c - b).normalized() * d
            path += [s.lerp(b, t).lerp(b.lerp(e, t), t) for t in (i / 7 for i in range(8))]
        path.append(pts[-1])
        bm = bmesh.new()
        side = None
        rings = []
        for i, p in enumerate(path):
            t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            side = (side - t * side.dot(t)).normalized() if side else t.orthogonal().normalized()
            up = t.cross(side)
            rings.append([bm.verts.new(p + (side * math.cos(a) + up * math.sin(a)) * r) for a in (2 * math.pi * k / sides for k in range(sides))])
        for a, b in zip(rings, rings[1:]):
            for k in range(sides):
                bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
        self.place(bm, mat, (0, 0, 0), (0, 0, 0))
        if collars:
            for a, b in zip(pts, pts[1:]):
                n = int((b - a).length / collars)
                q = Vector((0, 1, 0)).rotation_difference((b - a).normalized()).to_euler()
                for i in range(1, n + 1):
                    self.ring(mat, a.lerp(b, i / (n + 1)), r, r * 0.09 + 0.006, q, sides=sides * 2, tube=6)

    def bolts(self, mat, centre, r, count, size=0.028, axis='y', start=0):
        for i in range(count):
            a = 2 * math.pi * i / count + start
            c, s = math.cos(a) * r, math.sin(a) * r
            off, rot = {'y': ((c, 0, s), (0, 0, 0)), 'z': ((c, s, 0), (math.pi / 2, 0, 0)), 'x': ((0, c, s), (0, 0, math.pi / 2))}[axis]
            self.rod(mat, Vector(centre) + Vector(off), size, size * 1.1, rot, sides=6)

    def heap(self, mat, pos, r, h, seed=0, rings=9, sides=30, sharp=1.25):
        """A soft pile of powder"""
        rnd = Vector((seed * 7.1, seed * 3.3, 0))
        bm = bmesh.new()
        rows = []
        for i in range(rings + 1):
            t = i / rings
            row = []
            for k in range(sides):
                a = 2 * math.pi * k / sides
                wob = 1 + 0.24 * noise.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, 0)) + rnd)
                d = r * t * wob
                y = h * (1 - t ** sharp) * (1 + 0.16 * noise.noise(Vector((math.cos(a) * t * 3, math.sin(a) * t * 3, 4)) + rnd))
                row.append(bm.verts.new((d * math.cos(a), max(y, 0.0) if t < 1 else 0.003, d * math.sin(a))))
            rows.append(row)
        bmesh.ops.remove_doubles(bm, verts=rows[0], dist=0.01)
        bm.verts.ensure_lookup_table()
        top = [v for v in rows[0] if v.is_valid][0]
        for k in range(sides):
            bm.faces.new((top, rows[1][k], rows[1][(k + 1) % sides]))
        for a, b in zip(rows[1:], rows[2:]):
            for k in range(sides):
                bm.faces.new((a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k]))
        o = self.place(bm, mat, pos, (0, 0, 0), smooth=80)
        return o

    def sack(self, pos, size=(0.72, 0.17, 0.46), turn=0, tilt=(0, 0), seed=0, band=None):
        """A paper sack full of powder: fat in the middle, pinched at both ends"""
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=2)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=9, use_grid_fill=True)
        off = Vector((seed * 5.7, seed * 1.9, seed * 3.1))
        for v in bm.verts:
            x, y, z = v.co
            ends = 1 - abs(x) ** 5 * 0.72
            sides = 1 - abs(z) ** 4 * 0.62
            fat = ends * sides
            p = Vector((x * (1 - 0.06 * z * z), y * fat, z * (1 - 0.05 * x * x)))
            n = noise.noise(p * 1.6 + off) * 0.17 + noise.noise(p * 4 + off) * 0.06
            p += Vector((0.03 * n, n * fat, 0.12 * n))
            v.co = (p.x * size[0] / 2, p.y * size[1] / 2, p.z * size[2] / 2)
        self.place(bm, 'sack.kraft', pos, (tilt[0], turn, tilt[1]), smooth=70)
        for s in (-1, 1):
            q = Euler((tilt[0], turn, tilt[1])).to_matrix() @ Vector((s * size[0] * 0.49, 0, 0))
            self.box('sack.kraft', Vector(pos) + q, (0.05, 0.03, size[2] * 0.93), (tilt[0], turn, tilt[1]), 0.008, 1)
        if band:
            up = Euler((tilt[0], turn, tilt[1])).to_matrix() @ Vector((0, size[1] * 0.49, 0))
            self.box(f'paint.{band}', Vector(pos) + up, (0.22, 0.012, 0.2), (tilt[0], turn, tilt[1]), 0.004, 1)

    def gear(self, mat, pos, r, teeth, thick=0.12, spokes=5):
        """Faces +z"""
        x, y, z = pos
        bm = bmesh.new()
        outline = []
        step = 2 * math.pi / teeth
        for i in range(teeth):
            for da, rr in ((-0.27, r), (-0.15, r + 0.085), (0.15, r + 0.085), (0.27, r)):
                a = (i + da) * step
                outline.append((math.cos(a) * rr, math.sin(a) * rr))
        n = len(outline)
        inner = [(math.cos(math.atan2(b, a)) * r * 0.8, math.sin(math.atan2(b, a)) * r * 0.8) for a, b in outline]
        layers = [[bm.verts.new((a, b, d)) for a, b in ring] for ring, d in
                  ((outline, thick / 2), (inner, thick / 2), (inner, -thick / 2), (outline, -thick / 2))]
        for a, b in zip(layers, layers[1:] + layers[:1]):
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        self.place(bm, mat, pos, (0, 0, 0), smooth=30)
        for i in range(spokes):
            a = 2 * math.pi * i / spokes
            self.box(mat, (x + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5, z), (r * 0.7, r * 0.17, thick * 0.6), (0, 0, a), 0.015)
        self.rod(mat, pos, r * 0.27, thick * 1.25, (math.pi / 2, 0, 0), 24)
        self.rod('steel.steel', (x, y, z + thick * 0.4), r * 0.12, thick * 1.5, (math.pi / 2, 0, 0), 18)

    def place(self, bm, mat, pos, rot, smooth=40):
        e = rot if isinstance(rot, Euler) else Euler(rot)
        m = FLIP @ Matrix.Translation(Vector(pos)) @ e.to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
        return self.take(bm, mat, smooth)

    def join(self):
        bpy.ops.object.select_all(action='DESELECT')
        for o in self.pieces:
            o.select_set(True)
        bpy.context.view_layer.objects.active = self.pieces[0]
        bpy.ops.object.join()
        o = bpy.context.view_layer.objects.active
        o.name = self.name
        p = at(*self.pivot)
        o.data.transform(Matrix.Translation(-p))
        o.location = p
        self.object = o
        return o


def tube_between(part, mat, a, b, r, sides=10):
    a, b = Vector(a), Vector(b)
    q = Vector((0, 1, 0)).rotation_difference((b - a).normalized()).to_euler()
    part.rod(mat, (a + b) / 2, r, (b - a).length, q, sides, edge=0.002)


def bar_between(part, mat, a, b, w, d):
    a, b = Vector(a), Vector(b)
    q = Vector((0, 1, 0)).rotation_difference((b - a).normalized()).to_euler()
    part.box(mat, (a + b) / 2, (w, (b - a).length, d), q, 0.006, 1)


def shuffle(seed):
    return random.Random(seed)
