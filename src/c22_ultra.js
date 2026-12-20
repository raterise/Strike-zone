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
function uContainers(a,x0,z0,x1,z1,y0,h,c0,base){const alongX=x1-x0>=z1-z0,L=alongX?x1-x0:z1-z0,W=alongX?z1-z0:x1-x0,tiers=Math.max(1,Math.round(h/2.6)),TH=h/tiers;
  const n=Math.max(1,Math.round(L/6.06)),l=L/n,gap=.035;
  /* local (u along, y, w across) -> world */
  const P=(u,y,w)=>alongX?[x0+u,y,z0+w]:[x0+w,y,z0+u],D=(du,dy,dw)=>alongX?[du,dy,dw]:[dw,dy,du];
  const B=(u0,y0b,w0,u1,y1b,w1,c,m,skip)=>{const p=P(u0,y0b,w0),q=P(u1,y1b,w1);uBox(a,Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),Math.max(p[2],q[2]),c,m,skip)};
  const F=(p,q,r,s,out,c,m)=>uFace(a,p,q,r,s,out,c,m);
  for(let t=0;t<tiers;t++)for(let k=0;k<n;k++){
    /* each box its own shade of the stack colour (repaints, fading), now and then a different line's colour */
    const alt=uR(0,1)<.18,tone=uR(.86,1.06),c0m=(alt?[[.62,.2,.14],[.16,.32,.55],[.2,.42,.3],[.75,.45,.12],[.45,.45,.48],[.55,.52,.45],[.12,.14,.16],[.7,.68,.62]][Math.floor(uR(0,7.99))]:c0).map(v=>v*tone),gry=(c0m[0]+c0m[1]+c0m[2])/3,c=c0m.map(v=>v*.78+gry*.22),cd=c.map(v=>v*.62),cs=[.12,.11,.1];
    const u0=k*l+(k?gap/2:0),u1=(k+1)*l-(k<n-1?gap/2:0),yb=y0+t*TH,yt=yb+TH-(t<tiers-1?.01:0),M=30;
    /* the slot between two boxes in a row: dark, closed, so the sky doesn't show through it */
    if(k<n-1)B(u1-.02,yb+.04,.05,u1+gap/2+.003,yt-.04,W-.05,[.04,.04,.04],M);if(k>0)B(u0-gap/2-.003,yb+.04,.05,u0+.02,yt-.04,W-.05,[.04,.04,.04],M);
    /* frame: corner posts, top and bottom side rails, end rails; castings at the eight corners */
    const pw=.15,cw=.18;
    /* underside, only for a box that hangs in the air (the crane's load): floor plate set up inside the bottom rails, cross members
       across it every ~.6 m, and the gooseneck tunnel at one end where the cross members stop */
    if(base&&t===0){const fy=yb+.13,ug=u1-u0>9?3.2:0,cmc=cd.map(v=>v*.7);
      F(P(u0+.05,fy,.05),P(u0+.05,fy,W-.05),P(u1-.05,fy,W-.05),P(u1-.05,fy,.05),[0,-1,0],[.07,.065,.06],M);
      for(let u=u0+cw+.25;u<u1-cw-.1;u+=.6){if(ug&&u<u0+cw+ug){/* tunnel: two side beams instead, a raised plate between */continue}B(u-.05,yb+.02,.06,u+.05,fy,W-.06,cmc,M,'t')}
      if(ug){const wt=W/2-.5;B(u0+cw,yb+.02,wt-.1,u0+cw+ug,fy,wt,cmc,M,'t');B(u0+cw,yb+.02,W-wt,u0+cw+ug,fy,W-wt+.1,cmc,M,'t');F(P(u0+cw,yb+.02,wt),P(u0+cw,yb+.02,W-wt),P(u0+cw+ug,yb+.02,W-wt),P(u0+cw+ug,yb+.02,wt),[0,-1,0],[.05,.05,.045],M)}}
    for(const uu of[[u0,u0+pw],[u1-pw,u1]])for(const ww of[[0,pw],[W-pw,W]])B(uu[0],yb+.12,ww[0],uu[1],yt-.12,ww[1],cd,M,'tb');
    for(const uu of[[u0,u0+cw],[u1-cw,u1]])for(const ww of[[0,cw],[W-cw,W]])for(const yy of[[yb,yb+.12],[yt-.12,yt]]){B(uu[0],yy[0],ww[0],uu[1],yy[1],ww[1],cs,M);
      /* the oval hole in the side and end faces of each casting */const ou=(uu[0]+uu[1])/2,oy=(yy[0]+yy[1])/2,wo=ww[0]<.01?-.002:W+.002;F(P(ou-.05,oy-.03,wo),P(ou+.05,oy-.03,wo),P(ou+.05,oy+.03,wo),P(ou-.05,oy+.03,wo),D(0,0,ww[0]<.01?-1:1),[.02,.02,.02],M)}
    for(const ww of[[0,.06],[W-.06,W]]){B(u0+cw,yt-.1,ww[0],u1-cw,yt,ww[1],cd,M);B(u0+cw,yb,ww[0],u1-cw,yb+.16,ww[1],cd,M)}
    for(const uu of[[u0,u0+.07],[u1-.07,u1]]){B(uu[0],yt-.13,cw,uu[1],yt,W-cw,cd,M);B(uu[0],yb,cw,uu[1],yb+.2,W-cw,cd,M)}
    /* long walls: ISO trapezoid corrugation (278 mm pitch: 72 mm face, 68 mm slope, 70 mm valley, 68 mm slope; 36 mm deep), set in behind
       the rails. Each bend is a small rounded strip (smooth normals across it) so the folds catch the light like pressed steel;
       the valleys are a touch darker (dirt and less sky) */
    const WP=[];const ya=yb+.16,yz=yt-.1,pitch=.278,PROF=[[0,0],[.072,0],[.14,.036],[.21,.036],[.278,0]];
    for(const side of[0,1]){const w0=side?W-.006:.006,dir=side?-1:1,out=D(0,0,side?1:-1);const ub0=u0+pw,ue=u1-pw;
      const pts=[];for(let u=ub0;u<ue-1e-4;u+=pitch)for(let q=0;q<4;q++){const[du,dd]=PROF[q];if(u+du<ue)pts.push([u+du,dd])}pts.push([ue,0]);WP[side]={pts,w0,dir,out};
      /* segment normals in world space */
      const segN=(A,Bp)=>{const p=P(A[0],0,w0+dir*A[1]),q=P(Bp[0],0,w0+dir*Bp[1]);const t=[q[0]-p[0],0,q[2]-p[2]];let n=[-t[2],0,t[0]];const l=Math.hypot(n[0],n[2])||1;n=[n[0]/l,0,n[2]/l];if(n[0]*out[0]+n[2]*out[2]<0)n=[-n[0],0,-n[2]];return n};
      const E=.022,V=(p,n,c2)=>a.push(p[0],p[1],p[2],n[0],n[1],n[2],c2[0],c2[1],c2[2],M);
      const strip=(A,Bp,nA,nB)=>{if(Bp[0]-A[0]<1e-5)return;const sh=x=>.84+.16*(1-x/.036),cA=c.map(v=>v*sh(A[1])),cB=c.map(v=>v*sh(Bp[1]));
        const p0=P(A[0],ya,w0+dir*A[1]),p1=P(Bp[0],ya,w0+dir*Bp[1]),p2=P(Bp[0],yz,w0+dir*Bp[1]),p3=P(A[0],yz,w0+dir*A[1]);
        const g=[(p1[1]-p0[1])*(p3[2]-p0[2])-(p1[2]-p0[2])*(p3[1]-p0[1]),(p1[2]-p0[2])*(p3[0]-p0[0])-(p1[0]-p0[0])*(p3[2]-p0[2]),(p1[0]-p0[0])*(p3[1]-p0[1])-(p1[1]-p0[1])*(p3[0]-p0[0])];
        if(g[0]*out[0]+g[2]*out[2]>=0){V(p0,nA,cA);V(p1,nB,cB);V(p2,nB,cB);V(p0,nA,cA);V(p2,nB,cB);V(p3,nA,cA)}else{V(p0,nA,cA);V(p2,nB,cB);V(p1,nB,cB);V(p0,nA,cA);V(p3,nA,cA);V(p2,nB,cB)}};
      const lerp2=(A,Bp,t)=>[A[0]+(Bp[0]-A[0])*t,A[1]+(Bp[1]-A[1])*t];
      for(let i=0;i<pts.length-1;i++){const A=pts[i],Bp=pts[i+1],L=Math.hypot(Bp[0]-A[0],Bp[1]-A[1]);if(L<1e-5)continue;const n=segN(A,Bp),t0=Math.min(.45,E/L);
        const nPrev=i>0?segN(pts[i-1],A):n,nNext=i<pts.length-2?segN(Bp,pts[i+2]):n,avg=(x,y)=>{const m=[x[0]+y[0],0,x[2]+y[2]],l=Math.hypot(m[0],m[2])||1;return[m[0]/l,0,m[2]/l]};
        const A1=lerp2(A,Bp,t0),B1=lerp2(A,Bp,1-t0);strip(A,A1,avg(nPrev,n),n);strip(A1,B1,n,n);strip(B1,Bp,n,avg(n,nNext))}
      /* a dark backing so nothing shows through at the folds */F(P(ub0,ya,w0+dir*.042),P(ue,ya,w0+dir*.042),P(ue,yz,w0+dir*.042),P(ub0,yz,w0+dir*.042),out,cd.map(v=>v*.5),M)}
    /* markings: a line's livery mid-side, the box code up in the corner (both long sides), on darker boxes in white */
    {const lum=c[0]*.3+c[1]*.59+c[2]*.11,pt=lum>.42?1:0,li=Math.floor(uR(0,3.99)),ci2=Math.floor(uR(0,7.99)),um=(u0+u1)/2,yc=(ya+yz)/2,big=u1-u0>4;
      for(const side of[0,1]){const w0=side?W+.001:-.001,out=D(0,0,side?1:-1),r=D(side?-1:1,0,0);
        const onWall=(uc,ycen,w,h,rect)=>{const{pts,w0:ww,dir}=WP[side],[rx,ry,rw,rh]=rect,us=uc-w/2,uE=uc+w/2,y0d=ycen-h/2,y1d=ycen+h/2,pz=pt*.25,e=.0025;
          /* texture u runs with the viewer's right: on side 1 that's toward smaller u */
          const ud=D(1,0,0),flip=out[2]*ud[0]-out[0]*ud[2]<0,tu=u=>{const f2=(u-us)/w;return(rx+rw*(flip?1-f2:f2))/2048};
          for(let i=0;i<pts.length-1;i++){let[ua,da]=pts[i],[ub,db]=pts[i+1];if(ub<=us||ua>=uE||ub-ua<1e-5)continue;const ca=Math.max(ua,us),cb=Math.min(ub,uE),dA=da+(db-da)*(ca-ua)/(ub-ua),dB=da+(db-da)*(cb-ua)/(ub-ua);
            const p0=P(ca,y0d,ww+dir*(dA-e)),p1=P(cb,y0d,ww+dir*(dB-e)),p2=P(cb,y1d,ww+dir*(dB-e)),p3=P(ca,y1d,ww+dir*(dA-e));
            const t=[p1[0]-p0[0],0,p1[2]-p0[2]];let n=[-t[2],0,t[0]];const l=Math.hypot(n[0],n[2])||1;n=[n[0]/l,0,n[2]/l];if(n[0]*out[0]+n[2]*out[2]<0)n=[-n[0],0,-n[2]];
            const VV=(p,u2,v2)=>a.push(p[0],p[1],p[2],n[0],n[1],n[2],u2,v2,pz,31),va=(ry+rh)/2048,vb=ry/2048;
            const g=[(p1[1]-p0[1])*(p3[2]-p0[2])-(p1[2]-p0[2])*(p3[1]-p0[1]),0,(p1[0]-p0[0])*(p3[1]-p0[1])-(p1[1]-p0[1])*(p3[0]-p0[0])];g[0]=(p1[1]-p0[1])*(p3[2]-p0[2])-(p1[2]-p0[2])*(p3[1]-p0[1]);
            const gg=[(p1[1]-p0[1])*(p3[2]-p0[2])-(p1[2]-p0[2])*(p3[1]-p0[1]),(p1[2]-p0[2])*(p3[0]-p0[0])-(p1[0]-p0[0])*(p3[2]-p0[2]),(p1[0]-p0[0])*(p3[1]-p0[1])-(p1[1]-p0[1])*(p3[0]-p0[0])];
            if(gg[0]*n[0]+gg[2]*n[2]>=0){VV(p0,tu(ca),va);VV(p1,tu(cb),va);VV(p2,tu(cb),vb);VV(p0,tu(ca),va);VV(p2,tu(cb),vb);VV(p3,tu(ca),vb)}else{VV(p0,tu(ca),va);VV(p2,tu(cb),vb);VV(p1,tu(cb),va);VV(p0,tu(ca),va);VV(p3,tu(ca),vb);VV(p2,tu(cb),vb)}}};
        if(big&&uR(0,1)<.8){const lw=Math.min(3.6,(u1-u0)*.6);onWall(um,yc+.15,lw,lw*.5,UDEC.R.logo(li))}
        onWall(side?u0+pw+.75:u1-pw-.75,yz-.32,1.1,.275,UDEC.R.code(ci2))}
      /* on the ends the paint follows the door's pressed ribs (or the front wall's corrugation): strips laid on each face */
      const onEnd=(end,wc,ycen,w,h,rect)=>{const dir=end?-1:1,ue=end?u1-.006:u0+.006,out=D(end?1:-1,0,0),wd=D(0,0,1),flip=out[2]*wd[0]-out[0]*wd[2]<0,[rx,ry,rw,rh]=rect,ws=wc-w/2,we=wc+w/2,y0d=ycen-h/2,y1d=ycen+h/2,pz=pt*.25,e=.0025;
        const doors=(k+t+end+(c0[0]>.5?1:0))%2===0,segs=[];
        if(doors){for(let q=pw;q<W-pw-1e-4;q+=.2){const mid=Math.min(q+.1,W-pw),q2=Math.min(q+.2,W-pw);segs.push([q,mid,0,0],[mid,q2,.012,.012])}}
        else{for(let q=pw;q<W-pw-1e-4;q+=.22)for(const[a0,d0,a1,d1]of[[0,0,.08,0],[.08,0,.11,.03],[.11,.03,.19,.03],[.19,.03,.22,0]])segs.push([q+a0,Math.min(q+a1,W-pw),d0,d1])}
        const tu=v=>{const f2=(v-ws)/w;return(rx+rw*(flip?1-f2:f2))/2048},va=(ry+rh)/2048,vb=ry/2048;
        for(const[sa,sb,da,db]of segs){if(sb<=ws||sa>=we||sb-sa<1e-5)continue;const ca=Math.max(sa,ws),cb=Math.min(sb,we),dA=da+(db-da)*(ca-sa)/(sb-sa),dB=da+(db-da)*(cb-sa)/(sb-sa);
          const p0=P(ue+dir*(dA-e),y0d,ca),p1=P(ue+dir*(dB-e),y0d,cb),p2=P(ue+dir*(dB-e),y1d,cb),p3=P(ue+dir*(dA-e),y1d,ca);
          const tt=[p1[0]-p0[0],0,p1[2]-p0[2]];let n=[-tt[2],0,tt[0]];const l=Math.hypot(n[0],n[2])||1;n=[n[0]/l,0,n[2]/l];if(n[0]*out[0]+n[2]*out[2]<0)n=[-n[0],0,-n[2]];
          const VV=(p,u2,v2)=>a.push(p[0],p[1],p[2],n[0],n[1],n[2],u2,v2,pz,31);
          const gg=[(p1[1]-p0[1])*(p3[2]-p0[2])-(p1[2]-p0[2])*(p3[1]-p0[1]),0,(p1[0]-p0[0])*(p3[1]-p0[1])-(p1[1]-p0[1])*(p3[0]-p0[0])];
          if(gg[0]*n[0]+gg[2]*n[2]>=0){VV(p0,tu(ca),va);VV(p1,tu(cb),va);VV(p2,tu(cb),vb);VV(p0,tu(ca),va);VV(p2,tu(cb),vb);VV(p3,tu(ca),vb)}else{VV(p0,tu(ca),va);VV(p2,tu(cb),vb);VV(p1,tu(cb),va);VV(p0,tu(ca),va);VV(p3,tu(ca),vb);VV(p2,tu(cb),vb)}}};
      for(const end of[0,1]){onEnd(end,W*.72,yz-.32,.9,.225,UDEC.R.code(ci2));if(uR(0,1)<.6)onEnd(end,W*.3,yb+1.55,.7,.175,UDEC.R.plate(ci2%4))}}
    /* roof: shallow transverse ribs, flush with the top (players stand here) */
    {const yr=yt-.004;let u=u0+cw;while(u<u1-cw-.05){const ue=Math.min(u+.25,u1-cw);F(P(u,yr,.06),P(ue,yr,.06),P(ue,yr,W-.06),P(u,yr,W-.06),[0,1,0],c.map(v=>v*(1.02+.04*Math.sin(u*25))),M);u=ue}}
    /* ends: door end (two doors, four locking bars with cam keepers and handles, hinges) or the corrugated front wall */
    for(const end of[0,1]){const ue=end?u1-.006:u0+.006,dir=end?-1:1,out=D(end?1:-1,0,0),doors=(k+t+end+(c0[0]>.5?1:0))%2===0;/* the end panel reaches the posts' inner faces, so there's no slit to see through between boxes */const ws=pw,we=W-pw;
      if(doors){/* two door leaves, vertical ribs pressed into them */
        for(let w=ws;w<we-1e-4;w+=.2){const w2=Math.min(w+.2,we),mid=(w+w2)/2;F(P(ue,ya-.04,w),P(ue,ya-.04,mid),P(ue,yz,mid),P(ue,yz,w),out,c.map(v=>v*.97),M);F(P(ue+dir*.012,ya-.04,mid),P(ue+dir*.012,ya-.04,w2),P(ue+dir*.012,yz,w2),P(ue+dir*.012,yz,mid),out,c.map(v=>v*.9),M);
          for(const ww of[w,mid])F(P(ue,ya-.04,ww),P(ue+dir*.012,ya-.04,ww),P(ue+dir*.012,yz,ww),P(ue,yz,ww),D(0,0,ww===w?-1:1),cd,M)}
        F(P(ue+dir*.03,yb+.05,pw-.02),P(ue+dir*.03,yb+.05,W-pw+.02),P(ue+dir*.03,yt-.05,W-pw+.02),P(ue+dir*.03,yt-.05,pw-.02),out,cd.map(v=>v*.5),M);
        const eo=end?u1:u0,po=end?1:-1;/* bars stand 4 cm proud of the doors: they are past the collider by ~3 cm, like a bevel */
        B(end?u1-.006:u0-.002,ya,W/2-.006,end?u1+.002:u0+.006,yz,W/2+.006,[.03,.03,.03],M);
        for(const wb of[W*.12,W*.38,W*.62,W*.88]){const pb=P(eo+po*.028,yb+.1,wb),pt=P(eo+po*.028,yt-.06,wb);uCyl(a,pb,pt,.016,[.5,.48,.44],33,6);
          for(const yy of[yb+.06,yt-.1])B(end?u1-.01:u0-.04,yy,wb-.05,end?u1+.04:u0+.01,yy+.08,wb+.05,cd,M);
          const hy=yb+1.05+(wb<W/2?0:.12),hw=wb+(wb<W/2?.22:-.22);uCyl(a,P(eo+po*.035,hy,wb),P(eo+po*.035,hy,hw),.012,[.45,.43,.4],33,5)}
        for(const wh of[ws+.02,we-.02])for(const yh of[yb+.45,yb+1.1,yb+1.75,yt-.4])B(end?u1-.01:u0-.025,yh,wh-.04,end?u1+.025:u0+.01,yh+.12,wh+.04,cd,M)}
      else{F(P(ue+dir*.045,yb+.05,pw-.02),P(ue+dir*.045,yb+.05,W-pw+.02),P(ue+dir*.045,yt-.05,W-pw+.02),P(ue+dir*.045,yt-.05,pw-.02),out,cd.map(v=>v*.5),M);let w=ws;while(w<we-1e-4){for(const[dw,dd,dw2,dd2]of[[0,0,.08,0],[.08,0,.11,.03],[.11,.03,.19,.03],[.19,.03,.22,0]]){const wa=Math.min(w+dw,we),wb=Math.min(w+dw2,we);if(wb-wa<1e-4)continue;F(P(ue+dir*dd,ya-.04,wa),P(ue+dir*dd2,ya-.04,wb),P(ue+dir*dd2,yz,wb),P(ue+dir*dd,yz,wa),out,c,M)}w+=.22}}}}}
