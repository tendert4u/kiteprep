# Cuts the five 3D tutor avatars out of the owner-supplied group image (five cards side by side), removes the pastel
# card backgrounds and saves each tutor as a transparent WebP on a common 200x240-shaped canvas.
# Prints where each waving hand is (in the 200x240 drawing units) so the kite string can start there.
# Usage: python3 tools/cut-avatars.py <group image> assets/img/tutors   (needs Pillow and NumPy)
import numpy as np
from PIL import Image, ImageFilter
from collections import deque
import sys, json
src=Image.open(sys.argv[1]).convert('RGB'); OUT=sys.argv[2]
hands={}
A=np.array(src).astype(float)
cards=[(5,378),(397,785),(803,1190),(1207,1592),(1610,1995)]
names=['pip','amara','kai','aisha','rosa']
for (x0,x1),n in zip(cards,names):
    # inner box: find where card border ends by scanning inward from x0 at y=300 until colour stabilises
    y0,y1=156,574; xa,xb=x0+22,x1-22
    C=A[y0:y1,xa:xb]; H,W,_=C.shape
    # background model: quadratic fit on border pixels (top rows + side columns)
    ys,xs=np.mgrid[0:H,0:W]
    m=np.zeros((H,W),bool); m[:6,:]=True; m[:,:6]=True; m[:,-6:]=True
    def feats(y,x): y=y/H; x=x/W; return np.stack([np.ones_like(x),x,y,x*x,y*y,x*y],-1)
    F=feats(ys[m],xs[m]); coef=np.linalg.lstsq(F,C[m],rcond=None)[0]
    bg=feats(ys,xs)@coef
    d=np.sqrt(((C-bg)**2).sum(-1))
    T=20
    seen=np.zeros((H,W),bool); q=deque()
    for y in range(H):
        for x in (0,W-1):
            if d[y,x]<T: seen[y,x]=True; q.append((y,x))
    for x in range(W):
        if d[0,x]<T: seen[0,x]=True; q.append((0,x))
    while q:
        y,x=q.popleft()
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            yy,xx=y+dy,x+dx
            if 0<=yy<H and 0<=xx<W and not seen[yy,xx] and d[yy,xx]<T: seen[yy,xx]=True; q.append((yy,xx))
    # also clear enclosed background pockets (e.g. between the waving arm and the head)
    cand=(d<24)&~seen; lab0=np.zeros((H,W),int); kk=0
    for sy in range(H):
        for sx in range(W):
            if cand[sy,sx] and not lab0[sy,sx]:
                kk+=1; lab0[sy,sx]=kk; q3=deque([(sy,sx)]); pts=[]
                while q3:
                    y,x=q3.popleft(); pts.append((y,x))
                    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
                        yy,xx=y+dy,x+dx
                        if 0<=yy<H and 0<=xx<W and cand[yy,xx] and not lab0[yy,xx]: lab0[yy,xx]=kk; q3.append((yy,xx))
                if len(pts)>120:
                    for p in pts: seen[p]=True
    fg=~seen
    # keep only the largest connected foreground piece (drops card-corner slivers)
    lab=np.zeros((H,W),int); best=(0,0); k=0
    for sy in range(H):
        for sx in range(W):
            if fg[sy,sx] and not lab[sy,sx]:
                k+=1; lab[sy,sx]=k; q2=deque([(sy,sx)]); cnt=0
                while q2:
                    y,x=q2.popleft(); cnt+=1
                    for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
                        yy,xx=y+dy,x+dx
                        if 0<=yy<H and 0<=xx<W and fg[yy,xx] and not lab[yy,xx]: lab[yy,xx]=k; q2.append((yy,xx))
                if cnt>best[1]: best=(k,cnt)
    keep=lab==best[0]
    # fill small holes (background pockets inside the figure that the flood fill could not reach stay as figure)
    alpha=np.where(keep,255,0).astype(np.uint8)
    a=Image.fromarray(alpha).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out=Image.fromarray(C.astype(np.uint8)).convert('RGBA'); out.putalpha(a)
    # common canvas with the 200x240 aspect, bottom-aligned, card centre = canvas centre, same scale for everyone
    CW,CH=336,403; canvas=Image.new('RGBA',(CW,CH),(0,0,0,0)); ox=(CW-W)//2; canvas.paste(out,(ox,CH-H),out)
    canvas.save(f'{OUT}/{n}.webp', quality=90, method=6)
    al=np.array(canvas.split()[3])>128; sub=al[:int(CH*.62),int(CW*.72):]; ys2,xs2=np.nonzero(sub)
    hx=(xs2.min()+xs2.max())/2+int(CW*.72); top=ys2.min(); hy=top+(int(CH*.62)-top)*.45
    hands[n]=[round(hx*200/CW,1), round(hy*240/CH,1)]
print(json.dumps(hands))
