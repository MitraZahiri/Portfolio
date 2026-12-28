"""One picture of the whole yard from above, for the grass: how much light falls there, and where it can grow.

blender -b --factory-startup -t 8 -P tools/blender/ground.py      (after outside.py and garden.py were baked)
Writes tools/blender/out/ground.npy; pictures.py turns it into public/room/meadow.webp.
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import BAKE, ROOT, Part, at, choose, crown_shade, shuffle  # noqa: E402

PLAN = json.load(open(os.path.join(ROOT, 'src', 'garden.json')))
X0, X1, Z0, Z1 = PLAN['meadow']
W, H = 1280, 1248
bpy.ops.wm.read_factory_settings(use_empty=True)
for name in ('outside', 'garden'):
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'public', 'room', f'{name}.glb'))
bpy.context.view_layer.update()
things = [o for o in bpy.context.scene.objects if o.type == 'MESH']

corners, faces, kinds = [], [], []
for o in things:
    m, base = o.matrix_world, len(corners)
    corners += [m @ v.co for v in o.data.vertices]
    names = [x.name.partition('.')[0] for x in o.data.materials]
    for f in o.data.polygons:
        faces.append([base + i for i in f.vertices])
        kinds.append(names[f.material_index])
tree = BVHTree.FromPolygons(corners, faces)
GROWS = {'ground': 1.0, 'earth': 0.12, 'wood': 0.1, 'steel': 0.1}
SHUT = ((-11.8, 10.7, -20.6, 9.7), (10.6, 26.2, -20.6, 3.1), (26, 44, -14, 20))
grow = np.zeros((H, W), np.float32)
down = Vector((0, 0, -1))
for j in range(H):
    z = Z0 + (j + 0.5) / H * (Z1 - Z0)
    for i in range(W):
        x = X0 + (i + 0.5) / W * (X1 - X0)
        if any(a < x < b and c < z < d for a, b, c, d in SHUT):
            continue
        hit = tree.ray_cast(at(x, 1.7, z), down, 1.95)
        if hit[2] is not None:
            low = hit[0].z < 0.09
            grow[j, i] = GROWS.get(kinds[hit[2]], 0) if low else 0

shade = Part('shade')
R = shuffle(5)
for t in PLAN['trees']:
    crown_shade(shade, R, *t)
shade.join()
bpy.ops.mesh.primitive_plane_add(size=1, location=at((X0 + X1) / 2, 0.07, (Z0 + Z1) / 2))
plane = bpy.context.object
plane.scale = (X1 - X0, Z1 - Z0, 1)
mat = bpy.data.materials.new('meadow')
mat.use_nodes = True
mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.12, 0.16, 0.06, 1)
img = bpy.data.images.new('meadow', W, H, float_buffer=True)
img.colorspace_settings.name = 'Non-Color'
n = mat.node_tree.nodes.new('ShaderNodeTexImage')
n.image = img
mat.node_tree.nodes.active = n
plane.data.materials.append(mat)

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples, scene.cycles.use_adaptive_sampling = 40, False
scene.world = bpy.data.worlds.new('day')
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes['Background']
sky.inputs[0].default_value, sky.inputs[1].default_value = (0.62, 0.72, 0.9, 1), 0.38
l = bpy.data.lights.new('sun', 'SUN')
l.energy, l.color, l.angle = 1.7, (1, 0.87, 0.72), 0.04
sun = bpy.data.objects.new('sun', l)
sun.rotation_euler = at(0.7, -0.8, -0.5).to_track_quat('-Z', 'Y').to_euler()
scene.collection.objects.link(sun)
choose(plane)
bpy.ops.object.bake(target='IMAGE_TEXTURES', margin=0, use_clear=True, **BAKE)
px = np.empty(W * H * 4, np.float32)
img.pixels.foreach_get(px)
light = px.reshape(H, W, 4)[::-1, :, :3]  # the first row is the far end of the garden
np.save(os.path.join(ROOT, 'tools', 'blender', 'out', 'ground.npy'), np.dstack([light, grow]))
print('MEADOW', np.percentile(light, (2, 50, 98)).round(3), 'grows', round(float((grow > 0.5).mean()), 2))
