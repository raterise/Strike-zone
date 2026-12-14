/* ================= ASHFALL v6: the ruined city rebuilt around three clear lanes =================
   Plan 112 x 84 m with (0,0) at the north-west corner; world = plan - (56,42). Mirrored left/right about x = 56
   like Forest and the Mall, so both teams get the same routes. Keeps Ashfall's identity: a burnt-out city
   crossroads under ash, with the church in the middle, a hotel (west) and a bank (east), the market and the
   apartments.
     north lane  = THE OVERPASS: a raised road 4 m up, mid range, wrecked cars and a jackknifed truck for cover. Ramps
                   up at each spawn, stairs up from the boulevard at the 1/3 mark, and in the middle it has collapsed
                   into a crater, so crossing the centre up north means going down into the open.
     middle lane = THE BOULEVARD and the CHURCH: the contested centre. The church loft (4 m) has four ways in: two
                   stairs inside and two scaffold stairs outside. The hotel and the bank each have an upper floor that
                   duels with the loft windows. The market stalls give close cover on the way in.
     south lane  = THE APARTMENTS: close range through the gutted ground floors (every room goes right through and has
                   furniture to fight around; one per side has collapsed solid) and the back alley behind them.
   Heights stay small: ground 0, overpass, church loft and upper floors 4. */
