/* ================= Map: "Ashfall", a ruined city block ================= */
let MAP=75,MAPID='',SPAWN_AX=1;let COLL=[],SPAWNS=[],FIRES=[],SMOKE=[],HILLS=[],hillMesh=[],SITES=[],siteMesh=null,staticMesh=null,glowMesh=null;
const PAL={asph:[.27,.26,.25],asph2:[.24,.23,.23],dirt:[.42,.35,.27],side:[.48,.45,.41],conc:[.56,.53,.48],conc2:[.47,.44,.4],brick:[.52,.33,.25],brick2:[.44,.28,.22],rust:[.55,.3,.16],rust2:[.38,.24,.16],dark:[.12,.11,.1],soot:[.2,.18,.17],
  metal:[.42,.43,.44],green:[.3,.36,.24],sand:[.6,.52,.38],line:[.55,.5,.32],wood:[.45,.32,.2],ash:[.33,.31,.3]};
const RS=(a,b)=>a+rnd()*(b-a);
for(const[k,m]of Object.entries({brick:1,brick2:1,conc:2,conc2:2,side:2,soot:2,dark:2,green:2,asph:3,asph2:3,line:3,dirt:4,ash:4,sand:4,rust:5,rust2:5,metal:5,wood:6}))MATMAP.set(PAL[k],m);
function solid(a,x,y,z,sx,sy,sz,c,ct,noColl){box(a,x,y,z,sx,sy,sz,c,ct);if(!noColl)COLL.push({x0:x-sx/2,x1:x+sx/2,y0:y,y1:y+sy,z0:z-sz/2,z1:z+sz/2})}
/* collision for a yawed box: split along its long side into short pieces so the boxes hug the shape instead of one big square */
function rotColl(x,y0,y1,z,sx,sz,ry){const co=Math.cos(ry),si=Math.sin(ry),ac=Math.abs(co),as=Math.abs(si);
  if(ac<.02||as<.02){const hx=(ac<.02?sz:sx)/2,hz=(ac<.02?sx:sz)/2;COLL.push({x0:x-hx,x1:x+hx,y0,y1,z0:z-hz,z1:z+hz});return}
  const longU=sx>=sz,L=longU?sx:sz,W=longU?sz:sx,n=Math.min(24,Math.max(1,Math.ceil(L/Math.max(W*.4,.5)))),seg=L/n;
  for(let k=0;k<n;k++){const o=-L/2+seg*(k+.5),u=longU?o:0,w=longU?0:o,cx=x+u*co+w*si,cz=z-u*si+w*co,a2=longU?seg:W,b2=longU?W:seg,hx=(a2*ac+b2*as)/2*.94,hz=(a2*as+b2*ac)/2*.94;
    COLL.push({x0:cx-hx,x1:cx+hx,y0,y1,z0:cz-hz,z1:cz+hz,nd:1})}}
