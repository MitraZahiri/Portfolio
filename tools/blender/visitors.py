"""Dresses the two visitors for work in a powder paint factory, and teaches them to walk.

blender -b --factory-startup -t 6 -P tools/blender/visitors.py -- woman|man [preview] [export]
The body underneath is MakeHuman's (CC0), read from the DA Rig add-on. The clothes are made here.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector, kdtree, noise

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import ROOT, lay_tiles, material  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
WHO = args[0]
MAN = WHO == 'man'
PI = math.pi
SOURCE = os.path.join(bpy.utils.resource_path('USER'), 'extensions', 'user_default', 'da_rig', 'da_rig_asset.blend')

bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(SOURCE) as (_, wanted):
    wanted.objects = ['Body', 'DA_Rig']
source, rig = bpy.data.objects['Body'], bpy.data.objects['DA_Rig']
scene = bpy.context.scene


def smooth(a, b, v):
    t = max(0, min(1, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def shape(p):
    """The same body, broader and taller for him"""
    if not MAN:
        return Vector(p)
    x, y, z = p
    top = smooth(1.02, 1.3, z)
    hip = smooth(0.62, 0.86, z) * (1 - smooth(0.95, 1.08, z))
    arm = max(0, abs(x) - 0.17)
    core = min(abs(x), 0.17)
    x = math.copysign(core * (1 + 0.17 * top - 0.09 * hip) + arm * 1.03, x)
    bust = smooth(1.08, 1.17, z) * (1 - smooth(1.25, 1.32, z)) * smooth(0.06, 0.13, -y) * (1 - smooth(0.16, 0.2, abs(x)))
    y = y * (1 + 0.1 * top) + bust * 0.035
    return Vector((x, y, z)) * 1.07


groups = {g.index: g.name for g in source.vertex_groups}
base = [shape(v.co) for v in source.data.vertices]
member = {'body': set(), 'helper-tights': set(), 'helper-skirt': set(), 'ears': set()}
weights = []
for v in source.data.vertices:
    w = {}
    for g in v.groups:
        n = groups[g.group]
        if n in member and g.weight > 0.5:
            member[n].add(v.index)
        if n.startswith('DEF-') and g.weight > 0.001:
            w[n] = g.weight
    weights.append(w)

# ------------------------------------------------------------------ hands at rest: fingers a little curled
for side in 'LR':
    sx = 1 if side == 'L' else -1
    for finger in ('f_index', 'f_middle', 'f_ring', 'f_pinky', 'thumb'):
        chain = sorted((b for b in rig.data.bones if b.name.startswith(f'DEF-{finger}.') and b.name.split('.')[-1] == side or b.name.startswith(f'DEF-{finger}.0') and f'.{side}' in b.name), key=lambda b: b.name)
        if not chain:
            continue
        heads = [shape(b.head_local) for b in chain]
        tip = shape(chain[-1].tail_local)
        line = (tip - heads[0]).normalized()
        axis = line.cross(Vector((-0.7 * sx, 0, -0.7))).normalized()  # towards the palm
        total, per = (0.45 if finger == 'thumb' else 1.35), {}
        m = Matrix()
        for b, h in zip(chain, heads):
            m = m @ Matrix.Translation(h) @ Matrix.Rotation(total / len(chain), 4, axis) @ Matrix.Translation(-h)
            per[b.name] = m.copy()
        for i, w in enumerate(weights):
            moved = {n: x for n, x in w.items() if n in per}
            if moved:
                p = base[i].copy()
                base[i] = p + sum(((per[n] @ p - p) * x for n, x in moved.items()), Vector())

# ------------------------------------------------------------------ a small skeleton
BONES = {  # name: (parent, head, tail) taken from the big rig
    'hips': (None, 'DEF-spine', 'head', 'DEF-spine', 'tail'),
    'spine': ('hips', 'DEF-spine', 'tail', 'DEF-spine.002', 'tail'),
    'chest': ('spine', 'DEF-spine.002', 'tail', 'DEF-spine.004', 'tail'),
    'neck': ('chest', 'DEF-spine.004', 'tail', 'DEF-spine.005', 'tail'),
    'head': ('neck', 'DEF-spine.005', 'tail', 'DEF-spine.006', 'tail'),
}
for s in 'LR':
    BONES |= {
        f'shoulder.{s}': ('chest', f'DEF-shoulder.{s}', 'head', f'DEF-shoulder.{s}', 'tail'),
        f'arm.{s}': (f'shoulder.{s}', f'DEF-upper_arm.{s}', 'head', f'DEF-upper_arm.{s}.001', 'tail'),
        f'forearm.{s}': (f'arm.{s}', f'DEF-forearm.{s}', 'head', f'DEF-forearm.{s}.001', 'tail'),
        f'hand.{s}': (f'forearm.{s}', f'DEF-hand.{s}', 'head', f'DEF-hand.{s}', 'tail'),
        f'thigh.{s}': ('hips', f'DEF-thigh.{s}', 'head', f'DEF-thigh.{s}.001', 'tail'),
        f'shin.{s}': (f'thigh.{s}', f'DEF-shin.{s}', 'head', f'DEF-shin.{s}.001', 'tail'),
        f'foot.{s}': (f'shin.{s}', f'DEF-foot.{s}', 'head', f'DEF-foot.{s}', 'tail'),
    }
pt = lambda bone, end: shape(getattr(rig.data.bones[bone], f'{end}_local'))
JOINT = {n: (pt(b[1], b[2]), pt(b[3], b[4])) for n, b in BONES.items()}
neck, crown = JOINT['neck'][0], JOINT['head'][1]
S = 1.07 if MAN else 1.0
TAIL = [neck + Vector((0.085, 0.10, 0.01)) * S, neck + Vector((0.10, 0.125, -0.2)) * S, neck + Vector((0.10, 0.13, -0.4)) * S]
JOINT['tail1'], JOINT['tail2'] = (TAIL[0], TAIL[1]), (TAIL[1], TAIL[2])
BONES['tail1'], BONES['tail2'] = ('chest',), ('tail1',)


def small(name):
    """Which of our few bones a bone of the big rig belongs to"""
    n = name[4:]
    side = n[-1] if n[-2:] in ('.L', '.R') else ('L' if '.L' in n else 'R' if '.R' in n else '')
    for k, v in (('upper_arm', 'arm'), ('forearm', 'forearm'), ('shoulder', 'shoulder'), ('thigh', 'thigh'), ('shin', 'shin'), ('foot', 'foot'), ('toe', 'foot'),
                 ('hand', 'hand'), ('f_', 'hand'), ('thumb', 'hand'), ('palm', 'hand')):
        if n.startswith(k):
            return f'{v}.{side}'
    if n.startswith('spine'):
        return {'spine': 'hips', 'spine.001': 'spine', 'spine.002': 'spine', 'spine.003': 'chest', 'spine.004': 'chest', 'spine.005': 'neck', 'spine.006': 'head'}[n]
    if n.startswith('pelvis'):
        return 'hips'
    if n.startswith('breast'):
        return 'chest'
    # a helper bone: it belongs to whichever of ours it lies closest to
    b = rig.data.bones[name]
    p = shape((b.head_local + b.tail_local) / 2)
    if p.z > JOINT['head'][0].z and abs(p.x) < 0.12 * S:
        return 'head'

    def away(k):
        h, t = JOINT[k]
        u = max(0, min(1, (p - h).dot(t - h) / (t - h).length_squared))
        return (p - h.lerp(t, u)).length
    return min((k for k in JOINT if not k.startswith('tail')), key=away)


home = {n: small(n) for n in {n for w in weights for n in w}}
for i, w in enumerate(weights):
    out = {}
    for n, v in w.items():
        k = home[n]
        out[k] = out.get(k, 0) + v
    weights[i] = out
near = kdtree.KDTree(len(member['body']))
for i in member['body']:
    if weights[i]:
        near.insert(base[i], i)
near.balance()

arm_data = bpy.data.armatures.new('bones')
skeleton = bpy.data.objects.new('visitor', arm_data)
scene.collection.objects.link(skeleton)
bpy.context.view_layer.objects.active = skeleton
bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t) in JOINT.items():
    b = arm_data.edit_bones.new(n)
    b.head, b.tail = h, t
for n, spec in BONES.items():
    if spec[0]:
        arm_data.edit_bones[n].parent = arm_data.edit_bones[spec[0]]
bpy.ops.object.mode_set(mode='OBJECT')

pieces = []


def finish(bm, name, mat, rule=None, sharp=60, tris=None):
    """rule(point) -> {bone: weight}; without one the piece follows the nearest skin"""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    if tris and sum(len(p.vertices) - 2 for p in me.polygons) > tris:
        d = o.modifiers.new('less', 'DECIMATE')
        d.ratio = tris / sum(len(p.vertices) - 2 for p in me.polygons)
        me2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        o.modifiers.clear()
        o.data = me = me2
    b2 = bmesh.new()
    b2.from_mesh(me)
    lay_tiles(b2, mat.partition('.')[0])
    b2.to_mesh(me)
    b2.free()
    me.materials.clear()
    me.materials.append(material(mat))
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(sharp))
    vg = {n: o.vertex_groups.new(name=n) for n in BONES}
    for v in me.vertices:
        if rule:
            w = rule(v.co)
        else:
            w = {}
            for co, i, d in near.find_n(v.co, 6):
                k = 1 / (d + 0.01) ** 2
                for b, x in weights[i].items():
                    w[b] = w.get(b, 0) + x * k
        top = sorted(w.items(), key=lambda x: -x[1])[:4]
        total = sum(x for _, x in top)
        for b, x in top:
            vg[b].add([v.index], x / total, 'REPLACE')
    pieces.append(o)
    return o


def even(o, times):
    """Spreads the bone weights over neighbours, so joints bend softly"""
    me = o.data
    names = [g.name for g in o.vertex_groups]
    w = [{g.group: g.weight for g in v.groups} for v in me.vertices]
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        nb[a].append(b)
        nb[b].append(a)
    for _ in range(times):
        new = []
        for i, mine in enumerate(w):
            out = {g: x * 0.5 for g, x in mine.items()}
            for j in nb[i]:
                for g, x in w[j].items():
                    out[g] = out.get(g, 0) + x * 0.5 / len(nb[i])
            new.append(out)
        w = new
    for g in o.vertex_groups:
        g.remove(range(len(me.vertices)))
    for i, mine in enumerate(w):
        top = sorted(mine.items(), key=lambda x: -x[1])[:4]
        total = sum(x for _, x in top)
        for g, x in top:
            o.vertex_groups[names[g]].add([i], x / total, 'REPLACE')


def cut(which, keep, puff):
    """Takes part of the body or its tights as a new mesh, pushed out by puff(point)"""
    bm = bmesh.new()
    seen = {}
    ids = member[which]
    for p in source.data.polygons:
        if all(i in ids for i in p.vertices) and keep(sum((base[i] for i in p.vertices), Vector()) / len(p.vertices)):
            for i in p.vertices:
                if i not in seen:
                    seen[i] = bm.verts.new(base[i])
            bm.faces.new([seen[i] for i in p.vertices])
    bm.normal_update()  # the body's own faces already look outwards
    for v, n in [(v, v.normal.copy()) for v in bm.verts]:
        v.co += n * puff(v.co)
    return bm


def rim(bm, drop):
    """Turns the open edges inwards, so cloth looks thick"""
    edges = [e for e in bm.edges if e.is_boundary]
    r = bmesh.ops.extrude_edge_only(bm, edges=edges)
    for v in [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]:
        v.co += drop(v.co)


def shell(rows, close=True, cap=False):
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in row] for row in rows]
    n = len(rows[0])
    for a, b in zip(vs, vs[1:]):
        for k in range(n if close else n - 1):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    if cap:
        bm.faces.new(vs[0])
        bm.faces.new(vs[-1])
    return bm


def tube(points, r, sides=12, flat=1.0, up=Vector((0, 0, 1)), wrinkle=0.0, closed=False):
    rows = []
    n = len(points)
    for i, p in enumerate(points):
        a = points[(i - 1) % n] if closed or i else points[0]
        b = points[(i + 1) % n] if closed or i < n - 1 else points[-1]
        t = (b - a).normalized()
        side = t.cross(up).normalized()
        u = side.cross(t)
        row = []
        for k in range(sides):
            q = 2 * PI * k / sides
            d = 1 + wrinkle * noise.noise(Vector((p.x * 22, p.y * 22, p.z * 22 + math.cos(q) * 2.2)))
            row.append(p + (side * math.cos(q) * flat + u * math.sin(q)) * r * d)
        rows.append(row)
    return shell(rows + ([rows[0]] if closed else []), cap=not closed)


def lathe(centre, axis, profile, sides=24):
    q = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized())
    rows = [[Vector(centre) + q @ Vector((r * math.cos(2 * PI * k / sides), r * math.sin(2 * PI * k / sides), h)) for k in range(sides)] for r, h in profile]
    return shell(rows, cap=True)


# ------------------------------------------------------------------ cloth
wrist = JOINT['hand.L'][0]
elbow = JOINT['forearm.L'][0]
fdir = (wrist - elbow).normalized()


def along_arm(p):
    """How far past the wrist a point is"""
    return (Vector((abs(p.x), p.y, p.z)) - wrist).dot(fdir)


waist, hem = 0.985 * S, (0.50 if not MAN else 0.56) * S
is_arm = lambda p: abs(p.x) > 0.19 * S and p.z > 0.9 * S

obstacle = bpy.data.objects.new('body', source.data.copy())
for i, v in enumerate(obstacle.data.vertices):
    v.co = base[i]
obstacle.data.shape_keys and obstacle.shape_key_clear()
scene.collection.objects.link(obstacle)
b0 = bmesh.new()
b0.from_mesh(obstacle.data)
b0.verts.ensure_lookup_table()
bmesh.ops.delete(b0, geom=[v for v in b0.verts if v.index not in member['body']], context='VERTS')
b0.to_mesh(obstacle.data)
b0.free()
obstacle.modifiers.new('hit', 'COLLISION')
obstacle.collision.thickness_outer = 0.012
obstacle.collision.cloth_friction = 18


def drape(bm, pinned, grow, frames, name):
    """Lets the cloth fall on the body. It is cut a little too large, which makes the folds."""
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    g = o.vertex_groups.new(name='pin')
    for v in me.vertices:
        w = pinned(v.co)
        if w > 0:
            g.add([v.index], w, 'REPLACE')
    c = o.modifiers.new('cloth', 'CLOTH')
    s = c.settings
    s.quality, s.mass, s.air_damping = 7, 0.45, 2
    s.tension_stiffness = s.compression_stiffness = 22
    s.shear_stiffness, s.bending_stiffness = 9, 0.9
    s.vertex_group_mass = 'pin'
    s.shrink_min = -grow
    c.collision_settings.distance_min = 0.006
    c.collision_settings.use_self_collision = False
    scene.frame_start, scene.frame_end = 1, frames
    c.point_cache.frame_start, c.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    out = bmesh.new()
    out.from_mesh(bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    bpy.data.objects.remove(o)
    # the pins of the cloth must not be read as bone weights later
    for layer in list(out.verts.layers.deform.values()):
        out.verts.layers.deform.remove(layer)
    return out


def refine(bm, cuts):
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    for _ in range(cuts):
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True, smooth=0.6)


# the coat: top from the tights, skirt drawn from the waist down
top = cut('helper-tights', lambda p: p.z > waist and along_arm(p) < 0.012 and p.z < neck.z + 0.03 * S, lambda p: 0.034 if not is_arm(p) else 0.026)
top.edges.ensure_lookup_table()
loop = [e for e in top.edges if e.is_boundary and all(v.co.z < waist + 0.05 and abs(v.co.x) < 0.3 for v in e.verts)]
# walk round the open waist in order, so the skirt falls in clean lines
links = {}
for e in loop:
    for v in e.verts:
        links.setdefault(v, []).append(e.other_vert(v))
ring = [max(links, key=lambda v: v.co.x)]
while True:
    nxt = [v for v in links[ring[-1]] if v not in ring[-2:] and (v is not ring[0] or len(ring) > 3)]
    if not nxt or nxt[0] is ring[0]:
        break
    ring.append(nxt[0])
print('WAIST', len(loop), len(ring))
way = 1 if sum(a.co.x * b.co.y - b.co.x * a.co.y for a, b in zip(ring, ring[1:])) > 0 else -1
rows, last = 9, ring
for r in range(rows):
    t = (r + 1) / rows
    k = smooth(0, 0.3, t)
    new = []
    for i, v in enumerate(ring):
        a = way * 2 * PI * i / len(ring)
        fold = 1 + 0.035 * t * math.sin(a * 7 + 1)
        wide, deep = (0.205 + 0.07 * t) * S * (0.98 if MAN else 1.03) * fold, (0.16 + 0.07 * t) * S * fold
        new.append(top.verts.new((v.co.x + (math.cos(a) * wide - v.co.x) * k, v.co.y + (0.01 + math.sin(a) * deep - v.co.y) * k, v.co.z + (hem - v.co.z) * t)))
    for i in range(len(ring)):
        j = (i + 1) % len(ring)
        top.faces.new((last[i], last[j], new[j], new[i]))
    last = new
bmesh.ops.recalc_face_normals(top, faces=top.faces)
refine(top, 1)
coat = drape(top, lambda p: 1.0 if p.z > neck.z - 0.05 * S and abs(p.x) < 0.12 * S else (0.55 if along_arm(p) > -0.02 else 0), 0.035, 34, 'coat')
# a seam and buttons down the front, a thick hem
rim(coat, lambda p: Vector((0, 0, 0.012)) if p.z < hem + 0.12 else (JOINT['forearm.L'][0] - wrist).normalized() * 0 + Vector((-math.copysign(0.012, p.x), 0, 0)) if is_arm(p) else Vector((0, 0, -0.01)))


def coat_rule(p):
    skirt_part = p.z < waist and abs(p.x) < 0.35 * S  # lower than the belt, and not a sleeve
    w = {}
    for co, i, d in near.find_n(p, 8):
        k = 1 / (d + 0.02) ** 2
        for b, x in weights[i].items():
            limb = b.startswith(('hand', 'forearm', 'arm'))
            if (skirt_part and limb) or (abs(p.x) > 0.3 * S and not skirt_part and not limb):
                continue
            w[b] = w.get(b, 0) + x * k
    total = sum(w.values()) or 1
    w = {b: x / total for b, x in w.items()}
    if skirt_part:
        # the skirt of the coat hangs from the hips and is only nudged by the legs
        t = smooth(waist, hem, p.z) if False else max(0, min(1, (waist - p.z) / (waist - hem)))
        side = smooth(-0.13 * S, 0.13 * S, p.x)
        leg = 0.8 * smooth(0.12, 1, t)
        skirt = {'hips': 1 - leg, 'thigh.L': leg * side, 'thigh.R': leg * (1 - side)}
        k = smooth(0, 0.18, t)
        out = {b: x * (1 - k) for b, x in w.items()}
        for b, x in skirt.items():
            out[b] = out.get(b, 0) + x * k
        return out
    return w


coat_o = finish(coat, 'coat', 'canvas.yellow', coat_rule, tris=11000)
even(coat_o, 5)

legs = cut('helper-tights', lambda p: 0.2 * S < p.z < hem + 0.07 * S and not is_arm(p), lambda p: 0.016 + 0.018 * smooth(0.75 * S, 0.3 * S, p.z) if False else 0.022)
refine(legs, 1)
for v in legs.verts:  # loose folds that gather above the boots
    f = 1 - smooth(0.26 * S, 0.66 * S, v.co.z)
    n = noise.noise(Vector((v.co.x * 5, v.co.y * 5, v.co.z * 26))) + 0.5 * noise.noise(Vector((v.co.x * 14, v.co.y * 14, v.co.z * 40)))
    c = JOINT['shin.L'][0]
    axis = Vector((math.copysign(c.x + 0.012, v.co.x), c.y, v.co.z))
    v.co += (v.co - axis).normalized() * (0.014 * f + n * (0.006 + 0.016 * f)) if v.co.z < 0.8 * S else Vector()
finish(legs, 'trousers', 'canvas.blue', tris=5000)

boots = cut('helper-tights', lambda p: p.z < 0.255 * S, lambda p: 0.018 + 0.006 * smooth(0.12 * S, 0.3 * S, p.z))
refine(boots, 1)
for v in boots.verts:
    n = noise.noise(v.co * 24) * 0.005 * smooth(0.05, 0.16, v.co.z)
    v.co += Vector((n, n, 0))
    v.co.z = max(v.co.z, -0.02)
rim(boots, lambda p: Vector((0, 0, -0.02)))
boots_o = finish(boots, 'boots', 'sack.boot', tris=3600)
for s in (-1, 1):  # soles cut to the shape of the boot
    from mathutils.geometry import convex_hull_2d
    pts = [Vector((v.co.x, v.co.y)) for v in boots_o.data.vertices if v.co.x * s > 0 and v.co.z < 0.05]
    outline = [pts[i] for i in convex_hull_2d(pts)]
    mid = sum(outline, Vector((0, 0))) / len(outline)
    rows = [[Vector((*(mid + (p - mid) * k), z)) for p in outline] for z, k in ((-0.032, 0.99), (-0.028, 1.02), (-0.006, 1.02), (0.0, 0.98))]
    finish(shell(rows, cap=True), 'sole', 'canvas.dark', lambda p, s=s: {f'foot.{"L" if s > 0 else "R"}': 1})

gloves = cut('body', lambda p: along_arm(p) > -0.035 and is_arm(p), lambda p: 0.0055)
refine(gloves, 0)
finish(gloves, 'gloves', 'sack.glove', tris=4200)
for s in (-1, 1):
    m = lambda p: Vector((s * p.x, p.y, p.z))
    c = elbow.lerp(wrist, 0.86)
    u = fdir.orthogonal().normalized()
    v2 = fdir.cross(u)
    rows = [[m(c + fdir * h + (u * math.cos(q) + v2 * math.sin(q)) * r) for q in (2 * PI * k / 22 for k in range(22))] for h, r in ((0.0, 0.036), (-0.03, 0.053), (-0.034, 0.056), (0.0, 0.044), (0.045, 0.032))]
    rows = [[Vector(p) for p in r] for r in rows]
    finish(shell(rows), 'gauntlet', 'sack.glove', lambda p, s=s: {f'forearm.{"L" if s > 0 else "R"}': 1})

# ------------------------------------------------------------------ the head
eyes = JOINT['head'][0] + Vector((0, -0.092, 0.083)) * S if False else None
bodyhead = [base[i] for i in member['body'] if base[i].z > neck.z + 0.09 * S and abs(base[i].x) < 0.09 * S]
front = min(p.y for p in bodyhead)
back = max(p.y for p in bodyhead)
high = max(p.z for p in bodyhead)
wide = max(p.x for p in bodyhead if p.z > high - 0.12)
C = Vector((0, (front + back) / 2 + 0.012, high - 0.098 * S))  # middle of the skull
head_rule = lambda p: {'head': 1}
skull = cut('body', lambda p: p.z > neck.z - 0.0 and abs(p.x) < 0.12 * S, lambda p: 0)
finish(skull, 'face', 'canvas.skin', tris=5000)
eye_z = high - 0.112 * S
nose_z = high - 0.158 * S


def face_y(x, z, r=0.02):
    """The front of the face at this spot"""
    near_pts = [p.y for p in bodyhead if abs(p.x - x) < r and abs(p.z - z) < r and p.y < C.y]
    return min(near_pts) if near_pts else front


# goggles
for s in (-1, 1):
    c = Vector((s * 0.034 * S, face_y(s * 0.034, eye_z) - 0.004, eye_z))
    ax = Vector((s * 0.24, -1, 0.02))
    finish(lathe(c, ax, [(0.033, -0.022), (0.034, 0.012), (0.036, 0.016), (0.036, 0.026), (0.032, 0.029), (0.0285, 0.026)], 30), 'rim', 'steel.brass', head_rule)
    finish(lathe(c, ax, [(0.029, 0.018), (0.028, 0.0225), (0.02, 0.0265), (0.008, 0.028)], 30), 'lens', 'lens', head_rule)
bridge = [Vector((x * 0.013, face_y(0, eye_z) - 0.022 - 0.003 * (1 - x * x), eye_z + 0.004)) for x in (-1, -0.5, 0, 0.5, 1)]
finish(tube(bridge, 0.004, 8), 'bridge', 'steel.brass', head_rule)
strap = []
for k in range(40):
    q = 2 * PI * k / 40
    x, y = math.sin(q) * (wide + 0.004), C.y - math.cos(q) * (C.y - front + 0.006)
    if y > front + 0.035:
        strap.append(Vector((x, C.y + (y - C.y) * 1.04 + 0.002, eye_z + 0.012 * (y - front) / (back - front))))
finish(tube(strap, 0.011, 8, flat=0.25), 'strap', 'sack.boot', head_rule)
# half mask with two filters
my = face_y(0, nose_z) - 0.004
rows = []
for h, w, d in ((0.036, 0.012, 0.004), (0.026, 0.026, 0.014), (0.006, 0.036, 0.022), (-0.018, 0.041, 0.022), (-0.036, 0.036, 0.012), (-0.046, 0.024, -0.004)):
    rows.append([Vector((math.sin(q) * w * S, my + 0.024 - math.cos(q) * (d + 0.026) * S, nose_z - 0.008 + h * S)) for q in (-1.75 + 3.5 * k / 18 for k in range(19))])
finish(shell(rows, close=False), 'mask', 'canvas.dark', head_rule)
for s in (-1, 1):
    c = Vector((s * 0.036, my - 0.004, nose_z - 0.02))
    ax = Vector((s * 0.92, -0.62, -0.18))
    finish(lathe(c, ax, [(0.016, -0.012), (0.017, 0.008), (0.031, 0.011), (0.033, 0.015), (0.033, 0.034), (0.03, 0.038), (0.024, 0.0385), (0.023, 0.034)], 30), 'filter', 'paint.red', head_rule)
finish(lathe(Vector((0, my - 0.022, nose_z - 0.026)), (0, -1, -0.25), [(0.014, -0.01), (0.015, 0.008), (0.012, 0.011)], 22), 'valve', 'steel.steel', head_rule)
finish(tube([p + Vector((0, 0, nose_z - 0.01 - p.z - 0.0)) + Vector((0, 0, 0.05 * smooth(front, back, p.y))) for p in strap], 0.0055, 8, flat=0.35), 'strap', 'sack.boot', head_rule)

if MAN:
    # a knitted cap, rolled at the edge; the hood lies on his back
    rows = []
    for i in range(12):
        t = i / 11
        e = t * PI / 2
        rows.append([Vector((math.cos(q) * (wide + 0.013) * math.cos(e) ** 0.8, C.y + 0.008 + math.sin(q) * ((back - front) / 2 + 0.013) * math.cos(e) ** 0.8,
                             high - 0.066 * S + math.sin(e) * 0.098 * S + 0.012 * math.sin(q) * (1 - t)))
                     * 1.0 + Vector((0, 0, 0.0016 * math.cos(q * 26))) for q in (2 * PI * k / 78 for k in range(78))])
    cap = shell(rows)
    bmesh.ops.holes_fill(cap, edges=[e for e in cap.edges if e.is_boundary and e.verts[0].co.z > high], sides=200)
    finish(cap, 'cap', 'canvas.cap', head_rule, sharp=80)
    ring = [Vector((math.cos(q) * (wide + 0.016), C.y + 0.008 + math.sin(q) * ((back - front) / 2 + 0.016), high - 0.066 * S + 0.012 * math.sin(q))) for q in (2 * PI * k / 60 for k in range(60))]
    finish(tube(ring, 0.017, 10, flat=0.55, closed=True), 'roll', 'canvas.cap', head_rule)
    hood = []
    for i in range(12):
        v = i / 11
        hood.append([Vector((math.cos(q) * (0.15 - 0.03 * v) * S, 0.055 + math.sin(q) * (0.045 + 0.085 * math.sin(v * PI)) * S,
                             neck.z + (0.05 - 0.23 * v) * S + 0.035 * math.sin(q * 1) * (1 - v)))
                     + Vector((0, 0.05 * S, 0)) + noise.noise_vector(Vector((math.cos(q) * 2, v * 4, math.sin(q) * 2))) * 0.014 for q in (2 * PI * k / 34 for k in range(34))])
    finish(shell(hood, cap=True), 'hood', 'canvas.yellow', lambda p: {'chest': 0.9, 'neck': 0.1}, sharp=80)
else:
    # the hood is up: a deep cowl with a soft point behind
    rows = []
    for i in range(17):
        t = i / 16  # from the face opening round to the back of the head
        a = 0.30 + t * (PI - 0.30)
        r_side = (wide + 0.034) * math.sin(a) ** 0.55 if t < 1 else 0.0
        y = C.y - math.cos(a) * ((back - front) / 2 + 0.030) - 0.012 * (1 - t) ** 3
        row = []
        for k in range(36):
            q = 2 * PI * k / 36
            up, side = math.cos(q), math.sin(q)
            h = (0.127 if up > 0 else 0.158) * S * math.sin(a) ** 0.5 if t < 1 else 0
            z = C.z - 0.006 + up * h
            yy = y + (0.028 * up * math.sin(a) if up > 0 else 0.018 * -up)
            p = Vector((side * r_side * (1 - 0.18 * max(0, -up)), yy + 0.02 * smooth(0.6, 1, t) * max(0, up + 0.4), z))
            n = noise.noise_vector(Vector((side * 1.8, up * 1.8, t * 4))) * 0.013 * smooth(0.0, 0.25, t)
            row.append(p + n)
        rows.append(row)
    hood = shell(rows)
    bmesh.ops.remove_doubles(hood, verts=hood.verts[:], dist=0.0015)
    inner = [e for e in hood.edges if e.is_boundary and e.verts[0].co.y < C.y]
    got = bmesh.ops.extrude_edge_only(hood, edges=inner)['geom']
    for v in [g for g in got if isinstance(g, bmesh.types.BMVert)]:
        v.co = C + (v.co - C) * 0.93 + Vector((0, 0.03, 0))
    bmesh.ops.subdivide_edges(hood, edges=hood.edges[:], cuts=1, use_grid_fill=True, smooth=0.7)
    finish(hood, 'hood', 'canvas.yellow', lambda p: {'head': 0.92 - 0.6 * smooth(neck.z + 0.12, neck.z + 0.02, p.z) if False else max(0.35, min(1, (p.z - neck.z) / 0.1)), 'chest': max(0.0, 1 - max(0.35, min(1, (p.z - neck.z) / 0.1)))}, sharp=80)
    # a braid that got out, over the left shoulder
    path = [Vector((0.052, front + 0.055, neck.z + 0.115)), Vector((0.075, front + 0.03, neck.z + 0.05)), Vector((0.088, front - 0.012, neck.z - 0.02)),
            Vector((0.09, front - 0.032, neck.z - 0.10)), Vector((0.086, front - 0.046, neck.z - 0.19)), Vector((0.08, front - 0.045, neck.z - 0.27))]
    fine = []
    for a, b in zip(path, path[1:]):
        fine += [a.lerp(b, i / 14) for i in range(14)]
    for strand in range(3):
        pts = []
        for i, p in enumerate(fine):
            w = i * 0.36 + strand * 2 * PI / 3
            k = 1 - 0.45 * i / len(fine)
            pts.append(p + Vector((math.sin(w) * 0.0125, -math.sin(2 * w) * 0.006, 0)) * k)
        finish(tube(pts, 0.0105, 8, up=Vector((0, 1, 0.01)), wrinkle=0.1), 'braid', 'canvas.hair', lambda p: {'chest': 0.8, 'neck': 0.2} if p.z < neck.z + 0.02 else {'neck': 0.6, 'head': 0.4}, sharp=80)
    finish(tube([fine[-1] + Vector((0, 0, 0.005 - 0.013 * i)) for i in range(6)], 0.0115, 8, up=Vector((0, 1, 0.01)), wrinkle=0.5), 'braid', 'canvas.hair', lambda p: {'chest': 1})
    finish(tube([fine[-1] + Vector((0, 0, 0.012 - 0.005 * i)) for i in range(4)], 0.0145, 10, up=Vector((0, 1, 0.01))), 'tie', 'paint.red', lambda p: {'chest': 1})

# the scarf: two loose turns and a long end behind
neck_rule = lambda p: {'neck': 0.45, 'chest': 0.55}
for turn, (r, h, thick, lean) in enumerate(((0.098, 0.018, 0.036, 0.3), (0.112, -0.022, 0.033, -0.12))):
    pts = []
    for k in range(64):
        q = 2 * PI * k / 64
        sag = 0.024 * max(0, -math.sin(q)) ** 2
        pts.append(Vector((math.cos(q) * r * S, neck.y - 0.006 + math.sin(q) * r * 0.98 * S, neck.z + 0.028 * S + h - sag + 0.012 * math.sin(q * 2 + lean))))
    ring = tube(pts, thick * S, 20, flat=0.72, closed=True)
    for v in ring.verts:
        q = math.atan2(v.co.y - neck.y, v.co.x)
        n = noise.noise(Vector((math.cos(q) * 3, math.sin(q) * 3, v.co.z * 34 + q * 1.2 + turn * 9)))
        v.co += Vector((math.cos(q), math.sin(q), 0)) * n * 0.013
    finish(ring, 'scarf', 'canvas.red', neck_rule, sharp=80)
rows = []
for i in range(34):
    t = i / 33
    c = TAIL[0].lerp(TAIL[1], t * 2) if t < 0.5 else TAIL[1].lerp(TAIL[2], t * 2 - 1)
    w = (0.044 + 0.016 * t) * S
    row = []
    for k in range(18):
        q = 2 * PI * k / 18
        x = math.cos(q)
        fold = 0.012 * math.sin(x * 5.2 + t * 2.4) + 0.006 * noise.noise(Vector((x * 3, t * 9, 0)))
        row.append(c + Vector((x * w, math.sin(q) * 0.0075 + fold + 0.012, 0)))
    rows.append(row)


def tail_rule(p):
    t = (TAIL[0].z - p.z) / (TAIL[0].z - TAIL[2].z)
    a, b = smooth(0.0, 0.3, t), smooth(0.35, 0.65, t)
    return {'chest': 1 - a, 'tail1': a * (1 - b), 'tail2': a * b}


finish(shell(rows, cap=True), 'scarf_end', 'canvas.red', tail_rule, sharp=80)
for i in range(9):  # fringe
    x = (-1 + 2 * i / 8) * 0.055 * S
    p = TAIL[2] + Vector((x, 0.012 + 0.012 * math.sin(x / 0.055 / S * 5.2 + 2.4), 0))
    finish(tube([p, p + Vector((0.002 * (i % 3 - 1), 0.002, -0.022)), p + Vector((0.004 * (i % 3 - 1), 0.0, -0.045))], 0.0036, 5, up=Vector((0, 1, 0))), 'fringe', 'canvas.red', tail_rule)

# belt, buckle, buttons and a bag
surface = kdtree.KDTree(len(coat_o.data.vertices))
for v in coat_o.data.vertices:
    surface.insert(v.co, v.index)
surface.balance()


def on_coat(q, z, out):
    """The point on the coat seen from direction q at height z"""
    d = Vector((math.cos(q), math.sin(q), 0))
    best = max((v.co for v in coat_o.data.vertices if abs(v.co.z - z) < 0.022 and abs(v.co.x) < 0.24 * S and Vector((v.co.x, v.co.y - 0.01, 0)).normalized().dot(d) > 0.985),
               key=lambda c: Vector((c.x, c.y - 0.01, 0)).length, default=None)
    r = Vector((best.x, best.y - 0.01, 0)).length if best else 0.17
    return Vector((0, 0.01, z)) + d * (r + out)


belt = [on_coat(2 * PI * k / 44, waist + 0.012 * S, 0.002) for k in range(44)]
belt = [(belt[k - 1] + belt[k] * 2 + belt[(k + 1) % 44]) / 4 for k in range(44)]
coat_near = lambda p: coat_rule(Vector(p))
finish(tube(belt, 0.022 * S, 8, flat=0.26, closed=True), 'belt', 'sack.boot', lambda p: {'hips': 0.5, 'spine': 0.5})
b = on_coat(-PI / 2, waist + 0.012 * S, 0.008)
bk = bmesh.new()
bmesh.ops.create_cube(bk, size=1)
bmesh.ops.scale(bk, verts=bk.verts, vec=(0.055, 0.008, 0.052))
bmesh.ops.translate(bk, verts=bk.verts, vec=b)
bmesh.ops.bevel(bk, geom=bk.edges[:], offset=0.003, segments=2, affect='EDGES')
finish(bk, 'buckle', 'steel.brass', lambda p: {'hips': 0.5, 'spine': 0.5})
for i in range(5):
    z = waist + (0.075 + i * 0.062) * S if i < 4 else waist - 0.09 * S
    p = on_coat(-PI / 2 + 0.1, z, 0.001)
    finish(lathe(p, (0.1, -1, 0), [(0.010, -0.004), (0.0115, 0.002), (0.010, 0.0045), (0.006, 0.0035)], 16), 'button', 'steel.brass', coat_near)
side = -1
c = on_coat(PI + 0.25, waist - 0.115 * S, 0.045)
bag = bmesh.new()
bmesh.ops.create_cube(bag, size=2)
bmesh.ops.subdivide_edges(bag, edges=bag.edges[:], cuts=6, use_grid_fill=True)
for v in bag.verts:
    x, y, z = v.co
    n = noise.noise(v.co * 1.4) * 0.12
    bulge = (1 - z * z * 0.35) * (1 - y * y * 0.22)
    v.co = c + Vector((x * 0.042 * bulge * (1.15 - 0.2 * z) * (1 + n), y * 0.105 * (1 - 0.06 * z), z * 0.088 * (1 + 0.04 * n)))
finish(bag, 'bag', 'sack.boot', lambda p: {'hips': 0.85, 'thigh.R': 0.15}, sharp=70)
flap = shell([[c + Vector((x, y * 0.108, z)) for y in (-1, -0.6, -0.2, 0.2, 0.6, 1)] for x, z in ((0.03, 0.097), (-0.03, 0.1), (-0.05, 0.086), (-0.058, 0.04), (-0.06, 0.0), (-0.056, -0.012), (-0.052, 0.0), (-0.046, 0.08))], close=False)
finish(flap, 'flap', 'sack.boot', lambda p: {'hips': 0.85, 'thigh.R': 0.15}, sharp=70)
finish(lathe(c + Vector((-0.06, 0, 0.012)), (-1, 0, 0), [(0.012, -0.004), (0.012, 0.003), (0.008, 0.005)], 16), 'stud', 'steel.brass', lambda p: {'hips': 0.85, 'thigh.R': 0.15})
sling = []
for k in range(25):  # from the bag, over the left shoulder and back
    t = k / 24
    q = PI + 0.25 + (0 if t in (0, 1) else 0)
    z = waist - 0.03 * S + math.sin(t * PI) * (neck.z - 0.045 * S - waist + 0.03 * S)
    x = c.x * 0.93 + (0.105 * S - c.x * 0.93) * math.sin(t * PI / 1.0) ** 0.9
    y_front = -1 if t < 0.5 else 1
    hits = [v.co.y for v in coat_o.data.vertices if abs(v.co.x - x) < 0.022 and abs(v.co.z - z) < 0.03]
    y = (min(hits) - 0.004 if y_front < 0 else max(hits) + 0.004) if hits else 0
    sling.append(Vector((x, y, z)))
sling = [(sling[max(k - 1, 0)] + sling[k] * 2 + sling[min(k + 1, 24)]) / 4 for k in range(25)]
finish(tube(sling, 0.0165, 8, flat=0.22, up=Vector((0.6, 0, 0.8))), 'sling', 'sack.boot', coat_near)

# ================================================================ one mesh, one skeleton
bpy.data.objects.remove(obstacle)
bpy.data.objects.remove(source)
bpy.data.objects.remove(rig)
bpy.ops.object.select_all(action='DESELECT')
for o in pieces:
    o.select_set(True)
bpy.context.view_layer.objects.active = pieces[0]
bpy.ops.object.join()
person = bpy.context.view_layer.objects.active
person.name = 'person'
person.parent = skeleton
person.modifiers.new('bones', 'ARMATURE').object = skeleton
low = min(v.co.z for v in person.data.vertices)
skeleton.location.z = -low
print('PERSON', WHO, 'triangles', sum(len(p.vertices) - 2 for p in person.data.polygons), 'height', round(max(v.co.z for v in person.data.vertices) - low, 2))

# ------------------------------------------------------------------ movement
pose = skeleton.pose.bones
for b in pose:
    b.rotation_mode = 'QUATERNION'
REST = {b.name: b.matrix_local.to_quaternion() for b in arm_data.bones}
Xa, Ya, Za = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))


def turn(name, *spins):
    """spins: (axis, angle) in the room's directions, applied in order. +X swings a hanging limb forward."""
    q = Quaternion()
    for axis, angle in spins:
        q = Quaternion(axis, angle) @ q
    r = REST[name]
    pose[name].rotation_quaternion = r.inverted() @ q @ r


