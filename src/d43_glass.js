/* ---------- glass rails (every preset): see-through panels between posts that smash when shot ----------
   A map registers its panels while it is generated (glassRun for a straight rail, glassArc for one piece of a curved one). The rail's
   colliders are the same boxes as before; each is tagged with the panel(s) it stands for. A whole panel stops shots and grenades but not
   sight (rayWorld's sg flag, losV). A smashed panel stops neither. Walking is never affected: the posts, the shoe and the handrail stay.
   Online, whoever smashes a panel tells everyone ('xg'); the host sends the list to anyone who joins part-way through. */
const GLS={c0:null,chk:null,ok:false,p:[],dirty:1,prog:null,buf:null,n:0,ord:[],eye:[1e9,0,0],f:new Float32Array(4096),s:1};
const glR=()=>(GLS.s=(GLS.s*16807)%2147483647)/2147483647;
/* a map being generated starts a fresh COLL array: the first rail it registers clears the last map's panels. The list is live while its
   first rail collider is still in COLL (COLL is rebuilt by filter() when turrets and crates come and go, so the array itself is no guide) */
function glassInit(){if(!COLL.glT){COLL.glT=1;GLS.p=[];GLS.c0=null;GLS.chk=null;GLS.dirty=1}}
function glassLive(){if(GLS.chk!==COLL){GLS.chk=COLL;GLS.ok=!!GLS.c0&&COLL.indexOf(GLS.c0)>=0}return GLS.ok}
function glassAdd(x,z,ux,uz,w,y){glassInit();GLS.p.push({x,z,ux,uz,w,y,br:0,o:-1,v:null,vb:null,i:GLS.p.length});return GLS.p.length-1}
/* which panel of a rail collider the point (x,z) falls in */
function glassIdx(b,x,z){const g=b.gp;return g?b.gl+Math.max(0,Math.min(g.n-1,Math.floor(((g.ax?z:x)-g.o)/g.w))):b.gl}
function glassOpen(b,x,z){if(!glassLive())return false;const p=GLS.p[glassIdx(b,x,z)];return!!(p&&p.br)}
/* the solid parts: a shoe along the foot, a post at each joint, a handrail on top (a tube on Ultra, a flat bar elsewhere).
   ends: 1 = post at the start, 2 = post at the end */
function glassFrame(a,cx,cz,ux,uz,L,n,y,c,ul,ends){const ry=Math.atan2(ux,uz);box(a,cx,y,cz,.11,.09,L,c,c,ry);
  for(let k=0;k<=n;k++){if((k===0&&!(ends&1))||(k===n&&!(ends&2)))continue;const t=Math.max(-L/2+.03,Math.min(L/2-.03,-L/2+k*L/n));box(a,cx+ux*t,y+.09,cz+uz*t,.06,.86,.06,c,c,ry)}
  if(ul&&typeof uCyl==='function')uCyl(a,[cx-ux*L/2,y+.975,cz-uz*L/2],[cx+ux*L/2,y+.975,cz+uz*L/2],.03,c,ul,8,1);else box(a,cx,y+.95,cz,.08,.05,L,c,c,ry)}
/* a straight rail (world coordinates, thin across one axis): call straight after its collider is added. ul: the Ultra material for the tube, or 0 */
function glassRun(a,x0,z0,x1,z1,y,c,ul){glassInit();const b=COLL[COLL.length-1],ax=(x1-x0)>=(z1-z0)?0:1,L=ax?z1-z0:x1-x0,n=Math.max(1,Math.round(L/1.5)),w=L/n,cx=(x0+x1)/2,cz=(z0+z1)/2;
  if(!GLS.c0)GLS.c0=b;b.gl=GLS.p.length;b.gp={ax,o:ax?z0:x0,w,n};for(let k=0;k<n;k++){const u=(ax?z0:x0)+w*(k+.5);glassAdd(ax?cx:u,ax?u:cz,ax?0:1,ax?1:0,w,y)}
  glassFrame(a,cx,cz,ax?0:1,ax?1:0,L,n,y,c,ul,3)}
/* one straight piece of a curved rail: centre, length, yaw (as rotSolid), and the colliders rotSolid made for it */
function glassArc(a,x,z,len,ry,y,c,ul,cols,ends){const ux=Math.sin(ry),uz=Math.cos(ry),i=glassAdd(x,z,ux,uz,len,y);if(!GLS.c0)GLS.c0=cols[0];for(const b of cols)b.gl=i;glassFrame(a,x,z,ux,uz,len+.06,1,y,c,ul,ends)}

