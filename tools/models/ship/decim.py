import numpy as np, fast_simplification as fs, extract
def weld(P,U,q=1e-3,qu=1e-4):
    key=np.concatenate([np.round(P.reshape(-1,3)/q),np.round(U.reshape(-1,2)/qu)],1).astype(np.int64)
    uk,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel()
    Vp=np.zeros((len(uk),3));Vp[inv]=P.reshape(-1,3);Vu=np.zeros((len(uk),2));Vu[inv]=U.reshape(-1,2)
    F=inv.reshape(-1,3);F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];return Vp,Vu,F
def decimate(P,U,target,pb=False):
    Vp,Vu,F=weld(P,U);n=len(F)
    if target>=n:return Vp,Vu,F
    red=1-target/n;_,_,col=fs.simplify(Vp,F,target_reduction=red,agg=7,return_collapses=True,preserve_border=pb)
    Vr,Fo,mp=fs.replay_simplification(Vp,F,col)
    # replaying the collapses sometimes throws a vertex off into a spike: put every kept vertex on one of the original vertices it absorbed
    # (the one nearest their mean), and take that vertex's uv, so position and texture stay consistent
    nv=len(Vr);cnt=np.bincount(mp,minlength=nv).astype(float);mean=np.zeros((nv,3))
    for a in range(3):mean[:,a]=np.bincount(mp,weights=Vp[:,a],minlength=nv)/np.maximum(cnt,1)
    d=np.linalg.norm(Vp-mean[mp],axis=1);best=np.full(nv,np.inf);rep=np.zeros(nv,int)
    order=np.lexsort((d,mp));first=np.ones(len(order),bool);first[1:]=mp[order][1:]!=mp[order][:-1];rep[mp[order][first]]=order[first]
    Vo=Vp[rep];Uo=Vu[rep]
    return Vo,Uo,Fo
def normals(V,F,crease=40):
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);fa=np.linalg.norm(fn,axis=1,keepdims=True);fnu=fn/(fa+1e-12)
    # per-corner: average of faces sharing the vertex whose normal is within crease
    from collections import defaultdict
    vf=defaultdict(list)
    for fi,f in enumerate(F):
        for v in f:vf[v].append(fi)
    c=np.cos(np.radians(crease));N=np.zeros((len(F),3,3))
    for fi,f in enumerate(F):
        for k,v in enumerate(f):
            fl=vf[v];nn=fnu[fl];w=(nn@fnu[fi])>c;s=(fn[fl][w]).sum(0);N[fi,k]=s/(np.linalg.norm(s)+1e-12)
    return N
