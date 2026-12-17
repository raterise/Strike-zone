/* ================= NEON BLOCK: small cyberpunk street, two two-storey buildings facing across a plaza ================= */
const NEON={p:[2.6,.35,1.9],c:[.3,2.3,2.7],y:[2.6,1.9,.4],v:[1.4,.5,2.6],r:[2.6,.4,.35]};
const NPAL={wall:[.2,.19,.25],wall2:[.15,.14,.2],floor:[.17,.16,.2],tile:[.24,.2,.3],metal:[.28,.3,.34],trim:[.1,.1,.13],teal:[.12,.3,.33],plum:[.3,.18,.36],glass:[.1,.16,.2]};
const NEON_OL=[[-42,-10],[-36,-10],[-36,-18],[-20,-18],[-16,-22],[16,-22],[20,-18],[36,-18],[36,-10],[42,-10],[42,10],[36,10],[36,18],[20,18],[16,22],[-16,22],[-20,18],[-36,18],[-36,10],[-42,10]];
/* a wall along z at fixed x (or along x at fixed z) with rectangular openings cut out */
function nWall(a,ax,fix,u0,u1,y0,y1,t,c,holes){holes=holes||[];
  const put=(p0,p1,q0,q1)=>{if(p1-p0<.02||q1-q0<.02)return;const mu=(p0+p1)/2,mh=q1-q0;if(ax==='z')solid(a,fix,q0,mu,t,mh,p1-p0,c,c.map(v=>v*1.15));else solid(a,mu,q0,fix,p1-p0,mh,t,c,c.map(v=>v*1.15))};
  /* split the wall into strips at every hole edge; each strip is solid except where holes cover it (holes may sit above one another) */
  const cuts=[...new Set([u0,u1,...holes.flatMap(h=>[h[0],h[1]]).filter(v=>v>u0&&v<u1)])].sort((p,q)=>p-q);
  for(let k=0;k<cuts.length-1;k++){const p0=cuts[k],p1=cuts[k+1],m=(p0+p1)/2,H=holes.filter(h=>h[0]<m&&h[1]>m).sort((p,q)=>p[2]-q[2]);let y=y0;
    for(const h of H){put(p0,p1,y,Math.max(y,h[2]));y=Math.max(y,h[3])}put(p0,p1,y,y1)}}
