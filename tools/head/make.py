# eyes, lashes and hair around the fitted head, then test renders
import sys;from common import *
from mathutils.bvhtree import BVHTree
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter
import os
HERE=os.getcwd()+'/'
rng=np.random.default_rng(11)
V=np.load('w1.npy');c=np.load('corr.npz');lm={int(l):(V[i]*w[:,None]).sum(0) for l,i,w in zip(c['L'],c['I'],c['W'])}
bpy.ops.wm.open_mainfile(filepath=HERE+'head.blend');head=bpy.data.objects['head']
for o in list(bpy.data.objects):
    if o!=head:bpy.data.objects.remove(o)
hv=np.array([(v.co.x,v.co.z,-v.co.y) for v in head.data.vertices]);tree=BVHTree.FromPolygons([tuple(p) for p in hv],[p.vertices[:] for p in head.data.polygons])
def texmat(name,col,rough=.5,nrm=None,ro=None,alpha=False):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=rough
    def t(f,data=0):
        x=n.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(HERE+f);x.image.colorspace_settings.name='Non-Color' if data else 'sRGB';return x
    a=t(col);n.links.new(a.outputs[0],b.inputs['Base Color'])
    if alpha:n.links.new(a.outputs[1],b.inputs['Alpha'])
    if ro:n.links.new(t(ro,1).outputs[0],b.inputs['Roughness'])
    if nrm:
        k=n.nodes.new('ShaderNodeNormalMap');k.inputs['Strength'].default_value=.5;n.links.new(t(nrm,1).outputs[0],k.inputs['Color']);n.links.new(k.outputs[0],b.inputs['Normal'])
    return m,b
def add(name,co,faces,uvs,mt):
    me=bpy.data.meshes.new(name);me.from_pydata([(p[0],-p[2],p[1]) for p in co],[],faces);l=me.uv_layers.new(name='uv').data
    vi=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',vi);l.foreach_set('uv',np.asarray(uvs,np.float32)[vi].ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.materials.append(mt);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
sm,b=texmat('skin','skin.png',nrm='normal.png',ro='rough.png');b.inputs['Subsurface Weight'].default_value=.18;b.inputs['Subsurface Radius'].default_value=(1,.35,.2);b.inputs['Subsurface Scale'].default_value=.05
head.data.materials.clear();head.data.materials.append(sm)
# --- eyes
S=1024;yy,xx=np.mgrid[0:S,0:S];X=(xx+.5)/S*2-1;Y=1-(yy+.5)/S*2;r=np.hypot(X,Y);a=np.arctan2(Y,X);IR=.43
nz=gaussian_filter(rng.normal(size=(720,64)),(1.0,5),mode='wrap');nz/=nz.std();f=nz[((a/np.pi+1)/2*719.9).astype(int),np.clip(r/IR*63,0,63).astype(int)]
sm_=lambda x,p,q:(lambda t:t*t*(3-2*t))(np.clip((x-p)/(q-p),0,1))
iris=np.array([.040,.015,.007])*(1+.35*f)[...,None]*(1.7-1.0*sm_(r/IR,.4,.95))[...,None];iris=iris*(1-sm_(r/IR,.84,1.0)*.85)[...,None]
pup=sm_(r/IR,.40,.45)[...,None];iris=iris*pup+.002*(1-pup);scl=np.array([.72,.66,.62])*(1-.35*sm_(r,.55,1))[...,None]*np.array([1,1,1]);scl[...,1:]*=(1-.12*sm_(np.abs(X),.45,.95))[...,None]
e=sm_(r/IR,.95,1.05)[...,None];E=np.clip(iris*(1-e)+scl*e,0,1);Image.fromarray((E**(1/2.2)*255).astype(np.uint8)).save('eye.png')
em,b=texmat('eye','eye.png',.06);b.inputs['Coat Weight'].default_value=1;b.inputs['Coat Roughness'].default_value=.02
co=[];fa=[];uv=[]
for g in('helper-l-eye','helper-r-eye'):
    p=V[sorted({v for q,n in zip(F,G) if n==g for v in q})];ce=(p.max(0)+p.min(0))/2;R=.147;b0=len(co);U,W=40,24
    print(g,ce.round(3))
    for j in range(W+1):
        t=j/W*math.pi*.62
        for i in range(U):
            q=i/U*2*math.pi;x,y,z=math.sin(t)*math.cos(q),math.sin(t)*math.sin(q),math.cos(t);bulge=1+.035*max(0,1-(math.sin(t)/.46)**2) if t<1.5 else 1
            k=min(1,t/(math.pi/2));co.append(ce+np.array([x,y,z*bulge])*R);uv.append((.5+.5*math.sin(min(t,1.57))*math.cos(q)*.995,.5+.5*math.sin(min(t,1.57))*math.sin(q)*.995))
    fa+=[(b0+j*U+i,b0+(j+1)*U+i,b0+(j+1)*U+(i+1)%U,b0+j*U+(i+1)%U) for j in range(W) for i in range(U)]
