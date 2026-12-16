/* ================= AEGEAN: whitewashed Greek island town, classic three-lane bomb layout, all on one level ================= */
const AEW=[[-66,-18,-46,18],[-60,-46,-52,-18],[-60,-56,16,-46],[-30,-56,-8,-36],[16,-52,20,-48],[20,-58,54,-26],
  [-46,-4,-16,4],[-16,-3,-12,3],[-12,-15,15,15],[15,8,46,14],[46,-20,66,20],[6,-30,11,-15],[11,-30,22,-26],
  [-60,18,-52,30],[-60,30,-20,37],[-20,28,10,40],[10,31,15,36],[15,22,54,58],[-4,15,1,28],[-42,4,-24,27],[-34,27,-30,30],
  [50,-28,60,-20],[50,20,60,24]];
const AX0=-68,AX1=68,AZ0=-60,AZ1=60;
const aeWalk=(x,z)=>AEW.some(r=>x>=r[0]&&x<r[2]&&z>=r[1]&&z<r[3]);
const AEC={lime:[.74,.73,.7],lime2:[.68,.67,.64],stone:[.6,.58,.54],blue:[.1,.29,.64],blue2:[.14,.38,.7],green:[.18,.42,.3],red:[.52,.2,.14],
  glass:[.2,.29,.36],band:[.55,.6,.66],pink:[.82,.17,.48],pink2:[.68,.12,.4],leaf:[.4,.5,.28],olive:[.58,.63,.46],trunk:[.32,.25,.18],wood:[.5,.36,.22],
  terr:[.62,.3,.18],sea:[.08,.32,.5],cliff:[.56,.47,.38],sail:[.8,.77,.68],flag:[.56,.54,.51],can1:[.2,.42,.72],can2:[.82,.8,.74]};
for(const k of['lime','lime2'])MATMAP.set(AEC[k],10);MATMAP.set(AEC.flag,11);MATMAP.set(AEC.stone,2);MATMAP.set(AEC.cliff,9);MATMAP.set(AEC.sea,8);
MATMAP.set(AEC.glass,12);for(const k of['band','blue','blue2','green','red','pink','pink2','leaf','olive','trunk','sail','can1','can2','terr'])MATMAP.set(AEC[k],0);MATMAP.set(AEC.wood,6);for(const k of['leaf','olive','pink','pink2'])MATMAP.set(AEC[k],27);MATMAP.set(AEC.trunk,15);
const aeh=(a,b)=>{let x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
/* smooth-shaded dome (hemisphere) */
function dome(a,x,y,z,r,c,sq){const N=16,M=7;sq=sq||1;const P=(i,j)=>{const t=i/N*6.2832,p=j/M*1.5708;return[x+Math.cos(t)*Math.cos(p)*r,y+Math.sin(p)*r*sq,z+Math.sin(t)*Math.cos(p)*r]},Nn=(i,j)=>{const t=i/N*6.2832,p=j/M*1.5708;return[Math.cos(t)*Math.cos(p),Math.sin(p),Math.sin(t)*Math.cos(p)]};
  const m=matFor(c);for(let i=0;i<N;i++)for(let j=0;j<M;j++){bvTri(a,P(i,j),P(i+1,j),P(i+1,j+1),Nn(i,j),Nn(i+1,j),Nn(i+1,j+1),c,c,c,m);if(j<M-1)bvTri(a,P(i,j),P(i+1,j+1),P(i,j+1),Nn(i,j),Nn(i+1,j+1),Nn(i,j+1),c,c,c,m)}}
/* organic foliage: a jittered, smooth-shaded icosphere (80 faces), darker underneath; the leaf texture does the rest */
const ICO=(()=>{const t=(1+Math.sqrt(5))/2,V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(v=>{const l=Math.hypot(...v);return v.map(q=>q/l)});
  const F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],mid=new Map();
  const M=(p,q)=>{const k=p<q?p+'_'+q:q+'_'+p;if(mid.has(k))return mid.get(k);const v=V[p].map((c,i)=>(c+V[q][i])/2),l=Math.hypot(...v);V.push(v.map(c=>c/l));mid.set(k,V.length-1);return V.length-1};
  const F2=[];for(const[p,q,r]of F){const pq=M(p,q),qr=M(q,r),rp=M(r,p);F2.push([p,pq,rp],[q,qr,pq],[r,rp,qr],[pq,qr,rp])}return{V,F:F2,F0:F}})();
function leafBall(a,x,y,z,r,c,sq){sq=sq||1;const sd=x*13.1+z*7.7+y*3.3,m=matFor(c);
  const P=ICO.V.map((v,i)=>{const j=.8+.4*aeh(i*1.7+sd,sd*.37+i);return[x+v[0]*r*j,y+v[1]*r*sq*j,z+v[2]*r*j]}),C=ICO.V.map((v,i)=>{const k=(.66+.34*(v[1]*.5+.5))*(.9+.2*aeh(i,sd));return c.map(q=>q*k)});
  /* small balls (pot plants, flowers) use the plain 20-face icosahedron: 80 faces are wasted on something 30 cm across */
  for(const[i,j,k]of(r<.3?ICO.F0:ICO.F))bvTri(a,P[i],P[k],P[j],ICO.V[i],ICO.V[k],ICO.V[j],C[i],C[k],C[j],m)}
/* smooth-shaded upright cylinder (towers): normals follow the curve instead of showing every facet */
function scyl(a,x,z,y0,y1,r0,r1,c,n){const m=matFor(c),P=(i,y,r)=>[x+Math.cos(i/n*6.2832)*r,y,z+Math.sin(i/n*6.2832)*r],Nn=i=>[Math.cos(i/n*6.2832),(r0-r1)/(y1-y0),Math.sin(i/n*6.2832)];
  for(let i=0;i<n;i++){bvTri(a,P(i,y0,r0),P(i+1,y1,r1),P(i+1,y0,r0),Nn(i),Nn(i+1),Nn(i+1),c,c,c,m);bvTri(a,P(i,y0,r0),P(i,y1,r1),P(i+1,y1,r1),Nn(i),Nn(i),Nn(i+1),c,c,c,m)}}
/* a clump of blobs (flowers, leaves): each one overlaps the one before, so a clump hangs together on its wall instead of
   leaving pieces floating in the air. Same random draws as before, so the rest of the map is unchanged. */
function blobs(a,x,y,z,n,s,c1,c2,spread){let px=x,py=y,pz=z,pq=0;for(let k=0;k<n;k++){const q=s*DR(.6,1.1),ox=DR(-spread,spread),oy=DR(-.25,.35)*spread,oz=DR(-spread,spread),
  lim=k?(q+pq)*.4/Math.max(spread,.001):0;px+=ox*lim;py+=oy*lim;pz+=oz*lim;pq=q;const cc=drnd()<.5?c1:c2;DR(0,3);leafBall(a,px,py+q*.4,pz,q*.62,cc,.85)}}