/* smash panel i. dir: the way the shot or blast was travelling (the crumbs fly that way). Returns false if it was already gone */
function glassBreak(i,dir,quiet,send){if(!glassLive())return false;const p=GLS.p[i];if(!p||p.br)return false;p.br=1;GLS.dirty=1;
  if(!quiet){const nx=p.uz,nz=-p.ux;let dx=nx,dz=nz,dy=0;if(dir){dx=dir[0];dy=dir[1];dz=dir[2]}else if(glR()<.5){dx=-nx;dz=-nz}
    if(typeof parts!=='undefined')for(let k=0;k<40;k++){const t=(glR()-.5)*(p.w-.1),sp=1+glR()*3.2,g=.55+glR()*.35;
      parts.push({x:p.x+p.ux*t,y:p.y+.12+glR()*.8,z:p.z+p.uz*t,vx:dx*sp+(glR()-.5)*1.6,vy:dy*sp+glR()*1.8-.2,vz:dz*sp+(glR()-.5)*1.6,t:.45+glR()*.5,c:[g*.86,g,g*.95],s:.018+glR()*.034})}
    glassSnd(p)}
  if(send&&typeof NET!=='undefined'&&NET.on&&NET.inMatch)netSend({t:'xg',i:[i]});return true}
/* a shot: finds what solid thing it reaches (glass aside) and lists, in w.gx, every whole panel it would cross on the way as [distance, panel].
   The caller works out where the shot really ends (a player may stop it first) and calls glassHits to smash the panels before that point.
   The crossing is worked out against the panel itself (the full height and width of the rail), not its colliders: the curved rail's
   collider pieces have slivers between them that a shot could otherwise slip through without a mark */
function rayShot(o,d,maxT){const w=rayWorld(o,d,maxT,1);if(!glassLive())return w;
  for(const p of GLS.p){if(p.br)continue;const nx=p.uz,nz=-p.ux,dn=d[0]*nx+d[2]*nz;if(Math.abs(dn)<1e-6)continue;const t=((p.x-o[0])*nx+(p.z-o[2])*nz)/dn;if(t<=0||t>=w.t)continue;
    const hy=o[1]+d[1]*t;if(hy<p.y||hy>p.y+1)continue;if(Math.abs((o[0]+d[0]*t-p.x)*p.ux+(o[2]+d[2]*t-p.z)*p.uz)>p.w/2)continue;(w.gx||(w.gx=[])).push([t,p.i])}
  return w}
function glassHits(gx,tEnd,d){for(const[t,i]of gx)if(t<tEnd+.01)glassBreak(i,d,false,true)}
/* an explosion takes out every panel within r of it */
function glassBlast(x,y,z,r,send){if(!glassLive())return;const A=[];for(const p of GLS.p){if(p.br||y<p.y-r||y>p.y+1+r)continue;
    const t=Math.max(-p.w/2,Math.min(p.w/2,(x-p.x)*p.ux+(z-p.z)*p.uz)),qx=p.x+p.ux*t-x,qz=p.z+p.uz*t-z,qy=Math.max(p.y-y,0,y-p.y-1),d=Math.hypot(qx,qy,qz);
    if(d<r&&glassBreak(p.i,[qx/(d||1),.2,qz/(d||1)],A.length>3,false))A.push(p.i)}
  if(send&&A.length&&typeof NET!=='undefined'&&NET.on&&NET.inMatch)netSend({t:'xg',i:A})}
