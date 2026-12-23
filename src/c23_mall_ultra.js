/* ================= Ultra: Mall (genMall3) =================
   Mood: an overcast grey day just after rain. No rain falls (no streaks, no ripples) but the floors are damp, water stands
   where the roof is open or broken, and it drips. The power is mostly dead: daylight through the atrium, the breaches and the
   entrances does most of the lighting (the bake's daylight bounce), with a few surviving fittings. Visual only: nothing in
   this file adds or moves a collider or a spawn. Random choices use uR (U_SEED), never prnd/PR, so the map's own random
   sequence (and everything placed with it) is unchanged. */

/* the lamps: genMall3 calls glow(x,y,z,s,c) in plan coordinates. On Ultra each kind gets a real fitting and only some work */
function mallUGlow(a,g,glow0,X,Z){const W=112,on=(x,z,k)=>{const q=Math.min(x,W-x);return((Math.round(q*7)+Math.round(z*3))%k+k)%k===0};
  return function(x,y,z,s,c){const wx=X(x),wz=Z(z);
    /* emergency bulkheads under the balconies (red): a yellowed polycarbonate box; about one pair in three still lit, on battery */
    if(c[0]>2.3&&c[1]<.6){const lit=on(x,z,3),hw=.2,hd=.09;uBox(a,wx-hw,y+.06,wz-hd,wx+hw,y+.19,wz+hd,[.6,.58,.52],33,'t');
      if(lit)box(g,wx,y+.035,wz,2*hw-.04,.05,2*hd-.03,[2.1,.32,.24]);else uBox(a,wx-hw+.02,y+.01,wz-hd+.015,wx+hw-.02,y+.06,wz+hd-.015,[.34,.1,.08],33,'t');return}
    /* the bus fire's embers: the rain has put them out */
    if(c[0]>2.1&&c[1]<1&&c[2]<.5)return;
    /* fluorescent fittings in the roof strip: the working ones are a single tired tube, a little green */
    if(c[2]>=c[0]&&y>8)return box(g,wx,y+.02,wz,2.1,.04,.07,[1.85,2.05,1.9]);
    /* wall lamps (spawn ends, the dock): a floodlight housing; on the dock every other one is dead */
    if(y>4.4&&y<5){const lit=c[2]>1.6||on(x,z,2);if(lit){uLamp(a,g,wx,y,wz);return}
      const K2=[.17,.17,.18],w=.26,d=.18;uBox(a,wx-w,y+.03,wz-d,wx+w,y+.15,wz+d,K2,33);uBox(a,wx-w+.03,y,wz-d+.03,wx+w-.03,y+.03,wz+d-.03,[.24,.24,.22],33,'t');return}
    return glow0(x,y,z,s,c)}}

/* the light bake: on Ultra Mall bakes its own lamps and daylight bounce (other presets keep what they had) */
{const base=PROTO_MAPS.mall,baked=lightsRecord(base);PROTO_MAPS.mall=function(){return gUltra()?baked.apply(this,arguments):base.apply(this,arguments)}}

/* time of day: overcast, the cloud low and even; the sun only a soft glow behind it (faint, soft-edged shadows); a cool damp
   haze; the daylight bounce carries the interior. wet: the ground is wet but it is not raining */
{const pe=protoEnvs;protoEnvs=function(){pe();
  if(!ENVS.mall_u)ENVS.mall_u={sky:[.56,.59,.62],zen:[.38,.42,.47],fog:[.5,.52,.54],sun:[.38,.37,.35],amb:[1.02,1.04,1.08],fd:.006,halo:[.66,.66,.64],
    cloud:2,bloom:.1,bounce:1.5,bounceBase:.45,lightK:.9,shaft:0,wet:.5,skym:1,aoK:.45}}}

/* Ultra palette: the same colours as MC / M2, with the surfaces that get their own Ultra material as separate arrays
   (materials go by array identity). Made once. 50 tiled floor, 38 asphalt, 45 glass, 53 balustrade, 54 far buildings */
let MALL_UP=null;UDEC.R.shop=i=>[(i%4)*512,1664+Math.floor(i/4)*128,512,128];
function mallUPal(){if(MALL_UP)return MALL_UP;const C=Object.assign({},MC),M=Object.assign({},M2),cp=(o,k,m)=>{o[k]=o[k].slice();MATMAP.set(o[k],m)};
  cp(C,'floor',50);cp(C,'tile',50);cp(C,'asph',38);cp(C,'glass',45);C.trim=[.5,.49,.47];C.rail=MC.trim.slice();MATMAP.set(C.rail,53);C.far=[.36,.36,.38];MATMAP.set(C.far,54);C.far2=[.4,.39,.38];MATMAP.set(C.far2,54);
  C.plant=[.2,.25,.13];MATMAP.set(C.plant,14);cp(C,'rack',55);C.wall2=[.6,.58,.55];MATMAP.set(C.wall2,10);C.ctr=[.3,.26,.22];MATMAP.set(C.ctr,56);C.ctrK=[.2,.3,.32];MATMAP.set(C.ctrK,56);C.ctrT=[.5,.47,.42];MATMAP.set(C.ctrT,56);M.fac=[[.61,.58,.54],[.58,.56,.52],[.56,.56,.54],[.6,.58,.55],[.61,.58,.53],[.57,.55,.52]];for(const c of M.fac)MATMAP.set(c,10);C.bus=[.4,.3,.22];MATMAP.set(C.bus,7);cp(M,'FL',50);cp(M,'out',38);cp(M,'dock',38);for(const c of[C.asph,M.out,M.dock])for(let i=0;i<3;i++)c[i]*=1.55;return MALL_UP={C,M,U:{}}}

/* a parked car inside the box collider the map already has (1.9 x 4.3 m, turned ry): lofted body, glass, wheels in dark
   arches, lamps, bumpers, door gaps. burnt: bare rusted shell, no glass, sitting on its rims */
function uCar(a,x,y,z,ry,col,burnt){const co=Math.cos(ry),si=Math.sin(ry),T=(u,v,w)=>[x+u*co+w*si,y+v,z-u*si+w*co],N=(u,v,w)=>[u*co+w*si,v,-u*si+w*co];
  const PT=burnt?[.4,.29,.2]:col,GL=burnt?[.035,.03,.03]:[.07,.08,.09],GM=burnt?7:45,K=[.06,.06,.065],dy=burnt?-.09:0;
  /* stations front to back: z, half width, sill, belt line, half width at the top, top */
  const S=[[-2.13,.78,.42,.72,.74,.74],[-1.95,.93,.3,.88,.86,.92],[-.85,.95,.28,1,.88,1.04],[-.15,.95,.28,1.02,.78,1.5],[1.25,.95,.28,1.02,.78,1.52],[1.95,.93,.3,1,.8,1.1],[2.13,.8,.42,.8,.76,.84]];
  const Q=(p,q,r,s,o,c,m)=>uFace(a,T(...p),T(...q),T(...r),T(...s),N(...o),c,m);
  for(let i=0;i<6;i++){const[z0,w0,b0,e0,r0,t0]=S[i],[z1,w1,b1,e1,r1,t1]=S[i+1],gl=i>=2&&i<=4,tg=i===2||i===4;
    for(const s of[-1,1]){Q([s*w0,b0+dy,z0],[s*w1,b1+dy,z1],[s*w1,e1+dy,z1],[s*w0,e0+dy,z0],[s,0,0],PT,7);
      Q([s*w0,e0+dy,z0],[s*w1,e1+dy,z1],[s*r1,t1+dy,z1],[s*r0,t0+dy,z0],[s,.4,0],gl?GL:PT,gl?GM:7)}
    Q([-r0,t0+dy,z0],[r0,t0+dy,z0],[r1,t1+dy,z1],[-r1,t1+dy,z1],[0,1,0],tg?GL:PT,tg?GM:7);
    Q([-w0,b0+dy,z0],[w0,b0+dy,z0],[w1,b1+dy,z1],[-w1,b1+dy,z1],[0,-1,0],K,7)}
  for(const[i,s]of[[0,-1],[6,1]]){const[z0,w0,b0,e0,r0,t0]=S[i];Q([-w0,b0+dy,z0],[w0,b0+dy,z0],[w0,e0+dy,z0],[-w0,e0+dy,z0],[0,0,s],PT,7);Q([-w0,e0+dy,z0],[w0,e0+dy,z0],[r0,t0+dy,z0],[-r0,t0+dy,z0],[0,.3,s],PT,7)}
  /* a box in the car's frame */
  const LB=(x0,y0,z0,x1,y1,z1,c,m)=>{Q([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0],c,m);Q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],c,m);Q([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1],c,m);
    Q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],c,m);Q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],c,m);Q([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0],c,m)};
  /* window pillars over the side glass, door gaps, mirrors */
  for(const s of[-1,1]){if(!burnt)for(const zz of[.5,1.22]){const t=(zz+.15)/1.4,e=1.02,tp=1.5+.02*t;Q([s*.964,e+dy+.006,zz-.05],[s*.964,e+dy+.006,zz+.05],[s*.794,tp+dy+.006,zz+.05],[s*.794,tp+dy+.006,zz-.05],[s,.4,0],PT,7)}
    for(const zz of[-.72,.5])LB(s*.94,.34+dy,zz-.006,s*.962,1+dy,zz+.006,K,7);if(!burnt)LB(s*.95,1+dy,-.62,s*1.07,1.1+dy,-.5,PT,7)}
  /* bumpers, lamps */
  LB(-.87,.31+dy,-2.17,.87,.5+dy,-2.06,K,7);LB(-.89,.31+dy,2.06,.89,.52+dy,2.17,K,7);
  for(const s of[-1,1]){LB(s*.5-.2,.56+dy,-2.145,s*.5+.2,.68+dy,-2.12,burnt?K:[.62,.64,.62],burnt?7:45);LB(s*.58-.16,.6+dy,2.12,s*.58+.16,.76+dy,2.145,burnt?K:[.34,.05,.04],7)}
  /* wheels: a dark arch on the body side and the wheel standing 3 cm proud of it (burnt: the bare rim) */
  for(const zz of[-1.34,1.3])for(const s of[-1,1]){const r=burnt?.23:.33,cy=r+(burnt?0:.005);uCyl(a,T(s*.93,.36+dy,zz),T(s*.962,.36+dy,zz),.43,K,7,14,true);
    uCyl(a,T(s*.72,cy,zz),T(s*.995,cy,zz),r,burnt?[.2,.15,.12]:[.05,.05,.055],burnt?7:0,14,true);if(!burnt)uCyl(a,T(s*.98,cy,zz),T(s*1.006,cy,zz),.2,[.42,.43,.44],33,12,true)}}

/* a sign board (w x h, standing on o, facing n) with name plate i from the atlas kept in proportion (the plates are 4:1) */
function mallSign(a,o,n,w,h,i,back,paint){const t=.03,r=[-n[2],0,n[0]],p0=[o[0]-r[0]*w/2,o[2]-r[2]*w/2],p1=[o[0]+r[0]*w/2+n[0]*t,o[2]+r[2]*w/2+n[2]*t];
  uBox(a,Math.min(p0[0],p1[0]),o[1],Math.min(p0[1],p1[1]),Math.max(p0[0],p1[0]),o[1]+h,Math.max(p0[1],p1[1]),back,30);
  const hd=Math.min(h*.72,w*.9/5.6),wd=hd*5.6;uDecal(a,[o[0]+n[0]*(t+.001),o[1]+h/2,o[2]+n[2]*(t+.001)],null,[0,1,0],n,wd,hd,UDEC.R.shop(i),paint)}
/* Ultra dressing for Mall (visual only; called at the end of genMall3): signage with invented names on the dead shopfronts */
function mallUDress(a,g,X,Z){mallUOutside(a,g,X,Z);mallUService(a,g,X,Z);mallULot(a,X,Z);mallUGraffiti(a,X,Z);for(const w of MALL_WRECKS)mallUScraps(a,w[0],w[2],w[3]);if(MALL_GC){mallUGround(a,X,Z,0,0,112,18,MALL_GC[0],9173,16);mallUGround(a,X,Z,0,62,112,80,MALL_GC[1],4421,12)}const W=112,FD=[[.36,.33,.3],[.42,.2,.18],[.2,.3,.36],[.5,.42,.2],[.24,.34,.26],[.34,.24,.36]];
  const both=f=>{f(x=>x);f(x=>W-x)};
  /* name bands over the open shops and the department store: [centre x, face z, normal z, base y, width, height, name, board, paint] */
  both(m=>{for(const[cx,fz,nz,y,w,h,i,bk,pt]of[[18,28.1,1,3.52,6.6,.6,1,[.42,.16,.15],0],[18,43.9,-1,3.52,5.8,.6,2,[.16,.3,.2],0],[33.5,49.9,-1,3.52,5.8,.6,3,[.15,.26,.36],0],[34.5,36.12,1,2.95,7.8,1,0,[.3,.12,.12],0]])
      mallSign(a,[X(m(cx)),y,Z(fz)+nz*.002],[0,0,nz],w,h,i,bk,pt);
    /* the pharmacy's cross beside its name: the west one still lit (and it lights the floor in front), the east one dead */
    {const cx=X(m(18)+(m(1)>50?-2.45:2.45)),cz=Z(43.9)-.048,lit=m(1)<50,c=lit?[.35,2.3,.95]:[.1,.22,.14];
      if(lit){box(g,cx,3.6,cz,.13,.44,.03,c);box(g,cx,3.755,cz,.44,.13,.031,c)}else{uBox(a,cx-.065,3.6,cz-.015,cx+.065,4.04,cz+.015,c,30);uBox(a,cx-.22,3.755,cz-.0155,cx+.22,3.885,cz+.0155,c,30)}}
    /* the closed units: a faded board over each shutter */
    let k=0;for(const[x0,x1,fz,nz]of[[10.3,14,28.1,1],[22,26,28.1,1],[10.3,14.5,43.9,-1],[21.5,26,43.9,-1],[26,30,49.9,-1],[37,43,49.9,-1]]){const cx=(x0+x1)/2,w=Math.min(x1-x0-.9,4.2);
      mallSign(a,[X(m(cx)),3.3,Z(fz)+nz*.072],[0,0,nz],w,.62,4+k,FD[k],k===3?1:0);k++}
    /* the mall's name over each entrance, inside and out; CLOSING DOWN across the department store's ground-floor front */
    const sx=m(1)>50?-1:1;mallSign(a,[X(m(10.3))+sx*.002,5.75,Z(37)],[sx,0,0],6,1.1,10,[.17,.18,.2],0);
    mallSign(a,[X(m(45.5)),2.1,Z(18)-.002],[0,0,-1],4.6,1,11,[.66,.54,.12],1);
    /* the fallen sign in the inner section: its name on both faces */
    {const ry=m(1)>50?-1.25:1.25,co=Math.cos(ry),si=Math.sin(ry),cx=X(m(34)),cz=Z(43.2);for(const sg of[-1,1])uDecal(a,[cx+sg*co*.2135-(sg>0?si*.26:0),.45,cz-sg*si*.2135-(sg>0?co*.26:0)],null,[0,1,0],[sg*co,0,-sg*si],3.3,.58,UDEC.R.shop(9),1)}});
}

/* Ultra's texture rules for Mall: as High, but painted plaster and render (10) keep their smooth procedural surface (the cement
   tile, magnified on big interior walls, read as blurred) */
TEXMAPS.mall_u={f:'urban',r:TEXMAPS.mall.r.filter(q=>q[0]!==10)};

