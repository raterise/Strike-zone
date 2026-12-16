/* ================= Weapons v2: bevelled models with fixed attachment mount points ================= */
/* chamfered box: y is the bottom, centred on x and z. ax='y' makes a vertical prism (height sy) */
function cbox(a,x,y,z,sx,sy,sz,c,b,ax){const vert=ax==='y',hx=sx/2,hy=vert?sz/2:sy/2,hl=vert?sy/2:sz/2,cy=y+sy/2;b=b==null?Math.min(sx,vert?sz:sy)*.18:Math.min(b,hx*.9,hy*.9);
  const oct=[[-hx+b,-hy],[hx-b,-hy],[hx,-hy+b],[hx,hy-b],[hx-b,hy],[-hx+b,hy],[-hx,hy-b],[-hx,-hy+b]];
  const P=(u,v,w)=>vert?[x+u,cy+w,z+v]:[x+u,cy+v,z+w],N=(u,v,w)=>vert?[u,w,v]:[u,v,w];VM=0;
  for(let i=0;i<8;i++){const p=oct[i],q=oct[(i+1)%8],ex=q[0]-p[0],ey=q[1]-p[1],L=Math.hypot(ex,ey);let n=[ey/L,-ex/L,0];const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;if(n[0]*mx+n[1]*my<0)n=[-n[0],-n[1],0];
    const wn=N(...n),sh=.8+.28*Math.max(0,wn[1])+.08*wn[0]-.1*Math.max(0,-wn[1]);quad(a,P(p[0],p[1],-hl),P(q[0],q[1],-hl),P(q[0],q[1],hl),P(p[0],p[1],hl),wn,c.map(v=>v*sh))}
  for(const s of[-1,1]){const n=N(0,0,s),col=c.map(v=>v*(vert?(s>0?1.12:.6):(s<0?.95:.85)));for(let i=1;i<7;i++){const A=oct[0],B=oct[i],Cc=oct[i+1];tri(a,P(A[0],A[1],s*hl),P(B[0],B[1],s*hl),P(Cc[0],Cc[1],s*hl),n,col)}}}
/* round prism between two points (n sides, optional taper) with end caps */
/* caps (optional bitmask, default 7): 1 = cap at p, 2 = cap at q, 4 = sides. Leave out faces that are buried or covered. */
function ncyl(a,p,q,r1,r2,c,n,caps){n=n||8;if(caps==null)caps=7;const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],L=Math.hypot(...d);if(L<1e-5)return;const dn=d.map(v=>v/L),up=Math.abs(dn[1])<.9?[0,1,0]:[1,0,0];
  const cr=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],nz=v=>{const l=Math.hypot(...v);return v.map(e=>e/l)},sv=nz(cr(dn,up)),tv=nz(cr(sv,dn));VM=0;
  const P=(b,r,an)=>[b[0]+(sv[0]*Math.cos(an)+tv[0]*Math.sin(an))*r,b[1]+(sv[1]*Math.cos(an)+tv[1]*Math.sin(an))*r,b[2]+(sv[2]*Math.cos(an)+tv[2]*Math.sin(an))*r];
  for(let i=0;i<n;i++){const a0=(i+.5)/n*6.2832,a1=(i+1.5)/n*6.2832,am=(i+1)/n*6.2832,nr=[sv[0]*Math.cos(am)+tv[0]*Math.sin(am),sv[1]*Math.cos(am)+tv[1]*Math.sin(am),sv[2]*Math.cos(am)+tv[2]*Math.sin(am)];
    const sh=.8+.28*Math.max(0,nr[1])+.08*nr[0]-.1*Math.max(0,-nr[1]);const sc=caps!==7&&typeof hqOn==='function'&&hqOn();/* High: left-out faces are still written, marked .25, for the dressing's scans (see hqDress), then removed */
    if(caps&4)quad(a,P(p,r1,a0),P(q,r2,a0),P(q,r2,a1),P(p,r1,a1),nr,c.map(v=>v*sh));else if(sc){VM=.25;quad(a,P(p,r1,a0),P(q,r2,a0),P(q,r2,a1),P(p,r1,a1),nr,c.map(v=>v*sh));VM=0}
    if(caps&1)tri(a,p,P(p,r1,a0),P(p,r1,a1),dn.map(v=>-v),c.map(v=>v*.8));else if(sc){VM=.25;tri(a,p,P(p,r1,a0),P(p,r1,a1),dn.map(v=>-v),c.map(v=>v*.8));VM=0}
    if(caps&2)tri(a,q,P(q,r2,a1),P(q,r2,a0),dn,c.map(v=>v*.9));else if(sc){VM=.25;tri(a,q,P(q,r2,a1),P(q,r2,a0),dn,c.map(v=>v*.9));VM=0}}}
