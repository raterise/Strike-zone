/* ================= Graphics FX (Medium and High detail) =================
   sun shadows (whole map baked once + a sharp moving map for players), contact shadows
   where walls meet the ground, sky dome, bloom, colour grade, FXAA, bullet holes and scorch marks */
let PERF=null;
const SUN=(()=>{const v=[.45,.62,.64],l=Math.hypot(...v);return v.map(x=>x/l)})();
function lookAtM(e,t,up){let z=[e[0]-t[0],e[1]-t[1],e[2]-t[2]];const zl=Math.hypot(...z);z=z.map(v=>v/zl);
  let x=[up[1]*z[2]-up[2]*z[1],up[2]*z[0]-up[0]*z[2],up[0]*z[1]-up[1]*z[0]];const xl=Math.hypot(...x);x=x.map(v=>v/xl);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*e[0]+x[1]*e[1]+x[2]*e[2]),-(y[0]*e[0]+y[1]*e[1]+y[2]*e[2]),-(z[0]*e[0]+z[1]*e[1]+z[2]*e[2]),1])}
function orthoM(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1])}
const xf=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const FX={ok:false,on:false};
(()=>{try{
  const mk=(vs,fs,attrs)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));for(const[n,i]of attrs)gl.bindAttribLocation(p,i,n);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);return p};
  const HP='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  /* depth-only pass, depth packed into RGBA so it works on every WebGL1 device */
  FX.dp=mk('attribute vec3 aP;uniform mat4 uVP,uM;\n'+SKIN_GLSL+'void main(){vec4 p=vec4(aP,1.);vec3 n=vec3(0.,1.,0.);skin(p,n);gl_Position=uVP*uM*p;}',
    HP+'void main(){vec4 e=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}',[['aP',A.P],['aJ',AJ],['aW',AW]]);
  FX.dU={uVP:gl.getUniformLocation(FX.dp,'uVP'),uM:gl.getUniformLocation(FX.dp,'uM'),uB:gl.getUniformLocation(FX.dp,'uB'),uSkin:gl.getUniformLocation(FX.dp,'uSkin')};
  /* full-screen passes */
  const QV='attribute vec2 aQ;varying vec2 vU;void main(){vU=aQ*.5+.5;gl_Position=vec4(aQ,0.,1.);}';
  /* the sky quad sits exactly on the far plane: drawn after the solid world with depth test LEQUAL, it only shades
     pixels nothing was drawn on (clear sky), instead of the whole screen */
  const SKYV='attribute vec2 aQ;varying vec2 vU;void main(){vU=aQ*.5+.5;gl_Position=vec4(aQ,1.,1.);}';
  FX.sky=mk(SKYV,HP+`varying vec2 vU;uniform vec3 uF,uR,uUp,uSun,uFog,uZen,uHalo;uniform vec2 uT;uniform float uCl,uTm,uZK;
    /* hash without sin(): sin of large numbers is imprecise on many laptop GPUs and the clouds went blocky as time grew */
    float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
    float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=n1(p)*a;p=p*2.03+vec2(3.1,1.7);a*=.5;}return v;}
    void main(){vec3 d=normalize(uF+uR*(vU.x*2.-1.)*uT.x+uUp*(vU.y*2.-1.)*uT.y);float sd=max(dot(d,uSun),0.);
      vec3 hz=mix(uFog,uHalo,pow(sd,5.)*.55);vec3 zen=mix(uFog*vec3(.9,.86,.84),uZen,uZK);vec3 c=mix(hz,zen,smoothstep(.02,.55,d.y));
      c+=mix(vec3(1.,.72,.45),vec3(1.,.95,.85),uZK)*(pow(sd,48.)*.55+pow(sd,600.)*1.4)*(uCl>1.5?.08:1.);
      if(uCl>0.&&d.y>0.){vec2 p=d.xz/(d.y+.35)*2.2+vec2(uTm*.012,uTm*.004);vec2 w=vec2(fb(p*.3),fb(p*.3+5.2));float f=fb(p*.45+w*1.4)*.75+n1(p*.12)*.35;float cov=uCl>1.5?.82+.18*smoothstep(.35,.75,f):smoothstep(.57,.72,f)*uCl;/* 2 = overcast: a whole deck, thicker and thinner */
        float sh=fb(p*1.1+vec2(.3,.7));vec3 cc=uCl>1.5?mix(uZen*1.15,uFog*1.12,sh*.7+f*.3)+vec3(.12,.1,.08)*pow(sd,4.):mix(vec3(.78,.81,.88),vec3(1.,.99,.96),sh)+vec3(1.,.9,.7)*pow(sd,6.)*.3;c=mix(c,cc,cov*smoothstep(.04,.22,d.y)*.97);}
      c=mix(c,uFog*.92,smoothstep(.0,-.25,d.y));gl_FragColor=vec4(c,1.);}`,[['aQ',A.P]]);
  FX.bright=mk(QV,HP+`varying vec2 vU;uniform sampler2D uT;uniform vec2 uPx;
    vec3 tap(vec2 o){vec3 c=texture2D(uT,vU+o*uPx).rgb;float l=max(c.r,max(c.g,c.b));return c*smoothstep(.84,1.,l);}
    void main(){gl_FragColor=vec4((tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.25,1.);}`,[['aQ',A.P]]);
  FX.blur=mk(QV,HP+`varying vec2 vU;uniform sampler2D uT;uniform vec2 uD;
    void main(){vec3 c=texture2D(uT,vU).rgb*.227;c+=(texture2D(uT,vU+uD*1.385).rgb+texture2D(uT,vU-uD*1.385).rgb)*.316;c+=(texture2D(uT,vU+uD*3.23).rgb+texture2D(uT,vU-uD*3.23).rgb)*.07;gl_FragColor=vec4(c,1.);}`,[['aQ',A.P]]);
  FX.fin=mk(QV,HP+`varying vec2 vU;uniform sampler2D uT,uB;uniform vec2 uPx;uniform float uTime,uBl,uExp,uAA;uniform vec3 uWarp;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    vec3 fxaa(vec2 uv){vec3 L=vec3(.299,.587,.114);vec3 nw=texture2D(uT,uv+vec2(-1.,-1.)*uPx).rgb,ne=texture2D(uT,uv+vec2(1.,-1.)*uPx).rgb,sw=texture2D(uT,uv+vec2(-1.,1.)*uPx).rgb,se=texture2D(uT,uv+vec2(1.,1.)*uPx).rgb,m=texture2D(uT,uv).rgb;
      float a=dot(nw,L),b=dot(ne,L),c=dot(sw,L),d=dot(se,L),e=dot(m,L),mn=min(e,min(min(a,b),min(c,d))),mx=max(e,max(max(a,b),max(c,d)));if(mx-mn<max(.0312,mx*.125))return m;/* not an edge: the 4 further reads would change nothing */
      vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float dr=max((a+b+c+d)*.03125,1./128.);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+dr),-8.,8.)*uPx;
      vec3 A2=.5*(texture2D(uT,uv+dir*(-1./6.)).rgb+texture2D(uT,uv+dir*(1./6.)).rgb);vec3 B2=A2*.5+.25*(texture2D(uT,uv-dir*.5).rgb+texture2D(uT,uv+dir*.5).rgb);float lb=dot(B2,L);return(lb<mn||lb>mx)?A2:B2;}
    /* Saltworks Ultra: walks along each edge to find how long its steps are, so long shallow edges (handrails, sheet tops) come out
       smooth, and blends lone pixels into their surroundings so hairline parts don't break into dots */
    float lm(vec2 u){return dot(texture2D(uT,u).rgb,vec3(.299,.587,.114));}
    vec3 aaL(vec2 uv){vec3 m3=texture2D(uT,uv).rgb;float m=dot(m3,vec3(.299,.587,.114)),n=lm(uv+vec2(0.,uPx.y)),s=lm(uv-vec2(0.,uPx.y)),e=lm(uv+vec2(uPx.x,0.)),w=lm(uv-vec2(uPx.x,0.));
      float mx=max(m,max(max(n,s),max(e,w))),mn=min(m,min(min(n,s),min(e,w))),rg=mx-mn;if(rg<max(.028,mx*.1))return m3;
      float ne=lm(uv+uPx),sw=lm(uv-uPx),nw=lm(uv+vec2(-uPx.x,uPx.y)),se=lm(uv+vec2(uPx.x,-uPx.y));
      float eh=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e),ev=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);bool hz=eh>=ev;
      float l1=hz?s:w,l2=hz?n:e,g1=abs(l1-m),g2=abs(l2-m),st=hz?uPx.y:uPx.x,gs=max(g1,g2)*.25,la;if(g1>=g2){st=-st;la=.5*(l1+m);}else la=.5*(l2+m);
      vec2 c0=uv+(hz?vec2(0.,st*.5):vec2(st*.5,0.)),of=hz?vec2(uPx.x,0.):vec2(0.,uPx.y),a=c0-of,b=c0+of;float da=lm(a)-la,db=lm(b)-la;bool ra=abs(da)>=gs,rb=abs(db)>=gs;
      for(int i=0;i<7;i++){if(ra&&rb)break;float k=i<3?1.:i<5?2.:5.;if(!ra){a-=of*k;da=lm(a)-la;ra=abs(da)>=gs;}if(!rb){b+=of*k;db=lm(b)-la;rb=abs(db)>=gs;}}
      float d1=hz?uv.x-a.x:uv.y-a.y,d2=hz?b.x-uv.x:b.y-uv.y,d=min(d1,d2),off=((d1<d2?da:db)<0.)!=(m<la)?.5-d/(d1+d2):0.;
      float sub=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/rg,0.,1.);sub=sub*sub*(3.-2.*sub);off=max(off,sub*sub*.7);return texture2D(uT,uv+(hz?vec2(0.,off*st):vec2(off*st,0.))).rgb;}
    /* speed warp for dashes and double jumps: x strength, yz the screen direction of travel. The edges bulge slightly
       inward, streak outward from a point nudged toward where you're going, and split a little red/blue. Centre untouched */
    vec3 warp(){vec2 ctr=vec2(.5)+uWarp.yz*.14,d=vU-ctr;float e=length(vec2(d.x*1.3,d.y)),m=smoothstep(.14,.6,e)*uWarp.x;
      vec2 uv=vU-d*m*.05,st=d*m*.11,ca=d*m*.009;vec3 a=texture2D(uT,uv).rgb*.24;for(int i=1;i<7;i++)a+=texture2D(uT,uv-st*float(i)/6.).rgb*(.2-float(i)*.02);a/=.24+1.2-.42;
      a.r=mix(a.r,texture2D(uT,uv+ca).r,min(1.,m*2.));a.b=mix(a.b,texture2D(uT,uv-ca).b,min(1.,m*2.));return a;}
    void main(){vec3 c=((uWarp.x>.002?warp():uAA>.5?aaL(vU):fxaa(vU))+texture2D(uB,vU).rgb*uBl)*uExp;
      float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,.9);
      c=mix(c*vec3(.93,.99,1.05),c*vec3(1.07,1.,.9),smoothstep(.15,.75,l));
      c=max((c-.5)*1.1+.5,0.);c=mix(c,.8+.2*(1.-exp(-(c-.8)*5.)),step(.8,c));
      vec2 q=vU-.5;c*=1.-.32*pow(length(q*vec2(1.15,1.))*1.35,2.4);c*=1.04;
      c+=(h(vU*vec2(1931.,1373.)+uTime)-.5)*.022;gl_FragColor=vec4(c,1.);}`,[['aQ',A.P]]);
  const loc=(p,ns)=>{const o={};for(const n of ns)o[n]=gl.getUniformLocation(p,n);return o};
  FX.skyU=loc(FX.sky,['uF','uR','uUp','uSun','uFog','uT','uZen','uHalo','uCl','uTm','uZK']);FX.brU=loc(FX.bright,['uT','uPx']);FX.blU=loc(FX.blur,['uT','uD']);FX.fiU=loc(FX.fin,['uT','uB','uPx','uTime','uBl','uExp','uAA','uWarp']);
  FX.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,FX.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);
  /* 1x1 white texture so unused samplers never point at nothing */
  FX.white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,FX.white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
  for(let u=0;u<3;u++){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,FX.white)}gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(prog);FX.ok=true}catch(e){console.warn('FX off',e);FX.ok=false;gl.useProgram(prog)}})();