/* a shop mannequin on its stand, inside the 44 cm box collider the map already has (1.75 m tall), turned ry */
function uMannequin(a,x,y,z,ry){const C=[.74,.71,.66],M=25,co=Math.cos(ry),si=Math.sin(ry),P=(u,v,w)=>[x+u*co+w*si,y+v,z-u*si+w*co];
  uCyl(a,P(0,0,0),P(0,.025,0),.2,[.3,.3,.31],33,14,true);
  for(const s of[-1,1]){uCyl(a,P(s*.075,.025,0),P(s*.085,.86,0),.045,C,M,8,false,.072);uCyl(a,P(s*.2,1.4,0),P(s*.215,.9,.03),.042,C,M,8,true,.034)}
  uCyl(a,P(0,.84,0),P(0,1.02,0),.15,C,M,12,true,.125);uCyl(a,P(0,1.02,0),P(0,1.38,0),.115,C,M,12,false,.17);uCyl(a,P(0,1.38,0),P(0,1.47,0),.17,C,M,12,true,.06);
  uCyl(a,P(0,1.47,0),P(0,1.55,0),.045,C,M,8);uCyl(a,P(0,1.54,0),P(0,1.65,.01),.065,C,M,10,true,.095);uCyl(a,P(0,1.65,.01),P(0,1.755,.01),.095,C,M,10,true,.06)}
/* ---------- drips (Ultra Mall): water still coming off the roof edges, the breaches and the ring after the rain. Each drop falls
   under gravity from its edge to the floor below, then waits for its next turn. Drawn after the world like the rain ---------- */
const MDRIP={p:null,b:null,n:0,for:null};
function mallDripBuild(){const d=[];let s=4421;const r=()=>(s=(s*16807)%2147483647)/2147483647,X=x=>x-56,Z=z=>z-40;
  const add=(x,y0,z,y1)=>{const ph=r(),per=1.6+r()*5;for(let e=0;e<2;e++)d.push(X(x),y0,Z(z),y1,ph,per,e)};
  for(let k=0;k<70;k++){const t=r()*6.2832;add(56+12.85*Math.cos(t),8.6,40+12.85*Math.sin(t),4.5)}/* the roof rim, onto the ring */
  for(let k=0;k<40;k++){const t=r()*6.2832;add(56+9.92*Math.cos(t),4.2,40+9.92*Math.sin(t),0)}/* the ring's inner edge, onto the floor */
  for(const[h0,h1]of[[12,23],[89,100]])for(let k=0;k<26;k++){const u=r(),sd=k%4;add(sd<2?h0+(h1-h0)*u:sd===2?h0+.12:h1-.12,8.95,sd===0?32.12:sd===1?42.88:32+11*u,sd===1?4.5:0)}/* the breaches */
  MDRIP.n=d.length/7;if(!MDRIP.b)MDRIP.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,MDRIP.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW)}
function mallDripPass(vp,eye){if(!gUltra()||window.__noFXH||MAPID!=='mall')return;
  try{if(!MDRIP.p){const vs=`attribute vec4 aD;attribute vec3 aQ;uniform mat4 uVP;uniform vec3 uEye;uniform float uT;varying float vA;
void main(){float tf=sqrt(2.*(aD.y-aD.w)/9.8),t=fract(uT/aQ.y+aQ.x)*aQ.y,v=9.8*t;vec3 p=vec3(aD.x,aD.y-.5*9.8*t*t+aQ.z*min(.05+v*.03,.3),aD.z);
 vA=step(t,tf)*(1.-smoothstep(25.,45.,distance(p,uEye)));if(p.y<aD.w)p.y=aD.w;gl_Position=uVP*vec4(p,1.);}`,fs=`precision mediump float;varying float vA;void main(){if(vA<.01)discard;gl_FragColor=vec4(.74,.78,.82,vA*.5);}`;
      const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
      const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
      MDRIP.p={p,aD:gl.getAttribLocation(p,'aD'),aQ:gl.getAttribLocation(p,'aQ'),vp:gl.getUniformLocation(p,'uVP'),eye:gl.getUniformLocation(p,'uEye'),t:gl.getUniformLocation(p,'uT')};mallDripBuild()}}
  catch(e){MDRIP.p={dead:1}}if(MDRIP.p.dead)return;const R=MDRIP.p;
  gl.useProgram(R.p);gl.uniformMatrix4fv(R.vp,false,vp);gl.uniform3fv(R.eye,eye);gl.uniform1f(R.t,performance.now()/1000%1000);
  gl.bindBuffer(gl.ARRAY_BUFFER,MDRIP.b);gl.vertexAttribPointer(R.aD,4,gl.FLOAT,false,28,0);gl.vertexAttribPointer(R.aQ,3,gl.FLOAT,false,28,16);gl.enableVertexAttribArray(R.aD);gl.enableVertexAttribArray(R.aQ);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.LINES,0,MDRIP.n);gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(prog)}
{const rp=rainPass;rainPass=function(vp,eye){rp.apply(this,arguments);mallDripPass(vp,eye)}}

/* ---------- sky map (Ultra maps with skym): per half-metre cell, R = top of the tallest collider / 24, G = how open the sky is over the
   ground floor (nothing overhead from 1.9 m up), B = over the upper level (nothing from 6.2 m up); G and B blurred about 1.5 m so wet
   ground, daylight and reflections change gradually under a roof edge ---------- */
const SKYM={t:null,b:null,map:null};
function skyMaskBuild(){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;const cs=COLL.filter(b=>!b.nd&&b.y1-b.y0>.02&&b.x1-b.x0<80&&b.z1-b.z0<80);for(const b of cs){x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);z0=Math.min(z0,b.z0);z1=Math.max(z1,b.z1)}
  const c=.5,w=Math.ceil((x1-x0)/c),h=Math.ceil((z1-z0)/c),H=new Uint8Array(w*h),G=new Float32Array(w*h).fill(1),B=new Float32Array(w*h).fill(1);
  for(const b of cs){const v=Math.min(255,Math.round(b.y1/24*255)),i0=Math.max(0,Math.floor((b.x0-x0)/c)),i1=Math.min(w,Math.ceil((b.x1-x0)/c)),j0=Math.max(0,Math.floor((b.z0-z0)/c)),j1=Math.min(h,Math.ceil((b.z1-z0)/c));
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){const o=j*w+i;if(H[o]<v)H[o]=v;if(b.y0>=1.9)G[o]=0;if(b.y0>=6.2)B[o]=0}}
  const blur=A=>{const T=new Float32Array(w*h),R=2;for(let pass=0;pass<2;pass++){for(let j=0;j<h;j++)for(let i=0;i<w;i++){let s=0,n=0;for(let k=-R;k<=R;k++){const ii=i+k;if(ii>=0&&ii<w){s+=A[j*w+ii];n++}}T[j*w+i]=s/n}
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){let s=0,n=0;for(let k=-R;k<=R;k++){const jj=j+k;if(jj>=0&&jj<h){s+=T[jj*w+i];n++}}A[j*w+i]=s/n}}};blur(G);blur(B);
  const px=new Uint8Array(w*h*4);for(let o=0;o<w*h;o++){px[o*4]=H[o];px[o*4+1]=Math.round(G[o]*255);px[o*4+2]=Math.round(B[o]*255);px[o*4+3]=255}
  if(SKYM.t)gl.deleteTexture(SKYM.t);const t=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,px);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);SKYM.t=t;SKYM.b=[x0,z0,1/(w*c),1/(h*c)];SKYM.map=COLL}

