/* ================= MERIDIAN (M5.5 v3): an original superyacht map, laid out like a real yacht =================
   Plan: x from the stern (0) to the bow tip (100), z from starboard (0) to port (20); world = plan - (50,10).
   Four decks: lower (y 0, waterline: beach club, garage, engine room, crew, guests), main (y 3.4: aft deck, salon,
   dining, lobby, galley, owner's suite, foredeck), upper (y 6.8: aft deck, sky lounge, captain, bridge with wings)
   and a small sun deck (y 10.2: jacuzzi, bar, radar arch, sky gym). Side decks run both sides of the main and upper
   decks; a crew corridor runs down the lower deck. Each zone has its own colour so you know where you are.
   Fall overboard and you have 5 seconds to climb back up from the swim platform before you drown. See docs/plans/m5.5-meridian.md. */
/* side doors in the superstructure walls, per deck and side (z<10 starboard); 46.4 is the captain's window */
const MER_SIDE={L2s:[20,30,40,47.5,57,66,75],L2p:[20,30,40,50,57,66,75],L3s:[22,36,45,52,67,74],L3p:[22,36,42.5,46.4,50.3,60,67,74]},merSide=(y,z)=>MER_SIDE[(y<5?'L2':'L3')+(z<10?'s':'p')];
let MER_DOORS=[],MER_DROPPED=[];const MER={L2:3.4,L3:6.8,L4:10.2,SEA:-2.9,TIP:100,BOX:78};if(typeof PLAYB!=='undefined')PLAYB.meridian=[52,12];
/* the bow's half-width at px (yacht coords): a full, convex entry that closes to a fine point at the stem */
MER.hw=px=>{const t=(px-MER.BOX)/(MER.TIP-MER.BOX);return t<=0?10:t>=1?0:10*(1-Math.pow(t,1.7))};
function merInHull(x,z){const px=x+50,pz=z+10;if(px<0||pz<0||pz>20)return false;if(px<=MER.BOX)return true;if(px>=MER.TIP)return false;return Math.abs(pz-10)<=MER.hw(px)}
/* boxes along a polyline P ([x,z] yacht coords) from y0 to y1: each segment's outer face lies on the line, th thick toward the centre line (z 10);
   centred=1 puts the line through the middle (thin trims and LED strips) */
/* accent LED lines glow but don't light the yacht (they'd tint everything cyan) */
function merLed(f){const lb=LAMP_BOOST;LAMP_BOOST=0;try{f()}finally{LAMP_BOOST=lb}}
function merChords(m,P,y0,y1,th,c,centred){for(let i=0;i<P.length-1;i++){const[ax,az]=P[i],[bx,bz]=P[i+1],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<.01)continue;
  let nx=-dz/L,nz=dx/L;const mx=(ax+bx)/2,mz=(az+bz)/2;const inz=10-mz;if(Math.abs(inz)>.05?nz*inz<0:nx>0){nx=-nx;nz=-nz}const o=centred?0:th/2;
  box(m,mx+nx*o-50,y0,mz+nz*o-10,th,y1-y0,L+.06,c,c,Math.atan2(dx,dz))}}
