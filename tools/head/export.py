import sys;sys.argv=['x','none']
exec(open('make.py').read().split("if __name__=='__main__':")[0].replace("wm.save_as_mainfile(filepath=HERE+'mitra.blend')","wm.save_as_mainfile(filepath=HERE+'mitra_full.blend')"))
from build1 import uvof
from scipy.interpolate import RBFInterpolator
for o in(head,long,bob):bpy.data.objects.remove(o)
def headmesh(VV,name):
    ids,f,ft=sub(V,lambda g,q:g=='body' and all(V[v][1]>5.6 for v in q))
    k=[i for i,t in enumerate(ft) if not all(VT[a][1]<.14 and VT[a][0]>.74 for a in t)]
    def ev(W):
        h=mesh('t',W[ids],[f[i] for i in k]);m=h.modifiers.new('s','SUBSURF');m.levels=1;me=bpy.data.meshes.new_from_object(h.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(h);return me
    me=ev(VV);op=ev(V);uv=me.uv_layers.new(name='uv').data
    for p,po in zip(me.polygons,op.polygons):
        q=[uvof((op.vertices[v].co.x,op.vertices[v].co.z,-op.vertices[v].co.y)) for v in po.vertices]
        if max(a[0] for a in q)-min(a[0] for a in q)>.5:q=[(a[0]+1 if a[0]<.5 else a[0],a[1]) for a in q]
        for l,a in zip(p.loop_indices,q):uv[l].uv=a
        p.use_smooth=True
    me.materials.append(sm);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    vg=o.vertex_groups.new(name='far');vg.add([v.index for v in me.vertices if -v.co.y<.75 or v.co.z>7.45],1,'REPLACE')
    m=o.modifiers.new('d','DECIMATE');m.ratio=.4;m.vertex_group='far';m.vertex_group_factor=10;me2=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));o.modifiers.clear();o.data=me2;me=me2
    print(name,len(me.vertices));return o
headO=headmesh(V,'head')
# closed: the upper lid slides down over the ball to meet the lower one
VC=V.copy();ctr={}
T_=MH+'targets/expression/units/caucasian/'
D=np.zeros_like(V)
for f_ in('eye-left-closure','eye-right-closure'):
    for l in open(T_+f_+'.target'):
        if l[0]!='#' and l.strip():a_=l.split();D[int(a_[0])]+=[float(x) for x in a_[1:4]]
def gap(w):
    W=V+D*w;g=lambda i:(lambda k:(W[c['I'][k]]*c['W'][k][:,None]).sum(0))(list(c['L']).index(i));return [g(159)-g(145),g(386)-g(374)]
for w in(0,.5,1,1.5):print('gap',w,[x[1].round(3) for x in gap(w)])
w=next((w for w in np.arange(.3,2.5,.02) if max(x[1] for x in gap(w))<.006),1.0);print('closure',w)
VC=V+D*w
bi=sorted({v for q,n in zip(F,G) if n=='body' for v in q})
for g in('helper-l-eye','helper-r-eye'):
    p=V[sorted({v for q,n in zip(F,G) if n==g for v in q})];ce=(p.max(0)+p.min(0))/2
    for v in bi:
        n=VC[v]-ce;l=np.linalg.norm(n)
        if n[2]>.03 and .1<l<.156 and np.abs(D[v]).sum()>1e-4:VC[v]=ce+n/l*.156
np.save('closed.npy',VC);headC=headmesh(VC,'headClosed');smc,_=texmat('skinc','skinc.png',nrm='normal.png',ro='rough.png');headC.data.materials.clear();headC.data.materials.append(smc)
# lashes for the closed eye
co=[];fa=[]
for up,lo,s in(([133,173,157,158,159,160,161,246,33],[133,155,154,153,145,144,163,7,33],-1),([362,398,384,385,386,387,388,466,263],[362,382,381,380,374,373,390,249,263],1)):
    pts=np.array([lm[a]*.1+lm[b]*.9 for a,b in zip(up,lo)])
    for k in range(80):
        t=(k+rng.random())/80;x=t*8;i=min(int(x),7);p=pts[i]*(1-x+i)+pts[i+1]*(x-i);dv=np.array([s*(-.3+1.2*t)+rng.normal(0,.1),-.75+rng.normal(0,.08),.8]);lash(p+np.array([0,0,.004]),dv/np.linalg.norm(dv),(.045+.05*t)*rng.uniform(.8,1.1),.0021,.6)
lashC=add('lashesClosed',co,fa,np.zeros((len(co),2)),lm_)
# the dark between the lips
li=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146];pp=np.array([lm[i] for i in li]);m0=pp.mean(0);pp=m0+(pp-m0)*np.array([1.0,.4,1])-np.array([0,0,.035])
mo=add('mouth',np.vstack([m0-[0,0,.05],pp]),[(0,1+(i+1)%20,1+i) for i in range(20)],np.zeros((21,2)),mat('mouth',(.10,.008,.010),.8))
def hairL(name,yend,count,seed,w=1.25):
    return hair(name,yend,count,seed)
src=open('make.py').read();fn=src[src.index('def hair('):src.index("long=hair(")].replace("range(17)","range(10)").replace("t=i/16;","t=i/9;").replace("n=26","n=NS").replace("rng.uniform(.10,.17)","rng.uniform(.13,.21)").replace("for _ in range(5)","for _ in range(3)")
fn=fn.replace("off*(.35+.65","off*(.7+.3").replace("off=.025","off=.035")
NS=16;exec(fn);hl=hair('hairLong',5.05,330,5);NS=9;exec(fn);hb=hair('hairShort',5.6,280,6)
# unit head: chin -1.05, crown +1.05
chin=lm[152][1];crown=hv[:,1].max();k=2.1/(crown-chin);cy=(crown+chin)/2;print('k',k,cy)
for o in bpy.context.scene.collection.objects:
    if o.type=='MESH':
        for v in o.data.vertices:v.co=((v.co.x)*k,(v.co.y+.25)*k,(v.co.z-cy)*k)
bpy.ops.wm.save_as_mainfile(filepath=HERE+'web.blend')
for m in bpy.data.materials:
    if m.name in('skin','eye','hair'):m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=0
bpy.ops.export_scene.gltf(filepath=HERE+'mitra_raw.glb',export_format='GLB',export_materials='NONE',export_apply=True,export_yup=True,export_normals=True,export_texcoords=True)
if 'pics' in __import__('os').environ:
    s,cam=scene(700,12,4.4,(0,0,0));O={o.name:o for o in bpy.data.objects}
    for nm,yaw,o,l,hide in(('a',.0,4.2,-.5,('headClosed','lashesClosed','hairShort')),('b',.8,3.2,0,('head','lashes','hairLong')),('c',0,1.5,-.1,('head','lashes','hairLong')),('d',2.6,3.2,0,('head','lashes','hairLong'))):
        for q in O.values():q.hide_render=q.name in hide
        dv=Vector((math.sin(yaw),-math.cos(yaw),.02));cam.location=Vector((0,0,l))+dv*20;cam.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=o;shot(HERE+f'e_{nm}.png')
