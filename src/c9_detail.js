/* ===== c9: lived-in detail. Small things on the ground along the foot of walls: fallen pots and shards,
   loose bricks and rubble, litter, cans, weeds, trash bags and cables. Everything here is lower than the
   0.45 m step height and has no collision, so it can never snag movement, block a route or change bot paths.
   It has its own random stream (seeded per map), so every player sees the same layout and nothing else moves. ===== */
const DT={terra:[.62,.3,.18],terra2:[.5,.24,.14],soil:[.22,.15,.1],brick:[.5,.22,.16],brick2:[.42,.19,.14],rub:[.48,.45,.41],rub2:[.36,.34,.31],
  paper:[.72,.7,.63],paper2:[.6,.58,.5],can:[.55,.18,.16],can2:[.3,.42,.55],weed:[.26,.36,.14],weed2:[.34,.42,.18],bag:[.07,.07,.08],bag2:[.12,.13,.12],
  cable:[.03,.03,.035],pal:[.46,.36,.24],oil:[.03,.03,.03],petal:[.75,.2,.45]};
for(const k in DT)MATMAP.set(DT[k],k==='rub'||k==='rub2'?2:k==='oil'?8:0);
let DSD=1,DETAIL_LOG=[];const drd=()=>(DSD=(DSD*48271)%2147483647)/2147483647,DD=(a,b)=>a+drd()*(b-a),DPick=a=>a[Math.floor(drd()*a.length)];
function dtInPoly(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,zi]=P[i],[xj,zj]=P[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
function dtDetailFree(x,z,r){if(Math.abs(x)>MAP-1.5||Math.abs(z)>MAP-1.5)return false;if(MAPOL&&!dtInPoly(x,z,MAPOL))return false;if(typeof aeWalk==='function'&&MAPID==='aegean'&&!aeWalk(x,z))return false;
  if(blockedAt(x,z,r,.05,1.9))return false;if(floorAt(x,z,r,3)>.08)return false;for(const s of SITES)if(Math.hypot(s.x-x,s.z-z)<s.r+1)return false;return true}
/* points just in front of tall walls, facing out; each is [x,z,yaw along the wall,brickWall] */
function dtWallFeet(step){const out=[];for(const b of COLL){if(b.y1-b.y0<2.4||b.y0>.2)continue;const L=[[b.x0,b.z0,b.x1,b.z0,0,-1],[b.x0,b.z1,b.x1,b.z1,0,1],[b.x0,b.z0,b.x0,b.z1,-1,0],[b.x1,b.z0,b.x1,b.z1,1,0]];
  for(const[x0,z0,x1,z1,nx,nz]of L){const len=Math.hypot(x1-x0,z1-z0);if(len<1.2)continue;for(let u=.6;u<len-.6;u+=step){const t=u/len,o=DD(.25,.55),x=x0+(x1-x0)*t+nx*o,z=z0+(z1-z0)*t+nz*o;if(dtDetailFree(x,z,.2))out.push([x,z,Math.atan2(nx,nz),b,nx,nz,u,len,x0+(x1-x0)*t,z0+(z1-z0)*t])}}}
  for(let i=out.length-1;i>0;i--){const j=Math.floor(drd()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
function dtOpenPts(n){const out=[];for(let i=0;i<n*8&&out.length<n;i++){const x=DD(-MAP,MAP),z=DD(-MAP,MAP);if(dtDetailFree(x,z,.4))out.push([x,z])}return out}
/* ---- the pieces ---- */
function dtFallenPot(a,x,z,ry,big){DETAIL_LOG.push(['fallenPot',x,z]);const s=big?1.25:1,co=Math.cos(ry),si=Math.sin(ry),L=(u,v)=>[x+u*co+v*si,z-u*si+v*co];
  /* body on its side, a rim, the base, soil spilling out of the mouth and a few shards */
  {const[px,pz]=L(0,0);rbox(a,px,0,pz,.26*s,.24*s,.4*s,DT.terra,ry)}{const[px,pz]=L(0,.22*s);rbox(a,px,.01,pz,.31*s,.28*s,.06*s,DT.terra2,ry)}
  {const[px,pz]=L(0,-.21*s);rbox(a,px,.02,pz,.2*s,.18*s,.04*s,DT.terra2,ry)}
  {const[px,pz]=L(DD(-.05,.05),.42*s);rbox(a,px,0,pz,.36*s,.05,.34*s,DT.soil,ry+DD(-.4,.4))}
  for(let k=0;k<3;k++){const[px,pz]=L(DD(-.4,.4),DD(.1,.7));rbox(a,px,0,pz,DD(.05,.11),.025,DD(.04,.09),DPick([DT.terra,DT.terra2]),DD(0,3.14))}
  if(MAPID==='aegean'&&drd()<.6)for(let k=0;k<4;k++){const[px,pz]=L(DD(-.3,.3),DD(.3,.8));rbox(a,px,.005,pz,.035,.012,.035,DT.petal,DD(0,3))}}
function dtShards(a,x,z,n,cols){for(let k=0;k<n;k++)rbox(a,x+DD(-.35,.35),0,z+DD(-.35,.35),DD(.04,.12),DD(.015,.035),DD(.03,.09),DPick(cols),DD(0,3.14))}
function dtLooseBricks(a,x,z,ry,n){DETAIL_LOG.push(['looseBricks',x,z]);for(let k=0;k<n;k++){const u=DD(-.6,.6),v=DD(-.3,.3),co=Math.cos(ry),si=Math.sin(ry),stack=k>2&&drd()<.3?.07:0;
  rbox(a,x+u*co+v*si,stack,z-u*si+v*co,.22,.07,.1,DPick([DT.brick,DT.brick2,DT.brick]),ry+DD(-.7,.7))}
  if(drd()<.6)dtShards(a,x,z,4,[DT.brick2,DT.rub2])}
function dtRubble(a,x,z){DETAIL_LOG.push(['rubble',x,z]);const n=Math.floor(DD(6,12));for(let k=0;k<n;k++){const r=DD(0,.55),t=DD(0,6.28),s=DD(.1,.3),h=Math.max(.04,(.38-r*.5)*DD(.4,1));rbox(a,x+Math.cos(t)*r,0,z+Math.sin(t)*r,s,h,s*DD(.6,1.3),DPick([DT.rub,DT.rub2,DT.rub]),DD(0,3.14))}
  dtShards(a,x,z,6,[DT.rub,DT.rub2])}
function dtLitter(a,x,z,n){for(let k=0;k<n;k++){const px=x+DD(-.8,.8),pz=z+DD(-.8,.8),u=drd();
  if(u<.6)rbox(a,px,.004,pz,DD(.16,.24),.006,DD(.2,.3),DPick([DT.paper,DT.paper2]),DD(0,3.14));
  else{const lie=drd()<.7;rbox(a,px,0,pz,lie?.12:.065,lie?.065:.12,.065,DPick([DT.can,DT.can2]),DD(0,3.14))}}}
function dtWeeds(a,x,z){const n=Math.floor(DD(4,8));for(let k=0;k<n;k++){const h=DD(.08,.26),t=DD(0,6.28),r=DD(0,.14);rbox(a,x+Math.cos(t)*r,0,z+Math.sin(t)*r,.025,h,.07,DPick([DT.weed,DT.weed2]),DD(0,3.14))}}
function dtTrashBags(a,x,z,ry){DETAIL_LOG.push(['trashBags',x,z]);const n=Math.floor(DD(2,4));for(let k=0;k<n;k++){const u=DD(-.4,.4),v=DD(-.2,.2),co=Math.cos(ry),si=Math.sin(ry),s=DD(.34,.46);rbox(a,x+u*co+v*si,0,z-u*si+v*co,s,DD(.26,.38),s*DD(.8,1.1),DPick([DT.bag,DT.bag2]),DD(0,3.14))}dtLitter(a,x,z,3)}
function dtCableRun(a,x,z,ry){const L=DD(1.5,3.5),co=Math.cos(ry),si=Math.sin(ry);let px=x,pz=z,dy=ry+Math.PI/2;for(let k=0;k<4;k++){const seg=L/4;dy+=DD(-.35,.35);const nx=px+Math.cos(dy)*seg,nz=pz-Math.sin(dy)*seg;
  rbox(a,(px+nx)/2,0,(pz+nz)/2,seg,.025,.025,DT.cable,dy);px=nx;pz=nz}}
function dtOilStain(a,x,z){const r=DD(.4,.9);VM=8;rbox(a,x,.003,z,r*2,.002,r*1.4,DT.oil,DD(0,3.14))}
function dtPallet(a,x,z,ry){DETAIL_LOG.push(['pallet',x,z]);const co=Math.cos(ry),si=Math.sin(ry);for(let k=-2;k<=2;k++){const u=k*.25;rbox(a,x+u*co,.1,z-u*si,.1,.02,1.2,DT.pal,ry)}for(const v of[-.5,0,.5])rbox(a,x+v*si,0,z+v*co,1.1,.1,.1,DT.pal,ry)}

/* ===== set pieces: bigger things to look at. Solid ones stand against a wall, never in a doorway, never narrowing a
   passage below 1.8 m, keep clear of spawns, and get collision (so bots path round them). High ones are visual only. ===== */
const DS2={steel:[.42,.44,.46],steel2:[.3,.32,.34],white:[.8,.8,.78],wood:[.44,.3,.18],wood2:[.36,.24,.14],cloth:[[.75,.72,.66],[.3,.45,.62],[.7,.3,.3],[.85,.78,.4]],
  tank:[.82,.82,.8],solar:[.08,.12,.2],drum:[[.5,.16,.12],[.2,.3,.42],[.3,.36,.2]],tyre:[.06,.06,.06],sand:[.55,.5,.38],vend:[.16,.18,.22],yellow:[.78,.6,.12]};
MATMAP.set(DS2.steel,5);MATMAP.set(DS2.steel2,5);MATMAP.set(DS2.tank,5);MATMAP.set(DS2.sand,4);
/* is there room for a w (along the wall) x d (out from it) footprint at this foot point? */
function dtRoom(f,w,d,clear){clear=clear||1.8;const[x,z,ry,b,nx,nz,u,len,wx,wz]=f;if(u<w/2+.5||u>len-w/2-.5)return null;
  const cx=wx+nx*(d/2+.02),cz=wz+nz*(d/2+.02),tx=-nz,tz=nx,hw=w/2;
  for(const s of[-1,0,1]){const px=cx+tx*hw*s*.9,pz=cz+tz*hw*s*.9;if(!dtDetailFree(px,pz,.15))return null;
    if(blockedAt(px+nx*(d/2+1.8),pz+nz*(d/2+1.8),.2,.3,1.8)||blockedAt(px+nx*(d/2+clear),pz+nz*(d/2+clear),.2,.3,1.8))return null}
  for(const st of SPAWNS)if(Math.hypot(st[0]-cx,st[1]-cz)<2.2)return null;
  return{cx,cz,nx,nz,tx,tz,ry:Math.atan2(nx,nz)}}
/* vending machines only go on a long stretch of wall: the wall has to carry on 2.5 m past each side (so never beside a doorway,
   opening or corner) and there has to be a clear 2.6 m walkway in front */
function dtVendOk(R){const{cx,cz,nx,nz,tx,tz}=R;for(const s of[-1,1])for(const k of[.8,1.6,2.5]){const px=cx+tx*s*(.5+k)-nx*.6,pz=cz+tz*s*(.5+k)-nz*.6;if(!blockedAt(px,pz,.05,.5,1.8))return false}
  for(const s of[-1,-.5,0,.5,1]){const px=cx+tx*s*1.2,pz=cz+tz*s*1.2;for(const r of[1,1.8,2.6,3.2])if(blockedAt(px+nx*r,pz+nz*r,.25,.3,1.8))return false}return true}
/* collision box: sx along the wall, sz out from it */
function dtColl(R,sx,sz,h){const al=Math.abs(R.tx)>.5,hx=(al?sx:sz)/2,hz=(al?sz:sx)/2;COLL.push({x0:R.cx-hx,x1:R.cx+hx,y0:0,y1:h,z0:R.cz-hz,z1:R.cz+hz,nd:1})}
function dtCafe(a,R){const{cx,cz,tx,tz,ry}=R;ncyl(a,[cx,0,cz],[cx,.72,cz],.04,.04,DS2.steel2,6);ncyl(a,[cx,.72,cz],[cx,.76,cz],.38,.38,DS2.white,12);
  for(const s of[-1,1]){const x=cx+tx*s*.62,z=cz+tz*s*.62;rbox(a,x,.44,z,.4,.04,.4,DS2.wood,ry);for(const q of[[-1,-1],[1,-1],[-1,1],[1,1]])rbox(a,x+q[0]*.16,0,z+q[1]*.16,.035,.44,.035,DS2.wood2,ry);
    rbox(a,x+tx*s*.18,.46,z+tz*s*.18,Math.abs(tx)>.5?.04:.4,.45,Math.abs(tx)>.5?.4:.04,DS2.wood,0)}
  dtColl(R,1.9,.9,.8)}
function dtDrums(a,R,n){const{cx,cz,tx,tz}=R;const c=DPick(DS2.drum);for(let k=0;k<n;k++){const o=(k-(n-1)/2)*.62,x=cx+tx*o+DD(-.04,.04),z=cz+tz*o+DD(-.04,.04);
  ncyl(a,[x,0,z],[x,.88,z],.29,.29,drd()<.25?DPick(DS2.drum):c,12);ncyl(a,[x,.3,z],[x,.33,z],.3,.3,DS2.steel2,12);ncyl(a,[x,.6,z],[x,.63,z],.3,.3,DS2.steel2,12)}dtColl(R,n*.62,.62,.9)}
function dtTyres(a,R){const{cx,cz,tx,tz}=R;for(const o of[-.4,.4]){const n=Math.floor(DD(2,5));for(let k=0;k<n;k++){const x=cx+tx*o,z=cz+tz*o,y=k*.22;ncyl(a,[x,y,z],[x,y+.22,z],.36,.36,DS2.tyre,12);ncyl(a,[x,y+.215,z],[x,y+.225,z],.18,.18,[.02,.02,.02],10)}}dtColl(R,1.6,.8,.9)}
function dtSandbags(a,R,w){const{cx,cz,tx,tz,ry}=R;for(let row=0;row<3;row++){const n=Math.floor(w/.55)-(row%2);for(let k=0;k<n;k++){const o=(k-(n-1)/2)*.55,x=cx+tx*o,z=cz+tz*o;rbox(a,x,row*.24,z,.52,.24,.36,DS2.sand,ry+Math.PI/2+DD(-.06,.06))}}dtColl(R,w,.5,.75)}
function dtVending(a,R){const{cx,cz,nx,nz,tx,tz,ry}=R;rbox(a,cx,0,cz,.95,1.95,.8,DS2.vend,ry);const fx=cx+nx*.41,fz=cz+nz*.41,c=DPick([[.4,1.6,2.2],[2.3,.5,1.7],[2.2,1.6,.4]]);
  box(a,fx,.85,fz,Math.abs(nx)>.5?.03:.6,1,Math.abs(nx)>.5?.6:.03,c);rbox(a,fx+tx*.33,.7,fz+tz*.33,.12,.5,.06,DS2.steel,ry);dtColl(R,.95,.8,1.95)}
function dtScreen(a,f){const[x,z,ry,b,nx,nz,u,len,wx,wz]=f;const c=DPick([[2.4,.4,1.9],[.3,2.2,2.6],[2.5,1.8,.4],[1.4,.5,2.5]]),y=DD(2.8,4.2),w=DD(1.4,2.4),h=w*.56;
  box(a,wx+nx*.06,y,wz+nz*.06,Math.abs(nx)>.5?.06:w,h,Math.abs(nx)>.5?w:.06,c);box(a,wx+nx*.1,y+h*.2,wz+nz*.1,Math.abs(nx)>.5?.04:w*.7,h*.12,Math.abs(nx)>.5?w*.7:.04,[2.6,2.6,2.6])}
function dtForklift(a,R){const{cx,cz,nx,nz,tx,tz,ry}=R;const Y=DS2.yellow;rbox(a,cx,.25,cz,1.1,.9,1.9,Y,ry);rbox(a,cx-nx*.1,1.15,cz-nz*.1,1,.06,1.2,DS2.steel2,ry);
  for(const s of[-1,1]){rbox(a,cx+tx*s*.45,1.15,cz+tz*s*.45,.06,1.1,.06,DS2.steel2,ry);rbox(a,cx+tx*s*.45+nx*.5,1.15,cz+tz*s*.45+nz*.5,.06,1.1,.06,DS2.steel2,ry)}
  for(const s of[-1,1])for(const q of[-.6,.6]){const x=cx+tx*s*.5+nx*q,z=cz+tz*s*.5+nz*q;ncyl(a,[x-tx*.1,.28,z-tz*.1],[x+tx*.1,.28,z+tz*.1],.28,.28,DS2.tyre,10)}
  dtColl(R,1.2,2.2,2.3)}
function dtLaundry(a,f){const[x,z,ry,b,nx,nz,u,len,wx,wz]=f;const r=rayWorld([wx+nx*.05,3.3,wz+nz*.05],[nx,0,nz],6);if(!r.b||r.t<2||r.t>5.5)return false;
  const L=r.t,ex=wx+nx*L,ez=wz+nz*L,mx=(wx+ex)/2,mz=(wz+ez)/2,X=Math.abs(nx)>.5;rbox(a,mx,3.3,mz,X?L:.02,.02,X?.02:L,[.2,.2,.2],0);
  const n=Math.floor(L/.6);for(let k=0;k<n;k++){const t=(k+.5)/n-.5,px=mx+nx*t*L*.9,pz=mz+nz*t*L*.9,h=DD(.35,.7),w=DD(.3,.5);if(drd()<.25)continue;rbox(a,px,3.28-h,pz,X?w:.02,h,X?.02:w,DPick(DS2.cloth),0)}return true}
function dtRoofKit(a){let n=0;const tops=COLL.filter(b=>b.y1>3.4&&b.y1<12&&(b.x1-b.x0)>3.5&&(b.z1-b.z0)>3.5&&!b.stair).sort(()=>drd()-.5);
  for(const b of tops){if(n>=14)break;const y=b.y1,x=DD(b.x0+1.2,b.x1-1.2),z=DD(b.z0+1.2,b.z1-1.2);if(COLL.some(o=>o!==b&&o.y0<y+1.5&&o.y1>y+.05&&x>o.x0-.8&&x<o.x1+.8&&z>o.z0-.8&&z<o.z1+.8))continue;n++;
    const k=drd();if(k<.45){ncyl(a,[x-.6,y+.7,z],[x+.6,y+.7,z],.42,.42,DS2.tank,12);for(const s of[-.45,.45])rbox(a,x+s,y,z,.06,.3,.6,DS2.steel2,0);COLL.push({x0:x-.7,x1:x+.7,y0:y,y1:y+1.15,z0:z-.45,z1:z+.45,nd:1})}
    else if(k<.8){ncyl(a,[x,y,z],[x,y+1.8,z],.025,.02,DS2.steel2,5);for(let i=0;i<4;i++)rbox(a,x,y+1+i*.2,z,.9-i*.15,.02,.02,DS2.steel2,DD(0,.2))}
    else{ncyl(a,[x,y,z],[x,y+.9,z],.03,.03,DS2.steel2,5);ncyl(a,[x,y+.95,z],[x+.25,y+1.2,z],.45,.05,DS2.white,10)}}}
function addSet(a){const id=MAPID;const sd={aegean:5,ashfall:9,neon:13,yard:17}[id];if(!sd)return;DSD=sd*104729%2147483647;const m0=MAT;MAT=0;const F=dtWallFeet(1.6);
  const place=(n,w,d,fn,clear)=>{let c=0;for(let i=0;i<F.length&&c<n;i++){const R=dtRoom(F[i],w,d,clear);if(R){if(fn(R)===false)continue;DETAIL_LOG.push([fn.name||'set',R.cx,R.cz]);F.splice(i,1);i--;c++}}return c};
  if(id==='aegean'){place(8,2,1,function cafe(R){dtCafe(a,R)},4.5);/* café tables only where the street opens out */let k=0;for(const f of F){if(k>=8)break;if(dtLaundry(a,f))k++}/* no roof kit: the roofs are out of reach behind an invisible barrier */}
  if(id==='ashfall'){place(10,1.9,.7,function drums(R){dtDrums(a,R,3);if(drd()<.4)dtOilStain(a,R.cx+R.nx*.7,R.cz+R.nz*.7)});place(6,2.4,.6,function sandbags(R){dtSandbags(a,R,2.4)});place(5,1.7,.9,function tyres(R){dtTyres(a,R)});dtRoofKit(a)}
  if(id==='neon'){place(8,1,.85,function vending(R){if(!dtVendOk(R))return false;dtVending(a,R)},2.6);let k=0;for(const f of F){if(k>=12)break;if(f[6]>1.6&&f[6]<f[7]-1.6){dtScreen(a,f);k++}}}
  if(id==='yard'){place(3,1.4,2.6,function forklift(R){dtForklift(a,R);dtOilStain(a,R.cx+R.nx*.3,R.cz+R.nz*.3)});place(8,1.9,.7,function drums(R){dtDrums(a,R,3);if(drd()<.6)dtOilStain(a,R.cx+R.nx*.7,R.cz+R.nz*.7)});place(6,1.7,.9,function tyres(R){dtTyres(a,R)})}
  MAT=m0}

/* ===== flicker fix: two visible faces in the same plane, facing the same way and overlapping, fight for the same
   depth and shimmer. For each such pair, lift the smaller face 8 mm off the larger one along its normal. ===== */
function dtDepthFix(A,off){off=off||.008;const t0=performance.now(),nt=A.length/30,B=new Map(),info=new Float32Array(nt*6);let moved=0;
  for(let t=0;t<nt;t++){const o=t*30;const ax=[A[o+3],A[o+4],A[o+5]];let k=-1;for(let i=0;i<3;i++)if(Math.abs(ax[i])>.999)k=i;if(k<0)continue;
    const sg=Math.sign(ax[k]);if(k===1&&sg<0&&A[o+1]<.03)continue;/* undersides on the ground never show */
    if(A[o+(k)]!==A[o+10+k]||A[o+k]!==A[o+20+k]){/* not exactly in the plane: skip (bevels) */const d0=A[o+k],d1=A[o+10+k],d2=A[o+20+k];if(Math.abs(d0-d1)>.001||Math.abs(d0-d2)>.001)continue}
    const u=(k+1)%3,v=(k+2)%3,key=k*2+(sg>0?1:0)+'|'+Math.round(A[o+k]*500);
    let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(let q=0;q<3;q++){const U=A[o+q*10+u],V=A[o+q*10+v];u0=Math.min(u0,U);u1=Math.max(u1,U);v0=Math.min(v0,V);v1=Math.max(v1,V)}
    info.set([u0,u1,v0,v1,k,sg],t*6);if(!B.has(key))B.set(key,[]);B.get(key).push(t)}
  const area=t=>{const o=t*30,a=[A[o+10]-A[o],A[o+11]-A[o+1],A[o+12]-A[o+2]],b=[A[o+20]-A[o],A[o+21]-A[o+1],A[o+22]-A[o+2]];return Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])/2};
  const P2=(t,u,v)=>{const o=t*30;return[[A[o+u],A[o+v]],[A[o+10+u],A[o+10+v]],[A[o+20+u],A[o+20+v]]]};
  const sep=(P,Q)=>{for(const T of[P,Q])for(let i=0;i<3;i++){const a=T[i],b=T[(i+1)%3],nx=b[1]-a[1],ny=a[0]-b[0];let p0=1e9,p1=-1e9,q0=1e9,q1=-1e9;for(const p of P){const d=p[0]*nx+p[1]*ny;p0=Math.min(p0,d);p1=Math.max(p1,d)}for(const p of Q){const d=p[0]*nx+p[1]*ny;q0=Math.min(q0,d);q1=Math.max(q1,d)}
    const s=Math.hypot(nx,ny)*.002;if(p1<=q0+s||q1<=p0+s)return true}return false};
  const lift=new Map();
  for(const[key,L]of B){if(L.length<2)continue;const G=new Map(),C=2;
    for(const t of L){const i=t*6;for(let gu=Math.floor(info[i]/C);gu<=Math.floor(info[i+1]/C);gu++)for(let gv=Math.floor(info[i+2]/C);gv<=Math.floor(info[i+3]/C);gv++){const g=gu+','+gv;if(!G.has(g))G.set(g,[]);G.get(g).push(t)}}
    const seen=new Set();for(const cell of G.values())for(let a=0;a<cell.length;a++)for(let b=a+1;b<cell.length;b++){const x=cell[a],y=cell[b],pk=x<y?x+'_'+y:y+'_'+x;if(seen.has(pk))continue;seen.add(pk);
      const ix=x*6,iy=y*6;if(info[ix+1]<=info[iy]||info[iy+1]<=info[ix]||info[ix+3]<=info[iy+2]||info[iy+3]<=info[ix+2])continue;
      const ox=x*30,oy=y*30;if(Math.abs(A[ox+6]-A[oy+6])<.01&&Math.abs(A[ox+7]-A[oy+7])<.01&&Math.abs(A[ox+8]-A[oy+8])<.01&&A[ox+9]===A[oy+9])continue;/* same look: harmless */
      const k=info[ix+4],u=(k+1)%3,v=(k+2)%3;if(sep(P2(x,u,v),P2(y,u,v)))continue;
      const small=area(x)<=area(y)?x:y;lift.set(small,Math.max(lift.get(small)||0,1))}}
  for(const[t,n]of lift){const i=t*6,k=info[i+4],sg=info[i+5],o=t*30;for(let q=0;q<3;q++)A[o+q*10+k]+=sg*off;moved++}
  DT_FIX={moved,ms:performance.now()-t0};return moved}
let DT_FIX=null;
/* ---- per map ---- */
/* Clutter has to have come from somewhere: a fallen pot lies next to the pots it came from, loose bricks and rubble
   only under brick walls, bags of rubbish pile up by corners and doorways, cables run down from a box on the wall,
   oil stains sit under the machines that leak them. Nothing is scattered in open ground. */
function dtWallColour(b){if(!DT_WALLC)return null;for(const w of DT_WALLC){if(Math.abs(w.x0-b.x0)<.05&&Math.abs(w.x1-b.x1)<.05&&Math.abs(w.z0-b.z0)<.05&&Math.abs(w.z1-b.z1)<.05)return w.c}return null}
const dtIsBrick=c=>!!c&&(c===PAL.brick||c===PAL.brick2||(c[0]>c[1]*1.35&&c[0]>.35&&c[0]<.62));
function dtNearEnd(f,m){return f[6]<m||f[6]>f[7]-m}
function dtCableRise(a,f){const[x,z,ry,b,nx,nz,u,len,wx,wz]=f,h=DD(2.2,2.8),X=Math.abs(nx)>.5;
  rbox(a,wx+nx*.05,0,wz+nz*.05,X?.025:.025,h,X?.025:.025,DT.cable,0);rbox(a,wx+nx*.07,h,wz+nz*.07,X?.1:.3,.4,X?.3:.1,[.34,.35,.33],0);
  let px=wx+nx*.12,pz=wz+nz*.12,dy=Math.atan2(nx,nz)+Math.PI/2+DD(-.4,.4);for(let k=0;k<3;k++){const seg=DD(.4,.8);dy+=DD(-.5,.5);const qx=px+Math.sin(dy)*seg,qz=pz+Math.cos(dy)*seg;rbox(a,(px+qx)/2,0,(pz+qz)/2,seg,.025,.025,DT.cable,dy-Math.PI/2);px=qx;pz=qz}}
function addDetail(a){DETAIL_LOG=[];const id=MAPID,seed={aegean:11,ashfall:23,neon:37,yard:41}[id];if(!seed)return;DSD=seed*7919;const m0=MAT;MAT=0;
  const F=dtWallFeet(id==='yard'?3:2.2),take=(n,ok)=>{const o=[];for(let i=0;i<F.length&&o.length<n;i++)if(!ok||ok(F[i])){o.push(F[i]);F.splice(i,1);i--}return o};
  if(id==='aegean'){
    /* knocked over beside the pots standing by doorways */
    for(const p of (DT_POTS||[]).slice().sort(()=>drd()-.5).slice(0,18)){const t=DD(0,6.28),r=DD(.6,.95),x=p[0]+Math.cos(t)*r,z=p[1]+Math.sin(t)*r;if(dtDetailFree(x,z,.25))dtFallenPot(a,x,z,Math.atan2(x-p[0],z-p[1])+DD(-.5,.5),drd()<.3)}
    for(const f of take(40))dtWeeds(a,f[0],f[1]);for(const f of take(8,f=>dtNearEnd(f,1.5)))dtLitter(a,f[0],f[1],2)}
  if(id==='ashfall'){const brick=f=>dtIsBrick(dtWallColour(f[3]));
    for(const f of take(26,brick))dtLooseBricks(a,f[0],f[1],f[2],Math.floor(DD(3,7)));for(const f of take(12,brick))dtRubble(a,f[0],f[1]);
    for(const f of take(26))dtWeeds(a,f[0],f[1]);for(const f of take(22,f=>dtNearEnd(f,2)))dtLitter(a,f[0],f[1],Math.floor(DD(2,5)))}
  if(id==='neon'){for(const f of take(22,f=>dtNearEnd(f,1.8)))dtTrashBags(a,f[0],f[1],f[2]);for(const f of take(10,f=>f[6]>1&&f[6]<f[7]-1))dtCableRise(a,f);
    for(const f of take(14,f=>dtNearEnd(f,2)))dtLitter(a,f[0],f[1],Math.floor(DD(2,4)))}
  if(id==='yard'){for(const f of take(8))dtPalletStack(a,f[0],f[1],f[2]);for(const f of take(12,f=>dtNearEnd(f,2)))dtLitter(a,f[0],f[1],Math.floor(DD(2,3)));for(const f of take(12))dtWeeds(a,f[0],f[1])}
  MAT=m0}
function dtPalletStack(a,x,z,ry){DETAIL_LOG.push(['palletStack',x,z]);const n=drd()<.5?1:Math.floor(DD(2,4));for(let k=0;k<n;k++){const y=k*.14,r=ry+DD(-.08,.08),co=Math.cos(r),si=Math.sin(r);
  for(let i=-2;i<=2;i++){const u=i*.25;rbox(a,x+u*co,y+.1,z-u*si,.1,.02,1.2,DT.pal,r)}for(const v of[-.5,0,.5])rbox(a,x+v*si,y,z+v*co,1.1,.1,.1,DT.pal,r)}}
{const _mc=mkChunked;mkChunked=function(arr){if(arr&&arr.length&&!DETAIL_DONE){DETAIL_DONE=true;if(!DT_LITE)try{addDetail(arr)}catch(e){console.warn('detail',e)}try{addSet(arr,arr)}catch(e){console.warn('set',e)}try{dtSeal(arr)}catch(e){console.warn('seal',e)}
  /* bevelled boxes only land in the array when it is chunked, so fix flicker after that and chunk again if anything moved */
  let m=_mc(arr);let mv=0;if(!DT_LITE)try{mv=dtDepthFix(arr,.008);if(mv)mv+=dtDepthFix(arr,.016)}catch(e){console.warn('depthfix',e)}if(mv){gl.deleteBuffer(m.b);m=_mc(arr)}return m}return _mc(arr)}}
let DETAIL_DONE=false,DT_REC=null,DT_LITE=false,DT_WALLC=null,DT_POTS=null;
/* the menu's map pictures only need the layout: skip the ground clutter and the flicker pass while they're drawn */
{const _pb=mapPreviewsBuild;mapPreviewsBuild=function(){DT_LITE=true;try{return _pb.apply(this,arguments)}finally{DT_LITE=false}}}
{const _g=genMap;genMap=function(){DETAIL_DONE=false;DT_REC=[];DT_WALLC=[];DT_POTS=[];const _b=box;
  box=function(a,x,y,z,sx,sy,sz,c,ct,ry){if(DT_REC&&sy>=2.4&&y<.05){if(Math.min(sx,sz)>=2)DT_REC.push([a,x,z,sx,sz,sy,ry||0]);if(!ry)DT_WALLC.push({x0:x-sx/2,x1:x+sx/2,z0:z-sz/2,z1:z+sz/2,c})}return _b.apply(this,arguments)};
  const _nc=ncyl;ncyl=function(a,p,q,r1,r2,c){if(DT_REC&&typeof AEC!=='undefined'&&c===AEC.terr&&p[1]<.05)DT_POTS.push([p[0],p[2]]);return _nc.apply(this,arguments)};
  try{return _g.apply(this,arguments)}finally{box=_b;ncyl=_nc;DT_REC=null}}}
/* big solid-looking blocks (backdrop buildings at the edge of play) that a player could walk into: give them collision */
function dtSeal(arr){if(!DT_REC)return 0;let n=0;for(const[a,x,z,sx,sz,sy,ry]of DT_REC){if(a!==arr)continue;const q=Math.abs(Math.sin(ry)),c=Math.abs(Math.cos(ry));if(q>.02&&c>.02)continue;
  const hx=(c>.5?sx:sz)/2,hz=(c>.5?sz:sx)/2;let open=false;
  for(let u=-.9;u<=.9&&!open;u+=.15)for(let v=-.9;v<=.9;v+=.15){const px=x+u*hx,pz=z+v*hz;if(Math.abs(px)>MAP-.5||Math.abs(pz)>MAP-.5||(MAPOL&&!dtInPoly(px,pz,MAPOL)))continue;if(!blockedAt(px,pz,.3)){open=true;break}}
  if(open){COLL.push({x0:x-hx,x1:x+hx,y0:0,y1:sy,z0:z-hz,z1:z+hz,nd:1,seal:1});n++}}return n}
