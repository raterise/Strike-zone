/* ================= STACKYARD v6: the tiny container yard, rebuilt around three lanes =================
   Plan 72 x 58 m with (0,0) at the north-west corner; world = plan - (36,29). Still small and close-range (it is
   Stackyard), but mirrored left/right with three clear routes and some height:
     north lane  = THE QUAY: along the water, a container terrace (2.6 m) on each side overlooking the open middle
                   under the crane.
     middle lane = THE STACKS: corridors between two-high stacks, the container tower in the centre (2.6 m, four ways
                   up) and a two-storey site office on each side whose upper window watches the tower.
     south lane  = THE WAREHOUSE: pallet racks, close corners and a mezzanine in the middle (3 m) with stairs from both
                   sides.
   Stacks two containers high (5.2 m) are walls; single containers (2.6 m) are places to stand, reached by stairs. */
function genYard6(){MAP=40;seed=7272;PS=7272;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[],UL=gUltra();U_SEED=4711;if(UL){uDecLoad();uPropLoad('forklift')}
  /* the site offices and gate booths are portacabins: on Ultra they get painted steel cladding (material 35) instead of the concrete texture */
  const PCAB=UL?[.52,.52,.5]:[.85,.82,.72];if(UL)MATMAP.set(PCAB,35);
  const K=protoKit(a,g,36,29),{X,Z,S,V,SL,ROOM,glow}=K,STb=UL?(x0,z0,x1,z1,y0,y1,dir)=>{stairRun([],K.X(x0),K.X(x1),K.Z(z0),K.Z(z1),y0,y1,dir,P.metal,P.metal);uStair(a,K.X(x0),K.X(x1),K.Z(z0),K.Z(z1),y0,y1,dir)}:K.ST,
    /* the stair handrails are solid on every preset: a thin collider strip along each side, stepped up the flight to rail height
       (the High and lower presets draw a simple rail where it stands; Ultra's are drawn by uStair) */
    ST=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>{STb(x0,z0,x1,z1,y0,y1,dir,c,ct);const n=Math.max(1,Math.round((y1-y0)/.34)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,Wd=along?x1-x0:z1-z0,dd=L/n;
      const Pl=(s,t)=>dir==='e'?[x0+s,z0+t]:dir==='w'?[x1-s,z0+t]:dir==='s'?[x0+t,z0+s]:[x0+t,z1-s];
      for(const[t0,t1]of[[0,.05],[Wd-.05,Wd]]){for(let k=0;k<n;k++){const a0=Pl(dd*k,t0),a1=Pl(dd*(k+1),t1),top=y0+rise*(k+1)+.16+1;
          solid([],K.X((a0[0]+a1[0])/2),y0,K.Z((a0[1]+a1[1])/2),Math.abs(a1[0]-a0[0]),top-y0,Math.abs(a1[1]-a0[1]),P.metal,P.metal)}
        if(!UL){const tm=(t0+t1)/2,q0=Pl(.15,tm),q1=Pl(L-.15,tm),h0=y0+rise+.16+1,h1=y1+.16+1;beam(a,[K.X(q0[0]),h0,K.Z(q0[1])],[K.X(q1[0]),h1,K.Z(q1[1])],.05,[.78,.6,.1]);
          for(const s of[.15,L/2,L-.15]){const q=Pl(s,tm),hy=y0+rise+.16+(s/L)*(y1-y0-rise);beam(a,[K.X(q[0]),y0+rise*Math.max(1,Math.round(s/dd)),K.Z(q[1])],[K.X(q[0]),hy+1,K.Z(q[1])],.05,[.78,.6,.1])}}}},W=72,D=58,P=PAL,C1=2.6,C2=5.2;
  const mx=x=>W-x,md=d=>d==='e'?'w':d==='w'?'e':d;
  const S2=(x0,z0,x1,z1,y0,y1,c,ct)=>{S(x0,z0,x1,z1,y0,y1,c,ct);S(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const V2=(x0,z0,x1,z1,y0,y1,c,ct)=>{V(x0,z0,x1,z1,y0,y1,c,ct);V(mx(x1),z0,mx(x0),z1,y0,y1,c,ct)};
  const ST2=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>{ST(x0,z0,x1,z1,y0,y1,dir,c,ct);ST(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,ct)};
  const RAIL2=(x0,z0,x1,z1,y,h,c)=>{RAIL(x0,z0,x1,z1,y,h,c);RAIL(mx(x1),z0,mx(x0),z1,y,h,c)};
  const ROOM2=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{ROOM(x0,z0,x1,z1,y0,y1,doors,c,t);ROOM(mx(x1),z0,mx(x0),z1,y0,y1,doors.map(([sd,ce,w,b,h])=>[md(sd),sd==='n'||sd==='s'?mx(ce):ce,w,b,h]),c,t)};
  const F2=(x0,z0,x1,z1,y,c)=>{flat(a,X(x0),Z(z0),X(x1),Z(z1),y,c);flat(a,X(mx(x1)),Z(z0),X(mx(x0)),Z(z1),y,c)};
  const both=f=>{f(x=>x,false);f(mx,true)};
  /* a slope: small invisible steps for collision, one smooth face on top (as on Forest) */
  const RAMP=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{const n=Math.max(2,Math.round((y1-y0)/.2)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,dd=L/n;
    for(let k=0;k<n;k++){let sx0=x0,sx1=x1,sz0=z0,sz1=z1;if(dir==='e'){sx0=x0+dd*k;sx1=sx0+dd}else if(dir==='w'){sx1=x1-dd*k;sx0=sx1-dd}else if(dir==='s'){sz0=z0+dd*k;sz1=sz0+dd}else{sz1=z1-dd*k;sz0=sz1-dd}
      COLL.push({x0:X(sx0),x1:X(sx1),y0:y0,y1:y0+rise*(k+1),z0:Z(sz0),z1:Z(sz1),stair:along?3:2})}
    const lo=y0+rise*.5,hi=y1+.02,h=(px,pz)=>{const t=dir==='e'?(px-x0)/(x1-x0):dir==='w'?(x1-px)/(x1-x0):dir==='s'?(pz-z0)/(z1-z0):(z1-pz)/(z1-z0);return lo+(hi-lo)*t};
    const Q=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];prismFaces(a,Q.map(([px,pz])=>[X(px),y0-.02,Z(pz)]),Q.map(([px,pz])=>[X(px),Math.max(y0+.01,h(px,pz)),Z(pz)]),[side||P.conc2,side||P.conc2,side||P.conc2,side||P.conc2],c||P.asph)};
  const RAMP2=(x0,z0,x1,z1,y0,y1,dir,c,side)=>{RAMP(x0,z0,x1,z1,y0,y1,dir,c,side);RAMP(mx(x1),z0,mx(x0),z1,y0,y1,md(dir),c,side)};
  /* rubble: a solid core drawn as a heap of tilted slabs and bricks */
  const RUB=(x0,z0,x1,z1,h)=>{COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:h,z0:Z(z0),z1:Z(z1)});const w=x1-x0,d=z1-z0;
    for(let k=0;k<6;k++){const cx=x0+w*PR(.25,.75),cz=z0+d*PR(.25,.75),c=[P.conc,P.conc2,P.brick,P.brick2,P.soot][k%5];box(a,X(cx),-.1,Z(cz),w*PR(.5,.95),(k?h*PR(.4,.9):h)+.1,d*PR(.5,.95),c,c,PR(-.4,.4))}};
  const RUB2=(x0,z0,x1,z1,h)=>{RUB(x0,z0,x1,z1,h);RUB(mx(x1),z0,mx(x0),z1,h)};
  const car=(x,z,ry,c)=>{rotSolid(a,X(x),0,Z(z),1.9,1.15,4.3,c,c.map(v=>v*.8),ry);box(a,X(x),1.15,Z(z),1.6,.5,2.2,P.dark,P.soot,ry);for(const s of[-1,1])for(const t of[-1.3,1.3]){const co=Math.cos(ry),si=Math.sin(ry);ncyl(a,[X(x)+s*.98*co+t*si,.35,Z(z)-s*.98*si+t*co],[X(x)+s*1.02*co+t*si,.35,Z(z)-s*1.02*si+t*co],.35,.35,[.08,.08,.08],8)}};
  /* a crate-sized cover box: Ultra draws it as a wooden crate, a wrapped load or drums on a pallet (same collider) */
  const CRATE=(x0,z0,x1,z1,y0,y1)=>{if(!UL){S(x0,z0,x1,z1,y0,y1,P.wood,P.wood);return}solid([],X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,P.wood,P.wood);const k=Math.floor(uR(0,2.99)),A=X(x0),B=Z(z0),C2=X(x1),D2=Z(z1);if(k===0)uCrate(a,A,y0,B,C2,y1,D2);else if(k===1)uWrapped(a,A,y0,B,C2,y1,D2);else uDrumPallet(a,A,y0,B,C2,D2)};
  const CARC=[[.45,.2,.16],[.32,.33,.35],[.5,.42,.25],[.25,.28,.3],[.4,.36,.32]];
  const CC=[[.62,.2,.14],[.16,.32,.55],[.2,.42,.3],[.75,.45,.12],[.45,.45,.48],[.55,.52,.45]];let ci=0;for(const c of CC)MATMAP.set(c,5);/* container sides read as corrugated steel (and take the corrugated texture on High) */
  /* a container stack: solid, with ribs along the long sides, door bars on the ends and a seam between tiers */
  const PM=UL?[.36,.36,.37]:P.metal;if(UL)MATMAP.set(PM,39);/* Ultra: landings, slabs, parapets in painted structural steel */
  const RAIL=UL?(x0,z0,x1,z1,y,h,c)=>{const y1=y+(h||1);if(x1-x0<.01||z1-z0<.01||y1-y<.01)return;solid([],X((x0+x1)/2),y,Z((z0+z1)/2),x1-x0,y1-y,z1-z0,c,c);uParapet(a,Math.min(X(x0),X(x1)),Math.min(Z(z0),Z(z1)),Math.max(X(x0),X(x1)),Math.max(Z(z0),Z(z1)),y,y1-y,PM)}:K.RAIL;
  const CONT=(x0,z0,x1,z1,y0,h,cc)=>{const c=cc||CC[ci++%CC.length];
    if(UL){/* Ultra: the same collider, drawn as real containers */solid([],X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,h,z1-z0,c,c);uContainers(a,X(x0),Z(z0),X(x1),Z(z1),y0,h,c);return}
    S(x0,z0,x1,z1,y0,y0+h,c,c.map(v=>v*.85));const alongX=x1-x0>=z1-z0;
    const so=.025+(ci%4)*.009;for(let y=y0+C1;y<y0+h-.1;y+=C1)V(x0-so,z0-so,x1+so,z1+so,y-.06,y+.06,c.map(v=>v*.6));
    if(alongX){for(let x=x0+.4;x<x1-.3;x+=.6)for(const z of[z0-.04,z1])V(x,z,x+.18,z+.04,y0+.15,y0+h-.15,c.map(v=>v*.78))}
    else{for(let z=z0+.4;z<z1-.3;z+=.6)for(const x of[x0-.04,x1])V(x,z,x+.04,z+.18,y0+.15,y0+h-.15,c.map(v=>v*.78))}};
  const CONT2=(x0,z0,x1,z1,y0,h)=>{CONT(x0,z0,x1,z1,y0,h);CONT(mx(x1),z0,mx(x0),z1,y0,h)};
  /* an open container you can walk into (every preset): plan coords, o = {w,e:'open', holes:[[side,x0,x1]]} */
  const HOL=(x0,z0,x1,z1,y0,c,o)=>{const ow={w:o.w,e:o.e,holes:(o.holes||[]).map(([s,a0,a1])=>[s,X(a0),X(a1)])};
    for(const[bx0,bx1,by0,by1,bz0,bz1]of hollowColl(X(x0),Z(z0),X(x1),Z(z1),y0,ow))solid(UL?[]:a,(bx0+bx1)/2,by0,(bz0+bz1)/2,bx1-bx0,by1-by0,bz1-bz0,by1-by0<.2&&by0<y0+.05?[.22,.2,.17]:c,c);
    if(UL)uHollow(a,X(x0),Z(z0),X(x1),Z(z1),y0,c,ow)};

  /* ---- ground ---- */
  if(!UL)flat(a,-260,-260,260,260,-.02,[.3,.38,.44]);
  else{/* Ultra: the harbour sits 2.2 m below the quay (land everywhere else), the quay a concrete wall with a weed line and rubber fenders */
    const SEA=[.1,.14,.15],LND=P.asph.slice(),QW=[.4,.39,.36];MATMAP.set(SEA,8);MATMAP.set(LND,38);MATMAP.set(QW,43);
    flat(a,-260,-260,260,Z(-.4),-2.2,SEA);flat(a,-260,Z(-.4),260,260,-.012,LND);uBox(a,-260,-3,Z(-.4),260,-.012,Z(0),QW,43,'tb');
    uBox(a,-260,-2.25,Z(-.4)-.012,260,-1.55,Z(-.4),[.12,.14,.1],0,'tb');
    for(let x=-30;x<W+40;x+=8.5)uBox(a,X(x)-.3,-1.95,Z(-.4)-.32,X(x)+.3,-.25,Z(-.4),[.07,.07,.07],33);
    WATERB=null&&[[X(10),Z(-34),X(64),Z(-22),-2.2,7.05,.05,.055,.065],[X(45),Z(-33),X(57),Z(-23),7.05,15,.3,.31,.31],[-260,Z(-.4),260,Z(60),-2.2,1.1,.13,.13,.12]]}{/* Ultra: the yard surface is its own material (38): repairs, cracks, oil, tracks, puddles, potholes */const GRD=UL?P.asph.slice():P.asph;if(UL)MATMAP.set(GRD,38);flat(a,X(0),Z(0),X(W),Z(D),.004,GRD)}
  for(let x=2;x<W;x+=6)flat(a,X(x),Z(16.3),X(x+3),Z(16.5),.01,P.line);for(let x=2;x<W;x+=6)flat(a,X(x),Z(44.5),X(x+3),Z(44.7),.01,P.line);
  for(let k=0;k<40;k++){const x=PR(2,70),z=PR(2,56),w=PR(1,2.5),d=PR(1,2.5),dk=prnd()<.5;if(!UL)flat(a,X(x),Z(z),X(x+w),Z(z+d),.008+(k%4)*.0035,dk?[.2,.2,.21]:P.asph2)}
  if(UL){for(const[x,z]of[[8,30],[36,20.3],[64,30],[24,50],[48,50]])uManhole(a,X(x),Z(z));for(const[x,z,r]of[[3.3,14],[mx(3.3),14,0],[3.3,46,0],[mx(3.3),46,0],[20,2.2,1.57],[52,2.2,1.57],[36,57.4,1.57]])uGully(a,X(x),Z(z),r||0)}

  /* ======== NORTH LANE: the quay ======== */
  if(!UL){flat(a,X(-40),Z(-60),X(W+40),Z(-.1),-.6,[.18,.3,.36]);V(-1,-.4,W+1,0,-.6,0,P.conc2)}
  if(UL){solid([],X((-1+W+1)/2),0,Z((-.5+0)/2),(W+1)-(-1),1.1-0,0-(-.5),PM,PM);uRailing(a,X(-1),X(W+1),Z(-.25))}else{S(-1,-.5,W+1,0,0,1.1,PM,PM);for(let x=0;x<W;x+=2)V(x,-.45,x+.08,-.05,0,1.1,PM);}/* railing along the water */
  for(const x of[6,14,22,30])for(const xx of[x,mx(x)]){if(UL)uBollard(a,X(xx),Z(1.6));else ncyl(a,[X(xx),0,Z(1.6)],[X(xx),.7,Z(1.6)],.3,.25,[.15,.15,.16],8);COLL.push({x0:X(xx)-.3,x1:X(xx)+.3,y0:0,y1:.7,z0:Z(1.6)-.3,z1:Z(1.6)+.3})}
  /* container terrace on each side: stand on it to watch the middle of the quay */
  CONT2(14,8.6,26,11,0,C1);CONT2(14,11,26,13.4,0,C1);ST2(10.4,9.2,14,12.8,0,C1,'e',PM,PM);RAIL2(14,8.45,26,8.6,C1,1,PM);
  /* the ship-to-shore crane straddling the middle: legs and a beam far overhead */
  if(UL){for(const x of[27.5,44.5])for(const z of[2,13.5])solid([],X((x-.6+x+.6)/2),0,Z((z-.6+z+.6)/2),(x+.6)-(x-.6),30,(z+.6)-(z-.6),[.75,.5,.12],[.7,.45,.1]);uSTS(a,g,X,Z)}else{
  for(const x of[27.5,44.5])for(const z of[2,13.5]){S(x-.6,z-.6,x+.6,z+.6,0,30,[.75,.5,.12],[.7,.45,.1])}
  for(const z of[2,13.5])V(26.9,z-.6,45.1,z+.6,28,30.03,[.75,.5,.12]);for(const x of[27.5,44.5])V(x-.6,1.4,x+.6,14.1,29,30.06,[.75,.5,.12]);V(33,-14,39,16,30,32,[.7,.45,.1]);
  beam(a,[X(36),29.5,Z(6)],[X(36),9,Z(6)],.03,[.15,.15,.15]);}if(UL)uContainers(a,X(36)-1.22,Z(6)-6.06,X(36)+1.22,Z(6)+6.06,7.2,2.6,CC[1]);else box(a,X(36)-1.25,7.2,Z(6)-6,2.5,1.8,12,CC[1],CC[1].map(v=>v*.8));/* a container hanging off the spreader */
  both((m,f)=>{const T=(x0,z0,x1,z1,y0,y1,c,ct)=>S(Math.min(m(x0),m(x1)),z0,Math.max(m(x0),m(x1)),z1,y0,y1,c,ct);
    {/* forklift: collision fitted to the model on every preset; High and below draw those boxes, Ultra the model (or its own build) */
      const xa=Math.min(m(4),m(6.4)),xb=Math.max(m(4),m(6.4)),s=1.45,cx=X((xa+xb)/2),oz=Z(7.6)-1.717*s,FY=[.8,.56,.12],FD=[.16,.16,.17];
      fkBoxes(cx,oz,s).forEach(([bx0,bx1,by0,by1,bz0,bz1],i)=>solid(UL?[]:a,(bx0+bx1)/2,by0,(bz0+bz1)/2,bx1-bx0,by1-by0,bz1-bz0,i<4?FY:i===11?[.3,.3,.3]:FD,i<4?FY.map(v=>v*.9):FD));
      if(!UL)for(const sd of[-1,1])box(a,cx+sd*.3*s,0,oz-1.4*s,.11*s,.08*s,1.2*s,[.3,.3,.3]);/* forks */
      if(UL){if(uPropReady('forklift')){uPropPut(a,'forklift',s,Math.PI,cx,0,oz);
        for(const[wx,wy,wz,wr,ww]of[[.49,.324,.343,.338,.178],[.4975,.248,-1.3135,.2605,.162]])for(const sd of[-1,1]){const px=cx-sd*wx*s,pz=oz-wz*s;uWheel(a,[px,wy*s,pz],[-sd,0,0],wr*s,ww*s,[.24,.24,.23])}}
      else uForklift2(a,g,X(xa),Z(4)+.9,X(xb),Z(7.6))}}/* forklift */
    for(const[x,z]of[[30,5.5],[33,11]]){const xa=Math.min(m(x),m(x+1.3)),xb=Math.max(m(x),m(x+1.3));CRATE(xa,z,xb,z+1.3,0,1.1)}});
  /* ======== separators: two-high stacks between the lanes ======== */
  {const cA=CC[ci++%CC.length],cB=CC[ci++%CC.length];/* the north separators: the west box of the bottom tier is open, cut through both long walls (a way between the quay and the stacks) */
    HOL(10,15,15,17.4,0,cA,{holes:[['n',11,12.6],['s',12.4,14]]});CONT(15,15,20,17.4,0,C1,cA);CONT(10,15,20,17.4,C1,C1,cA);
    HOL(57,15,62,17.4,0,cB,{holes:[['n',mx(12.6),mx(11)],['s',mx(14),mx(12.4)]]});CONT(52,15,57,17.4,0,C1,cB);CONT(52,15,62,17.4,C1,C1,cB)}CONT2(24,15,31,17.4,0,C2);
  CONT2(7,41,14,43.4,0,C2);CONT2(18,41,28,43.4,0,C2);

  /* ======== MIDDLE LANE: the stacks, the tower, the site offices ======== */
  /* the tower: one container high, four ways up, a second-tier container in the middle to fight around */
  CONT(30,23,42,25.4,0,C1);HOL(30,25.4,42,27.8,0,CC[ci++%CC.length],{w:'open',e:'open'});HOL(30,30.2,42,32.6,0,CC[ci++%CC.length],{w:'open',e:'open'});CONT(30,32.6,42,35,0,C1);if(UL){solid([],X((30+42)/2),0,Z((27.8+30.2)/2),42-30,C1-0,30.2-27.8,PM,PM);uContainers(a,X(30),Z(27.8),X(42),Z(30.2),0,C1,[.42,.43,.44])}else S(30,27.8,42,30.2,0,C1,PM,[.4,.4,.42]);
  CONT(34.2,27.8,37.8,30.2,C1,C1);
  ST2(26.4,27.8,30,30.2,0,C1,'e',PM,PM);ST(34.8,19.4,37.2,23,0,C1,'s',PM,PM);ST(34.8,35,37.2,38.6,0,C1,'n',PM,PM);
  RAIL(30,22.85,34.8,23,C1,1,PM);RAIL(37.2,22.85,42,23,C1,1,PM);RAIL(30,35,34.8,35.15,C1,1,PM);RAIL(37.2,35,42,35.15,C1,1,PM);
  /* site offices: portacabins stacked two high, stair up the outside to the top one */
  both((m,f)=>{const R=(x0,x1)=>[Math.min(m(x0),m(x1)),Math.max(m(x0),m(x1))],de=f?'w':'e',dw=f?'e':'w';const[o0,o1]=R(10,19);
    const dL=[[de,27.2,2.6,0,2.4],['s',m(14),2.6,0,2.4]],dU=[[de,27.2,3.4,3.6,1.2],['n',m(17.5),2.4,2.8,2.4],['s',m(13),3,3.6,1.2]];
    ROOM(o0,25,o1,29.4,0,2.8,dL,PCAB,.2);ROOM(o0,25,o1,29.4,2.8,5.6,dU,PCAB,.2);
    if(UL){/* Ultra: two stacked site cabins with steel frames, framed doors and windows, the office's name, AC units, a pipe and a dish */
      const FC=[.22,.23,.24];uFrames(a,X,Z,o0,25,o1,29.4,0,dL,.2,FC);uFrames(a,X,Z,o0,25,o1,29.4,0,dU,.2,FC);/* door heights in dU are already absolute */uCabinFrame(a,X,Z,o0,25,o1,29.4,0,2.8);uCabinFrame(a,X,Z,o0,25,o1,29.4,2.8,5.6);
      for(const zz of[Z(25),Z(29.4)]){const sz=zz===Z(25)?-1:1;uBox(a,X(o0)-.06,5.5,Math.min(zz,zz+sz*.14),X(o1)+.06,5.82,Math.max(zz,zz+sz*.14),[.3,.31,.31],39);uBox(a,X(o0)-.06,5.5,Math.min(zz+sz*.14,zz+sz*.22),X(o1)+.06,5.62,Math.max(zz+sz*.14,zz+sz*.22),[.26,.27,.27],41)}
      uSign(a,[X((o0+o1)/2),4.75,Z(25)-.03],[0,0,-1],3.2,.42,UDEC.R.sign(f?1:0),[.1,.2,.38],0);
      uSign(a,[X(m(14)+(f?-2.1:2.1)),1.55,Z(29.4)+.03],[0,0,1],1.5,.22,UDEC.R.sign(4),[.82,.82,.78],1);uSign(a,[X(m(14)+(f?-2.1:2.1)),1.2,Z(29.4)+.03],[0,0,1],1.5,.22,UDEC.R.sign(5),[.85,.7,.1],1);
      /* bulkhead lights over the ground-floor doors: lit lenses, but too dim to count as lamps (no baked light) */
      for(const[bx,bz,nz]of[[X(m(14)),Z(29.4)+.02,1]]){uBox(a,bx-.16,2.52,Math.min(bz,bz+nz*.1),bx+.16,2.66,Math.max(bz,bz+nz*.1),[.2,.2,.2],33);box(g,bx,2.5,bz+nz*.05,.26,.03,.07,[.95,.9,.78])}
      {const bx=f?X(o0)-.02:X(o1)+.02,sx=f?-1:1;uBox(a,Math.min(bx,bx+sx*.1),2.52,Z(27.2)-.16,Math.max(bx,bx+sx*.1),2.66,Z(27.2)+.16,[.2,.2,.2],33);box(g,bx+sx*.05,2.5,Z(27.2),.07,.03,.26,[.95,.9,.78])}
      uAC(a,X(m(11.6)),1.9,Z(25)-.03,[0,0,-1]);uAC(a,X(m(15.2)),4.6,Z(25)-.03,[0,0,-1]);
      const dx=X(m(10.15));uCyl(a,[dx,5.75,Z(25)-.12],[dx,.15,Z(25)-.12],.05,[.3,.3,.3],33,8);uBox(a,dx-.1,5.62,Z(25)-.25,dx+.1,5.74,Z(25)-.02,[.3,.3,.3],33);
      const rx=X(m(12)),rz=Z(28.4);uCyl(a,[rx,5.8,rz],[rx,6.5,rz],.025,[.5,.5,.5],33,6);uCyl(a,[rx,6.45,rz],[rx+(f?.25:-.25),6.75,rz-.25],.35,[.75,.75,.73],30,16,true,.02);uCyl(a,[X(m(17)),5.8,Z(26)],[X(m(17)),7.6,Z(26)],.012,[.2,.2,.2],33,5)}
    S(o0,25,o1,29.4,2.6,2.8,PM,[.6,.58,.52]);S(o0,25,o1,29.4,5.6,5.8,PM,PM);
    const[s0,s1]=R(11,16.2);ST(s0,22.4,s1,24.8,0,2.8,de,PM,PM);const[l0,l1]=R(16.2,19);S(l0,22.4,l1,25,2.55,2.8,PM,PM);RAIL(l0,22.25,l1,22.4,2.8,1,PM);
    const[c0,c1]=R(10.6,12.4);S(c0,28,c1,29.1,0,.9,P.wood,P.wood);const[d0,d1]=R(10.6,13.2);S(d0,28.2,d1,29.2,2.8,3.55,P.wood,P.wood);
    const[k0,k1]=R(21,26);HOL(k0,36.5,k1,38.9,0,CC[4],{w:f?undefined:'open',e:f?'open':undefined});for(const[x,z]of[[22,20.2],[25.5,31.5],[13,34]]){const[q0,q1]=R(x,x+1.3);CRATE(q0,z,q1,z+1.3,0,1.1)}});

  /* ======== the spawns: the yard gates ======== */
  both((m,f)=>{const R=(x0,x1)=>[Math.min(m(x0),m(x1)),Math.max(m(x0),m(x1))];const[b0,b1]=R(1,3.4);if(UL)solid([],X((b0+b1)/2),0,Z(19.5),b1-b0,2.6,3,PCAB,PM);else S(b0,18,b1,21,0,2.6,PCAB,PM);
    if(UL){/* the gate house (Ultra): a glazed security booth on a concrete plinth — dark clad base, glazing round all four sides with mullions,
      a clad fascia, an overhanging flat roof, a door on the yard end, its gate number over the barrier-side window */
      const A=X(b0),B=X(b1),C=Z(18),E=Z(21),xo=f?-1:1,LO=[.34,.36,.38],UP=[.58,.57,.53],FR=[.17,.18,.19],GL=[.1,.12,.14];MATMAP.set(LO,35);MATMAP.set(UP,35);
      uBox(a,A-.06,0,C-.06,B+.06,.24,E+.06,[.44,.43,.4],0);uBox(a,A,.24,C,B,.95,E,LO,35,'b');uBox(a,A,2.12,C,B,2.6,E,UP,35,'b');
      uBox(a,A-.03,.93,C-.03,B+.03,.99,E+.03,FR,39);uBox(a,A-.02,2.1,C-.02,B+.02,2.15,E+.02,FR,39);
      uBox(a,A+.002,.99,C+.002,B-.002,2.1,E-.002,GL,45,'tb');
      for(const[xa,xb]of[[A-.025,A+.06],[B-.06,B+.025]])for(const[za,zb]of[[C-.025,C+.06],[E-.06,E+.025]])uBox(a,xa,.24,za,xb,2.6,zb,FR,39,'b');
      for(let t=1;t<4;t++){const z=C+(E-C)*t/4;for(const x of[A,B])uBox(a,x-.025,.99,z-.03,x+.025,2.1,z+.03,FR,39,'b')}
      for(const z of[C,E]){const xm=(A+B)/2;uBox(a,xm-.03,.99,z-.025,xm+.03,2.1,z+.025,FR,39,'b')}
      {const dz=C,dx0=(A+B)/2-.45+(f?.35:-.35),dx1=dx0+.9;uBox(a,dx0,.24,dz-.03,dx1,2.08,dz+.005,[.3,.32,.34],39);uBox(a,dx0+.15,1.25,dz-.035,dx1-.15,1.9,dz-.025,GL,45);
        uBox(a,dx0-.04,2.08,dz-.04,dx1+.04,2.13,dz+.01,FR,39);uBox(a,f?dx0+.1:dx1-.16,1.0,dz-.08,f?dx0+.16:dx1-.1,1.04,dz-.03,[.6,.6,.58],33);uBox(a,dx0-.1,0,dz-.5,dx1+.1,.12,dz-.06,[.42,.41,.38],0)}
      uBox(a,A-.45,2.6,C-.45,B+.45,2.74,E+.45,[.28,.29,.3],39);uBox(a,A-.47,2.56,C-.47,B+.47,2.78,C-.43,FR,39);uBox(a,A-.47,2.56,E+.43,B+.47,2.78,E+.47,FR,39);
      uBox(a,A-.47,2.56,C-.47,A-.43,2.78,E+.47,FR,39);uBox(a,B+.43,2.56,C-.47,B+.47,2.78,E+.47,FR,39);
      for(const z of[C-.2,E+.2])box(g,(A+B)/2,2.55,z,.5,.02,.12,[1.6,1.45,1.15]);
      uSign(a,[f?A-.03:B+.03,2.36,Z(19.5)],[xo,0,0],1.3,.3,UDEC.R.gate(f?2:1),[.1,.2,.38],0);
      uAC(a,f?B:A,1.6,Z(19.5),[f?1:-1,0,0])}
    const[q0,q1]=R(3.3,3.9);solid([],X(m(3.6)),.9,Z(27.08),.1,.12,9.84,PM,PM);/* the boom is solid (every preset) */if(!UL){S(q0,21.4,q1,22,0,1.2,PCAB,PM);beam(a,[X(m(3.6)),1,Z(22)],[X(m(3.6)),1,Z(32)],.08,[.85,.2,.15]);for(const z of[33,38])V(m(3.5)-.1,z,m(3.5)+.1,z+.1,0,1,PM)}
    else{/* Ultra boom barrier: a motor cabinet on a plinth, a striped aluminium boom with a rubber skirt and tip lamp, a forked rest post at the far kerb */
      solid([],X((q0+q1)/2),0,Z(21.7),q1-q0,1.2,.6,PCAB,PM);const bx=X(m(3.6)),A=X(q0),B=X(q1),YL=[.86,.6,.1],DK=[.16,.16,.16],RD=[.72,.1,.08],WH=[.86,.86,.83];
      uBox(a,A-.08,0,Z(21.32),B+.08,.12,Z(22.08),[.44,.43,.4],0);uBox(a,A,.12,Z(21.4),B,1.02,Z(22),YL,30);uBox(a,A-.03,1.02,Z(21.37),B+.03,1.1,Z(22.03),DK,39);
      uBox(a,A+.06,.3,Z(21.4)-.012,B-.06,.85,Z(21.4),DK,39);uBox(a,A+.04,.98,Z(22),B-.04,1.02,Z(22)+.01,DK,39);
      uCyl(a,[bx,.96,Z(22)],[bx,.96,Z(22.16)],.13,[.3,.3,.3],33,14,true);
      const N=20,z0=Z(22.16),z1=Z(31.95);for(let k=0;k<N;k++){const za=z0+(z1-z0)*k/N,zb=z0+(z1-z0)*(k+1)/N;uBox(a,bx-.045,.9,za,bx+.045,1.02,zb,k%2?WH:RD,30,k?'f':'')}
      uBox(a,bx-.012,.8,Z(23),bx+.012,.9,Z(31.8),[.08,.08,.08],33);uBox(a,bx-.05,.92,Z(31.95),bx+.05,1.0,Z(32.05),[.9,.15,.1],0);box(g,bx,.93,Z(32.06),.06,.05,.02,[1.6,.35,.2]);
      uCyl(a,[bx,0,Z(32.45)],[bx,.82,Z(32.45)],.045,YL,30,10);uBox(a,bx-.16,0,Z(32.29),bx+.16,.04,Z(32.61),[.3,.3,.3],33);
      for(const s2 of[-1,1])uBox(a,bx+s2*.06-.015,.82,Z(32.2),bx+s2*.06+.015,1.06,Z(32.7),DK,39);uBox(a,bx-.075,.8,Z(32.2),bx+.075,.84,Z(32.7),DK,39)}});
  {const FN=UL?[.5,.51,.5]:P.metal;if(UL)MATMAP.set(FN,44);WATERB=WATERB||null;const G0=22.6,G1=31.4;/* the gate openings behind the booms (every preset: same colliders) */
  for(const[x0,x1]of[[-1.5,0],[W,W+1.5]]){for(const[z0,z1]of[[0,G0],[G1,D]])S(x0,z0,x1,z1,0,5.2,FN,FN);if(!UL)for(let z=0;z<D;z+=2.4)if(z<G0-.1||z>G1)V(x0===-1.5?0:W-.05,z,x0===-1.5?.05:W,z+.1,0,5.2,[.3,.3,.32])}
  for(const s of[1,-1]){/* outside each opening: a short walled bay to a closed sliding palisade gate, the road running on beyond */
    const fo=s>0?-1.5:W+1.5,gx=s>0?-5.5:W+5.5,pa=Math.min(fo,gx),pb=Math.max(fo,gx);S(pa,G0-.3,pb,G0,0,5.2,FN,FN);S(pa,G1,pb,G1+.3,0,5.2,FN,FN);
    const ga=Math.min(gx,gx-s*.2),gb=Math.max(gx,gx-s*.2);solid([],X((ga+gb)/2),0,Z((G0+G1)/2),gb-ga,3.2,G1-G0,PM,PM);
    const RDc=UL?P.asph.slice():P.asph;if(UL)MATMAP.set(RDc,38);flat(a,X(s>0?-40:W),Z(G0),X(s>0?0:W+40),Z(G1),.004,RDc);
    const GC=UL?[.42,.43,.42]:PM;const gm=s>0?gx-.1:gx+.1;
    if(UL){for(const y of[.25,1.5,2.85])uBox(a,X(gm-.05),y,Z(G0),X(gm+.05),y+.08,Z(G1),GC,41);for(let z=G0+.1;z<G1;z+=.16){uBox(a,X(gm-(s>0?-.05:.05))-.014,0,Z(z)-.032,X(gm-(s>0?-.05:.05))+.014,3.05,Z(z)+.032,GC,41);uBox(a,X(gm-(s>0?-.05:.05))-.014,3.05,Z(z)-.016,X(gm-(s>0?-.05:.05))+.014,3.2,Z(z)+.016,GC,41)}
      uBox(a,X(gm)-.06,0,Z(G0-.1),X(gm)+.06,.06,Z(G1+3),[.3,.3,.3],33);for(const z of[G0-.15,G1+.15])uBox(a,X(gm)-.12,0,Z(z)-.12,X(gm)+.12,3.4,Z(z)+.12,[.36,.37,.36],41);
      for(const z of[G0,G1])uBox(a,X(s>0?-.15:W+.15)-.14,0,Z(z)-.14+(z===G0?-.0:.0),X(s>0?-.15:W+.15)+.14,5.4,Z(z)+.14,[.78,.6,.12],37,'b');
      uLine(a,X(s>0?1.2:W-1.2),Z(G0+.3),X(s>0?1.2:W-1.2),Z(G1-.3),.22,0)}
    else{for(const y of[.25,1.5,2.85])V(gm-.05,G0,gm+.05,G1,y,y+.08,GC);for(let z=G0+.1;z<G1;z+=.3)V(gm-.015,z-.03,gm+.015,z+.03,0,3.2,GC)}}
  if(UL)for(const[px,s]of[[0,1],[W,-1]]){/* Ultra fence furniture (visual only, a few cm proud): C-section posts on the sheet laps, top flashing, concrete kerb,
    a conduit with junction boxes, litter along the foot */
    const xi=X(px),o=v=>xi+s*v,bx=(a0,a1,y0,y1,z0,z1,c,mm)=>uBox(a,Math.min(o(a0),o(a1)),y0,z0,Math.max(o(a0),o(a1)),y1,z1,c,mm);
    for(const[r0,r1]of[[0,G0],[G1,D]]){bx(0,.07,5.02,5.24,Z(r0),Z(r1),[.44,.45,.44],41);bx(0,.06,0,.3,Z(r0),Z(r1),[.42,.41,.38],0);bx(.06,.075,.28,.3,Z(r0),Z(r1),[.3,.3,.29],0);uCyl(a,[o(.05),3.45,Z(r0)],[o(.05),3.45,Z(r1)],.022,[.4,.41,.4],41,8)}
    for(let z=0;z<=D;z+=2.4){if(z>G0-.1&&z<G1+.1)continue;const zz=Z(z);bx(0,.11,0,5.02,zz-.05,zz-.04,[.36,.37,.36],41);bx(0,.11,0,5.02,zz+.04,zz+.05,[.36,.37,.36],41);bx(.1,.11,0,5.02,zz-.05,zz+.05,[.36,.37,.36],41);
      for(const yb of[.6,2.6,4.6])bx(.11,.125,yb-.03,yb+.03,zz-.02,zz+.02,[.25,.24,.22],33)}
    for(let z=6;z<D-3;z+=14+uR(-2,3)){if(z>G0-.5&&z<G1+.5)continue;const zz=Z(z);bx(0,.16,3.0,3.42,zz-.18,zz+.18,[.5,.51,.49],41);bx(.16,.17,3.04,3.38,zz-.14,zz+.14,[.36,.37,.35],41);uCyl(a,[o(.06),3.0,zz],[o(.06),.3,zz],.016,[.38,.39,.38],41,6)}
    for(let z=1;z<D-1;z+=uR(1.6,3.4)){if(z>G0-.6&&z<G1+.6)continue;const zz=Z(z)+uR(-.3,.3),y=floorAt(o(.35),zz,.2,1);if(y>.05||blockedAt(o(.35),zz,.2,y+.05,y+1.4))continue;uR(0,1);uR(0,1);uR(0,1)}/* (litter dropped: the draws keep the random sequence) */}}/* yard fence (Ultra: deep corrugated sheeting, material 44) */

  /* ======== SOUTH LANE: the warehouse ======== */
  const WD=[['n',16,4,0,3.4],['n',26,4,0,3.4],['n',36,6,0,3.6],['n',46,4,0,3.4],['n',56,4,0,3.4],['w',52,3.6,0,3],['e',52,3.6,0,3]],WHC=UL?[.4,.44,.48]:[.55,.56,.58];if(UL)MATMAP.set(WHC,43);
  ROOM(8,46,64,58,0,7,WD,WHC,.3);
  if(UL){/* Ultra: a clad portal-frame warehouse. Framed openings, roller-shutter drums and guide rails over the loading bays with their numbers,
    the building's name, fire exits, a gutter along the eaves and downpipes */
    uFrames(a,X,Z,8,46,64,58,0,WD,.3,[.24,.25,.26]);let bay=1;
    for(const[side,cc,w,db,dh]of WD){if(side==='n'){const hd=db+dh,zf=Z(46);uBox(a,X(cc-w/2-.15),hd+.04,zf-.42,X(cc+w/2+.15),hd+.52,zf,[.32,.33,.34],39);
        for(const s2 of[-1,1])uBox(a,X(cc+s2*(w/2+.02))-(s2<0?.1:0),.0,zf-.1,X(cc+s2*(w/2+.02))+(s2>0?.1:0),hd+.04,zf,[.7,.55,.12],37,'b');
        uSign(a,[X(cc-.35),hd+.66,zf-.03],[0,0,-1],2.1,.3,UDEC.R.sign(3),[.12,.2,.36],0);uSign(a,[X(cc+1.0),hd+.62,zf-.03],[0,0,-1],.38,.38,UDEC.R.digit(bay++),[.86,.66,.12],1)}
      else{const xf=side==='w'?X(8)-.03:X(64)+.03;uSign(a,[xf,db+dh+.18,Z(cc)],[side==='w'?-1:1,0,0],1.3,.28,UDEC.R.sign(7),[.1,.45,.22],0)}}
    uSign(a,[X(36),5.5,Z(46)-.03],[0,0,-1],7.5,.95,UDEC.R.sign(2),[.12,.2,.36],0);
    uBox(a,X(8)-.2,6.82,Z(46)-.24,X(64)+.2,7.02,Z(46),[.34,.35,.36],39);uBox(a,X(8)-.2,6.82,Z(58),X(64)+.2,7.02,Z(58)+.24,[.34,.35,.36],39);
    for(const x of[11,21,31,41,51,61])for(const[zz,zo]of[[Z(46)-.12,-1],[Z(58)+.12,1]]){uCyl(a,[X(x),6.85,zz],[X(x),.18,zz],.055,[.34,.35,.36],39,8);uCyl(a,[X(x),.18,zz],[X(x),.06,zz+zo*.18],.055,[.34,.35,.36],39,8,true)}}
  S(8,46,64,58,7,7.3,[.5,.5,.52],[.45,.46,.48]);for(let x=12;x<62;x+=8)V(x,46.3,x+3,57.7,6.9,7,[.75,.78,.8]);/* skylights */
  /* pallet racks with gaps, stacked goods on them */
  both(m=>{const R=(x0,x1)=>[Math.min(m(x0),m(x1)),Math.max(m(x0),m(x1))];for(const[x0,x1]of[[10.5,15],[18,23]])for(const z of[49.2,54.4]){const[r0,r1]=R(x0,x1);S(r0,z,r1,z+1.1,0,.15,PM);S(r0,z,r1,z+1.1,1.3,1.42,PM);S(r0,z,r1,z+1.1,2.6,2.72,PM);
      for(const x of[r0-.012,r1-.1])S(x,z,x+.112,z+1.1,0,2.8,[.85,.45,.1]);for(let x=r0+.2;x<r1-.6;x+=1.2){const h1=PR(.6,1.1),h2=PR(.5,1.1),w2=prnd()<.5;if(UL){for(const[yb,hh]of[[.15,h1],[1.42,h2]]){const k=uR(0,1),A=X(x),B=Z(z+.075),C2=X(x+1),D2=Z(z+1.025);if(k<.45)uWrapped(a,A,yb,B,C2,yb+hh,D2);else if(k<.7&&hh>1)uDrumPallet(a,A,yb,B,C2,D2);else uCrate(a,A,yb,B,C2,yb+hh,D2)}}else{box(a,X(x+.5),.15,Z(z+.55),1,h1,.95,P.wood);box(a,X(x+.5),1.42,Z(z+.55),1,h2,.95,w2?P.wood:[.6,.55,.45])}}}
    for(const[x,z]of[[26,48.5],[14,56.5]]){const[q0,q1]=R(x,x+1.2);CRATE(q0,z,q1,z+1.2,0,1.2)}});
  /* mezzanine office in the middle, stairs up from each side */
  S(31,50,41,56,2.7,3,PM,[.5,.5,.52]);ST2(25,52.6,31,55,0,3,'e',PM,PM);RAIL(31,49.85,41,50,3,1,PM);RAIL(31,56,41,56.15,3,1,PM);
  for(const x of[31.2,40.8])for(const z of[50.2,55.8])S(x-.15,z-.15,x+.15,z+.15,0,2.7,PM);
  ROOM(33.5,51,38.5,55,3,5.4,[['w',53,2.4,3,2.2],['e',53,2.4,3,2.2],['n',36,2.6,3.9,1.1],['s',36,2.6,3.9,1.1]],UL?PCAB:[.8,.78,.7],.15);S(33.5,51,38.5,55,5.4,5.55,PM);
  if(UL){solid([],X((32+40)/2),0,Z((57+57.7)/2),40-32,1.3,57.7-57,[.5,.5,.5],[.5,.5,.5]);uBox(a,X(32.4),0,Z(57.02),X(39.6),1.1,Z(57.68),[.3,.3,.31],33,'b');for(let x=32.6;x<39.5;x+=1.2)uWrapped(a,X(x),0,Z(57.05),X(x+1.05),1.28,Z(57.65))}else S(32,57,40,57.7,0,1.3,[.85,.6,.1],[.8,.55,.1]);/* a forklift parked under it, back to the wall */

  /* ======== graphics: stencils, lights, clutter ======== */
  const LAMPS=[];for(const[x0,z0]of[[18,12.5],[54,12.5],[36,29],[15,27],[57,27],[16,52],[56,52],[36,53]]){let x=x0,z=z0,y=z<20?3.4:z>45?6.6:3.2;
    /* Ultra: these three sat inside a cabin or the tower box and lit the walls from within; mount them on the outside instead */
    if(UL&&z0===29){z=27.62;y=4.7}if(UL&&z0===27)continue;/* Ultra: no work lamp inside the offices; they get bulkhead lights over the doors instead */if(UL)uLamp(a,g,X(x),y,Z(z));else glow(x,y,z,.35,[2.3,2.1,1.6]);LAMPS.push([X(x),y,Z(z),.35])}
  for(const x of[8,24,36,48,64]){if(UL)uPole(a,g,X(x),Z(1),7.6,Math.PI/2);else{glow(x,8,1,.5,[2.4,2,1.4]);LAMPS.push([X(x),8,Z(1),.5])}}
  if(UL)for(const[x,z]of[[.3,22],[.3,40],[W-.3,22],[W-.3,40],[22,45.6],[50,45.6]]){/* floodlights on the fence and the warehouse front */uLamp(a,g,X(x),4.6,Z(z),1);LAMPS.push([X(x),4.6,Z(z),.5])}
  for(let k=0;k<90;k++){const x=PR(1,71),z=PR(1,57),y=floorAt(X(x),Z(z),.2,6);if(blockedAt(X(x),Z(z),.25,y+.05,y+1.5)||!(y<.05||Math.abs(y-C1)<.05))continue;{const s1=PR(.12,.35),s2=PR(.04,.12),s3=PR(.12,.35),c=[P.wood,P.metal,P.rust,[.75,.45,.12]][k%4],ry=PR(0,3);if(UL){}else box(a,X(x),y,Z(z),s1,s2,s3,c,null,ry)}}
  if(!UL)for(const[x,z]of[[20,20],[52,20],[36,44.5]])FIRES.push([X(x),.9,Z(z)]);/* Ultra: no burning barrels in a working port */for(const f of FIRES)SMOKE.push({x:f[0],y:f[1]+.2,z:f[2],h:7,s:1.2,n:5,r:.11});
  /* the rest of the port: rows of stacks beyond the fence, a ship out on the water */
  /* out of reach: plain boxes, no rounded edges (a bevelled box is several times the triangles and nobody gets close enough to see it) */
  BEVEL_ON=false;try{
  for(const[x0,x1,z0,z1]of[[-30,-3,2,58],[W+3,W+30,2,58],[-30,W+30,61,85]])for(let x=x0;x<x1-6;x+=PR(7,9))for(let z=z0;z<z1-2.4;z+=PR(2.6,3.2)){const n=1+Math.floor(PR(0,3.99));for(let k=0;k<n;k++){const c=CC[Math.floor(PR(0,6))];if(UL)uContainerFar(a,X(x),Z(z),X(x+6),Z(z+2.4),k*C1,(k+1)*C1-.04,c);else V(x,z,x+6,z+2.4,k*C1,(k+1)*C1-.04,c,c.map(v=>v*.85))}}
  if(!UL){V(10,-34,58,-22,-.6,7,[.25,.27,.3],[.4,.38,.36]);V(46,-33,56,-23,7,14,[.85,.85,.82])}
  else{/* Ultra: the ship at the berth, built rather than loaded (the textured model cost too much): a real hull form — flat bottom and bilge,
      a fine flared bow with a raised forecastle, a sheer rising fore and aft, a transom stern with its run cut up from the keel — dark topsides over red
      antifouling (material 47); the accommodation block 42% from the stern with the cargo fore and aft of it */
    const x0=X(9),x1=X(65),zc=Z(-28),BM=12.4,yk=-5.9,yd=6.6,HU=[.07,.08,.11];MATMAP.set(HU,47);
    const SH=uHull(a,x0,x1,zc,BM,yk,yd,HU);const xs=t=>x0+(x1-x0)*t,B=(x0,z0,x1,z1,y0,y1,c,m2)=>uBox(a,x0,y0,z0,x1,y1,z1,c,m2==null?39:m2),WH=[.74,.74,.71],GW=[.08,.09,.1],RD=[.38,.11,.09];
    /* accommodation: stepped decks, window bands on the quay side and the front, bridge with wings, funnel aft of it */
    const ax=xs(.3),aw=xs(.42)-ax,zq=zc+BM/2*.86,zf=zc-BM/2*.86;
    for(const[k,y0,y1,i]of[[0,yd,yd+2.6,0],[1,yd+2.6,yd+5.2,.4],[2,yd+5.2,yd+7.8,.8],[3,yd+7.8,yd+10.2,1.2]]){B(ax+i,zf+i*.3,ax+aw,zq-i*.3,y0,y1,WH,30);
      for(let x=ax+i+.6;x<ax+aw-1;x+=1.6)B(x,zq-i*.3,x+.9,zq-i*.3+.03,y0+1.1,y0+1.85,GW,30);for(let z=zf+i*.3+.6;z<zq-i*.3-1;z+=1.6)B(ax+aw,z,ax+aw+.03,z+.9,y0+1.1,y0+1.85,GW,30)}
    B(ax+aw-2.4,zc-BM/2-1.1,ax+aw,zc+BM/2+1.1,yd+10.2,yd+10.5,WH,30);B(ax+aw-2.4,zc-BM/2-1.1,ax+aw,zc+BM/2+1.1,yd+10.5,yd+11.6,WH,30);for(let z=zc-BM/2-.9;z<zc+BM/2+.9;z+=1.25)B(ax+aw,z,ax+aw+.03,z+.85,yd+10.7,yd+11.35,GW,30);
    B(ax+1.2,zc-1.6,ax+4.2,zc+1.6,yd+10.2,yd+14.2,[.2,.21,.23]);B(ax+1.15,zc-1.65,ax+4.25,zc+1.65,yd+12.9,yd+13.7,RD,30);uCyl(a,[ax+aw-1,yd+11.6,zc],[ax+aw-1,yd+16.5,zc],.08,[.6,.6,.58],33,6);
    /* lifeboat in its davit on the quay side, the hatch coamings under the cargo */
    uBox(a,ax+.6,yd+2.9,zq+.05,ax+5.2,yd+4.1,zq+1.5,[.85,.38,.1],30);
    for(const[t0,t1]of[[.06,.29],[.44,.84]]){for(let x=xs(t0);x+12.3<=xs(t1);x+=12.6){B(x,zc-BM/2+.9,x+12.3,zc+BM/2-.9,yd,yd+.9,[.24,.25,.26]);for(let r=0;r<4;r++){const z=zc-5.05+r*2.55,n=1+Math.floor(PR(0,2.99));for(let k=0;k<n;k++)uContainerFar(a,x+.1,z,x+12.2,z+2.44,yd+.9+k*C1,yd+.9+(k+1)*C1-.04,CC[Math.floor(PR(0,6))])}}}
    /* the line's name on the side, the anchor in its hawse at the bow, mooring lines out to the quay bollards */
    uDecal(a,[xs(.62),2.6,zc+BM/2+.012],null,[0,1,0],[0,0,1],14,7,UDEC.R.logo(1),0);
    {const t=.93,hb=SH.hb(t,.8),ax2=xs(t);uBox(a,ax2-.7,3.6,zc+hb-.1,ax2+.7,4.8,zc+hb+.06,[.05,.05,.05],33);uBox(a,ax2-.18,2.9,zc+hb+.02,ax2+.18,4.0,zc+hb+.16,[.24,.22,.2],33)}
    for(const[t,xq]of[[.05,6],[.13,14],[.86,58],[.95,66]]){const hb=SH.hb(t,1),p=[xs(t),SH.yd(t)+.3,zc+hb],q=[X(xq),.62,Z(1.6)],mid=[(p[0]+q[0])/2,(p[1]+q[1])/2-.8,(p[2]+q[2])/2];uCyl(a,p,mid,.028,[.2,.19,.16],33,5);uCyl(a,mid,q,.028,[.2,.19,.16],33,5)}
    WATERB=[[x0,zc-BM/2,x1,zc+BM/2,-2.2,yd,.04,.045,.05],[ax,zf,ax+aw,zq,yd,yd+11.6,.3,.31,.31],[-260,Z(-.4),260,Z(60),-2.2,1.1,.13,.13,.12]]}
  if(!UL)for(let x=12;x<44;x+=6.2)for(let k=0;k<2;k++){const c=CC[Math.floor(PR(0,6))];if(UL)for(let r=0;r<3;r++)uContainerFar(a,X(x),Z(-32+r*2.67),X(x+6),Z(-32+r*2.67+2.6),7+k*C1,7+(k+1)*C1-.04,c);else V(x,-32,x+6,-24,7+k*C1,7+(k+1)*C1-.04,c)}
  }finally{BEVEL_ON=true}
  for(const[x0,z0,x1,z1]of[[-2,-2,0,22.6],[-2,31.4,0,60],[W,-2,W+2,22.6],[W,31.4,W+2,60],[-2,-2,W+2,0],[-2,58,W+2,60],/* round the gate bays */[-7.5,22.3,-5.3,31.7],[-5.5,22.3,-1.5,22.6],[-5.5,31.4,-1.5,31.7],[W+5.3,22.3,W+7.5,31.7],[W+1.5,22.3,W+5.5,22.6],[W+1.5,31.4,W+5.5,31.7]])COLL.push({x0:X(x0),x1:X(x1),y0:0,y1:40,z0:Z(z0),z1:Z(z1),nd:1});

  if(UL){/* ======== Ultra dressing: paint, the crane's detail, floodlight masts (all visual) ======== */
    const D2=(x,z,ux,uz,w,h,rect,paint)=>uDecal(a,[X(x),.006,Z(z)],null,[ux,0,uz],[0,1,0],w,h,rect,paint);
    for(let x=.4;x<W-1;x+=1.7)D2(x+.8,.32,0,-1,1.6,.4,UDEC.R.stripes(),2);/* hazard stripes along the quay edge */
    for(const xx of[[10,20],[24,31]])for(const f of[0,1]){const a0=f?mx(xx[1]):xx[0],a1=f?mx(xx[0]):xx[1];uLine(a,X(a0),Z(14.75),X(a1),Z(14.75),.14,2);uLine(a,X(a0),Z(17.65),X(a1),Z(17.65),.14,2)}
    for(const xx of[[7,14],[18,28]])for(const f of[0,1]){const a0=f?mx(xx[1]):xx[0],a1=f?mx(xx[0]):xx[1];uLine(a,X(a0),Z(40.75),X(a1),Z(40.75),.14,2)}
    uLine(a,X(29.6),Z(22.6),X(42.4),Z(22.6),.12,0);uLine(a,X(29.6),Z(35.4),X(42.4),Z(35.4),.12,0);/* bay outline round the tower */
    D2(20,6.4,0,-1,1.5,1.5,UDEC.R.bay(0),2);D2(52,6.4,0,-1,1.5,1.5,UDEC.R.bay(1),2);D2(27.5,20.6,0,-1,1.4,1.4,UDEC.R.bay(3),0);D2(44.5,20.6,0,-1,1.4,1.4,UDEC.R.bay(4),0);D2(36,39.6,0,-1,1.4,1.4,UDEC.R.bay(5),0);
    D2(6.2,29,1,0,3.2,.8,UDEC.R.clear(),2);D2(mx(6.2),29,-1,0,3.2,.8,UDEC.R.clear(),2);D2(9,8,0,-1,2.4,.6,UDEC.R.arrow(),0);D2(mx(9),8,0,1,2.4,.6,UDEC.R.arrow(),0);
    D2(36,44.6,0,-1,2.6,.65,UDEC.R.nosmoke(),3);
    for(const[x,z,f]of[[-2.3,12,0],[-2.3,46,0],[W+2.3,12,Math.PI],[W+2.3,46,Math.PI]])uMast(a,g,X(x),Z(z),26,f);}
  /* ---- objectives (attackers come from the west) and spawns ---- */
  bombSites(a,[{n:'A',x:X(60),z:Z(8.3),y:0,r:2.8},{n:'B',x:X(54),z:Z(51.8),y:0,r:2.8}]);
  const sp=[[3,24],[3,30],[3,36],[6,26],[6,34],[3,44],[4,52],[3,10],[6,12],[6,40]];
  protoSpawns(K,[...sp,...sp.map(([x,z])=>[mx(x),z]),[36,20.5],[36,38],[20,32],[52,32],[36,10],[36,44.8],[20,8],[52,8],[36,29,C1],[18,11,C1],[54,11,C1]].map(([x,z,y])=>[x,z,y==null?.5:y]));
  ROAMS=[[20,11,8,3,C1,12],[52,11,8,3,C1,12],[36,29,8,6,C1,16],[14.5,27,6,3,2.8,12],[57.5,27,6,3,2.8,12],[36,53,6,4,3,10]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  MAT=0;buildHills([{n:'TOWER',x:X(36),z:Z(29),w:10,d:10,y:C1},{n:'QUAY',x:X(36),z:Z(8),w:9,d:9,y:0},{n:'WAREHOUSE',x:X(36),z:Z(53),w:8,d:5,y:3},{n:'WEST OFFICE',x:X(14.5),z:Z(27.2),w:8,d:4,y:0},{n:'EAST OFFICE',x:X(57.5),z:Z(27.2),w:8,d:4,y:0}]);
  mountLamps(a,LAMPS);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
PROTO_MAPS.yard6=genYard6;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.yard6)ENVS.yard6=ENVS.def;
  /* Ultra: an overcast evening. A low grey deck, the sun only a faint glow behind it (weak, soft shadows), cool even skylight,
     the floodlights on and pooling warm light; no sun shafts */
  if(!ENVS.yard6_u)ENVS.yard6_u={sky:[.44,.47,.52],fog:[.43,.45,.49],sun:[.4,.38,.35],amb:[.6,.63,.7],fd:.0105,zen:[.3,.33,.38],halo:[.62,.6,.56],cloud:2,bloom:.1,lightK:1.2,shaft:0,rain:1}}}
