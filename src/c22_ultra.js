/* ================= Ultra map detail: shared builders =================
   Visual only: nothing here pushes a collider, so a player on Ultra stands, shoots and hides exactly where a player on
   High does. Uses its own random numbers (uR) so the rest of the map's layout and dressing are untouched. */
let U_SEED=1;const uR=(a,b)=>{U_SEED=(U_SEED*16807)%2147483647;return a+(b-a)*U_SEED/2147483647};
/* a quad (any winding): faces whichever way `out` points */
function uFace(a,p,q,r,s,out,c,m){const e1=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],e2=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  const L=Math.hypot(n[0],n[1],n[2]);if(L<1e-12)return;n=n.map(v=>v/L);VM=m;if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0){n=n.map(v=>-v);tri(a,p,r,q,n,c);tri(a,p,s,r,n,c)}else{tri(a,p,q,r,n,c);tri(a,p,r,s,n,c)}}
/* axis-aligned box from corners; skip = faces to leave out ('b' bottom, 't' top) */
function uBox(a,x0,y0,z0,x1,y1,z1,c,m,skip,ct){const P=(x,y,z)=>[x,y,z];skip=skip||'';const top=ct||c;
  if(!skip.includes('t'))uFace(a,P(x0,y1,z0),P(x1,y1,z0),P(x1,y1,z1),P(x0,y1,z1),[0,1,0],top,m);
  if(!skip.includes('b'))uFace(a,P(x0,y0,z0),P(x1,y0,z0),P(x1,y0,z1),P(x0,y0,z1),[0,-1,0],c,m);
  uFace(a,P(x0,y0,z0),P(x1,y0,z0),P(x1,y1,z0),P(x0,y1,z0),[0,0,-1],c,m);uFace(a,P(x0,y0,z1),P(x1,y0,z1),P(x1,y1,z1),P(x0,y1,z1),[0,0,1],c,m);
  uFace(a,P(x0,y0,z0),P(x0,y0,z1),P(x0,y1,z1),P(x0,y1,z0),[-1,0,0],c,m);uFace(a,P(x1,y0,z0),P(x1,y0,z1),P(x1,y1,z1),P(x1,y1,z0),[1,0,0],c,m)}
/* a cylinder (axis p->q), sides only unless caps */
function uCyl(a,p,q,r,c,m,seg,caps,r2){seg=seg||10;r2=r2==null?r:r2;const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],L=Math.hypot(...d),dn=d.map(v=>v/L),up=Math.abs(dn[1])<.9?[0,1,0]:[1,0,0];
  const cr=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],nz=v=>{const l=Math.hypot(...v);return v.map(e=>e/l)},s=nz(cr(dn,up)),t=nz(cr(s,dn));
  const R=k=>{const an=k/seg*Math.PI*2;return s.map((v,i)=>v*Math.cos(an)+t[i]*Math.sin(an))};
  const V=(P,N)=>a.push(P[0],P[1],P[2],N[0],N[1],N[2],c[0],c[1],c[2],m);
  const T=(A,NA,B2,NB,C2,NC,ref)=>{const g=cr([B2[0]-A[0],B2[1]-A[1],B2[2]-A[2]],[C2[0]-A[0],C2[1]-A[1],C2[2]-A[2]]);if(g[0]*ref[0]+g[1]*ref[1]+g[2]*ref[2]<0){V(A,NA);V(C2,NC);V(B2,NB)}else{V(A,NA);V(B2,NB);V(C2,NC)}};
  for(let k=0;k<seg;k++){const n0=R(k),n1=R(k+1),a0=p.map((v,i)=>v+n0[i]*r),a1=p.map((v,i)=>v+n1[i]*r),b0=q.map((v,i)=>v+n0[i]*r2),b1=q.map((v,i)=>v+n1[i]*r2),nm=nz(n0.map((v,i)=>v+n1[i]));
    T(a0,n0,a1,n1,b1,n1,nm);T(a0,n0,b1,n1,b0,n0,nm);
    if(caps){const np=dn.map(v=>-v);T(p,np,a0,np,a1,np,np);T(q,dn,b0,dn,b1,dn,dn)}}}

/* ---------- a shipping container stack, drawn as real containers ----------
   (x0,z0)-(x1,z1) world footprint, y0 base, h height (a whole number of 2.6 m tiers). The collider is the caller's.
   Everything sits inside the footprint: posts and rails flush with its faces, the corrugated walls set in up to 4 cm. */
