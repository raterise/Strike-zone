/* ================= High graphics: ground cover and finer trees for Forest and Mall =================
   Built only when the graphics preset is High. Everything here is decoration below knee height (or a finer copy of a
   tree that keeps the tree's own hitbox), so collisions, spawns and bot routes are identical on every preset and in
   multiplayer. It uses its own random numbers, never prnd()/PR(), so the map layout can't shift.
   Grass, ferns and litter are scattered over the surfaces the map actually drew as grass, then checked against
   anything lying on top (roads, decking, rails) and anything standing there (walls, logs, rocks). */
const HQC={blade:[.34,.46,.19],blade2:[.42,.5,.22],blade3:[.52,.5,.28],fern:[.26,.46,.19],fern2:[.32,.52,.22],
  needle:[.3,.22,.14],needle2:[.36,.27,.17],twig:[.3,.21,.13],peb:[.46,.45,.42],peb2:[.37,.36,.34],mossR:[.33,.38,.24],
  weed:[.36,.44,.2],weed2:[.44,.46,.24],grime:[.52,.5,.46],grime2:[.44,.42,.38],stain:[.46,.4,.32],tile:[.58,.58,.55],tile2:[.5,.5,.47],
  ply:[.42,.36,.28],cable:[.07,.07,.07],ivy:[.2,.34,.14],ivy2:[.26,.4,.17],sap:[.3,.44,.18],bark:[.33,.25,.17],roofMoss:[.24,.29,.15],lichen:[.42,.41,.3]};
(function(){MATMAP.set(MC.plant,14);MATMAP.set(LOGC.bark,15);MATMAP.set(FC.trunk,15);MATMAP.set(HQC.bark,15);for(const k in LOGC)if(k!=='bark')MATMAP.set(LOGC[k],0);MC.shopC.splice(0,3,.58,.5,.33);for(const k of['peb','peb2','mossR'])MATMAP.set(HQC[k],9);for(const k of['twig','bark','ply'])MATMAP.set(HQC[k],6);for(const k of['tile','tile2'])MATMAP.set(HQC[k],2);
  for(const k of['roofMoss','lichen','blade','blade2','blade3','fern','fern2','weed','weed2','ivy','ivy2','sap','needle','needle2','grime','grime2','stain','cable'])MATMAP.set(HQC[k],0)})();
let HQGEN=0;const staticMeshN=()=>HQGEN;/* the dressing (grass, weeds, ferns, stains, ground patches, the detailed Forest pines) is built on High and Medium; colliders never depend on it */
const hqOn=()=>typeof S!=='undefined'&&(S.gfx==='high'||S.gfx==='medium'||S.gfx==='ultra');const hqTexOn=()=>gHi();/* (hqBlobDraw has a local S) */
/* a preset change rebuilds the map next time it's loaded, so the detail appears or goes */
let MAP_HQ=null;{const g0=genMapOnce;genMapOnce=function(id){const hq=gUltra()?'u':hqOn();if(MAP_HQ!==null&&MAP_HQ!==hq)MAPID='';MAP_HQ=hq;return g0.apply(this,arguments)}}
/* every map starts with no spinning signs (the map-file builders skip the base genMap that used to clear them) */
{const gm=genMap;genMap=function(){WATERB=null;MAP_HQ=gUltra()?'u':hqOn();GROUNDF=null;FOUNTAINS=[];TRAIN=null;for(const s of SPINNERS)if(s.m&&s.m.b)gl.deleteBuffer(s.m.b);SPINNERS=[];MAPOL=null;NAVX=[];ROAMS=[];if(typeof clearDecals==='function')clearDecals();return gm.apply(this,arguments)}}

/* own random stream */
let HQS=1;const hr=()=>(HQS=(HQS*16807)%2147483647)/2147483647,hR=(a,b)=>a+(b-a)*hr(),hPick=l=>l[Math.floor(hr()*l.length)];
const hsh=(c,k)=>c.map(v=>v*k);
/* a two-sided triangle: shading uses one normal for both sides (n) */
/* one-sided: the detail mesh is drawn with back-face culling off, so a single triangle shows from both sides */
function tri2(a,p,q,r,n,c){tri(a,p,q,r,n,c)}
/* a grass tuft: thin leaning blades, darker at the root (the wind sways the tips: see alSway) */
function hqTuft(a,x,y,z,s,cols){const n=6+Math.floor(hr()*6);for(let i=0;i<n;i++){const an=hr()*6.28,lean=hR(.05,.22)*s,h=hR(.16,.42)*s,w=hR(.025,.045),c=hPick(cols),cb=hsh(c,.6);
  const ox=x+Math.cos(an)*hR(0,.09),oz=z+Math.sin(an)*hR(0,.09),px=Math.cos(an+1.57)*w,pz=Math.sin(an+1.57)*w,tx=ox+Math.cos(an)*lean,tz=oz+Math.sin(an)*lean,nx=Math.cos(an)*.35,nz=Math.sin(an)*.35;
  const V=[[ox-px,y,oz-pz,cb],[ox+px,y,oz+pz,cb],[tx,y+h,tz,c]];for(const o of[[0,1,2]])for(const j of o){const v=V[j];a.push(v[0],v[1],v[2],nx,.94,nz,v[3][0],v[3][1],v[3][2],0)}}}
/* a fern: arching fronds from the middle, each three segments wide at the base and thin at the tip */
function hqFern(a,x,y,z,s){VM=0;const n=6+Math.floor(hr()*4);for(let i=0;i<n;i++){const an=i/n*6.28+hR(-.25,.25),L=hR(.5,.85)*s,c=hr()<.5?HQC.fern:HQC.fern2,ca=Math.cos(an),sa=Math.sin(an);
  let P=[x,y+.02,z],wd=.1*s;for(let k=1;k<=3;k++){const t=k/3,r=L*t,hh=y+.02+Math.sin(t*2.3)*.34*s,Q=[x+ca*r,hh,z+sa*r],w2=wd*(1-t*.8);
    const px=-sa,pz=ca;tri2(a,[P[0]+px*wd,P[1],P[2]+pz*wd],[P[0]-px*wd,P[1],P[2]-pz*wd],[Q[0]-px*w2,Q[1],Q[2]-pz*w2],[0,1,0],hsh(c,.75+.25*t));tri2(a,[P[0]+px*wd,P[1],P[2]+pz*wd],[Q[0]-px*w2,Q[1],Q[2]-pz*w2],[Q[0]+px*w2,Q[1],Q[2]+pz*w2],[0,1,0],hsh(c,.75+.25*t));P=Q;wd=w2}}}
/* a flat irregular patch (needles under a tree, grime on a floor, a puddle) */
/* flat patches overlap each other a lot: each takes the next of eight height layers 3.5 mm apart, all above the floor's own grid lines */
/* heights the map's own ground decals use: patches stay clear of them */let HQ_AVOID=[];let HQB=[];function hqBlob(a,x,y,z,r,c,k){if(!HQB.mid||HQB.mid!==MAPID+staticMeshN()){HQB=[];HQB.mid=MAPID+staticMeshN()}const used=new Set(HQB.filter(b=>Math.hypot(b.x-x,b.z-z)<b.r+r*1.4+.05&&Math.abs(b.y-y)<.05).map(b=>b.l));const base=y;let l=0;const bad=l=>used.has(l)||HQ_AVOID.some(h=>Math.abs(base+.01+l*.0035-h)<.0032);while(bad(l))l++;HQB.push({x,z,y,r:r*1.4,l});y=base+.01+l*.0035;k=Math.max(k||9,14);const pts=[],p1=hR(0,6.28),p2=hR(0,6.28),a1=hR(.08,.18),a2=hR(.05,.12);const fy=base,sup=(px,pz)=>Math.abs(floorAt(px,pz,.02,fy+.06)-fy)<.04;if(!sup(x,z))return;/* every edge point must sit on the surface: pull it in until it does (no patch hangs over a drop) */
  for(let i=0;i<k;i++){const t=i/k*6.28;let rr=r*(1+a1*Math.sin(t*2+p1)+a2*Math.sin(t*3+p2));for(let q=0;q<8&&!sup(x+Math.cos(t)*rr,z+Math.sin(t)*rr);q++)rr*=.72;if(!sup(x+Math.cos(t)*rr,z+Math.sin(t)*rr))rr=.02;pts.push([x+Math.cos(t)*rr,y,z+Math.sin(t)*rr])}hqBlobDraw(a,x,y,z,pts,c,fy)}
