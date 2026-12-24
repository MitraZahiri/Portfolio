# load the CC0 MakeHuman base head as numpy (young woman), save verts/faces/uv
import os,numpy as np
MH=os.environ['MAKEHUMAN_DATA']+'/'
D=MH
V=[];VT=[];F=[];FT=[];G=[];g=''
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt':VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g':g=p[1]
    elif p[0]=='f':
        q=[x.split('/') for x in p[1:]];F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 for a in q]);G.append(g)
V=np.array(V)
def tgt(n,w):
    for l in open(D+'targets/'+n):
        if l[0]=='#' or not l.strip():continue
        a=l.split();V[int(a[0])]+=w*np.array([float(x) for x in a[1:4]])
tgt('macrodetails/caucasian-female-young.target',1)
tgt('macrodetails/universal-female-young-averagemuscle-averageweight.target',1)
print(sorted(set(x for x in G if not x.startswith('joint'))))
import pickle
pickle.dump((V,np.array(VT),F,FT,G),open('base.pkl','wb'))
b=[i for i,x in enumerate(G) if x=='body'];vs=np.array(sorted({v for i in b for v in F[i]}))
print('body',V[vs].min(0),V[vs].max(0))
for n in ['helper-l-eye','helper-r-eye','helper-hair','helper-l-eyelashes-1','joint-head','joint-neck']:
    i=[i for i,x in enumerate(G) if x==n]
    if i:
        v=V[sorted({v for k in i for v in F[k]})];print(n,len(v),v.min(0).round(2),v.max(0).round(2))