const gcyl=(a,p,q,r,c)=>ncyl(a,p,q,r,r,c,r>.025?12:8);
const GK=[.07,.07,.075],GG1=[.15,.15,.16],GG2=[.24,.24,.25],GUP=[.29,.29,.31],GTAN=[.46,.38,.26],GOD=[.27,.29,.21],GWOOD=[.36,.24,.14],GSTEEL=[.5,.51,.53],GRED=[2.6,.3,.2],GGLASS=[.25,.5,.7];
/* smooth magazine: an octagonal section swept down an arc (curve>0 bends forward) */
function curvedMag(a,len,curve,wx,dz,c,segs){segs=segs||12;const hx=wx/2,hz=dz/2,b=Math.min(hx,hz)*.35,oct=[[-hx+b,-hz],[hx-b,-hz],[hx,-hz+b],[hx,hz-b],[hx-b,hz],[-hx+b,hz],[-hx,hz-b],[-hx,-hz+b]];
  const Cn=t=>[0,-len*t,-curve*t*t],Tn=t=>{const d=[0,-len,-2*curve*t],l=Math.hypot(...d);return d.map(v=>v/l)};
  const ring=t=>{const c0=Cn(t),tn=Tn(t),n2=[0,-tn[2],tn[1]];return oct.map(([u,v])=>[c0[0]+u,c0[1]+n2[1]*v,c0[2]+n2[2]*v])};const R=[];for(let i=0;i<=segs;i++)R.push(ring(i/segs));VM=0;
  for(let i=0;i<segs;i++)for(let k=0;k<8;k++){const k2=(k+1)%8,p0=R[i][k],p1=R[i][k2],q0=R[i+1][k],q1=R[i+1][k2],e1=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],e2=[q0[0]-p0[0],q0[1]-p0[1],q0[2]-p0[2]];
    let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);const mid=Cn((i+.5)/segs),cx=(p0[0]+p1[0])/2-mid[0],cy=(p0[1]+p1[1])/2-mid[1],cz=(p0[2]+p1[2])/2-mid[2];if(n[0]*cx+n[1]*cy+n[2]*cz<0)n=n.map(v=>-v);
    quad(a,p0,p1,q1,q0,n,c.map(v=>v*(.82+.2*Math.max(0,n[1])+.08*n[0])))}
  const end=R[segs],tn=Tn(1);for(let k=1;k<7;k++)tri(a,end[0],end[k],end[k+1],tn,c.map(v=>v*.7));
  const bp=Cn(1);cbox(a,0,bp[1]-.02,bp[2]+.004,wx+.008,.022,dz+.012,GK,.006,'y');for(const t of[.35,.65]){const q=Cn(t);box(a,0,q[1]-.004,q[2]-hz-.001,wx*.6,.008,.004,c.map(v=>v*.6))}}
/* trigger housing, guard and trigger: joined to the receiver above and the grip behind */
function tguard(a,yb,zf,zr,col){const D=.045;cbox(a,0,yb-.028,(zf+zr)/2,.05,.03,zr-zf,col||GG2,.008);const y0=yb-.028;
  box(a,0,y0-D,zf,.012,D+.002,.012,GG1);box(a,0,y0-D-.008,(zf+zr+.03)/2,.012,.01,zr-zf+.03,GG1);box(a,0,y0-D*.75,zr+.02,.012,D*.75,.012,GG1);beam(a,[0,y0,(zf+zr)/2+.01],[0,y0-D*.6,(zf+zr)/2-.008],.008,GSTEEL)}
function reddot(a,y,z){cbox(a,0,y,z,.05,.018,.08,GG1,.005);const cy=y+.062,hw=.036,hh=.032,t=.009;
  for(const zz of[z-.03,z+.02]){const d=zz<z?.022:.012;box(a,-hw-t/2,y+.016,zz,t,cy+hh+t-(y+.016),d,GG1);box(a,hw+t/2,y+.016,zz,t,cy+hh+t-(y+.016),d,GG1);box(a,0,cy+hh,zz,hw*2+t*2,t,d,GG1);box(a,0,y+.016,zz,hw*2+t*2,cy-hh-(y+.016),d,GG1)}
  box(a,0,cy+hh+t,z-.005,hw*2+t*2,.006,.06,GG2);box(a,hw+t+.004,cy-.012,z-.005,.006,.024,.024,GG2)}
function railTop(a,y,z0,z1){cbox(a,0,y,(z0+z1)/2,.03,.012,z1-z0,GG1,.004);for(let z=z1-.02;z>z0+.01;z-=.033)box(a,0,y+.012,z,.034,.007,.014,GK)}

