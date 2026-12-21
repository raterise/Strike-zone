/* ================= SALTWORKS on Ultra: what gets drawn =================
   genSaltworks (c21) lays out the colliders, spawns and lights exactly as on every other preset and then, on Ultra only,
   hands over to swUltra for the visible geometry. Nothing here touches COLL, SPAWNS or LIGHTS.
   Only the south half (z >= 0) is modelled; swMirror copies it across z = 0, so the two sides cannot differ.
   Anything taller than a kerb fills the same box as the collider it stands for, so cover looks as big as it is.
   Materials 70+ are Saltworks' own (b_engine.js); .5 grey as a colour means "the texture's own colour". */
const SWM={ground:70,salt:71,tin:72,steel:73,plate:74,brick:75,conc:76,wood:78,woodV:79,sack:80,belt:81,tank:82,limed:83,zinc:84,paint:85,far:86};
const SWN=[.5,.5,.5],SWI=[.45,.45,.45],SWZ=[.36,.365,.355],SWP={green:[.30,.345,.30],cream:[.52,.49,.41],blue:[.27,.33,.36],red:[.40,.17,.12],yel:[.60,.47,.17],grey:[.40,.41,.39],dark:[.085,.08,.075]};
/* decals: own sheet (tex/decals_salt.png, tools/tex/gen_decals_salt.py) on the decal unit while this map is up */
const SWD={t:null,want:false,R:{co:[0,0,2048,256],silo:[0,256,1024,256],pump:[1024,256,1024,256],brine:[0,512,1024,256],keep:[1024,512,1024,256],deep:[0,768,1024,256],load:[1024,768,1024,256],n1:[0,1024,256,256],n2:[256,1024,256,256],volt:[512,1024,256,256],haz:[768,1024,1024,128],grade:[768,1152,1024,128],gauge:[0,1280,128,512],plate:[256,1280,512,256]}};
function swDecBind(t){if(!t)return;gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);gl.activeTexture(gl.TEXTURE0)}
function swDecLoad(){if(SWD.t){swDecBind(SWD.t);return}if(SWD.want)return;SWD.want=true;const img=new Image();img.onerror=()=>{SWD.want=false};img.onload=()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,gl.LUMINANCE,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);SWD.t=t;gl.bindTexture(gl.TEXTURE_2D,MAPID==='saltworks'?t:UDEC.t);gl.activeTexture(gl.TEXTURE0)};img.src='tex/decals_salt.png'}
/* the shared Ultra decal sheet goes back on its unit when a map that uses it loads */
{const u0=uDecLoad;uDecLoad=function(){u0();swDecBind(UDEC.t)}}

/* ---------- builders ---------- */
const swB=(a,x0,y0,z0,x1,y1,z1,c,m,skip,ct)=>uBox(a,Math.min(x0,x1),Math.min(y0,y1),Math.min(z0,z1),Math.max(x0,x1),Math.max(y0,y1),Math.max(z0,z1),c||SWN,m,skip,ct);
/* one triangle with its own normal per corner, wound to face them */
function swTri(a,P,N,c,m){let[p,q,r]=P,[np,nq,nr]=N;const e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],f=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],g=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];
  if(Math.hypot(...g)<1e-9)return;if(g[0]*(np[0]+nq[0]+nr[0])+g[1]*(np[1]+nq[1]+nr[1])+g[2]*(np[2]+nq[2]+nr[2])<0){[q,r]=[r,q];[nq,nr]=[nr,nq]}
  for(const[v,n]of[[p,np],[q,nq],[r,nr]])a.push(v[0],v[1],v[2],n[0],n[1],n[2],c[0],c[1],c[2],m)}
/* a box with worn, rounded arrises (b = chamfer); the foot stays square on the ground */
function swBev(a,x0,y0,z0,x1,y1,z1,b,c,m,open){c=c||SWN;const C=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],H=[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],bt=open?0:b;
  const V=(k,s)=>{const p=[0,0,0];for(let j=0;j<3;j++){const bb=j===k?0:(j===1&&s[1]<0?bt:b);p[j]=C[j]+s[j]*(H[j]-bb)}return p},NN=k=>s=>{const n=[0,0,0];n[k]=s[k];return n};
  for(let k=0;k<3;k++)for(const sk of[-1,1]){if(k===1&&sk<0&&open)continue;const[i,j]=[0,1,2].filter(q=>q!==k),S=(u,v)=>{const s=[0,0,0];s[k]=sk;s[i]=u;s[j]=v;return s},n=NN(k)(S(1,1)),Q=[S(-1,-1),S(1,-1),S(1,1),S(-1,1)].map(s=>V(k,s));swTri(a,[Q[0],Q[1],Q[2]],[n,n,n],c,m);swTri(a,[Q[0],Q[2],Q[3]],[n,n,n],c,m)}
  for(let k=0;k<3;k++)for(let l=k+1;l<3;l++){const j=3-k-l;for(const sk of[-1,1])for(const sl of[-1,1]){if(open&&(k===1&&sk<0||l===1&&sl<0))continue;const S=v=>{const s=[0,0,0];s[k]=sk;s[l]=sl;s[j]=v;return s},n0=NN(k)(S(1)),n1=NN(l)(S(1)),A=V(k,S(-1)),B=V(k,S(1)),D=V(l,S(-1)),E=V(l,S(1));swTri(a,[A,B,E],[n0,n0,n1],c,m);swTri(a,[A,E,D],[n0,n1,n1],c,m)}}
  for(const sx of[-1,1])for(const sy of open?[1]:[-1,1])for(const sz of[-1,1]){const s=[sx,sy,sz];swTri(a,[V(0,s),V(1,s),V(2,s)],[[sx,0,0],[0,sy,0],[0,0,sz]],c,m)}}
/* a smooth surface from a grid of points P(i,j), i 0..n, j 0..k; normals from neighbours, turned toward out(p) */
function swGrid(a,n,k,P,out,c,m){const G=[];for(let i=0;i<=n;i++){G.push([]);for(let j=0;j<=k;j++)G[i].push(P(i/n,j/k))}
  const NM=(i,j)=>{const u0=G[Math.max(0,i-1)][j],u1=G[Math.min(n,i+1)][j],v0=G[i][Math.max(0,j-1)],v1=G[i][Math.min(k,j+1)],u=u1.map((v,q)=>v-u0[q]),v=v1.map((w,q)=>w-v0[q]);let g=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const L=Math.hypot(...g);if(L<1e-9)return out(G[i][j]);g=g.map(w=>w/L);const o=out(G[i][j]);return g[0]*o[0]+g[1]*o[1]+g[2]*o[2]<0?g.map(w=>-w):g};
  const Nn=G.map((r,i)=>r.map((_,j)=>NM(i,j)));for(let i=0;i<n;i++)for(let j=0;j<k;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],p=q.map(([x,y])=>G[x][y]),t=q.map(([x,y])=>Nn[x][y]);swTri(a,[p[0],p[1],p[2]],[t[0],t[1],t[2]],c,m);swTri(a,[p[0],p[2],p[3]],[t[0],t[2],t[3]],c,m)}}
/* value noise for the modelled shapes */
const swH=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},swN=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(swH(i,j)*(1-u)+swH(i+1,j)*u)*(1-v)+(swH(i,j+1)*(1-u)+swH(i+1,j+1)*u)*v};
/* a rolled H-section post filling w x d (flanges across x) */
function swH2(a,x,z,y0,y1,w,d,c,m){const t=.028;swB(a,x-w/2,y0,z-d/2,x+w/2,y1,z-d/2+t,c,m,'b');swB(a,x-w/2,y0,z+d/2-t,x+w/2,y1,z+d/2,c,m,'b');swB(a,x-t/2,y0,z-d/2+t,x+t/2,y1,z+d/2-t,c,m,'bt')}
function swBolts(a,pts,ax,r,c){for(const p of pts){const q=p.map((v,i)=>v+ax[i]*.018);uCyl(a,p,q,r||.016,c||[.42,.42,.42],SWM.steel,6,true)}}
/* a pipe with flanged joints every so often */
/* a raised strip with splayed sides (ribs, piers, bands): thin square-cut returns turned into broken black lines at a distance.
   o = centre of the foot on the wall, d = along it, n = out of the wall; len along, half-width w at the foot, p proud */
function swRib(a,o,d,n,len,w,p,c,m){const s=[d[1]*n[2]-d[2]*n[1],d[2]*n[0]-d[0]*n[2],d[0]*n[1]-d[1]*n[0]],b=Math.min(p*1.1,w*.7),P=(u,v,q)=>o.map((e,i)=>e+d[i]*u*len/2+s[i]*v+n[i]*q),sm=(x,y)=>x.map((e,i)=>e*.75+y[i]);
  uFace(a,P(-1,-w+b,p),P(1,-w+b,p),P(1,w-b,p),P(-1,w-b,p),n,c||SWN,m);for(const k of[-1,1])uFace(a,P(-1,k*w,0),P(1,k*w,0),P(1,k*(w-b),p),P(-1,k*(w-b),p),sm(s.map(v=>v*k),n),c||SWN,m);for(const k of[-1,1]){const u=1-0*b;swTri(a,[P(k*u,-w,0),P(k*u,w,0),P(k*u,w-b,p)],Array(3).fill(d.map(v=>v*k)),c||SWN,m);swTri(a,[P(k*u,-w,0),P(k*u,w-b,p),P(k*u,-w+b,p)],Array(3).fill(d.map(v=>v*k)),c||SWN,m)}}
function swPipe(a,p,q,r,m,c,every){const L=Math.hypot(...p.map((v,i)=>q[i]-v)),d=p.map((v,i)=>(q[i]-v)/L);uCyl(a,p,q,r,c||SWN,m||SWM.steel,r>.12?16:10,true);const n=Math.max(1,Math.round(L/(every||3)));for(let i=0;i<=n;i++){const t=Math.min(L-.03,Math.max(.03,L*i/n)),A=p.map((v,k)=>v+d[k]*(t-.03)),B=p.map((v,k)=>v+d[k]*(t+.03));uCyl(a,A,B,r*1.42,c||SWN,m||SWM.steel,r>.12?16:10,true);
    if(r>.13){const up=Math.abs(d[1])<.9?[0,1,0]:[1,0,0],s=[d[1]*up[2]-d[2]*up[1],d[2]*up[0]-d[0]*up[2],d[0]*up[1]-d[1]*up[0]],w=[d[1]*s[2]-d[2]*s[1],d[2]*s[0]-d[0]*s[2],d[0]*s[1]-d[1]*s[0]];for(let k=0;k<8;k++){const an=k/8*6.283,o=s.map((v,j)=>(v*Math.cos(an)+w[j]*Math.sin(an))*r*1.22);uCyl(a,A.map((v,j)=>v+o[j]-d[j]*.022),B.map((v,j)=>v+o[j]+d[j]*.022),.017,[.4,.4,.4],SWM.steel,5,true)}}}}