def hang(side, swing, out=0.13, bend=0.22, twist=0.0):
    """Brings an arm down from the A-pose to the side, then swings it"""
    s = 1 if side == 'L' else -1
    down = math.atan2(JOINT['arm.L'][1].x - JOINT['arm.L'][0].x, JOINT['arm.L'][0].z - JOINT['arm.L'][1].z) - out
    arm = Quaternion(Za, s * twist) @ Quaternion(Xa, -swing) @ Quaternion(Ya, s * down)
    turn(f'arm.{side}', (Ya, s * down), (Xa, -swing), (Za, s * twist))
    spin = arm.inverted() @ Quaternion(Xa, -(bend - 0.74)) @ arm  # 0.74: how bent the elbow is in the model
    turn(f'forearm.{side}', (spin.axis, spin.angle))


def action(name, frames, set_pose, step=2):
    act = bpy.data.actions.new(name)
    skeleton.animation_data_create()
    skeleton.animation_data.action = act
    for f in range(0, frames + 1, step):
        for b in pose:
            b.rotation_quaternion = Quaternion()
            b.location = (0, 0, 0)
        set_pose(f / frames)
        for b in pose:
            b.keyframe_insert('rotation_quaternion', frame=f)
        pose['hips'].keyframe_insert('location', frame=f)
    track = skeleton.animation_data.nla_tracks.new()
    track.name = name
    track.strips.new(name, 0, act).name = name
    skeleton.animation_data.action = None


