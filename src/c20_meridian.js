/* ================= MERIDIAN (M5.5 v3): an original superyacht map, laid out like a real yacht =================
   Plan: x from the stern (0) to the bow tip (100), z from starboard (0) to port (20); world = plan - (50,10).
   Four decks: lower (y 0, waterline: beach club, garage, engine room, crew, guests), main (y 3.4: aft deck, salon,
   dining, lobby, galley, owner's suite, foredeck), upper (y 6.8: aft deck, sky lounge, captain, bridge with wings)
   and a small sun deck (y 10.2: jacuzzi, bar, radar arch, sky gym). Side decks run both sides of the main and upper
   decks; a crew corridor runs down the lower deck. Each zone has its own colour so you know where you are.
   Fall overboard and you climb back up from the swim platform. See docs/plans/m5.5-meridian.md. */
let MER_DOORS=[],MER_DROPPED=[];const MER={L2:3.4,L3:6.8,L4:10.2,SEA:-2.2,TIP:100,BOX:78};if(typeof PLAYB!=='undefined')PLAYB.meridian=[52,12];
/* the bow's half-width at px (yacht coords): a full, convex entry that closes to a fine point at the stem */
MER.hw=px=>{const t=(px-MER.BOX)/(MER.TIP-MER.BOX);return t<=0?10:t>=1?0:10*(1-Math.pow(t,1.7))};
function merInHull(x,z){const px=x+50,pz=z+10;if(px<0||pz<0||pz>20)return false;if(px<=MER.BOX)return true;if(px>=MER.TIP)return false;return Math.abs(pz-10)<=MER.hw(px)}
/* boxes along a polyline P ([x,z] yacht coords) from y0 to y1: each segment's outer face lies on the line, th thick toward the centre line (z 10);
   centred=1 puts the line through the middle (thin trims and LED strips) */
/* accent LED lines glow but don't light the yacht (they'd tint everything cyan) */
function merLed(f){const lb=LAMP_BOOST;LAMP_BOOST=0;try{f()}finally{LAMP_BOOST=lb}}
function merChords(m,P,y0,y1,th,c,centred){for(let i=0;i<P.length-1;i++){const[ax,az]=P[i],[bx,bz]=P[i+1],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<.01)continue;
  let nx=-dz/L,nz=dx/L;const mx=(ax+bx)/2,mz=(az+bz)/2;const inz=10-mz;if(Math.abs(inz)>.05?nz*inz<0:nx>0){nx=-nx;nz=-nz}const o=centred?0:th/2;
  box(m,mx+nx*o-50,y0,mz+nz*o-10,th,y1-y0,L+.06,c,c,Math.atan2(dx,dz))}}
