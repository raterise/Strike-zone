/* ================= MERIDIAN (M5.5 greybox v2): an original superyacht map, rough shapes only =================
   Plan: x from the stern (0) to the bow tip (146), z from starboard (0) to port (35); world = plan - (70,17.5).
   Levels: L1 crew deck (y 0), main deck (y 4), upper deck in the two rooms and on the helipad (y 7.6).
   The sea sits 2.8 m below the crew deck, so the hull stands well clear of the water: look over the rail and there is
   a white hull side, a dark boot stripe and the sea below. Stern: a transom with a garage door onto a swim platform.
   Bow: a raked point, the anchor gear, the rails closing in. Fall overboard and you climb back up from the swim platform.
   v2 is tighter than v1: narrow crew corridors with cabin rows, a proper engine room, filled-in lanes, furnished upper rooms.
   See docs/plans/m5.5-meridian.md. */
const MER={L2:4,L3:7.6,ROOF:11,SEA:-2.8,TIP:146};if(typeof PLAYB!=='undefined')PLAYB.meridian=[78,19];
/* inside the hull (world coords): the box to x 112, then the bow tapering to its point */
function merInHull(x,z){const px=x+70,pz=z+17.5;if(px<0||pz<0||pz>35)return false;if(px<=112)return true;if(px>=MER.TIP)return false;const w=17.5*(MER.TIP-px)/(MER.TIP-112);return Math.abs(pz-17.5)<=w}
function genMeridian(){MAP=80;seed=5505;PS=5505;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,70,17.5),{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}=K,L2=MER.L2,L3=MER.L3,RF=MER.ROOF,SEA=MER.SEA,TIP=MER.TIP;
  GROUNDF=(x,z)=>merInHull(x,z)?0:SEA;
  /* greybox colours: greys, the atrium cyan, the bridge amber; the hull white with a navy stripe, the deck teak-ish */
  const G0=[.42,.44,.46],G1=[.55,.57,.59],G2=[.68,.69,.7],G3=[.32,.34,.36],DK=[.24,.26,.28],CY=[.45,.74,.82],AM=[.86,.62,.3],
    SEAC=[.12,.3,.42],PL=[.28,.56,.7],GR=[.36,.5,.36],HW=[.9,.91,.92],NV=[.12,.16,.26],TK=[.62,.5,.36],FN=[.5,.42,.34],MT=[.36,.38,.4],RD=[.55,.2,.18];
  const LAMPS=[],lamp=(x,y,z)=>{glow(x,y,z,.3,[2.4,2.1,1.6]);LAMPS.push([X(x),y,Z(z),.3])};
  const bow=x=>17.5*(TIP-x)/(TIP-112);/* half-width of the bow at plan x */

  /* ======== HULL AND SEA ======== */
  BEVEL_ON=false;try{
    for(const[x0,z0,x1,z1]of[[-120,-90,260,-1],[-120,36,260,125],[-120,-1,-6,36],[TIP+1,-1,260,36]])V(x0,z0,x1,z1,SEA-.06,SEA,SEAC);
    V(-6,-1,TIP+1,36,SEA-.07,SEA-.01,SEAC);
    /* hull sides: narrower at the waterline, flaring out to the deck; white, a navy boot stripe, a dark sheer line */
    const side=(x0,x1,zOut,sgn)=>{const strakes=[[SEA,SEA+.5,1.1,NV],[SEA+.5,SEA+1.6,.7,HW],[SEA+1.6,0,.35,HW],[0,L2+1.1,0,HW]];
      for(const[y0,y1,inset,c]of strakes){const z=sgn<0?zOut+inset:zOut-inset;V(x0,sgn<0?z-.3:z,x1,sgn<0?z:z+.3,y0,y1,c)}V(x0,sgn<0?zOut-.32:zOut,x1,sgn<0?zOut:zOut+.32,1.6,1.9,NV)};
    side(0,112,0,-1);side(0,112,35,1);
    /* the bow: two long flat sides meeting at a point (one rotated slab per band), the sheer rising toward the stem */
    {const L=Math.hypot(TIP-112,17.5),ang=Math.atan2(TIP-112,17.5);
      for(const[y0,y1,ins,c]of[[SEA,SEA+.6,1.2,NV],[SEA+.6,0,.6,HW],[0,L2+1.1,0,HW],[L2+1.1,L2+1.9,0,HW],[1.6,1.9,-.05,NV]]){
        for(const sg of[-1,1]){const cx=(112+TIP)/2,cz=17.5+sg*(17.5/2-ins*.5),ry=sg<0?ang:-ang;box(a,X(cx)-ins*.3,y0,Z(cz),.3,y1-y0,L,c,c,ry)}}
      box(a,X(TIP)-.4,SEA,Z(17.5),.9,L2+2.4-SEA,.9,HW,HW,0)}
    /* the sheer line rises toward the bow: a raised bulwark from mid-ship forward */
    for(let x=72;x<112;x+=4){const h=(x-72)/40*.8;V(x,-.32,x+4,0,L2+1.1,L2+1.1+h,HW);V(x,35,x+4,35.32,L2+1.1,L2+1.1+h,HW)}
    /* window bands: a row of dark ports along the crew deck, big tinted glass along the main deck rooms */
    for(let x=16;x<104;x+=6){V(x,-.34,x+2.4,-.3,1.2,2,NV);V(x,35.3,x+2.4,35.34,1.2,2,NV)}
    for(const[x0,x1]of[[30,52],[86,110]]){V(x0+1,5.0,x1-1,5.06,L2+.8,L3-.5,[.15,.2,.26]);V(x0+1,29.94,x1-1,30,L2+.8,L3-.5,[.15,.2,.26])}
    /* upper decks overhang the rooms below (a stepped, raked superstructure) */
    V(28,4.3,53,5.3,L3-.3,L3,HW);V(28,29.7,53,30.7,L3-.3,L3,HW);V(29,4.6,53,5.3,RF,RF+.3,HW);V(29,29.7,53,30.4,RF,RF+.3,HW);
    V(84,4.2,112.5,5.3,L3-.3,L3,HW);V(87,7,109,8,RF,RF+.3,HW);V(87,27,109,28,RF,RF+.3,HW);V(108,8,110,27,RF,RF+.3,HW);
    V(88,7.6,108.4,8,L3+1,L3+2.5,[.15,.2,.26]);V(107.6,8,108.4,27,L3+1,L3+2.5,[.15,.2,.26]);
    /* the transom (stern face) */
    V(-.3,0,0,13,SEA,L2+1.1,HW);V(-.3,22,0,35,SEA,L2+1.1,HW);V(-.3,13,0,22,3.2,L2+1.1,HW);V(-.3,13,0,22,SEA,SEA+.6,HW);V(-.32,0,-.02,35,1.6,1.9,NV);
  }finally{BEVEL_ON=true}
  /* swim platform at the waterline, with steps up into the garage (where you climb back aboard after going overboard) */
  S(-5,4,0,31,SEA,SEA+.55,TK);ST(-3,13,0,22,SEA+.55,0,'e',TK);
  /* L1 floor, and the hull's inner walls (collision) */
  V(0,0,112,35,-.02,.02,G3);S(0,0,112,1,0,L2,G0);S(0,34,112,35,0,L2,G0);S(0,1,1,13,0,L2,G0);S(0,22,1,34,0,L2,G0);S(0,13,1,22,3.2,L2,G0);
  for(let k=0;k<17;k++){const x0=112+k*2,w=bow(x0+2);S(x0,17.5-w,x0+2,17.5+w,0,L2,G0)}

  /* ======== LEVEL 1: CREW DECK (y 0, ceiling 3.7) ======== */
  /* spawn A: the tender garage, a tender and two jet skis as cover */
  ROOM(1,1,14,34,0,L2,[['e',2.1,2.1,0,2.6],['e',32.9,2.1,0,2.6],['w',17.5,9,0,3.2]],G1);
  S(3,15,10,20,0,1.5,HW);S(3.5,15.5,9.5,19.5,1.5,1.9,G2);S(4,6,6.6,7.4,0,1,RD);S(4,27.6,6.6,29,0,1,RD);
  /* cabin rows between each narrow corridor and the big rooms: small rooms, each with a door to the corridor (some go through to the room behind) */
  const cabins=(z0,z1,side,through)=>{const xs=[[14,18],[18,22],[22,26],[32,36],[36,40],[40,44],[48,52],[52,56],[56,60],[60,64],[64,68],[68,72],[72,76],[82,86],[86,90],[90,94]];
    xs.forEach(([x0,x1],i)=>{const d=[[side,(x0+x1)/2,2,0,2.2]];if(through.includes(i))d.push([side==='n'?'s':'n',(x0+x1)/2,2,0,2.2]);ROOM(x0,z0,x1,z1,0,L2,d,G1)})};
  cabins(3.2,7.2,'n',[1,4,8,11,14]);cabins(27.8,31.8,'s',[1,4,7,12,14]);
  /* cross passages between the big rooms (2 m wide) at x 28-30, 45-47, 78-80 */
  for(const[x0,x1]of[[26,28],[30,32],[44,45],[47,48],[76,78],[80,82]])S(x0,3.2,x1,31.8,0,L2,G1);
  /* dive locker: rows of lockers */
  ROOM(14,7.2,26,27.8,0,L2,[['n',20,2,0,2.2],['s',20,2,0,2.2]],G1);for(const z of[11,15.5,24])S(15.5,z,22,z+.7,0,2,MT);
  /* crew mess: tables, and a pantry (a room in the room) */
  ROOM(32,7.2,44,27.8,0,L2,[['n',38,2,0,2.2],['s',38,2,0,2.2]],G1);ROOM(39,20,43.7,26,0,2.6,[['w',23,2,0,2.2]],G0);
  for(const[x,z]of[[35,10],[35,15.5],[40,15.5]])S(x-1.2,z-.8,x+1.2,z+.8,0,.8,FN);
  /* ENGINE ROOM: two big engines with tight walkways round them, a raised catwalk between, a glass control room, pipework */
  ROOM(48,7.2,76,27.8,0,L2,[['n',58,2,0,2.2],['n',70,2,0,2.2],['s',54,2,0,2.2],['s',74,2,0,2.2]],G1);
  for(const z of[[9.6,14.2],[20.8,25.4]]){S(54,z[0],72,z[1],0,2.4,DK);V(55,z[0]+.4,71,z[1]-.4,2.4,2.8,MT);for(const x of[57,61,65,69])V(x,z[0]+.8,x+.6,z[0]+1.6,2.8,3.4,MT)}
  S(54,15.6,72,19.4,1.1,1.3,MT);ST(51,15.6,54,19.4,0,1.1,'e',MT);ST(72,15.6,75,19.4,0,1.1,'w',MT);RAIL(54,15.6,72,15.75,1.3,1,MT);RAIL(54,19.25,72,19.4,1.3,1,MT);
  ROOM(48.3,7.5,53,13.5,0,2.8,[['e',11,2,0,2.2],['s',50.5,2,0,2.2]],CY,.15);S(49,8.2,51.5,9.2,0,1,G0);
  for(const z of[8,27])V(48,z-.35,76,z+.35,3.2,3.5,MT);
  /* galley stores: shelving aisles */
  ROOM(82,7.2,94,27.8,0,L2,[['n',88,2,0,2.2],['s',88,2,0,2.2]],G1);for(const z of[10,14,18,22])S(84,z,92,z+.8,0,2.2,MT);
  /* forward crossover */
  ROOM(94,1,104,34,0,L2,[['w',2.1,2,0,2.4],['w',32.9,2,0,2.4]],G1);S(97,12,101,23,0,2.2,MT);
  S(104,1,112,34,0,L2,G0);
  /* lamps: corridors and the big rooms */
  for(const x of[18,34,50,66,84,98])lamp(x,3.3,2.1);for(const x of[18,34,50,66,84,98])lamp(x,3.3,32.9);
  for(const[x,z]of[[7,10],[7,25],[20,18],[36,12],[62,17.5],[88,16],[99,8],[99,27]])lamp(x,3.3,z);

  /* ======== MAIN DECK (y 4) ======== */
  const HOLES=[[9,3,14,6],[9,29,14,32],[18,9,22,15],[34,9,38,15],[72,22,77,26],[83,19,86,24],[60,32,64,34],[97,32,101,34],[84,1.2,88,3.2],[55,10,69,24]];
  SL(1,1,112,34,L2,HOLES,TK,G2);
  ST(9,3,14,6,0,L2,'e',G0);ST(9,29,14,32,0,L2,'e',G0);ST(18,9,22,15,0,L2,'s',G0);ST(34,9,38,15,0,L2,'s',G0);ST(72,22,77,26,0,L2,'w',G0);
  ST(83,19,86,24,0,L2,'n',G0);ST(60,32,64,34,0,L2,'e',G0);ST(97,32,101,34,0,L2,'e',G0);ST(84,1.2,88,3.2,0,L2,'w',G0);
  /* deck edge: bulwark with a teak cap rail (you look down the hull side to the sea) */
  RAIL(1,1,112,1.2,L2,1.05,HW);RAIL(1,33.8,112,34,L2,1.05,HW);RAIL(1,1,1.2,34,L2,1.05,HW);
  for(let k=0;k<17;k++){const x0=112+k*2,w0=bow(x0);RAIL(x0,17.5-w0,x0+2,17.5-w0+.2,L2,1.05,HW);RAIL(x0,17.5+w0-.2,x0+2,17.5+w0,L2,1.05,HW)}
  /* bulkheads: the promenade (z 1-5) and the port side deck (z 30-34) are their own narrow lanes, with set openings into the middle */
  const BW=(z0,z1,gaps)=>{let u=14;for(const[c,w]of gaps){S(u,z0,c-w/2,z1,L2,L3,G1);S(c-w/2,z0,c+w/2,z1,L2+2.6,L3,G1);u=c+w/2}S(u,z0,112,z1,L2,L3,G1)};
  BW(5,5.3,[[21,3],[41,2.6],[78,3],[104,2.6]]);BW(29.7,30,[[21,3],[41,2.6],[61,3],[78,3],[92,2.6]]);
  /* promenade: lockers, benches, hose reels and the lifeboat crowd it to a ~3 m lane */
  for(const[x0,x1]of[[16,19],[28,31],[45,48],[70,73],[86,89],[99,101]])S(x0,4,x1,5,L2,L2+1.2,G0);
  for(const x of[24,36,52,82,94])S(x,1.2,x+1.2,2,L2,L2+1,RD);S(56,1.2,65,4.8,L2,L2+2.3,[.82,.84,.86]);
  /* port side deck: lockers, mooring gear, a tender cradle */
  for(const[x0,x1]of[[18,21],[33,36],[48,51],[66,69],[84,87]])S(x0,30,x1,31,L2,L2+1.2,G0);for(const x of[26,44,58,74])S(x,32.6,x+1,33.6,L2,L2+.7,MT);S(104,30.5,110,33.5,L2,L2+1.5,HW);
  /* stern deck over the garage: outdoor dining, daybeds; the stair up onto the beach club roof */
  S(4,22,10,25,L2,L2+.8,FN);S(4,7,8,10,L2,L2+.6,G2);ST(4,14,14,17.5,L2,L3,'e',G0);S(4,13.75,14,14,L2,L2+1,G1);
  /* flagstaff on the stern rail */
  V(.6,17.3,.9,17.7,L2,L2+3.2,G2);V(.9,17.45,2.2,17.55,L2+2.4,L2+3.1,RD);
  /* beach club: a bar, a DJ booth (a room in the room), daybeds */
  S(15,19,17,27,L2,L2+1.1,FN);ROOM(22,21,27,26,L2,L2+2.6,[['w',23.5,2,L2,2.2]],G0);for(const z of[8,12])S(22,z,26,z+2,L2,L2+.6,G2);
  for(const[x,z]of[[14.6,5.6],[27.6,5.6],[14.6,29],[27.6,29]])S(x,z,x+.4,z+.4,L2,L3,G1);
  /* glass atrium: sofa islands, a planter in the middle, the stairs up to the gallery */
  ROOM(30,5.3,52,29.7,L2,L3,[['w',18,3,L2,2.6],['e',18,3,L2,2.6],['n',41,2.6,L2,2.6],['s',41,2.6,L2,2.6]],CY,.15);
  ST(43,24,50,27.5,L2,L3,'e',G0);S(43,23.7,50,24,L2,L2+1,G1);S(39,16,43.5,20,L2,L2+1.1,GR);
  for(const[x,z,w,d]of[[33,22,4,1.2],[33,25,1.2,3],[46,8,4,1.2],[49.5,8,1.2,4],[31,8,1.2,3]])S(x,z,x+w,z+d,L2,L2+.9,FN);
  /* pool deck: a bigger pool you can drop into, a sunken bar, narrow walkways round it, a cabana (a room) on the port side */
  const PY=L2-.7;V(55,10,69,24,PY-.2,PY,PL);COLL.push({x0:X(55),x1:X(69),y0:PY-.2,y1:PY,z0:Z(10),z1:Z(24)});
  ST(55,14,57,20,PY,L2,'w',G1);ST(67,14,69,20,PY,L2,'e',G1);S(60,14.5,64,19.5,PY,PY+1.2,CY);
  ROOM(57,25,66,29.4,L2,L2+2.6,[['n',61.5,2.2,L2,2.2],['w',27.2,2,L2,2.2]],G0);
  for(const[x,z]of[[53,8],[70,8],[53,25.5],[70,25.5]])S(x-.8,z-.7,x+.8,z+.7,L2,L2+1.2,GR);for(const x of[58,62,66])S(x-1,6,x+1,7.2,L2,L2+.7,G2);
  /* dining terrace: tables, a buffet counter, a pergola screen */
  for(const[x,z]of[[74.5,8],[74.5,14],[80,10],[78,16]])S(x-.7,z-.7,x+.7,z+.7,L2,L2+.95,FN);S(82,7,83,15,L2,L2+1.1,G0);S(73,19,79,19.4,L2,L2+2.4,G1);
  /* main salon: dining room, a bar room between, the lounge; the stair up to the bridge */
  ROOM(86,5.3,110,29.7,L2,L3,[['w',18,3,L2,2.6],['n',104,2.6,L2,2.6],['s',92,2.6,L2,2.6],['e',18,2.2,L2,2.4]],G1);
  S(96,5.6,96.3,13,L2,L3,G1);S(96,17,96.3,22.7,L2,L3,G1);S(100,5.6,100.3,10,L2,L3,G1);S(100,14,100.3,21,L2,L3,G1);
  S(88,10,95,12,L2,L2+.8,FN);S(97,24,99.5,28,L2,L2+1.1,FN);for(const[x,z]of[[103,9],[106,14],[103,19]])S(x,z,x+3,z+1.2,L2,L2+.8,G2);
  ST(88,23,96,27,L2,L3,'e',G0);S(88,22.7,96,23,L2,L2+1,G1);
  /* owner's suite: study and lounge */
  ROOM(110,8,118,27,L2,L3,[['w',18,2.2,L2,2.4],['e',12,2.2,L2,2.4],['e',23,2.2,L2,2.4]],G1);S(110.3,17,114,17.3,L2,L3,G1);S(115,10,117,13,L2,L2+.8,FN);
  /* bow deck: anchor windlasses and chain, bollards, a foredeck sunpad; stairs up to the helipad */
  for(const z of[13.5,21.5])S(134,z-.7,136,z+.7,L2,L2+.9,MT);for(const z of[13.5,21.5])V(136,z-.15,143,z+.15,L2,L2+.08,DK);
  for(const[x,z]of[[124,9],[124,26],[132,7],[132,28]])S(x,z,x+.6,z+.6,L2,L2+.6,MT);S(126,15,131,20,L2,L2+.5,G2);
  ST(118,19,124,22,L2,L3+.8,'e',G0);

  /* ======== UPPER DECK (y 7.6) ======== */
  /* beach club roof (sky terrace): a bar, sunbeds, shade-sail posts */
  SL(14,1,29,34,L3,[],TK,G2);RAIL(14,1,29,1.2,L3,1.05,HW);RAIL(14,33.8,29,34,L3,1.05,HW);RAIL(14,1,14.2,14,L3,1.05,HW);RAIL(14,17.5,14.2,34,L3,1.05,HW);
  S(25,8,27,20,L3,L3+1.1,FN);for(const[z0,z1]of[[22,24],[25,27],[28,30]])S(16,z0,21,z1,L3,L3+.5,G2);for(const[x,z]of[[15,3],[27,3],[15,31],[27,31]])S(x,z,x+.25,z+.25,L3,L3+2.8,G2);
  /* atrium gallery: a balcony round the void, a library room on the port side, armchairs */
  SL(30,5.3,52,29.7,L3,[[35,10,47,22],[43,24,50,27.5]],G2,G2);
  RAIL(35,9.8,47,10,L3,1.05,CY);RAIL(35,22,43,22.2,L3,1.05,CY);RAIL(34.8,10,35,22,L3,1.05,CY);RAIL(47,10,47.2,22,L3,1.05,CY);
  ROOM(30,5.3,52,29.7,L3,RF,[['n',36,4,L3+1,1.4],['n',46,4,L3+1,1.4],['s',46,4,L3+1,1.4],['w',12,3,L3+1,1.4],['e',12,3,L3+1,1.4],['e',18,2.4,L3,2.4]],CY,.15);
  ROOM(30.3,22.5,40,29.4,L3,L3+2.8,[['e',24.5,2,L3,2.2],['n',36,2,L3,2.2]],G0);for(const z of[23.5,26])S(31,z,36,z+.6,L3,L3+2,FN);
  for(const[x,z]of[[31.5,7],[49,7],[49,23]])S(x,z,x+1.2,z+1.2,L3,L3+.9,FN);
  SL(30,5.3,52,29.7,RF,[],G1,G1);
  /* sun deck round the bridge (over the port side deck): an outdoor bar, sunbeds; two outside stairs */
  SL(84,5.3,112,34,L3,[[88,23,96,27],[100,31,108,34]],TK,G2);ST(76,25,84,28.5,L2,L3,'e',G0);S(76,24.7,84,25,L2,L3,G1);ST(100,31,108,34,L2,L3,'e',G0);
  RAIL(84,5.3,112,5.5,L3,1.05,HW);RAIL(84,33.8,100,34,L3,1.05,HW);RAIL(84,5.3,84.2,25,L3,1.05,HW);
  S(86,28,92,29.2,L3,L3+1.1,FN);for(const x of[94,97])S(x,29,x+2,32,L3,L3+.5,G2);
  /* the bridge: helm console, a chart room and the captain's cabin (rooms in the room), windows forward and to starboard, a back door */
  ROOM(88,8,108,27,L3,RF,[['w',13,2.2,L3,2.4],['w',23,2.2,L3,2.4],['n',94,5,L3+1,1.5],['n',102,5,L3+1,1.5],['e',13,4,L3+1,1.5],['e',21,4,L3+1,1.5],['s',100,2.2,L3,2.4]],AM);
  S(104,13,106.5,22,L3,L3+1.1,G0);ROOM(88.3,8.3,95,15,L3,L3+2.8,[['e',11.5,2,L3,2.2]],G0);S(89,9,93,11,L3,L3+.9,FN);
  ROOM(96,20,102,26.7,L3,L3+2.8,[['n',99,2,L3,2.2]],G0);
  SL(88,8,108,27,RF,[],G1,G1);
  /* radar mast on the bridge roof */
  V(97,16.5,99,18.5,RF,RF+3.2,G2);V(94,17.3,102,17.7,RF+3.2,RF+3.4,G2);V(99.6,17,100.4,18,RF+3.4,RF+4.2,G2);
  /* helipad: a parked helicopter as cover, a walkway to the sun deck, the exposed open ramp down the starboard side */
  SH(116,6,134,29,L3+.5,L3+.8,[[118,19,124,22]],G2,G2);ST(112,15,116,20,L3,L3+.8,'e',G0);
  S(122,10.5,131,13.5,L3+.8,L3+3.2,[.3,.34,.4]);V(131,11.6,138,12.4,L3+2.2,L3+2.8,[.3,.34,.4]);V(126.3,11.8,126.7,12.2,L3+3.2,L3+3.35,DK);V(120,11.9,133,12.1,L3+3.3,L3+3.4,DK);
  for(const[x,z]of[[116,6],[116,28.8],[126,10],[126,25]])S(x,z,x+.2,z+.2,L2,L3+.5,G1);
  {const n=20;for(let k=0;k<n;k++){const x0=114-(k+1)*.8,y=L2+(L3+.8-L2)*(n-k)/n;S(x0,1.3,x0+.8,4.8,L2,y,G2)}S(114,1.3,116,6.4,L3+.5,L3+.8,G2)}

  /* ---- lights on deck ---- */
  for(const x of[22,40,60,80,100])lamp(x,L3-.4,3.2);for(const x of[22,40,60,80])lamp(x,L3-.4,31.8);
  for(const[x,z]of[[41,17.5],[98,17.5],[62,17]])lamp(x,RF-.4,z);

  /* ---- spawns: A at the stern (garage and stern deck), B at the bow (helipad and bow deck); some mid-ship for FFA ---- */
  protoSpawns(K,[[4,4,.5],[4,31,.5],[11,9,.5],[11,26,.5],[12,17.5,.5],[7,12,.5],[5,28,L2+.5],[10,9,L2+.5],[11,26,L2+.5],
    [118,9,L3+1.4],[130,17.5,L3+1.4],[128,23,L3+1.4],[121,15,L3+1.4],[124,26,L3+1.4],[126,17.5,L3+1.4],[128,17.5,L2+.5],[122,12,L2+.5],[122,24,L2+.5],
    [20,2.2,.5],[38,33,.5],[62,17.5,1.6],[88,2.2,.5],[99,6,.5],[62,33,.5],[45,2.2,.5],[20,20,L2+.5],[78,22,L2+.5],[104,12,L2+.5],[41,3,L2+.5],[41,32,L2+.5]]);
  ROAMS=[[41,8,16,2,L3,14],[98,17,16,14,L3,16],[62,17.5,18,4,1.3,14],[41,18,16,14,L2,12],[62,17,12,10,PY,12],[20,18,12,20,L3,10],[50.5,10.5,4,5,0,8]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAPOL=[[0,1],[112,1],[TIP,17.5],[112,34],[0,34]].map(([x,z])=>[X(x),Z(z)]);
  /* ---- objectives: S&D attackers come from the stern; hardpoint rotates through all three levels ---- */
  bombSites(a,[{n:'A',x:X(63),z:Z(17.5),y:1.3,r:1.8},{n:'B',x:X(101),z:Z(16),y:L3,r:2.2}]);
  MAT=0;buildHills([{n:'ATRIUM GALLERY',x:X(41),z:Z(7.6),w:16,d:4,y:L3},{n:'ATRIUM',x:X(41),z:Z(22.5),w:14,d:6,y:L2},{n:'POOL DECK',x:X(62),z:Z(7.8),w:14,d:3,y:L2},{n:'ENGINE ROOM',x:X(63),z:Z(17.5),w:16,d:3.4,y:1.3},{n:'SUN DECK',x:X(92),z:Z(31.5),w:14,d:4,y:L3}]);
  mountLamps(a,LAMPS);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.meridian=genMeridian;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.meridian)ENVS.meridian=Object.assign({},ENVS.aegean,{cloud:0})}}
MAPS.meridian={n:'MERIDIAN',d:'Greybox. A superyacht at sea: a glass atrium and the bridge, a pool deck between them, a crew deck below.',tags:['146 × 35 M','GREYBOX','THREE LEVELS']};

/* ---- overboard: land in the sea and you're put on the swim platform at the stern; walk up the steps into the garage ---- */
{const _up=update;update=function(dt){_up(dt);if(MAPID!=='meridian'||state!=='play'||!me||me.dead)return;
  const onPlat=me.x<-70&&me.x>-75.2&&me.z>-13.5&&me.z<13.5;
  if(!me.overT&&me.y<MER.SEA+.4&&!merInHull(me.x,me.z)&&!onPlat){me.overT=T+2.5;pop('OVERBOARD · SWIMMING TO THE STERN','#4fd6e8')}
  if(me.overT){me.vx*=.85;me.vz*=.85;if(T>=me.overT){me.overT=0;me.x=-73;me.z=me.z>0?4:-4;me.y=MER.SEA+.6;me.vx=me.vz=me.vy=0;me.yaw=-Math.PI/2}}}}