/* the drawn upward faces of a colour family: where to scatter */
function hqFaces(a,cols,ymax){const out=[];for(let t=0;t<a.length;t+=30){if(a[t+4]<.9)continue;const r=a[t+6],g=a[t+7],b=a[t+8];let ok=false;
    for(const c of cols){const k=r/c[0];if(k>.5&&k<1.6&&Math.abs(g-k*c[1])<.004&&Math.abs(b-k*c[2])<.004){ok=true;break}}if(!ok)continue;
    const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]);if(P[0][1]>ymax)continue;const ar=Math.abs((P[1][0]-P[0][0])*(P[2][2]-P[0][2])-(P[2][0]-P[0][0])*(P[1][2]-P[0][2]))/2;if(ar>.01)out.push({P,ar})}
  return out}
/* everything facing up that isn't in the family: what may lie on top of a point */
function hqCover(a,cols){const G=new Map(),cell=4,key=(i,j)=>i*4096+j;for(let t=0;t<a.length;t+=30){if(a[t+4]<.6)continue;const r=a[t+6],g=a[t+7],b=a[t+8];let fam=false;
    for(const c of cols){const k=r/c[0];if(k>.5&&k<1.6&&Math.abs(g-k*c[1])<.004&&Math.abs(b-k*c[2])<.004){fam=true;break}}if(fam)continue;
    const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]);const x0=Math.min(P[0][0],P[1][0],P[2][0]),x1=Math.max(P[0][0],P[1][0],P[2][0]),z0=Math.min(P[0][2],P[1][2],P[2][2]),z1=Math.max(P[0][2],P[1][2],P[2][2]);
    if(x1-x0>200||z1-z0>200)continue;for(let i=Math.floor(x0/cell);i<=Math.floor(x1/cell);i++)for(let j=Math.floor(z0/cell);j<=Math.floor(z1/cell);j++){const k2=key(i+2048,j+2048);if(!G.has(k2))G.set(k2,[]);G.get(k2).push(P)}}
  return (x,y,z,up)=>{const L=G.get(key(Math.floor(x/cell)+2048,Math.floor(z/cell)+2048));if(!L)return false;for(const P of L){const yy=(P[0][1]+P[1][1]+P[2][1])/3;if(yy<=y+.001||yy>y+up)continue;
      const d=(P[1][2]-P[2][2])*(P[0][0]-P[2][0])+(P[2][0]-P[1][0])*(P[0][2]-P[2][2]);if(Math.abs(d)<1e-9)continue;const l1=((P[1][2]-P[2][2])*(x-P[2][0])+(P[2][0]-P[1][0])*(z-P[2][2]))/d,l2=((P[2][2]-P[0][2])*(x-P[2][0])+(P[0][0]-P[2][0])*(z-P[2][2]))/d;
      if(l1>=-.02&&l2>=-.02&&l1+l2<=1.02)return true}return false}}
function hqRect(F,n,x0,x1,z0,z1,ymax){const G=new Map(),cell=4,key=(i,j)=>(i+2048)*4096+j+2048;
  for(const f of F){const P=f.P,a0=Math.min(P[0][0],P[1][0],P[2][0]),a1=Math.max(P[0][0],P[1][0],P[2][0]),b0=Math.min(P[0][2],P[1][2],P[2][2]),b1=Math.max(P[0][2],P[1][2],P[2][2]);
    for(let i=Math.floor(Math.max(a0,x0)/cell);i<=Math.floor(Math.min(a1,x1)/cell);i++)for(let j=Math.floor(Math.max(b0,z0)/cell);j<=Math.floor(Math.min(b1,z1)/cell);j++){const k=key(i,j);if(!G.has(k))G.set(k,[]);G.get(k).push(P)}}
  const out=[];for(let t=0;t<n;t++){const x=hR(x0,x1),z=hR(z0,z1),L=G.get(key(Math.floor(x/cell),Math.floor(z/cell)));if(!L)continue;let best=null;
    for(const P of L){const d=(P[1][2]-P[2][2])*(P[0][0]-P[2][0])+(P[2][0]-P[1][0])*(P[0][2]-P[2][2]);if(Math.abs(d)<1e-9)continue;const l1=((P[1][2]-P[2][2])*(x-P[2][0])+(P[2][0]-P[1][0])*(z-P[2][2]))/d,l2=((P[2][2]-P[0][2])*(x-P[2][0])+(P[0][0]-P[2][0])*(z-P[2][2]))/d,l3=1-l1-l2;
      if(l1<-1e-4||l2<-1e-4||l3<-1e-4)continue;const y=P[0][1]*l1+P[1][1]*l2+P[2][1]*l3;if(y<=ymax&&(best===null||y>best))best=y}
    if(best!==null)out.push([x,best,z])}return out}
const hqRoofed=(x,y,z)=>COLL.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.y0>y+1.9&&b.y0<y+12&&(b.x1-b.x0)*(b.z1-b.z0)>6);
function hqSample(F,n){const tot=F.reduce((s,f)=>s+f.ar,0),out=[];if(!tot)return out;for(let i=0;i<n;i++){let r=hr()*tot,f=F[0];for(const q of F){r-=q.ar;if(r<=0){f=q;break}}
  let u=hr(),v=hr();if(u+v>1){u=1-u;v=1-v}const P=f.P;out.push([P[0][0]+(P[1][0]-P[0][0])*u+(P[2][0]-P[0][0])*v,P[0][1]+(P[1][1]-P[0][1])*u+(P[2][1]-P[0][1])*v,P[0][2]+(P[1][2]-P[0][2])*u+(P[2][2]-P[0][2])*v])}return out}
const hqClear=(x,y,z,r,cov)=>!cov(x,y,z,.9)&&!blockedAt(x,z,r,y+.06,y+1.2)&&Math.abs(x)<MAP+40&&Math.abs(z)<MAP+40;