function uContainers(a,x0,z0,x1,z1,y0,h,c0){const alongX=x1-x0>=z1-z0,L=alongX?x1-x0:z1-z0,W=alongX?z1-z0:x1-x0,tiers=Math.max(1,Math.round(h/2.6)),TH=h/tiers;
  const n=Math.max(1,Math.round(L/6.06)),l=L/n,gap=.035;
  /* local (u along, y, w across) -> world */
  const P=(u,y,w)=>alongX?[x0+u,y,z0+w]:[x0+w,y,z0+u],D=(du,dy,dw)=>alongX?[du,dy,dw]:[dw,dy,du];
  const B=(u0,y0b,w0,u1,y1b,w1,c,m,skip)=>{const p=P(u0,y0b,w0),q=P(u1,y1b,w1);uBox(a,Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),Math.max(p[2],q[2]),c,m,skip)};
  const F=(p,q,r,s,out,c,m)=>uFace(a,p,q,r,s,out,c,m);
  for(let t=0;t<tiers;t++)for(let k=0;k<n;k++){
    /* each box its own shade of the stack colour (repaints, fading), now and then a different line's colour */
    const alt=uR(0,1)<.18,tone=uR(.86,1.08),c=(alt?[[.62,.2,.14],[.16,.32,.55],[.2,.42,.3],[.75,.45,.12],[.45,.45,.48],[.55,.52,.45],[.12,.14,.16],[.7,.68,.62]][Math.floor(uR(0,7.99))]:c0).map(v=>v*tone),cd=c.map(v=>v*.62),cs=[.12,.11,.1];
    const u0=k*l+(k?gap/2:0),u1=(k+1)*l-(k<n-1?gap/2:0),yb=y0+t*TH,yt=yb+TH-(t<tiers-1?.01:0),M=30;
    /* the slot between two boxes in a row: dark, closed, so the sky doesn't show through it */
    if(k<n-1)B(u1-.02,yb+.04,.05,u1+gap/2+.003,yt-.04,W-.05,[.04,.04,.04],M);if(k>0)B(u0-gap/2-.003,yb+.04,.05,u0+.02,yt-.04,W-.05,[.04,.04,.04],M);
    /* frame: corner posts, top and bottom side rails, end rails; castings at the eight corners */
    const pw=.15,cw=.18;
    for(const uu of[[u0,u0+pw],[u1-pw,u1]])for(const ww of[[0,pw],[W-pw,W]])B(uu[0],yb+.12,ww[0],uu[1],yt-.12,ww[1],cd,M,'tb');
    for(const uu of[[u0,u0+cw],[u1-cw,u1]])for(const ww of[[0,cw],[W-cw,W]])for(const yy of[[yb,yb+.12],[yt-.12,yt]]){B(uu[0],yy[0],ww[0],uu[1],yy[1],ww[1],cs,M);
      /* the oval hole in the side and end faces of each casting */const ou=(uu[0]+uu[1])/2,oy=(yy[0]+yy[1])/2,wo=ww[0]<.01?-.002:W+.002;F(P(ou-.05,oy-.03,wo),P(ou+.05,oy-.03,wo),P(ou+.05,oy+.03,wo),P(ou-.05,oy+.03,wo),D(0,0,ww[0]<.01?-1:1),[.02,.02,.02],M)}
    for(const ww of[[0,.06],[W-.06,W]]){B(u0+cw,yt-.1,ww[0],u1-cw,yt,ww[1],cd,M);B(u0+cw,yb,ww[0],u1-cw,yb+.16,ww[1],cd,M)}
    for(const uu of[[u0,u0+.07],[u1-.07,u1]]){B(uu[0],yt-.13,cw,uu[1],yt,W-cw,cd,M);B(uu[0],yb,cw,uu[1],yb+.2,W-cw,cd,M)}
    /* long walls: trapezoid corrugation (outer flat, slope, inner flat, slope), 3.6 cm deep, set in behind the rails */
    const ya=yb+.16,yz=yt-.1,pitch=.278;
    for(const side of[0,1]){const w0=side?W-.006:.006,dir=side?-1:1,out=D(0,0,side?1:-1);let u=u0+pw;const ue=u1-pw;
      const pts=[];while(u<ue-1e-4){for(const[du,dd]of[[0,0],[.07,0],[.105,.036],[.173,.036],[.208,0]]){const uu=Math.min(u+du,ue);pts.push([uu,dd]);}u+=pitch}pts.push([ue,0]);
      for(let i=0;i<pts.length-1;i++){const[ua,da]=pts[i],[ub,db]=pts[i+1];if(ub-ua<1e-4)continue;F(P(ua,ya,w0+dir*da),P(ub,ya,w0+dir*db),P(ub,yz,w0+dir*db),P(ua,yz,w0+dir*da),out,c,M)}
      /* the panel joins and a faint backing so nothing shows through at the folds */F(P(u0+pw,ya,w0+dir*.04),P(ue,ya,w0+dir*.04),P(ue,yz,w0+dir*.04),P(u0+pw,yz,w0+dir*.04),out,cd,M)}
    /* markings: a line's livery mid-side, the box code up in the corner (both long sides), on darker boxes in white */
    {const lum=c[0]*.3+c[1]*.59+c[2]*.11,pt=lum>.42?1:0,li=Math.floor(uR(0,3.99)),ci2=Math.floor(uR(0,7.99)),um=(u0+u1)/2,yc=(ya+yz)/2,big=u1-u0>4;
      for(const side of[0,1]){const w0=side?W+.001:-.001,out=D(0,0,side?1:-1),r=D(side?-1:1,0,0);
        if(big&&uR(0,1)<.8)uDecal(a,P(um,yc+.15,w0),r,[0,1,0],out,Math.min(3.6,(u1-u0)*.6),Math.min(3.6,(u1-u0)*.6)*.5,UDEC.R.logo(li),pt);
        const uc=side?u0+pw+.75:u1-pw-.75;uDecal(a,P(uc,yz-.32,w0),r,[0,1,0],out,1.1,.275,UDEC.R.code(ci2),pt)}
      for(const end of[0,1]){const out=D(end?1:-1,0,0),r=D(0,0,end?1:-1),ue=end?u1-.004:u0+.004;
        uDecal(a,P(ue,yz-.32,W*.72),r,[0,1,0],out,.9,.225,UDEC.R.code(ci2),pt);if(uR(0,1)<.6)uDecal(a,P(ue,yb+1.55,W*.3),r,[0,1,0],out,.7,.175,UDEC.R.plate(ci2%4),pt)}}
    /* roof: shallow transverse ribs, flush with the top (players stand here) */
    {const yr=yt-.004;let u=u0+cw;while(u<u1-cw-.05){const ue=Math.min(u+.25,u1-cw);F(P(u,yr,.06),P(ue,yr,.06),P(ue,yr,W-.06),P(u,yr,W-.06),[0,1,0],c.map(v=>v*(1.02+.04*Math.sin(u*25))),M);u=ue}}
    /* ends: door end (two doors, four locking bars with cam keepers and handles, hinges) or the corrugated front wall */
    for(const end of[0,1]){const ue=end?u1-.006:u0+.006,dir=end?-1:1,out=D(end?1:-1,0,0),doors=(k+t+end+(c0[0]>.5?1:0))%2===0;/* the end panel reaches the posts' inner faces, so there's no slit to see through between boxes */const ws=pw,we=W-pw;
      if(doors){/* two door leaves, vertical ribs pressed into them */
        for(let w=ws;w<we-1e-4;w+=.2){const w2=Math.min(w+.2,we),mid=(w+w2)/2;F(P(ue,ya-.04,w),P(ue,ya-.04,mid),P(ue,yz,mid),P(ue,yz,w),out,c.map(v=>v*.97),M);F(P(ue+dir*.012,ya-.04,mid),P(ue+dir*.012,ya-.04,w2),P(ue+dir*.012,yz,w2),P(ue+dir*.012,yz,mid),out,c.map(v=>v*.9),M)}
        const eo=end?u1:u0,po=end?1:-1;/* bars stand 4 cm proud of the doors: they are past the collider by ~3 cm, like a bevel */
        B(end?u1-.006:u0-.002,ya,W/2-.006,end?u1+.002:u0+.006,yz,W/2+.006,[.03,.03,.03],M);
        for(const wb of[W*.12,W*.38,W*.62,W*.88]){const pb=P(eo+po*.028,yb+.1,wb),pt=P(eo+po*.028,yt-.06,wb);uCyl(a,pb,pt,.016,[.5,.48,.44],33,6);
          for(const yy of[yb+.06,yt-.1])B(end?u1-.01:u0-.04,yy,wb-.05,end?u1+.04:u0+.01,yy+.08,wb+.05,cd,M);
          const hy=yb+1.05+(wb<W/2?0:.12),hw=wb+(wb<W/2?.22:-.22);uCyl(a,P(eo+po*.035,hy,wb),P(eo+po*.035,hy,hw),.012,[.45,.43,.4],33,5)}
        for(const wh of[ws+.02,we-.02])for(const yh of[yb+.45,yb+1.1,yb+1.75,yt-.4])B(end?u1-.01:u0-.025,yh,wh-.04,end?u1+.025:u0+.01,yh+.12,wh+.04,cd,M)}
      else{let w=ws;while(w<we-1e-4){for(const[dw,dd,dw2,dd2]of[[0,0,.08,0],[.08,0,.11,.03],[.11,.03,.19,.03],[.19,.03,.22,0]]){const wa=Math.min(w+dw,we),wb=Math.min(w+dw2,we);if(wb-wa<1e-4)continue;F(P(ue+dir*dd,ya-.04,wa),P(ue+dir*dd2,ya-.04,wb),P(ue+dir*dd2,yz,wb),P(ue+dir*dd,yz,wa),out,c,M)}w+=.22}}}}}
