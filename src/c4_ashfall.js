/* ================= ASHFALL (redesign): a tighter ruined block, 110 x 80 m, with buildings you can go inside ================= */
const ASH_OL=[[-55,-24],[-48,-31],[-30,-31],[-30,-40],[-8,-40],[-8,-34],[8,-34],[8,-40],[34,-40],[42,-32],[55,-32],[55,26],[44,26],[44,40],[14,40],[10,34],[-10,34],[-14,40],[-40,40],[-48,32],[-55,32]];
/* straight stairs: each step a solid block from the base up to its tread. dir = the way you walk going up (n = toward -z) */
function stairRun(a,x0,x1,z0,z1,y0,y1,dir,c,ct){const n=Math.max(1,Math.round((y1-y0)/.34)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,dd=L/n;
  for(let k=0;k<n;k++){const top=y0+rise*(k+1);let sx0,sx1,sz0,sz1;
    if(dir==='e'){sx0=x0+dd*k;sx1=sx0+dd;sz0=z0;sz1=z1}else if(dir==='w'){sx1=x1-dd*k;sx0=sx1-dd;sz0=z0;sz1=z1}else if(dir==='s'){sz0=z0+dd*k;sz1=sz0+dd;sx0=x0;sx1=x1}else{sz1=z1-dd*k;sz0=sz1-dd;sx0=x0;sx1=x1}
    solid(a,(sx0+sx1)/2,y0,(sz0+sz1)/2,sx1-sx0,top-y0,sz1-sz0,c,ct||c);COLL[COLL.length-1].stair=along?3:2}}
/* a floor slab (top at y) with an optional rectangular hole for a stairwell */
function slab(a,x0,x1,z0,z1,y,c,ct,hole){const p=(a0,a1,b0,b1)=>{if(a1-a0>.05&&b1-b0>.05)solid(a,(a0+a1)/2,y-.3,(b0+b1)/2,a1-a0,.3,b1-b0,c,ct)};
  if(!hole)return p(x0,x1,z0,z1);const[hx0,hx1,hz0,hz1]=hole;p(x0,x1,z0,hz0);p(x0,x1,hz1,z1);p(x0,hx0,hz0,hz1);p(hx1,x1,hz0,hz1)}
/* low wall round a roof, with gaps (each gap: [side, u0, u1]) */
function parapet(a,x0,x1,z0,z1,y,c,gaps){const g=gaps||[],H=.95,t=.3;
  const run=(side,u0,u1,fix)=>{const hs=g.filter(q=>q[0]===side).map(q=>[q[1],q[2],y,y+H]);nWall(a,side==='n'||side==='s'?'x':'z',fix,u0,u1,y,y+H,t,c,hs)};
  run('n',x0,x1,z0+t/2);run('s',x0,x1,z1-t/2);run('w',z0+t,z1-t,x0+t/2);run('e',z0+t,z1-t,x1-t/2)}
/* four walls of a box-shaped building with openings: holes per side as [u0,u1,y0,y1] in world coords along that side */
function shell(a,x0,x1,z0,z1,y0,y1,c,holes){const t=.3,h=holes||{};
  nWall(a,'x',z0,x0,x1,y0,y1,t,c,h.n);nWall(a,'x',z1,x0,x1,y0,y1,t,c,h.s);nWall(a,'z',x0,z0+t/2,z1-t/2,y0,y1,t,c,h.w);nWall(a,'z',x1,z0+t/2,z1-t/2,y0,y1,t,c,h.e)}
function rubble(a,x,z,n,s){for(let k=0;k<n;k++){const q=RS(.4,1)*s;solid(a,x+RS(-s,s),0,z+RS(-s,s),q*1.4,q*.55,q,PAL.conc2,PAL.conc)}}
function genAshfall2(){DRESS=1;MAP=55;seed=4021;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];MAPOL=ASH_OL;const a=[],g=[];
  /* ---- ground ---- */
  flat(a,-160,-160,160,160,-.02,[.3,.26,.2]);flat(a,-55,-40,55,40,0,PAL.dirt);
  flat(a,-55,-7,55,7,.02,PAL.asph);flat(a,-7,-40,7,40,.02,PAL.asph);
  {const PT=[];for(let k=0;k<70;k++){const x=RS(-55,55),z=RS(-40,40),s=RS(1,3.5),c=rnd()<.5?PAL.asph2:PAL.ash,r=[x-s,z-s*.3,x+s,z+s*.3];/* overlapping patches flicker, so skip those */if(PT.some(q=>q[0]<r[2]&&q[2]>r[0]&&q[1]<r[3]&&q[3]>r[1]))continue;PT.push(r);flat(a,r[0],r[1],r[2],r[3],.045,c)}}
  for(let k=-52;k<52;k+=6)flat(a,k,-.12,k+3,.12,.052,PAL.line);for(let k=-38;k<38;k+=6)if(k+3<-7.2||k>7.2)flat(a,-.12,k,.12,k+3,.052,PAL.line);
  for(const s of[-1,1]){flat(a,-55,s*7,-7,s*8.6,.06,PAL.side);flat(a,7,s*7,55,s*8.6,.06,PAL.side);for(const[p,q]of[[-40,-8.6],[8.6,40]])flat(a,s*7,p,s*8.6,q,.06,PAL.side)}
  for(const[x,z,r]of[[-26,-3,3],[19,3,2.6],[3,26,3]]){for(let k=0;k<10;k++){const t=k/10*6.283,t2=(k+1)/10*6.283;tri(a,[x,.04,z],[x+Math.cos(t2)*r,.04,z+Math.sin(t2)*r],[x+Math.cos(t)*r,.04,z+Math.sin(t)*r],[0,1,0],PAL.dark)}
    for(let k=0;k<6;k++){const t=k/6*6.283+RS(0,.5);solid(a,x+Math.cos(t)*(r+.4),0,z+Math.sin(t)*(r+.4),RS(.8,1.5),RS(.3,.6),RS(.8,1.3),PAL.dirt.map(v=>v*.85),PAL.dirt)}}
  /* ---- edge: rubble walls with burned facades behind ---- */
  for(let i=0;i<ASH_OL.length;i++){const[x1,z1]=ASH_OL[i],[x2,z2]=ASH_OL[(i+1)%ASH_OL.length],dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),ry=-Math.atan2(dz,dx),nx=dz/L,nz=-dx/L,mx=(x1+x2)/2,mz=(z1+z2)/2;
    rotSolid(a,mx+nx*.5,0,mz+nz*.5,L+1,5.5,1,PAL.conc2,PAL.ash,ry);
    let fi=0;for(let u=-L/2+2;u<L/2-1;u+=RS(5,8)){const st=(fi++%3)*.35,px=mx+dx/L*u+nx*(4+st),pz=mz+dz/L*u+nz*(4+st),h=RS(7,20);box(a,px,0,pz,RS(5,8),h,6,rnd()<.5?PAL.soot:PAL.conc2,PAL.ash,ry);if(rnd()<.5)box(a,px,h,pz,RS(2,4),RS(1,4),3,PAL.soot,null,ry)}}
  for(let k=0;k<40;k++){const t=k/40*6.283,r=RS(95,130),x=Math.cos(t)*r,z=Math.sin(t)*r*.8,w=RS(10,20),h=RS(22,65);box(a,x,0,z,w,h,w*RS(.7,1.2),[.24,.22,.21],[.2,.18,.17])}
  /* ---- NW: HOTEL, two floors and a walkable roof ---- */
  {const x0=-39,x1=-21,z0=-27,z1=-13,F=3.4,TOP=6.8,c=PAL.brick;MAT=1;
    shell(a,x0,x1,z0,z1,0,TOP,c,{s:[[-33,-30.4,0,2.5],[-26,-23,0,2.6],[-37.5,-35,1,2.2],[-37,-34,F+.9,F+2.2],[-29.5,-26.5,F+.9,F+2.2],[-24.5,-22.5,F+.9,F+2.2]],
      e:[[-22,-19.4,0,2.5],[-26,-24,1,2.2],[-26,-23,F+.9,F+2.2],[-19,-15.5,F+.9,F+2.2]],n:[[-36,-33,F+.9,F+2.2],[-27,-24,F+.9,F+2.2]],w:[[-18,-15.4,0,2.5],[-24,-21,F+.9,F+2.2]]});MAT=2;
    flat(a,x0+.15,z0+.15,x1-.15,z1-.15,.02,PAL.ash);
    stairRun(a,-36.5,-29.5,-26.85,-24.65,0,F,'e',PAL.conc2,PAL.wood);slab(a,x0+.15,x1-.15,z0+.15,z1-.15,F,PAL.conc2,PAL.wood,[-37,-29.2,-26.85,-24.4]);solid(a,-33.6,F,-24.3,6.8,.9,.15,PAL.wood);
    slab(a,x0-.1,x1+.1,z0-.1,z1+.1,TOP,PAL.soot,PAL.conc);parapet(a,x0-.1,x1+.1,z0-.1,z1+.1,TOP,PAL.brick2,[['n',-28.6,-25.6]]);
    stairRun(a,-38,-28.6,-29.6,-27.3,0,TOP,'e',PAL.metal,PAL.metal);solid(a,-27.1,0,-28.45,3,TOP,2.3,PAL.metal,PAL.metal);COLL[COLL.length-1].stair=2;solid(a,-33.3,0,-29.75,9.4,TOP+.9,.15,PAL.metal);
    /* inside: reception desk, beds, sofas */
    solid(a,-26,0,-17,4,1.1,1.2,PAL.wood);solid(a,-35,0,-16,2.4,.8,1.4,PAL.brick2);solid(a,-30,0,-20.5,1.4,1,1.4,PAL.soot);
    solid(a,-36.5,F,-17,2,.6,3,PAL.side);solid(a,-31,F,-15,2,.6,3,PAL.side);solid(a,-24,F,-21,1.2,1.4,3.5,PAL.wood);solid(a,-27.5,TOP,-18,1.6,1.1,1.2,PAL.metal);solid(a,-34,TOP,-16,3,.85,.6,PAL.sand);
    for(const x of[-34,-28,-24])box(g,x,F-.32,-20,.6,.04,.6,[1.4,1.2,.9])}
  rubble(a,-46,-14,5,2.5);wall(a,-46,-17,8,'x',2.6,.45,PAL.conc2,['w','b','s']);wall(a,-50,-14,6,'z',2.2,.45,PAL.conc2,['b','s']);
  /* north-west garage */
  {MAT=2;shell(a,-24,-16,-38,-32,0,3.6,PAL.conc2,{s:[[-23,-17,0,3]]});slab(a,-24.1,-15.9,-38.1,-31.9,3.9,PAL.soot,PAL.conc);car(a,-20,-35,1.57,PAL.rust2)}
  /* ---- NE: CHURCH with a bell tower ---- */
  {const x0=20,x1=32,z0=-31,z1=-13,H=7.2,c=PAL.conc;MAT=2;
    shell(a,x0,x1,z0,z1,0,H,c,{s:[[27,30.2,0,3.6]],w:[[-26,-23.4,0,3],[-29,-27.8,3.5,6],[-20,-18.8,3.5,6]],e:[[-29,-27.8,3.5,6],[-20,-18.8,3.5,6]],n:[[27,30,0,3.2]]});
    flat(a,x0+.15,z0+.15,x1-.15,z1-.15,.02,[.4,.36,.32]);for(const[zz,side]of[[-28.4,'w'],[-19.4,'w'],[-28.4,'e'],[-19.4,'e']])box(g,side==='w'?x0-.02:x1+.02,3.5,zz,.05,2.5,1.2,[1.6,.9,.4]);/* the lit pane fills the window opening */
    for(let z=-28;z<=-18;z+=2.2)for(const[xa,xb]of[[21.6,25.3],[26.7,30.4]])solid(a,(xa+xb)/2,0,z,xb-xa,.85,.6,PAL.wood);
    solid(a,26,0,-30.25,3,1.1,1.2,PAL.side);box(g,26,1.11,-29.6,.3,.04,.3,[2,1.4,.6]);
    slab(a,x0-.1,x1+.1,z0-.1,z1+.1,H,PAL.soot,PAL.conc);parapet(a,x0-.1,x1+.1,z0-.1,z1+.1,H,PAL.conc2,[['e',-26.2,-23.6]]);
    stairRun(a,32.15,34.55,-24,-14,0,H,'n',PAL.conc2,PAL.conc);solid(a,33.35,0,-25.1,2.4,H,2.2,PAL.conc2,PAL.conc);COLL[COLL.length-1].stair=3;solid(a,34.7,0,-19,.15,H+.9,12.5,PAL.conc2);
    /* tower: solid base to roof height, then a belfry you climb into from the roof */
    const tx0=20,tx1=25,tz0=-16,tz1=-11;solid(a,22.5,0,-12,5,H,2,c,PAL.conc);
    shell(a,tx0,tx1,tz0,tz1,H,14.4,c,{n:[[21.6,23.6,H,H+2.4]],s:[[21.3,23.7,11.4,13.2]],e:[[-14.8,-12.2,11.4,13.2]],w:[[-14.8,-12.2,11.4,13.2]]});
    stairRun(a,20.15,21.65,-15.85,-11.3,H,10.6,'s',PAL.conc2,PAL.conc);slab(a,21.65,24.85,-15.2,-11.15,10.6,PAL.wood,PAL.wood);slab(a,20.15,21.65,-11.3,-11.15,10.6,PAL.wood,PAL.wood);
    slab(a,tx0-.2,tx1+.2,tz0-.2,tz1+.2,14.7,PAL.soot,PAL.conc);box(a,23.2,12.2,-13.2,1.1,1.2,1.1,[.45,.36,.18]);beam(a,[23.2,14.4,-13.2],[23.2,13.4,-13.2],.08,PAL.metal)}
  rubble(a,46,-24,4,2);wall(a,46,-28,8,'x',2.8,.45,PAL.conc2,['s','w','b']);wall(a,50,-24,8,'z',2.4,.45,PAL.conc2,['b','s','w']);
  /* ---- SW: MARKET SQUARE ---- */
  {MAT=2;flat(a,-40,12,-15,34,.02,PAL.side);for(let x=-40;x<=-15;x+=2.5)flat(a,x-.04,12,x+.04,34,.034,PAL.conc2);
    for(const[x,z]of[[-36,16],[-28,16],[-20,16],[-36,29],[-28,29],[-20,29]]){solid(a,x,0,z,4,1.1,1.6,PAL.wood,PAL.wood.map(v=>v*1.15));box(a,x,2.5,z,4.4,.1,2.6,rnd()<.5?[.5,.2,.15]:[.2,.32,.38]);for(const sx of[-2,2])beam(a,[x+sx,0,z-1.2],[x+sx,2.5,z-1.2],.07,PAL.metal);solid(a,x+RS(-1,1),1.1,z,1,.5,.8,PAL.sand)}
    solid(a,-28,0,22.5,3.4,.85,3.4,PAL.conc,PAL.conc2);solid(a,-28,.85,22.5,.8,1.4,.8,PAL.conc2);flat(a,-29.3,21.2,-26.7,23.8,.86,[.2,.3,.34]);
    wall(a,-16,23,6,'z',1.1,.4,PAL.conc2,['s','s']);
    shell(a,-49.5,-42.5,19,29,0,4,PAL.brick2,{e:[[22.5,25,0,2.5],[26.5,28,1,2.2]]});slab(a,-49.6,-42.4,18.9,29.1,4.3,PAL.soot,PAL.conc);solid(a,-47,0,27,1.2,1.1,3,PAL.wood)}
  /* ---- SE: APARTMENTS, open ground floor, roof access ---- */
  {const x0=19,x1=37,z0=16,z1=28,F=3.5,TOP=7,c=PAL.conc2;MAT=2;
    nWall(a,'x',z1,x0,x1,0,TOP,.3,c,[[26,28.6,0,2.5],[21,24,F+.9,F+2.2],[30,34,F+.9,F+2.2]]);
    nWall(a,'z',x0,z0+.15,z1-.15,0,TOP,.3,c,[[20,23,0,2.6],[18,21,F+.9,F+2.2],[23.5,26.5,F+.9,F+2.2]]);
    nWall(a,'z',x1,z0+.15,z1-.15,0,TOP,.3,c,[[18.5,21.5,F+.9,F+2.2]]);
    nWall(a,'x',z0,x0,x1,F,TOP,.3,c,[[21,24.5,F+.9,F+2.2],[27,30,F+.9,F+2.2],[32.5,35.5,F+.9,F+2.2]]);
    for(const x of[19.3,23,27,31,34.6])solid(a,x,0,z0,.6,F,.6,PAL.conc,PAL.conc2);
    flat(a,x0+.15,z0+.15,x1-.15,z1-.15,.02,PAL.ash);
    stairRun(a,28.5,35.5,25.65,27.85,0,F,'e',PAL.conc2,PAL.conc);slab(a,x0,x1,z0-.3,z1,F,PAL.conc2,PAL.side,[28.2,35.5,25.4,27.85]);solid(a,31,F,25.3,5.4,.9,.15,PAL.metal);
    slab(a,x0-.1,x1+.1,z0-.4,z1+.1,TOP,PAL.soot,PAL.conc);parapet(a,x0-.1,x1+.1,z0-.4,z1+.1,TOP,PAL.conc,[['e',16.4,19]]);
    stairRun(a,37.15,39.55,18.5,28.5,0,TOP,'n',PAL.metal,PAL.metal);solid(a,38.35,0,17.45,2.4,TOP,2.1,PAL.metal,PAL.metal);COLL[COLL.length-1].stair=3;solid(a,39.7,0,22.5,.15,TOP+.9,12.5,PAL.metal);
    solid(a,23,0,21,3,1,1.2,PAL.soot);solid(a,31.5,0,19.5,1.2,1.4,1.2,PAL.metal);solid(a,22,F,19,2,.6,3,PAL.side);solid(a,33,F,20,1.4,1.1,3,PAL.wood);solid(a,26,TOP,22,1.6,1.1,1.2,PAL.metal)}
  {MAT=1;shell(a,44,50,11,17,0,4.5,PAL.brick,{w:[[12.6,15.2,0,2.5]],n:[[45.5,48.5,1,2.2]]});slab(a,43.9,50.1,10.9,17.1,4.8,PAL.soot,PAL.conc);solid(a,48.5,0,14,1,1.1,4,PAL.wood);MAT=2}
  /* ---- street cover ---- */
  {const ry=.08;box(a,-20,.45,3,10.5,2.45,2.6,[.5,.4,.2],[.36,.3,.16],ry+1.5708);rotColl(-20,0,2.9,3,10.5,2.6,ry+1.5708);box(a,-20,.4,3,9.6,.1,2.4,PAL.dark,null,ry+1.5708)}
  {beam(a,[2,1.3,-29],[2,1.3,-19],1.25,[.62,.6,.55]);colBox(2,-24,1.3,5,2.6);solid(a,2,0,-17.5,2.4,2.4,2.6,[.5,.15,.1],[.4,.12,.1])}
  car(a,9,-14,1.3,PAL.rust);car(a,-4,18,.2,[.3,.36,.4]);car(a,18,4,1.6,[.5,.18,.15]);car(a,-36,-4,1.4,PAL.rust2);car(a,40,3,1.7,[.3,.22,.18]);car(a,-4,-28,.3,PAL.rust);
  barrier(a,-4,-6,0);barrier(a,5,5,0);barrier(a,-6,6,1.57);barrier(a,6,-7,1.57);barrier(a,30,-2,1.57);barrier(a,-34,4,1.57);barrier(a,-12,-11,.3);barrier(a,13,11,.3);
  sandbags(a,-10,-10,4,1.57);sandbags(a,10,10,4,1.57);sandbags(a,44,-4,4,1.57);sandbags(a,-44,4,4,1.57);
  for(const[x,z,f]of[[11,-10,1],[-11,10,1],[-50,-26,1],[50,-28,1],[-36,36,0],[40,36,1],[-12,30,1],[12,-30,0]])barrel(a,g,x,z,f);
  for(const[x,z,ry]of[[14,-24,.6],[-14,24,2.2]])rotSolid(a,x,0,z,.35,.35,8,PAL.metal,PAL.metal,ry);
  for(const[x,z]of[[-12,-20],[14,20],[-46,8],[46,-8],[-30,-6],[30,8]])rubble(a,x,z,3,1.4);
  for(const f of FIRES)SMOKE.push({x:f[0],y:f[1]+.2,z:f[2],h:9,s:1.5,n:7,r:.11});for(const[x,z]of[[-90,40],[70,-80],[30,100]])SMOKE.push({x,y:0,z,h:80,s:18,n:12,r:.035});
  /* ---- objectives, spawns, places bots like ---- */
  bombSites(a,[{n:'A',x:26,z:-22,y:0,r:3.4},{n:'B',x:-24,z:22.5,y:0,r:3.6}]);
  const cand=[];for(let x=-53;x<=53;x+=3)for(let z=-38;z<=38;z+=3)if(inOL(x,z)&&!blockedAt(x,z,.9,0,2))cand.push([x,z]);
  for(const c of cand.sort(()=>rnd()-.5)){if(SPAWNS.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>8))SPAWNS.push(c);if(SPAWNS.length>=26)break}
  ROAMS=[{x:-30,z:-20,w:12,d:8,y:3.4},{x:-30,z:-20,w:12,d:8,y:6.8},{x:28,z:22,w:10,d:6,y:3.5},{x:28,z:22,w:12,d:8,y:7},{x:26,z:-24,w:8,d:10,y:7.2}];
  MAT=0;buildHills([{n:'CROSSROADS',x:0,z:0,w:10,d:10,y:0},{n:'HOTEL ROOF',x:-30,z:-20,w:12,d:9,y:6.8},{n:'CHURCHYARD',x:13,z:-20,w:7,d:7,y:0},{n:'APARTMENTS',x:28,z:21,w:12,d:6,y:0},{n:'MARKET',x:-28,z:22,w:10,d:8,y:0}]);
  ashDress(a,g);DRESS=0;
  staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
