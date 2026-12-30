"""Small helpers for building in Blender with the game's own coordinates: x right, y up, z towards you."""
import json
import math
import os
import random

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector, noise

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
TILES = os.path.join(ROOT, 'public', 'room')
TINTS = json.load(open(os.path.join(ROOT, 'src', 'tints.json')))
SHEETS = {'art': ('traces.webp', 'traces.json'), 'gallery': ('gallery.webp', 'gallery.json')}
# How many metres one tile covers
SIZE = {'brick': (1.76, 1.5), 'paintwall': (1.76, 1.5), 'concrete': (4.5, 4.5), 'paint': (1.7, 1.7), 'iron': (1.3, 1.3),
        'steel': (0.9, 0.9), 'wood': (1.1, 1.1), 'sack': (0.8, 0.8), 'canvas': (0.6, 0.6), 'plaster': (7, 7), 'ground': (1.7, 1.7), 'earth': (1.6, 1.6),
        'soil': (1.1, 1.1), 'bark': (1, 1), 'hedge': (1.1, 1.1), 'roof': (3.4, 3.4), 'redbrick': (1.76, 1.5), 'stone': (2.6, 2.6)}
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
    if tile == 'wet':  # paint that has not dried
        b.inputs['Base Color'].default_value = srgb(TINTS[tint])
        b.inputs['Roughness'].default_value = 0.2
        return m
    if tile in SHEETS:  # everything in the pictures made in tools/traces
        n = nodes.new('ShaderNodeTexImage')
        n.image = bpy.data.images.load(os.path.join(TILES, SHEETS[tile][0]), check_existing=True)
        links.new(n.outputs[0], b.inputs['Base Color'])
        links.new(n.outputs[1], b.inputs['Alpha'])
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

    def picture(self, name, pos, wide, high, facing=(0, 1, 0), turn=0.0, curl=0.0, sheet='art'):
        """A painted piece from the atlas, lying flat or hung on a wall. facing: where it looks; turn: around that.
        curl: how far the corners of a sheet of paper come up"""
        u0, v0, u1, v1 = json.load(open(os.path.join(ROOT, 'src', SHEETS[sheet][1])))[name][:4]
        n = Vector(facing).normalized()
        up = Vector((0, 0, -1)) if abs(n.y) > 0.9 else Vector((0, 1, 0))
        right = up.cross(n).normalized()
        up = n.cross(right)
        right, up = right * math.cos(turn) + up * math.sin(turn), up * math.cos(turn) - right * math.sin(turn)
        k = 4 if curl else 1
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new('UVMap')
        grid = {}
        for i in range(k + 1):
            for j in range(k + 1):
                a, b = i / k, j / k
                lift = curl * (abs(2 * a - 1) * abs(2 * b - 1)) ** 2 * (1 if i > j else 0.35)
                grid[i, j] = bm.verts.new(Vector(pos) + right * ((a - 0.5) * wide) + up * ((b - 0.5) * high) + n * lift)
        for i in range(k):
            for j in range(k):
                f = bm.faces.new([grid[c] for c in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))])
                for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                    l[uv].uv = (u0 + (u1 - u0) * a / k, 1 - (v1 + (v0 - v1) * b / k))
        bmesh.ops.transform(bm, matrix=FLIP, verts=bm.verts)
        me = bpy.data.meshes.new(self.name)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.materials.append(material(sheet))
        o = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(o)
        self.pieces.append(o)

    def tube(self, tint, pos, r, long, turn=0.0, sides=18, squeezed=0.0):
        """A tube of oil paint lying down: the cap towards +x, the tail folded flat. pos: the middle of its axis"""
        shape = ((0, 1.36, 0.05), (0.07, 1.36, 0.06), (0.072, 1.34, 0.13), (0.22, 1.24, 0.42), (0.42, 1.1, 0.76), (0.62, 1.01, 0.96), (0.8, 1, 1), (0.83, 0.96, 0.96), (0.88, 0.45, 0.45))
        for mat, part in (('steel.steel', shape[:3]), (f'wet.{tint}', shape[2:7]), ('steel.steel', shape[6:])):
            bm = bmesh.new()
            rows = []
            for t, wide, high in part:
                flat = high * (1 - squeezed * (1 if t < 0.7 else 0.2))
                rows.append([bm.verts.new((long * (t - 0.5), r * flat * math.sin(a) - r * (high - flat), r * wide * math.cos(a))) for a in (2 * math.pi * i / sides for i in range(sides))])
            for a, b in zip(rows, rows[1:]):
                for i in range(sides):
                    bm.faces.new((a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i]))
            if part[0][0] == 0:
                bm.faces.new(rows[0])
            self.place(bm, mat, pos, (0, turn, 0), smooth=50)
        q = Euler((0, turn, 0)).to_matrix()
        self.rod('powder.white', Vector(pos) + q @ Vector((long * 0.44, 0, 0)), r * 0.6, long * 0.12, (q @ Euler((0, 0, math.pi / 2)).to_matrix()).to_euler(), 10)

    def brush(self, tint, a, b, r):
        """A paintbrush from the end of its handle, a, to its tip, b"""
        a, b = Vector(a), Vector(b)
        q = Vector((0, 1, 0)).rotation_difference((b - a).normalized()).to_euler()
        n = (b - a).length
        self.lathe('wood', a, [(0, 0), (r * 0.4, n * 0.01), (r * 0.55, n * 0.2), (r, n * 0.55), (r * 0.72, n * 0.7)], q, 12)
        self.lathe('steel.brass', a, [(r * 0.74, n * 0.69), (r * 0.84, n * 0.7), (r * 1.0, n * 0.82), (r * 0.9, n * 0.825)], q, 12)
        self.lathe('sack.kraft', a, [(r * 0.95, n * 0.82), (r * 1.2, n * 0.87)], q, 12)
        self.lathe(f'wet.{tint}', a, [(r * 1.2, n * 0.87), (r * 1.05, n * 0.93), (0, n)], q, 12)

    def pencil(self, tint, a, b, r):
        a, b = Vector(a), Vector(b)
        q = Vector((0, 1, 0)).rotation_difference((b - a).normalized()).to_euler()
        n = (b - a).length
        self.lathe('powder.red', a, [(0, 0), (r * 0.9, 0), (r * 0.95, r * 1.6)], q, 6)
        self.lathe('steel.brass', a, [(r, r * 1.6), (r, r * 3.4)], q, 12)
        self.lathe(f'paint.{tint}', a, [(r, r * 3.4), (r, n - r * 5)], q, 6)
        self.lathe('wood', a, [(r, n - r * 5), (r * 0.25, n - r * 1.2)], q, 12)
        self.lathe('powder.dark', a, [(r * 0.25, n - r * 1.2), (0, n)], q, 12)

    def crumple(self, pos, r, seed=0):
        """A sheet of paper that was not good enough"""
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
        off = Vector((seed * 3.7, seed * 1.3, seed * 5.1))
        for v in bm.verts:
            v.co *= r * (1 + 0.34 * noise.noise(v.co * 2.3 + off) + 0.22 * noise.noise(v.co * 5.1 + off))
        self.place(bm, 'powder.white', pos, (0, 0, 0), smooth=12)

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


