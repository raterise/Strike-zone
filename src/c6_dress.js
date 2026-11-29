/* c6: map dressing kit. Window/door trims, base courses and copings are added automatically to
   nWall() walls while DRESS is on; the rest are props placed per map (curbs, poles, pipes, debris...).
   Dressing uses its own random stream so map layouts and spawns don't change. */
let DRESS=0,DS=1;const drnd=()=>(DS=(DS*48271)%2147483647)/2147483647,DR=(a,b)=>a+drnd()*(b-a);
const DK={stone:[.6,.57,.52],stone2:[.36,.34,.31],pipe:[.22,.22,.21],wire:[.06,.06,.06],paper:[.7,.67,.58],glass:[.5,.55,.55],grate:[.09,.09,.09],
  pud:[.05,.055,.06],canvas1:[.46,.2,.14],canvas2:[.2,.3,.34],ac:[.58,.58,.55],tank:[.34,.36,.33]};
for(const k of['pipe','wire','paper','grate','ac','tank'])MATMAP.set(DK[k],k==='pipe'||k==='tank'?5:0);MATMAP.set(DK.pud,8);MATMAP.set(DK.stone,2);MATMAP.set(DK.stone2,2);
MATMAP.set(DK.canvas1,0);MATMAP.set(DK.canvas2,0);MATMAP.set(DK.glass,0);
/* ---- automatic wall dressing ---- */
{const _nw=nWall;nWall=function(a,ax,fix,u0,u1,y0,y1,t,c,holes){_nw(a,ax,fix,u0,u1,y0,y1,t,c,holes);if(!DRESS)return;holes=holes||[];
  const m0=MAT;MAT=2;const brick=c===PAL.brick||c===PAL.brick2,trim=brick?DK.stone:c.map(v=>v*.8),base=brick?DK.stone2:c.map(v=>v*.68);MATMAP.set(trim,2);MATMAP.set(base,2);
  const Bx=(u,y,n,su,sy,sn,col)=>ax==='x'?box(a,u,y,fix+n,su,sy,sn,col):box(a,fix+n,y,u,sn,sy,su,col);
  const spans=(cut)=>{let S=[[u0,u1]];for(const h of holes.filter(cut)){const o=[];for(const[p,q]of S){if(h[1]<=p||h[0]>=q){o.push([p,q]);continue}if(h[0]>p)o.push([p,h[0]]);if(h[1]<q)o.push([h[1],q])}S=o}return S.filter(([p,q])=>q-p>.1)};
  const H=y1-y0;
  if(H<1.3){/* parapet: coping stones along the top */
    for(const[p,q]of spans(h=>h[2]<=y0+.02&&h[3]>=y1-.02))Bx((p+q)/2,y1,0,q-p+.08,.08,t+.14,trim)}
  else{
    if(y0<=.02&&H>2.5)for(const[p,q]of spans(h=>h[2]<.3))for(const f of[-1,1])Bx((p+q)/2,0,f*(t/2+.025),q-p,.42,.05,base);
    for(const h of holes){if(h[3]>=y1-.05||h[0]<=u0+.02||h[1]>=u1-.02)continue;const w=h[1]-h[0],mid=(h[0]+h[1])/2,door=h[2]<.3;
      Bx(mid,h[3],0,w+(door?.4:.36),door?.2:.16,t+.08,trim);
      if(!door)Bx(mid,h[2]-.08,0,w+.3,.08,t+.18,trim);
      for(const s of[-1,1])for(const f of[-1,1])Bx(s<0?h[0]-.06:h[1]+.06,door?0:h[2],f*(t/2+.016),.12,h[3]-(door?0:h[2]),.032,trim)}}
  MAT=m0}}
