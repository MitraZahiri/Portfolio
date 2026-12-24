import os,bpy,numpy as np,pickle,math
MH=os.environ.get('MAKEHUMAN_DATA','')+'/'
from mathutils import Vector,Matrix
V0,VT,F,FT,G=pickle.load(open('base.pkl','rb'))
C=np.array([0,6.55,0.45]) # head centre in MH units
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def sub(V,keep):
    """mesh parts whose face passes keep(group,face)"""
    fi=[i for i,(g,f) in enumerate(zip(G,F)) if keep(g,f)]
    ids=sorted({v for i in fi for v in F[i]});m={v:k for k,v in enumerate(ids)}
    return ids,[[m[v] for v in F[i]] for i in fi],[FT[i] for i in fi]
def mesh(name,co,faces,fts=None):
    me=bpy.data.meshes.new(name)
    # MH y-up,z-front -> Blender z-up, -y front
    me.from_pydata([(p[0],-p[2],p[1]) for p in co],[],faces);me.update()
    if fts:
        uv=me.uv_layers.new(name='uv');k=0
        for f in fts:
            for t in f: uv.data[k].uv=VT[t];k+=1
    for p in me.polygons:p.use_smooth=True
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def mat(name,col,rough=.5):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;return m
def headkeep(V,cut=5.0):
    return lambda g,f:g=='body' and all(V[v][1]>cut and abs(V[v][0])<1.6 for v in f)
def scene(res=700,samples=6,ortho=3.2,look=(0,0,6.75),d=(0,-1,0),up=0):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=samples;s.cycles.use_denoising=True;s.render.resolution_x=s.render.resolution_y=res
    s.view_settings.view_transform='Standard'
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);s.collection.objects.link(co);s.camera=co
    cam.type='ORTHO';cam.ortho_scale=ortho;dv=Vector(d).normalized();co.location=Vector(look)+dv*20;co.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler()
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.8,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
    for loc,e,sz in(((-6,-14,13),900,5),((7,-12,8),350,6)):
        l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=sz;lo=bpy.data.objects.new('l',l);s.collection.objects.link(lo);lo.location=loc;lo.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return s,co
def shot(path):
    bpy.context.scene.render.filepath=path;bpy.ops.render.render(write_still=True)