/* far away (beyond the fence, on the ship): one box with the corrugation in the shader only; container paint material */
function uContainerFar(a,x0,z0,x1,z1,y0,y1,c){const t=uR(.86,1.08);uBox(a,x0,y0,z0,x1,y1,z1,c.map(v=>v*t),30,'b',c.map(v=>v*t*1.05))}
/* ---------- decals (Ultra): stencils cut out of tex/decals_u.png (tools/tex/gen_decals.py) ---------- */
const UDEC={t:null,want:false,R:{logo:i=>[i*512,0,512,256],code:i=>[(i%4)*512,256+Math.floor(i/4)*128,512,128],plate:i=>[i*512,512,512,128],
  stripes:()=>[0,640,512,128],line:()=>[1074,692,280,24],clear:()=>[512,640,512,128],arrow:()=>[1024,640,512,128],nosmoke:()=>[1536,640,512,128],bay:i=>[i*256,768,256,256]}};
function uDecLoad(){if(UDEC.t||UDEC.want)return;UDEC.want=true;const img=new Image();img.onload=()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const af=gl.getExtension('EXT_texture_filter_anisotropic');if(af)gl.texParameterf(gl.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.activeTexture(gl.TEXTURE0);UDEC.t=t};img.onerror=()=>{UDEC.want=false};img.src='tex/decals_u.png'}
/* a decal quad: centre o, unit right r and up u (in the surface), size w x h metres, atlas rect, paint 0 white 1 black 2 yellow 3 red.
   n = the surface normal; it sits 3 mm proud */