/* one two-storey building. f=1: front faces +x; f=-1: the same building turned 180 degrees */
function neonHouse(a,g,cx,cz,f,skin){const W=(x)=>cx+f*x,Zw=(z)=>cz+f*z,c=skin.wall,c2=NPAL.wall2,FL=3.5,TOP=6.6;MAT=2;
  const S=(x,y,z,sx,sy,sz,col,ct,noC)=>solid(a,W(x),y,Zw(z),sx,sy,sz,col,ct||col.map(v=>v*1.1),noC);
  const holesZ=h=>h.map(([z0,z1,y0,y1])=>{const p=Zw(z0),q=Zw(z1);return[Math.min(p,q),Math.max(p,q),y0,y1]});
  const holesX=h=>h.map(([x0,x1,y0,y1])=>{const p=W(x0),q=W(x1);return[Math.min(p,q),Math.max(p,q),y0,y1]});
  const zr=(z0,z1)=>[Math.min(Zw(z0),Zw(z1)),Math.max(Zw(z0),Zw(z1))],xr=(x0,x1)=>[Math.min(W(x0),W(x1)),Math.max(W(x0),W(x1))];
  /* floors */
  flat(a,...[xr(-6,6)[0],zr(-8,8)[0],xr(-6,6)[1],zr(-8,8)[1]],.01,NPAL.floor);
  /* back wall: door to spawn */
  {const[z0,z1]=zr(-8,8);nWall(a,'z',W(-6),z0,z1,0,TOP,.3,c2,holesZ([[-1.3,1.3,0,2.4],[-5,-2.5,4.4,5.6],[2.5,5,4.4,5.6]]))}
  /* front wall: ground door + shop window, upstairs balcony door + two wide windows */
  {const[z0,z1]=zr(-8,8);nWall(a,'z',W(6),z0,z1,0,TOP,.3,c,holesZ([[-6.2,-1.4,0,2.6],[1.4,4.2,0,2.6],[-6.5,-1.8,FL+1,FL+2.1],[-1.3,1.3,FL,FL+2.5],[1.8,6.5,FL+1,FL+2.1]]))}
  /* glowing frames round the ground-floor openings so they read from the plaza */
  for(const[z0,z1]of[[-6.2,-1.4],[1.4,4.2]]){box(g,W(6.2),2.6,Zw((z0+z1)/2),.08,.08,z1-z0,skin.neon);for(const z of[z0,z1])box(g,W(6.2),0,Zw(z),.08,2.6,.08,skin.neon)}
  box(g,W(7.4),FL-.36,Zw(0),2,.05,14,[1.2,1.1,1.3]);
  /* side walls with small windows */
  for(const s of[-1,1]){const[x0,x1]=xr(-6,6);nWall(a,'x',Zw(s*8),x0,x1,0,TOP,.3,c2,holesX([[-3,-1,1.2,2.2],[2,4.5,FL+1,FL+2]]))}
  /* upstairs floor with a stairwell hole (stairs run along local z 5..7.4, from x -4.6 up to x 2.4) */
  {const[x0,x1]=xr(-5.85,5.85),[z0,z1]=zr(-7.85,4.9);solid(a,(x0+x1)/2,FL-.3,(z0+z1)/2,x1-x0,.3,z1-z0,NPAL.floor,NPAL.tile)}
  {const[x0,x1]=xr(2.4,5.85),[z0,z1]=zr(4.9,7.85);solid(a,(x0+x1)/2,FL-.3,(z0+z1)/2,x1-x0,.3,z1-z0,NPAL.floor,NPAL.tile)}
  {const[x0,x1]=xr(-5.85,-4.6),[z0,z1]=zr(4.9,7.85);solid(a,(x0+x1)/2,FL-.3,(z0+z1)/2,x1-x0,.3,z1-z0,NPAL.floor,NPAL.tile)}
  for(let k=0;k<10;k++){const top=(k+1)*.35,x=-4.35+k*.7;S(x,0,6.2,.7,top,2.4,NPAL.metal,NPAL.tile);COLL[COLL.length-1].stair=2;box(g,W(x),top+.01,Zw(5.05),.6,.03,.05,skin.neon)}
  S(-1,FL,4.85,6.9,.9,.12,NPAL.trim);/* rail along the stairwell */
  /* roof */
  {const[x0,x1]=xr(-6.2,6.2),[z0,z1]=zr(-8.2,8.2);solid(a,(x0+x1)/2,TOP,(z0+z1)/2,x1-x0,.3,z1-z0,NPAL.trim,c)}
  S(2,TOP+.3,-4,2.4,1.2,2,NPAL.metal);S(-3,TOP+.3,3,1.6,2.2,1.6,NPAL.metal,null,1);
  /* balcony along the front with a low wall you can shoot over, and an outside stair up to it */
  {const[x0,x1]=xr(6.1,8.6),[z0,z1]=zr(-8,8);solid(a,(x0+x1)/2,FL-.3,(z0+z1)/2,x1-x0,.3,z1-z0,NPAL.metal,NPAL.tile)}
  S(8.45,FL,1.5,.25,1.0,13,NPAL.trim);box(g,W(8.6),FL+.95,Zw(1.5),.06,.08,13,skin.neon);
  for(let k=0;k<10;k++){const top=(k+1)*.35,z=-12.75+k*.5;S(7.35,0,k===9?z+.25:z,2.5,top,k===9?1:.5,NPAL.metal,NPAL.tile);COLL[COLL.length-1].stair=3;box(g,W(8.62),top-.05,Zw(z),.05,.05,.45,skin.neon)}
  S(8.75,0,-10.3,.15,4.5,5.2,NPAL.trim);
  /* inside: counter downstairs, cover upstairs */
  S(-1.5,0,-4,4.5,1.1,1,skin.wall.map(v=>v*1.3));box(g,W(-1.5),1.1,Zw(-4),4.4,.04,.9,skin.neon);
  S(3.8,0,-6.95,1.2,1.4,1.2,NPAL.metal);
  /* dress the bare cover block as an industrial crate (visual only: corner posts, bands, lid lip, hazard label, status light) */
  {const X=W(3.8),Z=Zw(-6.6),T2=[.4,.42,.47],HZ=[.78,.62,.12],BK=[.06,.06,.07];for(const sx of[-1,1])for(const sz of[-1,1])box(a,X+sx*.57,0,Z+sz*.57,.1,1.42,.1,T2);
    for(const y of[.08,1.22])box(a,X,y,Z,1.24,.1,1.24,T2);box(a,X,1.4,Z,1.1,.04,1.1,[.22,.24,.28]);
    for(const s of[-1,1]){box(a,X+s*.611,.55,Z,.02,.34,.7,HZ);for(let k=-2;k<=2;k++)box(a,X+s*.616,.55+k*.0,Z+k*.13,.012,.3,.05,BK);box(a,X,.55,Z+s*.611,.7,.34,.02,HZ);for(let k=-2;k<=2;k++)box(a,X+k*.13,.55,Z+s*.616,.05,.3,.012,BK)}
    box(g,X+.42,1.3,Z+.611,.06,.06,.02,[.3,2.4,.6])}
  S(-4.6,FL,-3,2.2,1.1,4,skin.wall.map(v=>v*1.4));S(1.5,FL,0,1.2,1.05,3,NPAL.metal);S(-1,FL,-6.8,5,1.6,1.2,NPAL.trim);
  /* lights and signs */
  for(const z of[-5,0,5]){box(g,W(0),FL-.34,Zw(z),3,.04,.25,[1.6,1.5,1.4]);box(g,W(0),TOP-.04,Zw(z),3,.04,.25,[1.4,1.3,1.5])}
  box(g,W(6.3),TOP-1.2,Zw(0),.12,1.5,9,skin.neon);box(g,W(6.35),TOP-1.05,Zw(0),.08,1.2,8.4,skin.neon2);
  box(g,W(-6.25),2.5,Zw(0),.08,.25,2.6,skin.neon);
  MAT=2}