/* ---- a finer pine on High: more, flared tiers on a tapered trunk. Same hitbox and the same prnd() draws as before. ---- */
{const p0=pine;pine=function(a,x,z,h,y,cols,lift){if(!hqOn()||!(MAPID==='forest')||Math.abs(x)>56.6||Math.abs(z)>40.6)return p0.apply(this,arguments);/* backdrop trees, seen only as silhouettes: the simple pine */
  y=y||0;h=h||PR(7,12);cols=cols||[FC.pine,FC.pine2,FC.pine3];const b0=lift?Math.max(h*.22,lift):h*.22,n=3+(h>9?1:0),pick=[];for(let i=0;i<n;i++)pick.push(cols[Math.floor(prnd()*cols.length)]);
  HQS=(Math.floor(x*73.1+z*197.3)&0x7fffffff)%2147483646+1;hr();
  {const s0=a.length;ncyl(a,[x,y-.1,z],[x,y+h*.9,z],.24*h/9,.04,HQC.bark,7,4);ncyl(a,[x,y-.05,z],[x,y+.35,z],.36*h/9,.22*h/9,HQC.bark,7,4);barkMat(a,s0)}/* trunk and root flare: sides only (ends buried or inside the tree); bark material */
  const T=Math.max(6,Math.min(10,Math.round(h*.72))),sp=(h-b0)*.92;
  for(let i=0;i<T;i++){const t=i/(T-1),y0=y+b0+sp*t*.86,th=sp*.24*(1-t*.35),r=(h*.31*(1-t*.86)+.22)*(lift?.9:1),c=hsh(pick[i%n],.62+.38*t*hR(.85,1)),jx=hR(-.06,.06),jz=hR(-.06,.06),rot=hR(0,1);
    /* skirt: a short wide frustum gives each tier a drooping edge, then the cone above it */
    const sd=i%2?8:9;/* neighbouring tiers have different facet counts so their faces can never line up */VM=0;ncyl(a,[x+jx,y0-.18+i*.009,z+jz],[x+jx*.5,y0+th*.3+i*.005,z+jz*.5],r*1.02,r*.62,hsh(c,.82),sd,5);ncyl(a,[x+jx*.5,y0+th*.3,z+jz*.5],[x,y0+th,z],r*.62,.03,c,sd,4)}/* skirt: sides and underside; cone: sides (its base sits on the skirt's top, its tip is 3 cm) */
  ncyl(a,[x,y+h*.86,z],[x,y+h*1.02,z],.14,.01,hsh(pick[0],1),6,4);COLL.push({x0:x-.25,x1:x+.25,y0:y||0,y1:(y||0)+h*.6,z0:z-.25,z1:z+.25,nd:1})/* trunk solid from where the tree stands (ridge trees used to start at 0, under the rock) */}}

/* ---- Forest: grass, ferns, needle litter, twigs and pebbles ---- */
function hqForest(a){HQ_AVOID=[.01,.0145,.019,.02,.024,.033,.039];HQS=90321;const fam=[FC.grass,FC.grass2,FC.moss],F=hqFaces(a,fam,8),cov=hqCover(a,fam);
  const bl=[HQC.blade,HQC.blade2,HQC.blade3,HQC.blade];
  const grow=(x,y,z,dense)=>{if(!hqClear(x,y,z,.1,cov)||hqRoofed(x,y,z))return;const s=hR(.85,1.5);hqTuft(HQO,x,y,z,s,bl);if(hr()<dense)hqTuft(HQO,x+hR(-.35,.35),y,z+hR(-.35,.35),s*hR(.6,1),bl)};
  for(const[x,y,z]of hqRect(F,11000,-58,58,-42,42,8))grow(x,y,z,.7);
  for(const[x,y,z]of hqRect(F,3000,-78,78,-62,62,8))if(Math.abs(x)>58||Math.abs(z)>42)grow(x,y,z,.3);
  /* ferns gather under trees and along the edges of the clearings */
  const trees=COLL.filter(b=>b.nd&&b.x1-b.x0<.6&&b.y1>2);
  for(const t of trees){const cx=(t.x0+t.x1)/2,cz=(t.z0+t.z1)/2,gy=floorAt(cx,cz,.6,8);if(cov(cx+1.3,gy,cz,.9)&&cov(cx-1.3,gy,cz,.9))continue;/* test beside the trunk: the trunk's own flare counts as cover */if(Math.abs(cx)<MAP+30&&Math.abs(cz)<MAP+30)hqBlob(HQO,cx,gy+.012,cz,hR(1.6,2.6),hr()<.5?HQC.needle:HQC.needle2,10);
    if(Math.abs(cx)>MAP+4||Math.abs(cz)>MAP+4)continue;for(let k=0;k<3;k++){const an=hr()*6.28,r=hR(.8,2.2),x=cx+Math.cos(an)*r,z=cz+Math.sin(an)*r;if(hqClear(x,gy,z,.2,cov))hqFern(HQO,x,gy,z,hR(.7,1.1))}}
  for(const[x,y,z]of hqRect(F,1400,-58,58,-42,42,8)){if(!hqClear(x,y,z,.3,cov)||hqRoofed(x,y,z))continue;const k=hr();
    if(k<.35)hqFern(HQO,x,y,z,hR(.6,1));
    else if(k<.6){VM=matFor(HQC.twig);const an=hr()*6.28,L=hR(.6,1.6);ncyl(HQO,[x,y+.03,z],[x+Math.cos(an)*L,y+.04,z+Math.sin(an)*L],.035,.015,HQC.twig,5);if(hr()<.6){const b=hR(.3,.7),a2=an+hR(-.8,.8);ncyl(HQO,[x+Math.cos(an)*L*b,y+.04,z+Math.sin(an)*L*b],[x+Math.cos(an)*L*b+Math.cos(a2)*.4,y+.05,z+Math.sin(an)*L*b+Math.sin(a2)*.4],.015,.008,HQC.twig,4)}}
    else{for(let j=0;j<3;j++){const s=hR(.08,.22);box(HQO,x+hR(-.3,.3),y-.03,z+hR(-.3,.3),s*1.3,s*.6,s,hr()<.5?HQC.peb:HQC.peb2,null,hr()*3)}}}
  /* weeds along the rails and the creek banks, where grass would really push through */
  for(let i=0;i<500;i++){const x=hR(-56,56),z=hR(28.5,31.5);if(!blockedAt(x,z,.05,.2,1)&&!hqRoofed(x,0,z))hqTuft(HQO,x,floorAt(x,z,.1,.3),z,hR(.6,1),[HQC.weed,HQC.weed2,HQC.blade3])}
  for(let i=0;i<400;i++){const side=hr()<.5,x=side?hR(-3.4,-2.05):hR(2.05,3.4),z=hR(-25,40);if(!blockedAt(x,z,.05,.2,1)&&!hqRoofed(x,0,z))hqTuft(HQO,x,floorAt(x,z,.1,.3),z,hR(1,1.5),[HQC.blade,HQC.blade2,HQC.weed])}}

