/* ===== baked local light from glowing signs and strips (Neon Block) =====
   While a lit map is built, every box with an emissive colour (a channel above 1) becomes point lights
   (long strips split every ~3 m). Their light is then baked once into a top-down texture with two layers,
   ground floor (1 m up) and upper floor (4.6 m up), with a ray per light so walls block it.
   The world shader samples it just in front of each surface, so a wall only gets the light on its own side. */
let LIGHTS=[],LTEX=null,LAMP_BOOST=1;const LT_CELL=.5;
function lightsRecord(fn){return function(){LIGHTS=[];const rec=[],_b=box;
  box=function(a,x,y,z,sx,sy,sz,c,ct,ry){if(c&&Math.max(c[0],c[1],c[2])>1.05)rec.push([x,y,z,sx,sy,sz,c,LAMP_BOOST]);return _b.apply(this,arguments)};
  const _mk=mkVBO;let G=null;mkVBO=function(arr){G=arr;return _mk(arr)};
  try{fn.apply(this,arguments);if(G&&(ENVS[MAPID]||{}).spawnLamps){spawnLamps(G);gl.deleteBuffer(glowMesh.b);glowMesh=_mk(G)}}finally{box=_b;mkVBO=_mk}
  const E=ENVS[MAPID]||{},K=E.lightK||1;
  if(E.lightK!==0)for(const[x,y,z,sx,sy,sz,c,bo]of rec){const len=Math.max(sx,sz),along=sx>=sz?0:2,n=Math.max(1,Math.round(len/3)),seg=len/n,area=len*Math.max(sy,Math.min(sx,sz),.1);
    const k=K*(bo||1)*Math.min(.8,.18+area*.22)/n**.35,cy=y+sy/2,lu=(c[0]+c[1]+c[2])/3,cd=c.map(v=>v*.7+lu*.3);
    for(let i=0;i<n;i++){const o=-len/2+seg*(i+.5);LIGHTS.push({p:[along===0?x+o:x,cy,along===2?z+o:z],c:cd.map(v=>v*k),r:Math.min(7.5,4.5+Math.sqrt(area)*1.3)})}}
  lightBake()}}
/* a short glowing strip on the nearest tall wall to each spawn, so no spawn starts in the dark */
function spawnLamps(g){const done=[];let k=0;LAMP_BOOST=12;
  for(const sp of SPAWNS){if(done.some(d=>Math.hypot(d[0]-sp[0],d[1]-sp[1])<7))continue;done.push(sp);let best=null,bd=9;
    for(const b of COLL){if(b.y1-b.y0<2.8||b.y0>.6)continue;const cx=Math.max(b.x0,Math.min(sp[0],b.x1)),cz=Math.max(b.z0,Math.min(sp[1],b.z1)),d=Math.hypot(cx-sp[0],cz-sp[1]);if(d<bd&&d>.2){bd=d;best=[b,cx,cz]}}
    if(!best)continue;const[b,cx,cz]=best,c=k++%2?NEON.v:NEON.c;
    if(cx===b.x0||cx===b.x1){const x=cx+(cx===b.x0?-.06:.06),z=Math.max(b.z0+1.6,Math.min(cz,b.z1-1.6));if(b.z1-b.z0>=3.2)box(g,x,2.7,z,.08,.16,3,c)}
    else{const z=cz+(cz===b.z0?-.06:.06),x=Math.max(b.x0+1.6,Math.min(cx,b.x1-1.6));if(b.x1-b.x0>=3.2)box(g,x,2.7,z,3,.16,.08,c)}}LAMP_BOOST=1}