/* far away (beyond the fence, on the ship): one box with the corrugation in the shader only; container paint material */
function uContainerFar(a,x0,z0,x1,z1,y0,y1,c){const t=uR(.86,1.08);uBox(a,x0,y0,z0,x1,y1,z1,c.map(v=>v*t),46,'b',c.map(v=>v*t*1.05))}
/* ---------- Ultra rain: light drizzle as streaks in a box that travels with the eye, hidden under anything with a roof (a height mask of the map's colliders) ---------- */
var WATERB=null;
/* Ultra ship hull: lofted from stations along its length (t 0 stern .. 1 bow) and points up each section (f 0 keel .. 1 deck).
   Half-breadth: flat bottom and a tight bilge in the midbody, the waterline narrowing to a fine entrance at the bow while the topsides flare out
   over it, the run aft cut up under a transom. The keel rises in the run and the forefoot; the deck has sheer and a raised forecastle. Returns its shape. */
function uHull(a,x0,x1,zc,BM,yk,yd0,col,NS){NS=NS||44;const F=[0,.025,.06,.11,.18,.3,.45,.6,.75,.88,1],ss=(e0,e1,x)=>{const t=Math.min(1,Math.max(0,(x-e0)/(e1-e0)));return t*t*(3-2*t)};
  const yd=t=>yd0+.2*Math.pow(Math.abs(2*t-1),2.4)+1.3*ss(.8,.86,t)+.35*ss(.1,.05,t),ykt=t=>yk+3.4*Math.pow(Math.max(0,1-t/.16),2)+2.6*Math.pow(Math.max(0,(t-.9)/.1),1.6);
  const wl=t=>{let w=1;if(t>.68)w=1-Math.pow((t-.68)/.32,1.5)*.985;if(t<.16)w=1-.32*Math.pow(1-t/.16,1.4);return w},dk=t=>{let w=1;if(t>.74)w=1-Math.pow((t-.74)/.26,2.2)*.96;if(t<.04)w=.9+.1*t/.04;return Math.max(w,wl(t))};
  const hb=(t,f)=>{/* half-breadth at height fraction f */const w=wl(t),d=dk(t),bot=w*(t>.68||t<.16?Math.max(.05,.8-2.5*Math.max(t-.68,.16-t)):.82);
    const r=f<.06?bot+(w-bot)*Math.sqrt(f/.06):f<.45?w:w+(d-w)*ss(.45,1,f);return r*BM/2};
  const P=(i,k,s)=>{const t=i/NS,f=F[k],y0=ykt(t),y1=yd(t);/* the stem rakes forward and the counter overhangs aft as they rise */return[x0+(x1-x0)*t+f*f*3.2*ss(.9,1,t)-f*f*1.8*ss(.08,0,t),y0+(y1-y0)*f,zc+s*hb(t,f)]};
  const tri=(p,q,r)=>{const u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const L=Math.hypot(...n)||1;n=n.map(x=>x/L);
    for(const w of[p,q,r])a.push(w[0],w[1],w[2],n[0],n[1],n[2],col[0],col[1],col[2],47)};
  /* smooth shading: per-vertex normals from the grid, so the hull reads as one curved skin */
  const VN=(i,k,s)=>{const a1=P(Math.min(NS,i+1),k,s),a0=P(Math.max(0,i-1),k,s),b1=P(i,Math.min(F.length-1,k+1),s),b0=P(i,Math.max(0,k-1),s);const u=[a1[0]-a0[0],a1[1]-a0[1],a1[2]-a0[2]],v=[b1[0]-b0[0],b1[1]-b0[1],b1[2]-b0[2]];
    let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(s<0)n=n.map(x=>-x);const L=Math.hypot(...n)||1;return n.map(x=>x/L)};
  const tv=(A,B,C)=>{for(const[w,n]of[A,B,C])a.push(w[0],w[1],w[2],n[0],n[1],n[2],col[0],col[1],col[2],47)};
  for(const s of[1,-1])for(let i=0;i<NS;i++)for(let k=0;k<F.length-1;k++){const p00=[P(i,k,s),VN(i,k,s)],p10=[P(i+1,k,s),VN(i+1,k,s)],p01=[P(i,k+1,s),VN(i,k+1,s)],p11=[P(i+1,k+1,s),VN(i+1,k+1,s)];
    if(s>0){tv(p00,p01,p11);tv(p00,p11,p10)}else{tv(p00,p11,p01);tv(p00,p10,p11)}}
  /* the deck (dark steel), the transom, a bulwark rail line */
  const DC=[.22,.21,.2];for(let i=0;i<NS;i++){const A=P(i,F.length-1,1),B=P(i+1,F.length-1,1),C=P(i+1,F.length-1,-1),D=P(i,F.length-1,-1);for(let[p,q,r]of[[A,D,C],[A,C,B]]){const u=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],v=[r[0]-p[0],r[1]-p[1],r[2]-p[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(n[1]<0){n=n.map(x=>-x);[q,r]=[r,q]}const L=Math.hypot(...n);for(const w of[p,q,r])a.push(w[0],w[1],w[2],n[0]/L,n[1]/L,n[2]/L,DC[0],DC[1],DC[2],39)}}
  for(let k=0;k<F.length-1;k++){const p=P(0,k,1),q=P(0,k+1,1),r=P(0,k+1,-1),o=P(0,k,-1);tri(p,r,q);tri(p,o,r)}
  return{hb:(t,f)=>hb(t,f),yd}}/* Ultra water: boxes it reflects and foams against [x0,z0,x1,z1,y0,y1,r,g,b] (set by the map) */
const RAIN={p:null,b:null,n:0,mk:null,mb:null,map:null};
function rainInit(){if(RAIN.p)return;const vs=`attribute vec4 aR;attribute float aE;uniform mat4 uVP;uniform vec3 uEye;uniform float uT;varying vec3 vP;varying float vA;
void main(){float B=26.,H=16.;vec3 p;p.x=uEye.x+(fract(aR.x-uEye.x/B)-.5)*B;p.z=uEye.z+(fract(aR.y-uEye.z/B)-.5)*B;float sp=7.+2.5*aR.w;p.y=uEye.y-H*.45+fract(aR.z-uT*sp/H)*H;
 p+=vec3(.9,-sp,.35)*aE*.05;vP=p;float d=length(p-uEye);vA=smoothstep(1.,2.6,d)*(1.-smoothstep(8.,12.5,d));gl_Position=uVP*vec4(p,1.);}`;
  const fs=`precision mediump float;uniform sampler2D uMk;uniform vec4 uMB;uniform vec3 uCol;varying vec3 vP;varying float vA;
void main(){vec2 q=(vP.xz-uMB.xy)*uMB.zw;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&vP.y<texture2D(uMk,q).r*24.+.05)discard;gl_FragColor=vec4(uCol,vA*.2);}`;
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
  const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  RAIN.p={p,aR:gl.getAttribLocation(p,'aR'),aE:gl.getAttribLocation(p,'aE'),vp:gl.getUniformLocation(p,'uVP'),eye:gl.getUniformLocation(p,'uEye'),t:gl.getUniformLocation(p,'uT'),mk:gl.getUniformLocation(p,'uMk'),mb:gl.getUniformLocation(p,'uMB'),col:gl.getUniformLocation(p,'uCol')};
  const N=2600,d=new Float32Array(N*2*5);let s=91;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<N;i++){const a=[r(),r(),r(),r()];for(let e=0;e<2;e++)d.set([...a,e],(i*2+e)*5)}
  RAIN.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,RAIN.b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);RAIN.n=N*2}