/* one builder per base gun; variants (o.v) change parts and colours. Returns the mount points */
const GUNB={
 ar(a,o){const v=o.v,F=v==='ar2'?GWOOD:v==='ar3'?GOD:GTAN,lng=v==='ar2'?1:0;
  cbox(a,0,.03,-.04,.07,.056,.42,GUP,.012);cbox(a,0,-.035,.04,.064,.068,.24,GG2,.012);cbox(a,0,-.075,-.06,.062,.045,.11,GG2,.01);
  box(a,.0362,.045,-.02,.002,.026,.1,GK);box(a,.037,.04,.08,.004,.016,.016,GG1);gcyl(a,[.032,.065,.12],[.05,.065,.12],.009,GG1);cbox(a,0,.07,.2,.03,.016,.04,GG1,.004);
  railTop(a,.086,-.52-lng*.08,.08);const hgL=.42+lng*.12,hgZ=-.47-lng*.06;cbox(a,0,-.008,hgZ,.08,.094,hgL,F,.022);
  for(const sx of[-1,1])for(let k=0;k<4+lng;k++)box(a,sx*.0405,.012,-.34-k*.075,.004,.034,.05,F.map(c=>c*.45));box(a,0,-.0095,hgZ,.05,.004,hgL-.06,F.map(c=>c*.6));
  if(v==='ar3')for(const sx of[-1,1])cbox(a,sx*.045,.02,-.47,.01,.02,.34,GG1,.003);
  const bz=-.86-lng*.12;gcyl(a,[0,.035,hgZ-hgL/2+.02],[0,.035,bz],.015,GG1);cbox(a,0,.012,hgZ-hgL/2-.02,.036,.044,.04,GG2,.008);cbox(a,0,.016,bz-.02,.04,.04,.06,GK,.01);for(let k=0;k<3;k++)box(a,0,.05,bz-.005-k*.014,.012,.006,.006,GG2);
  if(!o.noStock){gcyl(a,[0,.045,.17],[0,.045,.42],.02,GG1);cbox(a,0,-.03,.36,.052,.1,.15,F,.014);cbox(a,0,.045,.37,.044,.028,.11,F,.01);cbox(a,0,-.06,.445,.06,.135,.02,GK,.006)}
  beam(a,[0,-.05,.1],[0,-.19,.15],.052,F,.048);for(let k=0;k<3;k++)beam(a,[.026,-.08-k*.035,.11+k*.013],[.026,-.095-k*.035,.115+k*.013],.006,F.map(c=>c*.6));tguard(a,-.035,-.02,.07);
  if(!o.noSight){reddot(a,.098,-.02);cbox(a,0,.098,-.6-lng*.1,.02,.04,.02,GG1,.004)}
  return{muzzle:[0,.035,bz-.05],rail:[.098,-.2],railF:-.5-lng*.08,under:[0,-.008,-.52-lng*.06],side:[.042,.035,-.56-lng*.06],stock:[0,.045,.17],mag:[0,-.075,-.06],mg:v==='ar2'?[.2,0,.058,.092]:[.22,.055,.05,.085],mgx:v==='ar2'?[.32,0,.058,.092]:[.36,.1,.05,.085],sightY:.16}},
 smg(a,o){const v=o.v,F=v==='smg3'?GWOOD:GG1,sh=v==='smg2'?1:0;
  cbox(a,0,-.06,-.02+sh*.04,.07,.13,.38-sh*.08,GG2,.014);box(a,.036,.02,-.04,.002,.03,.1,GK);for(let k=0;k<4;k++)box(a,.036,-.03,-.16-k*.03+sh*.06,.002,.04,.012,GK);
  railTop(a,.07,-.24+sh*.08,.14);cbox(a,0,-.04,-.31+sh*.06,.06,.09,.2-sh*.06,F,.014);
  let mz=-.52+sh*.08;if(v==='smg3'){gcyl(a,[0,.01,-.4],[0,.01,-.66],.034,GK);for(let k=0;k<4;k++)gcyl(a,[0,.01,-.44-k*.055],[0,.01,-.45-k*.055],.0355,GG2);mz=-.66}else gcyl(a,[0,.01,-.4+sh*.06],[0,.01,mz],.018,GG1);
  if(!o.noStock&&!sh){for(const y of[.03,-.05])gcyl(a,[0,y,.17],[0,y,.38],.01,GG1);cbox(a,0,-.1,.38,.05,.16,.02,GK,.006)}if(sh&&!o.noStock){cbox(a,0,-.1,.19,.04,.1,.04,GG1,.008)}
  beam(a,[0,-.08,.07],[0,-.22,.11],.05,GG1,.046);tguard(a,-.06,-.07,.04,GG1);
  if(!o.noSight)reddot(a,.082,-.02);
  return{muzzle:[0,.01,mz],rail:[.082,-.06],railF:-.2+sh*.08,under:[0,-.04,-.33+sh*.06],side:[.032,-.005,-.32+sh*.06],stock:[0,0,.17],mag:[0,-.06,-.16],mg:sh?[.3,0,.036,.05]:[.24,0,.042,.06],mgx:sh?[.42,0,.036,.05]:[.36,0,.042,.06],sightY:.144}},
 sg(a,o){const v=o.v,F=v==='sg2'?GG1:GWOOD;
  if(v==='sg3'){for(const sx of[-1,1])gcyl(a,[sx*.024,.03,-.08],[sx*.024,.03,-.78],.023,GG1);cbox(a,0,.0,-.42,.09,.03,.5,F,.01);cbox(a,0,-.02,0,.08,.1,.2,GK,.014);box(a,0,.055,-.78,.006,.01,.006,GSTEEL)}
  else{cbox(a,0,-.03,0,.075,.1,.3,v==='sg2'?GG2:GK,.016);gcyl(a,[0,.05,-.12],[0,.05,-.82],.022,GG1);gcyl(a,[0,.0,-.12],[0,.0,-.72],.018,GG1);box(a,0,.073,-.8,.006,.012,.006,GSTEEL);
   cbox(a,0,-.025,-.42,.072,.07,.22,F,.018);for(let k=0;k<5;k++)box(a,0,-.027,-.34-k*.04,.076,.074,.008,F.map(c=>c*.65));box(a,.038,.02,-.02,.002,.04,.12,GK);railTop(a,.07,-.14,.12)}
  if(!o.noStock){cbox(a,0,-.06,.24,.064,.13,.24,F,.016);cbox(a,0,-.075,.365,.07,.155,.02,GK,.006)}
  beam(a,[0,-.03,.12],[0,-.17,.16],.052,F,.048);tguard(a,-.03,-.03,.09,GG1);if(!o.noSight){for(const sx of[-1,1])box(a,sx*.012,.07,.02,.008,.035,.02,GK);box(a,0,.09,-.8,.008,.012,.008,[2.2,1.8,.6]);box(a,0,.072,-.8,.012,.02,.012,GK)}
  return{muzzle:[0,v==='sg3'?.03:.05,-.82],rail:v==='sg3'?null:[.082,-.02],railF:-.72,under:[0,v==='sg3'?0:-.025,-.44],side:[.04,.02,-.3],stock:[0,0,.13],mag:v==='sg2'?[0,-.03,-.06]:null,mg:[.14,0,.06,.09],mgx:[.24,0,.06,.09],sightY:.1}},
 dmr(a,o){const v=o.v,F=v==='snp2'?GOD:v==='dmr2'?GTAN:GWOOD,big=v==='snp2'?1:0;
  cbox(a,0,-.03,-.05,.07+big*.01,.1+big*.01,.42,GG2,.014);cbox(a,0,-.02,-.44-big*.06,.076,.085,.36+big*.1,F,.02);const bz=-.98-big*.12;gcyl(a,[0,.03,-.6],[0,.03,bz],.017+big*.004,GG1);
  if(big){cbox(a,0,.0,bz-.06,.07,.065,.12,GK,.012);for(const sx of[-1,1])box(a,sx*.036,.012,bz-.06,.006,.04,.07,GG2);for(const sx of[-1,1])beam(a,[sx*.02,-.02,-.66],[sx*.12,-.3,-.7],.02,GK)}else cbox(a,0,.01,bz,.05,.05,.08,GK,.01);
  cbox(a,0,.065,-.1,.03,.012,.4,GG1,.004);if(v!=='dmr2'){box(a,.045,.04,.06,.05,.012,.012,GSTEEL);gcyl(a,[.07,.045,.06],[.07,.045,.08],.012,GSTEEL)}
  if(!o.noStock){cbox(a,0,-.06,.3,.06,.13,.32,F,.016);cbox(a,0,.06,.24,.05,.03,.16,F,.01);cbox(a,0,-.08,.465,.068,.17,.02,GK,.006)}
  beam(a,[0,-.05,.1],[0,-.18,.14],.05,F,.048);tguard(a,-.03,-.03,.07,F);
  if(!o.noSight){for(const z of[-.16,.04])cbox(a,0,.077,z,.03,.04,.026,GK,.006);gcyl(a,[0,.145,.14],[0,.145,-.26],.026,GG1);gcyl(a,[0,.145,-.24],[0,.145,-.32],.036,GG1);gcyl(a,[0,.145,.12],[0,.145,.2],.032,GG1);box(a,0,.111,-.32,.06,.066,.002,GGLASS);gcyl(a,[0,.17,-.06],[0,.18,-.06],.012,GG2)}
  return{muzzle:[0,.03,bz-(big?.12:.04)],rail:[.077,-.1],railF:-.62-big*.1,under:[0,-.02,-.5-big*.05],side:[.04,.02,-.5],stock:[0,0,.16],mag:[0,-.03,-.06],mg:big?[.14,0,.07,.11]:[.1,0,.05,.08],mgx:big?[.22,0,.07,.11]:[.17,0,.05,.08],sightY:.145}},
 pis(a,o){const v=o.v;
  if(v==='rev'){gcyl(a,[0,.03,-.06],[0,.03,-.24],.016,GG2);cbox(a,0,.045,-.15,.02,.01,.18,GG2,.004);gcyl(a,[0,.02,-.06],[0,.02,.02],.042,[.3,.3,.31]);for(let k=0;k<6;k++){const an=k/6*6.283;box(a,Math.cos(an)*.036,.02+Math.sin(an)*.036-.006,-.02,.012,.012,.085,GG1)}cbox(a,0,.0,.06,.04,.05,.08,GG2,.01);box(a,0,.06,.08,.012,.02,.02,GG1)}
  else if(v==='shorty'){for(const sx of[-1,1])gcyl(a,[sx*.02,.03,0],[sx*.02,.03,-.26],.02,GG1);cbox(a,0,.0,-.12,.07,.02,.2,GWOOD,.008);cbox(a,0,-.01,.05,.07,.08,.1,GK,.012)}
  else{cbox(a,0,.0,-.04,.044,.05,.22,v==='bpis'?[.3,.29,.27]:GG2,.01);for(let k=0;k<6;k++)box(a,.023,.012,.04-k*.012,.002,.03,.004,GK);cbox(a,0,-.025,-.04,.04,.03,.2,GG1,.006);box(a,0,.05,-.14,.006,.012,.008,GK);box(a,0,.05,.05,.02,.012,.008,GK);gcyl(a,[0,.025,-.15],[0,.025,-.16],.009,GK);
   if(v==='mpis'){cbox(a,0,.0,-.17,.04,.04,.06,GG1,.008);for(let k=0;k<2;k++)box(a,0,.04,-.16-k*.02,.012,.006,.008,GK)}if(v==='bpis')box(a,.024,.03,-.04,.004,.008,.16,[.55,.45,.2])}
  const G=v==='shorty'?GWOOD:v==='rev'?GWOOD:GG1;beam(a,[0,-.02,.05],[0,-.15,.08],.046,G,.044);box(a,0,-.072,-.035,.01,.008,.07,GG1);box(a,0,-.072,-.07,.01,.05,.01,GG1);beam(a,[0,-.025,-.01],[0,-.055,-.02],.008,GSTEEL);
  if(v==='rev'){box(a,0,.055,-.235,.006,.014,.01,GK);box(a,0,.06,.06,.024,.012,.01,GK)}if(v==='shorty'){box(a,0,.053,-.25,.008,.01,.008,GSTEEL);box(a,0,.05,.0,.02,.012,.012,GK)}
  return{muzzle:[0,.025,v==='rev'?-.25:v==='shorty'?-.27:v==='mpis'?-.2:-.16],mag:v==='rev'||v==='shorty'?null:[0,-.03,.07],mg:v==='mpis'?[.24,0,.034,.05]:[.15,0,.034,.048],magTilt:1,sightY:v==='rev'?.068:v==='shorty'?.064:.064}}};