def lift(dx, dz):
    pose['hips'].location = REST['hips'].inverted() @ Vector((dx, 0, dz))


def leg(side, thigh, knee, foot, out=0.0):
    s = 1 if side == 'L' else -1
    turn(f'thigh.{side}', (Ya, s * (0.075 - out)), (Xa, -thigh))
    turn(f'shin.{side}', (Xa, knee))
    turn(f'foot.{side}', (Xa, thigh - knee + foot))


def idle(t):
    a = math.sin(t * 2 * PI)
    lift(0.006 * math.sin(t * 2 * PI + 1), -0.004 + 0.002 * a)
    turn('spine', (Xa, 0.02 + 0.008 * a))
    turn('chest', (Xa, 0.03 - 0.018 * a))
    turn('neck', (Xa, 0.04))
    turn('head', (Xa, -0.02 + 0.012 * a), (Za, 0.05 * math.sin(t * 2 * PI + 0.6)))
    hang('L', 0.03 + 0.012 * a)
    hang('R', 0.0 - 0.012 * a)
    leg('L', 0.03, 0.05, 0)
    leg('R', -0.02, 0.03, 0)
    turn('tail1', (Xa, 0.05 + 0.02 * a))
    turn('tail2', (Xa, 0.04 + 0.03 * math.sin(t * 2 * PI - 0.8)))