/* trimaran wings / balconies, between the side doors: starboard and port staggered */
const MER_BS=[[21.5,27.5],[41.5,47.5],[58.5,64.5]],MER_BP=[[31.5,37.5],[50.5,56.5],[67.5,73.5]];
const MER_DARK=/dark/.test(location.search);
function genMeridian(){merSun(true);MAP=56;seed=5505;PS=5505;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SPAWN_AX=0;const a=[],g=[];
  const K=protoKit(a,g,50,10),{X,Z,SH,SL,RAIL,glow}=K;let{ST}=K;const L2=MER.L2,L3=MER.L3,L4=MER.L4,SEA=MER.SEA,TIP=MER.TIP,BX=MER.BOX;
  /* a wall or post that runs up to a deck would put its top face exactly in the deck surface (they flicker against each other):
     stop anything taller than a slab 2 cm short of a deck level, inside the slab where its top can't be seen */
  const DECKS=[L2,L3,L4,L4+2.8],tr=(y0,y1)=>y1-y0>.35&&DECKS.some(d=>Math.abs(y1-d)<.004)?y1-.02:y1;
  const S0=(x0,z0,x1,z1,y0,y1,...r)=>K.S(x0,z0,x1,z1,y0,tr(y0,y1),...r),V0=(x0,z0,x1,z1,y0,y1,...r)=>K.V(x0,z0,x1,z1,y0,tr(y0,y1),...r);
  /* furniture rule: anything that stands on a deck and looks solid IS solid (no walking through sofas and tables),
     and nothing solid stands in the 1.2 m in front of or behind a door: such a piece is left out */
  const FLOORY=[0,MER.L2,MER.L3,MER.L4],isProp=(x0,z0,x1,z1,y0,y1,c)=>{const w=x1-x0,d=z1-z0;return FLOORY.some(f=>Math.abs(y0-f)<.12)&&y1-y0>=.3&&y1-y0<=2.3&&Math.min(w,d)>=.25&&Math.max(w,d)<=5&&w*d<=10&&!(c&&c[0]+c[1]+c[2]>2.5)};
  let PROPS=false;/* the rule applies once the hull and decks are built */
  const S=(x0,z0,x1,z1,y0,y1,c,...r)=>{if(PROPS&&(isProp(x0,z0,x1,z1,y0,y1,c)&&inDoorZone(x0,z0,x1,z1,y0)||onDropped(x0,z0,x1,z1,y0))){DROPPED.push([x0,z0,x1,z1,y0,y1]);return}return S0(x0,z0,x1,z1,y0,y1,c,...r)},
        V=(x0,z0,x1,z1,y0,y1,c,...r)=>{if(PROPS&&isProp(x0,z0,x1,z1,y0,y1,c))return S(x0,z0,x1,z1,y0,y1,c,...r);if(PROPS&&onDropped(x0,z0,x1,z1,y0)){DROPPED.push([x0,z0,x1,z1,y0,y1]);return}return V0(x0,z0,x1,z1,y0,y1,c,...r)};
  /* whatever sat on a piece that was left out goes with it (a plant on a console, a lamp on a side table) */
  const onDropped=(x0,z0,x1,z1,y0)=>DROPPED.some(d=>Math.abs(d[5]-y0)<.06&&x1>d[0]&&x0<d[2]&&z1>d[1]&&z0<d[3]);
  const DROPPED=[];MER_DROPPED=DROPPED;
  GROUNDF=(x,z)=>merInHull(x,z)?0:SEA;
  /* palette: white superstructure, teak decks, steel; one colour per interior zone */
  const C={hull:[.8,.81,.82],navy:[.1,.15,.26],glass:[.36,.47,.58],teak:[.64,.5,.34],teak2:[.55,.42,.28],steel:[.7,.72,.74],rail:[.78,.8,.82],sea:[.1,.3,.42],water:[.3,.62,.74],
    beach:[.36,.62,.62],crew:[.5,.56,.5],crewW:[.62,.66,.6],eng:[.26,.27,.29],engW:[.38,.39,.4],pipe:[.75,.42,.2],guest:[.42,.52,.7],guestW:[.75,.78,.84],
    salon:[.84,.78,.66],salonW:[.78,.7,.56],wood:[.42,.28,.18],lobby:[.55,.6,.68],galley:[.74,.76,.78],suite:[.3,.35,.5],suiteW:[.8,.76,.7],
    gun:[.17,.19,.22],led:[.45,2.05,2.6],sky:[.2,.25,.4],skyW:[.32,.36,.5],bridge:[.48,.36,.24],bridgeW:[.86,.66,.36],cream:[.84,.8,.72],sofa:[.7,.66,.6],dark:[.22,.24,.26],gl:[.45,.74,.82]};
  /* materials: registered before any geometry, because box() reads the material when it is called */
  const P={steelT:[.76,.78,.8],brass:[.78,.62,.34],chrome:[.76,.78,.8],orange:[.95,.42,.12],red:[.7,.12,.1],green:[.12,.6,.25],yellow:[.9,.74,.1],black:[.08,.08,.09],
    linen:[.82,.8,.76],rugS:[.62,.5,.4],rugK:[.3,.34,.46],art1:[.25,.45,.6],art2:[.7,.42,.26],art3:[.36,.5,.34],plant:[.24,.42,.22],pot:[.8,.78,.74],
    screen:[.7,1.9,2.4],navR:[2.4,.3,.2],navG:[.3,2.2,.6],navW:[1.8,1.8,1.7],warm:[1.6,1.3,.9],stool:[.32,.26,.2],leather:[.36,.24,.16],tile:[.8,.8,.78],coast:[.42,.5,.46],coast2:[.52,.6,.58],boat:[.95,.95,.96],sail:[.98,.98,.96]};
  /* surfaces: the sea and the jacuzzi ripple and reflect; teak is planked; galley, lobby and crew floors are tiled; engine room walls are plated; window bands show the room behind */
  for(const c of[C.sea,C.water])MATMAP.set(c,8);for(const c of[C.teak,C.teak2,C.wood,P.stool])MATMAP.set(c,11);for(const c of[C.galley,C.lobby,C.crew,P.tile])MATMAP.set(c,2);
  MATMAP.set(C.engW,16);MATMAP.set(C.glass,25);MATMAP.set(C.beach,20);for(const c of[C.hull,C.navy,C.steel,C.rail,C.cream,C.sofa,C.salon,C.sky,C.suite,C.guest,C.beach,C.bridge,C.dark,C.pipe,C.gl,...Object.values(P)])if(!MATMAP.has(c))MATMAP.set(c,0);
  /* art pass 2 finishes: each surface gets a real material.
     Floors: carpet in the guest spaces, marble in the lobbies, teak in the beach club, lacquered boards on the bridge and in the dining room, steel plate in the engine rooms.
     Walls: painted panelling in the cabins and lounges, lacquered veneer in the salon and bridge. Steel is brushed, upholstery tufted, the hull glossy. */
  const FLOORC=new Map([[C.salon,[[.72,.62,.5],18]],[C.sky,[[.26,.3,.44],18]],[C.suite,[[.36,.38,.5],18]],[C.guest,[[.5,.56,.68],18]],[C.lobby,[[.8,.78,.74],19]],
    [C.beach,[[.66,.52,.36],23]],[C.bridge,[[.46,.32,.2],24]],[C.wood,[[.44,.29,.18],24]],[C.eng,[[.42,.44,.46],21]],[C.galley,[[.76,.77,.78],2]],[C.crew,[[.6,.62,.6],2]]]);
  for(const c of[C.crewW,C.guestW,C.suiteW,C.skyW])MATMAP.set(c,20);for(const c of[C.salonW,C.bridgeW,C.wood])MATMAP.set(c,24);
  for(const c of[C.steel,C.rail,C.dark,C.pipe,P.chrome,P.steelT,P.brass])MATMAP.set(c,21);for(const c of[C.sofa,C.cream,P.leather,P.linen])MATMAP.set(c,22);
  for(const c of[C.teak,C.teak2])MATMAP.set(c,23);for(const c of[C.hull,C.navy,P.boat,C.gun])MATMAP.set(c,25);
  const LAMPS=[];
  /* a recessed downlight: a chrome trim ring flush under the ceiling, a dark reflector and the lit diffuser set into it (y = the ceiling's underside) */
  const DLT=(x,y,z,s,c)=>{const o=s*.62,i=s*.42;for(const[a0,b0,a1,b1]of[[-o,-o,o,-i],[-o,i,o,o],[-o,-i,-i,i],[i,-i,o,i]])V0(x+a0,z+b0,x+a1,z+b1,y-.03,y,P.chrome);V0(x-i,z-i,x+i,z+i,y-.004,y,[.05,.05,.06]);box(g,X(x),y-.03,Z(z),i*1.9,.006,i*1.9,c)};
  const lamp=(x,y,z)=>{DLT(x,y,z,.3,[2.4,2.1,1.6]);const l=[X(x),y,Z(z),.3];l.flush=1;LAMPS.push(l)};
  /* floor finish for a zone. Tiles are laid at the end, with every stairwell that reaches that deck cut out of them (a tile laid over a stair opening looks like the floor runs across the entrance) */
  const FLQ=[],STQ=[],FL=(x0,z0,x1,z1,y,c)=>FLQ.push([x0,z0,x1,z1,y,c]);
  {const st0=ST;ST=function(x0,z0,x1,z1,y0,y1){STQ.push([x0,z0,x1,z1,y0,y1]);return st0.apply(this,arguments)}}
  const cut=(r,h)=>{const[x0,z0,x1,z1]=r;if(h[0]>=x1||h[2]<=x0||h[1]>=z1||h[3]<=z0)return[r];const o=[];
    if(h[0]>x0)o.push([x0,z0,h[0],z1]);if(h[2]<x1)o.push([h[2],z0,x1,z1]);const a=Math.max(x0,h[0]),b=Math.min(x1,h[2]);if(h[1]>z0)o.push([a,z0,b,h[1]]);if(h[3]<z1)o.push([a,h[3],b,z1]);return o};
  const layFloors=()=>{let k=0;for(const q of FLQ){const f=FLOORC.get(q[5]);if(f){const c=f[0].slice();MATMAP.set(c,f[1]);q[5]=c}}for(const[x0,z0,x1,z1,y,c]of FLQ){let rs=[[x0,z0,x1,z1]];
    for(const t of STQ)if(Math.abs(t[5]-y)<.05)rs=rs.flatMap(r=>cut(r,[t[0]-.05,t[1]-.05,t[2]+.05,t[3]+.05]));
    /* a hair of height apart per zone, so two finishes that meet can never flicker */
    const dy=.04+(k++%4)*.004;for(const[a0,b0,a1,b1]of rs)if(a1-a0>.05&&b1-b0>.05)V(a0,b0,a1,b1,y,y+dy,c);
    /* depth: a skirting board where a wall stands along the zone's edge (not across doorways or open sides), and an inlaid border on carpet and marble */
    {const wallAt=(x,z)=>blockedAt(X(x),Z(z),.12,y+.4,y+1.4),SK=[.16,.15,.15],fy=y+dy;
      const piece=(ax,fix,u,e,inn)=>{let segs=[[u,e]];for(const d of DOORS){if(Math.abs(d.y-y)>.6)continue;const hit=ax?(fix>d.z0-.4&&fix<d.z1+.4):(fix>d.x0-.4&&fix<d.x1+.4);if(!hit)continue;const p0=ax?d.x0:d.z0,p1=ax?d.x1:d.z1;segs=segs.flatMap(([a,b])=>b<=p0||a>=p1?[[a,b]]:[[a,p0],[p1,b]].filter(([q,r])=>r-q>.05))}for(const[a,b]of segs)if(b-a>.1){if(ax)V0(a,Math.min(fix,fix+inn),b,Math.max(fix,fix+inn),fy,fy+.1,SK);else V0(Math.min(fix,fix+inn),a,Math.max(fix,fix+inn),b,fy,fy+.1,SK)}};
      const run=(ax,fix,a,b,out,inn)=>{let u=null;for(let t=a;t<=b+1e-6;t+=.1){const ok=ax?wallAt(t,fix+out):wallAt(fix+out,t);if(ok&&u===null)u=t;if((!ok||t+.1>b)&&u!==null){const e=ok?b:t;if(e-u>.3)piece(ax,fix,u,e,inn);u=null}}};
      run(1,z0,x0,x1,-.2,.025);run(1,z1,x0,x1,.2,-.025);run(0,x0,z0,z1,-.2,.025);run(0,x1,z0,z1,.2,-.025);
      const mt=MATMAP.get(c);if((mt===18||mt===19)&&rs.length===1&&x1-x0>2.4&&z1-z0>2.4){const B=mt===18?[.2,.19,.2]:P.brass,i=.45,w=mt===18?.12:.03;
        for(const[a0,b0,a1,b1]of[[x0+i,z0+i,x1-i,z0+i+w],[x0+i,z1-i-w,x1-i,z1-i],[x0+i,z0+i,x0+i+w,z1-i],[x1-i-w,z0+i,x1-i,z1-i]])V0(a0,b0,a1,b1,fy,fy+.003,B)}}
    /* and a panelled ceiling over the same room, open over every stair that climbs out of it */
    let cs=[[x0,z0,x1,z1]];for(const t of STQ)if(Math.abs(t[4]-y)<.05&&t[5]>y+.5)cs=cs.flatMap(r=>cut(r,[t[0]-.15,t[1]-.15,t[2]+.15,t[3]+.15]));
    const cy=y<.5?L2-.3:y<L2+.5?L3-.3:y<L3+.5?L4-.3:L4+2.5;for(const[a0,b0,a1,b1]of cs)if(a1-a0>.05&&b1-b0>.05){V(a0,b0,a1,b1,cy-.1,cy,CEIL);
      /* coffered ceiling: a dropped band round the edge and shadow-gap lines across it */
      const cb=cy-.1,bw=.34;if(a1-a0>1.6&&b1-b0>1.6){for(const[p0,q0,p1,q1]of[[a0,b0,a1,b0+bw],[a0,b1-bw,a1,b1],[a0,b0+bw,a0+bw,b1-bw],[a1-bw,b0+bw,a1,b1-bw]])V0(p0,q0,p1,q1,cb-.09,cb,CEIL);
        const nx=Math.max(1,Math.round((a1-a0)/3.2));for(let i=1;i<nx;i++){const x=a0+(a1-a0)*i/nx;V0(x-.02,b0+bw,x+.02,b1-bw,cb-.003,cb,CEILD)}}}}};
  const CEIL=[.9,.89,.86],CEILD=[.36,.36,.37];MATMAP.set(CEIL,25);/* smooth plaster ceilings (gloss paint), not panels */
  const bow=x=>MER.hw(x);
  const SLX=(x0,z0,x1,z1,y,holes,c1,c2)=>{SL(x0,z0,x1,z1,y,holes,c1,c2);for(const[a,b,c,d]of holes){for(const[p,q,r,t]of[[a,b,c,b+.03],[a,d-.03,c,d],[a,b,a+.03,d],[c-.03,b,c,d]])V0(p,q,r,t,y-.32,y-.004,C.hull);for(const[p,q,r,t]of[[a-.07,b-.07,c+.07,b-.005],[a-.07,d+.005,c+.07,d+.07],[a-.07,b-.005,a-.005,d+.005],[c+.005,b-.005,c+.07,d+.005]])V0(p,q,r,t,y-.004,y+.03,C.hull)}};/* and a white lip over the slab edge round the top */
  /* a cross wall (along z) from z0 to z1 at x, with door gaps [centre, width] (door tops 2.4 m) */
  const DOORS=[];MER_DOORS=DOORS;
  /* ---- furniture kit: every piece built from parts (plinth, base, cushions, arms, legs), one collider with the old footprint ---- */
  const COLB=(x0,z0,x1,z1,y0,y1)=>COLL.push({x0:X(x0),x1:X(x1),y0,y1,z0:Z(z0),z1:Z(z1)}),DK=[.09,.09,.1];
  const SOFA=(x0,z0,x1,z1,y,col,back)=>{y+=.003;const al=back==='n'||back==='s',L0=al?x0:z0,L1=al?x1:z1,bk=al?(back==='n'?z0:z1):(back==='w'?x0:x1),fr=al?(back==='n'?z1:z0):(back==='w'?x1:x0),d=fr>bk?1:-1;
      const R=(a0,b0,a1,b1,ya,yb,c)=>{const A0=Math.min(a0,a1),A1=Math.max(a0,a1),B0=Math.min(b0,b1),B1=Math.max(b0,b1);if(al)V0(A0,B0,A1,B1,ya,yb,c);else V0(B0,A0,B1,A1,ya,yb,c)};
      const sm=L1-L0<=1.4;if(sm){for(const[a,b]of[[L0+.06,bk+d*.06],[L1-.1,bk+d*.06],[L0+.06,fr-d*.1],[L1-.1,fr-d*.1]])R(a,b,a+.04,b+d*.04,y,y+.16,P.chrome);R(L0,bk,L1,fr,y+.16,y+.3,col)}else{R(L0+.07,bk+d*.07,L1-.07,fr-d*.07,y,y+.09,DK);R(L0,bk,L1,fr,y+.09,y+.3,col)}const arm=sm?.1:.17;if(arm){R(L0,bk,L0+arm,fr,y+.3,y+.62,col);R(L1-arm,bk,L1,fr,y+.3,y+.62,col)}
      R(L0+arm,bk,L1-arm,bk+d*.12,y+.3,y+.84,col);const n=Math.max(1,Math.round((L1-L0-2*arm)/.8)),w=(L1-L0-2*arm)/n;
      for(let i=0;i<n;i++){const a=L0+arm+i*w+.012,b=a+w-.024;R(a,bk+d*.12,b,fr-d*.02,y+.3,y+.45,col);R(a,bk+d*.12,b,bk+d*.3,y+.45,y+.8,col)}};
  /* a bed with its head to one wall: a dark recessed plinth, a wood frame, mattress, a duvet folded back, pillows, a tall channel-tufted headboard
     with a lit shelf, bedside tables with lamps. One solid collider 0.6 m tall, as before */
  const BED=(x0,z0,x1,z1,y,head,side=true)=>{y+=.003;COLB(x0,z0,x1,z1,y,y+.6);const zl=head==='n'||head==='s',Lh=zl?(head==='n'?z0:z1):(head==='w'?x0:x1),Lf=zl?(head==='n'?z1:z0):(head==='w'?x1:x0),d=Lf>Lh?1:-1,W0=zl?x0:z0,W1=zl?x1:z1;
    const R=(u0,u1,w0,w1,ya,yb,c)=>{const a=Lh+d*u0,b=Lh+d*u1,A0=Math.min(a,b),A1=Math.max(a,b);if(zl)V0(w0,A0,w1,A1,ya,yb,c);else V0(A0,w0,A1,w1,ya,yb,c)},Ln=Math.abs(Lf-Lh),Wd=W1-W0;
    R(.1,Ln-.08,W0+.08,W1-.08,y,y+.12,DK);R(0,Ln,W0,W1,y+.12,y+.3,C.wood);R(.02,Ln-.02,W0+.03,W1-.03,y+.3,y+.52,P.linen);
    R(.55,Ln+.02,W0-.01,W1+.01,y+.52,y+.58,[.34,.4,.52]);R(.55,.75,W0-.012,W1+.012,y+.58,y+.6,[.88,.86,.82]);
    const np=Wd>2.2?3:2;for(let i=0;i<np;i++){const w=(Wd-.3)/np,a=W0+.15+i*w;R(.08,.48,a+.03,a+w-.03,y+.52,y+.66,[.95,.94,.92])}
    R(-.12,0,W0-.15,W1+.15,y,y+1.35,P.leather);const nc=Math.max(4,Math.round((Wd+.3)/.32));for(let i=0;i<nc;i++){const w=(Wd+.3)/nc,a=W0-.15+i*w;R(0,.06,a+.015,a+w-.015,y+.35,y+1.25,P.leather)}
    R(-.14,.04,W0-.2,W1+.2,y+1.35,y+1.39,C.wood);merLed(()=>{if(zl)box(g,X((W0+W1)/2),y+1.34,Z(Lh+d*.045),Wd+.3,.006,.015,[1.9,1.55,1.1]);else box(g,X(Lh+d*.045),y+1.34,Z((W0+W1)/2),.015,.006,Wd+.3,[1.9,1.55,1.1])});
    if(side)for(const sw of[-1,1]){const c=sw<0?W0-.62:W1+.62;R(.05,.5,c-.25,c+.25,y,y+.08,DK);R(.03,.52,c-.27,c+.27,y+.08,y+.5,C.wood);R(.03,.52,c-.27,c+.27,y+.5,y+.53,P.chrome);
      R(.22,.32,c-.05,c+.05,y+.53,y+.56,P.brass);R(.26,.28,c-.01,c+.01,y+.56,y+.85,P.brass);R(.15,.39,c-.12,c+.12,y+.82,y+1.04,P.linen);merLed(()=>{if(zl)box(g,X(c),y+.815,Z(Lh+d*.27),.2,.004,.2,[1.9,1.6,1.1]);else box(g,X(Lh+d*.27),y+.815,Z(c),.2,.004,.2,[1.9,1.6,1.1])})}};
  const TABLE=(x0,z0,x1,z1,y,h,top,base)=>{y+=.003;V0(x0,z0,x1,z1,y+h-.05,y+h,top);const w=x1-x0,d=z1-z0;if(h<.6){V0(x0+.15,z0+.15,x1-.15,z1-.15,y,y+.05,DK);V0(x0+.25,z0+.25,x1-.25,z1-.25,y+.05,y+h-.05,base)}
      else{const ax=w>=d;for(const f of[.2,.8]){const cx=ax?x0+w*f:(x0+x1)/2,cz=ax?(z0+z1)/2:z0+d*f;V0(cx-.09,cz-.09,cx+.09,cz+.09,y+.04,y+h-.05,base);V0(cx-(ax?.18:d*.32),cz-(ax?d*.32:.18),cx+(ax?.18:d*.32),cz+(ax?d*.32:.18),y,y+.04,base)}}};
  const BAR=(x0,z0,x1,z1,y,h,body)=>{y+=.003;V0(x0+.08,z0+.08,x1-.08,z1-.08,y,y+.1,DK);V0(x0+.03,z0+.03,x1-.03,z1-.03,y+.1,y+h-.06,body);V0(x0-.05,z0-.05,x1+.05,z1+.05,y+h-.06,y+h,P.chrome);
      merLed(()=>{for(const[a0,b0,a1,b1]of[[x0,z0-.02,x1,z0],[x0,z1,x1,z1+.02],[x0-.02,z0,x0,z1],[x1,z0,x1+.02,z1]])box(g,X((a0+a1)/2),y+h-.075,Z((b0+b1)/2),Math.max(.02,a1-a0),.012,Math.max(.02,b1-b0),[1.8,1.6,1.3])})};
  /* a dining or desk chair facing (fx,fz): four legs, a seat with a cushion, a back */
  const CHAIR=(x,z,y,fx,fz,col)=>{y+=.003;const s=.23;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])V0(x+a*s-.025+a*-.02,z+b*s-.025+b*-.02,x+a*s+.025+a*-.02,z+b*s+.025+b*-.02,y,y+.44,DK);V0(x-s,z-s,x+s,z+s,y+.44,y+.48,DK);V0(x-s+.02,z-s+.02,x+s-.02,z+s-.02,y+.48,y+.54,col);
      const bx=x-fx*(s-.03),bz=z-fz*(s-.03);V0(fx?bx-.03:x-s,fz?bz-.03:z-s,fx?bx+.03:x+s,fz?bz+.03:z+s,y+.48,y+.98,col)};
  /* a bar stool: base plate, stem, footrest ring, seat */
  const STOOL=(x,z,y,h)=>{y+=.003;V0(x-.18,z-.18,x+.18,z+.18,y,y+.025,P.chrome);V0(x-.03,z-.03,x+.03,z+.03,y+.025,y+h-.07,P.chrome);for(const[a0,b0,a1,b1]of[[-.15,-.15,.15,-.13],[-.15,.13,.15,.15],[-.15,-.15,-.13,.15],[.13,-.15,.15,.15]])V0(x+a0,z+b0,x+a1,z+b1,y+h*.38,y+h*.38+.02,P.chrome);V0(x-.2,z-.2,x+.2,z+.2,y+h-.07,y+h,P.leather)};
  const PLANT=(x0,z0,x1,z1,y0,y1)=>{const cx=(x0+x1)/2,cz=(z0+z1)/2,r=Math.min(x1-x0,z1-z0)/2,H=y1-y0,G=[[.16,.36,.18],[.22,.44,.2],[.12,.3,.15]];V0(cx-r*.5,cz-r*.5,cx+r*.5,cz+r*.5,y0,y0+.03,[.2,.15,.1]);
    for(let i=0;i<9;i++){const a=i/9*Math.PI,h=H*(.55+.45*((i*37)%10)/10),w=r*(.9+.3*(i%3)/2);box(a0Mesh(),X(cx),y0,Z(cz),.035,h,w*2,G[i%3],G[i%3],a)}};
  const a0Mesh=()=>a;
  const GUARD=(x0,z0,x1,z1,y)=>{S(x0,z0,x1,z1,y,y+.95,C.hull);V0(x0-.02,z0-.02,x1+.02,z1+.02,y+.95,y+1,P.chrome)};
  const ROOM=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{const th=t||.3;for(const[sd,cc,w,b]of doors){const yb=b!=null?b:y0;/* the door's 4th value is its absolute floor height */
      if(sd==='n')DOORS.push({x0:cc-w/2,x1:cc+w/2,z0:z0,z1:z0+th,y:yb,ax:'z'});else if(sd==='s')DOORS.push({x0:cc-w/2,x1:cc+w/2,z0:z1-th,z1:z1,y:yb,ax:'z'});
      else if(sd==='w')DOORS.push({x0:x0,x1:x0+th,z0:cc-w/2,z1:cc+w/2,y:yb,ax:'x'});else DOORS.push({x0:x1-th,x1:x1,z0:cc-w/2,z1:cc+w/2,y:yb,ax:'x'});{const d=DOORS[DOORS.length-1];V(d.ax==='x'?d.x0-.06:d.x0,d.ax==='x'?d.z0:d.z0-.06,d.ax==='x'?d.x1+.06:d.x1,d.ax==='x'?d.z1:d.z1+.06,yb,yb+.062,THR)}}
    return K.ROOM(x0,z0,x1,z1,y0,y1,doors,c,t)};
  /* the walk zone in front of and behind each door: 1.2 m deep, the door's width */
  const inDoorZone=(x0,z0,x1,z1,y0)=>DOORS.some(d=>Math.abs(d.y-y0)<.6&&(d.ax==='x'?x1>d.x0-1.2&&x0<d.x1+1.2&&z1>d.z0+.05&&z0<d.z1-.05:z1>d.z0-1.2&&z0<d.z1+1.2&&x1>d.x0+.05&&x0<d.x1-.05));
  const THR=[.6,.61,.6];MATMAP.set(THR,21);const XW=(x,z0,z1,y0,y1,doors,c)=>{let u=z0;for(const[cz,w]of doors){DOORS.push({x0:x,x1:x+.3,z0:cz-w/2,z1:cz+w/2,y:y0,ax:'x'});V(x-.02,cz-w/2,x+.32,cz+w/2,y0,y0+.062,THR);S(x,u,x+.3,cz-w/2,y0,y1,c);S(x,cz-w/2,x+.3,cz+w/2,y0+2.4,y1,c);u=cz+w/2}S(x,u,x+.3,z1,y0,y1,c)};
  const ZW=(z,x0,x1,y0,y1,doors,c)=>{let u=x0;for(const[cx,w]of doors){DOORS.push({x0:cx-w/2,x1:cx+w/2,z0:z,z1:z+.3,y:y0,ax:'z'});V(cx-w/2,z-.02,cx+w/2,z+.32,y0,y0+.062,THR);S(u,z,cx-w/2,z+.3,y0,y1,c);S(cx-w/2,z,cx+w/2,z+.3,y0+2.4,y1,c);u=cx+w/2}S(u,z,x1,z+.3,y0,y1,c)};

  /* ======== SEA AND HULL ======== */
  /* deep-V hull: below the lower deck (y 0) the sides slant in to the waterline (5.2 m in at the sea), in thin slices; gunmetal below the waterline */
  const VTOP=1.1,VIN=y=>{if(y>=VTOP)return 0;const t=Math.min(1,(VTOP-y)/(VTOP-SEA));return 5.2*(1-Math.sqrt(Math.max(0,1-t*t)))},HULLV=[];{const NS=30,yb=SEA-.35;for(let k=0;k<NS;k++){const y0=yb+(VTOP-yb)*k/NS,y1=yb+(VTOP-yb)*(k+1)/NS;HULLV.push([y0,y1,VIN((y0+y1)/2),y1<=SEA+.25?C.gun:C.hull])}HULLV.push([VTOP,L2,0,C.hull])}
  BEVEL_ON=false;try{
    for(const[x0,z0,x1,z1]of[[-90,-70,190,-1],[-90,21,190,90],[-90,-1,-5,21],[TIP+1,-1,190,21]])V(x0,z0,x1,z1,SEA-.06,SEA,C.sea);
    V(-5,-1,TIP+1,21,SEA-.07,SEA-.01,C.sea);
    /* hull sides: narrow at the waterline, flaring out; navy boot stripe, white topsides, a row of ports on the lower deck */
    const SR=14,ramp=x=>{const t=Math.min(1,Math.max(0,x/SR));return t*t*(3-2*t)};
    for(const sg of[-1,1]){const zo=sg<0?0:20;for(const[y0,y1,ins,c]of HULLV){const seg=(xa,xb,k)=>{const z=zo-sg*ins*k;V(xa,sg<0?z-.25:z,xb,sg<0?z:z+.25,y0,y1,c)};if(ins<1e-6){seg(0,BX,1);continue}for(let x=0;x<SR;x+=.5)seg(x,x+.5,ramp(x+.25));seg(SR,BX,1)}
      /* hull window band: one long tinted ribbon along the lower deck, chrome trim, a cyan LED line under it; and the LED waterline */
      {const zg=sg<0?-.27:20.25,zg1=sg<0?-.25:20.27;V(13,zg,73,zg1,1.4,2.15,C.glass);V(13,sg<0?-.29:20.26,73,sg<0?-.26:20.29,2.15,2.2,C.rail);
        merLed(()=>box(g,X(43),1.33,Z(sg<0?-.28:20.28),60,.05,.03,C.led));merLed(()=>{const v=VIN(SEA+.25);for(let x=0;x<SR;x+=.5){const k=ramp(x+.25);box(g,X(x+.25),SEA+.18,Z(sg<0?v*k-.28:20-v*k+.28),.52,.16,.03,C.led)}box(g,X((SR+BX)/2),SEA+.18,Z(sg<0?v-.28:20-v+.28),BX-SR,.16,.03,C.led)})}}
    /* the bow: built from 1 m chords along the curved plan (MER.hw). Below the deck the stem rakes forward (an axe bow): each hull band
       reaches a little further forward the lower it sits, and the lower bands are drawn in (flare) like the straight hull */
    {const n=22,BANDS=HULLV;
      const side=(sg,ins,k)=>{const x=BX+(TIP-BX)*k/n;return[x,10+sg*(Math.max(0,bow(x)-ins)+.25)]};
      for(const[y0,y1,ins,c]of BANDS)for(const sg of[-1,1]){const P=[];for(let k=0;k<=n;k++)P.push(side(sg,ins,k));merChords(a,P,y0,y1,.3,c)}
      /* LED waterline round the bow */
      for(const sg of[-1,1]){const P=[];for(let k=0;k<=n;k++){const q=side(sg,VIN(SEA+.25),k);q[1]+=sg*.02;P.push(q)}merLed(()=>merChords(g,P,SEA+.18,SEA+.34,.03,C.led,1))}
      /* the stem: a blade raked forward toward the waterline (an axe bow), in thin slices so its edge reads as one line */
      const RAKE=.8,NS=40;for(let k=0;k<NS;k++){const y0=SEA+(L2-SEA)*k/NS,y1=SEA+(L2-SEA)*(k+1)/NS,f=1-(k+.5)/NS,tip=TIP+.25+RAKE*f,c=y1<=SEA+.46?C.gun:C.hull;
        const hwB=Math.max(.15,bow(TIP-2.2)-VIN((y0+y1)/2))+.2;for(const sg of[-1,1])merChords(a,[[TIP-2.2,10+sg*hwB],[tip,10]],y0,y1,.22,c)}
      /* the LED line follows the stem down */
      for(const sg of[-1,1])merLed(()=>merChords(g,[[TIP-.2,10+sg*.22],[TIP+.25+RAKE*(1-.5/40)+.02,10+sg*.03]],SEA+.43,SEA+.48,.03,C.led,1))}
    /* the transom, with the beach club and garage doors */
    V(-.3,0,0,4,VTOP,L2+1.1,C.hull);V(-.3,9,0,11,VTOP,L2+1.1,C.hull);V(-.3,17,0,20,VTOP,L2+1.1,C.hull);V(-.3,4,0,9,2.6,L2+1.1,C.hull);V(-.3,11,0,17,2.8,L2+1.1,C.hull);for(const[y0,y1,ins,c]of HULLV){if(y1>VTOP+.001)continue;if(y0<-.05)V(-.3,-.25,0,20.25,y0,y1,c);else for(const[a,b]of[[-.25,4],[9,11],[17,20.25]])V(-.3,a,0,b,y0,y1,c)}/* the transom is flat and full width down into the water; the beach club and garage openings stay clear */
    /* window bands outside the superstructure, overhangs */
    /* window bands, broken at every side door (a band across a doorway reads as a window you can walk through) */
    for(const z of[1.96,17.9])for(const[y,x0,x1,ds]of[[L2,13.5,77,merSide(L2,z)],[L3,18.5,76.5,merSide(L3,z)]]){let u=x0;for(const dc of[...ds,1e9]){const hw=dc===46.4?2.3:1.15,e=Math.min(dc-hw,x1);if(e-u>.3)V(u,z,e,z+.04,y+.9,y+2.3,C.glass);u=dc+hw;if(u>=x1)break}}
    
  }finally{BEVEL_ON=true}
  /* MOCK trimaran: a slim outrigger hull (ama) each side, joined to the main hull by wings that sweep down from the balconies and flare out */
  BEVEL_ON=false;try{const AZ=8.4,AX0=10,AX1=90,AW=2.2,ATOP=SEA+1.9;
    /* ama plan: fine pointed ends, full in the middle */
    const aw=x=>{const t=Math.min(1,Math.max(0,(x-AX0)/(AX1-AX0)));return AW*Math.pow(Math.sin(Math.PI*Math.pow(t,1.1)),.32)};
    for(const sg of[-1,1]){const zc=sg<0?-AZ:20+AZ,NA=40;
      for(const[y0,y1,ins,c]of[[SEA-.2,SEA+.3,.5,C.gun],[SEA+.3,SEA+.9,.2,C.hull],[SEA+.9,ATOP-.35,0,C.hull],[ATOP-.35,ATOP,.25,C.hull]])for(const ss of[-1,1]){const P=[];for(let k=0;k<=NA;k++){const x=AX0+(AX1-AX0)*k/NA;P.push([x,zc+ss*Math.max(.03,aw(x)-ins)])}merChords(a,P,y0,y1,.22,c,1)}
      for(let k=0;k<NA;k++){const x0=AX0+(AX1-AX0)*k/NA,x1=AX0+(AX1-AX0)*(k+1)/NA,w=Math.min(aw(x0),aw(x1));if(w>.08)V(x0,zc-w+.25,x1,zc+w-.25,ATOP-.06,ATOP,C.hull)}
      /* the ama's own window strip and LED waterline */
      for(const ss of[-1,1]){const P=[];for(let k=4;k<=NA-6;k++){const x=AX0+(AX1-AX0)*k/NA;P.push([x,zc+ss*(aw(x)+.03)])}merChords(a,P,SEA+1.0,SEA+1.35,.04,C.glass,1)}
      merLed(()=>{for(const ss of[-1,1]){const P=[];for(let k=0;k<=NA;k++){const x=AX0+(AX1-AX0)*k/NA;P.push([x,zc+ss*(Math.max(.03,aw(x)-.4)+.02)])}merChords(g,P,SEA+.2,SEA+.36,.03,C.led,1)}});
      /* wings: a smooth arch springing from the main hull's side just under each balcony, curving out and down into the outrigger,
         flaring wider as it goes down. Swept as one solid from cross-sections, so there are no steps */
      for(const[b0,b1]of(sg<0?MER_BS:MER_BP)){const cx=(b0+b1)/2,zr=sg<0?-.05:20.05,zb=zc-(sg<0?-1:1)*AW*.25,th=t=>.6-.25*t,yr=L2-.3-th(0)/2,ya=ATOP-.1,N=40,
          hw=t=>(b1-b0)/2-.4+2.2*t*t,sec=t=>{const q=t*Math.PI/2,z=zr+(zb-zr)*Math.sin(q),y=yr-(yr-ya)*(1-Math.cos(q)),dz=(zb-zr)*Math.cos(q),dy=-(yr-ya)*Math.sin(q),L=Math.hypot(dz,dy)||1,
            nz=-dy/L*(sg<0?-1:1),ny=dz/L*(sg<0?-1:1),h=th(t)/2,w=hw(t);return[[X(cx-w),y+ny*h,Z(z+nz*h)],[X(cx+w),y+ny*h,Z(z+nz*h)],[X(cx+w),y-ny*h,Z(z-nz*h)],[X(cx-w),y-ny*h,Z(z-nz*h)]]};
        for(let k=0;k<N;k++)prismFaces(a,sec(k/N),sec((k+1)/N),[C.hull,C.hull,C.hull,C.hull],C.hull)}}
  }finally{BEVEL_ON=true}
  /* swim platform at the waterline; steps up into the beach club and the garage */
  S(-5.6,2.5,0,17.5,SEA,SEA+.5,C.teak);ST(-4,4.5,0,8.5,SEA+.5,0,'e',C.teak);ST(-4,12,0,16,SEA+.5,0,'e',C.teak);
  V(.4,9.8,.6,10.2,L2,L2+3.2,C.rail);V(.6,9.95,2,10.05,L2+2.4,L2+3.1,[.6,.15,.15]);/* flagstaff on the stern */

  /* ======== LOWER DECK (y 0) ======== */
  S(0,0,BX,1,0,L2,C.hull);S(0,19,BX,20,0,L2,C.hull);
  /* the bow is solid under the foredeck: 0.5 m slices out to the hull line at each slice's wider end, so there is never a gap at the edge.
     Colliders only; what you see is the hull (chords) and the teak foredeck laid below */
  for(let x=BX;x<TIP-1e-6;x+=.5){const w=bow(x)+.05;COLL.push({x0:X(x),x1:X(Math.min(TIP,x+.5)),y0:0,y1:L2,z0:Z(10-w),z1:Z(10+w)})}
  /* beach club (spawn A): a bar, a gym corner, steps up to the aft deck */
  ROOM(0,1,11,10,0,L2,[['w',6.5,4,0,2.6],['e',5,2,0,2.4],['s',6,2,0,2.4]],C.beach);FL(.3,1.3,10.7,9.7,0,C.beach);
  S(2,7.6,5,8.8,0,1.1,C.wood);S(8,6.5,10.4,7.3,0,.6,C.dark);ST(6,1.9,10.6,3.7,0,L2,'e',C.teak);
  /* tender garage: the tender and a jet ski, steps up to the aft deck */
  ROOM(0,10,11,19,0,L2,[['w',14,6,0,2.8],['n',6,2,0,2.4],['e',15,2,0,2.4]],C.crewW);FL(.3,10.3,10.7,18.7,0,C.crew);
  S(2,11.6,8,14.4,0,1.4,C.hull);S(2.5,12,7.5,14,1.4,1.8,C.steel);S(2,15.6,4.4,17,0,.9,[.6,.15,.15]);ST(6,16.3,10.6,18.1,0,L2,'e',C.teak);
  /* ENGINE ROOM: two engines with the floor open between them, a control room, pipework */
  ROOM(11,1,33,19,0,L2,[['w',5,2,0,2.4],['w',15,2,0,2.4],['e',10,2,0,2.4]],C.engW);FL(11.3,1.3,32.7,18.7,0,C.eng);
  for(const[z0,z1]of[[3,6.6],[13.4,17]]){S(15,z0,27.5,z1,0,2.2,C.dark);V(16,z0+.3,26.5,z1-.3,2.2,2.6,C.engW);for(const x of[17,21,25])V(x,z0+.6,x+.6,z0+1.4,2.6,3.1,C.pipe)}
  
  ROOM(29.5,1.3,32.7,6.5,0,2.6,[['w',4,2,0,2.2]],C.gl,.12);S(30,1.6,32.4,2.4,0,1,C.dark);
  for(const z of[2,18])V(11,z-.25,33,z+.25,2.8,3.05,C.pipe);
  /* crew: mess and laundry to starboard (the crew stair up is in the laundry), stores and crew cabins to port, the corridor between */
  ROOM(33,1,39.5,9,0,L2,[['s',36,2,0,2.2]],C.crewW);FL(33.3,1.3,39.2,8.7,0,C.crew);for(const z of[2.6,5])S(34.2,z,38,z+1.2,0,.8,C.wood);
  ROOM(39.5,1,46,9,0,L2,[['s',43,2,0,2.2]],C.crewW);FL(39.8,1.3,45.7,8.7,0,C.crew);S(40,6.5,42,8.6,0,1,C.steel);ST(41,3,45.7,5,0,L2,'e',C.steel);S(41.5,2.82,45.7,3,0,L2-.3,C.crewW);S(41.5,5,45.7,5.18,0,L2-.3,C.crewW);
  ROOM(33,11,39.5,19,0,L2,[['n',36,2,0,2.2]],C.crewW);FL(33.3,11.3,39.2,18.7,0,C.crew);for(const z of[14,17])S(34.6,z,37.6,z+.8,0,2,C.steel);
  ROOM(39.5,11,46,19,0,L2,[['n',43,2,0,2.2]],C.crewW);FL(39.8,11.3,45.7,18.7,0,C.crew);S(40,16.5,45.5,18.6,0,.6,C.sofa);S(40,16.5,45.5,18.6,1.5,1.7,C.sofa);
  FL(33,9,46,11,0,C.crew);
  /* guest lobby (the main stair starts here), guest cabins each with an en-suite, the guest corridor */
  ROOM(46,1,54,19,0,L2,[['w',10,2,0,2.4],['e',10,2,0,2.4]],C.guestW);FL(46.3,1.3,53.7,18.7,0,C.lobby);ST(47.5,14.5,52.5,16.5,0,L2,'e',P.linen);GUARD(47.5,14.2,52.5,14.5,0);
  for(const[x0,x1,z0,z1,side,dz]of[[54,61,1,9,'s',1],[61,68,1,9,'s',1],[54,61,11,19,'n',-1],[61,68,11,19,'n',-1]]){const cx=Math.floor((x0+x1)/2);ROOM(x0,z0,x1,z1,0,L2,[[side,cx,2,0,2.2]],C.guestW);FL(x0+.3,z0+.3,x1-.3,z1-.3,0,C.guest);
    const bz=dz>0?z0+.3:z1-3.3;ROOM(x1-3,bz,x1-.3,bz+3,0,2.6,[['w',Math.floor(bz+1.5)+.5,1.4,0,2.1]],C.cream);BED(x0+.9,dz>0?z0+.75:z1-3.95,x0+2.5,dz>0?z0+3.95:z1-.75,0,dz>0?'n':'s',false)}
  FL(54,9,68,11,0,C.lobby);
  /* chain locker: anchor chain, and the ladder up to the forward vestibule */
  ROOM(68,1,BX,19,0,L2,[['w',10,2,0,2.4]],C.engW);FL(68.3,1.3,BX-.3,18.7,0,C.eng);S(70,3,74,6.5,0,1,C.dark);S(70,13.5,74,17,0,1,C.dark);ST(72.3,6.6,76,8.6,0,L2,'e',C.steel);
  for(const[x,z]of[[6,5],[6,14],[22,10],[22,2],[36,5],[43,15],[50,10],[57.5,5],[64.5,15],[61,10],[73,10]])lamp(x,3,z);

  /* ======== MAIN DECK (y 3.4) ======== */
  SLX(0,0,BX,20,L2,[[6,1.9,10.6,3.7],[6,16.3,10.6,18.1],[41,3,45.7,5],[47.5,14.5,52.5,16.5],[72.3,6.6,76,8.6]],C.teak2,C.teak);
  /* deck edge: white bulwark (side decks), a steel rail across the open aft deck */
  {const BAL=MER_BS;let u=13;for(const[b0,b1]of BAL){RAIL(u,0,b0,.2,L2,1.05,C.hull);u=b1}RAIL(u,0,BX,.2,L2,1.05,C.hull);
    /* MOCK option 1: fold-out balconies, the deck jogs out round a bar pod */
    for(const[b0,b1]of BAL){S(b0,-2.2,b1,.2,L2-.3,L2,C.hull,C.teak);
      S(b0,-2.2,b1,-2.02,L2,L2+1.05,C.hull);S(b0,-2.2,b0+.18,-.25,L2,L2+1.05,C.hull);S(b1-.18,-2.2,b1,-.25,L2,L2+1.05,C.hull);
      const cx=(b0+b1)/2;S(cx-1.3,-.8,cx+1.3,2,L2,L3-.3,C.hull,C.teak)}}
  /* starboard bulwark visual, broken at the balconies */
  {let u=0;for(const[b0,b1]of[...MER_BS,[1e9,1e9]]){const e=Math.min(b0,BX);if(e>u)V(u,-.25,e,0,L2,L2+1.1,C.hull);u=b1}}{const BP=MER_BP;let u=0;for(const[b0,b1]of[...BP,[1e9,1e9]]){const e=Math.min(b0,BX);if(e>u)V(u,20,e,20.25,L2,L2+1.1,C.hull);u=b1}}{const BP=MER_BP;let u=13;for(const[b0,b1]of BP){RAIL(u,19.8,b0,20,L2,1.05,C.hull);u=b1}RAIL(u,19.8,BX,20,L2,1.05,C.hull);
    for(const[b0,b1]of BP){S(b0,19.8,b1,22.2,L2-.3,L2,C.hull,C.teak);S(b0,22.02,b1,22.2,L2,L2+1.05,C.hull);S(b0,20.25,b0+.18,22.2,L2,L2+1.05,C.hull);S(b1-.18,20.25,b1,22.2,L2,L2+1.05,C.hull);
      const cx=(b0+b1)/2;S(cx-1.3,18,cx+1.3,20.8,L2,L3-.3,C.hull,C.teak)}}
  /* the foredeck bulwark: one continuous wall following the curve. Collision is 0.5 m slices from the outer hull line to 0.35 m inside the
     narrower end (overlapping, no gaps, can't be climbed); what you see are 1 m chords. It rises toward the stem */
  {const rise=x=>.55*Math.pow((x-BX)/(TIP-BX),2),top=x=>L2+1.05+rise(x);
    for(let x=BX;x<TIP-1e-6;x+=.5){const x1=Math.min(TIP,x+.5),wo=bow(x)+.25,wi=Math.max(0,bow(x1)-.35);
      for(const sg of[-1,1]){const za=10+sg*wo,zb=10+sg*wi;COLL.push({x0:X(x),x1:X(x1),y0:L2,y1:top(x1),z0:Z(Math.min(za,zb)),z1:Z(Math.max(za,zb)),noMantle:1})}
      /* teak foredeck, inside the bulwark */
      const wd=bow(x)+.1;if(wd>.05)V0(x,10-wd,x1,10+wd,L2-.04,L2,C.teak2,C.teak)}
    /* no edge bevel on the chords: they're one smooth wall, not panels */
    BEVEL_ON=false;try{for(const sg of[-1,1]){const Q=[],Qc=[];for(let k=0;k<=22;k++){const x=BX+k;Q.push([x,10+sg*(bow(x)+.25)]);Qc.push([x,10+sg*(bow(x)+.1)])}
      /* outside face (hull white, to the sheer), inside face (lighter, from the deck), a chrome cap and a cyan LED line under it */
      const NB=88,pt=(x,o)=>[x,10+sg*(bow(x)+o)],W3=(x,o,y)=>{const q=pt(x,o);return[X(q[0]),y,Z(q[1])]};
      for(let k=0;k<NB;k++){const xa=BX+(TIP-BX)*k/NB,xb=BX+(TIP-BX)*(k+1)/NB,ya=top(xa),yb=top(xb),cH=[C.hull,C.hull,C.hull,C.hull];
        prismFaces(a,[W3(xa,.25,L2-.3),W3(xb,.25,L2-.3),W3(xb,-.1,L2-.3),W3(xa,-.1,L2-.3)],[W3(xa,.25,ya),W3(xb,.25,yb),W3(xb,-.1,yb),W3(xa,-.1,ya)],cH,C.hull);
        prismFaces(a,[W3(xa,.28,ya),W3(xb,.28,yb),W3(xb,-.13,yb),W3(xa,-.13,ya)],[W3(xa,.28,ya+.05),W3(xb,.28,yb+.05),W3(xb,-.13,yb+.05),W3(xa,-.13,ya+.05)],[P.chrome,P.chrome,P.chrome,P.chrome],P.chrome);
        merLed(()=>prismFaces(g,[W3(xa,.27,ya-.16),W3(xb,.27,yb-.16),W3(xb,.25,yb-.16),W3(xa,.25,ya-.16)],[W3(xa,.27,ya-.12),W3(xb,.27,yb-.12),W3(xb,.25,yb-.12),W3(xa,.25,ya-.12)],[C.led,C.led,C.led,C.led],C.led))}}}finally{BEVEL_ON=true}}
  /* the superstructure's outer walls, with doors onto the side decks */
  for(const z of[2,17.6])ZW(z,13,77.5,L2,L3,merSide(L2,z).map(c=>[c,2]),MER_DARK?C.glass:C.hull);
  /* aft deck: outdoor dining; stairs up to the upper aft deck on both sides */
  COLB(3,8,9,12,L2,L2+.78);TABLE(3,8,9,12,L2,.78,C.wood,DK);for(const x of[4,5.5,7,8.3])for(const[z,fz]of[[7.55,1],[12.45,-1]]){CHAIR(x,z,L2,0,fz,P.leather);COLB(x-.25,z-.25,x+.25,z+.25,L2,L2+.5)}/* aft dining table with chairs */ST(2,.4,10,1.8,L2,L3,'e',C.teak);ST(2,18.2,10,19.6,L2,L3,'e',C.teak);
  /* main salon (contested): glass doors aft, sofas, piano, bar */
  XW(13,2.3,17.6,L2,L3,[[10,8]],C.gl);FL(13.3,2.3,35,17.7,L2,C.salon);
  for(const[x0,z0,x1,z1,h]of[[17,4,23,5.2,.8],[26,4,32,5.2,.8],[20,8.6,24,11.4,.5],[27,13,31,15.6,.8],[15.5,14,18.5,16.5,1.1],[30,8,32.5,12,1.1]]){COLB(x0,z0,x1,z1,L2,L2+h);if(h>1)BAR(x0,z0,x1,z1,L2,h,C.wood);else if(h<.6)TABLE(x0,z0,x1,z1,L2,h,C.wood,DK);else SOFA(x0,z0,x1,z1,L2,P.linen,x1-x0>=z1-z0?((z0+z1)/2<10?'n':'s'):((x0+x1)/2<24?'w':'e'))};
  /* dining room */
  XW(35,2.3,17.7,L2,L3,[[10,2]],C.salonW);FL(35.3,2.3,46,17.7,L2,C.wood);COLB(37,8,44,12,L2,L2+.8);TABLE(37,8,44,12,L2,.8,C.wood,DK);S(41.2,16.2,44.5,17.4,L2,L2+1,C.wood);
  /* main lobby: the stair up to the upper deck, the stair down from the guest lobby */
  XW(46,2.3,17.7,L2,L3,[[10,2]],C.lobby);FL(46.3,2.3,54,17.7,L2,C.lobby);ST(49,3.5,54,5.5,L2,L3,'e',P.linen);GUARD(49,5.5,54,5.8,L2);S(47.5,14.2,52.5,14.5,L2,L2+1,C.lobby);
  /* galley (steel) and pantry: rooms in the room */
  XW(54,2.3,17.7,L2,L3,[[7,2],[13,2]],C.galley);ZW(10,54.3,61.5,L2,L3,[[58,2]],C.galley);FL(54.3,2.3,61.5,17.7,L2,C.galley);
  S(58.2,2.6,61.2,3.6,L2,L2+1,C.steel);S(56.5,6,59.5,8,L2,L2+1,C.steel);S(58.2,15.8,61.2,16.8,L2,L2+2,C.steel);S(59,10.4,61.2,11.4,L2,L2+2,C.steel);
  /* owner's suite: bedroom, study, bathroom; windows forward */
  XW(61.5,2.3,17.7,L2,L3,[[7,2],[13,2]],C.suiteW);ZW(11.7,61.8,72,L2,L3,[[67,2]],C.suiteW);FL(61.8,2.3,72,17.7,L2,C.suite);
  BED(63.2,5.2,67,8.4,L2,'w');S(63,14,66,15.4,L2,L2+.8,C.wood);ROOM(68,2.6,71.7,6,L2,L2+2.6,[['w',4.5,1.4,L2,2.1]],C.cream);
  /* forward vestibule (the chain locker ladder comes up here), door out to the foredeck */
  XW(72,2.3,17.7,L2,L3,[[10,2]],C.suiteW);FL(72.3,2.3,77.5,17.7,L2,C.lobby);GUARD(72.3,8.6,75.5,8.75,L2);GUARD(72.3,6.45,75.5,6.6,L2);GUARD(72.3,6.6,72.45,8.6,L2);XW(77.5,2,18,L2,L3,[[10,2]],C.hull);
  /* foredeck (spawn B): sunpad, anchor windlasses and chain, bollards; a stair up to the bridge front */
  S(82,6,87,9.5,L2,L2+1.15,C.gun,C.cream);/* raised sunpad: cover in the middle of the foredeck */for(const z of[7.5,12.5])S(91,z-.6,92.4,z+.6,L2,L2+.9,C.dark);for(const z of[7.5,12.5]){let xe=92.4;while(bow(xe+.1)-.55>Math.abs(z-10))xe+=.1;V(92.4,z-.12,xe,z+.12,L2,L2+.06,C.dark);V(xe-.3,z-.25,xe+.05,z+.25,L2,L2+.22,C.steel)}/* chains run to hawse fittings inside the bulwark */
  for(const[x,z]of[[80,2],[80,17.4],[88,4.4],[88,15]])S(x,z,x+.6,z+.6,L2,L2+.6,C.steel);ST(80,12,86,14.5,L2,L3,'w',C.teak);/* sloped side walls on both sides of the bridge-front stair: one smooth solid each, colliders in steps */
  for(const[z0,z1]of[[11.82,12],[14.5,14.68]]){const P=(x,y,z)=>[X(x),y,Z(z)],top=x=>L2+1+(L3-L2)*(86-x)/6;merPrism(a,[P(86,L2,z0),P(80,L2,z0),P(80,top(80),z0),P(86,top(86),z0)],[P(86,L2,z1),P(80,L2,z1),P(80,top(80),z1),P(86,top(86),z1)],C.hull);for(let x=80;x<86-1e-6;x+=.5)COLL.push({x0:X(x),x1:X(x+.5),y0:L2,y1:top(x),z0:Z(z0),z1:Z(z1),noMantle:1})}

  /* ======== LAYOUT PASS: lane breakers on the side decks, cover for spawn B ========
     storage pods 2 m tall, gunmetal with an LED line, that can't be climbed */
  const POD=[];const pod=(x0,z0,x1,z1,y,h)=>{S0(x0,z0,x1,z1,y,y+h,C.gun,C.gun);COLL[COLL.length-1].noMantle=1;POD.push([x0,z0,x1,z1,y,h])};
  /* rail side only: the side decks are one nav cell wide (bots walk the line 0.5 m off the wall), so a pod against the wall would cut them off.
     Pods every 10-15 m, between the doors, give hard cover all the way along */
  /* spawn B: pods where the side decks open onto the foredeck, shielding the spawns from fire along the bulwarks */
  pod(79.2,2.6,80.4,3.7,L2,1.3);pod(79.2,16.3,80.4,17.4,L2,1.3);/* inboard of the edge lane (bots walk 1.5 m in from the bulwark) */
  /* sun deck: two planters break up the open roof */
  S0(29.5,8.6,31,11.4,L4,L4+1.1,C.gun,P.plant);S0(52,10,53.5,12,L4,L4+1.1,C.gun,P.plant);

  /* ======== UPPER DECK (y 6.8) ======== */
  SLX(0,0,80,20,L3,[[2,.4,10,1.8],[2,18.2,10,19.6],[49,3.5,54,5.5]],C.teak2,C.teak);
  RAIL(0,0,61,.2,L3,1.05,C.hull);RAIL(73,0,80,.2,L3,1.05,C.hull);RAIL(0,19.8,61,20,L3,1.05,C.hull);RAIL(73,19.8,80,20,L3,1.05,C.hull);RAIL(79.8,.2,80,12,L3,1.75,C.glass);RAIL(79.8,14.5,80,19.8,L3,1.75,C.glass);/* a tinted screen at the bridge front: spawn B can't be shot from above (only through the stair opening) */
  for(const z of[2,17.6])ZW(z,18,77,L3,L4,merSide(L3,z).map(c=>[c,c===46.4?4.4:2]),MER_DARK?C.glass:C.hull);{const k=DOORS.findIndex(d=>d.z0===17.6&&Math.abs(d.x0-44.2)<.01);if(k>=0)DOORS.splice(k,1)}/* captain's window: a big pane to port, chrome frame and mullions; you can't walk, mantle or shoot through it */S(44.2,17.6,48.6,17.9,L3,L3+.7,MER_DARK?C.glass:C.hull);V(44.2,17.56,48.6,17.94,L3+.7,L3+.73,P.chrome);V(44.2,17.56,48.6,17.94,L3+2.35,L3+2.4,P.chrome);for(const x of[44.2,45.6,47.0,48.52])V(x,17.7,x+.08,17.8,L3+.7,L3+2.35,P.chrome);COLL.push({x0:X(44.2),x1:X(48.6),y0:L3+.7,y1:L3+2.4,z0:Z(17.72),z1:Z(17.78),noMantle:1,nd:1});
  /* upper aft deck: outdoor bar and lounge; a stair up to the sun deck */
  S(3,13,8,15,L3,L3+1.1,C.wood);S(10,4,15,5.2,L3,L3+.8,C.sofa);ST(5,9,11.5,11,L3,L4,'e',C.teak);
  /* sky lounge (contested): glass doors aft, a cinema screen, sofas, a bar */
  XW(18,2.3,17.6,L3,L4,[[10,8]],C.gl);FL(18.3,2.3,41,17.7,L3,C.sky);
  V(40.6,2.3,40.95,8.9,L3,L4-.3,C.skyW);V(40.6,11.1,40.95,17.7,L3,L4-.3,C.skyW);V(40.6,8.9,40.95,11.1,L3+2.4,L4-.3,C.skyW);/* the feature wall (no TV): the LED globe graphic sits on it */for(const[x0,z0,x1,z1,h]of[[22,5,30,6.2,.8],[22,13.8,30,15,.8],[33,4.2,39,5.4,1.1],[25,8.6,29,11.4,.5]]){COLB(x0,z0,x1,z1,L3,L3+h);if(h>1)BAR(x0,z0,x1,z1,L3,h,C.wood);else if(h<.6)TABLE(x0,z0,x1,z1,L3,h,C.wood,DK);else SOFA(x0,z0,x1,z1,L3,P.linen,x1-x0>=z1-z0?((z0+z1)/2<10?'n':'s'):((x0+x1)/2<30?'w':'e'))};
  /* captain's cabin */
  XW(41,2.3,17.7,L3,L4,[[10,2]],C.skyW);FL(41.3,2.3,49,17.7,L3,C.suite);BED(45.1,8.4,48.85,11.6,L3,'e');S(46,3.5,48.5,5,L3,L3+.8,C.wood);
  /* upper lobby: the stair from the main lobby arrives, the stair up to the sun deck */
  XW(49,2.3,17.7,L3,L4,[[10,8]],C.lobby);{const k=DOORS.findIndex(d=>d.x0===49&&d.z0===6&&d.y===L3);if(k>=0)DOORS.splice(k,1)}/* captain's forward window: sill above the headboard, chrome frame and mullions, a pane you can't walk, mantle or shoot through */S(49,6,49.3,14,L3,L3+1.45,C.lobby);V(48.96,6,49.34,14,L3+1.45,L3+1.48,P.chrome);V(48.96,6,49.34,14,L3+2.35,L3+2.4,P.chrome);for(const z of[6,8,10,12,13.92])V(49.1,z,49.2,z+.08,L3+1.45,L3+2.35,P.chrome);COLL.push({x0:X(49.12),x1:X(49.18),y0:L3+1.45,y1:L3+2.4,z0:Z(6),z1:Z(14),noMantle:1,nd:1});FL(49.3,2.3,56.5,17.7,L3,C.lobby);ST(51.5,14.5,56.2,16.5,L3,L4,'w',P.linen);GUARD(51.5,14.2,56.2,14.5,L3);
  /* the bridge: helm, chart table, a radio room; wings out over the sides; windows forward onto the bridge front */
  XW(56.5,2.3,17.7,L3,L4,[[10,2]],C.bridgeW);FL(56.8,2.3,77,17.7,L3,C.bridge);XW(77,2,18,L3,L4,[[16.6,2]],C.hull);
  V(77.3,2.3,77.34,15.6,L3+.9,L3+2.5,C.glass);V(77.3,15.6,77.34,17.6,L3+2.4,L3+2.5,C.glass);V(77.3,17.6,77.34,17.7,L3+.9,L3+2.5,C.glass);/* one wraparound windscreen */
  /* (helm rebuilt as a cockpit in the art pass) */S(64,13,68,15.5,L3,L3+1,C.wood);ROOM(57,2.6,61.5,6.8,L3,L3+2.6,[['e',4.7,2,L3,2.1]],C.bridgeW);
  for(const sg of[-1,1]){const z0=sg<0?-1.8:20,z1=sg<0?0:21.8;S(61,z0,73,z1,L3-.3,L3,C.teak);RAIL(61,sg<0?-1.8:21.6,73,sg<0?-1.6:21.8,L3,1.05,C.hull);RAIL(61,z0,61.2,z1+(sg<0?.2:0),L3,1.05,C.hull);RAIL(72.8,z0,73,z1,L3,1.05,C.hull)}
  SL(56.5,2,77.3,18,L4,[],C.hull,C.hull);

  /* ======== SUN DECK (y 10.2) ======== */
  SLX(11.5,2,56.5,18,L4,[[51.5,14.5,56.2,16.5]],C.teak2,C.teak);
  RAIL(11.5,2,56.5,2.2,L4,1.05,C.rail);RAIL(11.5,17.8,56.5,18,L4,1.05,C.rail);RAIL(11.5,2.2,11.7,9,L4,1.05,C.rail);RAIL(11.5,11,11.7,17.8,L4,1.05,C.rail);RAIL(56.3,2.2,56.5,14.5,L4,1.05,C.rail);
  /* the aft sun deck is the helipad (see the features below) */
  S(34.5,2.2,37.5,3.2,L4,L4+3.4,C.gun);S(34.5,16.8,37.5,17.8,L4,L4+3.4,C.gun);V(34.5,2.2,37.5,17.8,L4+3.4,L4+3.9,C.gun);V(35.5,9.4,36.5,10.6,L4+3.9,L4+4.6,C.steel);
  ROOM(40,4,50,16,L4,L4+2.8,[['w',10,2,L4,2.2],['e',8,2,L4,2.2]],C.glass,.12);FL(40.12,4.12,49.88,15.88,L4,C.galley);for(const[x,z]of[[42,6],[42,12.5],[46,6],[46,12.5]])S(x,z,x+1.6,z+1.2,L4,L4+1.2,C.dark);
  SL(39.8,3.8,50.2,16.2,L4+2.8,[],C.hull,C.hull);
  /* lamps */
  for(const[x,z]of[[20,10],[30,6],[40,10],[50,10],[58,6],[67,10],[75,10]])lamp(x,L3-.4,z);for(const[x,z]of[[25,10],[34,6],[45,10],[53,10],[63,10],[70,6]])lamp(x,L4-.4,z);
  for(const x of[20,35,50,65])lamp(x,L3-.4,1);for(const x of[20,35,50,65])lamp(x,L3-.4,19);

  PROPS=true;
  /* ======== ART PASS: surfaces, props that say what each room is for, exterior detail, the horizon ======== */
  {const E=(c,k=1)=>c.map(v=>v*k);/* emissive colours: anything brighter than ~2.5 in total glows */
    const UNDERS=[3.0,L3-.4,L4-.4,L3-.3,L4-.3],snapC=y=>{let b=y;for(const u of UNDERS)if(u>=y-.01&&u-y<.36&&(b===y||u<b))b=u;return b};
    const lamp2=(x,y,z,c=[2,1.7,1.25])=>{DLT(x,snapC(y),z,.35,c);const l=[X(x),y,Z(z),.35];l.flush=1;LAMPS.push(l)};
    /* interior light: a warm cove strip along both long walls of every lit room, recessed downlights down the corridors and lobbies, under-step lights on the stairs */
    const COVE=[1.45,2.05,2.5],cove=(x0,x1,z,y)=>V(x0,z,x1,z+.08,y-.26,y-.16,COVE);
    for(const[x0,x1,za,zb,y]of[[13.6,34.6,2.4,17.5,L3-.3],[35.6,45.6,2.4,17.5,L3-.3],[62,71.6,2.4,17.5,L3-.3],[18.6,40.6,2.4,17.5,L4-.3],[41.6,48.6,2.4,17.5,L4-.3],[57.2,72.8,2.4,17.5,L4-.3],
      [.4,10.6,1.2,9.6,L2-.3],[46.4,53.6,1.2,18.6,L2-.3],[33.4,45.6,1.2,8.6,L2-.3]])for(const z of[za,zb])cove(x0,x1,z,y);
    for(const[x,z,y]of[[36,10,L2-.25],[42,10,L2-.25],[58,10,L2-.25],[64,10,L2-.25],[50,4,L2-.25],[50,10,L2-.25],[50,12,L2-.25],[73,6,L2-.25],[73,14,L2-.25],[20,10,L2-.25],[26,10,L2-.25],
      [5,5,L2-.25],[5,15,L2-.25],[52,10,L3-.25],[75,10,L3-.25],[57,5,L3-.25],[45,10,L4-.25],[45,6,L4-.25],[45,14,L4-.25],[22,4.5,L3-.25],[22,15.5,L3-.25],[30,10,L3-.25]])V(x-.18,z-.18,x+.18,z+.18,y-.22,y-.19,[2.2,2,1.7]);
    /* daylight through the windows: bright panels on the inside of the long outer walls, between the side doors */
    const DAY=[1.08,1.2,1.32];MATMAP.set(DAY,0);
    for(const[y,x0,x1]of[[L2,13.6,77],[L3,18.6,76.6]])for(const[z,d]of[[2.36,.03],[17.54,-.03]]){
      const doors=merSide(y,z);
      let u=x0;for(const dc of[...doors,1e9]){const hw=dc===46.4?2.6:1.3,e=Math.min(dc-hw,x1);if(e-u>.6)V(u,Math.min(z,z+d),e,Math.max(z,z+d),y+1,y+2.2,DAY);u=dc+hw;if(u>x1)break}}
    /* wainscot: lacquered panelling to 1 m with a dark skirting, along the salon, dining room, sky lounge and owner's suite walls */
    const SKIRT=[.16,.12,.1];MATMAP.set(SKIRT,24);
    const DOORS={[L2]:[...new Set([...MER_SIDE.L2s,...MER_SIDE.L2p])],[L3]:[...new Set([...MER_SIDE.L3s,...MER_SIDE.L3p])]};
    for(const[y,xa,xb]of[[L2,13.6,46],[L2,62,72],[L3,18.6,41]])for(const[z0,z1]of[[2.3,2.36],[17.54,17.6]]){let u=xa;for(const dc of[...DOORS[y],1e9]){const e=Math.min(dc-1.05,xb);if(e-u>.3){V(u,z0,e,z1,y,y+.95,C.wood);V(u,z0-.025,e,z1+.025,y,y+.12,SKIRT);V(u,z0-.025,e,z1+.025,y+.95,y+1,P.brass)}u=Math.max(u,dc+1.05);if(u>=xb)break}}
    MATMAP.set(C.beach,20);
    /* ======== THE STERN ======== */
    /* glass balustrades: a solid 30 cm rail you can't slip through, glass panels, a teak cap rail and chrome posts */
    const RG=[.62,.8,.86];MATMAP.set(RG,25);const CAP=[.6,.46,.3];MATMAP.set(CAP,23);
    const GRAIL=(x0,z0,x1,z1,y,h)=>{h=h||1.15;S0(x0,z0,x1,z1,y,y+h,RG);V0(x0-.03,z0-.03,x1+.03,z1+.03,y+h,y+h+.06,CAP);
      const L=Math.max(x1-x0,z1-z0),n=Math.max(1,Math.round(L/1.6));for(let i=0;i<=n;i++){const f=i/n;if(x1-x0>=z1-z0){const x=Math.min(x1-.08,Math.max(x0,x0+(x1-x0)*f-.04));V0(x,z0-.04,x+.08,z1+.04,y,y+h,P.chrome)}else{const z=Math.min(z1-.08,Math.max(z0,z0+(z1-z0)*f-.04));V0(x0-.04,z,x1+.04,z+.08,y,y+h,P.chrome)}}};
    /* aft deck: across the transom, along both sides, and climbing beside both stairs up to the upper aft deck */
    GRAIL(0,.3,.3,19.7,L2);GRAIL(0,0,2,.3,L2);GRAIL(0,19.7,2,20,L2);GRAIL(10,0,13,.3,L2);GRAIL(10,19.7,13,20,L2);
    /* beside both aft stairs: one full-height glass screen (deck to above head height at the top), flat-topped so it can't be climbed like steps */
    for(const[z0,z1]of[[.1,.4],[19.6,19.9]]){S0(2,z0,10,z1,L2,L3+1.15,RG);V0(1.97,z0-.03,10.03,z1+.03,L3+1.15,L3+1.21,CAP);for(const x of[2,4,6,8,9.94])V0(x-.04,z0-.04,x+.04,z1+.04,L2,L3+1.15,P.chrome)}
    /* upper aft deck: across the stern */
    GRAIL(0,.2,.3,19.8,L3);
    /* the transom: a stainless frame round the beach club and garage openings, the garage door rolled up in its housing, a navy stripe that carries round from the hull */
    for(const[z0,z1,top]of[[4,9,2.6],[11,17,2.8]]){V0(-.42,z0-.12,-.3,z0,-.05,top+.12,P.chrome);V0(-.42,z1,-.3,z1+.12,-.05,top+.12,P.chrome);V0(-.42,z0-.12,-.3,z1+.12,top,top+.12,P.chrome)}
    V0(-.75,11,-.3,17,2.55,2.8,C.steel);for(const z of[11.6,13.1,14.6,16.1])V0(-.76,z,-.74,z+.05,2.58,2.78,C.dark);
    for(const[z0,z1]of[[0,3.88],[9.12,10.88],[17.12,20]])V0(-.33,z0,-.3,z1,1.5,1.75,C.navy);
    /* the name across the stern in brass: MERIDIAN */
    {const F={M:['10001','11011','10101','10001','10001'],E:['11111','10000','11110','10000','11111'],R:['11110','10001','11110','10100','10010'],I:['11111','00100','00100','00100','11111'],
      D:['11110','10001','10001','10001','11110'],A:['01110','10001','11111','10001','10001'],N:['10001','11001','10101','10011','10001']};
      const px=.09,word='MERIDIAN',W=word.length*5*px+(word.length-1)*.18;let z=10-W/2;/* read from behind the stern, so the word runs toward +z */
      for(const ch of word){const gl5=F[ch];for(let r=0;r<5;r++)for(let c=0;c<5;c++)if(gl5[r][c]==='1'){const zc=z+c*px;merLed(()=>box(g,X(-.355),L2+2.02-r*px-px,Z(zc+px/2),.03,px,px,C.led))}z+=5*px+.18}}
    /* swim platform: chrome edge, a boarding ladder into the water, underwater lights glowing along the hull */
    /* chrome trim on the platform's outer faces (not on its deck); the ladder hangs off the aft edge: rails rise 0.9 m above the deck as grab handles, rungs go down into the water */
    V0(-5.66,2.44,-5.6,17.56,SEA+.38,SEA+.5,P.chrome);V0(-5.6,2.44,0,2.5,SEA+.38,SEA+.5,P.chrome);V0(-5.6,17.5,0,17.56,SEA+.38,SEA+.5,P.chrome);
    for(const z of[9.6,10.4]){V0(-5.75,z-.03,-5.69,z+.03,SEA-.6,SEA+1.4,P.chrome);V0(-5.75,z-.03,-5.6,z+.03,SEA+1.34,SEA+1.4,P.chrome);V0(-5.66,z-.03,-5.6,z+.03,SEA+.5,SEA+1.4,P.chrome)}
    for(let k=0;k<3;k++)V0(-5.75,9.6,-5.69,10.4,SEA-.4+k*.3,SEA-.36+k*.3,P.chrome);
    for(const z of[3,6,10,14,17])V0(-5.64,z-.6,-5.61,z+.6,SEA+.06,SEA+.16,[.5,1.7,2.4]);
    /* transom lights and two teak loungers tucked against the aft deck bulwark corners, stern lights each side */
    for(const z of[2.4,17.6])V0(-.36,z-.15,-.33,z+.15,L2+.5,L2+.62,[2.2,2,1.7]);
    /* engine room: cold work lights over the engines; the beach club: underwater-blue glow across the transom doors */
    for(const x of[16,21,26])for(const z of[5,15])V(x-.6,z-.08,x+.6,z+.08,L2-.52,L2-.47,[1.5,1.8,2]);V(.06,4.6,.1,8.4,.05,.12,[.5,1.6,2.2]);V(.06,11.2,.1,16.8,.05,.12,[.5,1.6,2.2]);
    /* ---- exterior: stainless top rails, stanchions on the open aft deck, life rings, navigation lights, the name band, an anchor, radar domes ---- */
    /* ---- futuristic exterior: every deck edge gets a gunmetal fascia with a cyan LED line under it; LED lines under the rail caps ---- */
    {const fas=(x0,z0,x1,z1,y)=>{V(x0,z0,x1,z1,y-.31,y+.005,C.gun);const ax=x1-x0>z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2,o=.025;
        if(ax){const zl=z0<10?z0-o:z1+o;merLed(()=>box(g,X(cx),y-.17,Z(zl),x1-x0,.04,.03,C.led))}else{const xl=x0<40?x0-o:x1+o;merLed(()=>box(g,X(xl),y-.17,Z(cz),.03,.04,z1-z0,C.led))}};
      /* upper deck slab (overhangs the main deck side decks), its front edge; sun deck; bridge roof; sky gym roof */
      fas(0,-.05,80,0,L3);fas(0,20,80,20.05,L3);fas(80,0,80.05,20,L3);
      /* ---- sporty profile (outside only) ---- */
      {/* a bar sloping from (xa,ya) to (xb,yb), drawn in thin slices along x; th = its height */
        /* a straight sloping bar from (xa,ya) to (xb,yb): one smooth solid (no steps); colliders, when asked, are thin slices */
        const slope=(xa,ya,xb,yb,z0,z1,th,c,m,coll)=>{const h=th/2,P=(x,y,z)=>[X(x),y,Z(z)],B=[P(xa,ya-h,z0),P(xb,yb-h,z0),P(xb,yb-h,z1),P(xa,ya-h,z1)],T=[P(xa,ya+h,z0),P(xb,yb+h,z0),P(xb,yb+h,z1),P(xa,ya+h,z1)],cc=[c,c,c,c];
          if(m===g)merLed(()=>merPrism(g,B,T,c));else merPrism(a,B,T,c)
          if(coll){const n=Math.max(2,Math.ceil(Math.abs(xb-xa)/.2));for(let i=0;i<n;i++){const u0=i/n,u1=(i+1)/n,x0=xa+(xb-xa)*u0,x1=xa+(xb-xa)*u1,y=ya+(yb-ya)*(u0+u1)/2;COLL.push({x0:X(Math.min(x0,x1)),x1:X(Math.max(x0,x1)),y0:y-h,y1:y+h,z0:Z(z0),z1:Z(z1)})}}};
        /* bridge visor: the roof brow rakes forward and up over the windscreen (above head height on the bridge front deck) */
        for(let k=0;k<10;k++){const t0=k/10,t1=(k+1)/10,yA=L3+2.5+(L4-(L3+2.5))*t0,yB=L3+2.5+(L4-(L3+2.5))*t1,xA=77.3+2.1*t0*t0,xB=77.3+2.1*t1*t1;
          COLL.push({x0:X(77.3),x1:X(Math.max(xA,xB)),y0:yA,y1:yB,z0:Z(2.2),z1:Z(17.8)});{const P=(x,y,z)=>[X(x),y,Z(z)],A=[P(77.3,yA,2.2),P(xA,yA,2.2),P(xB,yB,2.2),P(77.3,yB,2.2)],Bq=A.map(q=>[q[0],q[1],Z(17.8)]),cc=[C.hull,C.hull,C.hull,C.hull];merPrism(a,A,Bq,C.hull)}}/* smooth curved brow (colliders stay as slabs) */
        V(79.4,2.2,79.45,17.8,L4-.3,L4,C.gun);merLed(()=>box(g,X(79.47),L4-.17,Z(10),.03,.04,15.6,C.led));
        /* the upper deck's side fascia sweeps down over its forward third, and the sun deck's dips into the bridge roof */
        
        for(const[z0,z1]of[[1.92,1.96],[18.04,18.08]]){slope(46,L4-.34,77.3,L4-.72,z0,z1,.36,C.gun);slope(46,L4-.4,77.3,L4-.78,z0+(z0<10?-.01:.01),z1+(z0<10?-.01:.01),.04,C.led,g)}
        /* raked window ends: dark glass parallelograms on the forward superstructure sides, leaning back like a windscreen */
        const rakeWin=(xb,xt,y0,y1,z0,z1)=>{const n=12;for(let i=0;i<n;i++){const ya=y0+(y1-y0)*i/n,yb=y0+(y1-y0)*(i+1)/n,xs=xb+(xt-xb)*(i+.5)/n;V(xs,z0,xs+(xt>xb?0:0)+ (77.34-xs),z1,ya,yb,C.glass)}};
        for(const[z0,z1]of[[1.9,1.95],[17.95,18]]){}
        /* ==== MOCK features ==== */
        /* swept carbon mast rising from the arch, raked aft, LED down its leading edge, a spreader */
        slope(36.4,L4+3.9,33.2,L4+9.5,9.8,10.2,.45,C.gun,a);slope(36.6,L4+3.9,33.4,L4+9.5,10.21,10.24,.04,C.led,g);V(33.9,8.2,34.2,11.8,L4+7.6,L4+7.75,C.gun);
        /* helipad on the aft sun deck itself: non-slip grey deck, a white touchdown circle and H, a yellow edge box, green perimeter lights */
        {const y=L4+.004,cx=22,cz=10;V(13.1,2.5,30.9,17.5,y,y+.02,[.42,.44,.46]);
          {const P2=[];for(let i=0;i<=40;i++){const a=i/40*6.283;P2.push([cx+Math.cos(a)*6.2,cz+Math.sin(a)*6.2])}merChords(a,P2,y+.02,y+.03,.3,P.linen,1)}
          V(cx-1.6,cz-1.3,cx-1.1,cz+1.3,y+.02,y+.03,P.linen);V(cx+1.1,cz-1.3,cx+1.6,cz+1.3,y+.02,y+.03,P.linen);V(cx-1.1,cz-.25,cx+1.1,cz+.25,y+.02,y+.03,P.linen);
          for(const[a0,b0,a1,b1]of[[13.4,2.8,30.6,3],[13.4,17,30.6,17.2],[13.4,2.8,13.6,17.2],[30.4,2.8,30.6,17.2]])V(a0,b0,a1,b1,y+.02,y+.03,P.yellow);
          merLed(()=>{for(let x=13.5;x<=30.6;x+=2.15)for(const z of[2.6,17.4])box(g,X(x),y+.03,Z(z),.14,.012,.14,[.3,2.2,.6]);for(let z=4.8;z<=15.3;z+=2.6)for(const x of[13.25,30.75])box(g,X(x),y+.03,Z(z),.14,.012,.14,[.3,2.2,.6])})}
        /* drone pad on the raised sunpad: LED ring, H, and a parked drone */
        {const cx=84.5,cz=7.75,y=L2+1.15;merLed(()=>{for(let i=0;i<16;i++){const a0=i/16*6.283,a1=(i+1)/16*6.283;merChords(g,[[cx+Math.cos(a0)*1.5,cz+Math.sin(a0)*1.5],[cx+Math.cos(a1)*1.5,cz+Math.sin(a1)*1.5]],y,y+.03,.06,C.led,1)}});
          V(cx-.5,cz-.5,cx-.38,cz+.5,y,y+.01,P.linen);V(cx+.38,cz-.5,cx+.5,cz+.5,y,y+.01,P.linen);V(cx-.38,cz-.06,cx+.38,cz+.06,y,y+.01,P.linen);
          V(cx-.35,cz-.35,cx+.35,cz+.35,y+.18,y+.36,C.gun);for(const[dx,dz]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const ax=cx+dx*.3,bx=cx+dx*.75,az=cz+dz*.3,bz=cz+dz*.75;V(Math.min(ax,bx)-.05,Math.min(az,bz)-.05,Math.max(ax,bx)+.05,Math.max(az,bz)+.05,y+.28,y+.33,C.gun);V(bx-.06,bz-.06,bx+.06,bz+.06,y+.33,y+.35,C.gun);V(bx-.3,bz-.3,bx+.3,bz+.3,y+.35,y+.37,[.6,.65,.7])}
          for(const[dx,dz]of[[-1,-1],[1,1],[-1,1],[1,-1]])V(cx+dx*.25-.03,cz+dz*.25-.03,cx+dx*.25+.03,cz+dz*.25+.03,y,y+.18,C.gun)}
        /* (holo-table hologram removed: nothing floating; the chart table has a flat lit screen) */
        /* pool table: legs to the floor, wood rails, green cloth, pockets, balls, a lamp on rods from the ceiling, a cue rack on the wall */
        {const x0=33.4,x1=36.2,z0=9.25,z1=10.75,y=L3,top=L3+.82;S0(x0+.25,z0+.2,x1-.25,z1-.2,y,top-.12,C.wood,C.wood);for(const[x,z]of[[x0+.1,z0+.1],[x1-.3,z0+.1],[x0+.1,z1-.3],[x1-.3,z1-.3]])V(x,z,x+.2,z+.2,y,top-.12,C.wood);
          V(x0,z0,x1,z1,top-.12,top-.02,C.wood);V(x0+.14,z0+.14,x1-.14,z1-.14,top-.02,top,[.06,.36,.2]);for(const[x,z0r,z1r]of[[x0,z0,z0+.14],[x0,z1-.14,z1]]){}
          for(const[a,b,c,dd]of[[x0,z0,x1,z0+.14],[x0,z1-.14,x1,z1],[x0,z0,x0+.14,z1],[x1-.14,z0,x1,z1]])V(a,b,c,dd,top,top+.05,C.wood);
          for(const[x,z]of[[x0+.12,z0+.12],[x1-.24,z0+.12],[x0+.12,z1-.24],[x1-.24,z1-.24],[(x0+x1)/2-.06,z0+.1],[(x0+x1)/2-.06,z1-.22]])V(x,z,x+.12,z+.12,top,top+.006,P.black);
          for(const[x,z,c]of[[34.1,9.9,[.9,.9,.85]],[35.2,9.8,[.75,.12,.1]],[35.32,9.92,[.1,.2,.6]],[35.2,10.04,[.85,.7,.1]],[35.44,9.86,[.08,.08,.09]],[35.44,10.0,[.1,.45,.2]]])V(x,z,x+.06,z+.06,top,top+.06,c);
          const lc=L4-.3;for(const x of[34.1,35.5]){V(x-.03,9.97,x+.03,10.03,top+.95,lc,P.chrome);V(x-.09,9.91,x+.09,10.09,lc-.03,lc,P.chrome)}V(33.7,9.7,35.9,10.3,top+.85,top+.95,C.gun);V(33.65,9.65,35.95,10.35,top+.93,top+.97,P.chrome);merLed(()=>box(g,X(34.8),top+.84,Z(10),2.1,.01,.5,[2.2,2,1.6]));
          V(31.6,17.62,33.8,17.68,L3+.9,L3+1.7,C.wood);for(let i=0;i<5;i++)V(31.8+i*.42,17.55,33.24+i*.42,17.62,L3+.55,L3+1.75,P.stool)}
        /* modern stairs: a soft LED strip tucked under every step nose */
        for(const[x0,z0,x1,z1,y0,y1,dir]of[[47.5,14.5,52.5,16.5,0,L2,'e'],[49,3.5,54,5.5,L2,L3,'e'],[51.5,14.5,56.2,16.5,L3,L4,'w']])merLed(()=>{const n=Math.round((y1-y0)/.2),run=(x1-x0)/n;
          for(let i=0;i<n;i++){const y=y0+(y1-y0)*(i+1)/n,x=dir==='e'?x0+run*i:x1-run*i;box(g,X(dir==='e'?x+.03:x-.03),y-.12,Z((z0+z1)/2),.03,.04,z1-z0-.1,[1.6,2,2.2])}});
        /* sky lounge: a feature wall, an LED dot-matrix globe drawn with its meridians, and the name under it */
        merLed(()=>{const xw=X(40.57),cy=L3+1.85,cz=14.4,R=.62,d=.045,C1=[.7,2.1,2.6],C2=[.4,1.3,1.9],dot=(z,y,c)=>box(g,xw,y-d/2,Z(z),.02,d,d,c);
          for(let i=0;i<72;i++){const a=i/72*6.283;dot(cz+Math.cos(a)*R,cy+Math.sin(a)*R,C1)}
          for(const k of[-.66,-.33,.33,.66])for(let i=0;i<48;i++){const a=i/48*6.283;dot(cz+Math.cos(a)*R*k,cy+Math.sin(a)*R,C2)}
          for(const f of[-.6,-.3,0,.3,.6]){const w=R*Math.sqrt(1-f*f);box(g,xw,cy+f*R-.01,Z(cz),.02,.02,2*w,C2)}
          const F={M:['10001','11011','10101','10001','10001'],E:['11111','10000','11110','10000','11111'],R:['11110','10001','11110','10100','10010'],I:['11111','00100','00100','00100','11111'],D:['11110','10001','10001','10001','11110'],A:['01110','10001','11111','10001','10001'],N:['10001','11001','10101','10011','10001']};
          const px=.05,word='MERIDIAN',W=word.length*5*px+(word.length-1)*.08;let z=cz-W/2;for(const ch of word){const gl5=F[ch];for(let r=0;r<5;r++)for(let c=0;c<5;c++)if(gl5[r][c]==='1')box(g,xw,cy-R-.22-r*px,Z(z+c*px+px/2),.02,px*.85,px*.85,C1);z+=5*px+.08}});
        /* (thruster rings removed: the hulls get a low glowing strip instead) */
        /* raked struts at the stern carrying the upper deck overhang (outside the rail line) */
        for(const[z0,z1]of[[-.34,-.06],[20.06,20.34]])for(const xs of[.6,7.5])slope(xs,L2+1.1,xs+4.2,L3-.35,z0,z1,.32,C.hull);
        /* hull: the window band's ends cut at an angle, and a dark chine line sweeping up toward the bow */
        for(const[zg0,zg1]of[[-.29,-.25],[20.25,20.29]]){slope(10.5,1.4,13,2.15,zg0,zg1,.12,C.glass);slope(73,2.15,75.5,1.4,zg0,zg1,.12,C.glass);
          slope(2,.35,BX,1.05,zg0-.01,zg1+.01,.09,C.gun)}}
      fas(11.5,1.95,56.5,2,L4);fas(11.5,18,56.5,18.05,L4);fas(56.5,1.95,77.3,2,L4);fas(56.5,18,77.3,18.05,L4);fas(77.3,2,77.35,18,L4);fas(11.45,2,11.5,18,L4);
      fas(39.8,3.75,50.2,3.8,L4+2.8);fas(39.8,16.2,50.2,16.25,L4+2.8);
      /* under the rail caps on the main deck bulwark (meets the foredeck line) and the upper deck rails */
      for(const[zl,B]of[[-.27,MER_BS],[20.27,MER_BP]]){let u=13;for(const[b0,b1]of[...B,[BX,BX]]){const e=Math.min(b0,BX);if(e-u>.1)merLed(()=>box(g,X((u+e)/2),L2+.89,Z(zl),e-u,.04,.03,C.led));u=b1}}
      for(const[x0,x1]of[[0,61],[73,80]])for(const zl of[-.02,20.02])merLed(()=>box(g,X((x0+x1)/2),L3+.89,Z(zl),x1-x0,.04,.03,C.led));
      /* storage pods: an LED line round the top */
      for(const[x0,z0,x1,z1,y,h]of POD)merLed(()=>{box(g,X((x0+x1)/2),y+h-.12,Z(z0)-.02,x1-x0,.04,.03,C.led);box(g,X((x0+x1)/2),y+h-.12,Z(z1)+.02,x1-x0,.04,.03,C.led)});
      /* radar arch: LED along its top and down the legs */
      merLed(()=>box(g,X(36),L4+3.92,Z(10),.06,.03,15.6,C.led));for(const z of[2.18,17.82])merLed(()=>box(g,X(36),L4,Z(z),.06,3.4,.03,C.led));
      /* sky gym: lit frame lines on the tinted glass */
      for(const[x,z]of[[40,4],[50,4],[40,16],[50,16]])merLed(()=>box(g,X(x),L4,Z(z),.05,2.8,.05,C.led))}
    for(const[y,x0,x1]of[[L3+1.05,0,61],[L3+1.05,73,80]])for(const z of[.02,19.82])V(x0,z,x1,z+.16,y,y+.06,P.chrome);
    for(const[z,B]of[[.02,MER_BS],[19.82,MER_BP]]){let u=13;for(const[b0,b1]of[...B,[BX,BX]]){const e=Math.min(b0,BX);if(e-u>.1)V(u,z,e,z+.16,L2+1.05,L2+1.11,P.chrome);u=b1}}/* main deck rail caps stop at the balconies */
    
    for(const[x,z]of[[16,.2],[38.5,.2],[16,19.74],[46,19.74],[3,.2],[3,19.74]])V(x,z,x+.75,z+.06,L2+.3,L2+1.0,P.orange);/* life rings flat against the rail */
    V(60,-1.84,60.5,-1.8,L3+1.05,L3+1.35,P.navG);V(60,21.8,60.5,21.84,L3+1.05,L3+1.35,P.navR);glow(60.25,L3+1.2,-1.9,.25,[.4,2.2,.6]);glow(60.25,L3+1.2,21.9,.25,[2.4,.4,.3]);
    V(35.8,9.8,36.2,10.2,L4+4.6,L4+5,P.navW);glow(36,L4+4.8,10,.3,[1.8,1.8,1.7]);V(-.32,9.5,-.3,10.5,L2+.6,L2+.9,P.navW);glow(-.4,L2+.75,10,.25,[1.8,1.8,1.7]);
    V(-.34,5,-.31,15,L2+1.4,L2+2.2,C.navy);/* name band across the stern */
    /* (anchors stow flush in the hull: no pockets) */
    for(const z of[5,15]){V(33.6,z-.6,34.4,z+.6,L4+3.9,L4+4.7,C.hull);V(33.7,z-.5,34.3,z+.5,L4+4.7,L4+5.2,C.hull)}V(37.5,4,37.9,4.2,L4+3.9,L4+6.2,P.chrome);V(37.5,15.8,37.9,16,L4+3.9,L4+5.6,P.chrome);
    /* deck lights along the side decks and in the overhangs */
    for(let x=18;x<=72;x+=9){lamp2(x,L3-.5,1);lamp2(x,L3-.5,19)}
    /* ---- beach club: lounge chairs, a dive rack, a towel shelf, glass doors to the sea ---- */
    S(10.3,6.5,10.7,9.5,0,2,C.steel);for(const z of[7,8,9])V(10,z,10.3,z+.5,.6,1.7,P.black);
    V(2.4,7.8,4.6,8.6,1.1,1.15,P.linen);for(const x of[2.5,3.4])V(x,7.2,x+.5,7.6,1.1,1.6,P.chrome);

    /* garage: tender on a cradle, a jet ski, the overhead crane rail */
    V(1.5,11.4,8.5,11.6,0,.4,C.steel);V(1.5,14.4,8.5,14.6,0,.4,C.steel);V(1,13,11,13.2,2.85,2.95,P.yellow);V(5.4,12.9,5.6,13.3,2.4,2.85,C.steel);
    /* ---- engine room: yellow-black walkway edges, valves, a fuel tank, ladders, gauges ---- */
    for(const z of[6.6,13.34])for(let x=15;x<27.5;x+=1)V(x,z,x+.5,z+.06,.003,.006,(x|0)%2?P.yellow:P.black);/* yellow-black floor lines along the engines */
    for(const[z0,z1]of[[3,6.6],[13.4,17]])for(const x of[18,23])V(x,z0-.15,x+.5,z0,1.4,1.8,P.red);
    S(11.5,16.6,14,18.6,0,2.6,C.dark);for(const z of[17,17.9])V(14,z,14.05,z+.4,1.2,1.6,P.screen);
    for(const[x,z]of[[30.4,1.32],[31.4,1.32]])V(x,z,x+.5,z+.04,1.4,1.8,P.screen);
    /* ---- crew: bunks, washer stack, mess benches, a notice board ---- */
    for(const z of[2.4,4.8])V(34.2,z-.5,38,z-.2,0,.45,P.stool);S(42.4,1.3,45.6,2.2,0,2,P.steelT);for(const x of[43,44.5])V(x,2.2,x+.8,2.24,.9,1.5,P.black);
    V(33.32,4,33.34,7,1.4,2.2,P.art2);
    /* ---- guest lobby: a sculpture plinth, wall art; guest cabins: headboards, wardrobes ---- */
    S(49.5,6,50.5,7,0,1,P.pot);/* lobby sign on the plinth: a dark board on a chrome stem, "LOWER DECK" in lit dots on both faces, an LED rule under it */
    V(49.96,6.45,50.04,6.55,1,1.08,P.chrome);V(49.95,5.85,50.05,7.15,1.08,1.78,DK);V(49.93,5.83,50.07,7.17,1.78,1.8,P.chrome);
    merLed(()=>{const F={L:['10000','10000','10000','10000','11111'],O:['01110','10001','10001','10001','01110'],W:['10001','10001','10101','11011','10001'],E:['11111','10000','11110','10000','11111'],R:['11110','10001','11110','10100','10010'],D:['11110','10001','10001','10001','11110'],C:['01111','10000','10000','10000','01111'],K:['10001','10010','11100','10010','10001']},px=.03,C1=[.7,2.1,2.6];
      for(const[xf,dir]of[[49.945,1],[50.055,-1]])for(const[word,ty]of[['LOWER',1.66],['DECK',1.44]]){const W=word.length*5*px+(word.length-1)*.04;let z=6.5-dir*W/2;
        for(const ch of word){const gl=F[ch];for(let r=0;r<5;r++)for(let c=0;c<5;c++)if(gl[r][c]==='1')box(g,X(xf),ty-r*px,Z(z+dir*(c*px+px/2)),.01,px*.85,px*.85,C1);z+=dir*(5*px+.04)}
        box(g,X(xf),1.2,Z(6.5),.01,.012,.9,C1)}});V(46.32,3,46.34,6,1.2,2.2,P.art1);V(53.66,12,53.68,15,1.2,2.2,P.art3);
    for(const[x0,dz,z0,z1]of[[54,1,1,9],[61,1,1,9],[54,-1,11,19],[61,-1,11,19]]){const hz=dz>0?z0+.3:z1-.5;S(x0+3.8,dz>0?z1-1.1:z0+.4,x0+5.8,dz>0?z1-.4:z0+1.1,0,2.1,C.wood)}
    /* ---- main salon: rugs, coffee tables, lamps, art, a bar with stools, a TV wall ---- */
    V(19,6,29,13,L2+.06,L2+.075,P.rugS);V(25.4,9.4,27.6,10.6,L2,L2+.45,C.wood);for(const[x,z]of[[16.5,4.4],[33,4.4],[16.5,16.6]]){TABLE(x-.3,z-.3,x+.3,z+.3,L2,.6,C.wood,DK);V0(x-.1,z-.1,x+.1,z+.1,L2+.6,L2+.62,P.brass);V0(x-.015,z-.015,x+.015,z+.015,L2+.62,L2+1.05,P.brass);V0(x-.2,z-.2,x+.2,z+.2,L2+1.0,L2+1.32,P.linen);V0(x-.16,z-.16,x+.16,z+.16,L2+1.32,L2+1.34,P.linen);merLed(()=>box(g,X(x),L2+.995,Z(z),.36,.004,.36,[1.9,1.6,1.1]))}
    for(const z of[8.4,10,11.6])STOOL(29.5,z,L2,.75);V(34.93,3.6,35,8.4,L2+.6,L2+2.3,[.1,.11,.13]);merLed(()=>{for(const[amp,ph,yc,c]of[[.16,0,L2+1.6,[.6,2,2.6]],[.12,1.3,L2+1.3,[.4,1.4,2.1]],[.09,2.4,L2+1.05,[.3,1,1.6]]])for(let z=3.8;z<8.25;z+=.055)box(g,X(34.9),yc+Math.sin(z*2.2+ph)*amp,Z(z),.02,.035,.035,c)});/* an LED wave graphic instead of a TV */
    for(const[x,z0,a]of[[23.3,2.33,P.art1],[26.7,2.33,P.art2],[24,17.55,P.art3]])V(x-1.2,z0,x+1.2,z0+.03,L2+1.1,L2+2.3,a);
    V(13.6,3,14.6,4,L2,L2+.5,P.pot);PLANT(13.8,3.2,14.4,3.8,L2+.5,L2+1.6);V(13.6,16,14.6,17,L2,L2+.5,P.pot);PLANT(13.8,16.2,14.4,16.8,L2+.5,L2+1.6);
    /* dining: eight chairs, a chandelier, a sideboard with a mirror */
    for(const x of[38,40,42,43.5])for(const z of[7.4,12.6])CHAIR(x,z,L2,0,z<10?1:-1,P.leather);{const yb=L3-1.05;V0(40.4,9.7,41.1,10.3,L3-.43,L3-.4,P.brass);for(const x of[39.6,41.9])V0(x-.01,9.99,x+.01,10.01,yb+.08,L3-.4,P.brass);V0(39.2,9.85,42.3,10.15,yb,yb+.08,P.brass);merLed(()=>box(g,X(40.75),yb-.006,Z(10),2.95,.006,.24,[2.1,1.7,1.2]));{const l=[X(40.75),yb,Z(10),.5];l.flush=1;LAMPS.push(l)}}/* a linear pendant on two rods */
    V(41.4,17.55,44,17.58,L2+1.3,L2+2.3,P.chrome);
    /* lobby: a brass stair rail, a console with flowers, a ceiling light */
    S(47,8,48,12,L2,L2+.9,C.wood);lamp2(50,L3-.4,10);
    /* galley: upper cabinets, a hood, a hob; pantry fridge */
    V(58.2,2.32,61.2,2.9,L2+1.6,L2+2.3,C.steel);V(57,6.6,59,7.4,L2+2.1,L3,C.steel);V(57.3,6.7,58.7,7.3,L2+1,L2+1.02,P.black);S(59.5,16.8,61.2,17.6,L2,L2+2.2,P.chrome);
    /* owner's suite: headboard, bedside tables, wardrobe, desk and chair, bathroom vanity */
    
    S(69.5,12.4,71.8,13.1,L2,L2+2.2,C.wood);SOFA(66.2,15.3,67,16.1,L2,P.leather,'s');V(63.2,14.3,63.4,15.1,L2+.8,L2+1.2,P.screen);S(68.4,4.6,71.4,5.7,L2,L2+.9,P.chrome);
    /* ---- foredeck: chain stoppers, a flagpole at the stem, deck hatch ---- */
    for(const z of[7.5,12.5])V(93,z-.3,93.6,z+.3,L2,L2+.35,C.dark);V(96,9.85,96.2,10.15,L2,L2+3,C.rail);V(84,15.5,86,17,L2,L2+.12,C.steel);
    /* ---- upper aft deck: stools at the bar, a planter, a teak table ---- */
    for(const x of[4,5.5,7])STOOL(x,12.65,L3,.75);S(10,7,14,8.4,L3,L3+.7,C.wood);
    /* sky lounge: cinema seats, the screen lit, bar stools, a rug */
    V(21,7.5,30,12.5,L3+.06,L3+.075,P.rugK);for(const z of[7.6,9.4,11.2]){COLB(31.5,z-.6,33,z+.6,L3,L3+.85);SOFA(31.5,z-.6,33,z+.6,L3,P.leather,'w')}
    for(const x of[34,36,38])STOOL(x,5.95,L3,.75);lamp2(36,L4-.4,4.3,[1.4,1.2,1.6]);
    /* captain's cabin: a desk, a chart on the wall */
    SOFA(41.4,2.6,42.3,3.5,L3,P.leather,'w');
    /* bridge cockpit: a faceted wraparound helm console (angular, no curves), a raised screen bank along its back edge,
       a throttle quadrant and joysticks, three pilot seats on pedestals, an overhead switch panel fixed to the ceiling, side stations on the walls */
    {const y=L3,ct=L3+.95,CON=[.14,.15,.17],SCR=[.4,1.6,2.3],SCR2=[1.6,1.1,.4],TOP=[.08,.09,.1];
      S(74.6,2.3,77,3.7,L3,L3+1,C.dark,C.gun);S(75.9,3.7,77,4.4,L3,L3+1,C.dark,C.gun);/* chart cabinets fill the dead corner behind the helm */
      const seg=[[75.4,6.4,76.7,13.6],[74.5,4.4,75.9,6.4],[74.5,13.6,75.9,15.6],[73.4,3.7,74.6,5.0],[73.4,15.0,74.6,16.3]];
      for(const[x0,z0,x1,z1]of seg){S0(x0,z0,x1,z1,y,ct,CON,TOP);V(x0-.06,z0,x0,z1,y+.1,y+.18,C.gun);
        /* screens set flush into the console top, and an upright screen bank on the back edge */
        merLed(()=>{for(let z=z0+.2;z<z1-.4;z+=.75)box(g,X((x0+x1)/2-.1),ct+.003,Z(z+.3),.5,.006,.55,SCR)});
        S0(x1-.22,z0,x1,z1,ct,ct+.55,CON,CON);merLed(()=>{for(let z=z0+.15;z<z1-.45;z+=.8)box(g,X(x1-.225),ct+.08,Z(z+.32),.01,.4,.62,(Math.round(z*7)%3===0)?SCR2:SCR)})}
      /* throttle quadrant with two levers, a joystick each side of the captain's seat, a small wheel hub */
      V(75.5,8.8,75.9,9.4,ct,ct+.12,C.gun);for(const z of[8.95,9.2])V(75.62,z,75.68,z+.05,ct+.12,ct+.38,P.chrome);V(75.55,8.9,75.75,9.35,ct+.38,ct+.42,C.gun);
      V(75.5,10.3,75.6,11.0,ct,ct+.45,C.gun);V(75.3,10.45,75.5,10.85,ct+.25,ct+.5,P.leather);
      /* pilot seats: pedestal, seat, back, headrest and armrests (the captain's in the middle, a step forward) */
      for(const[x,z,k]of[[73.6,10,1],[73.2,7.2,.9],[73.2,12.8,.9]]){V(x-.15,z-.15,x+.15,z+.15,y,y+.45,C.gun);S0(x-.35,z-.32*k,x+.35,z+.32*k,y+.45,y+.6,P.leather,P.leather);V(x-.42,z-.3*k,x-.3,z+.3*k,y+.6,y+1.35,P.leather);
        V(x-.4,z-.18,x-.3,z+.18,y+1.35,y+1.6,P.leather);for(const sz of[-1,1])V(x-.2,z+sz*.34*k-.05,x+.3,z+sz*.34*k+.05,y+.6,y+.85,C.gun)}
      /* overhead switch panel fixed to the ceiling, with rows of small lit switches */
      const ceil=L4-.3;V(74.8,6.6,76.4,13.4,ceil-.32,ceil,CON);merLed(()=>{for(let r=0;r<3;r++)for(let z=6.9;z<13.2;z+=.32)box(g,X(75+r*.4),ceil-.325,Z(z),.08,.006,.08,r===1?[2.2,.6,.3]:[.4,2,.8])});
      /* side stations on both walls near the front: a desk and wall-mounted screens (radar, comms) */
      for(const[z0,z1,zw]of[[2.35,3.0,2.32],[17.0,17.65,17.68]]){S0(68.5,z0,72.5,z1,y,y+.9,CON,TOP);merLed(()=>{for(const x of[69,70.4,71.8])box(g,X(x+.3),y+1.2,Z(zw),.9,.6,.01,x===70.4?[.3,1.9,.9]:SCR)})}
      /* chart table: a flat lit chart screen set into the top */
      merLed(()=>box(g,X(66),L3+1.003,Z(14.25),3.4,.004,2.1,[.35,1.2,1.7]))}
    for(const[z0,z1]of[[3,8.5],[11.5,17]])lamp2(70,L4-.4,(z0+z1)/2,[1.6,1.4,1]);
    /* sun deck: umbrellas, towels on the loungers, the gym's equipment lit */
    for(const[x,z]of[[42.6,6.2],[46.6,6.2]])V(x,z,x+.4,z+.05,L4+1.2,L4+1.6,P.screen);
    /* ---- the horizon: a coastline, headlands, a few boats at anchor ---- */
    BEVEL_ON=false;try{/* headlands: stacked, narrowing layers so they read as hills, not blocks */
      const hill=(cx,cz,w,h,d,c)=>{for(let k=0;k<5;k++){const f=1-k*.19,y0=SEA+h*k/5,y1=SEA+h*(k+1)/5;V(cx-w*f/2,cz,cx+w*f/2,cz+d*(1-k*.12),y0,y1,c)}};
      for(let k=0;k<11;k++){const x=-300+k*62+((k*29)%17),h=16+((k*37)%11)*3,w=70+((k*13)%5)*14;hill(x,440+((k*17)%5)*12,w,h,40,k%2?P.coast:P.coast2)}
      for(let k=0;k<4;k++)hill(-200+k*120,-420-((k*23)%3)*20,90,10+k*3,30,P.coast2);
      for(const[x,z,l,sail]of[[-120,150,14,0],[160,120,20,0],[60,-170,10,1],[-60,-210,24,0],[220,-60,12,1]]){V(x,z,x+l,z+l*.28,SEA,SEA+l*.12,P.boat);V(x+l*.2,z+l*.05,x+l*.6,z+l*.23,SEA+l*.12,SEA+l*.22,P.boat);if(sail)V(x+l*.45,z+l*.12,x+l*.47,z+l*.16,SEA+l*.12,SEA+l*.9,P.sail)}}finally{BEVEL_ON=true}
  }
  layFloors();
  /* ---- spawns: A in the beach club and garage (and the aft deck), B on the foredeck; some mid-ship for FFA ---- */
  protoSpawns(K,[[2.5,3,.5],[3,6,.5],[9,6,.5],[9,12.5,.5],[5,16,.5],[9.5,15.5,.5],[4,5,L2+.5],[4,15,L2+.5],[11,10,L2+.5],
    [80,4.5,L2+.5],[80,15.5,L2+.5],[84,4.5,L2+.5],[84,15.5,L2+.5],[89,10,L2+.5],[88,6,L2+.5],[88,14,L2+.5],[93,10,L2+.5],
    [36,10,.5],[51,10,.5],[60,10,.5],[24,6,L2+.5],[40,5,L2+.5],[58,13,L2+.5],[67,9,L2+.5],[30,10,L3+.5],[43,6,L3+.5],[62,12,L3+.5],[25,10,L4+.5],[75,14,L2+.5],[70,15,L3+.5],[56,10,.5],[52,12,L3+.5]]);/* forward-half respawns so the bow side isn't always 70 m from the salon */
  ROAMS=[[25,10,18,12,L3,14],[66,10,18,12,L3,14],[24,10,18,12,L2,12],[66,7,8,8,L2,10],[22,10,12,5,0,12],[45,10,8,10,L4,12],[60,10,12,2,0,8]].map(([x,z,w,d,y,pull])=>({x:X(x),z:Z(z),w,d,y,pull}));
  {const ol=[[0,0]];/* the fold-out balconies are part of the deck for bots too */for(const[b0,b1]of MER_BS)ol.push([b0,0],[b0,-2.3],[b1,-2.3],[b1,0]);for(let x=BX;x<TIP;x+=1)ol.push([x,10-bow(x)]);ol.push([TIP,10]);for(let x=TIP-1;x>=BX;x-=1)ol.push([x,10+bow(x)]);for(const[b0,b1]of[...MER_BP].reverse())ol.push([b1,20],[b1,22.3],[b0,22.3],[b0,20]);ol.push([0,20]);MAPOL=ol.map(([x,z])=>[X(x),Z(z)])}
  /* ---- objectives: S&D attackers come from the stern; hardpoint: beach club > salon > sky gym > engine room > bridge ---- */
  /* bomb sites: the engine's bombSites() always builds its crate and sign at y 0; Meridian's B is on the bridge, so build them at each site's own deck */
  {SITES=[{n:'A',x:X(22),z:Z(10),y:0,r:3},{n:'B',x:X(66),z:Z(8),y:L3,r:3}];const LT={A:['.#.','#.#','###','#.#','#.#'],B:['##.','#.#','##.','#.#','##.']},sg=[];
    for(const st0 of SITES){const st={...st0,z:st0.z+(st0.n==='A'?2.2:-2.2)};/* crate and sign beside the site's centre, so the plant spot itself is open floor bots can reach */const y=st.y;MAT=6;solid(a,st.x,y,st.z,1.5,.95,1.1,PAL.wood,PAL.wood.map(v=>v*1.12));box(a,st.x+.2,y+.95,st.z,.9,.6,.8,[.3,.34,.24],[.36,.4,.28]);MAT=2;
      const sx=st.x+1.4,sz=st.z-.9;beam(a,[sx,y,sz],[sx,y+2.6,sz],.08,PAL.metal);box(a,sx,y+1.55,sz,1.05,1.15,.05,[.12,.11,.1]);
      LT[st.n].forEach((row,ri)=>[...row].forEach((ch,ci)=>{if(ch==='#'){box(sg,sx-.3+ci*.3,y+2.4-ri*.2-.18,sz,.27,.17,.09,[2.2,1.4,.4]);for(const s of[-1,1])box(a,sx-.3+ci*.3,y+2.4-ri*.2-.18,sz+s*.03,.26,.16,.012,[.82,.8,.74])}}))}/* painted letter too: never a blank board */
    siteMesh=mkVBO(sg);MAT=2}
  MAT=0;buildHills([{n:'BEACH CLUB',x:X(5.5),z:Z(5.5),w:9,d:6,y:0},{n:'MAIN SALON',x:X(24),z:Z(10),w:16,d:10,y:L2},{n:'SKY GYM',x:X(45),z:Z(10),w:8,d:10,y:L4},{n:'ENGINE ROOM',x:X(22),z:Z(10),w:12,d:5,y:0},{n:'BRIDGE',x:X(66),z:Z(10),w:14,d:10,y:L3}]);
  /* every rail or bulwark on the outside edge of the yacht (anything low within 0.6 m of open water) can't be climbed or vaulted, so no one goes overboard over it */
  for(const q of COLL){const h=q.y1-q.y0;if(h>1.6||q.y1<L2-.5)continue;const cx=(q.x0+q.x1)/2+50,cz=(q.z0+q.z1)/2+10,hw=(q.x1-q.x0)/2+.6,hd=(q.z1-q.z0)/2+.6;
    if(!merInHull(cx-50+hw,cz-10)||!merInHull(cx-50-hw,cz-10)||!merInHull(cx-50,cz-10+hd)||!merInHull(cx-50,cz-10-hd))q.noMantle=1}
  mountLamps(a,LAMPS.filter(l=>!l.flush));staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