/* attachments, built around their own mount point */

/* ---- new weapons ---- */
GUNB.lmg=function(a,o){const v=o.v,F=v==='lmg2'?GTAN:GOD,K2=[.19,.19,.2];
  cbox(a,0,-.05,.0,.09,.11,.42,GG2,.016);cbox(a,0,.06,-.02,.088,.05,.3,K2,.014);box(a,0,.11,-.02,.07,.008,.26,GG1);for(let k=0;k<3;k++)box(a,.045,.07,-.1+k*.06,.004,.025,.03,GK);box(a,-.046,.0,-.04,.006,.05,.1,GK);
  cbox(a,0,-.03,-.42,.1,.1,.42,F,.024);for(let k=0;k<5;k++)for(const sx of[-1,1])box(a,sx*.051,.0,-.27-k*.065,.004,.045,.035,F.map(c=>c*.45));
  railTop(a,.11,-.6,-.12);gcyl(a,[0,.03,-.62],[0,.03,-1.05],.022,GG1);for(let k=0;k<6;k++)gcyl(a,[0,.03,-.66-k*.06],[0,.03,-.68-k*.06],.03,GK);cbox(a,0,.004,-1.08,.05,.05,.07,GK,.012);
  for(const sx of[-1,1]){beam(a,[sx*.03,-.04,-.66],[sx*.04,-.06,-.92],.016,GK);box(a,sx*.04,-.075,-.93,.02,.02,.03,GK)}
  beam(a,[-.044,.07,-.1],[-.07,.075,-.12],.018,GG1);beam(a,[-.07,.075,-.12],[-.07,.075,-.32],.018,GG1);beam(a,[-.07,.075,-.32],[-.044,.07,-.34],.018,GG1);
  if(!o.noStock){cbox(a,0,-.07,.32,.07,.15,.24,F,.02);cbox(a,0,.05,.3,.05,.035,.16,F,.01);cbox(a,0,-.085,.445,.075,.18,.02,GK,.006)}
  beam(a,[0,-.07,.13],[0,-.22,.17],.056,F,.05);tguard(a,-.05,-.0,.1);if(!o.noSight){box(a,0,.118,.12,.03,.03,.012,GK);box(a,0,.118,-.55,.012,.03,.012,GK)}
  return{muzzle:[0,.03,-1.11],rail:[.11,-.36],railF:-.55,under:[0,-.03,-.5],side:[.052,0,-.5],stock:[0,0,.2],mag:[-.0,-.06,-.04],drum:v==='lmg2',mg:[.16,0,.075,.12],mgx:[.22,0,.085,.13],sightY:.142}};
