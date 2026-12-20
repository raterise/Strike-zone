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
  if(!ENVS.mall_u)ENVS.mall_u={sky:[.56,.59,.62],zen:[.38,.42,.47],fog:[.5,.52,.54],sun:[.24,.24,.23],amb:[1.02,1.04,1.08],fd:.006,halo:[.66,.66,.64],
    cloud:2,bloom:.1,bounce:2,lightK:.9,shaft:0,wet:.5,skym:1}}}

/* Ultra palette: the same colours as MC / M2, with the surfaces that get their own Ultra material as separate arrays
   (materials go by array identity). Made once. 50 tiled floor, 38 asphalt, 45 glass, 53 balustrade, 54 far buildings */
let MALL_UP=null;UDEC.R.shop=i=>[(i%4)*512,1664+Math.floor(i/4)*128,512,128];
function mallUPal(){if(MALL_UP)return MALL_UP;const C=Object.assign({},MC),M=Object.assign({},M2),cp=(o,k,m)=>{o[k]=o[k].slice();MATMAP.set(o[k],m)};
  cp(C,'floor',50);cp(C,'tile',50);cp(C,'asph',38);cp(C,'glass',45);C.rail=MC.trim.slice();MATMAP.set(C.rail,53);C.far=[.36,.36,.38];MATMAP.set(C.far,54);C.far2=[.4,.39,.38];MATMAP.set(C.far2,54);
  C.plant=[.2,.25,.13];MATMAP.set(C.plant,14);cp(M,'FL',50);cp(M,'out',38);cp(M,'dock',38);for(const c of[C.asph,M.out,M.dock])for(let i=0;i<3;i++)c[i]*=1.55;return MALL_UP={C,M,U:{}}}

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
