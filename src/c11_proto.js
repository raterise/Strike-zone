/* ================= Prototype maps (M5 blockouts): Forest and Retreat =================
   Not on the map menu yet. Load them with ?map=forest or ?map=retreat, or S.map='forest' then startMatch().
   Built to match the look of the concept art: faceted low-poly pines, flat-shaded blocks, warm or crisp light. */
let PS=1;const prnd=()=>(PS=(PS*48271)%2147483647)/2147483647,PR=(a,b)=>a+prnd()*(b-a);
const FC={grass:[.33,.42,.2],grass2:[.39,.47,.22],moss:[.27,.36,.18],dirt:[.46,.36,.24],dirt2:[.4,.31,.2],pine:[.15,.3,.17],pine2:[.2,.37,.2],pine3:[.24,.42,.22],
  trunk:[.36,.24,.15],bark:[.3,.2,.13],rock:[.5,.49,.46],rock2:[.41,.41,.39],rock3:[.34,.34,.33],water:[.18,.4,.44],water2:[.3,.55,.56],fern:[.3,.5,.21],fern2:[.24,.43,.18],
  plank:[.52,.37,.22],plank2:[.44,.31,.18],cabin:[.47,.31,.18],roof:[.28,.21,.17],roofR:[.42,.17,.13],metal:[.4,.42,.44],rust:[.5,.3,.18],cave:[.06,.06,.06],sky:[.95,.9,.7]};
const RC={stone:[.62,.6,.56],stone2:[.5,.49,.46],deck:[.7,.66,.6],timber:[.55,.38,.22],timber2:[.42,.28,.16],gravel:[.8,.78,.72],rake:[.7,.68,.62],step:[.42,.41,.4],
  pool:[.25,.7,.82],pool2:[.45,.85,.92],spring:[.32,.6,.58],glass:[.32,.42,.5],frame:[.18,.16,.15],white:[.92,.92,.9],grass:[.36,.5,.26],grass2:[.42,.56,.3],
  pine:[.14,.3,.2],pine2:[.18,.36,.22],maple:[.72,.24,.14],maple2:[.82,.42,.16],snow:[.94,.96,1],mtn:[.42,.44,.48],mtn2:[.34,.36,.4],valley:[.3,.42,.24],lake:[.3,.55,.7],
  roof:[.25,.23,.22],lantern:[.55,.53,.5],pad:[.36,.36,.36],padY:[.9,.72,.1],lounger:[.94,.93,.9],umb:[.9,.88,.82],moss:[.3,.42,.22]};
(function(){for(const k of['grass','grass2','moss'])MATMAP.set(FC[k],14);for(const k of['water','water2'])MATMAP.set(FC[k],8);for(const k of['rock','rock2','rock3'])MATMAP.set(FC[k],9);for(const k of['plank','plank2','cabin'])MATMAP.set(FC[k],6);for(const k of['trunk','bark'])MATMAP.set(FC[k],15);for(const k of['dirt','dirt2'])MATMAP.set(FC[k],4);MATMAP.set(FC.roofR,5);
  for(const k of['pool','pool2','spring','lake'])MATMAP.set(RC[k],8);for(const k of['stone','stone2','deck','step'])MATMAP.set(RC[k],2);for(const k of['timber','timber2'])MATMAP.set(RC[k],6);for(const k of['mtn','mtn2'])MATMAP.set(RC[k],9)})();
function protoEnvs(){if(ENVS.forest)return;ENVS.forest={sky:[.86,.76,.56],fog:[.7,.68,.52],sun:[1.42,1.1,.74],amb:[.42,.48,.4],fd:.0042,halo:[1,.85,.6],bloom:.2,bounce:.4};
ENVS.retreat={sky:[.45,.64,.95],fog:[.7,.8,.94],sun:[1.32,1.26,1.14],amb:[.52,.58,.7],fd:.0016,zen:[.18,.42,.9],halo:[.95,.92,.85],cloud:1,bloom:.14}}

/* ---------- shared pieces ---------- */
function strip(a,x0,z0,x1,z1,w,y,c){const L=Math.hypot(x1-x0,z1-z0);box(a,(x0+x1)/2,y,(z0+z1)/2,w,.02,L+w*.6,c,null,Math.atan2(x1-x0,z1-z0))}
function pine(a,x,z,h,y,cols,lift){y=y||0;h=h||PR(7,12);cols=cols||[FC.pine,FC.pine2,FC.pine3];const b0=lift?Math.max(h*.22,lift):h*.22;{const s0=a.length;ncyl(a,[x,y,z],[x,y+b0+h*.13,z],.22*h/9,.16*h/9,FC.trunk,6,4);barkMat(a,s0)}/* trunk: ends are buried in the ground and the foliage */
  const n=3+(h>9?1:0);for(let i=0;i<n;i++){const t=i/n,y0=y+b0+(h-b0-h*.38)*t*1.0,r=h*.3*(1-t*.62)*(lift?.9:1);ncyl(a,[x,y0,z],[x,y0+h*.38,z],r,.04,cols[Math.floor(prnd()*cols.length)],7,5)}/* no cap on the 4 cm tip */COLL.push({x0:x-.25,x1:x+.25,y0:y||0,y1:(y||0)+h*.6,z0:z-.25,z1:z+.25,nd:1})/* trunk solid from where the tree stands (ridge trees used to start at 0, under the rock) */}
function boulder(a,x,z,s,y,c){y=y||0;const ry=PR(0,3);box(a,x,y-s*.15,z,s*PR(.9,1.3),s*PR(.55,.8),s*PR(.8,1.1),c||(prnd()<.5?FC.rock:FC.rock2),null,ry);box(a,x+PR(-.2,.2)*s,y+s*.3,z+PR(-.2,.2)*s,s*.7,s*.45,s*.6,FC.rock2,null,ry+.6);rotColl(x,y,y+s*.6,z,s,s,ry)}
function fern(a,x,z){for(let k=0;k<5;k++){const r=PR(0,6.28);box(a,x+Math.sin(r)*.25,0,z+Math.cos(r)*.25,.16,PR(.25,.5),.7,prnd()<.5?FC.fern:FC.fern2,null,r)}}
/* a felled log: rough bark, and cut ends showing a bark rim, pale sapwood, darker heartwood rings and the pith */
const LOGC={bark:[.34,.25,.17],sap:[.74,.62,.42],ring:[.64,.51,.33],heart:[.56,.41,.25],pith:[.38,.27,.16]};
/* ncyl always writes material 0; logs and trunks are bark (15): procedural bark on Medium, the bark texture on High */
function barkMat(a,s0){for(let t=s0;t<a.length;t+=10)a[t+9]=15+a[t+9]%1}
function log(a,x,z,L,ry,r,y){r=r||.35;y=y||0;const dx=Math.sin(ry)*L/2,dz=Math.cos(ry)*L/2,ux=Math.sin(ry),uz=Math.cos(ry),n=12;const s0=a.length;ncyl(a,[x-dx,y+r,z-dz],[x+dx,y+r,z+dz],r,r*.94,LOGC.bark,n,4);barkMat(a,s0);/* ends covered by the rings */
  for(const s of[-1,1]){const R=s>0?r*.94:r,ex=x+s*dx,ez=z+s*dz;let o=0;for(const[f,c]of[[.9,LOGC.sap],[.74,LOGC.ring],[.6,LOGC.sap],[.46,LOGC.heart],[.3,LOGC.ring],[.16,LOGC.heart],[.06,LOGC.pith]]){o+=.004;
      ncyl(a,[ex+s*ux*(o-.004),y+r,ez+s*uz*(o-.004)],[ex+s*ux*o,y+r,ez+s*uz*o],R*f,R*f,c,n,f>.8?6:2)}}/* each ring: only its outward face (the 4 mm rim of the outer one), not the hidden back face and sides: 720 -> 216 triangles a log */
  rotColl(x,y,y+r*2,z,r*2,L,ry)}
