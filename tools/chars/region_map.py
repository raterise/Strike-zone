"""Which texel of the Veteran's colour sheet belongs to the soldier and which to the exo suit: each mesh's triangles drawn into the
sheet's layout (half size). Used by build_patterns.py for skins that paint armour or the suit.
python3 -I tools/chars/region_map.py chars <out.png>   (0 = unused, 1 = soldier, 2 = exo suit, 3 = soldier's hands, 4 = soldier's head and neck, 5 = soldier's feet)"""
import sys,json,struct,numpy as np,cv2
def szc(path):
    d=open(path,'rb').read();n=struct.unpack('<I',d[4:8])[0];h=json.loads(d[8:8+n]);b=d[8+n:]
    def get(k):o,t,sh=h[k];a=np.frombuffer(b,dtype=np.dtype(t),count=int(np.prod(sh)),offset=o);return a.reshape(sh)
    return get('uv'),get('idx').reshape(-1,3),get('ji'),get('jw'),h['joints']
def draw(img,path,val,W,H,split=False):
    uv,ix,ji,jw,jn=szc(path);p=np.stack([uv[:,0]*W,uv[:,1]*H],1)
    top=ji.reshape(len(ji),-1)[np.arange(len(ji)),jw.reshape(len(jw),-1).argmax(1)]   # each vertex's strongest joint
    hand=np.array(['Hand' in n for n in jn]);head=np.array([any(k in n for k in('Head','Neck')) for n in jn]);foot=np.array([any(k in n for k in('Foot','Toe')) for n in jn])
    for t in ix:
        v=val
        if split:
            j=top[t]
            if hand[j].sum()>=2:v=3
            elif head[j].sum()>=2:v=4
            elif foot[j].sum()>=2:v=5
        cv2.fillConvexPoly(img,np.round(p[t]*4).astype(np.int32),v,lineType=cv2.LINE_8,shift=2)
d=sys.argv[1];W,H=2048,1024;m=np.zeros((H,W),np.uint8)
draw(m,d+'/vet_h.szc',1,W,H,True);draw(m,d+'/vet_exo_h.szc',2,W,H)
m=cv2.dilate(m,np.ones((3,3),np.uint8));cv2.imwrite(sys.argv[2],m)
print({k:round(float((m==v).mean()),3) for k,v in [('soldier',1),('exo',2),('hands',3),('head',4),('feet',5)]})