/* ---- the signs as lights: the glowing geometry clustered into 2 m cells; each cluster becomes a coloured point light just in front of it.
   e_render picks the nearest few each frame (Medium and High): they pool colour on walls and ground and streak across the wet street. ---- */
let NEONL=[];
function neonLights(g){const C=new Map();
  for(let t=0;t+29<g.length;t+=30){const ax=g[t+10]-g[t],ay=g[t+11]-g[t+1],az=g[t+12]-g[t+2],bx=g[t+20]-g[t],by=g[t+21]-g[t+1],bz=g[t+22]-g[t+2];
    const ar=.5*Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx);if(!(ar>1e-5)||!isFinite(g[t+6]+g[t+7]+g[t+8]))continue;const cx=(g[t]+g[t+10]+g[t+20])/3,cy=(g[t+1]+g[t+11]+g[t+21])/3,cz=(g[t+2]+g[t+12]+g[t+22])/3;
    const r=g[t+6],gg=g[t+7],b=g[t+8],mx=Math.max(r,gg,b);if(mx<.3)continue;
    const k=Math.floor(cx/2)+'|'+Math.floor(cy/2)+'|'+Math.floor(cz/2);let q=C.get(k);if(!q)C.set(k,q={w:0,p:[0,0,0],c:[0,0,0],n:[0,0,0]});
    q.w+=ar;q.p[0]+=cx*ar;q.p[1]+=cy*ar;q.p[2]+=cz*ar;q.c[0]+=r/mx*ar;q.c[1]+=gg/mx*ar;q.c[2]+=b/mx*ar;q.n[0]+=g[t+3]*ar;q.n[1]+=g[t+4]*ar;q.n[2]+=g[t+5]*ar}
  const L=[];for(const q of C.values()){if(!(q.w>=.12))continue;const p=q.p.map(v=>v/q.w),c=q.c.map(v=>v/q.w),nl=Math.hypot(...q.n)||1,n=q.n.map(v=>v/nl);
    const o={p:[p[0]+n[0]*.4,p[1]+n[1]*.4,p[2]+n[2]*.4],c,w:Math.min(2.4,.6+q.w*.4)};if([...o.p,...o.c].every(Number.isFinite))L.push(o)}
  return L}
