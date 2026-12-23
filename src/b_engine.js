'use strict';
const MMR=106;/* minimap radius (css px) */
/* ================= Engine ================= */
const $=id=>document.getElementById(id),C=$('c'),OV=$('ov'),ox=OV.getContext('2d');
/* Built-in multisample anti-aliasing is only asked for when the game starts on Low. On Medium and High the world is
   drawn into an off-screen image and smoothed by FXAA, so the screen itself only receives one full-screen rectangle and
   MSAA there would cost memory bandwidth for nothing (about 17% of post-processing in the sandbox). The browser fixes
   this when the context is made, so switching to Low mid-session keeps hard edges until the next reload. */
const MSAA_AT_START=(()=>{try{const g=JSON.parse(localStorage.getItem('strikeZone1')||'null')||{};return g.gfx==='low'&&!!(g.gfxUser||g.lowReset)}catch(e){return false}})();
/* Ultra: everything High has, plus the heavier extras (filmic tone, softer and finer shadows, more AO samples, detailed map geometry). gHi() = High or Ultra */
const gUltra=()=>typeof S!=='undefined'&&S.gfx==='ultra',gHi=()=>typeof S!=='undefined'&&(S.gfx==='high'||S.gfx==='ultra');
const gl=C.getContext('webgl',{antialias:MSAA_AT_START,alpha:false});
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,R=(a,b)=>a+Math.random()*(b-a),wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
let seed=1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
/* skinned characters (d39_chars.js): up to 24 bones as 3x4 rows, 4 per vertex; off (uSkin 0) for everything else. Shared by the main and shadow shaders. */
const SKIN_GLSL=`attribute vec4 aJ,aW;uniform vec4 uB[72];uniform float uSkin;
void sk1(float j,float w,vec4 p,vec3 n,inout vec3 op,inout vec3 on){int i=int(j+.5)*3;vec4 r0=uB[i],r1=uB[i+1],r2=uB[i+2];op+=w*vec3(dot(r0,p),dot(r1,p),dot(r2,p));on+=w*vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n));}
void skin(inout vec4 p,inout vec3 n){if(uSkin<.5)return;vec3 op=vec3(0.),on=vec3(0.);sk1(aJ.x,aW.x,p,n,op,on);sk1(aJ.y,aW.y,p,n,op,on);sk1(aJ.z,aW.z,p,n,op,on);sk1(aJ.w,aW.w,p,n,op,on);p=vec4(op,1.);n=on;}
`;
const VS=`invariant gl_Position;attribute vec3 aP,aN,aC;attribute float aM;uniform mat4 uVP,uM;uniform vec3 uTint;uniform vec2 uWT;varying vec3 vN,vC,vW,vTn;varying float vM;
`+SKIN_GLSL+`void main(){vec4 p0=vec4(aP,1.);vec3 n0=aN;skin(p0,n0);vec4 w=uM*p0;float mm=aM;vec3 cc=aC;
 if(aM>99999.5){/* animated neon: 1 one letter buzzing, 2 letters lighting in turn, 3 whole sign blinking */
  float q=aM-100000.,ty=floor(q/10000.),r=q-ty*10000.,sg=floor(r/100.),ix=r-sg*100.,t=uWT.x,f=1.;
  if(ty<1.5){float b=floor(t*14.+sg*5.),rn=fract(sin(b*12.9898+sg*7.233)*43758.5453),burst=step(.35,sin(t*.8+sg*2.3)+.3*sin(t*2.9+sg));f=mix(1.,rn>.45?1.:.06,burst);if(sin(t*.21+sg)>.93)f=.06;}
  else if(ty<2.5){float P=6.5,ph=mod(t+sg*1.37,P);f=ph>ix*.3+.15?1.:.06;if(ph>P-1.2)f*=step(.5,fract(ph*2.2));f=max(f,.06);}
  else f=sin(t*2.6+sg*1.9)>-.2?1.:.06;
  cc*=f;mm=0.;}
 else if(aM>99.5){/* wind: weight in metres-ish steps, phase travels across the map */
  float wq=floor(aM/100.);mm=aM-wq*100.;float ph=dot(w.xz,vec2(.31,.23))+w.y*.4,sw=sin(uWT.x*1.9+ph)*.65+sin(uWT.x*3.7+ph*1.7)*.35;w.x+=sw*wq*.011*uWT.y;w.z+=sw*wq*.007*uWT.y;}
 vW=w.xyz;vN=mat3(uM)*n0;vC=(aM>39.5&&aM<40.5||aM>59.5&&aM<61.5)?cc:cc*uTint;vTn=uTint;vM=mm;gl_Position=uVP*w;}`;
