import numpy as np, struct, extract, decim, decim2
from PIL import Image, ImageFilter
o=extract.load('/tmp/ship/source/Ship.fbx')
T='/tmp/ship/textures/';S=1024
slots={'Hull':(0,0,1,.5),'Bridge':(0,.5,1,1)}
import os
targ={'Hull':int(os.environ.get('TH',14000)),'Bridge':int(os.environ.get('TB',11000))}
out=[];tot=0
for k in['Hull','Bridge']:  # the model's own deck cargo is left out: the game stacks its own containers
    P,N,U=o[k]
    # parts under ~0.8 m (railings, bitts, pipes, ladders) are a few pixels from the quay: drop them before decimating the rest
    import comps;nc,tl=comps.comps(P);c3=P.reshape(-1,3);tlv=np.repeat(tl,3);mn=np.full((nc,3),1e9);mx=np.full((nc,3),-1e9)
    for a in range(3):np.minimum.at(mn[:,a],tlv,c3[:,a]);np.maximum.at(mx[:,a],tlv,c3[:,a])
    keep=((mx-mn).max(1)*.01>=(1.2 if k=='Bridge' else .5))[tl];P,N,U=P[keep],N[keep],U[keep];print(k,'kept',keep.sum())
    parts=[]
    if k=='Hull':
        bow=P.mean(1)[:,0]*.01>32  # the bow's thin bulwarks fold into flaps when decimated: keep it whole
        parts.append(decim.decimate(P[~bow],U[~bow],targ[k]));parts.append(decim.decimate(P[bow],U[bow],10**9))
    else:parts.append(decim.decimate(P,U,targ[k],pb=True))
    off=0;VV=[];UU=[];FF=[]
    for V_,U_,F_ in parts:VV.append(V_);UU.append(U_);FF.append(F_+off);off+=len(V_)
    V=np.concatenate(VV);Uv=np.concatenate(UU);F=np.concatenate(FF);Nc=decim.normals(V,F,38);u0,v0,u1,v1=slots[k]
    for fi,f in enumerate(F):
        if np.isnan(V[f]).any():continue
        for c in range(3):
            p=V[f[c]]*.01;n=Nc[fi,c];uv=Uv[f[c]];out+= [p[0],p[1],p[2],n[0],n[1],n[2],u0+np.clip(uv[0],0,1)*(u1-u0),v0+np.clip(1-uv[1],0,1)*(v1-v0)]
    tot+=len(F);print(k,len(F))
open('/home/claude/strike-zone/tex/prop_ship.bin','wb').write(struct.pack('<I',len(out)//8)+np.array(out,np.float32).tobytes())
at=Image.new('RGB',(2*S,2*S),(128,128,255))
def put(img,quad,k,mode='RGB'):
    u0,v0,u1,v1=slots[k];w,h=int((u1-u0)*S),int((v1-v0)*S);at.paste(img.resize((w,h),Image.LANCZOS),(quad[0]*S+int(u0*S),quad[1]*S+int(v0*S)))
for k in slots:
    col=Image.open(T+k+'_Base_color_sRGB.png').convert('RGB')
    if k=='Containers':col=col.resize((1024,1024),Image.LANCZOS).filter(ImageFilter.MedianFilter(31))  # strips the real shipping-line logos and lettering
    if k=='Hull':
        c2=col.resize((1024,1024),Image.LANCZOS);band=c2.crop((0,0,1024,170)).filter(ImageFilter.MedianFilter(41));c2.paste(band,(0,0))
        # the red underwater body: decimated triangles that straddle the waterline sampled it as red slivers up the black side,
        # so the plain red is painted the hull's own dark colour (it is under water anyway); the red decks and fittings keep their colour
        a=np.array(c2).astype(np.int16);r,g,b=a[...,0],a[...,1],a[...,2];red=(r>90)&(r>g*2)&(r>b*2);yy=np.arange(1024)[:,None]
        a[red&(yy>170)&(yy<760)]=(22,24,28);col=Image.fromarray(a.astype(np.uint8));c2=col
    put(col,(0,0),k)
    nm=Image.open(T+k+'_Normal_DirectX_Raw.png').convert('RGB');r,g,b=nm.split();g=g.point(lambda v:255-v);put(Image.merge('RGB',(r,g,b)),(1,0),k)
    ro=Image.open(T+k+'_Roughness_Raw.png').convert('L');me=Image.open(T+k+'_Metallic_Raw.png').convert('L');ao=Image.new('L',ro.size,255)
    put(Image.merge('RGB',(ro.resize(ro.size),me.resize(ro.size),ao)),(0,1),k)
at.save('/home/claude/strike-zone/tex/prop_ship.jpg',quality=88)
print('tris',tot)
