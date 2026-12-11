/* ======================= DEAD MALL (M5 greybox, new map) =======================
   Plan 112 x 84 m, (0,0) at the north-west corner. Heights: loading dock 0, mall ground floor and food court 3,
   upper ring and garage deck 7, skylight bridge and garage roof 11, mall roof 15 (open skylight over the atrium).
   Load with ?map=mall. Blue starts at the west entrance, red in the department store to the east. */
const MC={floor:[.74,.71,.66],floor2:[.66,.63,.58],wall:[.72,.69,.64],wall2:[.6,.58,.55],trim:[.42,.4,.38],dark:[.22,.21,.22],glass:[.36,.44,.5],
  shopA:[.62,.22,.2],shopB:[.2,.42,.55],shopC:[.75,.6,.2],shopD:[.3,.5,.32],shopE:[.5,.3,.55],tile:[.55,.6,.58],conc:[.55,.55,.53],conc2:[.45,.45,.44],asph:[.3,.3,.31],
  car1:[.5,.12,.1],car2:[.2,.26,.34],car3:[.72,.72,.7],plant:[.34,.4,.22],seat:[.45,.12,.14],screen:[2,2,2.1],rack:[.35,.35,.38]};
function genMall(){MAP=58;seed=4242;PS=4242;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,56,42),{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}=K,G=3,U=G+4,T=G+8,R=G+12;
  /* walls by height band: bands [[y0,y1,doors]], doors [side, centre, width, bottom, height] */
  const WALLS=(x0,z0,x1,z1,bands,c,t)=>{for(const[y0,y1,d]of bands)ROOM(x0,z0,x1,z1,y0,y1,d,c,t)};
  /* ---- ground: slab at 3 everywhere except the sunken loading dock ---- */
  const dock=[36,66,78,85];SH(-1,-1,113,85,0,G,[dock],MC.conc2,MC.asph);flat(a,-260,-260,260,260,G-.02,[.28,.28,.29]);
  flat(a,X(14.3),Z(20.3),X(91.7),Z(65.7),G+.005,MC.floor);for(let x=16;x<92;x+=4)flat(a,X(x),Z(20.3),X(x+.06),Z(65.7),G+.01,MC.floor2);for(let z=22;z<66;z+=4)flat(a,X(14.3),Z(z),X(91.7),Z(z+.06),G+.01,MC.floor2);
  /* ---- parking garage (north): street level under a deck at 7, roof at 11 over the east half ---- */
  S(18,2,96,18,U-.3,U,MC.conc,MC.asph);S(58,2,96,18,T-.3,T,MC.conc,MC.asph);
  for(let x=22;x<96;x+=9)for(const z of[3,17]){S(x-.4,z-.4,x+.4,z+.4,G,U-.3,MC.conc2);if(x>58)S(x-.4,z-.4,x+.4,z+.4,U,T-.3,MC.conc2)}
  for(const[x0,x1,y]of[[18,96,U],[58,96,T]]){RAIL(x0,1.7,x1,2,y,1,MC.conc2);if(y===T)RAIL(x0,18,x1,18.3,y,1,MC.conc2)}RAIL(18,18,50,18.3,U,1,MC.conc2);RAIL(56,18,88,18.3,U,1,MC.conc2);
  ST(10,4,18,10,G,U,'e',MC.conc2,MC.asph);ST(50,11,58,17,U,T,'e',MC.conc2,MC.asph);ST(96,10,104,16,G,T,'w',MC.conc2,MC.conc);
  for(let x=20;x<96;x+=4.5)for(const z of[5.5,14.5])flat(a,X(x),Z(z-2.5),X(x+.1),Z(z+2.5),U+.01,[.85,.85,.8]);
  const car=(x,z,ry,y,c)=>{rotSolid(a,X(x),y,Z(z),1.9,1.25,4.3,c,c.map(v=>v*.85),ry);box(a,X(x),y+1.25,Z(z),1.6,.55,2.3,MC.dark,null,ry)};
  for(const[x,z,y,c]of[[24,6,U,MC.car1],[33,14,U,MC.car2],[45,6,U,MC.car3],[64,14,U,MC.car2],[73,5,U,MC.car1],[86,14,U,MC.car3],[66,6,T,MC.car3],[79,14,T,MC.car1],[90,6,T,MC.car2],[30,8,G,MC.car3],[48,14,G,MC.car1],[70,9,G,MC.car2],[4,60,G,MC.car1],[6,26,G,MC.car2]])car(x,z,Math.PI/2+PR(-.15,.15),y,c);
  /* bridges from the garage deck into the mall's upper floor and the department store */
  S(28.8,18,31.2,20.3,U-.3,U,MC.conc);S(68.8,18,71.2,20.3,U-.3,U,MC.conc);S(92.8,18,95.2,22.3,U-.3,U,MC.conc);
  /* ---- entrance vestibule (west) ---- */
  WALLS(2,34,14,50,[[G,G+5,[['w',38,2.4,G,2.6],['w',46,2.4,G,2.6],['e',42,4,G,3],['n',8,2.4,G,2.6]]]],MC.glass,.2);S(2,34,14,50,G+5,G+5.3,MC.trim);
  for(let z=34.5;z<50;z+=3)V(1.9,z,2.1,z+.12,G,G+5,MC.trim);V(5,40,7,44,G,G+.9,MC.trim);
  /* ---- mall shell: three bands of wall with doors at each level ---- */
  const shopN=[20.5,30.5,40.5,50.5,60.5,70.5];
  WALLS(14,20,92,66,[[G,U,[['w',42,4,G,3],...shopN.map(c=>['n',c,2.4,G,2.6]),['n',84,3,G,2.8],['s',41,3,G,2.8],['s',73,3,G,2.8],['e',21,1.6,G,2.6],['e',64,3.4,G,2.8]]],
    [U,T,[['n',30,2.4,U,2.6],['n',70,2.4,U,2.6],['w',30,3,U+1,1.6],['w',54,3,U+1,1.6]]],[T,R,[['n',50,8,T+1,2],['s',50,8,T+1,2]]]],MC.wall2,.4);
  SH(14,20,92,66,R,R+.3,[[32,32,70,52]],MC.wall2,MC.trim);for(let x=32;x<=70;x+=6.3)V(x,32,x+.3,52,R,R+.4,MC.trim);for(let z=32;z<=52;z+=5)V(32,z,70,z+.3,R,R+.4,MC.trim);
  /* upper floor (7) everywhere inside except the atrium void and stairwells */
  SL(14.4,20.4,91.6,65.6,U,[[32,32,70,52],[104,46,107.5,54.4]],MC.trim,MC.floor);
  /* ---- shops: two rows, two floors, a door on the atrium side and one at the back ---- */
  const shopCols=[MC.shopA,MC.shopB,MC.shopC,MC.shopD,MC.shopE,MC.shopB];
  for(const x of[16,26,36,46,56,66,76]){S(x-.15,20.4,x+.15,28,G,T,MC.wall);S(x-.15,56,x+.15,61.6,G,T,MC.wall)}
  WALLS(16,28,76,28.3,[[G,U,shopN.map(c=>['s',c,2.6,G,2.8])],[U,T,shopN.map(c=>['s',c-2,2.6,U,2.8])]],MC.wall,.3);
  WALLS(16,55.7,76,56,[[G,U,shopN.map(c=>['n',c,2.6,G,2.8])],[U,T,shopN.map(c=>['n',c+2,2.6,U,2.8])]],MC.wall,.3);
  WALLS(16,61.7,76,62,[[G,U,shopN.map(c=>['n',c,2.4,G,2.6])],[U,T,shopN.map(c=>['n',c+2,2.4,U,2.6])]],MC.wall2,.3);
  shopN.forEach((c,i)=>{for(const[z,dz]of[[28.35,0],[55.65,0]]){V(c-4,z-.05,c+4,z+.05,U-.9,U-.3,shopCols[i]);V(c-4,z-.05,c+4,z+.05,T-.9,T-.3,shopCols[(i+3)%6])}
    S(c-3,22,c-1,23.2,G,G+1.1,MC.rack);S(c+1,57.2,c+3,58.4,G,G+1.1,MC.rack);S(c-3.5,24,c-2.3,26,U,U+1.1,MC.trim);glow(c,U-.4,24,.5,[1.6,1.5,1.3]);glow(c,U-.4,58.5,.5,[1.6,1.5,1.3])});
  /* service corridor behind the south shops: dark, with storage cages */
  for(let x=20;x<90;x+=10){glow(x,U-.4,64,.35,[1.9,1.6,1]);S(x+3,64.6,x+5,65.6,G,G+1.6,MC.rack)}S(76,62,76.3,66,G,U,MC.wall2);S(76,62,76.3,64.2,G,U,MC.wall2);
  /* ---- atrium: food court at 3, escalators up to the ring at 7, rails, top landings and the skylight bridge at 11 ---- */
  flat(a,X(32),Z(32),X(70),Z(52),G+.012,MC.tile);
  ST(34,32,38,40,G,U,'n',MC.trim,[.5,.5,.52]);ST(64,44,68,52,G,U,'s',MC.trim,[.5,.5,.52]);
  for(const[x0,z0,x1,z1]of[[32,31.7,34,32],[38,31.7,70,32],[32,52,64,52.3],[68,52,70,52.3],[31.7,32,32,52],[70,32,70.3,52]])RAIL(x0,z0,x1,z1,U,1.05,MC.glass);
  S(46,27.6,56,32,T-.3,T,MC.trim,MC.floor);S(44,52,56,57,T-.3,T,MC.trim,MC.floor);ST(40,52,44,57,U,T,'e',MC.trim,[.5,.5,.52]);ST(56,27.6,62,31.9,U,T,'w',MC.trim,[.5,.5,.52]);
  S(49,32,53,52,T-.3,T,MC.trim,MC.floor);RAIL(48.85,32,49,52,T,1.05,MC.glass);RAIL(53,32,53.15,52,T,1.05,MC.glass);
  RAIL(46,27.45,56,27.6,T,1.05,MC.glass);RAIL(44,57,56,57.15,T,1.05,MC.glass);RAIL(46,32,49,32.15,T,1.05,MC.glass);RAIL(53,32,56,32.15,T,1.05,MC.glass);RAIL(44,51.85,49,52,T,1.05,MC.glass);RAIL(53,51.85,56,52,T,1.05,MC.glass);
  for(const[x,z]of[[39,36],[45,40],[56,38],[60,46],[42,46],[58,34],[46,48],[62,40]]){S(x-.7,z-.7,x+.7,z+.7,G,G+.75,MC.trim,[.6,.55,.5]);for(const[dx,dz]of[[1.2,0],[-1.2,0]])S(x+dx-.25,z+dz-.25,x+dx+.25,z+dz+.25,G,G+.45,MC.dark)}
  for(const[x0,z0]of[[42,35],[52,43],[58,48]]){WALLS(x0,z0,x0+4,z0+3,[[G,G+2.4,[['s',x0+2,2.4,G,1.1],['n',x0+2,2.4,G,1.1]]]],MC.shopC,.2);S(x0,z0,x0+4,z0+3,G+2.4,G+2.6,MC.shopA)}
  for(const[x,z]of[[33,50],[69,34],[33,34],[69,50]]){S(x-.9,z-.9,x+.9,z+.9,G,G+.8,MC.trim);blobs(a,X(x),G+.8,Z(z),5,.55,MC.plant,[.4,.36,.2],.4)}
  box(a,X(51),G,Z(42),3,.3,3,MC.trim);ncyl(a,[X(51),G+.3,Z(42)],[X(51),G+.6,Z(42)],1.6,1.6,[.3,.5,.55],10);
  for(let k=0;k<14;k++)box(a,X(PR(34,68)),G+.01,Z(PR(34,50)),PR(.3,.9),.02,PR(.3,.9),[.75,.82,.85],null,PR(0,3));
  /* ---- cinema on the upper floor: stepped seating, a screen, a projection booth ---- */
  WALLS(80,28,92,42,[[U,T+1.5,[['w',34,2.4,U,2.6],['s',86,2.4,U,2.6]]]],MC.dark,.3);S(80,28,92,42,T+1.5,T+1.8,MC.trim);
  ST(81,30,91,38,U,U+2.6,'n',MC.seat,[.35,.1,.12]);for(let z=31;z<38;z+=1.6)V(81,z,91,z+.25,U+.3+(38-z)*.32,U+.9+(38-z)*.32,MC.seat);
  V(81,41.7,91,41.9,U+1.2,U+4.8,MC.screen);box(g,X(86),U+3,Z(41.85),9.8,3.4,.05,[1.3,1.3,1.4]);S(84,28.3,88,30,U+2.6,U+2.9,MC.trim);
  /* ---- department store (east): two big floors, racks and mannequins, five ways in ---- */
  WALLS(92,22,110,62,[[G,U,[['w',34,3,G,2.8],['w',50,3,G,2.8],['n',101,3,G,2.8],['s',101,3,G,2.8],['e',42,3,G,2.8]]],[U,G+9,[['w',42,3,U,2.8],['n',94,2.4,U,2.6],['e',30,3,U+1,1.6],['e',54,3,U+1,1.6]]]],MC.wall,.4);
  S(92,20,92.4,22,G,R,MC.wall2);S(92,62,92.4,66,G,R,MC.wall2);S(92,22,110,62,G+9,G+9.3,MC.trim);
  ST(104,46.2,107.5,54.2,G,U,'n',MC.trim,[.5,.5,.52]);
  for(let k=0;k<18;k++){const x=PR(94,108),z=PR(24,60),y=k%2?U:G;if(x>103&&z>44&&z<56)continue;S(x-.9,z-.25,x+.9,z+.25,y,y+1.3,MC.rack,[.6,.6,.62]);V(x-.8,z-.5,x+.8,z+.5,y+.5,y+1.2,[.7,.4,.5])}
  for(let k=0;k<14;k++){const x=PR(94,108),z=PR(24,60),y=k%2?U:G;if(x>103&&z>44&&z<56)continue;ncyl(a,[X(x),y,Z(z)],[X(x),y+1.75,Z(z)],.2,.16,[.85,.82,.78],6)}
  for(const[x,z]of[[97,30],[103,40],[97,54],[105,28]])for(const y of[G,U])glow(x,y+3.4,z,.6,[1.8,1.7,1.5]);
  /* ---- loading dock (0): stairs down from the service corridor, trucks, pallets ---- */
  ST(38,66,44,74,0,G,'n',MC.conc2,MC.conc);ST(70,66,76,74,0,G,'n',MC.conc2,MC.conc);flat(a,X(36),Z(66),X(78),Z(85),.01,[.36,.36,.36]);
  for(const[x,ry,c]of[[51,0,MC.car3],[62,.08,MC.shopB]]){rotSolid(a,X(x),0,Z(79),2.6,3.2,8,c,c.map(v=>v*.85),ry);rotSolid(a,X(x),0,Z(73.6),2.4,2.4,2.6,MC.car1,MC.car1,ry)}
  for(const[x,z]of[[45,80],[56,70],[72,80],[40,82]]){S(x-.6,z-.6,x+.6,z+.6,0,1.2,[.5,.38,.22],[.6,.46,.28])}for(let x=40;x<78;x+=8)glow(x,G-.3,66.4,.5,[2.2,1.8,1.1]);
  /* ---- skyline, edges ---- */
  for(let k=0;k<36;k++){const t=k/36*6.283,r=PR(78,120),x=Math.cos(t)*r,z=Math.sin(t)*r,w=PR(10,24);box(a,x,G,z,w,PR(10,40),w*PR(.7,1.2),[.42,.42,.44],[.3,.3,.32])}
  for(const[x0,z0,x1,z1]of[[-2,-2,0,86],[112,-2,114,86],[-2,-2,114,0],[-2,84,114,86]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});
  /* ---- objectives, spawns, bot roam points ---- */
  const sites=[{n:'A',x:X(63),z:Z(38),y:G,r:3.4},{n:'B',x:X(100),z:Z(30),y:G,r:3.4}];bombSites(a,sites);
  for(const st of sites){solid(a,st.x+1.5,st.y,st.z,1.5,.95,1.1,PAL.wood,PAL.wood.map(v=>v*1.12));box(a,st.x+1.7,st.y+.95,st.z,.9,.6,.8,[.3,.34,.24],[.36,.4,.28])}
  protoSpawns(K,[[4,30],[4,54],[6,42,G+1],[10,40,G+1],[10,46,G+1],[2.5,64],[8,20],[12,70],[104,26,G+1],[106,40,G+1],[100,58,G+1],[96,46,G+1],[104,32,U+1],[98,58,U+1],[110,70],[108,12],[30,8,G+1],[86,10,U+1],[57,76,.5],[24,40,U+1],[80,58,U+1]]);
  ROAMS=[[51,42,3,16,T],[76,10,14,6,T],[36,10,12,6,U],[50,26,16,3,U],[86,32,6,3,U+2],[98,40,8,12,U],[57,76,14,6,0],[24,40,10,12,U],[50,64,30,2,G]].map(([x,z,w,d,y])=>({x:X(x),z:Z(z),w,d,y}));
  MAT=0;buildHills([{n:'FOOD COURT',x:X(51),z:Z(40),w:14,d:12,y:G},{n:'WEST RING',x:X(23),z:Z(42),w:12,d:14,y:U},{n:'GARAGE ROOF',x:X(76),z:Z(10),w:16,d:10,y:T},{n:'LOADING DOCK',x:X(57),z:Z(76),w:16,d:12,y:0},{n:'DEPT STORE',x:X(100),z:Z(40),w:12,d:12,y:G}]);
  staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.mall=genMall;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.mall)ENVS.mall={sky:[.62,.66,.72],fog:[.58,.6,.64],sun:[1.15,1.1,1.02],amb:[.62,.62,.66],fd:.0035,halo:[.9,.9,.88],cloud:1,bloom:.16}}}
