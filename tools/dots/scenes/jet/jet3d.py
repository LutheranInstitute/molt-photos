# ORIGIN "Private Client" light jet, built from the game's rear-view proportions (drawJet in origin/game/index.html):
# fuselage r .30 x .27, wings to ±1.55 with tips .18-.26 low, over-the-wing pods at ±.62 (r .15x.12, .12 above),
# T-tail fin to .78 with stabiliser ±.42, v| check on the fin. Length is added for a side / three-quarter view.
import numpy as np, sys, json
from PIL import Image, ImageDraw
SS=3; Wd,Ht=1400,1000
yaw=np.radians(float(sys.argv[1]) if len(sys.argv)>1 else 32); el=np.radians(float(sys.argv[2]) if len(sys.argv)>2 else 14)
# coords: x forward (nose +), y up, z right wing
def fus_r(x):  # fuselage profile along x in [-1.9, 1.7]
    if x>1.0: t=(x-1.0)/0.7; return np.sqrt(max(0,1-t*t))*1.0
    if x<-0.9: t=(-0.9-x)/1.0; return max(0.18,1-0.82*t)
    return 1.0
polys=[]  # (pts3d Nx3, part)
def loft(xs, rfun, cy, cz, ry, rz, part, nseg=28, yoff=lambda x:0):
    th=np.linspace(0,2*np.pi,nseg+1)
    for a,b in zip(xs[:-1],xs[1:]):
        ra,rb=rfun(a),rfun(b)
        for t0,t1 in zip(th[:-1],th[1:]):
            P=[(a,cy+yoff(a)+ry*ra*np.sin(t0),cz+rz*ra*np.cos(t0)),(a,cy+yoff(a)+ry*ra*np.sin(t1),cz+rz*ra*np.cos(t1)),
               (b,cy+yoff(b)+ry*rb*np.sin(t1),cz+rz*rb*np.cos(t1)),(b,cy+yoff(b)+ry*rb*np.sin(t0),cz+rz*rb*np.cos(t0))]
            polys.append((np.array(P),part))
xs=np.r_[np.linspace(-1.9,1.0,16),np.linspace(1.0,1.7,10)]
loft(xs,fus_r,0,0,.27,.30,'fus',yoff=lambda x:(0.10*((-0.9-x)/1.0) if x<-0.9 else 0))
# wings: slab, root chord at x in [-.55,.25], tip at x [-.75,-.45], tips lower (y -.20)
def slab(pts,th,part):
    pts=np.array(pts,float); top=pts.copy(); bot=pts.copy(); bot[:,1]-=th
    polys.append((top,part)); polys.append((bot[::-1],part))
    n=len(pts)
    for i in range(n):
        j=(i+1)%n; polys.append((np.array([top[i],top[j],bot[j],bot[i]]),part))
for s in (1,-1):
    slab([(.25,-.12,s*.25),(-.45,-.12,s*1.55),(-.75,-.12,s*1.55),(-.55,-.12,s*.25)][::s],0.05,'wing')
    # winglet-ish tip edge
    # over-the-wing pod: centre z=±.62, y=+.12 above wing top, from x -.75 to -.05
    pr=lambda x: (0.75+0.25*np.sqrt(max(0,1-((x+0.4)/0.35)**2)))
    loft(np.linspace(-0.78,-0.05,10),pr,0.08,s*.62,.12,.15,'pod',nseg=20)
    slab([(-.35,.0,s*.60),(-.6,.0,s*.60),(-.6,-.1,s*.60),(-.35,-.1,s*.60)],0.0,'pod')
    # horizontal stabiliser on top of the fin
    slab([(-1.55,.80,0),(-1.85,.80,s*.42),(-2.05,.80,s*.42),(-2.0,.80,0)][::s],0.035,'stab')
# vertical fin (swept), thin slab in x-y at z=0
fin=[(-1.35,.22,0),(-1.85,.80,0),(-2.05,.80,0),(-1.95,.18,0)]
f=np.array(fin,float); a=f.copy(); a[:,2]=.03; b=f.copy(); b[:,2]=-.03
polys.append((a,'fin')); polys.append((b[::-1],'fin'))
for i in range(4):
    j=(i+1)%4; polys.append((np.array([a[i],a[j],b[j],b[i]]),'fin'))