function akParts(a,o){const W=GWOOD,M=[.2,.2,.21];
  cbox(a,0,-.03,.02,.07,.09,.32,M,.012);box(a,.036,.02,-.02,.002,.03,.12,GK);beam(a,[.036,.035,.08],[.05,.035,.09],.012,GG2);box(a,0,.062,.0,.06,.01,.28,M);
  cbox(a,0,-.025,-.27,.08,.075,.26,W,.02);cbox(a,0,.055,-.27,.05,.035,.22,W,.012);gcyl(a,[0,.075,-.38],[0,.075,-.6],.014,M);gcyl(a,[0,.03,-.4],[0,.03,-.86],.016,GG1);
  box(a,0,.05,-.6,.03,.035,.03,M);cbox(a,0,.02,-.88,.034,.03,.06,GK,.006);if(!o.noSight){box(a,0,.07,-.84,.006,.035,.006,GK);box(a,0,.075,-.15,.03,.016,.06,GK)}
  if(!o.noStock){cbox(a,0,-.07,.31,.06,.12,.28,W,.016);cbox(a,0,-.09,.455,.064,.15,.02,GK,.006)}
  beam(a,[0,-.03,.12],[0,-.18,.16],.05,W,.046);tguard(a,-.03,-.03,.08,M)}
const _ar=GUNB.ar;GUNB.ar=function(a,o){if(o.v==='ar4'){akParts(a,o);return{muzzle:[0,.02,-.91],rail:[.068,-.12],railF:-.38,under:[0,-.025,-.42],side:[.042,.02,-.4],stock:[0,0,.17],mag:[0,-.03,-.08],mg:[.24,.09,.05,.08],mgx:[.38,.17,.05,.08],sightY:.088}}return _ar(a,o)};
const _smg=GUNB.smg;GUNB.smg=function(a,o){if(o.v!=='smg4')return _smg(a,o);const B=[.22,.22,.23],T=[.3,.3,.32];
  cbox(a,0,-.08,.02,.07,.15,.46,B,.03);cbox(a,0,.07,-.02,.064,.04,.38,T,.012);box(a,0,.11,-.02,.05,.008,.34,GG1);box(a,.035,.09,-.02,.002,.025,.3,GGLASS.map(c=>c*.6));
  cbox(a,0,-.06,-.28,.064,.09,.12,B,.02);beam(a,[0,-.02,-.34],[0,-.08,-.4],.05,B,.04);gcyl(a,[0,.0,-.34],[0,.0,-.46],.016,GG1);beam(a,[0,-.12,-.25],[0,-.16,-.22],.03,B);beam(a,[0,-.16,-.22],[0,-.14,-.1],.03,B);box(a,0,-.06,.15,.074,.04,.06,GK);cbox(a,0,-.15,-.12,.05,.08,.06,B,.012);beam(a,[0,-.09,-.08],[0,-.2,-.04],.044,GG1,.04);
  box(a,0,-.1,.27,.072,.14,.02,GK);if(!o.noSight)reddot(a,.115,-.08);
  return{muzzle:[0,.0,-.46],rail:[.115,-.12],railF:-.3,under:[0,-.06,-.32],side:[.034,-.02,-.3],stock:null,mag:null,sightY:.177}};
GUNB.rpg=function(a,o){const T=[.3,.33,.24],B=[.16,.16,.17];
  gcyl(a,[0,.02,.42],[0,.02,-.55],.05,T);gcyl(a,[0,.02,-.55],[0,.02,-.62],.058,B);gcyl(a,[0,.02,.42],[0,.02,.5],.06,B);for(const z of[-.3,.1])gcyl(a,[0,.02,z],[0,.02,z-.03],.054,B);
  cbox(a,0,.07,-.12,.03,.05,.1,B,.008);box(a,.035,.09,-.12,.03,.05,.06,B);box(a,.05,.1,-.15,.004,.03,.002,GGLASS);
  beam(a,[0,-.03,.0],[0,-.17,.04],.046,B,.042);beam(a,[0,-.03,-.25],[0,-.16,-.27],.04,B);tguard(a,-.03,-.04,.03,B);
  ncyl(a,[0,.02,-.6],[0,.02,-.68],.03,.03,[.3,.3,.27],10);ncyl(a,[0,.02,-.68],[0,.02,-.76],.03,.065,[.35,.38,.3],12);ncyl(a,[0,.02,-.76],[0,.02,-.84],.065,.065,[.35,.38,.3],12);ncyl(a,[0,.02,-.84],[0,.02,-.98],.065,.006,[.35,.38,.3],12);for(let i=0;i<4;i++){const an=i/4*6.283+.78;box(a,Math.cos(an)*.04,.02+Math.sin(an)*.04-.004,-.64,.008,.008,.06,[.25,.25,.22])}
  return{muzzle:[0,.02,-.62],sightY:.125,rocket:[0,.02,-.62]}};
