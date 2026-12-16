/* b2: bevelled boxes. Every box() gets small chamfered edges with normals blended between
   the two faces, so edges catch the light and read as rounded instead of razor-sharp. */
const boxFlat=box;/* half-size of each map's play area (world units) */const PLAYB={forest:[56,40],mall:[56,40],ashfall6:[56,42],yard6:[36,29],aegean:[66,58]};let BEVEL_ON=true,BEV_MAX=.06,BVZ=null,BVC=null;
function bvTri(a,p,q,r,np,nq,nr,cp,cq,cr,m){
  const e1=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],e2=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],g=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  const ar=Math.hypot(g[0],g[1],g[2]);if(ar<1e-9)return;
  if(g[0]*(np[0]+nq[0]+nr[0])+g[1]*(np[1]+nq[1]+nr[1])+g[2]*(np[2]+nq[2]+nr[2])<0){let t=q;q=r;r=t;t=nq;nq=nr;nr=t;t=cq;cq=cr;cr=t}
  a.push(p[0],p[1],p[2],np[0],np[1],np[2],cp[0],cp[1],cp[2],m,q[0],q[1],q[2],nq[0],nq[1],nq[2],cq[0],cq[1],cq[2],m,r[0],r[1],r[2],nr[0],nr[1],nr[2],cr[0],cr[1],cr[2],m)}
box=function(a,x,y,z,sx,sy,sz,c,ct,ry){
  let b=Math.min(BEV_MAX,Math.min(sx,sy,sz)*.2);
  if(!BEVEL_ON||b<.012)return boxFlat(a,x,y,z,sx,sy,sz,c,ct,ry);
  /* scenery beyond where anyone can walk: rounded edges are several times the triangles and can't be seen from that far */
  {const P=PLAYB[MAPID];if(P&&(Math.abs(x)-Math.max(sx,sz)/2>P[0]+3||Math.abs(z)-Math.max(sx,sz)/2>P[1]+3))return boxFlat(a,x,y,z,sx,sy,sz,c,ct,ry)}
  const t=ct||c,co=Math.cos(ry||0),si=Math.sin(ry||0),H=[sx/2,sy/2,sz/2],cy=y+sy/2;
  /* bevel per side [axis][0:-,1:+]; nothing under boxes standing on the ground */
  const B=[[b,b],[y<=.02&&y>=-.02?0:b,b],[b,b]];if(BVZ)for(let k=0;k<3;k++)for(const s of[0,1])if(BVZ[k][s])B[k][s]=0;
  const P=v=>[x+v[0]*co+v[2]*si,cy+v[1],z-v[0]*si+v[2]*co],N=v=>[v[0]*co+v[2]*si,v[1],-v[0]*si+v[2]*co];
  /* face colours follow the old flat box so maps keep their look */
  const FC=[[c.map(v=>v*.96),c.map(v=>v*.86)],[c.map(v=>v*.6),t],[c.map(v=>v*.92),c]];
  const mc=matFor(c),mt=matFor(t);
  const V=(k,s,sg)=>{const o=[0,0,0];for(let j=0;j<3;j++)o[j]=j===k?(s>0?H[j]:-H[j]):sg[j]*(H[j]-B[j][sg[j]>0?1:0]);return P(o)};
  const FN=(k,s)=>{const o=[0,0,0];o[k]=s;return N(o)};
  const fm=(k,s)=>k===1&&s>0?mt:mc;
  /* faces */
  for(let k=0;k<3;k++)for(const s of[-1,1]){const j1=(k+1)%3,j2=(k+2)%3,n=FN(k,s),col=FC[k][s>0?1:0],m=fm(k,s);
    const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,w])=>{const sg=[0,0,0];sg[j1]=u;sg[j2]=w;return V(k,s,sg)});
    /* a face completely covered by another box's face is inside the solid: left out (written marked .25 when the dressing will scan, see hqStripScan) */
    if(BVC&&BVC[k][s>0?1:0]){if(!(typeof hqOn==='function'&&hqOn()))continue;bvTri(a,q[0],q[1],q[2],n,n,n,col,col,col,m+.25);bvTri(a,q[0],q[2],q[3],n,n,n,col,col,col,m+.25);continue}
    bvTri(a,q[0],q[1],q[2],n,n,n,col,col,col,m);bvTri(a,q[0],q[2],q[3],n,n,n,col,col,col,m)}
  /* edge strips */
  for(let k1=0;k1<3;k1++)for(let k2=k1+1;k2<3;k2++){const j=3-k1-k2;
    for(const s1 of[-1,1])for(const s2 of[-1,1]){if(!B[k1][s1>0?1:0]&&!B[k2][s2>0?1:0])continue;
      const n1=FN(k1,s1),n2=FN(k2,s2),c1=FC[k1][s1>0?1:0],c2=FC[k2][s2>0?1:0],m=mc;
      const pt=(kk,ss,ko,so,sj)=>{const sg=[0,0,0];sg[ko]=so;sg[j]=sj;return V(kk,ss,sg)};
      const a0=pt(k1,s1,k2,s2,-1),a1=pt(k1,s1,k2,s2,1),b0=pt(k2,s2,k1,s1,-1),b1=pt(k2,s2,k1,s1,1);
      bvTri(a,a0,a1,b1,n1,n1,n2,c1,c1,c2,m);bvTri(a,a0,b1,b0,n1,n2,n2,c1,c2,c2,m)}}
  /* corners */
  for(const s0 of[-1,1])for(const s1 of[-1,1])for(const s2 of[-1,1]){const sg=[s0,s1,s2];
    bvTri(a,V(0,s0,sg),V(1,s1,sg),V(2,s2,sg),FN(0,s0),FN(1,s1),FN(2,s2),FC[0][s0>0?1:0],FC[1][s1>0?1:0],FC[2][s2>0?1:0],mc)}};
