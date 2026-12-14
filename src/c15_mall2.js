/* ================= DEAD MALL v2: an abandoned shopping mall built around three lanes =================
   Plan 112 x 80 m with (0,0) at the north-west corner; world = plan - (56,40). Mirrored left/right about x = 56
   like Forest, so both teams get the same routes.
     north lane  = PARKING LOT: outdoor, mid to long range, rows of dead cars, a burnt-out bus, a planter island.
     middle lane = THE CONCOURSE: inside the mall. Shop fronts on both sides, balconies at 4.5 m above them,
                   escalators up to the north balcony, stairs up to the south one, a skybridge over the dead fountain
                   and the food court in the middle.
     south lane  = LOADING DOCK: outdoor, close range, a raised dock along the back wall, trailers, dumpsters, pallets.
   Lanes connect through the open shops (front onto the concourse, back door out to the lot or the dock) and the
   two centre halls. Closed shops are shuttered solid, so there are no empty rooms: every room you can enter has
   two ways through it and stock in it. Heights: ground 0, dock 1.2, balconies 4.5, roof 9 (broken open over the
   fountain and in two places where it has caved in). */
/* surfaces: every colour gets the finish it would really have (unmapped colours fall back to concrete panels) */
const M2={FL:[.7,.67,.62],FL2:[.6,.57,.53],DIRT:[.42,.4,.36],SHUT:[.5,.51,.53],SHUT2:[.42,.43,.45],GRAF:[[.6,.24,.44],[.24,.5,.6],[.72,.6,.24],[.3,.55,.3]],
  out:[.27,.27,.28],dock:[.33,.33,.34],brk:[.5,.36,.29],clad:[.62,.61,.56],rend:[.68,.64,.57],col:[.64,.62,.58],
  /* closed shop fronts: faded render, brick, timber panelling, tiles, painted render, bare concrete */
  fac:[[.62,.55,.46],[.5,.35,.28],[.44,.34,.25],[.5,.56,.57],[.6,.48,.45],[.55,.54,.51]],facM:[10,1,6,2,10,2]};
(function(){const C=MC;for(const[c,m]of[[C.asph,3],[M2.out,3],[C.wall,10],[C.rack,5],[C.dark,5],[C.seat,0],[C.car1,7],[C.car2,7],[C.car3,7],[M2.SHUT,17],[M2.SHUT2,17],[M2.DIRT,4],
    [M2.brk,1],[M2.clad,16],[M2.rend,10],[M2.col,10],[C.shopA,7],[C.shopB,7],[C.shopC,7],[C.shopD,7],[C.shopE,7]])MATMAP.set(c,m);for(const g of M2.GRAF)MATMAP.set(g,0);M2.fac.forEach((c,i)=>MATMAP.set(c,M2.facM[i]))})();