function rainMask(){/* per half-metre cell: the top of the highest thing standing there (boundary walls left out) */
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;const cs=COLL.filter(b=>!b.nd&&b.y1-b.y0>.02&&b.x1-b.x0<80&&b.z1-b.z0<80);for(const b of cs){x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);z0=Math.min(z0,b.z0);z1=Math.max(z1,b.z1)}
  const c=.5,w=Math.ceil((x1-x0)/c),h=Math.ceil((z1-z0)/c),px=new Uint8Array(w*h);
  for(const b of cs){const v=Math.min(255,Math.round(b.y1/24*255));for(let j=Math.max(0,Math.floor((b.z0-z0)/c));j<Math.min(h,Math.ceil((b.z1-z0)/c));j++)for(let i=Math.max(0,Math.floor((b.x0-x0)/c));i<Math.min(w,Math.ceil((b.x1-x0)/c));i++){const o=j*w+i;if(px[o]<v)px[o]=v}}
  if(RAIN.mk)gl.deleteTexture(RAIN.mk);const t=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,w,h,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,px);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);RAIN.mk=t;RAIN.mb=[x0,z0,1/(w*c),1/(h*c)];RAIN.map=COLL}
function rainPass(vp,eye){if(!gUltra()||window.__noFXH||!((typeof envOf==='function'?envOf(MAPID):null)||{}).rain)return;
  try{rainInit();if(RAIN.map!==COLL)rainMask()}catch(e){RAIN.p=RAIN.p||{dead:1};return}if(RAIN.p.dead)return;const R=RAIN.p,T=performance.now()/1000%1000;
  const tb=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.useProgram(R.p);gl.uniformMatrix4fv(R.vp,false,vp);gl.uniform3fv(R.eye,eye);gl.uniform1f(R.t,T);gl.uniform4fv(R.mb,RAIN.mb);gl.uniform3fv(R.col,[.7,.74,.78]);
  gl.activeTexture(gl.TEXTURE4);const t4=gl.getParameter(gl.TEXTURE_BINDING_2D);gl.bindTexture(gl.TEXTURE_2D,RAIN.mk);gl.uniform1i(R.mk,4);
  gl.bindBuffer(gl.ARRAY_BUFFER,RAIN.b);gl.vertexAttribPointer(R.aR,4,gl.FLOAT,false,20,0);gl.vertexAttribPointer(R.aE,1,gl.FLOAT,false,20,16);gl.enableVertexAttribArray(R.aR);gl.enableVertexAttribArray(R.aE);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.LINES,0,RAIN.n);gl.depthMask(true);gl.disable(gl.BLEND);
  gl.bindTexture(gl.TEXTURE_2D,t4);gl.activeTexture(gl.TEXTURE0);gl.useProgram(prog)}
/* ---------- decals (Ultra): stencils cut out of tex/decals_u.png (tools/tex/gen_decals.py) ---------- */
const UDEC={t:null,want:false,R:{logo:i=>[i*512,0,512,256],code:i=>[(i%4)*512,256+Math.floor(i/4)*128,512,128],plate:i=>[i*512,512,512,128],
  stripes:()=>[0,640,512,128],line:()=>[1074,692,280,24],clear:()=>[512,640,512,128],arrow:()=>[1024,640,512,128],nosmoke:()=>[1536,640,512,128],bay:i=>[i*256,768,256,256],sign:i=>[(i%2)*1024,1024+Math.floor(i/2)*128,1024,128],digit:i=>[(i-1)*128,1536,128,128],gate:i=>[1024+(i-1)*512,1536,512,128]}};
function uDecLoad(){if(UDEC.t||UDEC.want)return;UDEC.want=true;const img=new Image();img.onload=()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const af=gl.getExtension('EXT_texture_filter_anisotropic');if(af)gl.texParameterf(gl.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.activeTexture(gl.TEXTURE0);UDEC.t=t};img.onerror=()=>{UDEC.want=false};img.src='tex/decals_u.png'}
/* a decal quad: centre o, unit right r and up u (in the surface), size w x h metres, atlas rect, paint 0 white 1 black 2 yellow 3 red.
   n = the surface normal; it sits 3 mm proud */
function uDecal(a,o,r,u,n,w,h,rect,paint){/* right = the viewer's right when facing the surface (the r argument is ignored) */r=[-(n[1]*u[2]-n[2]*u[1]),-(n[2]*u[0]-n[0]*u[2]),-(n[0]*u[1]-n[1]*u[0])];const[x,y,rw,rh]=rect,u0=x/2048,v0=y/2048,u1=(x+rw)/2048,v1=(y+rh)/2048,pz=paint*.25,e=.003;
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
    {const ua=u0+.08,ub=u1-.08,ya=y0+.08,yb=y1-.08,d=fixed-inw*.004,P3=(u,y)=>onX?[d,y,u]:[u,y,d],o=onX?[-inw,0,0]:[0,0,-inw],hw=.05,L2=Math.hypot(ub-ua,yb-ya),nu=-(yb-ya)/L2*hw,ny=(ub-ua)/L2*hw;
      uFace(a,P3(ua+nu,ya+ny),P3(ua-nu,ya-ny),P3(ub-nu,yb-ny),P3(ub+nu,yb+ny),o,UWD.map(v=>v*1.08),6)}}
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
/* an industrial steel stair over the same footprint as stairRun's blocks (which stay the collider): closed steel sides (you see no more
   through it than the solid steps), chequer-plate treads with a yellow nosing, channel stringers and handrails on posts */