function oliveTree(a,x,z){const h=DR(1.8,2.4);
  /* gnarled trunk: thick, leaning and twisting, in tapering segments, then three limbs */
  let p=[x,0,z],w=.42;const lean=[DR(-.3,.3),DR(-.3,.3)];for(let s2=0;s2<4;s2++){const q=[p[0]+lean[0]*.4+DR(-.12,.12),p[1]+h*.17,p[2]+lean[1]*.4+DR(-.12,.12)];beam(a,p,q,w,AEC.trunk,w*.86);p=q;w*=.86}
  beam(a,[x-.05,0,z+.05],[x+.18,.5,z-.1],.3,AEC.trunk,.18);/* a second stem fused into the base */
  const top=[];for(let k=0;k<3;k++){const t=k/3*6.28+DR(0,1.5),q=[p[0]+Math.cos(t)*DR(.6,1.1),h+DR(-.1,.35),p[2]+Math.sin(t)*DR(.6,1.1)];beam(a,p,q,.16,AEC.trunk,.08);top.push(q)}
  /* canopy: overlapping, slightly flattened balls, silvery olive outside and darker leaf inside */
  for(let k=0;k<9;k++){const q=DR(.7,1.2),b=top[k%3];leafBall(a,b[0]+DR(-.7,.7),b[1]+DR(-.15,.45),b[2]+DR(-.7,.7),q*.72,drnd()<.5?AEC.olive:AEC.leaf,.72);DR(0,3)}
  colBox(x,z,.25,.25,h)}
function planter(a,x,z){solid(a,x,0,z,1.4,.75,1.4,AEC.lime2,AEC.stone);blobs(a,x,.75,z,6,.45,AEC.leaf,AEC.olive,.4);if(drnd()<.5)blobs(a,x,1.05,z,4,.3,AEC.pink,AEC.pink2,.35)}
function crate(a,x,z,s,ry){s=s||1.1;box(a,x,0,z,s,s,s,AEC.wood,null,ry||0);rotColl(x,0,s,z,s,s,ry||0)}
function lowWall(a,x,z,w,d){solid(a,x,0,z,w,1,d,AEC.lime2,AEC.stone)}
function boat(a,x,z,ry,c){placeL(a,propL(L=>{const B=[[-.9,.3,-3],[.9,.3,-3],[.9,.3,3],[-.9,.3,3]],T=[[-1.1,1.1,-3.3],[1.1,1.1,-3.3],[1.1,1.1,3.4],[-1.1,1.1,3.4]];prismFaces(L,B,T,[c,AEC.lime,c,AEC.lime],AEC.wood);
  box(L,0,1.05,-3.35,.6,.25,.4,c);for(const zz of[-1.2,1.2])box(L,0,.9,zz,2,.12,.3,AEC.wood);for(const zz of[-2,2])box(L,0,0,zz,.4,.35,1.6,AEC.wood);ncyl(L,[0,1.1,.4],[0,4.2,.4],.06,.05,AEC.wood,6)}),x,0,z,ry);rotColl(x,0,1.1,z,2.2,6.7,ry)}
function stall(a,x,z,ry,c){placeL(a,propL(L=>{box(L,0,0,0,3.4,1.05,1.2,AEC.wood);box(L,0,1.05,0,3.5,.06,1.3,[.6,.45,.28]);for(const s of[-1,1])for(const zz of[-.55,.55])beam(L,[s*1.65,1.05,zz],[s*1.65,2.4,zz],.06,AEC.wood);
  const B=[[-1.9,2.3,-1.1],[1.9,2.3,-1.1],[1.9,2.55,.75],[-1.9,2.55,.75]],T=B.map(p=>[p[0],p[1]+.05,p[2]]);prismFaces(L,B,T,[c,c,c,c],c);for(let u=-1.7;u<1.8;u+=.5)box(L,u,2.1,-1.12,.25,.22,.03,u*2%2?AEC.can2:c);
  for(let k=0;k<6;k++)box(L,-1.3+k*.52,1.11,DR(-.3,.3),.3,.2,.3,[[.85,.5,.15],[.6,.75,.2],[.8,.2,.15]][k%3])}),x,0,z,ry);rotColl(x,0,1.05,z,3.4,1.2,ry)}