def walk(t):
    """One whole stride: heel, mid, toe-off, swing"""
    def one(side, p):
        p %= 1
        c = math.cos(2 * PI * p)
        thigh = 0.09 + 0.42 * c
        if p > 0.5:
            u = (p - 0.5) * 2
            knee = 0.16 + 0.95 * math.sin(PI * u ** 0.82) ** 1.4 * (1 - 0.35 * u)
        else:
            knee = 0.10 + 0.17 * math.sin(PI * p * 2) ** 2
        roll = 0.24 * smooth(0.12, 0.0, p) if p < 0.2 else -0.62 * smooth(0.32, 0.5, p) * (1 - smooth(0.52, 0.74, p)) + 0.18 * smooth(0.8, 1, p)
        if p < 0.12:
            roll = -0.24 * (1 - p / 0.12) * -1
        leg(side, thigh, knee, -roll)
    one('L', t)
    one('R', t + 0.5)
    a = 2 * PI * t
    lift(0.014 * math.sin(a), -0.026 - 0.014 * math.cos(2 * a))
    turn('hips', (Za, 0.09 * math.cos(a)), (Ya, 0.03 * math.sin(a)), (Xa, 0.03))
    turn('spine', (Za, -0.07 * math.cos(a)), (Xa, 0.04))
    turn('chest', (Za, -0.10 * math.cos(a)), (Xa, 0.05))
    turn('neck', (Za, 0.04 * math.cos(a)))
    turn('head', (Za, 0.03 * math.cos(a)), (Xa, -0.06 + 0.015 * math.cos(2 * a)))
    hang('L', -0.40 * math.cos(a) + 0.06, 0.13, 0.32 - 0.18 * math.cos(a))
    hang('R', 0.40 * math.cos(a) + 0.06, 0.13, 0.32 + 0.18 * math.cos(a))
    turn('tail1', (Xa, 0.28 + 0.07 * math.sin(2 * a)), (Ya, 0.06 * math.sin(a)))
    turn('tail2', (Xa, 0.16 + 0.12 * math.sin(2 * a - 1)), (Ya, 0.09 * math.sin(a - 0.8)))


