/* ===== e2: living maps, the parts that move =====
   Birds, cats, boats, a working crane, flying cars, props that react to shots, paper that blows about,
   steam / spray / dust, and cracked glass. All of it is cosmetic and runs only on this machine:
   it has its own random stream, never touches collision, and nothing is sent over the network. */
const AL={key:null,t:0,last:0,seen:new WeakSet(),flocks:[],gulls:[],cats:[],boats:[],cars:[],props:[],papers:[],signs:[],crane:null,beacons:[],steam:[],spray:[],M:null};
let ALS=1;const alRnd=()=>(ALS=(ALS*16807)%2147483647)/2147483647,alR=(a,b)=>a+(b-a)*alRnd(),alPick=A=>A[Math.floor(alRnd()*A.length)];
const AL1=[1,1,1];
/* position * yaw * pitch * roll * scale, written straight into one scratch matrix (used immediately by the caller) so a frame allocates nothing */
const ALM=new Float32Array(16);
function alMat(x,y,z,ry,rx,rz,s,sy){s=s||1;const cy=Math.cos(ry||0),syw=Math.sin(ry||0),cx=Math.cos(rx||0),sx=Math.sin(rx||0),cz=Math.cos(rz||0),sz=Math.sin(rz||0),k=(sy||1)*s,m=ALM;
  const a0=cy*s,a1=0,a2=-syw*s,b0=syw*sx*s,b1=cx*s,b2=cy*sx*s;/* columns 0 and 1 of yaw*pitch, scaled */
  m[0]=a0*cz+b0*sz;m[1]=a1*cz+b1*sz;m[2]=a2*cz+b2*sz;m[3]=0;
  m[4]=(-a0*sz+b0*cz)*k/s;m[5]=(-a1*sz+b1*cz)*k/s;m[6]=(-a2*sz+b2*cz)*k/s;m[7]=0;
  m[8]=syw*cx*s;m[9]=-sx*s;m[10]=cy*cx*s;m[11]=0;m[12]=x;m[13]=y;m[14]=z;m[15]=1;return m}