/* ---- where rain can fall: the highest surface in each 50 cm cell (ground, canopies, signs, floors above), from the map's faces. ---- */
let RAINR=null;
function rainRoof(a,M){const C=.5,N=Math.ceil(2*M/C),H=new Float32Array(N*N).fill(-1);
  for(let t=0;t+29<a.length;t+=30){if(Math.abs(a[t+4])<.3)continue;/* walls don't stop rain */
    const x0=a[t],z0=a[t+2],x1=a[t+10],z1=a[t+12],x2=a[t+20],z2=a[t+22],y0=a[t+1],y1=a[t+11],y2=a[t+21],den=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2);if(Math.abs(den)<1e-9)continue;
    const i0=Math.max(0,Math.floor((Math.min(x0,x1,x2)+M)/C)),i1=Math.min(N-1,Math.floor((Math.max(x0,x1,x2)+M)/C)),j0=Math.max(0,Math.floor((Math.min(z0,z1,z2)+M)/C)),j1=Math.min(N-1,Math.floor((Math.max(z0,z1,z2)+M)/C));
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const px=-M+(i+.5)*C,pz=-M+(j+.5)*C,l0=((z1-z2)*(px-x2)+(x2-x1)*(pz-z2))/den,l1=((z2-z0)*(px-x2)+(x0-x2)*(pz-z2))/den,l2=1-l0-l1;
      if(l0<-.02||l1<-.02||l2<-.02)continue;const y=l0*y0+l1*y1+l2*y2,k=i*N+j;if(y>H[k])H[k]=y}}
  return{H,N,C,M}}