GUNB.xbow=function(a,o){const W=[.22,.2,.19],L=[.12,.12,.13];
  cbox(a,0,-.02,-.12,.05,.07,.62,W,.014);cbox(a,0,.05,-.2,.03,.012,.5,GG1,.004);
  cbox(a,0,.0,-.44,.09,.06,.06,L,.012);for(const sx of[-1,1]){beam(a,[sx*.04,.04,-.44],[sx*.2,.045,-.4],.034,L,.026);beam(a,[sx*.2,.045,-.4],[sx*.3,.05,-.3],.026,L,.018);ncyl(a,[sx*.3,.035,-.3],[sx*.3,.07,-.3],.022,.022,GG2,10);beam(a,[sx*.3,.055,-.3],[0,.065,-.08],.005,[.85,.85,.8])}
  beam(a,[0,.07,-.08],[0,.07,-.5],.01,[.75,.4,.2]);beam(a,[0,.07,-.5],[0,.07,-.56],.012,GSTEEL);
  if(!o.noStock){cbox(a,0,-.08,.3,.05,.13,.24,W,.016);cbox(a,0,-.1,.43,.06,.15,.02,GK,.006)}
  beam(a,[0,-.03,.12],[0,-.17,.16],.048,W,.044);tguard(a,-.02,-.0,.1,W);
  if(!o.noSight){for(const z of[-.16,.02])cbox(a,0,.062,z,.026,.03,.022,GK,.006);gcyl(a,[0,.12,.08],[0,.12,-.24],.022,GG1);gcyl(a,[0,.12,-.22],[0,.12,-.3],.03,GG1);box(a,0,.093,-.3,.05,.054,.002,GGLASS)}
  return{muzzle:[0,.07,-.56],rail:[.062,-.08],under:[0,-.02,-.3],side:[.03,.0,-.3],stock:[0,0,.18],sightY:.12}};
const ATT2={
 supp:a=>{gcyl(a,[0,0,.0],[0,0,-.26],.032,GG1);for(let k=0;k<3;k++)gcyl(a,[0,0,-.02-k*.1],[0,0,-.03-k*.1],.0335,GK);gcyl(a,[0,0,-.26],[0,0,-.27],.024,GK)},
 comp:a=>{cbox(a,0,-.022,-.045,.044,.044,.09,GG2,.01);for(let k=0;k<3;k++)box(a,0,.015,-.015-k*.025,.02,.008,.012,GK)},
 brake:a=>{cbox(a,0,-.028,-.06,.07,.056,.12,GG2,.014);for(let k=0;k<2;k++)for(const sx of[-1,1])box(a,sx*.036,-.018,-.03-k*.05,.004,.036,.026,GK)},
 grip:a=>{box(a,0,-.012,0,.05,.012,.07,GG2);cbox(a,0,-.13,0,.038,.12,.042,GG1,.01,'y');for(let k=0;k<3;k++)box(a,0,-.1+k*.03,-.022,.03,.008,.003,GK);cbox(a,0,-.142,0,.046,.016,.05,GK,.006,'y')},
 angled:a=>{box(a,0,-.012,0,.05,.012,.11,GG2);beam(a,[0,-.01,.05],[0,-.07,-.04],.04,GG1)},
 tac:a=>{cbox(a,.016,-.024,0,.032,.048,.1,GK,.008);box(a,.016,-.002,-.051,.016,.016,.003,GRED);box(a,0,-.02,0,.012,.03,.04,GG2)},
 /* optics: origin on top of the rail */
 reflex:a=>{const F=[.2,.2,.21];cbox(a,0,0,.0,.05,.012,.08,GG1,.004);box(a,0,.012,.026,.03,.016,.022,F);box(a,0,.012,-.026,.084,.01,.014,F);for(const s of[-1,1])beam(a,[s*.041,.012,-.026],[s*.04,.084,-.014],.008,F);beam(a,[-.04,.084,-.014],[0,.096,-.012],.008,F);beam(a,[.04,.084,-.014],[0,.096,-.012],.008,F);box(a,.024,.01,.0,.006,.01,.02,GG2)},
 holo:a=>{const F=[.17,.17,.18];cbox(a,0,0,0,.05,.014,.1,GG1,.004);cbox(a,0,.014,.03,.07,.028,.045,F,.008);box(a,0,.014,-.012,.084,.016,.04,F);const cy=.064,hw=.04,hh=.034,t=.011;for(const zz of[-.03]){box(a,-hw-t/2,.026,zz,t,cy+hh+t-.026,.05,F);box(a,hw+t/2,.026,zz,t,cy+hh+t-.026,.05,F);box(a,0,cy+hh,zz,hw*2+t*2,t,.05,F);box(a,0,cy+hh+t,zz+.005,hw*2+t*2-.01,.005,.04,GG2)}for(const s of[-1,1])box(a,s*.037,.02,.035,.004,.012,.012,GG2)},
 scope3:a=>{const B=[.17,.17,.18];cbox(a,0,0,0,.04,.026,.11,B,.006);gcyl(a,[0,.068,.09],[0,.068,-.11],.024,GG1);gcyl(a,[0,.068,-.1],[0,.068,-.16],.034,GG1);gcyl(a,[0,.068,.08],[0,.068,.13],.03,GG1);cbox(a,0,.088,-.01,.03,.012,.07,B,.004);box(a,0,.1,-.01,.006,.006,.05,[.2,1.6,.4]);box(a,0,.04,-.163,.05,.05,.002,GGLASS)},
 ironR:a=>{const R=[.75,.12,.1],G=[.3,2.2,.5];cbox(a,0,0,0,.036,.014,.04,GG1,.004);for(const s of[-1,1]){box(a,s*.019,.014,0,.01,.05,.024,R);box(a,s*.019,.044,-.012,.006,.012,.002,G)}gcyl(a,[0,.045,-.004],[0,.045,.004],.012,R)},
 ironF:a=>{const R=[.75,.12,.1],G=[.3,2.2,.5];cbox(a,0,0,0,.03,.014,.03,GG1,.004);for(const s of[-1,1]){beam(a,[s*.016,.014,0],[s*.02,.06,0],.008,R)}box(a,0,.014,0,.006,.031,.01,R);box(a,0,.042,.006,.004,.006,.002,G)},
 scope4:a=>{for(const z of[-.08,.04])cbox(a,0,0,z,.03,.045,.028,GK,.006);gcyl(a,[0,.075,.12],[0,.075,-.2],.026,GG1);gcyl(a,[0,.075,-.18],[0,.075,-.28],.037,GG1);gcyl(a,[0,.075,.1],[0,.075,.18],.033,GG1);gcyl(a,[0,.105,-.04],[0,.115,-.04],.012,GG2);gcyl(a,[.026,.075,-.04],[.04,.075,-.04],.012,GG2);box(a,0,.04,-.282,.062,.07,.002,GGLASS)},
 light:a=>{beam(a,[0,0,0],[0,0,.1],.03,GG1);cbox(a,0,-.05,.12,.05,.08,.16,GTAN,.014);cbox(a,0,-.06,.205,.06,.11,.012,GK,.004)},
 heavy:a=>{gcyl(a,[0,0,0],[0,0,.1],.02,GG1);cbox(a,0,-.08,.14,.064,.13,.2,GG1,.018);cbox(a,0,.03,.12,.05,.035,.14,GG1,.01);cbox(a,0,-.09,.245,.07,.16,.02,GK,.006)}};
