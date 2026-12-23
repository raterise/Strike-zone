/* ================= The plan kit: builds a map from a layout plan =================
   Plan coordinates have (0,0) at the north-west corner; protoKit converts them to world space. Used by the rebuilt maps. */
function protoKit(a,g,ox,oz){const X=x=>x-ox,Z=z=>z-oz;
  const S=(x0,z0,x1,z1,y0,y1,c,ct)=>{if(x1-x0<.01||z1-z0<.01||y1-y0<.01)return;solid(a,X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,c,ct||c)};
  const V=(x0,z0,x1,z1,y0,y1,c,ct)=>box(a,X((x0+x1)/2),y0,Z((z0+z1)/2),x1-x0,y1-y0,z1-z0,c,ct||c);
  const SH=(x0,z0,x1,z1,y0,y1,holes,c,ct)=>{const xs=[x0,x1],zs=[z0,z1];for(const h of holes){for(const v of[h[0],h[2]])if(v>x0&&v<x1)xs.push(v);for(const v of[h[1],h[3]])if(v>z0&&v<z1)zs.push(v)}
    xs.sort((p,q)=>p-q);zs.sort((p,q)=>p-q);
    for(let i=0;i<zs.length-1;i++){let run=null;for(let j=0;j<xs.length-1;j++){const cx=(xs[j]+xs[j+1])/2,cz=(zs[i]+zs[i+1])/2,hole=holes.some(h=>cx>h[0]&&cx<h[2]&&cz>h[1]&&cz<h[3]);
      if(!hole){if(!run)run=[xs[j],xs[j+1]];else run[1]=xs[j+1]}else if(run){S(run[0],zs[i],run[1],zs[i+1],y0,y1,c,ct);run=null}}if(run)S(run[0],zs[i],run[1],zs[i+1],y0,y1,c,ct)}};
  const ST=(x0,z0,x1,z1,y0,y1,dir,c,ct)=>stairRun(a,X(x0),X(x1),Z(z0),Z(z1),y0,y1,dir,c,ct||c);
  /* a floor slab with its top at y and holes for stairwells or drops */
  const SL=(x0,z0,x1,z1,y,holes,c,ct)=>SH(x0,z0,x1,z1,y-.3,y,holes||[],c,ct);
  /* four walls with door and window gaps: [side, centre along the side, width, bottom, height] */
  const ROOM=(x0,z0,x1,z1,y0,y1,doors,c,t)=>{t=t||.3;for(const side of['n','s','w','e']){const along=side==='n'||side==='s',L0=along?x0:z0,L1=along?x1:z1,ds=doors.filter(d=>d[0]===side).sort((p,q)=>p[1]-q[1]);
      /* walls are drawn 6 mm proud on each face (collision exact) so floor-slab edges and anything else flush with a wall face sit inside it instead of flickering against it */
      const SW=(x0,z0,x1,z1,y0,y1,c)=>{if(x1-x0<.01||z1-z0<.01||y1-y0<.01)return;const cx=X((x0+x1)/2),cz=Z((z0+z1)/2),sx=x1-x0,sz=z1-z0,e=.006;box(a,cx,y0-.012,cz,sx+2*e,y1-y0,sz+2*e,c,c);COLL.push({x0:cx-sx/2,x1:cx+sx/2,y0,y1:y0+(y1-y0),z0:cz-sz/2,z1:cz+sz/2})};
      const seg=(u0,u1,v0,v1)=>{if(u1-u0<.05||v1-v0<.05)return;if(along){const zz=side==='n'?z0:z1-t;SW(u0,zz,u1,zz+t,v0,v1,c)}else{const xx=side==='w'?x0:x1-t;SW(xx,u0,xx+t,u1,v0,v1,c)}};
      let u=L0;for(const[,cc,w,db,dh]of ds){seg(u,cc-w/2,y0,y1);seg(cc-w/2,cc+w/2,y0,db);seg(cc-w/2,cc+w/2,db+dh,y1);u=cc+w/2}seg(u,L1,y0,y1)}};
  /* low wall / railing along a line */
  const RAIL=(x0,z0,x1,z1,y,h,c)=>S(x0,z0,x1,z1,y,y+(h||1),c);
  const glow=(x,y,z,s,c)=>box(g,X(x),y,Z(z),s||.4,.2,s||.4,c||[2.4,2.1,1.6]);
  return{X,Z,S,V,SH,ST,SL,ROOM,RAIL,glow}}
function protoSpawns(K,pts){for(const[x,z,yh]of pts){const X=K.X(x),Z=K.Z(z),y=floorAt(X,Z,.5,yh==null?60:yh);if(!blockedAt(X,Z,.6,y+.1,y+2))SPAWNS.push([X,Z,y])}}