/* ---- Mall: grime, puddles, fallen ceiling, weeds in the cracks, plants under the holes in the roof, hanging cables ---- */
function hqMall(a,g){HQ_AVOID=[.006,.01,.012];HQS=51512;const cols=[MC.floor,MC.floor2,MC.tile,[.7,.67,.62],[.6,.57,.53],[.42,.4,.36]],out=[MC.asph,MC.conc,MC.conc2,M2.dock,M2.out],F=hqFaces(a,cols,5),F2=hqFaces(a,out,1.5),cov=hqCover(a,cols),cov2=hqCover(a,out);
  /* is there sky straight above? (a hole in the roof or outdoors) */
  const open=(x,z)=>!COLL.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.y0>2.5);
  for(const[x,y,z]of hqRect(F,1800,-56,56,-40,40,5)){if(!hqClear(x,y,z,.3,cov)||Math.abs(floorAt(x,z,.3,y+.05)-y)>.06)continue;/* only on floors that are solid all round */const k=hr(),o=open(x,z);
    if(o&&k<.45){if(hr()<.5)hqBlob(HQO,x,y+.006,z,hR(.4,1.1),DK.pud,14);for(let j=0;j<6;j++)hqTuft(HQO,x+hR(-1.6,1.6),y,z+hR(-1.6,1.6),hR(.8,1.3),[HQC.weed,HQC.weed2,HQC.blade])}
    else if(k<.6)hqBlob(HQO,x,y+.004,z,hR(.8,2.4),hr()<.5?HQC.grime:HQC.grime2,9);
    else if(k<.78){/* a fallen ceiling tile or two */const n=1+Math.floor(hr()*3);for(let j=0;j<n;j++){const px=x+hR(-.6,.6),pz=z+hR(-.6,.6),w=hR(.45,.6),d=hR(.45,.6),tc=hr()<.6?HQC.tile:HQC.tile2,ry=hr()*3;if(Math.abs(floorAt(px,pz,.35,y+.05)-y)<.06&&!blockedAt(px,pz,.3,y+.05,y+.4))box(MAPID==='mall'&&gUltra()?[]:HQO,px,y,pz,w,.05+j*.0065,d,tc,null,ry)}}
    else if(k<.9){/* scattered rubble */for(let j=0;j<5;j++){const s=hR(.05,.16),px=x+hR(-.5,.5),pz=z+hR(-.5,.5),rc=hr()<.5?DT.rub:DT.rub2,ry=hr()*3;if(Math.abs(floorAt(px,pz,.12,y+.05)-y)<.06&&!blockedAt(px,pz,.05,y+.05,y+.4))box(MAPID==='mall'&&gUltra()?[]:HQO,px,y-.01,pz,s*1.4,.08+j*.013,s,rc,null,ry)}}
    else hqBlob(HQO,x,y+.005,z,hR(.4,1),HQC.stain,7)}
  /* the map's own stains and oil spots, as soft patches that take the floor's texture */
  for(const q of (typeof MALL_PATCH!=='undefined'?MALL_PATCH:[])){const fy=floorAt(q.x,q.z,.05,q.y+.05);if(Math.abs(fy-q.y)>.03&&fy<-1)continue;const g=hqGround(q.x,q.z,fy+.001);if(!g)continue;hqBlob(HQO,q.x,fy+.004,q.z,q.r*hR(.95,1.25),q.c,12)}
  {const P=hqFaces(a,[MC.plant],1.5);for(const[x,y,z]of hqSample(P,P.reduce((t,f)=>t+f.ar,0)*3|0))if(!blockedAt(x,z,.05,y+.1,y+1))hqTuft(HQO,x,y,z,hR(1,1.7),[HQC.weed,HQC.weed2,HQC.blade3,HQC.blade])}
  /* weeds out of the cracks in the car park and the dock */
  for(const[x,y,z]of hqRect(F2,9000,-60,60,-44,44,1.5)){if(!hqClear(x,y,z,.1,cov2))continue;hqTuft(HQO,x,y,z,hR(.6,1.2),[HQC.weed,HQC.weed2,HQC.blade3]);if(hr()<.08)hqBlob(HQO,x,y+.006,z,hR(.5,1.4),DK.pud,9)}
  /* the open roof over the fountain and the cave-ins: a thicket of weeds and saplings has taken hold under the light */
  const holes=[];for(let x=-54;x<=54;x+=2)for(let z=-20;z<=20;z+=2)if(open(x,z)&&!blockedAt(x,z,.4,.1,2)&&Math.abs(floorAt(x,z,.4,.4))<.1){let inside=COLL.some(b=>b.y0>2.5&&Math.abs((b.x0+b.x1)/2-x)<12&&Math.abs((b.z0+b.z1)/2-z)<12);if(inside)holes.push([x,z])}
  for(const[x,z]of holes){for(let j=0;j<10;j++){const px=x+hR(-1,1),pz=z+hR(-1,1);if(!blockedAt(px,pz,.05,.1,1))hqTuft(HQO,px,0,pz,hR(.9,1.5),[HQC.weed,HQC.weed2,HQC.blade,HQC.blade2])}
    if(hr()<.25){const px=x+hR(-.6,.6),pz=z+hR(-.6,.6);if(!blockedAt(px,pz,.3,.1,1))hqFern(HQO,px,0,pz,hR(.7,1))}}
  /* cables and broken light fittings hanging from the ceiling inside */
  const ceil=COLL.filter(b=>b.y0>4.6&&b.y0<9.5&&b.x1-b.x0>3&&b.z1-b.z0>3);
  for(let i=0;i<70&&ceil.length;i++){const c=hPick(ceil),x=hR(c.x0+.5,c.x1-.5),z=hR(c.z0+.5,c.z1-.5),top=c.y0,fl=floorAt(x,z,.1,top-1.2);const L=Math.min(hR(.8,2.6),top-fl-2.3);if(L<.3)continue;
    VM=0;const sw=hR(-.25,.25),sw2=hR(-.25,.25);beam(HQO,[x,top,z],[x+sw*.5,top-L*.55,z+sw2*.5],.018,HQC.cable);beam(HQO,[x+sw*.5,top-L*.55,z+sw2*.5],[x+sw,top-L,z+sw2],.018,HQC.cable);}
  /* ivy up the outside walls and round the holes in the roof */
  hqIvy(a,[MC.conc,MC.conc2,MC.wall,MC.wall2,M2.brk,M2.clad,M2.rend,...M2.fac],(x,z,nx,nz)=>open(x+nx*1.5,z+nz*1.5),80,[2.5,7.5])}

/* ivy growing up drawn wall faces from the ground: every leaf is tested to lie on the face itself (so nothing hangs in
   the air), the face must be open in front, and patches taper as they climb */
function hqIvy(a,fam,where,n,hr2,cols){VM=0;const F=[];for(let t=0;t<a.length;t+=30){const ny=a[t+4];if(Math.abs(ny)>.05)continue;const r=a[t+6],g=a[t+7],b=a[t+8];let ok=false;
    for(const c of fam){const k=r/c[0];if(k>.5&&k<1.6&&Math.abs(g-k*c[1])<.004&&Math.abs(b-k*c[2])<.004){ok=true;break}}if(!ok)continue;
    const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]),nx=a[t+3],nz=a[t+5],y0=Math.min(P[0][1],P[1][1],P[2][1]),y1=Math.max(P[0][1],P[1][1],P[2][1]);if(y1-y0<1.6||y0>.4)continue;
    F.push({P,nx,nz,y0,y1,d:nx*P[0][0]+nz*P[0][2]})}
  /* faces in the same plane together (a wall is two triangles) */
  const planes=new Map();for(const f of F){const k=[Math.round(f.nx*100),Math.round(f.nz*100),Math.round(f.d*20)].join();if(!planes.has(k))planes.set(k,[]);planes.get(k).push(f)}
  const PL=[...planes.values()];const onPlane=(L,x,y,z)=>L.some(f=>{const P=f.P,tx=-f.nz,tz=f.nx,q=p=>[p[0]*tx+p[2]*tz,p[1]],A=q(P[0]),B=q(P[1]),C=q(P[2]),u=x*tx+z*tz,v=y;
      const d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-9)return false;const l1=((B[1]-C[1])*(u-C[0])+(C[0]-B[0])*(v-C[1]))/d,l2=((C[1]-A[1])*(u-C[0])+(A[0]-C[0])*(v-C[1]))/d;return l1>.01&&l2>.01&&l1+l2<.99});
  let made=0;for(let tries=0;tries<n*12&&made<n&&PL.length;tries++){const L=hPick(PL),f=hPick(L),P=f.P,tx=-f.nz,tz=f.nx;
    const us=[P[0],P[1],P[2]].map(p=>p[0]*tx+p[2]*tz),u0=hR(Math.min(...us)+.4,Math.max(...us)-.4),gy=f.y0;const bx=f.nx*f.d+tx*u0,bz=f.nz*f.d+tz*u0;
    if(!where(bx,bz,f.nx,f.nz)||!onPlane(L,bx,gy+.3,bz)||blockedAt(bx+f.nx*.35,bz+f.nz*.35,.15,gy+.1,gy+1.6))continue;
    const H=Math.min(hR(hr2[0],hr2[1]),f.y1-gy-.2),W=hR(.7,1.8);made++;
    for(let k=0;k<Math.round(H*W*48);k++){const v=hR(0,H),w=W*(1-v/H*.7)*(.4+.6*hr()),u=hR(-w,w),y=gy+v,x=bx+tx*u,z=bz+tz*u;if(!onPlane(L,x,y,z))continue;
      const sz=hR(.11,.22),off=.015+hr()*.04,c=hsh(cols?hPick(cols):hr()<.5?HQC.ivy:HQC.ivy2,hR(.7,1)),px=x+f.nx*off,pz=z+f.nz*off,lx=tx*sz,lz=tz*sz,tl=hR(-.5,.5);
      tri2(HQO,[px-lx,y,pz-lz],[px+lx*.2+f.nx*.05,y-sz*.9,pz+lz*.2+f.nz*.05],[px+lx,y+tl*sz,pz+lz],[f.nx,0,f.nz],c);tri2(HQO,[px-lx,y,pz-lz],[px+lx,y+tl*sz,pz+lz],[px-lx*.2+f.nx*.05,y+sz*.9,pz-lz*.2+f.nz*.05],[f.nx,0,f.nz],c)}
    /* a stem up the middle */
    VM=0;beam(HQO,[bx+f.nx*.03,gy,bz+f.nz*.03],[bx+f.nx*.03+tx*hR(-.3,.3),gy+H*.8,bz+f.nz*.03+tz*hR(-.3,.3)],.02,HQC.twig)}}

