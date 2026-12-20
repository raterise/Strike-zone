import fbx, math, numpy as np
def euler(rx,ry,rz):
    rx,ry,rz=map(math.radians,(rx,ry,rz))
    X=np.array([[1,0,0],[0,math.cos(rx),-math.sin(rx)],[0,math.sin(rx),math.cos(rx)]])
    Y=np.array([[math.cos(ry),0,math.sin(ry)],[0,1,0],[-math.sin(ry),0,math.cos(ry)]])
    Z=np.array([[math.cos(rz),-math.sin(rz),0],[math.sin(rz),math.cos(rz),0],[0,0,1]])
    return Z@Y@X
def layer(g,name,key,ikey,npoly_corners,pidx,poly_of_corner,nc):
    L=g.find(name)
    if L is None:return None
    m=L.find('MappingInformationType').props[0];r=L.find('ReferenceInformationType').props[0]
    data=np.array(L.find(key).props[0]).reshape(-1,nc)
    if r=='IndexToDirect':ix=np.array(L.find(ikey).props[0]);
    if m=='ByPolygonVertex':out=data[ix] if r=='IndexToDirect' else data
    elif m in('ByVertice','ByVertex'):out=(data[ix] if r=='IndexToDirect' else data)[pidx]
    elif m=='ByPolygon':out=data[poly_of_corner]
    elif m=='AllSame':out=np.repeat(data[:1],len(pidx),0)
    return out
def load(path):
    r=fbx.read(path);ob=r.find('Objects');con=r.find('Connections')
    objs={k.props[0]:k for k in ob.kids};links=[(c.props[1],c.props[2]) for c in con.kids if c.props[0]=='OO']
    res={}
    for mdl in ob.all('Model'):
        mid=mdl.props[0];P={p.props[0]:p.props[4:] for p in mdl.find('Properties70').kids}
        T=np.array(P.get('Lcl Translation',[0,0,0]));R=euler(*P.get('Lcl Rotation',[0,0,0]));S=np.array(P.get('Lcl Scaling',[1,1,1]))
        if 'PreRotation' in P:R=euler(*P['PreRotation'])@R
        geo=[objs[c] for c,p in links if p==mid and objs.get(c) is not None and objs[c].name=='Geometry'][0]
        mats=[objs[c].props[1].split('\x00')[0] for c,p in links if p==mid and objs.get(c) is not None and objs[c].name=='Material']
        V=np.array(geo.find('Vertices').props[0]).reshape(-1,3);pi=np.array(geo.find('PolygonVertexIndex').props[0])
        pidx=np.where(pi<0,-pi-1,pi);ends=pi<0;poly=np.cumsum(np.concatenate([[0],ends[:-1]]))
        N=layer(geo,'LayerElementNormal','Normals','NormalsIndex',0,pidx,poly,3)
        UV=layer(geo,'LayerElementUV','UV','UVIndex',0,pidx,poly,2)
        ML=geo.find('LayerElementMaterial');mm=np.array(ML.find('Materials').props[0]);mmode=ML.find('MappingInformationType').props[0]
        matc=mm[poly] if mmode=='ByPolygon' else np.zeros(len(pidx),int)+mm[0]
        W=(R@(V*S).T).T+T;NW=(R@(N/S).T).T;NW/=np.linalg.norm(NW,axis=1,keepdims=True)+1e-9
        # triangulate fans
        starts=np.concatenate([[0],np.where(ends)[0][:-1]+1]);tris=[]
        for s,e in zip(starts,np.where(ends)[0]):
            for k in range(s+1,e):tris.append((s,k,k+1))
        tris=np.array(tris)
        for mi,mn in enumerate(mats):
            sel=tris[matc[tris[:,0]]==mi]
            if not len(sel):continue
            res.setdefault(mn,[]).append((W[pidx[sel]],NW[sel],UV[sel]))
    out={}
    for k,v in res.items():out[k]=tuple(np.concatenate([x[i] for x in v]) for i in range(3))
    return out
if __name__=='__main__':
    o=load('/tmp/ship/source/Ship.fbx')
    for k,(P,N,U) in o.items():print(k,len(P),'tris',P.reshape(-1,3).min(0),P.reshape(-1,3).max(0),'uv',U.reshape(-1,2).min(0),U.reshape(-1,2).max(0))