function uStair(a,x0,x1,z0,z1,y0,y1,dir){const n=Math.max(1,Math.round((y1-y0)/.34)),rise=(y1-y0)/n,along=dir==='n'||dir==='s',L=along?z1-z0:x1-x0,Wd=along?x1-x0:z1-z0,dd=L/n;
  /* An industrial steel stair over stairRun's solid steps (they stay the collider). local: s along the climb (0 at the bottom), t across, y up.
     Galvanised side plates cut to the pitch (closed: no seeing through), chequer-plate risers, dark anti-slip treads with a raised
     yellow grit nosing that overhangs the riser, handrails on the side plates. */
  const P=(s,y,t)=>dir==='e'?[x0+s,y,z0+t]:dir==='w'?[x1-s,y,z0+t]:dir==='s'?[x0+t,y,z0+s]:[x0+t,y,z1-s];
  const B=(s0,ya,t0,s1,yb,t1,c,m,skip)=>{const p=P(s0,ya,t0),q=P(s1,yb,t1);uBox(a,Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),Math.max(p[2],q[2]),c,m,skip)};
  const GV=[.56,.57,.56],YL=[.78,.6,.1],sw=.014;
  for(let k=0;k<n;k++){const top=y0+rise*(k+1),s0=dd*k,s1=dd*(k+1);
    B(s0+.012,y0,sw,s1,top-.03,Wd-sw,GV.map(v=>v*.82),36,'b');/* riser: chequer plate */
    B(s0+.06,top-.03,sw,s1,top,Wd-sw,[.085,.085,.085],42,'b');/* anti-slip tread */
    B(s0,top-.055,sw,s0+.065,top+.004,Wd-sw,YL,42,'b')}/* yellow grit nosing, 4 mm proud, over the riser */
  /* side plates: one galvanised plate each side, its top edge 14 cm above the nosings, square to the ground at the foot */
  const yt=s=>Math.min(y1+.16,y0+rise+.16+s*(rise/dd));const NS=Math.max(2,Math.ceil(L/.8));
  for(const side of[0,1]){const tw=side?Wd:0,ti=side?Wd-sw:sw;const o0=P(0,0,tw),o1=P(0,0,side?Wd+1:-1),out=[o1[0]-o0[0],0,o1[2]-o0[2]];
    for(let i=0;i<NS;i++){const sa=L*i/NS,sb=L*(i+1)/NS;uFace(a,P(sa,y0,tw),P(sb,y0,tw),P(sb,yt(sb),tw),P(sa,yt(sa),tw),out,GV,41);
      uFace(a,P(sa,yt(sa),tw),P(sb,yt(sb),tw),P(sb,yt(sb),ti),P(sa,yt(sa),ti),[0,1,0],GV.map(v=>v*1.05),41);uFace(a,P(sa,y0,ti),P(sb,y0,ti),P(sb,yt(sb),ti),P(sa,yt(sa),ti),out.map(v=>-v),GV.map(v=>v*.7),41)}
    const f0=P(0,0,0),f1=P(-1,0,0);uFace(a,P(0,y0,tw),P(0,y0,ti),P(0,yt(0),ti),P(0,yt(0),tw),[f1[0]-f0[0],0,f1[2]-f0[2]],GV,41)}
  /* handrails on the side plates: posts, a top rail and a knee rail following the climb */
  for(const t of[.03,Wd-.03]){const pts=[];const nP=Math.max(2,Math.round((L-.2)/1.2)+1);for(let i=0;i<nP;i++){const s=.15+(L-.3)*i/(nP-1);pts.push([s,yt(s)]);uCyl(a,P(s,yt(s),t),P(s,yt(s)+1,t),.022,YL,49,8)}
    for(let i=0;i<pts.length-1;i++)for(const h of[1,.5])uCyl(a,P(pts[i][0],pts[i][1]+h,t),P(pts[i+1][0],pts[i+1][1]+h,t),.022,YL,49,8)}}
/* ---------- Stackyard's ship-to-shore crane (Ultra) ----------
   The four 1.2 m legs are the collider (unchanged). Everything else is high overhead or out over the water: portal and sill
   girders, K-bracing, the boom (two box girders running 48 m out over the water and back over the yard), the A-frame apex with
   forestays and backstay, the machinery house on the backreach, the trolley with its hanging cab, hoist ropes, headblock and spreader. */
function uSTS(a,g,X,Z){const YC=[.74,.54,.15],YD=YC.map(v=>v*.8),WH=[.8,.8,.76],DK=[.16,.16,.17],M=37;
  const Bx=(x0,y0,z0,x1,y1,z1,c,m,sk)=>uBox(a,Math.min(X(x0),X(x1)),y0,Math.min(Z(z0),Z(z1)),Math.max(X(x0),X(x1)),y1,Math.max(Z(z0),Z(z1)),c,m||M,sk);
  const Bm=(p,q,w,c,w2)=>{beam(a,[X(p[0]),p[1],Z(p[2])],[X(q[0]),q[1],Z(q[2])],w,c||YC,w2);};
  /* legs: plated box with corner angles, diaphragm bands, a bogie at the foot on the crane rail */
  for(const x of[27.5,44.5])for(const z of[2,13.5]){Bx(x-.6,1.1,z-.6,x+.6,30,z+.6,YC,M,'b');for(const sx of[-1,1])for(const sz of[-1,1])Bx(x+sx*.6-sx*.04,1.2,z+sz*.6-sz*.04,x+sx*.6+sx*.025,29.9,z+sz*.6+sz*.025,YD);/* corner angles stand proud of the plating */
    for(let y=3;y<28;y+=3.2)Bx(x-.63,y,z-.63,x+.63,y+.12,z+.63,YD);Bx(x-.64,0,z-.64,x+.64,1.1,z+.64,DK,33,'b');
    for(const dx of[-.35,.35])uCyl(a,[X(x+dx),.32,Z(z)-.62],[X(x+dx),.32,Z(z)+.62],.3,[.2,.2,.2],33,12,true);
    for(const[nx,nz]of[[1,0],[-1,0],[0,1],[0,-1]])for(const yy of[1.6,2.5])uDecal(a,[X(x)+nx*.668,yy,Z(z)+nz*.668],null,[0,1,0],[nx,0,nz],1.2,.3,UDEC.R.stripes(),1)}
  /* crane rails in the quay: steel heads in a recessed strip, running the length of the quay */
  for(const z of[2,13.5]){uBox(a,X(-40),0,Z(z)-.25,X(112),.008,Z(z)+.25,[.2,.19,.18],2,'b');uBox(a,X(-40),0,Z(z)-.04,X(112),.03,Z(z)+.04,[.42,.4,.38],33,'b')}
  /* portal (along x) and sill (along z) girders at 12.5 m, the top girders at 27.5 m, K-bracing in every face */
  for(const z of[2,13.5]){Bx(27.5,12.4,z-.55,44.5,14,z+.55,YC);Bx(27.5,27.6,z-.6,44.5,30,z+.6,YC);Bm([28.1,14,z],[36,27.6,z],.45);Bm([43.9,14,z],[36,27.6,z],.45)}
  for(const x of[27.5,44.5]){Bx(x-.55,12.4,2,x+.55,14,13.5,YC);Bx(x-.6,28.6,2,x+.6,30,13.5,YC);Bm([x,14,2.6],[x,27.6,7.75],.4);Bm([x,14,12.9],[x,27.6,7.75],.4)}
  /* the boom: two box girders, cross ties and a walkway rail, out over the water and back over the yard */
  const bz0=-48,bz1=26;for(const x of[33.6,38.4]){Bx(x-.5,30.2,bz0,x+.5,32.6,bz1,YC);Bx(x-.52,32.6,bz0,x+.52,32.7,bz1,YD);for(let z=bz0;z<bz1;z+=3)Bx(x-.505,30.3,z,x+.505,32.5,z+.12,YD);
    const ox=x<36?x-.62:x+.62;for(let z=bz0;z<=bz1;z+=3)uCyl(a,[X(ox),32.7,Z(z)],[X(ox),33.8,Z(z)],.025,YC,M,5);for(const hy of[33.2,33.8])uCyl(a,[X(ox),hy,Z(bz0)],[X(ox),hy,Z(bz1)],.025,YC,M,5)}
  for(let z=bz0+2;z<bz1;z+=8){Bx(34.1,30.2,z,37.9,30.6,z+.5,YD);Bx(34.1,32.2,z,37.9,32.6,z+.5,YD)}Bx(33.1,30,bz0-.4,38.9,32.8,bz0,YD);
  /* apex: an A-frame each side of the boom, a cross beam on top, forestays out to the tip and a backstay to the machinery house */
  const AY=50,AZ=7.75;for(const x of[33.6,38.4]){Bm([x,32.6,2.2],[x,AY,AZ],.7,YC,.55);Bm([x,32.6,13.3],[x,AY,AZ],.7,YC,.55);Bm([x,40,4.8],[x,40,10.7],.4);
    for(const tz of[-18,-34,-47])Bm([x,AY-.3,AZ],[x,32.7,tz],.16,YD);Bm([x,AY-.3,AZ],[x,32.7,24.5],.2,YD)}
  Bx(33,AY-.4,AZ-.6,39,AY+.6,AZ+.6,YC);if(g)box(g,X(36),AY+.6,Z(AZ),.3,.3,.3,[3,.3,.2]);
  /* machinery house on the backreach */
  Bx(32.8,32.7,15,39.2,37,25.4,WH,35,'b');Bx(32.6,37,14.8,39.4,37.25,25.6,[.5,.5,.5],33);for(let z=16;z<25;z+=2.2)Bx(39.2,34.5,z,39.24,35.6,z+1.2,DK,33);
  /* trolley over the hanging box, the operator's cab hanging under it (waterside), lights under the boom */
  Bx(34.2,29.2,4.4,37.8,31.8,7.6,WH,35);Bx(34.4,28.7,3.3,36.4,31,5.2,WH,35);uBox(a,Math.min(X(34.45),X(36.35)),28.95,Z(3.25),Math.max(X(34.45),X(36.35)),30.6,Z(3.3),[.08,.11,.14],0);
  for(let z=bz0+4;z<bz1;z+=10)if(g)for(const x of[33.6,38.4])box(g,X(x),29.95,Z(z),.5,.12,.3,[2.5,2.4,2.1]);
  /* hoist ropes (eight falls) to the headblock and the spreader on the hanging box */
  for(const dx of[-.9,.9])for(const dz of[-.6,-.3,.3,.6])beam(a,[X(36)+dx,29.2,Z(6)+dz],[X(36)+dx*.75,11.4,Z(6)+dz],.035,[.1,.1,.1]);
  Bx(34.6,10.6,5.2,37.4,11.4,6.8,YC);Bx(34.8,9.8,-.15,37.2,10.1,12.15,YC);for(const z of[-.1,12.1])Bx(34.7,9.8,z-.25,37.3,10.4,z+.25,YD);Bx(35.6,10.1,1,36.4,10.6,11,YD)}
/* a counterbalance forklift inside its box collider (world x0..x1, z0..z1, 1.6 high; forks toward z0): chassis, wheels, the
   counterweight, seat and wheel, an overhead guard, the mast with its carriage, and the forks resting on the ground */