/* Forest houses: ivy on the walls, moss patches on the roofs, tall weeds round the foundations */
function hqHouses(a){const fam=[FC.cabin,FC.plank,FC.plank2];hqIvy(a,fam,()=>true,64,[1.6,4.8]);
  /* weeds along the foot of the walls, outside */
  const walls=COLL.filter(b=>b.y0<.2&&b.y1>2.4&&(b.x1-b.x0<.5||b.z1-b.z0<.5)&&!b.nd);for(const w of walls){const thin=w.x1-w.x0<w.z1-w.z0,len=thin?w.z1-w.z0:w.x1-w.x0;
    for(let k=0;k<len*2.2;k++)for(const sd of[-1,1]){const u=hR(0,len),o=hR(.08,.45),x=thin?(sd<0?w.x0-o:w.x1+o):w.x0+u,z=thin?w.z0+u:(sd<0?w.z0-o:w.z1+o);if(hqRoofed(x,0,z)||blockedAt(x,z,.05,.05,1)||Math.abs(floorAt(x,z,.1,.3))>.05)continue;
      hqTuft(HQO,x,0,z,hR(1.3,2.2),[HQC.blade,HQC.blade2,HQC.weed,HQC.blade3]);if(hr()<.12)hqFern(HQO,x,0,z,hR(.6,.9))}}
  /* moss and lichen on the roof slopes (overlapping patches sit in separate layers) */
  const MOSS=[];
  for(let t=0;t<a.length;t+=30){const ny=a[t+4];if(ny<.4||ny>.97)continue;const r=a[t+6],k=r/FC.roofR[0];if(!(k>.7&&k<1.01&&Math.abs(a[t+7]-k*FC.roofR[1])<.004))continue;
    const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]),N=[a[t+3],a[t+4],a[t+5]],ar=Math.hypot(...[0,1,2].map(i=>{const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];return e1[(i+1)%3]*e2[(i+2)%3]-e1[(i+2)%3]*e2[(i+1)%3]}))/2;
    for(let q=0;q<ar*.4;q++){let u=hr(),v=hr();if(u+v>1){u=1-u;v=1-v}const lo=Math.min(P[0][1],P[1][1],P[2][1]),cx=P[0][0]+(P[1][0]-P[0][0])*u+(P[2][0]-P[0][0])*v,cy=P[0][1]+(P[1][1]-P[0][1])*u+(P[2][1]-P[0][1])*v,cz=P[0][2]+(P[1][2]-P[0][2])*u+(P[2][2]-P[0][2])*v;
      if(hr()>.35+.65*(1-(cy-lo)/3))continue;/* more near the eaves where it stays damp */
      const R=hR(.2,.55),c=hsh(hr()<.55?HQC.roofMoss:HQC.lichen,hR(.8,1)),kk=10,usedL=new Set(MOSS.filter(m=>Math.hypot(m.x-cx,m.y-cy,m.z-cz)<m.r+R*1.15+.05).map(m=>m.l));let ml=0;while(usedL.has(ml))ml++;MOSS.push({x:cx,y:cy,z:cz,r:R*1.15,l:ml});const o=.02+ml*.0035;const ax=[N[2],0,-N[0]],al=Math.hypot(...ax)||1;ax[0]/=al;ax[2]/=al;const bx=[N[1]*ax[2]-N[2]*ax[1],N[2]*ax[0]-N[0]*ax[2],N[0]*ax[1]-N[1]*ax[0]];
      const C=[cx+N[0]*o,cy+N[1]*o,cz+N[2]*o],pts=[];for(let i=0;i<kk;i++){const th=i/kk*6.28,rr=R*hR(.65,1.1);pts.push([C[0]+(ax[0]*Math.cos(th)+bx[0]*Math.sin(th))*rr,C[1]+(bx[1]*Math.sin(th))*rr,C[2]+(ax[2]*Math.cos(th)+bx[2]*Math.sin(th))*rr])}
      VM=0;for(let i=0;i<kk;i++)tri2(HQO,C,pts[i],pts[(i+1)%kk],N,c)}}}

let HQO=null,HQ_D=null,DETAIL=null;
function hqDress(a,g){if(!hqOn())return;HQGEN++;if(window.flushBVNow)flushBVNow(a);HQO=[];hqGroundIndex(a);try{if(MAPID==='forest'){hqForest(a);hqHouses(a)}else if(MAPID==='mall')hqMall(a,g);else if(MAPID==='neon')hqNeon(a);else if(MAPID==='aegean')hqAegean(a)}catch(e){console.warn('hq dress',e)}HQ_D=HQO;HQO=null;hqStripScan(a)}
/* faces kept only so the dressing scans the same surfaces as before a performance pass (material marked .25): take them out */
function hqStripScan(a){let w=0,any=false;for(let t=0;t<a.length;t+=30){if(Math.abs(a[t+9]%1-.25)<.01){any=true;continue}if(w!==t)for(let q=0;q<30;q++)a[w+q]=a[t+q];w+=30}if(any)a.length=w}
/* the old box ferns read as lime crates in full sun: on High draw fronds instead (same PR/prnd draws; they are built as
   local props at 0,0 and placed afterwards, so draw at the origin) */
let HQF=7;{const f0=fern;fern=function(a,x,z){if(!hqOn()||(MAPID!=='forest'&&MAPID!=='mall'))return f0.apply(this,arguments);for(let k=0;k<5;k++){PR(0,6.28);PR(.25,.5);prnd()}
  const s0=HQS;HQS=(HQF=HQF*48271%2147483647);hqFern(a,x,0,z,hR(.8,1.25));HQS=s0}}

/* lights must hang off something: a cable up to the ceiling or slab above, else an arm to a wall within reach, else a
   post down to the floor. Call after the map's geometry is built. pts: [worldX, y (bottom of the light), worldZ, size] */
function mountLamps(a,pts){for(const[x,y,z,s]of pts){const top=y+.2,h=(s||.35)/2;let ceil=null;for(const b of COLL)if(!b.nd&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.y0>=top-.02&&b.y0<top+7&&(ceil===null||b.y0<ceil))ceil=b.y0;
  if(ceil!==null){if(ceil-top>.01)beam(a,[x,top,z],[x,ceil+.01,z],.02,[.14,.14,.15]);continue}
  let best=null;for(const b of COLL){if(b.nd||b.y0>y||b.y1<top)continue;for(const[d,nx,nz]of[[x-b.x1,-1,0],[b.x0-x,1,0],[z-b.z1,0,-1],[b.z0-z,0,1]]){if(d<h-.02||d>1.2)continue;const inZ=nx?z>b.z0&&z<b.z1:x>b.x0&&x<b.x1;if(inZ&&(!best||d<best[0]))best=[d,nx,nz]}}
  if(best){beam(a,[x,y+.1,z],[x+best[1]*(best[0]+.02),y+.1,z+best[2]*(best[0]+.02)],.05,[.2,.2,.21]);continue}
  const f=floorAt(x,z,.05,y-.05);beam(a,[x,f,z],[x,y+.02,z],.09,[.26,.26,.28])}}