/* a handwheel on a spindle: rim, spokes, hub. n = the way it faces */
function swWheel(a,o,n,r,c){const up=Math.abs(n[1])<.9?[0,1,0]:[1,0,0],s=[n[1]*up[2]-n[2]*up[1],n[2]*up[0]-n[0]*up[2],n[0]*up[1]-n[1]*up[0]],t=[n[1]*s[2]-n[2]*s[1],n[2]*s[0]-n[0]*s[2],n[0]*s[1]-n[1]*s[0]],P=an=>o.map((v,i)=>v+(s[i]*Math.cos(an)+t[i]*Math.sin(an))*r);
  for(let k=0;k<16;k++)uCyl(a,P(k/16*6.283),P((k+1)/16*6.283),.016,c,SWM.plate,6);for(let k=0;k<4;k++)uCyl(a,o,P(k/4*6.283+.4),.011,c,SWM.plate,5);uCyl(a,o.map((v,i)=>v-n[i]*.12),o.map((v,i)=>v+n[i]*.03),.03,SWN,SWM.steel,8,true)}
/* corrugated sheeting as a thin wall: x0..x1 along `ax` ('x' or 'z'), faces at f0 and f1 across it, sheets of their own height with a capping */
function swSheet(a,ax,u0,u1,f0,f1,y0,y1,m,o){o=o||{};const P=(u,y,f)=>ax==='x'?[u,y,f]:[f,y,u],D=s=>ax==='x'?[0,0,s]:[s,0,0],n=Math.max(1,Math.round((u1-u0)/.96));
  for(let k=0;k<n;k++){const a0=u0+(u1-u0)*k/n,a1=u0+(u1-u0)*(k+1)/n,j=o.jag?uR(-.05,.045):0,e=k%2?.006:0;for(const[f,s]of[[f0,-1],[f1,1]]){if(o.one&&o.one!==s)continue;const ff=f+s*e;uFace(a,P(a0-.01,y0,ff),P(a1+.01,y0,ff),P(a1+.01,y1+j,ff),P(a0-.01,y1+j,ff),D(s),SWN,m)}
    if(!o.cap){/* the sheets' top edges */const fa=f0-e,fb=f1+e;uFace(a,P(a0,y1+j,fa),P(a1,y1+j,fa),P(a1,y1+j,fb),P(a0,y1+j,fb),[0,1,0],SWN,SWM.steel)}}
  for(const[u,s]of[[u0,-1],[u1,1]])uFace(a,P(u,y0,f0),P(u,y0,f1),P(u,y1,f1),P(u,y1,f0),ax==='x'?[s,0,0]:[0,0,s],SWN,SWM.steel);
  if(o.cap){const p=P(u0-.03,y1-.09,f0-.035),q=P(u1+.03,y1+.025,f1+.035);swB(a,...p,...q,SWN,SWM.steel)}}
/* salt and dust blown up against a wall foot: a low wedge with a wandering edge. n = away from the wall */
function swDrift(a,x0,z0,x1,z1,n,w,hh){const L=Math.hypot(x1-x0,z1-z0),k=Math.max(3,Math.round(L/.45)),sd=x0*3.1+z0*7.7;
  swGrid(a,k,4,(t,v)=>{const x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,e=Math.min(1,Math.min(t,1-t)*L/.5),g=(.35+.9*swN((x+z)*.9+sd,2.2))*e,W=w*(.4+.8*swN((x-z)*1.3+sd,5.1))*(.3+.7*e)+.02,y=hh*g*Math.pow(1-v,1.7)*(.85+.3*swN(x*5+sd,z*5+v*4));return[x+n[0]*W*v,y-.004*(v>.98?1:0)-(v>.98?.01:0),z+n[1]*W*v]},()=>[0,1,0],[.6,.6,.6],SWM.salt)}
/* loose lumps of salt and grit (up to ~9 cm) lying about */
function swCrumb(a,x,z,r,y,m,c){const n=5,ph=uR(0,6.28),tp=[x+uR(-.2,.2)*r,(y||0)+r*uR(.55,.95),z+uR(-.2,.2)*r],R=[];for(let k=0;k<n;k++){const an=ph+k/n*6.283+uR(-.25,.25),rr=r*uR(.7,1.15);R.push([x+Math.cos(an)*rr,(y||0)-.004,z+Math.sin(an)*rr])}
  for(let k=0;k<n;k++){const p=R[k],q=R[(k+1)%n],nn=[(p[0]+q[0])/2-x,r*.6,(p[2]+q[2])/2-z],l=Math.hypot(...nn),N=nn.map(v=>v/l);swTri(a,[p,q,tp],[N,N,N],c||SWN,m||SWM.salt)}}
/* the heap inside its box: near-vertical caked sides eaten into gullies, rounded shoulders, a crown, a skirt of spill round the foot */
function swHeap(a,cx,cz,w,d,h,sd){const hx=w/2,hz=d/2,R=(an,e)=>{const c=Math.abs(Math.cos(an)),s=Math.abs(Math.sin(an));return Math.pow(Math.pow(c/hx,e)+Math.pow(s/hz,e),-1/e)};
  const PR=[[1.34,0],[1.13,.045],[1.035,.13],[1.0,.3],[1.02,.52],[1.015,.76],[1.0,.93],[.93,1.05],[.78,1.13],[.48,1.21],[.22,1.25],[0,1.26]],n=56,k=PR.length-1;
  swGrid(a,n,k,(t,v)=>{const an=t*6.28319,i=Math.round(v*k),[q,y]=PR[i],e=i<3?5:i<9?13:5.5,gul=(swN(Math.cos(an)*3.1+sd,Math.sin(an)*3.1+sd*2)-.5),f2=(swN(Math.cos(an)*9+sd,Math.sin(an)*9+y*5+sd)-.5);
    const side=i>=2&&i<=7?1:0,r=R(an,e)*q*(1-side*(.055*Math.max(0,gul*2)+.04*f2))+(i<2?f2*.16*(2-i):0),lum=(swN(Math.cos(an)*q*4+sd*3,Math.sin(an)*q*4)-.5)*(i>7?.24:.06)*(i<k?1:.5);return[cx+Math.cos(an)*r,i?Math.max(.006,y*h+lum*(i>2?1:.2)):-.01,cz+Math.sin(an)*r]},p=>{const x=(p[0]-cx)/hx,z=(p[2]-cz)/hz,l=Math.hypot(x,z,.5);return[x/l,.5/l,z/l]},SWN,SWM.salt);
  for(let i=0;i<46;i++){const an=uR(0,6.283),q=R(an,5)*uR(1.08,1.75);swCrumb(a,cx+Math.cos(an)*q,cz+Math.sin(an)*q,uR(.015,.075))}}
/* a filled sack lying on its side: long axis u, plump, pinched at the sewn ends */
function swSack(a,x,y,z,l,h,d,ry,c){const co=Math.cos(ry),si=Math.sin(ry),sd=x*7+y*13+z*3;swGrid(a,10,12,(t,v)=>{const u=t*2-1,an=v*6.28319,e=Math.pow(Math.max(0,1-Math.pow(Math.abs(u),4.5)),.5),ca=Math.cos(an),sa=Math.sin(an),sq=v=>Math.sign(v)*Math.pow(Math.abs(v),.62),W=sq(ca)*d/2*(.22+.78*e)*(1+.16*(swN(u*4+sd,v*7)-.5)),V=sq(sa)*h/2*(.12+.88*e)*(1-.1*Math.exp(-u*u*5)*(sa>0?1:0)*swN(sd,1)),U=u*l/2;return[x+U*co+W*si,y+h/2+V,z-U*si+W*co]},p=>{const q=[p[0]-x,(p[1]-y-h/2)*2,p[2]-z],L=Math.hypot(...q)||1;return q.map(w=>w/L)},c,SWM.sack)}
/* copy a half-map mesh across z = 0 */
function swMirror(h,a){for(let t=0;t<h.length;t+=30){for(let k=0;k<30;k++)a.push(h[t+k]);for(const v of[0,2,1])for(let k=0;k<10;k++)a.push(k===2||k===5?-h[t+v*10+k]:h[t+v*10+k])}}

const SWC_CHAR=33;
/* the shared crate, in old grey-brown timber instead of its per-plank tints */
function swCrate(a,...b){const o=a.length;uCrate(a,...b);for(let i=o;i<a.length;i+=10){const l=Math.max(.2,(a[i+6]+a[i+7]+a[i+8])*.42);/* the gaps between planks: dark, not black (they broke into dashes) */a[i+6]=l*1.1;a[i+7]=l;a[i+8]=l*.86}}
/* everything from vertex o on sways: w(x,y,z) = how far, about 0.5 cm a step (the shader's wind, b_engine.js VS) */
function swSway(a,o,w){for(let i=o;i<a.length;i+=10)a[i+9]+=100*Math.max(0,Math.round(w(a[i],a[i+1],a[i+2])))}
/* a narrow-gauge cart track sunk in the crust: two worn rails a few cm proud on half-buried sleepers. ax = the way it runs, c = its centre line */
function swTrack(a,ax,u0,u1,c){const P=(u,w)=>ax==='x'?[u,c+w]:[c+w,u],bx=(ua,ub,wa,wb,y0,y1,m,cc)=>{const p=P(ua,wa),q=P(ub,wb);swB(a,p[0],y0,p[1],q[0],y1,q[1],cc||SWN,m,'b')};
  for(let u=u0+.3;u<u1-.1;u+=.62){if(swH(u*3.7,c)<.16)continue;const o=uR(-.05,.05),l=uR(.44,.52);bx(u-.09,u+.09,-l+o,l+o,-.01,uR(.006,.016),ax==='x'?SWM.woodV:SWM.wood,[.36,.34,.31])}
  for(const s of[-1,1]){bx(u0,u1,s*.3-.026,s*.3+.026,-.01,.036,SWM.steel,SWI);bx(u0,u1,s*.3-.055,s*.3+.055,-.01,.012,SWM.steel,SWI);
    /* crust heaved up along the outside of each rail */swGrid(a,Math.round((u1-u0)/.5),3,(t,v)=>{const u=u0+(u1-u0)*t,w=.03+.05*swN(u*1.9,s*3)+v*(.05+.17*swN(u*2.1,s+5)),y=(.042*Math.max(0,swN(u*1.7,s*7+c)-.3)*1.5)*Math.sin(Math.min(1,v*1.2)*Math.PI*.8)*(t<.01||t>.99?0:1)-.004-(v>.99||v<.01?.008:0),p=P(u,s*(.3+w));return[p[0],y,p[1]]},()=>[0,1,0],[.7,.7,.7],SWM.salt)}}