/* ================= Ultra Mall: built detail (visual only; nothing here adds a collider) ================= */
const MU={PIL:[.5,.49,.47],STL:[.4,.41,.42],DK:[.16,.16,.17],CON:[.5,.49,.47],SOIL:[.17,.14,.11],WD:[.43,.31,.21],FAC:[.63,.6,.54],COP:[.56,.55,.52]};
/* a box in a turned frame: centre (x,z), base y, turned ry (same convention as box/rotSolid); corners given in the local frame */
function uLBox(a,x,y,z,ry,x0,y0,z0,x1,y1,z1,c,m,skip){const co=Math.cos(ry),si=Math.sin(ry),T=(u,v,w)=>[x+u*co+w*si,y+v,z-u*si+w*co],N=(u,v,w)=>[u*co+w*si,v,-u*si+w*co];skip=skip||'';
  const Q=(p,q,r,t,o)=>uFace(a,T(...p),T(...q),T(...r),T(...t),N(...o),c,m);
  if(!skip.includes('t'))Q([x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1],[0,1,0]);if(!skip.includes('b'))Q([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);
  Q([x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[0,0,-1]);Q([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]);Q([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]);Q([x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0],[1,0,0])}
/* a column's plinth and capital (the column itself is the map's box) */
function mallUCol(a,x0,z0,x1,z1,y1){uBox(a,x0-.07,0,z0-.07,x1+.07,.24,z1+.07,[.3,.3,.31],20,'b');uBox(a,x0-.04,.24,z0-.04,x1+.04,.28,z1+.04,[.4,.4,.41],20,'b');
  uBox(a,x0-.05,y1-.3,z0-.05,x1+.05,y1-.22,z1+.05,MU.PIL,20);uBox(a,x0-.1,y1-.22,z0-.1,x1+.1,y1,z1+.1,MU.PIL,20,'t')}
/* stairs over stairRun's solid steps (the collider): a closed string each side hiding the stepped blocks, a metal nosing on every tread.
   esc: the dead escalator: steel side cladding, black ribbed treads with a yellow edge */
function mallUStair(a,x0,x1,z0,z1,y0,y1,dir,esc){const n=Math.max(1,Math.round((y1-y0)/.34)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,Wd=along?x1-x0:z1-z0,dd=L/n;
  const P=(s,y,t)=>dir==='e'?[x0+s,y,z0+t]:dir==='w'?[x1-s,y,z0+t]:dir==='s'?[x0+t,y,z0+s]:[x0+t,y,z1-s];
  const B=(s0,ya,t0,s1,yb,t1,c,m,skip)=>{const p=P(s0,ya,t0),q=P(s1,yb,t1);uBox(a,Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),Math.max(p[2],q[2]),c,m,skip)};
  const out=y1<=1.3,SC2=esc?[.5,.51,.52]:out?[.47,.47,.46]:mallUPal().C.wall2,SM=esc?33:out?2:10;
  for(let k=0;k<n;k++){const top=y0+rise*(k+1),s0=dd*k,s1=dd*(k+1);
    if(esc){B(s0+.05,top,.03,s1,top+.005,Wd-.03,[.07,.07,.075],42,'b');B(s0-.005,top-.05,.03,s0+.05,top+.007,Wd-.03,[.72,.58,.12],42,'b')}
    else B(s0-.006,top-.035,.0,s0+.055,top+.005,Wd,out?[.3,.3,.31]:[.36,.37,.38],33,'b')}
  const sw=.014,yA=y0+rise+.035,yB=y1+.035,s1=L-dd;
  for(const side of[0,1]){const tw=side?Wd+sw:-sw,ti=side?Wd:0,o0=P(0,0,0),o1=P(0,0,side?1:-1),o=[o1[0]-o0[0],0,o1[2]-o0[2]];
    if(s1>.01){uFace(a,P(0,y0,tw),P(s1,y0,tw),P(s1,yB,tw),P(0,yA,tw),o,SC2,SM);uFace(a,P(0,yA,tw),P(s1,yB,tw),P(s1,yB,ti),P(0,yA,ti),[0,1,0],SC2,SM)}
    uFace(a,P(s1,y0,tw),P(L,y0,tw),P(L,yB,tw),P(s1,yB,tw),o,SC2,SM);uFace(a,P(s1,yB,tw),P(L,yB,tw),P(L,yB,ti),P(s1,yB,ti),[0,1,0],SC2,SM);
    const f0=P(0,0,0),f1=P(-1,0,0);uFace(a,P(0,y0,tw),P(0,y0,ti),P(0,yA,ti),P(0,yA,tw),[f1[0]-f0[0],0,f1[2]-f0[2]],SC2,SM)}}
/* the atrium wall (centre 0,0; the map's facets stay as the collider): one smooth curved facade (material 57, mapped round the curve),
   a skirting at each floor, a cornice under the roof, and a pilaster over every ring column */
function mallUAtrium(a,arcs){const R0=12.985,R1=13.315,D=Math.PI/180,pt=(r,t,y)=>[r*Math.cos(t),y,r*Math.sin(t)];
  const band=(a0,a1,r,y0,y1,c,m)=>{const n=Math.ceil((a1-a0)/3);for(let k=0;k<n;k++){const t0=(a0+(a1-a0)*k/n)*D,t1=(a0+(a1-a0)*(k+1)/n)*D,tm=(t0+t1)/2,inw=[-Math.cos(tm),0,-Math.sin(tm)];
      uFace(a,pt(r,t0,y0),pt(r,t1,y0),pt(r,t1,y1),pt(r,t0,y1),inw,c,m);uFace(a,pt(r,t0,y1),pt(r,t1,y1),pt(R0,t1,y1),pt(R0,t0,y1),[0,1,0],c,m);uFace(a,pt(r,t0,y0),pt(r,t1,y0),pt(R0,t1,y0),pt(R0,t0,y0),[0,-1,0],c,m)}
    for(const t of[a0*D,a1*D])uFace(a,pt(r,t,y0),pt(R0,t,y0),pt(R0,t,y1),pt(r,t,y1),t===a0*D?[Math.sin(t),0,-Math.cos(t)]:[-Math.sin(t),0,Math.cos(t)],c,m)};
  for(const[a0,a1]of arcs){const n=Math.ceil((a1-a0)/2);
    for(let k=0;k<n;k++){const t0=(a0+(a1-a0)*k/n)*D,t1=(a0+(a1-a0)*(k+1)/n)*D,tm=(t0+t1)/2,inw=[-Math.cos(tm),0,-Math.sin(tm)],ow=[-inw[0],0,-inw[2]];
      uFace(a,pt(R0,t0,0),pt(R0,t1,0),pt(R0,t1,9),pt(R0,t0,9),inw,MU.FAC,57);uFace(a,pt(R1,t0,0),pt(R1,t1,0),pt(R1,t1,9),pt(R1,t0,9),ow,MU.FAC,57);uFace(a,pt(R0,t0,9),pt(R0,t1,9),pt(R1,t1,9),pt(R1,t0,9),[0,1,0],MU.FAC,57)}
    for(const[aa,s]of[[a0,-1],[a1,1]]){const t=aa*D;uFace(a,pt(R0,t,0),pt(R1,t,0),pt(R1,t,9),pt(R0,t,9),[-s*Math.sin(t),0,s*Math.cos(t)],MU.FAC,57)}
    band(a0,a1,12.94,0,.16,[.2,.2,.21],20);band(a0,a1,12.94,4.5,4.66,[.2,.2,.21],20);band(a0,a1,12.84,8.36,8.6,MU.PIL,20);band(a0,a1,12.9,8.26,8.36,MU.PIL,20);
    for(let k=0;k<16;k++){const dg=(k+.5)*22.5;if(dg<a0+3||dg>a1-3)continue;const t=dg*D,ry=Math.atan2(-Math.sin(t),Math.cos(t));uLBox(a,12.87*Math.cos(t),4.5,12.87*Math.sin(t),ry,-.13,0,-.27,.13,3.76,.27,MU.PIL,20,'b')}}}
/* the atrium planter (radius 3.2, 0.8 high): a coping round the rim and dark soil inside it */
function mallUPlanterTop(a){uCyl(a,[0,.7,0],[0,.86,0],3.3,MU.COP,20,32,true);uCyl(a,[0,.86,0],[0,.872,0],2.98,MU.SOIL,4,32,true);
}
/* a raised planter box inside a turned box collider: rendered sides with a plinth line, a stone coping, soil and dead stems */
function mallUPlanterBox(a,x,y,z,sx,sy,sz,ry){const hx=sx/2,hz=sz/2;uLBox(a,x,y,z,ry,-hx,0,-hz,hx,sy-.09,hz,MU.CON,20,'bt');uLBox(a,x,y,z,ry,-hx-.012,0,-hz-.012,hx+.012,.12,hz+.012,[.24,.24,.25],20,'b');
  uLBox(a,x,y,z,ry,-hx-.035,sy-.09,-hz-.035,hx+.035,sy,hz+.035,MU.COP,20);uLBox(a,x,y,z,ry,-hx+.14,sy,-hz+.14,hx-.14,sy+.012,hz-.14,MU.SOIL,4,'b');
  const co=Math.cos(ry),si=Math.sin(ry);for(let k=0;k<12;k++){const u=uR(-hx+.25,hx-.25),w=uR(-hz+.25,hz-.25),h=uR(.15,.5),t2=uR(0,6.28),px=x+u*co+w*si,pz=z-u*si+w*co;beam(a,[px,y+sy+.01,pz],[px+Math.cos(t2)*h*.4,y+sy+h,pz+Math.sin(t2)*h*.4],.012,[.3,.25,.14])}}
/* a bench inside its box collider (len along the local x): a rendered plinth, timber slats with gaps along the seat, steel end straps */
function mallUBench(a,x,y,z,len,h,dep,ry){const hx=len/2,hz=dep/2,n=5,g=.014,w=(dep-g*(n-1))/n;uLBox(a,x,y,z,ry,-hx+.05,0,-hz+.04,hx-.05,h-.055,hz-.04,[.44,.43,.42],20,'b');
  for(let k=0;k<n;k++){const z0=-hz+k*(w+g),t=uR(.82,1.12);uLBox(a,x,y,z,ry,-hx,h-.055,z0,hx,h,z0+w,MU.WD.map(v=>v*t),20)}
  for(const s of[-1,1])uLBox(a,x,y,z,ry,s*(hx-.16)-.02,h-.058,-hz-.004,s*(hx-.16)+.02,h+.004,hz+.004,MU.STL,33)}
/* the kiosk (a 1.2 m counter block collider): panelled counter with a kick plate and an overhanging top, four posts, a canopy with its name */
function mallUKiosk(a,x0,z0,x1,z1){const TL=mallUPal().C.ctrK;uBox(a,x0,0,z0,x1,1.14,z1,TL,56,'bt');uBox(a,x0-.04,1.14,z0-.04,x1+.04,1.2,z1+.04,mallUPal().C.ctrT,56);
  for(const px of[x0+.24,x1-.24])for(const pz of[z0+.24,z1-.24])uBox(a,px-.035,1.2,pz-.035,px+.035,2.3,pz+.035,MU.STL,33,'bt');
  uBox(a,x0+.18,2.3,z0+.18,x1-.18,2.54,z1-.18,[.2,.29,.31],20);const cx=(x0+x1)/2;
  for(const[zz,nz]of[[z0+.18,-1],[z1-.18,1]])uDecal(a,[cx,2.42,zz],null,[0,1,0],[0,0,nz],.95,.17,UDEC.R.shop(6),0)}
/* a closed shopfront: a pilaster each side from floor to bulkhead, steel guide channels, the shutter's bottom rail and two lock boxes */
function mallUFront(a,p,q,zw,fz,dz){const zA=Math.min(zw,fz+dz*.14),zB=Math.max(zw,fz+dz*.14);
  for(const[xa,xb]of[[p,p+.17],[q-.17,q]]){uBox(a,xa,0,zA,xb,4.2,zB,MU.PIL,20,'bt');uBox(a,xa-.012,0,zA-.012,xb+.012,.16,zB+.012,[.2,.2,.21],20,'b')}
  for(const xg of[p+.17,q-.23])uBox(a,xg,.0,fz-.085,xg+.06,4,fz+.085,MU.STL,33,'b');
  uBox(a,p+.23,0,fz-.09,q-.23,.1,fz+.09,MU.STL,33,'b');for(const xl of[p+.5,q-.62])uBox(a,xl,.1,fz+dz*.07-.02,xl+.12,.22,fz+dz*.07+.02,MU.DK,33)}

/* ================= Ultra Mall: car park, loading dock, the bus (visual only) ================= */
/* the burnt-out bus, drawn inside the map's box collider (x0..x1 long, z0..z1 wide, 2.9 high): chassis, rusted lower panels, a window band
   of posts over a dark gutted inside (nothing to see through), sooted upper band, a roof with canted edges, destination box, bumpers,
   grille, engine louvres, a doorway, wheel arches */
function mallUBus(a,x0,z0,x1,z1){const K=[.06,.06,.065],R=[.44,.31,.21],R2=[.3,.23,.18],ST=[.16,.14,.13],IN=[.03,.027,.027],M=7,zc=(z0+z1)/2;
  uBox(a,x0+.35,.1,z0+.22,x1-.35,.4,z1-.22,K,20);uBox(a,x0,.38,z0,x1,1.45,z1,R,M);uBox(a,x0+.08,1.45,z0+.08,x1-.08,2.35,z1-.08,IN,20,'bt');
  for(let x=x0+.72;x<x1-.4;x+=1.4)uBox(a,x-.07,1.45,z0,x+.07,2.35,z1,R2,M,'bt');
  for(const xx of[x0,x1-.14])for(const zz of[z0,z1-.14])uBox(a,xx,1.45,zz,xx+.14,2.35,zz+.14,R2,M,'bt');
  uBox(a,x0-.012,1.38,z0-.012,x1+.012,1.47,z1+.012,R2,M);uBox(a,x0,2.35,z0,x1,2.72,z1,ST,M,'t');
  {const c=.28,y0=2.72,y1=2.9;uFace(a,[x0,y0,z0],[x1,y0,z0],[x1,y1,z0+c],[x0,y1,z0+c],[0,.6,-1],ST,M);uFace(a,[x0,y0,z1],[x1,y0,z1],[x1,y1,z1-c],[x0,y1,z1-c],[0,.6,1],ST,M);
    uFace(a,[x0,y1,z0+c],[x1,y1,z0+c],[x1,y1,z1-c],[x0,y1,z1-c],[0,1,0],ST,M);for(const[x,s]of[[x0,-1],[x1,1]]){uFace(a,[x,y0,z0],[x,y0,z1],[x,y1,z1-c],[x,y1,z0+c],[s,0,0],ST,M)}
    for(const xx of[x0+3,x1-3])uBox(a,xx-.45,y1,zc-.4,xx+.45,y1+.05,zc+.4,R2,M,'b')}
  /* front (x0): destination box, bumper, grille, lamp sockets; back (x1): engine louvres, bumper, lamps */
  uBox(a,x0-.03,2.4,z0+.45,x0,2.68,z1-.45,K,20);uBox(a,x0-.09,.36,z0+.03,x0,.6,z1-.03,K,20);uBox(a,x0-.012,.92,zc-.7,x0,1.3,zc+.7,K,20);
  for(const zz of[z0+.38,z1-.38])uBox(a,x0-.02,.68,zz-.16,x0,.86,zz+.16,[.2,.19,.18],20);
  uBox(a,x1,.36,z0+.03,x1+.09,.6,z1-.03,K,20);for(let k=0;k<6;k++)uBox(a,x1,.72+k*.1,zc-.85,x1+.02,.78+k*.1,zc+.85,K,20);for(const zz of[z0+.3,z1-.3])uBox(a,x1,.95,zz-.1,x1+.02,1.3,zz+.1,[.22,.07,.06],20);
  /* the doorway (on the mall side, near the front): open and black, the folded leaves either side, a step */
  uBox(a,x0+2.25,.42,z1,x0+3.42,2.3,z1+.022,IN,20);for(const xx of[x0+2.25,x0+3.34])uBox(a,xx,.42,z1+.022,xx+.08,2.3,z1+.06,R2,M);uBox(a,x0+2.25,.3,z1,x0+3.42,.42,z1+.12,K,20);
  for(const xx of[x0+1.5,x1-1.5])for(const[zz,s]of[[z0,-1],[z1,1]])uCyl(a,[xx,.5,zz+s*.002],[xx,.5,zz+s*.014],.64,K,20,18,true)}
/* a semi-trailer box (the map's collider, 1 m off the ground): chassis rails, rear doors with lock rods and hinges, a hazard board, an
   under-run bar and mudflaps at the wheel end (zb) */
function mallUTrailer(a,x0,x1,za,zb){const K=[.07,.07,.075],S=[.42,.43,.44],xc=(x0+x1)/2;
  for(const xx of[xc-.55,xc+.45])uBox(a,xx,.72,za+.3,xx+.1,1,zb-.05,K,20);
  uBox(a,x0+.03,1.02,zb,x1-.03,3.78,zb+.012,[.52,.52,.5],20);uBox(a,xc-.012,1.02,zb+.012,xc+.012,3.78,zb+.02,K,20);
  for(const xx of[x0+.35,xc-.35,xc+.35,x1-.35]){uCyl(a,[xx,1.05,zb+.035],[xx,3.75,zb+.035],.017,S,33,8);for(const yy of[1.5,2.4,3.3])uBox(a,xx-.05,yy,zb+.012,xx+.05,yy+.06,zb+.05,S,33)}
  for(const xx of[x0+.04,x1-.1])for(const yy of[1.3,2.1,2.9,3.6])uBox(a,xx,yy,zb+.012,xx+.06,yy+.12,zb+.03,S,33);
  uBox(a,x0+.1,.52,zb-.06,x1-.1,.64,zb,S,33);for(const xx of[x0+.25,x1-.33])uBox(a,xx,.64,zb-.05,xx+.08,1,zb-.01,S,33);
  uBox(a,x0+.1,.66,zb+.001,x1-.1,.9,zb+.008,[.07,.07,.07],20);uDecal(a,[xc,.78,zb+.008],null,[0,1,0],[0,0,1],x1-x0-.3,.2,UDEC.R.stripes(),3);
  for(const xx of[x0+.08,x1-.52])uBox(a,xx,.12,zb-3.25,xx+.44,.75,zb-3.23,K,20)}
/* a steel skip bin (the map's box): a dark lid lapping the top, a pressed rib round the body, fork pockets, a shadow gap at the ground */
function mallUSkip(a,x0,z0,x1,z1,h){const G=[.2,.3,.22],GI=[.1,.13,.1],K=[.05,.05,.055],M=39,e=.45,si=.1,t=.035,F=(p,q,r,s_,o,c,m)=>uFace(a,p,q,r,s_,o,c||G,m||M);
  /* outer shell: base smaller than the rim, the two ends raked */
  const B=[[x0+e,.07,z0+si],[x1-e,.07,z0+si],[x1-e,.07,z1-si],[x0+e,.07,z1-si]],T=[[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]],O=[[0,0,-1],[1,.4,0],[0,0,1],[-1,.4,0]];
  for(let k=0;k<4;k++){const k2=(k+1)%4;F(B[k],B[k2],T[k2],T[k],O[k])}
  const Bi=[[x0+e+t,.11,z0+si+t],[x1-e-t,.11,z0+si+t],[x1-e-t,.11,z1-si-t],[x0+e+t,.11,z1-si-t]],Ti=[[x0+t,h,z0+t],[x1-t,h,z0+t],[x1-t,h,z1-t],[x0+t,h,z1-t]];
  for(let k=0;k<4;k++){const k2=(k+1)%4;F(Bi[k],Bi[k2],Ti[k2],Ti[k],O[k].map(v=>-v),GI)}
  /* rolled rim, pressed ribs down the long sides, lifting lugs at the ends, skids underneath */
  uBox(a,x0-.03,h-.05,z0-.03,x1+.03,h+.02,z0+t,G,M);uBox(a,x0-.03,h-.05,z1-t,x1+.03,h+.02,z1+.03,G,M);uBox(a,x0-.03,h-.05,z0+t,x0+t,h+.02,z1-t,G,M);uBox(a,x1-t,h-.05,z0+t,x1+.03,h+.02,z1-t,G,M);
  for(const[zb,zt,sg]of[[z0+si,z0,-1],[z1-si,z1,1]])for(const u of[.3,.5,.7]){const xc=x0+(x1-x0)*u,d=.03;F([xc-.07,.2,zb+sg*(d-si*.13/h*0)],[xc+.07,.2,zb+sg*d],[xc+.07,h-.1,zt+sg*d],[xc-.07,h-.1,zt+sg*d],[0,0,sg]);
    for(const dx of[-.07,.07])F([xc+dx,.2,zb],[xc+dx,.2,zb+sg*d],[xc+dx,h-.1,zt+sg*d],[xc+dx,h-.1,zt],[Math.sign(dx),0,0])}
  for(const[xx,sg]of[[x0,-1],[x1,1]])for(const zz of[z0+.3,z1-.3]){uBox(a,Math.min(xx-sg*.02,xx+sg*.07),h-.42,zz-.05,Math.max(xx-sg*.02,xx+sg*.07),h-.3,zz+.05,K,33)}
  for(const zz of[z0+si+.1,z1-si-.22])uBox(a,x0+e,0,zz,x1-e,.07,zz+.12,K,33,'b');
  /* what is in it: black bags, broken board, rubble, to about two thirds full */
  const fy=h*.62;F([x0+.2,fy,z0+.08],[x1-.2,fy,z0+.08],[x1-.2,fy,z1-.08],[x0+.2,fy,z1-.08],[0,1,0],[.035,.035,.04],20);
  let sd=Math.round(Math.abs(x0*31+z0*17)*100)%2147483646+1;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let k=0;k<7;k++){const bx=x0+.35+r()*(x1-x0-.7),bz=z0+.3+r()*(z1-z0-.6),q=.16+r()*.14;if(r()<.6)uCyl(a,[bx,fy-.05,bz],[bx+(r()-.5)*.1,fy+q*1.2,bz+(r()-.5)*.1],q,[.03,.03,.035],20,8,true,q*.5);else mallUChunk(a,bx,fy,bz,.3+r()*.3,.1+r()*.15,.25+r()*.2,r()*3)}
  uLBox(a,(x0+x1)/2,fy,(z0+z1)/2,.4,-.5,0,-.05,.6,.03,.25,MU.WD.map(v=>v*.5),20,'b')}
function mallUOutside(a,g,X,Z){const W=112,both=f=>{f(x=>x,1);f(x=>W-x,-1)},K=[.06,.06,.06],S=[.4,.41,.42];
  both((m,sg)=>{
    /* car park deck pillars: black and yellow chevrons at bumper height, a bay plate above */
    let bi=0;for(const px of[28.3,36,43.7])for(const pz of[2.3,8.5,14.7]){const x=X(m(px)),z=Z(pz),r=.302;uBox(a,x-r,.3,z-r,x+r,.78,z+r,K,20,'bt');
      for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]])for(let j=0;j<3;j++)uDecal(a,[x+nx*r,.38+j*.16,z+nz*r],null,[0,1,0],[nx,0,nz],.6,.16,UDEC.R.stripes(),2);
      if(pz===8.5)for(const nz of[1,-1])uSign(a,[x,1.75,z+nz*.302],[0,0,nz],.46,.46,UDEC.R.bay(bi%6),[.1,.2,.4],0);bi++}
    /* dead strip lights and their conduit under each deck */
    for(const lx of[32.2,39.8]){for(const lz of[5.4,11.6])uBox(a,X(m(lx))-.62,2.82,Z(lz)-.07,X(m(lx))+.62,2.9,Z(lz)+.07,[.62,.62,.6],20,'t');uCyl(a,[X(m(lx)),2.88,Z(2.6)],[X(m(lx)),2.88,Z(14.4)],.014,S,33,6)}
    /* lamp standards: a base, an outreach each way, dead lantern heads */
    for(const[px,pz]of[[12,9],[48.5,16]]){const x=X(m(px)),z=Z(pz);uCyl(a,[x,0,z],[x,.3,z],.2,[.3,.3,.31],33,12,true);uBox(a,x-1,6.93,z-.035,x+1,7,z+.035,[.4,.4,.42],33);
      for(const s of[-1,1]){uBox(a,x+s*1.0-.3,6.9,z-.14,x+s*1.0+.3,7.02,z+.14,[.3,.3,.32],33);uBox(a,x+s*1.0-.24,6.885,z-.1,x+s*1.0+.24,6.9,z+.1,[.5,.5,.47],45,'t')}}
    /* wheel stops at the head of each angled bay, painted arrows in the lane */
    for(let k=0;k<3;k++){const bx=3+k*4.2;uLBox(a,X(m(bx+2.26)),0,Z(2.75),sg*.482,-.85,0,-.08,.85,.11,.08,[.58,.5,.2],20,'b');uLBox(a,X(m(bx+2.26)),0,Z(15.25),-sg*.482,-.85,0,-.08,.85,.11,.08,[.58,.5,.2],20,'b')}
    for(const ax of[20,44])uDecal(a,[X(m(ax)),.007,Z(9.2)],null,[0,0,-1],[0,1,0],3,.75,UDEC.R.arrow(),0);
    /* loading dock: roller doors on the platform with rubber shelters, a number over each, steel leveller plates; LOADING BAY and KEEP CLEAR */
    let dn=1;for(const dx of[22,28,34,40,46]){const x0=X(Math.min(m(dx),m(dx+4))),x1=x0+4,z=Z(62);
      mallUShutter(a,x0,x1,1.2,4.3,z,1,dn===2?.9:dn===5?1.7:0);
      for(const[xa,xb]of[[x0-.32,x0],[x1,x1+.32]])uBox(a,xa,1.2,z,xb,4.62,z+.14,[.05,.05,.055],20,'b');uBox(a,x0-.32,4.3,z,x1+.32,4.62,z+.14,[.05,.05,.055],20);
      uSign(a,[(x0+x1)/2,4.72,z+.002],[0,0,1],.5,.5,UDEC.R.digit(sg>0?dn:10-dn>8?8:10-dn),[.1,.2,.4],0);dn++;
      uBox(a,x0+.9,1.2,z+.6,x1-.9,1.207,z+2.9,[.3,.31,.32],36,'b')}
    uSign(a,[X(m(13.5)),5.3,Z(62)+.002],[0,0,1],5,.85,UDEC.R.sign(3),[.12,.14,.16],0);
    uDecal(a,[X(m(34)),.008,Z(70)],null,[0,0,-1],[0,1,0],5,1.25,UDEC.R.clear(),2)})}