def standing(lean=0.0, step=0.0):
    turn('spine', (Xa, lean * 0.4))
    turn('chest', (Xa, lean * 0.6))
    turn('head', (Xa, -lean * 0.5))
    leg('L', 0.05 + step, 0.12 + step * 0.4, 0)
    leg('R', -0.04 - step * 0.8, 0.10, 0)
    lift(0, -0.012 - abs(step) * 0.09)
    turn('tail1', (Xa, 0.05 + lean * 0.5))
    turn('tail2', (Xa, 0.04))


def valve(t):
    a = 2 * PI * t
    standing(0.10)
    turn('chest', (Xa, 0.06), (Za, 0.10 * math.sin(a)))
    hang('L', 0.98 + 0.17 * math.sin(a), 0.13 + 0.12 * math.cos(a), 0.75 - 0.18 * math.sin(a))
    hang('R', 0.98 - 0.17 * math.sin(a), 0.13 - 0.12 * math.cos(a), 0.75 + 0.18 * math.sin(a))


def tug(t):
    k = smooth(0, 0.28, t) * (1 - smooth(0.62, 1, t))
    d = smooth(0.24, 0.5, t) * (1 - smooth(0.62, 1, t))
    standing(0.05 + 0.16 * d)
    lift(0, -0.012 - 0.05 * d)
    leg('L', 0.05 + 0.2 * d, 0.12 + 0.34 * d, 0)
    leg('R', -0.04 + 0.2 * d, 0.10 + 0.34 * d, 0)
    hang('L', 1.62 * k - 0.62 * d, 0.1, 0.25 + 0.75 * d + 0.3 * k)
    hang('R', 1.72 * k - 0.62 * d, 0.1, 0.25 + 0.75 * d + 0.3 * k)