genMeridian=lightsRecord(genMeridian);
/* performance: hidden-face removal. Every face that lies on or inside another solid box and points into it (a slab top under a floor,
   wall ends against walls, the backs of panels, the bottoms of furniture) can never be seen, so it is dropped before the mesh is
   uploaded. Only exact axis-aligned boxes are used as occluders. Fewer triangles, and fewer coplanar faces to flicker */
/* a closed prism from two 4-point sections: prismFaces' four sides and the far cap, plus the near cap (prismFaces leaves it open) */
function merPrism(arr,B,T,c){prismFaces(arr,B,T,[c,c,c,c],c);const C=[0,1,2].map(j=>(B[0][j]+B[1][j]+B[2][j]+B[3][j])/4),D=[0,1,2].map(j=>(T[0][j]+T[1][j]+T[2][j]+T[3][j])/4),
  e1=[0,1,2].map(j=>B[1][j]-B[0][j]),e2=[0,1,2].map(j=>B[2][j]-B[0][j]);let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const L=Math.hypot(...n)||1;n=n.map(v=>v/L);
  VM=matFor(c);if(n[0]*(C[0]-D[0])+n[1]*(C[1]-D[1])+n[2]*(C[2]-D[2])<0){n=n.map(v=>-v);quad(arr,B[0],B[3],B[2],B[1],n,c)}else quad(arr,B[0],B[1],B[2],B[3],n,c)}