/* ---- the detail mesh: all High dressing, built after the map's static mesh (so the living-map hook keeps the map's).
   Drawn one-sided with culling off, only within DETAIL_R of the camera, and not in the depth pre-pass or the shadow
   maps: it's small, low and hides nothing. The parts that sway in the wind get their own sway mesh. ---- */
const DETAIL_R=45;
{const mk=mkChunked;mkChunked=function(arr){const m=mk.apply(this,arguments);if(HQ_D&&arr!==HQ_D){const d=HQ_D;HQ_D=null;freeDetail();
    let sw=null;try{sw=alSway(d)}catch(e){}DETAIL={m:d.length?mk(d):null,sw:sw&&sw.length?alSwayGrid(sw):null}}return m}}
function freeDetail(){if(!DETAIL)return;for(const k of['m','sw'])if(DETAIL[k]&&DETAIL[k].b)gl.deleteBuffer(DETAIL[k].b);DETAIL=null}
{const gm=genMap;genMap=function(){freeDetail();HQ_D=null;return gm.apply(this,arguments)}}
function drawNear(m,vp,eye,R){if(!m||!m.n)return;if(!m.chunks)return draw(m);const P=frustum(vp),R2=R*R;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(A.P,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(A.N,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(A.C,3,gl.FLOAT,false,40,24);gl.vertexAttribPointer(A.M,1,gl.FLOAT,false,40,36);
  for(const c of m.chunks){const dx=Math.max(c.mn[0]-eye[0],0,eye[0]-c.mx[0]),dz=Math.max(c.mn[2]-eye[2],0,eye[2]-c.mx[2]);if(dx*dx+dz*dz>R2)continue;if(boxVisible(P,c.mn,c.mx)){gl.drawArrays(gl.TRIANGLES,c.f,c.c);CHUNKS_DRAWN++}}}
function drawDetail(vp,eye,sway){if(!DETAIL)return;const m=sway?DETAIL.sw:DETAIL.m;if(!m)return;gl.disable(gl.CULL_FACE);drawNear(m,vp,eye,DETAIL_R);gl.enable(gl.CULL_FACE)}

/* ---- ground patches that belong to the ground: each one takes the material of the floor under it (so the tile grid, the
   concrete or the asphalt texture carries on through it), is mottled rather than one flat colour, and fades out to the
   floor's own colour at its edge instead of stopping in a hard line ---- */
let HQG=null;
function hqGroundIndex(a){const G=new Map(),cell=4;for(let t=0;t<a.length;t+=30){if(a[t+4]<.9)continue;const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]);
    const f={P,c:[a[t+6],a[t+7],a[t+8]],m:a[t+9]},x0=Math.floor(Math.min(P[0][0],P[1][0],P[2][0])/cell),x1=Math.floor(Math.max(P[0][0],P[1][0],P[2][0])/cell),z0=Math.floor(Math.min(P[0][2],P[1][2],P[2][2])/cell),z1=Math.floor(Math.max(P[0][2],P[1][2],P[2][2])/cell);
    if((x1-x0+1)*(z1-z0+1)>400)continue;for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const k=i*100003+j;let L=G.get(k);if(!L)G.set(k,L=[]);L.push(f)}}HQG={G,cell}}
/* the visible upward face at (x,z) at or just below height y */
function hqGround(x,z,y){if(!HQG)return null;const L=HQG.G.get(Math.floor(x/HQG.cell)*100003+Math.floor(z/HQG.cell));if(!L)return null;let best=null,by=-1e9;
  for(const f of L){const[A,B,C]=f.P,d=(B[2]-C[2])*(A[0]-C[0])+(C[0]-B[0])*(A[2]-C[2]);if(Math.abs(d)<1e-9)continue;const u=((B[2]-C[2])*(x-C[0])+(C[0]-B[0])*(z-C[2]))/d,v=((C[2]-A[2])*(x-C[0])+(A[0]-C[0])*(z-C[2]))/d,w=1-u-v;
    if(u<-1e-4||v<-1e-4||w<-1e-4)continue;const h=u*A[1]+v*B[1]+w*C[1];if(h<=y+.001&&h>y-.06&&h>by){by=h;best=f}}return best}
function hqBlobDraw(a,x,y,z,pts,c,fy){if(typeof TEXMAPS!=='undefined'&&TEXMAPS[MAPID]&&hqTexOn()&&!(c===DK.pud||c.wet))return;/* a textured map's floor carries its own wear and stains: flat patches on it read as fake */fy=y;const k=pts.length,N=[0,1,0],g0=hqGround(x,z,fy);
  const water=c===DK.pud||c.wet;if(!g0){VM=matFor(c);for(let i=0;i<k;i++)tri(a,[x,y,z],pts[(i+1)%k],pts[i],N,c);return}
  const V=(p,col,m)=>a.push(p[0],p[1],p[2],0,1,0,col[0],col[1],col[2],m),mix=(g,q,w)=>[g[0]+(q[0]-g[0])*w,g[1]+(q[1]-g[1])*w,g[2]+(q[2]-g[2])*w];
  const gc=(px,pz)=>{const g=hqGround(px,pz,fy);return g&&g.m===g0.m?g.c:g0.c};
  if(water){/* damp ground: the floor darkened where water has pooled, then a wet rim on the floor's own material that dries out to the floor colour */
    const R=[.55,.78,1],inn=R.map(f=>pts.map(p=>[x+(p[0]-x)*f,y,z+(p[2]-z)*f])),wc=c.wet?c:g0.c.map(v=>v*.45),wm=c.wet?8:g0.m;
    for(let i=0;i<k;i++){const j=(i+1)%k;V([x,y,z],wc,wm);V(inn[0][j],wc,wm);V(inn[0][i],wc,wm)}
    const cl=(ri,p)=>{const g=gc(p[0],p[2]);return ri===0?g.map(v=>v*.5):ri===1?g.map(v=>v*hR(.68,.8)):g};
    for(let ri=0;ri<2;ri++){const A=inn[ri],B=inn[ri+1],cA=A.map(p=>cl(ri,p)),cB=B.map(p=>cl(ri+1,p));for(let i=0;i<k;i++){const j=(i+1)%k;V(A[i],cA[i],g0.m);V(A[j],cA[j],g0.m);V(B[j],cB[j],g0.m);V(A[i],cA[i],g0.m);V(B[j],cB[j],g0.m);V(B[i],cB[i],g0.m)}}return}
  /* rings out from the centre: full stain to 40%, then fading to nothing at the edge; every vertex gets its own strength so it's blotchy */
  if(c.rel)c=Object.assign(g0.c.map((v,i)=>v*c[i]),{soft:c.soft});
  const R=c.soft?[0,.3,.65,1]:[0,.4,.72,1],S=c.soft?[.85,.7,.32,0]:[1,1,.55,0],ring=R.map((f,ri)=>pts.map((p,i)=>{const q=[x+(p[0]-x)*f,y,z+(p[2]-z)*f],w=ri===R.length-1?0:S[ri]*hR(.45,1);return{q,col:mix(gc(q[0],q[2]),c,w)}}));
  const cc=mix(g0.c,c,hR(.6,1));
  for(let i=0;i<k;i++){const j=(i+1)%k,r1=ring[1];V([x,y,z],cc,g0.m);V(r1[j].q,r1[j].col,g0.m);V(r1[i].q,r1[i].col,g0.m)}
  for(let ri=1;ri<R.length-1;ri++){const A=ring[ri],B=ring[ri+1];for(let i=0;i<k;i++){const j=(i+1)%k;V(A[i].q,A[i].col,g0.m);V(A[j].q,A[j].col,g0.m);V(B[j].q,B[j].col,g0.m);V(A[i].q,A[i].col,g0.m);V(B[j].q,B[j].col,g0.m);V(B[i].q,B[i].col,g0.m)}}}