const DERIV=gl.getExtension('OES_standard_derivatives'),TLOD=gl.getExtension('EXT_shader_texture_lod');
/* textured props (Ultra) need a 9th texture unit: only where the GPU has one (otherwise the shader would fail to link) */
const PROPU=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>8&&!!DERIV,PROPU2=PROPU&&gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>9;/* PROPU2: a second prop atlas (unit 9, material 48) */
const FS=(DERIV?'#extension GL_OES_standard_derivatives : enable\n#define BUMP 1\n':'')+(TLOD&&DERIV?'#extension GL_EXT_shader_texture_lod : enable\n#define TLOD 1\n':'')+(PROPU?'#define PROPU 1\n':'')+(PROPU2?'#define PROPU2 1\n':'')+`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN,vC,vW,vTn;varying float vM;uniform sampler2D uCh,uChN;uniform float uChNY,uChNOn,uSkOn,uSkG,uChF;uniform vec3 uSk0,uSk1,uSk2;uniform sampler2D uSkPat;uniform float uSkPOn,uSkBE,uSkBS;uniform vec3 uSkBC;uniform vec3 uSun,uFog,uCam,uSunC,uAmb,uPC,uHalo;uniform float uFogD,uEm,uMode,uFireOn,uDetail,uTherm,uHot;uniform vec4 uFL[6];uniform vec4 uFC[6];uniform float uWet,uNFd;uniform float uNF;uniform sampler2D uLT;uniform vec4 uLTB,uDK;uniform float uLTOn,uLTN;uniform float uWT2;
uniform sampler2D uShS,uShD,uAO,uTA,uTN;uniform float uTex;uniform vec4 uTR[12];uniform mat4 uLS,uLD;uniform float uShOn,uAOOn,uHF,uHQ,uUl,uRain,uWTf;uniform vec4 uWB[3];uniform vec2 uWY[3];uniform vec3 uWC[3];uniform float uWN;uniform sampler2D uDec;uniform sampler2D uSkM,uNzM;uniform vec4 uSkB;uniform float uSmOn,uNzOn;
#ifdef PROPU
uniform sampler2D uProp;
#ifdef PROPU2
uniform sampler2D uProp2;
#endif
#endif
uniform vec4 uShT,uAOM;
//@VAR
#ifndef UVAR
#define ISCH (vM>59.5&&vM<61.5)
#define ISDEC (vM>30.5&&vM<31.5)
#endif
float unp(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shM(sampler2D s,mat4 M,vec3 p,float ts,float bias){vec4 q=M*vec4(p,1.);vec3 c=q.xyz/q.w*.5+.5;if(c.x<=ts||c.x>=1.-ts||c.y<=ts||c.y>=1.-ts||c.z>=1.)return 1.;float z=c.z-bias;
 vec2 g=c.xy/ts-.5,f=fract(g),b=(floor(g)+.5)*ts;float a0=step(z,unp(texture2D(s,b))),a1=step(z,unp(texture2D(s,b+vec2(ts,0.)))),a2=step(z,unp(texture2D(s,b+vec2(0.,ts)))),a3=step(z,unp(texture2D(s,b+vec2(ts))));
 return mix(mix(a0,a1,f.x),mix(a2,a3,f.x),f.y);}
/* Ultra: eight filtered taps on a rotated disc: a soft penumbra that widens a little with distance from the caster's edge */
float shSoft(sampler2D s,mat4 M,vec3 p,float ts,float bias,float r){/* Ultra: 12 bilinear taps on a fixed disc (no per-pixel jitter: that read as grain) */vec4 q=M*vec4(p,1.);vec3 c=q.xyz/q.w*.5+.5;if(c.z>=1.)return 1.;
 /* quick test first: nine plain depth reads over the disc's footprint. Where they all agree (open ground, deep shade: most of the
    screen) the 12 filtered taps would give the same answer, so skip their 48 reads */
 if(c.x>3.*ts&&c.x<1.-3.*ts&&c.y>3.*ts&&c.y<1.-3.*ts){float zq=c.z-bias,e=0.;for(int j=0;j<9;j++){float fj=float(j),yy=floor(fj/3.),xx=fj-3.*yy;e+=step(zq,unp(texture2D(s,c.xy+vec2(xx-1.,yy-1.)*r*ts)));}
  if(e<.5)return 0.;if(e>8.5)return 1.;}
 float o=0.;for(int i=0;i<12;i++){float fi=float(i),rr=sqrt((fi+.5)/12.),an=fi*2.39996;vec2 cc=c.xy+vec2(cos(an),sin(an))*rr*r*ts;
  if(cc.x<=ts||cc.x>=1.-ts||cc.y<=ts||cc.y>=1.-ts){o+=1.;continue;}float z=c.z-bias;vec2 g=cc/ts-.5,f=fract(g),b=(floor(g)+.5)*ts;
  o+=mix(mix(step(z,unp(texture2D(s,b))),step(z,unp(texture2D(s,b+vec2(ts,0.)))),f.x),mix(step(z,unp(texture2D(s,b+vec2(0.,ts)))),step(z,unp(texture2D(s,b+vec2(ts)))),f.x),f.y);}
 return o/12.;}

float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
#ifdef NTEX
uniform sampler2D uNz;/* b3_ultrasplit.js: the same hash, looked up; one texel = a cell's four corners */
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 q=texture2D(uNz,(i+.5)/NTEX);return mix(mix(q.x,q.y,f.x),mix(q.z,q.w,f.x),f.y);}
#else
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
#endif
float fb(vec2 p){return n2(p)*.6+n2(p*2.03+7.1)*.3+n2(p*4.1+3.3)*.1;}
/* Mall Ultra's surface noise comes from one small tiling texture (c23 noiseTexBuild: R and B the three-octave noise fb gives, G and A a single
   octave), one lookup where the arithmetic version costs a dozen hashes; mip-mapped, so it also fades to its average with distance */
float fbm(vec2 p){return uNzOn>.5?texture2D(uNzM,p*.0625).r:.5;}
/* the same noises, from the texture when it is bound (Mall Ultra) and from arithmetic otherwise (every other map: exactly as before) */
float fbX(vec2 p){return uNzOn>.5?texture2D(uNzM,p*.0625).r:fb(p);}
float n2X(vec2 p){return uNzOn>.5?texture2D(uNzM,p*.0625+.37).g:n2(p);}
float nzm(vec2 p){return uNzOn>.5?texture2D(uNzM,p*.0625+.37).g:.5;}
float n3m(vec3 p){return uNzOn>.5?texture2D(uNzM,(p.xz+p.y*vec2(.61,.37))*.0625+.11).b:.5;}
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1.,0.,0.)),f.x),mix(h3(i+vec3(0.,1.,0.)),h3(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(h3(i+vec3(0.,0.,1.)),h3(i+vec3(1.,0.,1.)),f.x),mix(h3(i+vec3(0.,1.,1.)),h3(i+1.),f.x),f.y),f.z);}
/* Ultra corrugated walls: the profile (0 crest .. 1 trough) across one pitch; ty 0 = trapezoid sheet, 1 = round corrugation */
float wprof(float x,float ty){x=fract(x);if(ty>.5)return .5-.5*cos(x*6.2832);return smoothstep(.0,.16,x)*(1.-smoothstep(.5,.66,x));}
/* march the view ray into the profile (depth D metres, pitch P) along the wall: returns (u at the hit, depth 0..1, profile slope) */
vec3 wpom(float u,float vt,float vn,float P,float D,float ty){vn=max(vn,.08);float k=-vt/vn*D/P,lay=0.,x=u/P,d=wprof(x,ty);
  for(int i=0;i<9;i++){if(lay>=d)break;lay+=1./9.;x=u/P+k*lay;d=wprof(x,ty);}
  float e=.004,sl=(wprof(x+e,ty)-wprof(x-e,ty))/(2.*e)*D/P;return vec3(x*P,d,sl);}
/* Ultra rain: rings spreading on standing water (2x2 neighbouring half-metre cells, one drop each per ~1.1 s); returns a normal tilt */
/* Ultra (maps that ask for it, uSmOn): how open to the sky a point is: a map built from the colliders and blurred (c23 skyMaskBuild):
   R = height of what stands there / 24, G = open sky over the ground floor, B = over the upper level. 1 open, 0 under a roof */
float skyOpenR(vec3 p,float r){if(uSmOn<.5)return 1.;vec2 q=(p.xz-uSkB.xy)*uSkB.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;vec3 t=texture2D(uSkM,q).rgb;return mix(t.g,t.b,smoothstep(3.6,4.3,p.y));}
float skyOpen(vec3 p){return skyOpenR(p,.35);}
/* Ultra: does a reflected ray from a puddle run into something (a wall, a pillar, the roof) within 13 m? Marched through the
   same height mask in six growing steps. 1 = it sees a building, 0 = it sees sky */
float skyHit(vec3 p,vec3 d){for(int i=1;i<=6;i++){float t=float(i*i)*.36;vec3 q=p+d*t;vec2 uv=(q.xz-uSkB.xy)*uSkB.zw;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 0.;
 if(texture2D(uSkM,uv).r*24.>q.y)return 1.;}return 0.;}
/* relief (Ultra Mall): a ray through this pixel that sinks d below the surface moves this far across it, in the surface's own coordinates
   (the same uv the detail uses); and that move as a world vector. Used to find what the ray lands on under a broken surface */
vec2 sinkUV(vec3 N0,float d){vec3 V=normalize(uCam-vW);float vn=max(dot(V,N0),.22);vec3 a2=abs(N0);vec2 vt=a2.y>.7?V.xz:(a2.x>a2.z?V.zy:V.xy);return -vt/vn*d;}
vec3 uvW(vec3 N0,vec2 d){vec3 a2=abs(N0);return a2.y>.7?vec3(d.x,0.,d.y):(a2.x>a2.z?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.));}
vec2 ripple(vec2 p,float t){vec2 g=vec2(0.);vec2 b=floor(p*2.);for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec2 cc=b+vec2(float(i),float(j));float hh=h(cc);
  vec2 ctr=(cc+.2+.6*vec2(hh,h(cc+7.)))*.5;float ph=fract(t*.9+hh*7.);float r=ph*.2;vec2 d=p-ctr;float L=length(d);float w=sin((L-r)*110.)*(1.-ph)*(1.-smoothstep(0.,.035,abs(L-r)));g+=d/max(L,1e-3)*w;}return g*.3;}
/* ---------- Saltworks Ultra (materials 70+): tex/salt_a.jpg holds real surface colours (tools/tex/gen_salt.py) ---------- */
vec4 sA,sN;
/* corrugated tin: the ray march, then one refining step so the hit doesn't land on visible slices (dotted highlights) */
vec3 swave(float u,float vt,float vn,float P,float D){vn=max(vn,.16);float k=-vt/vn*D/P,lay=0.,x=u/P,d=wprof(x,1.),pl=0.,pd=d;for(int i=0;i<9;i++){if(lay>=d)break;pl=lay;pd=d;lay+=1./9.;x=u/P+k*lay;d=wprof(x,1.);}
 float a0=pd-pl,b0=lay-d,t=a0/max(a0+b0,1e-4);x=u/P+k*mix(pl,lay,clamp(t,0.,1.));float e=.004;return vec3(x*P,wprof(x,1.),(wprof(x+e,1.)-wprof(x-e,1.))/(2.*e)*D/P);}
void sTileG(float tt,vec2 st,vec2 dx,vec2 dy){vec2 sc=vec2(480./2048.,480./1024.),p=vec2(mod(tt,4.),floor(tt/4.))*vec2(.25,.5)+vec2(16./2048.,16./1024.)+fract(st)*sc;
#ifdef TLOD
 vec2 gx=dx*sc*.9,gy=dy*sc*.9;sA=texture2DGradEXT(uTA,p,gx,gy);sN=texture2DGradEXT(uTN,p,gx,gy);
#else
 sA=texture2D(uTA,p);sN=texture2D(uTN,p);
#endif
 if(uTex<.5){sA=vec4(tt<2.5?vec3(.55,.51,.45):tt<4.5?vec3(.27,.17,.12):vec3(.4,.37,.33),1.);sN=vec4(.5,.5,.9,1.);}sN.xy=sN.xy*2.-1.;}
void sTile(float tt,vec2 st){
#ifdef BUMP
 sTileG(tt,st,dFdx(st),dFdy(st));
#else
 sTileG(tt,st,vec2(0.),vec2(0.));
#endif
}
/* the same tile on the three axes, blended: for anything that isn't a flat wall or floor. on = the normal, returned bent */
vec3 sTri(float tt,vec3 p,float sz,inout vec3 on){vec3 w=pow(abs(on),vec3(6.));w/=w.x+w.y+w.z;vec3 col=vec3(0.),nn=vec3(0.);float r=0.;
 if(w.y>.07){sTile(tt,p.xz/sz);col+=sA.rgb*w.y;nn+=vec3(sN.x,0.,sN.y)*w.y;r+=sN.z*w.y;}if(w.x>.07){sTile(tt,p.zy/sz);col+=sA.rgb*w.x;nn+=vec3(0.,sN.y,sN.x)*w.x;r+=sN.z*w.x;}if(w.z>.07){sTile(tt,p.xy/sz+.37);col+=sA.rgb*w.z;nn+=vec3(sN.x,sN.y,0.)*w.z;r+=sN.z*w.z;}
 on=normalize(on+nn*1.15);sN.z=r;return col/max(1e-3,step(.07,w.x)*w.x+step(.07,w.y)*w.y+step(.07,w.z)*w.z);}
/* two octaves: for broad patches, where fb's third can't be seen */
float fb2(vec2 p){return n2(p)*.65+n2(p*2.03+7.1)*.35;}
/* Saltworks Ultra noise: a layer finer than a pixel only shimmers, so it fades to its average there and isn't worked out at all
   once it is well under a pixel (most of the far yard). Up close it is the same noise as n2/fb/fb2 */
#ifdef NTEXS
/* the same lattice noise read from a 1024 x 1024 table of hash values: one filtered read instead of four sines */
uniform sampler2D uNzS;
float n2t(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture2D(uNzS,(i+f+.5)/1024.).r;}
#else
float n2t(vec2 p){return n2(p);}
#endif
#ifdef BUMP
float n2a(vec2 p){vec2 w=fwidth(p);float f=max(w.x,w.y);if(f>1.)return .5;float v=n2t(p);return f<.5?v:mix(v,.5,smoothstep(.5,1.,f));}
#else
float n2a(vec2 p){return n2t(p);}
#endif
float fba(vec2 p){return n2a(p)*.6+n2a(p*2.03+7.1)*.3+n2a(p*4.1+3.3)*.1;}
float fb2a(vec2 p){return n2a(p)*.65+n2a(p*2.03+7.1)*.35;}
vec3 fogit(vec3 lit){vec3 v=normalize(vW-uCam);float sd=max(dot(v,uSun),0.);vec3 fc=mix(uFog,uHalo,pow(sd,5.)*.55);float dist=distance(vW,uCam);float f=1.-exp(-pow(dist*uFogD,1.6));float hf=(1.-exp(-dist*.022))*exp(-max(min(vW.y,uCam.y),0.)*.3)*uHF;f=1.-(1.-f)*(1.-hf);return mix(lit,fc,clamp(f,0.,.94));}
void main(){
if(uMode>2.5){/* cracked glass round a bullet strike */vec2 q=vC.xy*2.-1.;float r=length(q),an=atan(q.y,q.x)/6.2832*9.+.2*sin(r*7.),si=floor(an),arc=abs(fract(an)-.5)*r*.7;
  float ln=(1.-smoothstep(.012,.035,arc))*step(r,.45+.55*h(vec2(si,3.)));float rk=r*3.2,rd=abs(fract(rk)-.5)/3.2;float rg=(1.-smoothstep(.008,.022,rd))*step(.55,h(vec2(floor(an*.7),floor(rk))))*step(r,.8);
  float hole=1.-smoothstep(.07,.1,r);float a=max(max(ln,rg)*.8*(1.-smoothstep(.85,1.,r)),hole)*vC.z;if(a<.01)discard;vec3 cl=mix(vec3(.86,.9,.95)*(uAmb+uSunC*.35+.25),vec3(.03),hole);gl_FragColor=vec4(fogit(cl),a);return;}
if(uMode>1.5){float a=(1.-smoothstep(.0,1.,abs(vC.y*2.-1.)))*vC.z;if(a<.004)discard;gl_FragColor=vec4(uPC,a);return;}
if(uMode>.5){vec2 q=vC.xy*2.-1.;float a=(1.-smoothstep(.15,1.,length(q)))*vC.z;if(a<.004)discard;vec3 c=uPC*(uAmb*.8+uSunC*.35);gl_FragColor=vec4(fogit(c),a);return;}
vec3 c=vC;
#ifdef TLOD
vec2 dgx=dFdx(vC.xy),dgy=dFdy(vC.xy);
#endif
if(vM>30.5&&vM<31.5&&vC.z>3.5){/* sprayed paint (graffiti strokes): no texture. vC.xy = along and across the stroke, vC.z-4 = which can. Solid down the middle,
 thinning to scattered specks at the edge like overspray, uneven where the hand sped up */
 float ac=abs(vC.y*2.-1.),sa=(1.-smoothstep(.28,1.,ac))*smoothstep(0.,.05,vC.x)*smoothstep(1.,.95,vC.x)*(.7+.6*n2X(vec2(vW.x+vW.z,vW.y)*6.));
 if(sa<.1+.9*h(floor(vec2(vW.x+vW.z,vW.y)*230.)))discard;float ti=floor(vC.z-3.5);
 c=ti<.5?vec3(.55,.09,.07):ti<1.5?vec3(.05,.05,.055):ti<2.5?vec3(.74,.74,.7):ti<3.5?vec3(.09,.19,.44):ti<4.5?vec3(.66,.47,.08):vec3(.13,.36,.18);}
else if(ISDEC){/* Ultra decal (stencil, logo, code): colour = the atlas position, blue = which paint. Worn: cut away in patches */
 float dm=
#ifdef TLOD
 texture2DGradEXT(uDec,vC.xy,dgx,dgy).r
#else
 texture2D(uDec,vC.xy).r
#endif
 -(vC.z>.99?.09*(1.-smoothstep(.002,.008,length(fwidth(vC.xy)*8.))):.22)*smoothstep(.45,.9,n2X(vW.xz*3.1+vW.y*2.3+vC.xy*40.));if(dm<(vC.z>.99?.44:.5))discard;float ti=floor(vC.z*4.+.5);if(ti>3.5)ti-=4.;/* +4: lettering that stays legible at a distance (Saltworks) */
 c=ti<.5?vec3(.82,.82,.78):ti<1.5?vec3(.07,.07,.07):ti<2.5?vec3(.86,.66,.12):vec3(.6,.13,.1);}
float em=step(2.5,c.r+c.g+c.b);if(em>.5){c=c*.5;}
/* skinned characters (material 60): colour comes from the character atlas, vC carries the atlas position */
float chSp=0.;/* character shine, from the bump sheet's blue channel */float chGl=0.,chPs=0.;vec3 chGc=vec3(0.);/* skin glow and painted shine (full skin sheets) */
if(ISCH){bool chF=vM>60.5;/* 61: far detail levels, a colour per vertex instead of the sheet */
  /* detail-level crossfade: each mesh keeps its share of a screen dither pattern */if(uChF!=0.){float dh=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(uChF>0.?dh>=uChF:dh<1.+uChF)discard;}
  c=chF?vC:texture2D(uCh,vC.xy).rgb;
  /* skins: recolour the fabric and pads, keep armour, straps and metal */
  if(uSkOn>.5&&(chF||vC.z<.5)){float L=(c.r+c.g+c.b)/3.,mx=max(c.r,max(c.g,c.b)),sa=mx>0.?(mx-min(c.r,min(c.g,c.b)))/mx:0.;float k=clamp((L-.16)/.14,0.,1.)*clamp((.32-sa)/.12,0.,1.);
    /* patterned skins: the shade comes from the skin's own pattern sheet (chars/pat_<id>.jpg), same layout as the colour sheet */
    bool pat=uSkPOn>.5&&!chF;vec3 pz=pat?texture2D(uSkPat,vC.xy).rgb:vec3(0.);float t=pat?pz.r:pow(clamp((L-.12)/.7,0.,1.),uSkG);vec3 sc=t<.5?mix(uSk0,uSk1,t*2.):mix(uSk1,uSk2,t*2.-1.);c=mix(c,sc,k);
    /* full skin sheets (Rare and up): green = grime/wear (multiplies everything, armour too), blue = paint mask: painted in the skin's
       paint colour, which can glow (neon trim) and shine (chrome) */
    if(pat&&uSkPOn>1.5){pz.b=clamp((pz.b-.07)*1.08,0.,1.);/* JPEG noise in the mask stays unpainted */c*=pz.g;c=mix(c,uSkBC*clamp(.45+L*1.8,.3,1.25),pz.b);/* paint keeps the moulded detail underneath */chGl=pz.b*uSkBE;chGc=uSkBC;chPs=pz.b*uSkBS;}}
  c*=vTn;em=step(6.,vTn.r+vTn.g+vTn.b);if(em>.5)c*=.5;}vec3 n=normalize(vN);
/* skinned characters: the model's own normal map (sheet on its own unit, same layout as the colour sheet). No tangents are stored,
   so the surface frame comes from screen-space derivatives of position and atlas position */
#ifdef BUMP
if(ISCH&&vM<60.5&&uChNOn>.5){vec3 ts=texture2D(uChN,vC.xy).xyz;chSp=ts.z;vec3 tn=vec3(ts.xy*2.-1.,0.);tn.z=sqrt(max(0.,1.-dot(tn.xy,tn.xy)));tn.y*=uChNY;/* sheet: bump direction in red/green, shine in blue */vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 du1=dFdx(vC.xy),du2=dFdy(vC.xy);
  vec3 p2=cross(dp2,n),p1=cross(n,dp1),T=p2*du1.x+p1*du2.x,B=p2*du1.y+p1*du2.y;float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
  vec3 bn=normalize(T*im*tn.x+B*im*tn.y+n*max(tn.z,.15));n=normalize(mix(n,bn,1.-smoothstep(18.,40.,distance(vW,uCam))));}
#endif
vec3 an=abs(n);
float m=floor(vM+.5);if(m>59.5&&m<61.5)m=0.;/* characters: plain from here on */vec3 enc=vC;float prR=-1.,prM=0.;
//@MAT
#ifdef PROPU
if((m>39.5&&m<40.5)||(m>47.5&&m<48.5)){vec2 puv=clamp(vC.xy,.002,.998)*.5;vec2 gx2=dFdx(vC.xy)*.5,gy2=dFdy(vC.xy)*.5;vec3 pa,pn,pr;
#ifdef TLOD
 pa=texture2DGradEXT(uProp,puv,gx2,gy2).rgb;pn=texture2DGradEXT(uProp,puv+vec2(.5,0.),gx2,gy2).rgb;pr=texture2DGradEXT(uProp,puv+vec2(0.,.5),gx2,gy2).rgb;
#ifdef PROPU2
 if(m>47.5){pa=texture2DGradEXT(uProp2,puv,gx2,gy2).rgb;pn=texture2DGradEXT(uProp2,puv+vec2(.5,0.),gx2,gy2).rgb;pr=texture2DGradEXT(uProp2,puv+vec2(0.,.5),gx2,gy2).rgb;}
#endif
#else
 pa=texture2D(uProp,puv).rgb;pn=texture2D(uProp,puv+vec2(.5,0.)).rgb;pr=texture2D(uProp,puv+vec2(0.,.5)).rgb;
#ifdef PROPU2
 if(m>47.5){pa=texture2D(uProp2,puv).rgb;pn=texture2D(uProp2,puv+vec2(.5,0.)).rgb;pr=texture2D(uProp2,puv+vec2(0.,.5)).rgb;}
#endif
#endif
 /* normal map in a frame built from screen derivatives (no tangents in the vertex format) */
 vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 du1=dFdx(vC.xy),du2=dFdy(vC.xy);vec3 dp2p=cross(dp2,n),dp1p=cross(n,dp1);vec3 Tt=dp2p*du1.x+dp1p*du2.x,Bt=dp2p*du1.y+dp1p*du2.y;float im=inversesqrt(max(max(dot(Tt,Tt),dot(Bt,Bt)),1e-12));
 vec3 tnv=pn*2.-1.;n=normalize(Tt*im*tnv.x-Bt*im*tnv.y+n*tnv.z);an=abs(n);c=pa*.92*(.35+.65*pr.b);prR=pr.r;prM=pr.g;}
#endif
if(m>12.5&&m<13.5){float on=step(.55,enc.z);c=mix(vec3(.05,.06,.08),vec3(1.,.75,.45),on);if(uDetail<.5)em=on;}
float bh=0.,fq=1.,fq2=1.;
#ifdef BUMP
{float fp=length(fwidth(vW));fq=1.-smoothstep(.002,.008,fp);fq2=1.-smoothstep(.01,.03,fp);}
#endif

bool win=false;vec3 wc=vec3(0.);float rough=-1.,wet=0.,gdust=0.;
/* REAL TEXTURES (maps that ship an atlas, uTex): the map's rules (uTR: material, face, tile, metres per tile) pick the tile.
   face 0 any, 1 walls, 2 not walls, 3 walls and undersides, 4 floors and tops */
float tt=-1.,ts=1.;
#ifndef NORULE
if(uTex>.5&&em<.5){bool vt=an.y<.5;for(int i=0;i<12;i++){vec4 r=uTR[i];if(r.x<-.5)break;
 if(abs(m-r.x)<.5){bool ok=r.y<.5||(r.y<1.5?vt:r.y<2.5?!vt:r.y<3.5?(vt||n.y<-.5):(!vt&&n.y>=-.5));if(ok){tt=r.z;ts=r.w;break;}}}}
#endif
if((m>.5||tt>-.5)&&em<.5&&uDetail>.5){
 vec2 uv=an.y>.7?vW.xz:(an.x>an.z?vW.zy:vW.xy);bool vert=an.y<.5;
 float k=.84+.28*fbX(vW.xz*.11+vW.y*.07);float fine=fq2>0.?n2X(uv*26.):.5;/* the 4 cm grain is sub-pixel past a few metres: use its average there (cheaper, no shimmer) */bh=fq*fine*.0012;
 if(tt>-.5){/* sample the picked tile: colour detail, normal and roughness */
  vec2 st=uv/ts;
  vec2 cell=vec2(mod(tt,4.),floor(tt/4.)),sc=vec2(480./2048.,480./1024.),p=cell*vec2(.25,.5)+vec2(16./2048.,16./1024.)+fract(st)*sc;
  vec4 ta,tn;
#ifdef TLOD
  vec2 gx=dFdx(st)*sc*(uUl>.5?.6:1.),gy=dFdy(st)*sc*(uUl>.5?.6:1.);ta=texture2DGradEXT(uTA,p,gx,gy);tn=texture2DGradEXT(uTN,p,gx,gy);
#else
  ta=texture2D(uTA,p);tn=texture2D(uTN,p);
#endif
  /* large-scale variation (sun-bleaching, grime) breaks the repeat at a distance */
  float mac=.9+.2*fbX(vW.xz*.045+vW.y*.03);c*=ta.rgb*2.*mac;rough=tn.b;
  vec2 tnv=tn.rg*2.-1.;vec3 T=an.y>.7?vec3(1.,0.,0.):(an.x>an.z?vec3(0.,0.,1.):vec3(1.,0.,0.)),B=an.y>.7?vec3(0.,0.,1.):vec3(0.,1.,0.);
  n=normalize(n*sqrt(max(1.-dot(tnv,tnv),0.))+T*tnv.x+B*tnv.y);bh=0.;k=1.;}
#ifndef MNSW
 else if(m>69.5){/* ================= Saltworks Ultra. Large patches use |z|, so both halves of the (mirrored) map carry the same ones ================= */
  vec3 mw=vec3(vW.x,vW.y,abs(vW.z));vec3 T=normalize(vec3(-n.z,0.,n.x)+vec3(1e-5,0.,0.));vec2 wv=vec2(dot(vW,T),vW.y);float mu=dot(mw,abs(T));k=1.;bh=0.;
  if(m<70.5){/* the yard: salt pan crust broken through to dirty hardstanding, blown salt against the walls, dried brine rings, tyre marks */
   vec2 p=vW.xz,q=mw.xz;bool in9=abs(p.x)<26.6&&q.y<26.6;/* the plain outside the fence: no close-up detail */float ao=0.;if(in9)ao=1.-texture2D(uAO,(p-uAOM.xy)*uAOM.z).r;ao*=step(abs(p.x),26.)*step(q.y,26.);
   sTile(1.,p*mat2(.809,.588,-.588,.809)/3.2);vec3 dc=sA.rgb,dn=sN.xyz;dn.xy=mat2(.809,-.588,.588,.809)*dn.xy;sTile(0.,p/3.2);vec3 cc=sA.rgb,cn=sN.xyz;
   float M=fb2a(q*.17+3.)*.62+fb2a(q*.61+9.)*.38;
   /* trampled ways from the bay exits round to the flag: crust worn through to dark, packed dirt */
   vec2 ax9=vec2(abs(p.x),q.y),s0=vec2(1.8,-7.8),s1=vec2(-7.,-6.3);float d9=min(length(ax9-vec2(8.6,16.3)-s0*clamp(dot(ax9-vec2(8.6,16.3),s0)/64.1,0.,1.)),length(ax9-vec2(10.4,8.5)-s1*clamp(dot(ax9-vec2(10.4,8.5),s1)/88.7,0.,1.)));
   float pth=1.-smoothstep(.35,1.25,d9+(n2a(q*1.4)-.5)*.9);M-=pth*.34;
   float cr=smoothstep(.43,.66,M+(dot(cc,vec3(.33))-.5)*.6);cr*=1.-.75*smoothstep(.25,.6,ao)*n2a(q*1.7);
   c=mix(dc,cc,cr);vec3 tnv=mix(dn,cn,cr);rough=tnv.z;
   c*=mix(vec3(.76,.735,.70),vec3(.90,.89,.87),fb2a(q*.09+31.)*.6+fb2a(q*.8)*.4);
   float bl=smoothstep(.5,.78,fb2a(q*.42+17.));c=mix(c,c*vec3(.68,.62,.55),max(bl*.5,pth*.55));
   /* where the lorry came in (x -12.5 and -10.9): ruts pressed through the crust, chevron tread, sunk at the edges */
   if(p.x<-10.4&&p.x>-13.&&q.y<10.4){float tx=abs(p.x+11.7+.03*sin(q.y*3.))-.78,rw=1.-smoothstep(.12,.17,abs(tx)),fd9=(1.-smoothstep(9.2,10.3,q.y))*(.5+.5*smoothstep(.25,.5,n2a(q*1.1)));float cl=abs(fract(p.y*5.5+abs(tx)*3.)-.5);c=mix(c,dc*vec3(.74,.70,.64)*(.8+.4*smoothstep(.2,.3,cl)),rw*fd9*.85);tnv.xy=mix(tnv.xy,dn.xy,rw*fd9);tnv.x+=sign(p.x+11.7)*sign(tx)*smoothstep(.09,.13,abs(tx))*(1.-smoothstep(.15,.2,abs(tx)))*.7*fd9;}
   /* evaporated brine: a pool that shrank in stages, each stage leaving a ring. The last of it is still there, still and dark */
   float pf=fb(q*.31+41.)+(n2(q*2.3)-.5)*.05+(dot(cc,vec3(.33))-.5)*.05-.045;float pool=smoothstep(.685,.70,pf)*(1.-smoothstep(.02,.2,ao));
   if(pool>0.){float rg=(pf-.685)*62.;float ln=1.-smoothstep(.06,.3,abs(fract(rg)-.5)*2.*.5+.12*n2a(p*9.));float dep=clamp((pf-.70)*9.,0.,1.);
    vec3 pc=mix(vec3(.60,.545,.465),vec3(.40,.315,.255),dep)*(.75+.5*dot(cc,vec3(.4)));pc=mix(pc,vec3(.80,.77,.71)*(.8+.3*n2a(p*31.)),ln*(.75-.35*dep));c=mix(c,pc,pool*.9);tnv.xy*=1.-.45*pool;
    float br=smoothstep(.755,.763,pf)*pool;c=mix(c,vec3(.17,.145,.12),br*.8);wet=br*.8;rough=mix(rough,.2,br);tnv.xy*=1.-br;}
   /* salt and dust blown up against whatever stands there */
   float dr=smoothstep(.12,.5,ao+.25*(fb2a(q*1.9+5.)-.5));c=mix(c,mix(vec3(.52,.46,.38),vec3(.72,.69,.63),n2a(q*2.7+3.))*(.82+.3*n2a(p*47.)),dr*.55);tnv.xy*=1.-.4*dr;
   n=normalize(n+vec3(tnv.x,0.,tnv.y)*1.1*(1.-smoothstep(30.,60.,distance(vW,uCam))));}
  else if(m<71.5){/* caked salt: bleached and crisp on top, stained grey-brown and damp-dark at the foot, rain gullies down the sides */
   if(vC.r>.55){/* loose salt and dust drifted against things: fine, pale, soft-edged */sTile(1.,vW.xz/2.3);float g9=n2a(vW.xz*43.+vW.y*31.),l9=fba(mw.xz*1.7+2.);c=mix(vec3(.47,.42,.35),vec3(.66,.63,.565),l9)*(.78+.34*g9)*(.7+.75*dot(sA.rgb,vec3(.33)));if(vC.r>.65)c=mix(sA.rgb*1.05,c*.86,smoothstep(.006,.034,vW.y+(n2a(vW.xz*11.)-.5)*.014));n=normalize(n+vec3(sN.x,0.,sN.y)*.5);bh=g9*.0012*fq;rough=.96;}else{
   vec3 n0=n;c=sTri(2.,vW,2.,n);float h=vW.y;float gul=n2a(vec2(atan(n0.x,n0.z)*7.+vW.x*3.,h*.9))*(1.-n0.y);float st=1.-smoothstep(.05,.62+.5*fba(mw.xz*1.3+mw.y),h);
   c=mix(c,c*vec3(.60,.50,.39),clamp(st*.95+smoothstep(.55,.8,gul)*.45,0.,1.));c=mix(c,c*vec3(.78,.73,.66),smoothstep(.45,.75,fba(mw.xz*1.1+mw.y*1.7+4.))*.7);c*=mix(.86,1.08,smoothstep(.2,1.,n0.y));
   c*=.93;rough=.8;}}
  else if(m<72.5||(m>83.5&&m<84.5)){/* corrugated tin (84: galvanised, less far gone): 76 mm waves, 1 m sheets, zinc eaten away to rust, dark weeps, salt creeping up from the ground */
   bool rf=an.y>.7;vec3 T2=rf?vec3(1.,0.,0.):T;vec3 V=normalize(uCam-vW);float dc=distance(vW,uCam),u0=dot(vW,T2),v0=rf?vW.z:vW.y,mv=rf?mw.z:vW.y;
   vec3 ph;if(dc<10.)ph=swave(u0,dot(V,T2),dot(V,n),.12,.026);else{float e=.004;ph=vec3(u0,wprof(u0/.12,1.),(wprof(u0/.12+e,1.)-wprof(u0/.12-e,1.))/(2.*e)*.026/.12);}
   float aa=smoothstep(.05,.26,fwidth(u0)/.12),dep=ph.y,su=rf||abs(T.x)>.5?ph.x:abs(ph.x),sid=floor(su/.96),sf=fract(su/.96),sh=h(vec2(sid,floor(m)+3.));vec2 su2=vec2(su,mv);
   vec2 g0=vec2(u0,v0)/1.5;sTileG(3.,vec2(ph.x,v0)/1.5,dFdx(g0),dFdy(g0));vec3 rc=sA.rgb*1.25;float rn9=sN.z;
   float cov=fba(su2*vec2(1.1,.55)+sid*3.7)*.55+fba(su2*vec2(4.6,1.7)+sid)*.3+sh*.22+.22*(1.-smoothstep(.1,1.1,v0))*(rf?0.:1.)+(rf?.12:0.);cov+=(dot(rc,vec3(.33))-.2)*.25;
   float ru=smoothstep(m>80.?.70:.665,m>80.?.80:.76,cov);vec3 zn=vec3(.47,.475,.46)*(.74+.42*sh)*(.86+.22*n2a(su2*vec2(2.2,.5)));zn=mix(zn,zn*vec3(.62,.57,.5),smoothstep(.35,.7,fba(su2*vec2(5.,.7)+2.)));
   float hal=smoothstep(m>80.?.58:.53,m>80.?.72:.69,cov);zn=mix(zn,vec3(.42,.345,.275),hal*.5);c=mix(zn,rc,ru);
   float col=floor(su/.12),hc=h(vec2(col,3.7));float run=step(.45,hc)*smoothstep(.4,.7,dep)*(1.-aa)*smoothstep(4.1-3.4*h(vec2(col,8.1)),4.1,v0+(4.1-(vC.r>.6?3.:4.)))*(rf?0.:1.);c=mix(c,c*vec3(.6,.54,.48),run*.4);
   float lap=1.-smoothstep(0.,.012,min(sf,1.-sf)*.96);float bolt=0.,wp=0.;if(!rf)for(int r=0;r<3;r++){float yr=.45+1.2*float(r);float fx=fract(ph.x/.24);float dx=min(fx,1.-fx)*.24;float d=length(vec2(dx,vW.y-yr));bolt=max(bolt,(1.-smoothstep(.008,.011,d))*(1.-aa));wp=max(wp,(1.-smoothstep(.004,.014,dx))*step(vW.y,yr)*smoothstep(yr-.1-.4*hc,yr,vW.y)*(1.-aa));}
   c=mix(c,vec3(.27,.18,.125),wp*.4);c=mix(c,vec3(.17,.15,.13),bolt*.85);c*=1.-.45*lap*(1.-aa);
   /* salt: a crust to shin height with a ragged top edge, thinning into bloom */
   if(!rf){float se=.16+.42*fba(vec2(mu*1.4,3.))+.12*n2a(vec2(mu*9.,vW.y*4.));float sc=1.-smoothstep(se-.12,se+.05,vW.y);float bm=smoothstep(.62,.85,n2a(vec2(mu*13.,vW.y*11.)))*(1.-smoothstep(se,se+.7,vW.y));c=mix(c,vec3(.66,.62,.55)*(.72+.4*n2a(wv*37.)),clamp(sc*.72+bm*.5,0.,.85));}
   vec3 sd=normalize(vec3(uSun.x,0.,uSun.z)+vec3(1e-4));float side=dot(T2,sd);side=side>=0.?max(side,.4):min(side,-.4);
   k=mix(1.+.30*clamp(ph.z*1.5,-1.,1.)*side,1.,aa)*mix(1.-.42*dep*dep,.85,aa);n=normalize(n+T2*(ph.z*(.35+.45*smoothstep(.1,.45,abs(dot(n,uSun))))*(1.-aa)+sN.x*.5*ru+(n2a(su2*vec2(.9,.7)+sid*5.)-.5)*.22)+(rf?vec3(0.,0.,1.):vec3(0.,1.,0.))*sN.y*.5);rough=mix(.55,.93,ru);}
  else if(m<73.5){/* structural steel, long past painting: scale, pits and a powder of salt on every ledge */
   vec3 n0=n;c=sTri(3.,vW,1.6,n)*2.3*vC;float pr=sN.z;
   /* old grey paint still on most of it; rust where it has let go (bare iron, vC under .48, has none) */
   if(vC.r>.48){float pf9=fba(vec2(mw.x+mw.z,mw.y)*vec2(1.1,.7)+2.)*.7+n2a(vec2(mw.x+mw.z*1.3,mw.y)*5.)*.3+(dot(c,vec3(.33))-.25)*.5;float pm=1.-smoothstep(.505,.58,pf9);vec3 pc9=vec3(.335,.34,.32)*(.9+.22*n2a(mw.xy*1.7+mw.z));pc9=mix(pc9,pc9*vec3(1.02,.86,.72),smoothstep(.44,.58,pf9)*.7);c=mix(c,pc9,pm);n=normalize(mix(n,n0,pm*.75));pr=mix(pr,.7,pm);}
   float lo2=1.-smoothstep(.05,.5+.4*n2a(mw.xz*3.),vW.y);lo2*=1.-max(n0.y,0.);c=mix(c,vec3(.60,.55,.48),lo2*.45*(.5+.5*n2a(vW.xz*21.+vW.y*17.)));if(n0.y>.7)c=mix(c,vec3(.40,.35,.29),.06+.28*n2a(vW.xz*5.));rough=pr;}
  else if(m<74.5||(m>81.5&&m<82.5)){/* painted plate, blistered and peeling (vC = the paint); 82: a brine tank, with tide rings and salt weeping from the joints */
   vec3 n0=n;float sf9=max(vC.r,max(vC.g,vC.b));c=sTri(6.,vW,m>80.?2.9:1.9,n);float pt=smoothstep(.72,.95,c.b/max(c.r,.01));vec3 pc=vC*2.*dot(c,vec3(.4));if(m>80.)c*=.35+1.6*sf9;c=mix(c,pc,pt*.9);rough=sN.z;
   float ddn=n2a(vec2(mu*5.,1.))*.6+n2a(vec2(mu*17.,vW.y*.5))*.4;c=mix(c,c*vec3(.66,.58,.5),smoothstep(.5,.85,ddn)*.5*(1.-abs(n0.y)));
   if(m>80.){float y=vW.y+(fba(vec2(mu*.8,2.))-.5)*.16;float R=0.;for(int i=0;i<4;i++){float yr=3.45-.62*float(i)-.14*float(i*i);float d=y-yr;R=max(R,(1.-smoothstep(.0,.05,abs(d)))*(.95-.12*float(i)));/* what ran down from that ring */float L=.15+.75*h(vec2(floor(mu/.07),float(i)));R=max(R,step(d,0.)*(1.-smoothstep(0.,L,-d))*step(.45,h(vec2(floor(mu/.07),float(i)+9.)))*(1.-smoothstep(.012,.035,abs(fract(mu/.07)-.5)*.07))*.85);}
    float bnd=1.-smoothstep(3.42,3.5,y);c=mix(c,c*vec3(.80,.74,.66)+vec3(.03,.026,.02),bnd*.6);R*=(1.-abs(n0.y))*(.55+.6*n2a(wv*19.));
    float jt=min(abs(fract((mu-20.5)/1.05+.5)-.5)*1.05,abs(fract(vW.y/1.1+.5)-.5)*1.1);float wj=(1.-smoothstep(.03,.13,jt+.05*n2a(wv*13.)))*smoothstep(.45,.7,fba(vec2(mu,vW.y)*1.6+7.));
    c=mix(c,vec3(.74,.70,.62)*(.75+.35*n2a(wv*43.)),clamp(R*1.05+wj*.8,0.,.94)*step(.5,m-81.));rough=mix(rough,.9,clamp(R+wj,0.,1.));}
   float se=.12+.35*fba(vec2(mu*1.6,5.));float sc=(1.-smoothstep(se-.1,se+.06,vW.y));c=mix(c,vec3(.62,.575,.5)*(.72+.42*n2a(vW.xy*31.+vW.z*31.)),sc*.7);if(n0.y>.7)c=mix(c,vec3(.55,.5,.42)*(.8+.3*n2a(vW.xz*23.)),.25+.5*n2a(vW.xz*2.1));}
  else if(m<75.5||(m>82.5&&m<83.5)){/* old brick (83: inside, limewash and a tar-green dado flaking off it): salt blooming out of it from the ground up */
   sTile(4.,wv/1.92);c=sA.rgb;rough=sN.z;vec2 bn=sN.xy;float lm=dot(c,vec3(.33));
   if(!vert){sTile(4.,vW.xz/1.92);c=sA.rgb;bn=sN.xy;n=normalize(n+vec3(bn.x,0.,bn.y));}
   else{if(m>80.){float yb=1.34+.012*sin(mu*3.);float ok9=smoothstep(.33,.39,fba(vec2(mu,vW.y)*1.05+2.)*.7+fba(vec2(mu,vW.y)*5.3)*.3+(lm-.25)*.35+.05*smoothstep(.4,2.,vW.y));vec3 pc=vW.y<yb?vec3(.225,.265,.225):vec3(.56,.525,.45);pc=mix(pc,vec3(.13,.13,.115),1.-smoothstep(.012,.022,abs(vW.y-yb)));pc*=.72+lm*1.0;pc=mix(pc,pc*vec3(.74,.69,.61),smoothstep(.45,.75,n2a(vec2(mu*3.,vW.y*.4)))*.6);c=mix(c*.9,pc,ok9);bn*=mix(1.,.62,ok9);}
    n=normalize(n+T*bn.x*1.25+vec3(0.,bn.y*1.25,0.));
    float se=.35+.8*fba(vec2(mu*.55,8.));float ef=(1.-smoothstep(se-.3,se+.12,vW.y))*(.35+.65*n2a(vec2(mu*7.,vW.y*8.)));float tide=1.-smoothstep(0.,.07,abs(vW.y-se-.05*n2a(vec2(mu*6.,2.))));c=mix(c,vec3(.64,.60,.53)*(.75+.35*n2a(wv*29.)),clamp(ef*.6+tide*.4,0.,.8));
    float wsh=smoothstep(.5,.85,n2a(vec2(mu*2.4,3.)))*smoothstep(1.2,4.2,vW.y);c=mix(c,c*vec3(.52,.47,.42),wsh*.7);c=mix(c,c*vec3(.7,.62,.52),smoothstep(.45,.75,fba(vec2(mu,vW.y)*.5+13.))*.55);}}
  else if(m<76.5||(m>84.5&&m<85.5)){/* weathered concrete (vC tints it); 85: paint on concrete, mostly worn off (vC = the paint) */
   if(vert){sTile(5.,wv/2.4);c=sA.rgb;n=normalize(n+T*sN.x*1.2+vec3(0.,sN.y*1.2,0.));float se=.1+.38*fba(vec2(mu*.9,4.));float sc=1.-smoothstep(se-.08,se+.08,vW.y);c=mix(c,vec3(.64,.60,.53)*(.75+.35*n2a(wv*31.)),sc*.62);
    float dk=smoothstep(.5,.85,n2a(vec2(mu*3.1,1.))*.6+n2a(vec2(mu*11.,vW.y*.5))*.4);c=mix(c,c*vec3(.58,.51,.43),dk*.65);c=mix(c,vec3(.36,.215,.13),smoothstep(.72,.9,n2a(vec2(mu*1.3,9.))*.7+n2a(vec2(mu*9.,vW.y*.6))*.3)*.5);}
   else{sTile(5.,vW.xz*mat2(.96,.28,-.28,.96)/2.4);c=sA.rgb;n=normalize(n+vec3(sN.x,0.,sN.y));vec2 q=mw.xz;c=mix(c,vec3(.50,.45,.375)*(.8+.35*n2a(vW.xz*39.)),smoothstep(.4,.75,fba(q*.8+3.))*.42);c=mix(c,vec3(.66,.63,.56)*(.8+.3*n2a(vW.xz*51.)),smoothstep(.6,.76,fba(q*1.3+12.))*.5);c=mix(c,c*vec3(.55,.48,.4),smoothstep(.45,.7,fba(q*.55+20.))*.65);c*=.86;}
   rough=sN.z;if(m>80.){float wr=smoothstep(.34,.44,fba(vW.xz*3.1+vW.y*2.7)*.6+n2a(vW.xz*17.+vW.y*13.)*.4);c=mix(c,vC*(.7+1.0*dot(sA.rgb,vec3(.33))),wr*.8);}else c*=vC*2.;}
  else if(m<79.5&&m>77.5){/* grey timber: 78 boards lie along the wall, 79 stand up */
   vec2 tu=an.y>.7?vW.xz:wv;if(m>78.5)tu=tu.yx;sTile(7.,tu/1.6);c=sA.rgb*vC*2.;vec3 U=an.y>.7?vec3(1.,0.,0.):T,W2=an.y>.7?vec3(0.,0.,1.):vec3(0.,1.,0.);n=normalize(n+(m>78.5?W2:U)*sN.x+(m>78.5?U:W2)*sN.y);rough=sN.z;
   float se=.1+.3*fba(vec2(mu*1.8,6.));c=mix(c,vec3(.62,.58,.5)*(.75+.35*n2a(wv*31.)),((1.-smoothstep(se-.08,se+.06,vW.y))*.65+(an.y>.7?.3*smoothstep(.4,.7,fba(vW.xz*3.)):0.))*(vC.r<.45?.3*smoothstep(.45,.7,n2a(vW.xz*4.)):1.));/* sleepers (darker vC): only a dusting */}
  else if(m<80.5&&m>79.5){/* woven sacks: coarse weave, stained and stiff with salt */
   vec2 w9=vec2(dot(vW,normalize(T+vec3(0.,.02,0.))),vW.y+(an.y>.6?vW.z:0.))*170.;float wv9=(sin(w9.x)*.5+.5)*.5+(sin(w9.y)*.5+.5)*.5;float wf=fq;
#ifdef BUMP
   wf=1.-smoothstep(.5,1.6,length(fwidth(w9)));/* the weave would shimmer once a thread is under a pixel or two */
#endif
   wv9=mix(.5,wv9,wf);c*=mix(1.,.74+.5*wv9,wf);c*=(.86+.28*n2(vW.xy*61.+vW.z*53.));c*=.7+.55*fb(vW.xy*3.+vW.z*3.);c=mix(c,vec3(.68,.64,.56),smoothstep(.5,.75,fb(vW.xz*4.+vW.y*6.+3.))*(.35+.35*max(n.y,0.)));c=mix(c,c*vec3(.55,.47,.38),1.-smoothstep(.0,.3,vW.y));bh=wv9*.0011*wf+n2(vW.xy*9.+vW.z*9.)*.006*fq2;rough=.96;}
  else if(m<81.5&&m>80.5){/* perished rubber belt under a skin of salt */
   vec3 n0=n;vec3 r9=sTri(5.,vW,.9,n);float s9=smoothstep(.42,.62,fb(vec2(vW.x,mw.z)*2.2+4.)*.7+dot(r9,vec3(.33))*.6)*max(n0.y,0.);c=mix(vec3(.105,.10,.095)*(.5+1.3*dot(r9,vec3(.33))*1.4),vec3(.66,.62,.55)*(.72+.4*n2(vW.xz*41.)),s9*.85);rough=mix(.7,.93,s9);}
  else{/* 86: far ground and hills */c*=.72+.5*fb(vW.xz*.05+vW.y*.09)*(.8+.4*fb(vec2(vW.x+vW.z,vW.y*2.)*.13));rough=.95;}}
#endif
 else if(m>39.5&&m<40.5){k=1.;bh=0.;rough=clamp(prR,.15,1.);c*=1.-.45*prM;}
#ifndef MSW
 else if((m>29.5&&m<30.5)||(m>36.5&&m<37.5)){/* Ultra container paint: semi-gloss steel, sun-faded on top, dirt and rust creeping up from each tier's foot,
   rust streaks running down from the top rail, chipped paint showing primer and rust, shallow dents */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;/* one projection for the whole wall: the 45-degree folds of the corrugation would otherwise flip axes strip by strip */
  bool crn=m>36.5;/* 37: the crane's paint: same wear, but no 2.6 m tiers (grime only near the ground, fewer drips) */
  float ty=crn?.3+.7*clamp(vW.y/2.5,0.,1.):fract(max(vW.y,0.)/2.6+.002),big=fbX(uv*.35+vW.y*.05);
  float chip=smoothstep(.8,.88,fbX(uv*7.+11.))*(.5+.5*fq2),spot=(ty<.35?smoothstep(.72,.86,fbX(uv*2.2+3.))*(1.-smoothstep(.08,.35,ty)):0.)+smoothstep(.86,.93,fbX(uv*3.4+7.))*.6;
  float drip=0.;if(ty>.25){drip=n2X(vec2(uv.x*7.+uv.y*.0,4.))*n2X(vec2(uv.x*23.,1.));drip=smoothstep(.35,.7,drip)*smoothstep(.25,1.,ty);if(drip>0.)drip*=(.4+.6*n2X(vec2(uv.x*7.,vW.y*1.3)))*(crn?.35:1.);}
  float dirt=ty<.35?(1.-smoothstep(0.,.35,ty))*(.5+.5*fbX(uv*1.7)):0.;
  c=mix(c,c*1.12+vec3(.05,.05,.045),smoothstep(.45,.85,big)*.35+(vert?0.:.25));
  /* Ultra grime: dust settled on the roofs and ledges, dark streaks washed down from the top rail, road dust splashed up from the
     ground, oily smudges round the door gear, and a film of dust over everything that dulls the paint */
  float dustTop=vert?0.:.55+.3*fbX(uv*.8);float wash=0.;if(vert&&ty>.3){wash=smoothstep(.5,.85,n2X(vec2(uv.x*2.3,3.)))*smoothstep(.3,1.,ty);if(wash>0.)wash*=(.5+.5*n2X(vec2(uv.x*11.,vW.y*.8)));}
  float road=vert&&vW.y<1.4?(1.-smoothstep(0.,1.4,vW.y))*(.6+.4*fbX(uv*1.3)):0.;float film=.18+.12*fbX(uv*.25+3.);
  c=mix(c,vec3(.42,.38,.32),film*(crn?.6:1.));c=mix(c,c*vec3(.55,.52,.48),wash*.6);c=mix(c,vec3(.48,.42,.34),clamp(road*.55+dustTop,0.,.85));
  c=mix(c,vec3(.34,.17,.08),clamp(spot*.75+drip*.55,0.,1.));if(chip>0.)c=mix(c,mix(vec3(.55,.5,.42),vec3(.3,.15,.07),step(.5,fbX(uv*5.))),chip*.7);c=mix(c,vec3(.2,.17,.13),dirt*.45);
  k=.94+.08*fine;rough=clamp(.64+.25*big+.5*(spot+chip+dirt*.5+dustTop+road*.5),0.,.97);bh=(fbX(uv*.6)-.5)*.02*fq2+chip*.004*fq+fq*fine*.001;}
 else if(m>34.5&&m<35.5){/* Ultra portacabin: painted steel cladding in 1.2 m panels with pressed ribs, seams, grime running down from the top and
   splashed up from the ground, a little rust at the foot; the roofs are galvanised sheet */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;
  if(vert){/* Ultra site-cabin walls: flat steel-faced panels 1.2 m wide joined by recessed cover strips, a storey band at each floor,
   the dark steel chassis skirt along the foot; satin paint with a soft film of dirt darkening towards the base and under the roof edge, mud splash, rust at the skirt */
   vec3 T=normalize(vec3(-n.z,0.,n.x));float u0=dot(vW,T);float pid=floor(u0/1.2),px=fract(u0/1.2),hp=h(vec2(pid,4.1));
   float jw=.012/1.2,jd=min(px,1.-px);float joint=1.-smoothstep(jw*.6,jw*1.6,jd);float jedge=smoothstep(jw*1.6,jw*2.6,jd)*(1.-smoothstep(jw*2.6,jw*4.,jd));
   float yl=vW.y<2.8?vW.y:vW.y-2.8;float sy=fract(vW.y/2.8);float hs=1.-min(smoothstep(0.,.02,sy),smoothstep(1.,.985,sy));
   float can=(n2X(vec2(u0*1.4,vW.y*.9)+pid*5.)-.5);n=normalize(n+T*(can*.05+(px<.5?.25:-.25)*jedge*fq));an=abs(n);
   float skirt=step(yl,.24)*step(vW.y,2.8);
   float base=1.-smoothstep(.25,1.5,yl);float top=smoothstep(2.1,2.75,yl);
   /* grime washed down from the roof edge in soft vertical tongues of uneven length, heavier at the panel joints where water runs */
   float tl=.35+1.5*n2X(vec2(u0*2.6,7.)+pid*1.7);float streak=(1.-smoothstep(2.75-tl,2.75-tl*.25,yl))*0.+smoothstep(2.75-tl,2.75-tl*.3,yl)*(.55+.45*n2X(vec2(u0*9.,yl*.6)));streak=max(streak,(1.-smoothstep(.0,.05,jd*1.2))*smoothstep(.6,2.7,yl)*.8);
   float mudH=.38+.3*fbX(vec2(u0*2.2,3.));float mud=1.-smoothstep(mudH-.12,mudH+.02,yl);float scuff=smoothstep(.62,.8,fbX(uv*vec2(2.2,1.4)+9.))*(1.-smoothstep(.4,1.4,yl));
   c=c*(.88+.16*hp)*(.92+.12*fbX(uv*vec2(.8,.4)));c=mix(c,c*vec3(.6,.59,.56),clamp(base*.7+top*.3,0.,1.));c=mix(c,c*vec3(.56,.55,.52),streak*.55);
   c=mix(c,vec3(.33,.3,.26),mud*.65*(1.-skirt));c=mix(c,c*.75,scuff*.6);
   /* crisp detail so it doesn't read soft: screw rows down each side of every joint, each with a rust tail; paint chipped back to dark primer with hard edges;
   thin sharp drip lines; a hard tide line at the top of the mud; fine speckle in the paint */
   float sd=abs(jd*1.2-.045);float sv=abs(fract(yl/.3)-.5)*.3;float screw=(1.-smoothstep(.006,.009,length(vec2(sd,sv))))*fq2;
   float stail=(1.-smoothstep(.003,.007,sd))*step(fract(yl/.3),.5)*(1.-smoothstep(.0,.12,(.5-fract(yl/.3))*.3))*step(.55,h(vec2(floor(u0/.6),floor(yl/.3))))*fq2;
   float ch=n2X(uv*vec2(7.,6.)+pid*3.)*.7+n2X(uv*vec2(19.,16.))*.3;float cz=smoothstep(.55,.75,fbX(uv*1.1+5.)*.7+base*.45+(1.-smoothstep(.0,.08,jd*1.2))*.35);float chip=smoothstep(.75,.76,ch)*cz*fq2;float chipE=smoothstep(.735,.745,ch)*(1.-chip)*cz*fq2;
   float dcol=floor(u0/.045),hd=h(vec2(dcol,11.));float dl=.2+1.4*h(vec2(dcol,13.));float drip=step(.84,hd)*(1.-smoothstep(.005,.01,abs(fract(u0/.045)-.5)*.045))*smoothstep(2.72-dl,2.72-dl*.7,yl)*step(yl,2.72)*fq2;
   float tide=0.*(1.-smoothstep(.0,.012,abs(yl-mudH-.01)))*(1.-skirt);float spk=smoothstep(.6,.66,n2X(uv*vec2(40.,36.)))*fq2;
   c=mix(c,vec3(.17,.18,.18),screw*.9);k*=1.;c=mix(c,vec3(.36,.2,.1),stail*.6);c=mix(c,vec3(.2,.21,.21),chip*.85*(1.-skirt));c=mix(c,c*1.12,chipE*.6*(1.-skirt));
   c=mix(c,c*.6,drip*.7*(1.-skirt));c=mix(c,vec3(.25,.22,.18),tide*.6);c*=1.-.04*spk;
   n=normalize(n+T*(n2X(uv*vec2(5.,4.)+pid)-.5)*.04*fq);
   if(skirt>.5){c=vec3(.2,.2,.2)*(.85+.3*fbX(uv*vec2(3.,8.)));c=mix(c,vec3(.32,.18,.1),smoothstep(.55,.75,fbX(uv*vec2(4.,6.)+1.))*.7);}
   k=(1.-.55*max(joint,hs)*(1.-skirt))*(.98+.02*fine);bh=0.;rough=mix(.6+.2*base,.8,skirt);}
  else{float rb=sin(uv.x*25.);c=mix(c,vec3(.62,.63,.62),.7);k=.9+.06*rb+.08*fbX(uv*.8);bh=rb*.005*fq2;rough=.5;}}
 else if(m>35.5&&m<36.5){/* Ultra chequer plate: raised diagonal lozenges, scuffed bright where boots go */vec2 q=uv*12.;vec2 g=fract(q)-.5;float l1=abs(g.x+g.y)<.12&&abs(g.x-g.y)<.42?1.:0.;vec2 g2=fract(q+.5)-.5;float l2=abs(g2.x-g2.y)<.12&&abs(g2.x+g2.y)<.42?1.:0.;float lz=max(l1,l2)*fq;
  float wear=smoothstep(.4,.9,fbX(uv*1.5));c=mix(c,vec3(.5,.5,.5),wear*.4*lz);c=mix(c,vec3(.32,.18,.1),smoothstep(.7,.9,fbX(uv*3.+2.))*.4);k=.9+.18*lz+.04*fine;bh=lz*.0025;rough=.35+.4*(1.-wear);}
#endif
 else if(m>32.5&&m<33.5){/* Ultra bare steel (bars, fittings): dull, a little rust */float r=fbX(uv*6.);c=mix(c,vec3(.36,.2,.1),smoothstep(.55,.8,r)*.6);k=.9+.15*fine;rough=.45+.4*r;bh=fq*fine*.001;}
#ifndef MSW
 else if(m>33.5&&m<34.5){/* Ultra stretch wrap over cartons: the boxes' joints show through the milky film, which wrinkles round and catches the light */
  vec2 bq=fract(vec2(uv.x*1.9,vW.y*2.4));float seam=1.-min(min(smoothstep(0.,.04,bq.x),smoothstep(1.,.96,bq.x)),min(smoothstep(0.,.05,bq.y),smoothstep(1.,.95,bq.y)));
  float wr=n2X(vec2(uv.x*3.,vW.y*38.))*.6+n2X(vec2(uv.x*9.,vW.y*90.))*.4;c=mix(c*(1.-.4*seam),vec3(.8,.82,.84),.12+.12*wr);k=.92;rough=.22+.25*wr;bh=wr*.004*fq2+seam*.003;}
 else if(m>48.5&&m<49.5){/* Ultra painted handrail tube: plain satin paint, scuffed bare at hand height, no streak pattern (the crane paint's world-space
   streaks ran across sloped rails as diagonal lines) */vec3 Tp=abs(n);float sp=n2X(vW.xz*3.+vW.y*2.);c*=.92+.12*sp;c=mix(c,vec3(.3,.29,.27),smoothstep(.72,.8,n2X(vW.xz*9.+vW.y*7.))*.45);k=1.;bh=0.;rough=.5+.2*sp;}
 else if(m>46.5&&m<47.5){/* Ultra ship's hull: welded plate in 2.4 m strakes and 9.6 m butts, frames showing through as faint ribs; red antifouling under the
   boot-top with a weed line at the water; rust weeping from the deck edge and the scuppers, fender and tug scrapes down to primer */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;
  if(vert){float yw=vW.y+2.2;float sh=abs(fract(yw/2.4+.5)-.5)*2.4,sb=abs(fract(uv.x/9.6+.5)-.5)*9.6;float seam=(1.-smoothstep(.012,.03,sh))+(1.-smoothstep(.012,.03,sb))*step(1.2,yw);
   float fr=.5+.5*cos(uv.x/.8*6.2832);float boot=1.-smoothstep(1.05,1.1,yw);float weed=(1.-smoothstep(.15,.45+.2*n2X(vec2(uv.x*1.5,1.)),yw))*step(-.3,yw);
   float col9=floor(uv.x/.9),hc=h(vec2(col9,4.4));float wl=.8+5.*hc;float weep=step(.6,hc)*smoothstep(8.8-wl,8.8-wl*.5,yw)*step(yw,8.8)*(.5+.5*n2X(vec2(uv.x*9.,yw*.5)));
   float sc6=abs(fract(uv.x/6.+.5)-.5)*6.;float scup=(1.-step(.14,sc6))*(1.-step(.08,abs(yw-8.2)));float stail=(1.-smoothstep(.1,.35,sc6))*smoothstep(3.,8.1,yw)*step(yw,8.15);
   float scr=smoothstep(.68,.74,n2X(vec2(uv.x*.35,yw*5.)))*smoothstep(1.4,2.,yw)*(1.-smoothstep(3.6,4.6,yw))*fq2;
   c*=.9+.15*n2X(uv*vec2(.2,.6));if(boot>.5){c=vec3(.33,.1,.08)*(.85+.25*fbX(uv*vec2(.8,2.)));}
   c=mix(c,vec3(.14,.17,.1),weed*.85);c=mix(c,vec3(.3,.15,.07),clamp(weep*.6+stail*.8,0.,1.));c=mix(c,vec3(.36,.16,.1),scr*.7);c=mix(c,vec3(.02,.02,.02),scup);
   k=(1.-.4*seam*fq2)*(1.-.05*fr*(1.-boot));rough=.86;bh=0.;}
  else{c=c*.8;k=.9+.1*fbX(uv*.5);rough=.8;}}
 else if(m>45.5&&m<46.5){/* Ultra out-of-reach containers: ISO corrugation shaded from the profile (no geometry, no trace), top and bottom rails,
   each box its own fade of paint, rust and grime; roofs dark and dented */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;float ly=mod(vW.y+.02,2.6);vec2 bid=vec2(floor((vW.x+vW.z)/6.06),floor(vW.y/2.6));float hb=h(bid);
  if(vert){vec3 T=normalize(vec3(-n.z,0.,n.x));float u0=dot(vW,T);float aa=smoothstep(.15,.45,fwidth(u0)/.278);float x=u0/.278,e=.004;float d=wprof(x,0.),sl=(wprof(x+e,0.)-wprof(x-e,0.))/(2.*e)*.036/.278;
   vec3 sd=normalize(vec3(uSun.x,0.,uSun.z)+vec3(.0001));float side=dot(T,sd);side=side>=0.?max(side,.35):min(side,-.35);float band=mix(1.+.45*clamp(sl*2.,-1.,1.)*side,1.,aa);float cav=mix(1.-.35*d,.88,aa);
   float rail=1.-smoothstep(.1,.13,min(ly,2.6-ly));float rs=smoothstep(.6,.8,fbX(uv*vec2(.9,1.4)+hb*9.))*(.4+.6*(1.-smoothstep(.2,1.2,ly)));float gr=(1.-smoothstep(.0,1.,ly))*.5+smoothstep(2.,2.5,ly)*.25;
   c*=.8+.3*hb;c=mix(c,vec3(.75,.75,.72)*dot(c,vec3(.33)),.15+.25*hb);c=mix(c,c*vec3(.62,.6,.56),gr);c=mix(c,vec3(.34,.2,.11),rs*.55);c=mix(c,c*.45,rail);
   k=band*cav;rough=.75;}
  else{c=c*.55*(.8+.3*fbX(uv*.7+hb));k=.9+.1*fbX(uv*2.);rough=.8;}bh=0.;}
 else if(m>44.5&&m<45.5){/* Ultra window glass: the dim room behind it, the overcast sky and the dark yard reflected (Fresnel), smears and dust low down */
  vec3 V=normalize(uCam-vW);vec3 r=reflect(-V,n);float fr=.08+.92*pow(1.-max(dot(V,n),0.),4.);vec3 sk=mix(uFog*.35,uFog*1.15,smoothstep(-.04,.12,r.y));
  vec2 gu=vert?vec2(vW.x+vW.z,vW.y):vW.xz;float sm=smoothstep(.5,.8,fbX(gu*vec2(2.,1.2)+4.))*.5+(1.-smoothstep(.9,1.4,vW.y))*.35;
  vec3 room=vec3(.05,.055,.06)*(.7+.6*n2X(gu*vec2(1.5,2.)));c=mix(room,sk,clamp(fr*.9+.18,0.,1.));c=mix(c,vec3(.32,.3,.27),sm*.35);k=1.;bh=0.;rough=.05+.5*sm;}
 else if(m>43.5&&m<44.5){/* Ultra fence sheeting: round corrugation 76 mm pitch, 19 mm deep (parallax), sheets lapped every 2.4 m,
   dull zinc with dark weathering streaks, rust creeping up from the ground and weeping from the fixing rows */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;
  if(vert){vec3 T=normalize(vec3(-n.z,0.,n.x));vec3 V=normalize(uCam-vW);float dc=distance(vW,uCam);float u0=dot(vW,T);
   /* trace the corrugation close up; further out use the profile directly (same look, no march) */
   vec3 ph;if(dc<20.)ph=wpom(u0,dot(V,T),dot(V,n),.11,.024,1.);else{float e=.004;ph=vec3(u0,wprof(u0/.11,1.),(wprof(u0/.11+e,1.)-wprof(u0/.11-e,1.))/(2.*e)*.024/.11);}
   uv.x=ph.x;float dep=ph.y,sl=ph.z;float sid=floor(uv.x/2.4),sh=h(vec2(sid,7.3)),sheet=fract(uv.x/2.4);
   /* sheets are not flat: a slow buckle per sheet, real dents on the knocked ones */
   float dent=(n2X(vec2(uv.x*.8,vW.y*.6)+sid*3.1)-.5)*(.25+.9*step(.72,sh))+(n2X(vec2(uv.x*3.,vW.y*2.)+sid)-.5)*.35*step(.85,sh)*(1.-smoothstep(.4,1.6,vW.y));
   float aa=smoothstep(.12,.4,fwidth(u0)/.11);n=normalize(n+T*(sl*1.4*(1.-aa)+dent*.6)*(1.-smoothstep(45.,70.,dc)));an=abs(n);
   /* overcast light still bands corrugation hard: the flank turned to the bright side of the sky is lit, the other flank and the trough go dark */
   vec3 sd=normalize(vec3(uSun.x,0.,uSun.z)+vec3(.0001));float side=dot(T,sd);side=side>=0.?max(side,.35):min(side,-.35);
   /* once a corrugation is under ~3 pixels it would alias into moire: fade to its average shade (aa) */
   float band=mix(1.+.42*clamp(sl*1.6,-1.,1.)*side,1.,aa);float cav=mix(1.-.62*dep*dep,.8,aa);
   float col=floor(uv.x/.11),hc=h(vec2(col,3.7)),hc2=h(vec2(col,9.1));float lap=1.-smoothstep(0.,.006,min(sheet,1.-sheet));
   /* fixing rows: hex bolt heads on every second crest, each weeping a short rust tail down the sheet */
   float bolt=0.,weep=0.;for(int r=0;r<3;r++){float yr=.6+2.*float(r);float fx=fract(uv.x/.22);float dx=min(fx,1.-fx)*.22;float d=length(vec2(dx,vW.y-yr));
    bolt=max(bolt,(1.-smoothstep(.007,.009,d))*(1.-aa));float wl=.08+.35*h(vec2(floor(uv.x/.22),float(r)+sid));weep=max(weep,step(.7,h(vec2(floor(uv.x/.22)+7.,float(r)+sid)))*(1.-smoothstep(.004,.011,dx))*step(vW.y,yr-.008)*smoothstep(yr-wl,yr-.01,vW.y)*(1.-aa));}
   /* water runs in the troughs: long dark tide streaks from the flashing and the rails, hard-edged */
   float y0=mix(5.0,2.55,step(.6,hc2)),L=.6+3.2*hc;float run=step(.55,hc)*mix(smoothstep(.45,.7,dep),.4,aa)*step(vW.y,y0)*smoothstep(y0-L,y0-L*.55,vW.y);
   float pit=smoothstep(.84,.87,n2X(uv*vec2(22.,30.)+sid))*fq2*(1.-aa)*(1.-smoothstep(.4,1.8,vW.y));
   float mudH=.32+.28*fbX(vec2(uv.x*2.6,sid));float mud=1.-smoothstep(mudH-.025,mudH+.005,vW.y);
   float rf=smoothstep(.6,.66,fbX(uv*vec2(1.8,1.2)+2.+sid))*(1.-smoothstep(.3,1.9,vW.y));
   float topg=smoothstep(4.55,5.0,vW.y)*(.6+.4*n2X(vec2(uv.x*7.,1.)));
   c=c*(.8+.34*sh)*(.94+.1*n2X(uv*vec2(.9,.5)));c=mix(c,vec3(.6,.62,.61),step(.88,sh)*.45);
   c=mix(c,c*vec3(.42,.42,.41),run*.75);c=mix(c,c*vec3(.5,.5,.49),topg*.6);
   c=mix(c,vec3(.33,.19,.1),clamp(rf*.85+weep*.7+pit,0.,1.));c=mix(c,vec3(.22,.19,.15),mud*.85);c=mix(c,vec3(.2,.2,.19),bolt*.9);
   k=cav*band*(1.-.45*lap)*(.97+.04*fine);bh=0.;rough=.48+.3*run+.25*mud-.15*(1.-dep)*(1.-aa)+.2*aa;}
  else{k=.9;rough=.7;}}
 else if(m>42.5&&m<43.5){/* Ultra warehouse skin: profiled steel cladding (trapezoid ribs every 333 mm, sheet laps, fixing rows,
   dirt washed down from the eaves) above a precast concrete plinth with its panel joints */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;
  if(vert&&vW.y<1.25){vec2 pj=vec2(fract(uv.x/3.),vW.y);float jt=1.-min(smoothstep(0.,.006,pj.x),smoothstep(1.,.994,pj.x));float cap=smoothstep(1.17,1.2,vW.y);
   c=vec3(.5,.49,.46)*(.86+.2*fbX(uv*1.4))*(1.-.4*jt);c=mix(c,c*vec3(.7,.66,.6),(1.-smoothstep(0.,.5,vW.y))*.6+smoothstep(.6,.9,fbX(vec2(uv.x*2.,vW.y*.6)))*.3);c=mix(c,vec3(.36,.37,.37),cap*.8);
   k=.97+.05*fine;bh=(1.-jt)*.004+cap*.01+fq*fine*.001;rough=.9;}
  else if(vert){vec3 T=normalize(vec3(-n.z,0.,n.x));vec3 V=normalize(uCam-vW);float dc=distance(vW,uCam);
   float u0=dot(vW,T);vec3 ph;if(dc<24.)ph=wpom(u0,dot(V,T),dot(V,n),.333,.036,0.);else{float e=.004;ph=vec3(u0,wprof(u0/.333,0.),(wprof(u0/.333+e,0.)-wprof(u0/.333-e,0.))/(2.*e)*.036/.333);}
   uv.x=ph.x;float dep=ph.y,tr=1.-dep;float aw=smoothstep(.12,.4,fwidth(u0)/.333);n=normalize(n+T*ph.z*1.3*(1.-aw)*(1.-smoothstep(45.,70.,dc)));an=abs(n);
   vec3 sd=normalize(vec3(uSun.x,0.,uSun.z)+vec3(.0001));float side=dot(T,sd);side=side>=0.?max(side,.35):min(side,-.35);float band=mix(1.+.5*clamp(ph.z*2.,-1.,1.)*side,1.,aw);dep=mix(dep,.45,aw);
   float rc=floor(uv.x/.333),hc=h(vec2(rc,5.3));float run=step(.5,hc)*smoothstep(.5,.8,dep)*smoothstep(6.9-.8-4.5*hc,6.9-.4-3.*hc,vW.y);float pit=smoothstep(.8,.83,n2X(uv*vec2(30.,26.)))*fq2;
   float rx=fract(uv.x/.333);
   float lap=1.-smoothstep(0.,.01,abs(fract((vW.y-1.25)/3.6)-.002));float fix=step(.92,1.-abs(fract(vW.y/1.8)-.5)*2.)*step(.6,rx)*step(rx,.68);
   float wash=smoothstep(.45,.85,n2X(vec2(uv.x*1.3,4.)))*smoothstep(1.2,6.8,vW.y)*(.5+.5*n2X(vec2(uv.x*6.,vW.y*.4)));float rs=smoothstep(.75,.9,fbX(uv*2.5+3.))*(1.-smoothstep(1.2,2.4,vW.y));
   c=mix(c,c*vec3(.62,.6,.56),wash*.6);c=mix(c,c*vec3(.45,.45,.44),run*.7);c=mix(c,vec3(.36,.22,.12),clamp(rs*.6+pit*.8,0.,1.));c*=1.-.35*lap;c=mix(c,vec3(.2,.19,.18),fix*.7);
   k=(1.-.55*dep*dep)*band*(.97+.04*fine);bh=lap*.003;rough=.55+.3*wash;}
  else{k=.9+.08*fbX(uv*.5);rough=.7;}}
#endif
 else if(m>40.5&&m<41.5){/* Ultra galvanised steel: dull zinc with faint spangle, white oxide bloom and dark water marks where it stays wet, grime low down */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;vec2 sp=uv*9.;vec2 si=floor(sp+.5*n2X(sp*.3));float spg=h(si);float bloom=smoothstep(.55,.8,fbX(uv*1.1+2.));float mark=smoothstep(.6,.75,fbX(uv*2.3+8.))*(1.-smoothstep(.62,.75,fbX(uv*2.3+8.3)));
  c=c*(.93+.1*spg);c=mix(c,vec3(.72,.73,.71),bloom*.35);c=mix(c,c*.6,mark*.8);c=mix(c,c*vec3(.62,.58,.52),(1.-smoothstep(0.,.9,vW.y))*.6);k=.97+.04*fine;rough=.45+.3*bloom+.1*spg;bh=fq*fine*.0006;}
#ifndef MSW
 else if(m>41.5&&m<42.5){/* Ultra anti-slip grit (treads, nosings): coarse sand in resin, worn smooth and paler in the walking line */
  vec2 uv=an.y>.7?vW.xz:vW.xy+vW.zy;float g1=n2X(uv*160.),g2=n2X(uv*60.+3.);float wear=smoothstep(.5,.9,fbX(uv*1.8));c*=(.82+.3*g1*fq)*(1.+.25*wear);k=1.;rough=.95-.25*wear;bh=(g1*.0012+g2*.0008)*fq;}
 else if(m>38.5&&m<39.5){/* Ultra structural steel (landings, slabs, parapets, stair sides): grey-green paint over plate welded in panels,
   worn back to rust on edges and where boots and forks hit, rust weeping down from the seams, grime thick near the ground;
   floors are chequer plate, dusty, scuffed bright in the walkway */
  vec2 uv=vert?vec2(vW.x+vW.z,vW.y):vW.xz;
  if(vert){vec2 pq=fract(vec2(uv.x/1.2,uv.y/1.25));float seam=1.-min(min(smoothstep(0.,.01,pq.x),smoothstep(1.,.99,pq.x)),min(smoothstep(0.,.012,pq.y),smoothstep(1.,.988,pq.y)));
   float weep=smoothstep(.55,.85,n2X(vec2(uv.x*6.,2.)))*smoothstep(.2,.9,fract(-uv.y/1.25))*(.4+.6*n2X(vec2(uv.x*14.,uv.y*.6)));
   float low=1.-smoothstep(0.,1.2,mod(vW.y,2.8));float rs=smoothstep(.62,.82,fbX(uv*2.2+4.))*(.4+.6*low);float sc=smoothstep(.7,.9,n2X(uv*vec2(5.,1.2)))*(1.-smoothstep(.3,1.2,mod(vW.y,2.8)));
   c=mix(c*vec3(.86,.86,.86),vec3(.3,.18,.1),clamp(rs*.8+weep*.5,0.,1.));c=mix(c,vec3(.25,.23,.2),low*.45*(.6+.4*fbX(uv*1.5)));c=mix(c,vec3(.48,.46,.42),sc*.4);
   k=(.9+.1*fbX(uv*.5)+.04*fine)*(1.-.35*seam);bh=(1.-seam)*.004+rs*.002+fq*fine*.001;rough=.55+.35*rs;}
  else{vec2 q=uv*12.;vec2 g=fract(q)-.5;float l1=abs(g.x+g.y)<.12&&abs(g.x-g.y)<.42?1.:0.;vec2 g2=fract(q+.5)-.5;float l2=abs(g2.x-g2.y)<.12&&abs(g2.x+g2.y)<.42?1.:0.;float lz=max(l1,l2)*fq;
   float wear=smoothstep(.45,.9,fbX(uv*1.3)),dust=smoothstep(.4,.8,fbX(uv*.7+9.));c=mix(c*.8,vec3(.5,.49,.46),wear*.35*lz);c=mix(c,vec3(.45,.41,.35),dust*.4);c=mix(c,vec3(.3,.17,.09),smoothstep(.72,.9,fbX(uv*2.6+2.))*.45);
   k=.88+.15*lz+.04*fine;bh=lz*.0025;rough=.45+.4*(1.-wear)+.1*dust;}}
 else if(m>49.5&&m<50.5&&!vert&&n.y>0.){/* Ultra mall floor: 600 mm glazed porcelain tiles, dirty grout, cracked tiles and
   tiles gone (rough screed), pale silt crusts with dark tide lines where water stood and dried, traffic wear, boot scuffs,
   and after rain (uRain .5) damp patches and puddles in the dips */
  vec2 p=vW.xz;float pf=length(fwidth(p));
  vec2 tq=p/.6,ti=floor(tq),tf=fract(tq);float gw=.028;
  float gr=1.-min(min(smoothstep(0.,gw,tf.x),smoothstep(1.,1.-gw,tf.x)),min(smoothstep(0.,gw,tf.y),smoothstep(1.,1.-gw,tf.y)));gr*=1.-smoothstep(.012,.04,pf);/* grout fades before it aliases */
  float th=h(ti+.7),th2=h(ti+3.1);
  c*=mix(.92,1.05,th);{float bb=max(step(mod(ti.x,8.),.5),step(mod(ti.y,8.),.5));c=mix(c,c*vec3(.7,.58,.5),bb);}/* a darker border course every 4.8 m */
  float sp=fq2>0.?nzm(p*55.):.5;c*=mix(1.,.95+.1*sp,fq2);bh+=(th-.5)*.0016;
  float traffic=smoothstep(.35,.75,fbm(p*.05+2.));c=mix(c,c*vec3(.82,.8,.77),traffic*.5);
  c=mix(c,vec3(.11,.1,.09),gr*.85);
  rough=mix(.3,.62,traffic);float hol=0.;
  float sl=fbm(p*.12+30.),silt=smoothstep(.58,.66,sl),tide=smoothstep(.555,.58,sl)*(1.-smoothstep(.58,.605,sl));
  c=mix(c,vec3(.55,.51,.44),silt*.45);c=mix(c,c*.58,tide*.7);rough=mix(rough,.85,silt);
  c=mix(c,c*vec3(.7,.66,.6),smoothstep(.45,.8,fbm(p*.33+8.))*.6);c*=.86+.2*fbm(p*.045+17.);/* grime blotches; large water staining */
  if(fq2>0.){float sc2=nzm(vec2(p.x*3.,p.y*.6)+nzm(p*.5)*4.);c=mix(c,c*.76,smoothstep(.8,.9,sc2)*.4*fq2);}
  float so=skyOpen(vW),near=smoothstep(0.,.45,so),wr=min(1.,uRain*2.),pd=fbm(p*.1+40.),dmp=max(near,smoothstep(.66,.76,pd)*.5)*wr;
  if(so>.04){/* where the rain gets in, moss has taken the joints and is spreading over the tiles */float ms=so*smoothstep(.42,.68,fbm(p*.45+9.));c=mix(c,vec3(.12,.17,.08)*(.7+.6*nzm(p*21.)),ms*max(gr,smoothstep(.58,.8,fbm(p*2.7+2.)))*.85);rough=mix(rough,.9,ms*.6);}/* open to the sky: wet all over, and damp running in a metre or two under the roof edge; elsewhere a few damp patches from leaks */c*=1.-.2*dmp;rough=mix(rough,.18,dmp);
  float pw=smoothstep(.58,.605,pd)*smoothstep(.45,.7,so)*wr;wet=max(wet,max(pw,dmp*.3));/* puddles: in the dips where it is open, now and then under a leak */
  {/* tiles gone: a 3 cm recess down to the screed bed. The ray is followed into it: it lands on the bed (which slides against the rim as you
     move) or on the broken edge of the next tile */
   float g0=step(.9,h(ti+3.1)*.4+.75*fbm(ti*.15+11.));if(g0>.5){hol=1.;vec2 dv=sinkUV(vec3(0.,1.,0.),.03*(1.-smoothstep(9.,18.,distance(uCam,vW)))),p1=p+dv,t1=floor(p1/.6);
    float g1=step(.9,h(t1+3.1)*.4+.75*fbm(t1*.15+11.));
    if(g1>.5){vec2 e1=abs(fract(p1/.6)-.5);c=vec3(.37,.35,.32)*(.75+.4*fbm(p1*7.))*(.88+.14*step(.5,fract(p1.x*38.+nzm(p1*3.)*2.)));c*=1.-.2*dmp;rough=.95;bh=nzm(p1*40.)*.003;gr=0.;}
    else{c=vec3(.62,.58,.52)*(.75+.35*nzm(p1*90.));n=normalize(vec3(0.,.35,0.)-uvW(vec3(0.,1.,0.),dv)/max(length(dv),1e-4));rough=.8;gr=0.;wet=0.;}}}
  if(so<.4){/* under a roof: what fell from the ceiling lies broken on the floor below the gaps */
   vec2 cq=p/.6,ci=floor(cq);float gn=step(.95,h(ci+2.3)*.45+.75*fbm(ci*.11+1.));if(gn>.5){float fr=smoothstep(.5,.62,fbm(p*4.+3.))*(1.-so*2.5);c=mix(c,vec3(.6,.58,.53)*(.8+.3*nzm(p*30.)),fr*.9);rough=mix(rough,.95,fr);bh+=fr*.01*nzm(p*9.);}}
  {/* each tile has a bevelled edge and sits a hair out of level with its neighbours: the light breaks at every joint */
   float nf=(1.-smoothstep(.012,.05,pf))*(1.-hol);vec3 dn=vec3(0.);if(nf>0.){vec2 e=tf-.5,bev=smoothstep(.5-gw*2.4,.5-gw*.5,abs(e))*sign(e);dn=nf*vec3(bev.x*.6+(h(ti+1.7)-.5)*.05,0.,bev.y*.6+(h(ti+2.9)-.5)*.05);}/* too far to see: skipped, same result */
   n=normalize(n+dn);rough=clamp(rough+(h(ti+4.)-.5)*.2,.03,1.);}
  c*=.78;k=1.;bh-=gr*.005;if(wet>0.){c=mix(c,c*.6,wet);rough=mix(rough,.04,wet);bh*=1.-wet;}}
 else if(m>52.5&&m<53.5){/* Ultra mall balustrade steel: the posts, shoe and handrail of the glass rails (the panes are drawn by d43_glass.js) */
  k=1.;c=vec3(.33,.34,.35)*(.78+.3*nzm((vert?vec2(vW.x+vW.z,vW.y):vW.xz)*vec2(4.,70.)));rough=.34;}
 else if(m>53.5&&m<54.5){/* Ultra mall backdrop: dead office and flat blocks beyond the walls: stained render, a grid of dark windows (some smashed black),
   dirt weeping from the sills */
  k=1.;if(vert){vec2 q=vec2(uv.x/3.,vW.y/3.2),f=fract(q),id=floor(q);float wn=step(.22,f.x)*step(f.x,.78)*step(.3,f.y)*step(f.y,.78);
   c*=.75+.4*fbm(uv*.13);c*=1.-.35*step(.22,f.x)*step(f.x,.78)*(1.-smoothstep(0.,.3,f.y))*nzm(vec2(uv.x*5.,id.y));
   vec3 gl=mix(uFog*(.35+.25*h(id+.5)),vec3(.025),step(.72,h(id)));c=mix(c,gl,wn);rough=wn>.5?.12:-1.;}}
 else if(m>54.5&&m<55.5){/* Ultra mall shelving (the shop racks): steel gondola units, a shelf every 38 cm, dark between them, what stock is
   left pushed about in faded packets; uprights every 1.2 m */
  k=1.;if(vert){float hy=vW.y>4.49?vW.y-4.5:vW.y,sy=fract(hy/.38);vec2 pid=vec2(floor(uv.x/.21),floor(hy/.38));float ph=.3+.5*h(pid+3.),has=step(.62,h(pid))*step(.07,sy)*step(sy,ph);
   vec3 pc=mix(vec3(.5,.45,.36),.25+.5*vec3(h(pid+7.),h(pid+11.),h(pid+13.)),.45)*(.7+.3*nzm(uv*vec2(30.,9.)));
   float ed=max(step(.88,sy),step(.955,fract(uv.x/1.2+.02)));c=mix(mix(vec3(.045,.045,.05),pc,has),vec3(.4,.41,.42)*(.8+.25*nzm(uv*vec2(5.,50.))),ed);rough=mix(.9,.4,ed);bh=ed*.003;}
  else{c=vec3(.38,.39,.4)*(.8+.3*fbm(vW.xz*3.));rough=.5;}}
 else if(m>55.5&&m<56.5){/* Ultra mall counters: dark laminate fronts in 90 cm panels over a black kick plate, a pale worn top with a rounded nosing */
  k=1.;if(vert){float pj=1.-smoothstep(0.,.012,abs(fract(uv.x/.9)-.5)-.488);c*=.85+.3*fbm(uv*vec2(.8,2.));c=mix(c,vec3(.04),max(pj,1.-step(.1,vW.y)));
   c=mix(c,vec3(.5,.47,.42),step(1.04,vW.y));rough=.3;}
  else{float sc=nzm(vec2(vW.x*40.+vW.z*9.,vW.z*3.));c*=.8+.3*fbm(vW.xz*1.3);c=mix(c,c*.7,smoothstep(.75,.9,sc)*.5*fq2);rough=.35;}}
 else if(m>56.5&&m<57.5){/* Ultra mall atrium wall, mapped round the curve (u = metres round the wall): rendered panels with reveal joints, a glazed
   tile dado on the ground storey (some tiles gone), a terracotta mosaic band under the cornice; open to the sky, so rain has streaked it from the top */
  k=1.;if(vert){float u=atan(vW.z,vW.x)*13.,y=vW.y,st=step(4.5,y),yl=y-4.5*st;
   c*=.88+.22*fbm(vec2(u*.13,y*.2));rough=.75;
   float dj=abs(fract(u/2.4+.5)-.5)*2.4,jn=max(1.-smoothstep(.006,.022,dj),1.-smoothstep(.006,.022,abs(yl-2.75)));c=mix(c,c*.42,jn);bh-=jn*.006;
   if(st<.5&&yl<1.26){vec2 tq=vec2(u,y)/.2,ti=floor(tq),tf=fract(tq);float g=1.-min(min(smoothstep(0.,.05,tf.x),smoothstep(1.,.95,tf.x)),min(smoothstep(0.,.05,tf.y),smoothstep(1.,.95,tf.y)));
    float gone=step(.9,h(ti+5.)*.5+.6*fbm(ti*.21));vec3 tl=vec3(.2,.31,.31)*(.8+.4*h(ti));vec3 bed=vec3(.42,.41,.38)*(.8+.3*nzm(tq*vec2(9.,2.)));
    c=mix(mix(tl,bed,gone),vec3(.16,.16,.15),g*(1.-gone));rough=mix(.12,.9,max(gone,g));bh-=g*.004+gone*.007;if(yl>1.2){c=vec3(.14,.2,.2);rough=.2;bh+=.004;}}
   if(st>.5&&yl>3.0&&yl<3.5){vec2 tq=vec2(u,y)/.1,ti=floor(tq),tf=fract(tq);float g=1.-min(min(smoothstep(0.,.08,tf.x),smoothstep(1.,.92,tf.x)),min(smoothstep(0.,.08,tf.y),smoothstep(1.,.92,tf.y)));
    c=mix(vec3(.46,.27,.2)*(.75+.5*h(ti)),vec3(.2,.19,.18),g);rough=mix(.25,.9,g);bh-=g*.003;}
   float run=smoothstep(.48,.6,nzm(vec2(u*1.2,y*.035+3.)))*(.45+.55*nzm(vec2(u*7.,y*.3)))*mix(.45,1.,smoothstep(1.,9.,y));
   c=mix(c,c*mix(vec3(.5,.56,.42),vec3(.52,.5,.46),smoothstep(0.,6.,y)),run*.75);c*=.9;rough=mix(rough,.4,.35);}
  else{c*=.8;rough=.6;}}
 else if(m>57.5&&m<58.5){/* Ultra mall: one floor tile smashed through to the ground under it (drawn over the tile the weeds stand in): cracked
   remains round a ragged hole, 4 cm down to wet soil, stones and moss. The ray is followed into the hole like the other breaks */
  k=1.;vec2 p=vW.xz,ci=floor(p/.6),e=fract(p/.6)-.5,of=(vec2(h(ci+1.3),h(ci+2.7))-.5)*.1;float RR=.2+.16*h(ci+4.1),hf=length(e-of)+.1*nzm(p*8.)-.05+.34-RR;
  vec2 dv=sinkUV(vec3(0.,1.,0.),.04*(1.-smoothstep(9.,18.,distance(uCam,vW)))),p1=p+dv,e1=fract(p1/.6)-.5;float same=step(length(floor(p1/.6)-ci),.5),hf1=length(e1-of)+.1*nzm(p1*8.)-.05+.34-RR;
  if(hf<.34){if(hf1<.34&&same>.5){c=vec3(.15,.12,.09)*(.7+.6*fbm(p1*9.));c=mix(c,vec3(.38,.36,.32),smoothstep(.72,.8,nzm(p1*36.)));c=mix(c,vec3(.13,.19,.08),smoothstep(.5,.72,fbm(p1*3.+5.))*.6);
    c*=mix(.45,1.,smoothstep(0.,.09,.34-hf1));rough=.95;bh=nzm(p1*30.)*.005;}
   else{c=vec3(.62,.58,.52)*(.75+.35*nzm(p1*90.));n=normalize(vec3(0.,.35,0.)-uvW(vec3(0.,1.,0.),dv)/max(length(dv),1e-4));rough=.8;}}
  else{float cr=1.-smoothstep(0.,.02,abs(nzm(p*5.+3.)-.5)),g=1.-smoothstep(.47,.49,max(abs(e.x),abs(e.y)));c*=.56*(.85+.25*nzm(p*40.))*(.8+.3*fbm(p*.33+8.));c=mix(c,vec3(.07),max(cr*.75,(1.-g)*.85));c=mix(c,vec3(.14,.19,.09),smoothstep(.34,.4,hf)*(1.-smoothstep(.4,.47,hf))*.0+smoothstep(.55,.75,fbm(p*4.))*.35);rough=.5;bh-=cr*.004;}}
 else if(m>58.5&&m<59.5){/* Ultra mall rubble: broken concrete, the same whichever way the lump lies (noise in space, not on a face): cement, stone, dust in the hollows */
  k=1.;float a1=n3m(vW*3.1),a2=n3m(vW*17.),a3=n3m(vW*46.);c*=.72+.45*a1;c=mix(c,vec3(.56,.54,.5),smoothstep(.58,.7,a2)*.55);c=mix(c,c*.55,smoothstep(.6,.75,a3)*.6);c=mix(c,vec3(.6,.58,.54),max(n.y,0.)*.25);rough=.95;bh=a2*.006+a3*.003;}
 else if(m>61.5&&m<62.5){/* Ultra burnt-out vehicle steel (the colour carries how dark the part is, .5 = the outer shell): rust in two browns, pale ash where
   the paint cooked off, soot in black drifts, blistered and scaled up close */
  k=1.;float a1=fbm(uv*1.1+vW.y*.6),a2=fbm(uv*3.7+3.),a3=nzm(uv*29.),a4=nzm(uv*9.+1.7),st=fbm(uv*.6+vW.y*.9+7.);
  vec3 rst=mix(vec3(.15,.085,.055),vec3(.34,.19,.11),smoothstep(.35,.7,a2));rst=mix(rst,vec3(.42,.27,.15),smoothstep(.62,.8,a4)*.5);
  vec3 b=mix(rst,vec3(.47,.46,.44)*(.8+.3*a3),smoothstep(.46,.62,a1)*.85);/* ash-grey where the paint cooked off */
  b=mix(b,vec3(.03,.027,.026),smoothstep(.52,.74,st)*.85+smoothstep(.75,1.05,vW.y-n.y*.2)*.35);/* soot in drifts, and round the window line */
  b*=.74+.45*a3;c=b*c*2.;rough=.92;bh=(a3*.003+smoothstep(.55,.75,a2)*.005)*(1.-smoothstep(5.,12.,distance(uCam,vW)));}
 else if(m>60.5&&m<61.5){/* Ultra mall bark (the tree, its limbs and roots): deep furrows that run the length of an upright trunk and break up elsewhere, pale ridges,
   moss and lichen on what faces up, dark where it is wet */
  k=1.;float up=1.-abs(n.y);vec3 q=vec3(vW.x*11.,vW.y*mix(11.,1.7,up),vW.z*11.);float f=n3m(q)*.65+n3m(q*2.3+4.)*.35,fur=smoothstep(.52,.36,f),rd=smoothstep(.55,.8,f);
  c*=.7+.5*n3m(vW*2.2);c=mix(c,c*.35,fur);c=mix(c,c*1.18,rd*.5);float ms=smoothstep(.2,.7,n.y)*smoothstep(.4,.65,n3m(vW*4.+9.));c=mix(c,vec3(.17,.24,.1)*(.7+.6*n3m(vW*31.)),ms*.75);
  rough=.92;bh=(-fur*.012+rd*.004)*(1.-smoothstep(6.,14.,distance(uCam,vW)));}
 else if(m>37.5&&m<38.5&&!vert){/* Ultra yard ground: worn asphalt with patched repairs, sealed and open cracks, tyre tracks,
   oil spills, dust and grit, shallow puddles */
  vec2 p=vW.xz;vec3 V=normalize(uCam-vW);
  /* asphalt tile from the atlas */
  vec2 st=p/4.;vec2 sc=vec2(480./2048.,480./1024.),cp=vec2(.75,0.)+vec2(16./2048.,16./1024.)+fract(st)*sc;vec4 ta,tn;
#ifdef TLOD
  vec2 gx=dFdx(st)*sc*.6,gy=dFdy(st)*sc*.6;ta=texture2DGradEXT(uTA,cp,gx,gy);tn=texture2DGradEXT(uTN,cp,gx,gy);
#else
  ta=texture2D(uTA,cp);tn=texture2D(uTN,cp);
#endif
  if(uTex<.5){ta=vec4(.5);tn=vec4(.5,.5,.8,1.);}
  vec3 tg=max(ta.rgb*2.,vec3(.8));c*=tg*vec3(.74,.73,.72)*(.82+.3*fbX(p*.045))*(.9+.2*fbX(p*.6));rough=.88;
  if(uSmOn>.5){float ag=nzm(p*21.),ag2=nzm(p*6.1+3.);c*=.86*(.72+.5*ag)*(.84+.32*ag2);c=mix(c,vec3(.42,.4,.37),smoothstep(.74,.9,nzm(p*47.))*.5*fq2);bh+=(ag-.5)*.004*fq2;}/* Mall: old open-graded asphalt, the stone showing pale where the binder has worn off */
  c=mix(c,c*vec3(.86,.8,.72),smoothstep(.4,.8,fbX(p*.21+6.))*.6);/* grime blotches */
  /* repairs: rectangles of newer, darker asphalt with a tar seal round the edge */
  vec2 rc=floor(p/7.+.3);float rh=h(rc+9.1);if(rh<.3&&uSmOn<.5){/* (not on Mall: one continuous worn surface there, no square-cut patches) */vec2 rq=fract(p/7.+.3);vec2 lo=vec2(.1+.3*h(rc+1.),.1+.3*h(rc+2.)),hi=lo+vec2(.25+.3*h(rc+3.),.2+.3*h(rc+4.));
   float inR=step(lo.x,rq.x)*step(rq.x,hi.x)*step(lo.y,rq.y)*step(rq.y,hi.y);float edge=inR*(1.-min(min(smoothstep(0.,.006,rq.x-lo.x),smoothstep(0.,.006,hi.x-rq.x)),min(smoothstep(0.,.006,rq.y-lo.y),smoothstep(0.,.006,hi.y-rq.y))));
   c=mix(c,c*vec3(.68,.68,.7),inR*.8);c=mix(c,vec3(.05,.05,.05),edge*.9);rough=mix(rough,.55,edge);}
  /* cracks: a network in tired areas, long cracks elsewhere; some sealed with tar (black, a little glossy) */
  /* (each part is only worked out where it can show: same picture, fewer noise reads) */
  if(fq2>0.){float tired=smoothstep(.55,.75,fbX(p*.06+4.)),net=0.,lc=0.,lc2=0.;
   if(tired>0.){vec2 vp=p*.9;if(uSmOn>.5)vp=p*1.7+vec2(fbm(p*.45),fbm(p*.45+9.))*1.6;/* Mall: the cracking bends and wanders instead of running in straight-sided cells */vec2 vi=floor(vp);float m1=9.,m2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g2=vi+vec2(float(i),float(j));vec2 o2=g2+vec2(h(g2),h(g2+3.3));float dd2=length(vp-o2);if(dd2<m1){m2=m1;m1=dd2;}else if(dd2<m2)m2=dd2;}
    net=(1.-smoothstep(.0,uSmOn>.5?.022:.05,m2-m1))*tired;}
   if(n2X(p*.05+2.)>=.5)lc=1.-smoothstep(0.,.012,abs(n2X(p*vec2(.12,.5)+fbX(p*.7)*.6)-.5));if(n2X(p*.04+8.)>=.55)lc2=1.-smoothstep(0.,.01,abs(n2X(p*vec2(.45,.1)+7.+fbX(p*.9)*.5)-.5));
   float crack=max(net,max(lc,lc2))*fq2;if(crack>0.){float sealed=uSmOn>.5?0.:step(.5,n2X(floor(p*.2)+1.));
   c=mix(c,sealed>.5?vec3(.03,.03,.03):c*.35,crack*.85);bh-=crack*(sealed>.5?-.001:.006);rough=mix(rough,sealed>.5?.4:.95,crack);}}
  /* tyre tracks along the lanes: two dark rubbery bands, wandering */
  float tz=p.y+sin(p.x*.13)*1.3+sin(p.x*.031+1.)*2.;float lane=fract(tz/11.);float tyre=(1.-smoothstep(.0,.025,abs(lane-.42)))+(1.-smoothstep(.0,.025,abs(lane-.58)));
  if(tyre>0.){tyre*=.55+.45*n2X(vec2(p.x*.4,tz*3.));c=mix(c,c*.62,tyre*.6);}
  /* oil: spills where machines stand (big blots with smaller drips around), glossy and slightly iridescent at the rim */
  float ob=fbX(p*.3+13.),ol=smoothstep(.73,.79,ob)+(ob>.64?smoothstep(.82,.86,n2X(p*2.6+5.))*smoothstep(.64,.73,ob):0.);ol=clamp(ol,0.,1.);float rim=ol*(1.-ol)*4.;
  if(ol>0.){c=mix(c,vec3(.035,.032,.03),ol*.88);rough=mix(rough,.18,ol);if(rim>0.)c+=rim*.06*(.5+.5*cos(6.2832*(fbX(p*4.)*2.+vec3(0.,.33,.67))));}
  /* dust and grit: pale, dry, gathered in sheltered patches and swept into drifts; rust stains near where steel sits */
  gdust=smoothstep(.45,.85,fbX(p*.13+21.))*.55+smoothstep(.7,.95,fbX(p*1.6+2.))*.25;c=mix(c,vec3(.5,.45,.38),gdust*(1.-ol)*.6);
  c=mix(c,vec3(.34,.2,.11),smoothstep(.72,.9,fbX(p*.5+31.))*.35*(1.-ol));
  /* shallow puddles in the low spots: wet dark ring, a mirror in the middle */
  float pd=fbX(p*.09+40.);float pw,dmp;if(uSmOn>.5){float sop=skyOpen(vW);pw=smoothstep(.635,.66,pd);dmp=smoothstep(.5,.62,pd)*sop;float dry=max(smoothstep(.42,.6,fbm(p*.19+11.)),1.-sop);
   float edge=smoothstep(.12,.5,1.-sop)*(1.-smoothstep(.6,.92,1.-sop))*(.5+fbm(p*.8+3.));c=mix(c,c*vec3(.6,.62,.5),clamp(edge,0.,1.)*.6);c=mix(c,c*vec3(1.12,1.08,1.),(1.-sop)*.5);/* the foot of a wall: silt and moss; under cover: dry dust */c*=1.-.3*max(dmp,1.-dry);rough=mix(.5,.92,dry*(1.-dmp));c=mix(c,c*vec3(.8,.72,.6),smoothstep(.6,.8,fbm(p*.33+17.))*.5*dry);/* silt left where water stood */wet=max(wet,smoothstep(-.024,-.032,vW.y)*smoothstep(.15,.5,sop));/* water stands in the real hollows of the relief, not in painted patches */}else{
   pw=smoothstep(.72-.07*uRain,.745-.07*uRain,pd);dmp=smoothstep(.62-.2*uRain,.72-.12*uRain,pd);c*=1.-.3*dmp;/* rain: the whole slab damp and darker, puddles spread */c*=1.-.14*uRain;rough=mix(rough,.42,.5*uRain);rough=mix(rough,.35,dmp);wet=max(wet,pw);}
  k=1.;if(wet>0.){c=mix(c,c*.55,wet);rough=mix(rough,.03,wet);bh*=1.-wet;}}
#endif
 else if(m>27.5&&m<28.5){k=1.;bh=0.;}/* flowing water (fountain jets and sheets): streaks added after lighting */
 else if(m>17.5){/* yacht finishes: 18 carpet, 19 marble, 20 painted panels, 21 brushed steel, 22 upholstery, 23 teak decking, 24 lacquered wood, 25 gloss paint */
  if(m<18.5){float wv=n2X(uv*95.);k=.9+.1*fbX(uv*.7)+.06*(wv-.5)*fq2;float bd=step(.94,max(abs(fract(uv.x*.25)-.5),abs(fract(uv.y*.25)-.5))*2.);k*=1.-.06*bd;bh=wv*.0015*fq2;}
  else if(m<19.5){vec2 tq=fract(uv*.8);float sm=min(min(smoothstep(0.,.012,tq.x),smoothstep(1.,.988,tq.x)),min(smoothstep(0.,.012,tq.y),smoothstep(1.,.988,tq.y)));
   vec2 tid=floor(uv*.8);float v1=abs(fbX(uv*.45+h(tid)*7.+fbX(uv*1.3)*1.6)-.5),v2=abs(fbX(uv*1.1+3.1)-.5);float vein=((1.-smoothstep(0.,.1,v1))*.4+(1.-smoothstep(0.,.06,v2))*.16)*(.35+.65*fq2);/* soft, wide veins: thin ones alias into stripes at a glance */
   c=mix(c,c*vec3(.62,.6,.6),clamp(vein,0.,1.));k=(.96+.05*h(tid))*mix(.82,1.,sm);bh=(1.-sm)*.004;}
  else if(m<20.5){vec2 pq=vert?vec2(uv.x/1.2,vW.y/2.6):uv/1.2;vec2 fp=fract(pq);float sm=min(min(smoothstep(0.,.012,fp.x),smoothstep(1.,.988,fp.x)),vert?1.:min(smoothstep(0.,.012,fp.y),smoothstep(1.,.988,fp.y)));
   k=(.95+.04*fbX(uv*.5)+.02*fine)*mix(.52,1.,sm);bh=(1.-sm)*.012;}
  else if(m<21.5){float st=n2X(vec2(uv.x*1.2,uv.y*70.))*.6+n2X(vec2(uv.x*3.,uv.y*160.))*.4;k=.9+.12*st*(.4+.6*fq2)+.04*fbX(uv*.6);bh=st*.0008*fq2;}
  else if(m<22.5){vec2 p4=uv*4.5;float q=abs(fract(p4.x+p4.y)-.5)+abs(fract(p4.x-p4.y)-.5);float tf=smoothstep(0.,.18,q);k=.8+.18*tf+.05*fine;bh=tf*.006*fq2;}
  else if(m<23.5){if(!vert){float pz=uv.y/.14,row=floor(pz),f=fract(pz);float x4=uv.x+h(vec2(row,2.))*4.;float but=fract(x4/4.2);float seam=min(min(smoothstep(0.,.07,f),smoothstep(1.,.93,f)),min(smoothstep(0.,.006,but),smoothstep(1.,.994,but)));
    float tone=.84+.3*h(vec2(row,floor(x4/4.2)));float gr=fbX(vec2(uv.x*.9,pz*2.3))*.18+n2X(vec2(uv.x*7.,pz*9.))*.06;k=mix(.22,tone*(.9+gr),seam);bh=seam*.004+gr*.002;}
   else{float gr=fbX(vec2(uv.x*.6,vW.y*9.));k=.85+.25*gr;}}
  else if(m<24.5){float g1=fbX(vec2(uv.x*.5,uv.y*11.)),g2=n2X(vec2(uv.x*2.,uv.y*40.));k=.78+.3*g1+.06*g2;bh=g1*.0015;}
  else{k=.97+.03*fbX(uv*.3)+.015*fine;bh=0.;}}
 else if(m>15.5){/* sheet metal: 16 ribbed cladding, 17 roller-shutter slats. Grime streaks running down, rust only low down near the ground */
  float rib=m>16.5?sin(vW.y*31.4):sin(uv.x*25.13);k=.92+.07*rib;bh=rib*.007*fq2;float st=fbX(vec2(uv.x*2.6,vW.y*.35)+1.7);k*=.86+.18*st;
  float low=1.-smoothstep(.1,1.3,vW.y);float rs=smoothstep(.58,.82,fbX(uv*1.8+3.))*low;c=mix(c,vec3(.38,.2,.11),rs*.55);}
 else if(m>14.5){/* bark: rough furrows and cracks, no plank grain */float f1=fbX(uv*vec2(1.6,6.5)),f2=n2X(uv*vec2(5.,24.));k=.62+.46*f1*(.72+.28*f2);float cr=smoothstep(.6,.74,n2X(uv*vec2(3.,13.)+5.));k*=1.-.38*cr;bh=(f1*.6+f2*.4)*.012*fq2+cr*.012*fq;}
 else if(m>13.5){/* grass: lush and dark clumps, dry patches, a fine blade grain up close; sides read as soil */
  vec2 p=vW.xz;float b1=fbX(p*.16),b2=fbX(p*.85+7.),bl=fq2>0.?n2X(p*vec2(11.,17.))*.6+n2X(p*vec2(23.,31.)+3.)*.4:.5;
  if(!vert){vec3 g=mix(c*vec3(.88,1.06,.82),c*vec3(1.04,.98,.9),smoothstep(.3,.7,b2));g=mix(g,c*vec3(.58,.66,.55),smoothstep(.5,.8,b1)*.75);g=mix(g,vec3(.5,.47,.27),smoothstep(.6,.86,fbX(p*.06+3.))*.5);
   g=mix(g,vec3(.33,.26,.17),smoothstep(.78,.95,fbX(p*.33+11.))*.6);c=g;k=.78+.34*bl;bh=fq*bl*.005+b2*.008;}
  else{c=mix(c,vec3(.32,.25,.17),.7);k=.8+.25*fbX(uv*1.3);bh=fq*fine*.003;}}
 else if(m<1.5){ if(vert){vec2 b=vec2(uv.x*2.8,uv.y*6.5);b.x+=step(1.,mod(floor(b.y),2.))*.5;vec2 f=fract(b);float mort=max(step(f.x,.07),step(f.y,.12));float bv=h(floor(b));k*=mix(.82+.34*bv,1.28,mort);k*=1.-.18*smoothstep(.6,.95,n2X(vec2(uv.x*1.5,vW.y*.3)));
   /* damaged brickwork: a few bricks pushed out (lit on top, shaded below), a rare missing one low on the wall, chipped corners */
   {float hb=h(floor(b)+17.3),inb=1.-mort;float disp=step(.93,hb)*inb,miss=step(.988,hb)*inb*step(vW.y,2.6);k*=1.+disp*(f.y>.55?.14:-.1);c=mix(c,vec3(.1,.07,.06),miss*.85);k*=1.-.35*miss;
    float chip=step(.84,h(floor(b)+3.1))*smoothstep(.78,.96,max(abs(f.x-.5)*2.,abs(f.y-.5)*2.))*inb;c=mix(c,vec3(.64,.52,.43),chip*.55);bh+=disp*.012+miss*.01;}
   float gx=min(smoothstep(0.,.07,f.x),smoothstep(1.,.93,f.x)),gy=min(smoothstep(0.,.12,f.y),smoothstep(1.,.88,f.y));bh=min(gx,gy)*.008+bv*.0025+fq*fine*.0015;}else k*=.9+.15*fine;}
 else if(m<2.5){k*=.9+.14*fine;bh=fq*fine*.0016+n2X(uv*7.)*.0018;if(!vert){vec2 f=fract(uv/1.2+.5);float g=min(min(smoothstep(0.,.02,f.x),smoothstep(1.,.98,f.x)),min(smoothstep(0.,.02,f.y),smoothstep(1.,.98,f.y)));k*=.86+.14*g;bh+=g*.004;k*=.94+.12*h(floor(uv/1.2+.5));}if(vert){vec2 f=fract(vec2(uv.x/3.,uv.y/1.4));float sx=min(smoothstep(0.,.012,f.x),smoothstep(1.,.988,f.x)),sy=min(smoothstep(0.,.025,f.y),smoothstep(1.,.975,f.y));k*=1.-.16*(1.-min(sx,sy));bh+=min(sx,sy)*.006;k*=1.-.28*smoothstep(.5,.92,n2X(vec2(uv.x*2.6,vW.y*.22)));k*=1.-.12*smoothstep(.62,.8,fbX(uv*.9));}}
 else if(m<3.5){k*=.86+.22*fine;float c1=abs(n2X(vW.xz*.32)-.5),c2=abs(n2X(vW.xz*.85+5.)-.5);float g1=smoothstep(0.,.022,c1),g2=smoothstep(0.,.018,c2);k*=mix(.5,1.,g1)*mix(.72,1.,g2);k*=mix(1.,.82,step(.7,n2X(vW.xz*.07+2.)));bh=g1*g2*.006+fq*fine*.0025+(fq>0.?fq*n2X(uv*60.)*.001:0.);}
 else if(m<4.5){float lump=fbX(vW.xz*1.4);k*=.78+.36*lump+.1*fine;float pb=step(.965,h(floor(vW.xz*11.)));k*=1.+.18*pb;bh=lump*.03+fq*fine*.0015;}
 else if(m<5.5){float r=fbX(uv*1.6);c=mix(c,vec3(.42,.2,.09),smoothstep(.42,.78,r)*.8);k*=.84+.22*fine;bh=fq*fine*.0015+r*.002;if(vert){k*=1.-.2*smoothstep(.55,.9,n2X(vec2(uv.x*4.,vW.y*.4)));float rib=sin(uv.x*25.13);bh+=rib*.006*fq2;k*=.94+.08*rib;}else if(an.y<.97){/* sloped tin roof: ribs run down the slope */float rib=sin(dot(vW.xz,normalize(vec2(-n.z,n.x)+1e-4))*25.13);bh+=rib*.006*fq2;k*=.93+.09*rib;}}
 else if(m>11.5&&m<13.5){k=1.;bh=0.;/* window glass: a room behind the pane, traced inside a box (interior mapping), with sky reflected at grazing angles */
  vec3 nn=normalize(vN);if(vert){vec3 tg=normalize(vec3(nn.z,0.,-nn.x)),vd=normalize(vW-uCam);float dtg=dot(vd,tg),dd=-dot(vd,nn),dy=vd.y;
  if(dd>.02){bool nt=m>12.5;float RW=nt?3.:2.6,RH=nt?2.6:3.;vec2 pc=nt?vec2(dot(vW,tg)/RW-enc.x+.5,vW.y/RH-enc.y+.5):vec2(dot(vW,tg)/RW,vW.y/RH);vec2 cell=floor(pc);float lx=fract(pc.x)*RW,ly=fract(pc.y)*RH,Dp=2.6+1.6*h(cell+3.);
   float tx=dtg>.001?(RW-lx)/dtg:dtg<-.001?-lx/dtg:1e4,ty=dy>.001?(RH-ly)/dy:dy<-.001?-ly/dy:1e4,tz=Dp/dd,tt=min(tx,min(ty,tz));vec3 hp=vec3(lx+dtg*tt,ly+dy*tt,dd*tt);
   float r=h(cell+31.);vec3 wall=mix(vec3(.86,.8,.68),vec3(.6,.7,.76),step(.6,r));wall=mix(wall,vec3(.84,.6,.48),step(.86,r));vec3 col;
   if(tt==tz){col=wall*.88;float dx=RW*(.25+.5*h(cell+5.));float door=step(abs(hp.x-dx),.42)*step(hp.y,2.05)*step(.45,h(cell+9.));col=mix(col,vec3(.13,.1,.08),door);
    float pic=step(abs(hp.x-(RW-dx)),.32)*step(abs(hp.y-1.55),.22)*(1.-door)*step(.35,h(cell+13.));col=mix(col,mix(vec3(.25,.4,.55),vec3(.6,.35,.2),h(cell+2.)),pic);
    float cab=step(abs(hp.x-RW*h(cell+17.)),.5)*step(hp.y,.85)*(1.-door)*step(.5,h(cell+19.));col=mix(col,vec3(.36,.24,.15),cab);}
   else if(tt==ty)col=dy<0.?vec3(.45,.32,.21)*(.88+.12*step(.5,fract(hp.x*2.2))):vec3(.92,.9,.85);
   else col=wall*.8;
   col*=1.-.5*clamp(hp.z/Dp,0.,1.);col*=1.-.25*(1.-smoothstep(0.,.35,min(min(hp.y,RH-hp.y),min(hp.x,RW-hp.x))));
   float cu=step(.62,h(cell+21.)),cx=lx+dtg*(.1/dd);col=mix(col,vec3(.93,.91,.85)*(.86+.14*sin(cx*30.)),cu*.38);
   if(nt){/* night: some flats lit warm, cool or pink; dark ones lit by a flickering screen; blinds in some */
    float on=step(.55,enc.z);vec3 lamp=mix(vec3(1.,.72,.45),vec3(.55,.75,1.),step(.6,h(cell+43.)));lamp=mix(lamp,vec3(1.,.45,.8),step(.88,h(cell+44.)));
    float tv=(1.-on)*step(.55,h(cell+47.))*(.55+.45*sin(uWT2*7.+h(cell)*20.)*sin(uWT2*2.3+h(cell+1.)*9.));
    wc=col*(lamp*on*1.25*(.65+.6*smoothstep(Dp,0.,hp.z))+vec3(.3,.45,.9)*tv*.45+uAmb*.25);
    float bl=step(.55,h(cell+51.)),sl=step(.45,fract((ly+dy*(.08/dd))*9.));wc=mix(wc,(on>.5?lamp*.7:vec3(.035,.035,.045))*(.55+.45*sl),bl*.88);
    wc=mix(wc,uFog*.7,.04+.5*pow(1.-dd,4.));}
   else{wc=col*(uAmb*.85+uSunC*.16)*(.6+.6*smoothstep(Dp,0.,hp.z));float fr=.06+.7*pow(1.-dd,4.);wc=mix(wc,uFog*1.05,fr);}win=true;}}}
 else if(m>10.5){if(vert){k=.9+.1*fbX(uv*.8);}else{vec2 b=vec2(uv.x*1.9,uv.y*2.6);b.x+=h(vec2(floor(b.y),3.))*.9;vec2 f=fract(b);float sv=h(floor(b));float j=1.-min(min(smoothstep(0.,.06,f.x),smoothstep(1.,.94,f.x)),min(smoothstep(0.,.08,f.y),smoothstep(1.,.92,f.y)));k=.82+.24*sv+.08*fine;{float ck=step(.9,h(floor(b)+7.)),cl=1.-smoothstep(.006,.016,abs(f.x-.15-f.y*.65));k*=1.-.45*ck*cl*fq2;k*=1.-.14*step(.97,h(floor(b)+2.))*(1.-j);}c=mix(c*k,vec3(.84,.83,.8),j*.85);k=1.;bh=(1.-j)*.006+fq*fine*.002;}}
 else if(m>9.5){float st=fbX(uv*.9);float und=fbX(uv*.45+vW.y*.2);k=.93+.07*st+.03*fine;bh=und*.03+st*.008+fq*fine*.0015;if(vert){/* plaster walls: trowel patches, warm grime rising unevenly from the ground, faint rain streaks, and rare chips showing stone */float pt=fbX(uv*.22+3.7);k*=.9+.14*smoothstep(.3,.75,pt);c*=mix(vec3(1.),vec3(1.02,1.,.95),smoothstep(.45,.8,fbX(uv*.17+9.)));float gl=.35+.6*n2X(vec2(uv.x*.8,1.7));float gr=1.-smoothstep(gl*.35,gl,vW.y);c=mix(c,c*vec3(.78,.72,.62),gr*(.55+.45*n2X(uv*2.3)));if(fq2>0.){float rs=smoothstep(.62,.9,n2X(vec2(uv.x*7.,vW.y*.18)))*smoothstep(.2,1.,fract(vW.y*.12+h(vec2(floor(uv.x*7.),2.))));k*=1.-.1*rs*fq2;if(vW.y<1.4){float chip=smoothstep(.71,.76,fbX(uv*1.1+1.3))*(1.-smoothstep(.3,1.3,vW.y))*fq2;c=mix(c,vec3(.62,.56,.47),chip*.85);bh+=chip*.01;}}}}
 else if(m>8.5){if(vert){float sb=fract(vW.y*.9+n2X(uv*.3)*.7);float gr=smoothstep(0.,.1,sb)*smoothstep(1.,.86,sb);float big=fbX(uv*.8);k=(.78+.3*big)*(.8+.2*gr);bh=gr*.025+fbX(uv*1.7)*.05+fq*fine*.003;c*=mix(vec3(1.),vec3(1.1,1.,.88),n2X(uv*.35));}else{float big=fbX(uv*1.3);k=.84+.26*big+.08*fine;bh=big*.025+fq*fine*.003;}}
 else if(m>7.5){k=1.;bh=0.;if(!vert&&fq>0.){/* water: small wind ripples (loop every 64 s with uWT2) */vec2 p=vW.xz;float T=uWT2*.0982;
  bh=(sin(dot(p,vec2(2.1,1.3))+T*4.)+sin(dot(p,vec2(-1.4,2.6))+T*6.)*.7+sin(dot(p,vec2(3.7,-2.2))+T*10.)*.4)*.0035*(.6+.8*n2X(p*.4))*fq;}}
 else if(m>6.5){float r=fbX(uv*2.4+vW.y*.5);float low=1.-smoothstep(.25,.9,vW.y);float rs=smoothstep(.55-.25*low,.85-.2*low,r);c=mix(c,vec3(.36,.17,.08),rs*.85);k=(.9+.08*fine)*(1.-.12*smoothstep(.6,.9,n2X(uv*9.)));bh=rs*.0025+fq*fine*.0006;}
 else{float gr=n2X(vec2(uv.x*.7,uv.y*16.));k*=.8+.25*gr+.08*fine;float pl=fract(uv.y*5.);float gp=min(smoothstep(0.,.05,pl),smoothstep(1.,.95,pl));k*=.8+.2*gp;bh=gr*.002+gp*.004+fq*fine*.0008;}
 /* everyday wear on brick, concrete, stone and plaster walls: scuffs at hip height and water stains running down */
 if(fq2>0.&&vert&&(m<2.5||(m>8.5&&m<10.5))){float sc=n2X(uv*vec2(1.4,2.2)+11.),band=smoothstep(.15,.45,vW.y)*(1.-smoothstep(1.,1.6,vW.y));k*=1.-.16*smoothstep(.72,.92,sc)*band*fq2;
  float ws=smoothstep(.7,.95,n2X(vec2(uv.x*2.,vW.y*.25+5.)))*smoothstep(.3,1.,fract(vW.y*.08+h(vec2(floor(uv.x*2.),5.))));k*=1.-.12*ws*fq2;}
 if(vert&&m<9.5)k*=mix(.58,1.,smoothstep(0.,1.5,vW.y));
 c*=k;
 if(uUl>.5&&!win&&m<69.5&&(m<30.5||m>32.5)&&m!=31.&&m!=35.&&m!=46.&&m!=47.&&m!=49.){/* Ultra grit layer on everything: millimetre speckle and pitting (sharp where the textures go soft up
   close), smudged grime in blotches, dirt rising up every wall from the ground, and soot gathering under ledges */
  float d1,d2,bl;if(uNzOn>.5){d1=fq2>0.?nzm(vW.xz*41.+vW.y*37.):.5;d2=fq>0.?nzm(uv*97.+3.):.5;bl=fbm(uv*.37+vW.y*.21+5.);}else{d1=fq2>0.?n2X(vW.xz*41.+vW.y*37.):.5;d2=fq>0.?n2X(uv*97.+3.):.5;bl=fbX(uv*.37+vW.y*.21+5.);}/* fine noise only where it can show (same result) */
  if(uSmOn>.5){if(m<19.5||m>20.5)c*=mix(1.,.928+.108*d1,fq2)*mix(1.,.955+.063*d2,fq);}else c*=mix(1.,.84+.24*d1,fq2)*mix(1.,.9+.14*d2,fq);c=mix(c,c*vec3(.74,.69,.62),smoothstep(.42,.78,bl)*.5);
  if(vert){if(vW.y<1.25){float rise2=.35+.9*fbX(vec2(uv.x*.6,2.));c=mix(c,c*vec3(.58,.53,.47),(1.-smoothstep(0.,rise2,vW.y))*.55);}}
  else if(n.y<-.5)c*=.72;
  if(m!=43.&&m!=44.)bh+=((d1-.5)*.0012*fq2+(d2-.5)*.0006*fq);}
 if(uUl>.5&&uSmOn>.5&&!win&&m>.5){/* Ultra, Mall: an abandoned building just after rain */
  bool wallm=(m<2.5)||(m>9.5&&m<10.5)||(m>15.5&&m<16.5);
  if(vert&&wallm){float hy=vW.y>4.49?vW.y-4.5:vW.y,ow=skyOpenR(vW+n*.7,.5);
   /* water tracks down the wall from above: a few wide dark runs with ragged sides */
   float run=smoothstep(.6,.68,nzm(vec2(uv.x*1.5+7.+n.x*5.+n.z*9.,vW.y*.05)))*(.5+.5*nzm(vec2(uv.x*8.,vW.y*.4)));c=mix(c,c*vec3(.6,.59,.55),run*.6);
   vec3 N0=normalize(vN);float pk=1.-smoothstep(9.,18.,distance(uCam,vW));
   /* plaster: sheets of it have come away where the water runs and near the floor, 3 cm down to the blockwork. The ray is followed into the
      break: it lands on the blocks (which slide against the edge as you move) or on the broken edge of the plaster, which is lit as an edge */
   if(m>9.5&&m<10.5){float zone=clamp(run*1.1+(1.-smoothstep(.15,1.3,hy))*.5,0.,1.),th=mix(.76,.5,zone);vec2 qo=vec2(3.,9.)+N0.xz*vec2(13.,7.);float f0=fbm(uv*.85+qo)+.07*nzm(uv*8.);
    if(f0>th){vec2 dv=sinkUV(N0,.03*pk),u1=uv+dv;float f1=fbm(u1*.85+qo)+.07*nzm(u1*8.);
     if(f1>th){vec2 bq=vec2(u1.x/.4+.5*floor(u1.y/.2),u1.y/.2),bf=fract(bq),bi=floor(bq);float mj=1.-min(min(smoothstep(0.,.04,bf.x),smoothstep(1.,.96,bf.x)),min(smoothstep(0.,.08,bf.y),smoothstep(1.,.92,bf.y)));
      c=vec3(.36,.35,.33)*(.75+.35*h(bi))*(.85+.3*nzm(u1*60.));c=mix(c,vec3(.5,.48,.44),mj);c*=mix(.4,1.,smoothstep(0.,.07,f1-th));rough=.95;bh=-mj*.003+nzm(u1*45.)*.002;}
     else{c=vec3(.66,.64,.6)*(.75+.35*nzm(u1*80.));n=normalize(N0*.3-uvW(N0,dv)/max(length(dv),1e-4));rough=.9;}}
    else c*=1.-.3*smoothstep(th-.05,th,f0);/* the sheet is lifting at the edge of the break */
    if(hy<.15){float sk=1.-step(.11,hy);c=mix(c,vec3(.17,.17,.18),sk*.9);c*=1.-.55*(1.-sk)*(1.-smoothstep(.11,.15,hy));if(sk>.5){rough=.3;bh+=.012;}}}
   /* concrete: spalled patches, 4 cm down to the stone and the rusted bars */
   if(m>1.5&&m<2.5){float th=mix(.8,.66,1.-smoothstep(.1,1.2,hy));vec2 qo=vec2(21.,4.)+N0.xz*vec2(5.,11.);float f0=fbm(uv*1.05+qo);
    if(f0>th){vec2 dv=sinkUV(N0,.04*pk),u1=uv+dv;float f1=fbm(u1*1.05+qo);
     if(f1>th){float s1=nzm(u1*42.),s2=nzm(u1*105.+7.);c=mix(vec3(.27,.26,.25),vec3(.5,.48,.44),smoothstep(.45,.6,s1))*(.8+.4*s2);
      float bar=max(1.-smoothstep(.009,.016,abs(fract(u1.x/.2)-.5)*.2),1.-smoothstep(.009,.016,abs(fract(u1.y/.25)-.5)*.25));c=mix(c,vec3(.33,.16,.08)*(.7+.6*s2),bar*.92);
      c*=mix(.4,1.,smoothstep(0.,.06,f1-th));rough=.95;bh=s1*.004;}
     else{c=vec3(.5,.49,.46)*(.7+.4*nzm(u1*70.));n=normalize(N0*.3-uvW(N0,dv)/max(length(dv),1e-4));rough=.9;}}}
   /* damp and black-green mould rising from the floor */
   if(hy<1.4&&hy>.11){float mo=1.-smoothstep(0.,.3+1.1*fbm(vec2(uv.x*.55,7.)),hy);c=mix(c,c*vec3(.55,.58,.47),mo*.45);}
   /* outside faces are rain-soaked: darker, a dull sheen */
   c*=1.-.14*ow;rough=mix(rough<0.?.9:rough,.4,ow*.7);}
  else if(n.y<-.5&&(abs(vW.y-4.2)<.05||abs(vW.y-5.)<.05||vW.y>8.9)){/* suspended ceilings: a 600 mm grid; tiles stained brown where the roof leaks, sagging or gone (the dark void above) */
   vec2 q=vW.xz/.6,ci=floor(q),cf=fract(q);float bar=1.-min(min(smoothstep(0.,.04,cf.x),smoothstep(1.,.96,cf.x)),min(smoothstep(0.,.04,cf.y),smoothstep(1.,.96,cf.y)));
   bar*=1.-smoothstep(.03,.09,length(fwidth(vW.xz)));float gone=step(vW.y>8.9?.84:.95,h(ci+2.3)*.45+.75*fbm(ci*.11+1.));
   float sn=fbm(q*.3+4.);vec3 tile=vec3(.5,.49,.45)*(.8+.3*h(ci+9.))*(.92+.1*nzm(q*37.));tile=mix(tile,vec3(.3,.22,.13),smoothstep(.55,.8,sn)*.75);tile*=1.-.2*smoothstep(.5,.55,sn)*(1.-smoothstep(.55,.62,sn));
   float trf=step(mod(ci.x,5.),.5)*step(mod(ci.y,6.),1.5)*(1.-gone);/* dead light fittings: a prismatic diffuser two tiles long */
   tile=mix(tile,vec3(.56,.6,.62)*(.8+.2*step(.5,fract(q.x*8.))*step(.5,fract(q.y*8.))),trf);
   vec3 vd=vec3(.1);if(gone>.5){/* the void over a missing tile, 45 cm deep: the slab, a duct, a sprinkler main and hanger wires, sliding past the grid as you move */
    vec2 u1=vW.xz+sinkUV(vec3(0.,-1.,0.),.45*(1.-smoothstep(12.,24.,distance(uCam,vW))));float dct=step(abs(fract(u1.x/4.8)-.5),.07),ppe=1.-smoothstep(.02,.035,abs(fract(u1.y/2.4)-.5)*2.4),wr=1.-smoothstep(.004,.008,abs(fract(u1.x/1.2)-.5)*1.2);
    vd=vec3(.13,.13,.135)*(.7+.5*fbm(u1*1.3));vd=mix(vd,vec3(.3,.31,.32)*(.8+.3*step(.5,fract(u1.y/1.2))),dct);vd=mix(vd,vec3(.42,.12,.08),ppe*(1.-dct));vd=mix(vd,vec3(.4),wr*.5);}
   c=mix(mix(tile,vd,gone),vec3(.6,.6,.58)*(gone>.5?.75:1.),bar);bh=bar*.006;
   n=normalize(n+vec3((h(ci+4.)-.5)*.14,0.,(h(ci+7.)-.5)*.14)*(1.-bar)*(1.-trf));if(trf>.5)rough=.25;}
  else if(n.y>.7&&(m<37.5||m>38.5)&&(m<49.5||m>50.5)&&(m<58.5||m>61.5)){/* everything else that faces up and is open to the sky is still wet; water stands on the flat slabs */
   if(m>9.5&&m<10.5)c=vec3(.33,.325,.32)*(.8+.4*fbm(vW.xz*.4));/* the top of a plastered block is bare screed, not wall finish */
   float so=skyOpen(vW);if(so>0.){c*=1.-.16*so;rough=mix(rough<0.?.9:rough,.25,so*.75);
    if(m<3.5&&n.y>.99){float pw=smoothstep(.6,.63,fbm(vW.xz*.11+40.))*so;wet=max(wet,pw);if(pw>0.){c=mix(c,c*.6,pw);rough=mix(rough,.04,pw);bh*=1.-pw;}}}}}}
if(uUl>.5&&uSmOn>.5&&abs(vW.z)<=21.8&&m>.5&&(m<13.5||m>14.5)&&(m<30.5||m>31.5)&&(m<49.5||m>50.5)&&(m<57.5||m>59.5)&&em<.5){/* Ultra Mall, inside: colours eased
  toward a warm grey; dust lying on every top; grime up the foot of walls, counters, shelves and planters where they meet the floor (each storey) */
  float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(1.03,1.,.94),.18);float yy=vW.y<4.3?vW.y:vW.y-4.5;
  if(abs(n.y)<.6){float wn=fbm(vec2(vW.x+vW.z,vW.y*.6)*1.7),sp=smoothstep(.3,.0,yy+(wn-.5)*.2);c=mix(c,vec3(.1,.095,.085),sp*.5);rough=mix(rough<0.?.9:rough,.95,sp*.5);}
  else if(n.y>.7&&yy>.12){float du=.3+.4*fbm(vW.xz*1.9+3.);c=mix(c,vec3(.34,.32,.29),du*.55);rough=mix(rough<0.?.9:rough,.95,du*.6);}}
if(uUl>.5&&uSmOn>.5&&abs(vW.z)>21.8&&m>.5&&(m<13.5||m>14.5)&&(m<37.5||m>38.5)&&em<.5){/* Ultra Mall, outside: one weather over everything so the parts sit together.
  Colours pulled a little toward grey; where anything meets the ground, road dirt thrown up its foot and a green film low down in the damp */
  float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(1.02,1.,.95),.24);
  if(abs(n.y)<.6){float wn=fbm(vec2(vW.x+vW.z,vW.y*.6)*1.3),sp=smoothstep(.5,.02,vW.y+(wn-.5)*.3);c=mix(c,vec3(.075,.072,.068),sp*.6);rough=mix(rough<0.?.9:rough,.95,sp*.6);
   c=mix(c,c*vec3(.72,.9,.58)+vec3(.0,.012,.0),smoothstep(1.1,.15,vW.y)*smoothstep(.48,.68,fbm(vec2(vW.x+vW.z,vW.y)*.7+5.))*.4);}}
if(uUl>.5&&uSmOn>.5&&(m<.5||(m>13.5&&m<14.5))&&em<.5&&c.g>c.r*1.05&&c.g>c.b*1.2){float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.5)*vec3(.62,.6,.5);}/* Ultra Mall: weeds and grass under a grey sky */
#ifdef BUMP
if(bh!=0.){float fd=1.-smoothstep(10.,30.,distance(vW,uCam));if(fd>0.){vec3 dpx=dFdx(vW),dpy=dFdy(vW);float hx=dFdx(bh)*fd*1.6,hy=dFdy(bh)*fd*1.6;vec3 r1=cross(dpy,n),r2=cross(n,dpx);float det=dot(dpx,r1);
 if(abs(det)>1e-9){vec3 gd=sign(det)*(hx*r1+hy*r2);n=normalize(abs(det)*n-gd);}}}
#endif
float d=max(dot(n,uSun),0.);float hemi=.5+.5*n.y;float sh=1.,occ=1.;
if(uShOn>.5&&d>0.){vec3 sp=vW+n*.05;sh=uUl>.5&&!(uSmOn>.5&&m<.5)?shSoft(uShS,uLS,sp+n*.05,uShT.x,uShT.y,1.6):shM(uShS,uLS,sp+n*.05,uShT.x,uShT.y);
  if(uShOn>1.5&&sh>0.)sh=min(sh,uUl>.5&&!(uSmOn>.5&&m<.5)?shSoft(uShD,uLD,sp,uShT.z,uShT.w,1.6):shM(uShD,uLD,sp,uShT.z,uShT.w));}/* already fully shadowed: the moving-shadow map cannot darken it further */
if(uAOOn>.5){float w=n.y>.7?step(vW.y,.15):exp(-max(vW.y,0.)*1.25);if(w>.01){vec2 q=(vW.xz+n.xz*.3-uAOM.xy)*uAOM.z;occ=mix(1.,texture2D(uAO,q).r,w);}}
vec3 lit=c*(uAmb*(.55+.45*hemi)*occ+uSunC*d*sh*mix(1.,occ,.4));if(win)lit=wc;
if(uUl>.5&&em<.5&&!win){/* Ultra: shadowed faces get a cooler sky fill and sunlit ones a little more punch, so light and shade separate the shapes;
  low walls and the ground at their foot lose sky light (the sky is half hidden there) */
 float sk=(.5+.5*hemi)*mix(.62,1.,smoothstep(0.,2.2,vW.y)*(1.-.5*step(.7,n.y))+.5*step(.7,n.y));vec3 cool=mix(uAmb,dot(uAmb,vec3(.33))*vec3(.82,.92,1.12),.55);
 if(m>69.5)sk=(.5+.5*hemi)*mix(.86,1.,smoothstep(0.,2.,vW.y));/* Saltworks: shade stays readable at body height */vec3 swB=m>69.5&&n.y<.7?c*uSunC*.17*(1.-smoothstep(0.,.35,d))*mix(.5,1.,occ):vec3(0.);
 float sd=max(dot(n,normalize(vec3(uSun.x,1.3,uSun.z))),0.);/* the sky is brighter on the sun's side: folds and edges in shade still read */
 float ao2=1.;if(uSmOn>.5)ao2=abs(vW.z)>21.8?(n.y<-.5?1.25:mix(.55,1.,skyOpen(vW+n*.6))):mix(.3,1.,n.y<-.5?0.:skyOpen(vW+n*.6));/* (the car-park decks and the dock stand open on every side: far more daylight gets under them than into the building) *//* Mall: under a roof only a little of the sky reaches a surface; the bake brings the rest in from the openings */
 lit=c*(cool*(.3+.5*sk+.32*sd)*occ*.95*ao2+uSunC*d*sh*mix(1.,occ,.4)*1.08)+swB;}

/* characters: sun highlights where the suit is shiny (tighter where shinier), and a faint sheen at grazing angles */
chSp=max(chSp,chPs);if(chSp>.01){vec3 v=normalize(uCam-vW);float hs=pow(max(dot(n,normalize(uSun+v)),0.),mix(10.,80.,clamp(chSp*2.,0.,1.)));lit+=uSunC*sh*d*hs*chSp*2.2+uAmb*chSp*.35*pow(1.-max(dot(n,v),0.),3.)*occ;
  /* reflections: shiny parts (visor, metal) pick up the sky above and the haze at the horizon */vec3 rf=reflect(-v,n);vec3 env=mix(uFog*.7,mix(uFog,uHalo,.35)*1.15,smoothstep(-.25,.5,rf.y));float fr=.25+.75*pow(1.-max(dot(n,v),0.),4.);lit+=env*chSp*chSp*fr*1.6*occ;}
if(uHF>0.&&em<.5){vec3 v=normalize(uCam-vW);float sp2=pow(max(dot(n,normalize(uSun+v)),0.),m>4.5&&m<5.5?18.:m>7.5&&m<13.5?120.:m>6.5&&m<13.5?40.:28.);lit+=uSunC*sh*sp2*d*step(rough,-.5)*(m>4.5&&m<5.5?.16:m>7.5&&m<13.5?1.2:m>6.5&&m<13.5?.35:.07);if(m>7.5&&m<13.5&&!win){vec3 v2=normalize(uCam-vW);lit+=uFog*.35*pow(1.-max(v2.y,0.),3.);}}
if(uHF>0.&&em<.5&&m>17.5&&m<69.5){float gx=m>18.5&&m<19.5?1.:m>20.5&&m<21.5?.9:m>23.5&&m<24.5?.75:m>24.5?.6:m>19.5&&m<20.5?.3:0.;if(gx>0.){vec3 v=normalize(uCam-vW);float sp3=pow(max(dot(n,normalize(uSun+v)),0.),90.);
  float fr2=pow(1.-max(dot(n,v),0.),5.);lit+=uSunC*sh*sp3*d*gx*.9+mix(uFog,uHalo,.4)*fr2*gx*.45*occ+c*gx*.06*(1.-hemi*.5);}}
if(rough>=0.&&em<.5){vec3 v=normalize(uCam-vW);float gl2=(1.-rough)*(1.-rough),pw=mix(6.,110.,gl2);float sp4=pow(max(dot(n,normalize(uSun+v)),0.),pw)*(pw+2.)/40.;
  float fr3=.04+.96*pow(1.-max(dot(n,v),0.),5.);lit+=uSunC*sh*d*sp4*gl2*fr3*1.4+mix(uFog,uHalo,.35)*fr3*gl2*.3*occ;}
if(wet>0.){vec3 v=normalize(uCam-vW);vec2 rp=uRain>.5&&distance(uCam,vW)<25.?ripple(vW.xz,uWT2):vec2(0.);vec3 nw=normalize(vec3(rp.x,1.,rp.y));float frw=.02+.98*pow(1.-max(v.y,0.),5.);vec3 rd=reflect(-v,nw);vec3 sky=mix(uFog,uHalo,pow(max(dot(rd,uSun),0.),6.)*.6);if(uSmOn>.5){float so2=skyOpen(vW);sky=mix(sky,uAmb*vec3(.34,.34,.35),so2<.001?1.:max(skyHit(vW+vec3(0.,.05,0.),rd),1.-so2));}/* under a roof the answer is known without marching (same result) *//* the walls and the roof mirrored in it */
 lit=mix(lit,sky*(.42+.38*occ),wet*clamp(frw*1.1+.06,0.,.85));lit+=uSunC*sh*pow(max(dot(rd,uSun),0.),300.)*6.*wet;}
if(gdust>0.&&uUl>.5)lit=mix(lit,lit*vec3(1.04,1.,.94),(1.-occ)*.5);
if(uHQ>.5&&em<.5&&!win){vec3 v=normalize(uCam-vW);float fr=pow(1.-max(dot(n,v),0.),4.);/* High: light bounced off the sunlit ground warms faces that look down or sideways; sky sheen at grazing angles */
 lit+=c*uSunC*(.1+.06*d)*(1.-hemi)*occ*(1.-exp(-max(vW.y,0.)*.6-.3));lit+=mix(uFog,uHalo,.3)*fr*.07*occ*(.4+.6*hemi);
 lit*=mix(.86,1.,occ);
 if(m>7.5&&m<8.5&&n.y>.5){/* water on High: swell (four travelling waves, their slopes added to the normal; they loop with uWT2's 64 s),
   deep and dark looking down, the sky mirrored at a low angle, and the sun glittering off the wave faces */
  vec2 p=vW.xz;float T=uWT2*.0982,dist=length(uCam-vW),fd=1.-smoothstep(40.,160.,dist),fa=mix(1.,.45,smoothstep(150.,600.,dist));
  vec2 k1=vec2(.11,.07),k2=vec2(-.06,.13),k3=vec2(.23,-.15),k4=vec2(.52,.31);
  vec2 k5=vec2(-.17,-.09),sg=(k1*cos(dot(p,k1)+T)*.6+k2*cos(dot(p,k2)+T*2.)*.5+k3*cos(dot(p,k3)+T*3.)*.3+k5*cos(dot(p,k5)+T*4.)*.3+k4*cos(dot(p,k4)+T*5.)*.14*fd)*fa*mix(1.,.5,smoothstep(.3,.05,abs(v.y)));
  float sig=0.,slick=0.;
  if(uUl>.5){/* Ultra: no regular wave trains (their straight bands read as fake). The surface is four layers of drifting noise ripples, each in its
   own direction and turned off the noise grid, from 3 m patches down to 10 cm chop, over a barely-there swell. A layer fades out as it nears
   pixel size and what it can no longer show becomes roughness (sig) that softens the reflection, so near and far blend without a step */
   float pf=max(length(fwidth(p)),1e-4),tt=uWTf;vec2 sg2=vec2(.8,.6)*.018*cos(dot(p,vec2(.8,.6))*.08+T*3.)+vec2(-.5,.86)*.012*cos(dot(p,vec2(-.5,.86))*.13+T*4.);float lost=0.;
   slick=smoothstep(.55,.8,fbX(p*.012+vec2(tt*.004,tt*.003)));
   for(int i=0;i<4;i++){float fi=float(i),sc=.33*pow(2.8,fi),an2=.6+fi*1.9;mat2 R=mat2(cos(an2),-sin(an2),sin(an2),cos(an2));vec2 dr=vec2(cos(an2*.7+.4),sin(an2*.7+.4));
    float sl=.075*(1.-.6*slick*step(1.5,fi)),fd2=1.-smoothstep(.25,.8,sc*pf);lost+=sl*sl*.5*(1.-fd2);if(fd2<=0.)continue;/* faded: no reads needed */
    vec2 q=R*p*sc+dr*tt*(.25+.18*fi)+fi*7.3;float e=.3,h0=n2X(q),hx=n2X(q+vec2(e,0.)),hz=n2X(q+vec2(0.,e));vec2 gr=(vec2(hx,hz)-h0)/e*sc*R;sg2+=gr/sc*sl*fd2;}
   sg=sg2;sig=sqrt(lost);}
  if(uRain>.5&&dist<30.)sg+=ripple(p,uWT2)*.6;vec3 wn=normalize(n+vec3(-sg.x,0.,-sg.y));float fw=.03+.97*pow(1.-max(dot(wn,v),0.),5.),crest=clamp(dot(sg,normalize(k1))*2.+.3,0.,1.);
  vec3 rcol=mix(uFog,uHalo,.25)*1.05;float foam=0.;
  if(uUl>.5){/* the overcast sky is darker overhead than at the horizon, so tilted wave faces pick up different shades; the ship and the quay mirror in it */
   vec3 rr=reflect(-v,wn);rcol=mix(uFog*.86,uFog*.58,smoothstep(.0,.4,rr.y));
   /* roughness the far water can no longer draw: the reflection spreads toward the sky's average there */rcol=mix(rcol,mix(uFog*.9,uFog*.5,.3+.6*sig),clamp(sig*4.,0.,.75));
   for(int i=0;i<3;i++){if(float(i)>=uWN)break;vec3 b0=vec3(uWB[i].x,uWY[i].x,uWB[i].y),b1=vec3(uWB[i].z,uWY[i].y,uWB[i].w);vec3 iv=1./(rr+vec3(1e-5));vec3 t0=(b0-vW)*iv,t1=(b1-vW)*iv;vec3 tn3=min(t0,t1),tx3=max(t0,t1);
    float tn=max(max(tn3.x,tn3.y),tn3.z),tf=min(min(tx3.x,tx3.y),tx3.z);if(tf>max(tn,0.)){rcol=mix(uWC[i],rcol,smoothstep(60.,260.,tn));break;}
    /* foam where the water slaps against it */vec2 q=abs(vW.xz-(uWB[i].xy+uWB[i].zw)*.5)-(uWB[i].zw-uWB[i].xy)*.5;float dd=length(max(q,0.))+min(max(q.x,q.y),0.);
    float lap=.6+.9*n2X(vW.xz*vec2(.7,.7)+T*6.);foam=max(foam,(1.-smoothstep(0.,lap,dd))*smoothstep(.5,.72,n2X(vW.xz*vec2(3.,3.)-T*9.)*.6+n2X(vW.xz*9.+T*4.)*.4+.2*(1.-smoothstep(0.,.4,dd))));}
   float wst=smoothstep(.78,.86,n2X(vec2(dot(p,vec2(.8,.6))*.6,dot(p,vec2(-.6,.8))*.05)+T*.5))*.25;rcol*=1.+wst+.12*slick;}
  lit=mix(lit*vec3(.42,.52,.5)*(.95+.1*crest),rcol,clamp(fw*1.1,0.,.9));lit=mix(lit,mix(uFog,uHalo,.3)*.7,foam*.5);
  float hs=max(dot(wn,normalize(uSun+v)),0.);lit+=uSunC*sh*(pow(hs,400.)*2.5+pow(hs,60.)*.08)*step(0.,uSun.y)*(uUl>.5?0.:1.);/* Ultra's sky is overcast: no sun glitter */}
 if(m>27.5&&m<28.5){/* flowing water: bright streaks running down the jets and the sheet */float T=uWT2*.0982,sk=sin(vW.y*14.-T*160.+sin(dot(vW.xz,vec2(31.,23.)))*2.);
  float fw=pow(1.-max(dot(n,v),0.),3.);lit=mix(lit,mix(uFog,uHalo,.3)*1.15,.25+fw*.5)+uSunC*smoothstep(.7,1.,sk)*.14+vec3(.03,.04,.05)*smoothstep(.3,1.,sk);}}
if(uFireOn>.5&&uNF>.5){/* point lights: fires light what's around them (the first uNFd); Neon's signs (their glow on walls and ground is baked,
   c8_lights) only add the wet-street reflection (uWet): each streaks across the ground toward the eye, the way neon smears on wet tarmac,
   patchy so it reads as puddles and drying ground. Pixels that aren't wet street only loop over the fires. */
 vec3 fl=vec3(0.),rf=vec3(0.),vv=normalize(uCam-vW);bool wet=uWet>.5&&n.y>.7&&em<.5&&vW.y<.3;/* the street only: not table tops or the upper floors */vec3 Bw=normalize(vec3(vv.x,0.,vv.z)+vec3(1e-4,0.,0.)),Tw=vec3(-Bw.z,0.,Bw.x);
 float wm=wet?clamp(.5+.7*sin(vW.x*.37+sin(vW.z*.29)*2.)*sin(vW.z*.41+sin(vW.x*.23)*1.7),0.,1.):0.,nl=wet?uNF:uNFd;
 for(int i=0;i<6;i++){if(float(i)>=nl)break;vec3 dv=uFL[i].xyz-vW;float L=length(dv);vec3 l=dv/max(L,.01);
  if(float(i)<uNFd)fl+=uFC[i].rgb*uFL[i].w*(max(dot(n,l),0.)*.75+.25)/(1.+L*L*.09);
  if(wet){vec3 h=normalize(l+vv);float hx=dot(h,Tw),hy=dot(h,Bw),hz=max(dot(h,n),.05);float se=min((hx*hx*833.+hy*hy*16.7)/(hz*hz),30.);/* clamped: mediump overflows otherwise */rf+=uFC[i].rgb*uFL[i].w*exp(-se)/(1.+L*L*.01);}}
 lit+=c*fl;if(wet){lit*=1.-.25*wm;lit+=rf*(.3+.7*wm)*2.6+uFog*.5*wm*pow(1.-max(dot(n,vv),0.),4.);}}
if(uLTOn>.5){vec2 q=clamp((vW.xz+n.xz*.6-uLTB.xy)*uLTB.zw,.002,.998);float lw=1./max(uLTN,2.);vec3 la=texture2D(uLT,vec2(q.x*lw,q.y)).rgb,lb=texture2D(uLT,vec2(lw+q.x*lw,q.y)).rgb,lc=mix(la,lb,smoothstep(2.6,3.9,vW.y));if(uLTN>3.5){lc=mix(lc,texture2D(uLT,vec2(2.*lw+q.x*lw,q.y)).rgb,smoothstep(6.,7.3,vW.y));lc=mix(lc,texture2D(uLT,vec2(3.*lw+q.x*lw,q.y)).rgb,smoothstep(9.4,10.7,vW.y));}else if(uLTN>2.5)lc=mix(texture2D(uLT,vec2(2.*lw+q.x*lw,q.y)).rgb,lc,smoothstep(-.7,-.25,vW.y));/* Ultra: the baked lamp light has no direction, so a wall beside a lamp lit up as if facing it; lamps hang high and point down, so walls take far less */
if(uUl>.5&&uSmOn>.5&&em<.5){/* Mall: light comes from where the bake is brighter (an opening, a lamp): surfaces turned that way take more, so walls, pillars and relief have a lit side */
 float ly=smoothstep(2.6,3.9,vW.y);vec2 dq=1.5*uLTB.zw,qx=clamp(q+vec2(dq.x,0.),.002,.998),qz=clamp(q+vec2(0.,dq.y),.002,.998);
 float l0=dot(lc,vec3(.333)),lx=dot(mix(texture2D(uLT,vec2(qx.x*lw,qx.y)).rgb,texture2D(uLT,vec2(lw+qx.x*lw,qx.y)).rgb,ly),vec3(.333)),lz=dot(mix(texture2D(uLT,vec2(qz.x*lw,qz.y)).rgb,texture2D(uLT,vec2(lw+qz.x*lw,qz.y)).rgb,ly),vec3(.333));
 vec2 g=vec2(lx-l0,lz-l0);float gl=length(g),st=clamp(gl/(l0+.03)*2.5,0.,1.);vec3 Ld=normalize(vec3(g.x,gl*.7+1e-5,g.y));if(rough>=0.){float g2=(1.-rough)*(1.-rough);lit+=lc*4.*pow(max(dot(n,normalize(Ld+normalize(uCam-vW))),0.),mix(6.,70.,g2))*g2*st*.55;}
 lc*=mix(1.,.5+1.05*max(dot(n,Ld),0.),st*.85)*.85;}
else if(uUl>.5)lc*=(.4+.6*max(n.y,0.))*(m>7.5&&m<8.5?0.:1.);/* the bake is for surfaces, not open water (it made bright pools on the harbour) */lit+=c*lc*4.*(.8+.2*max(n.y,0.))*mix(1.,occ,.5);}
if(chGl>0.)lit+=chGc*chGl;/* glowing skin trim */
lit=mix(lit,c,max(em,uEm));
if(uUl>.5&&em<.5){/* Ultra: filmic shoulder (bright concrete no longer clips flat white) and aerial perspective: colour drains into the haze with distance */
 lit=lit/(1.+max(lit-.62,0.)*1.15);/* a working port, not a postcard: a little darker, less saturated, a touch more contrast */lit*=.93;lit=mix(vec3(dot(lit,vec3(.3,.59,.11))),lit,.84);lit=clamp((lit-.42)*1.07+.42,0.,4.);float ds=distance(vW,uCam);lit=mix(lit,vec3(dot(lit,vec3(.3,.59,.11))),smoothstep(15.,90.,ds)*.28);lit=mix(lit,uFog*.92,smoothstep(12.,120.,ds)*.18);}
vec3 oc=fogit(lit);/* a tunnel running off into the dark (Ashfall's metro beyond the portals): fades to black, lamps and lit windows still show */if(uDK.y>uDK.x&&vW.y<-.5&&vW.z>uDK.z&&vW.z<uDK.w&&em<.5)oc*=1.-smoothstep(uDK.x,uDK.y,abs(vW.x));
if(uTherm>.5){if(uHot>.5){oc=vec3(1.,.15,.1)*(.8+.3*max(dot(n,normalize(uCam-vW)),0.));}
 else{float l=clamp(pow(dot(oc,vec3(.3,.59,.11)),1.25)*1.35,0.,1.);vec3 p=mix(vec3(.02,.03,.22),vec3(.08,.28,.92),smoothstep(0.,.3,l));p=mix(p,vec3(.18,.82,.95),smoothstep(.3,.62,l));p=mix(p,vec3(.42,.96,.62),smoothstep(.65,.95,l));oc=p;}}
gl_FragColor=vec4(oc,1.);}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o}
const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));/* starts as the copy every map but Saltworks Ultra uses (progVariant), so opening the game compiles this big shader once, not twice */gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS.replace('\n#','\n#define MNSW 1\n#')));gl.linkProgram(prog);gl.useProgram(prog);
const A={P:gl.getAttribLocation(prog,'aP'),N:gl.getAttribLocation(prog,'aN'),C:gl.getAttribLocation(prog,'aC'),M:gl.getAttribLocation(prog,'aM')};for(const k in A)gl.enableVertexAttribArray(A[k]);
/* bone attributes: only switched on while a skinned character draws */const AJ=gl.getAttribLocation(prog,'aJ'),AW=gl.getAttribLocation(prog,'aW');
/* UNITS (texture slots, shared by every map and chat; pick a free one, never reuse): 0,1 shadows  2 floor AO  3 baked light  4 sky mask (Mall Ultra)
   5 decals  6,7 map atlas  8,9 props  10,11 character colour and bump  12 noise, Stackyard Ultra (b3_ultrasplit)  13 skin pattern (d39_chars)
   14 noise, Saltworks Ultra (nzTex)  15 noise, Mall Ultra (c23). Most devices have 16; a device with fewer goes without the later ones */
const U={};for(const n of['uChF','uChN','uChNY','uChNOn','uSkOn','uSkG','uSk0','uSk1','uSk2','uSkPat','uSkPOn','uSkBC','uSkBE','uSkBS','uCh','uB','uSkin','uWT','uWT2','uHalo','uTherm','uHot','uVP','uM','uTint','uSun','uFog','uCam','uSunC','uAmb','uFogD','uEm','uPC','uMode','uFireOn','uDetail','uFL','uFC','uWet','uNFd','uNF','uLT','uLTB','uLTOn','uLTN','uDK','uShS','uShD','uAO','uLS','uLD','uShOn','uAOOn','uHF','uHQ','uUl','uRain','uWTf','uWB','uWY','uWC','uWN','uDec','uSkM','uSkB','uSmOn','uNzM','uNzOn','uProp','uProp2','uShT','uAOM','uTA','uTN','uTex','uTR'])U[n]=gl.getUniformLocation(prog,n);
/* the noise table for Saltworks Ultra (unit 14; units: see UNITS below): the shader's own hash, h(i,j), at every lattice point of a 1024 x 1024 tile */
let NZT;function nzTex(){if(NZT!==undefined)return NZT;NZT=null;if(gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)<15)return null;const N=1024,d=new Uint8Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=Math.sin(i*127.1+j*311.7)*43758.5453;d[j*N+i]=Math.min(255,Math.floor((v-Math.floor(v))*256))}
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,N,N,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,d);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.REPEAT]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);return NZT=t}
/* Two lean copies of the shader beside the full one: Saltworks Ultra (MSW) leaves out the other maps' Ultra surfaces, every other
   map and preset (MNSW) leaves out Saltworks'. Same pixels, much less shader for the GPU to hold. Swapped as a map is built. */
const PROGV={k:'MNSW',fs:{},u:{}};
function progVariant(k){if(PROGV.k===k)return;const old=gl.getAttachedShaders(prog).find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER);
  PROGV.fs[PROGV.k]=PROGV.fs[PROGV.k]||old;let fs=PROGV.fs[k];if(!fs){try{fs=PROGV.fs[k]=sh(gl.FRAGMENT_SHADER,FS.replace('\n#','\n#define '+k+' 1\n'+(k==='MSW'&&nzTex()?'#define NTEXS 1\n':'')+'#'))}catch(e){console.warn('shader variant',k,e);return}}
  const val=(i,nm)=>gl.getUniform(prog,gl.getUniformLocation(prog,nm)),uv=PROGV.u,act=()=>{const o=[];for(let i=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);i--;){const a=gl.getActiveUniform(prog,i),b=a.name.replace(/\[0\]$/,'');for(let j=0;j<a.size;j++)o.push([a.size>1?b+'['+j+']':a.name,a.type])}return o};
  for(const[nm,t]of act())uv[nm]=[t,val(0,nm)];
  for(const[n,l]of[['aP',A.P],['aN',A.N],['aC',A.C],['aM',A.M],['aJ',AJ],['aW',AW]])if(l>=0)gl.bindAttribLocation(prog,l,n);
  gl.detachShader(prog,old);gl.attachShader(prog,fs);gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.warn('shader variant link',k);gl.detachShader(prog,fs);gl.attachShader(prog,old);gl.linkProgram(prog);k=PROGV.k}
  gl.useProgram(prog);PROGV.k=k;for(const n in U)U[n]=gl.getUniformLocation(prog,n);
  /* b3_ultrasplit.js remembers values by location object, and relinking makes new ones: point them at the same records */if(typeof ULS!=='undefined'&&ULS.rec)for(const[nm,r]of ULS.rec)if(U[nm])U[nm]._r=r;{const l=gl.getUniformLocation(prog,'uNzS');if(l)gl.uniform1i(l,14)}
  for(const[nm,t]of act()){const s=uv[nm];if(!s||s[1]==null)continue;const l=gl.getUniformLocation(prog,nm),v=s[1];
    if(t===gl.FLOAT)gl.uniform1f(l,v);else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,v);else if(t===gl.FLOAT_VEC4)gl.uniform4fv(l,v);
    else if(t===gl.FLOAT_MAT4)gl.uniformMatrix4fv(l,false,v);else if(t===gl.FLOAT_MAT3)gl.uniformMatrix3fv(l,false,v);else gl.uniform1i(l,+v)}}
gl.uniform1i(U.uShS,0);gl.uniform1i(U.uShD,1);gl.uniform1i(U.uAO,2);gl.uniform1i(U.uLT,3);gl.uniform1i(U.uTA,6);gl.uniform1i(U.uTN,7);gl.uniform1i(U.uDec,5);if(PROPU)gl.uniform1i(U.uProp,8);if(PROPU2)gl.uniform1i(U.uProp2,9);gl.uniform1f(U.uTex,0);
gl.uniform1i(U.uShS,0);gl.uniform1i(U.uShD,1);gl.uniform1i(U.uAO,2);gl.uniform1i(U.uLT,3);gl.uniform1i(U.uTA,6);gl.uniform1i(U.uTN,7);gl.uniform1i(U.uDec,5);gl.uniform1i(U.uSkM,4);gl.uniform1f(U.uSmOn,0);gl.uniform1f(U.uNzOn,0);if(PROPU)gl.uniform1i(U.uProp,8);if(PROPU2)gl.uniform1i(U.uProp2,9);gl.uniform1f(U.uTex,0);
/* characters: colour and bump sheets on units 10 and 11, clear of decals (5) and props (8, 9). GPUs with under 12 units: colour on 4, no bump */
const CHU=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=12?10:4,CHNU=CHU===10?11:4;gl.uniform1i(U.uCh,CHU);gl.uniform1i(U.uChN,CHNU);gl.uniform1f(U.uChNY,1);gl.uniform1f(U.uChNOn,CHNU!==CHU?1:0);
/* skin pattern sheets (d39_chars.js): their own unit, only where the device has one to spare */const CHPU=gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=14&&CHU===10?13:-1;if(CHPU>=0)gl.uniform1i(U.uSkPat,CHPU);gl.uniform1f(U.uSkPOn,0);
/* Map texture atlases (assets/tex/<map>_a.jpg colour detail, <map>_n.jpg normal + roughness). Loaded when a map that has them starts;
   until they arrive (or if they can't load) the map draws with its procedural surfaces as before. Units 6 and 7 are kept for them. */
/* Per map: f = atlas file (tex/<f>_a.jpg, _n.jpg); r = rules [material, face, tile, metres per tile], first match wins (face: 0 any,
   1 walls, 2 not walls, 3 walls and undersides, 4 floors and tops). Atlases are made by tools/tex/gen_<f>.py. */
const TEXMAPS={
  aegean:{f:'aegean',r:[[10,3,0,2],[10,4,1,2.4],[9,1,2,4],[9,2,3,3],[11,1,5,2],[11,2,4,3],[2,1,5,2],[2,2,4,3],[27,0,6,.7],[6,0,7,1.5]]},
  /* urban atlas tiles: 0 concrete wall, 1 concrete slab, 2 brick, 3 asphalt, 4 rubble ground, 5 corrugated sheet, 6 cement render, 7 weathered wood */
  ashfall6:{f:'urban',r:[[2,1,0,2.4],[2,2,1,4],[1,1,2,1.43],[3,0,3,4],[4,0,4,5],[5,1,5,2],[6,0,7,1.5]]},
  yard6:{f:'urban',r:[[2,1,0,2.4],[2,2,1,4],[3,0,3,4],[5,1,5,2],[6,0,7,1.5]]},
  /* Saltworks' Ultra materials (70+) read their atlas directly; crates use the timber tile */
  saltworks_u:{f:'salt',r:[[6,0,7,1.6]]},
  neon:{f:'urban',r:[[2,1,0,2.4],[2,2,1,4],[5,1,5,2],[6,0,7,1.5]]},
  /* forest atlas tiles: 0 dirt, 1 grass, 2 rock face, 3 mossy rock top, 4 bark, 5 corrugated roofing, 6 boards (horizontal), 7 boards (vertical) */
  forest:{f:'forest',r:[[4,0,0,4],[14,2,1,3],[9,1,2,4],[9,2,3,3],[15,0,4,1.5],[5,0,5,2],[6,1,6,1.5],[6,2,7,1.5]]},
  mall:{f:'urban',r:[[2,1,0,2.4],[2,2,1,4],[3,0,1,4],[1,1,2,1.43],[10,1,6,2.4],[16,1,5,2],[5,1,5,2],[6,0,7,1.5]]},
  /* yacht atlas tiles: 0 teak decking, 1 carpet, 2 marble, 3 brushed steel, 4 lacquered wood, 5 upholstery, 6 teak (other way), 7 gloss (spare).
     Painted panels (20) and gloss paint (25) stay procedural: they are smooth by nature */
  meridian:{f:'yacht',r:[[23,2,0,1.2],[23,1,6,1.2],[18,0,1,.8],[19,0,2,2],[21,0,3,.6],[24,0,4,1.5],[22,0,5,.5]]}},
  TEXA={map:null,ready:false,want:null,file:null,t:{}};
/* Ultra can swap in its own atlas and rules for a map (TEXMAPS[id+'_u']) */
function texKey(id){return gUltra()&&TEXMAPS[id+'_u']?id+'_u':id}
function texRules(id){const r=new Float32Array(48).fill(-1),L=(TEXMAPS[id]||{}).r||[];L.slice(0,12).forEach((q,i)=>r.set(q,i*4));gl.uniform4fv(U.uTR,r)}
function texLoad(id){if(!TEXMAPS[id]){TEXA.want=null;return}if(TEXA.map===id||TEXA.want===id)return;texRules(id);const f=TEXMAPS[id].f;if(TEXA.ready&&TEXA.file===f){TEXA.map=id;return}TEXA.want=id;TEXA.ready=false;let n=0;
  const up=(unit,img)=>{if(TEXA.t[unit])gl.deleteTexture(TEXA.t[unit]);const t=TEXA.t[unit]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const af=gl.getExtension('EXT_texture_filter_anisotropic');if(af)gl.texParameterf(gl.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.activeTexture(gl.TEXTURE0)};
  for(const[unit,suf]of[[6,'_a'],[7,'_n']]){const img=new Image();img.onload=()=>{if(TEXA.want!==id)return;up(unit,img);if(++n===2){TEXA.map=id;TEXA.file=f;TEXA.ready=true}};img.onerror=()=>{if(TEXA.want===id)TEXA.want=null};img.src='tex/'+f+suf+'.jpg'}}
gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
/* Depth prepass: the map is drawn once with no colour so the GPU knows the nearest surface at every pixel, then again
   with the full shader, which then runs once per pixel instead of on 2+ hidden layers. Same position maths as VS and
   both invariant, so the two passes give identical depth and the second can test LEQUAL. */
/* The prepass uses the very same vertex shader source as the main pass (not a slimmed copy): with identical source
   and inputs, 'invariant' guarantees identical depth on every GPU. A different-looking shader can compile to slightly
   different maths on some drivers, and then pixels fail the LEQUAL test and flicker. */
const ZP=(()=>{try{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));
  gl.attachShader(p,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying float vM;void main(){if(vM>30.5&&vM<31.5)discard;/* Ultra decals are cut out in the main pass: no depth here */gl_FragColor=vec4(0.);}'));gl.bindAttribLocation(p,A.P,'aP');gl.bindAttribLocation(p,A.N,'aN');gl.bindAttribLocation(p,A.C,'aC');gl.bindAttribLocation(p,A.M,'aM');gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null;const r={p,vp:gl.getUniformLocation(p,'uVP'),m:gl.getUniformLocation(p,'uM'),tint:gl.getUniformLocation(p,'uTint'),wt:gl.getUniformLocation(p,'uWT')};if(r.tint){gl.useProgram(p);gl.uniform3f(r.tint,1,1,1)}gl.useProgram(prog);return r}catch(e){return null}})();
function mkVBO(a){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);return{b,n:a.length/10}}
/* The map mesh, split into CHUNK-metre squares (by triangle centre) so the parts outside the view can be skipped.
   Triangles keep their original order inside a square and squares are always drawn in the same order, so surfaces that
   sit exactly on top of each other resolve the same way every frame. draw(mesh) still draws everything (shadow bakes). */
const CHUNK=20;
function mkChunked(a){if(typeof hqStripScan==='function')hqStripScan(a);const nt=a.length/30,key=new Int32Array(nt),cells=new Map();
  /* far scenery (beyond ~90 m: sea, cliffs, islands, skyline) goes in 160 m cells: a few hundred tiny far chunks were a draw call each */
  for(let t=0;t<nt;t++){const o=t*30,cx=(a[o]+a[o+10]+a[o+20])/3,cz=(a[o+2]+a[o+12]+a[o+22])/3,far=Math.max(Math.abs(cx),Math.abs(cz))>90,C=far?160:CHUNK,k=(far?1<<21:0)+(Math.floor(cx/C)+512)*1024+Math.floor(cz/C)+512;key[t]=k;cells.set(k,(cells.get(k)||0)+1)}
  const ks=[...cells.keys()].sort((x,y)=>x-y),start=new Map();let f=0;for(const k of ks){start.set(k,f);f+=cells.get(k)}
  const out=new Float32Array(a.length),fill=new Map(start),chunks=ks.map(k=>({f:start.get(k)*3,c:cells.get(k)*3,mn:[1e9,1e9,1e9],mx:[-1e9,-1e9,-1e9]})),idx=new Map(ks.map((k,i)=>[k,i]));
  for(let t=0;t<nt;t++){const k=key[t],d=fill.get(k);fill.set(k,d+1);const o=t*30;const w=d*30;for(let q=0;q<30;q++)out[w+q]=a[o+q];
    const ch=chunks[idx.get(k)];for(let v=0;v<3;v++)for(let j=0;j<3;j++){const q=a[o+v*10+j];if(q<ch.mn[j])ch.mn[j]=q;if(q>ch.mx[j])ch.mx[j]=q}}
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,out,gl.STATIC_DRAW);const mesh={b,n:nt*3,chunks};if(typeof ulsBuild==='function')ulsBuild(mesh,out);return mesh}
/* view-frustum planes of a column-major view-projection matrix */
function frustum(m){const r=i=>[m[i],m[4+i],m[8+i],m[12+i]],r0=r(0),r1=r(1),r2=r(2),r3=r(3),P=[];
  for(const[a,s]of[[r0,1],[r0,-1],[r1,1],[r1,-1],[r2,1],[r2,-1]])P.push([r3[0]+s*a[0],r3[1]+s*a[1],r3[2]+s*a[2],r3[3]+s*a[3]]);return P}
function boxVisible(P,mn,mx){for(const p of P){const x=p[0]>=0?mx[0]:mn[0],y=p[1]>=0?mx[1]:mn[1],z=p[2]>=0?mx[2]:mn[2];if(p[0]*x+p[1]*y+p[2]*z+p[3]<0)return false}return true}
let CHUNKS_DRAWN=0;
/* draw only the squares of a chunked mesh that intersect the view (vp); falls back to everything for plain meshes */
function drawCulled(m,vp){if(!m||!m.n)return;if(!m.chunks||(PERF&&PERF.noCull))return draw(m);const P=frustum(vp);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(A.P,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(A.N,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(A.C,3,gl.FLOAT,false,40,24);gl.vertexAttribPointer(A.M,1,gl.FLOAT,false,40,36);
  for(const c of m.chunks)if(boxVisible(P,c.mn,c.mx)){gl.drawArrays(gl.TRIANGLES,c.f,c.c);CHUNKS_DRAWN++}}
function draw(m){if(!m||!m.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(A.P,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(A.N,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(A.C,3,gl.FLOAT,false,40,24);gl.vertexAttribPointer(A.M,1,gl.FLOAT,false,40,36);gl.drawArrays(gl.TRIANGLES,0,m.n)}
/* matrices (column-major) */
function persp(f,a,n,fa){const t=1/Math.tan(f/2),nf=1/(n-fa);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)*nf,-1,0,0,2*fa*n*nf,0])}
function mul(a,b){const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
function viewM(e,yaw,pitch){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const f=[-sy*cp,sp,-cy*cp],r=[cy,0,-sy],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  return new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-(r[0]*e[0]+r[1]*e[1]+r[2]*e[2]),-(u[0]*e[0]+u[1]*e[1]+u[2]*e[2]),(f[0]*e[0]+f[1]*e[1]+f[2]*e[2]),1])}
function modelM(x,y,z,ry,rx,s){s=s||1;const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx||0),sx=Math.sin(rx||0);
  return new Float32Array([cy*s,0,-sy*s,0,sy*sx*s,cx*s,cy*sx*s,0,sy*cx*s,-sx*s,cy*cx*s,0,x,y,z,1])}
const I4=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
/* geometry */
let MAT=0,VM=0;const MATMAP=new Map();const matFor=c=>{const m=MATMAP.get(c);return m==null?MAT:m};
function tri(a,p,q,r,n,c){a.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],VM,q[0],q[1],q[2],n[0],n[1],n[2],c[0],c[1],c[2],VM,r[0],r[1],r[2],n[0],n[1],n[2],c[0],c[1],c[2],VM)}
/* oriented beam between two points (poles, rebar, branches, wires) */
function beam(a,p,q,w,c,w2){const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],L=Math.hypot(...d);if(L<1e-4)return;const dn=d.map(v=>v/L),up=Math.abs(dn[1])<.9?[0,1,0]:[1,0,0];
  const cr=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],nz=v=>{const l=Math.hypot(...v);return v.map(e=>e/l)};
  const sv=nz(cr(dn,up)),tv=nz(cr(sv,dn)),h1=w/2,h2=(w2==null?w:w2)/2;VM=matFor(c);
  const P=(b,hh,i,j)=>[b[0]+sv[0]*hh*i+tv[0]*hh*j,b[1]+sv[1]*hh*i+tv[1]*hh*j,b[2]+sv[2]*hh*i+tv[2]*hh*j];
  const ctr=[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2];
  const face=(v0,v1,v2,v3,col)=>{const e1=[v1[0]-v0[0],v1[1]-v0[1],v1[2]-v0[2]],e2=[v2[0]-v0[0],v2[1]-v0[1],v2[2]-v0[2]];let n=nz(cr(e1,e2));const fc=[(v0[0]+v2[0])/2-ctr[0],(v0[1]+v2[1])/2-ctr[1],(v0[2]+v2[2])/2-ctr[2]];
    if(n[0]*fc[0]+n[1]*fc[1]+n[2]*fc[2]<0){n=n.map(e=>-e);quad(a,v0,v3,v2,v1,n,col)}else quad(a,v0,v1,v2,v3,n,col)};
  const b=[P(p,h1,-1,-1),P(p,h1,1,-1),P(p,h1,1,1),P(p,h1,-1,1)],t=[P(q,h2,-1,-1),P(q,h2,1,-1),P(q,h2,1,1),P(q,h2,-1,1)];
  face(b[0],b[1],b[2],b[3],c.map(v=>v*.7));face(t[0],t[1],t[2],t[3],c);for(let k=0;k<4;k++){const k2=(k+1)%4;face(b[k],b[k2],t[k2],t[k],c.map(v=>v*(k%2?.88:1)))}}
function quad(a,p,q,r,s,n,c){tri(a,p,q,r,n,c);tri(a,p,r,s,n,c)}
/* box with optional yaw; c=side colour, ct=top colour; jitter darkens faces slightly for a hand-made look */
function box(a,x,y,z,sx,sy,sz,c,ct,ry){const hx=sx/2,hz=sz/2,co=Math.cos(ry||0),si=Math.sin(ry||0);
  const P=(u,v,w)=>[x+u*co+w*si,y+v,z-u*si+w*co],N=(u,w)=>[u*co+w*si,0,-u*si+w*co];
  const p=[P(-hx,0,-hz),P(hx,0,-hz),P(hx,0,hz),P(-hx,0,hz),P(-hx,sy,-hz),P(hx,sy,-hz),P(hx,sy,hz),P(-hx,sy,hz)],t=ct||c;
  VM=matFor(t);quad(a,p[4],p[7],p[6],p[5],[0,1,0],t);VM=matFor(c);quad(a,p[0],p[1],p[2],p[3],[0,-1,0],c.map(v=>v*.6));
  quad(a,p[3],p[2],p[6],p[7],N(0,1),c);quad(a,p[1],p[0],p[4],p[5],N(0,-1),c.map(v=>v*.92));
  quad(a,p[2],p[1],p[5],p[6],N(1,0),c.map(v=>v*.86));quad(a,p[0],p[3],p[7],p[4],N(-1,0),c.map(v=>v*.96))}
function flat(a,x0,z0,x1,z1,y,c){VM=matFor(c);quad(a,[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],[0,1,0],c)}
