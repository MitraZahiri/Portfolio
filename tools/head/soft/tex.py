from common import *
import os,sys
CL='closed' in sys.argv
import cv2
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt as edt
from scipy.spatial.transform import Rotation as Ro
from scipy.spatial import cKDTree
rng=np.random.default_rng(4);SM=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
P=np.load('../photo.npy')*700;pose=np.load('../pose.npy');Rm=Ro.from_euler('xyz',pose[1:4]).as_matrix()
X0,Y0,X1,Y1=215,80,455,380;Z=8;W,H=(X1-X0)*Z,(Y1-Y0)*Z
im=Image.open('../../mitra.png').convert('RGB').crop((X0,Y0,X1,Y1)).resize((W,H),Image.BICUBIC)
if os.path.exists('../up4.png'):
    u=Image.open('../up4.png').convert('RGB');big=im.copy();big.paste(u.resize((240*Z,290*Z),Image.LANCZOS),((220-X0)*Z,(85-Y0)*Z));im=Image.blend(im,big,.8)
q=lambda ids:[((P[i,0]-X0)*Z,(P[i,1]-Y0)*Z) for i in ids]
OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
ER=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7];EL=[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]
LO=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]
BR=[70,63,105,66,107,55,65,52,53,46];BL=[300,293,334,296,336,285,295,282,283,276]
def pm(ids,grow=0):
    m=Image.new('L',(W,H));ImageDraw.Draw(m).polygon(q(ids),fill=255);a=np.asarray(m)>0
    return a if not grow else (edt(~a)<grow*Z)
lin=lambda a:(np.asarray(a,np.float32)/255)**2.2
A=lin(im)
# --- even out the studio light, leaving brows, eyes and lips alone
oval=pm(OVAL);feat=pm(BR,3)|pm(BL,3)|pm(ER,6)|pm(EL,6)|pm(LO,3)
sk=oval&(edt(oval)>7*Z)&~feat;k=Z*13
small=lambda a:a[::8,::8]
s8=small(sk).astype(np.float32);L=small(A.mean(-1));lo=gaussian_filter(L*s8,k/8)/np.maximum(gaussian_filter(s8,k/8),1e-3);mean=L[s8>0].mean()
cen=sk.copy();cen[:, :int(.25*W)]=0;cen[:,int(.68*W):]=0;tone=np.median(A[cen],0)
g=[]
for i in range(3):
    lo=gaussian_filter(small(A[...,i])*s8,k/8)/np.maximum(gaussian_filter(s8,k/8),1e-3);gg=np.clip((tone[i]/np.maximum(lo,.01))**.88,.6,3.0).astype(np.float32);g.append(np.asarray(Image.fromarray(gg).resize((W,H),Image.BICUBIC)))