/* a pitched roof: the two slopes and gable ends, plus an underside so the overhang never shows sky, fascia boards
   along the eaves and rafter tails under the overhang, so it sits on the building like a real roof */
function gable(a,x,y,z,w,d,h,c,ry){placeL(a,propL(L=>{const hw=w/2,hd=d/2;prismFaces(L,[[-hw,0,-hd],[hw,0,-hd],[hw,0,hd],[-hw,0,hd]],[[-hw,h,0],[hw,h,0],[hw,h,0],[-hw,h,0]],[c,c.map(v=>v*.8),c,c.map(v=>v*.8)],c);
  const cs=LOGC.heart.map(v=>v*.55),dn=[0,-1,0],P=[[-hw,-.005,-hd],[hw,-.005,-hd],[hw,-.005,hd],[-hw,-.005,hd]];VM=matFor(FC.plank2);for(const[i,j,k]of[[0,1,2],[0,2,3],[0,2,1],[0,3,2]])tri(L,P[i],P[j],P[k],dn,cs);
  const fc=FC.plank2;for(const s of[-1,1])box(L,0,-.2,s*(hd-.03),w+.1,.26,.08,fc);for(const s of[-1,1])box(L,s*(hw-.03),-.2,0,.08,.26,d+.02,fc);
  for(let xx=-hw+.45;xx<hw-.2;xx+=.9)for(const s of[-1,1])box(L,xx,-.16,s*(hd-.4),.09,.16,.72,fc)}),x,y,z,ry||0)}
function hip(a,x,y,z,w,d,h,c,ry){placeL(a,propL(L=>{const hw=w/2,hd=d/2;prismFaces(L,[[-hw,0,-hd],[hw,0,-hd],[hw,0,hd],[-hw,0,hd]],[[0,h,0],[0,h,0],[0,h,0],[0,h,0]],[c,c.map(v=>v*.85),c.map(v=>v*.92),c.map(v=>v*.8)],c)}),x,y,z,ry||0)}
/* a room with four walls (door gap on the front), floor and roof */
function hut(a,g,x,z,w,d,hw,col,roofC,ry,doorS){placeL(a,propL(L=>{const t=.2;box(L,0,0,0,w,.25,d,FC.plank2);box(L,0,0,-d/2+t/2,w,hw,t,col);for(const s of[-1,1])box(L,s*(w/2-t/2),0,0,t,hw,d,col);
    box(L,-w/4-.5,0,d/2-t/2,w/2-1,hw,t,col);box(L,w/4+.5,0,d/2-t/2,w/2-1,hw,t,col);box(L,0,2.1,d/2-t/2,2,hw-2.1,t,col);
    for(const s of[-1,1])box(L,s*w/4,1.1,d/2+.01,1,.8,.05,[.85,.7,.4]);for(let k=0;k<hw;k+=.32)box(L,0,k,d/2+.02,w,.04,.02,col.map(v=>v*.8))}),x,0,z,ry||0);
  gable(a,x,hw,z,w+.8,d+.8,w*.28,roofC,(ry||0)+Math.PI/2);const co=Math.cos(ry||0),si=Math.sin(ry||0);
  const W=(u,v,ww,dd)=>{const cx=x+u*co+v*si,cz=z-u*si+v*co,ax=Math.abs(co)>.7;COLL.push({x0:cx-(ax?ww:dd)/2,x1:cx+(ax?ww:dd)/2,y0:0,y1:hw+.2,z0:cz-(ax?dd:ww)/2,z1:cz+(ax?dd:ww)/2})};
  W(0,-d/2+.1,w,.2);W(-w/2+.1,0,.2,d);W(w/2-.1,0,.2,d);W(-w/4-.5,d/2-.1,w/2-1,.2);W(w/4+.5,d/2-.1,w/2-1,.2)}
function protoFinish(a,g,hills,sites){bombSites(a,sites);const cand=[];for(let x=-MAP+3;x<=MAP-3;x+=3)for(let z=-MAP+3;z<=MAP-3;z+=3)if(!blockedAt(x,z,.9,0,2)&&Math.abs(floorAt(x,z,.4,.4))<.3)cand.push([x,z]);
  for(const c of cand.sort(()=>prnd()-.5)){if(SPAWNS.every(s=>Math.hypot(s[0]-c[0],s[1]-c[1])>9))SPAWNS.push(c);if(SPAWNS.length>=26)break}
  MAT=0;buildHills(hills);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}

/* ================= FOREST (M5 greybox, built from the layout plan) =================
   Plan is 130 x 100 m with (0,0) at the north-west corner; world = plan - (65,50). Heights: river bed 0, forest floor 3,
   ridge 6 (with a tunnel through it), crest 12, west plateau and south hill 9, fire lookout platform 17.
   Lanes: north = ridge + cave tunnel, middle = the water mill across the gorge, south = log crossing + lookout hill. */