# camera
cy_,sy_=np.cos(yaw),np.sin(yaw); ce,se=np.cos(el),np.sin(el)
def cam(p):
    x,y,z=p[...,0],p[...,1],p[...,2]
    X= x*cy_ + z*sy_; Z=-x*sy_ + z*cy_          # yaw about y: view from the left side (z negative is left wing? we look from -z)
    Y= y*ce - Z*se; D= y*se + Z*ce
    return np.stack([X,Y,D],-1)
light=np.array([0.35,0.85,-0.4]); light/=np.linalg.norm(light)
items=[]
for P,part in polys:
    C=cam(P); n=np.cross(P[1]-P[0],P[2]-P[0]) if len(P)>2 else np.zeros(3)
    if np.linalg.norm(n)<1e-9:
        n=np.cross(P[2]-P[0],P[3]-P[0]) if len(P)>3 else np.array([0,1,0.])
    n=n/ (np.linalg.norm(n)+1e-9)
    nc=cam(n[None])[0]
    if nc[2]>0: n=-n; nc=-nc   # face the viewer (two-sided)
    sh=0.25+0.75*max(0,float(n@light))
    items.append((C[:,2].mean(),C,sh,part))
items.sort(key=lambda t:-t[0])  # far first (larger D = farther)
allc=np.concatenate([c for _,c,_,_ in items]); mn=allc[:,:2].min(0); mx=allc[:,:2].max(0)
sc=min((Wd-100)/(mx[0]-mn[0]),(Ht-100)/(mx[1]-mn[1]))
im=Image.new('L',(Wd*SS,Ht*SS),0); idim=Image.new('I',(Wd*SS,Ht*SS),0)
d=ImageDraw.Draw(im); di=ImageDraw.Draw(idim)
pid={'fus':1,'wing':2,'pod':3,'stab':4,'fin':5}
for k,(_,C,sh,part) in enumerate(items):
    pts=[((x-mn[0])*sc*SS+50*SS,(mx[1]-y)*sc*SS+50*SS) for x,y,_ in C]
    d.polygon(pts,fill=int(40+215*sh)); di.polygon(pts,fill=pid[part]*1000+ (k if part in('wing','stab','fin') else 0)//1)
im.save('jet_shade_ss.png'); 
np.save('jet_part.npy',np.asarray(idim)//1000)
print(sc)
# --- v| check on the fin, part-boundary lines, climb attitude, crop ---
from scipy import ndimage
def to_px(p):
    C=cam(np.array(p,float)[None])[0]; return ((C[0]-mn[0])*sc*SS+50*SS,(mx[1]-C[1])*sc*SS+50*SS)
LW=int(float(sys.argv[3]) if len(sys.argv)>3 else 14)
d.line([to_px((-1.86,.52,0)),to_px((-1.80,.30,0)),to_px((-1.74,.52,0))],fill=0,width=LW,joint='curve')
d.line([to_px((-1.66,.53,0)),to_px((-1.66,.28,0))],fill=0,width=LW)
part=np.asarray(idim)//1000
edge=(ndimage.grey_dilation(part,3)!=ndimage.grey_erosion(part,3))&(part>0)
edge=ndimage.binary_dilation(edge,iterations=int(sys.argv[4]) if len(sys.argv)>4 else 3)
a=np.asarray(im).copy(); a[edge&(ndimage.grey_erosion(part,7)>0)]=0
out=Image.fromarray(a).rotate(float(sys.argv[5]) if len(sys.argv)>5 else 18,resample=Image.BICUBIC,expand=True)
bb=out.getbbox(); out=out.crop((bb[0]-20,bb[1]-20,bb[2]+20,bb[3]+20)).resize(((bb[2]-bb[0]+40)//SS,(bb[3]-bb[1]+40)//SS),Image.LANCZOS)
out.save('jet_src.png'); print(out.size)
