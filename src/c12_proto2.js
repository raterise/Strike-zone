/* ================= M5 greyboxes: Ashfall and Stackyard rebuilt with real elevation =================
   Built from the layout plans. They sit alongside the live maps (load with ?map=ashfall5 or ?map=yard5) until approved.
   Plan coordinates have (0,0) at the north-west corner; protoKit converts them to world space. */
function protoKit(a,g,ox,oz){const X=x=>x-ox,Z=z=>z-oz;
  const S=(x0,z0,x1,z1,y0,y1,c,ct)=>{if(x1-x0<.01||z1-z0<.01||y1-y0<.01)return;solid(a,X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,c,ct||c)};
  const V=(x0,z0,x1,z1,y0,y1,c,ct)=>box(a,X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,c,ct||c);
  const SH=(x0,z0,x1,z1,y0,y1,holes,c,ct)=>{const xs=[x0,x1],zs=[z0,z1];for(const h of holes){for(const v of[h[0],h[2]])if(v>x0&&v<x1)xs.push(v);for(const v of[h[1],h[3]])if(v>z0&&v<z1)zs.push(v)}
    xs.sort((p,q)=>p-q);zs.sort((p,q)=>p-q);
    for(let i=0;i<zs.length-1;i++){let run=null;for(let j=0;j<xs.length-1;j++){const cx=(xs[j]+xs[j+1])/2,cz=(zs[i]+zs[i+1])/2,hole=holes.some(h=>cx>h[0]&&cx<h[2]&&cz>h[1]&&cz<h[3]);
      if(!hole){if(!run)run=[xs[j],xs[j+1]];else run[1]=xs[j+1]}else if(run){S(run[0],zs[i],run[1],zs[i+1],y0,y1,c,ct);run=null}}if(run)S(run[0],zs[i],run[1],zs[i+1],y0,y1,c,ct)}};
  const ST=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>stairRun(a,X(x0),X(x1),Z(z0),Z(z1),y0,y1,dir,c,ct||c);
  /* a floor slab with its top at y and holes for stairwells or drops */
  const SL=(x0,z0,x1,z1,y,holes,c,ct)=>SH(x0,z0,x1,z1,y-.3,y,holes||[],c,ct);
  /* four walls with door and window gaps: [side, centre along the side, width, bottom, height] */
  const ROOM=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{t=t||.3;for(const side of['n','s','w','e']){const along=side==='n'||side==='s',L0=along?x0:z0,L1=along?x1:z1,ds=doors.filter(d=>d[0]===side).sort((p,q)=>p[1]-q[1]);
      /* walls are drawn 6 mm proud on each face (collision exact) so floor-slab edges and anything else flush with a wall face sit inside it instead of flickering against it */
      const SW=(x0,z0,x1,z1,y0,y1,c)=>{if(x1-x0<.01||z1-z0<.01||y1-y0<.01)return;const cx=X((x0+x1)/2),cz=Z((z0+z1)/2),sx=x1-x0,sz=z1-z0,e=.006;box(a,cx,y0-.012,cz,sx+2*e,y1-y0,sz+2*e,c,c);COLL.push({x0:cx-sx/2,x1:cx+sx/2,y0,y1:y0+(y1-y0),z0:cz-sz/2,z1:cz+sz/2})};
      const seg=(u0,u1,v0,v1)=>{if(u1-u0<.05||v1-v0<.05)return;if(along){const zz=side==='n'?z0:z1-t;SW(u0,zz,u1,zz+t,v0,v1,c)}else{const xx=side==='w'?x0:x1-t;SW(xx,u0,xx+t,u1,v0,v1,c)}};
      let u=L0;for(const[,cc,w,db,dh]of ds){seg(u,cc-w/2,y0,y1);seg(cc-w/2,cc+w/2,y0,db);seg(cc-w/2,cc+w/2,db+dh,y1);u=cc+w/2}seg(u,L1,y0,y1)}};
  /* low wall / railing along a line */
  const RAIL=(x0,z0,x1,z1,y,h,c)=>S(x0,z0,x1,z1,y,y+(h||1),c);
  const glow=(x,y,z,s,c)=>box(g,X(x),y,Z(z),s||.4,.2,s||.4,c||[2.4,2.1,1.6]);
  return{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}}
