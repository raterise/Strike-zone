/* ===== baked local light from glowing signs and strips (Neon Block) =====
   While a lit map is built, every box with an emissive colour (a channel above 1) becomes point lights
   (long strips split every ~3 m). Their light is then baked once into a top-down texture with two layers,
   ground floor (1 m up) and upper floor (4.6 m up), with a ray per light so walls block it.
   The world shader samples it just in front of each surface, so a wall only gets the light on its own side. */
/* ===== neon sign artwork: a lit panel becomes a dark backing with a neon border and a word or picture
   picked from its own seed, drawn in LED-style pixels on the side that faces open air. All original wording. ===== */
const SIGN_FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',
  I:'111010010010111',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',R:'110101110101101',
  S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',Y:'101101010010010',2:'110001010100111',4:'101101111001001',' ':'000000000000000','-':'000000111000000'};
const SIGN_ICON={heart:['01010','11111','11111','01110','00100'],bowl:['00100','01010','11111','11111','01110'],glass:['11111','01110','00100','00100','01110'],
  arrow:['00100','00110','11111','00110','00100'],bolt:['00110','01100','11110','00110','01100'],star:['00100','11111','01110','01010','10001'],ring:['01110','10001','10001','10001','01110']};
const SIGN_WORDS=['NOODLES','RAMEN','HOTEL','OPEN','BAR','24H','ARCADE','SUSHI','CLUB','LIVE','DINER','TATTOO','NEON','CAFE','KARAOKE','DUMPLING','MOTEL','VIDEO','REPAIR','PARKING','LOUNGE','NOVA','KIOSK','HEALTH'];
let SIGN_N=0,SIGN_FRONT=null;
function signArt(_b,arr,x,y,z,sx,sy,sz,c,ry){const thinX=sx<=sz,co=Math.cos(ry||0),si=Math.sin(ry||0);
  /* panel axes in world space: u along the face, w through it */
  const Lu=thinX?[ -si,0,-co ]:[co,0,-si],Lw=thinX?[co,0,-si]:[si,0,co],W=thinX?sz:sx,T=thinX?sx:sz,H=sy,cy=y+H/2,ry2=ry||0;
  const at=(u,v,w)=>[x+Lu[0]*u+Lw[0]*w,cy+v,z+Lu[2]*u+Lw[2]*w];
  /* which faces are open to the air (a sign flat on a wall only gets art on the front) */
  const faces=[];for(const s of[1,-1]){if(SIGN_FRONT){if(Lw[0]*s*SIGN_FRONT[0]+Lw[2]*s*SIGN_FRONT[1]>0)faces.push(s);continue}const p=at(0,0,s*(T/2+.05));if(rayWorld(p,[Lw[0]*s,0,Lw[2]*s],1.2).t>=1.2)faces.push(s)}if(!faces.length)faces.push(1);
  /* the lettering and border only ever show their front: one quad each instead of a six-sided box */
  const face=(s,u,v,du,dv,lift,col,tag)=>{const n=[Lw[0]*s,0,Lw[2]*s],R=[n[2],0,-n[0]],c0=at(u,v,s*(T/2+lift)),hu=du/2,hv=dv/2,n0=arr.length;
    const P=(i,j)=>[c0[0]+R[0]*hu*i,c0[1]+hv*j,c0[2]+R[2]*hu*i];VM=0;quad(arr,P(-1,-1),P(1,-1),P(1,1),P(-1,1),n,col);if(tag)for(let i=n0+9;i<arr.length;i+=10)arr[i]=tag};
  const seed=(Math.abs(Math.round(x*13+z*7+y*3))+SIGN_N++)*2654435761>>>0,rr=k=>((seed>>>(k*3))&1023)/1023;
  const pal=[NEON.p,NEON.c,NEON.y,NEON.v,NEON.r],ci=pal.indexOf(c),tc=pal[(ci<0?Math.floor(rr(1)*5):ci+1+Math.floor(rr(2)*3))%5];
  const piece=(u,v,w,du,dv,dw,col,tag)=>{const p=at(u,v-dv/2,w),bx=tag==null?_b:boxFlat,n0=arr.length;/* box(): sx along local x, sz along local z; our u axis is local x unless thinX */
    if(thinX)bx(arr,p[0],p[1],p[2],dw,dv,du,col,null,ry2);else bx(arr,p[0],p[1],p[2],du,dv,dw,col,null,ry2);
    if(tag)for(let i=n0+9;i<arr.length;i+=10)arr[i]=tag};
  /* some signs come alive: one letter buzzing, letters lighting in turn, or the whole sign blinking (animated in the vertex shader) */
  const sid=SIGN_N%100,am=rr(6),anim=am<.2?1:am<.36?2:am<.48?3:0;let buzzL=-1;
  const back=c.map(v=>Math.min(.12,v*.045)+.025);
  piece(0,0,0,W,H-(SIGN_N%4)*.006,T,back);/* boards that cross (the pillar signs) never share a top or bottom face *//* the dark sign board */
  for(const s of faces){const w=s*(T/2+.012),bt=Math.min(.07,H*.06),mir=(Lu[0]*(s*Lw[2])+Lu[2]*(-s*Lw[0]))<0?-1:1;/* text runs left to right for whoever faces this side */
    face(s,0,H/2-bt/2,W,bt,.022,c);face(s,0,-H/2+bt/2,W,bt,.022,c);face(s,-W/2+bt/2,0,bt,H-bt*2,.022,c);face(s,W/2-bt/2,0,bt,H-bt*2,.022,c);
    /* content */
    const iw=W-bt*4,ih=H-bt*4;let rows,cols,bits;
    const wide=W/H>2.2;
    let wordUsed=false;if(wide||rr(3)<.5){wordUsed=true;const fit=SIGN_WORDS.filter(t=>t.length*4-1<=Math.max(3,iw/ih*5*1.05));const word=fit.length?fit[Math.floor(rr(4)*fit.length)]:'BAR';
      rows=5;cols=word.length*4-1;bits=(r,k)=>{const ch=Math.floor(k/4),q=k%4;if(q===3)return 0;return +((SIGN_FONT[word[ch]]||SIGN_FONT[' '])[r*3+q])}}
    else{const keys=Object.keys(SIGN_ICON),ic=SIGN_ICON[keys[Math.floor(rr(5)*keys.length)]];rows=5;cols=5;bits=(r,k)=>+ic[r][k]}
    const px=Math.min(iw/cols,ih/rows),gap=px*.16,ox=-cols*px/2,oy=rows*px/2;
    const isWord=cols!==5||rows!==5||bits===undefined,nL=Math.max(1,Math.round((cols+1)/4));if(buzzL<0)buzzL=Math.floor(rr(7)*nL);
    const ctag=k=>{const li=cols===5&&!wordUsed?0:Math.floor(k/4);if(anim===1)return li===buzzL?100000+10000+sid*100:0;if(anim===2&&wordUsed)return 100000+20000+sid*100+Math.min(99,li);if(anim===3)return 100000+30000+sid*100;return 0};
    for(let r=0;r<rows;r++){let k=0;while(k<cols){if(!bits(r,k)){k++;continue}let e=k;while(e+1<cols&&bits(r,e+1))e++;
      const u0=ox+k*px+gap/2,u1=ox+(e+1)*px-gap/2;face(s,mir*(u0+u1)/2,oy-(r+.5)*px,u1-u0,px-gap,.028,tc,ctag(k));k=e+1}}}}

