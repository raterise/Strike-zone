/* ================= MERIDIAN (M5.5 v3): an original superyacht map, laid out like a real yacht =================
   Plan: x from the stern (0) to the bow tip (100), z from starboard (0) to port (20); world = plan - (50,10).
   Four decks: lower (y 0, waterline: beach club, garage, engine room, crew, guests), main (y 3.4: aft deck, salon,
   dining, lobby, galley, owner's suite, foredeck), upper (y 6.8: aft deck, sky lounge, captain, bridge with wings)
   and a small sun deck (y 10.2: jacuzzi, bar, radar arch, sky gym). Side decks run both sides of the main and upper
   decks; a crew corridor runs down the lower deck. Each zone has its own colour so you know where you are.
   Fall overboard and you climb back up from the swim platform. See docs/plans/m5.5-meridian.md. */
const MER={L2:3.4,L3:6.8,L4:10.2,SEA:-2.2,TIP:100,BOX:78};if(typeof PLAYB!=='undefined')PLAYB.meridian=[52,12];
function merInHull(x,z){const px=x+50,pz=z+10;if(px<0||pz<0||pz>20)return false;if(px<=MER.BOX)return true;if(px>=MER.TIP)return false;return Math.abs(pz-10)<=10*(MER.TIP-px)/(MER.TIP-MER.BOX)}
function genMeridian(){MAP=56;seed=5505;PS=5505;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,50,10),{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}=K,L2=MER.L2,L3=MER.L3,L4=MER.L4,SEA=MER.SEA,TIP=MER.TIP,BX=MER.BOX;
  GROUNDF=(x,z)=>merInHull(x,z)?0:SEA;
  /* palette: white superstructure, teak decks, steel; one colour per interior zone */
  const C={hull:[.92,.93,.94],navy:[.1,.15,.26],glass:[.12,.17,.23],teak:[.64,.5,.34],teak2:[.55,.42,.28],steel:[.7,.72,.74],rail:[.78,.8,.82],sea:[.1,.3,.42],water:[.3,.62,.74],
    beach:[.36,.62,.62],crew:[.5,.56,.5],crewW:[.62,.66,.6],eng:[.26,.27,.29],engW:[.38,.39,.4],pipe:[.75,.42,.2],guest:[.42,.52,.7],guestW:[.75,.78,.84],
    salon:[.84,.78,.66],salonW:[.78,.7,.56],wood:[.42,.28,.18],lobby:[.55,.6,.68],galley:[.74,.76,.78],suite:[.3,.35,.5],suiteW:[.8,.76,.7],
    sky:[.2,.25,.4],skyW:[.32,.36,.5],bridge:[.48,.36,.24],bridgeW:[.86,.66,.36],cream:[.9,.86,.78],sofa:[.7,.66,.6],dark:[.22,.24,.26],gl:[.45,.74,.82]};
  const LAMPS=[],lamp=(x,y,z)=>{glow(x,y,z,.3,[2.4,2.1,1.6]);LAMPS.push([X(x),y,Z(z),.3])};
  const FL=(x0,z0,x1,z1,y,c)=>V(x0,z0,x1,z1,y,y+.02,c);/* floor colour for a zone */
  const bow=x=>10*(TIP-x)/(TIP-BX);
  /* a cross wall (along z) from z0 to z1 at x, with door gaps [centre, width] (door tops 2.4 m) */
  const XW=(x,z0,z1,y0,y1,doors,c)=>{let u=z0;for(const[cz,w]of doors){S(x,u,x+.3,cz-w/2,y0,y1,c);S(x,cz-w/2,x+.3,cz+w/2,y0+2.4,y1,c);u=cz+w/2}S(x,u,x+.3,z1,y0,y1,c)};
  const ZW=(z,x0,x1,y0,y1,doors,c)=>{let u=x0;for(const[cx,w]of doors){S(u,z,cx-w/2,z+.3,y0,y1,c);S(cx-w/2,z,cx+w/2,z+.3,y0+2.4,y1,c);u=cx+w/2}S(u,z,x1,z+.3,y0,y1,c)};

  /* ======== SEA AND HULL ======== */
  BEVEL_ON=false;try{
    for(const[x0,z0,x1,z1]of[[-90,-70,190,-1],[-90,21,190,90],[-90,-1,-5,21],[TIP+1,-1,190,21]])V(x0,z0,x1,z1,SEA-.06,SEA,C.sea);
    V(-5,-1,TIP+1,21,SEA-.07,SEA-.01,C.sea);
    /* hull sides: narrow at the waterline, flaring out; navy boot stripe, white topsides, a row of ports on the lower deck */
    for(const sg of[-1,1]){const zo=sg<0?0:20;for(const[y0,y1,ins,c]of[[SEA,SEA+.45,.8,C.navy],[SEA+.45,SEA+1.4,.45,C.hull],[SEA+1.4,0,.2,C.hull],[0,L2+1.1,0,C.hull]]){const z=zo-sg*ins;V(0,sg<0?z-.25:z,BX,sg<0?z:z+.25,y0,y1,c)}
      V(0,sg<0?-.27:20,BX,sg<0?-.02:20.27,1.5,1.75,C.navy);for(let x=14;x<72;x+=5)V(x,sg<0?-.29:20.27,x+1.6,sg<0?-.27:20.29,.9,1.5,C.glass)}
    /* the bow: two flat sides meeting at a raked point, the sheer rising toward it */
    {const L=Math.hypot(TIP-BX,10),ang=Math.atan2(TIP-BX,10);for(const[y0,y1,ins,c]of[[SEA,SEA+.5,.9,C.navy],[SEA+.5,0,.4,C.hull],[0,L2+1.1,0,C.hull],[L2+1.1,L2+1.7,0,C.hull]])
      for(const sg of[-1,1])box(a,X((BX+TIP)/2)-ins*.4,y0,Z(10+sg*(5-ins*.5)),.25,y1-y0,L,c,c,sg<0?ang:-ang);box(a,X(TIP)-.3,SEA,Z(10),.7,L2+2.2-SEA,.7,C.hull,C.hull,0)}
    for(let x=56;x<BX;x+=2){const h=(x-56)/22*.6;V(x,-.27,x+2,-.02,L2+1.1,L2+1.1+h,C.hull);V(x,20.02,x+2,20.27,L2+1.1,L2+1.1+h,C.hull)}
    /* the transom, with the beach club and garage doors */
    V(-.3,0,0,4,SEA,L2+1.1,C.hull);V(-.3,9,0,11,SEA,L2+1.1,C.hull);V(-.3,17,0,20,SEA,L2+1.1,C.hull);V(-.3,4,0,9,2.6,L2+1.1,C.hull);V(-.3,11,0,17,2.8,L2+1.1,C.hull);V(-.3,4,0,17,SEA,-.05,C.hull);
    /* window bands outside the superstructure, overhangs */
    for(const z of[1.98,17.98])for(const[y,x0,x1]of[[L2,13.5,77],[L3,18.5,76.5]])V(x0,z,x1,z+.04,y+.9,y+2.3,C.glass);
    V(12,0,18,.3,L3-.3,L3,C.hull);V(12,19.7,18,20,L3-.3,L3,C.hull);
  }finally{BEVEL_ON=true}
  /* swim platform at the waterline; steps up into the beach club and the garage */
  S(-4,3,0,17,SEA,SEA+.5,C.teak);ST(-3,4.5,0,8.5,SEA+.5,0,'e',C.teak);ST(-3,12,0,16,SEA+.5,0,'e',C.teak);
  V(.4,9.8,.6,10.2,L2,L2+3.2,C.rail);V(.6,9.95,2,10.05,L2+2.4,L2+3.1,[.6,.15,.15]);/* flagstaff on the stern */

  /* ======== LOWER DECK (y 0) ======== */
  S(0,0,BX,1,0,L2,C.hull);S(0,19,BX,20,0,L2,C.hull);
  for(let k=0;k<11;k++){const x0=BX+k*2,w=bow(x0+2);S(x0,10-w,x0+2,10+w,0,L2,C.hull)}
  /* beach club (spawn A): a bar, a gym corner, steps up to the aft deck */
  ROOM(0,1,11,10,0,L2,[['w',6.5,4,0,2.6],['e',5,2,0,2.4],['s',6,2,0,2.4]],C.beach);FL(.3,1.3,10.7,9.7,0,C.beach);
  S(2,7.6,5,8.8,0,1.1,C.wood);S(8,6.5,10.4,7.3,0,.6,C.dark);ST(6,1.4,10.6,3.2,0,L2,'e',C.teak);
  /* tender garage: the tender and a jet ski, steps up to the aft deck */
  ROOM(0,10,11,19,0,L2,[['w',14,6,0,2.8],['n',6,2,0,2.4],['e',15,2,0,2.4]],C.crewW);FL(.3,10.3,10.7,18.7,0,C.crew);
  S(2,11.6,8,14.4,0,1.4,C.hull);S(2.5,12,7.5,14,1.4,1.8,C.steel);S(2,15.6,4.4,17,0,.9,[.6,.15,.15]);ST(6,16.8,10.6,18.6,0,L2,'e',C.teak);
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
    const bz=dz>0?z0+.3:z1-3.3;ROOM(x1-3,bz,x1-.3,bz+3,0,2.6,[['w',bz+1.5,1.2,0,2.1]],C.cream);S(x0+.6,dz>0?z0+1:z1-4.2,x0+3.4,dz>0?z0+4.2:z1-1,0,.6,C.cream)}
  FL(54,9,68,11,0,C.lobby);
  /* chain locker: anchor chain, and the ladder up to the forward vestibule */
  ROOM(68,1,BX,19,0,L2,[['w',10,2,0,2.4]],C.engW);FL(68.3,1.3,BX-.3,18.7,0,C.eng);S(70,3,74,6.5,0,1,C.dark);S(70,13.5,74,17,0,1,C.dark);ST(72,9,77,11,0,L2,'e',C.steel);
  for(const[x,z]of[[6,5],[6,14],[22,10],[22,2],[36,5],[43,15],[50,10],[57.5,5],[64.5,15],[61,10],[73,10]])lamp(x,3,z);

  /* ======== MAIN DECK (y 3.4) ======== */
  SL(0,0,BX,20,L2,[[6,1.4,10.6,3.2],[6,16.8,10.6,18.6],[41,3,45.7,5],[47.5,14.5,52.5,16.5],[72,9,77,11]],C.teak2,C.teak);
  /* deck edge: white bulwark (side decks), a steel rail across the open aft deck */
  RAIL(13,0,BX,.2,L2,1.05,C.hull);RAIL(13,19.8,BX,20,L2,1.05,C.hull);RAIL(0,0,13,.12,L2,1.05,C.rail);RAIL(0,19.88,13,20,L2,1.05,C.rail);RAIL(0,.12,.12,19.88,L2,1.05,C.rail);
  for(let k=0;k<11;k++){const x0=BX+k*2,w0=bow(x0);RAIL(x0,10-w0,x0+2,10-w0+.2,L2,1.05,C.hull);RAIL(x0,10+w0-.2,x0+2,10+w0,L2,1.05,C.hull)}
  /* the superstructure's outer walls, with doors onto the side decks */
  ZW(2,13,77.5,L2,L3,[[20,2],[30,2],[40,2],[50,2],[57,2],[66,2],[75,2]],C.hull);ZW(17.6,13,77.5,L2,L3,[[20,2],[30,2],[40,2],[50,2],[57,2],[66,2],[75,2]],C.hull);
  /* aft deck: outdoor dining; stairs up to the upper aft deck on both sides */
  S(3,8,9,12,L2,L2+.8,C.wood);ST(2,.4,10,1.8,L2,L3,'e',C.teak);ST(2,18.2,10,19.6,L2,L3,'e',C.teak);
  /* main salon (contested): glass doors aft, sofas, piano, bar */
  XW(13,2.3,17.7,L2,L3,[[10,8]],C.gl);FL(13.3,2.3,35,17.7,L2,C.salon);
  for(const[x0,z0,x1,z1,h]of[[17,4,23,5.2,.8],[26,4,32,5.2,.8],[20,8.6,24,11.4,.5],[27,13,31,15.6,.8],[15.5,14,18.5,16.5,1.1],[31,8,34,12,1.1]])S(x0,z0,x1,z1,L2,L2+h,h>1?C.wood:C.sofa);
  /* dining room */
  XW(35,2.3,17.7,L2,L3,[[10,2]],C.salonW);FL(35.3,2.3,46,17.7,L2,C.wood);S(37,8,44,12,L2,L2+.8,C.wood);S(36.5,16.2,44.5,17.4,L2,L2+1,C.wood);
  /* main lobby: the stair up to the upper deck, the stair down from the guest lobby */
  XW(46,2.3,17.7,L2,L3,[[10,2]],C.lobby);FL(46.3,2.3,54,17.7,L2,C.lobby);ST(49,3.5,54,5.5,L2,L3,'e',C.wood);S(49,5.5,54,5.8,L2,L2+1,C.lobby);S(47.5,14.2,52.5,14.5,L2,L2+1,C.lobby);
  /* galley (steel) and pantry: rooms in the room */
  XW(54,2.3,17.7,L2,L3,[[7,2],[13,2]],C.galley);ZW(10,54.3,61.5,L2,L3,[[58,2]],C.galley);FL(54.3,2.3,61.5,17.7,L2,C.galley);
  S(55,2.6,61.2,3.6,L2,L2+1,C.steel);S(56.5,6,59.5,8,L2,L2+1,C.steel);S(55,15.8,61.2,16.8,L2,L2+2,C.steel);S(59,12.3,61.2,13.3,L2,L2+2,C.steel);
  /* owner's suite: bedroom, study, bathroom; windows forward */
  XW(61.5,2.3,17.7,L2,L3,[[7,2],[13,2]],C.suiteW);ZW(12,61.8,72,L2,L3,[[67,2]],C.suiteW);FL(61.8,2.3,72,17.7,L2,C.suite);
  S(63,4,67,8,L2,L2+.6,C.cream);S(63,14,66,15.4,L2,L2+.8,C.wood);ROOM(68,2.6,71.7,6,L2,L2+2.6,[['w',4.3,1.2,L2,2.1]],C.cream);
  /* forward vestibule (the chain locker ladder comes up here), door out to the foredeck */
  XW(72,2.3,17.7,L2,L3,[[10,2]],C.suiteW);FL(72.3,2.3,77.5,17.7,L2,C.lobby);XW(77.5,2,18,L2,L3,[[10,2]],C.hull);
  /* foredeck (spawn B): sunpad, anchor windlasses and chain, bollards; a stair up to the bridge front */
  S(82,6.5,87,10,L2,L2+.5,C.cream);for(const z of[7.5,12.5])S(91,z-.6,92.4,z+.6,L2,L2+.9,C.dark);for(const z of[7.5,12.5])V(92.4,z-.12,97,z+.12,L2,L2+.06,C.dark);
  for(const[x,z]of[[80,2],[80,17.4],[88,4.4],[88,15]])S(x,z,x+.6,z+.6,L2,L2+.6,C.steel);ST(80,12,86,14.5,L2,L3,'w',C.teak);

  /* ======== UPPER DECK (y 6.8) ======== */
  SL(0,0,80,20,L3,[[2,.4,10,1.8],[2,18.2,10,19.6],[49,3.5,54,5.5]],C.teak2,C.teak);
  RAIL(0,0,61,.2,L3,1.05,C.hull);RAIL(73,0,80,.2,L3,1.05,C.hull);RAIL(0,19.8,61,20,L3,1.05,C.hull);RAIL(73,19.8,80,20,L3,1.05,C.hull);RAIL(0,.2,.2,19.8,L3,1.05,C.rail);RAIL(79.8,.2,80,12,L3,1.05,C.rail);RAIL(79.8,14.5,80,19.8,L3,1.05,C.rail);
  ZW(2,18,77,L3,L4,[[22,2],[36,2],[45,2],[52,2],[60,2],[67,2],[74,2]],C.hull);ZW(17.6,18,77,L3,L4,[[22,2],[36,2],[45,2],[52,2],[60,2],[67,2],[74,2]],C.hull);
  /* upper aft deck: outdoor bar and lounge; a stair up to the sun deck */
  S(3,13,8,15,L3,L3+1.1,C.wood);S(10,4,15,5.2,L3,L3+.8,C.sofa);ST(5,9,11.5,11,L3,L4,'e',C.teak);
  /* sky lounge (contested): glass doors aft, a cinema screen, sofas, a bar */
  XW(18,2.3,17.7,L3,L4,[[10,8]],C.gl);FL(18.3,2.3,41,17.7,L3,C.sky);
  V(40.6,5,40.95,15,L3+.8,L3+2.6,[.05,.05,.07]);for(const[x0,z0,x1,z1,h]of[[22,5,30,6.2,.8],[22,13.8,30,15,.8],[33,3,39,4.2,1.1],[25,8.6,29,11.4,.5]])S(x0,z0,x1,z1,L3,L3+h,h>1?C.wood:C.sofa);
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
  S(34.5,2.2,37.5,3.2,L4,L4+3.4,C.hull);S(34.5,16.8,37.5,17.8,L4,L4+3.4,C.hull);V(34.5,2.2,37.5,17.8,L4+3.4,L4+3.9,C.hull);V(35.5,9.4,36.5,10.6,L4+3.9,L4+4.6,C.steel);
  ROOM(40,4,50,16,L4,L4+2.8,[['w',10,2,L4,2.2],['e',8,2,L4,2.2]],C.gl,.12);FL(40.12,4.12,49.88,15.88,L4,C.galley);for(const[x,z]of[[42,6],[42,12.5],[46,6],[46,12.5]])S(x,z,x+1.6,z+1.2,L4,L4+1.2,C.dark);
  SL(40,4,50,16,L4+2.8,[],C.hull,C.hull);
  /* lamps */
  for(const[x,z]of[[20,10],[30,6],[40,10],[50,10],[58,6],[67,10],[75,10]])lamp(x,L3-.4,z);for(const[x,z]of[[25,10],[34,6],[45,10],[53,10],[63,10],[70,6]])lamp(x,L4-.4,z);
  for(const x of[20,35,50,65])lamp(x,L3-.4,1);for(const x of[20,35,50,65])lamp(x,L3-.4,19);

  /* ---- spawns: A in the beach club and garage (and the aft deck), B on the foredeck; some mid-ship for FFA ---- */
  protoSpawns(K,[[2.5,3,.5],[3,6,.5],[9,6,.5],[9,12.5,.5],[5,16,.5],[9.5,15.5,.5],[4,5,L2+.5],[4,15,L2+.5],[11,10,L2+.5],
    [80,4.5,L2+.5],[80,15.5,L2+.5],[84,4.5,L2+.5],[84,15.5,L2+.5],[89,10,L2+.5],[88,6,L2+.5],[88,14,L2+.5],[93,10,L2+.5],
    [36,10,.5],[51,10,.5],[60,10,.5],[24,6,L2+.5],[40,5,L2+.5],[58,13,L2+.5],[67,9,L2+.5],[30,10,L3+.5],[45,10,L3+.5],[66,8,L3+.5],[25,10,L4+.5]]);
  ROAMS=[[25,10,18,12,L3,14],[66,10,18,12,L3,14],[24,10,18,12,L2,12],[66,7,8,8,L2,10],[22,10,14,2,1.1,12],[45,10,8,10,L4,12],[60,10,12,2,0,8]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAPOL=[[0,0],[BX,0],[TIP,10],[BX,20],[0,20]].map(([x,z])=>[X(x),Z(z)]);
  /* ---- objectives: S&D attackers come from the stern; hardpoint: beach club > salon > sky gym > engine room > bridge ---- */
  bombSites(a,[{n:'A',x:X(22),z:Z(10),y:1.1,r:1.6},{n:'B',x:X(66),z:Z(8),y:L3,r:2}]);
  MAT=0;buildHills([{n:'BEACH CLUB',x:X(5.5),z:Z(5.5),w:9,d:6,y:0},{n:'MAIN SALON',x:X(24),z:Z(10),w:16,d:10,y:L2},{n:'SKY GYM',x:X(45),z:Z(10),w:8,d:10,y:L4},{n:'ENGINE ROOM',x:X(22),z:Z(10),w:13,d:2,y:1.1},{n:'BRIDGE',x:X(66),z:Z(10),w:14,d:10,y:L3}]);
  mountLamps(a,LAMPS);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.meridian=genMeridian;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.meridian)ENVS.meridian=Object.assign({},ENVS.aegean,{cloud:0})}}
MAPS.meridian={n:'MERIDIAN',d:'Superyacht at sea (greybox). Beach club and engine room below, the salon and owner\'s suite, the sky lounge and bridge, a sun deck on top.',tags:['100 × 20 M','GREYBOX','FOUR DECKS']};

/* ---- overboard: land in the sea and you're put on the swim platform at the stern ---- */
{const _up=update;update=function(dt){_up(dt);if(MAPID!=='meridian'||state!=='play'||!me||me.dead)return;
  const onPlat=me.x<-50&&me.x>-54.2&&me.z>-7&&me.z<7;
  if(!me.overT&&me.y<MER.SEA+.4&&!merInHull(me.x,me.z)&&!onPlat){me.overT=T+2.5;pop('OVERBOARD · SWIMMING TO THE STERN','#4fd6e8')}
  if(me.overT){me.vx*=.85;me.vz*=.85;if(T>=me.overT){me.overT=0;me.x=-52.5;me.z=me.z>0?4:-4;me.y=MER.SEA+.6;me.vx=me.vz=me.vy=0;me.yaw=-Math.PI/2}}}}
