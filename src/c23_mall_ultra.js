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
    cloud:2,bloom:.1,bounce:2.5,lightK:.9,shaft:0,wet:.5,skym:1}}}

/* Ultra palette: the same colours as MC / M2, with the surfaces that get their own Ultra material as separate arrays
   (materials go by array identity). Made once. 50 tiled floor, 38 asphalt, 45 glass, 53 balustrade, 54 far buildings */
let MALL_UP=null;UDEC.R.shop=i=>[(i%4)*512,1664+Math.floor(i/4)*128,512,128];
function mallUPal(){if(MALL_UP)return MALL_UP;const C=Object.assign({},MC),M=Object.assign({},M2),cp=(o,k,m)=>{o[k]=o[k].slice();MATMAP.set(o[k],m)};
  cp(C,'floor',50);cp(C,'tile',50);cp(C,'asph',38);cp(C,'glass',45);C.trim=[.54,.53,.51];C.rail=MC.trim.slice();MATMAP.set(C.rail,53);C.far=[.36,.36,.38];MATMAP.set(C.far,54);C.far2=[.4,.39,.38];MATMAP.set(C.far2,54);
  C.plant=[.2,.25,.13];MATMAP.set(C.plant,14);cp(C,'rack',55);C.wall2=[.68,.66,.62];MATMAP.set(C.wall2,10);C.ctr=[.3,.26,.22];MATMAP.set(C.ctr,56);C.ctrT=[.5,.47,.42];MATMAP.set(C.ctrT,56);C.wood=[.4,.3,.21];MATMAP.set(C.wood,6);C.bus=[.4,.3,.22];MATMAP.set(C.bus,7);cp(M,'FL',50);cp(M,'out',38);cp(M,'dock',38);for(const c of[C.asph,M.out,M.dock])for(let i=0;i<3;i++)c[i]*=1.55;return MALL_UP={C,M,U:{}}}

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
function mallUDress(a,g,X,Z){const W=112,FD=[[.36,.33,.3],[.42,.2,.18],[.2,.3,.36],[.5,.42,.2],[.24,.34,.26],[.34,.24,.36]];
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
    mallSign(a,[X(m(45.5)),2.1,Z(18)-.002],[0,0,-1],4.6,1,11,[.66,.54,.12],1)});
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
/* the burnt-out bus (plan x 50-62, z 7.2-9.8, 2.9 high: the map's box collider, drawn by the map in rusted steel): what makes it a bus.
   Window posts and a cant rail over the black window band, windscreens, bumpers, wheel arches, the door, roof hatches */
function mallUBus(a,X,Z){const K=[.07,.07,.07],R=[.33,.25,.19],x0=X(50),x1=X(62),z0=Z(7.2),z1=Z(9.8),M=7;
  for(const[z,s]of[[z0,-1],[z1,1]]){const zo=z+s*.052,zi=z+s*.002,za=Math.min(zo,zi+s*.03),zb=Math.max(zo,zi+s*.03);
    for(let x=x0+.72;x<x1-.3;x+=1.4)uBox(a,x-.09,1.45,Math.min(zi,zo+s*.012),x+.09,2.35,Math.max(zi,zo+s*.012),R,M);/* posts between the windows */
    uBox(a,x0,2.3,Math.min(zi,zo+s*.02),x1,2.42,Math.max(zi,zo+s*.02),R,M);uBox(a,x0,1.38,Math.min(zi,zo+s*.02),x1,1.5,Math.max(zi,zo+s*.02),R,M);
    for(const xx of[x0+1.5,x1-1.5]){uCyl(a,[xx,.5,zi],[xx,.5,zi+s*.014],.62,K,M,16,true)}
    if(s>0){uBox(a,x0+2.6,.32,zi,x0+3.7,2.3,zi+.02,K,M);uBox(a,x0+3.13,.32,zi+.02,x0+3.17,2.3,zi+.035,R,M)}}
  for(const[x,s]of[[x0,-1],[x1,1]]){const xi=x+s*.002,xo=x+s*.03;uBox(a,Math.min(xi,xo),1.3,z0+.18,Math.max(xi,xo),2.4,z1-.18,K,M);
    uBox(a,Math.min(xi,x+s*.09),.3,z0+.05,Math.max(xi,x+s*.09),.55,z1-.05,K,M);for(const zz of[z0+.4,z1-.4])uBox(a,Math.min(xi,x+s*.04),.7,zz-.17,Math.max(xi,x+s*.04),.9,zz+.17,[.2,.18,.16],M)}
  for(const xx of[x0+3,x1-3])uBox(a,xx-.45,2.9,(z0+z1)/2-.4,xx+.45,2.96,(z0+z1)/2+.4,R,M,'b')}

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
