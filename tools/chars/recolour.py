# Recolour the Veteran's fabric/pads (mid-light, low-saturation areas) with a 3-stop palette keyed on brightness.
# Usage: python3 -I recolour.py IN OUT "r,g,b r,g,b r,g,b" [gamma]
import sys,cv2,numpy as np
im=cv2.imread(sys.argv[1]);f=im.astype(np.float32)/255
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV).astype(np.float32);L=f.mean(2);sat=hsv[...,1]/255
m=np.clip((L-.16)/.14,0,1)*np.clip((.32-sat)/.12,0,1);m=cv2.GaussianBlur(m,(0,0),1.2)[...,None]
stops=[np.array([float(c) for c in s.split(',')][::-1],np.float32)/255 for s in sys.argv[3].split()]
g=float(sys.argv[4]) if len(sys.argv)>4 else .85
t=np.clip((L-.12)/.7,0,1)**g
a=np.clip(t*2,0,1)[...,None];b=np.clip(t*2-1,0,1)[...,None]
col=np.where((t<.5)[...,None],stops[0]+(stops[1]-stops[0])*a,stops[1]+(stops[2]-stops[1])*b)
out=f*(1-m)+col*m
cv2.imwrite(sys.argv[2],np.clip(out*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88])
