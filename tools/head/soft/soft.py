import sys,os;sys.path.insert(0,'/tmp/claude-0/s/656385960538/scratchpad/blend');BL='/tmp/claude-0/s/656385960538/scratchpad/blend/';os.chdir(BL)
from style import D as MH_D,warp,lm as LM
src=open('soft/pre.py').read().replace("HERE=BL","").replace("HERE='"+BL+"'","HERE='"+BL+"soft/'").replace("load_from","")
src=src.replace("HERE+'head.blend'","'"+BL+"head.blend'").replace("save('eye.png')","save(HERE+'eye.png')").replace("save('hair.png')","save(HERE+'hair.png')")
cut=src.index("# --- eyes\n")
exec(src[:cut])
VO=V.copy() # the measured head: textures are projected from this one
smile=MH_D('mouth-corner-puller')*.42+MH_D('mouth-retraction')*.12
V1=VO+smile;V=warp(V1,V1)
lm={int(l):(V[i]*w[:,None]).sum(0) for l,i,w in zip(c['L'],c['I'],c['W'])}
body=src[cut:]
# eyeballs follow the bigger eyes
body=body.replace("p=V[sorted({v for q,n in zip(F,G) if n==g for v in q})]","p=VO[sorted({v for q,n in zip(F,G) if n==g for v in q})]").replace("ce=(p.max(0)+p.min(0))/2;R=.147","ce=(p.max(0)+p.min(0))/2;a_,b_=((263,362) if g=='helper-l-eye' else (33,133));e0=(LM(V1,a_)+LM(V1,b_))/2;e1=(lm[a_]+lm[b_])/2;ce=e1+(ce-e0)*np.array([1.17,1.17,1.1]);R=.147*1.17;EYE[g]=(ce,R)")
EYE={}
h0=body.index("# --- hair:");exec(body[:h0].replace("(.045,.105),.55","(.032,.095),.28").replace("(.15 if cu>0","(.02 if cu>0").replace("(.021,","(.021,"))
from build1 import uvof
sm.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value=.3
def headmesh(VV,name,mt):
    ids,f,ft=sub(VO,lambda g,q:g=='body' and all(VO[v][1]>5.6 for v in q));k=[i for i,t in enumerate(ft) if not all(VT[a][1]<.14 and VT[a][0]>.74 for a in t)]
    def ev(W):
        h=mesh('t',W[ids],[f[i] for i in k]);m=h.modifiers.new('s','SUBSURF');m.levels=1;me=bpy.data.meshes.new_from_object(h.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(h);return me
    me=ev(VV);op=ev(VO);uv=me.uv_layers.new(name='uv').data
    for p,po in zip(me.polygons,op.polygons):
        q=[uvof((op.vertices[v].co.x,op.vertices[v].co.z,-op.vertices[v].co.y)) for v in po.vertices]
        if max(a[0] for a in q)-min(a[0] for a in q)>.5:q=[(a[0]+1 if a[0]<.5 else a[0],a[1]) for a in q]
        for l,a in zip(p.loop_indices,q):uv[l].uv=a
        p.use_smooth=True
    me.materials.append(mt);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    vg=o.vertex_groups.new(name='far');vg.add([v.index for v in me.vertices if -v.co.y<.75 or v.co.z>7.45],1,'REPLACE');m=o.modifiers.new('d','DECIMATE');m.ratio=.4;m.vertex_group='far';m.vertex_group_factor=10
    me2=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));o.modifiers.clear();o.data=me2
    tr=BVHTree.FromPolygons([v.co[:] for v in me.vertices],[p.vertices[:] for p in me.polygons]);bad=0
    for v in me2.vertices: # thinning can throw a stray point off the crown
        n_=tr.find_nearest(v.co)
        if n_[3]>.004:v.co=n_[0];bad+=1
    print('line snapped',bad);return o
bpy.data.objects.remove(head);headO=headmesh(V,'head',sm)
smc,b=texmat('skinc','skinc.png',nrm='normal.png',ro='rough.png');b.inputs['Subsurface Weight'].default_value=.3;b.inputs['Subsurface Scale'].default_value=.05;b.inputs['Subsurface Radius'].default_value=(1,.35,.2)
VC=warp(V1+MH_D('eye-left-closure','eye-right-closure')*.92,V1);DC=np.abs(MH_D('eye-left-closure','eye-right-closure')).sum(1)
for g,(ce,R) in EYE.items():
    n=VC-ce;l=np.linalg.norm(n,axis=1);w=(n[:,2]>.03)&(l>.1)&(l<R*1.06)&(DC>1e-4);VC[w]=ce+n[w]/l[w][:,None]*R*1.06