function rotSolid(a,x,y,z,sx,sy,sz,c,ct,ry){box(a,x,y,z,sx,sy,sz,c,ct,ry);rotColl(x,y,y+sy,z,sx,sz,ry)}
/* wall along x (dir 'x') or z, made of 3 m cells: solid, door, window, broken */
function wall(a,x0,z0,len,dir,h,t,c,pattern){const n=Math.max(1,Math.round(len/3)),cw=len/n;
  for(let k=0;k<n;k++){const u=-len/2+cw*(k+.5),cx=dir==='x'?x0+u:x0,cz=dir==='x'?z0:z0+u,ty=pattern[k%pattern.length],hh=h*(ty==='b'?RS(.35,.7):RS(.86,1.06));
    const piece=(y,sy,w)=>{if(dir==='x')solid(a,cx,y,cz,w||cw,sy,t,c,PAL.conc2);else solid(a,cx,y,cz,t,sy,w||cw,c,PAL.conc2)};
    if(ty==='d'){piece(2.5,Math.max(.3,hh-2.5));const side=(cw-1.8)/2;if(side>.05){const o=(cw-side)/2;for(const sg of[-1,1]){if(dir==='x')solid(a,cx+sg*o,0,cz,side,2.5,t,c,PAL.conc2);else solid(a,cx,0,cz+sg*o,t,2.5,side,c,PAL.conc2)}}}
    else if(ty==='w'){piece(0,1.05);piece(2.3,Math.max(.3,hh-2.3));for(const sg of[-1,1]){const o=cw/2-.25;if(dir==='x')solid(a,cx+sg*o,1.05,cz,.5,1.25,t,c);else solid(a,cx,1.05,cz+sg*o,t,1.25,.5,c)}}
    else piece(0,hh);
    if(ty==='w'&&rnd()<.4){for(const py of[1.35,1.75,2.05]){if(rnd()<.25)continue;const tilt=RS(-.25,.25),L=cw-.4;if(dir==='x')beam(a,[cx-L/2,py-tilt,cz-t/2-.04],[cx+L/2,py+tilt,cz-t/2-.04],.16,PAL.wood);else beam(a,[cx-t/2-.04,py-tilt,cz-L/2],[cx-t/2-.04,py+tilt,cz+L/2],.16,PAL.wood)}}
    if(ty==='b'){for(let r=0;r<3;r++){const o=RS(-cw/2+.3,cw/2-.3),bx2=dir==='x'?cx+o:cx,bz2=dir==='x'?cz:cz+o;beam(a,[bx2,hh-.1,bz2],[bx2+RS(-.4,.4),hh+RS(.5,1.3),bz2+RS(-.4,.4)],.05,PAL.rust2)}}}}
function car(a,x,z,ry,c){box(a,x,.25,z,2,.85,4.4,c,c.map(v=>v*.9),ry);rotColl(x,0,1.1,z,2,4.4,ry);box(a,x,1.1,z,1.7,.55,2.2,PAL.soot,PAL.soot,ry);rotColl(x,1.1,1.65,z,1.7,2.2,ry);for(const[u,w]of[[-.9,-1.4],[.9,-1.4],[-.9,1.4],[.9,1.4]]){const co=Math.cos(ry),si=Math.sin(ry);box(a,x+u*co+w*si,0,z-u*si+w*co,.3,.5,.6,PAL.dark,null,ry)}}
function barrier(a,x,z,ry){rotSolid(a,x,0,z,.7,1.05,3,PAL.conc,PAL.conc,ry);box(a,x,.95,z,.4,.12,3.02,[.7,.55,.2],null,ry)}
function sandbags(a,x,z,len,ry){const co=Math.cos(ry),si=Math.sin(ry);for(let r=0;r<2;r++)for(let k=0;k<Math.round(len/1.1);k++){const u=-len/2+.55+k*1.1+(r?.5:0);if(u>len/2-.4)continue;box(a,x+u*co,r*.42,z-u*si,1,.42,.6,PAL.sand,PAL.sand.map(v=>v*1.08),ry)}
  box(a,x,0,z,len,.84,.6,PAL.sand,PAL.sand,ry);rotColl(x,0,.84,z,len,.6,ry)}
function barrel(a,g,x,z,fire){solid(a,x,0,z,.7,1,.7,PAL.rust,PAL.rust2);if(fire){box(g,x,1,z,.5,.5,.5,[1.8,.9,.3]);box(g,x,1.3,z,.3,.5,.3,[1.9,1.4,.4]);FIRES.push([x,1.4,z])}}
const MAPS={aegean:{n:'AEGEAN',d:'Sunlit Greek island town. A cliff walk by the sea, a fountain square, an olive grove and a covered cistern.',tags:['132 × 116 M','THREE LANES','BOMB MAP']},ashfall:{n:'ASHFALL',d:'Ruined city. A broken overpass, a church over a metro station, a hotel and a bank, and tunnels underneath linking them.',tags:['112 × 84 M','THREE LANES','TUNNELS']},yard:{n:'STACKYARD',d:'Container port. The quay under a crane, a container tower in the stacks, and a warehouse with a mezzanine.',tags:['72 × 58 M','THREE LANES','CLOSE RANGE']},
  neon:{n:'NEON BLOCK',d:'Cyberpunk street at night. Two buildings face off across a neon plaza.',tags:['84 × 44 M','CLOSE RANGE','2 FLOORS']},forest:{n:'FOREST',d:'Logging camp in the pines. A ridge path, a working sawmill with a loft, and a log yard by the river.',tags:['112 × 80 M','THREE LANES','ELEVATION']},mall:{n:'MALL',d:'Overgrown shopping centre. A round atrium with a ring balcony, car-park decks either side, and the loading dock out back.',tags:['112 × 80 M','TWO FLOORS','THREE LANES']}};
