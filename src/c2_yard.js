/* ================= Map 2: "Stackyard", an original small container yard ================= */
const CCOL=[[.55,.2,.14],[.2,.32,.42],[.26,.36,.22],[.62,.48,.14],[.45,.45,.42],[.5,.28,.12]];
/* one shipping container: 6 m x 2.5 m x 2.6 m, ribbed sides, door end. dir 'x' = long side along x.
   hollow containers are open at both ends so you can run through them */
function container(a,x,y,z,dir,col,hollow,doorEnd){const L=6,W=2.5,H=2.6,c=col,dark=c.map(v=>v*.6),rib=c.map(v=>v*.82),ax=dir==='x';MAT=5;
  const B=(cx,cy,cz,sx,sy,sz,cc,coll)=>{if(coll)solid(a,cx,cy,cz,ax?sx:sz,sy,ax?sz:sx,cc,cc.map(v=>v*1.05));else box(a,cx,cy,cz,ax?sx:sz,sy,ax?sz:sx,cc,cc.map(v=>v*1.05))};
  const P=(u,w)=>ax?[x+u,z+w]:[x+w,z+u];
  if(!hollow){const[cx,cz]=P(0,0);B(cx,y,cz,L,H,W,c,true)}
  else{for(const s of[-1,1]){const[cx,cz]=P(0,s*(W/2-.08));B(cx,y,cz,L,H,.16,c,true)}const[rx,rz]=P(0,0);B(rx,y+H-.12,rz,L,.12,W,c,true);B(rx,y,rz,L,.06,W,dark,false)}
  /* ribs along both long sides and the roof edge */
  for(let u=-L/2+.3;u<L/2-.2;u+=.42)for(const s of[-1,1]){const[cx,cz]=P(u,s*(W/2+.025));B(cx,y+.12,cz,.12,H-.24,.05,rib,false)}
  for(const s of[-1,1]){const[cx,cz]=P(0,s*(W/2+.03));B(cx,y+H-.12,cz,L+.04,.12,.08,dark,false);B(cx,y,cz,L+.04,.12,.08,dark,false)}
  /* corner posts and a door end with locking bars */
  for(const su of[-1,1])for(const sw of[-1,1]){const[cx,cz]=P(su*(L/2-.06),sw*(W/2-.06));B(cx,y,cz,.14,H,.14,dark,false)}
  if(!hollow){const e=doorEnd||1,[dx,dz]=P(e*(L/2+.02),0);B(dx,y+.1,dz,.04,H-.2,W-.2,c.map(v=>v*.9),false);for(const w of[-.8,-.35,.35,.8]){const[bx,bz]=P(e*(L/2+.06),w);B(bx,y+.15,bz,.05,H-.3,.05,[.15,.15,.15],false)}}
  /* faded stencil stripe */
  const[sx,sz]=P(-.6,(W/2+.03));B(sx,y+1.7,sz,2.2,.28,.03,[.75,.72,.62].map(v=>v*.8),false);MAT=2}
