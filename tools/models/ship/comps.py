import numpy as np, extract
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
def comps(P):
    P3=P.reshape(-1,3);key=np.round(P3/.5).astype(np.int64);uk,inv=np.unique(key,axis=0,return_inverse=True);inv=inv.ravel();F=inv.reshape(-1,3)
    r=np.concatenate([F[:,0],F[:,1]]);c=np.concatenate([F[:,1],F[:,2]]);n=len(uk)
    g=coo_matrix((np.ones(len(r)),(r,c)),shape=(n,n));nc,lab=connected_components(g,directed=False);tl=lab[F[:,0]]
    return nc,tl
if __name__=='__main__':
    o=extract.load('/tmp/ship/source/Ship.fbx')
    for k in['Hull','Bridge']:
        P=o[k][0];nc,tl=comps(P);cnt=np.bincount(tl)
        mn=np.full((nc,3),1e9);mx=np.full((nc,3),-1e9);c3=P.reshape(-1,3);tlv=np.repeat(tl,3)
        for a in range(3):np.minimum.at(mn[:,a],tlv,c3[:,a]);np.maximum.at(mx[:,a],tlv,c3[:,a])
        size=(mx-mn).max(1)*.01
        for th in[.2,.4,.8,1.5]:print(k,'comps',nc,'size<',th,'tris',cnt[size<th].sum(),'of',len(tl))