function alDraw(mesh,m,tint){gl.uniform3fv(U.uTint,tint||AL1);gl.uniformMatrix4fv(U.uM,false,m);draw(mesh)}
/* ---------- meshes (local space, forward is -z, origin at the pivot) ---------- */
function alBuild(fn){const a=[],mt=MAT;MAT=0;try{fn(a)}finally{MAT=mt}const m=mkVBO(a);m.cpu=new Float32Array(a);return m}
/* batching: small things are transformed on the CPU into one buffer, so dozens of birds, cans and papers cost one draw call */
function alBuf(){return{b:null,n:0,f:new Float32Array(1<<14)}}
function alPush(B,mesh,m,tint){const src=mesh.cpu,need=B.n*10+src.length;if(need>B.f.length){const g=new Float32Array(Math.max(need,B.f.length*2));g.set(B.f.subarray(0,B.n*10));B.f=g}
  const f=B.f,t0=tint?tint[0]:1,t1=tint?tint[1]:1,t2=tint?tint[2]:1;let o=B.n*10;
  for(let i=0;i<src.length;i+=10){const x=src[i],y=src[i+1],z=src[i+2],nx=src[i+3],ny=src[i+4],nz=src[i+5];
    f[o]=m[0]*x+m[4]*y+m[8]*z+m[12];f[o+1]=m[1]*x+m[5]*y+m[9]*z+m[13];f[o+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
    const a=m[0]*nx+m[4]*ny+m[8]*nz,b=m[1]*nx+m[5]*ny+m[9]*nz,c=m[2]*nx+m[6]*ny+m[10]*nz,L=1/(Math.hypot(a,b,c)||1);f[o+3]=a*L;f[o+4]=b*L;f[o+5]=c*L;
    f[o+6]=src[i+6]*t0;f[o+7]=src[i+7]*t1;f[o+8]=src[i+8]*t2;f[o+9]=src[i+9];o+=10}B.n=o/10}
function alUpload(B,usage){if(!B.b)B.b=gl.createBuffer();if(!B.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,B.b);gl.bufferData(gl.ARRAY_BUFFER,B.f.subarray(0,B.n*10),usage)}
function alDrawB(B){if(!B||!B.n)return;gl.uniform3fv(U.uTint,AL1);gl.uniformMatrix4fv(U.uM,false,I4);draw({b:B.b,n:B.n})}
const ALB={dyn:alBuf(),rest:alBuf(),restDirty:true,dynFrame:-1};
function alMeshes(){if(AL.M)return AL.M;const B=boxFlat,M={};
  const W=[.92,.92,.94],Wd=[.76,.77,.8],Tl=[.56,.56,.6],Bk=[.85,.6,.22],Dk=[.06,.06,.07];
  M.body=alBuild(a=>{B(a,0,-.05,0,.12,.1,.26,W);B(a,0,-.03,.16,.08,.025,.13,Tl);B(a,.062,-.03,.02,.01,.06,.18,Wd);B(a,-.062,-.03,.02,.01,.06,.18,Wd);B(a,.03,-.09,0,.012,.04,.012,Bk);B(a,-.03,-.09,0,.012,.04,.012,Bk)});
  M.head=alBuild(a=>{B(a,0,-.02,-.04,.075,.075,.085,W);B(a,0,0,-.1,.022,.02,.05,Bk);B(a,.039,.02,-.06,.004,.012,.012,Dk);B(a,-.039,.02,-.06,.004,.012,.012,Dk)});
  M.wingL=alBuild(a=>B(a,.14,0,.02,.2,.014,.13,Wd));M.wingR=alBuild(a=>B(a,-.14,0,.02,.2,.014,.13,Wd));
  M.gwingL=alBuild(a=>{B(a,.2,0,.02,.32,.014,.14,Wd);B(a,.39,0,.03,.07,.015,.1,Dk)});M.gwingR=alBuild(a=>{B(a,-.2,0,.02,.32,.014,.14,Wd);B(a,-.39,0,.03,.07,.015,.1,Dk)});
  const C=[.92,.9,.86],Cs=[.66,.62,.58],Pk=[.85,.5,.55];
  /* cats from rounded pieces so they read as cats, not boxes: a curled loaf, a separate tail, and a standing pose for running off */
  const ear=(a,x,y,z,s,c)=>{const p=[x-.03*s,y,z+.012],q=[x+.03*s,y,z+.012],r=[x,y+.05,z],p2=[x-.03*s,y,z-.012],q2=[x+.03*s,y,z-.012];tri(a,p,q,r,[0,.3,1],c);tri(a,q2,p2,r,[0,.3,-1],c);tri(a,p2,p,r,[-1,.3,0],c);tri(a,q,q2,r,[1,.3,0],c)};
  M.catLoaf=alBuild(a=>{ncyl(a,[0,.1,.17],[0,.1,-.12],.1,.105,C,12);ncyl(a,[0,.1,.17],[0,.1,.2],.1,.06,C,12);ncyl(a,[0,.1,-.12],[0,.1,-.15],.105,.07,C,12);
    for(const z of[-.06,.02,.1])ncyl(a,[0,.1,z],[0,.1,z+.03],.106,.106,Cs,12);
    ncyl(a,[0,.12,-.13],[0,.12,-.24],.075,.07,C,12);ncyl(a,[0,.12,-.24],[0,.12,-.27],.07,.045,C,12);ear(a,-.04,.175,-.2,1,C);ear(a,.04,.175,-.2,1,C);
    B(a,.028,.13,-.272,.03,.006,.004,Dk);B(a,-.028,.13,-.272,.03,.006,.004,Dk);B(a,0,.105,-.276,.014,.01,.004,Pk);
    ncyl(a,[.06,.03,-.1],[.06,.03,-.22],.03,.028,C,8);ncyl(a,[-.06,.03,-.1],[-.06,.03,-.22],.03,.028,C,8)});
  M.catTail=alBuild(a=>{ncyl(a,[0,.03,0],[0,.03,-.14],.028,.026,C,8);ncyl(a,[0,.03,-.14],[0,.03,-.24],.026,.02,Cs,8)});
  M.catStand=alBuild(a=>{ncyl(a,[0,.24,.17],[0,.24,-.16],.085,.09,C,10);for(const[x,z]of[[.05,-.12],[-.05,-.12],[.05,.13],[-.05,.13]])ncyl(a,[x,0,z],[x,.22,z],.024,.028,C,6);
    ncyl(a,[0,.3,-.17],[0,.31,-.28],.07,.06,C,10);ear(a,-.035,.35,-.22,1,C);ear(a,.035,.35,-.22,1,C);B(a,.028,.31,-.29,.022,.018,.004,[.7,.8,.2]);B(a,-.028,.31,-.29,.022,.018,.004,[.7,.8,.2]);
    ncyl(a,[0,.28,.17],[0,.55,.24],.025,.018,C,6)});
  M.cans=[[.72,.12,.1],[.15,.3,.66],[.2,.52,.26],[.85,.75,.15]].map(c=>alBuild(a=>{ncyl(a,[0,-.06,0],[0,.06,0],.033,.033,c,10);ncyl(a,[0,.06,0],[0,.064,0],.03,.03,[.78,.78,.8],10)}));
  M.bottles=[[.12,.36,.18],[.38,.2,.07],[.55,.7,.72]].map(c=>{MATMAP.set(c,8);return alBuild(a=>{ncyl(a,[0,-.12,0],[0,.05,0],.036,.036,c,10);ncyl(a,[0,.05,0],[0,.09,0],.036,.013,c,10);ncyl(a,[0,.09,0],[0,.14,0],.013,.013,c,8)})});
  M.papers=[[.8,.78,.7],[.62,.6,.55],[.85,.82,.72]].map(c=>alBuild(a=>{B(a,0,-.002,0,.21,.004,.28,c);B(a,0,.0021,-.02,.16,.0005,.012,[.3,.3,.3]);B(a,0,.0021,.03,.16,.0005,.012,[.35,.35,.35])}));
  const hull=c=>alBuild(a=>{B(a,0,0,0,2.2,.9,6,c);B(a,0,0,-3.4,1.4,.9,1,c);B(a,0,.9,0,2.25,.12,6.1,[.85,.85,.8]);B(a,0,1,.9,1.4,1.2,1.8,[.88,.88,.84]);B(a,0,1.7,.02,1.2,.35,.04,[.1,.14,.18]);ncyl(a,[0,1,-1.2],[0,4.4,-1.2],.06,.05,[.4,.3,.2],6)});
  M.boats=[[.15,.32,.62],[.62,.16,.12],[.16,.46,.32]].map(hull);
  M.ferry=alBuild(a=>{B(a,0,0,0,9,3.4,38,[.9,.9,.88]);B(a,0,2.2,0,9.05,.5,38.1,[.15,.3,.6]);B(a,0,3.4,3,7.6,4,15,[.92,.92,.9]);B(a,0,6,3,7.7,.6,15.1,[.1,.14,.2]);B(a,0,7.4,6,1.6,3,2.2,[.8,.2,.15])});
  M.cars=[NEON.c,NEON.p,NEON.y].map(sc=>alBuild(a=>{B(a,0,-.4,0,2.2,.8,5,[.09,.09,.11]);B(a,0,.4,.4,1.6,.5,2.4,[.06,.08,.12]);for(const s of[-1,1]){B(a,s*.75,-.2,-2.52,.55,.2,.06,[3,3,2.8]);B(a,s*.75,-.2,2.52,.6,.16,.06,[3,.35,.3]);B(a,s*1.11,-.15,0,.03,.08,4.6,sc)}B(a,0,-.43,0,1.9,.03,4.4,sc)}));
  M.nav=alBuild(a=>B(a,0,-.06,0,.12,.12,.12,[.9,.9,.9]));
  const Y=[.78,.58,.12],Dg=[.22,.22,.24];
  M.tower=alBuild(a=>{B(a,0,0,0,2.2,34,2.2,Y);for(let y=3;y<34;y+=3)B(a,0,y,0,2.26,.18,2.26,Dg);B(a,0,34,-.4,2.8,2.3,3.4,[.86,.86,.82]);B(a,0,35,-2.12,2.4,.9,.05,[.1,.14,.2])});
  M.jib=alBuild(a=>{B(a,0,0,-17,1.3,1.3,30,Y);for(let z=-31;z<-2;z+=2.5)B(a,0,1.3,z,1.32,.12,.14,Dg);B(a,0,0,6,1.3,1.1,10,Y);B(a,0,-1.9,9.5,2.4,1.9,2.6,[.45,.45,.47]);B(a,0,1.3,0,1,5,1,Y);
    beam(a,[0,6.2,0],[0,1.3,-24],.05,Dg);beam(a,[0,6.2,0],[0,1.1,9],.05,Dg)});
  M.trolley=alBuild(a=>B(a,0,-.5,0,1.6,.5,1.4,Dg));M.cable=alBuild(a=>B(a,0,-1,0,.05,1,.05,[.08,.08,.08]));
  M.hook=alBuild(a=>{B(a,0,-.5,0,.5,.5,.4,[.9,.62,.1]);beam(a,[0,-.5,0],[1.8,-1.9,1],.03,Dg);beam(a,[0,-.5,0],[-1.8,-1.9,-1],.03,Dg);beam(a,[0,-.5,0],[1.8,-1.9,-1],.03,Dg);beam(a,[0,-.5,0],[-1.8,-1.9,1],.03,Dg)});
  M.box=alBuild(a=>{B(a,0,-4.5,0,6,2.6,2.4,[.16,.42,.55]);for(let x=-2.7;x<3;x+=.6)B(a,x,-4.48,0,.08,2.5,2.45,[.13,.35,.46])});
  M.beaconBase=alBuild(a=>B(a,0,0,0,.4,.2,.4,[.2,.2,.2]));M.beacon=alBuild(a=>{B(a,0,.2,0,.3,.3,.3,[.85,.5,.1]);B(a,0,.22,-.13,.26,.24,.08,[3,1.9,.3])});
  M.red=alBuild(a=>B(a,0,0,0,.35,.35,.35,[3,.25,.2]));
  M.bracket=alBuild(a=>{B(a,0,-.03,-.42,.04,.04,.86,[.12,.12,.12]);beam(a,[0,-.45,-.02],[0,-.02,-.6],.025,[.12,.12,.12])});
  return AL.M=M}
/* a hanging sign board: pivot at the top, the board hangs below and faces both ways along the street */
function alSignMesh(style){const ic=SIGN_ICON[alPick(Object.keys(SIGN_ICON))],B=boxFlat;
  const st={aegean:{b:[.5,.36,.22],f:[.86,.84,.78],i:[.16,.32,.62]},ashfall:{b:[.38,.24,.15],f:[.3,.2,.12],i:[.8,.75,.62]},yard:{b:[.82,.66,.12],f:[.15,.15,.15],i:[.1,.1,.1]},neon:{b:[.06,.06,.08],f:NEON.c,i:alPick([NEON.p,NEON.y,NEON.v])}}[style]||{b:[.4,.4,.4],f:[.8,.8,.8],i:[.2,.2,.2]};
  return alBuild(a=>{beam(a,[0,0,-.3],[0,-.5,-.3],.015,[.1,.1,.1]);beam(a,[0,0,.3],[0,-.5,.3],.015,[.1,.1,.1]);B(a,0,-1.05,0,.05,.55,.75,st.b);
    for(const s of[-1,1]){B(a,s*.027,-1.03,0,.004,.51,.71,st.f);const px=.075;for(let r=0;r<5;r++)for(let k=0;k<5;k++)if(ic[r][k]==='1')B(a,s*.031,-.6-(r+1)*px,(k-2)*px*s,.004,px*.85,px*.85,st.i)}})}
/* ---------- placement helpers ---------- */
function alIn(x,z){return MAPOL?inOL(x,z):Math.abs(x)<MAP-.5&&Math.abs(z)<MAP-.5}
function alTops(y0,y1,minW){return COLL.filter(b=>!b.stair&&!b.nd&&!b.tur&&b.y1>=y0&&b.y1<=y1&&b.x1-b.x0>=minW&&b.z1-b.z0>=minW&&alIn((b.x0+b.x1)/2,(b.z0+b.z1)/2))}
/* free space above a spot: no collider and no visible box (planters, produce, clutter have no collision) */
let ALG=null;/* every static vertex, bucketed by 25 cm cell: anything drawn just above a spot means it is taken */
function alGrid(){ALG=new Map();const A=ALIVE_ARR;ALIVE_ARR=null;if(!A)return;for(let i=0;i<A.length;i+=10){const k=Math.floor(A[i]*4)*65536+Math.floor(A[i+2]*4);let l=ALG.get(k);if(!l)ALG.set(k,l=[]);l.push(A[i+1])}
  /* also mark the space under each triangle's middle, so big flat tops of props count too */
  for(let i=0;i<A.length;i+=30){const cx=(A[i]+A[i+10]+A[i+20])/3,cz=(A[i+2]+A[i+12]+A[i+22])/3,cy=(A[i+1]+A[i+11]+A[i+21])/3,k=Math.floor(cx*4)*65536+Math.floor(cz*4);let l=ALG.get(k);if(!l)ALG.set(k,l=[]);l.push(cy)}}
function alClear(x,y,z,r,h){if(blockedAt(x,z,r,y+.03,y+h))return false;for(const v of VIS)if(x+r>v[0]&&x-r<v[1]&&z+r>v[4]&&z-r<v[5]&&v[3]>y+.025&&v[2]<y+h)return false;
  if(ALG){const i0=Math.floor((x-r)*4),i1=Math.floor((x+r)*4),j0=Math.floor((z-r)*4),j1=Math.floor((z+r)*4);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=ALG.get(i*65536+j);if(l)for(const yy of l)if(yy>y+.03&&yy<y+h)return false}}return true}