function glassReset(){if(!glassLive())return;for(const p of GLS.p)p.br=0;GLS.dirty=1}
function glassNet(m){if(m.to&&m.to!==NET.id)return;if(!Array.isArray(m.i))return;let n=0;for(const i of m.i)if(Number.isInteger(i)&&glassBreak(i,null,!!m.q||n>3,false))n++}
function glassLate(id){if(!glassLive())return;const A=[];for(const p of GLS.p)if(p.br)A.push(p.i);if(A.length)netSend({t:'xg',to:id,q:1,i:A})}
/* the smash, made from the game's own noise and tone voices (f_main.js): a sharp crack, a wash of falling crumbs, a few high tinkles */
function glassSnd(p){if(typeof ac==='undefined'||!ac||typeof me==='undefined'||!me)return;try{const dx=p.x-me.x,dz=p.z-me.z,d=Math.hypot(dx,dz,p.y-me.y),v=Math.max(0,1-d/55)**2;if(v<.02)return;
    const pan=d>1?-Math.sin(Math.atan2(dx,dz)-me.yaw):null;nz(.06,.5*v,3200,'highpass',pan);nz(.45,.26*v,6200,'bandpass',pan,1.1);
    for(let k=0;k<7;k++){const f=2600+glR()*4600,dl=30+k*55+glR()*60,du=.04+glR()*.06;setTimeout(()=>{try{tn(f,du,.05*v,'sine',.97,pan)}catch(e){}},dl)}}catch(e){}}

/* drawing: one blended pass after the solid world, panels sorted far to near */
function glassVerts(p){const hw=p.w/2-.03,y0=p.y+.09,y1=p.y+.95,nx=p.uz,nz=-p.ux,u0=p.i*1.7,o=p.o,out=[];
  const P=(t,y,fr)=>out.push(p.x+p.ux*t,y,p.z+p.uz*t,nx,0,nz,u0+t+p.w/2,y-y0,o,fr);
  if(!p.br){P(-hw,y0,0);P(hw,y0,0);P(hw,y1,0);P(-hw,y0,0);P(hw,y1,0);P(-hw,y1,0);return new Float32Array(out)}
  /* smashed: toughened glass goes all at once, leaving crumbly teeth in the shoe and up the posts */
  let s=p.i*7919+13;const r=()=>(s=(s*16807+11)%2147483647)/2147483647;
  for(let t=-hw;t<hw-.02;){const w=.05+r()*.16,t1=Math.min(hw,t+w),h=r()<.3?0:.02+r()*r()*.16;if(h>0){P(t,y0,1);P(t1,y0,1);P(t+(t1-t)*(.2+r()*.6),y0+h,1)}t=t1}
  for(const sd of[-1,1])for(let y=y0+.02;y<y1-.05;){const hh=.06+r()*.2,ya=Math.min(y1,y+hh),d=r()<.45?0:.015+r()*r()*.1;if(d>0){P(sd*hw,y,1);P(sd*hw,ya,1);P(sd*(hw-d),y+(ya-y)*(.2+r()*.6),1)}y=ya}
  return new Float32Array(out)}