/* shop shelving inside a rack's box collider: a plinth, a solid spine down the middle (nothing to see through), end panels, dividers,
   shelves both sides and what stock is left on them */
function mallUShelf(a,x0,z0,x1,z1,y0,y1){const ax=x1-x0>=z1-z0,L=ax?x1-x0:z1-z0,D=ax?z1-z0:x1-x0,H=y1-y0,ST=[.5,.51,.52],SH=[.56,.57,.57];
  const B=(l0,d0,l1,d1,ya,yb,c,m,sk)=>ax?uBox(a,x0+l0,ya,z0+d0,x0+l1,yb,z0+d1,c,m,sk):uBox(a,x0+d0,ya,z0+l0,x0+d1,yb,z0+l1,c,m,sk);
  B(.03,.02,L-.03,D-.02,y0,y0+.1,[.1,.1,.11],20,'b');B(.02,D/2-.02,L-.02,D/2+.02,y0+.1,y1-.02,[.4,.41,.42],20,'bt');B(0,0,.03,D,y0,y1,ST,20,'b');B(L-.03,0,L,D,y0,y1,ST,20,'b');B(.03,0,L-.03,D,y1-.03,y1,ST,20);
  const nd=Math.max(1,Math.round(L/1.25));for(let k=1;k<nd;k++){const l=L*k/nd;B(l-.012,.005,l+.012,D-.005,y0+.1,y1-.03,[.38,.39,.4],20,'bt')}
  const n=Math.max(2,Math.round((H-.13)/.4)),gp=(H-.13)/n,PC=[[.5,.2,.18],[.2,.34,.45],[.6,.55,.3],[.72,.7,.65],[.25,.4,.28],[.5,.4,.3],[.3,.3,.33]];
  for(let k=0;k<n;k++){const ys=y0+.1+k*gp;B(.03,.008,L-.03,D-.008,ys,ys+.028,SH,20);
    for(const sd of[0,1]){let l=.06+uR(0,.3);while(l<L-.36){const w=uR(.1,.3);if(uR(0,1)<.4){const h=uR(.07,gp-.07),d=uR(.45,.9)*(D/2-.05),bk=uR(0,1)<.5,t=uR(.65,1),c=PC[Math.floor(uR(0,6.99))].map(v=>v*t);
          const da=sd?(bk?D/2+.022:D-.02-d):(bk?D/2-.022-d:.02);B(l,da,l+w,da+d,ys+.028,ys+.028+h,c,20,'b')}l+=w+uR(.015,.35)}}}}
/* the service corridor and the centre halls: closed steel doors into the stores behind, a switchboard and its conduit, a hose cabinet,
   exit and staff signs, a directory board in each hall, flattened cartons on the floor (nothing here is deep enough to stand behind) */
function mallUService(a,g,X,Z){const W=112,both=f=>{f(x=>x,1);f(x=>W-x,-1)},FR=[.17,.18,.19],DR=[.27,.31,.3],S=[.42,.43,.44];
  both((m,sg)=>{const zw=Z(59.5);
    for(const dx of[13,25.5,46.5]){const x=X(m(dx));uBox(a,x-.56,0,zw-.03,x+.56,2.18,zw,FR,20,'b');uBox(a,x-.48,.01,zw-.05,x+.48,2.1,zw-.03,DR,20,'b');uBox(a,x-.48,.01,zw-.056,x+.48,.28,zw-.05,S,33,'b');
      uBox(a,x+sg*.36-.03,.98,zw-.1,x+sg*.36+.03,1.04,zw-.05,S,33);uBox(a,x+sg*.36-.03,.98,zw-.1,x+sg*.36+.09*sg+(sg>0?0:.0)+.03,1.0,zw-.085,S,33);
      uSign(a,[x,2.26,zw-.002],[0,0,-1],1.05,.17,UDEC.R.sign(4),[.75,.74,.7],1)}
    {const x=X(m(28));uBox(a,x-.42,.75,zw-.17,x+.42,1.95,zw,[.48,.5,.49],20);uBox(a,x-.005,.78,zw-.176,x+.005,1.92,zw-.17,FR,20);uCyl(a,[x-.2,1.95,zw-.06],[x-.2,4.19,zw-.06],.02,S,33,8);uCyl(a,[x+.1,1.95,zw-.06],[x+.1,4.19,zw-.06],.02,S,33,8);
      uDecal(a,[x,1.72,zw-.17],null,[0,1,0],[0,0,-1],.5,.125,UDEC.R.stripes(),2)}
    {const x=X(m(41.5));uBox(a,x-.32,.85,zw-.16,x+.32,1.6,zw,[.46,.1,.08],20);uBox(a,x-.24,.95,zw-.166,x+.24,1.5,zw-.16,[.1,.12,.13],45)}
    uSign(a,[X(m(22.4)),2.5,zw-.002],[0,0,-1],1.3,.22,UDEC.R.sign(7),[.07,.3,.16],0);
    for(let k=0;k<7;k++){const x=uR(11.5,28.5),z=uR(57,59),w=uR(.5,.9),d=uR(.35,.6);uLBox(a,X(m(x)),.006,Z(z),uR(0,3),-w/2,0,-d/2,w/2,.018+k*.004,d/2,[.42,.34,.23].map(v=>v*uR(.8,1.1)),20,'b')}
    /* a directory board on the side wall of each centre hall */
    for(const[zz]of[[23],[54.4]]){const xw=X(m(52.3)),n=[sg,0,0];mallSign(a,[xw+sg*.002,2.05,Z(zz)],n,1.8,.42,10,[.12,.14,.16],0);const cz=Z(zz);
      uBox(a,Math.min(xw,xw+sg*.035),.95,cz-.9,Math.max(xw,xw+sg*.035),2.03,cz+.9,[.6,.6,.57],20);for(let j=0;j<7;j++)uDecal(a,[xw+sg*.036,1.85-j*.12,cz+(j%2?.2:-.25)*1],null,[0,1,0],n,1.0+((j*37)%5)*.1,.04,UDEC.R.line(),1)}})}
/* Ultra's weeds on Mall: clumps of many narrow, bent blades (the shared tuft is a few broad spikes); same colours, so the wind still finds the tips */
const MALL_SOIL=[.7,.67,.62];MATMAP.set(MALL_SOIL,58);
{const t0=hqTuft;hqTuft=function(a,x,y,z,s,cols){if(!(gUltra()&&MAPID==='mall'))return t0.apply(this,arguments);
  {const q=mallSoilCell(a,x,y,z);if(!q)return;x=q[0];y=q[1];z=q[2]}
  const n=15+Math.floor(hr()*10);
  for(let i=0;i<n;i++){const an=hr()*6.28,r0=hR(0,.08),lean=hR(.03,.2)*s,h=hR(.09,.3)*s,w=hR(.005,.011),c=hPick(cols),cm=hsh(c,.8),cb=hsh(c,.5),dr=hR(.75,1);
    const ox=x+Math.cos(an)*r0,oz=z+Math.sin(an)*r0,px=Math.cos(an+1.57),pz=Math.sin(an+1.57),mx2=ox+Math.cos(an)*lean*.35,mz=oz+Math.sin(an)*lean*.35,tx=ox+Math.cos(an)*lean,tz=oz+Math.sin(an)*lean,nx=Math.cos(an)*.35,nz=Math.sin(an)*.35;
    const V=[[ox-px*w,y,oz-pz*w,cb],[ox+px*w,y,oz+pz*w,cb],[mx2-px*w*.6,y+h*.6,mz-pz*w*.6,cm],[mx2+px*w*.6,y+h*.6,mz+pz*w*.6,cm],[tx,y+h*dr,tz,c]];
    for(const o of[[0,1,3],[0,3,2],[2,3,4]])for(const j of o){const v=V[j];a.push(v[0],v[1],v[2],nx,.94,nz,v[3][0],v[3][1],v[3][2],0)}}}}

/* Ultra Mall: weeds and ferns only grow out of a smashed floor tile indoors. The tile under the plant is drawn broken through to the soil
   (material 58), once, and the plant is moved to stand in the hole. No whole tile under it (an edge, a step, something in the way): no
   plant. Outside the building (asphalt, concrete) plants stay where they are: they come up through the cracks */
function mallSoilCell(a,x,y,z){if(Math.abs(x)>46||Math.abs(z)>22)return[x,y,z];
  const cx=Math.floor(x/.6)*.6+.3,cz=Math.floor(z/.6)*.6+.3;for(const[dx,dz]of[[-.29,-.29],[.29,-.29],[.29,.29],[-.29,.29],[0,0]])if(Math.abs(floorAt(cx+dx,cz+dz,.02,y+.05)-y)>.06)return null;
  if(blockedAt(cx,cz,.3,y+.05,y+.6))return null;/* about one tile in three that a plant picks is actually broken: clumps, not a bed */if(Math.abs(Math.sin(cx*12.9898+cz*78.233)*43758.5453)%1>.3)return null;const yy=Math.max(y,.006)+.004,S=a.__mc||(a.__mc=new Set()),k=Math.round(cx*10)+':'+Math.round(cz*10)+':'+Math.round(y*10);
  if(!S.has(k)){S.add(k);const c=MALL_SOIL,P=[[cx-.3,cz-.3],[cx-.3,cz+.3],[cx+.3,cz+.3],[cx+.3,cz-.3]];for(const j of[0,1,2,0,2,3])a.push(P[j][0],yy,P[j][1],0,1,0,c[0],c[1],c[2],58)}
  return[cx+hR(-.05,.05),yy,cz+hR(-.05,.05)]}
{const f0=hqFern;hqFern=function(a,x,y,z,s){if(!(gUltra()&&MAPID==='mall'))return f0.apply(this,arguments);const q=mallSoilCell(a,x,y,z);if(!q)return;return f0.call(this,a,q[0],q[1],q[2],s)}}
/* and no dark blot painted under them */
{const b0=hqBlob;hqBlob=function(a,x,y,z,r,c){if(gUltra()&&MAPID==='mall'&&typeof DK!=='undefined'&&c===DK.pud)return;return b0.apply(this,arguments)}}

/* Ultra Mall: the ivy is darker and duller under this sky, and there is a little less of it */
{const i0=hqIvy;const MALL_IVY=[[.12,.17,.09],[.15,.2,.1],[.1,.14,.08]];hqIvy=function(a,fam,where,n,hr2,cols){if(gUltra()&&MAPID==='mall'){cols=cols||MALL_IVY;n=Math.round(n*.7)}return i0.call(this,a,fam,where,n,hr2,cols)}}

/* a lump of broken concrete inside a turned box (the rubble): the box's corners pulled in unevenly, in a material that does not depend on
   which way the lump lies (59) */
const MALL_RUB=[.46,.45,.43];MATMAP.set(MALL_RUB,59);
function mallUChunk(a,x,y,z,sx,sy,sz,ry){const co=Math.cos(ry),si=Math.sin(ry),T=(u,v,w)=>[x+u*co+w*si,y+v,z-u*si+w*co],N=(u,v,w)=>[u*co+w*si,v,-u*si+w*co],hx=sx/2,hz=sz/2;
  const K=[];for(const v of[0,1])for(const w of[-1,1])for(const u of[-1,1])K.push([u*hx*(1-uR(0,.3)),v?sy*(1-uR(0,.3)):0,w*hz*(1-uR(0,.3))]);
  const t=uR(.85,1.1),c=MALL_RUB.map(v=>v*t),Q=(i,j,k,l,o)=>uFace(a,T(...K[i]),T(...K[j]),T(...K[k]),T(...K[l]),N(...o),c,59);
  Q(4,5,7,6,[0,1,0]);Q(0,1,5,4,[0,0,-1]);Q(2,3,7,6,[0,0,1]);Q(0,2,6,4,[-1,0,0]);Q(1,3,7,5,[1,0,0])}
/* a display bed in the department store (the map's 55 cm block): a dark frame, a stained mattress, two pillows, a low headboard */
function mallUBed(a,x0,z0,x1,z1,y){uBox(a,x0+.03,y,z0+.03,x1-.03,y+.26,z1-.03,[.2,.15,.11],20,'b');uBox(a,x0+.06,y+.26,z0+.05,x1-.06,y+.5,z1-.05,[.56,.54,.48],20);uBox(a,x0+.05,y+.44,z0+.04,x1-.05,y+.47,z1-.04,[.4,.39,.36],20);
  for(const zz of[z0+.2,z1-.72])uBox(a,x0+.12,y+.5,zz,x0+.5,y+.6,zz+.52,[.62,.6,.55],20,'b');uBox(a,x0,y,z0,x0+.05,y+.92,z1,[.22,.16,.12],20,'b')}
/* ---------- the atrium tree (Ultra): alive, and it has outgrown its planter. The trunk stands where the map's trunk collider is; limbs fork
   three times, up through the open roof, over the ring and into the halls; every leaf out in the open is above 7.4 m, over the heads of anyone
   on the ring, so no sight line across the atrium changes. Roots crawl out over the planter, through the tiles (diving under and coming back
   up through broken ones), across the floor and up the atrium wall and the columns; a few hang from the limbs to the floor ---------- */
