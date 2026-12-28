"""Pofi, a small black dog with a white chest, as soft shapes that move apart from each other. The game grows the fur.

blender -b --factory-startup -P tools/blender/pofi.py
The colour of a corner says how long its fur is (red) and how white (green). Blue marks the
head, where the game draws the finer white lines itself.
"""
import math
import os
import sys

import bpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import ROOT, at  # noqa: E402

bpy.ops.wm.read_factory_settings(use_empty=True)


def white(p, name):
    """The bib and the toes. p: game space"""
    x, y, z = p
    if name == 'body':
        edge = 0.056 - 0.03 * max(0, (0.24 - y) / 0.1) - 0.5 * max(0, y - 0.335)
        return max(0, min(1, (edge - abs(x)) / 0.02)) * max(0, min(1, (z - 0.135) / 0.03)) * max(0, min(1, (y - 0.15) / 0.03))
    if name.startswith(('fore', 'hind')):
        return max(0, min(1, (0.03 - y) / 0.012)) * max(0, min(1, (z - (0.137 if name.startswith('fore') else -0.176)) / 0.012))
    return 0


def part(name, pivot, blobs, voxel=0.011, faces=1500, soft=6):
    """blobs: (place, radii, length of the fur, tilt round x). They melt into one skin."""
    pieces = []
    for place, radii, _, tilt in blobs:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=1)
        o = bpy.context.object
        # game space is x, up, towards you
        m = Matrix.Translation(at(*place)) @ Euler((tilt, 0, 0)).to_matrix().to_4x4() @ Matrix.Diagonal((radii[0], radii[2], radii[1], 1))
        o.data.transform(m)
        pieces.append(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in pieces:
        o.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    if len(pieces) > 1:
        bpy.ops.object.join()
    o = bpy.context.object
    o.name = o.data.name = name
    for kind, more in (('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(iterations=soft, factor=0.6))):
        mod = o.modifiers.new(kind, kind)
        for k, v in more.items():
            setattr(mod, k, v)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    mod = o.modifiers.new('fewer', 'DECIMATE')
    mod.ratio = min(1, faces / max(1, sum(len(p.vertices) - 2 for p in o.data.polygons)))
    bpy.ops.object.modifier_apply(modifier=mod.name)
    layer = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    o.data.color_attributes.active_color = layer
    for v, c in zip(o.data.vertices, layer.data):
        total = fur = 0
        for place, radii, length, _ in blobs:
            d = v.co - at(*place)
            w = 1 / (0.02 + (d.x / radii[0]) ** 2 + (d.y / radii[2]) ** 2 + (d.z / radii[1]) ** 2) ** 4
            total += w
            fur += w * length
        c.color = (fur / total / 1.4, white((v.co.x, v.co.z, -v.co.y), name), 1 if name in ('head', 'jaw') else 0, 1)
    o.data.shade_smooth()
    p = at(*pivot)
    o.data.transform(Matrix.Translation(-p))
    o.location = p
    print(name, len(o.data.polygons))


part('body', (0, 0.2, -0.16), [((0, 0.24, 0.09), (0.092, 0.1, 0.12), 1.0, 0), ((0, 0.25, -0.05), (0.084, 0.085, 0.15), 0.6, 0), ((0, 0.25, -0.16), (0.088, 0.092, 0.09), 0.8, 0),
                               ((0, 0.315, 0.165), (0.062, 0.1, 0.062), 1.05, 0.5), ((0, 0.235, 0.17), (0.05, 0.07, 0.045), 1.3, 0)], faces=5200)
part('head', (0, 0.36, 0.19), [((0, 0.44, 0.225), (0.08, 0.07, 0.08), 0.4, 0), ((0, 0.42, 0.27), (0.058, 0.047, 0.05), 0.3, 0), ((0, 0.412, 0.325), (0.036, 0.026, 0.056), 0.12, 0),
                               ((0, 0.402, 0.345), (0.034, 0.018, 0.03), 0.16, 0), ((0.034, 0.468, 0.275), (0.024, 0.016, 0.022), 0.2, 0), ((-0.034, 0.468, 0.275), (0.024, 0.016, 0.022), 0.2, 0)],
     voxel=0.007, faces=5200, soft=4)
part('jaw', (0, 0.392, 0.262), [((0, 0.38, 0.28), (0.036, 0.018, 0.04), 0.3, 0), ((0, 0.379, 0.32), (0.026, 0.011, 0.042), 0.16, 0)], voxel=0.005, faces=900, soft=3)
for s, name in ((-1, 'ear_l'), (1, 'ear_r')):  # long soft ears that hang
    part(name, (s * 0.066, 0.482, 0.21), [((s * 0.074, 0.474, 0.208), (0.02, 0.018, 0.034), 0.5, 0), ((s * 0.09, 0.44, 0.205), (0.013, 0.042, 0.038), 0.75, 0),
                                          ((s * 0.095, 0.395, 0.207), (0.011, 0.04, 0.032), 1.15, 0)], voxel=0.006, faces=900, soft=3)
line = [(0.3, -0.235, 0.024, 0.6), (0.315, -0.275, 0.022, 0.9), (0.335, -0.31, 0.021, 1.2), (0.365, -0.34, 0.02, 1.4), (0.4, -0.362, 0.018, 1.4), (0.435, -0.375, 0.014, 1.2)]
part('tail', (0, 0.3, -0.23), [((0, y, z), (r, r * 1.25, r * 1.25), fur, 0) for y, z, r, fur in line], voxel=0.008, faces=1200)
for s, side in ((-1, 'l'), (1, 'r')):
    part(f'fore_{side}', (s * 0.055, 0.2, 0.12), [((s * 0.055, 0.17, 0.12), (0.034, 0.06, 0.04), 0.8, 0), ((s * 0.055, 0.09, 0.12), (0.023, 0.08, 0.025), 0.6, 0), ((s * 0.055, 0.021, 0.138), (0.029, 0.021, 0.04), 0.25, 0)], voxel=0.007, faces=1100, soft=4)
    part(f'hind_{side}', (s * 0.058, 0.22, -0.17), [((s * 0.06, 0.18, -0.165), (0.04, 0.075, 0.062), 1.0, 0), ((s * 0.058, 0.085, -0.2), (0.022, 0.07, 0.026), 0.6, -0.25), ((s * 0.058, 0.021, -0.176), (0.029, 0.021, 0.042), 0.25, 0)], voxel=0.007, faces=1100, soft=4)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', 'pofi.glb'), use_selection=True, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                          export_active_vertex_color_when_no_material=True, export_animations=False, export_texcoords=False, export_materials='NONE',
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=13, export_draco_color_quantization=8)
