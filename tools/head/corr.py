# landmark -> mesh correspondence from a neutral render: nearest base vertices + barycentric
import sys;from common import *
from mathutils.bvhtree import BVHTree
pre=sys.argv[1];V=V0 if sys.argv[2]=='-' else np.load(sys.argv[2])
R=np.load(pre+'.npy')*700;ids,f,_=sub(V,headkeep(V));tri=[]
for q in f: tri+= [(q[0],q[1],q[2]),(q[0],q[2],q[3])] if len(q)==4 else [tuple(q)]
co=V[ids];bl=np.stack([co[:,0],-co[:,2],co[:,1]],1);tree=BVHTree.FromPolygons([tuple(p) for p in bl],tri)
M=np.load(pre+'_cam.npy');Rm=M[:3,:3];o=M[:3,3];S=3.2/700;L=[];I=[];W=[]
from mathutils.interpolate import poly_3d_calc
for i in range(468):
    a=Vector(Rm@np.array([(R[i,0]-350)*S,(350-R[i,1])*S,0])+o);h=tree.ray_cast(a,Vector(-Rm[:,2]))
    if not h[0] or (h[0]-a).length>21:continue
    t=tri[h[2]];w=poly_3d_calc([Vector(bl[k]) for k in t],h[0]);L.append(i);I.append([ids[k] for k in t]);W.append(list(w))
np.savez('corr.npz',L=L,I=I,W=W);print(len(L))