const merCullStats={};
function merHiddenCull(arr,occ){if(!occ.length)return arr;const CS=2,H=new Map(),key=(i,j)=>i*8192+j;
  for(const b of occ){for(let i=Math.floor(b[0]/CS);i<=Math.floor(b[3]/CS);i++)for(let j=Math.floor(b[2]/CS);j<=Math.floor(b[5]/CS);j++){const k=key(i,j);let c=H.get(k);if(!c)H.set(k,c=[]);c.push(b)}}
  const keep=new Uint8Array(arr.length/30),e=.002,d=.004;let kept=0,drop=0;
  for(let o=0;o<arr.length;o+=30){const ax=arr[o],ay=arr[o+1],az=arr[o+2],bx=arr[o+10],by=arr[o+11],bz=arr[o+12],cx=arr[o+20],cy=arr[o+21],cz=arr[o+22],nx=arr[o+3],ny=arr[o+4],nz=arr[o+5];
    const mx=(ax+bx+cx)/3+nx*d,my=(ay+by+cy)/3+ny*d,mz=(az+bz+cz)/3+nz*d;const c=H.get(key(Math.floor(mx/CS),Math.floor(mz/CS)));let hid=false;
    if(c)for(const b of c){if(mx<=b[0]||mx>=b[3]||my<=b[1]||my>=b[4]||mz<=b[2]||mz>=b[5])continue;
      const inb=(x,y,z)=>x>=b[0]-e&&x<=b[3]+e&&y>=b[1]-e&&y<=b[4]+e&&z>=b[2]-e&&z<=b[5]+e;if(inb(ax,ay,az)&&inb(bx,by,bz)&&inb(cx,cy,cz)){hid=true;break}}
    if(hid){drop++;continue}kept++;keep[o/30]=1}
  merCullStats.kept=(merCullStats.kept||0)+kept;merCullStats.drop=(merCullStats.drop||0)+drop;if(!drop)return arr;let w=0;for(let t=0;t<keep.length;t++)if(keep[t]){if(w!==t*30)for(let q=0;q<30;q++)arr[w+q]=arr[t*30+q];w+=30}arr.length=w;return arr}
{const gm=genMeridian;genMeridian=function(){const occ=[],b0=box,mk=mkChunked,mv=mkVBO;let A=null;merCullStats.kept=merCullStats.drop=0;
  /* record the static mesh's axis-aligned boxes (glowing ones and thin decals don't hide anything) */
  const glowQuad=(a,x,y,z,sx,sy,sz,c)=>{const m=Math.min(sx,sy,sz),ax=m===sx?0:m===sz?2:1,lo=[x-sx/2,y,z-sz/2],hi=[x+sx/2,y+sy,z+sz/2],u=(ax+1)%3,v=(ax+2)%3;VM=matFor(c);
    for(const sd of[0,1]){const P=(i,j)=>{const q=[0,0,0];q[ax]=sd?hi[ax]:lo[ax];q[u]=i?hi[u]:lo[u];q[v]=j?hi[v]:lo[v];return q},n=[0,0,0];n[ax]=sd?1:-1;
      const p0=P(0,0),p1=P(1,0),p2=P(1,1),p3=P(0,1),e1=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],e2=[p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]],cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
      if(cr[0]*n[0]+cr[1]*n[1]+cr[2]*n[2]>=0)quad(a,p0,p1,p2,p3,n,c);else quad(a,p0,p3,p2,p1,n,c)}};
  box=function(a,x,y,z,sx,sy,sz,c,ct,ry){if(!ry&&(c[0]>1.05||c[1]>1.05||c[2]>1.05)&&Math.min(sx,sy,sz)<=.03&&Math.max(sx,sy,sz)<=.2){glowQuad(a,x,y,z,sx,sy,sz,c);return}
    if(!ry&&sx>.012&&sy>.012&&sz>.012&&!(c[0]>1.05||c[1]>1.05||c[2]>1.05)){if(!A)A=a;if(a===A)occ.push([x-sx/2,y,z-sz/2,x+sx/2,y+sy,z+sz/2])}return b0.apply(this,arguments)};
  mkChunked=function(a){if(a===A)merHiddenCull(a,occ);return mk.apply(this,arguments)};
  mkVBO=function(a){if(A&&a!==A&&a.length>3000)merHiddenCull(a,occ);return mv.apply(this,arguments)};
  try{return gm.apply(this,arguments)}finally{box=b0;mkChunked=mk;mkVBO=mv}}}