function uForklift(a,x0,z0,x1,z1){const Y=[.72,.52,.14],K=[.1,.1,.1],G=[.22,.22,.23],cx=(x0+x1)/2,M=37;
  uBox(a,x0+.12,.25,z0+.35,x1-.12,1.0,z1-.2,Y,M,'b');uBox(a,x0+.05,.25,z1-1.0,x1-.05,1.35,z1,Y.map(v=>v*.9),M,'b');/* body, counterweight */
  for(const[zw,r]of[[z0+.75,.36],[z1-.65,.3]])for(const s of[-1,1])uCyl(a,[cx+s*(x1-x0)/2-s*.02,r,zw],[cx+s*(x1-x0)/2-s*.3,r,zw],r,K,0,14,true);
  uBox(a,cx-.3,1.0,z1-1.55,cx+.3,1.15,z1-1.0,K,0);uBox(a,cx-.3,1.15,z1-1.15,cx+.3,1.65,z1-1.03,K,0);/* seat */
  uCyl(a,[cx,1.0,z0+1.25],[cx,1.45,z0+1.05],.025,K,0,6);uCyl(a,[cx,1.45,z0+1.05],[cx,1.5,z0+1.03],.16,K,0,12,true);
  for(const s of[-1,1])for(const zz of[z0+.9,z1-1.0])uCyl(a,[cx+s*(x1-x0)/2-s*.12,1.0,zz],[cx+s*(x1-x0)/2-s*.12,2.15,zz],.035,G,33,6);
  uBox(a,x0+.08,2.15,z0+.85,x1-.08,2.2,z1-.95,G,33);for(let z=z0+.95;z<z1-1;z+=.16)uBox(a,x0+.1,2.2,z,x1-.1,2.24,z+.04,G,33);/* guard */
  for(const s of[-1,1])uBox(a,cx+s*.45-.06,.05,z0+.08,cx+s*.45+.06,3,z0+.28,G,33,'b');uBox(a,cx-.55,.35,z0+.02,cx+.55,1.0,z0+.08,G,33);/* mast, carriage */
  for(const s of[-1,1]){uBox(a,cx+s*.3-.06,.05,z0-1.1,cx+s*.3+.06,.1,z0+.05,G,33,'b');uBox(a,cx+s*.3-.06,.05,z0+.02,cx+s*.3+.06,.8,z0+.08,G,33,'b')}}
/* a wall or post lamp: a grey housing with a small warm lens underneath (the lens is the light the bake sees) */
function uLamp(a,g,x,y,z,big){/* an LED floodlight: die-cast body, heat-sink fins on top, a visor lip, the lens recessed underneath, a yoke */
  const s=big?1.4:1,K=[.17,.17,.18],w=.26*s,d=.18*s;uBox(a,x-w,y+.03,z-d,x+w,y+.15,z+d,K,33);for(let i=0;i<6;i++){const fx=x-w+.03+i*(2*w-.06)/5;uBox(a,fx-.007,y+.15,z-d+.02,fx+.007,y+.21,z+d-.02,K,33,'b')}
  uBox(a,x-w-.01,y,z-d-.01,x+w+.01,y+.035,z-d+.02,K,33);uBox(a,x-w-.01,y,z+d-.02,x+w+.01,y+.035,z+d+.01,K,33);uBox(a,x-w-.01,y,z-d,x-w+.02,y+.035,z+d,K,33);uBox(a,x+w-.02,y,z-d,x+w+.01,y+.035,z+d,K,33);
  for(const sx of[-1,1])uBox(a,x+sx*(w+.01),y+.04,z-.02,x+sx*(w+.03),y+.24,z+.02,[.2,.2,.21],33);box(g,x,y+.01,z,2*w-.06,.012,2*d-.06,[2.2,2.05,1.75])}
/* a street-light pole on the quay: base plate and bolts, tapered galvanised pole with an access door, outreach arm, flat LED head */
function uPole(a,g,x,z,h,armDir){const G=[.5,.51,.5],ax=Math.cos(armDir),az=Math.sin(armDir);uBox(a,x-.2,0,z-.2,x+.2,.02,z+.2,[.3,.3,.3],33,'b');for(const[bx,bz]of[[-.14,-.14],[.14,-.14],[-.14,.14],[.14,.14]])uCyl(a,[x+bx,.02,z+bz],[x+bx,.06,z+bz],.018,[.25,.25,.24],33,6,true);
  uCyl(a,[x,.02,z],[x,h,z],.1,G,41,14,false,.06);uBox(a,x-.04,.5,z+.085,x+.04,.75,z+.105,G.map(v=>v*.8),41);
  const ex=x+ax*1.3,ez=z+az*1.3;uCyl(a,[x,h-.05,z],[ex,h+.12,ez],.04,G,41,8,true);const hx=Math.abs(ax)>.5,lw=hx?.35:.14,ld=hx?.14:.35;
  uBox(a,ex-lw,h+.05,ez-ld,ex+lw,h+.14,ez+ld,[.2,.2,.21],33);box(g,ex,h+.04,ez,2*lw-.06,.012,2*ld-.06,[2.3,2.15,1.8])}
/* a burn barrel cut down to a brazier (shin height, you can step past it), charred pallet wood across it, glowing coals and
   flame tongues that move with the wind; the fire's flickering light sits in the flames */
function uBrazier(a,g,x,z){uCyl(a,[x,0,z],[x,.42,z],.3,[.22,.16,.12],30,14);uCyl(a,[x,.4,z],[x,.43,z],.315,[.16,.12,.1],30,14);uCyl(a,[x,.05,z],[x,.06,z],.29,[.08,.07,.06],0,14,true);
  for(const[r,y]of[[.3,.43],[-.5,.46],[1.4,.49]]){const c=Math.cos(r)*.36,s=Math.sin(r)*.36;uCyl(a,[x-c,y,z-s],[x+c,y+.03,z+s],.035,[.07,.06,.05],0,6)}
  box(g,x,.34,z,.5,.04,.5,[1.9,.7,.18]);
  const fl=(ox,oz,h,w,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),V=(px,py,pz,cc,wt)=>g.push(px,py,pz,0,1,0,cc[0],cc[1],cc[2],100*wt);
    for(const q of[0,Math.PI/2]){const cq=Math.cos(ry+q)*w,sq=Math.sin(ry+q)*w,b=[2.2,1.0,.3],t=[1.2,.38,.08];
      const p0=[x+ox-cq,.38,z+oz-sq],p1=[x+ox+cq,.38,z+oz+sq],p2=[x+ox,.38+h,z+oz];V(...p0,b,0);V(...p1,b,0);V(...p2,t,3);V(...p0,b,0);V(...p2,t,3);V(...p1,b,0)}};
  /* low licking flames among the wood, not a bonfire */for(let i=0;i<7;i++){const an=i*2.4,r=.06+.1*((i*37)%7)/7;fl(Math.cos(an)*r,Math.sin(an)*r,.14+.12*((i*53)%5)/5,.035+.02*(i%3)/2,an)}}
/* a mooring bollard: base plate, waisted post, a mushroom head; black with a yellow band */
function uBollard(a,x,z){const K=[.12,.12,.12],Y=[.78,.6,.12];uBox(a,x-.3,0,z-.3,x+.3,.05,z+.3,[.25,.25,.25],33,'b');uCyl(a,[x,.05,z],[x,.5,z],.2,K,30,16,false,.17);uCyl(a,[x,.5,z],[x,.58,z],.17,Y,30,16,false,.17);uCyl(a,[x,.58,z],[x,.7,z],.28,K,30,16,true)}
/* the quay railing: posts, two tube rails and a kick plate on the line of the (unchanged) solid railing collider */
function uRailing(a,x0,x1,z){const G=[.52,.54,.55],M=33;uBox(a,x0,0,z-.03,x1,.15,z+.03,G,M,'b');for(let x=x0+.05;x<=x1;x+=1.8)uCyl(a,[x,0,z],[x,1.08,z],.03,G,M,8,true);for(const y of[.55,1.08])uCyl(a,[x0,y,z],[x1,y,z],.026,G,M,8)}
/* ---------- open containers (Stackyard): you can walk into these on every preset ----------
   One 2.6 m box running along x, x0..x1 / z0..z1 (world), base y0. o.w / o.e: 'open' or closed end; o.holes: [[side 'n'|'s', x0, x1]] =
   openings cut in the long walls. hollowColl gives the colliders (the same on every preset): a 12 cm floor, a roof slab 2.45-2.6 m,
   10 cm walls, and lintels over the cut openings (2.15 m clear). */
function hollowColl(x0,z0,x1,z1,y0,o){const B=[],t=.1,R=2.45,H=2.6,LT=2.15;B.push([x0,x1,y0,y0+.12,z0,z1],[x0,x1,y0+R,y0+H,z0,z1]);
  for(const[side,za,zb]of[['n',z0,z0+t],['s',z1-t,z1]]){const hs=(o.holes||[]).filter(h=>h[0]===side).map(h=>[h[1],h[2]]).sort((p,q)=>p[0]-q[0]);let x=x0;
    for(const[ha,hb]of hs){if(ha-x>.01)B.push([x,ha,y0+.12,y0+R,za,zb]);B.push([ha,hb,y0+LT,y0+R,za,zb]);x=hb}if(x1-x>.01)B.push([x,x1,y0+.12,y0+R,za,zb])}
  if(o.w!=='open')B.push([x0,x0+t,y0+.12,y0+R,z0+t,z1-t]);if(o.e!=='open')B.push([x1-t,x1,y0+.12,y0+R,z0+t,z1-t]);return B}
/* Ultra look: the frame, corrugated outside, plain painted steel inside (shaded darker the deeper in), a plywood floor, ribbed ceiling,
   framed cut-outs, and on an open end the two doors swung right round against the long walls with their bars */