/* ---- prop helpers (visual unless noted) ---- */
function rbox(a,x,y,z,sx,sy,sz,c,ry){box(a,x,y,z,sx,sy,sz,c,null,ry)}
function curbRun(a,x0,z0,x1,z1){const L=Math.hypot(x1-x0,z1-z0),ry=-Math.atan2(z1-z0,x1-x0);rbox(a,(x0+x1)/2,0,(z0+z1)/2,L,.13,.22,DK.stone,ry)}
function puddle(a,x,z,r){const n=12,R=[];for(let k=0;k<n;k++)R.push(r*DR(.6,1.15));VM=8;for(let k=0;k<n;k++){const t=k/n*6.283,t2=(k+1)/n*6.283,r1=R[k],r2=R[(k+1)%n];
  tri(a,[x,.07,z],[x+Math.cos(t2)*r2,.07,z+Math.sin(t2)*r2*.7],[x+Math.cos(t)*r1,.07,z+Math.sin(t)*r1*.7],[0,1,0],DK.pud)}}
function drain(a,x,z,ry){rbox(a,x,0,z,.9,.08,.45,DK.stone2,ry);const co=Math.cos(ry),si=Math.sin(ry);for(let k=-3;k<=3;k++){const u=k*.11;rbox(a,x+u*co,.08,z-u*si,.04,.012,.36,DK.grate,ry)}}
function manhole(a,x,z){const n=14;VM=0;for(let k=0;k<n;k++){const t=k/n*6.283,t2=(k+1)/n*6.283;tri(a,[x,.075,z],[x+Math.cos(t2)*.42,.075,z+Math.sin(t2)*.42],[x+Math.cos(t)*.42,.075,z+Math.sin(t)*.42],[0,1,0],DK.grate)}
  for(let k=-2;k<=2;k++)box(a,x+k*.14,.075,z,.035,.008,.6-Math.abs(k)*.1,DK.stone2)}
function pipeRun(a,x,z,y0,y1){ncyl(a,[x,y0,z],[x,y1,z],.055,.055,DK.pipe,8);for(let y=y0+.6;y<y1-.2;y+=1.6)ncyl(a,[x,y,z],[x,y+.08,z],.075,.075,DK.pipe,8)}
/* drain pipe down a building corner, with a shoe at the bottom; dx,dz push it off the wall */
function downpipe(a,x,z,top,dx,dz){pipeRun(a,x,z,.25,top);ncyl(a,[x,.32,z],[x+dx*.25,.08,z+dz*.25],.055,.06,DK.pipe,8);ncyl(a,[x,top,z],[x-dx*.18,top+.12,z-dz*.18],.06,.07,DK.pipe,8)}
function pole(a,x,z,h,ry){ncyl(a,[x,0,z],[x,h,z],.13,.1,[.3,.24,.18],8);colBox(x,z,.13,.13,h);const co=Math.cos(ry),si=Math.sin(ry);
  rbox(a,x,h-.7,z,1.8,.1,.1,[.28,.22,.17],ry);for(const u of[-.75,0,.75])ncyl(a,[x+u*co,h-.6,z-u*si],[x+u*co,h-.48,z-u*si],.035,.03,DK.glass,6);
  if(drnd()<.5)ncyl(a,[x+.2*si,h-1.6,z+.2*co],[x+.2*si,h-1.05,z+.2*co],.17,.17,[.32,.33,.31],8)}
function wire(a,p,q,sag){const n=8;let prev=p;for(let k=1;k<=n;k++){const t=k/n,y=p[1]+(q[1]-p[1])*t-Math.sin(t*Math.PI)*sag,pt=[p[0]+(q[0]-p[0])*t,y,p[2]+(q[2]-p[2])*t];beam(a,prev,pt,.025,DK.wire);prev=pt}}
function streetLamp(a,x,z,ry,tilt){const co=Math.cos(ry),si=Math.sin(ry),top=[x+tilt*si,5.2,z+tilt*co];ncyl(a,[x,0,z],top,.08,.06,DK.pipe,8);colBox(x,z,.1,.1,4);
  const tip=[top[0]+1.3*si,top[1]+.25,top[2]+1.3*co];beam(a,top,tip,.07,DK.pipe);rbox(a,tip[0],tip[1]-.16,tip[2],.5,.14,.26,DK.pipe,ry+1.5708);rbox(a,tip[0],tip[1]-.19,tip[2],.4,.03,.18,DK.glass,ry+1.5708);
  rbox(a,x,0,z,.32,.5,.32,DK.pipe,ry)}