/* crisp edges: the engine's bevel (rounded edges) is off for the whole yacht */
{const gm=genMeridian;genMeridian=function(){const b=BEV_MAX;BEV_MAX=0;try{return gm.apply(this,arguments)}finally{BEV_MAX=b}}}
/* Meridian isn't ready for players: it only exists on preview builds (Vercel branch URLs have "-git-"), locally, or with ?wip */
const MERIDIAN_ON=true;/* live everywhere */
if(MERIDIAN_ON)PROTO_MAPS.meridian=genMeridian;
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.meridian)ENVS.meridian=Object.assign({},ENVS.aegean,MER_SUNSET)}}
/* sunset: a low warm sun over the water, an orange horizon fading to dusky blue overhead, dimmer ambient so the yacht's lamps and LEDs read */
const MER_SUNSET={sky:[.98,.6,.4],zen:[.2,.24,.46],fog:[.74,.54,.5],sun:[1.55,.92,.52],halo:[1.25,.72,.42],cloud:1,fd:.0015,bloom:.24,lightK:1.15,amb:[.52,.47,.54],ssao:.45,shaft:0,exp:.95};
/* the sun sits low for Meridian only (SUN is shared: every other map gets the usual sun back) */
let SUN_DEF=null;const SUN_MER=(()=>{const v=[.72,.2,-.66],l=Math.hypot(...v);return v.map(x=>x/l)})();
function merSun(on){if(!SUN_DEF)SUN_DEF=SUN.slice();SUN.splice(0,3,...(on?SUN_MER:SUN_DEF))}/* SUN is defined later in the build: only touched at run time */
{const ae=applyEnv;applyEnv=function(id){merSun(id==='meridian');return ae.apply(this,arguments)}}
if(MERIDIAN_ON)MAPS.meridian={n:'MERIDIAN',d:'Trimaran superyacht at sunset. Beach club and engine room below, the salon and owner\'s suite, the sky lounge and bridge, a helipad on top.',tags:['100 × 20 M','SUPERYACHT','FOUR DECKS']};