function fxTex(w,h,lin,data,fmt){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);fmt=fmt||gl.RGBA;gl.texImage2D(gl.TEXTURE_2D,0,fmt,w,h,0,fmt,gl.UNSIGNED_BYTE,data||null);
  const f=lin?gl.LINEAR:gl.NEAREST;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function fxFreeTarget(target){gl.deleteTexture(target.tex);gl.deleteFramebuffer(target.fb);if(target.rb)gl.deleteRenderbuffer(target.rb)}
function fxTarget(w,h,lin,depth,old){if(old&&old.w===w&&old.h===h)return old;if(old)fxFreeTarget(old);
  const tex=fxTex(w,h,lin),fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);let rb=null;
  if(depth){rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,depth===2?gl.DEPTH_STENCIL:gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,depth===2?gl.DEPTH_STENCIL_ATTACHMENT:gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb)}
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok)throw new Error('fbo');return{fb,tex,rb,w,h}}
/* draw with the depth program: point the shared uniform names at it so drawChar etc. work unchanged */
function fxDepthBegin(fb,w,h,vp){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,w,h);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(FX.dp);
  FX.saveU={uM:U.uM,uVP:U.uVP,uTint:U.uTint,uEm:U.uEm,uB:U.uB,uSkin:U.uSkin};U.uM=FX.dU.uM;U.uVP=FX.dU.uVP;U.uB=FX.dU.uB;U.uSkin=FX.dU.uSkin;U.uTint=null;U.uEm=null;gl.uniformMatrix4fv(FX.dU.uVP,false,vp)}
