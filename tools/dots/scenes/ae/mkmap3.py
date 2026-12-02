# usage: mkmap3.py TARGET_WIDTH_PX LINE_GAP [TONE_JSON] [OUT]   (reads lab.npy + line.npy written by seg.py)
import numpy as np, json, sys, os
from scipy import ndimage
from skimage.morphology import skeletonize
L=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','lattice.json'))); P,Q=L['px'],L['py']
lab=np.load('lab.npy'); line=np.load('line.npy')
H,W=lab.shape
TONE={4:'#',18:'#',25:'#',29:'#',27:'.',26:'.',30:'.',24:'.',7:'.',8:'.',14:'.',16:'.',19:'.',21:' '}
TONE.update(json.loads(sys.argv[3]) if len(sys.argv)>3 else {})
TONE={int(k):v for k,v in TONE.items()}
subj=np.isin(lab,[k for k in TONE])
# propagate label into line pixels (nearest label) for lines touching the figure
full=ndimage.binary_closing(subj|(line&ndimage.binary_dilation(subj,iterations=9)),iterations=3)
idx=ndimage.distance_transform_edt(~subj,return_distances=False,return_indices=True)
near=lab[idx[0],idx[1]]
sk=skeletonize(line); dist=ndimage.distance_transform_edt(~sk); dline=ndimage.distance_transform_edt(~line)
HAIR={7,8,14,16,19}; D=float(__import__('os').environ.get('HD','20'))
TW=float(sys.argv[1]); R=float(sys.argv[2])
k=TW/W; cols=int(W*k/P); rows=int(H*k/Q)
out=[]
for j in range(rows):
  s=''
  for i in range(cols):
    x=(i+0.5)*P/k; y=(j+0.5)*Q/k; yi,xi=min(H-1,int(y)),min(W-1,int(x))
    hx,hy=P/3/k,Q/3/k
    sl=(slice(max(0,int(y-hy)),int(y+hy)),slice(max(0,int(x-hx)),int(x+hx)))
    fv=full[sl].mean()
    if fv<0.4: c=' '
    elif dist[yi,xi]<R: c=' '
    else:
      ls,cn=np.unique(near[sl][full[sl]],return_counts=True); l=ls[np.argmax(cn)]
      c=TONE.get(int(l),' ')
      if int(l) in HAIR: c='#' if dline[yi,xi]>D else '.'
    s+=c
  out.append(s.rstrip())
open(sys.argv[4] if len(sys.argv)>4 else 'ae.map.txt','w').write('\n'.join(out)+'\n'); print(cols,rows)
