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
function mallUDress(a,g,X,Z){mallUOutside(a,g,X,Z);mallUService(a,g,X,Z);const W=112,FD=[[.36,.33,.3],[.42,.2,.18],[.2,.3,.36],[.5,.42,.2],[.24,.34,.26],[.34,.24,.36]];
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
    {const ry=m(1)>50?-1.25:1.25,co=Math.cos(ry),si=Math.sin(ry),cx=X(m(34)),cz=Z(43.2);for(const sg of[-1,1])uDecal(a,[cx+sg*co*.203,.45,cz-sg*si*.203],null,[0,1,0],[sg*co,0,-sg*si],3.3,.58,UDEC.R.shop(9),1)}});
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
function mallUSkip(a,x0,z0,x1,z1,h){const K=[.08,.08,.085],G=[.15,.27,.19];uBox(a,x0-.035,h-.07,z0-.035,x1+.035,h+.006,z1+.035,K,20);uBox(a,x0-.006,0,z0-.006,x1+.006,.09,z1+.006,[.04,.04,.04],20,'b');
  uBox(a,x0-.03,h*.55,z0-.03,x1+.03,h*.55+.07,z1+.03,G,39,'');for(const zz of[z0+.25,z1-.47])for(const[xx,s]of[[x0,-1],[x1,1]])uBox(a,Math.min(xx,xx+s*.05),h*.55+.07,zz,Math.max(xx,xx+s*.05),h*.55+.2,zz+.22,G,39)}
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
      uBox(a,x0,1.2,z,x1,4.3,z+.05,[.5,.5,.48],17,'b');uBox(a,x0,1.2,z+.05,x1,1.32,z+.075,S,33);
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

/* ---------- the atrium tree (Ultra): alive, and it has outgrown its planter. The trunk stands where the map's trunk collider is; the limbs
   go up through the open roof and out over the ring and the roof edge; every leaf is above 7.4 m, over the heads of anyone on the ring, so
   no sight line across the atrium changes. Roots run over the planter's rim and across the floor (ankle high) to tiles they have broken ---------- */