function fxDepthEnd(){Object.assign(U,FX.saveU);gl.useProgram(prog);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
const LVIEW=lookAtM(SUN.map(v=>v*300),[0,0,0],[0,1,0]);
/* an environment can turn the sun (ENVS.<map>.sunDir); every other map and preset gets the usual direction back */
const SUN0=SUN.slice();let SUN_ALT=false;
function setSunDir(d){const v=d||SUN0,l=d?Math.hypot(...d):1;if(!d&&!SUN_ALT)return;SUN_ALT=!!d;for(let i=0;i<3;i++)SUN[i]=v[i]/l;LVIEW.set(lookAtM(SUN.map(v=>v*300),[0,0,0],[0,1,0]));FX.bakedFor=null}
/* whole-map sun shadow: rendered once per map */
function fxBakeStatic(medium=false){const S2=Math.min(medium?2048:gUltra()?8192:4096,gl.getParameter(gl.MAX_TEXTURE_SIZE));FX.sS=fxTarget(S2,S2,false,1,FX.sS);
  const E=MAP+8;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(const x of[-E,E])for(const y of[-1,30])for(const z of[-E,E]){const p=xf(LVIEW,[x,y,z]);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);z0=Math.min(z0,p[2]);z1=Math.max(z1,p[2])}
  const n=-z1-5,f=-z0+5;FX.LS=mul(orthoM(x0,x1,y0,y1,n,f),LVIEW);FX.sTs=1/S2;FX.sBias=.08/(f-n);
  fxDepthBegin(FX.sS.fb,S2,S2,FX.LS);gl.cullFace(gl.FRONT);gl.uniformMatrix4fv(U.uM,false,I4);draw(staticMesh);if(typeof SWAY_MESH!=='undefined'&&SWAY_MESH)draw(SWAY_MESH);/* trees and laundry still cast their (still) shadows */gl.cullFace(gl.BACK);fxDepthEnd();
  if(FX.bakedFor!==staticMesh||!FX.ao)fxBakeAO();FX.bakedFor=staticMesh;FX.bakedAtMedium=medium?0:gUltra()?2:1}