def push(t):
    walk(t)
    turn('spine', (Xa, 0.22), (Za, -0.03 * math.cos(2 * PI * t)))
    turn('chest', (Xa, 0.24))
    turn('head', (Xa, -0.32))
    hang('L', 1.42, 0.12, 0.42 + 0.05 * math.sin(4 * PI * t))
    hang('R', 1.42, 0.12, 0.42 - 0.05 * math.sin(4 * PI * t))


THIGH, SHIN = ((JOINT[f'{b}.L'][1] - JOINT[f'{b}.L'][0]).length for b in ('thigh', 'shin'))


def reach(side, ahead, up, drop, foot=0.0, out=0.0):
    """Bends a leg so that the ankle comes `ahead` of the hip and `up` from the floor, with the hips `drop` lower"""
    down = (THIGH + SHIN) * 0.995 - drop - up
    d = min(math.hypot(ahead, down), (THIGH + SHIN) * 0.999)
    inner = lambda a, b, c: math.acos(max(-1, min(1, (a * a + b * b - c * c) / (2 * a * b))))
    leg(side, math.atan2(ahead, down) + inner(THIGH, d, SHIN), PI - inner(THIGH, SHIN, d), foot, out)


def run(t):
    """Longer than a walk, leaning in, with a moment in the air"""
    def one(side, p):
        p %= 1
        if p < 0.36:  # on the floor
            u = p / 0.36
            reach(side, (0.30 - 0.78 * u) * S, 0.10 * smooth(0.6, 1, u) * S, 0.07 * S + 0.02 * math.sin(PI * u), -0.75 * smooth(0.55, 1, u))
        else:
            u = (p - 0.36) / 0.64
            ahead = -0.48 + 0.78 * smooth(0.05, 0.92, u) + 0.12 * math.sin(PI * u)
            reach(side, ahead * S, (0.10 + 0.40 * math.sin(PI * min(1, u * 1.08)) ** 1.1 * (1 - 0.45 * u) - 0.10 * u) * S, 0.07 * S, -0.75 * (1 - smooth(0, 0.45, u)) + 0.15 * smooth(0.7, 1, u))
    one('L', t)
    one('R', t + 0.5)
    a = 2 * PI * t
    lift(0, -0.05 * S + 0.035 * math.sin(2 * a - 1.9))
    turn('spine', (Za, -0.10 * math.cos(a)), (Xa, 0.14))
    turn('chest', (Za, -0.17 * math.cos(a)), (Xa, 0.12))
    turn('head', (Za, 0.16 * math.cos(a)), (Xa, -0.18))
    hang('L', -0.85 * math.cos(a) + 0.05, 0.16, 1.45)
    hang('R', 0.85 * math.cos(a) + 0.05, 0.16, 1.45)
    turn('tail1', (Xa, 0.75 + 0.12 * math.sin(2 * a)), (Ya, 0.10 * math.sin(a)))
    turn('tail2', (Xa, 0.25 + 0.2 * math.sin(2 * a - 1)), (Ya, 0.14 * math.sin(a - 0.8)))


