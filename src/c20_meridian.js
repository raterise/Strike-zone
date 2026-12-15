/* ================= MERIDIAN (M5.5 greybox): an original superyacht map, rough shapes only =================
   Plan 140 x 35 m, x from the stern (0) to the bow (140), z from starboard (0) to port (35); world = plan - (70,17.5).
   Three levels: L1 under the deck (y 0), the main deck (y 3.4), L3 in the two rooms and on the helipad (y 6.8).
   Lanes: the starboard promenade (long, broken by a lifeboat), the middle (beach club > glass atrium > pool deck >
   dining terrace > salon/bridge) and L1 below (port and starboard corridors in a loop, six ways up).
   Spawn A low in the stern garage, spawn B high on the bow helipad (its way down is an exposed ramp).
   Fall overboard and you climb back aboard at the stern after a few seconds. See docs/plans/m5.5-meridian.md. */
const MER={L2:3.4,L3:6.8,ROOF:10.2};if(typeof PLAYB!=='undefined')PLAYB.meridian=[72,19];
function genMeridian(){MAP=76;seed=5505;PS=5505;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,70,17.5),{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}=K,L2=MER.L2,L3=MER.L3,RF=MER.ROOF;
  /* greybox colours: plain greys, the atrium cyan and the bridge amber so you can tell them apart */
  const G0=[.42,.44,.46],G1=[.55,.57,.59],G2=[.68,.69,.7],G3=[.32,.34,.36],DK=[.26,.28,.3],CY=[.45,.74,.82],AM=[.86,.62,.3],SEA=[.16,.33,.45],PL=[.28,.56,.7],GR=[.36,.5,.36];
  const LAMPS=[],lamp=(x,y,z)=>{glow(x,y,z,.3,[2.4,2.1,1.6]);LAMPS.push([X(x),y,Z(z),.3])};

  /* ---- the sea (flat colour, the overboard rule below catches anyone who lands in it) ---- */
  BEVEL_ON=false;try{for(const[x0,z0,x1,z1]of[[-90,-80,230,0],[-90,35,230,115],[-90,0,0,35],[140,0,230,35]])V(x0,z0,x1,z1,-.06,.0,SEA);
    for(const[x0,z0,x1,z1]of[[112,0,140,13],[112,22,140,35]])V(x0,z0,x1,z1,-.06,0,SEA)}finally{BEVEL_ON=true}
  /* ---- hull: L1 floor, outer walls up to the deck, and the solid bow ---- */
  V(0,0,112,35,-.02,.02,G3);
  S(0,0,112,1,0,L2,G0);S(0,34,112,35,0,L2,G0);S(0,1,1,34,0,L2,G0);
  for(let k=0;k<7;k++){const x0=112+k*4,w=17.5-(k+1)*2.4;S(x0,17.5-w,x0+4,17.5+w,0,L2,G0)}

  /* ======== LEVEL 1 (y 0) ======== */
  /* spawn A: the tender garage */
  ROOM(1,1,14,34,0,L2,[['e',4,4,0,2.6],['e',31,4,0,2.6]],G1);
  /* corridors: starboard z 1-6, port z 29-34; rooms between (z 6-29), each with doors onto both corridors */
  const rm=(x0,x1,nDoor,sDoor)=>{ROOM(x0,6.3,x1,28.7,0,L2,[['n',nDoor,2.4,0,2.4],['s',sDoor,2.4,0,2.4]],G1)};
  rm(16,30,23,23);rm(32,48,40,40);rm(80,94,86,88);
  /* engine room: the one big room down here, doors at both ends of both corridors, a catwalk across */
  ROOM(50,6.3,78,28.7,0,L2,[['n',54,2.4,0,2.4],['n',74,2.4,0,2.4],['s',56,2.4,0,2.4],['s',72,2.4,0,2.4]],G1);
  /* low platform through the middle (the pool deck is overhead, so it stays low) */
  S(54,15,74,19,0,.7,DK);ST(52,15,54,19,0,.7,'e',DK);ST(74,15,76,19,0,.7,'w',DK);
  for(const x of[58,64,70])for(const z of[10,24])S(x-1.2,z-1.4,x+1.2,z+1.4,0,1.8,G0);
  /* cross passages between the rooms (narrow), and the forward crossover */
  /* (gaps x 30-32 and 48-50 are open between room walls; walls close them off from the sea) */
  S(94,6.3,95,28.7,0,L2,G1);ROOM(95,1,104,34,0,L2,[['w',3.5,2.4,0,2.4],['w',31.5,2.4,0,2.4]],G1);
  S(104,1,112,34,0,L2,G0);
  /* lamps all along level 1 */
  for(const x of[20,36,52,68,84,100])lamp(x,2.9,3.5);for(const x of[20,36,52,68,84,100])lamp(x,2.9,31.5);for(const[x,z]of[[7,10],[7,25],[40,18],[23,18],[87,18]])lamp(x,2.9,z);for(const[x,z]of[[60,12],[68,21]])lamp(x,2.3,z);

  /* ======== MAIN DECK (y 3.4) ======== */
  /* deck slab with holes for every way up from level 1 */
  const HOLES=[[9,6,14,10],[9,25,14,29],[19,9,23,15],[36,9,40,15],[66,23,71,27],[81,19,84,24],[60,30.5,64,33.5],[96,30.5,100,33.5],[84,2,88,5],[55,9,69,23]];
  SL(1,1,112,34,L2,HOLES,G2,G2);
  /* stairs up from L1: garage x2, dive locker > beach club, crew mess > atrium, engine room > pool deck, galley shaft > terrace, two port hatches, starboard stair > promenade */
  ST(9,6,14,10,0,L2,'e',G0);ST(9,25,14,29,0,L2,'e',G0);ST(19,9,23,15,0,L2,'s',G0);ST(36,9,40,15,0,L2,'s',G0);ST(66,23,71,27,0,L2,'w',G0);
  ST(81,19,84,24,0,L2,'n',G0);ST(60,30.5,64,33.5,0,L2,'e',G0);ST(96,30.5,100,33.5,0,L2,'e',G0);ST(84,2,88,5,0,L2,'w',G0);
  /* rails round the open deck edge (the sea is a fall away) */
  RAIL(1,1,112,1.25,L2,1.05,G1);RAIL(1,33.75,112,34,L2,1.05,G1);RAIL(1,1,1.25,34,L2,1.05,G1);
  for(let k=0;k<7;k++){const x0=112+k*4,w=17.5-(k+1)*2.4;RAIL(x0,17.5-w-.25,x0+4,17.5-w,L2,1.05,G1);RAIL(x0,17.5+w,x0+4,17.5+w+.25,L2,1.05,G1)}
  /* bulkheads: the promenade (z 1-6) and the port side deck (z 29-34) are separate lanes, with set openings into the middle */
  const BW=(z0,z1,gaps)=>{let u=14;for(const[c,w]of gaps){S(u,z0,c-w/2,z1,L2,L3,G1);S(c-w/2,z0,c+w/2,z1,L2+2.6,L3,G1);u=c+w/2}S(u,z0,112,z1,L2,L3,G1)};
  BW(6,6.3,[[21,3.5],[41,3],[78,4],[104,3]]);BW(28.7,29,[[21,3.5],[41,3],[61,4],[78,4],[92,3]]);
  /* stern deck over the garage; the stair up to the beach club roof (spawn A's early height) */
  ST(4,14,14,17.5,L2,L3,'e',G0);S(4,13.75,14,14,L2,L2+1,G1);
  /* beach club: open-sided, a bar */
  S(16,16,18,24,L2,L2+1.1,G0);S(26,8,28,10,L2,L2+1.1,G0);S(26,26,28,28,L2,L2+1.1,G0);
  for(const[x,z]of[[15,6.6],[27.6,6.6],[15,28.4],[27.6,28.4]])S(x,z,x+.4,z+.4,L2,L3,G1);
  /* glass atrium: cyan glass walls with doors on all four sides; stair up to the gallery inside */
  ROOM(30,6.3,52,28.7,L2,L3,[['w',18,4,L2,2.6],['e',18,4,L2,2.6],['n',41,3,L2,2.6],['s',41,3,L2,2.6]],CY,.15);
  ST(43,23,50,27,L2,L3,'e',G0);
  /* pool deck: a pool you can drop into, a sunken bar in it, planters and lounger stacks */
  const PY=L2-.6;V(55,9,69,23,PY-.2,PY,PL);COLL.push({x0:X(55),x1:X(69),y0:PY-.2,y1:PY,z0:Z(9),z1:Z(23)});
  ST(55,13,57,19,PY,L2,'w',G1);ST(67,13,69,19,PY,L2,'e',G1);S(60,13.5,64,18.5,PY,PY+1.1,CY);
  for(const[x,z]of[[53,24.5],[70,24.5],[53,7.5],[70,7.5]])S(x-.8,z-.7,x+.8,z+.7,L2,L2+1.2,GR);
  for(const[x,z]of[[58,26],[63.5,26]])S(x-1.4,z-.6,x+1.4,z+.6,L2,L2+.85,G0);
  /* dining terrace: tables (low cover) */
  for(const[x,z]of[[75,10],[75,22],[80,14],[76,16],[81,9]])S(x-.7,z-.7,x+.7,z+.7,L2,L2+.95,G0);
  /* main salon (under the bridge): doors west, starboard, port; a stair up inside, no way down */
  ROOM(86,6.3,110,28.7,L2,L3,[['w',18,4,L2,2.6],['n',104,3,L2,2.6],['s',92,3,L2,2.6],['e',18,2.6,L2,2.4]],G1);
  ST(88,22,96,26,L2,L3,'e',G0);
  /* owner's lounge, the bow deck, and the stairs up to the helipad */
  ROOM(110,9,118,26,L2,L3,[['w',18,2.6,L2,2.4],['e',13,2.6,L2,2.4],['e',22,2.6,L2,2.4]],G1);
  ST(118,19,124,22,L2,L3+.8,'e',G0);/* helipad has a hole over this stair */
  /* promenade cover: lockers and, mid-ship, a lifeboat that blocks the lane */
  for(const x of[36,96])S(x,1.6,x+2.2,3,L2,L2+1.3,G0);S(56,1.4,64,5.6,L2,L2+2.3,[.82,.84,.86]);

  /* ======== LEVEL 3 (y 6.8) ======== */
  /* beach club roof */
  SL(14,1,29,34,L3,[],G2,G2);RAIL(14,1,29,1.25,L3,1.05,G1);RAIL(14,33.75,29,34,L3,1.05,G1);RAIL(14,1,14.25,14,L3,1.05,G1);RAIL(14,17.5,14.25,34,L3,1.05,G1);
  /* atrium gallery: a U-shaped balcony round an open void, windows all round, roof above */
  SL(30,6.3,52,28.7,L3,[[35,11,47,24],[43,23,50,27]],G2,G2);
  RAIL(35,10.75,47,11,L3,1.05,CY);RAIL(35,24,43,24.25,L3,1.05,CY);RAIL(34.75,11,35,24,L3,1.05,CY);RAIL(47,11,47.25,23,L3,1.05,CY);
  ROOM(30,6.3,52,28.7,L3,RF,[['n',36,4,L3+1,1.4],['n',46,4,L3+1,1.4],['s',36,4,L3+1,1.4],['s',46,4,L3+1,1.4],['w',12,3,L3+1,1.4],['w',24,3,L3+1,1.4],['e',12,3,L3+1,1.4],['e',18,2.4,L3,2.4]],CY,.15);
  SL(30,6.3,52,28.7,RF,[],G1,G1);
  /* sun deck round the bridge, out over the port side deck; two outside stairs (terrace, port deck) */
  SL(84,6,112,34,L3,[[88,22,96,26],[100,31,108,34]],G2,G2);ST(76,25,84,28.5,L2,L3,'e',G0);S(76,24.75,84,25,L2,L3,G1);ST(100,31,108,34,L2,L3,'e',G0);
  RAIL(84,6,112,6.25,L3,1.05,G1);RAIL(84,33.75,100,34,L3,1.05,G1);RAIL(84,6,84.25,25,L3,1.05,G1);
  /* the bridge: amber-lit helm room, windows forward and to starboard (shootable from the promenade), a back door onto the sun deck */
  ROOM(88,8,108,27,L3,RF,[['w',13,2.4,L3,2.4],['w',22,2.4,L3,2.4],['n',94,5,L3+1,1.5],['n',102,5,L3+1,1.5],['e',13,4,L3+1,1.5],['e',21,4,L3+1,1.5],['s',100,2.4,L3,2.4]],AM);
  SL(88,8,108,27,RF,[],G1,G1);S(103,14,106,21,L3,L3+1.1,G0);
  /* helipad, a short walkway to the sun deck, and the exposed open ramp down the starboard side onto the promenade */
  SH(116,6,136,29,L3+.5,L3+.8,[[118,19,124,22]],G2,G2);ST(112,15,116,20,L3,L3+.8,'e',G0);
  for(const[x,z]of[[116,6],[116,28.8],[135.8,6],[135.8,28.8]])S(x,z,x+.2,z+.2,L2,L3+.5,G1);
  {const n=20;for(let k=0;k<n;k++){const x0=114-(k+1)*.8,y=L2+(L3+.8-L2)*(n-k)/n;S(x0,1.4,x0+.8,5.6,L2,y,G2)}S(114,1.4,116,7,L3+.5,L3+.8,G2)}

  /* ---- lights on deck ---- */
  for(const x of[20,40,60,80,100])lamp(x,L3-.4,3.5);for(const x of[20,40,60,80,100])lamp(x,L3-.4,31.5);
  for(const[x,z]of[[41,18],[98,17.5],[62,16]])lamp(x,RF-.4,z);

  /* ---- spawns: A at the stern (garage and stern deck), B at the bow (helipad and bow deck); some mid-ship for FFA ---- */
  protoSpawns(K,[[4,6,.5],[4,17.5,.5],[4,29,.5],[8,12,.5],[8,23,.5],[11,17.5,.5],[5,9,L2+.5],[5,26,L2+.5],[10,22,L2+.5],
    [122,10,L3+1.4],[126,17.5,L3+1.4],[130,24,L3+1.4],[132,12,L3+1.4],[126,25,L3+1.4],[121,15,L3+1.4],[128,17.5,L2+.5],[122,8,L2+.5],[122,27,L2+.5],
    [23,18,.5],[40,18,.5],[64,13,.5],[87,18,.5],[100,18,.5],[62,31.5,.5],[45,3.5,.5],[21,20,L2+.5],[78,18,L2+.5],[98,13,L2+.5],[41,3.5,L2+.5],[41,31.5,L2+.5]]);
  ROAMS=[[41,9,16,2,L3,14],[98,17,16,14,L3,16],[64,17,20,6,0,14],[41,18,16,14,L2,12],[62,16,14,10,PY,12],[20,18,12,20,L3,10]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAPOL=[[0,1],[112,1],[140,17.5],[112,34],[0,34]].map(([x,z])=>[X(x),Z(z)]);
  /* ---- objectives: S&D attackers come from the stern; hardpoint rotates through all three levels ---- */
  bombSites(a,[{n:'A',x:X(64),z:Z(11.5),y:0,r:2.6},{n:'B',x:X(97),z:Z(13),y:L3,r:2.4}]);
  MAT=0;buildHills([{n:'ATRIUM GALLERY',x:X(41),z:Z(8.7),w:16,d:4,y:L3},{n:'ATRIUM',x:X(41),z:Z(20.5),w:14,d:7,y:L2},{n:'POOL DECK',x:X(58),z:Z(26),w:7,d:4,y:L2},{n:'ENGINE ROOM',x:X(64),z:Z(17.5),w:18,d:12,y:0},{n:'SUN DECK',x:X(92),z:Z(31.5),w:14,d:4,y:L3}]);
  mountLamps(a,LAMPS);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.meridian=genMeridian;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.meridian)ENVS.meridian=Object.assign({},ENVS.aegean,{cloud:0})}}
MAPS.meridian={n:'MERIDIAN',d:'Greybox. A superyacht at sea: a glass atrium and the bridge, a pool deck between them, a crew deck below.',tags:['140 × 35 M','GREYBOX','THREE LEVELS']};

/* ---- overboard: land in the sea and you climb back aboard at the stern a few seconds later ---- */
function merInHull(x,z){const px=x+70,pz=z+17.5;if(px<0||pz<0||pz>35)return false;if(px<=112)return true;if(px>140)return false;const w=17.5*(140-px)/28;return Math.abs(pz-17.5)<=w+.4}
{const _up=update;update=function(dt){_up(dt);if(MAPID!=='meridian'||state!=='play'||!me||me.dead)return;
  if(!me.overT&&me.y<.6&&me.ground&&!merInHull(me.x,me.z)){me.overT=T+2.5;pop('OVERBOARD · CLIMBING BACK ABOARD','#4fd6e8')}
  if(me.overT){me.vx*=.9;me.vz*=.9;if(T>=me.overT){me.overT=0;me.x=X0M(4);me.z=17.5-17.5+(me.z>0?6:-6);me.y=.05;me.vx=me.vz=me.vy=0;me.yaw=-Math.PI/2}}}}
const X0M=x=>x-70;