function swUltra(A,G){swDecLoad();U_SEED=5151;MAT=SWM.steel;/* beams */const a=[],g=[],M=SWM,B=(x0,y0,z0,x1,y1,z1,c,m,skip,ct)=>swB(a,x0,y0,z0,x1,y1,z1,c,m,skip,ct),V=(x0,y0,z0,x1,y1,z1,b,c,m)=>swBev(a,x0,y0,z0,x1,y1,z1,b,c,m,y0<.02),S=(...q)=>swSheet(a,...q);
  /* text goes on both sides separately, so it reads the right way round on each */
  const text=(o,n,w,h,rect,paint)=>{for(const s of[1,-1])uDecal(A,[o[0],o[1],o[2]*s],0,[0,1,0],[n[0],n[1],n[2]*s],w,h,rect,paint)};
  const lampB=(x0,y0,z0,x1,y1,z1,c)=>swB(g,x0,y0,z0,x1,y1,z1,c,0);
  /* ---------- ground ---------- */
  for(let x=-26;x<26;x+=6.5)for(let z=0;z<26;z+=6.5)uFace(a,[x,0,z],[x+6.5,0,z],[x+6.5,0,z+6.5],[x,0,z+6.5],[0,1,0],SWN,M.ground);
  for(const[x0,z0,x1,z1]of[[-170,26,170,170],[-170,0,-26,26],[26,0,170,26]])uFace(a,[x0,-.02,z0],[x1,-.02,z0],[x1,-.02,z1],[x0,-.02,z1],[0,1,0],SWN,M.ground);
  /* evaporation pans, and beyond them low hills and the works' great salt stacks */
  for(let i=0;i<=3;i++)for(const s of[-1,1]){const cx=s*(40+i%2*2),z0=i?i*16-6.5:0,z1=i*16+6.5;uFace(a,[cx-6,-.01,z0],[cx+6,-.01,z0],[cx+6,-.01,z1],[cx-6,-.01,z1],[0,1,0],[.32,.33,.31],8);if(i)B(cx-6.2,-.02,z0-.4,cx+6.2,.35,z0,SWN,M.conc,'b');B(cx-6.2,-.02,z1,cx+6.2,.35,z1+.4,SWN,M.conc,'b')}
  const oF=a.length;swGrid(a,120,5,(t,v)=>{const an=t*Math.PI,r=105+v*50,h=(7+17*swN(Math.cos(an)*5+9,Math.sin(an)*5)+5*swN(Math.cos(an)*17,Math.sin(an)*17+4));return[Math.cos(an)*r,v===0?-1:h*Math.sin(Math.min(1,v*1.25)*Math.PI*.5),Math.sin(an)*r]},p=>[-p[0]/150,.7,-p[2]/150],[.36,.30,.285],M.far);
  for(const[x,z,r,h]of[[-62,52,15,11],[-46,70,18,14],[66,44,14,10],[20,78,20,15]])swGrid(a,20,4,(t,v)=>{const an=t*6.2832;return[x+Math.cos(an)*r*(1-v)*(1+.08*swN(an*3,v*3)),v*h*(1-.12*v)-.02,z+Math.sin(an)*r*(1-v)]},p=>[(p[0]-x)/r,.6,(p[2]-z)/r],SWN,M.salt);
  swSway(a,oF,(x,y)=>y>1?70:0);/* the skyline shimmers in the heat (a pixel or two) */
  /* ---------- perimeter fence: corrugated sheets on H-posts, rails behind, salt at the foot ---------- */
  S('x',-26.05,26.05,26.05,26.55,0,4,M.tin,{jag:1,one:-1});for(const s of[-1,1]){const n=9;for(let k=0;k<n;k++){const z0=26.05*k/n,z1=26.05*(k+1)/n;swSheet(a,'z',z0,z1,s<0?-26.55:26.05,s<0?-26.05:26.55,0,4,M.tin,{jag:1,one:-s})}}
  uFace(a,[-27,0,26.55],[27,0,26.55],[27,4,26.55],[-27,4,26.55],[0,0,1],SWN,M.tin);for(const s of[-1,1])uFace(a,[s*26.55,0,0],[s*26.55,0,26.55],[s*26.55,4,26.55],[s*26.55,4,0],[s,0,0],SWN,M.tin);
  for(let u=-24;u<=24;u+=3){swH2(a,u,26,0,4.28,.15,.1,SWN,M.steel);B(u-.12,0,25.9,u+.12,.03,26.05,SWN,M.steel,'b')}
  for(const s of[-1,1])for(let u=1.5;u<26;u+=3){const x=s*26;B(x-.05,0,u-.075,x-.025,4.28,u+.075,SWN,M.steel,'b');B(x+.025,0,u-.075,x+.05,4.28,u+.075,SWN,M.steel,'b');B(x-.025,0,u-.014,x+.025,4.28,u+.014,SWN,M.steel,'b')}
  for(const y of[.55,2.1,3.55]){B(-26,y,25.99,26,y+.07,26.05,SWN,M.steel);for(const s of[-1,1])B(s*25.99,y,0,s*26.05,y+.07,26,SWN,M.steel)}
  for(let u=-25.6;u<25;u+=uR(2.2,4.2))swDrift(a,u,26.02,Math.min(25.9,u+uR(2,4.4)),26.02,[0,-1],uR(.35,.7),uR(.1,.26));for(const s of[-1,1])for(let u=.6;u<25;u+=uR(2.4,4.4))swDrift(a,s*26.02,u,s*26.02,Math.min(25.8,u+uR(2,4)),[-s,0],uR(.35,.75),uR(.1,.26));
  /* ---------- the spawn bay ---------- */
  /* its fence: tin both sides of a steel frame, a capping, posts, a hazard-yellow rail long since worn through */
  for(const[x0,x1]of[[-24.9,-14.6],[-11.4,-1.6],[1.6,11.4],[14.6,24.9]]){S('x',x0,x1,17.2,17.6,0,3,M.tin,{cap:1});for(let x=x0+.1;x<x1;x+=2.4)for(const z of[17.16,17.64])swH2(a,x,z,0,3.12,.13,.09,SWN,M.steel);
    for(const s of[-1,1]){const f=17.4+s*.2;for(const e of[-1,1])swB(A,x0,2.38,e*f,x1,2.52,e*(f+s*.03),SW_PAINT(e),M.plate);B(x0,.5,f,x1,.57,f+s*.03,SWN,M.steel);for(let u=x0+.2;u<x1-1;u+=uR(1.8,3.4))swDrift(a,u,f+s*.02,Math.min(x1-.1,u+uR(1.4,3)),f+s*.02,[0,s],uR(.25,.55),uR(.07,.2))}}
  /* baffle walls: three precast panels each, joints open, steel capping rusted through its paint */
  for(const cx of[-13,13]){for(let k=0;k<3;k++){const x0=cx-3.5+k*7/3;V(x0+(k?.012:0),0,15.05,x0+7/3-(k<2?.012:0),2.6,15.55,.035,SWN,M.conc);for(const x of[x0+.55,x0+1.78]){uCyl(a,[x,1.95,15.045],[x,1.95,15.06],.06,[.12,.11,.1],M.steel,10,true);uCyl(a,[x,1.95,15.54],[x,1.95,15.555],.06,[.12,.11,.1],M.steel,10,true)}}
    B(cx-3.42,.05,15.085,cx+3.42,2.55,15.515,[.3,.29,.28],M.conc);B(cx-3.6,2.6,15,cx+3.6,2.625,15.6,SWN,M.steel);for(const s of[-1,1])B(cx-3.6,2.5,15.3+s*.27,cx+3.6,2.75,15.3+s*.3,SWN,M.steel);B(cx-3.6,2.72,15.03,cx+3.6,2.75,15.57,SWN,M.steel);
    /* the reinforcement showing where a corner has blown */for(const[x,s]of[[cx-2.6,-1],[cx+1.4,1],[cx+2.9,-1]])for(let k=0;k<3;k++)uCyl(a,[x+k*.13,.2,15.3+s*.252],[x+k*.13+.02,.75+.2*swH(k,x),15.3+s*.256],.009,SWN,M.steel,5);
    for(const s of[-1,1]){swDrift(a,cx-3.4,15.3+s*.25,cx-.6,15.3+s*.25,[0,s],.5,.16);swDrift(a,cx+.3,15.3+s*.25,cx+3.3,15.3+s*.25,[0,s],.45,.13)}}
  /* lean-to: tin roof on purlins and rafters, braced posts, one tube light still hanging */
  B(-8,3.46,22.6,8,3.58,26.05,SWN,M.tin);for(let z=22.75;z<26;z+=.8)B(-7.95,3.36,z-.04,7.95,3.46,z+.04,SWN,M.steel);for(const x of[-7.6,-2.6,2.6,7.6]){B(x-.05,3.2,22.65,x+.05,3.36,26,SWN,M.steel);B(x-.09,3.2,22.65,x+.09,3.22,26,SWN,M.steel)}
  for(const x of[-7.6,7.6]){swH2(a,x,23,0,3.36,.25,.25,SWN,M.steel);B(x-.2,0,22.8,x+.2,.025,23.2,SWN,M.steel,'b');swBolts(a,[[x-.16,.025,22.84],[x+.16,.025,22.84],[x-.16,.025,23.16],[x+.16,.025,23.16]],[0,1,0]);beam(a,[x,2.6,23.1],[x,3.24,23.78],.06,SWN);swDrift(a,x-.35,23.14,x+.35,23.14,[0,1],.3,.1)}
  B(-1.62,3.29,22.44,1.62,3.36,22.76,SWP.grey,M.plate);lampB(-1.5,3.262,22.52,1.5,3.29,22.68,[2.0,1.45,.85]);for(const x of[-1.4,1.4])uCyl(a,[x,3.36,22.6],[x,3.46,22.6],.012,SWN,M.steel,6);
  /* oil drums burnt out for a fire: holed, scorched, embers and charred timber in the top */
  for(const x of[-10.5,10.5]){const z=24.5,n=20,P=(an,r,y)=>[x+Math.cos(an)*r,y,z+Math.sin(an)*r];uCyl(a,[x,0,z],[x,.98,z],.345,SWI,M.steel,n);uCyl(a,[x,.1,z],[x,.98,z],.33,[.16,.13,.12],M.steel,n);for(const y of[.03,.33,.65,.97])uCyl(a,[x,y-.017,z],[x,y+.017,z],.36,SWI,M.steel,n);
    /* cyl walls face out only: an inner lining */for(let k=0;k<n;k++){const p=k/n*6.283,q=(k+1)/n*6.283;uFace(a,P(p,.33,.8),P(q,.33,.8),P(q,.33,1),P(p,.33,1),[-Math.cos(p),0,-Math.sin(p)],[.13,.11,.1],M.steel)}
    uCyl(a,[x,.8,z],[x,.835,z],.33,[.055,.045,.04],SWC_CHAR,n,true);for(let k=0;k<9;k++){const an=k*2.4,r=.05+.23*((k*.37)%1);swB(g,x+Math.cos(an)*r-.035,.835,z+Math.sin(an)*r-.03,x+Math.cos(an)*r+.035,.868,z+Math.sin(an)*r+.03,k%3?[2.0,.62,.12]:[2.2,1.1,.28],0)}
    for(const[p,q]of[[.4,3.3],[2.2,5.2],[4.4,.9]]){MAT=33;beam(a,P(p,.2,.86),P(q,.4,1.16),.075,[.085,.072,.064]);MAT=M.steel}for(let k=0;k<5;k++){const an=k*1.2566+.3,p=P(an,.352,.2);uCyl(g,p,P(an,.356,.2),.022,[1.9,.6,.14],0,8,true)}
    for(let k=0;k<16;k++)swCrumb(a,x+uR(-.75,.75),z+uR(-.7,.7),uR(.015,.045),0,M.belt,[.2,.18,.17])}
  for(const x of[-4.5,4.5]){swCrate(a,x-.55,0,24.45,x+.55,1.1,25.55);swDrift(a,x-.5,24.45,x+.5,24.45,[0,-1],.3,.09)}
  /* ---------- the salt bin ("silo"): riveted plate between stiffeners, hipped roof, elevator head, caged ladder ---------- */
  {const x0=-2.6,x1=2.6,z0=11.5,z1=15.5,H=6.5,pc=SWP.cream;B(x0,0,z0,x1,H,z1,pc,M.tank,'b');V(x0-.05,0,z0-.05,x1+.05,.38,z1+.05,.03,SWN,M.conc);
    for(const f of[-1,1]){const zf=f<0?z0:z1;for(let k=0;k<=6;k++){const x=x0+5.2*k/6;swRib(a,[x,(H+.38)/2,zf],[0,1,0],[0,0,f],H-.38,.085,.06,pc,M.plate)}for(const y of[1.75,3.3,4.85,6.4]){swRib(a,[0,y,zf],[1,0,0],[0,0,f],5.32,.085,.045,pc,M.plate);for(let k=0;k<6;k++)for(let q=0;q<4;q++)swBolts(a,[[x0+5.2*k/6+.17+q*.175,y,zf+f*.045]],[0,0,f],.014)}
      const xf=f<0?x0:x1;for(let k=0;k<=5;k++){const z=z0+4*k/5;swRib(a,[xf,(H+.38)/2,z],[0,1,0],[f,0,0],H-.38,.085,.06,pc,M.plate)}for(const y of[1.75,3.3,4.85,6.4])swRib(a,[xf,y,(z0+z1)/2],[0,0,1],[f,0,0],4.12,.085,.045,pc,M.plate)}
    /* roof */B(x0-.12,H,z0-.12,x1+.12,H+.09,z1+.12,SWN,M.steel);const y=H+.09,yt=7.75,q=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],t=[[-.6,12.9],[.6,12.9],[.6,14.1],[-.6,14.1]];for(let k=0;k<4;k++){const j=(k+1)%4,o=[[0,.8,-1],[1,.8,0],[0,.8,1],[-1,.8,0]][k];uFace(a,[q[k][0],y,q[k][1]],[q[j][0],y,q[j][1]],[t[j][0],yt,t[j][1]],[t[k][0],yt,t[k][1]],o,SWN,M.zinc);uCyl(a,[q[k][0],y,q[k][1]],[t[k][0],yt,t[k][1]],.05,SWN,M.steel,8)}
    B(-.6,yt-.02,12.9,.6,9.6,14.1,SWN,M.tin);for(const yy of[8.35,9.55])B(-.66,yy,12.84,.66,yy+.09,14.16,SWN,M.steel);B(-.75,9.6,12.75,.75,9.68,14.25,SWN,M.steel);uCyl(a,[0,9.68,13.5],[0,10.2,13.5],.2,SWN,M.steel,14,true);uCyl(a,[0,10.2,13.5],[0,10.34,13.5],.34,SWN,M.steel,14,true,.06);
    /* ladders where the rails always were */for(const s of[-1,1]){const x=s*2.76;for(const z of[13.28,13.72])uCyl(a,[x,.3,z],[x,6.9,z],.022,SWN,M.steel,8,true);for(let yy=.55;yy<6.8;yy+=.3)uCyl(a,[x,yy,13.28],[x,yy,13.72],.013,SWN,M.steel,6);for(const yy of[1.2,3.8,6.2])for(const z of[13.28,13.72])uCyl(a,[x,yy,z],[s*2.62,yy,z],.015,SWN,M.steel,6)}
    /* outlet door and the works' name on the yard side */V(-.75,.5,11.4,.75,1.55,11.5,.02,SWP.grey,M.plate);for(const x of[-.66,.66])swBolts(a,[[x,.6,11.4],[x,1.02,11.4],[x,1.44,11.4]],[0,0,-1],.022);swWheel(a,[0,1.02,11.33],[0,0,-1],.17,SWP.red);
    text([0,5.7,11.396],[0,0,-1],2.0,.5,SWD.R.silo,4);text([0,5.62,15.572],[0,0,1],4.4,.55,SWD.R.co,7);
    for(const[u0,u1,z,n]of[[-2.5,-.4,11.45,-1],[.2,2.4,11.45,-1],[-2.2,2.3,15.55,1]])swDrift(a,u0,z,u1,z,[0,n],.55,.2);for(const s of[-1,1])swDrift(a,s*2.65,11.7,s*2.65,15.2,[s,0],.5,.18)}
  /* blast barriers: cast blocks with lifting slots, corners knocked off */
  for(const x of[-6.5,6.5]){V(x-.35,0,9.5,x+.35,1.05,12.5,.05,SWN,M.conc);B(x-.2,1.05,9.49,x+.2,1.07,12.51,SWP.yel,M.paint);for(const z of[10.2,11.8])for(const s of[-1,1]){B(x+s*.351,.0,z-.22,x+s*.36,.16,z+.22,[.24,.22,.2],M.conc);uCyl(a,[x+s*.12,1.06,z],[x+s*.12,1.13,z],.014,SWN,M.steel,6)}for(const s of[-1,1])swDrift(a,x+s*.35,9.7,x+s*.35,12.3,[s,0],.4,.13)}
  /* ---------- pump house ---------- */
  {const x0=-23.5,x1=-15,H=4.2,cx=-19.25,t=.4,L=[.34,.33,.31];
    /* a brick wall box: old brick outside, limewash inside */
    const W=(X0,Y0,Z0,X1,Y1,Z1,inn,skip)=>{const F=(p,q,r,s,o)=>uFace(a,p,q,r,s,o,SWN,o[0]===inn[0]&&o[2]===inn[2]?M.limed:M.brick);skip=skip||'';if(!skip.includes('w'))F([X0,Y0,Z0],[X0,Y0,Z1],[X0,Y1,Z1],[X0,Y1,Z0],[-1,0,0]);if(!skip.includes('e'))F([X1,Y0,Z0],[X1,Y0,Z1],[X1,Y1,Z1],[X1,Y1,Z0],[1,0,0]);if(!skip.includes('n'))F([X0,Y0,Z0],[X1,Y0,Z0],[X1,Y1,Z0],[X0,Y1,Z0],[0,0,-1]);if(!skip.includes('s'))F([X0,Y0,Z1],[X1,Y0,Z1],[X1,Y1,Z1],[X0,Y1,Z1],[0,0,1]);if(Y0>.01)F([X0,Y0,Z0],[X1,Y0,Z0],[X1,Y0,Z1],[X0,Y0,Z1],[0,-1,0]);if(Y1<H-.01)F([X0,Y1,Z0],[X1,Y1,Z0],[X1,Y1,Z1],[X0,Y1,Z1],[0,1,0])};
    W(x0,0,0,x0+t,H,9.2,[1,0,0],'n');for(const[za,zb,y0,y1]of[[0,3,0,1.1],[0,3,2.2,H],[3,5.4,0,H],[5.4,7.2,2.4,H],[7.2,9,0,H]])W(x1-t,y0,za,x1,y1,zb,[-1,0,0],za===0?'n':'');
    for(const[a0,a1,y0]of[[x0,x0+3.2,0],[x1-2.6,x1,0],[cx-1.7,cx+1.1,2.6]])W(a0,y0,8.8,a1,H,9.2,[0,0,-1]);
    /* steel mullions and a rusted window frame, sills and lintels of cast concrete */
    for(const z of[0,1.5]){const z0=z?z-.1:0;B(x1-t,1.1,z0,x1,2.2,z+.1,SWN,M.steel)}B(x1-t-.04,1.02,0,x1+.09,1.107,3.08,SWN,M.conc);B(x1-t-.02,2.193,0,x1+.03,2.42,3.2,SWN,M.conc);for(const yy of[1.1,2.16])B(x1-.24,yy,0,x1-.16,yy+.04,3,SWN,M.steel);B(x1-.24,1.1,2.96,x1-.16,2.2,3,SWN,M.steel);
    B(x1-t-.02,2.393,5.2,x1+.03,2.64,7.4,SWN,M.conc);B(cx-1.95,2.593,8.77,cx+1.35,2.86,9.23,SWN,M.conc);
    for(const z of[5.4,7.2]){const s=z<6?1:-1;B(x1-t-.03,0,z-s*.02,x1+.03,2.4,z+s*.05,SWN,M.steel)}for(const[x,s]of[[x0+3.2,1],[x1-2.6,-1]])B(x-s*.02,0,8.77,x+s*.05,2.6,9.23,SWN,M.steel);
    /* brick piers and a corbelled eaves course give the long wall some shape (3-6 cm proud) */
    for(const z of[3.25,5.05,7.55,8.8])swRib(a,[x1,1.9,z],[0,1,0],[1,0,0],3.8,.21,.06,SWN,M.brick);
    /* corbelled eaves: leaning out to the gutter */{const e=.13,y0=3.72,y1=4.0,F=(p,q,r,s2,o)=>uFace(a,p,q,r,s2,o,SWN,M.brick);F([x1,y0,0],[x1,y0,9.2],[x1+e,y1,9.2+e],[x1+e,y1,0],[1,-.4,0]);F([x1+e,y1,0],[x1+e,y1,9.2+e],[x1+e,H+.1,9.2+e],[x1+e,H+.1,0],[1,0,0]);F([x0,y0,9.2],[x1,y0,9.2],[x1+e,y1,9.2+e],[x0,y1,9.2+e],[0,-.4,1]);F([x0,y1,9.2+e],[x1+e,y1,9.2+e],[x1+e,H+.1,9.2+e],[x0,H+.1,9.2+e],[0,0,1])}
    /* roof: tin on steel trusses; gutter and downpipes */
    B(x0,4.3,0,x1+.3,4.4,9.45,SWN,M.tin,'n');for(let z=.5;z<9;z+=1.05)B(x0+t,4.2,z-.035,x1-t,4.3,z+.035,SWN,M.steel);
    for(const z of[1.6,4.3,7.4]){B(x0+t,3.55,z-.05,x1-t,3.62,z+.05,SWN,M.steel);B(x0+t,4.12,z-.05,x1-t,4.2,z+.05,SWN,M.steel);for(let k=0;k<7;k++){const u=x0+t+k*1.1;beam(a,[u,3.6,z],[u+.55,4.14,z],.045,SWN);beam(a,[u+.55,4.14,z],[Math.min(x1-t,u+1.1),3.6,z],.045,SWN)}}
    uCyl(a,[x1+.24,4.2,0],[x1+.24,4.2,9.4],.075,SWZ,41,10,true);for(const z of[3.52,8.35]){uCyl(a,[x1+.07,.1,z],[x1+.07,4.02,z],.045,SWZ,41,10);for(const y of[.6,2,3.4])B(x1,y,z-.07,x1+.12,y+.04,z+.07,SWN,M.steel)}
    /* floor: cracked slab, a grated gutter down the lane */
    uFace(a,[x0+t,.012,0],[x1-t,.012,0],[x1-t,.012,9],[x0+t,.012,9],[0,1,0],SWN,M.conc);B(-18.95,.012,0,-18.55,.016,8.6,[.12,.11,.1],M.belt,'b');for(let z=.05;z<8.6;z+=.11)B(-18.95,.016,z,-18.55,.024,z+.035,SWN,M.steel,'b');for(const x of[-18.98,-18.55])B(x,.012,0,x+.03,.026,8.6,SWN,M.steel,'b');
    /* the brine pump: cast bed, two barrel casings between bolted end covers, crankcase, the air vessel above and its riser */
    V(-21.9,0,0,-19.3,.34,1.7,.03,SWN,M.conc);B(-21.9,.02,-.0,-19.3,.3,.05,SWN,M.conc);const GP=SWP.green;
    for(const x of[-21.22,-19.98]){uCyl(a,[x,1.0,0],[x,1.0,1.56],.585,GP,M.plate,28);uCyl(a,[x,1.0,1.56],[x,1.0,1.68],.62,GP,M.plate,28,true);uCyl(a,[x,1.0,1.68],[x,1.0,1.71],.40,GP,M.plate,20,true,.34);for(let k=0;k<12;k++){const an=k/12*6.283;swBolts(a,[[x+Math.cos(an)*.52,1+Math.sin(an)*.52,1.68]],[0,0,1],.03)}for(const z of[.42,1.0])uCyl(a,[x,1.0,z],[x,1.0,z+.07],.61,GP,M.plate,28,true)}
    B(-21.8,.34,0,-19.4,1.0,1.52,GP,M.plate);V(-21.55,1.3,-.6,-19.65,1.6,1.3,.04,GP,M.plate);
    swGrid(a,28,10,(u,v)=>{const an=u*6.28319,PF=[[.74,1.6],[.74,1.68],[.6,1.7],[.68,1.74],[.70,1.9],[.70,2.3],[.66,2.46],[.52,2.6],[.32,2.68],[.2,2.7],[.2,2.72]],i=Math.round(v*10);return[-20.6+Math.cos(an)*PF[i][0],PF[i][1],Math.max(0,Math.sin(an)*PF[i][0])]},p=>[(p[0]+20.6),.15+(p[1]>2.4?(p[1]-2.4)*4:0),p[2]+.001],GP,M.plate);
    for(let k=0;k<7;k++){const an=(k+.5)/7*3.1416;swBolts(a,[[-20.6+Math.cos(an)*.69,1.68,Math.sin(an)*.69]],[0,1,0],.026)}swPipe(a,[-20.6,2.72,0],[-20.6,4.3,0],.15,M.steel,SWN,.8);swWheel(a,[-19.86,2.05,.0],[1,0,0],.2,SWP.red);
    /* standby motor (finned casing on feet) */
    {const x=-21.6,z0=4.4,z1=6;uCyl(a,[x,.56,z0+.18],[x,.56,z1-.18],.5,SWP.blue,M.plate,28);for(let k=0;k<13;k++){const z=z0+.24+k*.09;uCyl(a,[x,.56,z],[x,.56,z+.03],.545,SWP.blue,M.plate,28,true)}for(const[z,zz]of[[z0,z0+.18],[z1-.18,z1]])uCyl(a,[x,.56,z],[x,.56,zz],.55,SWP.blue,M.plate,28,true);uCyl(a,[x,.56,z1-.01],[x,.56,z1+.09],.08,SWN,M.steel,12,true);for(let k=0;k<8;k++){const an=k/8*6.283;swBolts(a,[[x+Math.cos(an)*.46,.56+Math.sin(an)*.46,z1]],[0,0,1],.022);swBolts(a,[[x+Math.cos(an)*.46,.56+Math.sin(an)*.46,z0]],[0,0,-1],.022)}
      V(x-.6,0,z0-.02,x+.6,.3,z1+.02,.02,SWN,M.conc);V(x-.2,.98,z0+.5,x+.24,1.18,z0+1.0,.02,SWP.blue,M.plate);uCyl(a,[x+.24,1.08,z0+.75],[x+.8,1.08,z0+.75],.03,SWN,M.steel,8);uCyl(a,[x+.8,1.08,z0+.75],[x+.8,.02,z0+.75],.03,SWN,M.steel,8)}
    /* switchgear cubicle */
    {const x=-17.2,z=3.4;V(x-.45,.06,z-.45,x+.45,1.2,z+.45,.015,SWP.grey,M.plate);B(x-.47,0,z-.47,x+.47,.08,z+.47,SWN,M.steel);for(const s of[-1,1]){B(x+s*.45,.14,z-.4,x+s*.468,1.12,z-.012,SWP.grey,M.plate);B(x+s*.45,.14,z+.012,x+s*.468,1.12,z+.4,SWP.grey,M.plate);for(const q of[-.2,.2]){for(let k=0;k<5;k++)B(x+s*.468,.2+k*.05,z+q-.13,x+s*.474,.22+k*.05,z+q+.13,SWP.dark,M.steel);uCyl(a,[x+s*.46,.92,z+q],[x+s*.482,.92,z+q],.07,SWP.dark,M.steel,14,true);uCyl(a,[x+s*.46,.7,z+q*.3],[x+s*.5,.7,z+q*.3],.018,SWN,M.steel,8,true)}}uCyl(a,[x+.2,1.2,z],[x+.2,4.2,z],.035,SWZ,41,8);}
    /* pipes overhead on hangers, a run along the back wall with a valve, tube lights in reflectors */
    swPipe(a,[-23.05,2.9,6.6],[-15.4,2.9,6.6],.14,M.plate,SWP.green,2.5);for(const x of[-21.6,-19.2,-16.8]){uCyl(a,[x,3.05,6.6],[x,4.2,6.6],.012,SWN,M.steel,6);uCyl(a,[x-.03,2.9,6.6],[x+.03,2.9,6.6],.165,SWN,M.steel,14,true)}
    for(const[y,r]of[[2.55,.09],[2.85,.055]]){uCyl(a,[-22.95,y,0],[-22.95,y,8.8],r,SWN,M.steel,12);for(let z=.8;z<8.8;z+=2)B(-23.1,y-r-.03,z-.03,-22.84,y-r,z+.03,SWN,M.steel)}uCyl(a,[-23.05,2.5,3.1],[-23.05,0,3.1],.05,SWN,M.steel,10);for(const y of[.5,1.3,2.1])B(-23.1,y,3.02,-22.99,y+.04,3.18,SWN,M.steel);
    for(const z of[2,6]){B(cx-.16,4.1,z-1.15,cx+.16,4.16,z+1.15,[.55,.54,.5],M.plate);for(const s of[-1,1])uFace(a,[cx+s*.16,4.1,z-1.15],[cx+s*.16,4.1,z+1.15],[cx+s*.26,4.03,z+1.15],[cx+s*.26,4.03,z-1.15],[-s*.4,-1,0],[.55,.54,.5],M.plate);uCyl(g,[cx,4.07,z-1.1],[cx,4.07,z+1.1],.025,[1.9,1.85,1.7],0,8,true)}
    /* outside: name board, warning plates, meter box, conduit */
    B(x1+.13,3.02,1.0-.0,x1+.16,3.02,1.0,SWN,M.steel);V(x1,2.76,3.62,x1+.035,3.2,4.82,.008,SWP.cream,M.plate);text([x1+.038,2.98,4.22],[1,0,0],1.1,.275,SWD.R.pump,5);V(x1,1.35,7.9,x1+.09,1.95,8.25,.012,SWP.grey,M.plate);text([x1+.094,1.66,8.075],[1,0,0],.22,.22,SWD.R.volt,2);for(const z of[7.98,8.16])uCyl(a,[x1+.04,1.95,z],[x1+.04,3.8,z],.018,SWZ,41,8);text([x0+1.75,2.0,9.204],[0,0,1],1.5,.375,SWD.R.keep,5);
    /* salt in every corner */
    for(const[u0,v0,u1,v1,n]of[[x1,.4,x1,5.2,[1,0]],[x1,7.4,x1,9.1,[1,0]],[x0+.1,9.2,x0+3,9.2,[0,1]],[x1-2.4,9.2,x1-.1,9.2,[0,1]],[x0+t,.2,x0+t,4,[1,0]],[x0+t,4.8,x0+t,8.6,[1,0]],[x1-t,.3,x1-t,5,[-1,0]],[x0+t,8.8,x0+3,8.8,[0,-1]]])swDrift(a,u0,v0,u1,v1,n,.45,.15);
    for(let k=0;k<34;k++)swCrumb(a,uR(x0+.6,x1-.6),uR(.2,8.6),uR(.012,.05),.012,k%3?M.salt:M.brick)}
  /* ---------- the salt yard ---------- */
  /* flag pad: a cast disc with a rounded edge, joints cut across it, its yellow ring mostly gone */
  {const r=GFR.MAPS.saltworks.obj.r,n=24,P=(k,q,y)=>{const an=k/n*Math.PI;return[Math.cos(an)*q,y,Math.max(0,Math.sin(an)*q)]};swGrid(a,n,5,(t,v)=>{const i=Math.round(v*5),[q,y]=[[r+.02,-.01],[r+.01,.24],[r-.012,.283],[r-.06,.3],[r*.5,.3],[0,.3]][i];return P(t*n,q,y)},p=>[p[0]*.2,p[1]>.27?3:.02,p[2]*.2],SWN,M.conc);
    for(let k=0;k<n;k++){if(k%6===5)continue;uFace(a,P(k+.04,r-.14,.303),P(k+.96,r-.14,.303),P(k+.96,r-.3,.303),P(k+.04,r-.3,.303),[0,1,0],SWP.yel,M.paint)}
    for(let k=0;k<26;k++){const an=uR(.05,3.09),q=r+uR(.03,.35);swCrumb(a,Math.cos(an)*q,Math.sin(an)*q,uR(.015,.055))}
    swGrid(a,30,3,(t,v)=>{const an=t*Math.PI,q=r+v*(.12+.4*swN(an*4,3)),y=.13*(1-v)*(1-v)*swN(an*5+2,1.5);return[Math.cos(an)*q,y-(v===1?.01:0),Math.sin(an)*q]},()=>[0,1,0],[.6,.6,.6],M.salt)}
  /* the gantry: H-legs on footings, a lattice conveyor bridge with a belt on idlers, its east end torn off and hanging */
  for(const x of[-9,-4.5,4.5,9]){swH2(a,x,.9,0,3.6,.3,.3,SWN,M.steel);B(x-.24,0,.66,x+.24,.03,1.14,SWN,M.steel,'b');swBolts(a,[[x-.19,.03,.71],[x+.19,.03,.71],[x-.19,.03,1.09],[x+.19,.03,1.09]],[0,1,0],.022);for(const y of[2.45,3.5]){B(x-.06,y,0,x+.06,y+.09,.76,SWN,M.steel)}beam(a,[x,2.52,.72],[x,3.5,0],.055,SWN);B(x-.2,3.4,.7,x+.2,3.56,.76,SWN,M.steel);swDrift(a,x-.3,1.05,x+.3,1.05,[0,1],.3,.09)}
  for(const x of[-9,4.5])beam(a,[x,2.3,.9],[x+4.5,3.5,.9],.05,SWN);for(const x of[-4.5,9])beam(a,[x,2.3,.9],[x-4.5,3.5,.9],.05,SWN);
  {const bridge=(P,L)=>{/* P(u,v,w): along, up, across */const bx=(u0,v0,w0,u1,v1,w1,c,m)=>{const q=(u,v,w)=>P(u,v,w),C=[[u0,v0,w0],[u1,v0,w0],[u1,v1,w0],[u0,v1,w0],[u0,v0,w1],[u1,v0,w1],[u1,v1,w1],[u0,v1,w1]].map(e=>q(...e)),O=P(0,0,0),dir=(u,v,w)=>P(u,v,w).map((e,i)=>e-O[i]);for(const[i,o]of[[[0,1,2,3],[0,0,-1]],[[4,5,6,7],[0,0,1]],[[0,1,5,4],[0,-1,0]],[[3,2,6,7],[0,1,0]],[[0,3,7,4],[-1,0,0]],[[1,2,6,5],[1,0,0]]])uFace(a,C[i[0]],C[i[1]],C[i[2]],C[i[3]],dir(...o),c||SWN,m||M.steel)};
      bx(0,0,.70,L,.34,.73);bx(0,.31,.62,L,.35,.8);bx(0,0,.62,L,.035,.8);for(let u=.2;u<L;u+=1.35){bx(u,.02,0,u+.07,.12,.7);uCyl(a,P(u+.6,.27,0),P(u+.6,.27,.66),.055,SWN,M.steel,10,true);bx(u,.0,.72,u+.06,.92,.775);if(u+1.35<L)beam(a,P(u+.03,.36,.75),P(u+1.38,.88,.75),.05,SWN)}bx(0,.87,.715,L,.935,.785);
      swGrid(a,Math.round(L/.5),3,(t,v)=>{const u=t*L,w=v*.6;return P(u,.36+.05*(w/.6)*(w/.6)+.012*Math.sin(u*4.6)-.02*Math.max(0,Math.sin(u*2.33))*(1-v),w)},()=>[0,1,0],SWN,M.belt);uFace(a,P(0,.33,0),P(L,.33,0),P(L,.36,.6),P(0,.36,.6),[0,-1,0],[.4,.4,.4],M.belt)};
    bridge((u,v,w)=>[-9.7+u,3.6+v,w],17);const c0=Math.cos(.6),s0=Math.sin(.6);bridge((u,v,w)=>[7.25+u*c0+v*s0,3.62-u*s0+v*c0,w],2.45);
    /* the torn belt trailing down, and a few hanging cables */swGrid(a,8,1,(t,v)=>[9.26+.32*Math.sin(t*1.5),2.6-.42*t,v*.55],()=>[1,0,0],SWN,M.belt);swGrid(a,8,1,(t,v)=>[9.24+.32*Math.sin(t*1.5),2.6-.42*t,v*.55],()=>[-1,0,0],SWN,M.belt);
    for(const[x,w,d]of[[-7.4,.77,.55],[2.1,.77,.8],[6.6,.77,1.0]])for(let k=0;k<6;k++){const f=t=>[x+t*1.1,3.62-d*4*t*(1-t)*.6,w+.03];uCyl(a,f(k/6),f((k+1)/6),.021,[.2,.2,.2],M.belt,6)}
    for(const x of[-6,3]){B(x-.28,3.5,0,x+.28,3.6,.28,SWP.grey,M.plate);/* hung from a channel across the bridge */B(x-.05,3.6,0,x+.05,3.64,.7,SWN,M.steel);lampB(x-.21,3.488,0,x+.21,3.502,.21,[2.0,1.4,.75])}}
  for(const x of[-6.5,6.5])swHeap(a,x,4.2,3,2.2,1.05,x+20);
  /* conveyor housing: a plated trough on skids, ribbed, head drum at each end, belt loaded with what never got moved */
  {const y=1.15;V(-2.25,.02,6.95,2.25,y-.06,8.05,.02,SWP.green,M.plate);for(const s of[-1,1]){const f=7.5+s*.55;for(let k=0;k<=6;k++){const x=-2.2+k*4.4/6;B(x-.03,.05,f,x+.03,y,f+s*.05,SWP.green,M.plate)}B(-2.27,y-.1,f-s*.06,2.27,y+.02,f+s*.055,SWN,M.steel);B(-2.27,0,f-s*.05,2.27,.12,f+s*.055,SWN,M.steel,'b');for(let k=0;k<6;k++)for(const yy of[.25,.8])swBolts(a,[[-1.83+k*4.4/6,yy,f]],[0,0,s],.017);swDrift(a,-2.1,f+s*.05,-.2,f+s*.05,[0,s],.45,.17);swDrift(a,.2,f+s*.05,2.1,f+s*.05,[0,s],.4,.14)}
    for(const s of[-1,1]){uCyl(a,[s*2.12,y-.09,7.05],[s*2.12,y-.09,7.95],.15,SWN,M.steel,18,true);uCyl(a,[s*2.12,y-.09,6.9],[s*2.12,y-.09,8.1],.035,SWN,M.steel,10,true);V(s*2.12-.1,y-.2,6.88,s*2.12+.1,y,6.96,.01,SWN,M.steel)}
    swGrid(a,26,8,(t,v)=>{const x=-2.12+t*4.24,z=7.05+v*.9,e=Math.sin(Math.min(1,Math.min(t,1-t)*7)*1.5708)*Math.sin(v*Math.PI);return[x,y+.03+.17*e*(.25+1.1*swN(x*1.7+3,z*2.2)),z]},()=>[0,1,0],SWN,M.salt);swGrid(a,2,4,(t,v)=>[-2.12+t*4.24,y+.022,7.02+v*.96],()=>[0,1,0],SWN,M.belt);text([-1.1,.52,6.945],[0,0,-1],1.0,.5,SWD.R.plate,4)}
  /* salt sacks, four courses */
  for(const x of[-3.4,3.4])for(let r=0;r<4;r++){const n=4,o=r%2?.1:-.02;for(let k=0;k<n;k++)for(const w of[-.145,.145])swSack(a,x-1.1+.275+k*.55+(k===n-1&&o>0?-o*.6:o*.6),r*.205,9.9+w+uR(-.012,.012),.58,.232,.315,uR(-.06,.06),(t=>[.35*t,.305*t,.24*t])(uR(.75,1.12)))}
  for(const x of[-3.4,3.4])for(let k=0;k<22;k++)swCrumb(a,x+uR(-1.4,1.4),9.9+uR(-.8,.8),uR(.012,.05));
  /* floodlight masts */
  for(const x of[-11,11]){const z=11.5;swH2(a,x,z,.0,7,.35,.35,SWZ,41);V(x-.32,0,z-.32,x+.32,.1,z+.32,.02,SWN,M.conc);swBolts(a,[[x-.24,.1,z-.24],[x+.24,.1,z-.24],[x-.24,.1,z+.24],[x+.24,.1,z+.24]],[0,1,0],.02);uCyl(a,[x-.9,7.05,z],[x+.9,7.05,z],.05,SWZ,41,10,true);for(const s of[-.5,.5]){V(x+s-.34,6.98,z-.29,x+s+.34,7.38,z+.12,.03,SWP.dark,M.steel);for(let k=0;k<6;k++)B(x+s-.28+k*.1,7.05,z+.12,x+s-.26+k*.1,7.32,z+.2,SWP.dark,M.steel);lampB(x+s-.28,7.02,z-.305,x+s+.28,7.3,z-.295,[2.2,1.45,.7])}uCyl(a,[x+.19,.4,z],[x+.19,7,z],.02,[.14,.14,.14],M.belt,6);swDrift(a,x-.3,z-.3,x+.3,z-.3,[0,-1],.3,.09)}
  /* low walls closing the gaps by the pump house */
  V(-13.25,0,11,-12.75,2.2,14,.035,SWN,M.conc);for(const z of[12,13])for(const s of[-1,1])B(-13+s*.25,.02,z-.008,-13+s*.2515,2.17,z+.008,[.32,.31,.29],M.conc);for(const s of[-1,1])swDrift(a,-13+s*.25,11.1,-13+s*.25,13.9,[s,0],.5,.17);
  /* fence between mid and Tank Row */
  {const f0=12.45,f1=12.75;S('z',3,12,f0,f1,0,2.6,M.tin,{cap:1});for(let u=3.2;u<12.1;u+=2.2)for(const s of[-1,1]){const x=12.6+s*.165;B(x-.02,0,u-.065,x+.02,2.72,u+.065,SWN,M.steel,'b')}for(const s of[-1,1])for(const y of[.5,2.05])B(12.6+s*.15,y,3,12.6+s*.172,y+.07,12,SWN,M.steel);for(let u=3.2;u<11.2;u+=uR(1.8,3))for(const s of[-1,1])swDrift(a,12.6+s*.16,u,12.6+s*.16,Math.min(11.9,u+uR(1.2,2.6)),[s,0],.45,.16)}
  /* ---------- Tank Row ---------- */
  /* the dock: cast in bays with a steel nosing, timber fenders, a painted edge, iron stains */
  for(let k=0;k<3;k++){const z0=k*7/3,z1=(k+1)*7/3;if(k)V(17,0,z0+.01,22,1.2,z1-(k<2?.01:0),.025,SWN,M.conc);else{B(17,0,0,22,1.2,z1-.01,SWN,M.conc,'b')}}B(17.03,.02,0,21.97,1.178,6.97,[.3,.29,.28],M.conc);
  B(16.985,1.1,0,17.07,1.206,7,SWN,M.steel);uFace(a,[17.09,1.206,0],[17.24,1.206,0],[17.24,1.206,6.95],[17.09,1.206,6.95],[0,1,0],SWP.yel,M.paint);for(const z of[1.1,3.3,5.5]){V(16.94,.18,z-.13,17.02,1.1,z+.13,.015,SWN,M.woodV);swBolts(a,[[16.94,.36,z],[16.94,.92,z]],[-1,0,0],.026)}
  for(let k=0;k<3;k++){const z0=7+k*.7,h=1.2-(k+1)*.3;V(17,0,z0,22,h,z0+.7,.02,SWN,M.conc);B(17.1,h-.03,z0+.655,21.9,h+.004,z0+.706,SWN,M.steel)}swDrift(a,17.2,9.1,21.8,9.1,[0,1],.55,.14);for(let k=0;k<2;k++)swDrift(a,17,.3+k*3.4,17,3.2+k*3.4,[-1,0],.55,.2);
  /* parapet of bolted plate */
  {const x=21.85;B(x-.12,1.2,1.2,x+.12,1.74,6.4,SWP.green,M.plate,'b');B(x-.15,1.74,1.2,x+.15,1.8,6.4,SWN,M.steel);for(let z=1.25;z<6.45;z+=1.03)for(const s of[-1,1])B(x+s*.12,1.2,z-.03,x+s*.15,1.76,z+.03,SWN,M.steel)}
  swCrate(a,17.7,1.2,1,18.9,2.4,2.2);
  /* sectional brine tanks: 1.05 x 1.1 m pressed panels bolted flange to flange */
  {const X0=20.5,Z0=9.4,W=4.2,P=.045,pc=SWP.grey;const face=(o,r,n)=>{for(let i=0;i<4;i++)for(let j=0;j<4;j++){const u0=i*1.05,v0=j*1.1,Q=(u,v,d)=>[o[0]+r[0]*(u0+u)+n[0]*d,v0+v,o[2]+r[2]*(u0+u)+n[2]*d];
      /* flange rim, then a dished field with a raised diamond in the middle */
      const LV=[[0,0,P],[.055,.055,P],[.085,.085,-.045],[.20,.21,-.05],[.43,.455,.03]],w=1.05,h=1.1,sq=(q,e)=>[Q(q[0],q[1],q[2]),Q(w-q[0],q[1],q[2]),Q(w-q[0],h-q[1],q[2]),Q(q[0],h-q[1],q[2])][e];
      for(let l=0;l<4;l++)for(let e=0;e<4;e++){const A1=sq(LV[l],e),B1=sq(LV[l],(e+1)%4),C1=sq(LV[l+1],(e+1)%4),D1=sq(LV[l+1],e);uFace(a,A1,B1,C1,D1,n,pc.map(v=>v*[1.1,.68,.88,[.86,.98,1.12,.98][e]][l]),M.tank)}{const q=[0,1,2,3].map(e=>sq(LV[4],e));uFace(a,q[0],q[1],q[2],q[3],n,pc,M.tank)}
      for(let k=0;k<4;k++){swBolts(a,[Q(.028,.14+k*.27,P)],n,.013);swBolts(a,[Q(.13+k*.265,.028,P)],n,.013)}}};
    face([X0,0,Z0],[1,0,0],[0,0,-1]);face([X0,0,Z0+W],[1,0,0],[0,0,1]);face([X0,0,Z0],[0,0,1],[-1,0,0]);face([X0+W,0,Z0],[0,0,1],[1,0,0]);
    B(X0-.05,0,Z0-.05,X0+W+.05,.1,Z0+W+.05,SWN,M.conc);B(X0-.07,4.34,Z0-.07,X0+W+.07,4.42,Z0+W+.07,SWN,M.steel);B(X0+.0,4.42,Z0,X0+W,4.46,Z0+W,SWN,M.wood);V(21.0,4.46,9.9,24.2,4.9,13.1,.03,SWN,M.wood);
    /* angle at the corners */for(const x of[X0-.05,X0+W+.05])for(const z of[Z0-.05,Z0+W+.05])B(x-.025,0,z-.025,x+.025,4.36,z+.025,SWN,M.steel,'b');
    /* outlet main to the valve chamber, on saddles; level gauge, lamp, ladder, name */
    swPipe(a,[20.46,2.95,11.5],[17.2,2.95,11.5],.2,M.plate,SWP.green,1.6);uCyl(a,[17.2,3.0,11.5],[17.2,.02,11.5],.2,SWP.green,M.plate,16,true);for(const y of[1.45,2.6])uCyl(a,[17.2,y,11.5],[17.2,y+.06,11.5],.27,SWN,M.steel,16,true);uCyl(a,[17.2,.02,11.5],[17.2,.09,11.5],.3,SWN,M.steel,16,true);uCyl(a,[18.6,3.15,11.5],[18.6,3.36,11.5],.05,SWN,M.steel,10,true);swWheel(a,[18.6,3.4,11.5],[0,1,0],.2,SWP.red);beam(a,[20.46,2.1,11.5],[19.5,2.78,11.5],.07,SWN);
    B(21.32,.7,9.33,21.36,4.2,9.352,SWN,M.steel);text([21.55,2.2,9.35],[0,0,-1],.34,1.36,SWD.R.gauge,1);uCyl(a,[21.34,.7,9.31],[21.34,4.1,9.31],.018,[.36,.40,.38],41,8);V(22.28,3.86,9.29,22.92,4.2,9.36,.01,SWP.dark,M.steel);lampB(22.33,3.93,9.278,22.87,4.13,9.292,[2.0,.42,.24]);
    text([23.4,2.75,9.352],[0,0,-1],1.7,.425,SWD.R.brine,5);text([20.448,3.72,11.5],[-1,0,0],2.6,.65,SWD.R.brine,5);text([20.448,1.72,12.85],[-1,0,0],1.2,.3,SWD.R.deep,7);
    for(const[u0,v0,u1,v1,n]of[[20.45,9.6,20.45,11.1,[-1,0]],[20.45,11.9,20.45,13.5,[-1,0]],[20.7,9.35,24.4,9.35,[0,-1]],[20.7,13.65,24.4,13.65,[0,1]]])swDrift(a,u0,v0,u1,v1,n,.6,.24)}
  /* valve chamber at the foot of the steps */
  {const x=16.5,z=10.2;V(x-.65,0,z-.65,x+.65,.98,z+.65,.03,SWN,M.conc);B(x-.68,.98,z-.68,x+.68,1.04,z+.68,SWN,M.steel);for(const s of[-1,1])V(x+s*.33-.31,1.04,z-.6,x+s*.33+.31,1.1,z+.6,.012,SWP.yel,M.plate);for(const s of[-1,1]){uCyl(a,[x+s*.12,1.1,z-.1],[x+s*.12,1.14,z-.1],.012,SWN,M.steel,6);uCyl(a,[x+s*.12,1.1,z+.1],[x+s*.12,1.14,z+.1],.012,SWN,M.steel,6);uCyl(a,[x+s*.12,1.14,z-.1],[x+s*.12,1.14,z+.1],.012,SWN,M.steel,6)}for(const s of[-1,1])swDrift(a,x+s*.65,z-.6,x+s*.65,z+.6,[s,0],.4,.14);swDrift(a,x-.6,z+.65,x+.6,z+.65,[0,1],.4,.13)}
  /* pipe run along the fence on brackets, drips crusted under the joints */
  swPipe(a,[25.2,3.1,0],[25.2,3.1,24],.2,M.steel,SWN,3);swPipe(a,[24.6,3.6,0],[24.6,3.6,24],.13,41,SWZ,4);for(let z=1.5;z<=22;z+=3){B(24.4,2.8,z-.05,26,2.88,z+.05,SWN,M.steel);B(24.5,3.42,z-.04,26,3.47,z+.04,SWN,M.steel);beam(a,[25.95,2.2,z],[24.9,2.82,z],.05,SWN)}
  /* ---------- loose stuff (ankle high) ---------- */
  for(let k=0;k<420;k++){const x=uR(-25.5,25.5),z=uR(.2,25.5);if(COLL.some(b=>x>b.x0-.05&&x<b.x1+.05&&z>b.z0-.05&&z<b.z1+.05&&b.y0<.1)||x<-14.9&&x>-23.6&&z<9.3)continue;swCrumb(a,x,z,uR(.01,.045)*(uR(0,1)<.1?1.7:1),0,k%4?M.salt:M.conc)}
  for(const[x,z,ry]of[[9.6,16.3,.3],[-16.6,12.4,1.2],[14.2,20.6,2.2],[-9.6,2.8,.7],[14.9,5.2,1.5],[-20,20.2,2.8]]){const c=Math.cos(ry),s=Math.sin(ry);swGrid(a,8,2,(t,v)=>{const u=(t-.5)*1.1,w=(v-.5)*.62,y=.006+.035*swN(u*2+x,w*2)*(1-Math.pow(Math.abs(v*2-1),4))*(1-Math.pow(Math.abs(t*2-1),4));return[x+u*c+w*s,y,z-u*s+w*c]},()=>[0,1,0],SWN,M.steel)}
  for(const[x,z,ry,l]of[[-12.2,8.6,.4,1.6],[10.4,8.9,2.0,1.4],[15.6,15.2,.2,1.8],[-17.2,16.2,1.4,1.5],[-5.4,14.6,2.5,1.3]]){const c=Math.cos(ry)*l/2,s=Math.sin(ry)*l/2;MAT=M.wood;beam(a,[x-c,.034,z-s],[x+c,.034,z+s],.075,SWN);MAT=M.steel}
  /* ---------- the cart lines ---------- */
  swTrack(a,'x',-14.95,11.7,6.25);swDrift(a,11.3,6.6,12.2,6.6,[0,-1],.7,.1);
  swTrack(a,'z',0,13.2,14.9);
  /* the cart in the lane: a riveted tub on a spoked-wheel chassis, still loaded */
  {const x=14.9,pc=SWP.red.map(v=>v*1.05),X=(q,y,z)=>[x+q,y,z];for(const s of[-1,1]){uFace(a,X(s*.66,.3,0),X(s*.66,.3,.95),X(s*.735,1.02,.97),X(s*.735,1.02,0),[s,-.1,0],pc,M.plate);uFace(a,X(s*.70,1.02,0),X(s*.70,1.02,.94),X(s*.67,.85,.94),X(s*.67,.85,0),[-s,0,0],pc,M.plate);
      B(x+s*.70,1.0,0,x+s*.76,1.07,1.0,SWN,M.steel);for(const z of[.32,.92])swRib(a,X(s*.70,.66,z),[s*.1,.995,0],[s*.995,-.1,0],.7,.045,.03,pc,M.plate);
      uCyl(a,X(s*.44,.2,.6),X(s*.56,.2,.6),.2,SWN,M.steel,20,true);uCyl(a,X(s*.40,.2,.6),X(s*.44,.2,.6),.235,SWN,M.steel,20,true);uCyl(a,X(s*.56,.2,.6),X(s*.60,.2,.6),.06,SWN,M.steel,10,true);B(x+s*.60,.13,.46,x+s*.68,.36,.74,SWN,M.steel);B(x+s*.60,.24,0,x+s*.68,.34,.98,SWN,M.steel)}
    uFace(a,X(-.66,.3,.95),X(.66,.3,.95),X(.735,1.02,.97),X(-.735,1.02,.97),[0,-.05,1],pc,M.plate);B(x-.76,1.0,.94,x+.76,1.07,1.0,SWN,M.steel);B(x-.58,.05,0,x+.58,.32,.93,[.2,.19,.18],M.steel,'b');for(const s of[-1,1]){uCyl(a,X(s*.42,.3,.95),X(s*.42,.3,1.0),.07,SWN,M.steel,12,true);swRib(a,X(s*.4,.66,.96),[0,1,0],[0,0,1],.62,.045,.03,pc,M.plate)}
    swGrid(a,16,8,(t,v)=>[x-.7+1.4*t,.99+.2*Math.sin(t*Math.PI)*Math.pow(1-v*v,.6)*(.7+.5*swN(t*5+2,v*4)),v*.95],()=>[0,1,0],SWN,M.salt);swDrift(a,x-.7,1.0,x+.7,1.0,[0,1],.35,.1);for(let k=0;k<16;k++)swCrumb(a,x+uR(-1.1,1.1),uR(.9,1.6),uR(.012,.05))}
  /* ruts from the last lorry in: crust pushed up in broken ridges either side of each wheel track (the tracks are in the ground shader) */
  for(const x of[-12.48,-10.92])for(const e of[-1,1])for(let z=.4;z<9.8;z+=uR(1.2,2.2)){const z1=Math.min(10,z+uR(.8,1.9)),x0=x+e*.17;swGrid(a,5,3,(t,v)=>[x0+e*(.02+v*.2)+.03*Math.sin(z*3+t*4),(.045*swN(z*2+t*3,x+e))*Math.sin(Math.min(1,v*1.15)*Math.PI*.85)*Math.sin(t*Math.PI)-.003-(v>.99||v<.01||t<.01||t>.99?.008:0),z+(z1-z)*t],()=>[0,1,0],[.7,.7,.7],M.salt)}
  /* ---------- things that move a little in the wind ---------- */
  {/* a dead cage lamp on its cable under the gantry */const o=a.length,x=-1.365,z=.45;uCyl(a,[x,3.64,z],[x,2.98,z],.014,[.2,.2,.2],M.belt,6);uCyl(a,[x,2.98,z],[x,2.86,z],.05,SWN,M.steel,10,true);uCyl(a,[x,2.86,z],[x,2.76,z],.05,SWP.grey,M.plate,14,true,.17);for(let k=0;k<6;k++){const an=k/6*6.283;uCyl(a,[x+Math.cos(an)*.09,2.77,z+Math.sin(an)*.09],[x+Math.cos(an)*.06,2.6,z+Math.sin(an)*.06],.008,SWN,M.steel,5)}uCyl(a,[x,2.61,z],[x,2.595,z],.075,SWN,M.steel,10,true);swSway(a,o,(X,y)=>(3.62-y)*17)}
  {/* chain off the torn end */const o=a.length;for(let k=0;k<9;k++){const y=2.28-k*.062,q=k%2;swB(a,9.24-(q?.022:.007),y-.07,.71-(q?.007:.022),9.24+(q?.022:.007),y,.71+(q?.007:.022),SWN,M.steel)}swSway(a,o,(X,y)=>(2.3-y)*26)}
  /* rags of old sacking along the lean-to's edge, warning tape torn loose on the barriers, a lifted roof sheet */
  for(const[x,w,l]of[[-5.9,.42,.55],[-3.7,.3,.4],[1.1,.36,.5],[4.8,.46,.62]]){const o=a.length;for(const f of[-1,1])swGrid(a,3,5,(t,v)=>[x+w*(t-.5)*(1-.35*v*swN(t*4,x)),3.48-l*v*(.75+.25*swN(t*6+x,3)),22.592+.03*v*Math.sin(t*7+v*3)],()=>[0,0,f],[.34,.3,.24],M.sack);swSway(a,o,(X,y)=>(3.48-y)*20)}
  for(const s of[-1,1]){const o=a.length,x=s*6.5;for(const f of[-1,1])swGrid(a,8,1,(t,v)=>[x-.36-.02*t,.98-.5*t+.05*v,9.7+.34*t+.05*Math.sin(t*9)],()=>[f,0,0],SWP.yel,M.paint);swSway(a,o,(X,y,z)=>(z-9.7)*45)}
  {const o=a.length;for(const f of[-1,1])swGrid(a,6,4,(t,v)=>[3.2+.96*t,3.6+.34*Math.pow(1-v,2)*(.4+.6*t),22.52+.9*v],()=>[0,f,-.3*f],SWN,M.steel);swSway(a,o,(X,y)=>(y-3.62)*24)}
  MAT=0;swMirror(a,A);swMirror(g,G);
  /* ---------- each end's paint: bay numbers on boards, on the silo and the baffles ---------- */
  for(const s of[-1,1]){const n=SW_BAY(s),c=SW_PAINT(s),R=SWD.R['n'+n],bd=(x,y,z,f,h)=>{swBev(A,x-h/2,y-h/2,Math.min(z,z+f*.075),x+h/2,y+h/2,Math.max(z,z+f*.075),.012,c,M.plate);uDecal(A,[x,y,z+f*.078],0,[0,1,0],[0,0,f],h*.86,h*.86,R,4)};
    bd(0,4.1,s*11.5,-s,1.6);bd(0,4.1,s*15.5,s,1.6);for(const x of[-13,13])bd(x,1.55,s*15.05-(-s)*.04,-s,1.15);swB(A,-1.1,5.35,s*11.4,1.1,6.05,s*11.425,c,M.plate)}
  /* everything but the paint is a mirror pair: nothing on this map favours a side */}