/* ---- shared helpers for the town maps ---- */
let HQDBG={try:0,ok:0};
const hqNear=(c,q)=>{const k=c[0]/q[0];return k>.5&&k<1.6&&Math.abs(c[1]-k*q[1])<.004&&Math.abs(c[2]-k*q[2])<.004};
/* upward faces whose colour passes pred, in hqFaces' format */
function hqUp(a,pred,ymax){const out=[];for(let t=0;t<a.length;t+=30){if(a[t+4]<.9)continue;const c=[a[t+6],a[t+7],a[t+8]];if(!pred(c))continue;
    const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]);if(P[0][1]>ymax)continue;const ar=Math.abs((P[1][0]-P[0][0])*(P[2][2]-P[0][2])-(P[2][0]-P[0][0])*(P[1][2]-P[0][2]))/2;if(ar>.01)out.push({P,ar})}return out}
/* the drawn walls whose colour passes pred, grouped into planes, with a test for "is this point on the drawn wall" */
function hqWalls(a,pred,minH){const planes=new Map();for(let t=0;t<a.length;t+=30){if(Math.abs(a[t+4])>.05)continue;const c=[a[t+6],a[t+7],a[t+8]];if(!pred(c))continue;
    const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]),nx=a[t+3],nz=a[t+5],y0=Math.min(P[0][1],P[1][1],P[2][1]),y1=Math.max(P[0][1],P[1][1],P[2][1]);if(y1-y0<.05)continue;
    const d=nx*P[0][0]+nz*P[0][2],k=[Math.round(nx*100),Math.round(nz*100),Math.round(d*20)].join();let L=planes.get(k);if(!L)planes.set(k,L={nx,nz,d,c,m:a[t+9],F:[],y0:1e9,y1:-1e9,u0:1e9,u1:-1e9});
    L.F.push(P);L.y0=Math.min(L.y0,y0);L.y1=Math.max(L.y1,y1);for(const p of P){const u=-nz*p[0]+nx*p[2];L.u0=Math.min(L.u0,u);L.u1=Math.max(L.u1,u)}}
  const out=[...planes.values()].filter(L=>L.y1-L.y0>=minH);for(const L of out)L.on=(u,y)=>L.F.some(P=>{const q=p=>[-L.nz*p[0]+L.nx*p[2],p[1]],A=q(P[0]),B=q(P[1]),C=q(P[2]),d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-9)return false;
      const l1=((B[1]-C[1])*(u-C[0])+(C[0]-B[0])*(y-C[1]))/d,l2=((C[1]-A[1])*(u-C[0])+(A[0]-C[0])*(y-C[1]))/d;return l1>-.001&&l2>-.001&&l1+l2<1.001});return out}
/* a soft stain painted on a wall in the wall's own material: dirt splashed up from the ground (base) or run-off streaking
   down from a sill or the roof line (streak). It fades to the wall's colour all round, and is only drawn where the
   whole patch lies on the drawn wall (never across a window or a door). */
function hqWallStain(L,u,yb,W,H,c,mode,off){const NU=4,NV=3,o=off||.006,tx=-L.nz,tz=L.nx,pt=(uu,yy)=>[L.nx*L.d+tx*uu+L.nx*o,yy,L.nz*L.d+tz*uu+L.nz*o];
  HQDBG.try++;for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++)if(!L.on(u-W/2+W*i/NU,yb+H*j/NV))return false;HQDBG.ok++;
  const G=[];for(let i=0;i<=NU;i++){G.push([]);for(let j=0;j<=NV;j++){const fu=i/NU,fv=j/NV,eu=1-Math.pow(Math.abs(fu*2-1),2.2),
      sv=mode==='base'?Math.pow(1-fv,1.3):mode==='streak'?Math.pow(fv,.8)*(1-Math.pow(1-fv,6)*.0):1-Math.pow(Math.abs(fv*2-1),2),edge=i===0||i===NU||(mode!=='base'&&j===0)||j===NV||(mode==='patch'&&j===0);
      const w=edge?0:eu*sv*hR(.55,1),col=L.c.map((v,k)=>v+(c[k]-v)*w);G[i].push({p:pt(u-W/2+W*fu,yb+H*fv),col})}}
  const V=q=>HQO.push(q.p[0],q.p[1],q.p[2],L.nx,0,L.nz,q.col[0],q.col[1],q.col[2],L.m);
  for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){const A=G[i][j],B=G[i+1][j],C=G[i+1][j+1],D=G[i][j+1];V(A);V(B);V(C);V(A);V(C);V(D)}return true}

/* is there ground to stand on in front of this wall at u, at its foot? */
const hqFront=(L,u)=>{const tx=-L.nz,tz=L.nx,x=L.nx*(L.d+.6)+tx*u,z=L.nz*(L.d+.6)+tz*u,fy=floorAt(x,z,.1,L.y0+.4);if(Math.abs(x)>MAP-1||Math.abs(z)>MAP-1||MAPOL&&typeof dtInPoly==='function'&&!dtInPoly(x,z,MAPOL)||MAPID==='aegean'&&typeof aeWalk==='function'&&!aeWalk(x,z))return false;return Math.abs(fy-L.y0)<.15&&!blockedAt(x,z,.2,fy+.1,fy+1.6)};
/* ---- Neon Block: a wet, used street. Rain puddles that pick up the neon, grime and run-off on the walls, litter
   underfoot, pipes up the building fronts. ---- */
function hqNeon(a){HQS=4242;HQ_AVOID=[.006,.008,.01];const grounds=[[.14,.13,.17],NPAL.tile,[.12,.11,.14],NPAL.floor],F=hqUp(a,c=>grounds.some(q=>hqNear(c,q)),8),cov=hqCover(a,grounds);
  const tints=[NEON.p,NEON.c,NEON.v,NEON.y];
  for(const[x,y,z]of hqRect(F,700,-44,44,-24,24,8)){if(!hqClear(x,y,z,.2,cov)||Math.abs(floorAt(x,z,.2,y+.05)-y)>.06)continue;const k=hr();
    if(k<.3){const t=hPick(tints),wc=[.05+t[0]*.045,.05+t[1]*.045,.06+t[2]*.045];/* the neon above, caught in the water */wc.wet=1;hqBlob(HQO,x,y+.004,z,hR(.4,1.3),wc,14)}
    else if(k<.55)hqBlob(HQO,x,y+.004,z,hR(.5,1.6),hr()<.5?[.07,.07,.08]:[.1,.09,.1],10);
    else if(k<.8){/* litter: flattened card, paper, a can */const n=1+Math.floor(hr()*3);for(let j=0;j<n;j++){const px=x+hR(-.7,.7),pz=z+hR(-.7,.7);if(Math.abs(floorAt(px,pz,.15,y+.05)-y)>.04||blockedAt(px,pz,.1,y+.02,y+.3))continue;
        if(hr()<.6){VM=0;const w=hR(.15,.4);box(HQO,px,y+.002+j*.003,pz,w,.004,w*hR(.6,1),hPick([[.62,.6,.56],[.5,.42,.3],[.45,.44,.5]]),null,hr()*3)}
        else{VM=7;const ry=hr()*6.28,L=.06;ncyl(HQO,[px-Math.cos(ry)*L,y+.035,pz-Math.sin(ry)*L],[px+Math.cos(ry)*L,y+.035,pz+Math.sin(ry)*L],.033,.033,hPick([[.6,.12,.14],[.15,.4,.6],[.7,.7,.72],[.2,.5,.2]]),8)}}}}
  /* building fronts: grime splashed up from the street, run-off under the window rows, drain pipes */
  const W=hqWalls(a,c=>hqNear(c,NPAL.wall)||hqNear(c,NPAL.wall2),2.2);
  for(const L of W){const len=L.u1-L.u0;if(len<1.5)continue;
    for(let u=L.u0+.8;u<L.u1-.8;u+=hR(1.4,2.4))if(hqFront(L,u))hqWallStain(L,u,L.y0+.02,hR(1.3,2.2),hR(.4,1.1),[.06,.06,.07],'base');
    for(let k=0;k<len/5;k++){const u=hR(L.u0+.6,L.u1-.6);if(!hqFront(L,u))continue;const top=hR(Math.min(L.y1-.3,3),L.y1-.2),H=hR(1.2,3.4);hqWallStain(L,u,Math.max(L.y0+.05,top-H),hR(.35,.8),Math.min(H,top-L.y0-.05),[.07,.07,.08],'streak',.009)}
    if(len>4&&L.y1>4&&hr()<.6){const u=hR(L.u0+.5,L.u1-.5),tx=-L.nz,tz=L.nx,x=L.nx*(L.d+.07)+tx*u,z=L.nz*(L.d+.07)+tz*u;if(L.on(u,L.y0+.5)&&L.on(u,L.y1-.3)&&!blockedAt(x,z,.05,L.y0+.1,L.y0+2)){VM=7;
      ncyl(HQO,[x,L.y0+.05,z],[x,L.y1-.15,z],.05,.05,[.16,.17,.19],6);for(let y=L.y0+1;y<L.y1-.3;y+=1.6)box(HQO,x,y,z,.14,.05,.14,[.12,.12,.14])}}}}

