/* c5: detailed props. Original abandoned-hatchback model replacing the two-box car. */
const CAR_GLASS=[.11,.135,.16],CAR_TYRE=[.075,.075,.08],CAR_TRIM=[.1,.1,.105],CAR_RIM=[.38,.38,.37],CAR_LAMP=[.72,.7,.62],CAR_TAIL=[.45,.06,.05];
for(const c of[CAR_GLASS,CAR_TYRE,CAR_TRIM,CAR_RIM,CAR_LAMP,CAR_TAIL])MATMAP.set(c,0);
function prismFaces(a,B,T,cs,ct){/* B,T: 4 corners each (bottom, top) in order around; side colours cs[i], top colour ct */
  const cx=(B[0][0]+B[2][0])/2,cy=(B[0][1]+T[0][1])/2,cz=(B[0][2]+B[2][2])/2;
  const face=(p,q,r,s,col)=>{const e1=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],e2=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const L=Math.hypot(...n)||1;n=n.map(v=>v/L);
    const fc=[(p[0]+r[0])/2-cx,(p[1]+r[1])/2-cy,(p[2]+r[2])/2-cz];VM=matFor(col);if(n[0]*fc[0]+n[1]*fc[1]+n[2]*fc[2]<0){n=n.map(v=>-v);quad(a,p,s,r,q,n,col)}else quad(a,p,q,r,s,n,col)};
  for(let i=0;i<4;i++){const j=(i+1)%4;face(B[i],B[j],T[j],T[i],cs[i])}face(T[0],T[1],T[2],T[3],ct)}
car=function(a,x,z,ry,c){const L=[],q0=BVQ;BVQ=null;const bm=BEV_MAX;if(MATMAP.get(c)!==5){c=c.slice();MATMAP.set(c,7)}const cd=c.map(v=>v*.82);MATMAP.set(cd,MATMAP.get(c));
  /* body: rounded tub, sills, arches */
  BEV_MAX=.14;box(L,0,.32,0,1.9,.56,4.3,c,c);BEV_MAX=.07;
  box(L,0,.2,0,1.78,.14,3.9,CAR_TRIM);
  for(const s of[-1,1])for(const w of[-1.38,1.32]){box(L,s*.93,.26,w,.06,.42,.98,CAR_TRIM);box(L,s*.952,.62,w,.02,.06,1.02,cd)}
  /* hood and boot lids, slightly raised, with shut lines */
  box(L,0,.88,-1.62,1.66,.03,1.1,c,c);box(L,0,.88,1.88,1.6,.03,.5,c,c);
  /* cabin: tapered glasshouse with pillars and a roof panel */
  const B=[[-.86,.88,-.98],[.86,.88,-.98],[.86,.88,1.62],[-.86,.88,1.62]],T=[[-.72,1.44,-.36],[.72,1.44,-.36],[.72,1.44,1.3],[-.72,1.44,1.3]];
  prismFaces(L,B,T,[CAR_GLASS,CAR_GLASS,CAR_GLASS,CAR_GLASS],c);
  for(let i=0;i<4;i++)beam(L,B[i],T[i],.075,c);for(const s of[-1,1]){beam(L,[s*.87,.88,.42],[s*.73,1.44,.42],.07,c);beam(L,[s*.86,.9,-.98],[s*.86,.9,1.62],.05,c)}
  box(L,0,1.41,.47,1.48,.07,1.7,c,c);
  /* bumpers, grille, lamps */
  for(const z of[-2.17,2.17]){box(L,0,.26,z,1.94,.2,.16,CAR_TRIM)}
  box(L,0,.5,-2.16,.78,.18,.04,CAR_TRIM);for(const s of[-1,1]){box(L,s*.62,.58,-2.16,.36,.13,.04,CAR_LAMP);box(L,s*.68,.62,2.16,.3,.14,.04,CAR_TAIL)}
  box(L,0,.52,2.16,.5,.16,.03,[.82,.8,.7]);
  /* doors: shut lines, handles, mirrors */
  for(const s of[-1,1]){for(const w of[-.62,.4,1.3])box(L,s*.953,.36,w,.006,.5,.018,CAR_TRIM);for(const w of[-.2,.85])box(L,s*.958,.74,w,.012,.03,.12,CAR_TRIM);box(L,s*.98,.98,-.86,.14,.09,.06,c)}
  /* wheels */
  for(const s of[-1,1])for(const w of[-1.38,1.32]){ncyl(L,[s*.7,.34,w],[s*.95,.34,w],.34,.34,CAR_TYRE,14);ncyl(L,[s*.94,.34,w],[s*.965,.34,w],.19,.17,CAR_RIM,10)}
  BEV_MAX=bm;BVQ=q0;
  const co=Math.cos(ry),si=Math.sin(ry);
  for(let i=0;i<L.length;i+=10){const u=L[i],v=L[i+1],w=L[i+2],nu=L[i+3],nw=L[i+5];
    a.push(x+u*co+w*si,v,z-u*si+w*co,nu*co+nw*si,L[i+4],-nu*si+nw*co,L[i+6],L[i+7],L[i+8],L[i+9])}
  rotColl(x,0,.9,z,1.9,4.3,ry);rotColl(x+.3*si,.9,1.45,z+.3*co,1.6,2,ry)};
/* rigid prop helpers: build in local coords, then place with a yaw */
function placeL(a,L,x,y,z,ry){const co=Math.cos(ry),si=Math.sin(ry);for(let i=0;i<L.length;i+=10){const u=L[i],w=L[i+2],nu=L[i+3],nw=L[i+5];
  a.push(x+u*co+w*si,L[i+1]+y,z-u*si+w*co,nu*co+nw*si,L[i+4],-nu*si+nw*co,L[i+6],L[i+7],L[i+8],L[i+9])}}
function propL(f){const q0=BVQ;BVQ=null;const L=[];f(L);BVQ=q0;return L}