/* dust blowing low across the yard: big soft faint puffs at shin height, thickest mid-drift. Kept under knee height and under 7% so nobody is hidden */
function swDust(put,arr,rt,eye){for(let i=0;i<22;i++){const h1=swH(i,1.7),h2=swH(i,5.3),k=(h1+rt*(.014+.008*h2))%1,x=-26+52*k,zz=.8+24*h2,z=(i%2?1:-1)*zz+1.3*Math.sin(rt*.13+i);if(x<-14.4&&Math.abs(z)<9.6)continue;if((x-eye[0])**2+(z-eye[2])**2<4)continue;const gust=.55+.45*Math.sin(rt*.35+i*1.9);put(arr,x,.2+.12*h1,z,.7+.7*h1,.065*Math.sin(k*3.1416)*gust,i+rt*.1)}}
/* Ultra light: golden hour. The sun is lower and warmer than on High (same side-on direction, so both halves are lit alike),
   the sky overhead dustier. Ambient stays up so a player in the long shadows is still easy to see. */
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.saltworks_u)ENVS.saltworks_u={sky:[.80,.58,.44],zen:[.41,.385,.455],fog:[.67,.545,.455],sun:[1.54,1.07,.70],sunDir:[.89,.456,0],amb:[1.1,1.04,1.08],fd:.0062,halo:[1.0,.75,.5],cloud:.3,bloom:.13,bounce:.42,lightK:1,shaft:.45,aa:1}}}