/* while a map is generated, boxes are collected first so faces pressed against another box
   (wall segments, slabs on walls) stay sharp - otherwise every join would show a groove */
let BVQ=null;
{const _box=box;box=function(a,x,y,z,sx,sy,sz,c,ct,ry){if(BVQ&&BEVEL_ON){BVQ.push({a,x,y,z,sx,sy,sz,c,ct,ry,Z:null,MT:MAT});return}return _box(a,x,y,z,sx,sy,sz,c,ct,ry)};
  const flushBV=arr=>{if(!BVQ||!BVQ.length)return;const mine=arr?BVQ.filter(q=>q.a===arr):BVQ.slice();if(!mine.length)return;
    if(arr)BVQ=BVQ.filter(q=>q.a!==arr);else BVQ=[];
    /* faces of axis-aligned boxes, hashed by plane position */
    const al=q=>!q.ry||Math.abs(Math.sin(q.ry))<1e-4&&Math.cos(q.ry)>0;
    const ext=q=>[[q.x-q.sx/2,q.x+q.sx/2],[q.y,q.y+q.sy],[q.z-q.sz/2,q.z+q.sz/2]];
    const HS=new Map(),key=(k,s,f)=>k+'|'+s+'|'+Math.round(f*50);
    for(const q of mine){if(!al(q))continue;q.E=ext(q);for(let k=0;k<3;k++)for(const s of[0,1]){const kk=key(k,s,q.E[k][s]);let L=HS.get(kk);if(!L)HS.set(kk,L=[]);L.push(q)}}
    for(const q of mine){if(!q.E)continue;q.Z=[[0,0],[0,0],[0,0]];q.C=[[0,0],[0,0],[0,0]];
      for(let k=0;k<3;k++)for(const s of[0,1]){const f=q.E[k][s],j1=(k+1)%3,j2=(k+2)%3;
        for(const d of[-1,0,1]){const L=HS.get(k+'|'+(1-s)+'|'+(Math.round(f*50)+d));if(!L)continue;
          for(const o of L){if(o===q||Math.abs(o.E[k][1-s]-f)>.006)continue;
            const ov=j=>Math.min(q.E[j][1],o.E[j][1])-Math.max(q.E[j][0],o.E[j][0]);if(ov(j1)>.02&&ov(j2)>.02){q.Z[k][s]=1;
              const inn=j=>o.E[j][0]<=q.E[j][0]+.002&&o.E[j][1]>=q.E[j][1]-.002;if(inn(j1)&&inn(j2))q.C[k][s]=1;if(q.C[k][s])break}}
          if(q.Z[k][s])break}}}
    const m0=MAT;for(const q of mine){BVZ=q.Z;BVC=q.C||null;MAT=q.MT;_box(q.a,q.x,q.y,q.z,q.sx,q.sy,q.sz,q.c,q.ct,q.ry);BVZ=null;BVC=null}MAT=m0};
  const _mk=mkVBO;mkVBO=function(a){if(BVQ)flushBV(a);return _mk(a)};
  window.flushBVNow=flushBV;/* the High dressing reads the map's walls before the mesh is built (c18) */
  const _mc=mkChunked;mkChunked=function(a){if(BVQ)flushBV(a);return _mc(a)};/* the map mesh is chunked: same flush first */
  const _gen=genMap;genMap=function(id){BVQ=[];try{return _gen(id)}finally{flushBV(null);BVQ=null}}}