const MALL_BARK=[.27,.22,.17];MATMAP.set(MALL_BARK,61);
/* a tube along a path of [x,y,z,radius] with smooth normals; flute(i,k) scales the radius round the ring (ridges, buttresses) */
function uTube(a,P,seg,c,m,flute){const cr=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],nz=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},n=P.length;if(n<2)return;
  let s=null;const R=[];for(let i=0;i<n;i++){const A=P[Math.max(0,i-1)],B=P[Math.min(n-1,i+1)],tn=nz([B[0]-A[0],B[1]-A[1],B[2]-A[2]]);
    if(!s)s=nz(cr(tn,Math.abs(tn[1])<.9?[0,1,0]:[1,0,0]));else{const d=s[0]*tn[0]+s[1]*tn[1]+s[2]*tn[2];s=nz([s[0]-tn[0]*d,s[1]-tn[1]*d,s[2]-tn[2]*d])}
    const t=cr(tn,s),ring=[];for(let k=0;k<=seg;k++){const an=k/seg*6.2832,q=[s[0]*Math.cos(an)+t[0]*Math.sin(an),s[1]*Math.cos(an)+t[1]*Math.sin(an),s[2]*Math.cos(an)+t[2]*Math.sin(an)],r=P[i][3]*(flute?flute(i,k%seg):1);
      ring.push([[P[i][0]+q[0]*r,P[i][1]+q[1]*r,P[i][2]+q[2]*r],q])}R.push(ring)}
  const V=v=>a.push(v[0][0],v[0][1],v[0][2],v[1][0],v[1][1],v[1][2],c[0],c[1],c[2],m);
  let flip=null;const T=(A,B,C)=>{if(flip===null){const g=cr([B[0][0]-A[0][0],B[0][1]-A[0][1],B[0][2]-A[0][2]],[C[0][0]-A[0][0],C[0][1]-A[0][1],C[0][2]-A[0][2]]);flip=g[0]*A[1][0]+g[1]*A[1][1]+g[2]*A[1][2]<0}if(flip){V(A);V(C);V(B)}else{V(A);V(B);V(C)}};
  for(let i=0;i<n-1;i++)for(let k=0;k<seg;k++){T(R[i][k],R[i][k+1],R[i+1][k+1]);T(R[i][k],R[i+1][k+1],R[i+1][k])}}
function mallUTree(a){const BK=MALL_BARK,LC=[[.19,.34,.14],[.24,.4,.16],[.15,.28,.12],[.27,.4,.15]],D=Math.PI/180,ARCS=[[50,72],[108,130],[198,252],[288,342]];
  const inArc=(x,z)=>{let d=Math.atan2(z,x)/D;if(d<0)d+=360;return ARCS.some(([p,q])=>d>p-1&&d<q+1)};
  const leaf=(c,s,col,wall)=>{const t=uR(0,6.28),u=[Math.cos(t),uR(-.35,.35),Math.sin(t)],v=[-Math.sin(t),uR(-.35,.35),Math.cos(t)],P=(i,j)=>[c[0]+(u[0]*i+v[0]*j)*s,(wall?c[1]:Math.max(7.45,c[1]))+(u[1]*i+v[1]*j)*s,c[2]+(u[2]*i+v[2]*j)*s];
    const q=[P(-1,0),P(-.2,-.55),P(1,0),P(-.2,.55)];for(const o of[[0,1,2],[0,2,3],[0,2,1],[0,3,2]])for(const j of o){const k=j===0?.72:j===2?1.05:.92;a.push(q[j][0],q[j][1],q[j][2],u[0]*.2,.94,u[2]*.2,col[0]*k,col[1]*k,col[2]*k,0)}};
  const spray=(c,R,n)=>{for(let i=0;i<n;i++){const p=[c[0]+uR(-R,R),c[1]+uR(-R*.45,R*.55),c[2]+uR(-R,R)];if(p[1]>7.5)leaf(p,uR(.22,.4),LC[Math.floor(uR(0,3.99))].map(v=>v*uR(.8,1.1)))}};
  /* trunk: buttressed at the soil, leaning a little, a leader that forks above the roof */
  const TR=[[0,.78,0,1.15],[0,1.0,0,.95],[.02,1.4,-.01,.74],[.05,2.1,-.03,.62],[.1,3,-.07,.55],[.17,4,-.11,.49],[.24,5.2,-.16,.44],[.3,6.5,-.2,.39],[.36,7.8,-.24,.33],[.38,9,-.22,.27]];
  const lob=uR(0,6);uTube(a,TR,16,BK,61,(i,k)=>1+(i<4?[.3,.24,.14,.07][i]:.035)*Math.sin(k/16*6.2832*(i<4?5:7)+lob+i*.35));
  /* limbs: each bends up, then out, sags at the end and forks; twigs carry the leaves */
  const limb=(p,dir,len,r,depth)=>{const n=depth===0?8:depth===1?6:5,P=[[p[0],p[1],p[2],r]];let d=dir.slice(),q=p.slice();
    for(let i=1;i<=n;i++){const f=i/n,up=depth===0?(.22-f*.62):(.12-f*.4);d=[d[0]+uR(-.22,.22),d[1]+up*.5+uR(-.1,.1),d[2]+uR(-.22,.22)];const l=Math.hypot(d[0],d[1],d[2]);d=d.map(v=>v/l);
      q=[q[0]+d[0]*len/n,q[1]+d[1]*len/n,q[2]+d[2]*len/n];let rr=Math.hypot(q[0],q[2]);if(q[1]<9.6&&rr>12.4&&inArc(q[0],q[2])){q[0]*=12.4/rr;q[2]*=12.4/rr}if(q[1]<5.4)q[1]=5.4;if(q[1]<8.9&&rr>16.5){q[0]*=16.5/rr;q[2]*=16.5/rr}if(rr>13.2&&q[1]>8.6&&q[1]<9.5)q[1]=9.5;
      P.push([q[0],q[1],q[2],r*(1-f*.72)])}
    uTube(a,P,depth===0?8:depth===1?5:4,BK,61);
    if(depth<2){const kids=depth===0?4:3;for(let k=0;k<kids;k++){const at=P[Math.min(n,Math.floor(n*(.35+.6*(k+uR(0,.8))/kids)))],t=Math.atan2(d[2],d[0])+uR(-1.1,1.1);limb(at,[Math.cos(t),uR(.1,.5),Math.sin(t)],len*(depth===0?uR(.45,.62):uR(.4,.55)),at[3]*.62,depth+1)}}
    if(depth>=1)for(let i=depth===1?3:1;i<=n;i++)spray(P[i],depth===1?.75:.9,depth===1?9:17);
    return P};
  const prim=[];for(let k=0;k<9;k++){const t=k/9*6.283+uR(-.3,.3),h=5.4+uR(0,3.2),at=[.24+h*.02,h,-.18];prim.push(limb(at,[Math.cos(t),.42,Math.sin(t)],10+uR(0,4.5),.26-.012*(h-5.4)*3,0))}
  for(let k=0;k<4;k++){const t=k/4*6.283+uR(-.5,.5);limb([.38,9,-.22],[Math.cos(t)*.6,1,Math.sin(t)*.6],4.5+uR(0,2),.2,0)}
  /* roots hanging from the limbs to the floor */
  for(let k=0;k<7;k++){const L=prim[(k*4)%prim.length],p=L[2+k%3];if(!p||blockedAt(p[0],p[2],.15,.05,2)||Math.abs(floorAt(p[0],p[2],.1,.2))>.05)continue;const P=[];for(let i=0;i<=9;i++){const f=i/9;P.push([p[0]+Math.sin(f*5+k)*.07,p[1]*(1-f),p[2]+Math.cos(f*4+k)*.07,.022+.03*f*f])}uTube(a,P,5,BK,61);mallSoilTile(a,p[0],p[2])}
  /* roots: every one leaves the trunk as a buttress, runs out over the soil and the coping and down the planter, then wanders across the
     floor. It dives under the tiles and comes back up through broken ones, forks, and where it meets the atrium wall or a column it climbs */
  const climb=(x,z,nx,nz,r0,top,dep)=>{const P=[];let ang=0,off=0;const tx=-nz,tz=nx;for(let y=.02;y<top;y+=.3){off+=uR(-.16,.16)+ang*.02;ang+=uR(-.6,.6);const rr=r0*(1-.75*y/top)+.012;P.push([x+tx*off+nx*rr*.55,y,z+tz*off+nz*rr*.55,rr]);
      if(y>.6&&uR(0,1)<.5)leaf([x+tx*(off+uR(-.2,.2))+nx*.06,y,z+tz*(off+uR(-.2,.2))+nz*.06],uR(.07,.12),LC[2],1);
      if(dep<2&&y>1&&uR(0,1)<.16)climb(x+tx*off,z+tz*off,nx,nz,rr*.7,top-y,dep+1)}
    uTube(a,P,4,BK,61)};
  const crawl=(start,head,r0,L,dep)=>{const P=[start];let q=start.slice(0,3),h=head,turn=0,dive=0,done=0;const st=.32,N=Math.floor(L/st);
    for(let i=1;i<=N;i++){turn=turn*.7+uR(-.28,.28);h+=turn;let nx=q[0]+Math.cos(h)*st,nz2=q[2]+Math.sin(h)*st,ok=0;
      for(const dh of[0,.5,-.5,1,-1]){const cx=q[0]+Math.cos(h+dh)*st,cz=q[2]+Math.sin(h+dh)*st;if(!blockedAt(cx,cz,.1,.05,.4)&&Math.abs(floorAt(cx,cz,.08,.2))<.05){nx=cx;nz2=cz;h+=dh;ok=1;break}}
      const rr=r0*(1-.8*i/N)+.014,rad=Math.hypot(nx,nz2);
      if(!ok||(rad>12.72&&inArc(nx,nz2))){/* a wall or a column in the way: up it */const wx=q[0],wz=q[2],l=Math.hypot(wx,wz)||1;P.push([nx*.5+q[0]*.5,rr*.5,nz2*.5+q[2]*.5,rr]);
        if(rad>12&&inArc(nx,nz2)){const k=12.975/rad;climb(nx*k,nz2*k,-nx/rad,-nz2/rad,Math.max(rr,.05),uR(5.5,8.4),0)}else climb(q[0],q[2],-Math.cos(h),-Math.sin(h),Math.max(rr,.04),uR(2.5,4),1);done=1;break}
      if(dive>0){dive--;P.push([nx,-.09,nz2,rr]);if(dive===0)mallSoilTile(a,nx+Math.cos(h)*st*.6,nz2+Math.sin(h)*st*.6)}
      else{P.push([nx,rr*.38+Math.max(0,Math.sin(i*.9))*.012,nz2,rr]);if(i>3&&i<N-4&&uR(0,1)<.09){dive=2+Math.floor(uR(0,2.99));mallSoilTile(a,nx,nz2)}
        if(dep<2&&i>2&&uR(0,1)<.13)crawl([nx,rr*.3,nz2,rr*.7],h+(uR(0,1)<.5?1:-1)*uR(.5,1.1),rr*.7,L*uR(.3,.55),dep+1)}
      q=[nx,0,nz2]}
    uTube(a,P,5,BK,61);if(!done)mallSoilTile(a,q[0],q[2])};
  for(let k=0;k<13;k++){const t=k/13*6.283+uR(-.18,.18),co=Math.cos(t),si=Math.sin(t),w=uR(-.25,.25),P=[];
    for(const[r,y,rr]of[[.55,1.25,.2],[.95,.98,.19],[1.6,.92,.16],[2.3,.9,.145],[2.95,.9,.135],[3.3,.905,.13],[3.43,.6,.125],[3.47,.25,.125],[3.56,.06,.125]]){const tt=t+w*r/3.5;P.push([Math.cos(tt)*r,y,Math.sin(tt)*r,rr])}
    uTube(a,P,7,BK,61);const e=P[P.length-1];mallSoilTile(a,e[0]*1.06,e[2]*1.06);crawl(e,t+w,.125,5+uR(0,9),0)}}
/* a smashed tile with soil (material 58) under the point, if a whole floor tile is there */
function mallSoilTile(a,x,z){const cx=Math.floor(x/.6)*.6+.3,cz=Math.floor(z/.6)*.6+.3,y=.006;for(const[dx,dz]of[[-.29,-.29],[.29,-.29],[.29,.29],[-.29,.29]])if(Math.abs(floorAt(cx+dx,cz+dz,.02,.05))>.05)return;
  const c=MALL_SOIL,P=[[cx-.3,cz-.3],[cx-.3,cz+.3],[cx+.3,cz+.3],[cx+.3,cz-.3]];for(const j of[0,1,2,0,2,3])a.push(P[j][0],y+.004,P[j][1],0,1,0,c[0],c[1],c[2],58)}

/* ---------- the noise texture (Mall Ultra's shader reads its surface noise from it): 256 x 256, tiling, mip-mapped. R and B: three octaves
   (.6, .3, .1) of value noise, as fb; G and A: one octave, as n2. Sixteen lattice cells across, so one cell is one unit of the shader's
   argument. On unit 15; a GPU with fewer than 16 texture units goes without (flat surfaces) ---------- */
const NZM={t:null,ok:null};
function noiseTexBind(){if(NZM.ok===null){NZM.ok=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=16;if(NZM.ok){const N=256,px=new Uint8Array(N*N*4);let sd=90210;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
      const lat=c=>{const L=new Float32Array(c*c);for(let i=0;i<c*c;i++)L[i]=rnd();return(u,v)=>{const x=u*c,y=v*c,i=Math.floor(x),j=Math.floor(y);let fx=x-i,fy=y-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const g=(a,b)=>L[((b%c+c)%c)*c+((a%c+c)%c)];
          return(g(i,j)*(1-fx)+g(i+1,j)*fx)*(1-fy)+(g(i,j+1)*(1-fx)+g(i+1,j+1)*fx)*fy}};
      const A=[lat(16),lat(32),lat(64)],B=[lat(16),lat(32),lat(64)],G=lat(16),H=lat(16);
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=(x+.5)/N,v=(y+.5)/N,o=(y*N+x)*4;px[o]=255*(A[0](u,v)*.6+A[1](u,v)*.3+A[2](u,v)*.1);px[o+1]=255*G(u,v);px[o+2]=255*(B[0](u,v)*.6+B[1](u,v)*.3+B[2](u,v)*.1);px[o+3]=255*H(u,v)}
      NZM.t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+15);gl.bindTexture(gl.TEXTURE_2D,NZM.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(U.uNzM,15);gl.activeTexture(gl.TEXTURE0)}}
  if(!NZM.ok)return false;gl.activeTexture(gl.TEXTURE0+15);gl.bindTexture(gl.TEXTURE_2D,NZM.t);gl.activeTexture(gl.TEXTURE0);return true}

/* ---------- Ultra props that used to be plain blocks (each sits inside the same collider as before) ---------- */
/* a clothes rail (2.6 m along the local x): two wheeled end frames, a top bar and a brace, faded garments on hangers with gaps
   where some have gone, a few dropped on the floor */
