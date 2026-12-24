import sys;from common import *
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Ro
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree
c=np.load('corr.npz');L,I,W=c['L'],c['I'],c['W'];P=np.load('photo.npy')*700;T=np.stack([P[L,0],-P[L,1]],1)
for a,b in((13,14),(82,87),(81,178),(80,88),(191,95),(312,317),(311,402),(310,318),(415,324)):
    ia,ib=list(L).index(a),list(L).index(b);m=(T[ia]+T[ib])/2;T[ia]=m+[0,-.45];T[ib]=m+[0,.45]
V=V0.copy();get=lambda V:(V[I]*W[...,None]).sum(1)
def proj(p,X):return p[0]*(Ro.from_euler('xyz',p[1:4]).apply(X))[:,:2]+p[4:6]
p=np.array([200,0,.1,0,320,-1500.])
tot=0
for it in range(6):
    X=get(V);r=least_squares(lambda q:((proj(q,X)-T)/ (1 if it else 1)).ravel(),p,loss='soft_l1',f_scale=4,x_scale=[200,.1,.1,.1,300,1500]);p=r.x
    e=T-proj(p,X);print(it,'scale %.1f'%p[0],'deg',np.degrees(p[1:4]).round(1),'rms',np.sqrt((e**2).sum(1).mean()).round(2))
    Rm=Ro.from_euler('xyz',p[1:4]).as_matrix()
    d=np.c_[e/p[0],np.zeros(len(e))]@Rm # image-plane move back in head space
    # half of any left/right difference is camera noise: soften it by mirroring
    hd=np.where((V[:,1]>4.6)&(np.abs(V[:,0])<2.2))[0]
    ids,f,_=sub(V0,headkeep(V0));an=V[ids];dm=cKDTree(X).query(an)[0];an=an[dm>.45][::7]
    Xa=np.vstack([X,an]);Ya=np.vstack([d,np.zeros((len(an),3))]);_,u=np.unique(np.round(Xa,4),axis=0,return_index=True)
    V[hd]+=RBFInterpolator(Xa[u],Ya[u],kernel='linear',smoothing=.008,neighbors=150)(V[hd])
np.save(sys.argv[1],V);np.save('pose.npy',p)