eyes=add('eyes',co,fa,uv,em)
# --- lashes: single tapered hairs rooted on the lid rim
lm_=mat('lash',(.008,.005,.005),.6);co=[];fa=[]
def lash(root,dirv,L,w,curl):
    side=np.cross(dirv,[0,1,0]);side/=np.linalg.norm(side);b0=len(co);n=5
    for i in range(n+1):
        t=i/n;p=root+dirv*L*t+np.array([0,1,0])*curl*L*t*t;ww=w*(1-t*.92)
        co.extend([p-side*ww,p+side*ww])
    fa.extend([(b0+2*i,b0+2*i+1,b0+2*i+3,b0+2*i+2) for i in range(n)])
for up,lo,s in(([133,173,157,158,159,160,161,246,33],[155,154,153,145,144,163,7],-1),([362,398,384,385,386,387,388,466,263],[382,381,380,374,373,390,249],1)):
    for ids,n,LL,cu in((up,95,(.045,.105),.55),(lo,26,(.014,.026),-.5)):
        pts=np.array([lm[i] for i in ids])
        for k in range(n):
            t=(k+rng.random())/n;x=t*(len(ids)-1);i=min(int(x),len(ids)-2);p=pts[i]*(1-x+i)+pts[i+1]*(x-i)
            d=np.array([s*(-.35+1.35*t)+rng.normal(0,.12),(.15 if cu>0 else -.45)+rng.normal(0,.08),1.0]);d/=np.linalg.norm(d)
            lash(p+np.array([0,0,-.004]),d,(LL[0]+(LL[1]-LL[0])*t**.8)*rng.uniform(.75,1.1),.0021,cu)
lash_=add('lashes',co,fa,np.zeros((len(co),2)),lm_)
# --- hair: ribbons that leave the middle parting, hug the skull, then hang in waves
HW,HH=1024,1024;alpha=np.zeros((HH,HW),np.float32);col=np.zeros((HH,HW,3),np.float32);im=Image.new('L',(HW,HH));d=ImageDraw.Draw(im);sh=Image.new('L',(HW,HH),110);ds=ImageDraw.Draw(sh);LAN=8;lw=HW//LAN
for ln in range(LAN):
    for k in range(120 if ln<6 else 30):
        x=rng.normal(.5,.19);x=min(.95,max(.05,x));e0=rng.uniform(-.05,.0);e1=rng.uniform(.72,1.02);dr=rng.normal(0,.09);ph=rng.uniform(0,6);p=[]
        for i in range(24):
            t=i/23;p.append(((ln+min(.97,max(.03,x+dr*t+.02*math.sin(ph+t*5))))*lw,(e0+(e1-e0)*t)*HH))
        w=int(rng.integers(1,5));d.line(p,fill=255,width=w);ds.line(p,fill=int(np.clip(rng.normal(120,42),25,235)),width=w)
al=np.asarray(im.filter(ImageFilter.GaussianBlur(.8)),np.float32)/255;s_=np.asarray(sh,np.float32)/255
v=np.linspace(0,1,HH)[:,None,None];base=np.array([.034,.0125,.007])*(1-sm_(v,.1,.7))+np.array([.20,.062,.025])*sm_(v,.1,.7)
C=base*(.35+1.35*s_)[...,None];C=np.clip(C,0,1)
Image.fromarray((np.dstack([C**(1/2.2),al])*255).astype(np.uint8)).save('hair.png')
hm,b=texmat('hair','hair.png',.5,alpha=True);b.inputs['Specular IOR Level'].default_value=.25;hm.surface_render_method='DITHERED'
cen=np.array([0,6.75,.25])
def skin(dv,off):
    dv=dv/np.linalg.norm(dv);h=tree.ray_cast(Vector(cen+dv*3),Vector(-dv));p=np.array(h[0]) if h[0] else cen+dv;return cen+dv*(np.linalg.norm(p-cen)+off)