headC=headmesh(VC,'headClosed',smc)
lmC={int(l):(VC[i]*w[:,None]).sum(0) for l,i,w in zip(c['L'],c['I'],c['W'])}
co=[];fa=[]
for up,s in(([133,173,157,158,159,160,161,246,33],-1),([362,398,384,385,386,387,388,466,263],1)):
    pts=np.array([lmC[a] for a in up])
    for k in range(110):
        t=(k+rng.random())/110;x=t*8;i=min(int(x),7);p=pts[i]*(1-x+i)+pts[i+1]*(x-i);dv=np.array([s*(-.3+1.2*t)+rng.normal(0,.08),-.7+rng.normal(0,.06),.8]);lash(p,dv/np.linalg.norm(dv),(.05+.06*t)*rng.uniform(.85,1.1),.0026,.6)
lashC=add('lashesClosed',co,fa,np.zeros((len(co),2)),lm_)
li=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146];pp=np.array([lm[i] for i in li]);m0=pp.mean(0);pp=m0+(pp-m0)*np.array([1,.45,1])-np.array([0,0,.035])
mo=add('mouth',np.vstack([m0-[0,0,.05],pp]),[(0,1+(i+1)%20,1+i) for i in range(20)],np.zeros((21,2)),mat('mouth',(.20,.02,.025),.8))
# --- hair: soft solid locks instead of single strings
me=mesh('q',V[(ids_:=sub(VO,lambda g,q:g=='body' and all(VO[v][1]>5.6 for v in q)))[0]],ids_[1]).data;bpy.data.objects.remove(bpy.data.objects['q']);hv=np.array([(v.co.x,v.co.z,-v.co.y) for v in me.vertices]);tree=BVHTree.FromPolygons([tuple(p) for p in hv],[p.vertices[:] for p in me.polygons])
HW,HH=1024,1024;LAN=8;lw=HW//LAN;im=Image.new('L',(HW,HH));d=ImageDraw.Draw(im);sh=np.zeros((HH,HW),np.float32);yy=np.arange(HH)/HH
for ln in range(LAN):
    e0=rng.uniform(.90,.97);hf=[]
    for y in range(0,HH,4):
        t=y/HH;hw=.44*min(1,.55+t*4)*(1 if t<.45 else max(.0,1-((t-.45)/(e0-.45))**1.8)) if t<e0 else 0;hf.append(hw)
        if hw:d.rectangle((int((ln+.5-hw)*lw),y,int((ln+.5+hw)*lw),y+4),fill=255)
    for k in range(7):
        x=rng.uniform(.1,.9);dr=(.5-x)*rng.uniform(.1,.7);p=[((ln+x+dr*(i/23)**2+.012*math.sin(i*.5+k))*lw,HH*i/23*.97) for i in range(24)];d.line(p,fill=255,width=2)
    n1=gaussian_filter(rng.normal(size=(8,lw)),(1.6,1.5));n2=gaussian_filter(rng.normal(size=(8,lw)),(1.2,7));n=n1/n1.std()*.75+n2/n2.std()*.35
    sh[:,ln*lw:(ln+1)*lw]=np.asarray(Image.fromarray(n.astype(np.float32)).resize((lw,HH),Image.BICUBIC))
al=np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255;v=np.linspace(0,1,HH)[:,None,None]
base=np.array([.068,.025,.014])*(1-sm_(v,.08,.75))+np.array([.27,.095,.044])*sm_(v,.08,.75);C=np.clip(base*np.exp(sh*.26)[...,None],0,1)
Image.fromarray((np.dstack([C**(1/2.2),al])*255).astype(np.uint8)).save(HERE+'hair.png')
hm,b=texmat('hair','hair.png',.42,alpha=True);b.inputs['Specular IOR Level'].default_value=.45
cen=np.array([0,6.75,.25])
def skin(dv,off):
    dv=dv/np.linalg.norm(dv);h=tree.ray_cast(Vector(cen+dv*3),Vector(-dv));p=np.array(h[0]) if h[0] else cen+dv;return cen+dv*(np.linalg.norm(p-cen)+off)