/* signs and other pieces that turn: {m: mesh built at its own origin, x,y,z, w: turn speed in rad/s}, drawn lit */
let SPINNERS=[];function drawSpinners(){if(!SPINNERS.length)return;const t=performance.now()/1000;for(const s of SPINNERS){if(s.fn){const P=s.fn();if(!P)continue;gl.uniformMatrix4fv(U.uM,false,modelM(P[0],P[1],P[2],P[3]||0,0));draw(s.m);continue}gl.uniformMatrix4fv(U.uM,false,s.ax?modelM(s.x,s.y,s.z,s.ry||0,t*s.w):modelM(s.x,s.y,s.z,t*s.w,0));draw(s.m)}gl.uniformMatrix4fv(U.uM,false,I4)}
function genMap(id){id=MAPS[id]?id:'ashfall';MAPID=id;GROUNDF=null;for(const s of SPINNERS)if(s.m&&s.m.b)gl.deleteBuffer(s.m.b);SPINNERS=[];MAPOL=null;NAVX=[];ROAMS=[];if(typeof clearDecals==='function')clearDecals();for(const m of[staticMesh,glowMesh,siteMesh,...hillMesh])if(m&&m.b)gl.deleteBuffer(m.b);staticMesh=glowMesh=siteMesh=null;hillMesh=[];applyEnv(id);SPAWN_AX=1;if(id==='yard')genYard();else if(id==='neon')genNeon();else if(id==='aegean')genAegean();else genAshfall2()}
/* ---------- two-storey blocks with outside stairs and a walkable roof (s = side the stairs are on) ---------- */
const ROOF_Y=3.4;
/* ---------- bomb sites for Search & Destroy: a supply crate stack plus a letter sign (letters only drawn in that mode) ---------- */
function bombSites(a,list){SITES=list||[{n:'A',x:30,z:26,y:0,r:4.2},{n:'B',x:-30,z:26,y:0,r:4.2}];const L={A:['.#.','#.#','###','#.#','#.#'],B:['##.','#.#','##.','#.#','##.']},g=[];
  for(const st of SITES){MAT=6;solid(a,st.x,0,st.z,1.5,.95,1.1,PAL.wood,PAL.wood.map(v=>v*1.12));box(a,st.x+.2,.95,st.z,.9,.6,.8,[.3,.34,.24],[.36,.4,.28]);MAT=2;
    const sx=st.x+1.4,sz=st.z-.9;/* no board or post (removed): Search & Destroy still shows the lit site letter */
    L[st.n].forEach((row,ri)=>[...row].forEach((ch,ci)=>{if(ch==='#')box(g,sx-.3+ci*.3,2.4-ri*.2-.18,sz,.27,.17,.09,[2.2,1.4,.4])}))}
  siteMesh=mkVBO(g);MAT=2}
