# friendlier, stylised shape on top of the fitted head: styled verts for open and shut eyes
from common import *
T_='/home/user/makehumancommunity/makehuman/makehuman/data/targets/expression/units/caucasian/'
V=np.load('w1.npy');c=np.load('corr.npz');LI=list(c['L'])
def D(*n):
    d=np.zeros_like(V)
    for f in n:
        for l in open(T_+f+'.target'):
            if l[0]!='#' and l.strip():a=l.split();d[int(a[0])]+=[float(x) for x in a[1:4]]
    return d
def lm(W,i):k=LI.index(i);return (W[c['I'][k]]*c['W'][k][:,None]).sum(0)
g=lambda d,s:np.exp(-(d/s)**2)
def warp(P,W0):
    """soft space warp: bigger eyes, smaller nose, rounder cheeks, softer chin"""
    P=P.copy()
    for a,b in((33,133),(263,362)):
        e=(lm(W0,a)+lm(W0,b))/2;d=P-e;r=np.linalg.norm(d*np.array([1,1.15,.8]),axis=1);w=(g(r,.30)*.20)[:,None];P+=d*w*np.array([1,1.15,.25])
    n=lm(W0,4);d=P-n;r=np.linalg.norm(d*np.array([1,.8,.7]),axis=1);P-=d*(g(r,.24)*.13)[:,None]*np.array([1,.6,.8])
    for i in(205,425):
        q=lm(W0,i);r=np.linalg.norm(P-q,axis=1);P+=g(r,.26)[:,None]*np.array([np.sign(q[0])*.018,.012,.035])
    ch=lm(W0,152);r=np.linalg.norm((P-ch)*np.array([.8,1,1]),axis=1);P[:,1]+=g(r,.34)*.045
    return P