LOW = 0.40


def bent(a=0.0):
    """The upper body while ducking: folded forward, eyes ahead"""
    turn('spine', (Xa, 0.42), (Za, -0.05 * a))
    turn('chest', (Xa, 0.50), (Za, -0.07 * a))
    turn('neck', (Xa, -0.25))
    turn('head', (Xa, -0.50), (Za, 0.08 * a))
    hang('L', 0.10 - 0.22 * a, 0.2, 0.95)
    hang('R', 0.10 + 0.22 * a, 0.2, 0.95)
    turn('tail1', (Xa, -0.55))
    turn('tail2', (Xa, -0.2))


def duck(t):
    a = math.sin(2 * PI * t)
    bent(0.1 * a)
    lift(0, (-LOW + 0.006 * a) * S)
    reach('L', 0.14 * S, 0, (LOW - 0.006 * a) * S)
    reach('R', -0.16 * S, 0.05 * S, (LOW - 0.006 * a) * S, -0.35)


def sneak(t):
    def one(side, p):
        p %= 1
        if p < 0.58:
            u = p / 0.58
            reach(side, (0.30 - 0.58 * u) * S, 0.05 * smooth(0.7, 1, u) * S, LOW * S, -0.35 * smooth(0.65, 1, u))
        else:
            u = (p - 0.58) / 0.42
            reach(side, (-0.28 + 0.58 * smooth(0, 1, u)) * S, (0.05 * (1 - u) + 0.10 * math.sin(PI * u)) * S, LOW * S, -0.35 * (1 - u))
    one('L', t)
    one('R', t + 0.5)
    bent(math.cos(2 * PI * t))
    lift(0.012 * math.sin(2 * PI * t), -LOW * S)