function acUnit(a,x,y,z,ry){rbox(a,x,y,z,.8,.55,.5,DK.ac,ry);const co=Math.cos(ry),si=Math.sin(ry);ncyl(a,[x+.24*si,y+.27,z+.24*co],[x+.29*si,y+.27,z+.29*co],.19,.19,DK.grate,10);for(const q of[-1,1])box(a,x+.29*si+q*.1*co,y+.25,z+.29*co-q*.1*si,.025,.04,.025,DK.pipe,null,ry);
  for(const u of[-.3,.3])beam(a,[x+u*co,y,z-u*si],[x+u*co-.25*si,y-.25,z-u*si-.25*co],.035,DK.pipe)}
function awning(a,x0,x1,z,y,depth,dir,c){/* sloped canvas over a door/window on a wall at z (dir = +1/-1 outward along z) */
  const B=[[x0,y-.55,z+dir*depth],[x1,y-.55,z+dir*depth],[x1,y,z+dir*.05],[x0,y,z+dir*.05]],T=B.map(p=>[p[0],p[1]+.06,p[2]]);prismFaces(a,B,T,[c,c,c,c],c);
  for(let u=x0+.15;u<x1;u+=.5)box(a,u,y-.72,z+dir*depth,.24,.18,.03,c);for(const xx of[x0+.1,x1-.1])beam(a,[xx,y-.5,z+dir*(depth-.05)],[xx,y-1.2,z+dir*.05],.03,DK.pipe)}
function debris(a,x,z,n,r){for(let k=0;k<n;k++){const px=x+DR(-r,r),pz=z+DR(-r,r),u=drnd(),ry=DR(0,3.14);
  if(u<.45){const s=DR(.07,.24);rbox(a,px,0,pz,s*DR(.8,1.6),s*DR(.4,.8),s,drnd()<.5?PAL.conc2:PAL.brick2,ry)}
  else if(u<.7){rbox(a,px,0,pz,DR(.15,.3),.005,DR(.2,.35),DK.paper,ry)}
  else if(u<.85){rbox(a,px,0,pz,DR(.6,1.4),.05,.12,PAL.wood,ry)}
  else{const s=DR(.04,.1);rbox(a,px,0,pz,s,.012,s*1.4,DK.glass,ry)}}}
function bandAround(a,x0,x1,z0,z1,y,h,c){for(const z of[z0,z1])box(a,(x0+x1)/2,y,z,x1-x0+.42,h,.42,c);for(const x of[x0,x1])box(a,x,y,(z0+z1)/2,.42,h,z1-z0-.42,c)}
/* round barrels with ribs (same collision as before) */
barrel=function(a,g,x,z,fire){ncyl(a,[x,0,z],[x,1,z],.33,.33,PAL.rust,12);ncyl(a,[x,.98,z],[x,1.0,z],.3,.3,PAL.rust2,12);for(const y of[.3,.68])ncyl(a,[x,y,z],[x,y+.04,z],.345,.345,PAL.rust2,12);
  COLL.push({x0:x-.35,x1:x+.35,y0:0,y1:1,z0:z-.35,z1:z+.35});if(fire){box(g,x,1,z,.5,.5,.5,[1.8,.9,.3]);box(g,x,1.3,z,.3,.5,.3,[1.9,1.4,.4]);FIRES.push([x,1.4,z])}};