function alTopSpot(b,inset,r){const x=alR(b.x0+inset,b.x1-inset),z=alR(b.z0+inset,b.z1-inset);if(!alClear(x,b.y1,z,r||.15,.7))return null;return[x,b.y1,z]}
function alGround(r){for(let k=0;k<60;k++){const x=alR(-MAP,MAP),z=alR(-MAP,MAP);if(!alIn(x,z))continue;const f=floorAt(x,z,.2,.3);if(f>.05||blockedAt(x,z,.35,.05,1.7)||!alClear(x,0,z,r||.3,.5))continue;return[x,0,z]}return null}
function alFar(p,list,d){return list.every(q=>Math.hypot(q[0]-p[0],q[2]-p[2])>d)}
function alWallSpot(y){for(let k=0;k<160;k++){const b=alPick(COLL);if(!b||b.stair||b.nd||b.tur||b.y1<y+.4||b.y0>.3||Math.max(b.x1-b.x0,b.z1-b.z0)<1.2)continue;
    const side=Math.floor(alRnd()*4),n=[[1,0],[-1,0],[0,1],[0,-1]][side],along=side<2?b.z1-b.z0:b.x1-b.x0;if(along<1.2)continue;
    const x=side===0?b.x1:side===1?b.x0:alR(b.x0+.5,b.x1-.5),z=side===2?b.z1:side===3?b.z0:alR(b.z0+.5,b.z1-.5);
    const px=x+n[0]*.03,pz=z+n[1]*.03;if(!alIn(px+n[0]*1.5,pz+n[1]*1.5))continue;if(rayWorld([px,y-.5,pz],[n[0],0,n[1]],1.6).t<1.6)continue;if(rayWorld([px,y-1.4,pz],[n[0],0,n[1]],1.2).t<1.2)continue;
    if(floorAt(px+n[0]*1.2,pz+n[1]*1.2,.2,y-1.6)>.6)continue;if(GLASS.some(g=>Math.hypot(g.x-px,g.z-pz)<1.2&&Math.abs(g.y+g.sy/2-(y-.7))<1.3))continue;return{x:px,y,z:pz,nx:n[0],nz:n[1]}}return null}
/* ---------- set-up per map ---------- */
function alInit(){const id=MAPID,lo=S.gfx==='low';ALS=1+[...id].reduce((s,c)=>s*31+c.charCodeAt(0),7)%100000;
  alGrid();ALB.restDirty=true;Object.assign(AL,{key:staticMesh,flocks:[],gulls:[],cats:[],boats:[],cars:[],props:[],papers:[],signs:[],crane:null,beacons:[],steam:[],spray:[],motes:null});alMeshes();
  /* pigeons (crows on Ashfall) in little groups on roofs, walls and the ground */
  if(id!=='neon'){const tops=alTops(2.4,10,1.4),used=[];for(let f=0;f<(id==='aegean'?6:4);f++){let p=null;for(let k=0;k<20&&!p;k++){const q=alRnd()<.55&&tops.length?alTopSpot(alPick(tops),.4):alGround();if(q&&alFar(q,used,10))p=q}if(!p)continue;used.push(p);
    const n=Math.floor(alR(3,6.99)),birds=[];for(let i=0;i<n;i++){const ox=alR(-.9,.9),oz=alR(-.9,.9),fy=floorAt(p[0]+ox,p[2]+oz,.05,p[1]+.3);if(Math.abs(fy-p[1])>.05||!alClear(p[0]+ox,p[1],p[2]+oz,.12,.3))continue;birds.push({x:p[0]+ox,y:p[1],z:p[2]+oz,hx:p[0]+ox,hy:p[1],hz:p[2]+oz,yaw:alR(0,6.28),pk:alR(0,9),vx:0,vy:0,vz:0,ph:alR(0,6)})}
    if(birds.length)AL.flocks.push({dirty:true,B:null,birds,st:'sit',t:0,x:p[0],y:p[1],z:p[2],crow:id==='ashfall'})}}
  /* gulls over the sea town and the docks, crows circling the burnt city */
  if(id==='aegean'||id==='yard'||id==='ashfall')for(let i=0;i<(id==='aegean'?8:id==='yard'?6:4);i++){const cx=alR(-MAP*.6,MAP*.6),cz=id==='aegean'?alR(-75,0):alR(-MAP*.6,MAP*.6);
    AL.gulls.push({cx,cz,r:alR(12,30),h:alR(16,30),w:alR(.15,.3)*(alRnd()<.5?1:-1),a:alR(0,6.28),fl:alR(0,9),crow:id==='ashfall'})}
  /* cats asleep on walls */
  {const tops=alTops(.7,2.8,.45),n=id==='aegean'?3:2;for(let i=0;i<n&&tops.length;i++)for(let k=0;k<20;k++){const b=alPick(tops),p=alTopSpot(b,.2,.32);if(!p||!alFar(p,AL.cats.map(c=>[c.x,c.y,c.z]),12))continue;
    AL.cats.push({x:p[0],y:p[1],z:p[2],hx:p[0],hy:p[1],hz:p[2],yaw:(b.x1-b.x0>b.z1-b.z0?1.5708:0)+(alRnd()<.5?Math.PI:0),tint:alPick([[1,.58,.28],[.55,.55,.58],[.16,.15,.16],[.95,.92,.88]]),st:'sleep',t:0,ph:alR(0,6)});break}}
  /* cans and bottles on tables, counters, crates and walls */
  {const tops=alTops(.62,1.32,.4),spots=[];for(let k=0;k<80&&spots.length<(id==='yard'?10:16);k++){const b=alPick(tops);if(!b)break;const p=alTopSpot(b,.12);if(p&&alFar(p,spots,2.5))spots.push(p)}
    for(const p of spots){const n=Math.floor(alR(1,3.99));for(let i=0;i<n;i++){const bottle=alRnd()<.4,h=bottle?.26:.12,x=p[0]+alR(-.12,.12),z=p[2]+alR(-.12,.12);if(floorAt(x,z,.04,p[1]+.1)<p[1]-.01)continue;
      AL.props.push({m:bottle?alPick(AL.M.bottles):alPick(AL.M.cans),h,c:bottle?(h/2-.02):h/2,x,y:p[1]+(bottle?.12:.06),z,vx:0,vy:0,vz:0,ry:alR(0,6.28),rx:0,spin:0,st:'rest',lie:0})}}}
  /* loose paper in the streets */
  for(let i=0;i<(lo?12:24);i++){const p=alGround();if(p)AL.papers.push({m:alPick(AL.M.papers),x:p[0],y:.004,z:p[2],vx:0,vy:0,vz:0,ry:alR(0,6.28),rx:0,rz:0,fl:0,st:'rest'})}
  /* hanging signs on brackets */
  /* not on Ultra's Stackyard: its buildings carry real signage instead of pixel-icon boards */if(id!=='forest'&&id!=='mall'&&!(gUltra()&&/^(yard|saltworks)/.test(id)))for(let i=0;i<14&&AL.signs.length<(id==='neon'?6:5);i++){const w=alWallSpot(3.1);if(!w||!alFar([w.x,0,w.z],AL.signs.map(s=>[s.x,0,s.z]),7))continue;AL.signs.push({...w,ry:Math.atan2(-w.nx,-w.nz),th:0,om:0,m:alSignMesh(id)})}
  /* map pieces */
  if(id==='aegean'){for(let i=0;i<4;i++)AL.boats.push({m:alPick(AL.M.boats),x:alR(-70,70),z:alR(-160,-85),v:alR(.4,1.1)*(alRnd()<.5?1:-1),ph:alR(0,6),s:1.3});AL.boats.push({m:AL.M.ferry,x:-200,z:-330,v:2.2,ph:0,s:1,big:1});
    for(let i=0;i<14;i++)AL.spray.push({x:alR(-62,54),z:alR(-66,-62),ph:alR(0,8),p:alR(5,9)})}
  if(id==='neon'){for(let i=0;i<14;i++){const ax=alRnd()<.5;AL.cars.push({m:alPick(AL.M.cars),ax,c:(alRnd()<.5?-1:1)*alR(30,62),h:alR(22,40),u:alR(-150,150),v:alR(9,22)*(alRnd()<.5?1:-1),blink:alR(0,6)})}
    for(const[x,y,z,r]of[[-20,0,-13,.5],[21,0,13,.5],[-31,0,6,.5],[31,0,-7,.5],[-8,1.15,-15,.4],[4,1.15,-15,.4],[-24,8.1,-6,.7],[24,8.1,6,.7]])AL.steam.push({x,y,z,r,ph:alR(0,5)})}
  if(id==='yard'){AL.crane={x:42,z:-48,ry:alR(0,6),t:0};AL.beacons.push({x:0,y:17.2,z:-MAP-7,rot:1});AL.beacons.push({x:-MAP+1.2,y:11.5,z:-MAP+1.2,rot:1})}ALG=null}