/* ---- overboard: in the sea you have 5 seconds to get back aboard (the swim platform at the stern is the way up), then you drown ----
   Each game checks its own player; the host (or the offline game) checks the bots. */
const MER_DROWN=5;
function merWet(p){const onPlat=p.x<-50&&p.x>-55.7&&p.z>-7.6&&p.z<7.6;return p.y<MER.SEA+.65&&!merInHull(p.x,p.z)&&!onPlat}
{const _up=update;update=function(dt){_up(dt);if(MAPID!=='meridian'||state!=='play')return;const auth=!NET.on||NET.host;
  for(const p of players){if(p.dead||!(p===me||auth&&p.bot)){p.wetT=0;continue}
    if(!merWet(p)){if(p.wetT&&p===me)msg('BACK ABOARD','',.8);p.wetT=0;continue}
    const was=p.wetT||0;p.wetT=was+dt;p.vx*=.9;p.vz*=.9;/* swimming is slow */
    if(p===me&&Math.ceil(MER_DROWN-p.wetT)!==Math.ceil(MER_DROWN-was))msg('IN THE WATER',`Get back aboard at the stern · ${Math.max(0,Math.ceil(MER_DROWN-p.wetT))}`,1.1,true);
    if(p.wetT>=MER_DROWN){p.wetT=0;damage(p,300,p);if(p.dead)p.killedBy="the sea"}}}}