function uHollow(a,x0,z0,x1,z1,y0,c0,o){const gry=(c0[0]+c0[1]+c0[2])/3,c=c0.map(v=>v*.78+gry*.22),cd=c.map(v=>v*.62),cs=[.12,.11,.1],M=30,L=x1-x0,W=z1-z0,yt=y0+2.6,pw=.15,cw=.18;
  const B=(xa,ya,za,xb,yb,zb,col,m,sk)=>uBox(a,Math.min(xa,xb),Math.min(ya,yb),Math.min(za,zb),Math.max(xa,xb),Math.max(ya,yb),Math.max(za,zb),col,m||M,sk);
  const F=(p,q,r,s,out,col,m)=>uFace(a,p,q,r,s,out,col,m||M),holes=o.holes||[];
  const openAt=(side,x,y)=>holes.some(h=>h[0]===side&&x>h[1]-1e-4&&x<h[2]+1e-4)&&y>y0+.16&&y<y0+2.15;
  const dim=x=>{/* interior light: darker away from the open ends and the cut-outs */let d=1e9;if(o.w==='open')d=Math.min(d,x-x0);if(o.e==='open')d=Math.min(d,x1-x);for(const h of holes)d=Math.min(d,Math.max(0,h[1]-x,x-h[2])*.8);return .62-.3*Math.min(1,d/6)};
  /* frame */
  for(const xx of[[x0,x0+pw],[x1-pw,x1]])for(const zz of[[z0,z0+pw],[z1-pw,z1]])B(xx[0],y0+.12,zz[0],xx[1],yt-.12,zz[1],cd,M,'tb');
  for(const xx of[[x0,x0+cw],[x1-cw,x1]])for(const zz of[[z0,z0+cw],[z1-cw,z1]])for(const yy of[[y0,y0+.12],[yt-.12,yt]])B(xx[0],yy[0],zz[0],xx[1],yy[1],zz[1],cs);
  for(const zz of[[z0,z0+.06],[z1-.06,z1]]){B(x0+cw,yt-.1,zz[0],x1-cw,yt,zz[1],cd);B(x0+cw,y0,zz[0],x1-cw,y0+.16,zz[1],cd)}
  for(const xx of[[x0,x0+.07],[x1-.07,x1]]){B(xx[0],yt-.13,z0+cw,xx[1],yt,z1-cw,cd);B(xx[0],y0,z0+cw,xx[1],y0+.12,z1-cw,cd)}
  /* long walls: outside corrugation strips (skipping the cut-outs), inside flat painted panel */
  const ya=y0+.16,yz=yt-.1,PROF=[[0,0],[.072,0],[.14,.036],[.21,.036],[.278,0]];
  for(const side of['n','s']){const zf=side==='n'?z0+.006:z1-.006,dir=side==='n'?1:-1,out=[0,0,-dir];const pts=[];for(let x=x0+pw;x<x1-pw-1e-4;x+=.278)for(let q=0;q<4;q++)if(x+PROF[q][0]<x1-pw)pts.push([x+PROF[q][0],PROF[q][1]]);pts.push([x1-pw,0]);
    const cuts=holes.filter(h=>h[0]===side);const spans=[];let s0=x0+pw;for(const h of cuts.sort((p,q)=>p[1]-q[1])){spans.push([s0,h[1],ya,yz]);spans.push([h[1],h[2],y0+2.15,yz]);s0=h[2]}spans.push([s0,x1-pw,ya,yz]);
    for(const[sa,sb,yA,yB]of spans){for(let i=0;i<pts.length-1;i++){let[ua,da]=pts[i],[ub,db]=pts[i+1];if(ub<=sa||ua>=sb)continue;const ca=Math.max(ua,sa),cb=Math.min(ub,sb),dA=da+(db-da)*(ca-ua)/(ub-ua||1),dB=da+(db-da)*(cb-ua)/(ub-ua||1),sh=dd=>.84+.16*(1-dd/.036);
        F([ca,yA,zf+dir*dA],[cb,yA,zf+dir*dB],[cb,yB,zf+dir*dB],[ca,yB,zf+dir*dA],out,c.map(v=>v*sh((dA+dB)/2)))}
      /* inside face, shaded by depth */const n=Math.max(1,Math.ceil((sb-sa)/.8));for(let k=0;k<n;k++){const xa=sa+(sb-sa)*k/n,xb=sa+(sb-sa)*(k+1)/n,f=dim((xa+xb)/2);F([xa,yA,zf+dir*.094],[xb,yA,zf+dir*.094],[xb,yB,zf+dir*.094],[xa,yB,zf+dir*.094],[0,0,dir],[.62*f,.6*f,.55*f])}}
    /* the cut-outs: a welded steel frame round each, top and sides, inside and out */
    for(const h of cuts){const za=Math.min(zf,zf+dir*.07),zb=Math.max(zf,zf+dir*.07);B(h[1]-.05,ya,za-.01,h[1],y0+2.2,zb+.01,cd);B(h[2],ya,za-.01,h[2]+.05,y0+2.2,zb+.01,cd);B(h[1]-.05,y0+2.15,za-.01,h[2]+.05,y0+2.22,zb+.01,cd)}}
  /* roof (walkable, ribbed) and the ceiling under it; the plywood floor */
  for(let x=x0+cw;x<x1-cw-.05;x+=.25){const xe=Math.min(x+.25,x1-cw);F([x,yt-.004,z0+.06],[xe,yt-.004,z0+.06],[xe,yt-.004,z1-.06],[x,yt-.004,z1-.06],[0,1,0],c.map(v=>v*(1.02+.04*Math.sin(x*25))))}
  for(let x=x0+.07;x<x1-.07-1e-4;x+=.8){const xe=Math.min(x+.8,x1-.07),f=dim((x+xe)/2);F([x,y0+2.45,z0+.06],[xe,y0+2.45,z0+.06],[xe,y0+2.45,z1-.06],[x,y0+2.45,z1-.06],[0,-1,0],[.5*f,.49*f,.46*f]);
    F([x,y0+.12,z0+.07],[xe,y0+.12,z0+.07],[xe,y0+.12,z1-.07],[x,y0+.12,z1-.07],[0,1,0],[.5*f,.38*f,.26*f],6)}
  /* ends */
  for(const end of['w','e']){const xe=end==='w'?x0+.006:x1-.006,dir=end==='w'?1:-1,out=[-dir,0,0];
    if(o[end]==='open'){/* the doors, swung round flat against the outside of the long walls */
      for(const side of['n','s']){const zz=side==='n'?z0-.012:z1+.012,zo=side==='n'?-1:1,hx=end==='w'?x0:x1,ex=hx+dir*(W/2-.02);
        F([hx,ya-.04,zz+zo*.03],[ex,ya-.04,zz+zo*.03],[ex,yz,zz+zo*.03],[hx,yz,zz+zo*.03],[0,0,zo],c.map(v=>v*.92));B(hx,ya-.04,zz,ex,yz,zz+zo*.03,cd,M);
        for(const f2 of[.3,.7]){const bx=hx+dir*(W/2)*f2;uCyl(a,[bx,y0+.1,zz+zo*.055],[bx,yt-.06,zz+zo*.055],.016,[.5,.48,.44],33,6)}}}
    else{const n=Math.ceil((W-2*pw)/.8);for(let k=0;k<n;k++){const za=z0+pw+(W-2*pw)*k/n,zb=z0+pw+(W-2*pw)*(k+1)/n;F([xe,ya-.04,za],[xe,ya-.04,zb],[xe,yz,zb],[xe,yz,za],out,c);const f=dim(xe+dir*.1);F([xe+dir*.094,ya-.04,za],[xe+dir*.094,ya-.04,zb],[xe+dir*.094,yz,zb],[xe+dir*.094,yz,za],[dir,0,0],[.62*f,.6*f,.55*f])}}}}
/* street furniture in the ground: a cast-iron manhole cover in a concrete collar, a gully grate with slots */
function uManhole(a,x,z){uCyl(a,[x,0,z],[x,.009,z],.48,[.36,.35,.33],2,20,true);uCyl(a,[x,.009,z],[x,.016,z],.34,[.16,.15,.14],36,20,true);uCyl(a,[x,.016,z],[x,.018,z],.08,[.1,.1,.1],33,10,true)}
function uGully(a,x,z,ry){const ax=Math.abs(Math.sin(ry))>.5;const W2=ax?.22:.36,D2=ax?.36:.22;uBox(a,x-W2-.06,0,z-D2-.06,x+W2+.06,.009,z+D2+.06,[.36,.35,.33],2,'b');uBox(a,x-W2,0,z-D2,x+W2,.0095,z+D2,[.02,.02,.02],0,'b');
  for(let k=-4;k<=4;k++){const o=k*(ax?D2:W2)/4.6;if(ax)uBox(a,x-W2,.0095,z+o-.012,x+W2,.016,z+o+.012,[.17,.16,.15],33,'b');else uBox(a,x+o-.012,.0095,z-D2,x+o+.012,.016,z+D2,[.17,.16,.15],33,'b')}}
/* a steel parapet on the line of a solid rail collider (stays solid: nobody sees through cover that blocks bullets):
   painted plate between stiffener posts, a yellow tube handrail on top, a kick lip at the foot */
function uParapet(a,x0,z0,x1,z1,y,h,c){const alongX=x1-x0>=z1-z0,M=39,Y=[.72,.55,.14];uBox(a,x0,y,z0,x1,y+h-.05,z1,c,M,'b');
  const L=alongX?x1-x0:z1-z0,cz=(z0+z1)/2,cx=(x0+x1)/2,t=(alongX?z1-z0:x1-x0)/2;
  if(alongX)uCyl(a,[x0,y+h-.025,cz],[x1,y+h-.025,cz],Math.max(.03,t+.005),Y,37,8,true);else uCyl(a,[cx,y+h-.025,z0],[cx,y+h-.025,z1],Math.max(.03,t+.005),Y,37,8,true);
  for(let u=.05;u<=L-.04;u+=1.2){if(alongX)uBox(a,x0+u-.03,y,z0-.02,x0+u+.03,y+h-.05,z1+.02,c.map(v=>v*.8),M,'b');else uBox(a,x0-.02,y,z0+u-.03,x1+.02,y+h-.05,z0+u+.03,c.map(v=>v*.8),M,'b')}
  if(alongX)uBox(a,x0,y,z0-.015,x1,y+.1,z1+.015,c.map(v=>v*.7),M,'b');else uBox(a,x0-.015,y,z0,x1+.015,y+.1,z1,c.map(v=>v*.7),M,'b')}
/* the yard's container forklift, in the 2.4 x 3.6 m box collider, forks toward z0. Worn yellow body over a black chassis,
   drive tyres with rims and wheel nuts, a rounded counterweight with hazard stripes, a slatted engine cover, a cab with seat,
   wheel and levers under an overhead guard (lights, amber beacon), the mast (channels, lift cylinder, chains), carriage,
   backrest, tapered forks resting on the ground, and the tilt cylinders */