/* contact shadows: a blurred top-down map of everything standing on the ground */
function fxBakeAO(){const res=4,N=Math.min(1024,Math.ceil(2*MAP*res)),sc=N/(2*MAP),g=new Float32Array(N*N);
  for(const b of COLL){if(b.y0>.4||b.y1<.35)continue;const i0=Math.max(0,Math.floor((b.x0+MAP)*sc)),i1=Math.min(N-1,Math.ceil((b.x1+MAP)*sc)-1),j0=Math.max(0,Math.floor((b.z0+MAP)*sc)),j1=Math.min(N-1,Math.ceil((b.z1+MAP)*sc)-1);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)g[j*N+i]=1}
  const t=new Float32Array(N*N),r=Math.round(1.1*sc),blur=(src,dst,dx,dy)=>{for(let j=0;j<N;j++){let s=0;for(let k=-r;k<=r;k++){const i=cl(k,0,N-1);s+=dx?src[j*N+i]:src[i*N+j]}
      for(let i=0;i<N;i++){if(dx)dst[j*N+i]=s/(2*r+1);else dst[i*N+j]=s/(2*r+1);const a=cl(i-r,0,N-1),b2=cl(i+r+1,0,N-1);s+=dx?src[j*N+b2]-src[j*N+a]:src[b2*N+j]-src[a*N+j]}}};
  for(let p=0;p<2;p++){blur(g,t,1,0);blur(t,g,0,1)}
  const px=new Uint8Array(N*N);for(let k=0;k<N*N;k++)px[k]=Math.round(255*(1-Math.min(.78,g[k]*1.05)));
  if(FX.ao)gl.deleteTexture(FX.ao);gl.activeTexture(gl.TEXTURE2);FX.ao=fxTex(N,N,true,px,gl.LUMINANCE);gl.activeTexture(gl.TEXTURE0);FX.aoM=[-MAP,-MAP,1/(2*MAP)]}