const ATT2_OFF={scope4:[0,0,0]};
const GUNM={},GMESH={},ATTM2={};
const gunOpts=id=>({v:id,base:BASE(id)});
function gunBuild(id,noSight,noStock){const a=[];const m=GUNB[BASE(id)](a,{v:id,noSight,noStock});return{a,m}}
/* meshes for every gun: full, without sight (an optic replaces it), without stock (a stock attachment replaces it), and both */
function buildGuns2(){for(const id in WEP){if(id==='kn')continue;const B=BASE(id);if(!GUNB[B])continue;
    const r=gunBuild(id,false,false);GUNM[id]=r.m;GMESH[id]={g:mkVBO(r.a)};
    for(const[k,ns,nk]of[['s',1,0],['k',0,1],['sk',1,1]])GMESH[id][k]=mkVBO(gunBuild(id,!!ns,!!nk).a);
    const m=r.m;if(m.mag){for(const[k,spec]of[['m',m.mg],['mx',m.mgx||m.mg]]){const b=[];if(m.drum){const rr=k==='mx'?.11:.09;ncyl(b,[-.045,-.02-rr,-.04],[.045,-.02-rr,-.04],rr,rr,GG1,16);ncyl(b,[-.047,-.02-rr,-.04],[.047,-.02-rr,-.04],.035,.035,GG2,10);box(b,0,-.03,-.04,.05,.04,.06,GG1)}else curvedMag(b,spec[0],spec[1],spec[2],spec[3],GG1,spec[1]?14:3);
        const out=[],tilt=m.magTilt?-.22:0,ct=Math.cos(tilt),st=Math.sin(tilt);for(let i=0;i<b.length;i+=10){const y=b[i+1],z=b[i+2],ny=b[i+4],nz=b[i+5];out.push(b[i]+m.mag[0],y*ct-z*st+m.mag[1],y*st+z*ct+m.mag[2],b[i+3],ny*ct-nz*st,ny*st+nz*ct,b[i+6],b[i+7],b[i+8],b[i+9])}
        GMESH[id][k]=mkVBO(out)}}
    /* bounding box for previews */
    let zf=0,zb=0,yt=-1;for(let i=0;i<r.a.length;i+=10){zf=Math.min(zf,r.a[i+2]);zb=Math.max(zb,r.a[i+2]);if(r.a[i+2]<0&&r.a[i+2]>-.45)yt=Math.max(yt,r.a[i+1])}(window.GBB=window.GBB||{})[id]={zf,zb,yt,ym:m.muzzle?m.muzzle[1]:.02};
    M['g_'+id]=GMESH[id].g;M['m_'+id]=GMESH[id].m||null;
    if(typeof SIGHT!=='undefined'&&SIGHT[B])SIGHT[id]=Object.assign({},SIGHT[id]||SIGHT[B],{y:m.sightY})}
  for(const k in ATT2){const b=[];ATT2[k](b);ATTM2[k]=mkVBO(b)}}