const MALL_BARK=[.25,.2,.15];MATMAP.set(MALL_BARK,15);
function mallUTree(a){const BK=MALL_BARK,L1=[.2,.36,.15],L2=[.25,.41,.17],L3=[.16,.3,.13];
  const seg=(p,q,r0,r1,n)=>uCyl(a,p,q,r0,BK,15,n||9,false,r1);
  const leaf=(c,s,col)=>{const u=[uR(-1,1),uR(-.5,.5),uR(-1,1)],v=[uR(-1,1),uR(-.5,.5),uR(-1,1)],P=(i,j)=>[c[0]+(u[0]*i+v[0]*j)*s,Math.max(7.42,c[1]+(u[1]*i+v[1]*j)*s),c[2]+(u[2]*i+v[2]*j)*s];
    const q=[P(-1,-.4),P(.2,-1),P(1,.3),P(-.3,1)];for(const o of[[0,1,2],[0,2,3],[0,2,1],[0,3,2]])for(const j of o){const k=j===0?.78:1;a.push(q[j][0],q[j][1],q[j][2],u[0]*.2,.94,u[2]*.2,col[0]*k,col[1]*k,col[2]*k,0)}};
  const clump=(c,R,n)=>{for(let i=0;i<n;i++){const t=uR(0,6.28),ph=uR(-1,1),r=R*Math.cbrt(uR(0,1)),p=[c[0]+Math.cos(t)*Math.sqrt(1-ph*ph)*r,c[1]+ph*r*.6,c[2]+Math.sin(t)*Math.sqrt(1-ph*ph)*r],k=uR(.72,1.05),cc=[L1,L2,L3][Math.floor(uR(0,2.99))];
      if(p[1]>7.45)leaf(p,uR(.26,.5),cc.map(v=>v*k))}};
  /* trunk: a flare at the soil, then up and slightly over, a leader above the roof */
  const T=[[0,.8,0,.9],[.03,1.5,-.02,.62],[.1,2.8,-.06,.52],[.22,4.6,-.14,.44],[.3,6.5,-.2,.38],[.34,8.4,-.22,.3],[.3,10.4,-.15,.2],[.2,12.2,0,.08]];
  for(let i=0;i<T.length-1;i++)seg([T[i][0],T[i][1],T[i][2]],[T[i+1][0],T[i+1][1],T[i+1][2]],T[i][3],T[i+1][3],12);
  for(const y of[9.4,10.6,11.6,12.4])clump([uR(-.8,.8)+.3,y,uR(-.8,.8)-.15],uR(1.6,2.5),90);
  /* limbs: they leave the trunk above head height on the ring's level, rise through the opening and reach out over the ring and the roof */
  for(let k=0;k<9;k++){const t=k/9*6.283+uR(-.25,.25),h=5.3+uR(0,2.6),co=Math.cos(t),si=Math.sin(t),R=7.5+uR(0,4.5),top=h+2.6+uR(0,2.4),P=[];
    for(let j=0;j<=5;j++){const f=j/5,r=.35+R*Math.pow(f,.85),y=h+(top-h)*Math.sin(f*1.45)+ (j>3?-uR(0,.5):0),w=uR(-.5,.5)*f;P.push([.3+co*r-si*w,y,-.2+si*r+co*w,.2*(1-f)+.035])}
    for(let j=0;j<5;j++)seg(P[j].slice(0,3),P[j+1].slice(0,3),P[j][3],P[j+1][3],7);
    for(let j=2;j<=5;j++){clump(P[j],1.3+uR(0,.8),60);for(let w=0;w<2;w++){const t2=t+uR(-1.4,1.4),L=uR(1.2,2.6),q=[P[j][0]+Math.cos(t2)*L,P[j][1]+uR(.2,1),P[j][2]+Math.sin(t2)*L];seg(P[j].slice(0,3),q,.05,.02,5);clump(q,1+uR(0,.6),40)}}
    /* a creeper hanging off the limb, stopping short of head height */
    if(k%2===0){const j=3+k%3>5?5:3+k%3,p=P[Math.min(5,j)];if(p[1]>8){const yb=7.5+uR(0,.4);beam(a,[p[0],p[1],p[2]],[p[0]+uR(-.2,.2),yb,p[2]+uR(-.2,.2)],.012,BK);for(let y=yb+.1;y<p[1]-.2;y+=.22)leaf([p[0]+uR(-.12,.12),y,p[2]+uR(-.12,.12)],uR(.07,.12),L3)}}}
  /* roots: out across the soil, over the coping, down the planter and along the floor to a tile they have lifted */
  for(let k=0;k<10;k++){const t=k/10*6.283+uR(-.2,.2),R=4.6+uR(0,2.6),bend=uR(-.5,.5);let prev=[Math.cos(t)*.75,1.0,Math.sin(t)*.75],pr=.17;
    const pts=[[1.7,.93,.13],[2.95,.9,.12],[3.3,.9,.11],[3.42,.5,.1],[3.5,.07,.09],[(3.5+R)/2,.05,.07],[R,.035,.03]];
    for(let i=0;i<pts.length;i++){const[r,y,rr]=pts[i],tt=t+bend*Math.max(0,(r-3.5)/R),q=[Math.cos(tt)*r,y,Math.sin(tt)*r];if(i>=5&&(blockedAt(q[0],q[2],.12,.05,.5)||Math.abs(floorAt(q[0],q[2],.1,.1))>.05))break;seg(prev,q,pr,rr,7);prev=q;pr=rr;
      if(i===pts.length-1&&typeof hR==='function')mallSoilTile(a,q[0],q[2])}}}
/* a smashed tile with soil (material 58) under the point, if a whole floor tile is there */
function mallSoilTile(a,x,z){const cx=Math.floor(x/.6)*.6+.3,cz=Math.floor(z/.6)*.6+.3,y=.006;for(const[dx,dz]of[[-.29,-.29],[.29,-.29],[.29,.29],[-.29,.29]])if(Math.abs(floorAt(cx+dx,cz+dz,.02,.05))>.05)return;
  const c=MALL_SOIL,P=[[cx-.3,cz-.3],[cx-.3,cz+.3],[cx+.3,cz+.3],[cx+.3,cz-.3]];for(const j of[0,1,2,0,2,3])a.push(P[j][0],y+.004,P[j][1],0,1,0,c[0],c[1],c[2],58)}