# ---------------------------------------------------------------- light that is worked out once and kept
RANGE = 3.0  # light up to this strength is kept; stored as a square root
BAKE = dict(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})


def choose(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def add_points(o, longest):
    """Light is stored on the corners, so a long face needs more of them"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for _ in range(6):
        long = [e for e in bm.edges if e.calc_length() > longest]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
    bm.to_mesh(o.data)
    bm.free()


def leaf_on(bm, rnd, p, n, size):
    """One pointed leaf, folded along its middle, lying more or less along a surface that faces n"""
    n = (Vector(n) + Vector((rnd.gauss(0, 0.45), rnd.gauss(0, 0.45), rnd.gauss(0, 0.45)))).normalized()
    u = n.orthogonal().normalized()
    a = rnd.uniform(0, 2 * math.pi)
    u = (u * math.cos(a) + n.cross(u) * math.sin(a)).normalized()
    v, p, s = n.cross(u), Vector(p), size * rnd.uniform(0.65, 1.3)
    q = [bm.verts.new(p + u * (s * x) + v * (s * y) + n * (s * z)) for x, y, z in
         ((-1, 0, 0), (-0.35, -0.5, 0.22), (0.35, -0.36, 0.16), (1, 0, -0.12), (0.35, 0.36, 0.16), (-0.35, 0.5, 0.22))]
    bm.faces.new((q[0], q[1], q[2], q[3]))
    bm.faces.new((q[0], q[3], q[4], q[5]))


def crown_shade(part, rnd, x, z, tall, r):
    """Loose leaves where the game will put the crown of a tree, so that light falls through it in spots"""
    bm = bmesh.new()
    for _ in range(int(150 * r * r)):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() * r * rnd.uniform(0.35, 1) ** 0.6
        leaf_on(bm, rnd, (x + d.x, tall - r * 0.8 + d.y * 0.8, z + d.z), (0, 1, 0), 0.2)
    part.place(bm, 'grass.leaf', (0, 0, 0), (0, 0, 0), 180)
    part.rod('wood', (x, (tall - r) / 2, z), 0.03 * tall + 0.03, tall - r, sides=8)


def vary(o):
    """No two leaves have the same green: some are darker, some have more sun in them"""
    green = {i for i, m in enumerate(o.data.materials) if m.name.startswith('grass')}
    mine = {v for f in o.data.polygons if f.material_index in green for v in f.vertices}
    layer = o.data.color_attributes.active_color
    for i in mine:
        p = o.data.vertices[i].co
        k = 1 + 0.42 * noise.noise(p * 5.3) + 0.24 * noise.noise(p * 0.9)
        warm = 1 + 0.3 * noise.noise(p * 2.1 + Vector((9, 0, 0)))
        c = layer.data[i].color
        layer.data[i].color = (min(1, c[0] * math.sqrt(k * warm)), min(1, c[1] * math.sqrt(k)), min(1, c[2] * math.sqrt(k * 0.9)), 1)


def fade(o):
    """The edge of a trodden way is let go into the grass: the game reads it from the alpha of the corners"""
    earth = {i for i, m in enumerate(o.data.materials) if m.name.startswith('earth')}
    sides = {}
    for f in o.data.polygons:
        if f.material_index in earth:
            for k in f.edge_keys:
                sides[k] = sides.get(k, 0) + 1
    layer = o.data.color_attributes.active_color
    for k, n in sides.items():
        if n == 1:
            for v in k:
                c = layer.data[v].color
                layer.data[v].color = (c[0], c[1], c[2], 0)


def path(part, mat, points, half, rnd, y=0.014):
    """A trodden way with a ragged edge"""
    pts = [Vector((a, 0, b)) for a, b in points]
    line = [a.lerp(b, k / n) for a, b in zip(pts, pts[1:]) for n in [max(1, int((b - a).length / 0.45))] for k in range(n)] + [pts[-1]]
    for _ in range(5):  # round corners
        line = [line[0]] + [(a + b * 2 + c) / 4 for a, b, c in zip(line, line[1:], line[2:])] + [line[-1]]
    bm = bmesh.new()
    rows = []
    for i, p in enumerate(line):
        t = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized()
        side = Vector((-t.z, 0, t.x))
        l, r = (half * (1 + 0.5 * noise.noise(p * 1.1 + Vector((s, 0, 0))) + rnd.uniform(-0.12, 0.12)) for s in (0, 7))
        rows.append([bm.verts.new(p + side * k + Vector((0, y, 0))) for k in (-l, 0, r)])
    for a, b in zip(rows, rows[1:]):
        for k in (0, 1):
            f = bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
            f.normal_update()
            if f.normal.y < 0:
                f.normal_flip()
    me = part.place(bm, mat, (0, 0, 0), (0, 0, 0), 80)
    if me.data.polygons[0].normal.z < 0:
        me.data.flip_normals()


def bake_points(o):
    layer = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    o.data.color_attributes.active_color = layer
    choose(o)
    bpy.ops.object.bake(target='VERTEX_COLORS', **BAKE)
    c = np.empty(len(o.data.vertices) * 4, np.float32)
    layer.data.foreach_get('color', c)
    c = c.reshape(-1, 4)
    print('LIGHT', o.name, np.percentile(c[:, :3], (5, 50, 95, 99)).round(3))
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
