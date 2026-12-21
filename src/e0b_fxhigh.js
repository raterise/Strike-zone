/* ================= High graphics: ambient occlusion and sun shafts =================
   Only on High (and only where the browser can read the depth buffer as a texture). After the world is drawn and
   before the gun, two extra passes use the scene's depth:
   - screen-space ambient occlusion: corners, the base of walls, the gap under a car and the inside of doorways get
     the soft contact darkening real light gives them, which is most of what makes the low-poly shapes read as solid;
   - sun shafts: when the sun is on screen, light streams through gaps between buildings, trees and stacks.
   Both are worked out at half resolution and blurred, then laid over the world (the AO multiplies, the shafts add)
   so the gun drawn afterwards is never darkened. AO and shafts are High only; the uHQ shading (bounce, sky sheen, water) also runs on Medium. */
const FXH={ok:false,ext:gl.getExtension('WEBGL_depth_texture')};
(()=>{if(!FXH.ext||!FX.ok)return;try{
  const mk=(vs,fs)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,A.P,'aQ');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);return p};
  const HP='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;precision highp sampler2D;\n#else\nprecision mediump float;\n#endif\n',QV='attribute vec2 aQ;varying vec2 vU;void main(){vU=aQ*.5+.5;gl_Position=vec4(aQ,0.,1.);}';
  const aoSrc=(N,R=1)=>HP+`#define AON ${N}
#define AOR ${R.toFixed(2)}
varying vec2 vU;uniform sampler2D uD;uniform vec2 uPx;uniform vec4 uP;uniform vec3 uSunS;
    float lz(vec2 uv){float z=texture2D(uD,uv).r*2.-1.;return 2.*uP.z*uP.w/(uP.w+uP.z-z*(uP.w-uP.z));}
    vec3 vp(vec2 uv){float z=lz(uv);return vec3((uv*2.-1.)*uP.xy*z,z);}
    float h(vec2 p){p=mod(p,256.);return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){/* this pass runs at half size, so each pixel centre sits exactly on a border between depth texels:
        snap to a texel centre first, or the neighbour reads round unpredictably and flat walls get striped normals */
      vec2 u0=(floor(vU/uPx)+.5)*uPx;float d0=texture2D(uD,u0).r;float ao=1.;
      if(d0<.99999){vec3 p=vp(u0);vec3 px1=vp(u0+vec2(uPx.x,0.))-p,px2=p-vp(u0-vec2(uPx.x,0.)),py1=vp(u0+vec2(0.,uPx.y))-p,py2=p-vp(u0-vec2(0.,uPx.y));vec3 n=normalize(cross(abs(px1.z)<abs(px2.z)?px1:px2,abs(py1.z)<abs(py2.z)?py1:py2));if(dot(n,p)>0.)n=-n;
        vec3 rv=normalize(vec3(h(gl_FragCoord.xy),h(gl_FragCoord.yx+3.1),h(gl_FragCoord.xy*.7+9.2))*2.-1.);float R=AOR,occ=0.;
        for(int i=0;i<AON;i++){float fi=float(i);vec3 k=normalize(vec3(sin(fi*2.39996)*.9,cos(fi*2.39996)*.9,.35+.65*fract(fi*.618)));k=reflect(k,rv);if(dot(k,n)<0.)k=-k;k=normalize(k+n*.35);
          vec3 s=p+n*(.03+.004*p.z)+k*R*(.25+.75*fract(fi*.371+.13));if(s.z<.13)continue;vec2 uv=s.xy/(s.z*uP.xy)*.5+.5;float sz=lz(uv);
          occ+=step(sz,s.z-.04-.008*s.z)*(1.-smoothstep(R*.6,R*1.4,p.z-sz));}
        ao=pow(clamp(1.-occ/float(AON)*1.5,0.,1.),1.6);ao=mix(1.,ao,smoothstep(.06,.25,abs(dot(n,normalize(p)))));ao=mix(ao,1.,smoothstep(28.,70.,p.z));ao=mix(1.,ao,smoothstep(.6,1.6,p.z));}
      float shaft=0.;if(uSunS.z>0.){vec2 dl=(uSunS.xy-vU)/22.;vec2 uv=vU;float w=1.;for(int i=0;i<22;i++){uv+=dl;float sky=step(.99999,texture2D(uD,clamp(uv,0.,1.)).r);shaft+=sky*w;w*=.94;}
        shaft*=uSunS.z/10.*(1.-smoothstep(.0,.9,length((vU-uSunS.xy)*vec2(uPx.y/uPx.x,1.))));}
      shaft*=d0>=.99999?.2:1.;gl_FragColor=vec4(ao,shaft,0.,1.);}`;FXH.ao12=mk(QV,aoSrc(12));FXH.ao8=mk(QV,aoSrc(8));FXH.ao16=mk(QV,aoSrc(16,1.15));FXH.ao=FXH.ao12;
  /* blur that keeps edges: neighbours count less where depth jumps */
  FXH.blur=mk(QV,HP+`varying vec2 vU;uniform sampler2D uT,uD;uniform vec2 uDir;uniform vec4 uP;
    float lz(vec2 uv){float z=texture2D(uD,uv).r*2.-1.;return 2.*uP.z*uP.w/(uP.w+uP.z-z*(uP.w-uP.z));}
    void main(){float z0=lz(vU);vec2 acc=vec2(0.);float wt=0.;for(int i=-3;i<=3;i++){vec2 uv=vU+uDir*float(i);float w=exp(-float(i*i)*.18)/(1.+abs(lz(uv)-z0)*4./max(z0,.5));acc+=texture2D(uT,uv).rg*w;wt+=w;}
      gl_FragColor=vec4(acc/wt,0.,1.);}`);
  FXH.mul=mk(QV,HP+`varying vec2 vU;uniform sampler2D uT;uniform float uK;void main(){float ao=texture2D(uT,vU).r;gl_FragColor=vec4(vec3(mix(1.,ao,uK)),1.);}`);
  FXH.add=mk(QV,HP+`varying vec2 vU;uniform sampler2D uT;uniform vec3 uC;void main(){gl_FragColor=vec4(uC*texture2D(uT,vU).g,1.);}`);
  FXH.u={};for(const[pn,p]of[['ao',FXH.ao12],['ao8',FXH.ao8],['ao16',FXH.ao16],['blur',FXH.blur],['mul',FXH.mul],['add',FXH.add]])for(const n of['uD','uPx','uP','uSunS','uT','uDir','uK','uC']){const l=gl.getUniformLocation(p,n);if(l)FXH.u[pn+'.'+n]=l}
  FXH.ok=true}catch(e){console.warn('high FX off',e);FXH.ok=false}})();
{const ff=fxFreeTarget;fxFreeTarget=function(t){if(t&&t.dtex)gl.deleteTexture(t.dtex);return ff.apply(this,arguments)}}
/* the scene target gets a readable depth texture on High */
function fxhSceneTarget(w,h,old){if(old&&old.w===w&&old.h===h&&old.dt)return old;if(old)fxFreeTarget(old);
  const tex=fxTex(w,h,true),fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
  const dt=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dt);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_STENCIL,w,h,0,gl.DEPTH_STENCIL,FXH.ext.UNSIGNED_INT_24_8_WEBGL,null);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.TEXTURE_2D,dt,0);
  const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(!ok){gl.deleteTexture(dt);throw new Error('depth texture fbo')}
  return{fb,tex,rb:null,dtex:dt,dt:true,w,h}}
{const fb0=fxBegin;fxBegin=function(eye){FXH.on=false;gl.useProgram(prog);gl.uniform1f(U.uHQ,S.gfx!=='low'&&!window.__noFXH?1:0);gl.uniform1f(U.uUl,gUltra()&&!window.__noFXH?1:0);{const wb=gUltra()&&WATERB?WATERB:[];const B=new Float32Array(12),Y=new Float32Array(6),Cc=new Float32Array(9);wb.slice(0,3).forEach((w,i)=>{B.set(w.slice(0,4),i*4);Y.set(w.slice(4,6),i*2);Cc.set(w.slice(6,9),i*3)});gl.uniform4fv(U.uWB,B);gl.uniform2fv(U.uWY,Y);gl.uniform3fv(U.uWC,Cc);gl.uniform1f(U.uWN,Math.min(3,wb.length))}{const E=gUltra()&&!window.__noFXH&&typeof envOf==='function'?envOf(MAPID)||{}:{};gl.uniform1f(U.uRain,E.rain?1:Math.min(.5,E.wet||0));/* Ultra maps with skym: the sky mask (c23 skyMaskBuild) on unit 4 */let sk=0;if(E.skym&&typeof skyMaskBuild==='function'&&(typeof CHU==='undefined'||CHU!==4)){try{if(SKYM.map!==COLL)skyMaskBuild();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,SKYM.t);gl.activeTexture(gl.TEXTURE0);gl.uniform4fv(U.uSkB,SKYM.b);sk=1}catch(e){}}gl.uniform1f(U.uSmOn,sk);gl.uniform1f(U.uNzOn,sk&&typeof noiseTexBind==='function'&&noiseTexBind()?1:0)}/* Ultra: 1 raining, up to .5 wet ground after rain (no ripples or streaks) *//* High and Medium: bounce light, sky sheen, sea swell and glitter, flowing water (about free); the AO and sun shafts below stay High only */;const r=fb0.apply(this,arguments);if(!r||!FXH.ok||!gHi()||(PERF&&PERF.noFx)||window.__noFXH)return r;
  try{const W2=C.width,H2=C.height;if(!FX.scn.dt){const s=fxhSceneTarget(W2,H2,null);fxFreeTarget(FX.scn);FX.scn=s}else FX.scn=fxhSceneTarget(W2,H2,FX.scn);
    const hw=Math.max(1,W2>>1),hh=Math.max(1,H2>>1);FXH.t0=fxTarget(hw,hh,true,0,FXH.t0);FXH.t1=fxTarget(hw,hh,true,0,FXH.t1);FXH.on=true;gl.bindFramebuffer(gl.FRAMEBUFFER,FX.scn.fb);gl.viewport(0,0,FX.scn.w,FX.scn.h)}
  catch(e){console.warn('high FX off',e);FXH.ok=false}return r}}