function rainH(x,z){const R=RAINR;if(!R)return 0;const i=Math.floor((x+R.M)/R.C),j=Math.floor((z+R.M)/R.C);if(i<0||j<0||i>=R.N||j>=R.N)return 99;const h=R.H[i*R.N+j];return h<-.5?0:h}
function genNeon(){MAP=42;seed=2077;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];MAPOL=NEON_OL;NAVX=[{x0:-16.3,x1:-1.8,z0:15.3,z1:19.7},{x0:1.8,x1:16.3,z0:15.3,z1:19.7}];const a=[],g=[];
  flat(a,-160,-160,160,160,-.02,[.05,.05,.07]);
  /* street surface inside the outline: dark asphalt, a tiled plaza, a market lane */
  flat(a,-42,-22,42,22,0,[.14,.13,.17]);flat(a,-14,-10,14,10,.006,NPAL.tile);flat(a,-18,-18,18,-11,.006,[.12,.11,.14]);
  for(let x=-14;x<=14;x+=2)flat(a,x-.03,-10,x+.03,10,.01,[.3,.26,.36]);for(let z=-10;z<=10;z+=2)flat(a,-14,z-.03,14,z+.03,.01,[.3,.26,.36]);
  box(g,0,.012,-10,28,.01,.08,NEON.c);box(g,0,.012,10,28,.01,.08,NEON.p);box(g,-14,.012,0,.08,.01,20,NEON.v);box(g,14,.012,0,.08,.01,20,NEON.v);
  /* the edge: tall facades all round, with glowing windows and signs */
  for(let i=0;i<NEON_OL.length;i++){const[x1,z1]=NEON_OL[i],[x2,z2]=NEON_OL[(i+1)%NEON_OL.length],dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx),nx=dz/L,nz=-dx/L;
    const mx=(x1+x2)/2,mz=(z1+z2)/2;rotSolid(a,mx+nx*.4,0,mz+nz*.4,L+.8,9,.8,NPAL.wall2,NPAL.wall,ry);
    const H=RS(10,24);box(a,mx+nx*3.2,0,mz+nz*3.2,L+.6,H,5,NPAL.wall2,NPAL.trim,ry);
    for(let k=1;k<Math.floor(L/3);k++){const u=-L/2+k*3,px=mx+dx/L*u+nx*.78,pz=mz+dz/L*u+nz*.78;for(let y=3.4;y<H-1;y+=2.6)if(rnd()<.55)box(g,px,y,pz,1.4,.9,.06,rnd()<.25?NEON.p:rnd()<.5?NEON.c:[1.3,1.1,.8],ry)}}
  /* the two buildings: capsule apartments (Ravens side) and noodle bar + clinic (Vultures side) */
  neonHouse(a,g,-26,-2,1,{wall:NPAL.teal,neon:NEON.c,neon2:NEON.p});neonHouse(a,g,26,2,-1,{wall:NPAL.plum,neon:NEON.p,neon2:NEON.y});
  /* plaza: holo pillar, crashed hover-cab, kiosks, low barriers */
  MAT=5;solid(a,0,0,0,1.6,5.2,1.6,NPAL.metal,NPAL.trim);for(let y=.6;y<5;y+=.9)box(g,0,y,0,1.66,.08,1.66,y%1.8<.9?NEON.c:NEON.p);beam(a,[0,5.2,0],[0,5.66,0],.14,NPAL.metal);
  /* one sign on top of the pillar that turns (it used to be two signs crossed through each other): built at the origin,
     the same face copied onto the back so it reads from both sides, drawn each frame with the spin (see drawSpinners) */
  {const sp=[],FONT={'2':['111','001','111','100','111'],'4':['101','101','111','001','001'],'H':['101','101','111','101','101']},px=.26,txt='24H';
    box(sp,0,0,0,3.2,2.4,.1,[.06,.05,.09]);for(const x of[-1.56,1.56])box(sp,x,0,0,.08,2.4,.14,NEON.p);for(const y of[0,2.32])box(sp,0,y,0,3.2,.08,.14,NEON.p);
    const cols=txt.length*4-1,x0=-cols*px/2+px/2;for(const side of[1,-1])[...txt].forEach((ch,ci)=>FONT[ch].forEach((row,r)=>[...row].forEach((b,c)=>{if(b==='1')box(sp,(x0+(ci*4+c)*px)*side,1.85-r*px-px*.9,side*.06,px*.86,px*.86,.03,NEON.c)})));
    SPINNERS.push({m:mkVBO(sp),x:0,y:5.66,z:0,w:.6})}
  box(a,-6,0,-5,4.6,1.1,2.3,[.7,.55,.12],[.75,.6,.15],.35);rotColl(-6,0,1.5,-5,4.6,2.3,.35);box(a,-6.2,1.1,-5,2.4,.55,2,[.12,.13,.16],null,.35);box(g,-6,.35,-5,4.65,.08,2.35,NEON.y,.35);
  box(a,6,0,5,4.6,1.1,2.3,[.5,.16,.4],[.55,.2,.45],.35);rotColl(6,0,1.5,5,4.6,2.3,.35);box(a,5.8,1.1,5,2.4,.55,2,[.12,.13,.16],null,.35);box(g,6,.35,5,4.65,.08,2.35,NEON.p,.35);
  for(const[x,z,col]of[[7,-6,NEON.c],[-7,6,NEON.p]]){solid(a,x,0,z,3,2.4,2,NPAL.metal,NPAL.trim);box(g,x,2.4,z,3.1,.1,2.1,col);box(g,x,1.2,z+(z<0?1.02:-1.02),2.2,.9,.04,col.map(v=>v*.7))}
  MAT=2;for(const[x,z]of[[-10,1],[10,-1]])solid(a,x,0,z,.7,1.05,4,[.3,.3,.33],[.36,.36,.4]);
  for(const[x,z]of[[-3,-8.5],[3,8.5]]){solid(a,x,0,z,2.4,.8,1.2,[.2,.18,.22],[.18,.3,.2]);box(g,x,.81,z,2.2,.03,1,[.4,1.4,.6])}
  /* north: night market stalls under awnings, lanterns */
  [-14,-8,-2,4,10].forEach((x,i)=>{const col=i%2?NEON.p:NEON.c;solid(a,x,0,-15,3,1.1,1.6,[.24,.2,.18],[.3,.25,.2]);box(a,x,2.6,-15.4,3.4,.1,2.6,i%2?[.4,.16,.3]:[.14,.3,.34]);beam(a,[x-1.5,0,-16.4],[x-1.5,2.6,-16.4],.08,NPAL.metal);beam(a,[x+1.5,0,-16.4],[x+1.5,2.6,-16.4],.08,NPAL.metal);box(g,x,2.55,-14.15,3.4,.08,.08,col);box(g,x,2.1,-16.6,.5,.5,.5,[2.4,1.2,.5])/* hangs from the stall roof */});
  for(const x of[-15.6,15.6])solid(a,x,0,-12.2,1,1,1,[.25,.22,.2]);
  /* south: a canal behind railings, with a footbridge over it */
  flat(a,-16,15.6,16,19.4,.008,[.05,.12,.16]);box(g,0,.02,17.5,32,.01,.05,[.2,.8,1]);
  for(const s of[-1,1]){solid(a,s*9,0,15.5,14,1.1,.25,NPAL.trim);solid(a,s*9,0,19.5,14,1.1,.25,NPAL.trim);box(g,s*9,1.1,15.5,14,.05,.28,NEON.c)}
  solid(a,-16.1,0,17.5,.25,1.1,4,NPAL.trim);solid(a,16.1,0,17.5,.25,1.1,4,NPAL.trim);
  flat(a,-1.6,15.4,1.6,19.6,.05,NPAL.metal);for(const s of[-1,1])solid(a,s*1.7,0,17.5,.15,1.05,4.2,NPAL.metal);
  /* street cover near the spawns and flanks */
  for(const[x,z,w,d]of[[-38,-6,3,2],[38,6,3,2],[-28,13,4,3],[28,-13,4,3],[-12,12.5,3,1],[12,12.5,3,1]])solid(a,x,0,z,w,1.15,d,[.22,.21,.26],[.28,.27,.32]);
  /* overhead: cables and hanging signs (out of reach) */
  for(let k=0;k<7;k++){const x=-15+k*5;beam(a,[x,9.5,-19],[x+2,7.5,0],.04,[.05,.05,.05]);beam(a,[x+2,7.5,0],[x,9.5,19],.04,[.05,.05,.05])}
  box(g,-9,6.5,-1,.1,1.6,4,NEON.p);box(g,9,6.5,1,.1,1.6,4,NEON.c);
  /* the two hanging signs each hang from their own span wire */for(const[x,z]of[[-9,-1],[9,1]]){beam(a,[x,9.4,-19],[x,9.4,19],.04,[.05,.05,.05]);for(const dz of[-1.6,1.6])beam(a,[x,8.1,z+dz],[x,9.4,z+dz],.025,[.05,.05,.05])}
  /* spawn points: open spots inside the outline */
  const cand=[];for(let x=-MAP+2;x<=MAP-2;x+=2.5)for(let z=-MAP+2;z<=MAP-2;z+=2.5)if(inOL(x,z)&&!inNavX(x,z)&&Math.abs(z)<20&&!blockedAt(x,z,.9,0,2))cand.push([x,z]);
  for(const c of cand.sort(()=>rnd()-.5)){if(SPAWNS.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>6))SPAWNS.push(c);if(SPAWNS.length>=24)break}
  ROAMS=[...[[-26,-2],[26,2]].flatMap(([x,z])=>[{x,z,w:8,d:9,y:3.5},{x,z,w:8,d:9,y:3.5}]),{x:-18.7,z:-2,w:1.4,d:10,y:3.5},{x:18.7,z:2,w:1.4,d:10,y:3.5}];
  bombSites(a,[{n:'A',x:-4,z:-12.5,y:0,r:3.2},{n:'B',x:4,z:13,y:0,r:3.2}]);
  MAT=0;buildHills([{n:'PLAZA',x:0,z:0,w:9,d:7,y:0},{n:'CAPSULE FLOOR',x:-26,z:-2,w:9,d:9,y:3.5},{n:'NIGHT MARKET',x:0,z:-14,w:10,d:4,y:0},{n:'CLINIC FLOOR',x:26,z:2,w:9,d:9,y:3.5},{n:'CANAL WALK',x:0,z:13.5,w:10,d:3,y:0}]);
  if(typeof hqDress==='function')hqDress(a,g);if(window.flushBVNow)flushBVNow(g);NEONL=neonLights(g);RAINR=rainRoof(a,MAP);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