/* sharp sun shadow for players, turrets and grenades around the camera */
function fxDynShadow(eye){const S2=gUltra()?2048:1024,Rr=24;FX.sD=fxTarget(S2,S2,false,1,FX.sD);const c=xf(LVIEW,eye),ts=2*Rr/S2,cx=Math.round(c[0]/ts)*ts,cy=Math.round(c[1]/ts)*ts,n=-c[2]-120,f=-c[2]+120;
  FX.LD=mul(orthoM(cx-Rr,cx+Rr,cy-Rr,cy+Rr,n,f),LVIEW);FX.dTs=1/S2;FX.dBias=.03/(f-n);
  fxDepthBegin(FX.sD.fb,S2,S2,FX.LD);
  for(const p of players){if(p.dead||Math.hypot(p.x-eye[0],p.z-eye[2])>18)continue;/* nobody notices a far character's shadow; 18 m keeps every shadow you can see clearly */if(p===kcHide)continue;drawChar(p)}
  if(typeof turrets!=='undefined')for(const t of turrets){gl.uniformMatrix4fv(U.uM,false,modelM(t.x,t.y,t.z,0,0));draw(M.turBase);gl.uniformMatrix4fv(U.uM,false,modelM(t.x,t.y+1.15,t.z,t.yaw,t.pitch));draw(t.kind==='sam'&&SAM_M?SAM_M:M.turGun)}
  if(typeof helis!=='undefined'&&HELI_M)for(const h of helis)if(h.x!=null&&Math.hypot(h.x-eye[0],h.z-eye[2])<Rr+30){gl.uniformMatrix4fv(U.uM,false,modelM(h.x,h.y,h.z,h.yaw,.08));draw(HELI_M)}
  if(typeof crates!=='undefined'&&CRATE_M)for(const c of crates)if(c.alive&&c.t>=c.land){gl.uniformMatrix4fv(U.uM,false,modelM(c.x,c.y,c.z,c.a,0));draw(CRATE_M)}
  fxDepthEnd()}