/* ---------- shots: anything a bullet passes close to reacts ---------- */
function alSegDist(a,d,L,p){const wx=p[0]-a[0],wy=p[1]-a[1],wz=p[2]-a[2];let t=wx*d[0]+wy*d[1]+wz*d[2];t=Math.max(0,Math.min(L,t));const dx=wx-d[0]*t,dy=wy-d[1]*t,dz=wz-d[2]*t;return[Math.hypot(dx,dy,dz),t]}
function alShot(a,b){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d)||1;d[0]/=L;d[1]/=L;d[2]/=L;
  for(const o of AL.props){const[dd,t]=alSegDist(a,d,L+.1,[o.x,o.y,o.z]);if(dd<.11&&t>.3){o.st='move';ALB.restDirty=ALB.restNow=true;o.vx=d[0]*alR(2.5,4.5)+alR(-.5,.5);o.vz=d[2]*alR(2.5,4.5)+alR(-.5,.5);o.vy=alR(1.6,3);o.spin=alR(-14,14)}}
  for(const p of AL.papers){const[dd]=alSegDist(a,d,L,[p.x,p.y,p.z]);if(dd<.5||Math.hypot(p.x-b[0],p.z-b[2])<.9&&b[1]<.4){p.st='fly';ALB.restDirty=ALB.restNow=true;p.vx+=d[0]*2+alR(-.6,.6);p.vz+=d[2]*2+alR(-.6,.6);p.vy=alR(1.2,2.4);p.fl=alR(-8,8)}}
  for(const s of AL.signs){const c=[s.x+s.nx*.5,s.y-.8,s.z+s.nz*.5],[dd]=alSegDist(a,d,L+.2,c);if(dd<.45){const side=-s.nz*d[0]+s.nx*d[2];s.om+=(side>=0?1:-1)*alR(2.2,3.6)}}
  for(const f of AL.flocks)if(f.st==='sit'){const[dd]=alSegDist(a,d,L,[f.x,f.y+.2,f.z]);if(dd<6||Math.hypot(b[0]-f.x,b[2]-f.z)<7)alFlush(f)}
  for(const c of AL.cats)if(c.st==='sleep'){const[dd]=alSegDist(a,d,L,[c.x,c.y+.1,c.z]);if(dd<2.2)alCatRun(c,a)}
  /* window glass: crack where the shot crosses the pane */
  let best=null,bt=L+.2;for(const g of GLASS){const cx=g.x,cy=g.y+g.sy/2,cz=g.z;if(Math.abs(cx-a[0])>L+3&&Math.abs(cx-b[0])>3)continue;const thin=g.sx<=g.sz,co=Math.cos(g.ry),si=Math.sin(g.ry);
    const n=thin?[co,0,-si]:[si,0,co],u=thin?[si,0,co]:[co,0,-si],W=thin?g.sz:g.sx,T=thin?g.sx:g.sz,dn=d[0]*n[0]+d[2]*n[2];if(Math.abs(dn)<1e-4)continue;
    const sg=dn<0?1:-1,px=cx+n[0]*sg*T/2,pz=cz+n[2]*sg*T/2,t=((px-a[0])*n[0]+(pz-a[2])*n[2])/dn;if(t<0||t>bt)continue;
    const hx=a[0]+d[0]*t,hy=a[1]+d[1]*t,hz=a[2]+d[2]*t,uu=(hx-cx)*u[0]+(hz-cz)*u[2];if(Math.abs(uu)>W/2-.03||Math.abs(hy-cy)>g.sy/2-.03)continue;bt=t;best=[[hx+n[0]*sg*.004,hy,hz+n[2]*sg*.004],[n[0]*sg,0,n[2]*sg]]}
  if(best&&typeof addDecal==='function')addDecal(best[0],best[1],2)}
