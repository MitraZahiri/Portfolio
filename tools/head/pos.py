# outermost surface position/normal per texel (no overlaps at lids and lips)
from common import *;from build1 import YB,YT
from mathutils.bvhtree import BVHTree
from PIL import Image
bpy.ops.wm.open_mainfile(filepath='head.blend');me=bpy.data.objects['head'].data
t=BVHTree.FromPolygons([v.co[:] for v in me.vertices],[p.vertices[:] for p in me.polygons])
n=900;Pz=np.zeros((n,n,3),np.float32);Nz=Pz.copy();ok=np.zeros((n,n),bool)
hs=np.linspace(0,1,2000);hh=.5*(1.7*hs-.7*hs*hs)
for i in range(n):
    u=(i+.5)/n-.5;th=math.copysign(np.interp(abs(u),hh,hs)*math.pi,u);dx,dz=math.sin(th),math.cos(th)
    for j in range(n):
        y=YB+(j+.5)/n*(YT-YB);h=t.ray_cast(Vector((dx*3,-(dz*3+.35),y)),Vector((-dx,dz,0)),3.0)
        if h[0]:Pz[j,i]=(h[0][0],h[0][2],-h[0][1]);m=h[1];m=m if m.dot(Vector((dx,-dz,0)))>0 else -m;Nz[j,i]=(m[0],m[2],-m[1]);ok[j,i]=1
up=lambda a:np.asarray(Image.fromarray(a).resize((2048,2048),Image.BILINEAR))
o=up(ok.astype(np.float32))
for nm,a in(('Position',Pz),('Normal',Nz)):
    b=np.stack([up(a[...,k]) for k in range(3)]+[o],-1);np.save(nm+'.npy',b)
print(ok.mean())