/* ---------- hardpoint zones and their glowing outlines ---------- */
function buildHills(list){HILLS=list||[{n:'INTERSECTION',x:2,z:2,w:10,d:10,y:0},{n:'WEST ROOFTOP',x:-52,z:24,w:6.6,d:6.6,y:ROOF_Y},{n:'EAST RUIN',x:30,z:26,w:12,d:8,y:0},{n:'EAST ROOFTOP',x:52,z:-24,w:6.6,d:6.6,y:ROOF_Y},{n:'WEST RUIN',x:-30,z:-26,w:12,d:8,y:0}];
  hillMesh=HILLS.map(h=>{const a=[],y=h.y+.03,c=[1.25,1.25,1.25],x0=h.x-h.w/2,x1=h.x+h.w/2,z0=h.z-h.d/2,z1=h.z+h.d/2,t=.16;
    for(let u=x0;u<x1-.01;u+=1.2){const e=Math.min(u+.8,x1);box(a,(u+e)/2,y,z0,e-u,.058,t,c);box(a,(u+e)/2,y,z1,e-u,.058,t,c)}
    for(let v=z0;v<z1-.01;v+=1.2){const e=Math.min(v+.8,z1);box(a,x0,y,(v+e)/2,t,.058,e-v,c);box(a,x1,y,(v+e)/2,t,.058,e-v,c)}
    for(const[x,z]of[[x0,z0],[x0,z1],[x1,z0],[x1,z1]])box(a,x,y,z,.12,1.4,.12,c);return mkVBO(a)})}
function inHill(p,h){return Math.abs(p.x-h.x)<h.w/2&&Math.abs(p.z-h.z)<h.d/2&&p.y>h.y-1&&p.y<h.y+2.6}
/* ---------- set dressing ---------- */
const road=(x,z,m)=>Math.abs(x)<9+m||Math.abs(z)<9+m||Math.abs(x)>MAP-9-m||Math.abs(z)>MAP-9-m;
function colBox(x,z,hx,hz,h){COLL.push({x0:x-hx,x1:x+hx,y0:0,y1:h,z0:z-hz,z1:z+hz,nd:1})}
/* ---------- collision queries ---------- */
/* A 4 m grid over the collision boxes so a query only looks at boxes near it. Each cell lists its boxes in COLL order,
   and every query visits candidates in that order, so results are exactly what a full scan gives (ties included). The
   grid rebuilds itself whenever COLL is replaced or grows (turrets, care packages). */
const CG={arr:null,len:-1,cs:4,gx0:0,gz0:0,nx:1,nz:1,start:null,list:null,stamp:null,tick:0,buf:[]};
function cgBuild(){const B=COLL,n=B.length,cs=CG.cs;CG.arr=B;CG.len=n;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
  for(const b of B){if(b.x0<x0)x0=b.x0;if(b.z0<z0)z0=b.z0;if(b.x1>x1)x1=b.x1;if(b.z1>z1)z1=b.z1}if(!n){x0=z0=0;x1=z1=1}
  const nx=Math.max(1,Math.floor((x1-x0)/cs)+1),nz=Math.max(1,Math.floor((z1-z0)/cs)+1);CG.gx0=x0;CG.gz0=z0;CG.nx=nx;CG.nz=nz;
  const span=b=>[Math.max(0,Math.floor((b.x0-x0)/cs)),Math.min(nx-1,Math.floor((b.x1-x0)/cs)),Math.max(0,Math.floor((b.z0-z0)/cs)),Math.min(nz-1,Math.floor((b.z1-z0)/cs))];
  const cnt=new Int32Array(nx*nz+1);for(const b of B){const[i0,i1,j0,j1]=span(b);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)cnt[i*nz+j+1]++}
  for(let c=1;c<=nx*nz;c++)cnt[c]+=cnt[c-1];const fill=cnt.slice(0,nx*nz),list=new Int32Array(cnt[nx*nz]);
  for(let k=0;k<n;k++){const[i0,i1,j0,j1]=span(B[k]);for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)list[fill[i*nz+j]++]=k}
  CG.start=cnt;CG.list=list;CG.stamp=new Uint32Array(n);CG.tick=0}