function alFlush(f){f.dirty=true;f.st='fly';f.t=0;for(const b of f.birds){const a=alR(0,6.28);b.vx=Math.cos(a)*alR(2,4);b.vz=Math.sin(a)*alR(2,4);b.vy=alR(3,5);b.yaw=Math.atan2(-b.vx,-b.vz)}}
function alCatRun(c,from){c.st='run';c.t=0;let dx=c.x-from[0],dz=c.z-from[2];const L=Math.hypot(dx,dz)||1;c.vx=dx/L*5.5;c.vz=dz/L*5.5;c.yaw=Math.atan2(-c.vx,-c.vz);c.vy=2}
/* ---------- per-frame update ---------- */
function alUpdate(dt){const t=AL.t+=dt,live=(typeof players!=='undefined'?players:[]).filter(p=>p&&!p.dead);
  if(typeof tracers!=='undefined')for(const tr of tracers)if(!AL.seen.has(tr)){AL.seen.add(tr);try{alShot(tr.a,tr.b)}catch(e){}}
  const near=(x,y,z,r,vmin)=>live.some(p=>Math.hypot(p.x-x,p.z-z)<r&&Math.abs(p.y-y)<2.5&&(vmin==null||Math.hypot(p.vx||0,p.vz||0)>vmin));
  const wind=WIND[MAPID]||.4;
  for(const f of AL.flocks){f.t+=dt;
    if(f.st==='sit'){if(near(f.x,f.y,f.z,4.2,1.2)||near(f.x,f.y,f.z,2.2))alFlush(f);
      for(const b of f.birds){b.pk-=dt;if(b.pk<0){b.pk=alR(1.5,6);if(alRnd()<.4){b.yaw+=alR(-1.2,1.2);f.dirty=true}}const pd=b.pk<.35;if(pd!==b.pkd){b.pkd=pd;f.dirty=true}}}
    else if(f.st==='fly'){for(const b of f.birds){b.vy=Math.min(b.vy+dt*1.5,5);b.vx*=1+dt*.4;b.vz*=1+dt*.4;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt}if(f.t>7){f.st='away';f.t=0}}
    else if(f.st==='away'){if(f.t>alR(30,45)&&!near(f.x,f.y,f.z,14)){f.st='land';f.t=0;for(const b of f.birds){b.sx=b.hx+alR(-12,12);b.sy=b.hy+alR(12,18);b.sz=b.hz+alR(-12,12)}}}
    else if(f.st==='land'){const k=Math.min(1,f.t/3.5),e=1-(1-k)*(1-k);for(const b of f.birds){const px=b.x,pz=b.z;b.x=b.sx+(b.hx-b.sx)*e;b.y=b.sy+(b.hy-b.sy)*e;b.z=b.sz+(b.hz-b.sz)*e;if(k<1)b.yaw=Math.atan2(-(b.x-px),-(b.z-pz))}
      if(k>=1){f.st='sit';f.t=0;f.dirty=true}}}
  for(const g of AL.gulls){g.a+=g.w*dt*(1+.2*Math.sin(t*.1+g.fl))}
  for(const c of AL.cats){c.t+=dt;if(c.st==='sleep'){const p=live.find(q=>Math.hypot(q.x-c.x,q.z-c.z)<1.5&&Math.abs(q.y-c.y)<2);if(p)alCatRun(c,[p.x,0,p.z])}
    else if(c.st==='run'){c.vy-=dt*14;const nx=c.x+c.vx*dt,nz=c.z+c.vz*dt;if(blockedAt(nx,nz,.15,c.y+.1,c.y+.4)){c.vx=-c.vx*.2;c.vz=-c.vz*.2}else{c.x=nx;c.z=nz}c.y+=c.vy*dt;const fl=floorAt(c.x,c.z,.1,c.y+.2);if(c.y<fl){c.y=fl;c.vy=0}
      if(c.t>2.2){c.st='gone';c.t=0}}
    else if(c.st==='gone'&&c.t>60&&!near(c.hx,c.hy,c.hz,15)){c.st='sleep';c.x=c.hx;c.y=c.hy;c.z=c.hz}}
  for(const o of AL.props){if(o.st==='rest'){for(const p of live){const sp=Math.hypot(p.vx||0,p.vz||0);if(sp>1&&Math.hypot(p.x-o.x,p.z-o.z)<.42&&Math.abs(p.y-(o.y-o.c))<.5){o.st='move';ALB.restDirty=ALB.restNow=true;o.vx=(p.vx||0)*.7+alR(-.3,.3);o.vz=(p.vz||0)*.7+alR(-.3,.3);o.vy=.5;o.spin=alR(-8,8)}}continue}
    o.vy-=9.8*dt;const nx=o.x+o.vx*dt,nz=o.z+o.vz*dt;if(blockedAt(nx,nz,.04,o.y-o.c+.03,o.y+.1)){o.vx*=-.35;o.vz*=-.35}else{o.x=nx;o.z=nz}o.y+=o.vy*dt;o.rx+=o.spin*dt;o.ry+=o.spin*.3*dt;
    const lieR=.033+.003,fl=floorAt(o.x,o.z,.03,o.y)+lieR;if(o.y<fl){o.y=fl;if(Math.abs(o.vy)>1.2){o.vy*=-.3;o.vx*=.6;o.vz*=.6;o.spin*=.6}else{o.vy=0;o.vx*=Math.pow(.05,dt);o.vz*=Math.pow(.05,dt);o.spin=Math.hypot(o.vx,o.vz)*12;
      o.rx=Math.PI/2;if(Math.hypot(o.vx,o.vz)<.05){o.st='down';o.vx=o.vz=0;ALB.restDirty=true}}}
    if(o.y<-30){o.st='down';ALB.restDirty=true}}
  for(const p of AL.papers){if(p.st==='rest'){for(const q of live){const sp=Math.hypot(q.vx||0,q.vz||0);if(sp>4.6&&Math.hypot(q.x-p.x,q.z-p.z)<1.3&&Math.abs(q.y-p.y)<.8){p.st='fly';ALB.restDirty=ALB.restNow=true;p.vx=(q.vx||0)*.55+alR(-.6,.6);p.vz=(q.vz||0)*.55+alR(-.6,.6);p.vy=alR(1.2,2.2);p.fl=alR(-7,7)}}
      if(p.st==='rest'&&alRnd()<dt*.004*wind){p.st='fly';ALB.restDirty=ALB.restNow=true;p.vx=alR(.8,1.6)*wind;p.vz=alR(-.4,.4);p.vy=alR(.6,1.2);p.fl=alR(-5,5)}continue}
    p.vy-=dt*2.4;p.vy=Math.max(p.vy,-.9);p.vx+=(wind*.5-p.vx)*dt*.6+Math.sin(t*3+p.ry)*dt*.8;p.vz+=Math.cos(t*2.3+p.rx*3)*dt*.6-p.vz*dt*.4;
    const nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;if(blockedAt(nx,nz,.1,p.y,p.y+.3)){p.vx*=-.3;p.vz*=-.3}else{p.x=nx;p.z=nz}p.y+=p.vy*dt;p.rx+=p.fl*dt;p.rz+=p.fl*.7*dt;p.ry+=p.fl*.2*dt;
    const fl=floorAt(p.x,p.z,.05,p.y)+.004;if(p.y<=fl){p.y=fl;p.rx=0;p.rz=0;p.vx=p.vz=p.vy=0;p.st='rest';ALB.restDirty=true}if(!alIn(p.x,p.z)){p.vx=-p.vx;p.vz=-p.vz}}
  for(const s of AL.signs){s.om+=(-9.8/.8*Math.sin(s.th)-s.om*.7+Math.sin(t*1.3+s.x)*.6*wind)*dt;s.th+=s.om*dt;s.th=Math.max(-1.2,Math.min(1.2,s.th))}
  for(const b of AL.boats){b.x+=b.v*dt;const lim=b.big?420:90;if(b.x>lim)b.x=-lim;if(b.x<-lim)b.x=lim}
  for(const c of AL.cars){c.u+=c.v*dt;if(c.u>160)c.u=-160;if(c.u<-160)c.u=160}
  if(AL.crane){const C=AL.crane;C.t+=dt}}