function uForklift2(a,g,x0,z0,x1,z1){const Y=[.74,.56,.15],YD=Y.map(v=>v*.82),K=[.07,.07,.07],DK=[.12,.12,.13],ST=[.4,.4,.41],cx=(x0+x1)/2,M=37,hw=1.05;
  const B=(xa,ya,za,xb,yb,zb,c,m,sk)=>uBox(a,Math.min(xa,xb),Math.min(ya,yb),Math.min(za,zb),Math.max(xa,xb),Math.max(ya,yb),Math.max(za,zb),c,m,sk);
  const L=cx-hw,R=cx+hw,zf=z0+1.15,zr=z1-.05;
  /* wheels */
  const wheel=(zw,r,w,inset)=>{for(const s of[-1,1]){const xo=s<0?L+inset:R-inset,xi=xo-s*w;uCyl(a,[xo,r,zw],[xi,r,zw],r,K,0,24,true);
    for(let k=0;k<18;k++){const an=k/18*6.283,ca=Math.cos(an),sa=Math.sin(an);const p=[xo-s*.01,r+sa*r,zw+ca*r],q=[xi+s*.01,r+sa*r,zw+ca*r];uCyl(a,p,q,.022,[.05,.05,.05],0,4)}
    uCyl(a,[xo+s*.003,r,zw],[xo+s*.006,r,zw],r*.62,[.6,.58,.52],33,18,true);uCyl(a,[xo+s*.006,r,zw],[xo+s*.04,r,zw],r*.22,[.45,.44,.4],33,12,true);
    for(let k=0;k<6;k++){const an=k/6*6.283;uCyl(a,[xo+s*.006,r+Math.sin(an)*r*.33,zw+Math.cos(an)*r*.33],[xo+s*.03,r+Math.sin(an)*r*.33,zw+Math.cos(an)*r*.33],.018,[.3,.3,.28],33,6,true)}}};
  wheel(z0+1.0,.46,.38,.02);wheel(z1-.65,.36,.3,.12);
  /* chassis and fenders */
  B(L+.42,.22,zf-.3,R-.42,.75,zr-.3,DK,39,'b');for(const s of[-1,1]){const xo=s<0?L:R,xi=xo-s*.42;B(xo,.95,z0+.45,xi,1.0,z0+1.55,YD,M);uFace(a,[xo,.95,z0+.45],[xi,.95,z0+.45],[xi,.7,z0+.3],[xo,.7,z0+.3],[0,.5,-1],YD,M);
    B(xo-s*.02,.45,zf+.15,xo-s*.25,.5,zf+.55,DK,36)}
  /* body: side panels with a chamfered top edge, slatted engine cover, rounded counterweight */
  for(const s of[-1,1]){const xo=s<0?L+.02:R-.02;B(xo,.6,zf+.35,xo-s*.06,1.12,zr-.85,Y,M);uFace(a,[xo,1.12,zf+.35],[xo,1.12,zr-.85],[xo-s*.12,1.22,zr-.85],[xo-s*.12,1.22,zf+.35],[s,1,0],Y,M)}
  B(L+.12,.6,zf+.35,R-.12,1.22,zr-.85,Y,M,'b');for(let k=0;k<7;k++){const z=zf+.8+k*.14;B(cx-.5,1.22,z,cx+.5,1.235,z+.05,K,0,'b')}
  B(L+.02,.3,zr-.95,R-.02,1.38,zr-.3,YD,M,'b');for(const s of[-1,1])uCyl(a,[cx+s*(hw-.32),.3,zr-.32],[cx+s*(hw-.32),1.38,zr-.32],.3,YD,M,16,true);B(L+.32,.3,zr-.62,R-.32,1.38,zr,YD,M,'b');
  uDecal(a,[cx,.85,zr+.001],null,[0,1,0],[0,0,1],1.3,.32,UDEC.R.stripes(),1);uCyl(a,[cx,.45,zr],[cx,.45,zr+.12],.06,DK,33,8,true);
  /* cab: floor, seat, wheel, levers, dash */
  B(L+.2,.95,zf,R-.2,1.0,zf+.45,[.15,.15,.15],36,'b');B(cx-.32,1.22,zf+.75,cx+.32,1.34,zf+1.25,K,0);B(cx-.32,1.34,zf+1.2,cx+.32,1.92,zf+1.32,K,0);
  B(cx-.5,1.0,zf+.0,cx+.5,1.28,zf+.25,DK,39);uCyl(a,[cx,1.2,zf+.2],[cx,1.62,zf+.5],.03,K,0,6);uCyl(a,[cx,1.62,zf+.5],[cx,1.66,zf+.53],.19,K,0,16,true);uCyl(a,[cx,1.66,zf+.53],[cx,1.67,zf+.535],.15,[.12,.12,.12],0,16,true);
  for(let k=0;k<3;k++){const lx=cx+.3+k*.07;uCyl(a,[lx,1.25,zf+.15],[lx,1.5,zf+.25],.012,K,0,5);uCyl(a,[lx,1.5,zf+.25],[lx,1.53,zf+.26],.025,[.6,.1,.08],0,6,true)}
  /* overhead guard */
  for(const s of[-1,1]){const xo=s<0?L+.12:R-.12;uBox(a,xo-.04,1.0,zf+.02,xo+.04,2.3,zf+.1,DK,39);uBox(a,xo-.04,1.2,zr-1.05,xo+.04,2.3,zr-.97,DK,39);
    if(g)box(g,xo,2.05,zf-.01,.12,.1,.02,[2.4,2.2,1.8]);uBox(a,xo-.08,2.0,zf-.04,xo+.08,2.16,zf+.02,K,0)}
  B(L+.06,2.3,zf-.02,R-.06,2.36,zf+.1,DK,39);B(L+.06,2.3,zr-1.1,R-.06,2.36,zr-.95,DK,39);for(const s of[-1,1])B(s<0?L+.06:R-.18,2.3,zf,s<0?L+.18:R-.06,2.36,zr-1.0,DK,39);
  for(let k=1;k<7;k++){const xx=L+.18+k*(2*hw-.36)/7;B(xx-.025,2.31,zf+.1,xx+.025,2.35,zr-1.1,DK,39)}uCyl(a,[R-.35,2.36,zr-1.05],[R-.35,2.5,zr-1.05],.07,[.8,.45,.05],0,10,true);if(g)box(g,R-.35,2.37,zr-1.05,.1,.12,.1,[2.6,1.3,.2]);
  /* mast */
  const zm=z0+.3;for(const s of[-1,1]){const xm=cx+s*.5;B(xm-.06,.12,zm,xm+.06,2.9,zm+.06,DK,39);B(xm-.06,.12,zm+.06,xm-s*.0+s*.06,2.9,zm+.2,DK,39);B(xm-s*.06,.12,zm+.14,xm-s*.16,2.9,zm+.2,DK,39);
    uCyl(a,[xm-s*.13,2.6,zm+.3],[xm-s*.13,.4,zm+.3],.018,[.15,.15,.15],0,4);/* chain */
    uCyl(a,[cx+s*.6,1.0,zf-.05],[xm,1.25,zm+.2],.05,[.55,.55,.55],33,8);uCyl(a,[cx+s*.6,1.0,zf-.05],[cx+s*.6+0,1.0,zf-.25],.07,DK,39,8)}
  B(cx-.56,2.8,zm,cx+.56,2.9,zm+.2,DK,39);B(cx-.56,.12,zm,cx+.56,.25,zm+.2,DK,39);uCyl(a,[cx,.25,zm+.3],[cx,2.5,zm+.3],.07,[.6,.6,.6],33,10,true);uCyl(a,[cx,2.5,zm+.3],[cx,2.7,zm+.3],.1,DK,39,10,true);
  /* carriage, backrest, forks */
  B(cx-.75,.3,zm-.08,cx+.75,.42,zm,DK,39);B(cx-.75,.75,zm-.08,cx+.75,.87,zm,DK,39);for(let k=0;k<=6;k++){const xx=cx-.72+k*.24;B(xx-.02,.87,zm-.06,xx+.02,1.65,zm-.02,DK,39)}B(cx-.75,1.6,zm-.07,cx+.75,1.66,zm-.01,DK,39);
  for(const s of[-1,1]){const xf=cx+s*.38;B(xf-.06,.06,zm-.13,xf+.06,.9,zm-.08,[.2,.2,.2],39);B(xf-.06,.02,z0-.95,xf+.06,.08,zm-.08,[.2,.2,.2],39,'b');
    uFace(a,[xf-.06,.08,z0-.95],[xf+.06,.08,z0-.95],[xf+.06,.02,z0-1.1],[xf-.06,.02,z0-1.1],[0,.5,-1],[.25,.25,.25],39)}}
/* ---------- textured props (Ultra): a model packed by tools/models/obj2prop.py, drawn with material 40 ----------
   tex/prop_NAME.bin (unindexed triangles: position, normal, uv) and tex/prop_NAME.jpg (colour, normal, rough/metal/AO).
   Loaded at start; until a prop is ready (or where the GPU has no 9th texture unit) the map uses its built version. */
const UPROP={};
function uPropLoad(name,unit){unit=unit||8;if(!(unit===9?PROPU2:PROPU)||UPROP[name])return;const P2=UPROP[name]={ready:false,data:null,tex:null,mat:unit===9?48:40};
  fetch(`tex/prop_${name}.bin`).then(r=>r.ok?r.arrayBuffer():null).then(b=>{if(!b)return;const n=new Uint32Array(b,0,1)[0];P2.data=new Float32Array(b,4,n*8);done()}).catch(()=>{});
  const img=new Image();img.onload=()=>{const t=gl.createTexture();gl.activeTexture(unit===9?gl.TEXTURE9:gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const af=gl.getExtension('EXT_texture_filter_anisotropic');if(af)gl.texParameterf(gl.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));gl.activeTexture(gl.TEXTURE0);P2.tex=t;done()};
  img.src=`tex/prop_${name}.jpg`;function done(){if(P2.data&&P2.tex&&!P2.ready){P2.ready=true;/* an Ultra map built before it arrived gets rebuilt next time it loads */if(gUltra()&&typeof MAPID!=='undefined')MAPID=''}}}
const uPropReady=name=>!!(UPROP[name]&&UPROP[name].ready);
/* place a prop: uniform scale s, turned ry about y, then moved to (ox,oy,oz) */
function uPropPut(a,name,s,ry,ox,oy,oz){const d=UPROP[name].data,mt=UPROP[name].mat||40,co=Math.cos(ry),si=Math.sin(ry);
  for(let i=0;i<d.length;i+=8){const x=d[i]*s,y=d[i+1]*s,z=d[i+2]*s,nx=d[i+3],nz=d[i+5];a.push(ox+x*co+z*si,oy+y,oz-x*si+z*co,nx*co+nz*si,d[i+4],-nx*si+nz*co,d[i+6],d[i+7],0,mt)}}
/* a smooth wheel: tyre with a rounded shoulder profile and raised tread lugs, the rim dished in deep with a stepped flange,
   a hub and wheel nuts. c centre, ax unit axle direction (pointing outward), r radius, w width */
function uWheel(a,c,ax,r,w,rimC){const SEG=40,up=Math.abs(ax[1])<.9?[0,1,0]:[1,0,0],cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],nz=v=>{const l=Math.hypot(...v);return v.map(e=>e/l)};
  const e1=nz(cr(ax,up)),e2=nz(cr(ax,e1)),K=[.055,.055,.055],RC=rimC||[.28,.28,.27];
  const pt=(an,rr,ww)=>[c[0]+e1[0]*Math.cos(an)*rr+e2[0]*Math.sin(an)*rr+ax[0]*ww,c[1]+e1[1]*Math.cos(an)*rr+e2[1]*Math.sin(an)*rr+ax[1]*ww,c[2]+e1[2]*Math.cos(an)*rr+e2[2]*Math.sin(an)*rr+ax[2]*ww];
  const nr=(an,kr,kw)=>nz([e1[0]*Math.cos(an)*kr+e2[0]*Math.sin(an)*kr+ax[0]*kw,e1[1]*Math.cos(an)*kr+e2[1]*Math.sin(an)*kr+ax[1]*kw,e1[2]*Math.cos(an)*kr+e2[2]*Math.sin(an)*kr+ax[2]*kw]);
  const V=(p,n,col,m)=>a.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2],m);
  /* profile across the width (ww from -w/2 to +w/2): [ww, radius, normal radial part, normal axial part]: inner rim seat, sidewall bulge, rounded shoulder, tread */
  const h=w/2,P=[[-h*.92,r*.64,-.2,-1],[-h,r*.78,.3,-1],[-h*.97,r*.9,.75,-.7],[-h*.82,r*.985,.97,-.25],[-h*.6,r,1,0],[h*.6,r,1,0],[h*.82,r*.985,.97,.25],[h*.97,r*.9,.75,.7],[h,r*.78,.3,1],[h*.92,r*.64,-.2,1]];
  for(let k=0;k<SEG;k++){const a0=k/SEG*6.2832,a1=(k+1)/SEG*6.2832;
    for(let j=0;j<P.length-1;j++){const[w0,r0,n0r,n0a]=P[j],[w1,r1,n1r,n1a]=P[j+1];const p00=pt(a0,r0,w0),p01=pt(a1,r0,w0),p10=pt(a0,r1,w1),p11=pt(a1,r1,w1),q00=nr(a0,n0r,n0a),q01=nr(a1,n0r,n0a),q10=nr(a0,n1r,n1a),q11=nr(a1,n1r,n1a);
      const g=cr([p01[0]-p00[0],p01[1]-p00[1],p01[2]-p00[2]],[p10[0]-p00[0],p10[1]-p00[1],p10[2]-p00[2]]),mid=q00;
      if(g[0]*mid[0]+g[1]*mid[1]+g[2]*mid[2]>0){V(p00,q00,K,0);V(p01,q01,K,0);V(p11,q11,K,0);V(p00,q00,K,0);V(p11,q11,K,0);V(p10,q10,K,0)}else{V(p00,q00,K,0);V(p11,q11,K,0);V(p01,q01,K,0);V(p00,q00,K,0);V(p10,q10,K,0);V(p11,q11,K,0)}}
    /* tread lugs: chevrons standing 1.5 cm proud on the running surface, alternating sides */
    if(k%2===0){const am=(a0+a1)/2,sd=(k/2)%2?1:-1;for(const[wa,wb]of[[sd*h*.08,sd*h*.62]]){const lw=.6*(a1-a0);const L0=pt(am-lw,r,wa),L1=pt(am+lw,r,wa),L2=pt(am+lw+.04,r,wb),L3=pt(am-lw+.04,r,wb);
      const U=v=>{const o=nr(am,1,0);return v.map((e,i)=>e+o[i]*.015)};uFace(a,U(L0),U(L1),U(L2),U(L3),nr(am,1,0),[.045,.045,.045],0);uFace(a,L0,L1,U(L1),U(L0),nr(am-lw,0,0).map((e,i)=>-e2[i]*Math.cos(am)+e1[i]*Math.sin(am)),[.04,.04,.04],0)}}}
  /* rim: a dish set 6 cm into the wheel with a stepped flange, the centre disc, hub cap and six nuts */
  const fo=h*.92,R1=r*.64,R2=r*.56,R3=r*.3,dz=.06;
  const ring=(ra,wa,rb,wb,col,m,nrr,naa)=>{for(let k=0;k<SEG;k++){const a0=k/SEG*6.2832,a1=(k+1)/SEG*6.2832;uFace(a,pt(a0,ra,wa),pt(a1,ra,wa),pt(a1,rb,wb),pt(a0,rb,wb),nr((a0+a1)/2,nrr,naa),col,m)}};
  ring(R1,fo,R2,fo,RC,30,0,1);ring(R2,fo,R2,fo-dz,RC.map(v=>v*.7),30,-1,0);ring(R2,fo-dz,R3,fo-dz,RC.map(v=>v*.85),30,0,1);ring(R3,fo-dz,R3*.7,fo-dz+.025,RC,30,.3,1);ring(R3*.7,fo-dz+.025,0,fo-dz+.03,RC.map(v=>v*.9),30,0,1);
  for(let k=0;k<6;k++){const an=k/6*6.2832;uCyl(a,pt(an,R3*1.25,fo-dz),pt(an,R3*1.25,fo-dz+.03),.016,[.22,.22,.2],33,8,true)}
  ring(R1,-fo,R2*.9,-fo+.02,RC.map(v=>v*.5),30,0,-1)}