function protoSpawns(K,pts){for(const[x,z,yh]of pts){const X=K.X(x),Z=K.Z(z),y=floorAt(X,Z,.5,yh==null?60:yh);if(!blockedAt(X,Z,.6,y+.1,y+2))SPAWNS.push([X,Z,y])}}

/* ======================= ASHFALL M5 =======================
   Plan 120 x 84 m. Heights: metro station 0, street 4, overpass deck 10, church tower floors 4/10/16, hotel 4/7/10,
   market hall roof 10, apartments 4/7/10/13 and roof 16. Plank bridges at 10 link hotel - market roof - apartments. */
function genAshfall5(){MAP=61;seed=4021;PS=4021;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,60,42),{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}=K,G=4,P=PAL;
  /* street level slab with the metro station hollowed out under the crossroads, plus three stairwells */
  const hall=[30,38,90,50],wells=[[22,41,30,47],[90,41,98,47],[57,50,63,58]];
  SH(-1,-1,121,85,0,G,[hall,...wells],P.conc2,P.asph);S(30,38,90,50,G-.4,G,P.conc2,P.asph);
  ST(22,41,30,47,0,G,'w',P.conc2,P.conc);ST(90,41,98,47,0,G,'e',P.conc2,P.conc);ST(57,50,63,58,0,G,'s',P.conc2,P.conc);
  for(const[x0,z0,x1,z1]of wells){RAIL(x0,z0-.3,x1,z0,G,1,P.metal);RAIL(x0,z1,x1,z1+.3,G,1,P.metal)}
  /* metro hall: platforms, tracks, a stalled two-car train, pillars, lights */
  flat(a,X(30),Z(38),X(90),Z(50),.01,[.42,.41,.39]);for(let x=33;x<90;x+=4)for(const z of[39.5,48.5])glow(x,G-.55,z,.4,[2.3,2.3,2.1]);S(30,38,90,42.3,0,.4,P.conc,P.side);S(30,45.7,90,50,0,.4,P.conc,P.side);for(const z of[42.2,45.7])V(30,z,90,z+.1,.4,.42,[.85,.75,.2]);
  
  for(const x0 of[37,61]){ROOM(x0,42.3,x0+21,45.7,.4,3.2,[['n',x0+4,2.4,.4,2.8],['n',x0+16,2.4,.4,2.8],['s',x0+10.5,2.4,.4,2.8]],[.55,.55,.58],.2);S(x0,42.3,x0+21,45.7,.4,.6,[.3,.3,.32]);V(x0,42.3,x0+21,45.7,3.2,3.4,[.45,.45,.48]);
    for(let x=x0+2;x<x0+20;x+=3)V(x,42.25,x+1.6,42.3,1.6,2.6,[.2,.25,.3]);V(x0,44.2,x0+21,44.35,3.2,3.25,[.8,.2,.15])}
  for(let x=34;x<90;x+=8)for(const z of[40.4,47.6])S(x-.4,z-.4,x+.4,z+.4,0,G-.4,P.conc);for(let x=34;x<90;x+=8)glow(x,G-.6,44,.6,[2.2,2.2,2]);
  /* street dressing: road lines, kerbs, wrecks, barriers, rubble, fires */
  flat(a,X(-1),Z(36),X(121),Z(52),G+.005,P.asph2);flat(a,X(54),Z(-1),X(66),Z(85),G+.005,P.asph2);for(let x=2;x<120;x+=6)flat(a,X(x),Z(43.9),X(x+3),Z(44.1),G+.01,P.line);
  for(const[x,z,ry,c]of[[44,40,.3,P.soot],[71,46,2.6,P.rust2],[60,30,1.5,P.soot],[18,45,1.8,P.rust2],[102,40,.9,P.soot],[60,66,.2,P.rust2]]){rotSolid(a,X(x),G,Z(z),1.9,1.3,4.3,c,P.dark,ry);box(a,X(x),G+1.3,Z(z),1.5,.5,2.2,P.dark,null,ry)}
  rotSolid(a,X(52),G,Z(34),2.6,3,11,[.55,.42,.16],[.4,.3,.12],.4);
  for(const[x,z,ry]of[[36,36,0],[84,36,0],[36,52,0],[84,52,0],[60,22,Math.PI/2],[48,58,Math.PI/2]])rotSolid(a,X(x),G,Z(z),3,.9,.6,P.conc,P.conc,ry);
  for(let k=0;k<40;k++){const x=PR(2,118),z=PR(2,82);if(blockedAt(X(x),Z(z),1,G+.1,G+2))continue;const y=floorAt(X(x),Z(z),.5,G+.5);if(Math.abs(y-G)>.1)continue;box(a,X(x),G,Z(z),PR(.5,1.4),PR(.2,.6),PR(.5,1.4),prnd()<.5?P.conc2:P.brick2,null,PR(0,3))}
  for(const[x,z]of[[47,47],[73,41],[64,28],[30,32]]){FIRES.push([X(x),G,Z(z)]);box(a,X(x),G,Z(z),.9,.35,.9,P.dark)}
  /* collapsed overpass: deck at 10 on pillars, ramp down into the street, stairs at the west end */
  S(8,6,50,14,G+5.4,G+6,P.conc,P.asph);for(const x of[14,26,38])for(const z of[7,13])S(x-.6,z-.6,x+.6,z+.6,G,G+5.4,P.conc2);
  RAIL(8,5.7,50,6,G+6,1,P.conc2);RAIL(8,14,50,14.3,G+6,1,P.conc2);ST(50,6,72,14,G,G+6,'w',P.conc2,P.asph);ST(2,7,8,13,G,G+6,'e',P.conc2,P.conc);
  for(const[x,ry]of[[18,.2],[33,2.9],[44,1.4]]){rotSolid(a,X(x),G+6,Z(10),1.9,1.3,4.3,P.soot,P.dark,ry)}box(a,X(51),G+5.2,Z(4.5),4,.8,3,P.conc2,null,.5);
  /* church and its tower */
  ROOM(76,20,108,34,G,G+8,[['w',27,2.6,G,2.8],['e',27,2.6,G,2.8],['s',92,2.6,G,2.8],['n',100,2.4,G,2.6],['n',87,2.4,G,2.6],['s',82,1.6,G+4,2],['s',102,1.6,G+4,2]],P.conc,.4);
  S(76,20,108,34,G+8,G+8.3,P.conc2);gable(a,X(92),G+8.3,Z(27),33,15,4,P.brick2);for(let x=80;x<106;x+=3.2)for(const z of[24,30])S(x,z-.8,x+2.2,z+.8,G,G+.9,P.wood);
  glow(92,G+7.4,27,.8,[2.3,1.9,1.3]);
  ROOM(80,8,94,20,G,G+16,[['w',15,2.4,G,2.6],['s',87,2.4,G,2.6],['n',87,3,G+12.9,2],['e',14,3,G+12.9,2],['w',11,3,G+12.9,2]],P.conc,.4);
  SL(80.4,8.4,93.6,19.6,G+6,[[80.5,9,82.5,17.2]],P.conc2,P.conc);SL(80.4,8.4,93.6,19.6,G+12,[[91.5,9,93.5,17.2]],P.conc2,P.conc);S(80,8,94,20,G+16,G+16.4,P.conc2);hip(a,X(87),G+16.4,Z(14),15,13,5,P.brick2);
  ST(80.5,9,82.5,17,G,G+6,'n',P.conc2,P.conc);ST(91.5,9,93.5,17,G+6,G+12,'n',P.conc2,P.conc);glow(87,G+15.6,14,.5,[2.2,1.8,1.2]);
  /* hotel: three floors around a corridor, stairs on alternate sides, a door onto the plank bridge */
  ROOM(10,52,36,78,G,G+9.4,[['w',60,2.4,G,2.6],['n',23,2.4,G,2.6],['e',61,2.4,G,2.6],['s',23,2.4,G,2.6],['n',15,1.8,G+4,1.4],['n',31,1.8,G+4,1.4],['e',67.5,2.4,G+6,2.6],['n',19,1.8,G+7,1.4],['s',30,1.8,G+7,1.4],['w',70,1.8,G+4,1.4]],P.brick,.4);
  SL(10.4,52.4,35.6,77.6,G+3,[[31,55,34.5,63.6]],P.conc2,P.wood);SL(10.4,52.4,35.6,77.6,G+6,[[12,55,15.5,63.6]],P.conc2,P.wood);S(10,52,36,78,G+9.4,G+9.8,P.conc2);
  ST(31,55.2,34.5,63.4,G,G+3,'n',P.wood,P.wood);ST(12,55.2,15.5,63.4,G+3,G+6,'n',P.wood,P.wood);
  for(const y of[G,G+3,G+6]){S(10.4,64.8,20,65.1,y,y+2.7,P.side);S(24.4,64.8,28,65.1,y,y+2.7,P.side);S(27.8,65.1,28.1,70,y,y+2.7,P.side);S(27.8,73,28.1,77.6,y,y+2.7,P.side);glow(23,y+2.6,70,.5,[2,1.8,1.4])}
  /* market hall with a walkable roof (10) and plank bridges either side */
  ROOM(46,62,66,80,G,G+6,[['w',71,2.4,G,2.6],['n',56,2.4,G,2.6],['e',74,2.4,G,2.6],['s',56,2.4,G,2.6],['n',50,1.8,G+2.6,1.2]],P.conc2,.4);
  SL(46,62,66,80,G+6,[[60,64,63.5,71.8]],P.conc2,P.asph);ST(60,64.2,63.5,71.6,G,G+6,'n',P.metal,P.metal);
  RAIL(46,62,66,62.3,G+6,1,P.conc2);RAIL(46,79.7,66,80,G+6,1,P.conc2);RAIL(46,62.3,46.3,66,G+6,1,P.conc2);RAIL(46,69,46.3,79.7,G+6,1,P.conc2);RAIL(65.7,62.3,66,66,G+6,1,P.conc2);RAIL(65.7,69,66,79.7,G+6,1,P.conc2);
  for(let k=0;k<5;k++)S(48+k*3.6,72,50.4+k*3.6,76,G,G+1,P.wood);
  S(36,66.2,46,68.8,G+5.7,G+6,P.wood);S(66,66.2,80,68.8,G+5.7,G+6,P.wood);for(const[x0,x1]of[[36,46],[66,80]]){V(x0,66.2,x1,66.3,G+6,G+6.9,P.wood);V(x0,68.7,x1,68.8,G+6,G+6.9,P.wood)}
  /* apartments: four floors with a broken floor to drop through, roof at 16 */
  ROOM(80,54,110,78,G,G+12.4,[['w',62,2.4,G,2.6],['n',95,2.4,G,2.6],['e',66,2.4,G,2.6],['s',95,2.4,G,2.6],['w',67.5,2.4,G+6,2.6],['n',86,1.8,G+4,1.4],['n',104,1.8,G+7,1.4],['s',86,1.8,G+7,1.4],['e',60,1.8,G+10,1.4],['w',74,1.8,G+10,1.4]],P.brick2,.4);
  SL(80.4,54.4,109.6,77.6,G+3,[[104,57,107.5,65.6],[90,70,95,75]],P.conc2,P.wood);SL(80.4,54.4,109.6,77.6,G+6,[[104,66,107.5,74.6]],P.conc2,P.wood);
  SL(80.4,54.4,109.6,77.6,G+9,[[83,56,86.5,64.6]],P.conc2,P.wood);SL(80,54,110,78,G+12.4,[[83,66,86.5,74.6]],P.conc2,P.asph);
  ST(104,57.2,107.5,65.4,G,G+3,'n',P.wood,P.wood);ST(104,66.2,107.5,74.4,G+3,G+6,'n',P.wood,P.wood);ST(83,56.2,86.5,64.4,G+6,G+9,'n',P.wood,P.wood);ST(83,66.2,86.5,74.4,G+9,G+12.4,'n',P.wood,P.wood);
  RAIL(80,54,110,54.3,G+12.4,1,P.brick);RAIL(80,77.7,110,78,G+12.4,1,P.brick);RAIL(80,54.3,80.3,77.7,G+12.4,1,P.brick);RAIL(109.7,54.3,110,77.7,G+12.4,1,P.brick);
  for(const y of[G,G+3,G+6,G+9]){S(80.4,65.8,100,66.1,y,y+2.7,P.side);glow(95,y+2.6,60,.5,[2,1.8,1.4])}
  /* a few side buildings to frame the edges (blocking, not enterable) */
  for(const[x0,z0,x1,z1,h,c]of[[2,20,16,34,9,P.brick2],[104,36,118,46,7,P.conc2],[38,18,50,30,8,P.brick],[66,18,74,30,6,P.conc2],[112,4,120,30,12,P.conc2],[0,0,6,6,10,P.conc2],[112,58,120,84,10,P.brick],[38,80,46,84,7,P.conc2]])S(x0,z0,x1,z1,G,G+h,c,P.dark);
  for(let k=0;k<40;k++){const t=k/40*6.283,r=PR(80,120),x=Math.cos(t)*r,z=Math.sin(t)*r,w=PR(10,22);box(a,x,G,z,w,PR(18,60),w*PR(.7,1.2),[.3,.27,.25],[.24,.22,.2])}
  flat(a,-260,-260,260,260,G-.02,P.ash);for(const[x,z]of[[-90,40],[70,-80],[30,100],[-40,-90]])SMOKE.push({x,y:G,z,h:80,s:18,n:12,r:.035});for(const f of FIRES)SMOKE.push({x:f[0],y:f[1]+.2,z:f[2],h:9,s:1.5,n:7,r:.11});
  for(const[x0,z0,x1,z1]of[[-2,-2,0,86],[120,-2,122,86],[-2,-2,122,0],[-2,84,122,86]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});
  const sites=[{n:'A',x:X(92),z:Z(27),y:G,r:3.6},{n:'B',x:X(80),z:Z(39.5),y:.4,r:3.6}];bombSites(a,sites);
  for(const st of sites){solid(a,st.x+1.5,st.y,st.z,1.5,.95,1.1,P.wood,P.wood.map(v=>v*1.12));box(a,st.x+1.7,st.y+.95,st.z,.9,.6,.8,[.3,.34,.24],[.36,.4,.28])}
  protoSpawns(K,[[4,24],[4,40],[4,48],[6,58],[6,72],[3,10,G+7],[14,42],[16,50],[24,40],[10,30],[116,34],[116,48],[114,52],[116,40],[106,30],[110,22],[100,50],[118,54],[100,14],[60,40,1],[44,58],[76,58],[60,74],[30,26],[90,30]]);
  ROAMS=[[87,14,6,6,G+12],[30,10,20,4,G+6],[23,70,10,6,G+6],[56,72,10,8,G+6],[60,44,10,2,.6],[96,60,10,8,G+9]].map(([x,z,w,d,y])=>({x:X(x),z:Z(z),w,d,y}));
  MAT=0;buildHills([{n:'OVERPASS',x:X(30),z:Z(10),w:16,d:7,y:G+6},{n:'CHURCH',x:X(92),z:Z(27),w:14,d:10,y:G},{n:'METRO',x:X(60),z:Z(44),w:14,d:10,y:0},{n:'HOTEL',x:X(23),z:Z(70),w:10,d:8,y:G},{n:'MARKET ROOF',x:X(54),z:Z(70),w:10,d:10,y:G+6}]);
  staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}

