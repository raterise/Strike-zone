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
  for(const[x0,z0,x1,z1,nx,nz]of L){const len=Math.hypot(x1-x0,z1-z0);if(len<1.2)continue;for(let u=.6;u<len-.6;u+=step){const t=u/len,o=DD(.25,.55),x=x0+(x1-x0)*t+nx*o,z=z0+(z1-z0)*t+nz*o;if(dtDetailFree(x,z,.2))out.push([x,z,Math.atan2(nx,nz),b])}}}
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
/* ---- per map ---- */
function addDetail(a){DETAIL_LOG=[];const id=MAPID,seed={aegean:11,ashfall:23,neon:37,yard:41}[id];if(!seed)return;DSD=seed*7919;const m0=MAT;MAT=0;
  const F=dtWallFeet(id==='yard'?3:2.2),take=n=>F.splice(0,Math.min(n,F.length));
  if(id==='aegean'){for(const[x,z,ry]of take(24))dtFallenPot(a,x,z,ry+DD(-.6,.6),drd()<.3);for(const[x,z]of take(20))dtShards(a,x,z,7,[DT.terra,DT.terra2]);
    for(const[x,z]of take(40))dtWeeds(a,x,z);for(const[x,z]of take(8))dtLitter(a,x,z,3);for(const[x,z,ry]of take(6))dtLooseBricks(a,x,z,ry,3)}
  if(id==='ashfall'){for(const[x,z,ry,b]of take(30))dtLooseBricks(a,x,z,ry,Math.floor(DD(3,7)));for(const[x,z]of take(18))dtRubble(a,x,z);
    for(const[x,z]of take(26))dtWeeds(a,x,z);for(const[x,z]of take(14))dtFallenPot(a,x,z,DD(0,6.28));for(const[x,z]of dtOpenPts(30))dtLitter(a,x,z,Math.floor(DD(2,5)))}
  if(id==='neon'){for(const[x,z,ry]of take(26))dtTrashBags(a,x,z,ry);for(const[x,z,ry]of take(16))dtCableRun(a,x,z,ry);for(const[x,z]of dtOpenPts(24))dtLitter(a,x,z,Math.floor(DD(2,4)));
    for(const[x,z]of take(8))dtFallenPot(a,x,z,DD(0,6.28))}
  if(id==='yard'){for(const[x,z]of dtOpenPts(14))dtOilStain(a,x,z);for(const[x,z,ry]of take(8))dtPallet(a,x,z,ry);for(const[x,z]of dtOpenPts(16))dtLitter(a,x,z,Math.floor(DD(2,4)));
    for(const[x,z]of take(10))dtRubble(a,x,z);for(const[x,z]of take(12))dtWeeds(a,x,z)}
  MAT=m0}
{const _mc=mkChunked;mkChunked=function(arr){if(arr&&arr.length&&!DETAIL_DONE){DETAIL_DONE=true;try{addDetail(arr)}catch(e){console.warn('detail',e)}}return _mc(arr)}}
let DETAIL_DONE=false;{const _g=genMap;genMap=function(){DETAIL_DONE=false;return _g.apply(this,arguments)}}
