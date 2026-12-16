/* ================= FOREST v3: a logging camp built around three clear lanes =================
   Plan 112 x 80 m with (0,0) at the north-west corner; world = plan - (56,40). The map is mirrored left/right about
   x = 56, so both teams get the same routes and the same power positions.
     north lane  = THE RIDGE: a long rocky shelf 3.5 m up, mid range, overlooks the mill yard. Slopes up at each spawn,
                   a slope down into the mill yard at the 1/3 mark, and timber trestles straight into the mill loft.
     middle lane = MILL YARD + SAWMILL: the contested centre. Loft at 3.5 m with 4 ways in (2 stairs, 2 trestles).
     south lane  = LOG YARD: low and close along the rail spur, log stacks, flatcars and the raised log deck.
   The creek down the middle is the open crossing that the loft, the ridge and the camp offices all watch.
   Heights stay small on purpose: ground 0, log deck 1.4, office upstairs 3.2, ridge and loft 3.5. */
/* the ridge and boulder greys: rock (material 9), so they take the rock textures on High */
const F3RK=[[.4,.38,.35],[.33,.32,.3],[.27,.26,.25]];for(const c of F3RK)MATMAP.set(c,9);
function genForest3(){MAP=58;seed=9032;PS=9032;MAT=0;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,56,40),{X,Z,S,V,ST,SL,ROOM,RAIL,glow}=K,W=112;
  const[RK,RK2,RK3]=F3RK,GR=FC.grass,GR2=FC.grass2,PL=FC.plank,PL2=FC.plank2,TB=FC.cabin,TR=FC.trunk,MT=FC.metal;
  /* mirror helpers: everything in the west half is drawn again on the east side */
  const mx=x=>W-x,md=d=>d==='e'?'w':d==='w'?'e':d;
  const S2=(x0,z0,x1,z1,y0,y1,c,ct)=>{S(x0,z0,x1,z1,y0,y1,c,ct);S(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const V2=(x0,z0,x1,z1,y0,y1,c,ct)=>{V(x0,z0,x1,z1,y0,y1,c,ct);V(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const ST2=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>{ST(x0,z0,x1,z1,y0,y1,dir,c,ct);ST(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,ct)};
  const F2=(x0,z0,x1,z1,y,c)=>{flat(a,X(x0),Z(z0),X(x1),Z(z1),y,c);flat(a,X(mx(x1)),Z(z0),X(mx(x0)),Z(z1),y,c)};
  /* a natural slope: small invisible steps (0.2 m) for collision, one smooth sloped face on top */
  const RAMP=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{const n=Math.max(2,Math.round((y1-y0)/.2)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,dd=L/n;
    for(let k=0;k<n;k++){let sx0=x0,sx1=x1,sz0=z0,sz1=z1;if(dir==='e'){sx0=x0+dd*k;sx1=sx0+dd}else if(dir==='w'){sx1=x1-dd*k;sx0=sx1-dd}else if(dir==='s'){sz0=z0+dd*k;sz1=sz0+dd}else{sz1=z1-dd*k;sz0=sz1-dd}
      COLL.push({x0:X(sx0),x1:X(sx1),y0:y0,y1:y0+rise*(k+1),z0:Z(sz0),z1:Z(sz1),stair:along?3:2})}
    const lo=y0+rise*.5,hi=y1+.02,h=(px,pz)=>{const t=dir==='e'?(px-x0)/(x1-x0):dir==='w'?(x1-px)/(x1-x0):dir==='s'?(pz-z0)/(z1-z0):(z1-pz)/(z1-z0);return lo+(hi-lo)*t};
    const P=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];prismFaces(a,P.map(([px,pz])=>[X(px),y0-.02,Z(pz)]),P.map(([px,pz])=>[X(px),Math.max(y0+.01,h(px,pz)),Z(pz)]),[side||RK2,side||RK2,side||RK2,side||RK2],c||GR2)};
  const RAMP2=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{RAMP(x0,z0,x1,z1,y0,y1,dir,c,side);RAMP(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,side)};
  /* a pyramid of logs lying along x (rows high), with one solid core so it reads and plays as one piece of cover */
  const logPile=(x,z,L,rows,y,ry)=>{y=y||0;ry=ry==null?Math.PI/2:ry;for(let r=0;r<rows;r++)for(let k=0;k<rows-r;k++){const off=(k-(rows-r-1)/2)*.72;
      const ox=Math.abs(Math.sin(ry))>.5?0:off,oz=Math.abs(Math.sin(ry))>.5?off:0;log(a,X(x)+ox,Z(z)+oz,L,ry,.36,y+r*.62);COLL.pop()}
    /* hitbox per row, so it steps in like the stack does: no invisible corners above the outer logs */
    const along=Math.abs(Math.sin(ry))>.5;for(let r=0;r<rows;r++){const w=(rows-r)*.72,y0=y+r*.62,y1=y+r*.62+.72;COLL.push(along?{x0:X(x-L/2),x1:X(x+L/2),y0,y1,z0:Z(z)-w/2,z1:Z(z)+w/2}:{x0:X(x)-w/2,x1:X(x)+w/2,y0,y1,z0:Z(z-L/2),z1:Z(z+L/2)})}};
  /* a rock outcrop: one collision box, drawn as a cluster of tilted blocks so it reads as stone, not a crate */
  const ROCK=(x0,z0,x1,z1,y0,y1)=>{COLL.push({x0:X(x0),x1:X(x1),y0,y1,z0:Z(z0),z1:Z(z1)});const w=x1-x0,d=z1-z0,h=y1-y0;
    for(let k=0;k<4;k++){const cx=x0+w*PR(.3,.7),cz=z0+d*PR(.3,.7),sx=w*PR(.55,.9),sz=d*PR(.55,.9),sy=h*(k?PR(.5,.85):1),c=[RK,RK2,RK3][k%3];box(a,X(cx),y0-.1,Z(cz),sx,sy+.1,sz,c,k%2?(typeof HQC!=='undefined'?HQC.mossR:FC.moss):c,PR(-.35,.35))}};
  const ROCK2=(x0,z0,x1,z1,y0,y1)=>{ROCK(x0,z0,x1,z1,y0,y1);ROCK(mx(x1),z0,mx(x0),z1,y0,y1)};
  const logPile2=(x,z,L,rows,y,ry)=>{logPile(x,z,L,rows,y,ry);logPile(mx(x),z,L,rows,y,ry)};

  /* ---- ground ---- */
  flat(a,-260,-260,260,260,-.02,FC.moss);flat(a,X(0),Z(0),X(W),Z(80),.005,GR);
  /* ground layers at least 4 mm apart so they never flicker against each other */F2(10,18,44,58,.01,FC.dirt);F2(0,62,54,80,.0145,FC.dirt2);F2(2,16,12,68,.019,FC.dirt2);
  /* rail spur along the log yard */
  for(const z of[69.4,70.6])V(0,z,W,z+.1,0,.14,[.45,.42,.4]);for(let x=.5;x<W;x+=1.1)V(x,68.9,x+.25,71.1,0,.06,TR);
  /* ---- the creek: an open crossing down the middle, from a culvert under the ridge to the south edge ---- */
  flat(a,X(54),Z(15),X(58),Z(80),.02,FC.water);flat(a,X(53.4),Z(15),X(54),Z(80),.024,FC.dirt2);flat(a,X(58),Z(15),X(58.6),Z(80),.024,FC.dirt2);
  V(53.66,14.6,58.34,15.05,0,1.6,[.08,.08,.08]);V(53,14.4,59,15.1,1.6,2.1,RK2);
  for(const[x,z]of[[52.4,21],[52.6,55],[52.4,76]]){boulder(a,X(x),Z(z),1.4);boulder(a,X(mx(x)),Z(z),1.4)}

  /* ======== NORTH LANE: the ridge ======== */
  /* the ridge edge wanders in and out so it reads as a hillside; it is exactly at z 15 where the slope and trestles meet it */
  const EDGE=[[19,24,14.6],[24,30,16.4],[30,36,15],[36,41,13.9],[41,47,16.8],[47,49.5,15],[49.5,53.6,14.2]];
  S(19,-1,93,13.5,0,3.5,RK3,FC.moss);S(53.6,13.5,58.4,15,0,3.5,RK3,FC.moss);
  for(const[x0,x1,ze]of EDGE){S2(x0,13.5,x1,ze,0,3.5,RK3,FC.moss);if(x0===30||x0===47)continue;/* no rocks where the slope and trestle meet the ridge */for(const sg of[0,1]){let x=x0+.2;while(x<x1-.6){const w=Math.min(PR(1.2,2.4),x1-.2-x),d=PR(.2,.7),h=PR(1.2,3.1),c=prnd()<.5?RK2:RK3;
      if(sg)S(mx(x+w),ze,mx(x),ze+d,0,h,c);else S(x,ze,x+w,ze+d,0,h,c);/* solid: you can't walk through the rock face */x+=w+PR(.4,1.4)}}}
  RAMP2(11,0,19,10,0,3.5,'e',FC.moss,RK3);
  /* slope from the ridge down into the mill yard at the 1/3 mark */
  RAMP2(30,15,36,23,0,3.5,'n',FC.moss,RK3);
  /* outcrops break the ridge into short fights; a cairn marks the middle */
  ROCK2(25,3,28.5,8.5,3.5,6);ROCK2(41,9,45,13,3.5,5.6);ROCK(54.5,4.5,57.5,8,3.5,5.2);
  for(const[x0,x1,ze]of[[20,23.5,14.6],[37,40.5,13.9],[50,53,14.2]])ROCK2(x0,ze-.8,x1,ze,3.5,4.4);
  boulder(a,X(35),Z(4),1.3,3.5);boulder(a,X(mx(35)),Z(4),1.3,3.5);logPile2(48,6,5,2,3.5,Math.PI/2);
  /* the north edge: a cliff wall up into the hills */
  let jk=0;for(let x=-4;x<W+4;x+=PR(4,7)){const h=PR(9,16),jj=(jk++%4)*.07;V(x,-4-jj,x+PR(5,8),jj,0,h,prnd()<.5?RK2:RK3,FC.moss)}
  /* timber trestles from the ridge straight into the mill loft */
  for(const x0 of[47,62.5]){S(x0,15,x0+2.5,30,3.2,3.5,PL,PL2);RAIL(x0,15,x0+.15,30,3.5,1,TB);RAIL(x0+2.35,15,x0+2.5,30,3.5,1,TB);
    for(let z=17;z<30;z+=4)for(const x of[x0+.2,x0+2.3])beam(a,[X(x),0,Z(z)],[X(x),3.2,Z(z)],.24,TR);for(let z=17;z<30;z+=4)beam(a,[X(x0+.2),.6,Z(z)],[X(x0+2.3),3,Z(z)],.1,FC.bark)}

  /* ======== MIDDLE LANE: mill yard and the sawmill ======== */
  /* sawmill: ground floor 0, loft over the north half at 3.5, stairs up from each team's side */
  ROOM(44,30,68,48,0,3.5,[['w',34,3,0,2.7],['e',34,3,0,2.7],['n',56,3,0,2.7],['s',46.5,3,0,2.7],['s',56,4,0,2.8],['s',65.5,3,0,2.7]],TB,.3);
  ROOM(44,30,68,48,3.5,6.5,[['w',34,7,4.5,1.8],['w',43,3,4.4,1.3],['e',34,7,4.5,1.8],['e',43,3,4.4,1.3],['n',48.25,2.5,3.5,2.6],['n',56,5,4.5,1.8],['n',63.75,2.5,3.5,2.6],['s',50,3,4.4,1.2],['s',62,3,4.4,1.2]],TB,.3);
  SL(44,30,68,38,3.5,[],PL,PL2);
  ST(44.3,38,48,45,0,3.5,'n',PL2,PL);ST(64,38,67.7,45,0,3.5,'n',PL2,PL);/* stairs run right to the wall: no 0.7 m slot beside them */
  RAIL(48,38,64,38.25,3.5,1,TB);RAIL(44.3,38,45,38.25,3.5,1,TB);RAIL(67,38,67.7,38.25,3.5,1,TB);
  gable(a,X(56),6.5,Z(39),25,19,3,FC.roofR,0);S(44,30,68,48,6.5,6.62,PL2,PL);for(let x=47;x<67;x+=4)beam(a,[X(x),6.5,Z(30.3)],[X(x),6.5,Z(47.7)],.18,TR);
  /* mill floor: over the creek at the south end, cut round the open channel in the north half */flat(a,X(44.3),Z(30.3),X(67.7),Z(38.3),.03,PL2);flat(a,X(44.3),Z(38.3),X(54),Z(47.7),.03,PL2);flat(a,X(58),Z(38.3),X(67.7),Z(47.7),.03,PL2);flat(a,X(54),Z(38.3),X(58),Z(47.7),.025,FC.water);for(let z=38.6;z<47.6;z+=.9)V(53.8,z,58.2,z+.5,.03,.08,PL);
  /* the saw line across the middle of the hall, and crates for cover */
  S(50,41,62,42.2,0,1,MT,[.45,.47,.5]);ncyl(a,[X(56),1.4,Z(40.9)],[X(56),1.4,Z(42.3)],1,1,[.72,.72,.74],16);COLL.push({x0:X(55),x1:X(57),y0:1,y1:2.4,z0:Z(40.9),z1:Z(42.3)});log(a,X(56),Z(41.6),9,Math.PI/2,.38,1);COLL.pop();
  S2(46.5,32,48.3,33.8,0,1.2,FC.plank,PL2);S2(50,45,51.6,46.6,0,1.1,FC.plank,PL2);S(53,32,59,33.4,3.5,4.5,PL2,PL);
  /* water wheel on the creek, north wall */
  /* the wheel turns (drawn each frame, see drawSpinners): hub and axle, spokes, two rims and the paddles; its hitbox stays the whole drum */
  {const wm=[],N=14,R=2.3,HW=.8;ncyl(wm,[-HW-.3,0,0],[HW+.3,0,0],.3,.3,MT,8);for(const sx of[-HW+.08,HW-.08]){for(let k=0;k<N;k++){const t0=k/N*6.2832,t1=(k+1)/N*6.2832;beam(wm,[sx,Math.cos(t0)*R,Math.sin(t0)*R],[sx,Math.cos(t1)*R,Math.sin(t1)*R],.09,TR)}
      for(let k=0;k<6;k++){const t=k/6*6.2832+(sx>0?.26:0);beam(wm,[sx,0,0],[sx,Math.cos(t)*(R-.1),Math.sin(t)*(R-.1)],.07,TR)}}
    for(let k=0;k<N;k++){const t=(k+.5)/N*6.2832,c=Math.cos(t),s2=Math.sin(t);/* paddle: a board between the rims, along the radius, both faces */
      const A=[-HW+.1,c*(R+.05),s2*(R+.05)],B=[HW-.1,c*(R+.05),s2*(R+.05)],C2=[HW-.1,c*(R-.65),s2*(R-.65)],D2=[-HW+.1,c*(R-.65),s2*(R-.65)],n1=[0,-s2,c],n2=[0,s2,-c];
      const vm0=VM;VM=6;tri(wm,A,B,C2,n1,TR);tri(wm,A,C2,D2,n1,TR);tri(wm,A,C2,B,n2,TR);tri(wm,A,D2,C2,n2,TR);VM=vm0}
    SPINNERS.push({m:mkVBO(wm),x:X(52),y:2.4,z:Z(27.6),w:-.55,ax:1})}
  COLL.push({x0:X(51.1),x1:X(52.9),y0:.1,y1:4.7,z0:Z(25.3),z1:Z(29.9)});
  V(52.9,27,54.3,28.2,3.9,4.3,PL2);V(52.9,27,54.3,28.2,4.3,4.5,FC.water);/* flume from the creek */
  /* west camp office (mirrored east): upstairs looks across the yard at the mill and down the log yard */
  for(const sgn of[0,1]){const xs=v=>sgn?mx(v):v,xx=(p,q)=>sgn?[mx(q),mx(p)]:[p,q];const[ox0,ox1]=xx(20,30),de=sgn?'w':'e',dw=sgn?'e':'w';
    ROOM(ox0,44,ox1,54,0,3.2,[[de,47,3,0,2.5],[dw,47.5,3,0,2.5],['s',xs(27.5),3,0,2.5]],TB,.3);
    ROOM(ox0,44,ox1,54,3.2,6,[[de,49,5,4,1.3],[dw,49,2,4.2,1.1],['s',xs(25),4,4,1.3],['n',xs(28.5),2.4,3.2,2.4]],TB,.3);
    const[hx0,hx1]=xx(22,27);SL(ox0,44,ox1,54,3.2,[[hx0,48.4,hx1,52]],PL,PL2);ST(hx0,49,hx1,51.4,0,3.2,de,PL2,PL);
    const[px0,px1]=xx(20.5,26.5),[lx0,lx1]=xx(26.5,30);ST(px0,41.4,px1,43.7,0,3.2,de,PL2,PL);S(lx0,41.4,lx1,44,2.9,3.2,PL,PL2);RAIL(Math.min(px0,lx0),41.2,Math.max(px1,lx1),41.4,3.2,1,TB);
    gable(a,X(xs(25)),6,Z(49),11,11,2.4,FC.roofR,Math.PI/2);S(ox0,44,ox1,54,6,6.12,PL2,PL);/* ceiling: the roof is solid to bullets and grenades */const[tx0,tx1]=xx(28,29.7);S(tx0,52,tx1,53.7,0,1,PL,PL2);
    for(const z of[42.5])beam(a,[X(xs(23.5)),0,Z(z)],[X(xs(23.5)),1.6,Z(z)],.2,TR)}
  /* mill yard cover: log stacks, a log truck, stumps */
  logPile2(36,27,6,3);logPile2(38,53,5,3);
  for(const sgn of[0,1]){const x=sgn?mx(33):33;placeL(a,propL(L=>{box(L,0,.5,0,2.4,.4,8,[.2,.2,.2]);box(L,0,.9,-2.6,2.4,1.8,2.2,[.6,.16,.1]);box(L,0,1.8,-2.6,2.2,.8,2,[.26,.33,.4]);box(L,0,.9,1.1,2.4,.2,5.4,[.3,.3,.3]);
    for(const s2 of[-1,1])for(const zz of[-2.6,0,2.4])ncyl(L,[s2*1.25,.45,zz],[s2*1.05,.45,zz],.45,.45,[.1,.1,.1],10);for(let k=0;k<3;k++)ncyl(L,[-.7+k*.7,1.45,-1.5],[-.7+k*.7,1.45,3.8],.34,.34,TR,8)}),X(x),0,Z(38),sgn?Math.PI:0);
    COLL.push({x0:X(x)-1.25,x1:X(x)+1.25,y0:0,y1:2.2,z0:Z(38)-4,z1:Z(38)+4})}
  /* spawn shields: a tool shed at each spawn stops the mill seeing straight into it */
  S2(9,36,14,45,0,3,TB,PL2);for(const x of[11.5,mx(11.5)])gable(a,X(x),3,Z(40.5),6,10,1.4,FC.rust,0);

  /* ======== between middle and south: a broken line of log stacks with three gaps each side ======== */
  logPile2(7,59.5,7,3);logPile2(26,59.5,8,3);logPile2(45.5,59.5,6,3);

  /* ======== SOUTH LANE: the log yard ======== */
  /* flatcars on the spur carry logs: waist-high deck, logs up to head height */
  for(const sgn of[0,1]){const x0=sgn?mx(37):27,x1=sgn?mx(27):37;S(x0,68.6,x1,71.4,0,1.1,MT,[.42,.36,.3]);
    for(const xw of[x0+1.5,x1-1.5])for(const z of[68.7,71.3])ncyl(a,[X(xw),.4,Z(z)],[X(xw),.4,Z(z)+(z<70?-.15:.15)],.4,.4,[.12,.12,.12],10);
    logPile((x0+x1)/2,70,8,3,1.1)}
  logPile2(14,66,6,3);logPile2(20,76,5,2);logPile2(40,64.5,5,2);logPile2(44,76.5,6,3);
  /* the log deck over the creek: low high ground in the middle of the south lane */
  S(49,63,63,69,0,1.4,PL,PL2);ST2(46,63.6,49,68.4,0,1.4,'e',PL2,PL);logPile(53,64.6,3,2,1.4,0);logPile(59,67.4,3,2,1.4,0);
  for(const x of[49.4,62.6])for(const z of[63.4,68.6])beam(a,[X(x),1.4,Z(z)],[X(x),6.4,Z(z)],.24,TR);beam(a,[X(49.4),6.4,Z(66)],[X(62.6),6.4,Z(66)],.3,TR);
  beam(a,[X(56),6.4,Z(66)],[X(56),3.2,Z(66)],.05,[.2,.2,.2]);box(a,X(56),2.6,Z(66),.8,.6,.8,MT);
  /* south edge: dense forest */
  for(let x=0;x<=W;x+=PR(2.4,3.6))pine(a,X(x),Z(PR(81,84)),PR(9,14),0);

  /* ---- dressing: trees placed on purpose (spawn edges, behind cover, the ridge back line), never in a lane ---- */
  const treeAt=[[3,14],[8,12],[4,72],[9,76],[15,78],[3,78],[22,20],[40,20],[16,56],[33,57],[50,57],[24,63],[12,73],[30,79],[48,79],
    [22,2],[31,2.5],[39,1.5],[52,2],[45,4]];
  for(const[x,z]of treeAt)for(const xx of[x,mx(x)]){const y=floorAt(X(xx),Z(z),.4,6);if(!blockedAt(X(xx),Z(z),.5,y+.1,y+2))pine(a,X(xx),Z(z),y>2?PR(6,8):PR(9,13),y,null,3.4)}
  for(const[x,z]of treeAt)for(const xx of[x,mx(x)])for(let k=0;k<2;k++){const fx=xx+PR(-1.6,1.6),fz=z+PR(-1.6,1.6),y=floorAt(X(fx),Z(fz),.3,6);if(!blockedAt(X(fx),Z(fz),.5,y+.05,y+2))placeL(a,propL(L=>fern(L,0,0)),X(fx),y,Z(fz),0)}
  for(let k=0;k<380;k++){const t=PR(0,6.28),r=PR(64,110),x=Math.cos(t)*r,z=Math.sin(t)*r*.8;if(Math.abs(z)<42&&Math.abs(x)<58)continue;pine(a,x,z,PR(9,15),0);COLL.pop()}
  for(let k=0;k<20;k++){const t=k/20*6.28,r=PR(150,200);ncyl(a,[Math.cos(t)*r,0,Math.sin(t)*r],[Math.cos(t)*r,PR(24,46),Math.sin(t)*r],PR(40,70),PR(4,10),prnd()<.5?[.26,.36,.24]:[.3,.4,.28],9)}
  for(const[x,z]of[[47,36],[65,36],[25,46],[87,46]])glow(x,3,z,.4,[2.3,1.9,1.3]);
  /* the valley walls: rock along the west, east and south edges so the map edge is something you can see */
  for(const[x0,x1]of[[-1.4,0],[W,W+1.4]])for(let z=0;z<80;){const L=PR(2.5,5);V(x0,z,x1,Math.min(80,z+L),0,PR(2.6,4.4),prnd()<.5?RK2:RK3,FC.moss);z+=L}
  for(let x=-1.4,jb=0;x<W+1.4;){const L=PR(2.5,5);V(x,80-(jb++%4)*.07,Math.min(W+1.4,x+L),81.4,0,PR(2.6,4.4),prnd()<.5?RK2:RK3,FC.moss);x+=L}
  for(let z=2;z<80;z+=PR(2.5,4))for(const x of[PR(-4,-2),PR(W+2,W+4)]){pine(a,X(x),Z(z),PR(9,14),0);COLL.pop()}
  /* invisible map edge */
  for(const[x0,z0,x1,z1]of[[-2,-2,0,82],[W,-2,W+2,82],[-2,-2,W+2,0],[-2,80,W+2,82]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});

  /* ======== polish: detail that doesn't change how it plays (nothing here blocks or covers at body height) ======== */
  {const SL2=(pts,w,y,c)=>{for(const mir of[0,1])for(let i=0;i<pts.length-1;i++){const[p0,q0]=pts[i],[p1,q1]=pts[i+1],f=v=>mir?mx(v):v;strip(a,X(f(p0)),Z(q0),X(f(p1)),Z(q1),w,y,c)}};
    /* worn paths: spawn to the mill doors, the ridge trail, out to the log yard */
    SL2([[6,42],[16,46],[28,40],[38,35],[44,34]],2.2,.013,FC.dirt);SL2([[8,52],[18,58],[22,64],[34,66],[46,66]],2,.019,FC.dirt2);
    SL2([[20,6],[30,11],[40,6],[50,10],[56,11]],1.6,3.513,[.4,.36,.26]);SL2([[33,23],[36,30],[42,34]],1.8,.019,FC.dirt2);
    for(const z of[64.8,66.4,75.2,76.8])flat(a,X(0),Z(z),X(W),Z(z+.5),.014,[.3,.24,.17]);/* skidder tyre ruts */
    /* creek: ripples and stepping stones */
    for(let z=16;z<80;z+=PR(1.2,2.4))if(z<29.5||z>48.5&&(z<62.5||z>69.5))flat(a,X(54.3),Z(z),X(57.7),Z(z+.08),.025,FC.water2);
    for(const z of[22,26,52,57,74,77])for(const x of[54.8,56.1,57.3])box(a,X(x),0,Z(z+PR(-.3,.3)),.55,.09,.5,RK2,RK,PR(0,3));
    /* low clutter: pebbles, fallen branches, wood chips, sawdust */
    for(let k=0;k<160;k++){const x=PR(1,111),z=PR(1,80),y=floorAt(X(x),Z(z),.2,6);if(blockedAt(X(x),Z(z),.25,y+.05,y+1.5))continue;if(!(y<.05||Math.abs(y-3.5)<.05))continue;/* only on the ground or the ridge top */
      if(prnd()<.6)box(a,X(x),y,Z(z),PR(.12,.3),PR(.05,.14),PR(.12,.3),prnd()<.5?RK2:RK,null,PR(0,3));else{const t=PR(0,3.1),L=PR(1,2.2);beam(a,[X(x),y+.06,Z(z)],[X(x)+Math.sin(t)*L,y+.06,Z(z)+Math.cos(t)*L],.05,FC.bark)}}
    for(const[x,z,r]of[[50,43,1.6],[62,43,1.6],[56,46.5,1.2],[40,64,1.4],[72,64,1.4],[30,78,1.2],[82,78,1.2]])ncyl(a,[X(x),0,Z(z)],[X(x),.08,Z(z)],r,r*.7,[.62,.5,.34],10);
    /* mill: cross-bracing, window frames, hanging work lamps, chain hoist, sign */
    for(const[x0,x1]of[[44.2,52],[60,67.8]])for(const z of[29.85,48.15]){beam(a,[X(x0),.3,Z(z)],[X(x1),3.2,Z(z)],.07,FC.bark);beam(a,[X(x0),3.2,Z(z)],[X(x1),.3,Z(z)],.07,FC.bark)}
    for(const x of[43.85,68.15]){V(x-.06,30.4,x+.06,37.6,4.4,4.55,FC.bark);V(x-.06,30.4,x+.06,37.6,6.25,6.4,FC.bark);for(const z of[30.4,37.5])V(x-.06,z,x+.06,z+.12,4.4,6.4,FC.bark)}
    for(const[x,z]of[[48,42],[56,44.5],[64,42],[52,34],[60,34]]){const lo=z<38?.4:2.6;beam(a,[X(x),6.4,Z(z)],[X(x),6.4-lo,Z(z)],.02,[.15,.15,.15]);box(a,X(x),6.1-lo,Z(z),.42,.3,.42,[.2,.2,.18]);glow(x,6.05-lo,z,.32,[2.6,2.1,1.3])}
    beam(a,[X(56),6.4,Z(41.6)],[X(56),2.6,Z(41.6)],.04,[.25,.25,.27]);box(a,X(56),2.3,Z(41.6),.35,.35,.25,[.55,.42,.12]);
    box(a,X(56),5.3,Z(29.7),6,1,.12,[.5,.36,.2]);for(let k=0;k<7;k++)box(a,X(53.6+k*.8),5.55,Z(29.62),.5,.5,.04,[.9,.86,.75]);
    /* camp offices: stove pipes with a wisp of smoke, porch lamps, firewood against the wall, a sign */
    for(const sgn of[0,1]){const xs=v=>sgn?mx(v):v;ncyl(a,[X(xs(27.5)),6,Z(51)],[X(xs(27.5)),8.2,Z(51)],.14,.14,[.2,.2,.21],8);SMOKE.push({x:X(xs(27.5)),y:8.3,z:Z(51),h:4,s:1,n:5,r:.12});
      box(a,X(xs(28.6)),2.6,Z(41.6),.25,.3,.25,[.2,.2,.18]);glow(xs(28.6),2.5,41.6,.3,[2.6,2.1,1.3]);
      for(let r=0;r<3;r++)for(let k=0;k<4-r;k++){log(a,X(xs(20.6+k*.42+r*.21)),Z(55.1),1.2,0,.18,r*.32);COLL.pop()}
      box(a,X(xs(25)),3,Z(43.7),3.4,.7,.1,[.55,.4,.22]);for(let k=0;k<5;k++)box(a,X(xs(23.7+k*.65)),3.2,Z(43.64),.4,.36,.03,[.9,.85,.72])}
    /* flatcar stakes and chains, a loader's tyre marks round the log deck */
    for(const sgn of[0,1])for(let k=0;k<5;k++){const x=(sgn?mx(37):27)+1+k*2;for(const z of[68.7,71.3])beam(a,[X(x),1.1,Z(z)],[X(x),2.9,Z(z)],.07,[.3,.28,.25])}
    /* ridge: scattered stones and wildflowers along the back line */
    for(let k=0;k<50;k++){const x=PR(20,92),z=PR(.5,6);if(blockedAt(X(x),Z(z),.3,3.55,5))continue;box(a,X(x),3.5,Z(z),PR(.06,.12),PR(.1,.3),PR(.06,.12),[[.85,.75,.3],[.7,.45,.7],[.9,.9,.85]][k%3])}
    /* lamp posts along the paths */
    for(const[x,z]of[[18,34],[40,57],[30,63],[16,58]])for(const xx of[x,mx(x)]){beam(a,[X(xx),0,Z(z)],[X(xx),3.6,Z(z)],.09,FC.bark);beam(a,[X(xx),3.6,Z(z)],[X(xx)+.5,3.6,Z(z)],.05,FC.bark);box(a,X(xx)+.5,3.1,Z(z),.3,.42,.3,[.18,.18,.17]);glow(xx+.5,3.2,z,.38,[2.6,2.0,1.2])}
    /* distant ridgelines behind the tree wall */
    for(let k=0;k<14;k++){const t=-Math.PI+k/13*Math.PI,r=PR(120,150);ncyl(a,[Math.cos(t)*r*1.2,0,Math.sin(t)*r*.7-60],[Math.cos(t)*r*1.2,PR(28,52),Math.sin(t)*r*.7-60],PR(36,55),PR(3,8),[.3,.38,.34],8)}}

  /* ---- objectives (attackers come from the west) and spawns ---- */
  const sites=[{n:'A',x:X(88),z:Z(28),y:0,r:3.6},{n:'B',x:X(82),z:Z(76),y:0,r:3.6}];bombSites(a,sites);
  const sp=[[4,22],[4,30],[4,38],[4,46],[4,54],[4,62],[8,26],[8,50],[8,58],[16,20],[16,64],[7,66]];
  protoSpawns(K,[...sp,...sp.map(([x,z])=>[mx(x),z]),[56,52],[40,46],[72,46],[30,66],[82,66],[56,10,4],[30,8,4],[82,8,4],[56,76],[22,32],[90,32]]);
  ROAMS=[[34,12,10,3,3.5,14],[78,12,10,3,3.5,14],[56,11,6,4,3.5,10],[56,34,20,5,3.5,16],[25,47,6,3,3.2,12],[87,47,6,3,3.2,12],[56,66,10,4,1.4,8]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAT=0;buildHills([{n:'SAWMILL',x:X(56),z:Z(44),w:18,d:6,y:0},{n:'THE RIDGE',x:X(56),z:Z(10),w:14,d:8,y:3.5},{n:'LOG DECK',x:X(56),z:Z(66),w:12,d:5,y:1.4},{n:'WEST OFFICE',x:X(25),z:Z(49),w:9,d:9,y:0},{n:'EAST OFFICE',x:X(87),z:Z(49),w:9,d:9,y:0}]);
  if(typeof hqDress==='function')hqDress(a,g);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.forest_old=PROTO_MAPS.forest;PROTO_MAPS.forest=genForest3;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.forest_old){ENVS.forest_old=ENVS.forest;/* clear mountain morning: blue sky, cool haze in the distance, warm sun */
  ENVS.forest={sky:[.56,.7,.88],zen:[.26,.46,.8],fog:[.66,.74,.8],sun:[1.4,1.24,1.0],amb:[.44,.5,.58],fd:.0026,halo:[1,.92,.76],cloud:1,bloom:.15,bounce:.45,shaft:.6}}}}