/* ================= Ashfall dressing ================= */
function ashDress(a,g){DS=777;const m0=MAT;MAT=2;
  /* curbs and gutters along both roads, broken at the crossroads */
  for(const s of[-1,1]){for(const[p,q]of[[-55,-8.6],[8.6,55]]){curbRun(a,p,s*7,q,s*7);flat(a,p,s*6.75,q,s*6.98,.058,DK.stone2)}
    for(const[p,q]of[[-40,-8.6],[8.6,40]]){curbRun(a,s*7,p,s*7,q);flat(a,s*6.75,p,s*6.98,q,.058,DK.stone2)}}
  for(const[x,z,ry]of[[-30,-6.4,0],[-14,6.4,0],[22,-6.4,0],[38,6.4,0],[-6.4,-22,1.57],[6.4,20,1.57],[-6.4,30,1.57]])drain(a,x,z,ry);
  for(const[x,z]of[[-18,-2],[24,2.5],[2.5,-15],[-2,12]])manhole(a,x,z);
  for(const[x,z,r]of[[-12,-3.5,1.3],[14,4.2,1],[3,-9,1.1],[-3.5,22,1.4],[30,-4,.9],[-44,2,1.2],[-2,-33,1]])puddle(a,x,z,r);
  /* utility poles with sagging wires along the north side of the main road, lamps on the south side */
  const P=[];for(const x of[-50,-36,-22,20,34,48]){const z=-8.15;pole(a,x,z,7.4,1.5708);P.push([x,6.82,z])}
  for(let k=0;k<P.length-1;k++){const p=P[k],q=P[k+1];if(q[0]-p[0]>20)continue;for(const u of[-.75,0,.75])wire(a,[p[0],p[1],p[2]-u],[q[0],q[1],q[2]-u],.5+u*.15)}
  for(const[x,tilt]of[[-44,0],[-28,.25],[18,0],[44,-.3]])streetLamp(a,x,8.15,Math.PI,tilt);
  /* hotel: string course, drain pipes, wall AC units, entrance awning, roof clutter */
  {const x0=-39,x1=-21,z0=-27,z1=-13,F=3.4,TOP=6.8;bandAround(a,x0-.02,x1+.02,z0-.02,z1+.02,F-.12,.24,DK.stone);bandAround(a,x0-.12,x1+.12,z0-.12,z1+.12,TOP-.1,.22,DK.stone);
    downpipe(a,x1+.1,z1+.1,TOP+.1,1,1);downpipe(a,x0-.1,z1+.1,TOP+.1,-1,1);downpipe(a,x0-.1,z0-.1,TOP+.1,-1,-1);
    for(const x of[-36,-30.5,-27.5])acUnit(a,x,F+.2,z1+.28,0);for(const z of[-23.5,-17.5])acUnit(a,x1+.28,F+.2,z,1.5708);
    awning(a,-26.3,-22.7,z1+.15,2.95,1.2,1,DK.canvas1);
    solid(a,-37,TOP,-25,1.4,.9,1,DK.ac);for(let k=0;k<4;k++)ncyl(a,[-24+k*.5,TOP,-25.6],[-24+k*.5,TOP+.5,-25.6],.05,.05,DK.pipe,6)}
  /* church: buttresses, rose window over the door, cross on the belfry */
  {const x0=20,x1=32,z0=-31,z1=-13,H=7.2;MAT=2;
    for(const z of[-30.3,-21.6]){solid(a,x0-.4,0,z,.8,4.2,.7,PAL.conc2,PAL.conc);solid(a,x0-.28,4.2,z,.55,1.6,.6,PAL.conc2,PAL.conc)}
    const cx=28.6,cy=5.3,R=.95;for(let k=0;k<16;k++){const t=k/16*6.283,t2=(k+1)/16*6.283;beam(a,[cx+Math.cos(t)*R,cy+Math.sin(t)*R,z1+.17],[cx+Math.cos(t2)*R,cy+Math.sin(t2)*R,z1+.17],.12,DK.stone)}
    for(let k=0;k<6;k++){const t=k/6*3.1416;beam(a,[cx-Math.cos(t)*R,cy-Math.sin(t)*R,z1+.16],[cx+Math.cos(t)*R,cy+Math.sin(t)*R,z1+.16],.05,DK.stone2)}
    VM=0;for(let k=0;k<16;k++){const t=k/16*6.283,t2=(k+1)/16*6.283;tri(a,[cx,cy,z1+.155],[cx+Math.cos(t)*R,cy+Math.sin(t)*R,z1+.155],[cx+Math.cos(t2)*R,cy+Math.sin(t2)*R,z1+.155],[0,0,1],[.14,.11,.1])}
    bandAround(a,x0-.12,x1+.12,z0-.12,z1+.12,H-.1,.22,DK.stone);
    beam(a,[22.5,14.85,-13.5],[22.5,16.6,-13.5],.12,DK.pipe);beam(a,[21.9,16,-13.5],[23.1,16,-13.5],.12,DK.pipe);
    downpipe(a,x1+.1,z1+.1,H+.1,1,1);downpipe(a,x0-.1,z0-.1,H+.1,-1,-1)}
  /* apartments: floor band, balcony rails under the upper windows, laundry line, AC units, roof water tank */
  {const x0=19,x1=37,z0=16,z1=28,F=3.5,TOP=7;bandAround(a,x0-.02,x1+.02,z0-.02,z1+.02,F-.12,.24,PAL.conc);
    for(const[xa,xb]of[[21,24],[30,34]]){box(a,(xa+xb)/2,F+.72,z1+.42,xb-xa+.4,.12,.6,PAL.conc);for(let x=xa-.15;x<=xb+.16;x+=.3)box(a,x,F+.84,z1+.66,.04,.8,.04,DK.pipe);box(a,(xa+xb)/2,F+1.62,z1+.66,xb-xa+.4,.05,.06,DK.pipe)}
    for(const x of[31.5,35])acUnit(a,x,F+2.3,z1+.28,0);acUnit(a,x1+.28,F+2.3,21,1.5708);
    solid(a,21.5,TOP,26.5,1.6,.3,1.6,PAL.metal);for(const[dx,dz]of[[-.65,-.65],[.65,-.65],[-.65,.65],[.65,.65]])beam(a,[21.5+dx,TOP+.3,26.5+dz],[21.5+dx,TOP+1.3,26.5+dz],.08,DK.pipe);
    ncyl(a,[21.5,TOP+1.3,26.5],[21.5,TOP+2.9,26.5],.85,.85,DK.tank,14);ncyl(a,[21.5,TOP+2.9,26.5],[21.5,TOP+3.15,26.5],.85,.15,DK.tank,14);COLL.push({x0:20.65,x1:22.35,y0:TOP+.3,y1:TOP+3.1,z0:25.65,z1:27.35});
    downpipe(a,x0-.1,z1+.1,TOP+.1,-1,1);downpipe(a,x1+.1,z1+.1,TOP+.1,1,1)}
  /* market: second awning colour stripes are already there; add crates and sacks clutter (visual, low) */
  for(const[x,z]of[[-33,19],[-23,26],[-31,31.5],[-17.5,18]]){for(let k=0;k<3;k++)rbox(a,x+DR(-.6,.6),0,z+DR(-.6,.6),DR(.35,.5),DR(.25,.4),DR(.35,.5),drnd()<.5?PAL.wood:PAL.sand,DR(0,3))}
  /* debris at wall bases and along the streets */
  for(const[x,z,n,r]of[[-30,-12.2,14,3],[-40,-20,10,2],[-20,-20,10,2],[26,-12.2,10,3],[19,-22,10,2],[28,15.5,14,4],[18.5,22,8,2],[-46,24,10,3],[47,14,8,2],[-20,-35,8,3],
    [-46,-14,14,3],[46,-24,14,3],[0,-20,12,5],[0,20,12,5],[-28,0,12,6],[28,0,12,6],[-12,-30,10,4],[14,30,10,4]])debris(a,x,z,n,r);
  MAT=m0}