/* indices of boxes whose cells touch the rectangle, ascending (out: array to fill, defaults to a shared buffer) */
function cgRect(xa,xb,za,zb,out){if(CG.arr!==COLL||CG.len!==COLL.length)cgBuild();out=out||CG.buf;out.length=0;const cs=CG.cs;
  const i0=Math.max(0,Math.floor((xa-CG.gx0)/cs)),i1=Math.min(CG.nx-1,Math.floor((xb-CG.gx0)/cs)),j0=Math.max(0,Math.floor((za-CG.gz0)/cs)),j1=Math.min(CG.nz-1,Math.floor((zb-CG.gz0)/cs));
  if(i0>i1||j0>j1)return out;const t=++CG.tick,st=CG.stamp,S0=CG.start,L=CG.list;
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const c=i*CG.nz+j;for(let q=S0[c];q<S0[c+1];q++){const k=L[q];if(st[k]!==t){st[k]=t;out.push(k)}}}
  if(i0!==i1||j0!==j1)out.sort((a,b)=>a-b);return out}
function blockedAt(x,z,r,y0,y1){y0=y0==null?.45:y0;y1=y1==null?1.6:y1;const C=cgRect(x-r,x+r,z-r,z+r);for(let n=0;n<C.length;n++){const b=COLL[C[n]];if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.y1>y0&&b.y0<y1)return true}return false}
/* GROUNDF: a map with ground below street level (Ashfall v6's tunnels) gives the ground height at (x,z); null = flat at 0 */
let GROUNDF=null,FOUNTAINS=[],TRAIN=null;
function floorAt(x,z,r,y){let f=GROUNDF?GROUNDF(x,z):0;const C=cgRect(x-r,x+r,z-r,z+r);for(let n=0;n<C.length;n++){const b=COLL[C[n]];if(!b.pc&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.y1<=y+.5&&b.y1>f)f=b.y1}return f}
function rayBox(o,d,b,maxT){let t0=0,t1=maxT;for(let i=0;i<3;i++){const mn=i===0?b.x0:i===1?b.y0:b.z0,mx=i===0?b.x1:i===1?b.y1:b.z1;
  if(Math.abs(d[i])<1e-9){if(o[i]<mn||o[i]>mx)return-1}else{let ta=(mn-o[i])/d[i],tb=(mx-o[i])/d[i];if(ta>tb){const q=ta;ta=tb;tb=q}t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1)return-1}}return t0}
/* walks the grid cells the ray crosses (in x and z) in order, stopping once a cell starts beyond the nearest hit so far;
   among equal hits the lowest COLL index wins, as with the full scan */
function rayWorld(o,d,maxT,sg){if(CG.arr!==COLL||CG.len!==COLL.length)cgBuild();let best=maxT,hb=null,bi=1e9;const cs=CG.cs,gx0=CG.gx0,gz0=CG.gz0,nx=CG.nx,nz=CG.nz,st=CG.stamp,S0=CG.start,L=CG.list,tk=++CG.tick;
  let tA=0,tB=maxT;const X1=gx0+nx*cs,Z1=gz0+nz*cs;
  for(const[oi,di,lo,hi]of[[o[0],d[0],gx0,X1],[o[2],d[2],gz0,Z1]]){if(Math.abs(di)<1e-12){if(oi<lo||oi>hi)tB=-1}else{let ta=(lo-oi)/di,tb=(hi-oi)/di;if(ta>tb){const q=ta;ta=tb;tb=q}if(ta>tA)tA=ta;if(tb<tB)tB=tb}}
  if(tA<=tB){const ex=o[0]+d[0]*tA,ez=o[2]+d[2]*tA;let i=Math.min(nx-1,Math.max(0,Math.floor((ex-gx0)/cs))),j=Math.min(nz-1,Math.max(0,Math.floor((ez-gz0)/cs)));
    const sx=d[0]>0?1:d[0]<0?-1:0,sz=d[2]>0?1:d[2]<0?-1:0;
    let txn=sx?((gx0+(i+(sx>0?1:0))*cs)-o[0])/d[0]:Infinity,tzn=sz?((gz0+(j+(sz>0?1:0))*cs)-o[2])/d[2]:Infinity;const dtx=sx?cs/Math.abs(d[0]):Infinity,dtz=sz?cs/Math.abs(d[2]):Infinity;let tc=tA;
    while(i>=0&&j>=0&&i<nx&&j<nz&&tc<=best&&tc<=tB){const c=i*nz+j;for(let q=S0[c];q<S0[c+1];q++){const k=L[q];if(st[k]===tk)continue;st[k]=tk;const b=COLL[k];if(b.pc)continue;/* player-only barriers (over rooftops) never stop shots or grenades */const t=rayBox(o,d,b,best);if(t>=0&&b.gl!=null&&(sg||glassOpen(b,o[0]+d[0]*t,o[2]+d[2]*t)))continue;/* glass rails (d43_glass.js): a smashed panel stops nothing, and sight (sg) passes through whole ones */if(t>=0&&(t<best||(hb&&t===best&&k<bi))){best=t;hb=b;bi=k}}
      if(txn<tzn){tc=txn;txn+=dtx;i+=sx}else{tc=tzn;tzn+=dtz;j+=sz}}}
  if(d[1]<0){if(!GROUNDF){if(o[1]+d[1]*best<0){const tg=-o[1]/d[1];if(tg<best){best=tg;hb='ground'}}}
    /* ground below street level: from underground, the tunnel floor; from above, the street, or the tunnel floor where the ray drops through an opening */
    else{let gy=o[1]<0?GROUNDF(o[0],o[2]):0,tg=(gy-o[1])/d[1];if(o[1]>=0&&tg<best){const g2=GROUNDF(o[0]+d[0]*tg,o[2]+d[2]*tg);if(g2<0)tg=(g2-o[1])/d[1]}if(tg>=0&&tg<best){best=tg;hb='ground'}}}return{t:best,b:hb}}
