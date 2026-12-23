/* ================= Shared pieces for the newer maps (Forest, Mall, Ashfall, Stackyard, Meridian, Saltworks) =================
   Trees, rocks, logs and the hook that puts a map's builder into genMap (PROTO_MAPS). The first Forest and Retreat blockouts that
   used to live here are gone (git history before Dec 24 2026 has them). */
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


function lantern(a,x,z){box(a,x,0,z,.5,.15,.5,RC.lantern);box(a,x,.15,z,.18,.7,.18,RC.lantern);box(a,x,.85,z,.6,.45,.6,RC.lantern);hip(a,x,1.3,z,.9,.9,.35,RC.lantern);colBox(x,z,.3,.3,1.5)}
function maple(a,x,z,s,y){y=y||0;s=s||1;ncyl(a,[x,y,z],[x,y+1.6*s,z],.14*s,.1*s,FC.bark,6);for(let k=0;k<8;k++){const q=PR(.6,1)*s;box(a,x+PR(-.9,.9)*s,y+1.4*s+PR(-.2,.7)*s,z+PR(-.9,.9)*s,q,q*.7,q,prnd()<.6?RC.maple:RC.maple2,null,PR(0,3))}colBox(x,z,.2,.2,1.6*s)}
function cabin(a,g,x,z,y,ry){placeL(a,propL(L=>{box(L,0,-y,0,5.6,y+.3,4.6,RC.stone2);box(L,0,.3,0,5,2.8,4,RC.timber);for(let k=.3;k<3.1;k+=.35)box(L,0,k,2.02,5,.05,.02,RC.timber2);
    box(L,0,.9,2.03,2.6,1.6,.04,RC.frame);box(L,0,1,2.06,2.4,1.4,.03,RC.glass);box(L,0,.3,2.9,5,.2,1.8,RC.deck)}),x,y,z,ry);gable(a,x,y+3.1,z,6.2,5.4,1.6,RC.roof,ry+Math.PI/2);
  box(g,x+Math.sin(ry)*2.1,y+1.6,z+Math.cos(ry)*2.1,.3,.3,.3,[2.2,1.7,1]);COLL.push({x0:x-2.8,x1:x+2.8,y0:0,y1:y+3.3,z0:z-2.4,z1:z+2.4})}
function lounger(a,x,z,ry){placeL(a,propL(L=>{box(L,0,.15,0,.7,.15,1.9,RC.lounger);box(L,0,.3,-.85,.7,.6,.12,RC.lounger);for(const s of[-1,1])box(L,s*.3,0,0,.06,.15,1.7,RC.frame)}),x,0,z,ry)}

/* hook into map generation without adding them to the menu */
const PROTO_MAPS={};/* id -> builder; each map file adds its own */
{const gm=genMap;genMap=function(id){const f=PROTO_MAPS[id];if(!f)return gm.apply(this,arguments);MAPID=id;MAPOL=null;NAVX=[];ROAMS=[];if(typeof clearDecals==='function')clearDecals();
  for(const m of[staticMesh,glowMesh,siteMesh,...hillMesh])if(m&&m.b)gl.deleteBuffer(m.b);staticMesh=glowMesh=siteMesh=null;hillMesh=[];protoEnvs();applyEnv(id);SPAWN_AX=1;f()}}
addEventListener('load',()=>{const q=new URLSearchParams(location.search).get('map');if(q&&PROTO_MAPS[q])S.map=q});