function fountain(a,g,x,z){const n=8,R=2.4;solid(a,x,0,z,4.6,.7,4.6,AEC.stone,AEC.lime2,true);COLL.push({x0:x-2.3,x1:x+2.3,y0:0,y1:.7,z0:z-2.3,z1:z+2.3});
  for(let k=0;k<n;k++){const t=(k+.5)/n*6.2832;box(a,x+Math.cos(t)*R*.98,0,z+Math.sin(t)*R*.98,1.95,.75,.35,AEC.lime,AEC.stone,-t+1.5708)}
  flat(a,x-2,z-2,x+2,z+2,.62,AEC.sea);ncyl(a,[x,.6,z],[x,1.8,z],.35,.25,AEC.stone,10);ncyl(a,[x,1.8,z],[x,1.95,z],.75,.75,AEC.lime,12);ncyl(a,[x,1.95,z],[x,2.6,z],.18,.12,AEC.stone,8);dome(a,x,2.55,z,.25,AEC.blue);
  /* water in the top bowl, the jets arcing into it and the streams pouring over its rim: real geometry in flowing-water
     material 28 (streaks run along it in the shader); only small splashes are particles (FOUNTAINS, e2_alive) */
  {const W=[.62,.78,.86],up=[0,1,0];const disc=(y,r,c,m)=>{for(let k=0;k<16;k++){const t0=k/16*6.2832,t1=(k+1)/16*6.2832;bvTri(a,[x,y,z],[x+Math.cos(t0)*r,y,z+Math.sin(t0)*r],[x+Math.cos(t1)*r,y,z+Math.sin(t1)*r],up,up,up,c,c,c,m)}};
   disc(1.955,.7,[.16,.36,.44],8);
   /* tube along a path, smooth normals, radius per point */
   const tube=(P,R,sides)=>{const ring=[];for(let i=0;i<P.length;i++){const q=P[Math.min(i+1,P.length-1)],o=P[Math.max(i-1,0)],d=[q[0]-o[0],q[1]-o[1],q[2]-o[2]],L=Math.hypot(...d),dn=d.map(v=>v/L);
       const ref=Math.abs(dn[1])<.9?[0,1,0]:[1,0,0],s1=[dn[1]*ref[2]-dn[2]*ref[1],dn[2]*ref[0]-dn[0]*ref[2],dn[0]*ref[1]-dn[1]*ref[0]],l1=Math.hypot(...s1),sv=s1.map(v=>v/l1),tv=[dn[1]*sv[2]-dn[2]*sv[1],dn[2]*sv[0]-dn[0]*sv[2],dn[0]*sv[1]-dn[1]*sv[0]];
       ring.push([...Array(sides)].map((_,j)=>{const an=j/sides*6.2832,nn=[0,1,2].map(e=>sv[e]*Math.cos(an)+tv[e]*Math.sin(an));return[P[i].map((v,e)=>v+nn[e]*R[i]),nn]}))}
     for(let i=0;i+1<ring.length;i++)for(let j=0;j<sides;j++){const j2=(j+1)%sides,A=ring[i][j],B=ring[i][j2],C=ring[i+1][j],D=ring[i+1][j2];bvTri(a,A[0],C[0],D[0],A[1],C[1],D[1],W,W,W,28);bvTri(a,A[0],D[0],B[0],A[1],D[1],B[1],W,W,W,28)}};
   /* eight jets from the spout: v .55 m/s out, 1.75 m/s up, landing in the bowl about .37 m out */
   for(let k=0;k<8;k++){const an=(k+.5)/8*6.2832,P=[],R=[];for(let i=0;i<=10;i++){const t=i/10*.675;P.push([x+Math.cos(an)*.55*t,2.83+1.75*t-4.5*t*t,z+Math.sin(an)*.55*t]);R.push(.022-.01*i/10)}tube(P,R,6)}
   /* the overflow: eight streams pouring off the bowl's lip between the jets, curving out as they drop to the basin */
   for(let k=0;k<8;k++){const an=k/8*6.2832,P=[],R=[];for(let i=0;i<=7;i++){const t=i/7*.54;P.push([x+Math.cos(an)*(.76+.3*t),1.93-4.5*t*t,z+Math.sin(an)*(.76+.3*t)]);R.push(.032-.01*i/7)}tube(P,R,6)}}
  FOUNTAINS.push({x,z})}
function well(a,x,z){ncyl(a,[x,0,z],[x,.9,z],.8,.8,AEC.lime,12);ncyl(a,[x,.88,z],[x,.95,z],.9,.9,AEC.stone,12);for(const s of[-1,1])beam(a,[x+s*.75,.9,z],[x+s*.75,2.2,z],.1,AEC.wood);beam(a,[x-.85,2.15,z],[x+.85,2.15,z],.1,AEC.wood);colBox(x,z,.8,.8,.95)}
function windmill(a,x,z){/* round whitewashed tower, thatched cap, a bowsprit with rope rigging and triangular sails */
  scyl(a,x,z,0,.6,2.95,2.85,AEC.stone,32);scyl(a,x,z,.6,8,2.7,2.3,AEC.lime,32);colBox(x,z,2.5,2.5,8);scyl(a,x,z,7.9,8.25,2.5,2.5,AEC.wood,32);
  /* thatch: overlapping straw rings, each a shade different, narrowing to a peak */
  for(let k=0;k<6;k++){const y0=8.2+k*.38,r0=2.65-k*.4,r1=Math.max(.12,r0-.55);scyl(a,x,z,y0,y0+.5,r0,r1,[.6-k*.012,.48-k*.01,.3-k*.008].map(v=>v*(k%2?.93:1)),32)}

  box(a,x,0,z+3.1,2.2,.3,.9,AEC.stone);/* step */box(a,x,0,z+2.68,1.4,2.45,.14,AEC.lime2);/* door frame */
  box(a,x,0,z+2.72,1.1,2.2,.18,AEC.blue);box(a,x,2.2,z+2.7,1.4,.15,.3,AEC.lime2);for(const[an,y]of[[.9,3.6],[-.9,5.8],[2.4,4.8]]){const px=x+Math.sin(an)*2.5,pz=z+Math.cos(an)*2.5;box(a,px,y,pz,.55,.75,.25,AEC.blue,null,an)}
  const hy=8.75,hz=z+2.55;ncyl(a,[x,hy,z+1.6],[x,hy,hz+.35],.32,.26,AEC.wood,10);const bow=[x,hy,hz+3.2];ncyl(a,[x,hy,hz+.3],bow,.09,.06,AEC.wood,8);
  const N=8,R=6.4,tips=[];for(let k=0;k<N;k++){const t=k/N*6.2832+.2,tip=[x+Math.cos(t)*R,hy+Math.sin(t)*R,hz+.45];tips.push(tip);beam(a,[x,hy,hz+.42],tip,.11,AEC.wood,.07);
    /* the sail: tied along the spar, its free corner pulled toward the next spar */
    const t2=t+.42,inner=[x+Math.cos(t)*1.3,hy+Math.sin(t)*1.3,hz+.47],free=[x+Math.cos(t2)*R*.78,hy+Math.sin(t2)*R*.78,hz+.75],mid=[x+Math.cos(t+.22)*R*.55,hy+Math.sin(t+.22)*R*.55,hz+.62];VM=0;
    const sag=[mid[0],mid[1],mid[2]+.22];for(const[p,q,r]of[[inner,tip,sag],[sag,tip,free],[inner,sag,free]]){tri(a,p,q,r,[0,0,1],AEC.sail);tri(a,p,r,q,[0,0,-1],AEC.sail.map(v=>v*.85))}
    beam(a,tip,bow,.02,DK.wire)}
  for(let k=0;k<N;k++)beam(a,tips[k],tips[(k+1)%N],.02,DK.wire)}
function chapel(a,g,x,z){solid(a,x,0,z,9,6,9,AEC.lime,AEC.lime2);box(a,x,6,z,9.3,.3,9.3,AEC.lime2);ncyl(a,[x,6.3,z],[x,7.6,z],3.2,3.2,AEC.lime,20);dome(a,x,7.55,z,3.3,AEC.blue);
  ncyl(a,[x,10.8,z],[x,11.3,z],.4,.3,AEC.lime,8);beam(a,[x,11.3,z],[x,12.6,z],.12,AEC.lime2);beam(a,[x-.45,12.1,z],[x+.45,12.1,z],.12,AEC.lime2);
  box(a,x,0,z-4.55,2,3,.12,AEC.blue);box(a,x,3,z-4.6,2.6,.4,.2,AEC.lime2);for(const s of[-1,1])box(a,x+s*3,2.2,z-4.55,.8,1.4,.1,AEC.blue);
  /* bell gable */box(a,x+3,6.3,z-3.6,2.4,2.6,.6,AEC.lime);box(a,x+3,7.1,z-3.6,.9,1.1,.62,AEC.glass);ncyl(a,[x+3,7.7,z-3.6],[x+3,8,z-3.6],.3,.18,[.55,.42,.2],8)}