/* ---- Aegean: lived-in whitewash. Dust splashed up the foot of every wall, rust and rain streaks under sills and
   roof edges, bougainvillea over the walls, weeds in the paving joints and worn, dirtier paving where people walk. ---- */
function hqAegean(a){HQS=6161;HQ_AVOID=[];const grounds=[AEC.flag,AEC.stone],F=hqUp(a,c=>grounds.some(q=>hqNear(c,q)),6),cov=hqCover(a,grounds);
  for(const[x,y,z]of hqRect(F,900,-70,70,-62,62,6)){if(!hqClear(x,y,z,.2,cov)||Math.abs(floorAt(x,z,.2,y+.05)-y)>.06)continue;const k=hr();
    if(k<.45){const c=hPick([[.84,.8,.74],[.88,.86,.82],[.8,.79,.78]]).slice();c.rel=1;c.soft=1;hqBlob(HQO,x,y+.004,z,hR(.8,2.2),c,12)}
    else if(k<.49)for(let j=0;j<2;j++){const px=x+hR(-1,1),pz=z+hR(-1,1);if(Math.abs(floorAt(px,pz,.05,y+.05)-y)<.03&&!blockedAt(px,pz,.05,y+.02,y+.5))hqTuft(HQO,px,y,pz,hR(.45,.8),[HQC.weed,HQC.weed2,HQC.blade3])}}
  const W=hqWalls(a,c=>hqNear(c,AEC.lime)||hqNear(c,AEC.lime2),1.8);
  for(const L of W){const len=L.u1-L.u0;if(len<1.2)continue;
    for(let u=L.u0+.7;u<L.u1-.7;u+=hR(1.6,2.8))if(hqFront(L,u))hqWallStain(L,u,L.y0+.01,hR(1.1,1.9),hR(.3,.75),[.44,.39,.32],'base');
    for(let k=0;k<len/6;k++){const u=hR(L.u0+.5,L.u1-.5);if(!hqFront(L,u))continue;const top=L.y1-hR(.05,.3),H=hR(.6,1.8);hqWallStain(L,u,top-H,hR(.25,.6),H,[.58,.55,.48],'streak',.009)}
    if(L.y0<.3&&hr()<.18){/* weeds where the wall meets the paving */const tx=-L.nz,tz=L.nx;for(let j=0;j<Math.round(len*1.5);j++){const u=hR(L.u0+.2,L.u1-.2),o=hR(.06,.25),x=L.nx*(L.d+o)+tx*u,z=L.nz*(L.d+o)+tz*u,fy=floorAt(x,z,.05,L.y0+.3);
      if(Math.abs(fy-L.y0)<.08&&!blockedAt(x,z,.05,fy+.05,fy+.8))hqTuft(HQO,x,fy,z,hR(.5,.9),[HQC.weed,HQC.weed2,HQC.blade])}}}
  /* bougainvillea spilling over walls beside the doors and along the lanes */
  const cl=W.filter(L=>L.u1-L.u0>2.5&&L.y1-L.y0>2.6);let made=0;HQDBG.cl=cl.length;for(let t=0;t<4000&&made<34&&cl.length;t++){const L=hPick(cl),u=hR(L.u0+.8,L.u1-.8);if(!hqFront(L,u))continue;
    const top=Math.min(L.y1-.1,L.y0+hR(2.6,4)),H=hR(1.4,2.6),W2=hR(.8,1.8);if(!L.on(u,top)||!L.on(u,top-H)||!L.on(u-W2,top-.2)||!L.on(u+W2,top-.2))continue;made++;HQDBG.bou=made;
    const tx=-L.nz,tz=L.nx;
    /* body of the bush: leafy clumps standing off the wall, flowers mostly on the outside */
    if(typeof leafBall==='function')for(let k=0;k<Math.round(H*W2*5);k++){const v=hR(.1,H*.9),w=W2*(1-v/H*.75)*(.3+.6*hr()),uu=u+hR(-w,w),y=top-v;if(!L.on(uu,y))continue;const r=hR(.14,.26),off=r*.55,px=L.nx*(L.d+off)+tx*uu,pz=L.nz*(L.d+off)+tz*uu;
      leafBall(HQO,px,y,pz,r,hsh(hr()<.42?hPick([AEC.pink2,[.7,.2,.45]]):hPick([AEC.leaf,HQC.ivy]),hR(.75,.95)),.8)}
    VM=27;for(let k=0;k<Math.round(H*W2*90);k++){const v=hR(0,H),w=W2*(1-v/H*.75)*(.35+.65*hr()),uu=u+hR(-w,w),y=top-v;if(!L.on(uu,y))continue;
      const fl=hr()<.55,c=hsh(fl?hPick([AEC.pink,AEC.pink2,[.86,.3,.6]]):hPick([HQC.ivy,HQC.ivy2]),hR(.75,1)),sz=fl?hR(.035,.07):hR(.05,.1),off=.04+hr()*.3,px=L.nx*(L.d+off)+tx*uu,pz=L.nz*(L.d+off)+tz*uu,lx=tx*sz,lz=tz*sz,tl=hR(-.6,.6);
      tri2(HQO,[px-lx,y,pz-lz],[px+lx*.2+L.nx*.05,y-sz*.9,pz+lz*.2+L.nz*.05],[px+lx,y+tl*sz,pz+lz],[L.nx,0,L.nz],c);tri2(HQO,[px-lx,y,pz-lz],[px+lx,y+tl*sz,pz+lz],[px-lx*.2+L.nx*.05,y+sz*.9,pz-lz*.2+L.nz*.05],[L.nx,0,L.nz],c)}
    /* the woody trunk climbing from the ground */const bx=L.nx*(L.d+.04)+tx*u,bz=L.nz*(L.d+.04)+tz*u;beam(HQO,[bx,L.y0,bz],[bx+tx*hR(-.3,.3),top-H*.4,bz+tz*hR(-.3,.3)],.03,HQC.twig)}}