function lightBake(){const t0=performance.now();if(LTEX){gl.deleteTexture(LTEX.t);LTEX=null}const E=ENVS[MAPID]||{},bo=E.bounce||0;if(!LIGHTS.length&&!bo)return;
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
  if(bo)for(const b of COLL){if(b.x1-b.x0>60||b.z1-b.z0>60)continue;x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);z0=Math.min(z0,b.z0);z1=Math.max(z1,b.z1)}
  for(const l of LIGHTS){x0=Math.min(x0,l.p[0]-l.r);x1=Math.max(x1,l.p[0]+l.r);z0=Math.min(z0,l.p[2]-l.r);z1=Math.max(z1,l.p[2]+l.r)}
  const cell=bo?1:LT_CELL,w=Math.ceil((x1-x0)/cell)+1,h=Math.ceil((z1-z0)/cell)+1,W=w*2,px=new Uint8Array(W*h*4),acc=new Float32Array(W*h*3);
  for(const[layer,Y]of[[0,1],[1,4.6]]){
    for(const l of LIGHTS){if(Math.abs(l.p[1]-Y)>l.r)continue;
      const r2=l.r*l.r,i0=Math.max(0,Math.floor((l.p[0]-l.r-x0)/cell)),i1=Math.min(w-1,Math.ceil((l.p[0]+l.r-x0)/cell)),j0=Math.max(0,Math.floor((l.p[2]-l.r-z0)/cell)),j1=Math.min(h-1,Math.ceil((l.p[2]+l.r-z0)/cell));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const qx=x0+i*cell,qz=z0+j*cell,dx=l.p[0]-qx,dy=l.p[1]-Y,dz=l.p[2]-qz,L2=dx*dx+dy*dy+dz*dz;if(L2>=r2)continue;
        const L=Math.sqrt(L2);if(L>.35&&rayWorld([qx,Y,qz],[dx/L,dy/L,dz/L],L).t<L-.3)continue;
        const f=1-L2*L2/(r2*r2),a=f*f/(1+L2*.3),o=((j*W)+layer*w+i)*3;acc[o]+=l.c[0]*a;acc[o+1]+=l.c[1]*a;acc[o+2]+=l.c[2]*a}}
    /* daylight bounce: under a roof, light in proportion to how much open air the point can see sideways */
    if(bo){const sc=(E.sun||[1,1,1]).map(v=>v*bo),D=[];for(let k=0;k<12;k++){const a=k/12*Math.PI*2,y=.28,q=Math.hypot(1,y);D.push([Math.cos(a)/q,y/q,Math.sin(a)/q])}
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=[x0+i*cell,Y,z0+j*cell];if(rayWorld(p,[0,1,0],14).t>=14)continue;let op=0;for(const d of D)if(rayWorld(p,d,16).t>=16)op++;
        const k=.5+op/12*1.5,o=((j*W)+layer*w+i)*3;acc[o]+=sc[0]*k;acc[o+1]+=sc[1]*k;acc[o+2]+=sc[2]*k}}}
  /* soft ceiling so a texel next to a big sign can't wash out to white */
  for(let k=0;k<W*h;k++){for(let c=0;c<3;c++){const v=acc[k*3+c],q=v/(1+v/1.6);acc[k*3+c]=q;px[k*4+c]=Math.min(255,Math.round(q/4*255))}px[k*4+3]=255}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,h,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  LTEX={t,b:[x0-cell/2,z0-cell/2,1/(w*cell),1/(h*cell)],ms:performance.now()-t0,cpu:acc,w,h,x0,z0,cell}}
/* the baked light at a point, for things drawn outside the world pass (the gun) */
function lightAt(x,y,z){if(!LTEX)return[0,0,0];const{cpu,w,h,x0,z0,cell}=LTEX,W=w*2,fx=Math.max(0,Math.min(w-1.001,(x-x0)/cell)),fz=Math.max(0,Math.min(h-1.001,(z-z0)/cell)),i=fx|0,j=fz|0,u=fx-i,v=fz-j,t=Math.max(0,Math.min(1,(y-2.6)/1.3)),o=[0,0,0];
  for(const[L,lw]of[[0,1-t],[1,t]]){if(lw<=0)continue;for(const[di,dj,ww]of[[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){const k=((j+dj)*W+L*w+i+di)*3;for(let c=0;c<3;c++)o[c]+=cpu[k+c]*ww*lw}}return o}
/* called by setWorld for the main colour pass */
function lightTexBind(){if(!LTEX){gl.uniform1f(U.uLTOn,0);return}gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,LTEX.t);gl.activeTexture(gl.TEXTURE0);gl.uniform4fv(U.uLTB,LTEX.b);gl.uniform1f(U.uLTOn,1)}
genNeon=lightsRecord(genNeon);genAshfall2=lightsRecord(genAshfall2);
{const _g=genMap;genMap=function(){LIGHTS=[];if(LTEX){gl.deleteTexture(LTEX.t);LTEX=null}return _g.apply(this,arguments)}}