function church(a,g,x,z){solid(a,x,0,z,8,8,10,AEC.lime,AEC.lime2);box(a,x,8,z,8.3,.3,10.3,AEC.lime2);/* tower */solid(a,x-1,8,z-3,4,4,4,AEC.lime);
  for(const[dx,dz,w,d]of[[-1,-5.02,1.4,.1],[-1,-.98,1.4,.1],[-3.02,-3,.1,1.4],[1.02,-3,.1,1.4]])box(a,x+dx,9.4,z+dz,w,1.8,d,AEC.glass);
  box(a,x-1,12,z-3,4.3,.3,4.3,AEC.lime2);ncyl(a,[x-1,12.3,z-3],[x-1,12.9,z-3],1.5,1.5,AEC.lime,16);dome(a,x-1,12.88,z-3,1.6,AEC.blue);beam(a,[x-1,14.4,z-3],[x-1,15.5,z-3],.1,AEC.lime2);beam(a,[x-1.4,15.1,z-3],[x-.6,15.1,z-3],.1,AEC.lime2);
  box(a,x-4.06,0,z+1,.12,3.2,2.2,AEC.blue);box(a,x-4.1,3.2,z+1,.3,.4,2.8,AEC.lime2);for(const dz of[-3,4])box(a,x-4.05,3.5,dz+z,.1,1.6,.9,AEC.blue)}
/* covered cistern: roof over the B tunnel with arch ribs inside and a few lanterns */
function cistern(a,g){const x0=-60,x1=-20,z0=30,z1=37,Y=3.4;solid(a,(x0+x1)/2,Y,(z0+z1)/2,x1-x0,.8,z1-z0+.6,AEC.lime2,AEC.lime);
  for(let x=x0+2;x<x1;x+=4){for(let k=0;k<8;k++){const t0=k/8*3.1416,t1=(k+1)/8*3.1416,r=(z1-z0)/2,cz=(z0+z1)/2;beam(a,[x,Y-1.3+Math.sin(t0)*1.25,cz-Math.cos(t0)*r],[x,Y-1.3+Math.sin(t1)*1.25,cz-Math.cos(t1)*r],.32,AEC.stone)}
    if((x-x0)%8===2){box(a,x,2.3,z0+.3,.2,.3,.2,[.25,.2,.15]);box(g,x,2.35,z0+.42,.14,.2,.06,[2.2,1.5,.6])}}
  flat(a,x0,z0,x1,z1,.03,AEC.stone)}
function archOver(a,x0,z0,x1,z1,ax){/* a lintel + soft arch over a passage between buildings */const cx=(x0+x1)/2,cz=(z0+z1)/2,w=ax==='x'?z1-z0:x1-x0,d=ax==='x'?x1-x0:z1-z0;
  if(ax==='x')solid(a,cx,3,cz,d+.2,1.6,w+.4,AEC.lime,AEC.lime2);else solid(a,cx,3,cz,w+.4,1.6,d+.2,AEC.lime,AEC.lime2);
  for(let k=1;k<7;k++){const t=k/7*3.1416,u=-Math.cos(t)*w/2,y=2.4+Math.sin(t)*.6;for(const e of[-1,1]){if(ax==='x')box(a,cx+e*(d/2+.02),y,cz+u,.12,3-y,w/7+.05,AEC.lime);else box(a,cx+u,y,cz+e*(d/2+.02),w/7+.05,3-y,.12,AEC.lime)}}}
/* ---- the islands out to sea: sculpted low-poly hills, coloured by height and slope, a foam line, villages, a chapel, a lighthouse
   and boats. One static mesh with the rest of the map, material 0 (no surface detail or texture: at this distance the fog hides it),
   no colliders. About 6-7k triangles for the whole horizon. */