/* losV: what can be seen (glass does not hide anyone); los: what a shot or a body can reach */
function losV(a,b){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);if(L<.01)return true;const n=d.map(v=>v/L);return rayWorld(a,n,L,1).t>=L-.05}
function los(a,b){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);if(L<.01)return true;const n=d.map(v=>v/L);return rayWorld(a,n,L).t>=L-.05}
/* ---------- nav grid for bots: every cell can hold several walkable floors stacked above each other ---------- */
let ROAMS=[];/* extra places bots like to visit (upstairs rooms, balconies) */
const NC=1,NL=4;let NN=Math.ceil(2*MAP/NC),NAV=null,NAVH=null,NAVS=null,MAPOL=null,NAVX=[];
const inNavX=(x,z)=>NAVX.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);
/* optional irregular outline: cells outside it are never walkable */
function inOL(x,z){const P=MAPOL;if(!P)return true;let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,zi]=P[i],[xj,zj]=P[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c}
function buildNav(){NAVR=null;NN=Math.ceil(2*MAP/NC);const NC2=NN*NN,N=NC2*NL;NAV=new Uint8Array(N).fill(1);NAVH=new Float32Array(N);NAVS=new Uint8Array(N);
  /* bucket boxes by the cells they touch (with a margin for the body radius) */
  const cells=Array.from({length:NC2},()=>[]),M=.55;
  COLL.forEach((b,bi)=>{const i0=Math.max(0,Math.floor((b.x0-M+MAP)/NC)),i1=Math.min(NN-1,Math.floor((b.x1+M+MAP)/NC)),j0=Math.max(0,Math.floor((b.z0-M+MAP)/NC)),j1=Math.min(NN-1,Math.floor((b.z1+M+MAP)/NC));
    if(i1-i0>NN||j1-j0>NN)return;for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)cells[i*NN+j].push(bi)});
  for(let i=0;i<NN;i++)for(let j=0;j<NN;j++){const x=-MAP+(i+.5)*NC,z=-MAP+(j+.5)*NC,c=i*NN+j;if(!inOL(x,z)||inNavX(x,z))continue;const L=cells[c];
    const g0=GROUNDF?GROUNDF(x,z):0,cand=[[g0,0]];for(const bi of L){const b=COLL[bi];if(x>b.x0-.05&&x<b.x1+.05&&z>b.z0-.05&&z<b.z1+.05&&b.y1>g0+.05&&b.y1<40)cand.push([b.y1,b.stair||0])}
    cand.sort((a,b)=>a[0]-b[0]);let n=0,last=-9,acc=false;
    for(const[h,st]of cand){if(n>=NL)break;if(h-last<1.5&&n&&acc){/* no headroom between them: one floor, keep the higher top (stairs, kerbs) */const k=c*NL+n-1;if(h>NAVH[k]){NAVH[k]=h;NAVS[k]=st}continue}
      let inside=false,blk=false;const r=h>.5?.5:.45;
      for(const bi of L){const b=COLL[bi];if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.y0<h+.05&&b.y1>h+.05){inside=true;break}
        if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r&&b.y1>h+.45&&b.y0<h+1.6)blk=true}
      if(inside)continue;last=h;/* a blocked floor (a wall stands on it) must not be merged into the floor below it */acc=!blk;if(blk)continue;const k=c*NL+n;NAV[k]=0;NAVH[k]=h;NAVS[k]=st;n++}}}