function uDecal(a,o,r,u,n,w,h,rect,paint){/* right = the viewer's right when facing the surface (the r argument is ignored) */r=[-(n[1]*u[2]-n[2]*u[1]),-(n[2]*u[0]-n[0]*u[2]),-(n[0]*u[1]-n[1]*u[0])];const[x,y,rw,rh]=rect,u0=x/2048,v0=y/1024,u1=(x+rw)/2048,v1=(y+rh)/1024,pz=paint*.25,e=.003;
  const P=(i,j)=>[o[0]+r[0]*i*w/2+u[0]*j*h/2+n[0]*e,o[1]+r[1]*i*w/2+u[1]*j*h/2+n[1]*e,o[2]+r[2]*i*w/2+u[2]*j*h/2+n[2]*e];
  const V=(i,j)=>{const p=P(i,j);a.push(p[0],p[1],p[2],n[0],n[1],n[2],i<0?u0:u1,j<0?v1:v0,pz,31)};
  const g=[r[1]*u[2]-r[2]*u[1],r[2]*u[0]-r[0]*u[2],r[0]*u[1]-r[1]*u[0]];
  if(g[0]*n[0]+g[1]*n[1]+g[2]*n[2]>=0){V(-1,-1);V(1,-1);V(1,1);V(-1,-1);V(1,1);V(-1,1)}else{V(-1,-1);V(1,1);V(1,-1);V(-1,-1);V(-1,1);V(1,1)}}
/* ---------- props (Ultra) ----------
   Anything taller than a kerb only ever goes where the map already has a collider of that size (a crate, a rack, out of
   bounds), so Ultra never shows an obstacle that High players can't see or that you'd walk through. */
