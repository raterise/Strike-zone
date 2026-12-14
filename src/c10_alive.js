/* ===== c10: living maps, the parts baked at map build =====
   - Neon: apartment windows in the empty slots of the tall facades (night rooms drawn by the shader, material 13)
   - every map: a list of window glass (for bullet cracks)
   - cloth, foliage and weeds move into their own small mesh that the vertex shader sways in the wind
   Nothing here touches collision, spawns or the seeded map random streams. */
let SWAY_MESH=null,GLASS=[],ALIVE_BUILD=null,VIS=[],ALIVE_ARR=null;
const WIND={aegean:1,ashfall:.7,yard:.6,neon:.3,forest:.8,mall:.25};
function alFract(v){return((v%1)+1)%1}
/* record what the map builds: Aegean glass, Neon facades and their lit panels */
{const _gm=genMap;genMap=function(id){const rec={glass:[],fac:[],pan:[]},_b=box;ALIVE_BUILD=rec;GLASS=[];VIS=[];
  box=function(a,x,y,z,sx,sy,sz,c,ct,ry){if(sx<40&&sz<40&&sy<30){const co=Math.abs(Math.cos(ry||0)),si=Math.abs(Math.sin(ry||0)),hx=co*sx/2+si*sz/2,hz=si*sx/2+co*sz/2;VIS.push([x-hx,x+hx,y,y+sy,z-hz,z+hz])}
    if(typeof AEC!=='undefined'&&c===AEC.glass)rec.glass.push({x,y,z,sx,sy,sz,ry:ry||0});
    else if(typeof NPAL!=='undefined'&&c===NPAL.wall2&&sz===5&&y===0&&MAPID==='neon'&&rec.fac.length<NEON_OL.length)rec.fac.push({x,z,L:sx,H:sy,ry:ry||0});
    else if(sx===1.4&&sy===.9&&sz===.06)rec.pan.push([x,y,z]);
    return _b.apply(this,arguments)};
  try{return _gm.apply(this,arguments)}finally{box=_b}}}
/* Neon: fill the facade grid slots that have no lit panel with apartment windows */
function alNeonWindows(arr,R){if(!R||MAPID!=='neon'||!R.fac.length)return;let hs=9173;const rn=()=>(hs=(hs*16807)%2147483647)/2147483647;
  R.fac.forEach((f,i)=>{const[x1,z1]=NEON_OL[i],[x2,z2]=NEON_OL[(i+1)%NEON_OL.length],dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz),nx=dz/L,nz=-dx/L,mx=(x1+x2)/2,mz=(z1+z2)/2,ry=-Math.atan2(dz,dx);
    const st=inOL(mx-nx*2,mz-nz*2)?-1:1,wnx=st*nx,wnz=st*nz,tgx=wnz,tgz=-wnx;/* window normal faces the street; tangent matches the shader's */
    for(let k=1;k<Math.floor(L/3);k++){const u=-L/2+k*3,lx=mx+dx/L*u,lz=mz+dz/L*u;
      for(let y=3.4;y<f.H-1;y+=2.6){if(y-.32<9&&y+1.2>9)continue;/* on the 9 m wall below, on the tall facade above; never across the join */
        const off=y<9?0:.7,px=lx+nx*off+wnx*.03,pz=lz+nz*off+wnz*.03;if(R.pan.some(p=>Math.abs(p[0]-px)<.4&&Math.abs(p[2]-pz)<.4&&Math.abs(p[1]-y)<.3))continue;
        const cy=y+.5,uc=px*tgx+pz*tgz,enc=[alFract(uc/3),alFract(cy/2.6),rn()],n0=arr.length;
        boxFlat(arr,px,y-.2,pz,1.5,1.4,.06,enc,null,ry);for(let j=n0+9;j<arr.length;j+=10)arr[j]=13;
        boxFlat(arr,px+wnx*.04,y-.32,pz+wnz*.04,1.75,.1,.14,[.08,.08,.1],null,ry);
        GLASS.push({x:px,y:y-.2,z:pz,sx:1.5,sy:1.4,sz:.06,ry})}}})}