const attOn=(c,slot)=>c&&c.att&&c.att[slot]&&attOk(c.id,slot,c.att[slot])?c.att[slot]:null;
/* the right gun mesh for a weapon with its attachments */
function gunMeshFor(c){const G=GMESH[c.id];if(!G)return M['g_'+c.id];const s=attOn(c,'optic')?'s':'',k=attOn(c,'stock')?'k':'';return G[s+k]||G.g}
function magMeshFor(c){const G=GMESH[c.id];if(!G)return M['m_'+c.id];return attOn(c,'mag')==='ext'&&G.mx?G.mx:G.m||null}
function drawAtts(c,gm){if(!c||!c.att||WEP[c.id].melee)return;const m=GUNM[c.id];if(!m)return;gl.uniform3fv(U.uTint,[1,1,1]);
  const at=(k,p)=>{if(!p||!ATTM2[k])return;gl.uniformMatrix4fv(U.uM,false,mul(gm,modelM(p[0],p[1],p[2],0,0)));draw(ATTM2[k])};
  const mz=attOn(c,'muzzle');if(mz)at(mz,m.muzzle);const u=attOn(c,'under');if(u)at(u,m.under);{const lz=attOn(c,'laser');if(lz)at(lz,m.side)}
  const op=attOn(c,'optic');if(op&&m.rail){if(op==='iron'){at('ironR',[0,m.rail[0],m.rail[1]+.2]);at('ironF',[0,m.rail[0],m.railF])}else at(op,[0,m.rail[0],m.rail[1]+(op==='reflex'?.05:0)])}const st=attOn(c,'stock');if(st)at(st,m.stock)}
/* where the muzzle ends, including a muzzle device */
function muzzleZ(c){const m=GUNM[c.id];if(!m||!m.muzzle)return-.7;const d=attOn(c,'muzzle');return m.muzzle[2]-(d==='supp'?.27:d==='hbar'?.24:d==='brake'?.12:d==='flash'?.1:d==='comp'?.09:0)}
const OPTIC_SIGHT={iron:[.045,0,0],reflex:[.052,0,'dot'],holo:[.064,0,'holo'],scope3:[.068,1,'acog'],scope4:[.075,1,'cross']};
function sightOfW(c){const op=c&&attOn(c,'optic');if(op){const m=GUNM[c.id],q=OPTIC_SIGHT[op]||OPTIC_SIGHT.scope4;return{y:(m&&m.rail?m.rail[0]:.09)+q[0],ret:q[2],scope:q[1]}}
  const s=sightOf(c?c.id:'ar');if(!c)return s;const B=BASE(c.id);return Object.assign({},s,{ret:(B==='dmr'||B==='xbow')?'snp':(B==='ar'||B==='smg')?'dot':0})}
/* scope style: zoomed picture in the lens (pip) or the whole screen zoomed (full) */
const pipMode=()=>state==='play'&&me&&!me.dead&&(S.scopeMode||'pip')==='pip'&&sightW(curW(me)).scope;
function pipState(fov){if(!pipMode()||adsK<.82||streakView())return null;const W=WS(curW(me)),base=S.fov*Math.PI/180;return{r:.34,fov:base/W.zoom}}
/* reticles drawn over the sight window or lens */
function drawReticle(g,kind,cx,cy,s,a){g.save();g.globalAlpha=a;const red='rgba(255,45,35,.95)';g.shadowColor='rgba(255,40,30,.8)';g.shadowBlur=s*.6;g.fillStyle=red;g.strokeStyle=red;
  if(kind==='dot'){g.beginPath();g.arc(cx,cy,s*.32,0,6.283);g.fill()}
  else if(kind==='holo'){const gr='rgba(70,255,110,.95)';g.fillStyle=gr;g.strokeStyle=gr;g.shadowColor='rgba(60,255,100,.8)';g.lineWidth=s*.15;g.beginPath();g.arc(cx,cy,s*1.45,0,6.283);g.stroke();g.beginPath();g.arc(cx,cy,s*.22,0,6.283);g.fill();for(let k=0;k<4;k++){const an=k*1.5708,c1=Math.cos(an),s1=Math.sin(an);g.beginPath();g.moveTo(cx+c1*s*1.45,cy+s1*s*1.45);g.lineTo(cx+c1*s*1.8,cy+s1*s*1.8);g.stroke()}}
  else if(kind==='acog'){g.lineWidth=s*.16;g.beginPath();g.moveTo(cx-s*6,cy);g.lineTo(cx-s*1.2,cy);g.moveTo(cx+s*1.2,cy);g.lineTo(cx+s*6,cy);g.moveTo(cx,cy+s*1.2);g.lineTo(cx,cy+s*5);g.stroke();g.beginPath();g.moveTo(cx-s*.9,cy+s*1.1);g.lineTo(cx,cy);g.lineTo(cx+s*.9,cy+s*1.1);g.stroke();g.beginPath();g.arc(cx,cy,s*.22,0,6.283);g.fill();
    g.fillStyle='rgba(255,170,40,.9)';g.shadowColor='rgba(255,170,40,.6)';for(const sx of[-1,1]){g.beginPath();g.moveTo(cx+sx*s*9,cy-s*.9);g.lineTo(cx+sx*s*8,cy);g.lineTo(cx+sx*s*9,cy+s*.9);g.lineWidth=s*.2;g.strokeStyle='rgba(255,170,40,.9)';g.stroke()}}
  else{g.shadowBlur=0;g.fillStyle='rgba(10,10,10,.95)';const lw=Math.max(1,s*.14),R=s*14;g.fillRect(cx-R,cy-lw/2,R*2,lw);g.fillRect(cx-lw/2,cy-R,lw,R*2);const pw=lw*3.5,gap=R*.3;g.fillRect(cx-R,cy-pw/2,R-gap,pw);g.fillRect(cx+gap,cy-pw/2,R-gap,pw);g.fillRect(cx-pw/2,cy+gap,pw,R-gap);
    if(kind==='snp')for(let k=1;k<=4;k++){g.fillRect(cx-s*.5,cy+k*R*.065-lw/2,s,lw);g.fillRect(cx+k*R*.065-lw/2,cy-s*.5,lw,s)}g.fillStyle=red;g.shadowBlur=s*.4;g.beginPath();g.arc(cx,cy,Math.max(1.5,s*.18),0,6.283);g.fill()}
  g.restore()}