def hair(name,yend,count,seed):
    rng=np.random.default_rng(seed);co=[];fa=[];uv=[]
    for k in range(count):
        s=1 if k%2 else -1;q=k/count;lay=rng.random();off=.025+.13*lay
        az=math.radians(rng.uniform(58,180) if k>count*.18 else rng.uniform(56,72))
        # root on the parting, further back for the strands that fall behind
        rt=np.clip((math.degrees(az)-56)/124,0,1);tz=1.12-1.6*rt**.8+rng.normal(0,.05);root=np.array([s*rng.uniform(.0,.05),1.0,tz])
        end=np.array([s*math.sin(az),-.10,math.cos(az)*.95+.0]);pts=[]
        for i in range(17):
            t=i/16;dv=root*(1-t)+end*t;dv[1]+=math.sin(t*math.pi)*.18;pts.append(skin(dv,off*(.35+.65*min(1,t*2.2))))
        p=pts[-1];ye=yend+rng.uniform(-.28,.22)*(1 if yend<5 else .5);wa=rng.uniform(.07,.15);ph=rng.normal(0,.35)+s*.6+az*1.3;fr=rng.uniform(3.3,3.9);n=26;st=p.copy();out=np.array([p[0],0,p[2]-.2]);out/=np.linalg.norm(out)
        for i in range(1,n+1):
            t=i/n;y=st[1]+(ye-st[1])*t;dd=st[1]-y;g=1-math.exp(-dd*1.1);pt=st+out*(.10*g+wa*math.sin(dd*fr+ph)*sm_(dd,.3,1.6))+np.array([0,y-st[1],0]);pt+=np.array([s*.07*math.cos(dd*fr+ph)*sm_(dd,.3,1.6),0,(.22*g if az<1.6 else -.02*g)]);pts.append(pt)
        pts=np.array(pts);
        for _ in range(5):pts[1:-1]=.25*pts[:-2]+.5*pts[1:-1]+.25*pts[2:]
        n=len(pts);tan=np.gradient(pts,axis=0);tan/=np.linalg.norm(tan,axis=1)[:,None];nr=pts-np.array([0,0,.2]);nr[:,1]=np.clip(pts[:,1]-6.6,0,1)*1.2;nr/=np.linalg.norm(nr,axis=1)[:,None]
        sd=np.cross(tan,nr);sd/=np.linalg.norm(sd,axis=1)[:,None];nr=np.cross(sd,tan);tw=rng.normal(0,.35);w=rng.uniform(.10,.17);ln=rng.integers(0,8) if lay>.75 else rng.integers(0,6);b0=len(co)
        for i in range(n):
            t=i/(n-1);ww=w*(.45+.55*min(1,t*4))*(1-.45*max(0,(t-.7)/.3));q=tw*t;sv=sd[i]*math.cos(q)+nr[i]*math.sin(q)
            co.extend([pts[i]-sv*ww,pts[i]+nr[i]*ww*.22,pts[i]+sv*ww]);uv.extend([((ln+a)/8,1-t) for a in(.02,.5,.98)])
        for i in range(n-1):
            for a in(0,1):fa.append((b0+3*i+a,b0+3*i+a+1,b0+3*i+4+a,b0+3*i+3+a))
    return add(name,co,fa,uv,hm)
long=hair('hairLong',4.0,440,5);bob=hair('hairShort',5.55,380,6);bob.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=HERE+'mitra.blend')
def studio(res=900,smp=24):
    s,cam=scene(res,smp,3.9,(0,0,5.95));return s,cam
if __name__=='__main__':
    s,cam=studio(800,20)
    for nm,yaw,o,l in(('a',0,3.9,5.95),('b',-.75,3.9,5.95),('c',0,1.5,6.55)):
        if len(sys.argv)>1 and nm not in sys.argv[1]:continue
        dv=Vector((math.sin(yaw),-math.cos(yaw),.02));cam.location=Vector((0,0,l))+dv*20;cam.rotation_euler=(-dv).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=o;shot(HERE+f'k_{nm}.png')