function genForest(){MAP=66;seed=9031;PS=9031;MAT=0;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const X=x=>x-65,Z=z=>z-50,G=3;
  const S=(x0,z0,x1,z1,y0,y1,c,ct)=>{if(x1-x0<.01||z1-z0<.01||y1-y0<.01)return;solid(a,X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,c,ct||c)};
  const V=(x0,z0,x1,z1,y0,y1,c,ct)=>box(a,X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,c,ct||c);
  /* a solid block with rectangular holes cut out of it */
  const SH=(x0,z0,x1,z1,y0,y1,holes,c,ct)=>{const xs=[x0,x1],zs=[z0,z1];for(const h of holes){for(const v of[h[0],h[2]])if(v>x0&&v<x1)xs.push(v);for(const v of[h[1],h[3]])if(v>z0&&v<z1)zs.push(v)}
    xs.sort((p,q)=>p-q);zs.sort((p,q)=>p-q);
    for(let i=0;i<zs.length-1;i++){let run=null;for(let j=0;j<xs.length-1;j++){const cx=(xs[j]+xs[j+1])/2,cz=(zs[i]+zs[i+1])/2,hole=holes.some(h=>cx>h[0]&&cx<h[2]&&cz>h[1]&&cz<h[3]);
      if(!hole){if(!run)run=[xs[j],xs[j+1]];else run[1]=xs[j+1]}else if(run){S(run[0],zs[i],run[1],zs[i+1],y0,y1,c,ct);run=null}}if(run)S(run[0],zs[i],run[1],zs[i+1],y0,y1,c,ct)}};
  const ST=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>stairRun(a,X(x0),X(x1),Z(z0),Z(z1),y0,y1,dir,c||FC.rock2,ct||FC.dirt);
  /* four walls from y0 to y1 with door gaps: doors [side, centre along the side, width, bottom, height] */
  const ROOM=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{t=t||.3;for(const side of['n','s','w','e']){const along=side==='n'||side==='s',L0=along?x0:z0,L1=along?x1:z1,ds=doors.filter(d=>d[0]===side).sort((p,q)=>p[1]-q[1]);
      const seg=(u0,u1,v0,v1)=>{if(u1-u0<.05||v1-v0<.05)return;if(along){const zz=side==='n'?z0:z1-t;S(u0,zz,u1,zz+t,v0,v1,c)}else{const xx=side==='w'?x0:x1-t;S(xx,u0,xx+t,u1,v0,v1,c)}};
      let u=L0;for(const[,cc,w,db,dh]of ds){seg(u,cc-w/2,y0,y1);seg(cc-w/2,cc+w/2,y0,db);seg(cc-w/2,cc+w/2,db+dh,y1);u=cc+w/2}seg(u,L1,y0,y1)}};
  /* ---- the gorge: river bed at 0, forest floor slab at 3 everywhere else ---- */
  const gorge=[[58,22,71,40],[60,40,74,60],[59,60,73,80],[57,80,71,101]];
  SH(-1,-1,131,101,0,G,gorge,FC.rock3,FC.grass);
  flat(a,-260,-260,260,X(-1),G-.02,FC.moss);flat(a,X(131),-260,260,260,G-.02,FC.moss);flat(a,X(-1),-260,X(131),Z(-1),G-.02,FC.moss);
  flat(a,X(-1),Z(101),X(57),260,G-.02,FC.moss);flat(a,X(71),Z(101),X(131),260,G-.02,FC.moss);flat(a,X(57),Z(101),X(71),260,.02,FC.dirt2);flat(a,X(57.6),Z(101),X(70.4),260,.3,FC.water);
  for(const[x0,z0,x1,z1]of gorge){flat(a,X(x0),Z(z0),X(x1),Z(z1),.01,FC.dirt2);flat(a,X(x0+.8),Z(z0),X(x1-.8),Z(z1),.3,FC.water);for(let k=0;k<6;k++){const z=PR(z0,z1);flat(a,X(PR(x0+1,x1-3)),Z(z),X(PR(x0+3,x1-1)),Z(z+.25),.32,FC.water2)}
    for(let z=z0+1;z<z1;z+=PR(1.4,2.6))for(const xx of[x0+.5,x1-.5])if(prnd()<.6)box(a,X(xx),-.2,Z(z),PR(.6,1.3),PR(.5,1.2),PR(.6,1.2),prnd()<.5?FC.rock:FC.rock2,null,PR(0,3))}
  ST(58,35,62,39,0,G,'w');ST(70,40,74,43.5,0,G,'e');ST(69,63,73,67,0,G,'e');ST(57,88,61,92,0,G,'w');
  /* ---- north ridge (top 6) with a cave tunnel through it, crest (top 12) ---- */
  const tun=[[44,13,48,22],[44,12,84,16],[62,16,66,22],[80,12,84,22]];
  SH(36,0,104,22,G,6,tun,FC.rock,FC.grass2);for(const t of tun)S(t[0],t[1],t[2],t[3],5.6,6,FC.rock,FC.grass2);
  for(const[x,z]of[[46,14],[46,19],[52,14],[58,14],[64,14],[70,14],[76,14],[82,14],[82,19],[64,19]]){box(g,X(x),5.2,Z(z),.35,.3,.35,[2.8,1.9,.8]);beam(a,[X(x),5.5,Z(z)],[X(x),5.25,Z(z)],.03,[.1,.1,.1])}
  for(const t of tun){flat(a,X(t[0]),Z(t[1]),X(t[2]),Z(t[3]),G+.01,[.36,.3,.23]);V(t[0],t[1],t[2],t[3],5.5,5.6,[.28,.26,.24])}const cave=[.42,.39,.35];V(44,11.8,84,12.05,G,5.6,cave);V(48,15.95,62,16.2,G,5.6,cave);V(66,15.95,80,16.2,G,5.6,cave);V(43.8,12,44.05,22,G,5.6,cave);V(47.95,16,48.2,22,G,5.6,cave);V(61.8,16,62.05,22,G,5.6,cave);V(65.95,16,66.2,22,G,5.6,cave);V(79.8,16,80.05,22,G,5.6,cave);V(83.95,12,84.2,22,G,5.6,cave);
  for(let x=45;x<84;x+=3.1){box(a,X(x),G,Z(12.3),.6,PR(.4,1),.5,FC.rock3,null,PR(0,3));box(a,X(x+1.5),G,Z(15.7),.6,PR(.4,1),.5,FC.rock3,null,PR(0,3))}
  S(52,0,88,11,6,12,FC.rock,FC.rock2);V(50,0,52,8,6,10,FC.rock2);V(88,0,90,8,6,10.5,FC.rock2);
  ST(46,3,52,8,6,12,'e');ST(88,3,94,8,6,12,'w');ST(33,15,36.5,20,6,9,'w');ST(98,22,103,28,G,6,'n');ST(104,10,110,15,G,6,'w');
  for(const[x,z]of[[56,4],[63,8],[72,3],[80,7],[85,2]])boulder(a,X(x),Z(z),PR(1.2,1.8),12);
  for(let x=38;x<104;x+=PR(2.5,5))if(!(x>42&&x<50)&&!(x>60&&x<68)&&!(x>78&&x<86))boulder(a,X(x),Z(22.6),PR(1.2,2.4),G);
  V(62,21.7,67,22.05,0,6,FC.water2);V(61.5,21.5,67.5,22,5.8,6.4,FC.rock2);for(let k=0;k<5;k++)V(PR(61,66),22,PR(62,68),23.2,.3,.5,[.85,.92,.92]);
  /* ---- west plateau (top 9) with the ranger station ---- */
  V(-40,8,-1,92,G,9,FC.rock2,FC.grass);V(-40,-20,-1,8,G,6,FC.rock2,FC.grass2);for(let k=0;k<60;k++){pine(a,X(PR(-38,-3)),Z(PR(-18,90)),PR(8,13),prnd()<.2?6:9);COLL.pop()}
  S(-1,8,33,86,G,9,FC.rock2,FC.grass);S(-1,-1,33,8,G,6,FC.rock2,FC.grass2);ST(26,2,32,8,6,9,'s');
  ST(33,44,41,50,G,9,'w',FC.plank2,FC.plank);ST(33,64,40,70,G,9,'w');ST(10,86,16,92,G,9,'n');
  for(let z=10;z<86;z+=PR(3,6))if(!(z>42&&z<52)&&!(z>62&&z<72))boulder(a,X(33.4),Z(z),PR(1,2),G);
  ROOM(12,28,28,44,9,15.2,[['n',20,2.4,9,2.4],['e',36,2.4,9,2.4],['s',20,2.4,9,2.4],['w',40,2.4,9,2.4],['e',32,2.4,12.2,2.3]],FC.cabin);
  S(12,28,28,44,8.98,9.05,FC.plank2);SH(12.3,28.3,27.7,43.7,11.9,12.2,[[23,31,27.7,39]],FC.plank2,FC.plank);ST(23,31,27,39,9,12,'n',FC.plank2,FC.plank);
  S(12.3,36,21,36.3,9,12,FC.cabin);S(21,28.3,21.3,33,9,12,FC.cabin);S(12.3,28.3,27.7,43.7,15.2,15.5,FC.roof);gable(a,X(20),15.5,Z(36),18,18,4,FC.roofR,Math.PI/2);
  S(28,30,32,34,11.9,12.2,FC.plank);for(let x=28;x<=32;x+=1)V(x,33.8,x+.1,34,12.2,13.2,FC.bark);
  for(const[x,z]of[[16,30.5],[26,42],[14,42]])V(x,z,x+.5,z+.5,10.2,10.6,[2.2,1.7,1]);
  /* ---- old water mill across the gorge: lower floor 0, main floor 3, loft 6 ---- */
  ROOM(58,44,75,58,0,9,[['n',67,2.4,0,2.5],['s',67,2.4,0,2.5],['w',50,2.4,3,2.5],['e',54,2.4,3,2.5],['n',61,2.4,6,2.4]],FC.cabin);
  SH(58.3,44.3,74.7,57.7,2.7,3,[[70.5,47,73.8,56]],FC.plank2,FC.plank);ST(70.5,47,73.8,56,0,3,'n',FC.plank2,FC.plank);
  SH(58.3,44.3,66,57.7,5.7,6,[[59,49.5,62,57]],FC.plank2,FC.plank);ST(59,49.5,62,57,3,6,'n',FC.plank2,FC.plank);S(66,44.3,66.3,49,6,7,FC.plank2);
  S(58,40,64,44,5.7,6,FC.plank,FC.plank);ST(52,40,58,44,G,6,'e',FC.plank2,FC.plank);for(let x=58;x<=64;x+=1.5)V(x,40,x+.1,40.2,6,7,FC.bark);
  gable(a,X(66.5),9,Z(51),18.4,15.4,4.2,FC.roof,Math.PI/2);S(58,44,75,58,9,9.2,FC.cabin);
  ncyl(a,[X(67),2.6,Z(58.3)],[X(67),2.6,Z(59.5)],2.5,2.5,FC.plank2,12);ncyl(a,[X(67),2.6,Z(58.2)],[X(67),2.6,Z(59.7)],.45,.45,FC.bark,8);for(let k=0;k<8;k++){const t=k/8*6.283;beam(a,[X(67)+Math.cos(t)*.4,2.6+Math.sin(t)*.4,Z(59.55)],[X(67)+Math.cos(t)*2.6,2.6+Math.sin(t)*2.6,Z(59.55)],.12,FC.bark)}
  for(const[x,z]of[[62,46],[63.5,56],[72,51]])box(g,X(x),5,Z(z),.3,.3,.3,[2.2,1.7,1]);
  /* ---- bridges: north bridge and the log crossing (both at floor level, 3) ---- */
  S(55,30,74,33,2.6,3,FC.plank2,FC.plank);for(let x=55;x<=74;x+=2){V(x,30,x+.15,30.15,3,4,FC.bark);V(x,32.85,x+.15,33,3,4,FC.bark)}V(55,30,74,30.15,3.9,4,FC.bark);V(55,32.85,74,33,3.9,4,FC.bark);
  for(let k=0;k<5;k++)log(a,X(66),Z(72.2+k*.48),19,Math.PI/2,.24,2.5);S(57,72,75,74.5,2.6,3,FC.trunk,FC.trunk);
  /* ---- south hill (top 9) with a north terrace (6) and the fire lookout (platform 17) ---- */
  S(86,64,110,90,G,9,FC.rock2,FC.grass2);S(90,60,106,64,G,6,FC.rock2,FC.grass2);S(82,72,86,86,G,7,FC.rock2,FC.grass2);
  ST(78,74,82,79,G,7,'e');ST(82,74,86,79,7,9,'e');ST(94,55,99,60,G,6,'s');ST(94,60,99,64,6,9,'s');ST(110,74,116,79,G,9,'w');
  ST(89,73.8,95,75,9,13,'w',FC.plank2,FC.plank);S(87.8,72.6,89,75,12.7,13,FC.plank);ST(89,72.6,95,73.8,13,17,'e',FC.plank2,FC.plank);
  S(95,72.6,100,75,16.7,17,FC.plank);S(99.85,72.6,100,75,17,18,FC.plank2);S(95,72.6,100,72.75,17,18,FC.plank2);S(95,75,100,80,16.7,17,FC.plank2,FC.plank);
  for(const[x,z]of[[95,75],[100,75],[95,80],[100,80]])beam(a,[X(x),9,Z(z)],[X(x),17,Z(z)],.22,FC.trunk);for(let y=10;y<16;y+=3)beam(a,[X(95),y,Z(80)],[X(100),y+2.5,Z(80)],.08,FC.bark);
  for(const[x0,z0,x1,z1]of[[95,79.85,100,80],[99.85,75,100,80],[95,75,95.15,79]])V(x0,z0,x1,z1,17,18,FC.plank2);
  for(const[x,z]of[[95,75],[100,75],[95,80],[100,80]])V(x-.1,z-.1,x+.1,z+.1,17,19.4,FC.trunk);hip(a,X(97.5),19.4,Z(77.5),6.6,6.6,1.6,FC.roofR);
  /* ---- sawmill (red side): open shed, saw, catwalk at 6, log stacks, truck ---- */
  flat(a,X(98),Z(36),X(124),Z(60),G+.01,FC.dirt2);
  for(const x of[102,108,114,118])for(const z of[40,54])beam(a,[X(x),G,Z(z)],[X(x),G+6,Z(z)],.25,FC.trunk);gable(a,X(110),G+6,Z(47),18,16,2.4,FC.rust,Math.PI/2);
  S(104,42,112,44,G,G+.9,FC.metal);ncyl(a,[X(108),G+1.2,Z(42.3)],[X(108),G+1.2,Z(43.7)],.9,.9,[.7,.7,.72],14);log(a,X(108),Z(43),6,Math.PI/2,.35,G+.9);
  S(102,46,114,48,5.7,6,FC.metal,[.45,.47,.5]);ST(114,46,118.5,48,G,6,'w',FC.metal,[.45,.47,.5]);for(let x=102;x<=114;x+=2)V(x,46,x+.08,46.08,6,7,FC.metal);
  for(const[px,pz,n]of[[100,36,4],[120,56,3],[104,58,4]])for(let r=0;r<n;r++)for(let k=0;k<n-r;k++)log(a,X(px)+(k-(n-r-1)/2)*.75,Z(pz),7,Math.PI/2,.36,G+r*.62);
  placeL(a,propL(L=>{box(L,0,.5,0,2.4,.4,8,[.2,.2,.2]);box(L,0,.9,-2.6,2.4,1.8,2.2,[.6,.16,.1]);box(L,0,1.8,-2.6,2.2,.8,2,[.26,.33,.4]);box(L,0,.9,1.1,2.4,.2,5.4,[.3,.3,.3]);
    for(const s2 of[-1,1])for(const zz of[-2.6,0,2.4])ncyl(L,[s2*1.25,.45,zz],[s2*1.05,.45,zz],.45,.45,[.1,.1,.1],10);for(let k=0;k<3;k++)ncyl(L,[-.7+k*.7,1.45,-1.5],[-.7+k*.7,1.45,3.8],.34,.34,FC.trunk,8)}),X(122),G,Z(40),.1);rotColl(X(122),G,G+2.2,Z(40),2.6,8,.1);
  /* ---- dressing: trees, boulders, ferns, logs on whatever level they land on ---- */
  const busy=[[30,30,4],[30,56,5],[30,78,4],[20,36,11],[66.5,51,11],[110,47,13],[97.5,77,6],[66,31.5,5],[66,73,5],[8,50,7],[122,48,7],[37,47,5],[36,67,5],[80,76,4],[116,76,4],[97,57,4],[49,5,4],[91,5,4],[33,17,4],[100,25,4],[107,12,4],[55,42,4],[29,5,3],[13,89,4]];
  const okAt=(x,z,r)=>{if(busy.some(([bx,bz,br])=>Math.hypot(x-bx,z-bz)<br+r))return null;const y=floorAt(X(x),Z(z),.5,40);if(y<2)return null;
    for(const[dx,dz]of[[2,0],[-2,0],[0,2],[0,-2]])if(Math.abs(floorAt(X(x+dx),Z(z+dz),.3,40)-y)>.3)return null;if(blockedAt(X(x),Z(z),.6,y+.1,y+3))return null;return y};
  const trees=[];for(let k=0;k<3000&&trees.length<175;k++){const x=PR(1,129),z=PR(1,99),y=okAt(x,z,2);if(y==null||trees.some(t=>Math.hypot(t[0]-x,t[1]-z)<3.8))continue;if(Math.hypot(x-97.5,z-77)<14&&y>8)continue;trees.push([x,z]);pine(a,X(x),Z(z),y>8?PR(6,8.5):y>5?PR(7,10):PR(8,13),y,null,3.2)}
  for(let k=0;k<160;k++){const x=PR(1,129),z=PR(1,99),y=okAt(x,z,0);if(y!=null){if(prnd()<.75)placeL(a,propL(L=>fern(L,0,0)),X(x),y,Z(z),0);else boulder(a,X(x),Z(z),PR(.9,1.8),y)}}
  for(let k=0;k<14;k++){const x=PR(2,128),z=PR(2,98),y=okAt(x,z,3);if(y!=null)log(a,X(x),Z(z),PR(4,6),PR(0,3),PR(.3,.42),y)}
  for(let k=0;k<420;k++){const t=PR(0,6.28),r=PR(74,115),x=Math.cos(t)*r,z=Math.sin(t)*r*.85;if(Math.abs(x-X(64))<8&&z>48)continue;pine(a,x,z,PR(8,15),G);COLL.pop()}
  for(let k=0;k<22;k++){const t=k/22*6.28,r=PR(160,210);ncyl(a,[Math.cos(t)*r,0,Math.sin(t)*r],[Math.cos(t)*r,PR(24,50),Math.sin(t)*r],PR(40,70),PR(4,10),prnd()<.5?[.26,.36,.24]:[.3,.4,.28],9)}
  /* invisible map edge */
  for(const[x0,z0,x1,z1]of[[-2,-2,0,102],[130,-2,132,102],[-2,-2,132,0],[-2,100,132,102]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});
  /* ---- objectives and spawns ---- */
  const sites=[{n:'A',x:X(110),z:Z(50),y:G,r:3.6},{n:'B',x:X(100),z:Z(70),y:9,r:3.6}];bombSites(a,sites);
  for(const st of sites){solid(a,st.x,st.y,st.z,1.5,.95,1.1,PAL.wood,PAL.wood.map(v=>v*1.12));box(a,st.x+.2,st.y+.95,st.z,.9,.6,.8,[.3,.34,.24],[.36,.4,.28]);beam(a,[st.x+1.4,st.y,st.z-.9],[st.x+1.4,st.y+2.6,st.z-.9],.08,PAL.metal);box(a,st.x+1.4,st.y+1.55,st.z-.9,1.05,1.15,.05,[.12,.11,.1]);
    ({A:['.#.','#.#','###','#.#','#.#'],B:['##.','#.#','##.','#.#','##.']})[st.n].forEach((row,ri)=>[...row].forEach((ch,ci)=>{if(ch==='#')for(const s of[-1,1])box(a,st.x+1.1+ci*.3,st.y+2.4-ri*.2-.18,st.z-.9+s*.03,.26,.16,.012,[.82,.8,.74])}))}
  const sp=(x,z)=>{const y=floorAt(X(x),Z(z),.5,40);if(!blockedAt(X(x),Z(z),.6,y+.1,y+2))SPAWNS.push([X(x),Z(z),y])};
  for(const[x,z]of[[6,30],[6,44],[6,58],[6,72],[14,50],[14,64],[26,52],[26,70],[22,16],[8,14],[28,80]])sp(x,z);
  for(const[x,z]of[[124,30],[124,44],[124,58],[124,72],[118,64],[116,32],[126,86],[114,90],[120,16],[96,40],[100,30]])sp(x,z);
  for(const[x,z]of[[50,30],[80,40],[50,62],[82,62],[70,90],[40,90],[60,6],[92,96]])sp(x,z);
  /* high points for bots to roam to, so they use the ridge, crest, tower and lofts */
  ROAMS=[[70,5,10,6,12],[60,18,8,4,6],[92,18,8,4,6],[97.5,77.5,4,4,17],[62,51,6,10,6],[108,47,10,1.5,6],[20,36,12,12,12],[100,84,10,6,9],[96,62,8,3,6],[16,70,10,10,9]].map(([x,z,w,d,y])=>({x:X(x),z:Z(z),w,d,y}));
  MAT=0;buildHills([{n:'RANGER STATION',x:X(20),z:Z(36),w:14,d:14,y:9},{n:'OLD MILL',x:X(66.5),z:Z(51),w:15,d:12,y:3},{n:'EAGLE ROCK',x:X(70),z:Z(5.5),w:14,d:8,y:12},{n:'SAWMILL',x:X(110),z:Z(47),w:14,d:12,y:G},{n:'FIRE LOOKOUT',x:X(98),z:Z(84),w:12,d:8,y:9}]);
  staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}