/* called by render() straight after the world is drawn, before the scope picture and the gun */
function fxHigh(vp,fov,asp,eye){if(!FXH.on||!FX.scn||!FX.scn.dt||FXH.lite)return;/* the occlusion needs full-precision depth: a GPU without it gets dark smears that slide as you look around, so it goes without */
  if(FXH.q==null){const q=new URLSearchParams(location.search);FXH.q={ao:q.get('ao')!=='0',shafts:q.get('shafts')!=='0'}}
  if(FXH.aoOk==null){try{const f=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);FXH.aoOk=!!f&&f.precision>=20}catch(e){FXH.aoOk=false}}const tb0=(gl.activeTexture(gl.TEXTURE0),gl.getParameter(gl.TEXTURE_BINDING_2D)),s=FX.scn,t0=FXH.t0,t1=FXH.t1,U2=FXH.u,ty=Math.tan(fov/2),P4=[ty*asp,ty,.12,420];
  /* where the sun is on screen, and how much of it */
  const sp=[eye[0]+SUN[0]*1000,eye[1]+SUN[1]*1000,eye[2]+SUN[2]*1000,1],cw=vp[3]*sp[0]+vp[7]*sp[1]+vp[11]*sp[2]+vp[15];let sun=[0,0,0];
  if(cw>0){const sx=(vp[0]*sp[0]+vp[4]*sp[1]+vp[8]*sp[2]+vp[12])/cw*.5+.5,sy=(vp[1]*sp[0]+vp[5]*sp[1]+vp[9]*sp[2]+vp[13])/cw*.5+.5,off=Math.max(Math.abs(sx-.5),Math.abs(sy-.5));sun=[sx,sy,cl(1-(off-.5)/.35,0,1)*(LIGHT.shaft!=null?LIGHT.shaft:.55)]}
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,s.dtex);
  gl.bindFramebuffer(gl.FRAMEBUFFER,t0.fb);gl.viewport(0,0,t0.w,t0.h);/* 12 samples when the view is steady, 8 while it moves fast (the blur hides the difference in motion) */
  const fw=[vp[2],vp[6],vp[10]],pm=FXH.prev;let mv=0;if(pm)mv=Math.hypot(eye[0]-pm[0],eye[1]-pm[1],eye[2]-pm[2])*8+Math.hypot(fw[0]-pm[3],fw[1]-pm[4],fw[2]-pm[5])*12;FXH.prev=[eye[0],eye[1],eye[2],...fw];FXH.mv=(FXH.mv||0)*.8+Math.min(mv,2)*.2;
  const ak=FXH.mv>.35?'ao8':gUltra()?'ao16':'ao',pg=ak==='ao8'?FXH.ao8:ak==='ao16'?FXH.ao16:FXH.ao12;gl.useProgram(pg);gl.uniform1i(U2[ak+'.uD'],4);gl.uniform2f(U2[ak+'.uPx'],1/s.w,1/s.h);gl.uniform4fv(U2[ak+'.uP'],P4);gl.uniform3fv(U2[ak+'.uSunS'],sun);fxQuad(pg);
  gl.useProgram(FXH.blur);gl.uniform1i(U2['blur.uD'],4);gl.uniform4fv(U2['blur.uP'],P4);gl.uniform1i(U2['blur.uT'],0);gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,t1.fb);gl.bindTexture(gl.TEXTURE_2D,t0.tex);gl.uniform2f(U2['blur.uDir'],1.5/t0.w,0);fxQuad(FXH.blur);
  gl.bindFramebuffer(gl.FRAMEBUFFER,t0.fb);gl.bindTexture(gl.TEXTURE_2D,t1.tex);gl.uniform2f(U2['blur.uDir'],0,1.5/t0.h);fxQuad(FXH.blur);
  /* lay it over the world: multiply the occlusion in, add the shafts */
  gl.bindFramebuffer(gl.FRAMEBUFFER,s.fb);gl.viewport(0,0,s.w,s.h);gl.enable(gl.BLEND);gl.bindTexture(gl.TEXTURE_2D,t0.tex);
  if(window.__aoDbg)gl.blendFunc(gl.ONE,gl.ZERO);else gl.blendFunc(gl.DST_COLOR,gl.ZERO);gl.useProgram(FXH.mul);gl.uniform1i(U2['mul.uT'],0);gl.uniform1f(U2['mul.uK'],FXH.aoOk===false||!FXH.q.ao?0:Math.min(1,(LIGHT.ssao!=null?LIGHT.ssao:.9)*(gUltra()?1.1*(typeof envOf==='function'&&(envOf(MAPID)||{}).aoK!=null?envOf(MAPID).aoK:1):1)));fxQuad(FXH.mul);
  if(sun[2]>0&&FXH.q.shafts){gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(FXH.add);gl.uniform1i(U2['add.uT'],0);gl.uniform3fv(U2['add.uC'],(LIGHT.sun||[1.2,1,.8]).map(v=>v*.32));fxQuad(FXH.add)}
  gl.disable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tb0);/* unit 0 holds the sun shadow map for the rest of the frame */
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.depthMask(true)}