function mallURack(a,x,z,ry){let s=Math.round((x*31+z*17)*100)%2147483647;if(s<=0)s+=2147483646;const r=(p,q)=>p+(q-p)*((s=(s*16807)%2147483647)/2147483647),B=(x0,y0,z0,x1,y1,z1,c,m,sk)=>uLBox(a,x,0,z,ry,x0,y0,z0,x1,y1,z1,c,m,sk);
  const ST=[.42,.43,.44],CL=[[.34,.3,.27],[.2,.24,.3],[.36,.2,.18],[.3,.33,.26],[.45,.43,.4],[.14,.14,.15],[.5,.45,.3],[.26,.2,.3]];
  for(const u of[-1.2,1.2]){B(u-.02,.07,-.25,u+.02,.11,.25,ST,33);for(const w of[-.23,.23])B(u-.025,0,w-.025,u+.025,.07,w+.025,[.06,.06,.065],20,'b');B(u-.016,.11,-.016,u+.016,1.5,.016,ST,33,'b')}
  B(-1.2,1.47,-.016,1.2,1.5,.016,ST,33);B(-1.2,.26,-.012,1.2,.284,.012,ST,33);
  for(let u=-1.08;u<1.08;u+=r(.085,.17)){if(r(0,1)<.22){u+=r(.05,.2);continue}const c=CL[Math.floor(r(0,8))].map(v=>v*r(.8,1.1)),L=r(.5,.98),hw=r(.19,.23),th=r(.012,.02),lean=r(-.012,.012);
    B(u-.004,1.44,-.2,u+.004,1.452,.2,[.1,.1,.1],20);B(u-.004,1.452,-.01,u+.004,1.47,.01,[.1,.1,.1],20);/* the hanger and its hook */
    B(u-th+lean,1.38,-hw+.045,u+th+lean,1.44,hw-.045,c,20,'b');B(u-th+lean,1.44-L,-hw,u+th+lean,1.38,hw,c,20)}
  for(let k=0;k<3;k++){const c=CL[Math.floor(r(0,8))].map(v=>v*.8),u=r(-1,1),w=r(.3,.75)*(r(0,1)<.5?-1:1),t=r(0,3.1),co=Math.cos(ry),si=Math.sin(ry);
    uLBox(a,x+u*co+w*si,.004+k*.003,z-u*si+w*co,ry+t,-.24,0,-.3,.24,.014,.3,c,20,'b')}}
/* a square planter (2 m, 0.9 high) with a young tree that died in it: a tapering trunk with a lean and a few bare boughs */
function mallUPlanterTree(a,x,z){mallUPlanterBox(a,x,0,z,2,.9,2,0);let s=Math.round((x*13+z*7)*100)%2147483647;if(s<=0)s+=2147483646;const r=(p,q)=>p+(q-p)*((s=(s*16807)%2147483647)/2147483647);
  const BK=[.24,.2,.16],top=[x+.25,4.1,z-.18],mid=[x+.09,2.3,z-.05];uCyl(a,[x,.9,z],mid,.085,BK,61,8,false,.06);uCyl(a,mid,top,.06,BK,61,8,false,.022);
  for(let k=0;k<7;k++){const f=r(.35,.95),p=[mid[0]+(top[0]-mid[0])*f,mid[1]+(top[1]-mid[1])*f,mid[2]+(top[2]-mid[2])*f],t=k/7*6.28+r(-.4,.4),L=r(.7,1.5),q=[p[0]+Math.cos(t)*L,p[1]+r(.25,.8),p[2]+Math.sin(t)*L];
    uCyl(a,p,q,.028,BK,61,6,false,.012);const t2=t+r(-.9,.9),L2=r(.35,.7);uCyl(a,q,[q[0]+Math.cos(t2)*L2,q[1]+r(.1,.45),q[2]+Math.sin(t2)*L2],.012,BK,61,5,false,.005)}}
/* the fascia sign that came down in the inner section (0.4 thick along the local x, 4.6 long): an aluminium case, an acrylic face each
   side (its name is printed on by mallUDress), one end panel smashed out so the tubes show, the brackets it tore off still on top */
function mallUFallenSign(a,x,z,ry){const B=(x0,y0,z0,x1,y1,z1,c,m,sk)=>uLBox(a,x,0,z,ry,x0,y0,z0,x1,y1,z1,c,m,sk),AL=[.2,.21,.22],AC=[.6,.58,.52];
  B(-.2,0,-2.3,.2,.9,2.3,AL,33,'b');for(const sg of[-1,1]){const x0=sg>0?.2:-.212,x1=sg>0?.212:-.2,zh=sg>0?1.72:2.24;B(x0,.06,-2.24,x1,.84,zh,AC,30);
    if(sg>0){B(.2,.06,1.72,.203,.84,2.24,[.04,.04,.045],20);for(const y of[.3,.6])uCyl(a,...[[.215,y,1.74],[.215,y,2.22]].map(([u,v,w])=>{const co=Math.cos(ry),si=Math.sin(ry);return[x+u*co+w*si,v,z-u*si+w*co]}),.016,[.66,.66,.62],20,6,true)}}
  for(const w of[-1.5,1.4]){B(-.03,.9,w-.04,.03,.93,w+.04,[.3,.3,.31],33,'b');B(-.03,.93,w-.04,.16,.95,w+.04,[.3,.3,.31],33)}}
/* a precast concrete road barrier (3 m along x inside its 0.6 m wide, 0.9 m high collider): the sloped profile, a chamfered top,
   two lifting slots through the foot */
function mallUBarrier(a,x0,z0,x1,z1,y,c,m){const zc=(z0+z1)/2,P=[[.3,0],[.3,.09],[.14,.32],[.09,.9]],V=(x,i,s)=>[x,y+P[i][1],zc+s*P[i][0]];
  for(const s of[-1,1])for(let i=0;i<3;i++){const dy=P[i+1][1]-P[i][1],dz=P[i][0]-P[i+1][0];uFace(a,V(x0,i,s),V(x1,i,s),V(x1,i+1,s),V(x0,i+1,s),[0,dz,s*dy],c,m)}
  uFace(a,V(x0,3,-1),V(x1,3,-1),V(x1,3,1),V(x0,3,1),[0,1,0],c,m);
  for(const[x,sx]of[[x0,-1],[x1,1]])for(let i=0;i<3;i++)uFace(a,V(x,i,-1),V(x,i,1),V(x,i+1,1),V(x,i+1,-1),[sx,0,0],c,m);
  for(const u of[.22,.78]){const xs=x0+(x1-x0)*u;for(const s of[-1,1])uBox(a,xs-.16,y,Math.min(zc+s*.3,zc+s*.303),xs+.16,y+.075,Math.max(zc+s*.3,zc+s*.303),[.03,.03,.035],20,'b')}}

/* ---------- burnt-out vehicles (material 62). Every car and the bus outside is a gutted shell: no glass, no tyres, sitting on its rims,
   open window frames you can see through to the charred inside. Each sits inside the box collider the map already has. ---------- */
function uWreck(a,x,y,z,ry,col,sooty){const co=Math.cos(ry),si=Math.sin(ry),T=(u,v,w)=>[x+u*co+w*si,y+v,z-u*si+w*co],N=(u,v,w)=>[u*co+w*si,v,-u*si+w*co],M=62;
  let s=Math.round(Math.abs(x*37+z*91)*100)%2147483646+1;const r=(p,q)=>p+(q-p)*((s=(s*16807)%2147483647)/2147483647);
  const g=r(.42,.56),av=(col[0]+col[1]+col[2])/3,pk=sooty?0:r(.15,.4),C=[0,1,2].map(i=>Math.max(.05,g+(col[i]-av)*pk)),D=C.map(v=>v*.4),K=C.map(v=>v*.16);/* shell, inside, deep shadow */
  const Q=(p,q,r_,s_,o,c)=>uFace(a,T(...p),T(...q),T(...r_),T(...s_),N(...o),c,M),LB=(x0,y0,z0,x1,y1,z1,c,sk)=>uLBox(a,x,y,z,ry,x0,y0,z0,x1,y1,z1,c,M,sk);
  const FW=-1.3,RW=1.25,AR=.4,RY=.21,hood=r(0,1)<.3,boot=!hood&&r(0,1)<.2,sag=r(.01,.08);
  const bot=w=>{let b=.2;for(const wc of[FW,RW]){const d=w-wc;if(Math.abs(d)<AR)b=Math.max(b,RY+.02+Math.sqrt(AR*AR-d*d)*.95)}if(w<-1.95)b=Math.max(b,.2+(-1.95-w)*.6);if(w>1.95)b=Math.max(b,.2+(w-1.95)*.6);return b};
  const top=w=>w<-1.9?.56+(w+2.1)*.6:w<-.75?.68+(w+1.9)*.087:w<1.35?.78:w<2?.78-(w-1.35)*.07:.7345-(w-2)*1.2,hw=w=>.88*Math.pow(1-Math.pow(Math.min(Math.abs(w)/2.16,1),5),.2);
  /* a curved sheet: points from pos(i,j), each with a normal blended from its neighbours so the panel reads as one smooth pressing.
     out(p) says which way is outside; skip(i,j) leaves a cell open */
  const sheet=(nI,nJ,pos,out,skip,c)=>{const P=[],Nn=[],sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
    for(let i=0;i<=nI;i++){P.push([]);for(let j=0;j<=nJ;j++)P[i].push(pos(i,j))}
    for(let i=0;i<=nI;i++){Nn.push([]);for(let j=0;j<=nJ;j++){let n=cr(sub(P[Math.min(nI,i+1)][j],P[Math.max(0,i-1)][j]),sub(P[i][Math.min(nJ,j+1)],P[i][Math.max(0,j-1)]));const L=Math.hypot(n[0],n[1],n[2])||1;n=n.map(v=>v/L);if(dot(n,out(P[i][j]))<0)n=n.map(v=>-v);Nn[i].push(n)}}
    const V=(i,j)=>{const t=T(...P[i][j]),n=N(...Nn[i][j]);a.push(t[0],t[1],t[2],n[0],n[1],n[2],c[0],c[1],c[2],M)},tri=(A,B,E)=>{const gn=cr(sub(P[B[0]][B[1]],P[A[0]][A[1]]),sub(P[E[0]][E[1]],P[A[0]][A[1]])),nn=Nn[A[0]][A[1]].map((v,k)=>v+Nn[B[0]][B[1]][k]+Nn[E[0]][E[1]][k]);
      if(dot(gn,nn)<0){V(...A);V(...E);V(...B)}else{V(...A);V(...B);V(...E)}};
    for(let i=0;i<nI;i++)for(let j=0;j<nJ;j++){if(skip&&skip(i,j))continue;tri([i,j],[i+1,j],[i+1,j+1]);tri([i,j],[i+1,j+1],[i,j+1])}return P};
  /* the body: one pressing from sill to sill over the bonnet and boot, rounded at the shoulders, the nose and the tail, cut round the
     wheel arches; open over the cabin (and over the engine or the boot where the lid is up) */
  const NI=56,wi=i=>-2.1+i*.075,prof=(i,j)=>{const w=wi(i),h=hw(w),b=bot(w),t=top(w),sd=j>6?1:-1,k=j>6?12-j:j;
    const q=[[h,b],[h+.02,b+(t-b)*.5],[h,t-.13],[h-.04,t-.045],[h-.11,t-.006],[h*.55,t+.022],[0,t+.03]][k];return[sd*q[0],q[1],w]};
  const open=i=>{const w0=wi(i),w1=wi(i+1);return(w0>-.76&&w1<1.36)||(hood&&w1<-.74)||(boot&&w0>1.34)};
  const BP=sheet(NI,12,prof,p=>[p[0],p[1]-.45,0],(i,j)=>j>=4&&j<=7&&open(i),C);
  for(const[i,o,c]of[[0,[0,0,-1],K],[NI,[0,0,1],C]])for(let j=0;j<6;j++)uFace(a,T(...BP[i][j]),T(...BP[i][j+1]),T(...BP[i][11-j]),T(...BP[i][12-j]),N(...o),c,M);
  LB(-.52,bot(-2.1)-.02,-2.14,.52,bot(-2.1)+.09,-2.09,C);for(const sd of[-1,1])Q([sd*.24,bot(2.1)+.14,2.104],[sd*.46,bot(2.1)+.14,2.104],[sd*.46,bot(2.1)+.25,2.104],[sd*.24,bot(2.1)+.25,2.104],[0,0,1],K);
  /* the same sides facing inward where the cabin and boot are open; arch liners */
  for(const sd of[-1,1])for(let k=0;k<60;k++){const w0=-2.1+k*.07,w1=w0+.07,h0=hw(w0),h1=hw(w1);
    if(w0>-.76&&(w1<1.36||boot))Q([sd*(h0-.03),Math.max(.3,bot(w0)),w0],[sd*(h1-.03),Math.max(.3,bot(w1)),w1],[sd*(h1-.13),top(w1)-.01,w1],[sd*(h0-.13),top(w0)-.01,w0],[-sd,0,0],D)}
  for(const sd of[-1,1])for(const wc of[FW,RW])for(let k=0;k<10;k++){const t0=k/10*Math.PI,t1=(k+1)/10*Math.PI,P=t=>[wc+AR*Math.cos(t),RY+.02+AR*.95*Math.sin(t)],[wa,va]=P(t0),[wb,vb]=P(t1),tm=(t0+t1)/2;
    Q([sd*hw(wa),va,wa],[sd*hw(wb),vb,wb],[sd*.5,vb,wb],[sd*.5,va,wa],[0,-Math.sin(tm),-Math.cos(tm)],K)}
  /* a lid thrown open over a black bay */
  const lid=(wa,wb,hinge)=>{Q([-.7,.46,wa],[.7,.46,wa],[.7,.46,wb],[-.7,.46,wb],[0,1,0],K);LB(-.35,.46,(wa+wb)/2-.3,.35,.62,(wa+wb)/2+.3,K,'b');
    const L=Math.abs(wb-wa)-.1,an=r(.9,1.15),dir=hinge===wb?-1:1,e=[hinge+dir*L*Math.cos(an),top(hinge)+L*Math.sin(an)],hh=hw(hinge)-.12;
    for(const[o,c]of[[[0,1,-dir],C],[[0,-1,dir],D]])Q([-hh,top(hinge),hinge],[hh,top(hinge),hinge],[hh*.92,e[1],e[0]],[-hh*.92,e[1],e[0]],o,c)};
  if(hood)lid(-2.05,-.75,-.75);if(boot)lid(1.35,2.05,1.35);
  /* the cabin: dash, floor, parcel shelf */
  Q([-.78,.78,-.75],[.78,.78,-.75],[.78,.76,-.45],[-.78,.76,-.45],[0,1,0],D);Q([-.78,.3,-.45],[.78,.3,-.45],[.78,.76,-.45],[-.78,.76,-.45],[0,0,1],D);Q([-.8,.3,-.45],[.8,.3,-.45],[.8,.3,1.05],[-.8,.3,1.05],[0,1,0],K);
  Q([-.78,.78,1.05],[.78,.78,1.05],[.78,.78,1.35],[-.78,.78,1.35],[0,1,0],D);Q([-.78,.3,1.05],[.78,.3,1.05],[.78,.78,1.05],[-.78,.78,1.05],[0,0,-1],D);
  /* roof: a crowned panel with rolled edges, sagged in the middle by the heat, on six pillars */
  {const RT=1.2,ru=j=>-.66+j*.165,rw=i=>-.24+i*.1575,rv=(i,j)=>{const e=Math.abs(j/4-1),f=Math.abs(i/4-1);return RT-sag*(1-e*e)*(1-f*f)-.07*e*e*e*e-.05*f*f*f*f};
    const RP=sheet(8,8,(i,j)=>[ru(j),rv(i,j),rw(i)],p=>[p[0]*.3,1,0],null,C),yb=RT-.14;Q([-.64,yb,-.22],[.64,yb,-.22],[.64,yb,1],[-.64,yb,1],[0,-1,0],D);
    for(let k=0;k<8;k++){for(const[i,o]of[[0,[0,0,-1]],[8,[0,0,1]]])Q(RP[i][k],RP[i][k+1],[RP[i][k+1][0],yb,RP[i][k+1][2]],[RP[i][k][0],yb,RP[i][k][2]],o,C);
      for(const[j,o]of[[0,[-1,0,0]],[8,[1,0,0]]])Q(RP[k][j],RP[k+1][j],[RP[k+1][j][0],yb,RP[k+1][j][2]],[RP[k][j][0],yb,RP[k][j][2]],o,C)}
    const PIL=(b,t,dw)=>{const du=.05,c=(p,a_,b_)=>[p[0]+a_*du/2,p[1],p[2]+b_*dw/2],sd=Math.sign(b[0]);
      for(const[a0,b0,a1,b1,o]of[[sd,-1,sd,1,[sd,0,0]],[-sd,-1,-sd,1,[-sd,0,0]],[-1,-1,1,-1,[0,0,-1]],[-1,1,1,1,[0,0,1]]])Q(c(b,a0,b0),c(b,a1,b1),c(t,a1,b1),c(t,a0,b0),o,o[0]===-sd?D:C)};
    for(const sd of[-1,1]){PIL([sd*.79,.76,-.72],[sd*.63,RT-.1,-.2],.09);PIL([sd*.8,.76,.33],[sd*.63,RT-.08,.37],.1);PIL([sd*.79,.76,1.3],[sd*.63,RT-.1,.96],.14)}}
  /* seat frames, steering column and wheel */
  for(const sd of[-1,1]){LB(sd*.4-.22,.3,-.15,sd*.4+.22,.41,.33,D,'b');LB(sd*.4-.2,.41,.27,sd*.4+.2,.97,.33,D,'b')}LB(-.72,.3,.68,.72,.42,1.05,D,'b');LB(-.72,.42,.98,.72,.88,1.05,D,'b');
  uCyl(a,T(-.4,.6,-.47),T(-.4,.74,-.27),.02,K,M,8);uCyl(a,T(-.4,.735,-.277),T(-.4,.752,-.253),.17,K,M,18,false);
  /* bare rims, the tyres burnt away */
  const gone=r(0,1)<.3?Math.floor(r(0,3.99)):-1;let wn=0;for(const sd of[-1,1])for(const wc of[FW,RW]){if(wn++===gone){uCyl(a,T(sd*.72,RY,wc),T(sd*.8,RY,wc),.11,K,M,10,true);continue}uCyl(a,T(sd*.6,RY,wc),T(sd*.84,RY,wc),RY-.004,C,M,20,true);uCyl(a,T(sd*.84,RY,wc),T(sd*.854,RY,wc),.075,K,M,10,true)}
  if(r(0,1)<.3&&y<.1){const sd=r(0,1)<.5?-1:1,u=sd*r(1.3,1.6),w=r(-.6,.4),p=T(u,0,w);if(!blockedAt(p[0],p[2],.55,.03,.8))uLBox(a,p[0],y,p[2],ry+r(-.5,.5),-.5,0,-.42,.5,.04,.42,C,M,'b')}}