/* ---------- drawing ---------- */
function alDrawAll(eye){const M=AL.M,t=AL.t,lo=S.gfx==='low',far=(x,z,d)=>(x-eye[0])**2+(z-eye[2])**2>d*d;gl.uniform1f(U.uEm,0);
  if(SWAY_MESH){gl.uniform3fv(U.uTint,AL1);gl.uniformMatrix4fv(U.uM,false,I4);if(AL.vp)drawCulled(SWAY_MESH,AL.vp);else draw(SWAY_MESH)}if(typeof DETAIL!=='undefined'&&DETAIL&&DETAIL.sw&&AL.vp&&AL.eye){gl.uniform3fv(U.uTint,AL1);gl.uniformMatrix4fv(U.uM,false,I4);drawDetail(AL.vp,AL.eye,true)}
  const FP=AL.vp?frustum(AL.vp):null,seen=(x,y,z,r)=>!FP||boxVisible(FP,[x-r,y-r,z-r],[x+r,y+r,z+r]);
  /* one per-frame buffer for everything that moves every frame (built once per frame, drawn in each pass) */
  const D=ALB.dyn,fr=AL.frame|0;if(ALB.dynFrame!==fr){ALB.dynFrame=fr;D.n=0;
    for(const f of AL.flocks){if(f.st==='sit'||f.st==='away')continue;const tn=f.crow?[.13,.13,.15]:[.5,.52,.58];for(const b of f.birds){if(!seen(b.x,b.y,b.z,.6))continue;const fl=Math.sin(t*22+b.ph)*.9;
      alPush(D,M.body,alMat(b.x,b.y,b.z,b.yaw,.25),tn);alPush(D,M.head,alMat(b.x-Math.sin(b.yaw)*.1,b.y+.05,b.z-Math.cos(b.yaw)*.1,b.yaw,.2),tn);alPush(D,M.wingL,alMat(b.x,b.y,b.z,b.yaw,.25,fl),tn);alPush(D,M.wingR,alMat(b.x,b.y,b.z,b.yaw,.25,-fl),tn)}}
    for(const g of AL.gulls){const sg=Math.sign(g.w),x=g.cx+Math.cos(g.a)*g.r,z=g.cz+Math.sin(g.a)*g.r,y=g.h+Math.sin(t*.3+g.fl)*1.5,dx=-Math.sin(g.a)*sg,dz=Math.cos(g.a)*sg,yw=Math.atan2(-dx,-dz),bank=-.35*sg,sc=g.crow?1.6:2.3,tn=g.crow?[.1,.1,.12]:AL1;
      if(far(x,z,160)||!seen(x,y,z,1.5))continue;const fp=Math.sin(t*.4+g.fl)>.6,fl=fp?Math.sin(t*9+g.fl)*.6:.12+.05*Math.sin(t*2+g.fl);
      alPush(D,M.body,alMat(x,y,z,yw,0,bank,sc),tn);if(!far(x,z,50))alPush(D,M.head,alMat(x+dx*.1*sc,y+.05*sc,z+dz*.1*sc,yw,0,bank,sc),tn);alPush(D,g.crow?M.wingL:M.gwingL,alMat(x,y,z,yw,0,bank+fl,sc),tn);alPush(D,g.crow?M.wingR:M.gwingR,alMat(x,y,z,yw,0,bank-fl,sc),tn)}
    for(const o of AL.props)if(o.st==='move'||!o.inRest)alPush(D,o.m,alMat(o.x,o.y,o.z,o.ry,o.rx));
    for(const p of AL.papers)if(p.st==='fly'||!p.inRest)alPush(D,p.m,alMat(p.x,p.y,p.z,p.ry,p.rx,p.rz));
    for(const c of AL.cars){const x=c.ax?c.u:c.c,z=c.ax?c.c:c.u,yw=c.ax?(c.v>0?-Math.PI/2:Math.PI/2):(c.v>0?Math.PI:0);alPush(D,c.m,alMat(x,c.h,z,yw,0,Math.sin(t+c.blink)*.04));
      const on=Math.sin(t*5+c.blink)>.7;alPush(D,M.nav,alMat(x,c.h+.5,z,yw),on?[3,.4,.4]:[.2,.05,.05])}
    alUpload(D,gl.STREAM_DRAW)}
  alDrawB(D);
  /* things at rest: one buffer, rebuilt only when something starts or stops moving */
  /* things at rest: one buffer. Rebuilt at once when something starts moving (so it isn't drawn twice), and at most every
     0.3 s when things settle (until then they're drawn with the moving ones) */
  if(ALB.restDirty&&(ALB.restNow||t-(ALB.restT||-9)>.3)){const B=ALB.rest;B.n=0;for(const o of AL.props){o.inRest=o.st!=='move';if(o.inRest)alPush(B,o.m,alMat(o.x,o.y,o.z,o.ry,o.rx))}for(const p of AL.papers){p.inRest=p.st==='rest';if(p.inRest)alPush(B,p.m,alMat(p.x,p.y,p.z,p.ry,p.rx,p.rz))}alUpload(B,gl.STATIC_DRAW);ALB.restDirty=false;ALB.restNow=false;ALB.restT=t}
  alDrawB(ALB.rest);
  /* perched flocks: one buffer each, rebuilt when a bird turns or pecks */
  for(const f of AL.flocks){if(f.st!=='sit'||far(f.x,f.z,lo?45:90))continue;if(f.dirty||!f.B){const B=f.B||(f.B=alBuf());B.n=0;const tn=f.crow?[.13,.13,.15]:[.5,.52,.58];
      for(const b of f.birds){const pk=b.pkd?.9:0;alPush(B,M.body,alMat(b.x,b.y+.1,b.z,b.yaw),tn);alPush(B,M.head,alMat(b.x-Math.sin(b.yaw)*.1,b.y+.15-pk*.06,b.z-Math.cos(b.yaw)*.1,b.yaw,-pk),tn)}alUpload(B,gl.DYNAMIC_DRAW);f.dirty=false}
    alDrawB(f.B)}
  for(const c of AL.cats){if(c.st==='gone'||far(c.x,c.z,60))continue;if(c.st==='sleep'){const br=1+.035*Math.sin(t*1.6+c.ph);alDraw(M.catLoaf,alMat(c.x,c.y,c.z,c.yaw,0,0,1,br),c.tint);
      const fl=Math.max(0,Math.sin(t*.5+c.ph*3))**8,tw=.9+Math.sin(t*7+c.ph)*.35*fl,co=Math.cos(c.yaw),si=Math.sin(c.yaw);
      alDraw(M.catTail,alMat(c.x+si*.17+co*.08,c.y+.02,c.z+co*.17-si*.08,c.yaw+tw,0),c.tint)}
    else alDraw(M.catStand,alMat(c.x,c.y,c.z,c.yaw,Math.sin(t*18)*.08),c.tint)}
  for(const s of AL.signs){if(far(s.x,s.z,70))continue;alDraw(M.bracket,alMat(s.x,s.y,s.z,s.ry));alDraw(s.m,alMat(s.x+s.nx*.5,s.y-.03,s.z+s.nz*.5,s.ry,0,s.th))}
  for(const b of AL.boats){const y=-26+Math.sin(t*.8+b.ph)*.12*(b.big?.3:1);alDraw(b.m,alMat(b.x,y-.35*(b.big?2:1),b.z,b.v>0?-Math.PI/2:Math.PI/2,Math.sin(t*.6+b.ph)*.03,Math.sin(t*.9+b.ph)*.05*(b.big?.2:1),b.s))}
  if(AL.crane){const C=AL.crane,yw=C.ry+Math.sin(C.t*.045)*1.1,Dj=8+10*(1+Math.sin(C.t*.07+1)),drop=10+6*(1+Math.sin(C.t*.05)),jy=36.2,co=Math.cos(yw),si=Math.sin(yw);
    alDraw(M.tower,alMat(C.x,0,C.z,C.ry));alDraw(M.jib,alMat(C.x,jy,C.z,yw));const px=C.x-si*Dj,pz=C.z-co*Dj;alDraw(M.trolley,alMat(px,jy,pz,yw));
    const sw=Math.sin(C.t*.9)*.05,sw2=Math.sin(C.t*.7+1)*.04,cm=alMat(px,jy-.5,pz,yw,sw,sw2,1,drop);alDraw(M.cable,cm);
    const hx=cm[12]-cm[4],hy=cm[13]-cm[5],hz=cm[14]-cm[6];alDraw(M.hook,alMat(hx,hy,hz,yw));alDraw(M.box,alMat(hx,hy,hz,yw+.3));
    const on=Math.sin(t*3)>.4,rc=on?AL1:[.1,.1,.1];alDraw(M.red,alMat(C.x,jy+6.3,C.z,0),rc);alDraw(M.red,alMat(C.x-si*32,jy+1.4,C.z-co*32,0),rc)}
  for(const b of AL.beacons){alDraw(M.beaconBase,alMat(b.x,b.y,b.z,0));alDraw(M.beacon,alMat(b.x,b.y,b.z,t*4))}
  gl.uniform3fv(U.uTint,AL1);gl.uniformMatrix4fv(U.uM,false,I4)}
