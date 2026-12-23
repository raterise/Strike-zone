/* ================= DEAD MALL v3: the overgrown atrium mall =================
   Plan 112 x 80 m, (0,0) at the north-west corner, world = plan - (56,40). Mirrored left/right about x = 56.
   Same three lanes as v2 (car park north, concourse middle, loading dock south) and the same spawn ends, but:
     - the concourse doglegs: each wing has a spawn-side section (x 10-26, z 28-44) and an inner section (x 26-43,
       z 36-50), with a kiosk on the jog, so there is no end-to-end sightline;
     - the middle is a round two-storey ATRIUM (centre 56,40, radius 13), open to the sky, an overgrown dead tree in a
       raised planter, a ring balcony (r 10-13) at 4.5 all the way round and stairs up from the floor on each side;
     - a slab of roof has fallen diagonally across each spawn-side section: a ramp from the floor to the south balcony
       that you can also walk under at its high end;
     - a two-storey DEPARTMENT STORE on each side (x 26-43, z 18.3-36) with an open void in the middle: in from the
       concourse, the north balcony, its upper floor (which is the north balcony of the inner section) and from the
       car park through the breach where a car went through the front; upper windows look onto the car park;
     - a two-level CAR PARK deck in each half of the lot (x 28-44, z 2-15, deck 3.2) with a ramp, stairs and parking
       under it. Bomb site A is on the east deck. Angled parking rows, burnt-out cars and a bus in the open lot;
     - a SERVICE CORRIDOR behind the south shops (z 56.5-59.5) from the spawn back strip and the dock door to the
       centre hall, with back stairs up to the south balcony.
   Heights: ground 0, car park deck 3.2, dock 1.2, balconies / ring / store upper floor 4.5, roof 9. */