let MALL_WRECKS=[];{const uc=uCar;uCar=function(a,x,y,z,ry,col,burnt){uWreck(a,x,y,z,ry,col,burnt);if(y<.1)MALL_WRECKS.push([x,y,z,ry])}}

/* the bus (12 x 2.6 m collider along x, 2.9 high), burnt out the same way: open window frames between posts, the inside gutted to bare
   seat frames, a doorway near the front on the mall side, bare rims */
function mallUBus(a,x0,z0,x1,z1){const M=62,C=[.5,.47,.42],D=[.2,.19,.17],K=[.08,.075,.07],zc=(z0+z1)/2,F=(p,q,r,s,o,c)=>uFace(a,p,q,r,s,o,c,M);
  const WX=[x0+1.9,x1-2.4],AR=.6,RY=.3,bot=x=>{let b=.42;for(const wc of WX){const d=x-wc;if(Math.abs(d)<AR)b=Math.max(b,RY+.03+Math.sqrt(AR*AR-d*d)*.95)}return b},D0=x0+2.25,D1=x0+3.42;
  uBox(a,x0+.35,.12,z0+.25,x1-.35,.42,z1-.25,K,M);
  for(const[zz,sd]of[[z0,-1],[z1,1]]){
    for(let x=x0;x<x1-.001;x+=.15){const xa=x,xb=Math.min(x1,x+.15);if(sd>0&&xa>=D0-.001&&xb<=D1+.001)continue;
      F([xa,bot(xa),zz],[xb,bot(xb),zz],[xb,1.3,zz],[xa,1.3,zz],[0,0,sd],C);F([xa,Math.max(.78,bot(xa)),zz-sd*.05],[xb,Math.max(.78,bot(xb)),zz-sd*.05],[xb,1.3,zz-sd*.05],[xa,1.3,zz-sd*.05],[0,0,-sd],D)}
    F([x0,1.3,zz],[x1,1.3,zz],[x1,1.3,zz-sd*.05],[x0,1.3,zz-sd*.05],[0,1,0],D);/* sill */
    for(let x=x0+.06;x<x1;x+=1.32){const xa=x-.06,xb=x+.06;if(sd>0&&xb>D0&&xa<D1)continue;uBox(a,xa,1.3,Math.min(zz,zz-sd*.06),xb,2.25,Math.max(zz,zz-sd*.06),C,M,'bt')}
    F([x0,2.25,zz],[x1,2.25,zz],[x1,2.6,zz],[x0,2.6,zz],[0,0,sd],C);F([x0,2.25,zz-sd*.05],[x1,2.25,zz-sd*.05],[x1,2.6,zz-sd*.05],[x0,2.6,zz-sd*.05],[0,0,-sd],D);F([x0,2.25,zz],[x1,2.25,zz],[x1,2.25,zz-sd*.05],[x0,2.25,zz-sd*.05],[0,-1,0],D);
    for(const wc of WX)for(let k=0;k<10;k++){const t0=k/10*Math.PI,t1=(k+1)/10*Math.PI,P=t=>[wc+AR*Math.cos(t),RY+.03+AR*.95*Math.sin(t)],[xa,va]=P(t0),[xb,vb]=P(t1),tm=(t0+t1)/2;F([xa,va,zz],[xb,vb,zz],[xb,vb,zz-sd*.5],[xa,va,zz-sd*.5],[-Math.cos(tm),-Math.sin(tm),0],K)}
    for(const wc of WX){uCyl(a,[wc,RY,zz-sd*.34],[wc,RY,zz-sd*.03],RY-.004,C,M,14,true);uCyl(a,[wc,RY,zz-sd*.03],[wc,RY,zz-sd*.012],.11,K,M,8,true)}}
  /* roof: canted edges, sagging along the middle; the ceiling inside */
  {const c=.3,N=8,sg=k=>-.1*Math.sin(Math.PI*k/N)**2;for(let k=0;k<N;k++){const xa=x0+(x1-x0)*k/N,xb=x0+(x1-x0)*(k+1)/N,ya=2.85+sg(k),yb=2.85+sg(k+1);
      F([xa,2.6,z0],[xb,2.6,z0],[xb,yb,z0+c],[xa,ya,z0+c],[0,.6,-1],C);F([xa,2.6,z1],[xb,2.6,z1],[xb,yb,z1-c],[xa,ya,z1-c],[0,.6,1],C);F([xa,ya,z0+c],[xb,yb,z0+c],[xb,yb,z1-c],[xa,ya,z1-c],[0,1,0],C);
      F([xa,ya-.06,z0+.05],[xb,yb-.06,z0+.05],[xb,yb-.06,z1-.05],[xa,ya-.06,z1-.05],[0,-1,0],K)}
    for(const[x,s]of[[x0,-1],[x1,1]])F([x,2.6,z0],[x,2.6,z1],[x,2.85,z1-c],[x,2.85,z0+c],[s,0,0],C)}
  /* floor, front and back: bumper, grille, an open windscreen between corner posts, the destination box; engine louvres and a rear window */
  F([x0+.05,.78,z0+.05],[x1-.05,.78,z0+.05],[x1-.05,.78,z1-.05],[x0+.05,.78,z1-.05],[0,1,0],K);
  for(const[x,s]of[[x0,-1],[x1,1]]){F([x,.42,z0],[x,.42,z1],[x,.62,z1],[x,.62,z0],[s,0,0],K);F([x,.62,z0],[x,.62,z1],[x,1.3,z1],[x,1.3,z0],[s,0,0],C);F([x-s*.05,.78,z0],[x-s*.05,.78,z1],[x-s*.05,1.3,z1],[x-s*.05,1.3,z0],[-s,0,0],D);
    F([x,2.25,z0],[x,2.25,z1],[x,2.6,z1],[x,2.6,z0],[s,0,0],s<0?K:C);F([x-s*.05,2.25,z0],[x-s*.05,2.25,z1],[x-s*.05,2.6,z1],[x-s*.05,2.6,z0],[-s,0,0],D);
    for(const zz of s<0?[z0+.05,z1-.05]:[z0+.05,z0+.87,z1-.87,z1-.05])uBox(a,Math.min(x,x-s*.06),1.3,zz-.05,Math.max(x,x-s*.06),2.25,zz+.05,C,M,'bt');
    if(s<0){uBox(a,x-.012,.86,zc-.7,x,1.2,zc+.7,K,M);for(const zz of[z0+.38,z1-.38])uBox(a,x-.012,.68,zz-.16,x,.84,zz+.16,K,M)}else for(let k=0;k<6;k++)uBox(a,x,.72+k*.09,zc-.85,x+.012,.77+k*.09,zc+.85,K,M)}
  /* the doorway: jambs and a step; inside, the driver's seat and wheel, then rows of bare seat frames either side of the aisle */
  for(const xx of[D0,D1-.07])uBox(a,xx,.42,z1-.06,xx+.07,2.25,z1,C,M,'bt');uBox(a,D0,.42,z1-.5,D1,.6,z1,K,M);
  uBox(a,x0+.9,.78,z0+.25,x0+1.4,1.2,z0+.8,D,M,'b');uBox(a,x0+1.34,1.2,z0+.25,x0+1.4,1.75,z0+.8,D,M,'b');uCyl(a,[x0+.55,1.15,z0+.52],[x0+.75,1.35,z0+.52],.025,K,M,6);uCyl(a,[x0+.745,1.345,z0+.52],[x0+.765,1.365,z0+.52],.22,K,M,12,false);
  for(let x=x0+4.1;x<x1-1.3;x+=.86)for(const[za,zb]of[[z0+.1,z0+.98],[z1-.98,z1-.1]]){uBox(a,x,1.12,za,x+.42,1.17,zb,D,M);uBox(a,x+.38,1.17,za,x+.42,1.72,zb,D,M,'b');for(const zz of[za+.08,zb-.12])uBox(a,x+.18,.78,zz,x+.22,1.12,zz+.04,K,M,'bt')}}

/* ---------- clutter outside (visual only): hard against the car-park wall and the dock fence where nobody walks, and low burnt
   scraps round each wreck that you step over ---------- */
function mallUTyres(a,x,z,n,r){for(let k=0;k<n;k++){const ox=(r()-.5)*.08,oz=(r()-.5)*.08,y=k*.205;uCyl(a,[x+ox,y,z+oz],[x+ox,y+.2,z+oz],.32,[.055,.055,.06],20,14,true);uCyl(a,[x+ox,y+.2,z+oz],[x+ox,y+.203,z+oz],.18,[.015,.015,.015],20,12,true)}}
function mallUDrum(a,x,z,r){const c=[.42+r()*.14,.44,.46];uCyl(a,[x,0,z],[x,.88,z],.29,c,62,14,true);for(const y of[.02,.3,.58,.86])uCyl(a,[x,y,z],[x,y+.025,z],.3,c.map(v=>v*.8),62,14);uCyl(a,[x,.88,z],[x,.883,z],.26,[.2,.2,.2],62,12,true)}
function mallUPallets(a,x,z,ry,n,r){for(let k=0;k<n;k++){const y=k*.145,t=ry+(r()-.5)*.14,W=[.34,.3,.25].map(v=>v*(.75+r()*.4));/* weathered grey-brown, not fresh timber */for(const u of[-.55,0,.55])uLBox(a,x,y,z,t,u-.05,0,-.5,u+.05,.1,.5,W.map(v=>v*.8),20,'b');
    for(let j=0;j<6;j++){const w=-.5+j*.18;uLBox(a,x,y,z,t,-.6,.1,w,.6,.122,w+.1,W,20,'b')}}}
function mallULot(a,X,Z){let s=77191;const r=()=>(s=(s*16807)%2147483647)/2147483647,W=112;
  for(const px of[24.5,87.5]){const wx=X(px),wz=Z(.02);if(!blockedAt(wx,wz+.5,.4,.05,1.6))mallUPay(a,wx,wz,1)}
  for(let x=9;x<W;x+=13.5){const wx=X(x);if(!blockedAt(wx,Z(.3),.25,1.2,2.4))uDecal(a,[wx,1.9,Z(0)+.004],null,[0,1,0],[0,0,1],.9,.6,UDEC.R.sign(Math.floor(r()*6)),2)}
  for(let k=0,n=0;k<60&&n<3;k++){const x=X(8+r()*96),z=Z(3+r()*12),ang=r()*6.28;let ok=true;for(let t=-.3;t<=7.6&&ok;t+=.6)if(blockedAt(x+Math.sin(ang)*t,z+Math.cos(ang)*t,.45,.03,.6)||Math.abs(floorAt(x+Math.sin(ang)*t,z+Math.cos(ang)*t,.2,.3))>.02||Z(18)-(z+Math.cos(ang)*t)<1||z+Math.cos(ang)*t-Z(0)<1)ok=false;if(ok){mallUFallenLamp(a,x,z,ang);n++}}
  /* barbed wire sagging between the posts on top of the car-park wall, some strands down */
  for(let x=0;x<W-3;x+=3)for(let k=0;k<3;k++){if(r()<.18)continue;const y=3.12+k*.11,sg=.03+r()*.05,xa=X(x+.075),xb=X(x+3.075),xm=(xa+xb)/2,z=Z(-.65);
    uCyl(a,[xa,y,z],[xm,y-sg,z],.007,[.3,.27,.24],33,4);uCyl(a,[xm,y-sg,z],[xb,y,z],.007,[.3,.27,.24],33,4)}
  for(let k=0;k<160;k++){const wx=X(3+r()*106),wz=Z(63+r()*16);if(blockedAt(wx,wz,.75,.03,1.2)||!blockedAt(wx,wz,1.5,.03,1.2)||Math.abs(floorAt(wx,wz,.6,.3))>.02)continue;if(r()<.5)mallUPallets(a,wx,wz,r()*3,1,r);else mallUTyres(a,wx,wz,1,r)}
  for(const[zp,dz]of[[.48,1],[79.5,-1]])for(let x=2.5+r()*3;x<W-2;x+=2.2+r()*5.5){const wx=X(x),wz=Z(zp);if(blockedAt(wx,wz,.42,.05,1.6)||floorAt(wx,wz,.4,.5)>.05){continue}const t=r();
    if(t<.22)mallUTyres(a,wx,wz,1+Math.floor(r()*4),r);else if(t<.42){mallUDrum(a,wx,wz,r);if(r()<.5)mallUDrum(a,wx+.62,wz+(r()-.5)*.1,r)}
    else if(t<.62)mallUPallets(a,wx,wz+dz*.12,Math.PI/2+(r()-.5)*.2,1+Math.floor(r()*4),r);
    else if(t<.85)for(let k=0;k<4;k++)mallUChunk(a,wx+(r()-.5)*1.4,0,wz+(r()-.3)*.3*dz,.3+r()*.5,.12+r()*.3,.25+r()*.4,r()*3);
    else{mallUTyres(a,wx,wz,2,r);mallUChunk(a,wx+.8,0,wz,.5,.2,.4,r()*3)}}}
/* scraps round a wreck: curled panels and small burnt lumps on the ground beside it, a rim that rolled off */
function mallUScraps(a,x,z,ry){let s=Math.round(Math.abs(x*53+z*29)*100)%2147483646+1;const r=()=>(s=(s*16807)%2147483647)/2147483647,co=Math.cos(ry),si=Math.sin(ry);
  if(r()<.4){const u=(r()<.5?-1:1)*(1.5+r()*.6),w=(r()-.5)*3,px=x+u*co+w*si,pz=z-u*si+w*co;if(!blockedAt(px,pz,.3,.05,1)){uCyl(a,[px,0,pz],[px,.17,pz],.2,[.5,.5,.5],62,12,true);uCyl(a,[px,.17,pz],[px,.173,pz],.12,[.12,.12,.12],62,10,true)}}}