function aeIslands(a,IS){const SEA=-26,S=40,R=10,M0=MAT;MAT=0;
  const rnd=sd=>{let t=sd>>>0;return()=>{t=t+0x6D2B79F5>>>0;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296}};
  const lerp=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t),cl=v=>Math.max(0,Math.min(1,v)),sm=(e0,e1,v)=>{const t=cl((v-e0)/(e1-e0));return t*t*(3-2*t)};
  const SAND=[.7,.63,.5],SCRUB=[.26,.3,.17],SCRUB2=[.38,.37,.22],ROCK=[.48,.4,.31],ROCK2=[.58,.5,.4],HAZE=[.62,.7,.78];
  const WALL=[.84,.82,.78],BLUE=[.16,.36,.66],FOAM=[.8,.82,.83],HULL=[.82,.8,.76],SAIL=[.8,.78,.72];
  const dirt=[];/* village and landmark spots: gentle slopes, above the shore */
  IS.forEach(([x,z,w,h],k)=>{h=h*1.3+6;w*=1.3;const r=rnd(9001+k*77),rx=w/2,rz=w*(.24+r()*.12),far=cl((-z-260)/260)*.15;
    const ph=[r()*6.28,r()*6.28,r()*6.28],coast=t=>1+.16*Math.sin(t*2+ph[0])+.09*Math.sin(t*3+ph[1])+.05*Math.sin(t*7+ph[2]);
    const pk=[];const np=1+Math.floor(r()*3);for(let i=0;i<np;i++)pk.push([(r()-.5)*.8,(r()-.5)*.4,.7+r()*.35,i?.55+r()*.35:1]);
    const ridge=(u,v)=>{let s=0;for(const[cu,cv,sp,am]of pk)s=Math.max(s,am*Math.exp(-((u-cu)**2+((v-cv)*1.6)**2)/(sp*sp)));return Math.pow(s,.75)};
    const n2=(u,v)=>.5+.25*Math.sin(u*9.1+ph[0])*Math.sin(v*7.3+ph[1])+.15*Math.sin(u*23.+v*17.+ph[2])+.1*Math.sin(u*41.-v*37.);
    /* grid: R rings out to the coast plus one skirt ring under the sea */
    const P=[],C=[];for(let i=0;i<=R+1;i++){P.push([]);for(let j=0;j<S;j++){const th=j/S*6.2832,t=Math.min(i,R)/R*(i>R?1.12:1),cr=coast(th),u=Math.cos(th)*t*cr,v=Math.sin(th)*t*cr;
      let y=SEA+h*ridge(u,v)*(1-Math.pow(t,3))*(.82+.36*n2(u,v))+(1-t)*1.5-.8*t;if(i===0)y=SEA+h*ridge(0,0)*(.82+.36*n2(0,0))+1.5;if(i===R)y=SEA-.6;if(i>R)y=SEA-4;
      P[i].push([x+u*rx,y,z+v*rz])}}
    const N=P.map((row,i)=>row.map((p,j)=>{const a1=P[Math.min(i+1,R+1)][j],b1=P[Math.max(i-1,0)][j],a2=row[(j+1)%S],b2=row[(j+S-1)%S];
      const e1=[a1[0]-b1[0],a1[1]-b1[1],a1[2]-b1[2]],e2=[a2[0]-b2[0],a2[1]-b2[1],a2[2]-b2[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
      if(i===0)n=[0,1,0];const l=Math.hypot(...n)||1;n=n.map(q=>q/l);if(n[1]<0)n=n.map(q=>-q);return n}));
    for(let i=0;i<=R+1;i++){C.push([]);for(let j=0;j<S;j++){const p=P[i][j],n=N[i][j],ht=(p[1]-SEA)/Math.max(h,1),q=n2(p[0]*.02,p[2]*.02);
      let c=lerp(SCRUB,SCRUB2,q);c=lerp(c,lerp(ROCK,ROCK2,q),cl(sm(.72,.5,n[1])+sm(.6,.9,ht)));c=lerp(c,SAND,sm(1.6,.3,p[1]-SEA));
      c=c.map(v=>v*(.9+.2*q));C[i].push(lerp(c,HAZE,far));
      if(i>1&&i<R-1&&n[1]>.88&&p[1]-SEA>2&&p[1]-SEA<h*.55&&r()<.5)dirt.push([p[0],p[1],p[2],k,n])}}
    for(let i=0;i<=R;i++)for(let j=0;j<S;j++){const j2=(j+1)%S,A=P[i][j],B=P[i][j2],Cc=P[i+1][j],D=P[i+1][j2];
      bvTri(a,A,Cc,D,N[i][j],N[i+1][j],N[i+1][j2],C[i][j],C[i+1][j],C[i+1][j2],0);bvTri(a,A,D,B,N[i][j],N[i+1][j2],N[i][j2],C[i][j],C[i+1][j2],C[i][j2],0)}
    /* foam: a thin band lying on the water just outside the coast */
    const up=[0,1,0];for(let j=0;j<S;j++){const j2=(j+1)%S,o=(jj,s2)=>{const th=jj/S*6.2832,cr=coast(th)*s2;return[x+Math.cos(th)*cr*rx,SEA+.06,z+Math.sin(th)*cr*rz]};
      const fc=lerp(FOAM,HAZE,far);bvTri(a,o(j,1),o(j,1.035),o(j2,1.035),up,up,up,fc,fc,fc,0);bvTri(a,o(j,1),o(j2,1.035),o(j2,1),up,up,up,fc,fc,fc,0)}});
  /* villages: whitewashed cubes stepping up the gentler slopes, a blue-domed chapel, a lighthouse on one point */
  const vr=rnd(4242);const byIs={};for(const d of dirt)(byIs[d[3]]=byIs[d[3]]||[]).push(d);
  const ks=Object.keys(byIs).sort((p,q)=>byIs[q].length-byIs[p].length).slice(0,4);
  ks.forEach((k,vi)=>{const sp=byIs[k],c0=sp[Math.floor(vr()*sp.length)],nh=vi===0?34:16+Math.floor(vr()*10);
    for(let i=0;i<nh;i++){const s=sp[Math.floor(vr()*sp.length)];const d=Math.hypot(s[0]-c0[0],s[2]-c0[2]);if(d>34&&vr()<.75)continue;
      const bw=2.5+vr()*3,bh=2.5+vr()*3.5,bx=s[0]+(vr()-.5)*6,bz=s[2]+(vr()-.5)*4;boxFlat(a,bx,s[1]-1.5,bz,bw,bh+1.5,bw*(.7+vr()*.5),WALL,WALL)}
    const ch=sp[Math.floor(vr()*sp.length)];boxFlat(a,ch[0],ch[1]-1,ch[2],5,5,7,WALL,WALL);dome(a,ch[0],ch[1]+4,ch[2],2.2,BLUE);
    if(vi===1){const lh=sp[sp.length-1];ncyl(a,[lh[0],lh[1]-1,lh[2]],[lh[0],lh[1]+11,lh[2]],1.3,1,WALL,10);ncyl(a,[lh[0],lh[1]+11,lh[2]],[lh[0],lh[1]+12.6,lh[2]],1.15,1.15,[.6,.56,.4],10);dome(a,lh[0],lh[1]+12.6,lh[2],1.2,[.3,.3,.32])}});
  /* boats at anchor between the islands: a hull, a cabin or a mast and sail */
  for(let i=0;i<6;i++){const bx=-380+vr()*760,bz=-230-vr()*220,ry=vr()*6.28,L=7+vr()*9,co=Math.cos(ry),si=Math.sin(ry);
    const H=(u,v,y)=>[bx+u*co+v*si,y,bz-u*si+v*co];const B=[H(-L/2,-1.3,SEA-.4),H(L/2,-1.3,SEA-.4),H(L/2,1.3,SEA-.4),H(-L/2,1.3,SEA-.4)],T=[H(-L/2,-1.6,SEA+1.1),H(L*.36,-1.6,SEA+1.1),H(L*.36,1.6,SEA+1.1),H(-L/2,1.6,SEA+1.1)];
    prismFaces(a,B,T,[HULL,BLUE,HULL,BLUE],[.62,.5,.36]);
    if(i%2){const m0=H(0,0,SEA+1.1),m1=H(0,0,SEA+1.1+L*.9),s0=H(L*.32,0,SEA+1.6),sn=[si,0,co];beam(a,m0,m1,.18,[.5,.44,.35]);bvTri(a,H(-.1,0,SEA+1.6),m1,s0,sn,sn,sn,SAIL,SAIL,SAIL,0);bvTri(a,H(-.1,0,SEA+1.6),s0,m1,sn.map(v=>-v),sn.map(v=>-v),sn.map(v=>-v),SAIL,SAIL,SAIL,0)}
    else boxFlat(a,H(-L*.1,0,0)[0],SEA+1.1,H(-L*.1,0,0)[2],L*.35,1.3,2.2,WALL,WALL,ry)}
  MAT=M0}
/* windows: cheap visible-faces-only geometry goes to AEWIN; the old box versions go into the map array with a .25 material
   so the High dressing scans the same faces as before, then aeSwapWindows takes them out and puts the cheap ones in */
let AEWIN=[];const AEOLD=new Map();
function aeOld(c){let d=AEOLD.get(c);if(!d){d=c.slice();AEOLD.set(c,d)}MATMAP.set(d,matFor(c)+.25);return d}
function aeSwapWindows(a){if(window.flushBVNow)flushBVNow(a);let w=0;for(let t=0;t<a.length;t+=30){if(Math.abs(a[t+9]%1-.25)<.01)continue;if(w!==t)for(let q=0;q<30;q++)a[w+q]=a[t+q];w+=30}
  a.length=w;for(const v of AEWIN)a.push(v);AEWIN=[]}
function genAegean(){AEWIN=[];MAP=68;SPAWN_AX=0;seed=6060;MAT=10;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];DS=2024;MAPOL=null;NAVX=[];const a=[],g=[];
  /* ---- ground: flagstone streets, sea to the north far below the cliff ---- */
  flat(a,AX0-80,AZ1,AX1+80,AZ1+80,-.02,AEC.lime2);flat(a,AX0-80,AZ0,AX0,AZ1,-.02,AEC.lime2);flat(a,AX1,AZ0,AX1+80,AZ1,-.02,AEC.lime2);flat(a,AX0,AZ0,AX1,AZ1,0,AEC.flag);
  flat(a,-600,-700,600,AZ0-1,-26,AEC.sea);
  {const c=AEC.cliff,n=[0,-.2,-.98];let d0=DR(2,6);for(let x=AX0-80;x<AX1+80;x+=8){const d1=DR(2,6),m=-13+DR(-3,3),o=DR(.5,2.5);bvTri(a,[x,0,AZ0-.4],[x+8,0,AZ0-.4],[x+8,m,AZ0-o],n,n,n,c,c,c,9);bvTri(a,[x,0,AZ0-.4],[x+8,m,AZ0-o],[x,m,AZ0-o*.8],n,n,n,c,c,c,9);bvTri(a,[x,m,AZ0-o*.8],[x+8,m,AZ0-o],[x+8,-26,AZ0-d1],n,n,n,c,c,c,9);bvTri(a,[x,m,AZ0-o*.8],[x+8,-26,AZ0-d1],[x,-26,AZ0-d0],n,n,n,c,c,c,9);d0=d1}}
  {const IS=[];for(let k=0;k<7;k++)IS.push([DR(-420,420),DR(-520,-260),DR(50,140),DR(10,40)]);/* same DR draws as the old block islands, so the rest of the map is unchanged */aeIslands(a,IS)}
  /* ---- houses: every non-street metre is town; cells are grouped into ~5 m houses of different heights ---- */
  const NX=AX1-AX0,NZ=AZ1-AZ0,cell=new Int32Array(NX*NZ).fill(-1),HT=[],idx=(i,j)=>j*NX+i,isW=(i,j)=>i<0||j<0||i>=NX||j>=NZ?false:cell[idx(i,j)]===-2;
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const x=AX0+i+.5,z=AZ0+j+.5;if(aeWalk(x,z)){cell[idx(i,j)]=-2;continue}
    const ox=aeh(Math.floor(z/5),7)*3,oz=aeh(Math.floor(x/5),3)*3,hx=Math.floor((x+ox)/5),hz=Math.floor((z+oz)/5),key=(hx+40)*100+(hz+40);cell[idx(i,j)]=key;
    if(HT[key]==null){const r=aeh(hx,hz);HT[key]=r<.35?3.6:r<.75?5.2+aeh(hz,hx)*1.2:6.8+aeh(hx*3,hz)*1.6}}
  /* the north edge along the cliff is a low parapet instead of houses */
  const cliffEdge=(i,j)=>{const z=AZ0+j+.5,x=AX0+i+.5;return z<AZ0+4.5&&x>-62&&x<56};
  const houses=new Map();for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=cell[idx(i,j)];if(k<0||cliffEdge(i,j))continue;if(!houses.has(k))houses.set(k,[]);houses.get(k).push([i,j])}
  const streetAdj=(i,j)=>isW(i+1,j)||isW(i-1,j)||isW(i,j+1)||isW(i,j-1);
  const bm0=BEV_MAX;
  for(const[k,cells]of houses){const h=HT[k],near=cells.some(([i,j])=>streetAdj(i,j));
    /* tall houses on a street sometimes step back: a roof terrace over the street-side rooms */
    const setback=near&&h>5&&aeh(k,11)<.45&&cells.length>14,TER=3.4,hOf=(i,j)=>setback&&(streetAdj(i,j)||streetAdj(i+1,j)||streetAdj(i-1,j)||streetAdj(i,j+1)||streetAdj(i,j-1))?TER:h;
    const groups=new Map();for(const[i,j]of cells){const hh=hOf(i,j);if(!groups.has(hh))groups.set(hh,[]);groups.get(hh).push([i,j])}
    const col=aeh(k,1)<.82?AEC.lime:AEC.lime2;BEV_MAX=.2;
    for(const[hh,gc]of groups){const rows=new Map();for(const[i,j]of gc){if(!rows.has(j))rows.set(j,[]);rows.get(j).push(i)}const runs=[];
      for(const[j,is]of rows){is.sort((p,q)=>p-q);let s0=is[0],p=s0;for(let n=1;n<=is.length;n++){if(n<is.length&&is[n]===p+1){p=is[n];continue}runs.push([s0,p+1,j,j+1]);if(n<is.length){s0=p=is[n]}}}
      runs.sort((p,q)=>p[0]-q[0]||p[1]-q[1]||p[2]-q[2]);const rects=[];for(const r of runs){const last=rects[rects.length-1];if(last&&last[0]===r[0]&&last[1]===r[1]&&last[3]===r[2])last[3]=r[3];else rects.push(r.slice())}
      for(const[i0,i1,j0,j1]of rects)solid(a,AX0+(i0+i1)/2,0,AZ0+(j0+j1)/2,i1-i0,hh,j1-j0,col,col)}
    BEV_MAX=bm0;if(!near)continue;
    for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const ed=cells.filter(([i,j])=>isW(i+di,j+dj)).sort((p,q)=>di?p[1]-q[1]:p[0]-q[0]);if(!ed.length)continue;
      let seg=[ed[0]];const segs=[];for(let n=1;n<=ed.length;n++){const c=ed[n],pv=ed[n-1];if(c&&(di?c[1]===pv[1]+1&&c[0]===pv[0]:c[0]===pv[0]+1&&c[1]===pv[1])){seg.push(c);continue}segs.push(seg);if(c)seg=[c]}
      for(const sg of segs){const L=sg.length;if(L<2)continue;const f=sg[0],fx=AX0+f[0]+.5+di*.5,fz=AZ0+f[1]+.5+dj*.5,along=di?[0,1]:[1,0],P=u=>[fx+along[0]*(u-.5),fz+along[1]*(u-.5)];
        const hf=Math.min(...sg.map(([i,j])=>hOf(i,j)));
        const B=(u,y,w,hh,dep,c)=>{const p=P(u);box(a,p[0]+di*dep/2,y,p[1]+dj*dep/2,di?dep:w,hh,di?w:dep,c)};
        const c1=[AEC.blue,AEC.blue2,AEC.green,AEC.red][Math.floor(aeh(k,L)*4)%4],c2=aeh(L,k)<.6?AEC.blue:c1;
        /* painted base band and roof lip */
        B(L/2,0,L,.42,.035,aeh(k,13)<.5?AEC.band:AEC.lime2);B(L/2,hf,L,.18,.22,AEC.lime2);
        if(setback&&hf<h){for(let u=.2;u<L;u+=.45)B(u,hf+.18,.04,.85,.3,AEC.blue);B(L/2,hf+1,L,.05,.3,AEC.blue)}
        /* window: white frame, reflective glass with a cross bar, open shutters, sill */
        const REV=[.13,.14,.16],c3=c2.map(v=>Math.min(1,v*1.18));
        /* window parts against the wall: only the faces that can be seen (no back face; f = front, t = top, b = bottom, s = sides),
           unbevelled. A window used to be ~600 triangles of mostly hidden or sub-pixel faces; this is ~250 with its flower pot */
        const ax=di?[0,1]:[1,0],on=[di,0,dj],sh=n=>n[1]>.5?1:n[1]<-.5?.6:n[0]>.5?.96:n[0]<-.5?.86:n[2]>.5?1:.92;
        const W3=(uu,yy,dd)=>[fx+ax[0]*(uu-.5)+di*dd,yy,fz+ax[1]*(uu-.5)+dj*dd];
        const Q=(p0,p1,p2,p3,n,c)=>{const cc=c.map(v=>v*sh(n)),m=matFor(c);bvTri(AEWIN,p0,p1,p2,n,n,n,cc,cc,cc,m);bvTri(AEWIN,p0,p2,p3,n,n,n,cc,cc,cc,m)};
        /* the High dressing (grass, weeds, stains) chooses its spots by scanning the map's faces: it still scans the old window
           boxes (marked with a .25 material, removed again right after it), so placement is exactly as before */
        const OB=(u,y,w,hh,dep,c)=>B(u,y,w,hh,dep,aeOld(c));
        const S=(u,y,w,hh,dep,c,f)=>{const u0=u-w/2,u1=u+w/2,y1=y+hh,up=[0,1,0],dn=[0,-1,0],sl=[-ax[0],0,-ax[1]],sr=[ax[0],0,ax[1]];
          if(f.includes('f'))Q(W3(u0,y,dep),W3(u1,y,dep),W3(u1,y1,dep),W3(u0,y1,dep),on,c);
          if(f.includes('t'))Q(W3(u0,y1,0),W3(u1,y1,0),W3(u1,y1,dep),W3(u0,y1,dep),up,c);
          if(f.includes('b'))Q(W3(u0,y,0),W3(u1,y,0),W3(u1,y,dep),W3(u0,y,dep),dn,c);
          if(f.includes('s')){Q(W3(u0,y,0),W3(u0,y1,0),W3(u0,y1,dep),W3(u0,y,dep),sl,c);Q(W3(u1,y,0),W3(u1,y1,0),W3(u1,y1,dep),W3(u1,y,dep),sr,c)}};
        const win=(u,y,w,hh)=>{S(u,y-.08,w+.24,hh+.16,.05,AEC.lime2,'ftbs');S(u,y-.02,w+.06,hh+.04,.06,REV,'ftbs');S(u,y,w,hh,.075,AEC.glass,'f');
          S(u,y+hh*.55,w,.035,.095,AEC.lime,'ftb');S(u,y,.035,hh,.095,AEC.lime,'fs');/* glazing bars */
          for(const sd of[-1,1]){const cu=u+sd*(w/2+w*.28);S(cu,y,w*.52,hh,.08,c2,'ftbs');for(let t=.06;t<hh-.06;t+=.08)S(cu,y+t,w*.42,.04,.105,c3,'ft')}/* louvred shutters, folded back */
          S(u,y-.17,w+.36,.07,.24,AEC.lime2,'ftbs');S(u,y+hh+.09,w+.3,.06,.12,AEC.lime2,'ftbs');/* sill, lintel */
          OB(u,y-.08,w+.24,hh+.16,.05,AEC.lime2);OB(u,y-.02,w+.06,hh+.04,.06,REV);OB(u,y,w,hh,.075,AEC.glass);OB(u,y+hh*.55,w,.035,.095,AEC.lime);OB(u,y,.035,hh,.095,AEC.lime);
          for(const sd of[-1,1]){const cu=u+sd*(w/2+w*.28);OB(cu,y,w*.52,hh,.08,c2);for(let t=.06;t<hh-.06;t+=.08)OB(cu,y+t,w*.42,.04,.105,c3)}OB(u,y-.17,w+.36,.07,.24,AEC.lime2);OB(u,y+hh+.09,w+.3,.06,.12,AEC.lime2);
          if(aeh(u*3.1,k*1.7)<.28){const p=P(u);ncyl(a,[p[0]+di*.14,y-.1,p[1]+dj*.14],[p[0]+di*.14,y+.12,p[1]+dj*.14],.11,.09,AEC.terr,8);leafBall(a,p[0]+di*.14,y+.22,p[1]+dj*.14,.17,aeh(u,k)<.5?AEC.pink:AEC.leaf,.9)}};
        for(let u=1.5;u<L-.9;u+=3.2+aeh(u,k)*1.5){const r=aeh(u*7,k);
          if(r<.3&&L>3){/* door: frame, two panels, step and a little canopy */B(u,0,1.3,2.3,.06,AEC.lime2);B(u,0,1.05,2.15,.1,c1);B(u-.25,.35,.38,.7,.13,c1.map(v=>v*.8));B(u+.25,.35,.38,.7,.13,c1.map(v=>v*.8));B(u-.25,1.25,.38,.7,.13,c1.map(v=>v*.8));B(u+.25,1.25,.38,.7,.13,c1.map(v=>v*.8));
            B(u,0,1.5,.12,.4,AEC.stone);B(u,2.3,1.5,.12,.35,AEC.lime2);B(u+.38,1.,.05,.12,.16,[.7,.55,.25]);if(aeh(u*5,k)<.45){B(u+.95,2.2,.08,.22,.22,[.15,.15,.16]);const pl=P(u+.95);box(g,pl[0]+di*.2,2.1,pl[1]+dj*.2,.14,.2,.14,[2.2,1.6,.8])}if(aeh(k,u)<.4)blobs(a,P(u)[0]+di*.15,2.45,P(u)[1]+dj*.15,5,.38,AEC.pink,AEC.pink2,.6)}
          else win(u,1.2,.8,.95);
          if(hf>5&&aeh(u,k*3)<.75)win(u,hf-2.5,.7,.9)}
        if(aeh(k,7)<.3&&L>3){const p=P(.8);blobs(a,p[0]+di*.15,hf-.2,p[1]+dj*.15,7,.42,AEC.pink,AEC.leaf,.7)}
        if(aeh(k,9)<.25){const p=P(L-.8);ncyl(a,[p[0]+di*.35,0,p[1]+dj*.35],[p[0]+di*.35,.55,p[1]+dj*.35],.28,.22,AEC.terr,10);blobs(a,p[0]+di*.35,.6,p[1]+dj*.35,4,.3,AEC.leaf,AEC.olive,.25)}}}
    const rc=cells[Math.floor(aeh(k,4)*cells.length)],rx=AX0+rc[0]+.5,rz=AZ0+rc[1]+.5,rr=aeh(k,5),rh=hOf(rc[0],rc[1]);
    if(rr<.12&&cells.length>12)dome(a,rx,rh,rz,1.3,aeh(k,6)<.6?AEC.blue:AEC.lime);}
  /* cliff parapet with an invisible guard so nobody walks off */
  solid(a,-3,0,AZ0+1.8,118,.8,.6,AEC.lime2,AEC.stone);COLL.push({x0:-62,x1:56,y0:0,y1:4,z0:AZ0,z1:AZ0+1.6,nd:1});
  for(let x=-60;x<56;x+=6)box(a,x,.8,AZ0+1.8,.7,.35,.7,AEC.lime2);
  /* background town rising to the south, east and west (no collision) */
  for(let k=0;k<160;k++){const side=k%3,u=DR(-1,1),d=DR(2,40);let x,z;if(side===0){x=u*(AX1+30);z=AZ1+d}else if(side===1){x=AX1+d;z=u*AZ1}else{x=AX0-d;z=u*AZ1}
    const w=DR(4,8),h=DR(4,8)+d*.35;box(a,x,0,z,w,h,DR(4,8),drnd()<.8?AEC.lime:AEC.lime2);if(drnd()<.12)dome(a,x,h,z,DR(1,2),AEC.blue)}
  /* ---- landmarks ---- */
  windmill(a,40,-46);chapel(a,g,36,46);church(a,g,61,-14);cistern(a,g);
  archOver(a,16,-52,20,-48,'x');archOver(a,-16,-3,-12,3,'x');archOver(a,10,31,15,36,'x');archOver(a,-4,14.5,1,16,'z');
  fountain(a,g,0,0);
  /* ---- cover in the open spaces ---- */
  boat(a,-62,-8,.05,AEC.blue);boat(a,-62,9,-.08,AEC.green);boat(a,-50,-13,1.45,AEC.red);crate(a,-54,-3);crate(a,-53,6.5,1.2,.3);crate(a,-52.6,7.6,.9,.6);lowWall(a,-56,13,4,.8);crate(a,-58,-15,1,.2);
  lowWall(a,-24,-44,6,.8);lowWall(a,-14,-42,.8,6);well(a,-20,-50);planter(a,-28,-38);planter(a,-10,-38);
  stall(a,-7,-10,0,AEC.can1);stall(a,8,-10,0,[.82,.3,.2]);stall(a,-7,10,3.14,[.82,.3,.2]);stall(a,9,9,1.57,AEC.can1);planter(a,-5,3.5);planter(a,5,-4.5);planter(a,-10,-13);planter(a,13,13);
  for(const[x,z]of[[-38,8],[-30,10],[-36,16],[-27,19],[-39,23],[-31,24]])oliveTree(a,x,z);lowWall(a,-34,13,6,.8);lowWall(a,-28,15,.8,5);
  crate(a,28,-36,1.2,.2);crate(a,46,-32,1.1);crate(a,46.2,-30.8,1.1,.5);lowWall(a,30,-52,5,.8);crate(a,24,-30,1);planter(a,36,-30);
  crate(a,24,30,1.2,.4);crate(a,46,34,1.1);crate(a,46,35.2,1.1,.2);lowWall(a,28,50,5,.8);crate(a,46,52,1.1,.7);planter(a,20,40);
  crate(a,52,-12,1.1);crate(a,52,12,1.1,.3);planter(a,-30,0);planter(a,30,11);crate(a,-2,34,1.1,.4);crate(a,-40,-51,1);planter(a,48,-6);planter(a,48,6);
  /* ---- objectives, spawns ---- */
  MAT=0;bombSites(a,[{n:'A',x:34,z:-40,y:0,r:3.6},{n:'B',x:30,z:42,y:0,r:3.6}]);
  const cand=[];for(let x=-66;x<=66;x+=2.5)for(let z=-58;z<=58;z+=2.5)if(aeWalk(x,z)&&!blockedAt(x,z,.9,.2,2))cand.push([x,z,0]);
  const pick=(f,n)=>{let c=0;for(const p of cand.filter(f).sort(()=>rnd()-.5)){if(SPAWNS.every(s=>Math.hypot(s[0]-p[0],s[1]-p[1])>5)){SPAWNS.push(p);if(++c>=n)break}}};
  pick(p=>p[0]<-48,8);pick(p=>p[0]>48,8);pick(p=>Math.abs(p[0])<=48,14);
  ROAMS=[];buildHills([{n:'FOUNTAIN SQUARE',x:0,z:-8,w:10,d:8,y:0},{n:'LOOKOUT',x:-20,z:-45,w:10,d:8,y:0},{n:'OLIVE GROVE',x:-33,z:19,w:10,d:10,y:0},{n:'CHURCH SQUARE',x:55,z:6,w:10,d:8,y:0}]);
  /* invisible barrier over every rooftop, arch and landmark (anything solid 2.4 m or taller): players can't climb onto
     the roofs; shots and grenades pass straight through it (pc: player collision only) */
  for(const b of COLL.slice()){if(b.pc||b.nd||b.y1<2.4||(b.x1-b.x0)*(b.z1-b.z0)<.6)continue;COLL.push({x0:b.x0,x1:b.x1,y0:b.y1-.01,y1:b.y1+40,z0:b.z0,z1:b.z1,pc:1,nd:1})}
  if(typeof hqDress==='function')hqDress(a,g);aeSwapWindows(a);staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