scene.render.fps = 30
action('idle', 120, idle, 6)
action('walk', 32, walk)
action('valve', 36, valve)
action('tug', 27, tug, 1)
action('push', 40, push)
action('run', 20, run, 1)
action('duck', 90, duck, 6)
action('sneak', 30, sneak, 1)

if 'export' in args:
    bpy.ops.object.select_all(action='DESELECT')
    skeleton.select_set(True)
    person.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'tools', 'blender', 'out', f'{WHO}.glb'), use_selection=True, export_format='GLB', export_materials='EXPORT', export_image_format='NONE',
                              export_animation_mode='NLA_TRACKS', export_yup=True, export_texcoords=True, export_normals=True, export_optimize_animation_size=True, export_def_bones=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=14)

if 'preview' in args:
    scene.render.engine = 'CYCLES'
    scene.cycles.device, scene.cycles.samples, scene.cycles.use_denoising = 'CPU', 24, True
    scene.view_settings.view_transform = 'AgX'
    scene.world = bpy.data.worlds.new('w')
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (0.35, 0.37, 0.4, 1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    for p, e, z in (((-2, -2.5, 3.2), 190, 1.2), ((2.5, 1.5, 2.5), 120, 1), ((2, -3, 1), 30, 2)):
        l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA'))
        l.data.energy, l.data.size = e, z
        l.location = p
        l.rotation_euler = (Vector((0, 0, 1)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
        scene.collection.objects.link(l)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.type, cam.data.ortho_scale = 'ORTHO', 2.0
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 420, 560
    tracks = skeleton.animation_data.nla_tracks
    for name, clip, frame, eye in (('rest', None, 0, (-0.9, -4, 1.3)), ('front', 'idle', 0, (-0.9, -4, 1.3)), ('back', 'idle', 0, (1.2, 4, 1.4)), ('walk', 'walk', 0, (-4, -0.6, 1.1)), ('walk2', 'walk', 10, (-4, -0.6, 1.1)), ('tug', 'tug', 8, (-3, -2.6, 1.2)),
                                   *((f'run{f}', 'run', f, (-4, -0.6, 1.1)) for f in (0, 4, 8, 12)), ('duck', 'duck', 0, (-4, -0.6, 1.1)), ('sneak', 'sneak', 0, (-4, -0.6, 1.1)), ('sneak2', 'sneak', 10, (-4, -0.6, 1.1))):
        for t in tracks:
            t.mute = t.name != clip
        skeleton.data.pose_position = 'REST' if clip is None else 'POSE'
        scene.frame_set(frame)
        cam.location = eye
        cam.rotation_euler = (Vector((0, 0, 0.92)) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = os.path.join(ROOT, '.playwright-mcp', f'{WHO}-{name}.png')
        bpy.ops.render.render(write_still=True)
    # the picture on the first page
    for t in tracks:
        t.mute = t.name != 'idle'
    scene.frame_set(0)
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y, scene.cycles.samples = 480, 880, 48
    cam.data.ortho_scale = 2.0
    cam.location = (-1.6, -4, 1.35)
    cam.rotation_euler = (Vector((0, 0, 0.93)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(ROOT, 'tools', 'blender', 'out', f'{WHO}.png')
    bpy.ops.render.render(write_still=True)
    scene.render.film_transparent = False
for t in skeleton.animation_data.nla_tracks:
    t.mute = t.name != 'idle'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'tools', 'blender', f'{WHO}.blend'), compress=True)
