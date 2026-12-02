# usage: seg.py ae-logo-picasso.png   (source: LutheranInstitute/ae-dude, picasso/ae-logo-picasso.png)
import numpy as np, sys
from PIL import Image
from scipy import ndimage
a=np.asarray(Image.open(sys.argv[1] if len(sys.argv)>1 else 'ae-logo-picasso.png').convert('RGB')).astype(float)/255
a=a[85:1355,85:970]          # inside the frame
lum=a.mean(2); blue=(a[:,:,2]-a[:,:,0])>0.1
line=(lum<0.45)&~blue
np.save('line.npy',line)
cl=ndimage.binary_dilation(line,iterations=4)
lab,n=ndimage.label(~cl)
sizes=ndimage.sum(np.ones_like(lab),lab,range(n+1))
print(n)
# components touching top/left/right border
edge=set(np.unique(np.r_[lab[0],lab[:,0],lab[:,-1]]))-{0}
print('edge',edge,[sizes[e] for e in edge])
rng=np.random.default_rng(1);pal=rng.integers(60,255,(n+1,3));pal[0]=0
for e in edge: pal[e]=[30,30,30]
im=pal[lab].astype(np.uint8)
big=[(i,int(sizes[i]),tuple(np.round(ndimage.center_of_mass(lab==i)).astype(int))) for i in range(1,n+1) if sizes[i]>300]
for b in big: print(b)
Image.fromarray(im).save('seg.png'); np.save('lab.npy',lab)