/* per-frame: decide whether the post chain is on, make targets, render shadows; returns true when the scene should go to the off-screen buffer */
function fxBegin(eye){FX.on=FX.ok&&S.gfx!=='low'&&!(PERF&&PERF.noFx);if(!FX.on){gl.uniform1f(U.uShOn,0);gl.uniform1f(U.uAOOn,0);gl.uniform1f(U.uHF,0);return false}
  const medium=S.gfx==='medium';
  try{if(FX.bakedFor!==staticMesh||FX.bakedAtMedium!==(medium?0:gUltra()?2:1))fxBakeStatic(medium);
    if(!medium)fxDynShadow(eye);
    else if(FX.sD){fxFreeTarget(FX.sD);FX.sD=null}
    const W2=C.width,H2=C.height;FX.scn=fxTarget(W2,H2,true,2,FX.scn);const bw=Math.max(1,W2>>2),bh=Math.max(1,H2>>2);FX.b0=fxTarget(bw,bh,true,0,FX.b0);FX.b1=fxTarget(bw,bh,true,0,FX.b1)}
  catch(e){console.warn('FX disabled',e);FX.ok=FX.on=false;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.uniform1f(U.uShOn,0);gl.uniform1f(U.uAOOn,0);gl.uniform1f(U.uHF,0);return false}
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,FX.sS.tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,FX.sD?.tex||FX.white);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,FX.ao);gl.activeTexture(gl.TEXTURE0);
  gl.uniformMatrix4fv(U.uLS,false,FX.LS);if(!medium)gl.uniformMatrix4fv(U.uLD,false,FX.LD);
  gl.uniform4f(U.uShT,FX.sTs,FX.sBias,medium?0:FX.dTs,medium?0:FX.dBias);gl.uniform4f(U.uAOM,FX.aoM[0],FX.aoM[1],FX.aoM[2],0);gl.uniform1f(U.uShOn,medium?1:2);gl.uniform1f(U.uAOOn,0);gl.uniform1f(U.uHF,.38);
  gl.bindFramebuffer(gl.FRAMEBUFFER,FX.scn.fb);gl.viewport(0,0,FX.scn.w,FX.scn.h);return true}
function fxQuad(p){gl.useProgram(p);for(let i=1;i<4;i++)gl.disableVertexAttribArray(i);gl.bindBuffer(gl.ARRAY_BUFFER,FX.quad);gl.vertexAttribPointer(A.P,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,6);for(let i=1;i<4;i++)gl.enableVertexAttribArray(i)}
/* render() asks for the sky with skyLater(); worldPass() draws it straight after the solid map geometry */
let SKY_LATE=null;function skyLater(yaw,pitch,fov,asp){SKY_LATE=[yaw,pitch,fov,asp]}
function skyNow(){if(!SKY_LATE)return;const a=SKY_LATE;SKY_LATE=null;fxSky(a[0],a[1],a[2],a[3])}
function fxSky(yaw,pitch,fov,asp){if(PERF&&PERF.noSky)return;const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),f=[-sy*cp,sp,-cy*cp],r=[cy,0,-sy],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],ty=Math.tan(fov/2),tx=ty*(asp||C.width/C.height);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.useProgram(FX.sky);const K=FX.skyU;gl.uniform3fv(K.uF,f);gl.uniform3fv(K.uR,r);gl.uniform3fv(K.uUp,u);gl.uniform3fv(K.uSun,SUN);gl.uniform3fv(K.uFog,FOG);gl.uniform2f(K.uT,tx,ty);gl.uniform3fv(K.uZen,LIGHT.zen||FOG);gl.uniform1f(K.uZK,LIGHT.zen?1:0);gl.uniform3fv(K.uHalo,LIGHT.halo||[.9,.62,.38]);gl.uniform1f(K.uCl,LIGHT.cloud||0);gl.uniform1f(K.uTm,(performance.now()/1000)%40000);/* keep the cloud drift small (wraps after ~11 h) */fxQuad(FX.sky);
  gl.useProgram(prog);gl.depthFunc(gl.LESS);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)}
function fxEnd(){if(!FX.on)return;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);const s=FX.scn,b0=FX.b0,b1=FX.b1;
  gl.bindFramebuffer(gl.FRAMEBUFFER,b0.fb);gl.viewport(0,0,b0.w,b0.h);gl.useProgram(FX.bright);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.uniform1i(FX.brU.uT,0);gl.uniform2f(FX.brU.uPx,1/s.w,1/s.h);fxQuad(FX.bright);
  const blurPasses=S.gfx==='medium'?1:2;
  for(let k=0;k<blurPasses;k++){gl.useProgram(FX.blur);gl.uniform1i(FX.blU.uT,0);gl.bindFramebuffer(gl.FRAMEBUFFER,b1.fb);gl.bindTexture(gl.TEXTURE_2D,b0.tex);gl.uniform2f(FX.blU.uD,(1+k)/b0.w,0);fxQuad(FX.blur);
    gl.bindFramebuffer(gl.FRAMEBUFFER,b0.fb);gl.bindTexture(gl.TEXTURE_2D,b1.tex);gl.uniform2f(FX.blU.uD,0,(1+k)/b0.h);fxQuad(FX.blur)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,C.width,C.height);gl.useProgram(FX.fin);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b0.tex);
  gl.uniform1i(FX.fiU.uT,0);gl.uniform1i(FX.fiU.uB,1);gl.uniform2f(FX.fiU.uPx,1/s.w,1/s.h);gl.uniform1f(FX.fiU.uTime,(performance.now()%10000)/1000);gl.uniform1f(FX.fiU.uBl,LIGHT.bloom!=null?LIGHT.bloom:.65);gl.uniform1f(FX.fiU.uExp,LIGHT.exp||1);gl.uniform1f(FX.fiU.uAA,gUltra()&&LIGHT.aa?1:0);gl.uniform3fv(FX.fiU.uWarp,typeof speedWarp!=='undefined'&&state==='play'?speedWarp:[0,0,0]);fxQuad(FX.fin);
  gl.activeTexture(gl.TEXTURE0);gl.useProgram(prog);gl.enable(gl.DEPTH_TEST)}