/* ================= RETREAT ================= */
function snowPeak(a,x,z,r,h){const c=prnd()<.5?RC.mtn:RC.mtn2;ncyl(a,[x,-44,z],[x,h*.55,z],r,r*.36,c,6);ncyl(a,[x,h*.55,z],[x,h*.8,z],r*.36,r*.16,c,6);ncyl(a,[x,h*.66,z],[x,h,z],r*.25,r*.01,RC.snow,6);ncyl(a,[x,h*.5,z],[x,h*.68,z],r*.42,r*.25,RC.snow,6)}
function lantern(a,x,z){box(a,x,0,z,.5,.15,.5,RC.lantern);box(a,x,.15,z,.18,.7,.18,RC.lantern);box(a,x,.85,z,.6,.45,.6,RC.lantern);hip(a,x,1.3,z,.9,.9,.35,RC.lantern);colBox(x,z,.3,.3,1.5)}
function maple(a,x,z,s,y){y=y||0;s=s||1;ncyl(a,[x,y,z],[x,y+1.6*s,z],.14*s,.1*s,FC.bark,6);for(let k=0;k<8;k++){const q=PR(.6,1)*s;box(a,x+PR(-.9,.9)*s,y+1.4*s+PR(-.2,.7)*s,z+PR(-.9,.9)*s,q,q*.7,q,prnd()<.6?RC.maple:RC.maple2,null,PR(0,3))}colBox(x,z,.2,.2,1.6*s)}
function cabin(a,g,x,z,y,ry){placeL(a,propL(L=>{box(L,0,-y,0,5.6,y+.3,4.6,RC.stone2);box(L,0,.3,0,5,2.8,4,RC.timber);for(let k=.3;k<3.1;k+=.35)box(L,0,k,2.02,5,.05,.02,RC.timber2);
    box(L,0,.9,2.03,2.6,1.6,.04,RC.frame);box(L,0,1,2.06,2.4,1.4,.03,RC.glass);box(L,0,.3,2.9,5,.2,1.8,RC.deck)}),x,y,z,ry);gable(a,x,y+3.1,z,6.2,5.4,1.6,RC.roof,ry+Math.PI/2);
  box(g,x+Math.sin(ry)*2.1,y+1.6,z+Math.cos(ry)*2.1,.3,.3,.3,[2.2,1.7,1]);COLL.push({x0:x-2.8,x1:x+2.8,y0:0,y1:y+3.3,z0:z-2.4,z1:z+2.4})}
