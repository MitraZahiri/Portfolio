# subdivided head + new UVs + position/normal maps
from common import *
V=np.load('w1.npy')
YB,YT=5.25,7.95
def uvof(p):
    x,y,z=p;th=math.atan2(x,z-.35);t=abs(th)/math.pi;h=.5*(1.7*t-.7*t*t);return .5+math.copysign(h,th),(y-YB)/(YT-YB)
if __name__=='__main__':
    reset();s,co=scene();s.render.engine='CYCLES';s.cycles.samples=1;s.cycles.use_denoising=False
    ids,f,ft=sub(V,lambda g,q:g=='body' and all(V[v][1]>5.36 and abs(V[v][0])<.9 for v in q))
    # drop the mouth cavity (its own UV island)
    k=[i for i,t in enumerate(ft) if not all(VT[a][1]<.14 and VT[a][0]>.74 for a in t)]
    h=mesh('head',V[ids],[f[i] for i in k]);m=h.modifiers.new('s','SUBSURF');m.levels=m.render_levels=2
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(h.evaluated_get(dg));h.modifiers.clear();h.data=me
    uv=me.uv_layers.new(name='uv').data;co3=[(v.co.x,v.co.z,-v.co.y) for v in me.vertices]
    for p in me.polygons:
        q=[uvof(co3[v]) for v in p.vertices]
        if max(a[0] for a in q)-min(a[0] for a in q)>.5:q=[(a[0]+1 if a[0]<.5 else a[0],a[1]) for a in q]
        for l,a in zip(p.loop_indices,q):uv[l].uv=a
        p.use_smooth=True
    print('verts',len(me.vertices))
    mt=bpy.data.materials.new('b');mt.use_nodes=True;n=mt.node_tree;n.nodes.clear();g=n.nodes.new('ShaderNodeNewGeometry');e=n.nodes.new('ShaderNodeEmission');o=n.nodes.new('ShaderNodeOutputMaterial');t=n.nodes.new('ShaderNodeTexImage');n.links.new(e.outputs[0],o.inputs[0]);n.nodes.active=t
    me.materials.clear();me.materials.append(mt);bpy.context.view_layer.objects.active=h;h.select_set(True)
    for nm in(): # pos.py does this from outside, without overlaps
        im=bpy.data.images.new(nm,2048,2048,float_buffer=True,is_data=True);t.image=im;n.links.new(g.outputs[nm],e.inputs[0])
        bpy.ops.object.bake(type='EMIT',margin=16,use_clear=True)
        a=np.array(im.pixels[:],np.float32).reshape(2048,2048,4);np.save(nm+'.npy',np.stack([a[...,0],a[...,2],-a[...,1],a[...,3]],-1)) # back to MH axes, row 0 = v 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('head.blend'))