/* textured props: fetched at start-up only for players already on Ultra (and by the first Ultra map otherwise), not for every preset */
setTimeout(()=>{try{if(gUltra())uPropLoad('forklift')}catch(e){}},0);/* after the saved settings have loaded */
/* the forklift's collision, fitted to the model (every preset): chassis with the wheels, counterweight and engine cover, the seat,
   the dashboard, the four guard posts, the guard roof, the two mast uprights and the carriage plate. Gaps between posts,
   uprights and under the roof stay open, so you can shoot (and see) through the cab and the mast. The forks lie flat on the
   ground (12 cm, stepped over like other low clutter). Model units (forks toward +z), placed with uPropPut's transform. */
const FK_BOXES=[[-.58,.58,0,.72,-1.717,.70],[-.58,.58,.72,1.09,-1.717,-.35],[-.16,.35,1.09,1.5,-1.03,-.75],[-.48,.48,.72,1.16,-.04,.28],
  [.40,.52,.72,2.1,-1.1,-.95],[-.52,-.40,.72,2.1,-1.1,-.95],[.40,.52,.72,2.1,.22,.39],[-.52,-.40,.72,2.1,.22,.39],[-.47,.47,1.93,2.11,-1.13,-.06],
  [.245,.345,.1,2.02,.58,.73],[-.345,-.245,.1,2.02,.58,.73],[-.588,.588,.09,.97,.797,.866]];
function fkBoxes(cx,oz,s){return FK_BOXES.map(([x0,x1,y0,y1,z0,z1])=>[cx-x1*s,cx-x0*s,y0*s,y1*s,oz-z1*s,oz-z0*s])}
/* ---------- buildings (Ultra) ---------- */
/* a sign: a backing plate on a wall (o = point on the wall face, n = outward normal), w x h metres, text from the decal atlas */
function uSign(a,o,n,w,h,rect,back,paint,dy){const t=.025,rgt=[-n[2],0,n[0]],cx=o[0]+n[0]*t/2,cz=o[2]+n[2]*t/2;
  const p=(su,sy,sn)=>[o[0]+rgt[0]*su+n[0]*sn,o[1]+(dy||0)+sy,o[2]+rgt[2]*su+n[2]*sn];const q0=p(-w/2,0,0),q1=p(w/2,h,t);
  uBox(a,Math.min(q0[0],q1[0]),q0[1],Math.min(q0[2],q1[2]),Math.max(q0[0],q1[0]),q1[1],Math.max(q0[2],q1[2]),back,30);
  uDecal(a,[o[0]+n[0]*(t+.001),o[1]+(dy||0)+h/2,o[2]+n[2]*(t+.001)],null,[0,1,0],n,w*.92,h*.72,rect,paint)}
/* frames round the openings of a ROOM (plan helpers X,Z; same arguments as ROOM): an architrave on both faces of the wall and a sill
   under windows. They stand 3 cm proud of the wall and never narrow the opening */
function uFrames(a,X,Z,x0,z0,x1,z1,y0,doors,t,col){const fw=.09,pr=.03;
  for(const[side,cc,w,db,dh]of doors){const along=side==='n'||side==='s',y1=y0+db,y2=y0+db+dh;
    for(const face of[0,1]){/* face 0 = outside, 1 = inside */
      const wallOut=side==='n'?z0:side==='s'?z1:side==='w'?x0:x1,dirOut=side==='n'||side==='w'?-1:1,inner=wallOut-dirOut*t,fpos=face?inner:wallOut,fd=face?-dirOut:dirOut;
      const BB=(u0,u1,ya,yb)=>{const a0=fpos-fd*.004,a1=fpos+fd*pr;if(along)uBox(a,X(u0),ya,Math.min(Z(a0),Z(a1)),X(u1),yb,Math.max(Z(a0),Z(a1)),col,30);else uBox(a,Math.min(X(a0),X(a1)),ya,Z(u0),Math.max(X(a0),X(a1)),yb,Z(u1),col,30)};
      const L=cc-w/2,R=cc+w/2;BB(L-fw,L,y1,y2+fw);BB(R,R+fw,y1,y2+fw);BB(L-fw,R+fw,y2,y2+fw);if(db>.05){BB(L-fw,R+fw,y1-.06,y1);}}}}
/* a site cabin's steel frame: corner posts and top/bottom rails standing 2 cm proud of the cladding (plan box, one storey) */
function uCabinFrame(a,X,Z,x0,z0,x1,z1,y0,y1,col){const e=.02,c=col||[.24,.25,.26],A=X(x0)-e,B=X(x1)+e,C=Z(z0)-e,D=Z(z1)+e,s=.14;
  for(const[xa,xb]of[[A,A+s],[B-s,B]])for(const[za,zb]of[[C,C+s],[D-s,D]])uBox(a,xa,y0,za,xb,y1,zb,c,39,'b');
  for(const[ya,yb]of[[y0,y0+.16],[y1-.14,y1]]){uBox(a,A,ya,C,B,yb,C+.06,c,39);uBox(a,A,ya,D-.06,B,yb,D,c,39);uBox(a,A,ya,C,A+.06,yb,D,c,39);uBox(a,B-.06,ya,C,B,yb,D,c,39)}}
/* a split air-conditioner on a wall: casing, fan grille, a pipe run down the wall */
function uAC(a,x,y,z,n){const r=[-n[2],0,n[0]],P=(u,v,w)=>[x+r[0]*u+n[0]*w,y+v,z+r[2]*u+n[2]*w],B=(p,q,c,m)=>uBox(a,Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(p[1],q[1]),Math.max(p[2],q[2]),c,m);
  B(P(-.42,0,0),P(.42,.6,.32),[.7,.7,.68],30);uCyl(a,P(-.1,.3,.322),P(-.1,.3,.33),.22,[.12,.12,.12],33,16,true);for(let k=-3;k<=3;k++)B(P(-.32,.3+k*.055,.33),P(.12,.3+k*.055+.012,.338),[.5,.5,.5],33);
  for(const u of[-.12,.12])B(P(u-.03,-.04,.02),P(u+.03,0,.3),[.3,.3,.3],33);uCyl(a,P(.32,.05,.06),P(.32,-y+.2,.06),.03,[.8,.8,.78],30,6)}
/* Ultra: where you can stand on top of something but the visible surface there sits lower (the slots between container roofs, the edge
   of a roof at a stair head), lay a steel plate over it at the standing height. Found by sampling every raised walkable top against the
   map's own upward faces, so any such trench the builders leave is covered, not just the ones somebody noticed. */
function uFillTrenches(a,coll){const nt=a.length/30,C=.5,grid=new Map(),key=(i,j)=>i*100003+j;
  for(let t=0;t<nt;t++){const o=t*30;if(a[o+4]<.7||a[o+9]===31)continue;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let v=0;v<3;v++){const x=a[o+v*10],z=a[o+v*10+2];if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z}
    if(x1-x0>40||z1-z0>40)continue;for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=key(i,j);let L=grid.get(k);if(!L)grid.set(k,L=[]);L.push(o)}}
  const top=(x,z,lim)=>{let best=-1e9;for(const o of grid.get(key(Math.floor(x/C),Math.floor(z/C)))||[]){const ax=a[o],az=a[o+2],bx=a[o+10],bz=a[o+12],cx=a[o+20],cz=a[o+22],d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(d)<1e-9)continue;
    const l1=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d,l2=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d,l3=1-l1-l2;if(l1<-1e-4||l2<-1e-4||l3<-1e-4)continue;const y=l1*a[o+1]+l2*a[o+11]+l3*a[o+21];if(y<lim&&y>best)best=y}return best};
  const S=.1,cells=new Map();
  for(const b of coll){if(b.nd||b.stair||b.y1<2.3||b.y1>8||(b.x1-b.x0)*(b.z1-b.z0)<.3)continue;const above=coll.filter(c=>c!==b&&c.y0<=b.y1+.05&&c.y1>b.y1+.05&&c.x1>b.x0&&c.x0<b.x1&&c.z1>b.z0&&c.z0<b.z1);
    for(let i=Math.ceil((b.x0+.005)/S-.5);(i+.5)*S<b.x1-.005;i++)for(let j=Math.ceil((b.z0+.005)/S-.5);(j+.5)*S<b.z1-.005;j++){const x=(i+.5)*S,z=(j+.5)*S;/* half-offset grid, right to the edges: the slots between boxes are only ~12 cm */if(above.some(c=>x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1))continue;
      if(top(x,z,b.y1+.3)<b.y1-.025)cells.set(i+','+j+','+b.y1.toFixed(2),[i,j,b.y1])}}
  /* merge into rectangles: runs along x, then stack equal runs along z */
  const byY=new Map();for(const[i,j,y]of cells.values()){const k=y.toFixed(2);if(!byY.has(k))byY.set(k,{y,s:new Set()});byY.get(k).s.add(i+','+j)}
  let n=0;for(const{y,s}of byY.values()){const used=new Set();const L=[...s].map(k=>k.split(',').map(Number)).sort((p,q)=>p[1]-q[1]||p[0]-q[0]);
    for(const[i,j]of L){if(used.has(i+','+j))continue;let i1=i;while(s.has((i1+1)+','+j)&&!used.has((i1+1)+','+j))i1++;let j1=j;
      for(;;){let ok=true;for(let q=i;q<=i1;q++)if(!s.has(q+','+(j1+1))||used.has(q+','+(j1+1))){ok=false;break}if(!ok)break;j1++}
      for(let q=i;q<=i1;q++)for(let r=j;r<=j1;r++)used.add(q+','+r);
      uBox(a,i*S-.03,y-.03,j*S-.03,(i1+1)*S+.03,y+.004,(j1+1)*S+.03,[.34,.35,.34],36);n++}}
  return n}