function genMeridian(){merSun(true);MAP=56;seed=5505;PS=5505;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,50,10),{X,Z,SH,SL,RAIL,glow}=K;let{ST}=K;const L2=MER.L2,L3=MER.L3,L4=MER.L4,SEA=MER.SEA,TIP=MER.TIP,BX=MER.BOX;
  /* a wall or post that runs up to a deck would put its top face exactly in the deck surface (they flicker against each other):
     stop anything taller than a slab 2 cm short of a deck level, inside the slab where its top can't be seen */
  const DECKS=[L2,L3,L4,L4+2.8],tr=(y0,y1)=>y1-y0>.35&&DECKS.some(d=>Math.abs(y1-d)<.004)?y1-.02:y1;
  const S0=(x0,z0,x1,z1,y0,y1,...r)=>K.S(x0,z0,x1,z1,y0,tr(y0,y1),...r),V0=(x0,z0,x1,z1,y0,y1,...r)=>K.V(x0,z0,x1,z1,y0,tr(y0,y1),...r);
  /* furniture rule: anything that stands on a deck and looks solid IS solid (no walking through sofas and tables),
     and nothing solid stands in the 1.2 m in front of or behind a door: such a piece is left out */
  const FLOORY=[0,MER.L2,MER.L3,MER.L4],isProp=(x0,z0,x1,z1,y0,y1,c)=>{const w=x1-x0,d=z1-z0;return FLOORY.some(f=>Math.abs(y0-f)<.12)&&y1-y0>=.3&&y1-y0<=2.3&&Math.min(w,d)>=.25&&Math.max(w,d)<=5&&w*d<=10&&!(c&&c[0]+c[1]+c[2]>2.5)};
  let PROPS=false;/* the rule applies once the hull and decks are built */
  const S=(x0,z0,x1,z1,y0,y1,c,...r)=>{if(PROPS&&(isProp(x0,z0,x1,z1,y0,y1,c)&&inDoorZone(x0,z0,x1,z1,y0)||onDropped(x0,z0,x1,z1,y0))){DROPPED.push([x0,z0,x1,z1,y0,y1]);return}return S0(x0,z0,x1,z1,y0,y1,c,...r)},
        V=(x0,z0,x1,z1,y0,y1,c,...r)=>{if(PROPS&&isProp(x0,z0,x1,z1,y0,y1,c))return S(x0,z0,x1,z1,y0,y1,c,...r);if(PROPS&&onDropped(x0,z0,x1,z1,y0)){DROPPED.push([x0,z0,x1,z1,y0,y1]);return}return V0(x0,z0,x1,z1,y0,y1,c,...r)};
  /* whatever sat on a piece that was left out goes with it (a plant on a console, a lamp on a side table) */
  const onDropped=(x0,z0,x1,z1,y0)=>DROPPED.some(d=>Math.abs(d[5]-y0)<.06&&x1>d[0]&&x0<d[2]&&z1>d[1]&&z0<d[3]);
  const DROPPED=[];MER_DROPPED=DROPPED;
  GROUNDF=(x,z)=>merInHull(x,z)?0:SEA;
  /* palette: white superstructure, teak decks, steel; one colour per interior zone */
  const C={hull:[.8,.81,.82],navy:[.1,.15,.26],glass:[.12,.17,.23],teak:[.64,.5,.34],teak2:[.55,.42,.28],steel:[.7,.72,.74],rail:[.78,.8,.82],sea:[.1,.3,.42],water:[.3,.62,.74],
    beach:[.36,.62,.62],crew:[.5,.56,.5],crewW:[.62,.66,.6],eng:[.26,.27,.29],engW:[.38,.39,.4],pipe:[.75,.42,.2],guest:[.42,.52,.7],guestW:[.75,.78,.84],
    salon:[.84,.78,.66],salonW:[.78,.7,.56],wood:[.42,.28,.18],lobby:[.55,.6,.68],galley:[.74,.76,.78],suite:[.3,.35,.5],suiteW:[.8,.76,.7],
    gun:[.17,.19,.22],led:[.45,2.05,2.6],sky:[.2,.25,.4],skyW:[.32,.36,.5],bridge:[.48,.36,.24],bridgeW:[.86,.66,.36],cream:[.84,.8,.72],sofa:[.7,.66,.6],dark:[.22,.24,.26],gl:[.45,.74,.82]};
  /* materials: registered before any geometry, because box() reads the material when it is called */
  const P={steelT:[.76,.78,.8],brass:[.78,.62,.34],chrome:[.76,.78,.8],orange:[.95,.42,.12],red:[.7,.12,.1],green:[.12,.6,.25],yellow:[.9,.74,.1],black:[.08,.08,.09],
    linen:[.82,.8,.76],rugS:[.62,.5,.4],rugK:[.3,.34,.46],art1:[.25,.45,.6],art2:[.7,.42,.26],art3:[.36,.5,.34],plant:[.24,.42,.22],pot:[.8,.78,.74],
    screen:[.9,1.3,1.6],navR:[2.4,.3,.2],navG:[.3,2.2,.6],navW:[1.8,1.8,1.7],warm:[1.6,1.3,.9],stool:[.32,.26,.2],leather:[.36,.24,.16],tile:[.8,.8,.78],coast:[.42,.5,.46],coast2:[.52,.6,.58],boat:[.95,.95,.96],sail:[.98,.98,.96]};
  /* surfaces: the sea and the jacuzzi ripple and reflect; teak is planked; galley, lobby and crew floors are tiled; engine room walls are plated; window bands show the room behind */
  for(const c of[C.sea,C.water])MATMAP.set(c,8);for(const c of[C.teak,C.teak2,C.wood,P.stool])MATMAP.set(c,11);for(const c of[C.galley,C.lobby,C.crew,P.tile])MATMAP.set(c,2);
  MATMAP.set(C.engW,16);MATMAP.set(C.glass,25);MATMAP.set(C.beach,20);for(const c of[C.hull,C.navy,C.steel,C.rail,C.cream,C.sofa,C.salon,C.sky,C.suite,C.guest,C.beach,C.bridge,C.dark,C.pipe,C.gl,...Object.values(P)])if(!MATMAP.has(c))MATMAP.set(c,0);
  /* art pass 2 finishes: each surface gets a real material.
     Floors: carpet in the guest spaces, marble in the lobbies, teak in the beach club, lacquered boards on the bridge and in the dining room, steel plate in the engine rooms.
     Walls: painted panelling in the cabins and lounges, lacquered veneer in the salon and bridge. Steel is brushed, upholstery tufted, the hull glossy. */
  const FLOORC=new Map([[C.salon,[[.72,.62,.5],18]],[C.sky,[[.26,.3,.44],18]],[C.suite,[[.36,.38,.5],18]],[C.guest,[[.5,.56,.68],18]],[C.lobby,[[.8,.78,.74],19]],
    [C.beach,[[.66,.52,.36],23]],[C.bridge,[[.46,.32,.2],24]],[C.wood,[[.44,.29,.18],24]],[C.eng,[[.42,.44,.46],21]],[C.galley,[[.76,.77,.78],2]],[C.crew,[[.6,.62,.6],2]]]);
  for(const c of[C.crewW,C.guestW,C.suiteW,C.skyW])MATMAP.set(c,20);for(const c of[C.salonW,C.bridgeW,C.wood])MATMAP.set(c,24);
  for(const c of[C.steel,C.rail,C.dark,C.pipe,P.chrome,P.steelT,P.brass])MATMAP.set(c,21);for(const c of[C.sofa,C.cream,P.leather,P.linen])MATMAP.set(c,22);
  for(const c of[C.teak,C.teak2])MATMAP.set(c,23);for(const c of[C.hull,C.navy,P.boat,C.gun])MATMAP.set(c,25);
  const LAMPS=[],lamp=(x,y,z)=>{glow(x,y,z,.3,[2.4,2.1,1.6]);LAMPS.push([X(x),y,Z(z),.3])};
  /* floor finish for a zone. Tiles are laid at the end, with every stairwell that reaches that deck cut out of them (a tile laid over a stair opening looks like the floor runs across the entrance) */
  const FLQ=[],STQ=[],FL=(x0,z0,x1,z1,y,c)=>FLQ.push([x0,z0,x1,z1,y,c]);
  {const st0=ST;ST=function(x0,z0,x1,z1,y0,y1){STQ.push([x0,z0,x1,z1,y0,y1]);return st0.apply(this,arguments)}}
  const cut=(r,h)=>{const[x0,z0,x1,z1]=r;if(h[0]>=x1||h[2]<=x0||h[1]>=z1||h[3]<=z0)return[r];const o=[];
    if(h[0]>x0)o.push([x0,z0,h[0],z1]);if(h[2]<x1)o.push([h[2],z0,x1,z1]);const a=Math.max(x0,h[0]),b=Math.min(x1,h[2]);if(h[1]>z0)o.push([a,z0,b,h[1]]);if(h[3]<z1)o.push([a,h[3],b,z1]);return o};
  const layFloors=()=>{let k=0;for(const q of FLQ){const f=FLOORC.get(q[5]);if(f){const c=f[0].slice();MATMAP.set(c,f[1]);q[5]=c}}for(const[x0,z0,x1,z1,y,c]of FLQ){let rs=[[x0,z0,x1,z1]];
    for(const t of STQ)if(Math.abs(t[5]-y)<.05)rs=rs.flatMap(r=>cut(r,[t[0]-.05,t[1]-.05,t[2]+.05,t[3]+.05]));
    /* a hair of height apart per zone, so two finishes that meet can never flicker */
    const dy=.04+(k++%4)*.004;for(const[a0,b0,a1,b1]of rs)if(a1-a0>.05&&b1-b0>.05)V(a0,b0,a1,b1,y,y+dy,c);
    /* and a panelled ceiling over the same room, open over every stair that climbs out of it */
    let cs=[[x0,z0,x1,z1]];for(const t of STQ)if(Math.abs(t[4]-y)<.05&&t[5]>y+.5)cs=cs.flatMap(r=>cut(r,[t[0]-.15,t[1]-.15,t[2]+.15,t[3]+.15]));
    const cy=y<.5?L2-.3:y<L2+.5?L3-.3:y<L3+.5?L4-.3:L4+2.5;for(const[a0,b0,a1,b1]of cs)if(a1-a0>.05&&b1-b0>.05)V(a0,b0,a1,b1,cy-.1,cy,CEIL)}};
  const CEIL=[.9,.89,.86];MATMAP.set(CEIL,20);
  const bow=x=>MER.hw(x);
  /* a cross wall (along z) from z0 to z1 at x, with door gaps [centre, width] (door tops 2.4 m) */
  const DOORS=[];MER_DOORS=DOORS;
  const ROOM=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{const th=t||.3;for(const[sd,cc,w,b]of doors){const yb=y0+(b||0);
      if(sd==='n')DOORS.push({x0:cc-w/2,x1:cc+w/2,z0:z0,z1:z0+th,y:yb,ax:'z'});else if(sd==='s')DOORS.push({x0:cc-w/2,x1:cc+w/2,z0:z1-th,z1:z1,y:yb,ax:'z'});
      else if(sd==='w')DOORS.push({x0:x0,x1:x0+th,z0:cc-w/2,z1:cc+w/2,y:yb,ax:'x'});else DOORS.push({x0:x1-th,x1:x1,z0:cc-w/2,z1:cc+w/2,y:yb,ax:'x'})}
    return K.ROOM(x0,z0,x1,z1,y0,y1,doors,c,t)};
  /* the walk zone in front of and behind each door: 1.2 m deep, the door's width */
  const inDoorZone=(x0,z0,x1,z1,y0)=>DOORS.some(d=>Math.abs(d.y-y0)<.6&&(d.ax==='x'?x1>d.x0-1.2&&x0<d.x1+1.2&&z1>d.z0+.05&&z0<d.z1-.05:z1>d.z0-1.2&&z0<d.z1+1.2&&x1>d.x0+.05&&x0<d.x1-.05));
  const THR=[.6,.61,.6];MATMAP.set(THR,21);const XW=(x,z0,z1,y0,y1,doors,c)=>{let u=z0;for(const[cz,w]of doors){DOORS.push({x0:x,x1:x+.3,z0:cz-w/2,z1:cz+w/2,y:y0,ax:'x'});V(x-.02,cz-w/2,x+.32,cz+w/2,y0,y0+.062,THR);S(x,u,x+.3,cz-w/2,y0,y1,c);S(x,cz-w/2,x+.3,cz+w/2,y0+2.4,y1,c);u=cz+w/2}S(x,u,x+.3,z1,y0,y1,c)};
  const ZW=(z,x0,x1,y0,y1,doors,c)=>{let u=x0;for(const[cx,w]of doors){DOORS.push({x0:cx-w/2,x1:cx+w/2,z0:z,z1:z+.3,y:y0,ax:'z'});V(cx-w/2,z-.02,cx+w/2,z+.32,y0,y0+.062,THR);S(u,z,cx-w/2,z+.3,y0,y1,c);S(cx-w/2,z,cx+w/2,z+.3,y0+2.4,y1,c);u=cx+w/2}S(u,z,x1,z+.3,y0,y1,c)};

  /* ======== SEA AND HULL ======== */
  BEVEL_ON=false;try{
    for(const[x0,z0,x1,z1]of[[-90,-70,190,-1],[-90,21,190,90],[-90,-1,-5,21],[TIP+1,-1,190,21]])V(x0,z0,x1,z1,SEA-.06,SEA,C.sea);
    V(-5,-1,TIP+1,21,SEA-.07,SEA-.01,C.sea);
    /* hull sides: narrow at the waterline, flaring out; navy boot stripe, white topsides, a row of ports on the lower deck */
    for(const sg of[-1,1]){const zo=sg<0?0:20;for(const[y0,y1,ins,c]of[[SEA,SEA+.45,.8,C.gun],[SEA+.45,SEA+1.4,.45,C.hull],[SEA+1.4,0,.2,C.hull],[0,L2+1.1,0,C.hull]]){const z=zo-sg*ins;V(0,sg<0?z-.25:z,BX,sg<0?z:z+.25,y0,y1,c)}
      /* hull window band: one long tinted ribbon along the lower deck, chrome trim, a cyan LED line under it; and the LED waterline */
      {const zg=sg<0?-.27:20.25,zg1=sg<0?-.25:20.27;V(13,zg,73,zg1,.75,1.55,C.glass);V(13,sg<0?-.29:20.26,73,sg<0?-.26:20.29,1.55,1.6,C.rail);
        merLed(()=>box(g,X(43),.68,Z(sg<0?-.28:20.28),60,.05,.03,C.led));merLed(()=>box(g,X(BX/2),SEA+.45,Z(sg<0?.535:19.465),BX,.05,.03,C.led))}}
    /* the bow: built from 1 m chords along the curved plan (MER.hw). Below the deck the stem rakes forward (an axe bow): each hull band
       reaches a little further forward the lower it sits, and the lower bands are drawn in (flare) like the straight hull */
    {const n=22,BANDS=[[SEA,SEA+.45,.8,C.gun],[SEA+.45,SEA+1.4,.45,C.hull],[SEA+1.4,0,.2,C.hull],[0,L2,0,C.hull]];
      const side=(sg,ins,k)=>{const x=BX+(TIP-BX)*k/n;return[x,10+sg*(Math.max(0,bow(x)-ins)+.25)]};
      for(const[y0,y1,ins,c]of BANDS)for(const sg of[-1,1]){const P=[];for(let k=0;k<=n;k++)P.push(side(sg,ins,k));merChords(a,P,y0,y1,.3,c)}
      /* LED waterline round the bow */
      for(const sg of[-1,1]){const P=[];for(let k=0;k<=n;k++){const q=side(sg,.8,k);q[1]+=sg*.02;P.push(q)}merLed(()=>merChords(g,P,SEA+.43,SEA+.48,.03,C.led,1))}
      /* the stem: a blade raked forward toward the waterline (an axe bow), in thin slices so its edge reads as one line */
      const RAKE=2.2,NS=32;for(let k=0;k<NS;k++){const y0=SEA+(L2-SEA)*k/NS,y1=SEA+(L2-SEA)*(k+1)/NS,f=1-(k+.5)/NS,tip=TIP+.25+RAKE*f,c=y1<=SEA+.46?C.gun:C.hull;
        for(const sg of[-1,1])merChords(a,[[TIP-2.2,10+sg*(bow(TIP-2.2)+.2)],[tip,10]],y0,y1,.22,c)}
      /* the LED line follows the stem down */
      for(const sg of[-1,1])merLed(()=>merChords(g,[[TIP-.2,10+sg*.22],[TIP+.25+RAKE*(1-.5/32)+.02,10+sg*.03]],SEA+.43,SEA+.48,.03,C.led,1))}
    /* the transom, with the beach club and garage doors */
    V(-.3,0,0,4,SEA,L2+1.1,C.hull);V(-.3,9,0,11,SEA,L2+1.1,C.hull);V(-.3,17,0,20,SEA,L2+1.1,C.hull);V(-.3,4,0,9,2.6,L2+1.1,C.hull);V(-.3,11,0,17,2.8,L2+1.1,C.hull);V(-.3,4,0,17,SEA,-.05,C.hull);
    /* window bands outside the superstructure, overhangs */
    /* window bands, broken at every side door (a band across a doorway reads as a window you can walk through) */
    for(const z of[1.96,17.9])for(const[y,x0,x1,ds]of[[L2,13.5,77,[20,30,40,50,57,66,75]],[L3,18.5,76.5,[22,36,45,52,60,67,74]]]){let u=x0;for(const dc of[...ds,1e9]){const e=Math.min(dc-1.15,x1);if(e-u>.3)V(u,z,e,z+.04,y+.9,y+2.3,C.glass);u=dc+1.15;if(u>=x1)break}}
    
  }finally{BEVEL_ON=true}
  /* swim platform at the waterline; steps up into the beach club and the garage */
  S(-4.5,1.5,0,18.5,SEA,SEA+.5,C.teak);ST(-3,4.5,0,8.5,SEA+.5,0,'e',C.teak);ST(-3,12,0,16,SEA+.5,0,'e',C.teak);
  V(.4,9.8,.6,10.2,L2,L2+3.2,C.rail);V(.6,9.95,2,10.05,L2+2.4,L2+3.1,[.6,.15,.15]);/* flagstaff on the stern */

  /* ======== LOWER DECK (y 0) ======== */
  S(0,0,BX,1,0,L2,C.hull);S(0,19,BX,20,0,L2,C.hull);
  /* the bow is solid under the foredeck: 0.5 m slices out to the hull line at each slice's wider end, so there is never a gap at the edge.
     Colliders only; what you see is the hull (chords) and the teak foredeck laid below */
  for(let x=BX;x<TIP-1e-6;x+=.5){const w=bow(x)+.05;COLL.push({x0:X(x),x1:X(Math.min(TIP,x+.5)),y0:0,y1:L2,z0:Z(10-w),z1:Z(10+w)})}
  /* beach club (spawn A): a bar, a gym corner, steps up to the aft deck */
  ROOM(0,1,11,10,0,L2,[['w',6.5,4,0,2.6],['e',5,2,0,2.4],['s',6,2,0,2.4]],C.beach);FL(.3,1.3,10.7,9.7,0,C.beach);
  S(2,7.6,5,8.8,0,1.1,C.wood);S(8,6.5,10.4,7.3,0,.6,C.dark);ST(6,1.9,10.6,3.7,0,L2,'e',C.teak);
  /* tender garage: the tender and a jet ski, steps up to the aft deck */
  ROOM(0,10,11,19,0,L2,[['w',14,6,0,2.8],['n',6,2,0,2.4],['e',15,2,0,2.4]],C.crewW);FL(.3,10.3,10.7,18.7,0,C.crew);
  S(2,11.6,8,14.4,0,1.4,C.hull);S(2.5,12,7.5,14,1.4,1.8,C.steel);S(2,15.6,4.4,17,0,.9,[.6,.15,.15]);ST(6,16.3,10.6,18.1,0,L2,'e',C.teak);
  /* ENGINE ROOM: two engines, tight walkways, a raised catwalk between them, a control room, pipework */
  ROOM(11,1,33,19,0,L2,[['w',5,2,0,2.4],['w',15,2,0,2.4],['e',10,2,0,2.4]],C.engW);FL(11.3,1.3,32.7,18.7,0,C.eng);
  for(const[z0,z1]of[[3,6.6],[13.4,17]]){S(15,z0,27.5,z1,0,2.2,C.dark);V(16,z0+.3,26.5,z1-.3,2.2,2.6,C.engW);for(const x of[17,21,25])V(x,z0+.6,x+.6,z0+1.4,2.6,3.1,C.pipe)}
  S(15,8.8,27.5,11.2,.9,1.1,C.steel);ST(12.5,8.8,15,11.2,0,.9,'e',C.steel);ST(27.5,8.8,30,11.2,0,.9,'w',C.steel);RAIL(15,8.8,27.5,8.95,1.1,1,C.steel);RAIL(15,11.05,27.5,11.2,1.1,1,C.steel);
  ROOM(29.5,1.3,32.7,6.5,0,2.6,[['w',4,2,0,2.2]],C.gl,.12);S(30,1.6,32.4,2.4,0,1,C.dark);
  for(const z of[2,18])V(11,z-.25,33,z+.25,2.8,3.05,C.pipe);
  /* crew: mess and laundry to starboard (the crew stair up is in the laundry), stores and crew cabins to port, the corridor between */
  ROOM(33,1,39.5,9,0,L2,[['s',36,2,0,2.2]],C.crewW);FL(33.3,1.3,39.2,8.7,0,C.crew);for(const z of[2.6,5])S(34.2,z,38,z+1.2,0,.8,C.wood);
  ROOM(39.5,1,46,9,0,L2,[['s',43,2,0,2.2]],C.crewW);FL(39.8,1.3,45.7,8.7,0,C.crew);S(40,6.5,42,8.6,0,1,C.steel);ST(41,3,45.7,5,0,L2,'e',C.steel);
  ROOM(33,11,39.5,19,0,L2,[['n',36,2,0,2.2]],C.crewW);FL(33.3,11.3,39.2,18.7,0,C.crew);for(const z of[14,17])S(34,z,38.5,z+.8,0,2,C.steel);
  ROOM(39.5,11,46,19,0,L2,[['n',43,2,0,2.2]],C.crewW);FL(39.8,11.3,45.7,18.7,0,C.crew);S(40,16.5,45.5,18.6,0,.6,C.sofa);S(40,16.5,45.5,18.6,1.5,1.7,C.sofa);
  FL(33,9,46,11,0,C.crew);
  /* guest lobby (the main stair starts here), guest cabins each with an en-suite, the guest corridor */
  ROOM(46,1,54,19,0,L2,[['w',10,2,0,2.4],['e',10,2,0,2.4]],C.guestW);FL(46.3,1.3,53.7,18.7,0,C.lobby);ST(47.5,14.5,52.5,16.5,0,L2,'e',C.wood);S(47.5,14.2,52.5,14.5,0,1,C.guestW);
  for(const[x0,x1,z0,z1,side,dz]of[[54,61,1,9,'s',1],[61,68,1,9,'s',1],[54,61,11,19,'n',-1],[61,68,11,19,'n',-1]]){const cx=Math.floor((x0+x1)/2);ROOM(x0,z0,x1,z1,0,L2,[[side,cx,2,0,2.2]],C.guestW);FL(x0+.3,z0+.3,x1-.3,z1-.3,0,C.guest);
    const bz=dz>0?z0+.3:z1-3.3;ROOM(x1-3,bz,x1-.3,bz+3,0,2.6,[['w',bz+1.5,1.2,0,2.1]],C.cream);S(x0+.6,dz>0?z0+1:z1-4.2,x0+2.6,dz>0?z0+4.2:z1-1,0,.6,C.cream)}
  FL(54,9,68,11,0,C.lobby);
  /* chain locker: anchor chain, and the ladder up to the forward vestibule */
  ROOM(68,1,BX,19,0,L2,[['w',10,2,0,2.4]],C.engW);FL(68.3,1.3,BX-.3,18.7,0,C.eng);S(70,3,74,6.5,0,1,C.dark);S(70,13.5,74,17,0,1,C.dark);ST(72,9,77,11,0,L2,'e',C.steel);
  for(const[x,z]of[[6,5],[6,14],[22,10],[22,2],[36,5],[43,15],[50,10],[57.5,5],[64.5,15],[61,10],[73,10]])lamp(x,3,z);

  /* ======== MAIN DECK (y 3.4) ======== */
  SL(0,0,BX,20,L2,[[6,1.9,10.6,3.7],[6,16.3,10.6,18.1],[41,3,45.7,5],[47.5,14.5,52.5,16.5],[72,9,77,11]],C.teak2,C.teak);
  /* deck edge: white bulwark (side decks), a steel rail across the open aft deck */
  RAIL(13,0,BX,.2,L2,1.05,C.hull);RAIL(13,19.8,BX,20,L2,1.05,C.hull);
  /* the foredeck bulwark: one continuous wall following the curve. Collision is 0.5 m slices from the outer hull line to 0.35 m inside the
     narrower end (overlapping, no gaps, can't be climbed); what you see are 1 m chords. It rises toward the stem */
  {const rise=x=>.55*Math.pow((x-BX)/(TIP-BX),2),top=x=>L2+1.05+rise(x);
    for(let x=BX;x<TIP-1e-6;x+=.5){const x1=Math.min(TIP,x+.5),wo=bow(x)+.25,wi=Math.max(0,bow(x1)-.35);
      for(const sg of[-1,1]){const za=10+sg*wo,zb=10+sg*wi;COLL.push({x0:X(x),x1:X(x1),y0:L2,y1:top(x1),z0:Z(Math.min(za,zb)),z1:Z(Math.max(za,zb)),noMantle:1})}
      /* teak foredeck, inside the bulwark */
      const wd=Math.max(0,bow(x1)-.3);if(wd>.05)V0(x,10-wd,x1,10+wd,L2-.04,L2,C.teak2,C.teak)}
    /* no edge bevel on the chords: they're one smooth wall, not panels */
    BEVEL_ON=false;try{for(const sg of[-1,1]){const Q=[],Qc=[];for(let k=0;k<=22;k++){const x=BX+k;Q.push([x,10+sg*(bow(x)+.25)]);Qc.push([x,10+sg*(bow(x)+.1)])}
      /* outside face (hull white, to the sheer), inside face (lighter, from the deck), a chrome cap and a cyan LED line under it */
      for(let k=0;k<22;k++){const x=BX+k+.5,y1=top(x);merChords(a,[Q[k],Q[k+1]],L2-.3,y1,.35,C.hull);merChords(a,[Qc[k],Qc[k+1]],y1,y1+.05,.4,P.chrome,1);merLed(()=>merChords(g,[Q[k],Q[k+1]].map(q=>[q[0],q[1]+sg*.02]),y1-.16,y1-.12,.03,C.led,1))}}}finally{BEVEL_ON=true}}
  /* the superstructure's outer walls, with doors onto the side decks */
  ZW(2,13,77.5,L2,L3,[[20,2],[30,2],[40,2],[50,2],[57,2],[66,2],[75,2]],C.hull);ZW(17.6,13,77.5,L2,L3,[[20,2],[30,2],[40,2],[50,2],[57,2],[66,2],[75,2]],C.hull);
  /* aft deck: outdoor dining; stairs up to the upper aft deck on both sides */
  S(3,8,9,12,L2,L2+.8,C.wood);ST(2,.4,10,1.8,L2,L3,'e',C.teak);ST(2,18.2,10,19.6,L2,L3,'e',C.teak);
  /* main salon (contested): glass doors aft, sofas, piano, bar */
  XW(13,2.3,17.7,L2,L3,[[10,8]],C.gl);FL(13.3,2.3,35,17.7,L2,C.salon);
  for(const[x0,z0,x1,z1,h]of[[17,4,23,5.2,.8],[26,4,32,5.2,.8],[20,8.6,24,11.4,.5],[27,13,31,15.6,.8],[15.5,14,18.5,16.5,1.1],[31,8,34,12,1.1]])S(x0,z0,x1,z1,L2,L2+h,h>1?C.wood:C.sofa);
  /* dining room */
  XW(35,2.3,17.7,L2,L3,[[10,2]],C.salonW);FL(35.3,2.3,46,17.7,L2,C.wood);S(37,8,44,12,L2,L2+.8,C.wood);S(41.2,16.2,44.5,17.4,L2,L2+1,C.wood);
  /* main lobby: the stair up to the upper deck, the stair down from the guest lobby */
  XW(46,2.3,17.7,L2,L3,[[10,2]],C.lobby);FL(46.3,2.3,54,17.7,L2,C.lobby);ST(49,3.5,54,5.5,L2,L3,'e',C.wood);S(49,5.5,54,5.8,L2,L2+1,C.lobby);S(47.5,14.2,52.5,14.5,L2,L2+1,C.lobby);
  /* galley (steel) and pantry: rooms in the room */
  XW(54,2.3,17.7,L2,L3,[[7,2],[13,2]],C.galley);ZW(10,54.3,61.5,L2,L3,[[58,2]],C.galley);FL(54.3,2.3,61.5,17.7,L2,C.galley);
  S(58.2,2.6,61.2,3.6,L2,L2+1,C.steel);S(56.5,6,59.5,8,L2,L2+1,C.steel);S(58.2,15.8,61.2,16.8,L2,L2+2,C.steel);S(59,10.4,61.2,11.4,L2,L2+2,C.steel);
  /* owner's suite: bedroom, study, bathroom; windows forward */
  XW(61.5,2.3,17.7,L2,L3,[[7,2],[13,2]],C.suiteW);ZW(11.7,61.8,72,L2,L3,[[67,2]],C.suiteW);FL(61.8,2.3,72,17.7,L2,C.suite);
  S(63,4,67,8,L2,L2+.6,C.cream);S(63,14,66,15.4,L2,L2+.8,C.wood);ROOM(68,2.6,71.7,6,L2,L2+2.6,[['w',4.3,1.2,L2,2.1]],C.cream);
  /* forward vestibule (the chain locker ladder comes up here), door out to the foredeck */
  XW(72,2.3,17.7,L2,L3,[[10,2]],C.suiteW);FL(72.3,2.3,77.5,17.7,L2,C.lobby);XW(77.5,2,18,L2,L3,[[10,2]],C.hull);
  /* foredeck (spawn B): sunpad, anchor windlasses and chain, bollards; a stair up to the bridge front */
  S(82,6.5,87,10,L2,L2+1.15,C.gun,C.cream);/* raised sunpad: cover in the middle of the foredeck */for(const z of[7.5,12.5])S(91,z-.6,92.4,z+.6,L2,L2+.9,C.dark);for(const z of[7.5,12.5]){let xe=92.4;while(bow(xe+.1)-.55>Math.abs(z-10))xe+=.1;V(92.4,z-.12,xe,z+.12,L2,L2+.06,C.dark);V(xe-.3,z-.25,xe+.05,z+.25,L2,L2+.22,C.steel)}/* chains run to hawse fittings inside the bulwark */
  for(const[x,z]of[[80,2],[80,17.4],[88,4.4],[88,15]])S(x,z,x+.6,z+.6,L2,L2+.6,C.steel);ST(80,12,86,14.5,L2,L3,'w',C.teak);

  /* ======== LAYOUT PASS: lane breakers on the side decks, cover for spawn B ========
     storage pods 2 m tall, gunmetal with an LED line, that can't be climbed */
  const POD=[];const pod=(x0,z0,x1,z1,y,h)=>{S0(x0,z0,x1,z1,y,y+h,C.gun,C.gun);COLL[COLL.length-1].noMantle=1;POD.push([x0,z0,x1,z1,y,h])};
  /* rail side only: the side decks are one nav cell wide (bots walk the line 0.5 m off the wall), so a pod against the wall would cut them off.
     Pods every 10-15 m, between the doors, give hard cover all the way along */
  for(const xa of[23.2,33.4,44.2,61.2,69.2])pod(xa,.2,xa+1.6,.95,L2,2);
  for(const xa of[25.6,36.8,52.2,59.6,70.4])pod(xa,19.05,xa+1.6,19.8,L2,2);/* 19.05: a float edge at exactly 19 cuts the lane cell */
  /* upper deck side walkways, x 18-61 */
  for(const xa of[27,39,55.5])pod(xa,.2,xa+1.4,.95,L3,2);
  for(const xa of[30,47.2,56])pod(xa,19.05,xa+1.4,19.8,L3,2);
  /* spawn B: pods where the side decks open onto the foredeck, shielding the spawns from fire along the bulwarks */
  pod(79.2,2.6,80.4,3.7,L2,1.3);pod(79.2,16.3,80.4,17.4,L2,1.3);/* inboard of the edge lane (bots walk 1.5 m in from the bulwark) */
  /* sun deck: two planters break up the open roof */
  S0(29.5,8.6,31,11.4,L4,L4+1.1,C.gun,P.plant);S0(52,10,53.5,12,L4,L4+1.1,C.gun,P.plant);

  /* ======== UPPER DECK (y 6.8) ======== */
  SL(0,0,80,20,L3,[[2,.4,10,1.8],[2,18.2,10,19.6],[49,3.5,54,5.5]],C.teak2,C.teak);
  RAIL(0,0,61,.2,L3,1.05,C.hull);RAIL(73,0,80,.2,L3,1.05,C.hull);RAIL(0,19.8,61,20,L3,1.05,C.hull);RAIL(73,19.8,80,20,L3,1.05,C.hull);RAIL(79.8,.2,80,12,L3,1.75,C.glass);RAIL(79.8,14.5,80,19.8,L3,1.75,C.glass);/* a tinted screen at the bridge front: spawn B can't be shot from above (only through the stair opening) */
  ZW(2,18,77,L3,L4,[[22,2],[36,2],[45,2],[52,2],[67,2],[74,2]],C.hull);ZW(17.6,18,77,L3,L4,[[22,2],[36,2],[45,2],[52,2],[60,2],[67,2],[74,2]],C.hull);
  /* upper aft deck: outdoor bar and lounge; a stair up to the sun deck */
  S(3,13,8,15,L3,L3+1.1,C.wood);S(10,4,15,5.2,L3,L3+.8,C.sofa);ST(5,9,11.5,11,L3,L4,'e',C.teak);
  /* sky lounge (contested): glass doors aft, a cinema screen, sofas, a bar */
  XW(18,2.3,17.7,L3,L4,[[10,8]],C.gl);FL(18.3,2.3,41,17.7,L3,C.sky);
  V(40.6,5,40.95,15,L3+.8,L3+2.6,[.05,.05,.07]);for(const[x0,z0,x1,z1,h]of[[22,5,30,6.2,.8],[22,13.8,30,15,.8],[33,3.5,39,4.7,1.1],[25,8.6,29,11.4,.5]])S(x0,z0,x1,z1,L3,L3+h,h>1?C.wood:C.sofa);
  /* captain's cabin */
  XW(41,2.3,17.7,L3,L4,[[10,2]],C.skyW);FL(41.3,2.3,49,17.7,L3,C.suite);S(42.5,13,46.5,16.5,L3,L3+.6,C.cream);S(46,3.5,48.5,5,L3,L3+.8,C.wood);
  /* upper lobby: the stair from the main lobby arrives, the stair up to the sun deck */
  XW(49,2.3,17.7,L3,L4,[[10,2]],C.lobby);FL(49.3,2.3,56.5,17.7,L3,C.lobby);ST(51.5,14.5,56.2,16.5,L3,L4,'w',C.wood);S(51.5,14.2,56.2,14.5,L3,L3+1,C.lobby);
  /* the bridge: helm, chart table, a radio room; wings out over the sides; windows forward onto the bridge front */
  XW(56.5,2.3,17.7,L3,L4,[[10,2]],C.bridgeW);FL(56.8,2.3,77,17.7,L3,C.bridge);XW(77,2,18,L3,L4,[[10,2]],C.hull);
  for(const[z0,z1]of[[3,8.5],[11.5,17]])V(77.3,z0,77.34,z1,L3+1,L3+2.4,C.glass);
  S(73,6.5,75.5,8.8,L3,L3+1.1,C.wood);S(73,11.2,75.5,13.5,L3,L3+1.1,C.wood);S(64,13,68,15.5,L3,L3+1,C.wood);ROOM(57,2.6,61.5,6.8,L3,L3+2.6,[['e',4.7,2,L3,2.1]],C.bridgeW);
  for(const sg of[-1,1]){const z0=sg<0?-1.8:20,z1=sg<0?0:21.8;S(61,z0,73,z1,L3-.3,L3,C.teak);RAIL(61,sg<0?-1.8:21.6,73,sg<0?-1.6:21.8,L3,1.05,C.hull);RAIL(61,z0,61.2,z1+(sg<0?.2:0),L3,1.05,C.hull);RAIL(72.8,z0,73,z1,L3,1.05,C.hull)}
  SL(56.5,2,77.3,18,L4,[],C.hull,C.hull);

  /* ======== SUN DECK (y 10.2) ======== */
  SL(11.5,2,56.5,18,L4,[[51.5,14.5,56.2,16.5]],C.teak2,C.teak);
  RAIL(11.5,2,56.5,2.2,L4,1.05,C.rail);RAIL(11.5,17.8,56.5,18,L4,1.05,C.rail);RAIL(11.5,2.2,11.7,9,L4,1.05,C.rail);RAIL(11.5,11,11.7,17.8,L4,1.05,C.rail);RAIL(56.3,2.2,56.5,14.5,L4,1.05,C.rail);
  S(14,4,19,9,L4,L4+.8,C.hull);V(14.4,4.4,18.6,8.6,L4+.8,L4+.82,C.water);S(22,3,27,4.2,L4,L4+1.1,C.wood);for(const z of[12,14.5])S(22,z,30,z+1.5,L4,L4+.45,C.cream);
  S(34.5,2.2,37.5,3.2,L4,L4+3.4,C.gun);S(34.5,16.8,37.5,17.8,L4,L4+3.4,C.gun);V(34.5,2.2,37.5,17.8,L4+3.4,L4+3.9,C.gun);V(35.5,9.4,36.5,10.6,L4+3.9,L4+4.6,C.steel);
  ROOM(40,4,50,16,L4,L4+2.8,[['w',10,2,L4,2.2],['e',8,2,L4,2.2]],C.glass,.12);FL(40.12,4.12,49.88,15.88,L4,C.galley);for(const[x,z]of[[42,6],[42,12.5],[46,6],[46,12.5]])S(x,z,x+1.6,z+1.2,L4,L4+1.2,C.dark);
  SL(39.8,3.8,50.2,16.2,L4+2.8,[],C.hull,C.hull);
  /* lamps */
  for(const[x,z]of[[20,10],[30,6],[40,10],[50,10],[58,6],[67,10],[75,10]])lamp(x,L3-.4,z);for(const[x,z]of[[25,10],[34,6],[45,10],[53,10],[63,10],[70,6]])lamp(x,L4-.4,z);
  for(const x of[20,35,50,65])lamp(x,L3-.4,1);for(const x of[20,35,50,65])lamp(x,L3-.4,19);

  PROPS=true;
  /* ======== ART PASS: surfaces, props that say what each room is for, exterior detail, the horizon ======== */
  {const E=(c,k=1)=>c.map(v=>v*k);/* emissive colours: anything brighter than ~2.5 in total glows */
    const lamp2=(x,y,z,c=[2,1.7,1.25])=>{glow(x,y,z,.35,c);LAMPS.push([X(x),y,Z(z),.35])};
    /* interior light: a warm cove strip along both long walls of every lit room, recessed downlights down the corridors and lobbies, under-step lights on the stairs */
    const COVE=[2.2,1.8,1.2],cove=(x0,x1,z,y)=>V(x0,z,x1,z+.08,y-.26,y-.16,COVE);
    for(const[x0,x1,za,zb,y]of[[13.6,34.6,2.4,17.5,L3-.3],[35.6,45.6,2.4,17.5,L3-.3],[62,71.6,2.4,17.5,L3-.3],[18.6,40.6,2.4,17.5,L4-.3],[41.6,48.6,2.4,17.5,L4-.3],[57.2,72.8,2.4,17.5,L4-.3],
      [.4,10.6,1.2,9.6,L2-.3],[46.4,53.6,1.2,18.6,L2-.3],[33.4,45.6,1.2,8.6,L2-.3]])for(const z of[za,zb])cove(x0,x1,z,y);
    for(const[x,z,y]of[[36,10,L2-.25],[42,10,L2-.25],[58,10,L2-.25],[64,10,L2-.25],[50,4,L2-.25],[50,10,L2-.25],[50,12,L2-.25],[73,6,L2-.25],[73,14,L2-.25],[20,10,L2-.25],[26,10,L2-.25],
      [5,5,L2-.25],[5,15,L2-.25],[52,10,L3-.25],[75,10,L3-.25],[57,5,L3-.25],[45,10,L4-.25],[45,6,L4-.25],[45,14,L4-.25],[22,4.5,L3-.25],[22,15.5,L3-.25],[30,10,L3-.25]])V(x-.18,z-.18,x+.18,z+.18,y-.22,y-.19,[2.2,2,1.7]);
    /* daylight through the windows: bright panels on the inside of the long outer walls, between the side doors */
    const DAY=[1.08,1.2,1.32];MATMAP.set(DAY,0);
    for(const[y,x0,x1,doors]of[[L2,13.6,77,[20,30,40,50,57,66,75]],[L3,18.6,76.6,[22,36,45,52,60,67,74]]])for(const[z,d]of[[2.36,.03],[17.54,-.03]]){
      let u=x0;for(const dc of[...doors,1e9]){const e=Math.min(dc-1.3,x1);if(e-u>.6)V(u,Math.min(z,z+d),e,Math.max(z,z+d),y+1,y+2.2,DAY);u=dc+1.3;if(u>x1)break}}
    /* wainscot: lacquered panelling to 1 m with a dark skirting, along the salon, dining room, sky lounge and owner's suite walls */
    const SKIRT=[.16,.12,.1];MATMAP.set(SKIRT,24);
    const DOORS={[L2]:[20,30,40,50,57,66,75],[L3]:[22,36,45,52,60,67,74]};
    for(const[y,xa,xb]of[[L2,13.6,46],[L2,62,72],[L3,18.6,41]])for(const[z0,z1]of[[2.3,2.36],[17.54,17.6]]){let u=xa;for(const dc of[...DOORS[y],1e9]){const e=Math.min(dc-1.05,xb);if(e-u>.3){V(u,z0,e,z1,y,y+.95,C.wood);V(u,z0-.025,e,z1+.025,y,y+.12,SKIRT);V(u,z0-.025,e,z1+.025,y+.95,y+1,P.brass)}u=Math.max(u,dc+1.05);if(u>=xb)break}}
    MATMAP.set(C.beach,20);
    /* ======== THE STERN ======== */
    /* glass balustrades: a solid 30 cm rail you can't slip through, glass panels, a teak cap rail and chrome posts */
    const RG=[.62,.8,.86];MATMAP.set(RG,25);const CAP=[.6,.46,.3];MATMAP.set(CAP,23);
    const GRAIL=(x0,z0,x1,z1,y,h)=>{h=h||1.15;S0(x0,z0,x1,z1,y,y+h,RG);V0(x0-.03,z0-.03,x1+.03,z1+.03,y+h,y+h+.06,CAP);
      const L=Math.max(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.6));for(let i=0;i<=n;i++){const f=i/n;if(x1-x0>=z1-z0){const x=Math.min(x1-.08,Math.max(x0,x0+(x1-x0)*f-.04));V0(x,z0-.04,x+.08,z1+.04,y,y+h,P.chrome)}else{const z=Math.min(z1-.08,Math.max(z0,z0+(z1-z0)*f-.04));V0(x0-.04,z,x1+.04,z+.08,y,y+h,P.chrome)}}};
    /* aft deck: across the transom, along both sides, and climbing beside both stairs up to the upper aft deck */
    GRAIL(0,.3,.3,19.7,L2);GRAIL(0,0,2,.3,L2);GRAIL(0,19.7,2,20,L2);GRAIL(10,0,13,.3,L2);GRAIL(10,19.7,13,20,L2);
    /* beside both aft stairs: one full-height glass screen (deck to above head height at the top), flat-topped so it can't be climbed like steps */
    for(const[z0,z1]of[[.1,.4],[19.6,19.9]]){S0(2,z0,10,z1,L2,L3+1.15,RG);V0(1.97,z0-.03,10.03,z1+.03,L3+1.15,L3+1.21,CAP);for(const x of[2,4,6,8,9.92])V0(x,z0-.04,x+.08,z1+.04,L2,L3+1.15,P.chrome)}
    /* upper aft deck: across the stern */
    GRAIL(0,.2,.3,19.8,L3);
    /* the transom: a stainless frame round the beach club and garage openings, the garage door rolled up in its housing, a navy stripe that carries round from the hull */
    for(const[z0,z1,top]of[[4,9,2.6],[11,17,2.8]]){V0(-.42,z0-.12,-.3,z0,-.05,top+.12,P.chrome);V0(-.42,z1,-.3,z1+.12,-.05,top+.12,P.chrome);V0(-.42,z0-.12,-.3,z1+.12,top,top+.12,P.chrome)}
    V0(-.75,11,-.3,17,2.55,2.8,C.steel);for(const z of[11.6,13.1,14.6,16.1])V0(-.76,z,-.74,z+.05,2.58,2.78,C.dark);
    for(const[z0,z1]of[[0,3.88],[9.12,10.88],[17.12,20]])V0(-.33,z0,-.3,z1,1.5,1.75,C.navy);
    /* the name across the stern in brass: MERIDIAN */
    {const F={M:['10001','11011','10101','10001','10001'],E:['11111','10000','11110','10000','11111'],R:['11110','10001','11110','10100','10010'],I:['11111','00100','00100','00100','11111'],
      D:['11110','10001','10001','10001','11110'],A:['01110','10001','11111','10001','10001'],N:['10001','11001','10101','10011','10001']};
      const px=.09,word='MERIDIAN',W=word.length*5*px+(word.length-1)*.18;let z=10-W/2;/* read from behind the stern, so the word runs toward +z */
      for(const ch of word){const g=F[ch];for(let r=0;r<5;r++)for(let c=0;c<5;c++)if(g[r][c]==='1'){const zc=z+c*px;V0(-.37,zc,-.34,zc+px,L2+2.02-r*px-px,L2+2.02-r*px,P.brass)}z+=5*px+.18}}
    /* swim platform: chrome edge, a boarding ladder into the water, underwater lights glowing along the hull */
    V0(-4.56,1.5,-4.5,18.5,SEA+.38,SEA+.5,P.chrome);V0(-4.5,1.44,0,1.5,SEA+.38,SEA+.5,P.chrome);V0(-4.5,18.5,0,18.56,SEA+.38,SEA+.5,P.chrome);
    for(const z of[9.6,10.4])V0(-4.62,z-.03,-4.56,z+.03,SEA-.6,SEA+1.4,P.chrome);for(let k=0;k<4;k++)V0(-4.62,9.6,-4.56,10.4,SEA-.4+k*.35,SEA-.36+k*.35,P.chrome);
    for(const z of[2.5,6,10,14,17.5])V0(-4.58,z-.6,-4.55,z+.6,SEA+.06,SEA+.16,[.5,1.7,2.4]);
    /* transom lights and two teak loungers tucked against the aft deck bulwark corners, stern lights each side */
    for(const z of[2.4,17.6])V0(-.36,z-.15,-.33,z+.15,L2+.5,L2+.62,[2.2,2,1.7]);
    /* engine room: cold work lights over the engines; the beach club: underwater-blue glow across the transom doors */
    for(const x of[16,21,26])for(const z of[5,15])V(x-.6,z-.08,x+.6,z+.08,L2-.52,L2-.47,[1.5,1.8,2]);V(.06,4.6,.1,8.4,.05,.12,[.5,1.6,2.2]);V(.06,11.2,.1,16.8,.05,.12,[.5,1.6,2.2]);
    /* ---- exterior: stainless top rails, stanchions on the open aft deck, life rings, navigation lights, the name band, an anchor, radar domes ---- */
    /* ---- futuristic exterior: every deck edge gets a gunmetal fascia with a cyan LED line under it; LED lines under the rail caps ---- */
    {const fas=(x0,z0,x1,z1,y)=>{V(x0,z0,x1,z1,y-.34,y+.005,C.gun);const ax=x1-x0>z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,o=.025;
        if(ax){const zl=z0<10?z0-o:z1+o;merLed(()=>box(g,X(cx),y-.38,Z(zl),x1-x0,.04,.03,C.led))}else{const xl=x0<40?x0-o:x1+o;merLed(()=>box(g,X(xl),y-.38,Z(cz),.03,.04,z1-z0,C.led))}};
      /* upper deck slab (overhangs the main deck side decks), its front edge; sun deck; bridge roof; sky gym roof */
      fas(0,-.05,80,0,L3);fas(0,20,80,20.05,L3);fas(80,0,80.05,20,L3);
      fas(11.5,1.95,56.5,2,L4);fas(11.5,18,56.5,18.05,L4);fas(56.5,1.95,77.3,2,L4);fas(56.5,18,77.3,18.05,L4);fas(77.3,2,77.35,18,L4);fas(11.45,2,11.5,18,L4);
      fas(39.8,3.75,50.2,3.8,L4+2.8);fas(39.8,16.2,50.2,16.25,L4+2.8);
      /* under the rail caps on the main deck bulwark (meets the foredeck line) and the upper deck rails */
      for(const zl of[-.27,20.27])merLed(()=>box(g,X((13+BX)/2),L2+.89,Z(zl),BX-13,.04,.03,C.led));
      for(const[x0,x1]of[[0,61],[73,80]])for(const zl of[-.02,20.02])merLed(()=>box(g,X((x0+x1)/2),L3+.89,Z(zl),x1-x0,.04,.03,C.led));
      /* storage pods: an LED line round the top */
      for(const[x0,z0,x1,z1,y,h]of POD)merLed(()=>{box(g,X((x0+x1)/2),y+h-.12,Z(z0)-.02,x1-x0,.04,.03,C.led);box(g,X((x0+x1)/2),y+h-.12,Z(z1)+.02,x1-x0,.04,.03,C.led)});
      /* radar arch: LED along its top and down the legs */
      merLed(()=>box(g,X(36),L4+3.92,Z(10),.06,.03,15.6,C.led));for(const z of[2.18,17.82])merLed(()=>box(g,X(36),L4,Z(z),.06,3.4,.03,C.led));
      /* sky gym: lit frame lines on the tinted glass */
      for(const[x,z]of[[40,4],[50,4],[40,16],[50,16]])merLed(()=>box(g,X(x),L4,Z(z),.05,2.8,.05,C.led))}
    for(const[y,x0,x1]of[[L2+1.05,13,BX],[L3+1.05,0,61],[L3+1.05,73,80]])for(const z of[.02,19.82])V(x0,z,x1,z+.16,y,y+.06,P.chrome);
    
    for(const[x,z]of[[16,.2],[46,.2],[16,19.6],[46,19.6],[3,.2],[3,19.6]])V(x,z,x+.75,z+.2,L2+.3,L2+1.05,P.orange);
    V(60,-1.84,60.5,-1.8,L3+1.05,L3+1.35,P.navG);V(60,21.8,60.5,21.84,L3+1.05,L3+1.35,P.navR);glow(60.25,L3+1.2,-1.9,.25,[.4,2.2,.6]);glow(60.25,L3+1.2,21.9,.25,[2.4,.4,.3]);
    V(35.8,9.8,36.2,10.2,L4+4.6,L4+5,P.navW);glow(36,L4+4.8,10,.3,[1.8,1.8,1.7]);V(-.32,9.5,-.3,10.5,L2+.6,L2+.9,P.navW);glow(-.4,L2+.75,10,.25,[1.8,1.8,1.7]);
    V(-.34,5,-.31,15,L2+1.4,L2+2.2,C.navy);/* name band across the stern */
    /* (anchors stow flush in the hull: no pockets) */
    for(const z of[5,15]){V(33.6,z-.6,34.4,z+.6,L4+3.9,L4+4.7,C.hull);V(33.7,z-.5,34.3,z+.5,L4+4.7,L4+5.2,C.hull)}V(37.5,4,37.9,4.2,L4+3.9,L4+6.2,P.chrome);V(37.5,15.8,37.9,16,L4+3.9,L4+5.6,P.chrome);
    /* deck lights along the side decks and in the overhangs */
    for(let x=18;x<=72;x+=9){lamp2(x,L3-.5,1);lamp2(x,L3-.5,19)}
    /* ---- beach club: lounge chairs, a dive rack, a towel shelf, glass doors to the sea ---- */
    S(10.3,6.5,10.7,9.5,0,2,C.steel);for(const z of[7,8,9])V(10,z,10.3,z+.5,.6,1.7,P.black);
    V(2.4,7.8,4.6,8.6,1.1,1.15,P.linen);for(const x of[2.5,3.4])V(x,7.2,x+.5,7.6,1.1,1.6,P.chrome);

    /* garage: tender on a cradle, a jet ski, the overhead crane rail */
    V(1.5,11.4,8.5,11.6,0,.4,C.steel);V(1.5,14.4,8.5,14.6,0,.4,C.steel);V(1,13,11,13.2,2.85,2.95,P.yellow);V(5.4,12.9,5.6,13.3,2.4,2.85,C.steel);
    /* ---- engine room: yellow-black walkway edges, valves, a fuel tank, ladders, gauges ---- */
    for(const z of[8.8,11.14])for(let x=15;x<27.5;x+=1)V(x,z,x+.5,z+.06,1.1,1.12,(x|0)%2?P.yellow:P.black);
    for(const[z0,z1]of[[3,6.6],[13.4,17]])for(const x of[18,23])V(x,z0-.15,x+.5,z0,1.4,1.8,P.red);
    S(11.5,16.6,14,18.6,0,2.6,C.dark);for(const z of[17,17.9])V(14,z,14.05,z+.4,1.2,1.6,P.screen);
    for(const[x,z]of[[30.4,1.32],[31.4,1.32]])V(x,z,x+.5,z+.04,1.4,1.8,P.screen);
    /* ---- crew: bunks, washer stack, mess benches, a notice board ---- */
    for(const z of[2.4,4.8])V(34.2,z-.5,38,z-.2,0,.45,P.stool);S(42.4,1.3,45.6,2.2,0,2,P.steelT);for(const x of[43,44.5])V(x,2.2,x+.8,2.24,.9,1.5,P.black);
    V(33.32,4,33.34,7,1.4,2.2,P.art2);for(const z of[11.6,14])S(34,z,38.5,z+.6,0,2,C.steel);
    /* ---- guest lobby: a sculpture plinth, wall art; guest cabins: headboards, wardrobes ---- */
    V(49.5,6,50.5,7,0,1,P.pot);V(49.8,6.3,50.2,6.7,1,1.8,P.brass);V(46.32,3,46.34,6,1.2,2.2,P.art1);V(53.66,12,53.68,15,1.2,2.2,P.art3);
    for(const[x0,dz,z0,z1]of[[54,1,1,9],[61,1,1,9],[54,-1,11,19],[61,-1,11,19]]){const hz=dz>0?z0+.3:z1-.5;V(x0+.6,hz,x0+3.4,hz+.2,0,1.3,P.leather);S(x0+3.8,dz>0?z1-1.1:z0+.4,x0+5.8,dz>0?z1-.4:z0+1.1,0,2.1,C.wood)}
    /* ---- main salon: rugs, coffee tables, lamps, art, a bar with stools, a TV wall ---- */
    V(19,6,29,13,L2+.06,L2+.075,P.rugS);V(25.4,9.4,27.6,10.6,L2,L2+.45,C.wood);for(const[x,z]of[[16.5,4.4],[33,4.4],[16.5,16.6]]){V(x-.3,z-.3,x+.3,z+.3,L2,L2+.6,C.wood);V(x-.2,z-.2,x+.2,z+.2,L2+.6,L2+1.3,P.linen);glow(x,L2+1.05,z,.3,[1.6,1.3,.9])}
    for(const z of[8.4,10,11.6])V(30.2,z-.3,30.8,z+.3,L2,L2+.75,P.stool);V(34.93,4,35,8,L2+.6,L2+2.2,P.black);V(34.91,4.2,34.93,7.8,L2+.8,L2+2,P.screen);
    for(const[x,z0,a]of[[22,2.33,P.art1],[28,2.33,P.art2],[24,17.55,P.art3]])V(x-1.2,z0,x+1.2,z0+.03,L2+1.1,L2+2.3,a);
    V(13.6,3,14.6,4,L2,L2+.5,P.pot);V(13.8,3.2,14.4,3.8,L2+.5,L2+1.6,P.plant);V(13.6,16,14.6,17,L2,L2+.5,P.pot);V(13.8,16.2,14.4,16.8,L2+.5,L2+1.6,P.plant);
    /* dining: eight chairs, a chandelier, a sideboard with a mirror */
    for(const x of[38,40,42,43.5])for(const z of[7.4,12.6])V(x-.25,z-.25,x+.25,z+.25,L2,L2+.95,P.leather);V(40.5,9.8,41,10.2,L3-.6,L3,P.brass);lamp2(40.75,L3-.7,10,[2,1.6,1.1]);
    V(37,17.55,44,17.58,L2+1.3,L2+2.4,P.chrome);
    /* lobby: a brass stair rail, a console with flowers, a ceiling light */
    V(49,5.75,54,5.85,L2+1,L2+1.08,P.brass);S(47,8,48,12,L2,L2+.9,C.wood);V(47.2,9.6,47.8,10.4,L2+.9,L2+1.5,P.plant);lamp2(50,L3-.4,10);
    /* galley: upper cabinets, a hood, a hob; pantry fridge */
    V(58.2,2.32,61.2,2.9,L2+1.6,L2+2.3,C.steel);V(57,6.6,59,7.4,L2+2.1,L3,C.steel);V(57.3,6.7,58.7,7.3,L2+1,L2+1.02,P.black);S(59.5,16.8,61.2,17.6,L2,L2+2.2,P.chrome);
    /* owner's suite: headboard, bedside tables, wardrobe, desk and chair, bathroom vanity */
    V(62.8,4,63,8,L2,L2+1.4,P.leather);for(const z of[3.4,8.6])V(63,z-.3,63.6,z+.3,L2,L2+.55,C.wood);V(63.25,3.2,63.35,3.6,L2+.55,L2+1,P.linen);
    S(69.5,12.4,71.8,13.1,L2,L2+2.2,C.wood);V(66.3,15.4,66.9,16,L2,L2+.9,P.leather);V(63.2,14.3,63.4,15.1,L2+.8,L2+1.2,P.screen);S(68.4,4.6,71.4,5.7,L2,L2+.9,P.chrome);
    /* ---- foredeck: chain stoppers, a flagpole at the stem, deck hatch ---- */
    for(const z of[7.5,12.5])V(93,z-.3,93.6,z+.3,L2,L2+.35,C.dark);V(96,9.85,96.2,10.15,L2,L2+3,C.rail);V(84,15.5,86,17,L2,L2+.12,C.steel);
    /* ---- upper aft deck: stools at the bar, a planter, a teak table ---- */
    for(const x of[4,5.5,7])V(x-.25,12.4,x+.25,12.9,L3,L3+.75,P.stool);S(10,7,14,8.4,L3,L3+.7,C.wood);
    /* sky lounge: cinema seats, the screen lit, bar stools, a rug */
    V(40.6,5.2,40.62,14.8,L3+.9,L3+2.5,P.screen);V(21,7.5,30,12.5,L3+.06,L3+.075,P.rugK);for(const z of[7.6,9.4,11.2])S(31.5,z-.6,33,z+.6,L3,L3+.85,P.leather);
    for(const x of[34,36,38])V(x-.25,5,x+.25,5.5,L3,L3+.75,P.stool);lamp2(36,L4-.4,3.6,[1.4,1.2,1.6]);
    /* captain's cabin: a desk, a chart on the wall */
    V(48.9,12,48.94,15,L3+1,L3+2,P.art1);V(44,3,44.6,3.6,L3,L3+.9,P.leather);
    /* bridge: the helm, captain's chairs, screens across the console, a ship's wheel */
    for(const z of[7,8.1,11.9,13])V(73.1,z,73.2,z+.9,L3+1.1,L3+1.6,P.screen);V(75.4,6.6,75.5,13.4,L3+1.1,L3+1.5,P.screen);
    for(const z of[8.6,11.4])V(71,z-.4,71.8,z+.4,L3,L3+1.1,P.leather);S(73.5,9.7,74,10.3,L3,L3+1.1,C.wood);V(74,9.6,74.1,10.4,L3+1.1,L3+1.9,P.brass);for(const[x,z]of[[64.4,13.6],[66,13.6]])V(x,z,x+1,z+.2,L3+1,L3+1.02,P.linen);
    for(const[z0,z1]of[[3,8.5],[11.5,17]])lamp2(70,L4-.4,(z0+z1)/2,[1.6,1.4,1]);
    /* sun deck: umbrellas, towels on the loungers, the gym's equipment lit */
    for(const[x,z]of[[25,13.5],[29,13.5]]){V(x-.05,z-.05,x+.05,z+.05,L4+.45,L4+2.2,P.chrome);V(x-1.4,z-1.4,x+1.4,z+1.4,L4+2.2,L4+2.3,P.linen)}
    for(const z of[12.2,14.7])V(22.2,z,24,z+1.1,L4+.45,L4+.47,P.art1);for(const[x,z]of[[42.6,6.2],[46.6,6.2]])V(x,z,x+.4,z+.05,L4+1.2,L4+1.6,P.screen);
    /* ---- the horizon: a coastline, headlands, a few boats at anchor ---- */
    BEVEL_ON=false;try{/* headlands: stacked, narrowing layers so they read as hills, not blocks */
      const hill=(cx,cz,w,h,d,c)=>{for(let k=0;k<5;k++){const f=1-k*.19,y0=SEA+h*k/5,y1=SEA+h*(k+1)/5;V(cx-w*f/2,cz,cx+w*f/2,cz+d*(1-k*.12),y0,y1,c)}};
      for(let k=0;k<11;k++){const x=-300+k*62+((k*29)%17),h=16+((k*37)%11)*3,w=70+((k*13)%5)*14;hill(x,440+((k*17)%5)*12,w,h,40,k%2?P.coast:P.coast2)}
      for(let k=0;k<4;k++)hill(-200+k*120,-420-((k*23)%3)*20,90,10+k*3,30,P.coast2);
      for(const[x,z,l,sail]of[[-120,150,14,0],[160,120,20,0],[60,-170,10,1],[-60,-210,24,0],[220,-60,12,1]]){V(x,z,x+l,z+l*.28,SEA,SEA+l*.12,P.boat);V(x+l*.2,z+l*.05,x+l*.6,z+l*.23,SEA+l*.12,SEA+l*.22,P.boat);if(sail)V(x+l*.45,z+l*.12,x+l*.47,z+l*.16,SEA+l*.12,SEA+l*.9,P.sail)}}finally{BEVEL_ON=true}
  }
  layFloors();
  /* ---- spawns: A in the beach club and garage (and the aft deck), B on the foredeck; some mid-ship for FFA ---- */
  protoSpawns(K,[[2.5,3,.5],[3,6,.5],[9,6,.5],[9,12.5,.5],[5,16,.5],[9.5,15.5,.5],[4,5,L2+.5],[4,15,L2+.5],[11,10,L2+.5],
    [80,4.5,L2+.5],[80,15.5,L2+.5],[84,4.5,L2+.5],[84,15.5,L2+.5],[89,10,L2+.5],[88,6,L2+.5],[88,14,L2+.5],[93,10,L2+.5],
    [36,10,.5],[51,10,.5],[60,10,.5],[24,6,L2+.5],[40,5,L2+.5],[58,13,L2+.5],[67,9,L2+.5],[30,10,L3+.5],[45,10,L3+.5],[66,8,L3+.5],[25,10,L4+.5]]);
  ROAMS=[[25,10,18,12,L3,14],[66,10,18,12,L3,14],[24,10,18,12,L2,12],[66,7,8,8,L2,10],[22,10,14,2,1.1,12],[45,10,8,10,L4,12],[60,10,12,2,0,8]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  {const ol=[[0,0]];for(let x=BX;x<TIP;x+=1)ol.push([x,10-bow(x)]);ol.push([TIP,10]);for(let x=TIP-1;x>=BX;x-=1)ol.push([x,10+bow(x)]);ol.push([0,20]);MAPOL=ol.map(([x,z])=>[X(x),Z(z)])}
  /* ---- objectives: S&D attackers come from the stern; hardpoint: beach club > salon > sky gym > engine room > bridge ---- */
  bombSites(a,[{n:'A',x:X(22),z:Z(10),y:1.1,r:1.6},{n:'B',x:X(66),z:Z(8),y:L3,r:2}]);
  MAT=0;buildHills([{n:'BEACH CLUB',x:X(5.5),z:Z(5.5),w:9,d:6,y:0},{n:'MAIN SALON',x:X(24),z:Z(10),w:16,d:10,y:L2},{n:'SKY GYM',x:X(45),z:Z(10),w:8,d:10,y:L4},{n:'ENGINE ROOM',x:X(22),z:Z(10),w:13,d:2,y:1.1},{n:'BRIDGE',x:X(66),z:Z(10),w:14,d:10,y:L3}]);
  /* every rail or bulwark on the outside edge of the yacht (anything low within 0.6 m of open water) can't be climbed or vaulted, so no one goes overboard over it */
  for(const q of COLL){const h=q.y1-q.y0;if(h>1.6||q.y1<L2-.5)continue;const cx=(q.x0+q.x1)/2+50,cz=(q.z0+q.z1)/2+10,hw=(q.x1-q.x0)/2+.6,hd=(q.z1-q.z0)/2+.6;
    if(!merInHull(cx-50+hw,cz-10)||!merInHull(cx-50-hw,cz-10)||!merInHull(cx-50,cz-10+hd)||!merInHull(cx-50,cz-10-hd))q.noMantle=1}
  mountLamps(a,LAMPS);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
genMeridian=lightsRecord(genMeridian);
/* Meridian isn't ready for players: it only exists on preview builds (Vercel branch URLs have "-git-"), locally, or with ?wip */
const MERIDIAN_ON=/-git-|localhost|127\.0\.0\.1/.test(location.hostname)||new URLSearchParams(location.search).has('wip');
if(MERIDIAN_ON)PROTO_MAPS.meridian=genMeridian;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.meridian)ENVS.meridian=Object.assign({},ENVS.aegean,MER_SUNSET)}}
/* sunset: a low warm sun over the water, an orange horizon fading to dusky blue overhead, dimmer ambient so the yacht's lamps and LEDs read */
const MER_SUNSET={sky:[.98,.6,.4],zen:[.2,.24,.46],fog:[.74,.54,.5],sun:[1.55,.92,.52],halo:[1.25,.72,.42],cloud:1,fd:.0015,bloom:.24,lightK:1.15,amb:[.4,.36,.44],ssao:0,shaft:0,exp:.95};
/* the sun sits low for Meridian only (SUN is shared: every other map gets the usual sun back) */
let SUN_DEF=null;const SUN_MER=(()=>{const v=[.72,.2,-.66],l=Math.hypot(...v);return v.map(x=>x/l)})();
function merSun(on){if(!SUN_DEF)SUN_DEF=SUN.slice();SUN.splice(0,3,...(on?SUN_MER:SUN_DEF))}/* SUN is defined later in the build: only touched at run time */
{const ae=applyEnv;applyEnv=function(id){merSun(id==='meridian');return ae.apply(this,arguments)}}
if(MERIDIAN_ON)MAPS.meridian={n:'MERIDIAN',d:'Superyacht at sea (greybox). Beach club and engine room below, the salon and owner\'s suite, the sky lounge and bridge, a sun deck on top.',tags:['100 × 20 M','GREYBOX','FOUR DECKS']};

/* ---- overboard: land in the sea and you're put on the swim platform at the stern ---- */
{const _up=update;update=function(dt){_up(dt);if(MAPID!=='meridian'||state!=='play'||!me||me.dead)return;
  const onPlat=me.x<-50&&me.x>-54.2&&me.z>-7&&me.z<7;
  if(!me.overT&&me.y<MER.SEA+.4&&!merInHull(me.x,me.z)&&!onPlat){me.overT=T+2.5;pop('OVERBOARD · SWIMMING TO THE STERN','#4fd6e8')}
  if(me.overT){me.vx*=.85;me.vz*=.85;if(T>=me.overT){me.overT=0;me.x=-52.5;me.z=me.z>0?4:-4;me.y=MER.SEA+.6;me.vx=me.vz=me.vy=0;me.yaw=-Math.PI/2}}}}