const cellOf=(x,z)=>[cl(Math.floor((x+MAP)/NC),0,NN-1),cl(Math.floor((z+MAP)/NC),0,NN-1)];
/* the walkable floor in a cell closest to height h (within tol), or -1 */
function layerNear(c,h,tol){let best=-1,bd=tol;for(let l=0;l<NL;l++){const k=c*NL+l;if(NAV[k])continue;const d=Math.abs(NAVH[k]-h);if(d<=bd){bd=d;best=k}}return best}
/* nav regions: floors reachable from each other share a label, so impossible paths fail instantly instead of searching the whole map */
let NAVR=null,NG=null,NF=null,NSTAMP=null,NCL=null,nStamp=0,HPK=null,HPF=null;
function navLink(k,ci,cj,di,dj){const ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=NN||nj>=NN)return -1;const h=NAVH[k];
  if(di&&dj&&(layerNear(ci*NN+nj,h,.5)<0||layerNear(ni*NN+cj,h,.5)<0))return -1;
  let nk=layerNear(ni*NN+nj,h,.5);if(nk>=0)return nk;
  if(!(di&&dj)){nk=layerNear(ni*NN+nj,h,1.2);if(nk>=0){const ax=Math.max(NAVS[nk],NAVS[k]),ok=ax===1||ax===2&&!dj||ax===3&&!di;if(ok&&(NAVS[nk]&&NAVS[k]||(NAVS[nk]||NAVS[k])&&Math.abs(NAVH[nk]-h)<=.8))return nk}}return -1}
const nodeCell=k=>Math.floor(k/NL);
function buildRegions(){const N=NN*NN*NL;NAVR=new Int32Array(N).fill(-1);NG=new Float32Array(N);NF=new Int32Array(N);NSTAMP=new Uint32Array(N);NCL=new Uint32Array(N);HPK=new Int32Array(N*8);HPF=new Float32Array(N*8);nStamp=0;
  let lab=0;const q=new Int32Array(N);for(let s=0;s<N;s++){if(NAV[s]||NAVR[s]>=0)continue;let h=0,t=0;q[t++]=s;NAVR[s]=lab;
    while(h<t){const k=q[h++],c=nodeCell(k),ci=Math.floor(c/NN),cj=c%NN;for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const nk=navLink(k,ci,cj,di,dj);if(nk>=0&&NAVR[nk]<0){NAVR[nk]=lab;q[t++]=nk}}}lab++}}
/* start node: the floor nearest the bot's height in its cell (or a neighbour if it is standing somewhere odd) */
/* the floor to start a route from: the bot's own cell, else the nearest neighbouring cell it can step to without a wall in between.
   (A bot pushed into a wall's margin used to snap to the first neighbour in scan order, often one through the wall, and re-planned
   into that wall forever: Meridian's vestibule corner, its engine room) */