/* soft particles: Neon steam, Aegean sea spray and floating motes, Yard dust in the sun */
function alParticles(eye,yaw,pitch){const rt=performance.now()/1000,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),f=[-sy*cp,sp,-cy*cp],r=[cy,0,-sy],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const put=(arr,x,y,z,s,al,ang)=>{const ca=Math.cos(ang||0)*s,sa=Math.sin(ang||0)*s,R1=[r[0]*ca+u[0]*sa,r[1]*ca+u[1]*sa,r[2]*ca+u[2]*sa],U1=[u[0]*ca-r[0]*sa,u[1]*ca-r[1]*sa,u[2]*ca-r[2]*sa];
    const v=(i,j)=>{pbPush(arr,x+R1[0]*i+U1[0]*j,y+R1[1]*i+U1[1]*j,z+R1[2]*i+U1[2]*j,-f[0],-f[1],-f[2],(i+1)/2,(j+1)/2,al)};v(-1,-1);v(1,-1);v(1,1);v(-1,-1);v(1,1);v(-1,1)};
  const lo=S.gfx==='low',st=pbGet('al_steam'),wh=pbGet('al_spray'),mo=pbGet('al_mote');
  /* steam: layered see-through puffs are the costliest thing a laptop GPU can draw when they fill the screen, so puffs
     close to the camera fade out and are skipped, and fewer, slightly bigger puffs make up each plume */
  for(const q of AL.steam){if((q.x-eye[0])**2+(q.z-eye[2])**2>50*50)continue;const n=lo?4:7;for(let i=0;i<n;i++){const ag=(rt*.28+i/n+q.ph)%1,x=q.x+Math.sin(i*5.1+rt*.7)*.25+ag*.8,y=q.y+ag*3.2,z=q.z+Math.cos(i*3.7+rt*.5)*.25,r=q.r*(.6+ag*1.6),
      dc=Math.hypot(x-eye[0],y-eye[1],z-eye[2]),near=Math.min(1,Math.max(0,(dc-r-.3)/1.5));if(near<=0)continue;
    put(st,x,y,z,r,Math.min(1,ag*5)*(1-ag)*.38*near,i*1.3+rt*.2)}}
  for(const q of AL.spray){const cyc=((rt+q.ph)%q.p)/q.p;if(cyc>.35)continue;const k=cyc/.35;for(let i=0;i<(lo?4:9);i++){const a=i*2.4+q.ph,h=Math.sin(k*Math.PI)*(2.5+(i%3))*(.6+.4*Math.sin(a));
    put(wh,q.x+Math.cos(a)*(.5+k*2.2),-26+h,q.z-Math.abs(Math.sin(a))*k*1.5,.9+k*2.2,(1-k)*.55,a)}}
  if(MAPID==='yard'||MAPID==='aegean'){if(!AL.motes){AL.motes=[];let s=11;const rn=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<(MAPID==='yard'?160:70);i++)AL.motes.push([rn()*14,rn()*5,rn()*14,rn()*6.28,.012+rn()*.014])}
    const Wd=14;for(let i=0;i<AL.motes.length;i+=lo?3:1){const m=AL.motes[i],x=eye[0]+((m[0]+Math.sin(rt*.21+m[3])*.8+rt*.12-eye[0])%Wd+Wd*1.5)%Wd-Wd/2,y=eye[1]+((m[1]+Math.sin(rt*.17+m[3]*2)*.5-eye[1]+2.5)%5+5)%5-2.5,z=eye[2]+((m[2]+Math.cos(rt*.19+m[3])*.8-eye[2])%Wd+Wd*1.5)%Wd-Wd/2;
      if(y<.05)continue;const d2=(x-eye[0])**2+(y-eye[1])**2+(z-eye[2])**2;if(d2<.25)continue;put(mo,x,y,z,m[4],(.35+.3*Math.sin(rt*1.3+m[3]))*Math.min(1,d2/2),0)}}
  if(!st.n&&!wh.n&&!mo.n)return;
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.uniform1f(U.uMode,1);gl.uniform3fv(U.uTint,AL1);gl.uniformMatrix4fv(U.uM,false,I4);
  for(const[arr,col]of[[st,[.85,.85,.95]],[wh,[1.05,1.08,1.1]],[mo,MAPID==='yard'?[1.6,1.4,1]:[1.5,1.45,1.3]]]){if(!arr.n)continue;gl.uniform3fv(U.uPC,col);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,arr.f.subarray(0,arr.n),gl.DYNAMIC_DRAW);draw({b:pbuf,n:arr.n/10})}
  gl.uniform1f(U.uMode,0);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND)}
/* ---------- hooks ---------- */
/* ?alive=0 turns the moving extras off, for a straight before/after benchmark on the same machine */
let ALIVE_ON=!/[?&]alive=0\b/.test(location.search);const ALWT=new Float32Array(2);
{const _sw=setWorld;setWorld=function(vp,eye){_sw(vp,eye);AL.vp=vp;AL.eye=eye;const tm=(performance.now()/1000)%3600;ALWT[0]=tm;ALWT[1]=WIND[MAPID]||.4;gl.uniform2fv(U.uWT,ALWT);gl.uniform1f(U.uWT2,tm%64);if(U.uWTf)gl.uniform1f(U.uWTf,tm)}}
{const _dd=drawDecals;drawDecals=function(){if(ALIVE_ON&&AL.key===staticMesh&&staticMesh)try{alDrawAll(camE||[0,0,0])}catch(e){console.warn('alive draw',e);ALIVE_ON=false}return _dd.apply(this,arguments)}}
{const _pp=partPass;partPass=function(eye,yaw,pitch){_pp(eye,yaw,pitch);if(ALIVE_ON&&AL.key===staticMesh)try{alParticles(eye,yaw,pitch)}catch(e){console.warn('alive particles',e)}}}
{const _r=render;render=function(){if(ALIVE_ON&&staticMesh){try{if(AL.key!==staticMesh)alInit();const now=performance.now(),dt=Math.min(.05,Math.max(0,(now-(AL.last||now))/1000));AL.last=now;AL.frame=(AL.frame|0)+1;alUpdate(dt)}catch(e){console.warn('alive',e);ALIVE_ON=false}}return _r.apply(this,arguments)}}

/* set up while the map loads, so the first frame of a match doesn't stall (it took ~50 ms on Aegean) */
/* both ways into a match (offline startMatch, online startOnline): take focus off any text box (the online name box kept it,
   and on some Windows setups key releases then never reached the game), and build the living-map extras while loading */
function alMatchStart(){try{const ae=document.activeElement;if(ae&&ae!==document.body&&/INPUT|TEXTAREA|SELECT|BUTTON/.test(ae.tagName))ae.blur()}catch(e){}
  if(ALIVE_ON&&staticMesh&&AL.key!==staticMesh)try{alInit();AL.last=0}catch(e){console.warn('alive init',e)}}
{const _sm=startMatch;startMatch=function(){const r=_sm.apply(this,arguments);alMatchStart();return r}}
{const _so=startOnline;startOnline=function(){const r=_so.apply(this,arguments);alMatchStart();return r}}
/* ?keys=1: on-screen readout of what the game thinks is held, plus speed and the movement settings saved on this device
   (for tracking down "moving on its own" reports from a specific machine) */