const MALLPAL={C:MC,M:M2};
/* on High the floor stains become soft, textured patches (c18 hqMall); elsewhere they stay simple flats */
let MALL_PATCH=[];const mPatch=(a,x0,z0,x1,z1,y,c)=>{if(typeof hqOn==='function'&&hqOn())MALL_PATCH.push({x:(x0+x1)/2,z:(z0+z1)/2,r:Math.max(Math.abs(x1-x0),Math.abs(z1-z0))/2,y,c});else flat(a,x0,z0,x1,z1,y,c)};
function genMall3(){const UL=gUltra();if(typeof MALL_WRECKS!=='undefined')MALL_WRECKS=[];U_SEED=5353;if(UL)uDecLoad();MALL_PATCH=[];MAP=58;seed=5353;PS=5353;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,56,40),{X,Z,V,SL,ROOM}=K,glow=UL?mallUGlow(a,g,K.glow,X,Z):K.glow,PL=UL?mallUPal():MALLPAL,RAIL=UL?(x0,z0,x1,z1,y,h,c)=>K.RAIL(x0,z0,x1,z1,y,h,c===PL.C.trim?PL.C.rail:c):K.RAIL,NOV=()=>{},RB=UL?(a_,x,y,z,sx,sy,sz,c,ct,ry)=>mallUChunk(a,x,y,z,sx,sy,sz,ry||0):box,RS=UL?(a_,x,y,z,sx,sy,sz,c,ct,ry)=>{rotSolid([],x,y,z,sx,sy,sz,c,ct,ry);mallUChunk(a,x,y,z,sx,sy,sz,ry)}:rotSolid,S=UL?(x0,z0,x1,z1,y0,y1,c,ct)=>{if(c===PL.C.rack){SC(x0,z0,x1,z1,y0,y1);mallUShelf(a,X(x0),Z(z0),X(x1),Z(z1),y0,y1);return}K.S(x0,z0,x1,z1,y0,y1,c,ct);if(c===PL.M.col&&y0===0)mallUCol(a,X(x0),Z(z0),X(x1),Z(z1),y1)}:K.S,ST=UL?(x0,z0,x1,z1,y0,y1,dir,c,ct)=>{K.ST(x0,z0,x1,z1,y0,y1,dir,c,ct);mallUStair(a,X(x0),X(x1),Z(z0),Z(z1),y0,y1,dir,z0===31&&y1===4.5)}:K.ST,SC=(x0,z0,x1,z1,y0,y1)=>solid([],X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,PL.C.trim,PL.C.trim),UM=UL?(c,m)=>{const k=c.join()+'|'+m;if(!PL.U[k]){PL.U[k]=c.slice();MATMAP.set(PL.U[k],m)}return PL.U[k]}:c=>c,W=112,B=4.5,RF=9,CX=56,CZ=40;
  const mx=x=>W-x,md=d=>d==='e'?'w':d==='w'?'e':d;
  const S2=(x0,z0,x1,z1,y0,y1,c,ct)=>{S(x0,z0,x1,z1,y0,y1,c,ct);S(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const V2=(x0,z0,x1,z1,y0,y1,c,ct)=>{V(x0,z0,x1,z1,y0,y1,c,ct);V(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const ST2=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>{ST(x0,z0,x1,z1,y0,y1,dir,c,ct);ST(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,ct)};
  const RAIL2=(x0,z0,x1,z1,y,h,c)=>{RAIL(x0,z0,x1,z1,y,h,c);RAIL(mx(x1),z0,mx(x0),z1,y,h,c)};
  /* the balcony rails are glass on every preset (d43_glass.js): the collider is the box it always was */
  const GR=(x0,z0,x1,z1,y)=>{SC(x0,z0,x1,z1,y,y+1);glassRun(a,X(x0),Z(z0),X(x1),Z(z1),y,PL.C.rail||PL.C.trim,UL?53:0)},GR2=(x0,z0,x1,z1,y)=>{GR(x0,z0,x1,z1,y);GR(mx(x1),z0,mx(x0),z1,y)};
  const ROOM2=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{ROOM(x0,z0,x1,z1,y0,y1,doors,c,t);ROOM(mx(x1),z0,mx(x0),z1,y0,y1,doors.map(([s,cc,w,b,h])=>[md(s),s==='n'||s==='s'?mx(cc):cc,w,b,h]),c,t)};
  const F2=(x0,z0,x1,z1,y,c)=>{flat(a,X(x0),Z(z0),X(x1),Z(z1),y,c);flat(a,X(mx(x1)),Z(z0),X(mx(x0)),Z(z1),y,c)};
  const both=f=>{f(x=>x,false);f(mx,true)};
  const C=PL.C,M2=PL.M,{FL,FL2,DIRT,SHUT,SHUT2,GRAF}=M2;let fi=0;
  const signs=[C.shopA,C.shopB,C.shopC,C.shopD,C.shopE];
  /* a straight ramp: invisible 0.2 m steps under a sloped face */
  const RAMP=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{const n=Math.max(2,Math.round((y1-y0)/.2)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,dd=L/n;
    for(let k=0;k<n;k++){let sx0=x0,sx1=x1,sz0=z0,sz1=z1;if(dir==='e'){sx0=x0+dd*k;sx1=sx0+dd}else if(dir==='w'){sx1=x1-dd*k;sx0=sx1-dd}else if(dir==='s'){sz0=z0+dd*k;sz1=sz0+dd}else{sz1=z1-dd*k;sz0=sz1-dd}
      COLL.push({x0:X(sx0),x1:X(sx1),y0:y0,y1:y0+rise*(k+1),z0:Z(sz0),z1:Z(sz1),stair:along?3:2})}
    const lo=y0+rise*.5,hi=y1+.02,h=(px,pz)=>{const t=dir==='e'?(px-x0)/(x1-x0):dir==='w'?(x1-px)/(x1-x0):dir==='s'?(pz-z0)/(z1-z0):(z1-pz)/(z1-z0);return lo+(hi-lo)*t};
    const Q=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];prismFaces(a,Q.map(([px,pz])=>[X(px),y0-.02,Z(pz)]),Q.map(([px,pz])=>[X(px),Math.max(y0+.01,h(px,pz)),Z(pz)]),[side,side,side,side],c)};
  const RAMP2=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{RAMP(x0,z0,x1,z1,y0,y1,dir,c,side);RAMP(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,side)};
  /* the fallen roof slab: a diagonal ramp from (sx,sz) on the floor up to (ex,ez) at height y1, w wide. Its walking
     surface is many small steps; where it is high enough to stand under, only a slab's thickness is solid */
  const DRAMP=(sx,sz,ex,ez,w,y1)=>{const L=Math.hypot(ex-sx,ez-sz),ux=(ex-sx)/L,uz=(ez-sz)/L,px=-uz,pz=ux,T=.35,cell=.3;
    const H=t=>y1*Math.max(0,Math.min(1,t));const x0=Math.min(sx,ex)-w,x1=Math.max(sx,ex)+w,z0=Math.min(sz,ez)-w,z1=Math.max(sz,ez)+w;
    for(let x=x0;x<x1;x+=cell)for(let z=z0;z<z1;z+=cell){const cx=x+cell/2,cz=z+cell/2,t=((cx-sx)*ux+(cz-sz)*uz)/L,o=(cx-sx)*px+(cz-sz)*pz;if(t<0||t>1.02||Math.abs(o)>w/2)continue;
      if(Math.abs(o)>w/2-.03)continue;/* (was w/2-.2: the outer 20-30 cm of the slab you can see had nothing under it) */const top=H(t)+.02,bot=top>2.3?top-T:0;const cb={x0:X(x),x1:X(x+cell),y0:bot,y1:top,z0:Z(z),z1:Z(z+cell),stair:3};if(Math.abs(o)>w/2-.2)cb.hqx=1;COLL.push(cb)}
    /* what you see: the slab broke in three as it came down. Each piece rolls a little to one side and sags a few cm,
       the cracks between them show rebar, the edges are chewed off in chunks. The low end rests on rubble to the floor
       (that part blocks to the floor); the high end is only the slab, so you can walk under it. */
    const pieces=[[0,.33,.05,0],[.36,.645,-.055,-.06],[.675,1,.045,-.025]],hw=w/2;
    const W=(t,o,roll,sag,dy)=>[X(sx+ux*L*t+px*o),H(t)+o*roll+sag+dy,Z(sz+uz*L*t+pz*o)];
    for(const[ta,tb,roll,sag]of pieces){const n=8;for(let k=0;k<n;k++){const t0=ta+(tb-ta)*k/n,t1=ta+(tb-ta)*(k+1)/n,lo=(t,o)=>H(t)+.02>2.3?H(t)+o*roll+sag-T:-.05;
        /* a jagged outline: the corners of each little segment pull in by a random amount */
        const e0=hw-PR(0,.32),e1=hw-PR(0,.32),f0=hw-PR(0,.32),f1=hw-PR(0,.32);
        const Tq=[W(t0,-e0,roll,sag,.02),W(t1,-e1,roll,sag,.02),W(t1,f1,roll,sag,.02),W(t0,f0,roll,sag,.02)],Bq=Tq.map((p,i)=>[p[0],lo(i===1||i===2?t1:t0,i<2?-1:1),p[2]]);
        prismFaces(a,Bq,Tq,[C.conc2,C.conc2,C.conc2,C.conc2],C.trim)}
      /* cracks across the surface */
      for(let k=0;k<3;k++){const t=PR(ta+.04,tb-.04),dt=PR(-.03,.03);let prev=W(t,-hw+.2,roll,sag,.03);for(let j=1;j<=4;j++){const o=-hw+.2+(w-.4)*j/4,q=W(t+dt*j/4+PR(-.008,.008),o,roll,sag,.03);beam(a,prev,q,.035,[.1,.1,.1]);prev=q}}
      /* chunks broken off along the edges, lying against the slab */
      for(let k=0;k<3;k++){const t=PR(ta+.03,tb-.03),side=PR(0,1)<.5?-1:1,p=W(t,side*(hw+.12),roll,sag,0),s2=PR(.25,.45);if(H(t)>2.3)continue;RB(a,p[0],Math.max(0,p[1]-s2*.8),p[2],s2,s2,s2*PR(.7,1.2),C.conc2,C.trim,PR(0,3))}}
    /* rebar across each crack and out of the torn top end */
    for(const tc of[.345,.66])for(let k=0;k<9;k++){const o=-hw+w*(k+.5)/9,p0=W(tc-.02,o,0,0,-.1),p1=W(tc+.02,o,0,-.04,-.1);beam(a,p0,[p1[0]+PR(-.08,.08),p1[1]+PR(-.05,.08),p1[2]+PR(-.08,.08)],.025,[.32,.2,.12])}
    for(let k=0;k<8;k++){const o=-hw+w*(k+.5)/8,p=W(1,o,.025,-.015,-.15);beam(a,p,[p[0]+ux*PR(.3,.8)+PR(-.15,.15),p[1]+PR(.1,.5),p[2]+uz*PR(.3,.8)+PR(-.15,.15)],.025,[.32,.2,.12])}
    /* the ceiling grid it pulled down, still hanging off the high end */
    {const p=W(.9,-hw*.6,0,0,-.4),q=W(.9,hw*.6,0,0,-.4);beam(a,p,q,.04,[.7,.7,.68]);for(const o of[-.5,0,.5]){const r=W(.9,o*hw,0,0,-.4);beam(a,r,[r[0]-ux*.3,r[1]-1.1-PR(0,.5),r[2]-uz*.3],.03,[.7,.7,.68])}
      for(let k=0;k<3;k++){const r=W(.86,PR(-hw,hw)*.6,0,0,-.4);box(a,r[0],r[1]-.6-PR(0,.4),r[2],.6,.02,.6,[.82,.8,.76],null,PR(0,3))}}
    /* a heap of rubble round the foot, and dust down the slab */
    for(let k=0;k<9;k++){const o=PR(-hw-.6,hw+.6),b=PR(-.9,.15),x=sx+ux*b+px*o,z=sz+uz*b+pz*o,s2=PR(.2,.5);RB(a,X(x),0,Z(z),s2*PR(.8,1.4),s2*PR(.4,.8),s2,prnd()<.5?C.conc2:C.trim,null,PR(0,3))}
    /* the hole it came out of: a ragged edge of slab and rebar hanging round the opening */
    {const hx0=Math.min(sx,ex)-1.6,hx1=Math.max(sx,ex)+1.6,hz0=Math.min(sz,ez)-2.2,hz1=Math.max(sz,ez)+1.6;}};
  /* a rotated wall/rail piece (collision approximated in chunks) */
  const RW=(x,z,len,th,y0,y1,ry,c,ct)=>rotSolid(a,X(x),y0,Z(z),th,y1-y0,len,c,ct||c,ry),RWc=(x,z,len,th,y0,y1,ry,c,ct)=>rotSolid([],X(x),y0,Z(z),th,y1-y0,len,c,ct||c,ry);

  /* ---- ground ---- */
  if(UL){flat(a,-260,-260,260,260,-.2,M2.out);MALL_GC=[C.asph,M2.dock]}/* (Ultra draws the car park and the dock as relief, in mallUDress) */else{flat(a,-260,-260,260,260,-.02,M2.out);flat(a,X(0),Z(0),X(W),Z(18),.005,C.asph);flat(a,X(0),Z(62),X(W),Z(80),.005,M2.dock)}
  {/* Ultra: the floor is its own material (50: tiles, silt, damp, puddles); its 4 m joint strips are drawn by the shader instead */
  flat(a,X(0),Z(18),X(W),Z(62),.006,FL);for(let x=10;x<102;x+=4)if(!UL)flat(a,X(x),Z(18),X(x+.06),Z(62),.01,FL2);for(let z=18;z<62;z+=4)if(!UL)flat(a,X(10),Z(z),X(102),Z(z+.06),.01,FL2);}
  for(let k=0;k<26;k++){const x=PR(12,100),z=PR(28,52);mPatch(a,X(x),Z(z),X(x+PR(1,3)),Z(z+PR(1,3)),.0145,DIRT)}
  /* parking bays: angled rows in the open lot */
  both(m=>{for(let k=0;k<4;k++){const x=3+k*4.2;strip(a,X(m(x)),Z(2.4),X(m(x+2.2)),Z(6.6),.1,.012,[.8,.8,.75]);strip(a,X(m(x)),Z(15.6),X(m(x+2.2)),Z(11.4),.1,.012,[.8,.8,.75])}});

  /* ======== the mall shell ======== */
  const wallX=(z0,z1,x0,x1,y0,y1,gaps,c)=>{let x=x0;for(const[g0,g1]of[...gaps].sort((p,q)=>p[0]-q[0])){if(g0>x)S(x,z0,g0,z1,y0,y1,c);x=Math.max(x,g1)}if(x<x1)S(x,z0,x1,z1,y0,y1,c)};
  const mg=G=>[...G,...G.filter(([p,q])=>q<=56).map(([p,q])=>[mx(q),mx(p)])];
  /* north facade: shop door, the store breach, the centre hall; the store's upper windows */
  wallX(18,18.3,10,102,0,4.2,mg([[16,19],[34,39.5],[52,56]]),M2.brk);
  wallX(18,18.3,10,102,4.2,5.2,[],M2.clad);wallX(18,18.3,10,102,5.2,6.8,mg([[28,41]]),M2.clad);wallX(18,18.3,10,102,6.8,RF,[],M2.clad);
  /* the store's upper windows: five glazed bays in a frame; two panes still in, three smashed out with shards round the edges */
  both(m=>{const L=(x0,x1)=>[Math.min(m(x0),m(x1)),Math.max(m(x0),m(x1))];
    for(let k=0;k<=5;k++){const x=28+k*2.6,[p,q]=L(x-.07,x+.07);S(p,17.95,q,18.35,5.2,6.8,C.trim,C.trim)}
    {const[p,q]=L(28,41);S(p,17.93,q,18.42,5.05,5.215,C.trim,C.trim);V(p,17.93,q,18.37,6.79,6.92,C.trim)}
    for(let k=0;k<5;k++){const x0=28+k*2.6+.07,x1=x0+2.46,[p,q]=L(x0,x1);
      if(k===0||k===3)S(p,18.13,q,18.19,5.2,6.8,C.glass,C.glass);
      else{for(let u=x0+.05;u<x1-.1;u+=PR(.18,.34)){const w=PR(.1,.26),[a0,a1]=L(u,u+w);V(a0,18.14,a1,18.18,5.2,5.2+PR(.06,.34),C.glass);if(PR(0,1)<.6){const[b0,b1]=L(u+.04,u+.04+PR(.08,.2));V(b0,18.14,b1,18.18,6.8-PR(.05,.28),6.8,C.glass)}}}}});
  /* south facade: the service door and the centre hall */
  wallX(61.7,62,10,102,0,4.2,mg([[18,21],[52,56]]),M2.brk);S(10,61.7,102,62,4.2,RF,M2.clad);
  /* end walls: the entrance opening (z 30-44) and a service door (z 56.5-59.5) */
  for(const[x0,x1]of[[10,10.3],[101.7,102]]){S(x0,18.3,x1,30,0,RF,C.wall2);S(x0,30,x1,44,5,RF,C.wall2);S(x0,44,x1,56.5,0,RF,C.wall2);S(x0,56.5,x1,59.5,3,RF,C.wall2);S(x0,59.5,x1,61.7,0,RF,C.wall2)}
  /* roof: open over the atrium, fallen in over each spawn-side section */
  SL(10,18,102,62,RF+.3,[[43,27,69,53],[12,32,23,43],[89,32,100,43]],C.trim,C.trim);

  /* the ragged rim of the holes where the roof fell in: torn slab pieces hanging, rebar */
  for(const[h0,h1,v0,v1]of[[12,23,32,43],[89,100,32,43]]){for(let k=0;k<26;k++){const side=k%4,u=PR(0,1);let x,z,nx=0,nz=0;if(side===0){x=h0+(h1-h0)*u;z=v0;nz=1}else if(side===1){x=h0+(h1-h0)*u;z=v1;nz=-1}else if(side===2){x=h0;z=v0+(v1-v0)*u;nx=1}else{x=h1;z=v0+(v1-v0)*u;nx=-1}
      if(k%3===0)rotSolid(a,X(x+nx*.25),RF-.35,Z(z+nz*.25),PR(.4,.9),.3,PR(.5,1),C.trim,C.trim,PR(-.3,.3));
      else beam(a,[X(x),RF+.1,Z(z)],[X(x+nx*PR(.3,.7)),RF-PR(.3,1.2),Z(z+nz*PR(.3,.7))],.025,[.32,.2,.12])}}
  /* ======== spawn-side sections (x 10-26, z 28-44) ======== */
  const shutter=(x0,x1,z,dz)=>{V(x0+.15,z-.04,x1-.15,z+.04,0,4,SHUT);for(let y=.3;y<4;y+=.32)V(x0+.15,z-.07,x1-.15,z+.07,y,y+.05,SHUT2);
    const gc=GRAF[Math.floor(PR(0,4))];(UL?NOV:V)(x0+PR(.6,1.6),z-.09,x0+PR(2.6,3.4),z+.09,PR(.4,.9),PR(1.4,2.2),gc);V(x0+.3,z-.06,x1-.3,z+.06,4,4.2,C.trim);
    for(let k=0;k<2;k++){const x=PR(x0+.4,x1-1.2),pw=PR(.5,.8),py0=PR(1,1.6),py1=PR(1.9,2.5);V(x,z+dz*(.1+k*.014)-.03,x+pw,z+dz*(.1+k*.014)+.03,py0,py1,[[.9,.85,.7],[.85,.3,.2],[.25,.45,.8],[.95,.8,.2]][k%4]);
      /* Ultra: the notices are printed */if(UL){const wd=pw*.84;uDecal(a,[X(x+pw/2),py0+(py1-py0)*.72,Z(z+dz*(.13+k*.014))],null,[0,1,0],[0,0,dz],wd,wd/4.4,UDEC.R.shop(11),k?0:1);for(let j=0;j<3;j++)uDecal(a,[X(x+pw/2),py0+(py1-py0)*(.46-.13*j),Z(z+dz*(.13+k*.014))],null,[0,1,0],[0,0,dz],wd*.9,.035,UDEC.R.line(),k?0:1)}}};
  const closed=(x0,z0,x1,z1,face,fz)=>{S2(x0,z0,x1,z1,0,4.2,M2.fac[fi++%6],C.trim);both(m=>{const p=Math.min(m(x0),m(x1)),q=Math.max(m(x0),m(x1));shutter(p,q,fz,face);if(UL)mallUFront(a,X(p),X(q),Z(face>0?z1:z0),Z(fz),face)})};
  closed(10.3,18.3,14,28,1,28.1);closed(22,18.3,26,28,1,28.1);
  closed(10.3,44,14.5,56.5,-1,43.9);closed(21.5,44,26,56.5,-1,43.9);
  /* open shop north (x 14-22): clothes; door out to the car park */
  S2(14,18.3,22,28,4.2,4.5,C.trim,C.trim);V2(14.6,27.9,21.4,28.1,3.5,4.15,C.shopA);for(let x=14.8;x<21.2;x+=.9)if(!UL)V2(x,27.85,x+.5,28.15,3.6,4.05,[.12,.12,.12]);
  both((m,f)=>{const R0=(x,z,ry)=>{if(UL){rotSolid([],X(m(x)),0,Z(z),2.6,1.5,.5,C.rack,C.rack,f?-ry:ry);mallURack(a,X(m(x)),Z(z),f?-ry:ry);return}rotSolid(a,X(m(x)),0,Z(z),2.6,1.5,.5,C.rack,C.rack,f?-ry:ry);for(let k=0;k<5;k++)box(a,X(m(x))+(Math.cos(f?-ry:ry)*(k-2)*.5),.5,Z(z)-(Math.sin(f?-ry:ry)*(k-2)*.5),.45,.95,.08,signs[k%5].map(v=>v*.8),null,f?-ry:ry)};
    R0(16,23,Math.PI/2);R0(20,23.6,Math.PI/2+.4);S(Math.min(m(14.4),m(15.6)),20.5,Math.max(m(14.4),m(15.6)),24,0,1.1,C.ctr||C.trim,C.ctrT||C.wall);
    if(UL)uMannequin(a,X(m(18.2)),0,Z(26.2),f?2.2:.9);else ncyl(a,[X(m(18.2)),0,Z(26.2)],[X(m(18.2)),1.75,Z(26.2)],.22,.18,[.85,.82,.78],8);COLL.push({x0:X(m(18.2))-.22,x1:X(m(18.2))+.22,y0:0,y1:1.75,z0:Z(26.2)-.22,z1:Z(26.2)+.22})});
  /* open shop south (x 14.5-21.5): pharmacy; back door into the service corridor */
  S2(14.5,44,21.5,56.5,4.2,4.5,C.trim,C.trim);V2(15,43.9,21,44.1,3.5,4.15,C.shopD);
  S2(14.5,56.2,16.5,56.5,0,4.2,M2.rend);S2(19.5,56.2,21.5,56.5,0,4.2,M2.rend);S2(16.5,56.2,19.5,56.5,3,4.2,M2.rend);
  both(m=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    S1(15,47,16.2,51,0,1.1,C.ctr||C.trim,C.ctrT||C.wall);S1(17.6,48,18.2,53.5,0,1.8,C.rack);S1(19.7,48,20.3,53.5,0,1.8,C.rack);for(let k=0;k<4;k++)V(Math.min(m(17.65),m(18.15)),48.3+k*1.3,Math.max(m(17.85),m(18.35)),49+k*1.3,1.8,2,signs[k%5])});
  /* balconies over both sides, with columns and a back wall above them */
  S2(10.3,28,26,31,B-.3,B,C.floor,C.tile);S2(10.3,41,26,44,B-.3,B,C.floor,C.tile);S2(23,44,26,47,B-.3,B,C.floor,C.tile);
  S2(10.3,27.8,26,28,B,RF,M2.rend);S2(10.3,44,22.8,44.2,B,RF,M2.rend);S2(22.8,44,23,50,B,RF,M2.rend);
  for(const x of[16,22])S2(x-.3,30.4,x+.3,31,0,B-.3,M2.col);for(const x of[14,25])S2(x-.3,41,x+.3,41.6,0,B-.3,M2.col);
  /* the dead escalator up to the north balcony: rises west, landing by the end wall */
  ST2(13,31,23,33.4,0,B,'w',C.trim,[.3,.3,.32]);S2(10.3,31,13,33.4,B-.3,B,C.floor,C.tile);GR2(10.3,33.25,13,33.4,B);
  both(m=>{for(const z of[30.95,33.45])beam(a,[X(m(23)),.9,Z(z)],[X(m(13)),B+.9,Z(z)],.08,[.6,.62,.65])});
  GR2(13,30.85,26,31,B);GR2(10.3,41,19,41.15,B);GR2(21.25,41,26,41.15,B);/* (starts at 21.25, not 22: the fallen slab meets the balcony at an angle and left a sliver beside it to drop through) */
  /* the fallen roof: a ramp from the floor up to the south balcony, across the section */
  DRAMP(12.4,35.2,20.5,41.4,2.6,B);DRAMP(mx(12.4),35.2,mx(20.5),41.4,2.6,B);
  /* the kiosk on the jog, and a rubble pile at the ramp's foot */
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    if(UL){const p=Math.min(m(23.2),m(27)),q=Math.max(m(23.2),m(27));SC(p,38.6,q,41.8,0,1.2);mallUKiosk(a,X(p),Z(38.6),X(q),Z(41.8))}else{S1(23.2,38.6,27,41.8,0,1.2,C.shopB,C.trim);V(Math.min(m(23.4),m(26.8)),38.8,Math.max(m(23.4),m(26.8)),41.6,2.3,2.5,C.shopB);for(const x of[23.5,26.7])V(Math.min(m(x-.08),m(x+.08)),38.8,Math.max(m(x-.08),m(x+.08)),38.95,1.2,2.3,C.trim)}
    for(let k=0;k<5;k++)RS(a,X(m(PR(16.5,19))),0,Z(PR(33.5,35)),PR(.6,1.2),PR(.3,.7),PR(.6,1.1),C.conc2,C.conc,PR(0,3))});

  /* ======== the department stores (x 26-43, z 18.3-36) ======== */
  ROOM2(26,18.3,43,36,0,4.2,[['w',34.5,3,0,2.8],['s',30,3,0,2.8],['s',39,3,0,2.8],['n',34.5,17.4,0,4.2]],M2.rend);
  ROOM2(26,18.3,43,36,B,RF,[['w',29.5,2.6,B,2.6],['s',34.5,17.4,B,RF-B],['n',34.5,17.4,B,RF-B]],M2.rend);
  /* upper floor: the north half, galleries down each side, and the front overhang that is the inner section's north balcony */
  S2(26.3,18.3,42.7,26.8,B-.3,B,C.floor,C.tile);S2(26.3,26.8,29,36,B-.3,B,C.floor,C.tile);S2(40,26.8,42.7,36,B-.3,B,C.floor,C.tile);
  S2(26,36,46,39,B-.3,B,C.floor,C.tile);
  GR2(29,26.8,33,26.95,B);GR2(36,26.8,40,26.95,B);GR2(29,26.95,29.15,36,B);GR2(39.85,26.95,40,36,B);GR2(29,35.85,40,36,B);
  GR2(26,38.85,45,39,B);GR2(26,36,26.15,38.85,B);
  for(const x of[30,36,42])S2(x-.3,38.4,x+.3,39,0,B-.3,M2.col);
  /* stairs up through the void */
  ST2(33,26.8,36,33.5,0,B,'n',C.trim,C.floor);
  /* big sign over the front */
  V2(30.5,36,38.5,36.12,2.9,4,C.shopA);for(let x=31;x<38;x+=1.1)if(!UL)V2(x,36.05,x+.7,36.2,3.1,3.8,[.12,.12,.12]);
  /* ground floor stock: rack rows, a perfume counter, mannequins; the car through the front */
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    for(const[x,z]of[[28.5,22],[31,22],[28.5,30.5],[31.5,31]])S1(x-.3,z-1.6,x+.3,z+1.6,0,1.5,C.rack);
    S1(37.5,28.5,41,30,0,1.1,C.ctr||C.trim,C.ctrT||C.wall);S1(39.5,22,41.5,25,0,1.2,UL?C.ctrK:C.shopE,UL?C.ctrT:C.trim);
    for(const[x,z]of[[37,31.5],[38.6,33.5],[30,25.6]]){if(UL)uMannequin(a,X(m(x)),0,Z(z),x*1.7+(f?1:0));else ncyl(a,[X(m(x)),0,Z(z)],[X(m(x)),1.75,Z(z)],.22,.18,[.85,.82,.78],8);COLL.push({x0:X(m(x))-.22,x1:X(m(x))+.22,y0:0,y1:1.75,z0:Z(z)-.22,z1:Z(z)+.22})}
    /* upstairs: beds and sofas on the north half, racks on the galleries */
    for(const[x,z]of[[28.5,21],[32,21.5],[38,22],[41,20.5]]){if(UL){const p=Math.min(m(x-.9),m(x+.9)),q=Math.max(m(x-.9),m(x+.9));SC(p,z-.8,q,z+.8,B,B+.55);mallUBed(a,X(p),Z(z-.8),X(q),Z(z+.8),B)}else S1(x-.9,z-.8,x+.9,z+.8,B,B+.55,[.42,.32,.3],[.6,.56,.5])}
    S1(36.8,24,40.4,24.9,B,B+1.4,C.rack);S1(26.4,32.4,27.1,35.4,B,B+1.5,C.rack);S1(41.9,32.4,42.6,35.4,B,B+1.5,C.rack);
    /* the car: nose through the shopfront, rubble round it */
    const cx=m(38.6),ry=f?-.45:.45;rotSolid(UL?[]:a,X(cx),0,Z(17.4),1.9,1.25,4.3,C.car2,C.car2.map(v=>v*.85),ry);if(UL)uCar(a,X(cx),0,Z(17.4),ry,C.car2,false);else box(a,X(cx),1.25,Z(17.4),1.6,.55,2.3,C.dark,null,ry);
    for(let k=0;k<6;k++)rotSolid(a,X(m(PR(34.4,36))),0,Z(PR(18.6,20.2)),PR(.5,1),PR(.15,.35),PR(.5,.9),M2.brk,M2.brk,PR(0,3))});

  /* ======== inner sections (x 26-43, z 36-50) ======== */
  closed(26,50,30,56.5,-1,49.9);closed(37,50,43,56.5,-1,49.9);
  /* open shop (x 30-37): sports; back door into the service corridor */
  S2(30,50,37,56.5,4.2,4.5,C.trim,C.trim);V2(30.5,49.9,36.5,50.1,3.5,4.15,C.shopB);S2(30,56.2,32,56.5,0,4.2,M2.rend);S2(35,56.2,37,56.5,0,4.2,M2.rend);S2(32,56.2,35,56.5,3,4.2,M2.rend);
  both(m=>{const S1=(x0,z0,x1,z1,y0,y1,c)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c);
    S1(31.6,52,32.2,55,0,1.7,C.rack);S1(34.6,52,35.2,55,0,1.7,C.rack);for(const x of[31.9,34.9])for(let k=0;k<4;k++)V(Math.min(m(x-.4),m(x+.4)),52.2+k*.7,Math.max(m(x-.4),m(x+.4)),52.7+k*.7,1.7,1.95,signs[k%5])});
  /* the south balcony, its back wall, and the service passage over the shops */
  S2(23,47,46,50,B-.3,B,C.floor,C.tile);S2(23,50,40,50.2,B,RF,M2.rend);
  GR2(26,47,45,47.15,B);for(const x of[30,36,42])S2(x-.3,47,x+.3,47.6,0,B-.3,M2.col);
  /* the fallen sign and a planter in the middle of the section */
  both((m,f)=>{if(UL){rotSolid([],X(m(34)),0,Z(43.2),.4,.9,4.6,C.shopC,C.shopC,f?-1.25:1.25);mallUFallenSign(a,X(m(34)),Z(43.2),f?-1.25:1.25)}else rotSolid(a,X(m(34)),0,Z(43.2),.4,.9,4.6,C.shopC,C.shopC,f?-1.25:1.25);for(let k=0;k<4;k++)if(!UL)box(a,X(m(32.6+k*.95)),.9,Z(43.2+(k-1.5)*.3*(f?-1:1)),.6,.04,.5,[.12,.12,.12],null,f?-1.25:1.25);
    const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);if(UL){SC(Math.min(m(39.5),m(41.5)),41.5,Math.max(m(39.5),m(41.5)),43.5,0,.9);mallUPlanterTree(a,X(m(40.5)),Z(42.5))}else S1(39.5,41.5,41.5,43.5,0,.9,C.conc2,C.plant);
    const SA=UL?[]:a;beam(SA,[X(m(40.5)),.9,Z(42.5)],[X(m(40.7)),4.2,Z(42.3)],.16,[.4,.33,.25]);for(let k=0;k<6;k++){const t=k/6*6.28;beam(SA,[X(m(40.7)),4.2,Z(42.3)],[X(m(40.7))+Math.cos(t)*1.4,3.5,Z(42.3)+Math.sin(t)*1.4],.07,[.45,.38,.22])}
    if(UL){const p=Math.min(m(28),m(30.5)),q=Math.max(m(28),m(30.5));SC(p,46,q,46.6,0,.42);mallUBench(a,X((p+q)/2),0,Z(46.3),q-p,.42,.6,0)}else S1(28,46,30.5,46.6,0,.42,C.seat,C.trim)});

  /* ======== the atrium (centre 56,40, radius 13) ======== */
  const P=(r,t)=>[CX+r*Math.cos(t),CZ+r*Math.sin(t)],dg=Math.PI/180;
  /* outer walls on the arcs between the openings (west and east into the inner sections, north and south halls) */
  for(const[a0,a1]of[[50,72],[108,130],[198,252],[288,342]]){const n=Math.ceil((a1-a0)/8);for(let k=0;k<n;k++){const t0=(a0+(a1-a0)*k/n)*dg,t1=(a0+(a1-a0)*(k+1)/n)*dg,tm=(t0+t1)/2,[x,z]=P(13.15,tm),len=2*13.15*Math.sin((t1-t0)/2)+.16;
    (UL?RWc:RW)(x,z,len,.3,0,RF,Math.atan2(-Math.sin(tm),Math.cos(tm)),M2.fac[k%6],C.trim)}}
  if(UL)mallUAtrium(a,[[50,72],[108,130],[198,252],[288,342]]);
  /* corner blocks behind the arcs, and the centre halls' side walls */
  S2(43,18.3,52,27.5,0,RF,C.wall2);S2(43,50,47.5,56.5,0,RF,C.wall2);S2(47.5,52.6,52,56.5,0,RF,C.wall2);
  S2(52,18.3,52.3,27.6,0,RF,C.wall2);S2(52,52.4,52.3,56.5,0,RF,C.wall2);S2(52,59.5,52.3,61.7,0,RF,C.wall2);
  /* the ring balcony: smooth to look at, solid in strips along x for collision */
  for(let k=0;k<48;k++){const t0=k/48*6.283,t1=(k+1)/48*6.283,q=[P(10,t0),P(13.1,t0),P(13.1,t1),P(10,t1)];
    prismFaces(a,q.map(([x,z])=>[X(x),B-.3,Z(z)]),q.map(([x,z])=>[X(x),B-.008,Z(z)]),[C.trim,C.trim,C.trim,C.trim],C.floor)}/* 8 mm under the slabs that join it, so they never flicker */
  for(let z=26.9;z<53.1;z+=.5){const zc=z+.25,dz=zc-CZ;if(Math.abs(dz)>=13.1)continue;const xo=Math.sqrt(13.1*13.1-dz*dz);
    const iv=Math.abs(dz)<10?[[CX-xo,CX-Math.sqrt(100-dz*dz)],[CX+Math.sqrt(100-dz*dz),CX+xo]]:[[CX-xo,CX+xo]];for(const[p,q]of iv)if(q-p>.05)COLL.push({x0:X(p),x1:X(q),y0:B-.3,y1:B-.008,z0:Z(z),z1:Z(z+.5)})}
  /* the south balcony ends square (x 46) where the ring curves away from it: the corner between the two was an open hole down to the
     ground floor. Filled with slab (every preset) */
  for(let z=48.4;z<49.99;z+=.2){const zb=Math.min(50,z+.2),xr=CX-Math.sqrt(13.1*13.1-(zb-CZ)*(zb-CZ))+.06;if(xr>46.02)S2(46,z,xr,zb,B-.29,B-.016,C.trim,C.floor)}
  /* columns under the ring all the way round, set against the atrium wall (or at the rim of an opening), with a
     bracket under the slab, so the ring is visibly held up */
  for(let k=0;k<16;k++){const t=(k+.5)/16*6.2832,[x,z]=P(12.65,t);if(Math.abs(x-48.5)<2&&z>32&&z<47||Math.abs(x-63.5)<2&&z>32&&z<47)continue;
    S(x-.3,z-.3,x+.3,z+.3,0,B-.3,M2.col);const[bx,bz]=P(11.4,t);beam(a,[X(x),B-1.6,Z(z)],[X(bx),B-.32,Z(bz)],.22,M2.col)}
  /* stairs up from the floor on each side, onto a landing that joins the ring */
  ST2(47.5,36.3,49.5,46,0,B,'n',C.trim,C.floor);S2(45,33,49.5,36.3,B-.3,B,C.floor,C.tile);GR2(49.35,33,49.5,36.3,B);GR2(46.2,36.15,47.5,36.3,B);COLL[COLL.length-1].hqx=COLL[COLL.length-2].hqx=1;/* closes the 0.9 m slot between the ring rail and the stair head, where you could step off the landing */
  /* rail round the inner edge, open where the landings meet it */
  for(let k=0;k<40;k++){const t0=k/40*6.283,t1=(k+1)/40*6.283,tm=(t0+t1)/2,[x,z]=P(10.05,tm);if((x>44.6&&x<49.9&&z>32.6&&z<36.7)||(x>62.1&&x<67.4&&z>32.6&&z<36.7))continue;
    const n0=COLL.length,len=2*10.05*Math.sin((t1-t0)/2),ry=Math.atan2(-Math.sin(tm),Math.cos(tm)),[xn,zn]=P(10.05,tm+6.283/40),gapN=(xn>44.6&&xn<49.9&&zn>32.6&&zn<36.7)||(xn>62.1&&xn<67.4&&zn>32.6&&zn<36.7);
    RWc(x,z,len+.05,.15,B,B+1,ry,C.trim);glassArc(a,X(x),Z(z),len,ry,B,C.rail||C.trim,UL?53:0,COLL.slice(n0),gapN?3:1)}
  /* the roof opening is round: fill the square hole's corners out from r 13.3 */
  for(let k=0;k<64;k++){const t0=k/64*6.2832,t1=(k+1)/64*6.2832,ro=t=>13/Math.max(Math.abs(Math.cos(t)),Math.abs(Math.sin(t)));if(ro(t0)<13.35&&ro(t1)<13.35)continue;
    const q=[P(13.3,t0),P(ro(t0)+.02,t0),P(ro(t1)+.02,t1),P(13.3,t1)];prismFaces(a,q.map(([x,z])=>[X(x),RF+.002,Z(z)]),q.map(([x,z])=>[X(x),RF+.298,Z(z)]),[C.trim,C.trim,C.trim,C.trim],C.trim)}
  /* roof edge round the opening */
  for(let k=0;k<32;k++){const t0=k/32*6.283,t1=(k+1)/32*6.283,tm=(t0+t1)/2,[x,z]=P(13.3,tm);rotSolid(a,X(x),RF-.4,Z(z),.5,.7,2*13.3*Math.sin((t1-t0)/2)+.1,C.trim,C.trim,Math.atan2(-Math.sin(tm),Math.cos(tm)))}
  /* the garden: a raised planter, the dead tree, benches, a toppled kiosk */
  {ncyl(a,[X(CX),0,Z(CZ)],[X(CX),.8,Z(CZ)],3.2,3.2,C.conc2,16);if(UL)mallUPlanterTop(a);else flat(a,X(CX-2.6),Z(CZ-2.6),X(CX+2.6),Z(CZ+2.6),.81,C.plant);COLL.push({x0:X(CX-2.9),x1:X(CX+2.9),y0:0,y1:.8,z0:Z(CZ-2.9),z1:Z(CZ+2.9)});
    const TA=UL?[]:a;if(UL)mallUTree(a);ncyl(TA,[X(CX),.8,Z(CZ)],[X(CX+.3),6.5,Z(CZ-.2)],.55,.3,[.34,.27,.2],9);COLL.push({x0:X(CX)-.5,x1:X(CX)+.5,y0:.8,y1:6.5,z0:Z(CZ)-.5,z1:Z(CZ)+.5});
    for(let k=0;k<7;k++){const t=k/7*6.28+.3,h=PR(3.6,6),L=PR(2.4,4.2),b0=[X(CX+.15),h,Z(CZ-.1)],b1=[b0[0]+Math.cos(t)*L,h+PR(.8,2.2),b0[2]+Math.sin(t)*L];beam(TA,b0,b1,.16,[.36,.29,.21]);
      for(let j=0;j<3;j++){const t2=t+PR(-.9,.9),L2=PR(.8,1.8);beam(TA,b1,[b1[0]+Math.cos(t2)*L2,b1[1]+PR(.2,1),b1[2]+Math.sin(t2)*L2],.07,[.38,.31,.23])}}}
  for(const[x,z,ry]of[[50.5,32.5,.5],[61.5,32.5,-.5],[52.2,48.6,-.4],[59.8,48.6,.4]]){rotSolid(UL?[]:a,X(x),0,Z(z),2.8,.42,.6,C.seat,C.trim,ry);if(UL)mallUBench(a,X(x),0,Z(z),2.8,.42,.6,ry)}
  for(const[xx,ry]of[[51.3,1.1],[mx(51.3),-1.1]]){rotSolid(UL?[]:a,X(xx),0,Z(35.2),2.2,1.1,1.6,C.shopE,C.trim,ry);if(UL)mallUPlanterBox(a,X(xx),0,Z(35.2),2.2,1.1,1.6,ry)}

  /* ======== service corridors (z 56.5-59.5) and the back stairs ======== */
  /* storage strip along the facade, with the passage out to the dock */
  S2(10.3,59.5,18,61.7,0,4.2,C.wall2);S2(21,59.5,52,61.7,0,4.2,C.wall2);ST2(18,59.5,21,61.7,0,1.2,'s',C.conc2,C.conc);
  /* ceiling, open over the back stairs; the stairs rise east to a landing, then the passage runs north over the shops */
  S2(10.3,56.5,30,59.5,4.2,4.5,C.trim,C.trim);S2(43,56.5,52,59.5,4.2,4.5,C.trim,C.trim);
  ST2(30,56.5,40,59.5,0,B,'e',C.trim,C.conc2);S2(40,50.2,43,59.5,B-.3,B,C.floor,C.tile);
  S2(39.7,50.2,40,56.5,B,RF,M2.rend);S2(43,56.5,43.3,59.5,B,RF,M2.rend);S2(30,59.5,43,59.8,B,RF,M2.rend);S2(30,56.2,39.7,56.5,B,RF,M2.rend);
  /* pipes and dead strip lights down the corridor */
  both(m=>{for(const z of[56.8,59.2])V(Math.min(m(10.5),m(52)),z-.06,Math.max(m(10.5),m(52)),z+.06,3.7,3.82,[.36,.37,.36]);for(let x=12;x<29;x+=5)V(Math.min(m(x),m(x+1.6)),57.9,Math.max(m(x),m(x+1.6)),58.1,4.1,4.2,[.7,.7,.68])});
  /* centre halls: stairs from the floor up to the dock in the south one */
  ST(52.3,59.3,59.7,61.7,0,1.2,'s',C.conc2,C.conc);

  /* ======== the entrance halls at each end: spawn ======== */
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct),V1=(x0,z0,x1,z1,y0,y1,c,ct)=>V(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    S1(0,28.3,.3,51.7,0,5,C.glass);for(let z=28.5;z<52;z+=3)V1(.3,z,.45,z+.15,0,5,C.trim);
    S1(0,28,3,28.3,0,5,C.wall2);S1(7,28,10,28.3,0,5,C.wall2);S1(3,28,7,28.3,3,5,C.wall2);
    S1(0,51.7,3,52,0,5,C.wall2);S1(7,51.7,10,52,0,5,C.wall2);S1(3,51.7,7,52,3,5,C.wall2);
    S1(0,28,10,52,5,5.3,C.trim,C.trim);V1(.4,39,1,41,1.2,2.6,C.shopA);V1(2,30,9,30.2,4.5,5,f?[.5,.15,.1]:[.12,.3,.5]);
    S1(4,45,7,48,0,1.1,C.ctr||C.trim,C.ctrT||C.wall)});

  /* ======== NORTH LANE: the car park ======== */
  /* two-level deck in each half: pillars, the deck at 3.2 with a parapet, a ramp up on the outer side, stairs on the inner side */
  S2(28,2,44,15,2.9,3.2,C.conc,C.conc2);for(const x of[28.3,36,43.7])for(const z of[2.3,8.5,14.7])S2(x-.3,z-.3,x+.3,z+.3,0,2.9,C.conc2);
  RAIL2(28,2,44,2.25,3.2,1,C.conc2);RAIL2(28,14.75,44,15,3.2,1,C.conc2);RAIL2(28,2.25,28.25,10.6,3.2,1,C.conc2);RAIL2(43.75,5,44,14.75,3.2,1,C.conc2);
  RAMP2(20,11,28,15,0,3.2,'e',C.asph,C.conc2);RAIL2(20,10.8,28,11,0,.1,C.conc2);
  ST2(44,5,46.5,12.4,0,3.2,'n',C.conc2,C.conc);S2(44,2,46.5,5,2.9,3.2,C.conc,C.conc2);RAIL2(46.35,2,46.5,5,3.2,1,C.conc2);RAIL2(44,1.85,46.5,2,3.2,1,C.conc2);
  for(let x=29;x<43;x+=2.6)F2(x,3,x+.1,7.5,3.21,[.8,.8,.75]);
  /* on the deck: two cars left behind and a barrier (cover round the A site in the east) */
  both((m,f)=>{const s=f?-1:1;for(const[x,z,ry,c]of[[30.6,5.6,.08,C.car1],[41.4,11.6,-.12,M2.burnt]]){rotSolid(UL?[]:a,X(m(x)),3.2,Z(z),1.9,1.25,4.3,c,c.map(v=>v*.85),ry*s);if(UL)uCar(a,X(m(x)),3.2,Z(z),ry*s,c,c===M2.burnt);else box(a,X(m(x)),4.45,Z(z),1.6,.55,2.3,c===M2.burnt?[.06,.06,.06]:C.dark,null,ry*s)}
    {const p=Math.min(m(33.5),m(36.5)),q=Math.max(m(33.5),m(36.5));if(UL){SC(p,12.4,q,13,3.2,4.1);mallUBarrier(a,X(p),Z(12.4),X(q),Z(13),3.2,C.conc2,MATMAP.has(C.conc2)?MATMAP.get(C.conc2):MAT)}else S(p,12.4,q,13,3.2,4.1,C.conc2,C.conc)}});
  /* cars: under the decks, in the angled rows, burnt-out wrecks, the bus across the middle */
  const car=(x,z,ry,c)=>{rotSolid(UL?[]:a,X(x),0,Z(z),1.9,1.25,4.3,c,c.map(v=>v*.85),ry);if(UL)uCar(a,X(x),0,Z(z),ry,c,c===M2.burnt);else box(a,X(x),1.25,Z(z),1.6,.55,2.3,c===M2.burnt?[.06,.06,.06]:C.dark,null,ry)};
  both((m,f)=>{const s=f?-1:1;for(const[x,z,ry,c]of[[31,5.5,0,C.car3],[34.5,12,0,C.car1],[40.5,6,.1,C.car2],[5,4.6,.5,C.car1],[9.2,4.6,.5,M2.burnt],[13.4,4.6,.5,C.car3],[5,13.4,-.5,C.car2],[13.4,13.4,-.5,C.car1],[22.5,6,1.3,M2.burnt]])car(m(x),z,ry*s,c)});
  if(UL){SC(50,7.2,62,9.8,0,2.9);mallUBus(a,X(50),Z(7.2),X(62),Z(9.8))}else S(50,7.2,62,9.8,0,2.9,M2.burnt,[.2,.19,.18]);for(let x=50.8;x<61.4;x+=1.4)if(!UL)V(x,7.15,x+.9,9.85,1.5,2.3,[.06,.06,.06]);for(const xx of[51.5,60.5])for(const z of[7.2,9.8])ncyl(a,[X(xx),.5,Z(z)],[X(xx),.5,Z(z)+(z<8?-.12:.12)],.5,.5,[.08,.08,.08],10);glow(56,.4,8.5,.6,[2.2,.9,.3]);
  both(m=>{for(const[x,z]of[[12,9],[48.5,16]])beam(a,[X(m(x)),0,Z(z)],[X(m(x)),7,Z(z)],.12,[.4,.4,.42]);const x0=Math.min(m(2),m(6)),x1=Math.max(m(2),m(6));for(const z of[8.2,9.6]){if(UL){SC(x0,z,x1,z+.15,0,1);uRailing(a,X(x0),X(x1),Z(z+.075))}else RAIL(x0,z,x1,z+.15,0,1,[.6,.6,.62])}});
  for(let x=2;x<W;x+=PR(5,9))V(x,-3,x+PR(5,9),-.5,0,PR(5,12),C.far2||[.4,.39,.38]);
  V(-.6,-.6,W+.6,0,0,3,C.conc2);for(let x=0;x<W;x+=3)V(x,-.7,x+.15,-.6,3,3.4,[.4,.4,.42]);
  for(const[x0,x1]of[[-.6,0],[W,W+.6]])for(const[z0,z1]of[[0,28],[52,80]])V(x0,z0,x1,z1,0,3,C.conc2);

  /* ======== SOUTH LANE: the loading dock ======== */
  S(10,62,102,65,0,1.2,C.conc,C.conc2);V(10,64.9,102,65.05,1.05,1.194,[.6,.5,.24]);
  ST2(26,65,30,68.6,0,1.2,'n',C.conc2,C.conc);ST2(46,65,50,68.6,0,1.2,'n',C.conc2,C.conc);ST2(7,62.4,10,64.8,0,1.2,'e',C.conc2,C.conc);
  for(let x=22;x<100;x+=6)if(!mg([[16,21.5],[51,56]]).some(([p,q])=>x+4>p&&x<q))V(x,61.6,x+4,61.7,.1,3.6,[.55,.53,.48]);
  both((m,f)=>{const S1=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    for(const[x0,z1,c0]of[[19,78,[.75,.75,.73]],[38,76.5,[.6,.18,.14]]]){const c=UM(c0,46);if(UL){const p=Math.min(m(x0),m(x0+2.6)),q=Math.max(m(x0),m(x0+2.6));SC(p,66.4,q,z1,1,3.8);uContainers(a,X(p),Z(66.4),X(q),Z(z1),1,2.8,c0)}else S1(x0,66.4,x0+2.6,z1,1,3.8,c,UM(c0.map(v=>v*.9),46));for(const z of[z1-1.2,z1-2.6])for(const xx of[x0+.3,x0+2.3])ncyl(a,[X(m(xx))-.1,.5,Z(z)],[X(m(xx))+.1,.5,Z(z)],.5,.5,[.08,.08,.08],10);
      S1(x0+.2,66.4,x0+2.4,66.9,0,1,[.2,.2,.2]);if(UL)mallUTrailer(a,X(Math.min(m(x0),m(x0+2.6))),X(Math.max(m(x0),m(x0+2.6))),Z(66.4),Z(z1))}
    if(UL)SC(Math.min(m(27),m(29.2)),73,Math.max(m(27),m(29.2)),74.6,0,1.5);else S1(27,73,29.2,74.6,0,1.5,UM([.18,.32,.22],39),UM([.14,.26,.18],39));for(const[cx0,cz0,cx1,cz1,ch]of[[31,77,32.6,78.6,1.3],[44,72.5,45.4,73.9,1.6],[45.4,72.5,46.6,73.7,.8]]){if(UL){const p=Math.min(m(cx0),m(cx1)),q=Math.max(m(cx0),m(cx1));SC(p,cz0,q,cz1,0,ch);uCrate(a,X(p),0,Z(cz0),X(q),ch,Z(cz1))}else S1(cx0,cz0,cx1,cz1,0,ch,[.5,.4,.25],[.55,.45,.3])}
    if(UL)SC(Math.min(m(12),m(14)),67,Math.max(m(12),m(14)),68.6,0,1.4);else S1(12,67,14,68.6,0,1.4,UM([.18,.32,.22],39),UM([.14,.26,.18],39));
    if(UL)for(const[sx0,sz0,sx1,sz1,sh]of[[27,73,29.2,74.6,1.5],[12,67,14,68.6,1.4]])mallUSkip(a,X(Math.min(m(sx0),m(sx1))),Z(sz0),X(Math.max(m(sx0),m(sx1))),Z(sz1),sh)});
  S(53.5,70,58.5,74,0,2.2,UM([.35,.4,.45],35),UM([.3,.34,.38],35));V(54,69.9,58,70,1.2,2,[.6,.5,.24]);
  V(0,80,W,80.4,0,3.2,UM([.45,.45,.46],44));for(let x=.4;x<W;x+=3)V(x,79.94,x+.12,80.46,0,3.4,[.35,.35,.36]);
  for(let x=2;x<W;x+=PR(6,10))V(x,81,x+PR(6,10),84,0,PR(6,11),C.far2||[.38,.37,.36]);
  /* lights */
  /* emergency lights fixed to the undersides of balconies, the ring, the store's upper floor and the corridor ceiling (top at 4.2) */
  for(const[x,z]of[[18,29.5],[94,29.5],[14,42.5],[98,42.5],[34,37.5],[78,37.5],[34,48.5],[78,48.5],[56,28.5],[56,51.5],[34,22],[78,22],[24,58],[88,58],[46,58],[66,58]]){glow(x,4,z,.35,[2.4,.5,.4]);V(x-.25,z-.08,x+.25,z+.08,4.19,4.2,[.2,.2,.2])}
  for(const[x,z]of[[4,40],[108,40]])glow(x,4.8,z,.5,[2,2,1.8]);for(let x=16;x<98;x+=12)glow(x,4.6,62.15,.42,[2.4,2,1.4]);
  /* invisible map edge */
  for(const[x0,z0,x1,z1]of[[-2,-2,0,82],[W,-2,W+2,82],[-2,-2,W+2,0],[-2,80,W+2,82]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});

  /* ======== polish: detail that doesn't change how it plays ======== */
  {for(let k=0;k<60;k++){const x=PR(11,101),z=PR(19,61),w=PR(.4,1.2);mPatch(a,X(x),Z(z),X(x+w),Z(z+w*PR(.5,1)),.019,prnd()<.5?[.36,.35,.33]:[.5,.47,.42])}
    for(const[x0,z0,x1,z1]of[[46,30,66,50],[12.5,32.5,22.5,42.5],[89.5,32.5,99.5,42.5]])for(let k=0;k<7;k++){const x=PR(x0+.5,x1-.5),z=PR(z0+.5,z1-.5),y=floorAt(X(x),Z(z),.3,1);if(!blockedAt(X(x),Z(z),.6,y+.05,y+1.6)&&y<.1)placeL(a,propL(L=>fern(L,0,0)),X(x),y,Z(z),0)}
    for(let k=0;k<140;k++){const x=PR(1,111),z=PR(1,79),y=floorAt(X(x),Z(z),.2,1.3);if(blockedAt(X(x),Z(z),.2,y+.03,y+1.5))continue;box(UL?[]:a,X(x),y+.005,Z(z),PR(.15,.35),.015,PR(.2,.3),[[.9,.9,.86],[.8,.75,.6],[.55,.6,.65],[.7,.3,.25]][k%4],null,PR(0,3))}
    for(const z of[24,58])V(12,z-.5,100,z+.5,RF-.8,RF,[.5,.51,.52]);
    for(const[x0,x1,z]of[[12,26,36],[28,42,43],[70,84,43],[86,100,36]])for(let x=x0;x<x1;x+=6){if(z>32&&z<43&&(x+2.4>12&&x<23||x+2.4>89&&x<100))continue;V(x,z-.15,x+2.4,z+.15,RF-.15,RF,[.75,.75,.72]);if(prnd()<.35)glow(x+1.2,RF-.2,z,.4,[2.2,2.3,2.4])}
    both((m,f)=>{for(const[x,z,c]of[[18,30.5,C.shopA],[34,46.5,C.shopB]]){beam(a,[X(m(x)),RF,Z(z)],[X(m(x)),RF-1.4,Z(z)],.02,[.2,.2,.2]);V(Math.min(m(x-1.4),m(x+1.4)),z-.04,Math.max(m(x-1.4),m(x+1.4)),z+.04,RF-3.6,RF-1.4,c)}});
    for(let k=0;k<30;k++){const x=PR(11,100),side=prnd()<.5;const z=side?18.32:61.68,h=PR(1.5,5);V(x,z-.03,x+PR(.08,.2),z+.03,RF-h,RF-.1,[.3,.29,.26])}
    for(const[x,z0,z1]of[[10.32,19,29],[10.32,45,56],[101.68,19,29],[101.68,45,56]])for(let k=0;k<6;k++){const z=PR(z0,z1),h=PR(2,6);V(x-.04,z,x+.04,z+.25,0,h,[.26,.4,.2])}
    both(m=>{for(let k=0;k<6;k++){const x=m(PR(3,50)),z=PR(2,16);mPatch(a,X(x),Z(z),X(x+PR(.6,1.4)),Z(z+PR(.6,1.4)),.009,[.16,.16,.17])}});
    for(let x=3;x<W;x+=3){if(x>26&&x<47||x>65&&x<86)continue;box(a,X(x+1.5),0,Z(16.6),1.5,.14,.25,[.6,.6,.58])}
    for(let x=12;x<101;x+=3.5)V(x,65.02,x+.5,65.2,.3,1,[.08,.08,.08]);for(let x=12;x<101;x+=2)V(x,64.92,x+1,65.06,1.12,1.21,[.08,.08,.08]);
    for(let k=0;k<24;k++){const x=PR(1,111),z=PR(66,79.5);if(blockedAt(X(x),Z(z),.4,.05,1.5))continue;box(a,X(x),0,Z(z),1.1,.13,1.1,UM([.5,.4,.25],6),UM([.55,.45,.3],6),PR(0,3))}
    for(let k=0;k<18;k++){const t=k/18*6.28,r=PR(95,140),x=Math.cos(t)*r,z=Math.sin(t)*r*.8,h=PR(14,36),w=PR(10,18);box(a,x,0,z,w,h,w*PR(.6,1),C.far||[.36,.36,.38],[.3,.3,.32],t);
      for(let j=0;j<4;j++)if(prnd()<.5)box(g,x+PR(-w/3,w/3),PR(4,h-3),z+PR(-w/3,w/3),.8,.6,.8,[1.6,1.4,.9])}}

  /* ---- objectives (attackers come from the west) and spawns ---- */
  bombSites(a,[{n:'A',x:X(76),z:Z(8.5),y:3.2,r:3},{n:'B',x:X(79),z:Z(70),y:0,r:3.6}]);
  const sp=[[3,32],[3,38],[3,44],[3,50],[7,34],[7,42],[4,15],[8,22],[4,58],[8,66],[5,74],[6,9]];
  protoSpawns(K,[...sp,...sp.map(([x,z])=>[mx(x),z]),[56,31.5],[56,48.5],[20,37],[92,37],[24,72],[88,72],[36,9],[76,9],[34,46],[78,46],[27.6,31,B],[84.4,31,B],[56,28.4,B],[56,51.6,B]].map(([x,z,y])=>[x,z,y==null?.5:y]));
  ROAMS=[[36,8.5,8,6,3.2,14],[76,8.5,8,6,3.2,14],[56,28.4,6,2,B,12],[56,51.6,6,2,B,12],[34,22,6,4,B,12],[78,22,6,4,B,12],[17,42.5,6,2,B,10],[95,42.5,6,2,B,10],[24,64,8,2,1.2,8],[88,64,8,2,1.2,8]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAT=0;buildHills([{n:'ATRIUM',x:X(56),z:Z(40),w:12,d:12,y:0},{n:'WEST CAR PARK',x:X(36),z:Z(8.5),w:10,d:8,y:3.2},{n:'LOADING DOCK',x:X(56),z:Z(63.5),w:12,d:2.6,y:1.2},
    {n:'EAST CAR PARK',x:X(76),z:Z(8.5),w:10,d:8,y:3.2},{n:'RING',x:X(56),z:Z(28.4),w:8,d:2.6,y:B}]);
  if(UL)mallUDress(a,g,X,Z);if(typeof hqDress==='function'){/* the weeds, stains and ivy on Medium and High are scattered by a walk that reads the colliders: hide the ones added for the
     drop-through fixes (hqx) while it runs, so that scatter lands exactly where it always did */const C0=COLL;if(!UL)COLL=C0.filter(b=>!b.hqx);try{hqDress(a,g)}finally{COLL=C0}}staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
M2.burnt=[.22,.2,.19];MATMAP.set(M2.burnt,5);
PROTO_MAPS.mall2=genMall2;PROTO_MAPS.mall=genMall3;