function navStart(x,z,y){const[i,j]=cellOf(x,z),yy=y==null?0:y,tol=y==null?99:3;{const k=layerNear(i*NN+j,yy,tol);if(k>=0)return k}
  const cand=[];for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=NN||nj>=NN)continue;const k=layerNear(ni*NN+nj,yy,tol);if(k<0)continue;
    const cx=-MAP+(ni+.5)*NC,cz=-MAP+(nj+.5)*NC;cand.push([Math.hypot(cx-x,cz-z),k,cx,cz])}
  if(!cand.length)return -1;cand.sort((a,b)=>a[0]-b[0]);const h=y==null?NAVH[cand[0][1]]:y;
  for(const[,k,cx,cz]of cand){let clear=true;for(const t of[.3,.55,.8,1]){if(blockedAt(x+(cx-x)*t,z+(cz-z)*t,.12,h+.5,h+1.5)){clear=false;break}}if(clear)return k}
  return cand[0][1]}
function navGoal(x,z,y,reg,ys){const[i,j]=cellOf(x,z),c=i*NN+j,want=y!=null?y:ys!=null?ys:0;let best=-1,bd=1e9;for(let l=0;l<NL;l++){const k=c*NL+l;if(NAV[k]||NAVR[k]!==reg)continue;const d=Math.abs(NAVH[k]-want);if(d<bd){bd=d;best=k}}return y!=null&&bd>1.5?-1:best}
/* built once per map at match start (navReady) rather than on the first bot route mid-match, where it stalled a frame
   for 70-220 ms */
function navReady(){if(NAV&&(!NAVR||NAVR.length!==NN*NN*NL))buildRegions()}
function navPath(x0,z0,x1,z1,ya,yb){if(!NAVR||NAVR.length!==NN*NN*NL)buildRegions();
  const sk=navStart(x0,z0,ya);if(sk<0)return null;const tk=navGoal(x1,z1,yb,NAVR[sk],ya);if(tk<0)return null;const tc=nodeCell(tk),ti=Math.floor(tc/NN),tj=tc%NN;
  if(++nStamp>4e9){nStamp=1;NSTAMP.fill(0)}const st=nStamp,g=NG,from=NF,stamp=NSTAMP,cl2=NCL;let n=0;
  const push=(f,k)=>{let i=n++;while(i>0){const q=(i-1)>>1;if(HPF[q]<=f)break;HPF[i]=HPF[q];HPK[i]=HPK[q];i=q}HPF[i]=f;HPK[i]=k};
  const pop=()=>{const top=HPK[0];n--;if(n>0){const f=HPF[n],k=HPK[n];let i=0;for(;;){const l=2*i+1,r=l+1;let m=-1,mf=f;if(l<n&&HPF[l]<mf){m=l;mf=HPF[l]}if(r<n&&HPF[r]<mf)m=r;if(m<0)break;HPF[i]=HPF[m];HPK[i]=HPK[m];i=m}HPF[i]=f;HPK[i]=k}return top};
  const seen=k=>stamp[k]===st;stamp[sk]=st;g[sk]=0;from[sk]=-1;cl2[sk]=0;push(0,sk);let it=0;
  while(n&&it++<40000&&n<HPK.length-8){const k=pop();if(cl2[k]===st)continue;cl2[k]=st;
    if(k===tk){const p=[];let c=k;while(c>=0){const cc=nodeCell(c);p.push([-MAP+(Math.floor(cc/NN)+.5)*NC,-MAP+(cc%NN+.5)*NC,NAVH[c]]);c=from[c]}return p.reverse()}
    const kc=nodeCell(k),ci=Math.floor(kc/NN),cj=kc%NN;for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const nk=navLink(k,ci,cj,di,dj);if(nk<0||cl2[nk]===st)continue;
      const ng=g[k]+(di&&dj?1.414:1);if(!seen(nk)||ng<g[nk]){stamp[nk]=st;g[nk]=ng;from[nk]=k;{const nc=nodeCell(nk),ax=Math.abs(Math.floor(nc/NN)-ti),az=Math.abs(nc%NN-tj);push(ng+1.25*(ax+az-.586*Math.min(ax,az)),nk)}}}}
  return null}
/* a reachable random point inside a zone */
function navToZone(x,z,h,y){for(let t=0;t<8;t++){const p=navPath(x,z,h.x+R(-h.w/2+.8,h.w/2-.8),h.z+R(-h.d/2+.8,h.d/2-.8),y,h.y);if(p)return p}return null}