if(/[?&]keys=1\b/.test(location.search)){const el=document.createElement('div');el.style.cssText='position:fixed;left:8px;top:120px;z-index:99999;font:13px monospace;color:#0f0;background:rgba(0,0,0,.7);padding:6px 8px;pointer-events:none;white-space:pre';document.body.appendChild(el);
  const raw={},log=[];const lg=(t,e)=>{log.push(t+' '+(e.code||'(none)')+'/'+e.key+(e.repeat?' r':'')+' @'+((e.target&&e.target.tagName)||'?').toLowerCase());if(log.length>6)log.shift()};
  addEventListener('keydown',e=>{raw[e.code]=(raw[e.code]||0)+1;lg('down',e)},true);document.addEventListener('keyup',e=>lg('up',e),true);
  setInterval(()=>{const held=Object.keys(keys).filter(k=>keys[k]);const mv=me?Math.hypot(me.vx||0,me.vz||0).toFixed(2):'-';
    el.textContent='held: '+(held.join(' ')||'none')+'\nspeed: '+mv+(me&&me.slideT>0?' (slide)':'')+(me&&me.mantle?' (mantle)':'')+(me&&me.dsprint?' (dbl-tap sprint)':'')+
      '\nfwd key: '+B('fwd')+'  sprint: '+(S.sprintMode||'hold')+'  crouch: '+(S.crouchMode||'-')+'\nonline: '+(NET.on?(NET.host?'host':'client'):'no')+'  fps: '+Math.round(fpsA)+
      '\nfocus: '+((document.activeElement&&document.activeElement.tagName+(document.activeElement.id?'#'+document.activeElement.id:''))||'-')+'\n'+log.join('\n')},150)}

/* ---- working fountains: the jets and the overflow are geometry (fountain() in c7_aegean); here only small splashes where the
   jets land in the bowl and where the streams hit the basin. Only when someone's watching from nearby. ---- */
{const u0=update;update=function(dt){u0.apply(this,arguments);if(!FOUNTAINS.length||state!=='play'||!me)return;
  for(const f of FOUNTAINS){if(Math.hypot(me.x-f.x,me.z-f.z)>30)continue;
    for(let n=Math.floor(dt*24+Math.random());n>0;n--){const a=(Math.floor(Math.random()*8)+.5)/8*6.2832,b=Math.random()*6.2832,v=.2+Math.random()*.25;
      parts.push({x:f.x+Math.cos(a)*.37,y:1.97,z:f.z+Math.sin(a)*.37,vx:Math.cos(b)*v,vy:.6+Math.random()*.5,vz:Math.sin(b)*v,t:.22,c:[.7,.84,.95],s:.022+Math.random()*.014})}
    for(let n=Math.floor(dt*30+Math.random());n>0;n--){const a=Math.floor(Math.random()*8)/8*6.2832+(Math.random()-.5)*.1,v=.15+Math.random()*.2;
      parts.push({x:f.x+Math.cos(a)*.92,y:.72,z:f.z+Math.sin(a)*.92,vx:Math.cos(a)*v,vy:.5+Math.random()*.4,vz:Math.sin(a)*v,t:.2,c:[.7,.84,.95],s:.022+Math.random()*.014})}}}}

/* ---- the Ashfall metro train: kills anyone on the line as it passes (decided by the host, or locally offline); bots step off
   the tracks when the warning lamps start ---- */
{const u0=update;update=function(dt){u0.apply(this,arguments);if(!TRAIN||state!=='play'||preT>0)return;const s=TRAIN.at(1000-matchT),hw=1.3+.35,hl=TRAIN.len/2+.35;
  if(s.run&&!(NET.on&&NET.inMatch&&!NET.host))for(const p of players){if(p.dead||p.y>-1||Math.abs(p.z-TRAIN.z)>hw||Math.abs(p.x-s.x)>hl)continue;if(damage(p,999,null))p.killedBy='the train'}
  if(s.warn||s.run)for(const b of players){if(!b.bot||b.dead||b.y>-1||Math.abs(b.z-TRAIN.z)>hw+.4)continue;const A=b.ai;if(!A)continue;
    const south=b.z>TRAIN.z&&Math.abs(b.x)<10,z=south?TRAIN.z+2.3:TRAIN.z-2.3;if(!A.goal||A.goal.why!=='flee'||Math.abs(A.goal.z-z)>.5)botGo(b,A,b.x,z,TRAIN.y,'flee',1);
    /* and actually step off: a bot fighting can ignore its goal */moveBody(b,dt,0,Math.sign(z-b.z),5,false)}}}

/* ---- Neon: the storm. Lightning on a schedule from the match clock (the same for everyone in a match): each strike is a few quick flickers
   that light the sky and the whole street, and a jagged bolt far out over the rooftops (drawn in partPass). Medium and High.
   (No thunder: the game's sound is left alone.) ---- */
const STORM={f:0,bolt:null,age:9};
function stormNow(){if(MAPID!=='neon'||S.gfx==='low'){STORM.f=0;STORM.bolt=null;return}
  const t=window.__STORMT!=null?window.__STORMT:state==='play'&&typeof matchT==='number'?1000-matchT:performance.now()/1000,/* __STORMT: test hook */SL=11,s=Math.floor(t/SL),h=k=>{const v=Math.sin(s*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)};
  const off=1+h(1)*8,age=t-s*SL-off;STORM.age=age;
  if(h(2)<.15||age<0||age>1.2){STORM.f=0;STORM.bolt=null;return}
  /* flicker: a bright hit, a dip, a second hit, then a fading glow */
  const pulse=(t0,k,d)=>age<t0?0:k*Math.exp(-(age-t0)/d);STORM.f=Math.min(1.4,pulse(0,1,.07)+pulse(.13,.65,.06)+pulse(.28,.9,.18)+(h(3)>.5?pulse(.55,.5,.12):0));
  if(age<.5){if(!STORM.bolt||STORM.bolt.s!==s){/* the bolt: a ragged path from the clouds down behind the buildings, with a branch or two */
      const a=h(4)*6.2832,d=75+h(5)*45,cx=Math.cos(a)*d,cz=Math.sin(a)*d,P=[];let x=cx,z=cz,y=250;const segs=[];
      for(let i=0;i<24;i++){const nx=x+(h(10+i)-.5)*30,nz=z+(h(30+i)-.5)*30,ny=y-9-h(50+i)*4;/* the city is walled in by towers: the bolt shows in the sky above them */segs.push([[x,y,z],[nx,ny,nz],1]);
        if(i>3&&i<18&&h(70+i)>.75){let bx=nx,by=ny,bz=nz;for(let j=0;j<5;j++){const ex=bx+(h(90+i*7+j)-.5)*22,ez=bz+(h(130+i*7+j)-.5)*22,ey=by-5;segs.push([[bx,by,bz],[ex,ey,ez],.5]);bx=ex;by=ey;bz=ez}}
        x=nx;y=ny;z=nz}
      STORM.bolt={s,segs}}}else STORM.bolt=null}
{const _r=render;render=function(){stormNow();const f=STORM.f;if(f<=.001)return _r.apply(this,arguments);
  const sk=SKY.slice(),fg=FOG.slice(),am=LIGHT.amb;SKY.splice(0,3,SKY[0]+f*.42,SKY[1]+f*.46,SKY[2]+f*.7);FOG.splice(0,3,FOG[0]+f*.2,FOG[1]+f*.22,FOG[2]+f*.34);LIGHT.amb=am.map((v,i)=>v*(1+f*[.9,.95,1.2][i]));
  try{return _r.apply(this,arguments)}finally{SKY.splice(0,3,...sk);FOG.splice(0,3,...fg);LIGHT.amb=am}}}