/* move cloth, foliage and weeds into the sway mesh; the weight (stored over the material id) says how far each vertex moves */
function alSway(arr){if(!WIND[MAPID])return null;const groups=[];
  const add=(cols,wf)=>{for(const c of cols)if(c)groups.push([c,wf])};
  if(typeof DS2!=='undefined')add(DS2.cloth,(x,y)=>y>2.4&&y<3.32?Math.round(Math.min(1,Math.max(0,(3.3-y)/.7))*10):-1);
  if(typeof AEC!=='undefined')add([AEC.leaf,AEC.olive,AEC.pink,AEC.pink2],()=>3),add([AEC.sail],()=>2);
  if(typeof DT!=='undefined')add([DT.weed,DT.weed2],(x,y)=>y<.35?Math.round(Math.min(1,y/.26)*5):-1);
  if(typeof HQC!=='undefined'&&(MAPID==='forest'||MAPID==='mall')){/* High dressing: grass and fern tips and the upper tiers of the pines (their colour is brighter than the root) */
    add([HQC.blade,HQC.blade2,HQC.blade3,HQC.weed,HQC.weed2],(x,y,k)=>k>.9?4:0);add([HQC.fern,HQC.fern2],(x,y,k)=>Math.max(0,Math.round((k-.72)*12)));add([FC.pine,FC.pine2,FC.pine3],(x,y,k)=>Math.max(0,Math.round((k-.6)*8)))}
  let MK=1;const match=(o)=>{const r=arr[o+6],g=arr[o+7],b=arr[o+8];for(const[c,wf]of groups){if(c[0]<=0)continue;const k=r/c[0];if(k<.55||k>1.0001)continue;
      if(Math.abs(g-k*c[1])<2e-3&&Math.abs(b-k*c[2])<2e-3){MK=k;return wf}}return null};
  const sw=[];let moved=0,wi=0;
  for(let t=0;t<arr.length;t+=30){const f0=match(t);let ok=false;
    if(f0&&match(t+10)===f0&&match(t+20)===f0){const w=[0,1,2].map(v=>{match(t+v*10);return f0(arr[t+v*10],arr[t+v*10+1],MK)});if(w.every(v=>v>=0)&&Math.max(...w)>0){ok=true;
      for(let v=0;v<3;v++){const o=t+v*10;for(let j=0;j<10;j++)sw.push(j===9?(arr[o+9]%100)+100*Math.max(1,w[v]):arr[o+j])}moved++}}
    if(!ok){if(wi!==t)for(let j=0;j<30;j++)arr[wi+j]=arr[t+j];wi+=30}}
  if(!moved)return null;arr.length=wi;return sw}
/* the sway mesh in a 3x3 grid of cells, one buffer: off-screen cells are skipped (drawCulled), at most 9 draws */
function alSwayGrid(sw){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<sw.length;i+=10){const x=sw[i],z=sw[i+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
  const G=3,cell=Array.from({length:G*G},()=>[]),cx=t=>Math.min(G-1,Math.floor((t-x0)/((x1-x0)/G||1))),cz=t=>Math.min(G-1,Math.floor((t-z0)/((z1-z0)/G||1)));
  for(let t=0;t<sw.length;t+=30){const mx=(sw[t]+sw[t+10]+sw[t+20])/3,mz=(sw[t+2]+sw[t+12]+sw[t+22])/3;const c=cell[cz(mz)*G+cx(mx)];for(let j=0;j<30;j++)c.push(sw[t+j])}
  const all=[],chunks=[];for(const c of cell){if(!c.length)continue;const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<c.length;i+=10)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],c[i+k]);mx[k]=Math.max(mx[k],c[i+k])}
    for(let k=0;k<3;k++){mn[k]-=.4;mx[k]+=.4}/* room for the sway */chunks.push({f:all.length/10,c:c.length/10,mn,mx});for(const v of c)all.push(v)}
  const m=mkVBO(all);m.chunks=chunks;return m}
{const _mc=mkChunked;mkChunked=function(arr){
  if(!arr||!arr.length||!ALIVE_BUILD||typeof DT_LITE!=='undefined'&&DT_LITE)return _mc(arr);
  const R=ALIVE_BUILD;ALIVE_BUILD=null;
  try{alNeonWindows(arr,R)}catch(e){console.warn('neon windows',e)}
  let m=_mc(arr);/* the detail pass and bevel flush happen in there */
  for(const g of R.glass)GLASS.push(g);
  if(SWAY_MESH&&SWAY_MESH.b)gl.deleteBuffer(SWAY_MESH.b);SWAY_MESH=null;
  try{const sw=alSway(arr);if(sw){gl.deleteBuffer(m.b);m=_mc(arr);SWAY_MESH=alSwayGrid(sw)}}catch(e){console.warn('sway',e)}
  ALIVE_ARR=arr;/* read once by the living-map set-up to keep cats and cans out of visible clutter, then dropped */
  return m}}