function glassPass(vp,eye){if(!glassLive()||!GLS.p.length||(typeof thermalPass!=='undefined'&&thermalPass))return;
  if(!GLS.prog){try{const vs=`attribute vec3 aP,aN;attribute vec2 aU,aO;uniform mat4 uVP;varying vec3 vW,vN;varying vec2 vU,vO;void main(){vW=aP;vN=aN;vU=aU;vO=aO;gl_Position=uVP*vec4(aP,1.);}`,
      fs=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vW,vN;varying vec2 vU,vO;uniform vec3 uCam,uSky,uFog,uIn;uniform float uFogD;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 v=normalize(uCam-vW),n=normalize(vN);float nv=dot(n,v);if(nv<0.){n=-n;nv=-nv;}
 float fr=.04+.96*pow(1.-nv,5.);vec3 rd=reflect(-v,n);
 vec3 env=mix(uIn,mix(uFog,uSky,clamp(rd.y*1.4+.15,0.,1.)),vO.x);/* what it mirrors: the room, or the sky where the roof is open */
 float run=n2(vec2(vU.x*11.,vU.y*.9+2.))*n2(vec2(vU.x*37.,vU.y*1.7));/* dirty water runs */
 float blot=n2(vU*vec2(1.7,2.6)+5.),foot=smoothstep(.5,0.,vU.y);
 float haze=.08+.1*n2(vU*vec2(.9,1.4)+9.);/* a film of dust over the whole pane */
 float dirt=clamp(haze+run*(1.-.6*vU.y)*.9+foot*(.2+.45*blot)+smoothstep(.55,.85,blot)*.2,0.,1.);
 vec3 lightC=mix(uIn*2.6,uFog,vO.x*.75);
 vec3 c=mix(lightC*vec3(.34,.5,.44),env,clamp(fr*1.2,0.,1.));c=mix(c,lightC*vec3(.9,.88,.82),dirt*.75);/* dust on glass catches the light: paler than what is behind it */
 float a=.07+.84*fr+dirt*.5;
 c=mix(c,lightC*vec3(.72,.9,.84),vO.y*.7);a=mix(a,.8,vO.y);/* crumbled edges are frosted */
 float f=1.-exp(-pow(distance(vW,uCam)*uFogD,1.6));c=mix(c,uFog,clamp(f,0.,.94));
 gl_FragColor=vec4(c,clamp(a,0.,.94));}`;
      const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
      const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw gl.getProgramInfoLog(pr);
      const L=n=>gl.getUniformLocation(pr,n);GLS.prog={p:pr,aP:gl.getAttribLocation(pr,'aP'),aN:gl.getAttribLocation(pr,'aN'),aU:gl.getAttribLocation(pr,'aU'),aO:gl.getAttribLocation(pr,'aO'),vp:L('uVP'),cam:L('uCam'),sky:L('uSky'),fog:L('uFog'),inn:L('uIn'),fd:L('uFogD')};GLS.buf=gl.createBuffer()}
    catch(e){GLS.prog={dead:1};if(typeof console!=='undefined')console.warn('glass',e)}}
  const R=GLS.prog;if(R.dead)return;
  const moved=Math.hypot(eye[0]-GLS.eye[0],eye[1]-GLS.eye[1],eye[2]-GLS.eye[2])>.35;
  if(GLS.dirty||moved){/* how open the sky is over each panel (once), then the far-to-near order */
    for(const p of GLS.p){if(p.o<0){let op=0;for(const d of[[0,1,0],[.35,.94,0],[-.35,.94,0],[0,.94,.35],[0,.94,-.35]])if(rayWorld([p.x,p.y+1.3,p.z],d,16).t>=16)op++;p.o=op/5;p.v=p.vb=null}
      if(p.br?!p.vb:!p.v){const v=glassVerts(p);if(p.br)p.vb=v;else p.v=v}}
    const O=GLS.ord;O.length=0;for(const p of GLS.p)O.push(p);const ex=eye[0],ez=eye[2];O.sort((a,b)=>((b.x-ex)**2+(b.z-ez)**2)-((a.x-ex)**2+(a.z-ez)**2));
    let n=0;for(const p of O)n+=(p.br?p.vb:p.v).length;if(GLS.f.length<n)GLS.f=new Float32Array(n*2);n=0;for(const p of O){const v=p.br?p.vb:p.v;GLS.f.set(v,n);n+=v.length}
    GLS.n=n/10;GLS.dirty=0;GLS.eye=[eye[0],eye[1],eye[2]];gl.bindBuffer(gl.ARRAY_BUFFER,GLS.buf);gl.bufferData(gl.ARRAY_BUFFER,GLS.f.subarray(0,n),gl.DYNAMIC_DRAW)}
  if(!GLS.n)return;const xk=FX.on?1:(LIGHT.exp||1),E=typeof envOf==='function'?envOf(MAPID):null,k=(E&&E.glassIn)||.13;
  gl.useProgram(R.p);gl.uniformMatrix4fv(R.vp,false,vp);gl.uniform3fv(R.cam,eye);gl.uniform3fv(R.sky,LIGHT.zen||SKY);gl.uniform3fv(R.fog,FOG);gl.uniform3fv(R.inn,LIGHT.amb.map(v=>v*xk*k));gl.uniform1f(R.fd,LIGHT.fd);
  gl.bindBuffer(gl.ARRAY_BUFFER,GLS.buf);gl.vertexAttribPointer(R.aP,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(R.aN,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(R.aU,2,gl.FLOAT,false,40,24);gl.vertexAttribPointer(R.aO,2,gl.FLOAT,false,40,32);
  for(const l of[R.aP,R.aN,R.aU,R.aO])gl.enableVertexAttribArray(l);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.drawArrays(gl.TRIANGLES,0,GLS.n);gl.enable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND);gl.useProgram(prog)}

/* explosions smash the glass first, so the blast then reaches whoever stood behind it; a new round puts every panel back */
{const ex=explode;explode=function(n){glassBlast(n.x,n.y+.3,n.z,n.small?2.4:3.8,!n.remote);return ex.apply(this,arguments)}}
{const f=sndRound;sndRound=function(){glassReset();return f.apply(this,arguments)}}
{const f=clientRound;clientRound=function(){glassReset();return f.apply(this,arguments)}}