/* ---------- the ground outside as real relief (visual only; you still walk on the flat y=0): one continuous sheet that rolls a little,
   sinks into potholes that hold water (below -2.8 cm the asphalt shader draws standing water), heaves up round their rims, and is
   burnt black under each wreck. Potholes keep clear of painted lines, arrows and anything standing on the ground. ---------- */
let MALL_GC=null;
function mallUGround(a,X,Z,px0,pz0,px1,pz1,c,seed,nHoles){const m=MATMAP.has(c)?MATMAP.get(c):MAT,x0=X(px0),z0=Z(pz0),x1=X(px1),z1=Z(pz1),nx=Math.round((x1-x0)/.45),nz=Math.round((z1-z0)/.45),dx=(x1-x0)/nx,dz=(z1-z0)/nz;
  const occ=new Set(),ci=x=>Math.floor((x-x0)/dx),cj=z=>Math.floor((z-z0)/dz);
  for(let t=0;t<a.length;t+=30){if(a[t+4]<.9)continue;const ys=[a[t+1],a[t+11],a[t+21]];if(Math.min(...ys)<.006||Math.max(...ys)>.09)continue;const xs=[a[t],a[t+10],a[t+20]],zs=[a[t+2],a[t+12],a[t+22]];
    const i0=ci(Math.min(...xs))-1,i1=ci(Math.max(...xs))+1,j0=cj(Math.min(...zs))-1,j1=cj(Math.max(...zs))+1;if(i1<0||j1<0||i0>nx||j0>nz||(i1-i0)*(j1-j0)>20000)continue;for(let i=Math.max(0,i0);i<=Math.min(nx,i1);i++)for(let j=Math.max(0,j0);j<=Math.min(nz,j1);j++)occ.add(i*4096+j)}
  let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647,holes=[];
  for(let k=0;k<nHoles*30&&holes.length<nHoles;k++){const hx=x0+2.5+r()*(x1-x0-5),hz=z0+2+r()*(z1-z0-4),R=.45+r()*.85;let ok=!blockedAt(hx,hz,R+.3,.02,.6)&&Math.abs(floorAt(hx,hz,R,.3))<.02;
    for(let i=ci(hx-R-.4);ok&&i<=ci(hx+R+.4);i++)for(let j=cj(hz-R-.4);j<=cj(hz+R+.4);j++)if(occ.has(i*4096+j)){ok=false;break}
    if(ok&&!holes.some(h=>Math.hypot(h.x-hx,h.z-hz)<h.R+R+1))holes.push({x:hx,z:hz,R,d:.05+r()*.045,p1:r()*6.28,p2:r()*6.28})}
  const und=(x,z)=>(Math.sin(x*.83+Math.sin(z*.61)*1.3)*Math.sin(z*.97+1.3+Math.sin(x*.37))+1)*.5;
  const H=(x,z)=>{const e=Math.max(0,Math.min(1,Math.min(x-x0,x1-x,z-z0,z1-z)/1.5));let h=-.016*und(x,z)-.006*und(x*3.1+5,z*2.7);
    for(const q of holes){const ddx=x-q.x,ddz=z-q.z;if(Math.abs(ddx)>q.R*2||Math.abs(ddz)>q.R*2)continue;const th=Math.atan2(ddz,ddx),Rr=q.R*(1+.22*Math.sin(3*th+q.p1)+.12*Math.sin(7*th+q.p2)),d=Math.hypot(ddx,ddz)/Rr;
      if(d<1){const t=1-d*d;h-=q.d*t*t}if(d>.8&&d<1.5){const t=1-Math.abs(d-1.1)/.35;if(t>0)h+=.014*t*t}}
    return .005+h*e};
  const W=typeof MALL_WRECKS!=='undefined'?MALL_WRECKS:[],shade=(x,z)=>{let f=0;for(const w of W){const d=Math.hypot(x-w[0],z-w[2]);if(d<4)f=Math.max(f,Math.min(1,(4-d)/2.2)*(.75+.5*und(x*2.3,z*2.1)))}return 1-.62*Math.min(1,f)};
  const V=(x,z)=>{const h=H(x,z),e=.12,gx=(H(x+e,z)-H(x-e,z))/(2*e),gz=(H(x,z+e)-H(x,z-e))/(2*e),L=Math.hypot(gx,1,gz),k=shade(x,z);a.push(x,h,z,-gx/L,1/L,-gz/L,c[0]*k,c[1]*k,c[2]*k,m)};
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const xa=x0+i*dx,xb=xa+dx,za=z0+j*dz,zb=za+dz;V(xa,za);V(xa,zb);V(xb,za);V(xb,za);V(xa,zb);V(xb,zb)}}
/* a lamp standard that came down: the column lying across the tarmac, its base plate torn up, the lantern smashed at the far end */
function mallUFallenLamp(a,x,z,ang){const dx=Math.sin(ang),dz=Math.cos(ang),S=[.4,.41,.42];uCyl(a,[x,.1,z],[x+dx*7,.075,z+dz*7],.09,S,33,10,true,.06);uLBox(a,x,0,z,ang,-.2,0,-.03,.2,.4,0,S,33,'b');
  uLBox(a,x+dx*7.1,0,z+dz*7.1,ang+.3,-.14,0,-.3,.14,.12,.3,[.2,.2,.21],33,'b');uLBox(a,x+dx*7.1,0,z+dz*7.1,ang+.3,-.11,.12,-.26,.11,.125,.26,[.05,.05,.055],20,'b')}
/* a pay station against the wall (n = which way it faces): a steel cabinet under a small hood, a dead screen, keypad, coin and ticket slots */
function mallUPay(a,x,z,nz){const Y=[.5,.42,.12],K=[.04,.04,.045],f=z+nz*.34;uBox(a,x-.32,0,Math.min(z,f),x+.32,1.55,Math.max(z,f),Y,39);uBox(a,x-.38,1.55,Math.min(z,z+nz*.44),x+.38,1.62,Math.max(z,z+nz*.44),[.2,.2,.21],33);
  const P=(u0,y0,u1,y1,c,d)=>uBox(a,x+u0,y0,Math.min(f,f+nz*(d||.012)),x+u1,y1,Math.max(f,f+nz*(d||.012)),c,20);
  P(-.2,1.1,.2,1.38,K);P(-.2,.82,-.02,1.02,[.3,.3,.31],.02);for(let i=0;i<3;i++)for(let j=0;j<4;j++)P(-.18+i*.055,.84+j*.045,-.14+i*.055,.875+j*.045,K,.028);
  P(.06,.9,.2,.93,K);P(.06,.98,.2,1.0,K);P(-.2,.45,.2,.62,K,.03);uDecal(a,[x,1.47,f+nz*.001],null,[0,1,0],[0,0,nz],.5,.12,UDEC.R.stripes(),3)}

/* ---------- graffiti: tags sprayed on walls, built from strokes (the decal sheet is full). Invented words only. Each stroke is a thin
   quad 4 mm off the wall, wobbling like a hand; paint runs down from a few stroke ends. ---------- */
const MALL_GLYPH={A:[[[0,0],[.5,1.4],[1,0]],[[.2,.55],[.8,.55]]],D:[[[0,0],[0,1.4],[.6,1.4],[1,1],[1,.4],[.6,0],[0,0]]],E:[[[1,1.4],[0,1.4],[0,0],[1,0]],[[0,.7],[.7,.7]]],F:[[[1,1.4],[0,1.4],[0,0]],[[0,.7],[.7,.7]]],
  H:[[[0,0],[0,1.4]],[[1,0],[1,1.4]],[[0,.7],[1,.7]]],I:[[[.5,0],[.5,1.4]]],K:[[[0,0],[0,1.4]],[[1,1.4],[0,.6],[1,0]]],L:[[[0,1.4],[0,0],[1,0]]],M:[[[0,0],[0,1.4],[.5,.6],[1,1.4],[1,0]]],N:[[[0,0],[0,1.4],[1,0],[1,1.4]]],
  O:[[[.3,0],[0,.4],[0,1],[.3,1.4],[.7,1.4],[1,1],[1,.4],[.7,0],[.3,0]]],R:[[[0,0],[0,1.4],[.7,1.4],[1,1.1],[.7,.7],[0,.7]],[[.5,.7],[1,0]]],S:[[[1,1.2],[.7,1.4],[.3,1.4],[0,1.1],[.3,.75],[.7,.65],[1,.3],[.7,0],[.3,0],[0,.2]]],
  T:[[[0,1.4],[1,1.4]],[[.5,1.4],[.5,0]]],U:[[[0,1.4],[0,.3],[.3,0],[.7,0],[1,.3],[1,1.4]]],V:[[[0,1.4],[.5,0],[1,1.4]]],W:[[[0,1.4],[.25,0],[.5,.9],[.75,0],[1,1.4]]],X:[[[0,0],[1,1.4]],[[0,1.4],[1,0]]],Z:[[[0,1.4],[1,1.4],[0,0],[1,0]]],Y:[[[0,1.4],[.5,.7],[1,1.4]],[[.5,.7],[.5,0]]]};
/* o: bottom-left of the tag on the wall, n: wall normal (horizontal), s: letter height in metres */
function mallUTag(a,o,n,text,s,col,seed){let sd=seed;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,rt=[n[2],0,-n[0]],t=s*.075,sl=(r()-.5)*.35,e=.004;let cx=0;
  /* each stroke is a quad 2.2x the paint's width carrying (along, across, can) for the spray shader; drawn as a decal (material 31) */
  const P=(u,v)=>[o[0]+rt[0]*u+n[0]*e,o[1]+v,o[2]+rt[2]*u+n[2]*e],seg=(p,q,w)=>{w*=2.2;const dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1,px=-dy/L*w/2,py=dx/L*w/2,ex=dx/L*w*.3,ey=dy/L*w*.3;
    const A=P(p[0]-ex+px,p[1]-ey+py),B=P(q[0]+ex+px,q[1]+ey+py),Cc=P(q[0]+ex-px,q[1]+ey-py),D=P(p[0]-ex-px,p[1]-ey-py),V=(pt,u,v)=>a.push(pt[0],pt[1],pt[2],n[0],n[1],n[2],u,v,4+col,31);
    const g=[(B[1]-A[1])*(Cc[2]-A[2])-(B[2]-A[2])*(Cc[1]-A[1]),(B[2]-A[2])*(Cc[0]-A[0])-(B[0]-A[0])*(Cc[2]-A[2]),(B[0]-A[0])*(Cc[1]-A[1])-(B[1]-A[1])*(Cc[0]-A[0])];
    if(g[0]*n[0]+g[1]*n[1]+g[2]*n[2]>=0){V(A,0,0);V(B,1,0);V(Cc,1,1);V(A,0,0);V(Cc,1,1);V(D,0,1)}else{V(A,0,0);V(Cc,1,1);V(B,1,0);V(A,0,0);V(D,0,1);V(Cc,1,1)}};
  for(const ch of text){const G=MALL_GLYPH[ch];if(!G){cx+=s*.5;continue}const wS=s*(.62+r()*.12),hS=s/1.4*(.9+r()*.2),by=(r()-.5)*s*.12;
    for(const st of G){const pts=st.map(([u,v])=>[cx+u*wS+v*hS*sl+(r()-.5)*s*.05,by+v*hS+(r()-.5)*s*.05]);for(let k=0;k<pts.length-1;k++)seg(pts[k],pts[k+1],t*(.85+r()*.3));
      if(r()<.3){const p=pts[pts.length-1],L=s*(.15+r()*.5);seg([p[0],p[1]],[p[0]+(r()-.5)*.01,Math.max(.02-o[1]+.02,p[1]-L)],t*.3)}}
    cx+=wS+s*.16}return cx}
function mallUGraffiti(a,X,Z){let s=40423;const r=()=>(s=(s*16807)%2147483647)/2147483647,T=['KAOZ','RIFT','NO EXIT','VEXX','DEAD MALL','OMEN','WE WERE HERE','ASHTOWN','STAY OUT','ZERO HOUR','HELLO','RUN'],C=[0,1,2,3,4,5];let k=0;
  /* the car-park wall (faces +z), then the brick and concrete under the decks and the dock side of the building wherever a wall stands free */
  for(let x=4;x<106;x+=5+r()*9){const wx=X(x),t=T[k++%T.length],h=.28+r()*.38;if(blockedAt(wx+h*t.length*.35,Z(.35),.3,.3,1.8))continue;mallUTag(a,[wx,.45+r()*.9,Z(0)],[0,0,1],t,h,C[Math.floor(r()*C.length)],1000+k*77)}
  for(let i=0;i<400&&k<34;i++){const x=X(3+r()*106),z=r()<.5?Z(1+r()*16):Z(63+r()*16),dir=[[1,0],[-1,0],[0,1],[0,-1]][Math.floor(r()*4)],o=[x,1.3,z],w=rayWorld(o,[dir[0],0,dir[1]],6);
    if(!w.b||w.b==='ground'||w.t<.4||w.b.gl!=null||(w.b.y1-w.b.y0)<2.2||w.b.y0>.3)continue;const b=w.b,alongX=dir[1]!==0,len=alongX?b.x1-b.x0:b.z1-b.z0;if(len<3.5)continue;
    const t=T[Math.floor(r()*T.length)],h=.25+r()*.3,wd=h*t.length*.75,n=[-dir[0],0,-dir[1]],rt=[n[2],0,-n[0]],hx=x+dir[0]*w.t,hz=z+dir[1]*w.t;
    /* the whole tag must lie on this collider's face */
    const ax=p=>alongX?p[0]:p[2],p0=[hx,0,hz],p1=[hx+rt[0]*wd,0,hz+rt[2]*wd],lo=alongX?b.x0:b.z0,hi=alongX?b.x1:b.z1;if(Math.min(ax(p0),ax(p1))<lo+.3||Math.max(ax(p0),ax(p1))>hi-.3)continue;
    if(rayWorld([p1[0]+n[0]*.5,1.3,p1[2]+n[2]*.5],[-n[0],0,-n[2]],1).b!==b)continue;mallUTag(a,[hx,.5+r()*.8,hz],n,t,h,C[Math.floor(r()*C.length)],3000+k*91);k++}}
/* a roller shutter with real slats (each a sloped face and a return lip): x0..x1, foot y0 to head y1, on the plane z facing nz; raised
   by `up` metres over a black opening, a steel bottom bar, a guide channel each side */
function mallUShutter(a,x0,x1,y0,y1,z,nz,up){const S=[.47,.47,.45],p=.11,F=(d0,ya,d1,yb,o)=>uFace(a,[x0,ya,z+nz*d0],[x1,ya,z+nz*d0],[x1,yb,z+nz*d1],[x0,yb,z+nz*d1],o,S,33);
  if(up>0){uBox(a,x0,y0,Math.min(z,z+nz*.012),x1,y0+up,Math.max(z,z+nz*.012),[.012,.012,.014],20);uBox(a,x0,y0+up-.09,Math.min(z+nz*.012,z+nz*.07),x1,y0+up,Math.max(z+nz*.012,z+nz*.07),[.3,.3,.31],33)}
  for(let y=y0+up;y<y1-.001;y+=p){const yb=Math.min(y1,y+p*.8),yc=Math.min(y1,y+p);F(.02,y,.05,yb,[0,-.4,nz]);F(.05,yb,.02,yc,[0,1,nz*.3])}
  for(const[xa,xb]of[[x0,x0+.07],[x1-.07,x1]])uBox(a,xa,y0,Math.min(z,z+nz*.075),xb,y1,Math.max(z,z+nz*.075),[.3,.3,.31],33,'b')}