def hair(name,yend,count,seed,NS):
    rng=np.random.default_rng(seed);co=[];fa=[];uv=[];NR=[]
    for k in range(count):
        s=1 if k%2 else -1;q=k/count;lay=rng.random();off=.055+.13*lay
        front=q<.2;az=math.radians(rng.uniform(50,66) if front else rng.uniform(62,180))
        rt=np.clip((math.degrees(az)-50)/130,0,1);tz=1.32-1.85*rt**.75+rng.normal(0,.04);root=np.array([s*rng.uniform(0,.04),1.0,tz]);end=np.array([s*math.sin(az),-.16,math.cos(az)*.95]);pts=[]
        for i in range(10):
            t=i/9;dv=root*(1-t)+end*t;dv[1]+=math.sin(t*math.pi)*(.16 if front else .24);pts.append(skin(dv,off*(.55+.45*min(1,t*2.5))+.05*math.sin(t*math.pi)*(1-abs(rt-.4)))) # lift over the crown
        st=pts[-1].copy();ye=yend+rng.uniform(-.22,.2)*(1 if yend<5.4 else .4);wa=rng.uniform(.09,.15);ph=rng.normal(0,.25)+s*.5+az*1.1;fr=rng.uniform(3.6,4.1);out=np.array([st[0],0,st[2]-.2]);out/=np.linalg.norm(out)
        for i in range(1,NS+1):
            t=i/NS;y=st[1]+(ye-st[1])*t;dd=st[1]-y;pt=st+out*(.16*(1-math.exp(-dd*1.3))+wa*math.sin(dd*fr+ph)*sm_(dd,.15,1.1))+np.array([s*.09*math.cos(dd*fr+ph)*sm_(dd,.15,1.1),y-st[1],(.30 if az<1.6 else -.02)*(1-math.exp(-dd*1.1))])
            if yend>5.4:pt-=out*.16*sm_(dd,.5,1.3) # the short hair curls in
            pts.append(pt)
        pts=np.array(pts)
        for _ in range(3):pts[1:-1]=.25*pts[:-2]+.5*pts[1:-1]+.25*pts[2:]
        n=len(pts);tan=np.gradient(pts,axis=0);tan/=np.linalg.norm(tan,axis=1)[:,None];nr=pts-np.array([0,0,.2]);nr[:,1]=np.clip(pts[:,1]-6.6,0,1)*1.2;nr/=np.linalg.norm(nr,axis=1)[:,None]
        sd=np.cross(tan,nr);sd/=np.linalg.norm(sd,axis=1)[:,None];nr=np.cross(sd,tan);tw=rng.normal(0,.08);w=rng.uniform(.10,.16);ln=rng.integers(0,8);b0=len(co)
        for i in range(n):
            t=i/(n-1);ww=w*(.5+.5*min(1,t*4))*(1-.6*max(0,(t-.7)/.3)**1.5);a_=tw*t;sv=sd[i]*math.cos(a_)+nr[i]*math.sin(a_);co.extend([pts[i]-sv*ww,pts[i]+nr[i]*ww*.16*min(1,t*2.5),pts[i]+sv*ww]);NR.extend([nr[i]-sv*.35,nr[i],nr[i]+sv*.35]);uv.extend([((ln+a)/8,1-t) for a in(.02,.5,.98)])
        for i in range(n-1):
            for a in(0,1):fa.append((b0+3*i+a,b0+3*i+a+1,b0+3*i+4+a,b0+3*i+3+a))
    o=add(name,co,fa,uv,hm);P_=np.array(co);N_=P_-np.array([0,0,.2]);N_[:,1]=np.where(P_[:,1]>6.7,(P_[:,1]-6.7)*1.1,0);N_/=np.linalg.norm(N_,axis=1)[:,None]
    cn=np.array(NR);N_=N_*.8+cn*.2;N_/=np.linalg.norm(N_,axis=1)[:,None];o.data.normals_split_custom_set_from_vertices([(a[0],-a[2],a[1]) for a in N_]);return o
print('line crown',hv[:,1].max(),[skin(np.array([0,1.,z]),0).round(2).tolist() for z in(1.3,.6,0,-.5)]);hl=hair('hairLong',4.95,400,5,16);hb=hair('hairShort',5.6,380,6,10)
chin=lm[152][1];crown=hv[:,1].max();k=2.1/(crown-chin);cy=(crown+chin)/2
for o in bpy.context.scene.collection.objects:
    if o.type=='MESH':
        for v in o.data.vertices:v.co=(v.co.x*k,(v.co.y+.25)*k,(v.co.z-cy)*k)
bpy.ops.wm.save_as_mainfile(filepath=HERE+'web.blend')
bpy.ops.export_scene.gltf(filepath=HERE+'mitra_raw.glb',export_format='GLB',export_materials='NONE',export_apply=True)
s,cam=scene(700,14,4.2,(0,0,0));bpy.data.worlds['w'].node_tree.nodes['Background'].inputs[0].default_value=(.62,.85,.78,1);O={o.name:o for o in bpy.data.objects}
for nm,yaw,o,l,hide in(('a',0,3.7,-.3,('headClosed','lashesClosed','hairShort')),('b',.7,3.3,0,('head','lashes','eyes','hairLong')),('c',0,1.9,-.15,('headClosed','lashesClosed','hairShort'))):
    if len(sys.argv)>1 and nm not in sys.argv[1]:continue
    for q in O.values():q.hide_render=q.name in hide
    dv=Vector((math.sin(yaw),-math.cos(yaw),.02));cam.location=Vector((0,0,l))+dv*20;cam.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=o;shot(HERE+f'e_{nm}.png')
from PIL import Image as I
o=I.new('RGB',(2100,700))
for i,n in enumerate('abc'):o.paste(I.open(HERE+f'e_{n}.png').convert('RGB'),(i*700,0))
o.save(HERE+'e.png')
