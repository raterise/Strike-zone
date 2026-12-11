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
(function(){for(const k of['water','water2'])MATMAP.set(FC[k],8);for(const k of['rock','rock2','rock3'])MATMAP.set(FC[k],9);for(const k of['plank','plank2','cabin','trunk','bark'])MATMAP.set(FC[k],6);
  for(const k of['pool','pool2','spring','lake'])MATMAP.set(RC[k],8);for(const k of['stone','stone2','deck','step'])MATMAP.set(RC[k],2);for(const k of['timber','timber2'])MATMAP.set(RC[k],6);for(const k of['mtn','mtn2'])MATMAP.set(RC[k],9)})();
function protoEnvs(){if(ENVS.forest)return;ENVS.forest={sky:[.86,.76,.56],fog:[.7,.68,.52],sun:[1.42,1.1,.74],amb:[.42,.48,.4],fd:.0042,halo:[1,.85,.6],bloom:.2,bounce:.4};
ENVS.retreat={sky:[.45,.64,.95],fog:[.7,.8,.94],sun:[1.32,1.26,1.14],amb:[.52,.58,.7],fd:.0016,zen:[.18,.42,.9],halo:[.95,.92,.85],cloud:1,bloom:.14}}

/* ---------- shared pieces ---------- */
function strip(a,x0,z0,x1,z1,w,y,c){const L=Math.hypot(x1-x0,z1-z0);box(a,(x0+x1)/2,y,(z0+z1)/2,w,.02,L+w*.6,c,null,Math.atan2(x1-x0,z1-z0))}
function pine(a,x,z,h,y,cols){y=y||0;h=h||PR(7,12);cols=cols||[FC.pine,FC.pine2,FC.pine3];ncyl(a,[x,y,z],[x,y+h*.35,z],.22*h/9,.16*h/9,FC.trunk,6);
  const n=3+(h>9?1:0);for(let i=0;i<n;i++){const t=i/n,y0=y+h*(.22+t*.62),r=h*.3*(1-t*.62);ncyl(a,[x,y0,z],[x,y0+h*.38,z],r,.04,cols[Math.floor(prnd()*cols.length)],7)}colBox(x,z,.25,.25,h*.5)}
function boulder(a,x,z,s,y,c){y=y||0;const ry=PR(0,3);box(a,x,y-s*.15,z,s*PR(.9,1.3),s*PR(.55,.8),s*PR(.8,1.1),c||(prnd()<.5?FC.rock:FC.rock2),null,ry);box(a,x+PR(-.2,.2)*s,y+s*.3,z+PR(-.2,.2)*s,s*.7,s*.45,s*.6,FC.rock2,null,ry+.6);rotColl(x,y,y+s*.6,z,s,s,ry)}
function fern(a,x,z){for(let k=0;k<5;k++){const r=PR(0,6.28);box(a,x+Math.sin(r)*.25,0,z+Math.cos(r)*.25,.16,PR(.25,.5),.7,prnd()<.5?FC.fern:FC.fern2,null,r)}}
function log(a,x,z,L,ry,r,y){r=r||.35;y=y||0;const dx=Math.sin(ry)*L/2,dz=Math.cos(ry)*L/2;ncyl(a,[x-dx,y+r,z-dz],[x+dx,y+r,z+dz],r,r*.92,FC.trunk,8);ncyl(a,[x+dx,y+r,z+dz],[x+dx*1.01,y+r,z+dz*1.01],r*.8,r*.8,[.62,.5,.32],8);rotColl(x,y,y+r*2,z,r*2,L,ry)}
function gable(a,x,y,z,w,d,h,c,ry){placeL(a,propL(L=>{const hw=w/2,hd=d/2;prismFaces(L,[[-hw,0,-hd],[hw,0,-hd],[hw,0,hd],[-hw,0,hd]],[[-hw,h,0],[hw,h,0],[hw,h,0],[-hw,h,0]],[c,c.map(v=>v*.8),c,c.map(v=>v*.8)],c)}),x,y,z,ry||0)}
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