function genMall2(){MAP=58;seed=5151;PS=5151;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,56,40),{X,Z,S,V,ST,SL,RAIL,glow}=K,W=112,B=4.5,RF=9;
  const mx=x=>W-x,md=d=>d==='e'?'w':d==='w'?'e':d;
  const S2=(x0,z0,x1,z1,y0,y1,c,ct)=>{S(x0,z0,x1,z1,y0,y1,c,ct);S(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const V2=(x0,z0,x1,z1,y0,y1,c,ct)=>{V(x0,z0,x1,z1,y0,y1,c,ct);V(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const ST2=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>{ST(x0,z0,x1,z1,y0,y1,dir,c,ct);ST(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,ct)};
  const RAIL2=(x0,z0,x1,z1,y,h,c)=>{RAIL(x0,z0,x1,z1,y,h,c);RAIL(mx(x1),z0,mx(x0),z1,y,h,c)};
  const F2=(x0,z0,x1,z1,y,c)=>{flat(a,X(x0),Z(z0),X(x1),Z(z1),y,c);flat(a,X(mx(x1)),Z(z0),X(mx(x0)),Z(z1),y,c)};
  const both=f=>{f(x=>x,false);f(mx,true)};/* f(xm, mirrored): run a builder for each half */
  const C=MC,{FL,FL2,DIRT,SHUT,SHUT2,GRAF}=M2;let fi=0;

  /* ---- ground ---- */
  flat(a,-260,-260,260,260,-.02,M2.out);flat(a,X(0),Z(0),X(W),Z(18),.005,C.asph);flat(a,X(0),Z(62),X(W),Z(80),.005,M2.dock);
  flat(a,X(0),Z(18),X(W),Z(62),.006,FL);for(let x=10;x<102;x+=4)flat(a,X(x),Z(18),X(x+.06),Z(62),.01,FL2);for(let z=18;z<62;z+=4)flat(a,X(10),Z(z),X(102),Z(z+.06),.01,FL2);
  for(let k=0;k<26;k++){const x=PR(12,100),z=PR(28,52);flat(a,X(x),Z(z),X(x+PR(1,3)),Z(z+PR(1,3)),.012,DIRT)}/* grime and water stains */
  for(let x=3;x<W;x+=3)flat(a,X(x),Z(3),X(x+.1),Z(7),.01,[.8,.8,.75]);for(let x=3;x<W;x+=3)flat(a,X(x),Z(11),X(x+.1),Z(15),.01,[.8,.8,.75]);

  /* ======== the mall shell ======== */
  /* north facade (z 18): shop doors out to the lot and the wide centre entrance */
  const wallX=(z0,z1,x0,x1,y0,y1,gaps,c)=>{let x=x0;for(const[g0,g1]of[...gaps].sort((p,q)=>p[0]-q[0])){if(g0>x)S(x,z0,g0,z1,y0,y1,c);x=Math.max(x,g1)}if(x<x1)S(x,z0,x1,z1,y0,y1,c)};
  const NG=[[22,26],[38,42],[52,60]],SG=[[16,20],[36,40],[52,60]],mg=G=>[...G,...G.filter(([p,q])=>q<=52).map(([p,q])=>[mx(q),mx(p)])];
  wallX(18,18.3,10,102,0,4.2,mg(NG),M2.brk);S(10,18,102,18.3,4.2,RF,M2.clad);
  wallX(61.7,62,10,102,0,4.2,mg(SG),M2.brk);S(10,61.7,102,62,4.2,RF,M2.clad);
  /* end walls: open below 5 m between z 30 and 50 into the entrance halls */
  for(const[x0,x1]of[[10,10.3],[101.7,102]]){S(x0,18.3,x1,30,0,RF,C.wall2);S(x0,50,x1,61.7,0,RF,C.wall2);S(x0,30,x1,50,5,RF,C.wall2)}
  /* roof, broken open over the fountain and caved in over each half */
  SL(10,18,102,62,RF+.3,[[38,31,74,49],[21,35,27,43],[85,35,91,43]],C.trim,C.trim);
  for(let x=40;x<=72;x+=4)V(x-.1,31,x+.1,49,RF,RF+.3,C.trim);for(const z of[31,49])V(38,z-.15,74,z+.15,RF,RF+.4,C.trim);
  /* caved-in roof: slabs on the floor under the holes */
  both((m,f)=>{const a0=m(21.5),a1=m(26.5);rotSolid(a,X((a0+a1)/2),0,Z(38.5),4.6,.35,3.2,C.conc2,C.conc,f?-.3:.3);rotSolid(a,X((a0+a1)/2+(f?-.8:.8)),.35,Z(40.5),3,.3,2.4,C.conc,C.conc2,f?.5:-.5)});

  /* ======== MIDDLE LANE: the concourse ======== */
  /* shop rows: closed shops are shuttered solid blocks, open shops go right through */
  const NCL=[[10.3,20],[28,36],[44,52]],SCL=[[10.3,14],[22,34],[42,52]];
  const shutter=(x0,x1,z,f)=>{V(x0+.15,z-.04,x1-.15,z+.04,0,4,SHUT);for(let y=.3;y<4;y+=.32)V(x0+.15,z-.07,x1-.15,z+.07,y,y+.05,SHUT2);
    const gc=GRAF[Math.floor(PR(0,4))];V(x0+PR(.6,2),z-.09,x0+PR(3.4,5.5),z+.09,PR(.4,.9),PR(1.4,2.2),gc);V(x0+.3,z-.06,x1-.3,z+.06,4,4.2,C.trim)};
  for(const[x0,x1]of NCL){S2(x0,18.3,x1,25.8,0,4.2,M2.fac[fi++%6],C.trim);both(m=>{const p=m(x0),q=m(x1);shutter(Math.min(p,q),Math.max(p,q),25.9)})}
  for(const[x0,x1]of SCL){S2(x0,54.2,x1,61.7,0,4.2,M2.fac[fi++%6],C.trim);both(m=>{const p=m(x0),q=m(x1);shutter(Math.min(p,q),Math.max(p,q),54.1)})}
  /* open shops: a ceiling, a sign over the front, and stock you can fight around */
  const OPN=[[20,28,18.3,26,'n'],[36,44,18.3,26,'n'],[14,22,54,61.7,'s'],[34,42,54,61.7,'s']];
  for(const[x0,x1,z0,z1]of OPN)S2(x0,z0,x1,z1,4.2,4.5,C.trim,C.trim);
  const signs=[C.shopA,C.shopB,C.shopC,C.shopD,C.shopE];let si=0;
  for(const[x0,x1,z0,z1,side]of OPN){const z=side==='n'?26:54,c=signs[si++%5];V2(x0+.6,z-.1,x1-.6,z+.1,3.5,4.15,c);
    for(let x=x0+.5;x<x1-.5;x+=.9)V2(x,z-.12,x+.5,z+.12,3.6,4.05,[.12,.12,.12])}/* dead letters */
  /* shop 1 (north, x 20-28): clothing: racks and a counter */
  both((m,f)=>{const R0=(x,z,ry)=>{rotSolid(a,X(m(x)),0,Z(z),2.6,1.5,.5,C.rack,C.rack,ry);for(let k=0;k<5;k++)box(a,X(m(x))+(Math.cos(ry)*(k-2)*.5),.5,Z(z)-(Math.sin(ry)*(k-2)*.5),.45,.95,.08,signs[k%5].map(v=>v*.8),null,ry)};
    R0(21.1,22.4,Math.PI/2);R0(26.9,22.4,Math.PI/2);S(Math.min(m(20.4),m(21.9)),18.6,Math.max(m(20.4),m(21.9)),19.8,0,1.1,C.trim,C.wall);
    for(const[x,z]of[[27.2,19.4],[20.9,25.1]]){ncyl(a,[X(m(x)),0,Z(z)],[X(m(x)),1.75,Z(z)],.22,.18,[.85,.82,.78],8);COLL.push({x0:X(m(x))-.22,x1:X(m(x))+.22,y0:0,y1:1.75,z0:Z(z)-.22,z1:Z(z)+.22})}});
  /* shop 2 (north, x 36-44): electronics: wall shelving and a display island */
  both(m=>{const S1=(x0,z0,x1,z1,y0,y1,c)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c);
    S1(36.1,18.6,36.8,25.4,0,2.2,C.rack);S1(43.2,18.6,43.9,25.4,0,2.2,C.rack);S1(38.6,21,41.4,23.4,0,1,C.trim);
    for(let k=0;k<4;k++){V(Math.min(m(36.2),m(36.75)),19+k*1.5,Math.max(m(36.2),m(36.75)),19.9+k*1.5,1.2,1.8,[.1,.11,.13])}});
  /* shop 3 (south, x 14-22): sports: two shelf rows */
  both(m=>{const S1=(x0,z0,x1,z1,y0,y1,c)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c);
    S1(16.6,56.6,17.2,59.6,0,1.7,C.rack);S1(19.4,56.6,20,59.6,0,1.7,C.rack);for(const x of[16.9,19.7])for(let k=0;k<4;k++)V(Math.min(m(x-.4),m(x+.4)),56.8+k*.7,Math.max(m(x-.4),m(x+.4)),57.3+k*.7,1.7,1.95,signs[k%5])});
  /* shop 4 (south, x 34-42): pharmacy: counter and shelf rows */
  both(m=>{const S1=(x0,z0,x1,z1,y0,y1,c)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c);
    S1(34.3,56,35.6,59.5,0,1.1,C.trim);S1(40.4,56,41.6,60,0,1.8,C.rack);for(const[x,z,h]of[[40.9,60.6,.6],[34.9,60.6,1.2]])S1(x-.45,z-.45,x+.45,z+.45,0,h,[.5,.4,.25],[.55,.45,.3])});
  /* balconies above the shop fronts, with columns under their edge */
  S(10.3,26,101.7,30,B-.3,B,C.floor,C.tile);S(10.3,50,101.7,54,B-.3,B,C.floor,C.tile);
  S(10.3,25.8,101.7,26,B,RF,M2.rend);S(10.3,54,101.7,54.2,B,RF,M2.rend);
  for(let x=12;x<101;x+=PR(5,8)){const c=signs[Math.floor(PR(0,5))];for(const z of[25.75,54.25])V(x,z-.05,x+PR(2.5,4),z+.05,B+1.2,B+1.9,c.map(v=>v*.7))}
  for(const x of[16,24,34,42,50]){S2(x-.3,29.3,x+.3,29.9,0,B-.3,M2.col);S2(x-.3,50.1,x+.3,50.7,0,B-.3,M2.col)}
  /* rails, with gaps where the escalators, stairs and skybridge meet the balconies */
  RAIL2(10.3,29.8,28,30,B,1,C.trim);RAIL2(32,29.8,53,30,B,1,C.trim);RAIL2(10.3,50,44,50.2,B,1,C.trim);RAIL2(48,50,53,50.2,B,1,C.trim);
  /* escalators up to the north balcony (one per side), stairs up to the south balcony */
  ST2(18,30.2,28,32.6,0,B,'e',C.trim,[.3,.3,.32]);S2(28,30,32,32.6,B-.3,B,C.floor,C.tile);RAIL2(28,32.6,32,32.75,B,1,C.trim);RAIL2(31.85,30.2,32,32.6,B,1,C.trim);
  both(m=>{for(let k=0;k<2;k++)beam(a,[X(m(18)),.9,Z(32.7)],[X(m(28)),B+.9,Z(32.7)],.08,[.6,.62,.65]);beam(a,[X(m(18)),.9,Z(30.1)],[X(m(28)),B+.9,Z(30.1)],.08,[.6,.62,.65])});
  ST2(36,47.4,44,49.8,0,B,'e',C.trim,C.floor);S2(44,47.4,48,50,B-.3,B,C.floor,C.tile);RAIL2(44,47.25,48,47.4,B,1,C.trim);RAIL2(47.85,47.4,48,50,B,1,C.trim);
  /* skybridge over the fountain */
  S(53,30,59,50,B-.3,B,C.floor,C.tile);RAIL(53,30,53.15,50,B,1.05,C.trim);RAIL(58.85,30,59,50,B,1.05,C.trim);V(53,30,59,50,B-.6,B-.3,C.trim);
  /* the dead fountain and food court in the middle */
  S(52.5,36.5,59.5,43.5,0,.8,C.tile,[.3,.36,.38]);S(55,39,57,41,0,3.4,C.conc,C.conc2);ncyl(a,[X(56),3.4,Z(40)],[X(56),4.1,Z(40)],1.4,.4,C.conc,10);
  flat(a,X(53),Z(37),X(59),Z(43),.81,[.18,.22,.2]);
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    S1(45,36,48,44,0,1.15,C.shopC,C.trim);V(Math.min(m(45.2),m(47.8)),36.2,Math.max(m(45.2),m(47.8)),43.8,2.6,3,C.shopC);for(const z of[36.4,43.6])V(Math.min(m(45.2),m(45.4)),z-.1,Math.max(m(45.2),m(45.4)),z+.1,1.15,2.6,C.trim);
    for(const[x,z]of[[49.5,33.5],[49.5,46.5],[42,33],[41.5,45.2]]){S1(x-.6,z-.6,x+.6,z+.6,0,.75,C.trim,[.5,.47,.42]);for(const[dx,dz]of[[-1,0],[1,0]])V(Math.min(m(x+dx-.25),m(x+dx+.25)),z+dz-.25,Math.max(m(x+dx-.25),m(x+dx+.25)),z+dz+.25,0,.45,C.seat)}
    /* knocked-over table */rotSolid(a,X(m(43.5)),0,Z(40),1.2,1,.3,C.trim,C.trim,f?.6:-.6)});
  /* concourse cover in each half: a kiosk, a planter with a dead palm, a bench pair, an info booth shielding the entrance */
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    S1(26,38.6,30,41.4,0,1.2,C.shopB,C.trim);V(Math.min(m(26.2),m(29.8)),38.8,Math.max(m(26.2),m(29.8)),41.2,2.3,2.5,C.shopB);for(const x of[26.3,29.7])V(Math.min(m(x-.08),m(x+.08)),38.8,Math.max(m(x-.08),m(x+.08)),38.95,1.2,2.3,C.trim);
    S1(33,43,36,46,0,.9,C.conc2,C.plant);beam(a,[X(m(34.5)),.9,Z(44.5)],[X(m(34.8)),5,Z(44.3)],.18,[.4,.33,.25]);for(let k=0;k<6;k++){const t=k/6*6.28;beam(a,[X(m(34.8)),5,Z(44.3)],[X(m(34.8))+Math.cos(t)*1.6,4.1,Z(44.3)+Math.sin(t)*1.6],.07,[.45,.38,.22])}
    S1(20,45.5,23,46.2,0,.42,C.seat,C.trim);S1(38,33.8,41,34.5,0,.42,C.seat,C.trim);
    S1(13,36,15.6,44,0,2.6,C.trim,C.wall);V(Math.min(m(13.2),m(15.4)),36.2,Math.max(m(13.2),m(15.4)),43.8,2.6,2.75,C.shopD);
    for(const z of[37,43])V(Math.min(m(15.6),m(15.7)),z-.6,Math.max(m(15.6),m(15.7)),z+.6,1,2.2,[.12,.14,.16])});

  /* ======== the entrance halls at each end: spawn ======== */
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct),V1=(x0,z0,x1,z1,y0,y1,c,ct)=>V(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    S1(0,28.3,.3,51.7,0,5,C.glass);for(let z=28.5;z<52;z+=3)V1(.3,z,.45,z+.15,0,5,C.trim);
    S1(0,28,3,28.3,0,5,C.wall2);S1(7,28,10,28.3,0,5,C.wall2);S1(3,28,7,28.3,3,5,C.wall2);
    S1(0,51.7,3,52,0,5,C.wall2);S1(7,51.7,10,52,0,5,C.wall2);S1(3,51.7,7,52,3,5,C.wall2);
    S1(0,28,10,52,5,5.3,C.trim,C.trim);V1(.4,39,1,41,1.2,2.6,C.shopA);/* mall map board */
    V1(2,30,9,30.2,4.5,5,f?[.5,.15,.1]:[.12,.3,.5])});

  /* ======== NORTH LANE: the parking lot ======== */
  const car=(x,z,ry,c)=>{rotSolid(a,X(x),0,Z(z),1.9,1.25,4.3,c,c.map(v=>v*.85),ry);box(a,X(x),1.25,Z(z),1.6,.55,2.3,C.dark,null,ry)};
  const cars=[[6,4.5,C.car1],[15,4.6,C.car3],[18.5,13.8,C.car2],[26,4.4,C.car2],[33,13.6,C.car1],[44,4.8,C.car3],[47.5,13.5,C.car2]];
  for(const[x,z,c]of cars){car(x,z,PR(-.2,.2),c);car(mx(x),z,PR(-.2,.2),cars[(cars.indexOf(cars.find(q=>q[0]===x))+2)%cars.length][2])}
  /* burnt-out bus across the aisle in each half */
  both((m,f)=>{const x0=Math.min(m(29),m(39)),x1=Math.max(m(29),m(39));S(x0,7.2,x1,9.8,0,2.9,[.24,.22,.2],[.2,.19,.18]);for(let x=x0+.8;x<x1-.6;x+=1.4)V(x,7.15,x+.9,9.85,1.5,2.3,[.06,.06,.06]);
    for(const xx of[x0+1.5,x1-1.5])for(const z of[7.2,9.8])ncyl(a,[X(xx),.5,Z(z)],[X(xx),.5,Z(z)+(z<8?-.12:.12)],.5,.5,[.08,.08,.08],10);glow((x0+x1)/2,.4,8.5,.6,[2.2,.9,.3])});
  /* planter island in the middle of the lot */
  S(50,6,62,11,0,.6,C.conc2,C.plant);for(const x of[52.5,59.5]){beam(a,[X(x),.6,Z(8.5)],[X(x),5.5,Z(8.5)],.22,[.35,.3,.24]);ncyl(a,[X(x),4.2,Z(8.5)],[X(x),7.2,Z(8.5)],2.2,.4,[.32,.36,.22],8)}
  /* cart corrals, lamp posts, kerbs */
  both(m=>{const x0=Math.min(m(9),m(13)),x1=Math.max(m(9),m(13));RAIL(x0,8.2,x1,8.35,0,1,[.6,.6,.62]);RAIL(x0,9.6,x1,9.75,0,1,[.6,.6,.62]);
    for(const x of[12,22,44])beam(a,[X(m(x)),0,Z(9)],[X(m(x)),7,Z(9)],.12,[.4,.4,.42])});
  for(let x=2;x<W;x+=PR(5,9))V(x,-3,x+PR(5,9),-.5,0,PR(5,12),[.4,.39,.38]);/* buildings across the road */
  V(-.6,-.6,W+.6,0,0,3,C.conc2);for(let x=0;x<W;x+=3)V(x,-.7,x+.15,-.6,3,3.4,[.4,.4,.42]);
  for(const[x0,x1]of[[-.6,0],[W,W+.6]])for(const[z0,z1]of[[0,28],[52,80]])V(x0,z0,x1,z1,0,3,C.conc2);/* side walls round the lot and the dock: the map edge is a wall you can see */

  /* ======== SOUTH LANE: the loading dock ======== */
  S(10,62,102,65,0,1.2,C.conc,C.conc2);V(10,64.9,102,65.05,1.05,1.194,[.6,.5,.24]);
  ST2(26,65,30,68.6,0,1.2,'n',C.conc2,C.conc);ST2(46,65,50,68.6,0,1.2,'n',C.conc2,C.conc);ST2(7,62.4,10,64.8,0,1.2,'e',C.conc2,C.conc);
  /* roll-up doors: the shop back doors and the centre hall are open, the rest are shut */
  for(let x=14;x<100;x+=6)if(!mg(SG).some(([p,q])=>x+4>p&&x<q))V(x,61.6,x+4,61.7,.1,3.6,[.55,.53,.48]);
  /* trailers backed up to the dock, dumpsters, pallets */
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    for(const[x0,z1,c]of[[19,78,[.75,.75,.73]],[38,76.5,[.6,.18,.14]]]){S1(x0,66.4,x0+2.6,z1,1,3.8,c,c.map(v=>v*.9));for(const z of[z1-1.2,z1-2.6])for(const xx of[x0+.3,x0+2.3])ncyl(a,[X(m(xx))-.1,.5,Z(z)],[X(m(xx))+.1,.5,Z(z)],.5,.5,[.08,.08,.08],10);
      S1(x0+.2,66.4,x0+2.4,66.9,0,1,[.2,.2,.2])}
    S1(27,73,29.2,74.6,0,1.5,[.18,.32,.22],[.14,.26,.18]);S1(31,77,32.6,78.6,0,1.3,[.5,.4,.25],[.55,.45,.3]);S1(44,72.5,45.4,73.9,0,1.6,[.5,.4,.25],[.55,.45,.3]);S1(45.4,72.5,46.6,73.7,0,.8,[.5,.4,.25],[.55,.45,.3]);
    S1(12,67,14,68.6,0,1.4,[.18,.32,.22],[.14,.26,.18])});
  S(53.5,70,58.5,74,0,2.2,[.35,.4,.45],[.3,.34,.38]);V(54,69.9,58,70,1.2,2,[.6,.5,.24]);/* compactor */
  V(0,80,W,80.4,0,3.2,[.45,.45,.46]);for(let x=.4;x<W;x+=3)V(x,79.94,x+.12,80.46,0,3.4,[.35,.35,.36]);/* back fence */
  for(let x=2;x<W;x+=PR(6,10))V(x,81,x+PR(6,10),84,0,PR(6,11),[.38,.37,.36]);
  /* the back strip between the hall and the dock, round the outside of each entrance hall */
  /* lights: emergency lights inside, a few dead signs */
  for(const[x,z]of[[20,40],[92,40],[56,28],[56,52],[33,22],[79,22],[18,58],[94,58]])glow(x,3.6,z,.35,[2.4,.5,.4]);
  for(const[x,z]of[[4,40],[108,40]])glow(x,4.6,z,.5,[2,2,1.8]);
  /* invisible map edge */
  for(const[x0,z0,x1,z1]of[[-2,-2,0,82],[W,-2,W+2,82],[-2,-2,W+2,0],[-2,80,W+2,82]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});

  /* ======== polish: detail that doesn't change how it plays (nothing here blocks or covers at body height) ======== */
  {/* floors: cracked and missing tiles, puddles and weeds where the roof is open, litter */
    for(let k=0;k<60;k++){const x=PR(11,101),z=PR(19,61),w=PR(.4,1.2);flat(a,X(x),Z(z),X(x+w),Z(z+w*PR(.5,1)),.013,prnd()<.5?[.36,.35,.33]:[.5,.47,.42])}
    for(const[x0,z0,x1,z1]of[[39,32,73,48],[21,35,27,43],[85,35,91,43]]){for(let k=0;k<5;k++){const x=PR(x0,x1-2),z=PR(z0,z1-2);flat(a,X(x),Z(z),X(x+PR(1,2.4)),Z(z+PR(.8,2)),.016,[.22,.27,.3])}
      for(let k=0;k<7;k++){const x=PR(x0+.5,x1-.5),z=PR(z0+.5,z1-.5),y=floorAt(X(x),Z(z),.3,1);if(!blockedAt(X(x),Z(z),.6,y+.05,y+1.6)&&y<.1&&Math.abs(x-56)>4)placeL(a,propL(L=>fern(L,0,0)),X(x),y,Z(z),0)}}
    for(let k=0;k<140;k++){const x=PR(1,111),z=PR(1,79),y=floorAt(X(x),Z(z),.2,1.3);if(blockedAt(X(x),Z(z),.2,y+.03,y+1.5))continue;
      box(a,X(x),y+.005,Z(z),PR(.15,.35),.015,PR(.2,.3),[[.9,.9,.86],[.8,.75,.6],[.55,.6,.65],[.7,.3,.25]][k%4],null,PR(0,3))}
    /* ceiling: ducts, dead light fittings (a few still lit), hanging banners */
    for(const z of[24,56])V(12,z-.5,100,z+.5,RF-.8,RF,[.5,.51,.52]);
    for(let x=14;x<100;x+=8)for(const z of[34,46]){if(x>36&&x<76)continue;V(x,z-.15,x+2.4,z+.15,RF-.15,RF,[.75,.75,.72]);if(prnd()<.35)glow(x+1.2,RF-.2,z,.4,[2.2,2.3,2.4])}
    both((m,f)=>{for(const[x,z,c]of[[30,36.5,C.shopA],[30,43.5,C.shopB]]){beam(a,[X(m(x)),RF,Z(z)],[X(m(x)),RF-1.4,Z(z)],.02,[.2,.2,.2]);V(Math.min(m(x-1.4),m(x+1.4)),z-.04,Math.max(m(x-1.4),m(x+1.4)),z+.04,RF-3.6,RF-1.4,c)}});
    /* escalator glass sides and the S stairs' rail */
    both(m=>{for(const z of[30.15,32.65]){const x0=X(m(18)),x1=X(m(28)),zz=Z(z),P=(x,y,dz)=>[x,y,zz+dz],Bq=[P(x0,.05,-.03),P(x1,B+.05,-.03),P(x1,B+.05,.03),P(x0,.05,.03)];
      prismFaces(a,Bq,Bq.map(([x,y,z2])=>[x,y+.95,z2]),[[.5,.62,.66],[.5,.62,.66],[.5,.62,.66],[.5,.62,.66]],[.6,.62,.65])}});
    /* shutters: posters and tags; walls: grime runs and vines */
    for(let k=0;k<40;k++){const z=prnd()<.5?25.85:54.15,x=PR(11,101);if([[20,28],[36,44],[52,60],[68,76],[84,92]].some(([p,q])=>z<30&&x>p-1&&x<q+1)||[[14,22],[34,42],[52,60],[70,78],[90,98]].some(([p,q])=>z>30&&x>p-1&&x<q+1))continue;
      const c=[[.9,.85,.7],[.85,.3,.2],[.25,.45,.8],[.95,.8,.2]][k%4];V(x,z-.12,x+PR(.5,.9),z+.12,PR(1,1.8),PR(2,2.6),c)}
    for(let k=0;k<30;k++){const x=PR(11,100),side=prnd()<.5;const z=side?18.32:61.68,h=PR(1.5,5);V(x,z-.03,x+PR(.08,.2),z+.03,RF-h,RF-.1,[.3,.29,.26])}
    for(const[x,z0,z1]of[[10.32,19,29],[10.32,51,61],[101.68,19,29],[101.68,51,61]])for(let k=0;k<6;k++){const z=PR(z0,z1),h=PR(2,6);V(x-.04,z,x+.04,z+.25,0,h,[.26,.4,.2])}
    /* lot: lamp heads, oil stains, arrows, kerb stops */
    both(m=>{for(const x of[12,22,44]){beam(a,[X(m(x)),7,Z(9)],[X(m(x)),7,Z(9.9)],.07,[.4,.4,.42]);box(a,X(m(x)),6.75,Z(10.1),.5,.2,.7,[.3,.3,.32])}
      for(let k=0;k<6;k++){const x=m(PR(3,50)),z=PR(2,16);flat(a,X(x),Z(z),X(x+PR(.6,1.4)),Z(z+PR(.6,1.4)),.009,[.16,.16,.17])}
      for(const x of[8,20,32,46]){const xx=m(x);flat(a,X(xx-.15),Z(8),X(xx+.15),Z(10),.01,[.85,.85,.8]);flat(a,X(xx-.5),Z(9.7),X(xx+.5),Z(10),.011,[.85,.85,.8])}});
    for(let x=3;x<W;x+=3){box(a,X(x+1.5),0,Z(1.2),1.5,.14,.25,[.6,.6,.58]);box(a,X(x+1.5),0,Z(16.6),1.5,.14,.25,[.6,.6,.58])}
    /* dock: bumpers, door lights, hazard edge, crates and loose pallets on the platform edge */
    for(let x=12;x<101;x+=3.5){V(x,65.02,x+.5,65.2,.3,1,[.08,.08,.08])}
    for(let x=12;x<101;x+=2)V(x,64.92,x+1,65.06,1.12,1.21,[.08,.08,.08]);
    for(let x=16;x<98;x+=12)glow(x,4.6,61.4,.42,[2.4,2,1.4]);
    for(let k=0;k<24;k++){const x=PR(1,111),z=PR(66,79.5);if(blockedAt(X(x),Z(z),.4,.05,1.5))continue;box(a,X(x),0,Z(z),1.1,.13,1.1,[.5,.4,.25],[.55,.45,.3],PR(0,3))}
    /* skyline: taller buildings behind the lot and the dock, some windows still lit */
    for(let k=0;k<18;k++){const t=k/18*6.28,r=PR(95,140),x=Math.cos(t)*r,z=Math.sin(t)*r*.8,h=PR(14,36),w=PR(10,18);box(a,x,0,z,w,h,w*PR(.6,1),[.36,.36,.38],[.3,.3,.32],t);
      for(let j=0;j<4;j++)if(prnd()<.5)box(g,x+PR(-w/3,w/3),PR(4,h-3),z+PR(-w/3,w/3),.8,.6,.8,[1.6,1.4,.9])}}

  /* ---- objectives (attackers come from the west) and spawns ---- */
  bombSites(a,[{n:'A',x:X(72),z:Z(24.9),y:0,r:3},{n:'B',x:X(79),z:Z(70),y:0,r:3.6}]);
  const sp=[[3,32],[3,38],[3,44],[3,50],[7,34],[7,46],[4,15],[8,22],[4,58],[8,66],[5,74],[6,9]];
  protoSpawns(K,[...sp,...sp.map(([x,z])=>[mx(x),z]),[56,33],[56,47],[24,36],[88,36],[24,72],[88,72],[40,10],[72,10],[56,52],[30,28,B],[82,28,B],[56,40,B]].map(([x,z,y])=>[x,z,y==null?.5:y]));/* ground hint: indoors there is a roof overhead */
  ROAMS=[[30,28,6,2,B,14],[82,28,6,2,B,14],[46,52,6,2,B,12],[66,52,6,2,B,12],[56,40,4,14,B,16],[24,64,8,2,1.2,8],[88,64,8,2,1.2,8]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAT=0;buildHills([{n:'FOOD COURT',x:X(56),z:Z(40),w:14,d:10,y:0},{n:'NORTH ENTRANCE',x:X(56),z:Z(22),w:7,d:6,y:0},{n:'LOADING DOCK',x:X(56),z:Z(63.5),w:12,d:2.6,y:1.2},
    {n:'WEST BALCONY',x:X(30),z:Z(28),w:8,d:3.5,y:B},{n:'EAST BALCONY',x:X(82),z:Z(28),w:8,d:3.5,y:B}]);
  if(typeof hqDress==='function')hqDress(a,g);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.mall_old=PROTO_MAPS.mall;PROTO_MAPS.mall=genMall2;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.mall_old&&ENVS.mall){ENVS.mall_old=ENVS.mall;/* hazy afternoon: dimmer inside so the light through the broken roof stands out */
  ENVS.mall={sky:[.66,.68,.7],zen:[.42,.5,.62],fog:[.62,.6,.58],sun:[1.36,1.2,.98],amb:[.5,.5,.54],fd:.0032,halo:[1,.9,.76],cloud:1,bloom:.18,bounce:.38,shaft:.7}}}}