function genAshfall6(){MAP=60;seed=6060;PS=6060;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,56,42),{X,Z,S,V,ST,SL,ROOM,RAIL,glow}=K,W=112,D=84,P=PAL,U=4;
  const mx=x=>W-x,md=d=>d==='e'?'w':d==='w'?'e':d;
  const S2=(x0,z0,x1,z1,y0,y1,c,ct)=>{S(x0,z0,x1,z1,y0,y1,c,ct);S(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const V2=(x0,z0,x1,z1,y0,y1,c,ct)=>{V(x0,z0,x1,z1,y0,y1,c,ct);V(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const ST2=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>{ST(x0,z0,x1,z1,y0,y1,dir,c,ct);ST(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,ct)};
  const RAIL2=(x0,z0,x1,z1,y,h,c)=>{RAIL(x0,z0,x1,z1,y,h,c);RAIL(mx(x1),z0,mx(x0),z1,y,h,c)};
  const ROOM2=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{ROOM(x0,z0,x1,z1,y0,y1,doors,c,t);ROOM(mx(x1),z0,mx(x0),z1,y0,y1,doors.map(([sd,ce,w,b,h])=>[md(sd),sd==='n'||sd==='s'?mx(ce):ce,w,b,h]),c,t)};
  const F2=(x0,z0,x1,z1,y,c)=>{flat(a,X(x0),Z(z0),X(x1),Z(z1),y,c);flat(a,X(mx(x1)),Z(z0),X(mx(x0)),Z(z1),y,c)};
  const both=f=>{f(x=>x,false);f(mx,true)};
  /* a slope: small invisible steps for collision, one smooth face on top (as on Forest) */
  const RAMP=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{const n=Math.max(2,Math.round((y1-y0)/.2)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,dd=L/n;
    for(let k=0;k<n;k++){let sx0=x0,sx1=x1,sz0=z0,sz1=z1;if(dir==='e'){sx0=x0+dd*k;sx1=sx0+dd}else if(dir==='w'){sx1=x1-dd*k;sx0=sx1-dd}else if(dir==='s'){sz0=z0+dd*k;sz1=sz0+dd}else{sz1=z1-dd*k;sz0=sz1-dd}
      COLL.push({x0:X(sx0),x1:X(sx1),y0:y0,y1:y0+rise*(k+1),z0:Z(sz0),z1:Z(sz1),stair:along?3:2})}
    const lo=y0+rise*.5,hi=y1+.02,h=(px,pz)=>{const t=dir==='e'?(px-x0)/(x1-x0):dir==='w'?(x1-px)/(x1-x0):dir==='s'?(pz-z0)/(z1-z0):(z1-pz)/(z1-z0);return lo+(hi-lo)*t};
    const Q=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];prismFaces(a,Q.map(([px,pz])=>[X(px),y0-.02,Z(pz)]),Q.map(([px,pz])=>[X(px),Math.max(y0+.01,h(px,pz)),Z(pz)]),[side||P.conc2,side||P.conc2,side||P.conc2,side||P.conc2],c||P.asph)};
  const RAMP2=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{RAMP(x0,z0,x1,z1,y0,y1,dir,c,side);RAMP(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,side)};
  /* rubble: a solid core drawn as a heap of tilted slabs and bricks */
  const RUB=(x0,z0,x1,z1,h)=>{COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:h,z0:Z(z0),z1:Z(z1)});const w=x1-x0,d=z1-z0;
    for(let k=0;k<6;k++){const cx=x0+w*PR(.25,.75),cz=z0+d*PR(.25,.75),c=[P.conc,P.conc2,P.brick,P.brick2,P.soot][k%5];box(a,X(cx),-.1,Z(cz),w*PR(.5,.95),(k?h*PR(.4,.9):h)+.1,d*PR(.5,.95),c,c,PR(-.4,.4))}};
  const RUB2=(x0,z0,x1,z1,h)=>{RUB(x0,z0,x1,z1,h);RUB(mx(x1),z0,mx(x0),z1,h)};
  const car=(x,z,ry,c)=>{rotSolid(a,X(x),0,Z(z),1.9,1.15,4.3,c,c.map(v=>v*.8),ry);box(a,X(x),1.15,Z(z),1.6,.5,2.2,P.dark,P.soot,ry);for(const s of[-1,1])for(const t of[-1.3,1.3]){const co=Math.cos(ry),si=Math.sin(ry);ncyl(a,[X(x)+s*.98*co+t*si,.35,Z(z)-s*.98*si+t*co],[X(x)+s*1.02*co+t*si,.35,Z(z)-s*1.02*si+t*co],.35,.35,[.08,.08,.08],8)}};
  const CARC=[[.45,.2,.16],[.32,.33,.35],[.5,.42,.25],[.25,.28,.3],[.4,.36,.32]];
  /* windows on a facade: dark recesses in a grid */
  const winX=(x0,x1,z,y0,y1,sp)=>{for(let x=x0+1;x<x1-1;x+=sp)for(let y=y0+1;y<y1-1.2;y+=3)V(x,z-.06,x+1.1,z+.06,y,y+1.5,prnd()<.25?P.dark:[.16,.15,.15])};
  const winZ=(x,z0,z1,y0,y1,sp)=>{for(let z=z0+1;z<z1-1;z+=sp)for(let y=y0+1;y<y1-1.2;y+=3)V(x-.06,z,x+.06,z+1.1,y,y+1.5,prnd()<.25?P.dark:[.16,.15,.15])};

  /* ---- ground ---- */
  flat(a,-260,-260,260,260,-.02,P.ash);flat(a,X(0),Z(0),X(W),Z(D),.004,P.asph);
  F2(10,22,46,58,.006,P.asph2);flat(a,X(44),Z(22),X(68),Z(58),.007,P.side);F2(0,58,52,84,.006,P.asph2);
  for(const z of[22.2,57.6])flat(a,X(0),Z(z),X(W),Z(z+.25),.009,P.side);/* kerbs */
  for(let x=2;x<W;x+=4)flat(a,X(x),Z(39.9),X(x+2),Z(40.1),.01,P.line);

  /* ======== NORTH LANE: the overpass ======== */
  S2(14,-1,46,14,0,U,P.conc2,P.asph);RAMP2(6,0,14,12,0,U,'e',P.asph,P.conc2);RAMP2(46,0,52,14,0,U,'w',P.asph2,P.conc2);
  S2(14,-1.4,46,-.2,U,U+1.2,P.conc,P.conc);S2(-1,-1.4,14,-.2,0,U+1.2,P.conc,P.conc);S(46,-1.4,66,-.2,0,3,P.conc2,P.conc2);/* north parapet */
  /* retaining wall face: bulges of broken concrete, kept clear of the stairs */
  both(m=>{let x=14.3;while(x<45.6){const w=Math.min(PR(1.4,3),45.7-x),d=PR(.2,.6),h=PR(1.4,3.6);if(!(x+w>29.5&&x<34.5)){const p=m(x),q=m(x+w);S(Math.min(p,q),14,Math.max(p,q),14+d,0,h,prnd()<.5?P.conc2:P.soot)}x+=w+PR(.3,1.2)}});
  /* guard rail along the edge: waist-high concrete with gaps */
  for(const[x0,x1]of[[14,19],[22,29.6],[34.4,40],[43,46]])S2(x0,13.3,x1,14,U,U+.95,P.conc,P.conc);
  ST2(30,14,34,21,0,U,'n',P.conc2,P.conc);
  /* cover up top: wrecked cars, a jackknifed truck, barriers */
  both((m,f)=>{const R=f?-1:1;car(m(21),6,.3*R,CARC[0]);car(m(39),9.5,-.5*R,CARC[1]);car(m(43.5),3.5,1.4,CARC[2]);
    const x0=Math.min(m(26),m(34)),x1=Math.max(m(26),m(34));S(x0,3,x1,5.6,U,U+3.2,[.62,.6,.55],[.55,.53,.5]);V(x0+.2,2.96,x1-.2,3,U+1.2,U+2.4,[.55,.18,.12]);
    const cx=Math.min(m(35),m(38)),cx1=Math.max(m(35),m(38));S(cx,2,cx1,4.6,U,U+2.6,[.3,.3,.32],[.36,.36,.38]);
    for(const[x,z]of[[17,9],[28,10],[41,6]])S(Math.min(m(x),m(x+2.2)),z,Math.max(m(x),m(x+2.2)),z+.6,U,U+.85,P.conc,P.conc)});
  /* the crater where the overpass fell in: broken slabs and rebar */
  RUB(54,3,58,6,1.1);for(const[x,z,ry]of[[53,10,.5],[59,9,-.6]])rotSolid(a,X(x),0,Z(z),3.4,.5,2.4,P.conc2,P.asph,ry);
  for(let k=0;k<10;k++){const x=PR(52.5,59.5),z=PR(1,13);beam(a,[X(x),0,Z(z)],[X(x)+PR(-.6,.6),PR(1,2.4),Z(z)+PR(-.6,.6)],.04,P.rust2)}
  for(const x of[46,66])for(let k=0;k<5;k++)beam(a,[X(x),U-.2,Z(PR(1,13))],[X(x+(x<56?1:-1)*PR(.6,1.4)),U-PR(.3,1),Z(PR(1,13))],.05,P.rust2);

  /* ======== MIDDLE LANE: boulevard, church, hotel / bank, market ======== */
  /* church: nave open to the sky where the roof fell, loft over the north end at 4 m */
  ROOM(46,30,66,50,0,U,[['w',44,3,0,2.8],['e',44,3,0,2.8],['s',50,3,0,2.8],['s',56,4.5,0,3.4],['s',62,3,0,2.8],['n',56,3,0,2.8]],P.conc,.35);
  ROOM(46,30,66,50,U,U+4,[['w',34,6,U+.8,1.8],['e',34,6,U+.8,1.8],['n',51.5,2.4,U,2.6],['n',60.5,2.4,U,2.6],['w',45,4,U+1,2.2],['e',45,4,U+1,2.2],['s',56,4,U+.6,2.6]],P.conc,.35);
  SL(46,30,66,38,U,[],P.wood,P.wood);ST2(48.5,38,51.5,45,0,U,'n',P.conc2,P.wood);
  RAIL(51.5,38,60.5,38.25,U,1,P.wood);RAIL(46.35,38,48.5,38.25,U,1,P.wood);RAIL(63.5,38,65.65,38.25,U,1,P.wood);
  S(46,30,66,38,U+4,U+4.25,P.conc2,P.roof||P.rust2);/* roof over the loft: the rest of the roof is gone */
  for(let x=47;x<66;x+=3.8){const h=PR(.6,2.2);V(x,38.1,x+.4,49.6,U+4-h*.2,U+4,P.wood)}/* charred roof beams */
  /* bell tower over the north door: a landmark you can see from anywhere */
  S(53.5,26.5,54.6,30,0,18,P.conc,P.conc2);S(57.4,26.5,58.5,30,0,18,P.conc,P.conc2);S(54.6,26.5,57.4,30,2.9,18,P.conc,P.conc2);
  V(54.2,26.4,57.8,26.5,10,13,P.dark);V(53.4,27.3,53.5,29.2,10,13,P.dark);V(58.5,27.3,58.6,29.2,10,13,P.dark);
  ncyl(a,[X(56),18,Z(28.25)],[X(56),22,Z(28.25)],2.4,.1,P.soot,4);S(54.6,27.6,57.4,30,0,.05,P.side);
  /* scaffold stairs up the outside of the church to the loft's north doors */
  ST2(44,26.4,50,28.8,0,U,'e',P.wood,P.wood);S2(50,26.4,53,30,U-.3,U,P.wood,P.wood);RAIL2(50,26.25,53,26.4,U,1,P.metal);RAIL2(52.85,26.4,53,30,U,1,P.metal);
  both(m=>{for(const x of[44.3,47,50.3,52.7])for(const z of[26.5,28.7])beam(a,[X(m(x)),0,Z(z)],[X(m(x)),U,Z(z)],.08,P.metal)});
  /* inside: pews in rows (cover with aisles), the altar, fallen roof */
  for(let z=40;z<=46;z+=2.2)for(const[x0,x1]of[[52.8,55.2],[56.8,59.2]])S(x0,z,x1,z+.5,0,.9,P.wood,P.wood);
  S(53,30.3,59,32.6,0,1.1,P.conc,P.side);RUB(57.2,47.4,58.8,48.8,.8);RUB(53.2,47.4,54.8,48.8,.8);
  /* hotel (west) and bank (east): upper floor looks over the boulevard and the church */
  ROOM2(16,22,28,34,0,U,[['n',22.5,3,0,2.8],['e',28,3,0,2.8],['s',24,3,0,2.8],['w',23.7,2.6,0,2.8]],P.brick,.3);
  ROOM2(16,22,28,34,U,U+4,[['e',28,7,U+.9,1.5],['s',23,4,U+.9,1.5],['w',24.5,2.4,U,2.6],['n',21,3,U+.9,1.5]],P.brick,.3);
  SL(16,22,28,34,U,[[16.3,25,18.9,31.6]],P.wood,P.wood);SL(mx(28),22,mx(16),34,U,[[mx(18.9),25,mx(16.3),31.6]],P.wood,P.wood);
  ST2(16.3,25,18.9,31,0,U,'n',P.wood,P.wood);S2(16,22,28,34,U+4,U+4.3,P.conc2,P.soot);
  ST2(12.5,26,16,33,0,U,'n',P.metal,P.metal);S2(12.5,22.6,16,26,U-.25,U,P.metal,P.metal);RAIL2(12.35,22.6,12.5,33,U,1,P.metal);RAIL2(12.5,22.45,16,22.6,U,1,P.metal);
  both((m,f)=>{const T=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct),VV=(x0,z0,x1,z1,y0,y1,c,ct)=>V(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    T(22,26,26.5,27.2,0,1.1,P.wood,P.wood);T(25.6,30.4,27.6,33.6,0,1.9,P.wood,P.wood);/* reception desk, key cabinet / teller counter */
    T(20,25.4,22.2,26.6,U,U+.8,P.wood,P.wood);T(23.6,30,26.6,31,U,U+.75,P.wood,P.wood);/* upstairs: bed frame, table */
    VV(16.5,21.85,27.5,22,U+2.2,U+3.2,f?[.2,.3,.45]:[.55,.2,.15]);/* the hotel / bank sign */
    winZ(m(16)+(f?.05:-.05),22,34,U,U+4,2.6)});
  /* market: rows of stalls, counters waist-high, canvas overhead */
  both((m,f)=>{for(const[x,z]of[[31,42],[37,42],[31,48],[37,48],[34,54]]){const x0=Math.min(m(x),m(x+3.2)),x1=Math.max(m(x),m(x+3.2));S(x0,z,x1,z+1,0,1.05,P.wood,P.wood);
      for(const xx of[x0+.1,x1-.1])for(const zz of[z+.1,z+2.3])beam(a,[X(xx),0,Z(zz)],[X(xx),2.6,Z(zz)],.06,P.wood);V(x0-.2,z-.2,x1+.2,z+2.6,2.6,2.66,[[.55,.25,.15],[.3,.4,.45],[.6,.5,.25]][Math.floor(PR(0,3))])}});
  /* boulevard: a burnt-out tram, cars, sandbags */
  both((m,f)=>{const x0=Math.min(m(32),m(42)),x1=Math.max(m(32),m(42));S(x0,35,x1,37.6,0,2.9,[.5,.42,.3],[.36,.33,.3]);for(let x=x0+.8;x<x1-.6;x+=1.3)V(x,34.95,x+.8,37.65,1.3,2.3,P.dark);
    FIRES.push([X((x0+x1)/2),1.4,Z(36.3)]);car(m(12),40,.2,CARC[3]);car(m(24),46,1.2,CARC[4]);
    for(const[x,z,ry]of[[40,24,0],[11,48,1.57]])rotSolid(a,X(m(x)),0,Z(z),3,.9,.8,P.sand,P.sand,ry)});

  /* ======== the spawns at each end: an army checkpoint ======== */
  both((m,f)=>{const T=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    T(3.5,24,6.5,31,0,2.6,P.green,P.green);V(Math.min(m(3.7),m(6.3)),24.2,Math.max(m(3.7),m(6.3)),26.4,2.6,3.2,P.green);/* army truck */
    T(9,56,10,60,0,1.1,P.sand,P.sand)});

  /* ======== SOUTH LANE: the apartments and the back alley ======== */
  /* block of flats along z 60..70 in each half; rooms go right through, one has collapsed */
  const ROOMS=[[13,20.5],[20.5,28],[28,35.5],[35.5,43],[43,50]];
  both((m,f)=>{const T=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct),VV=(x0,z0,x1,z1,y0,y1,c,ct)=>V(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    for(const[x0,x1]of ROOMS){const cx=(x0+x1)/2;T(x0,60,x0+.3,70,0,3.4,P.conc2,P.conc2);
      if(x0===28){T(x0+.3,59.7,x1,70.3,0,3.4,P.brick2,P.brick2);for(let k=0;k<7;k++){const xx=m(PR(x0+.5,x1-.5));box(a,X(xx),0,Z(PR(58.6,59.6)),PR(.4,1),PR(.15,.4),PR(.4,.9),[P.brick,P.conc2,P.soot][k%3],null,PR(0,3))}continue}
      /* front and back walls with a 3 m doorway each */
      T(x0,59.7,cx-1.5,60,0,3.4,P.brick,P.brick);T(cx+1.5,59.7,x1,60,0,3.4,P.brick,P.brick);T(x0,70,cx-1.5,70.3,0,3.4,P.brick,P.brick);T(cx+1.5,70,x1,70.3,0,3.4,P.brick,P.brick);
      VV(x0+.3,59.75,cx-1.6,59.8,1,2.2,P.dark);VV(cx+1.6,59.75,x1-.1,59.8,1,2.2,P.dark)}
    T(50,59.7,50.3,70.3,0,3.4,P.conc2,P.conc2);
    /* rooms: kitchen, living room, corner shop, stairwell lobby */
    T(18.4,61.2,20.2,63,0,1,P.wood,P.wood);T(18.6,66.8,20.2,69.6,0,1.9,[.7,.7,.68],[.75,.75,.72]);T(13.4,64.5,14.4,68.5,0,.9,P.side,P.side);
    T(22,66.5,25.5,68,0,.8,[.35,.28,.4],[.4,.32,.45]);T(26,61,27.6,62.6,0,1.1,P.dark,P.soot);rotSolid(a,X(m(24)),0,Z(63.2),1.2,.75,1.2,P.wood,P.wood,f?-.5:.5);
    T(35.8,62,37.2,66,0,1.05,P.wood,P.side);T(41.2,62,42.6,68.8,0,1.8,P.metal,P.metal);
    T(43.4,66.2,45.4,69.6,0,1.2,P.wood,P.wood);RUB(Math.min(m(47),m(49.6)),61,Math.max(m(47),m(49.6)),63.4,.9)});
  /* the floors above: a solid block with rows of windows */
  S2(13,59.7,50.3,70.3,3.4,14,P.brick,P.soot);for(const z of[59.65,70.35])both(m=>winX(Math.min(m(13),m(50.3)),Math.max(m(13),m(50.3)),z,3.4,14,2.4));
  both(m=>{for(const[x0,x1]of[[19,24],[33,38],[44,49]])V(Math.min(m(x0),m(x1)),58.6,Math.max(m(x0),m(x1)),59.7,6.2,6.4,P.conc)});/* balconies */
  /* courtyard between the two blocks: the burnt car and the dry fountain */
  S(53.5,63.5,58.5,68.5,0,.7,P.conc,P.side);S(55.4,65.4,56.6,66.6,0,2.2,P.conc2,P.conc2);car(56,76,1.57,CARC[0]);FIRES.push([X(56),1.4,Z(76)]);
  /* back alley: dumpsters, a skip, a wall to hop, washing lines */
  both((m,f)=>{const T=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    T(16,72,18.4,73.6,0,1.4,P.green,P.green);T(30,78,34,80.4,0,1.3,P.rust,P.rust2);T(44,73,46,74.4,0,1.4,P.green,P.green);T(24,76,29,76.5,0,1,P.brick,P.brick);
    car(m(38),76,f?-.2:.2,CARC[2]);for(const x of[20,32,46])beam(a,[X(m(x)),5,Z(70.4)],[X(m(x)+(f?-2:2)),4.2,Z(83.8)],.02,[.2,.2,.2])});
  /* back of the map: tall buildings */
  for(let x=-1;x<W+1;){const w=PR(6,11),h=PR(9,17);S(x,84,Math.min(W+1,x+w),87,0,h,prnd()<.5?P.brick2:P.conc2,P.soot);winX(x,Math.min(W+1,x+w),83.95,0,h,2.6);x+=w}
  for(const[x0,x1]of[[-3,0],[W,W+3]]){S(x0,-1,x1,84,0,PR(10,16),P.conc2,P.soot);winZ(x0===-3?0.05:W-.05,0,84,0,10,3)}
  let jk=0;for(let x=-4;x<W+4;x+=PR(8,13)){const h=PR(14,30),jj=(jk++%4)*.08;V(x,-9-jj,x+PR(6,12),-2+jj,0,h,prnd()<.5?P.conc2:P.brick2,P.soot)}/* skyline over the overpass */

  /* ======== polish: ash, debris, fires and smoke ======== */
  for(let k=0;k<140;k++){const x=PR(1,111),z=PR(1,83),y=floorAt(X(x),Z(z),.2,6);if(blockedAt(X(x),Z(z),.25,y+.05,y+1.5)||!(y<.05||Math.abs(y-U)<.05))continue;
    box(a,X(x),y,Z(z),PR(.15,.5),PR(.05,.18),PR(.15,.5),[P.conc,P.brick,P.soot,P.conc2][k%4],null,PR(0,3))}
  for(let k=0;k<40;k++){const x=PR(2,110),z=PR(2,82);flat(a,X(x),Z(z),X(x+PR(1,3)),Z(z+PR(1,3)),.012,prnd()<.5?P.soot:P.ash)}
  for(const[x,z]of[[20,18],[56,58],[8,66]])for(const xx of[x,mx(x)]){if(xx===56&&x!==56)continue;FIRES.push([X(xx),1.2,Z(z)])}
  for(const f of FIRES)SMOKE.push({x:f[0],y:f[1]+.2,z:f[2],h:9,s:1.5,n:7,r:.11});SMOKE.push({x:X(56),y:0,z:Z(-30),h:80,s:18,n:12,r:.035});
  for(const[x,z]of[[22,40],[40,30],[14,57],[30,57]])for(const xx of[x,mx(x)]){beam(a,[X(xx),0,Z(z)],[X(xx),6,Z(z)+.4],.1,P.metal);box(a,X(xx),5.8,Z(z)+.4,.3,.2,.8,P.dark)}
  const LAMPS=[];for(const[x,z]of[[56,34],[56,44],[22,28],[90,28],[56,66]]){glow(x,3.4,z,.35,[2.4,1.6,.9]);LAMPS.push([X(x),3.4,Z(z),.35])}
  /* ======== graphics pass: detail that doesn't change how it plays ======== */
  {const ST_=[.62,.58,.52],ST2_=[.52,.48,.43];
    /* church: stone buttresses, window frames, a rose window over the south portal, stained glass glowing in the loft */
    for(const z of[32,36,40,48])for(const x of[45.6,66.4])S(x-.4,z-.5,x+.4,z+.5,0,U+3.2,ST2_,ST_);
    for(const x of[47,53,59,65])S(x-.5,50,x+.5,50.9,0,U+3,ST2_,ST_);
    for(const x of[45.95,66.05])for(const[z0,z1]of[[31,37]]){V(x-.08,z0-.15,x+.08,z1+.15,U+.65,U+.8,ST_);V(x-.08,z0-.15,x+.08,z1+.15,U+2.6,U+2.75,ST_);for(let z=z0;z<=z1;z+=2)V(x-.08,z-.08,x+.08,z+.08,U+.8,U+2.6,ST_)}
    ncyl(a,[X(56),U+2,Z(50.4)],[X(56),U+2,Z(50.5)],1.5,1.5,ST_,16);for(let k=0;k<8;k++){const t=k/8*6.28;box(g,X(56)+Math.cos(t)*.8,U+2+Math.sin(t)*.8-.15,Z(50.55),.3,.3,.04,[[1.6,.4,.3],[.4,.7,1.6],[1.5,1.2,.3]][k%3])}
    for(const x of[46.175,65.825])for(const z of[32,34,36])box(g,X(x),U+.8,Z(z),.04,1.8,.7,[[1.2,.35,.25],[.35,.55,1.3],[1.2,1,.3]][(z/2)%3|0]);
    S(55,36,57,36.6,U,U+1.4,ST_,ST_);/* cross stand on the loft (cover) */V(55.85,36.1,56.15,36.5,U+1.4,U+2.6,P.metal);V(55.3,36.1,56.7,36.5,U+2.1,U+2.3,P.metal);
    /* overpass: lane lines, light poles, a gantry sign, cracks */
    for(const[x0,x1]of[[14,46],[66,98]])for(let x=x0+1;x<x1-1;x+=3)flat(a,X(x),Z(7),X(x+1.6),Z(7.15),U+.01,P.line);
    both(m=>{for(const x of[20,32,44]){beam(a,[X(m(x)),U,Z(.4)],[X(m(x)),U+6,Z(.4)],.1,P.metal);beam(a,[X(m(x)),U+6,Z(.4)],[X(m(x)),U+6,Z(2)],.06,P.metal);box(a,X(m(x)),U+5.7,Z(2),.3,.2,.8,P.dark)}
      const g0=Math.min(m(24),m(25)),g1=Math.max(m(24),m(25));S(g0,.2,g1,.6,U,U+5.6,P.metal);V(Math.min(m(24),m(36)),.3,Math.max(m(24),m(36)),.5,U+5.6,U+5.9,P.metal);V(Math.min(m(27),m(33)),.25,Math.max(m(27),m(33)),.55,U+4.2,U+5.6,[.15,.35,.2])});
    for(let k=0;k<30;k++){const x=PR(15,97),z=PR(1,13);if(x>45&&x<67)continue;flat(a,X(x),Z(z),X(x+PR(1,3)),Z(z+.08),U+.012,P.dark)}
    /* hotel and bank: cornice, awnings over the doors, AC units, a sandbag nest in the upstairs window */
    both((m,f)=>{const VV=(x0,z0,x1,z1,y0,y1,c,ct)=>V(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
      VV(15.7,21.7,28.3,34.3,U+3.7,U+4,P.conc,P.conc);VV(20.8,20.9,24.2,22,2.8,3,f?[.2,.3,.45]:[.55,.2,.15]);VV(28,22.5,29.1,25.5,2.8,3,f?[.2,.3,.45]:[.55,.2,.15]);
      for(const z of[25,30])VV(28,z,28.5,z+.9,U+.15,U+.8,[.6,.6,.58]);
      for(let k=0;k<5;k++)box(a,X(m(27.1)),U,Z(25+k*1.3),.5,.32,1.1,P.sand,P.sand)});
    /* market: crates, sacks, spilt produce */
    both(m=>{for(const[x,z]of[[30,45.5],[41.5,51],[35.6,40.4],[39,57]]){box(a,X(m(x)),0,Z(z),.7,.6,.7,P.wood,null,PR(0,1));box(a,X(m(x))+.1,.6,Z(z),.55,.45,.55,P.wood,null,PR(0,1))}
      for(let k=0;k<12;k++)box(a,X(m(PR(30,42))),0,Z(PR(43,56)),.14,.12,.14,[[.7,.3,.15],[.7,.6,.2],[.35,.5,.2]][k%3],null,PR(0,3))});
    /* apartments: graffiti, AC units, satellite dishes, laundry */
    for(let k=0;k<26;k++){const side=prnd()<.5,z=side?59.62:70.38,x=PR(13.5,98.5);if(x>50&&x<62)continue;if(!blockedAt(X(x),Z(side?59.85:70.15),.02,.5,1.5)||!blockedAt(X(x+2),Z(side?59.85:70.15),.02,.5,1.5))continue;const c=[[.8,.25,.3],[.25,.55,.8],[.85,.75,.2],[.3,.75,.35]][k%4];V(x,z-.04-(k%3)*.012,x+PR(.8,2),z+.04+(k%3)*.012,PR(.3,.9),PR(1.2,2.2),c)}
    for(let k=0;k<24;k++){const z=prnd()<.5?59.45:70.55,x=PR(14,98);if(x>50&&x<62)continue;const y=PR(4,12);V(x,z-.25,x+.7,z+.25,y,y+.5,[.62,.62,.6])}
    both(m=>{for(const x of[20,32,46]){const x0=m(x),x1=x0+(m(1)>m(0)?2:-2);for(let k=1;k<6;k++){const t=k/6,px=x0+(x1-x0)*t,pz=70.4+(83.8-70.4)*t;box(a,X(px),5-.8*t-.7,Z(pz),.5,.6,.05,[[.85,.85,.8],[.6,.2,.2],[.3,.4,.6]][k%3])}}});
    /* street: bent lamp posts, power lines, potholes with ash puddles, burnt tree stumps */
    for(const[x,z]of[[22,40],[40,30],[14,57],[30,57]])for(const xx of[x,mx(x)])glow(xx,5.7,z+.4,.3,[2.2,1.5,.7]);
    for(const z of[23,57]){for(const[x0,x1]of[[0,46],[66,W]])beam(a,[X(x0),7.5,Z(z)],[X(x1),7.2,Z(z)],.03,P.dark)}
    for(let k=0;k<14;k++){const x=PR(10,102),z=PR(24,57);flat(a,X(x),Z(z),X(x+PR(.8,1.6)),Z(z+PR(.8,1.6)),.014,[.2,.2,.22])}
    for(const[x,z]of[[12,20],[44,20],[12,57],[44,57]])for(const xx of[x,mx(x)]){ncyl(a,[X(xx),0,Z(z)],[X(xx),2.4,Z(z)],.25,.12,P.soot,6);COLL.push({x0:X(xx)-.22,x1:X(xx)+.22,y0:0,y1:2.4,z0:Z(z)-.22,z1:Z(z)+.22});beam(a,[X(xx),1.8,Z(z)],[X(xx)+.7,2.6,Z(z)+.3],.06,P.soot)}}

  /* invisible map edge (every edge has something solid and visible along it) */
  for(const[x0,z0,x1,z1]of[[-2,-2,0,86],[W,-2,W+2,86],[-2,-2,W+2,0],[-2,84,W+2,86]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});

  /* ---- objectives (attackers come from the west) and spawns ---- */
  bombSites(a,[{n:'A',x:X(88.6),z:Z(31.6),y:0,r:2.6},{n:'B',x:X(86),z:Z(80),y:0,r:3.2}]);
  const sp=[[3,34],[3,40],[3,46],[3,52],[7,36],[7,44],[7,52],[4,58],[5,64],[9,30],[4,20],[6,72]];
  protoSpawns(K,[...sp,...sp.map(([x,z])=>[mx(x),z]),[56,54],[56,20],[30,30],[82,30],[40,64.5],[72,64.5],[24,78],[88,78],[56,10],[30,8,U],[82,8,U],[56,34,U]].map(([x,z,y])=>[x,z,y==null?.5:y]));
  ROAMS=[[30,8,8,4,U,14],[82,8,8,4,U,14],[56,34,14,5,U,16],[22,27,6,4,U,12],[90,27,6,4,U,12],[56,7,5,6,0,6]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAT=0;buildHills([{n:'CHURCH',x:X(56),z:Z(43),w:14,d:8,y:0},{n:'CRATER',x:X(56),z:Z(8),w:7,d:9,y:0},{n:'HOTEL',x:X(22),z:Z(28),w:10,d:10,y:0},{n:'BANK',x:X(90),z:Z(28),w:10,d:10,y:0},{n:'COURTYARD',x:X(56),z:Z(72),w:10,d:7,y:0}]);
  mountLamps(a,LAMPS);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.ashfall6=genAshfall6;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.ashfall6)ENVS.ashfall6=ENVS.ashfall}}