A=A*np.stack(g,-1)
print("skin",(tone**(1/2.2)*255).round())
B=np.clip(A,0,1).astype(np.float32)**(1/2.2)
# clean skin: everything that isn't a feature is blended from the clear skin around it
NO=[98,97,2,326,327,294,278,344,440,275,4,45,220,115,48,64]
keep_=pm(BR,2.2)|pm(BL,2.2)|pm(ER,2.4)|pm(EL,2.4)|pm(LO,.6)
stain=pm(LO,5)|pm(ER,6)|pm(EL,6)|keep_
ok_=(oval&(edt(oval)>7*Z)&~stain).astype(np.float32);dn=lambda a:cv2.resize(a.astype(np.float32),(W//4,H//4),interpolation=cv2.INTER_AREA)
o4=dn(ok_);b4=dn(B);acc=np.zeros_like(b4);aw=np.zeros_like(o4)
for sg in(6,14,34):
    n_=gaussian_filter(o4,sg);c_=np.stack([gaussian_filter(b4[...,i]*o4,sg) for i in range(3)],-1)/np.maximum(n_,1e-4)[...,None];w_=(1-aw)*np.clip(n_*3,0,1);acc+=c_*w_[...,None];aw+=w_
acc+=(1-aw)[...,None]*(tone**(1/2.2));clean=cv2.resize(acc,(W,H),interpolation=cv2.INTER_CUBIC)
ne=gaussian_filter((pm(ER,8)|pm(EL,8)).astype(np.float32)[::4,::4],Z);ne=cv2.resize(ne,(W,H))[...,None]*.75;clean=clean*(1-ne)+ne*(tone**(1/2.2))*np.array([1.0,.97,.96])
d_=B-np.stack([gaussian_filter(B[...,i],Z*2.2) for i in range(3)],-1)
kf=gaussian_filter((pm(BR,1.2)|pm(BL,1.2)|pm(LO,.2)).astype(np.float32),Z*.8)
yy_=np.arange(H)[:,None]/Z+Y0;xx_=np.arange(W)[None]/Z+X0
for i in(98,327,97,326):kf=np.maximum(kf,.8*np.exp(-(((xx_-P[i,0])/5)**2+((yy_-P[i,1])/2.6)**2)))
B=clean*(1-kf[...,None])+B*kf[...,None]
for nx,ny,ax,ay,ro in((305,248.6,4.2,1.7,.25),(331.7,248.2,5.0,1.8,-.12)):
    dx,dy=xx_-nx,yy_-ny;u_,v_=dx*np.cos(ro)+dy*np.sin(ro),dy*np.cos(ro)-dx*np.sin(ro);nn=.8*np.exp(-((u_/ax)**2+(v_/ay)**2)**1.4)[...,None];B=B*(1-nn)+nn*np.array([.36,.17,.14])
lp=gaussian_filter(pm(LO,.4).astype(np.float32),Z*.35)[...,None]
B=B*(1-lp)+lp*(.45*B+.55*np.array([.80,.27,.27]))
new=np.array([228,176,152])/255.;old=tone**(1/2.2);kk=new/old;B=B*(kk*(1-lp)+lp*1.0);tone=new**2.2;A=np.clip(B,0,1)**2.2
# --- the eye opening becomes lid rim (the eyeball is its own mesh)
for ids in(ER,EL):
    m=gaussian_filter(pm(ids,1.0).astype(np.float32),Z*.5)[...,None]
    yy=np.mean([P[i,1] for i in ids]);up=SM(np.arange(H)/Z+Y0,yy-1.5,yy+2.5)[:,None,None]
    A=A*(1-m)+m*((1-up)*np.array([.012,.006,.006])+up*np.array([.33,.12,.09]))
if CL: # eyes shut: a smooth lid down to a fine liner
    CR=([173,157,158,159,160,161,246,33,226,113,225,224,223,222,221,189,133],[398,384,385,386,387,388,466,263,446,342,445,444,443,442,441,413,362])
    for ids,eye in zip(CR,(ER,EL)):
        m=pm(ids)|pm(eye);m=gaussian_filter((edt(~m)<.6*Z).astype(np.float32),Z*.9)[...,None];ref=np.median(A[pm(ids)&~pm(eye,2.5)],0);A=A*(1-m)+m*(ref*.55+tone*.45)*np.array([.93,.86,.84])
# --- redraw at full resolution: liner, brow hairs
ov=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(ov);S2=Z*2
xy=lambda p:((p[0]-X0)*S2,(p[1]-Y0)*S2)
def spline(p,n=80):
    from scipy.interpolate import PchipInterpolator,CubicSpline
    p=np.array(p,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];t/=t[-1];return CubicSpline(t,p)(np.linspace(0,1,n))
for up,wing in(([173,157,158,159,160,161,246,33],(247.7,198.3)),([398,384,385,386,387,388,466,263],(414.5,198.0))):
    c=spline([P[i,:2] for i in up]);n=len(c)
    for i in range(n-1):
        r=(.25+1.15*(i/n)**1.2)*S2*(.3 if CL else 1);x,y=xy(c[i]-[0,.35*(i/n)]);d.ellipse((x-r,y-r,x+r,y+r),fill=235)
    e=c[-1];w=np.array(wing);b=c[int(n*.8)]
    d.polygon([xy(b+[0,-.9]),xy((b+w)/2+[0,-.1]),xy(w),xy(e*.45+w*.55+[0,1.3]),xy(e+[0,1.6])],fill=235)
ln=gaussian_filter(np.asarray(ov.resize((W,H),Image.LANCZOS),np.float32)/255,1.6)[...,None];A=A*(1-ln)+ln*np.array([.010,.006,.006])
hb=Image.new('L',(W,H));d=ImageDraw.Draw(hb)
for up,dn,s in(([107,66,105,63,70],[55,65,52,53,46],-1),([336,296,334,293,300],[285,295,282,283,276],1)):
    U=spline([P[i,:2] for i in up]);D=spline([P[i,:2] for i in dn])
    for _ in range(420):
        t=rng.random()**.9;i=int(t*78);v=rng.random()**1.0;p=U[i]*(1-v)+D[i]*v+rng.normal(0,.35,2)
        ang=np.radians(80-72*min(1,t*1.5)+(v-.5)*-25+rng.normal(0,7));ln_=rng.uniform(4.5,8.5)*(1-.35*t);tip=p+np.array([s*math.cos(ang),-math.sin(ang)*(1 if v>.35 else .1)])*ln_
        mid=(p+tip)/2+[0,-.5];g=lambda p:((p[0]-X0)*Z,(p[1]-Y0)*Z)
        d.line([g(p),g(mid)],fill=int(rng.uniform(90,190)),width=3);d.line([g(mid),g(tip)],fill=int(rng.uniform(60,140)),width=2)
h=gaussian_filter(np.asarray(hb,np.float32)/255,.7)[...,None]*.6;A=A*(1-h)+h*np.array([.03,.014,.011])
Image.fromarray((np.clip(A,0,1)**(1/2.2)*255).astype(np.uint8)).save('painted.png')
# --- to UV
Pos=np.load('../Position.npy');Nor=np.load('../Normal.npy')[...,:3];val=Pos[...,3]>.5;X=Pos[...,:3]
pr=pose[0]*(X.reshape(-1,3)@Rm.T);px=(pr[:,0]+pose[4]).reshape(val.shape);py=-(pr[:,1]+pose[5]).reshape(val.shape)
face=(Nor@Rm.T)[...,2];cx=(px-X0)*Z-.5;cy=(py-Y0)*Z-.5
C=np.stack([map_coordinates(A[...,i],[cy,cx],order=1,mode='nearest') for i in range(3)],-1).astype(np.float32)
do=edt(oval)/Z;wt=map_coordinates(do.astype(np.float32),[cy,cx],order=1,mode='constant')
w=SM(wt,3.5,15)*SM(face,.3,.62)*val*(X[...,2]>.5)
# skin tone carried round the sides
C0=C*w[...,None];wf=w.copy();acc=np.zeros_like(C);aw=np.zeros_like(w)
for sg in(6,18,50,120):
    b=np.stack([gaussian_filter(C0[...,i],sg) for i in range(3)],-1);bw=gaussian_filter(wf,sg);r=(1-np.clip(aw,0,1));acc+=(b/np.maximum(bw,1e-5)[...,None])*(np.clip(bw*4,0,1)*r)[...,None];aw+=np.clip(bw*4,0,1)*r
aw=np.clip(aw,0,1)[...,None];fill=acc+(1-aw)*tone;fill=fill*.6+tone*.4
T=C*w[...,None]+fill*(1-w[...,None])
# --- pores and mottling, seamless because they live in 3D
pts=X[val][::1];n=140000;seed=X[val][rng.integers(0,val.sum(),n)]
d1,_=cKDTree(seed).query(pts,k=2,workers=4);cell=np.zeros(val.shape,np.float32);e=(d1[:,1]-d1[:,0]);cell[val]=np.clip(e/np.percentile(e,80),0,1)
mott=sum(gaussian_filter(rng.normal(size=val.shape).astype(np.float32),s)*s*a for s,a in((2.5,.5),(9,.8),(30,1)))
lipw=map_coordinates(gaussian_filter(pm(LO).astype(np.float32),Z*.4),[cy,cx],order=1)*(face>0)*(X[...,2]>.6)
skin=1-lipw
T*=(1+(cell-.6)*.02*skin+mott*.012*skin)[...,None]
for sx in(-1,1):
    q_=np.array([sx*.44,6.42,1.02]);bl=np.exp(-(((X-q_)*np.array([1,1.25,.6]))**2).sum(-1)/.21**2)*.30*skin;T=T*(1-bl[...,None])+T*bl[...,None]*np.array([1.05,.62,.60])
bl=np.exp(-((X-np.array([0,6.5,1.55]))**2).sum(-1)/.13**2)*.16;T=T*(1-bl[...,None]*np.array([0,.3,.3]))
# --- scalp under the hair
th=np.degrees(np.abs(np.arctan2(X[...,0],X[...,2]-.35)));hl=np.interp(th,[0,18,38,55,70,84,96,180],[7.36,7.34,7.22,7.0,6.8,6.55,6.1,5.75])
fz=gaussian_filter(rng.normal(size=(2048,2048)).astype(np.float32),(30,1.0))*5.5
sc=SM(X[...,1]-hl+fz*.012,-.10,.12)[...,None];st=np.clip(.5+fz*.5,0,1)[...,None];T=T*(1-sc)+sc*(np.array([.020,.009,.006])*(1-st)+st*np.array([.075,.028,.014]))
# dark behind the lips and in the nostrils' depth stays from the photo
T[~val]=tone
Image.fromarray((np.clip(T,0,1)**(1/2.2)*255).astype(np.uint8)[::-1]).save('skinc.png' if CL else 'skin.png')
if CL:sys.exit()
# height -> tangent normal map
hgt=cell*.10*skin+mott*.03+.5*lipw*gaussian_filter(rng.normal(size=val.shape).astype(np.float32),(14,1.8))*14*.35
hgt=hgt*(1-sc[...,0])+sc[...,0]*fz*.8;hgt=gaussian_filter(hgt,.7);gy,gx=np.gradient(hgt);st=1.5
N=np.stack([-gx*st,-gy*st,np.ones_like(gx)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
Image.fromarray(((N*.5+.5)*255).astype(np.uint8)[::-1]).save('normal.png')
ro=np.clip(.52+mott*.04-.14*lipw-.05*SM(cell,.5,1),.2,1)*(1-sc[...,0])+.6*sc[...,0]
Image.fromarray((ro*255).astype(np.uint8)[::-1]).save('rough.png')
Image.open('skin.png').resize((900,900)).save('skin_s.png');Image.open('painted.png').resize((960,1200)).save('painted_s.png')