function crate2(a,x,z,s,ry){MAT=6;solid(a,x,0,z,s,s,s,PAL.wood,PAL.wood.map(v=>v*1.12));for(const o of[-1,1])box(a,x,s*.15,z+o*(s/2+.01),s*.96,.08,.02,[.3,.2,.12]);MAT=2}
function pallet(a,x,z,ry,h){MAT=6;for(let k=0;k<h;k++){box(a,x,k*.16,z,1.2,.14,1,[.5,.38,.24],null,ry)}rotColl(x,0,h*.16,z,1.2,1,ry);MAT=2}
function genYard(){MAP=28;seed=777;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];const a=[],g=[];
  /* ground: stained concrete pad with painted bay lines */
  flat(a,-160,-160,160,160,-.01,[.24,.22,.2]);flat(a,-MAP,-MAP,MAP,MAP,0,PAL.conc2);
  for(let i=-MAP+4;i<MAP;i+=8){flat(a,i-.07,-MAP,i+.07,MAP,.012,[.62,.52,.2]);}
  for(let k=0;k<40;k++){const x=RS(-MAP+2,MAP-2),z=RS(-MAP+2,MAP-2),r=RS(.6,2.2);flat(a,x-r,z-r*.6,x+r,z+r*.6,.016+k*.0002,k%3?[.2,.19,.18]:[.17,.19,.21])}
  /* perimeter: corrugated fence with stacked containers behind it */
  for(const s of[-1,1]){solid(a,0,0,s*(MAP+.3),2*MAP+1.2,4.2,.6,[.36,.35,.33],[.3,.29,.27]);solid(a,s*(MAP+.3),0,0,.6,4.2,2*MAP+1.2,[.36,.35,.33],[.3,.29,.27])}
  for(let u=-MAP;u<=MAP;u+=.6)for(const s of[-1,1]){box(a,u,0,s*(MAP-.02),.08,4.2,.06,[.3,.29,.27]);box(a,s*(MAP-.02),0,u,.06,4.2,.08,[.3,.29,.27])}
  let ci=0;for(let u=-MAP-4;u<=MAP+4;u+=6.6)for(const s of[-1,1])for(let h=0;h<1+(Math.abs(u*7+s)%3);h++){container(a,u,h*2.62,s*(MAP+2.2),'x',CCOL[(ci++)%6],false);container(a,s*(MAP+2.2),h*2.62,u,'z',CCOL[(ci++)%6],false)}
  /* the yard: an original, point-symmetric layout so neither side has an edge */
  const L=[ /* x, z, dir, colour, stack height, hollow */
    [0,0,'x',3,1,true],            /* run-through container in the middle */
    [-8,-4,'z',0,2],[8,4,'z',1,2], /* two tall stacks either side of it */
    [-17,-11,'x',2,1],[17,11,'x',2,1],
    [-19,6,'z',4,1],[19,-6,'z',4,1],
    [-6,-15,'z',5,1,true],[6,15,'z',5,1,true],
    [7,-11,'x',1,1],[-7,11,'x',0,1],
    [-14,18,'x',3,2],[14,-18,'x',3,2]];
  for(const[x,z,d,c,h,hol]of L)for(let k=0;k<h;k++)container(a,x,k*2.62,z,d,CCOL[c],hol&&k===0,k?-1:1);
  /* a container knocked off its stack, lying at an angle */
  {const ry=.42;MAT=5;box(a,-1,0,-21,6,2.6,2.5,CCOL[1].map(v=>v*.9),CCOL[1],ry);rotColl(-1,0,2.6,-21,6,2.5,ry);box(a,1,0,21,6,2.6,2.5,CCOL[0].map(v=>v*.9),CCOL[0],ry);rotColl(1,0,2.6,21,6,2.5,ry);MAT=2}
  /* low cover: crates, pallets, barrels with fire */
  for(const[x,z,sz2]of[[-3,6,1.1],[3,-6,1.1],[-12,0,1],[12,0,1],[-22,-20,1.2],[22,20,1.2],[0,-9,.9],[0,9,.9]]){crate2(a,x,z,sz2)}
  for(const[x,z,ry,h]of[[-11,-21,.3,3],[11,21,.3,3],[-23,12,0,2],[23,-12,0,2],[14,6,1.2,4],[-14,-6,1.2,4]])pallet(a,x,z,ry,h);
  for(const[x,z,f]of[[-21,-3,1],[21,3,1],[4,-23,1],[-4,23,1],[-10,15,0],[10,-15,0]])barrel(a,g,x,z,f);
  /* a forklift parked by one stack */
  MAT=5;solid(a,-12.5,0,-2.6,1.4,1.3,2.4,[.75,.55,.12],[.7,.5,.1]);box(a,-12.5,1.3,-2.3,1.2,1.1,1.4,[.15,.15,.15]);beam(a,[-12.5,0,-4.1],[-12.5,2.6,-4.1],.12,PAL.metal);box(a,-12.5,.1,-4.6,1.1,.08,1,PAL.metal);MAT=2;
  box(a,12.5,0,2.6,1.4,1.3,2.4,[.75,.55,.12],[.7,.5,.1]);rotColl(12.5,0,1.3,2.6,1.4,2.4,0);box(a,12.5,1.3,2.3,1.2,1.1,1.4,[.15,.15,.15]);
  /* floodlight masts in the corners and a gantry crane over one end (out of reach) */
  for(const[x,z]of[[-MAP+1.2,-MAP+1.2],[MAP-1.2,MAP-1.2],[MAP-1.2,-MAP+1.2],[-MAP+1.2,MAP-1.2]]){beam(a,[x,0,z],[x,11,z],.3,PAL.metal);colBox(x,z,.25,.25,11);box(a,x,11,z,1.8,.5,.5,[.2,.2,.2]);box(g,x,10.95,z,1.6,.08,.42,[2.2,2.1,1.6])}
  for(const s of[-1,1]){beam(a,[s*9,0,-MAP-3],[s*9,16,-MAP-3],.7,[.62,.42,.12]);beam(a,[s*9,0,-MAP-11],[s*9,16,-MAP-11],.7,[.62,.42,.12])}
  box(a,0,16,-MAP-7,22,1.2,1.2,[.62,.42,.12]);box(a,0,16,-MAP-3,22,1.2,1,[.62,.42,.12]);box(a,0,16,-MAP-11,22,1.2,1,[.62,.42,.12]);beam(a,[2,16,-MAP-7],[2,9,-MAP-7],.06,[.1,.1,.1]);container(a,2,6.4,-MAP-7,'x',CCOL[3],false);
  /* distant skyline */
  for(let k=0;k<40;k++){const t=k/40*6.283,r=RS(70,110),x=Math.cos(t)*r,z=Math.sin(t)*r,w=RS(10,20),h=RS(18,55);box(a,x,0,z,w,h,w*RS(.7,1.2),[.24,.22,.21],[.2,.18,.17])}
  for(const f of FIRES)SMOKE.push({x:f[0],y:f[1]+.2,z:f[2],h:9,s:1.5,n:7,r:.11});for(const[x,z]of[[-90,40],[70,-80],[30,100]])SMOKE.push({x,y:0,z,h:80,s:18,n:12,r:.035});
  /* objectives: bomb sites near the south side (defenders spawn south), five hardpoints */
  bombSites(a,[{n:'A',x:21,z:15.5,y:0,r:3.6},{n:'B',x:-21,z:16.5,y:0,r:3.6}]);
  /* spawns: a grid of open points, spread apart */
  const cand=[];for(let x=-MAP+2.5;x<=MAP-2.5;x+=2.5)for(let z=-MAP+2.5;z<=MAP-2.5;z+=2.5)if(!blockedAt(x,z,.9,0,2))cand.push([x,z]);
  for(const c of cand.sort(()=>rnd()-.5)){if(SPAWNS.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>7))SPAWNS.push(c);if(SPAWNS.length>=26)break}
  MAT=0;buildHills([{n:'CENTRE TUNNEL',x:0,z:0,w:7,d:5,y:0},{n:'NORTH-WEST BAY',x:-13,z:-17,w:6,d:5,y:0},{n:'EAST LANE',x:22,z:-1,w:5,d:7,y:0},{n:'SOUTH-EAST BAY',x:13,z:17,w:6,d:5,y:0},{n:'WEST LANE',x:-22,z:1,w:5,d:7,y:0}]);
  /* the 0.6 m slits between end-to-end containers looked like a way through but aren't: stuffed with tarp-covered junk */
  for(const[x0,x1,z0,z1]of[[-22.4, -21.8, -31.45, -28.95], [-31.45, -28.95, -22.4, -21.8], [-22.4, -21.8, 28.95, 31.45], [28.95, 31.45, -22.4, -21.8], [-2.6, -2, -31.45, -28.95], [-31.45, -28.95, -2.6, -2], [-2.6, -2, 28.95, 31.45], [28.95, 31.45, -2.6, -2], [4, 4.6, -31.45, -28.95], [-31.45, -28.95, 4, 4.6], [4, 4.6, 28.95, 31.45], [28.95, 31.45, 4, 4.6]]){const ax=x1-x0<z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,t1=ax?floorAt(x0-.2,cz,.05,20):floorAt(cx,z0-.2,.05,20),t2=ax?floorAt(x1+.2,cz,.05,20):floorAt(cx,z1+.2,.05,20),h=Math.min(t1,t2)-.05;
    if(h>.5)solid(a,cx,0,cz,x1-x0+.02,h,z1-z0-.3,[.16,.22,.2],[.2,.26,.23])}staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