let LIGHTS=[],LTEX=null,LAMP_BOOST=1;const LT_CELL=.5;
function lightsRecord(fn){return function(){LIGHTS=[];const rec=[],_b=box;
  const signs=!!(typeof envOf==='function'?envOf(MAPID):(ENVS[MAPID]||{})).signs,panels=[];SIGN_N=0;
  let flatK=0;box=function(a,x,y,z,sx,sy,sz,c,ct,ry){
    /* thin flat light strips (floor lines, stair edges, ceiling lights) are often laid at the same height where they cross:
       step each one 1.5 mm so no two glowing faces share a plane (they'd flicker) */
    if(c&&Math.max(c[0],c[1],c[2])>1.05&&!(signs&&Math.min(sx,sz)<=.15&&sy>=.6&&Math.max(sx,sz)>=.8)){
      if(sy<=.05&&sx>.02&&sz>.02)y+=(flatK++%7)*.003;
      /* and every light sits 1.5 mm proud of whatever it is mounted on (bars on brackets, strips on stairs) */
      y-=.0015;sx+=.003;sy+=.003;sz+=.003;arguments[2]=y;arguments[4]=sx;arguments[5]=sy;arguments[6]=sz}
    /* Neon facade panels were placed 78 cm out from the street line, inside the 9 m wall (and behind the tall facade above it):
       bring them onto the surface you can actually see */
    SIGN_FRONT=null;if(signs&&MAPID==='neon'&&sx===1.4&&sy===.9&&sz===.06&&c&&Math.max(c[0],c[1],c[2])>1.05){const nx=-Math.sin(ry||0),nz=-Math.cos(ry||0),off=y<9?-.82:-.08;x+=nx*off;z+=nz*off;SIGN_FRONT=inOL(x-nx*2,z-nz*2)?[-nx,-nz]:[nx,nz]}
    /* LAMP_BOOST 0 (accent lines: Meridian's LED trims) glows but adds no baked light */
    if(c&&Math.max(c[0],c[1],c[2])>1.05){if(LAMP_BOOST)rec.push([x,y,z,sx,sy,sz,c,LAMP_BOOST*(signs&&Math.min(sx,sz)<=.15&&sy>=.6&&Math.max(sx,sz)>=.8?.6:1)]);
      /* a flat lit panel big enough to read: draw it as a sign; a second panel laid over the first is the same sign */
      if(signs&&LAMP_BOOST===1&&Math.min(sx,sz)<=.15&&sy>=.6&&Math.max(sx,sz)>=.8){if(panels.some(q=>Math.abs(q[0]-x)<.4&&Math.abs(q[2]-z)<.4&&Math.abs(q[1]-y)<.5&&q[3]>=Math.max(sx,sz)-.01&&Math.abs(q[4]-(sx<=sz))<.5))return;
        panels.push([x,y,z,Math.max(sx,sz),sx<=sz?1:0]);return signArt(_b,a,x,y,z,sx,sy,sz,c,ry)}}
    return _b.apply(this,arguments)};
  const _mk=mkVBO;let G=null;mkVBO=function(arr){G=arr;return _mk(arr)};
  try{fn.apply(this,arguments);if(G&&(typeof envOf==='function'?envOf(MAPID):(ENVS[MAPID]||{})).spawnLamps){spawnLamps(G);gl.deleteBuffer(glowMesh.b);glowMesh=_mk(G)}}finally{box=_b;mkVBO=_mk}
  const E=typeof envOf==='function'?envOf(MAPID):(ENVS[MAPID]||{}),K=E.lightK||1;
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
function lightBake(){const t0=performance.now();if(LTEX){gl.deleteTexture(LTEX.t);LTEX=null}const E=typeof envOf==='function'?envOf(MAPID):(ENVS[MAPID]||{}),bo=E.bounce||0;if(!LIGHTS.length&&!bo)return;
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
  if(bo)for(const b of COLL){if(b.x1-b.x0>60||b.z1-b.z0>60)continue;x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);z0=Math.min(z0,b.z0);z1=Math.max(z1,b.z1)}
  for(const l of LIGHTS){x0=Math.min(x0,l.p[0]-l.r);x1=Math.max(x1,l.p[0]+l.r);z0=Math.min(z0,l.p[2]-l.r);z1=Math.max(z1,l.p[2]+l.r)}
  /* a map with ground below street level gets a third layer, 1 m above the tunnel floor */
  /* Meridian (the yacht) has four decks: a layer 1 m above each */
  const LY=MAPID==='meridian'?[[0,1],[1,4.4],[2,7.8],[3,11.2]]:GROUNDF?[[0,1],[1,4.6],[2,-2.6]]:[[0,1],[1,4.6]],NLY=LY.length;
  const cell=bo?1:LT_CELL,w=Math.ceil((x1-x0)/cell)+1,h=Math.ceil((z1-z0)/cell)+1,W=w*NLY,px=new Uint8Array(W*h*4),acc=new Float32Array(W*h*3);
  for(const[layer,Y]of LY){
    for(const l of LIGHTS){if(Math.abs(l.p[1]-Y)>l.r)continue;
      const r2=l.r*l.r,i0=Math.max(0,Math.floor((l.p[0]-l.r-x0)/cell)),i1=Math.min(w-1,Math.ceil((l.p[0]+l.r-x0)/cell)),j0=Math.max(0,Math.floor((l.p[2]-l.r-z0)/cell)),j1=Math.min(h-1,Math.ceil((l.p[2]+l.r-z0)/cell));
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const qx=x0+i*cell,qz=z0+j*cell,dx=l.p[0]-qx,dy=l.p[1]-Y,dz=l.p[2]-qz,L2=dx*dx+dy*dy+dz*dz;if(L2>=r2)continue;
        const L=Math.sqrt(L2);if(L>.35&&rayWorld([qx,Y,qz],[dx/L,dy/L,dz/L],L).t<L-.3)continue;
        const f=1-L2*L2/(r2*r2),a=f*f/(1+L2*.3),o=((j*W)+layer*w+i)*3;acc[o]+=l.c[0]*a;acc[o+1]+=l.c[1]*a;acc[o+2]+=l.c[2]*a}}
    /* daylight bounce: under a roof, light in proportion to how much open air the point can see sideways */
    if(bo){const sc=(E.sun||[1,1,1]).map(v=>v*bo),D=[];for(let k=0;k<12;k++){const a=k/12*Math.PI*2,y=.28,q=Math.hypot(1,y);D.push([Math.cos(a)/q,y/q,Math.sin(a)/q])}
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){const p=[x0+i*cell,Y,z0+j*cell];if(rayWorld(p,[0,1,0],14).t>=14)continue;let op=0;for(const d of D)if(rayWorld(p,d,16).t>=16)op++;
        const k=(layer===2&&MAPID!=='meridian'?.85:E.bounceBase==null?.5:E.bounceBase)+op/12*1.5,o=((j*W)+layer*w+i)*3;/* the tunnels get a little more fill */acc[o]+=sc[0]*k;acc[o+1]+=sc[1]*k;acc[o+2]+=sc[2]*k}}}
  /* soft ceiling so a texel next to a big sign can't wash out to white */
  for(let k=0;k<W*h;k++){for(let c=0;c<3;c++){const v=acc[k*3+c],q=v/(1+v/1.6);acc[k*3+c]=q;px[k*4+c]=Math.min(255,Math.round(q/4*255))}px[k*4+3]=255}
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,h,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  LTEX={t,nl:NLY,b:[x0-cell/2,z0-cell/2,1/(w*cell),1/(h*cell)],ms:performance.now()-t0,cpu:acc,w,h,x0,z0,cell}}
/* the baked light at a point, for things drawn outside the world pass (the gun) */
function lightAt(x,y,z){if(!LTEX)return[0,0,0];const{cpu,w,h,x0,z0,cell}=LTEX,W=w*(LTEX.nl||2),fx=Math.max(0,Math.min(w-1.001,(x-x0)/cell)),fz=Math.max(0,Math.min(h-1.001,(z-z0)/cell)),i=fx|0,j=fz|0,u=fx-i,v=fz-j,t=Math.max(0,Math.min(1,(y-2.6)/1.3)),o=[0,0,0];
  /* Meridian: the deck you're on and the one above it */const dk=LTEX.nl===4?Math.max(0,Math.min(2,Math.floor((y+.4)/3.4))):0,tt=LTEX.nl===4?Math.max(0,Math.min(1,((y+.4)-dk*3.4)/3.4)):t;
  for(const[L,lw]of[[dk,1-tt],[dk+1,tt]]){if(lw<=0)continue;for(const[di,dj,ww]of[[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){const k=((j+dj)*W+L*w+i+di)*3;for(let c=0;c<3;c++)o[c]+=cpu[k+c]*ww*lw}}return o}
/* called by setWorld for the main colour pass */
function lightTexBind(){gl.uniform4fv(U.uDK,TRAIN&&TRAIN.dk||[0,0,0,0]);if(!LTEX){gl.uniform1f(U.uLTOn,0);return}gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,LTEX.t);gl.activeTexture(gl.TEXTURE0);gl.uniform4fv(U.uLTB,LTEX.b);gl.uniform1f(U.uLTN,LTEX.nl||2);gl.uniform1f(U.uLTOn,1)}
genNeon=lightsRecord(genNeon);genAshfall2=lightsRecord(genAshfall2);
{const _g=genMap;genMap=function(){LIGHTS=[];if(LTEX){gl.deleteTexture(LTEX.t);LTEX=null}return _g.apply(this,arguments)}}