/* ======================= STACKYARD M5 =======================
   Plan 76 x 64 m. Heights: cargo hold 0, yard 2, container tops 4.6 / 7.2 / 9.8, ship deck 5, warehouse mezzanine 5,
   ship bridge 9, crane catwalk 10. */
function genYard5(){MAP=40;seed=777;PS=777;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,38,32),{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}=K,G=2,D=5,P=PAL;
  /* quay and water */
  S(-1,-1,52,65,0,G,P.conc2,P.conc2);for(let i=4;i<52;i+=8)flat(a,X(i-.07),Z(-1),X(i+.07),Z(65),G+.01,[.62,.52,.2]);for(let z=2;z<64;z+=6)S(51.2,z,51.8,z+.6,G,G+.6,[.2,.2,.2]);
  const sea=[.2,.36,.42];MATMAP.set(sea,8);flat(a,X(52),-260,260,Z(6),.4,sea);flat(a,X(52),Z(58),260,260,.4,sea);flat(a,X(66),Z(6),260,Z(58),.4,sea);flat(a,X(52),Z(-1),X(90),Z(6),.42,FC.water);flat(a,X(52),Z(58),X(90),Z(65),.42,FC.water);flat(a,X(66),Z(6),X(90),Z(58),.42,FC.water);flat(a,-260,-260,X(-1),260,G-.02,[.24,.22,.2]);flat(a,X(-1),-260,X(52),Z(-1),G-.02,[.24,.22,.2]);flat(a,X(-1),Z(65),X(52),260,G-.02,[.24,.22,.2]);
  /* warehouse with a mezzanine (5) */
  ROOM(2,12,18,52,G,G+7,[['e',18,2.4,G,2.6],['e',32,2.4,G,2.6],['e',46,2.4,G,2.6],['n',10,2.4,G,2.6],['s',10,2.4,G,2.6],['e',25,2,G+3.6,1.3],['e',39,2,G+3.6,1.3]],[.42,.44,.46],.3);
  SL(2.3,12.3,10,51.7,G+3,[[3,14,6.4,22.2]],P.metal,[.45,.47,.5]);ST(3,14.2,6.4,22,G,G+3,'n',P.metal,[.45,.47,.5]);S(2,12,18,52,G+7,G+7.3,[.35,.37,.4]);
  RAIL(10,22.2,10.15,30,G+3,1,P.metal);RAIL(10,34,10.15,51.7,G+3,1,P.metal);for(let z=16;z<50;z+=6){S(13,z,16.5,z+3.5,G,G+2.4,P.wood);glow(10,G+6.6,z+2,.6)}
  /* containers: stepping stacks north and south, pillars, a hollow maze in the middle */
  const C=(x,z,dir,lv,hollow,ci)=>{for(let l=0;l<lv;l++)container(a,X(x),G+l*2.6,Z(z),dir,CCOL[(ci+l)%CCOL.length],hollow&&l===0,1)};
  C(25,5.5,'x',1,0,0);C(31,5.5,'x',2,0,1);C(37,5.5,'x',3,0,2);C(43,9.5,'z',1,0,3);
  C(28,58.5,'x',2,0,4);C(34,58.5,'x',1,0,5);C(41,55.5,'x',1,0,0);C(22,58.5,'x',1,0,1);C(46,58.5,'x',2,0,2);
  C(22.3,21,'z',1,0,3);C(43.7,21,'z',1,0,4);C(22.3,43,'z',1,0,5);C(43.7,43,'z',2,0,0);
  C(30,25,'x',1,1,1);C(36,25,'x',1,1,2);C(30,39,'x',1,1,3);C(36,39,'x',1,1,4);C(33,32,'z',1,1,5);
  /* jump-up steps (1.3 m crates) and a steel stair onto the north stacks */
  for(const[x,z,y]of[[21.3,5.5,G],[27.4,5.5,G+2.6],[33.4,5.5,G+5.2],[19.6,58.5,G],[25.4,58.5,G+2.6],[38,52.6,G],[48.4,55.6,G]])S(x-.65,z-.65,x+.65,z+.65,y,y+1.3,P.wood,P.wood.map(v=>v*1.12));
  ST(22,6.8,30,8.6,G,G+5.2,'e',P.metal,[.45,.47,.5]);ST(25,55.4,31,57.2,G,G+5.2,'w',P.metal,[.45,.47,.5]);
  /* crane: legs, girders and a catwalk at 10 with two stair towers */
  for(const x of[5,49])for(const z of[29.5,34.5])beam(a,[X(x),G,Z(z)],[X(x),G+13,Z(z)],.5,[.62,.42,.12]);for(const z of[29.5,34.5])box(a,X(27),G+13,Z(z),46,1,1,[.62,.42,.12]);box(a,X(27),G+14,Z(32),46,.6,6,[.62,.42,.12]);
  S(4,31,50,33,G+7.7,G+8,P.metal,[.45,.47,.5]);RAIL(4,30.85,50,31,G+8,1.05,[.62,.42,.12]);RAIL(4,33,50,33.15,G+8,1.05,[.62,.42,.12]);
  ST(19,35,27,37,G,G+4,'e',P.metal,[.45,.47,.5]);S(27,33.15,29,37,G+3.7,G+4,P.metal);ST(29,33.15,35,34.8,G+4,G+8,'e',P.metal,[.45,.47,.5]);
  ST(41,27,49,29,G,G+4,'w',P.metal,[.45,.47,.5]);S(39,27,41,30.85,G+3.7,G+4,P.metal);ST(33,29.2,39,30.85,G+4,G+8,'w',P.metal,[.45,.47,.5]);
  for(const x of[10,20,30,40])glow(x,G+7.5,32,.5,[2.4,2,1.2]);
  /* cargo ship: hull, deck (5) with hatches down to the hold (0), bridge tower (floors 5 and 9) */
  const hull=[.55,.2,.14];ROOM(52,6,66,58,0,D+1,[['w',16,4,D,1.2],['w',46,4,D,1.2]],hull,.4);
  flat(a,X(52.4),Z(6.4),X(65.6),Z(57.6),.01,[.3,.3,.32]);SL(52.4,6.4,65.6,57.6,D,[[56.5,12,60.5,18.2],[56.5,29,60.5,35.2],[56.5,40,60.5,46.2]],[.35,.36,.38],[.4,.42,.4]);
  ST(56.5,12.2,60.5,18,0,D,'n',P.metal,P.metal);ST(56.5,29.2,60.5,35,0,D,'s',P.metal,P.metal);ST(56.5,40.2,60.5,46,0,D,'n',P.metal,P.metal);
  ST(46,14,52,18,G,D,'e',P.metal,[.45,.47,.5]);ST(46,44,52,48,G,D,'e',P.metal,[.45,.47,.5]);for(const z of[14.1,17.9,44.1,47.9])for(let x=46.5;x<52;x+=1.5)V(x-.05,z-.05,x+.05,z+.05,G+(x-46)*.5+.3,G+(x-46)*.5+1.3,P.metal);
  for(const[x0,z0,x1,z1]of[[56.5,12,60.5,18.2],[56.5,29,60.5,35.2],[56.5,40,60.5,46.2]]){RAIL(x0-.15,z0,x0,z1,D,.9,[.9,.75,.1]);RAIL(x1,z0,x1+.15,z1,D,.9,[.9,.75,.1])}
  for(const[x,z]of[[55.5,9],[62.5,23],[55,25],[62.5,38],[55.5,53]])S(x-1,z-1,x+1,z+1,0,1.6,P.wood,P.wood.map(v=>v*1.12));for(let z=10;z<56;z+=8)glow(59,D-.5,z,.5,[2.2,2,1.6]);
  ROOM(59,47,65.6,57.6,D,D+7,[['w',49,2.4,D,2.5],['n',61.5,2.4,D,2.5],['s',62,4,D+4,1.6],['e',52,6,D+4,1.6],['w',55,3,D+4,1.6]],[.9,.9,.88],.3);
  SL(59.3,47.3,65.3,57.3,D+3,[[60,50.3,62.6,54.3]],[.35,.36,.38],[.5,.5,.48]);ST(60,50.5,62.6,54.1,D,D+3,'n',P.metal,P.metal);S(59,47,65.6,57.6,D+7,D+7.3,[.85,.85,.82]);
  for(const[x,z,ci]of[[55.5,24,0],[55.5,36,3]])container(a,X(x),D,Z(z),'z',CCOL[ci],false,1);
  RAIL(52,58,66,58.3,D+1,0,hull);box(a,X(59),0,Z(61),14,D+1,6,hull,[.35,.36,.38]);box(a,X(59),0,Z(3),14,D+1,6,hull,[.35,.36,.38]);
  /* yard dressing, distant cranes and skyline */
  for(const[x,z]of[[20,16],[46,14],[18,48],[46,48],[34,12],[34,52]]){S(x-.6,z-.6,x+.6,z+.6,G,G+1.1,P.rust,P.rust2)}
  placeL(a,propL(L=>{box(L,0,0,0,1.6,1.4,2.6,[.85,.65,.1]);box(L,0,1.4,-.4,1.4,1,1.2,[.2,.2,.2]);box(L,0,.3,1.6,1.4,.1,1.2,[.3,.3,.3])}),X(26),G,Z(46),.3);rotColl(X(26),G,G+2.4,Z(46),1.6,2.6,.3);
  for(let k=0;k<40;k++){const t=k/40*6.283,r=PR(70,110),x=Math.cos(t)*r,z=Math.sin(t)*r;if(x>20)continue;const w=PR(10,20);box(a,x,G,z,w,PR(18,55),w*PR(.7,1.2),[.24,.22,.21],[.2,.18,.17])}
  for(const s of[-1,1]){beam(a,[X(70),0,Z(32+s*20)],[X(70),26,Z(32+s*20)],.8,[.62,.42,.12]);beam(a,[X(80),0,Z(32+s*20)],[X(80),26,Z(32+s*20)],.8,[.62,.42,.12])}box(a,X(75),26,Z(32),14,1.4,44,[.62,.42,.12]);
  for(const[x0,z0,x1,z1]of[[-2,-2,0,66],[66,-2,68,66],[-2,-2,68,0],[-2,64,68,66],[52,-2,66,6],[52,58,66,66]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});
  const sites=[{n:'A',x:X(59),z:Z(24),y:D,r:3.4},{n:'B',x:X(40),z:Z(49),y:G,r:3.4}];bombSites(a,sites);
  for(const st of sites){solid(a,st.x+1.5,st.y,st.z,1.5,.95,1.1,P.wood,P.wood.map(v=>v*1.12));box(a,st.x+1.7,st.y+.95,st.z,.9,.6,.8,[.3,.34,.24],[.36,.4,.28])}
  protoSpawns(K,[[6,26,G+.5],[6,38,G+.5],[14,20,G+.5],[14,44,G+.5],[6,56],[12,8],[20,30],[20,40],[54,10,D+.5],[54,20,D+.5],[64,30,D+.5],[54,40,D+.5],[64,14,D+.5],[48,36],[48,24],[44,62],[34,46],[30,16],[22,52]]);
  ROAMS=[[6,32,6,30,G+3],[31,5.5,5,2,G+5.2],[37,5.5,5,2,G+7.8],[27,32,30,1.5,G+8],[63.5,49,3,3,D+3],[58,32,4,30,0],[28,58.5,5,2,G+5.2]].map(([x,z,w,d,y])=>({x:X(x),z:Z(z),w,d,y}));
  MAT=0;buildHills([{n:'WAREHOUSE',x:X(10),z:Z(32),w:12,d:12,y:G},{n:'CATWALK',x:X(27),z:Z(32),w:16,d:2,y:G+8},{n:'THE MAZE',x:X(33),z:Z(32),w:8,d:8,y:G},{n:'SHIP DECK',x:X(59),z:Z(28),w:10,d:10,y:D},{n:'CARGO HOLD',x:X(59),z:Z(32),w:10,d:16,y:0}]);
  staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}

PROTO_MAPS.ashfall5=genAshfall5;PROTO_MAPS.yard5=genYard5;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.ashfall5){ENVS.ashfall5=ENVS.ashfall;ENVS.yard5=ENVS.def}}}
