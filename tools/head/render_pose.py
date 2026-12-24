import sys;from common import *
src=sys.argv[1];out=sys.argv[2]
V=V0 if src=='-' else np.load(src)
reset();s,co=scene()
bpy.context.view_layer.update()
# same pose as the photo: camera turned round the head by the photo's yaw/pitch
yaw=math.radians(-8.6);pit=math.radians(-2.8)
def cam(yaw,pit):
    d=Vector((math.sin(yaw)*math.cos(pit)*-1,-math.cos(yaw)*math.cos(pit),math.sin(pit)));co.location=Vector((0,0,6.75))+d*20;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
ids,f,ft=sub(V,headkeep(V));h=mesh('head',V[ids],f,ft);h.data.materials.append(mat('s',(.75,.47,.36)));h.modifiers.new('s','SUBSURF').render_levels=1
for g in('helper-l-eye','helper-r-eye'):
    ids,f,_=sub(V,lambda a,b:a==g);e=mesh(g,V[ids],f);e.data.materials.append(mat('w',(.85,.83,.8),.2))
    p=V[ids];c=(p.max(0)+p.min(0))/2;r=(p.max(0)-p.min(0))[0]/2
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r*.5,location=(c[0],-c[2]-r*.62,c[1]));i=bpy.context.object;i.data.materials.append(mat('i',(.05,.02,.01),.2))
cam(yaw,pit);shot(out+'_pose.png')
np.save(out+'_cam.npy',np.array(co.matrix_world))
if len(sys.argv)>3:
    for n,a in(('front',0),('side',math.pi/2),('q',.7)):
        cam(a,0);shot(f'{out}_{n}.png')