const UW=[.5,.38,.24],UWD=[.36,.27,.17];
/* a pallet: three stringers on nine blocks, five top boards, three bottom boards (1.2 x 1.0 x .144 at scale 1) */
function uPallet(a,x0,y0,z0,x1,z1,c){c=c||UW;const sx=x1-x0,sz=z1-z0,t=()=>c.map(v=>v*uR(.85,1.1)),M=6;
  for(const k of[0,1,2]){const zz=z0+.05+k*(sz-.1)/2;uBox(a,x0+.02,y0,zz-.05,x1-.02,y0+.022,zz+.05,t(),M,'b')}
  for(const i of[0,1,2])for(const k of[0,1,2]){const xx=x0+.07+i*(sx-.14)/2,zz=z0+.05+k*(sz-.1)/2;uBox(a,xx-.07,y0+.022,zz-.05,xx+.07,y0+.1,zz+.05,UWD.map(v=>v*uR(.9,1.1)),M,'b')}
  for(const k of[0,1,2]){const zz=z0+.05+k*(sz-.1)/2;uBox(a,x0,y0+.1,zz-.05,x1,y0+.122,zz+.05,t(),M,'b')}
  for(let i=0;i<5;i++){const xx=x0+.05+i*(sx-.1)/4;uBox(a,xx-.05,y0+.122,z0,xx+.05,y0+.144,z1,t(),M,'b')}}
/* a wooden crate filling the box: planks with gaps over a dark core, corner battens, rails and a diagonal brace on each side */
function uCrate(a,x0,y0,z0,x1,y1,z1){const M=6,cw=UW.map(v=>v*uR(.9,1.15));uBox(a,x0+.03,y0,z0+.03,x1-.03,y1-.03,z1-.03,[.1,.08,.06],M,'b');
  const ph=.14,g=.014;
  for(const side of['x0','x1','z0','z1']){const onX=side[0]==='x',fixed=side[1]==='0'?(onX?x0:z0):(onX?x1:z1),inw=side[1]==='0'?1:-1,u0=onX?z0:x0,u1=onX?z1:x1;
    const R=(ua,ub,ya,yb,d0,d1,c)=>{const p0=fixed+inw*d0,p1=fixed+inw*d1;if(onX)uBox(a,Math.min(p0,p1),ya,ua,Math.max(p0,p1),yb,ub,c,M,'b');else uBox(a,ua,ya,Math.min(p0,p1),ub,yb,Math.max(p0,p1),c,M,'b')};
    for(let y=y0+.04;y<y1-.05;y+=ph+g)R(u0+.02,u1-.02,y,Math.min(y+ph,y1-.04),.022,.04,cw.map(v=>v*uR(.85,1.12)));
    for(const[ua,ub]of[[u0,u0+.08],[u1-.08,u1]])R(ua,ub,y0,y1,0,.022,UWD);for(const[ya,yb]of[[y0,y0+.08],[y1-.08,y1]])R(u0+.08,u1-.08,ya,yb,0,.022,UWD);
    /* the brace: a plank from corner to corner, drawn as a few short steps so it stays a box */
    const n=8;for(let k=0;k<n;k++){const ua=u0+.08+(u1-u0-.16)*k/n,ub=u0+.08+(u1-u0-.16)*(k+1)/n,ya=y0+.08+(y1-y0-.16)*k/n;R(ua,ub,ya,ya+.1,0,.02,UWD.map(v=>v*1.05))}}
  for(let x=x0+.02;x<x1-.03;x+=ph+g)uBox(a,x,y1-.03,z0+.02,Math.min(x+ph,x1-.02),y1,z1-.02,cw.map(v=>v*uR(.85,1.12)),M,'b')}
/* an oil drum: rolled body, two rolling hoops, top rim and bungs */
function uDrum(a,x,y,z,c,tip){const r=.29,h=.88,M=30;uCyl(a,[x,y,z],[x,y+h,z],r,c,M,16,true);for(const yy of[.3,.6])uCyl(a,[x,y+h*yy-.015,z],[x,y+h*yy+.015,z],r+.012,c.map(v=>v*.9),M,16);
  uCyl(a,[x,y+h-.02,z],[x,y+h+.012,z],r+.006,c.map(v=>v*.85),M,16);uCyl(a,[x+.16,y+h,z+.05],[x+.16,y+h+.018,z+.05],.035,[.4,.4,.4],33,8,true);uCyl(a,[x-.17,y+h,z-.02],[x-.17,y+h+.018,z-.02],.025,[.4,.4,.4],33,8,true)}