function lounger(a,x,z,ry){placeL(a,propL(L=>{box(L,0,.15,0,.7,.15,1.9,RC.lounger);box(L,0,.3,-.85,.7,.6,.12,RC.lounger);for(const s of[-1,1])box(L,s*.3,0,0,.06,.15,1.7,RC.frame)}),x,0,z,ry)}
function genRetreat(){MAP=56;seed=5150;PS=5150;MAT=0;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];const a=[],g=[];const CL=44;/* cliff edge to the south */
  /* plateau, cliff face and the valley far below */
  flat(a,-260,-260,260,CL,0,RC.grass);for(let k=0;k<90;k++){const x=PR(-MAP,MAP),z=PR(-MAP,CL-2),r=PR(2,6);flat(a,x-r,z-r,x+r,Math.min(CL,z+r),.004,prnd()<.5?RC.grass2:RC.moss)}
  for(let x=-200;x<200;x+=7){const d=PR(0,3);box(a,x+3.5,-44,CL+d,7.4,44,4+PR(0,4),prnd()<.5?RC.mtn:RC.mtn2);box(a,x+3.5,-6,CL+PR(-1,1),7.6,6,3,RC.stone2)}
  flat(a,-400,CL,400,500,-44,RC.valley);for(let k=0;k<26;k++){const x=PR(-200,200),z=PR(80,320),r=PR(10,40);flat(a,x-r,z-r,x+r,z+r,-43.9,prnd()<.5?[.26,.38,.22]:[.34,.46,.27])}
  flat(a,-40,150,120,230,-43.8,RC.lake);for(let k=0;k<500;k++){const x=PR(-260,260),z=PR(CL+10,330);if(!(x>-45&&x<125&&z>145&&z<235))pine(a,x,z,PR(8,14),-44,[RC.pine,RC.pine2]),COLL.pop()}
  for(let k=0;k<16;k++){const t=-Math.PI*.15+k/15*Math.PI*1.3,r=PR(170,260);snowPeak(a,Math.cos(t+Math.PI)*r,-Math.abs(Math.sin(t+Math.PI))*r-60,PR(70,110),PR(90,150))}
  for(let k=0;k<6;k++)snowPeak(a,PR(-300,300),PR(360,460),PR(80,120),PR(90,150));
  /* main lodge: stone base, timber body, big windows, upper balcony facing the valley */
  const LX=0,LZ=2,LW=28,LD=12;solid(a,LX,0,LZ,LW,1.4,LD,RC.stone,RC.stone);solid(a,LX,1.4,LZ,LW,6,LD,RC.timber,RC.timber);
  for(let u=-LW/2+2;u<LW/2-1;u+=3.2)for(const lvl of[1.9,4.9]){box(a,LX+u,lvl,LZ+LD/2+.02,2.6,2.2,.06,RC.frame);box(a,LX+u,lvl+.08,LZ+LD/2+.06,2.4,2.04,.04,RC.glass);box(a,LX+u,lvl,LZ-LD/2-.08,2.6,2.2,.06,RC.frame)}
  for(let y=1.6;y<7.4;y+=.5)box(a,LX,y,LZ-LD/2-.03,LW,.06,.04,RC.timber2);gable(a,LX,7.4,LZ,LW+3,LD+4,3.4,RC.roof);ncyl(a,[LX+8,7,LZ-2],[LX+8,11.6,LZ-2],.7,.7,RC.stone2,8);
  solid(a,LX,4.2,LZ+LD/2+1.6,LW-2,.3,3.2,RC.deck,RC.deck);for(let u=-LW/2+1;u<=LW/2-1;u+=3.25)ncyl(a,[LX+u,0,LZ+LD/2+3],[LX+u,4.2,LZ+LD/2+3],.16,.16,RC.timber2,6);
  for(let u=-LW/2+1.2;u<LW/2-1;u+=.55)box(a,LX+u,4.5,LZ+LD/2+3.15,.07,1.05,.07,RC.timber2);box(a,LX,5.55,LZ+LD/2+3.15,LW-2,.08,.12,RC.timber2);COLL.push({x0:LX-LW/2+1,x1:LX+LW/2-1,y0:4.5,y1:5.6,z0:LZ+LD/2+3.05,z1:LZ+LD/2+3.25});
  for(let k=0;k<14;k++)solid(a,LX+LW/2+1.6,0,LZ+LD/2+3-k*.42,1.6,.3*(k+1),.42,RC.deck,RC.deck);
  box(g,LX-6,2.2,LZ+LD/2+.1,.4,.4,.1,[2.2,1.8,1.2]);box(g,LX+5,2.2,LZ+LD/2+.1,.4,.4,.1,[2.2,1.8,1.2]);
  /* pool terrace on the cliff edge: deck, infinity pool, loungers, umbrellas, glass rail */
  flat(a,-22,LZ+LD/2,22,CL,.02,RC.deck);for(let x=-22;x<22;x+=1.5)flat(a,x,LZ+LD/2,x+.04,CL,.025,RC.stone2);
  const PZ=32,PW=24,PD=8;flat(a,-PW/2-.6,PZ-PD/2-.6,PW/2+.6,PZ+PD/2,.03,RC.white);flat(a,-PW/2,PZ-PD/2,PW/2,PZ+PD/2+.6,.05,RC.pool);
  for(let k=0;k<10;k++){const x=PR(-PW/2+1,PW/2-3),z=PR(PZ-PD/2+.5,PZ+PD/2-1);flat(a,x,z,x+PR(1,3),z+.12,.06,RC.pool2)}
  for(let u=-PW/2+2;u<PW/2;u+=3)lounger(a,u,PZ-PD/2-2.4,0);for(const u of[-PW/2+3.5,0,PW/2-3.5]){ncyl(a,[u,0,PZ-PD/2-4.2],[u,2.4,PZ-PD/2-4.2],.05,.05,RC.frame,5);ncyl(a,[u,2.2,PZ-PD/2-4.2],[u,2.75,PZ-PD/2-4.2],1.6,.05,RC.umb,8)}
  box(a,0,0,CL-.3,44,1.1,.06,[.6,.75,.8]);COLL.push({x0:-60,x1:60,y0:0,y1:1.2,z0:CL-.5,z1:CL+.2});for(let x=-22;x<=22;x+=2)box(a,x,0,CL-.3,.08,1.15,.1,RC.frame);
  for(const s of[-1,1])for(let k=0;k<4;k++)box(a,s*(PW/2+3.5),0,PZ-3+k*2,1.2,.7,1.2,RC.stone2),blobs(a,s*(PW/2+3.5),.7,PZ-3+k*2,5,.45,RC.pine2,RC.moss,.4);
  /* zen garden courtyard (west of the lodge): raked gravel, stepping stones, pond, pavilion, lanterns */
  const ZX=-32,ZZ=-6,ZW=20,ZD=18;flat(a,ZX-ZW/2,ZZ-ZD/2,ZX+ZW/2,ZZ+ZD/2,.02,RC.gravel);for(let z=ZZ-ZD/2+.5;z<ZZ+ZD/2;z+=.45)flat(a,ZX-ZW/2+.3,z,ZX+ZW/2-.3,z+.08,.025,RC.rake);
  for(const s of[-1,1])box(a,ZX+s*(ZW/2+.2),0,ZZ,.4,.35,ZD+.8,RC.stone2);box(a,ZX,0,ZZ-ZD/2-.2,ZW,.35,.4,RC.stone2);
  for(let k=0;k<9;k++){const t=k/8,x=ZX+ZW/2-1-t*ZW*.8,z=ZZ+ZD/2-1-t*ZD*.55+Math.sin(t*6)*1.2;box(a,x,0,z,.9,.12,.9,RC.step,null,PR(0,1))}
  for(let k=0;k<3;k++){const x=ZX-3+k*3.4,z=ZZ+2+Math.sin(k)*1.5;for(let j=0;j<10;j++){const t=j/10*6.28;flat(a,x+Math.cos(t)*1.4-.15,z+Math.sin(t)*1.4-.15,x+Math.cos(t)*1.4+.15,z+Math.sin(t)*1.4+.15,.03,RC.rake)}boulder(a,x,z,PR(.9,1.4),0,RC.stone2)}
  flat(a,ZX+2,ZZ-7,ZX+8,ZZ-3,.04,RC.lake);for(let k=0;k<12;k++){const t=k/12*6.28;box(a,ZX+5+Math.cos(t)*3.2,0,ZZ-5+Math.sin(t)*2.2,.6,.3,.5,RC.stone2,null,t)}
  const PX=ZX-5,PZZ=ZZ-5;solid(a,PX,0,PZZ,6,.45,6,RC.timber2,RC.timber);for(const sx of[-1,1])for(const sz of[-1,1]){ncyl(a,[PX+sx*2.6,.45,PZZ+sz*2.6],[PX+sx*2.6,3.2,PZZ+sz*2.6],.13,.13,RC.timber2,6);colBox(PX+sx*2.6,PZZ+sz*2.6,.15,.15,3.2)}
  box(a,PX,3.2,PZZ,6,.25,6,RC.timber2);hip(a,PX,3.45,PZZ,7.6,7.6,2,RC.roof);for(const[x,z]of[[ZX-8,ZZ+7],[ZX+8,ZZ+7],[ZX-8,ZZ-7],[ZX+8,ZZ+1]])lantern(a,x,z);
  for(const[x,z]of[[ZX-11,ZZ+10],[ZX+11,ZZ+10],[ZX-11,ZZ-10],[ZX+11,ZZ-10],[ZX,ZZ+11]])maple(a,x,z,PR(1,1.3));for(let k=0;k<6;k++){const x=ZX+PR(-9,9);box(a,x,0,ZZ-ZD/2-1.4,1.2,.7,1.2,RC.stone2);blobs(a,x,.7,ZZ-ZD/2-1.4,5,.45,RC.pine2,RC.moss,.4)}
  /* spa and hot springs (east) */
  const SX=34,SZ=-4;solid(a,SX,0,SZ-6,14,4,8,RC.stone,RC.stone);box(a,SX,4,SZ-6,15,.4,9,RC.timber2);for(let u=-5;u<=5;u+=2.5){box(a,SX+u,1,SZ-1.98,1.8,2.4,.05,RC.frame);box(a,SX+u,1.1,SZ-1.94,1.6,2.2,.03,RC.glass)}
  for(const[px,pz,r]of[[SX-4,SZ+5,3],[SX+3,SZ+7,3.6],[SX+8,SZ+2,2.4],[SX-1,SZ+11,2.6]]){for(let j=0;j<14;j++){const t=j/14*6.28;box(a,px+Math.cos(t)*r,-.1,pz+Math.sin(t)*r*.8,PR(.7,1.1),PR(.4,.7),PR(.6,1),prnd()<.5?RC.stone2:FC.rock2,null,t)}
    for(let j=0;j<8;j++){const t=j/8*6.28;flat(a,px+Math.cos(t)*r*.45-r*.5,pz+Math.sin(t)*r*.35-r*.4,px+Math.cos(t)*r*.45+r*.5,pz+Math.sin(t)*r*.35+r*.4,.04,RC.spring)}SMOKE.push({x:px,y:.2,z:pz,h:5,s:2.4,n:6,r:.18})}
  /* cabins on terraces, joined by raised boardwalks */
  const cabs=[[-40,26,1.5,Math.PI*.15],[-44,12,2.6,Math.PI*.5],[-46,-24,3.2,Math.PI*.5],[-30,-36,4,0],[34,24,1.2,-Math.PI*.2],[44,12,2,-Math.PI*.5]];
  for(const[x,z,y,ry]of cabs){cabin(a,g,x,z,y,ry);const tx=x+Math.sin(ry)*4.5,tz=z+Math.cos(ry)*4.5;for(let k=0;k<Math.ceil(y/.3);k++)solid(a,tx+Math.sin(ry)*k*.4,0,tz+Math.cos(ry)*k*.4,1.6,y-k*.3,.45,RC.timber,RC.timber)}
  for(const[p,q]of[[[-22,22],[-38,26]],[[-38,26],[-42,14]],[[22,22],[32,24]],[[32,24],[42,13]],[[-42,10],[-44,-20]]]){const L=Math.hypot(q[0]-p[0],q[1]-p[1]),ry=Math.atan2(q[0]-p[0],q[1]-p[1]);rotSolid(a,(p[0]+q[0])/2,.9,(p[1]+q[1])/2,1.8,.18,L,RC.timber,RC.timber,ry);
    for(let t=0;t<=1;t+=1/Math.ceil(L/3)){const x=p[0]+(q[0]-p[0])*t,z=p[1]+(q[1]-p[1])*t;for(const s of[-1,1])ncyl(a,[x+Math.cos(ry)*s*.9,0,z-Math.sin(ry)*s*.9],[x+Math.cos(ry)*s*.9,1.9,z-Math.sin(ry)*s*.9],.07,.07,RC.timber2,5)}}
  /* winding stone path, helipad, pines and maples everywhere else */
  const path=[[-22,-12],[-14,-16],[-2,-18],[12,-16],[22,-10],[30,-12],[36,-24],[38,-32]];for(let i=0;i<path.length-1;i++){strip(a,...path[i],...path[i+1],2.4,.012,RC.stone2);for(let t=0;t<1;t+=.25)box(a,path[i][0]+(path[i+1][0]-path[i][0])*t,0,path[i][1]+(path[i+1][1]-path[i][1])*t,.8,.06,.6,RC.step,null,PR(0,1))}
  const HX=36,HZ=-38;solid(a,HX,0,HZ,14,.3,14,RC.pad,RC.pad);for(let j=0;j<20;j++){const t=j/20*6.28,t2=(j+1)/20*6.28;strip(a,HX+Math.cos(t)*5.4,HZ+Math.sin(t)*5.4,HX+Math.cos(t2)*5.4,HZ+Math.sin(t2)*5.4,.3,.31,RC.padY)}
  box(a,HX-1.6,.3,HZ,.5,.02,4,RC.white);box(a,HX+1.6,.3,HZ,.5,.02,4,RC.white);box(a,HX,.3,HZ,2.8,.02,.5,RC.white);for(const[x,z]of[[HX-7,HZ-7],[HX+7,HZ-7],[HX-7,HZ+7],[HX+7,HZ+7]])box(g,x,.3,z,.25,.15,.25,[2.4,1.6,.4]);
  const busy=[[LX,LZ,20],[0,PZ-2,18],[ZX,ZZ,15],[SX,SZ,13],[HX,HZ,11],[0,-20,9]];const okT=(x,z)=>busy.every(([bx,bz,r])=>Math.hypot(x-bx,z-bz)>r)&&cabs.every(c=>Math.hypot(x-c[0],z-c[1])>6)&&z<CL-3;
  const tr=[];for(let k=0;k<1800&&tr.length<75;k++){const x=PR(-MAP,MAP),z=PR(-MAP,CL-3);if(okT(x,z)&&tr.every(t=>Math.hypot(t[0]-x,t[1]-z)>5)){tr.push([x,z]);if(prnd()<.85)pine(a,x,z,PR(8,14),0,[RC.pine,RC.pine2]);else maple(a,x,z,PR(1.1,1.5))}}
  for(let k=0;k<300;k++){const t=PR(Math.PI,Math.PI*2),r=PR(MAP+3,MAP+60),x=Math.cos(t)*r,z=Math.sin(t)*r*.9;if(z<CL-5){pine(a,x,z,PR(9,16),0,[RC.pine,RC.pine2]);COLL.pop()}}
  for(let k=0;k<20;k++)boulder(a,PR(-MAP,MAP),PR(-MAP,CL-4),PR(.8,1.8),0,RC.stone2);
  for(const[x,z,w,d]of[[-MAP,0,1,120],[MAP,0,1,120],[0,-MAP,120,1]])COLL.push({x0:x-w,x1:x+w,y0:0,y1:9,z0:z-d,z1:z+d});
  protoFinish(a,g,[{n:'LODGE TERRACE',x:0,z:LZ+LD/2+6,w:14,d:6,y:0},{n:'ZEN GARDEN',x:ZX,z:ZZ,w:10,d:9,y:0},{n:'HOT SPRINGS',x:SX,z:SZ+6,w:10,d:8,y:0},{n:'POOL DECK',x:0,z:PZ-PD/2-3,w:14,d:5,y:0},{n:'HELIPAD',x:HX,z:HZ,w:10,d:10,y:.3}],
    [{n:'A',x:-16,z:-18,y:0,r:3.6},{n:'B',x:SX-11,z:SZ+14,y:0,r:3.6}])}

/* hook into map generation without adding them to the menu */
const PROTO_MAPS={forest:genForest,retreat:genRetreat};
{const gm=genMap;genMap=function(id){const f=PROTO_MAPS[id];if(!f)return gm.apply(this,arguments);MAPID=id;MAPOL=null;NAVX=[];ROAMS=[];if(typeof clearDecals==='function')clearDecals();
  for(const m of[staticMesh,glowMesh,siteMesh,...hillMesh])if(m&&m.b)gl.deleteBuffer(m.b);staticMesh=glowMesh=siteMesh=null;hillMesh=[];protoEnvs();applyEnv(id);SPAWN_AX=1;f()}}
addEventListener('load',()=>{const q=new URLSearchParams(location.search).get('map');if(q&&PROTO_MAPS[q])S.map=q});
