"""Skin pattern sheets for the Veteran (chars/pat_<id>.jpg).
Each sheet is grey, laid out like the colour sheet (chars/vet_a.jpg) at half size, and holds the skin's shade 0..1 for every fabric
texel; the shader turns that into the skin's three colours (d39_chars.js SKINS, p). Folds and seams from the colour sheet are kept.
python3 -I tools/chars/build_patterns.py chars/vet_a.jpg chars"""
import sys,cv2,numpy as np
src,out=sys.argv[1],sys.argv[2]
im=cv2.imread(src).astype(np.float32)/255;H,W=im.shape[:2]
L=im.mean(2);detail=L-cv2.GaussianBlur(L,(0,0),6)
def noise(sc,seed,ax=1,ay=1):
    n=np.random.default_rng(seed).random((H//sc//ay+2,W//sc//ax+2)).astype(np.float32);return cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC)
def put(level,name):
    t=np.clip(level+detail*1.4,0,1);t=cv2.resize(t,(W//2,H//2),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{out}/pat_{name}.jpg',(t*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88])
base=np.clip((L-.12)/.7,0,1)
# Tiger Stripe: long thin stripes, broken up
n=noise(26,1,6,1)+.35*noise(9,2,3,1);put(cv2.GaussianBlur(np.where(n>1.0,0.,np.where(n>.75,.5,1.)).astype(np.float32),(0,0),1.5),'tiger')
# Digital Slate: blocky pixel camo, 3 shades, blocks big enough to read at range
B=34;nb=np.random.default_rng(3).random((H//B+1,W//B+1)).astype(np.float32);sm=cv2.GaussianBlur(nb,(0,0),1.2);sm=(sm-sm.min())/(sm.max()-sm.min())
put(np.kron(np.where(sm<.4,0.,np.where(sm<.62,.5,1.)),np.ones((B,B),np.float32))[:H,:W],'digital')
# Rust Yard: the original camo, faded patches and grime
put(np.clip(base*.7+np.clip((noise(60,4)-.55)*3,0,1)*.45-np.clip((noise(14,5)-.6)*4,0,1)*.35,0,1),'rust')
# Bloodline: black with red panels
put(cv2.GaussianBlur((noise(80,6)>.58).astype(np.float32)*.9+.05*base,(0,0),4),'blood')