/* a load shrink-wrapped onto a pallet: soft, slightly glossy, with the boxes inside just showing */
function uWrapped(a,x0,y0,z0,x1,y1,z1){uPallet(a,x0,y0,z0,x1,z1);const yb=y0+.144,c=[.66,.6,.5];
  uBox(a,x0+.02,yb,z0+.02,x1-.02,y1,z1-.02,c.map(v=>v*uR(.85,1.08)),34,'b')}
/* four drums strapped on a pallet */
function uDrumPallet(a,x0,y0,z0,x1,z1){uPallet(a,x0,y0,z0,x1,z1);const cs=[[.16,.3,.55],[.65,.16,.12],[.75,.55,.1],[.2,.38,.25]],c=cs[Math.floor(uR(0,3.99))];
  for(const i of[0,1])for(const k of[0,1])uDrum(a,x0+(x1-x0)*(.27+.46*i),y0+.144,z0+(z1-z0)*(.27+.46*k),c.map(v=>v*uR(.85,1.1)))}
/* low debris you step over: lashing bar, twistlock, chock, timber offcut, rope coil */
function uDebris(a,x,y,z,kind,ry){const co=Math.cos(ry),si=Math.sin(ry),P=(u,v,w)=>[x+u*co+w*si,y+v,z-u*si+w*co];
  if(kind===0){uCyl(a,P(-1.2,.02,0),P(1.2,.02,0),.016,[.45,.43,.4],33,6);uCyl(a,P(1.2,.02,0),P(1.28,.02,.07),.016,[.45,.43,.4],33,6)}
  else if(kind===1){const c=[.32,.3,.27];uBox(a,x-.07,y,z-.05,x+.07,y+.06,z+.05,c,33,'b');uBox(a,x-.025,y+.06,z-.025,x+.025,y+.11,z+.025,c,33,'b')}
  else if(kind===2){uBox(a,x-.15,y,z-.09,x+.15,y+.08,z+.09,UW.map(v=>v*uR(.8,1.1)),6,'b')}
  else if(kind===3){const p=P(-.45,.03,0),q=P(.45,.03,0);uBox(a,Math.min(p[0],q[0])-.05,y,Math.min(p[2],q[2])-.05,Math.max(p[0],q[0])+.05,y+.05,Math.max(p[2],q[2])+.05,UW.map(v=>v*uR(.75,1.05)),6,'b')}
  else{const c=[.55,.48,.3];for(let k=0;k<4;k++){const r=.28-.02*k;for(let s=0;s<10;s++){const a0=s/10*6.283,a1=(s+1)/10*6.283;uCyl(a,[x+Math.cos(a0)*r,y+.025+k*.03,z+Math.sin(a0)*r],[x+Math.cos(a1)*r,y+.025+k*.03,z+Math.sin(a1)*r],.022,c,0,5)}}}}
/* paint on the ground: a straight worn line (from a to b, plan coords already in world), width w */
function uLine(a,x0,z0,x1,z1,w,paint,y){const dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz);if(L<.05)return;const n=Math.max(1,Math.round(L/3));
  for(let k=0;k<n;k++){const t=(k+.5)/n;uDecal(a,[x0+dx*t,(y||0)+.006,z0+dz*t],null,[-dz/L,0,dx/L],[0,1,0],L/n+.002,w,UDEC.R.line(),paint)}}
/* a floodlight mast out of bounds: tapered pole, a platform and a head of lamps that glow */
function uMast(a,g,x,z,h,face){uCyl(a,[x,0,z],[x,h,z],.32,[.55,.56,.57],33,10,false,.16);uCyl(a,[x,0,z],[x,.5,z],.5,[.45,.45,.45],2,10,true);
  uBox(a,x-1.1,h,z-.6,x+1.1,h+.12,z+.6,[.4,.41,.42],33);for(const s of[-1,1])uBox(a,x-1.1,h+.12,z+s*.6-.02,x+1.1,h+1,z+s*.6+.02,[.35,.35,.36],33,'b');
  const fx=Math.cos(face),fz=Math.sin(face);for(let i=0;i<3;i++)for(let j=0;j<2;j++){const ox=x+(i-1)*.7,oy=h+.35+j*.55;uBox(a,ox-.28,oy,z-.25,ox+.28,oy+.42,z+.25,[.22,.22,.23],33);if(g)box(g,ox+fx*.26,oy+.05,z+fz*.26,.46,.3,.06,[2.6,2.45,2.1],null,face+Math.PI/2)}}