/* ---------- bullet holes and scorch marks ---------- */
let DECALS=[],decalDirty=true;const dbuf=gl.createBuffer();
function boxNormal(b,p){const d=[[p[0]-b.x0,[-1,0,0]],[b.x1-p[0],[1,0,0]],[p[1]-b.y0,[0,-1,0]],[b.y1-p[1],[0,1,0]],[p[2]-b.z0,[0,0,-1]],[b.z1-p[2],[0,0,1]]];d.sort((a,c)=>Math.abs(a[0])-Math.abs(c[0]));return d[0][1]}
function addDecal(p,n,kind){DECALS.push({p,n,k:kind||0,s:kind===2?.16+Math.random()*.1:kind?R(1.1,1.5):R(.065,.09),a:kind===2?Math.random()*6.28:R(0,6.28)});if(DECALS.length>160)DECALS.splice(DECALS.findIndex(d=>!d.k)>=0&&DECALS.filter(d=>d.k).length<20?DECALS.findIndex(d=>!d.k):0,1);decalDirty=true}
function decalHit(b,end){if(!b||b.tur||b.nd)return;if(b==='ground'){addDecal([end[0],(GROUNDF?GROUNDF(end[0],end[2]):0)+.004,end[2]],[0,1,0],0);return}addDecal(end,boxNormal(b,end),0)}
function clearDecals(){DECALS=[];decalDirty=true}
function drawDecals(){if(!DECALS.length)return;if(decalDirty){const out=[[],[],[]];for(const d of DECALS){const n=d.n,up=Math.abs(n[1])>.9?[1,0,0]:[0,1,0];let t=[up[1]*n[2]-up[2]*n[1],up[2]*n[0]-up[0]*n[2],up[0]*n[1]-up[1]*n[0]];const tl=Math.hypot(...t);t=t.map(v=>v/tl);const bt=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]];
      const ca=Math.cos(d.a)*d.s,sa=Math.sin(d.a)*d.s,U1=t.map((v,i)=>v*ca+bt[i]*sa),V1=t.map((v,i)=>-v*sa+bt[i]*ca),o=d.p.map((v,i)=>v+n[i]*(d.k===2?.002:d.k?.012:.006)),al=d.k===2?1:d.k?.72:.92,arr=out[d.k===2?2:d.k?1:0];
      const v=(i,j)=>arr.push(o[0]+U1[0]*i+V1[0]*j,o[1]+U1[1]*i+V1[1]*j,o[2]+U1[2]*i+V1[2]*j,n[0],n[1],n[2],(i+1)/2,(j+1)/2,al,0);v(-1,-1);v(1,-1);v(1,1);v(-1,-1);v(1,1);v(-1,1)}
    FX.dec=out.map(a=>new Float32Array(a));decalDirty=false}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-2);gl.uniform1f(U.uMode,1);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,I4);
  FX.dec.forEach((arr,k)=>{if(!arr.length)return;gl.uniform1f(U.uMode,k===2?3:1);/* 2: cracked glass */gl.uniform3fv(U.uPC,k?[.035,.03,.028]:[.05,.045,.04]);gl.bindBuffer(gl.ARRAY_BUFFER,dbuf);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW);draw({b:dbuf,n:arr.length/10})});
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.uniform1f(U.uMode,0);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.disable(gl.BLEND)}