/* ================= FOREST ================= */
const riverX=z=>9*Math.sin(z/17)+4;
function genForest(){MAP=62;seed=9031;PS=9031;MAT=0;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];const a=[],g=[];
  /* ground: grass with darker and lighter patches, dirt trails */
  flat(a,-260,-260,260,260,-.01,FC.moss);flat(a,-MAP-6,-MAP-6,MAP+6,MAP+6,0,FC.grass);
  for(let k=0;k<140;k++){const x=PR(-MAP,MAP),z=PR(-MAP,MAP),r=PR(1.5,5);flat(a,x-r,z-r*PR(.6,1),x+r,z+r*PR(.6,1),.004,prnd()<.5?FC.grass2:FC.moss)}
  const trail=[[-58,-6],[-44,-10],[-30,-14],[-18,-12],[-8,-18],[4,-20],[16,-16],[28,-8],[36,6],[34,20],[40,30],[56,34]];
  for(let i=0;i<trail.length-1;i++){strip(a,...trail[i],...trail[i+1],2.6,.008,FC.dirt);strip(a,...trail[i],...trail[i+1],3.4,.006,FC.dirt2)}
  const trail2=[[-30,-28],[-24,-16],[-12,-4],[-2,8],[4,22],[14,30],[30,30]];for(let i=0;i<trail2.length-1;i++)strip(a,...trail2[i],...trail2[i+1],2,.008,FC.dirt);
  /* river: bed, water, foam streaks, bank stones */
  for(let z=-MAP-30;z<MAP+30;z+=2){const x0=riverX(z),x1=riverX(z+2);strip(a,x0,z,x1,z+2,9.5,.01,FC.dirt2);strip(a,x0,z,x1,z+2,7,.03,FC.water);if(prnd()<.35)strip(a,x0+PR(-2,2),z,x1+PR(-2,2),z+2,.25,.04,FC.water2)}
  for(let z=-MAP;z<MAP;z+=1.6)for(const s of[-1,1])if(prnd()<.55){const x=riverX(z)+s*PR(3.6,5);box(a,x,-.1,z,PR(.5,1.2),PR(.3,.6),PR(.5,1.1),prnd()<.5?FC.rock:FC.rock3,null,PR(0,3))}
  /* log bridges */
  for(const bz of[-20,26]){const bx=riverX(bz);for(let k=-3;k<=3;k++)log(a,bx,bz+k*.42,11,Math.PI/2,.2,.12);for(const s of[-1,1]){for(let u=-5;u<=5;u+=2.5)ncyl(a,[bx+u,.5,bz+s*1.6],[bx+u,1.4,bz+s*1.6],.08,.08,FC.bark,5);ncyl(a,[bx-5,1.35,bz+s*1.6],[bx+5,1.35,bz+s*1.6],.07,.07,FC.bark,5)}
    solid(a,bx,0,bz,11.5,.5,3,FC.plank2,FC.plank,true);COLL.push({x0:bx-5.75,x1:bx+5.75,y0:0,y1:.5,z0:bz-1.5,z1:bz+1.5})}
  /* ranger station clearing (west) with fire lookout tower */
  const rx=-34,rz=-32;for(let k=0;k<18;k++){const t=k/18*6.28;flat(a,rx+Math.cos(t)*PR(4,7)-3,rz+Math.sin(t)*PR(4,7)-3,rx+Math.cos(t)*PR(4,7)+3,rz+Math.sin(t)*PR(4,7)+3,.005,FC.grass2)}
  hut(a,g,rx,rz,8,6,3,FC.cabin,FC.roofR,0);box(a,rx,0,rz+4,4,.3,2,FC.plank);for(const s of[-1,1])ncyl(a,[rx+s*1.8,.3,rz+4.8],[rx+s*1.8,3,rz+4.8],.1,.1,FC.trunk,6);box(a,rx,3,rz+4.1,4.4,.15,2.2,FC.roof);
  box(g,rx-2,1.2,rz+3.06,.5,.4,.05,[2.4,1.8,.9]);box(a,rx+4.8,0,rz+1,1.2,1.4,1.2,FC.plank2);for(let k=0;k<4;k++)log(a,rx+4.8,rz-2+k*.5,2.4,0,.2,k>1?.4:0);
  const tx=rx-8,tz=rz-6,TH=14;for(const sx of[-1,1])for(const sz of[-1,1])beam(a,[tx+sx*2.2,0,tz+sz*2.2],[tx+sx*1.6,TH,tz+sz*1.6],.22,FC.trunk);
  for(let y=2;y<TH;y+=3.4)for(const[p,q]of[[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]]){const k=1-y/TH*.27;beam(a,[tx+p[0]*2.2*k,y,tz+p[1]*2.2*k],[tx+q[0]*2.2*k,y+1.6,tz+q[1]*2.2*k],.08,FC.bark)}
  for(let y=0;y<TH;y+=1.4){const s=(Math.floor(y/1.4)%2)?1:-1;beam(a,[tx-1.2*s,y,tz+2.6],[tx+1.2*s,y+1.4,tz+2.6],.18,FC.plank)}
  solid(a,tx,TH,tz,5,.25,5,FC.plank,FC.plank);for(const[ox,oz,w,d]of[[0,-2.45,5,.1],[0,2.45,5,.1],[-2.45,0,.1,5],[2.45,0,.1,5]]){box(a,tx+ox,TH+1.05,tz+oz,w,.1,d,FC.plank2);box(a,tx+ox,TH+.55,tz+oz,w,.08,d,FC.plank2)}
  for(const sx of[-1,1])for(const sz of[-1,1])ncyl(a,[tx+sx*2.3,TH,tz+sz*2.3],[tx+sx*2.3,TH+2.6,tz+sz*2.3],.08,.08,FC.trunk,5);hip(a,tx,TH+2.6,tz,6,6,1.4,FC.roofR);colBox(tx,tz,2.3,2.3,1);
  /* logging camp (east): sawmill shed, log piles, stumps, truck */
  const lx=34,lz=24;flat(a,lx-14,lz-10,lx+14,lz+10,.006,FC.dirt2);for(let k=0;k<30;k++)flat(a,lx+PR(-12,12),lz+PR(-9,9),lx+PR(-12,12)+1,lz+PR(-9,9)+.6,.008,[.6,.5,.32]);
  for(const sx of[-1,1])for(const sz of[-1,0,1])beam(a,[lx-2+sx*5,0,lz-8+sz*3.5],[lx-2+sx*5,4,lz-8+sz*3.5],.25,FC.trunk);gable(a,lx-2,4,lz-8,11.5,8.5,2.2,FC.rust);
  box(a,lx-2,0,lz-8,8,.9,1.2,FC.metal);ncyl(a,[lx-2,1.2,lz-8.7],[lx-2,1.2,lz-7.3],.9,.9,[.7,.7,.72],14);log(a,lx-4,lz-8,5,Math.PI/2,.35,.9);colBox(lx-2,lz-8,4,.6,1.2);
  for(const[px,pz,n]of[[lx+7,lz-6,4],[lx+8,lz+3,3],[lx-6,lz+5,4]])for(let r=0;r<n;r++)for(let k=0;k<n-r;k++)log(a,px,pz+(k-(n-r-1)/2)*.75+0,7,0,.36,r*.62);
  for(let k=0;k<26;k++){const x=lx+PR(-22,22),z=lz+PR(-16,16);if(Math.hypot(x-lx,z-lz)>9){ncyl(a,[x,0,z],[x,PR(.3,.7),z],PR(.3,.45),PR(.28,.4),FC.trunk,7);colBox(x,z,.35,.35,.6)}}
  placeL(a,propL(L=>{box(L,0,.5,0,2.4,.4,8,[.2,.2,.2]);box(L,0,.9,-2.6,2.4,1.8,2.2,[.6,.16,.1]);box(L,0,1.8,-2.6,2.2,.8,2,[.26,.33,.4]);box(L,0,.9,1.1,2.4,.2,5.4,[.3,.3,.3]);
    for(const s of[-1,1])for(const zz of[-2.6,0,2.4])ncyl(L,[s*1.25,.45,zz],[s*1.05,.45,zz],.45,.45,[.1,.1,.1],10);for(let k=0;k<3;k++)ncyl(L,[-.7+k*.7,1.45,-1.5],[-.7+k*.7,1.45,3.8],.34,.34,FC.trunk,8)}),lx+13,0,lz+8,.3);rotColl(lx+13,0,2.2,lz+8,2.6,8,.3);
  /* rocky ridge with a cave (north-east) */
  for(let k=0;k<26;k++){const t=k/25,x=18+t*42,z=-58+Math.sin(t*3)*6+PR(-2,2),s=PR(3,6.5);boulder(a,x,z,s,0);if(prnd()<.5)boulder(a,x+PR(-2,2),z+PR(-1,1),s*.7,s*.45)}
  for(let k=0;k<8;k++)pine(a,PR(24,58),PR(-60,-52),PR(6,9),PR(2,3.5));
  const cx=36,cz=-46;for(const s of[-1,1])box(a,cx+s*2.6,0,cz,2.4,5,4,FC.rock2,null,s*.15);box(a,cx,4.2,cz,7.6,2.2,4.4,FC.rock);box(a,cx,0,cz-.4,3.2,4.2,3.4,FC.cave);
  box(g,cx-.6,1.6,cz+1.25,.08,.08,.08,[2.6,1.4,.5]);colBox(cx-2.6,cz,1.2,2,5);colBox(cx+2.6,cz,1.2,2,5);
  /* fallen logs, boulders, ferns along the trails and through the woods */
  for(let k=0;k<24;k++){const x=PR(-55,55),z=PR(-50,55);if(Math.abs(x-riverX(z))>7)log(a,x,z,PR(4,7),PR(0,3),PR(.3,.45))}
  for(let k=0;k<30;k++){const x=PR(-58,58),z=PR(-50,58);if(Math.abs(x-riverX(z))>6)boulder(a,x,z,PR(.9,2.2))}
  for(let k=0;k<260;k++){const x=PR(-60,60),z=PR(-60,60);if(Math.abs(x-riverX(z))>5)fern(a,x,z)}
  /* pines: dense, kept off the trails, river, clearings and camp */
  const clear=(x,z)=>{if(Math.abs(x-riverX(z))<6.5)return false;for(const[px,pz,r]of[[rx,rz,9],[tx,tz,5],[lx,lz,15],[cx,cz+4,6],[0,0,6]])if(Math.hypot(x-px,z-pz)<r)return false;
    for(const T of[trail,trail2])for(let i=0;i<T.length-1;i++){const[x0,z0]=T[i],[x1,z1]=T[i+1],L2=(x1-x0)**2+(z1-z0)**2,t=Math.max(0,Math.min(1,((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/L2));if(Math.hypot(x-x0-t*(x1-x0),z-z0-t*(z1-z0))<3)return false}return true};
  const trees=[];for(let k=0;k<2400&&trees.length<330;k++){const x=PR(-MAP+1,MAP-1),z=PR(-MAP+1,MAP-1);if(clear(x,z)&&trees.every(t=>Math.hypot(t[0]-x,t[1]-z)>3.2)){trees.push([x,z]);pine(a,x,z,PR(7,13))}}
  /* the forest goes on past the edge, then hills */
  for(let k=0;k<420;k++){const t=PR(0,6.28),r=PR(MAP+3,MAP+45),x=Math.cos(t)*r,z=Math.sin(t)*r;pine(a,x,z,PR(8,15));COLL.pop()}
  for(let k=0;k<22;k++){const t=k/22*6.28,r=PR(150,200);ncyl(a,[Math.cos(t)*r,-2,Math.sin(t)*r],[Math.cos(t)*r,PR(20,45),Math.sin(t)*r],PR(40,70),PR(4,10),prnd()<.5?[.26,.36,.24]:[.3,.4,.28],9)}
  for(const[x,z]of[[-62,0],[62,0],[0,-62],[0,62]])COLL.push({x0:x-(z?70:1),x1:x+(z?70:1),y0:0,y1:9,z0:z-(z?1:70),z1:z+(z?1:70)});
  protoFinish(a,g,[{n:'RANGER STATION',x:rx,z:rz,w:9,d:8,y:0},{n:'NORTH BRIDGE',x:riverX(-20),z:-20,w:10,d:6,y:0},{n:'SAWMILL',x:lx-2,z:lz-6,w:10,d:8,y:0},{n:'SOUTH BRIDGE',x:riverX(26),z:26,w:10,d:6,y:0},{n:'THE CAVE',x:cx,z:cz+4,w:7,d:6,y:0}],
    [{n:'A',x:rx+2,z:rz+8,y:0,r:3.6},{n:'B',x:lx+6,z:lz+2,y:0,r:3.6}])}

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
