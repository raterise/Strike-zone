/* ================= Skinned characters (on for everyone; ?chars=old switches back to the old blocky Veteran as an emergency fallback, ?chars=new undoes that) =================
   Operators made from a rigged model: chars/<file>.szc (mesh, Mixamo skeleton, clips) + chars/<file>_a.jpg (colour atlas),
   both made by tools/chars/build_char.py. Each frame the skeleton is posed (walk clip for the legs, aim pitch up the spine,
   two-bone IK putting both hands on the gun, leg IK when crouching) and the mesh is bent on the CPU, then drawn through the
   normal shader: the vertex colour carries the atlas position and material 40 tells the shader to read the character atlas
   (texture unit 5). Shadows, thermal, hit flashes, fog and lighting therefore all work as for every other model.
   Operators without a skinned model, and everyone when this is off, keep the box-built ones from d8_ops.js. */
const SKC=(()=>{
let on=false;try{const q=new URLSearchParams(location.search).get('chars');if(q==='old')localStorage.setItem('szChars','old');if(q==='new')localStorage.removeItem('szChars');on=localStorage.getItem('szChars')!=='old'}catch(e){}
const FILES={vet:'vet'};/* operator id -> chars/<file> */
/* exo suits: drawn as their own meshes over the soldier, on the same skeleton and colour sheet (built from the same model with
   tools/chars/build_char.py --pieces tools/chars/vet_pieces.json --keep e). One file per detail level: chars/<file>.szc (mid),
   _h (close), _l (far and shadows), matched to the soldier's level. EXO_ON: dev switch, SKC.exo = false shows the bare soldier.
   Later: a suit per player (loot), picked in exoOf() */
const EXO_FILES={frame:'vet_exo'};let EXO_ON=true;
function exoOf(p){if(!EXO_ON)return null;const e=(typeof me!=='undefined'&&p===me&&typeof S!=='undefined'?S.exo:p.exo)||'frame';return EXO_FILES[e]?e:'frame'}
function loadExo(a,id){a.exo=a.exo||{};if(a.exo[id]!==undefined||!a.gpu)return;const E=a.exo[id]={};const f=EXO_FILES[id];
  for(const[k,suf]of[['m',''],['h','_h'],['l','_l']]){E[k]=null;fetch('chars/'+f+suf+'.szc').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(buf=>{const m=parse(buf);if(m.nJ!==a.nJ)throw new Error('skeleton mismatch');E[k]=gpuMesh(m)}).catch(e=>console.warn('exo suit',id,k,e))}}
function exoMesh(a,p,soldier){const id=exoOf(p);if(!id)return null;loadExo(a,id);const E=a.exo[id];if(!E)return null;
  const k=soldier===a||!soldier?'m':a.lod&&soldier===a.lod.h?'h':'l';return E[k]||E.m||null}
const AS={};let SKF=0,PROF=null,LEGACY=false;/* LEGACY: dev, the old stepped posing and no motion filter, to compare */let IK_FAR=25;/* metres: no foot locking or step fitting beyond this *//* PROF: dev stage timer (SKC.prof = {} turns it on) */
/* ---- small column-major matrix helpers (same layout as modelM) ---- */
function mulTo(o,oi,a,ai,b,bi){for(let c=0;c<4;c++){const b0=b[bi+c*4],b1=b[bi+c*4+1],b2=b[bi+c*4+2],b3=b[bi+c*4+3];
  for(let r=0;r<4;r++)o[oi+c*4+r]=a[ai+r]*b0+a[ai+4+r]*b1+a[ai+8+r]*b2+a[ai+12+r]*b3}}
function qt(o,x,y,z,w,tx,ty,tz){o[0]=1-2*(y*y+z*z);o[1]=2*(x*y+z*w);o[2]=2*(x*z-y*w);o[3]=0;o[4]=2*(x*y-z*w);o[5]=1-2*(x*x+z*z);o[6]=2*(y*z+x*w);o[7]=0;
  o[8]=2*(x*z+y*w);o[9]=2*(y*z-x*w);o[10]=1-2*(x*x+y*y);o[11]=0;o[12]=tx;o[13]=ty;o[14]=tz;o[15]=1}
const v3=(m,i)=>[m[i+12],m[i+13],m[i+14]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],scl=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return scl(a,1/l)};
/* rotate the 3x3 part of world matrix W[i] by the rotation taking direction a onto direction b (about the joint itself) */
function rotTo(W,i,a,b){a=nrm(a);b=nrm(b);const c=dot(a,b);if(c>.99999)return;let ax=crs(a,b);const s=len(ax);if(s<1e-6)return;ax=scl(ax,1/s);rotAx(W,i,ax,Math.atan2(s,c))}
function rotAx(W,i,ax,an){const[x,y,z]=ax,c=Math.cos(an),s=Math.sin(an),t=1-c,R=[t*x*x+c,t*x*y+s*z,t*x*z-s*y,t*x*y-s*z,t*y*y+c,t*y*z+s*x,t*x*z+s*y,t*y*z-s*x,t*z*z+c];
  for(let col=0;col<3;col++){const a0=W[i+col*4],a1=W[i+col*4+1],a2=W[i+col*4+2];W[i+col*4]=R[0]*a0+R[3]*a1+R[6]*a2;W[i+col*4+1]=R[1]*a0+R[4]*a1+R[7]*a2;W[i+col*4+2]=R[2]*a0+R[5]*a1+R[8]*a2}}
/* knee/elbow position for a two-bone chain from A reaching T, bending towards pole P */
function ik2(A,T,l1,l2,P){let d=sub(T,A),dl=len(d);dl=Math.max(Math.abs(l1-l2)+1e-3,Math.min(l1+l2-1e-3,dl));const dn=nrm(d);
  const a=(l1*l1-l2*l2+dl*dl)/(2*dl),h=Math.sqrt(Math.max(0,l1*l1-a*a));let pv=sub(P,A);pv=nrm(sub(pv,scl(dn,dot(pv,dn))));return add(A,add(scl(dn,a),scl(pv,h)))}
/* ---- loading ---- */
function parse(buf){const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x31435a53)throw new Error('not a character file');const jl=dv.getUint32(4,true);
  const h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,jl))),b0=8+jl,TY={'<f4':Float32Array,'|u1':Uint8Array,'<u2':Uint16Array,'<i2':Int16Array};
  const arr=d=>new TY[d[1]](buf,b0+d[0],d[2].reduce((x,y)=>x*y,1));
  const a={h,nJ:h.joints.length,J:{},par:h.parent,root:new Float32Array(h.root),pos:arr(h.pos),nrm:arr(h.nrm),uv:arr(h.uv),ji:arr(h.ji),jw:arr(h.jw),idx:arr(h.idx),
    rt:arr(h.rest_t),rr:arr(h.rest_r),ibm:arr(h.ibm),col:h.col?arr(h.col):null,clips:h.clips.map(c=>({name:c.name,n:c.frames,fps:c.fps,rot:arr(c.rot),hips:arr(c.hips),drift:c.drift||[0,0,0]})),V:h.verts};
  h.joints.forEach((n,i)=>a.J[n]=i);return a}
/* detail levels: chars/<file>_h.szc (full mesh, close up) and _l.szc (far away), mesh only; the main file is the middle level */
/* 1 for vertices mostly on the head (the balaclava and helmet): skins leave them their own colour */
function headV(a,v){const h=a.J.Head;if(h==null)return 0;let w=0;for(let k=0;k<4;k++)if(a.ji[v*4+k]===h)w+=a.jw[v*4+k];return w>140?1:0}
function gpuMesh(a){const X=a.extra,V2=a.V+(X?X.n:0);let idx=a.idx;if(X){idx=new Uint16Array(a.idx.length+X.n);idx.set(a.idx);for(let i=0;i<X.n;i++)idx[a.idx.length+i]=a.V+i}
  const m={V:V2,n:idx.length};m.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
  const tpl=new Float32Array(V2*10),jb=new Uint8Array(V2*8);
  /* extra parts (thrusters baked in, thrBake): rigid on one bone, plain material 0 with their own colours (skins leave them alone) */
  if(X)for(let i=0;i<X.n;i++){const v=a.V+i;tpl.set(X.pos.subarray(i*3,i*3+3),v*10);tpl.set(X.nrm.subarray(i*3,i*3+3),v*10+3);tpl.set(X.cc.subarray(i*3,i*3+3),v*10+6);tpl[v*10+9]=0;jb[v*8]=X.j[i];jb[v*8+4]=255}for(let v=0;v<a.V;v++){tpl.set(a.pos.subarray(v*3,v*3+3),v*10);tpl.set(a.nrm.subarray(v*3,v*3+3),v*10+3);if(a.col){/* far levels: a colour per vertex instead of the sheet (material 61) */tpl.set(a.col.subarray(v*3,v*3+3),v*10+6);tpl[v*10+9]=61}else{tpl[v*10+6]=a.uv[v*2];tpl[v*10+7]=a.uv[v*2+1];tpl[v*10+8]=headV(a,v);tpl[v*10+9]=60}jb.set(a.ji.subarray(v*4,v*4+4),v*8);jb.set(a.jw.subarray(v*4,v*4+4),v*8+4)}
  m.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferData(gl.ARRAY_BUFFER,tpl,gl.STATIC_DRAW);m.jb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.jb);gl.bufferData(gl.ARRAY_BUFFER,jb,gl.STATIC_DRAW);return m}
function loadLod(a,k){a.lod=a.lod||{};if(a.lod[k]!==undefined||!a.gpu)return;a.lod[k]=null;
  fetch('chars/'+a.f+'_'+k+'.szc').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(buf=>{const m=parse(buf);if(m.nJ!==a.nJ)throw new Error('skeleton mismatch');a.lod[k]=gpuMesh(m)}).catch(e=>console.warn('character detail level',k,e))}
/* character detail, chosen by how tall the character stands on screen (pixels), so it follows resolution, field of view and
   zoom: a character a few hundred pixels tall gains nothing from 46k triangles (smaller than a pixel each, which graphics cards are
   slowest at), so the full mesh is kept for real close-ups. Meshes, all on the same skeleton (tools/chars/build_char.py):
     h   full soldier + full exo suit (vet_h, vet_exo_h)           46k triangles  close-ups (lobby, someone right in your face)
     m   soldier + exo suit (vet, vet_exo)                         14k
     c5  soldier and suit as one mesh (vet_c5)                     4.9k
     k2  c5 reduced by vertex clustering (vet_k2)                  1.5k           also shadows of nearby players
     k1  the same, coarser (vet_k1)                                700            shadows
     k0  coarsest (vet_k0)                                         300            a few dozen pixels tall
   k levels: tools/chars/cluster_lod.py (the ordinary simplifier can't take the suit's many small pieces that low)
   Character detail (Settings > Graphics, its own setting): high = all of it, bump and shine; medium = no full mesh and each step
   kept for bigger sizes; low = that again, and flat shading */
const CQ={high:{h:1,k:1,nm:1},medium:{h:0,k:1.5,nm:1},low:{h:0,k:2.4,nm:0}};
function charQ(){return CQ[typeof S!=='undefined'&&S.charQ]||CQ.high}
const LOD_PX={h:820,m:400,c5:110,k2:48,k1:22};/* the on-screen height (px) each mesh starts at, at high */
const MERGED={c5:1,k2:1,k1:1,k0:1};
let CVP=null,PXK=1;/* the world camera (setWorld), to measure on-screen size; PXK: dev scale (SKC.pxk) for testing at small windows */
{const sw0=setWorld;setWorld=function(vp){CVP=vp;return sw0.apply(this,arguments)}}
function inView(p){if(!CVP)return true;const v=CVP,x=p.x,y=(p.y||0)+.9,z=p.z,r=1.4;
  const cx=v[0]*x+v[4]*y+v[8]*z+v[12],cy=v[1]*x+v[5]*y+v[9]*z+v[13],w=v[3]*x+v[7]*y+v[11]*z+v[15];
  const kx=Math.hypot(v[0],v[4],v[8]),ky=Math.hypot(v[1],v[5],v[9]),kw=Math.hypot(v[3],v[7],v[11]);
  if(w<-r*kw)return false;return Math.abs(cx)<=w+r*(kx+kw)&&Math.abs(cy)<=w+r*(ky+kw)}
function screenPx(p){if(!CVP||typeof C==='undefined')return 1e4;const v=CVP,f=(x,y,z)=>{const w=v[3]*x+v[7]*y+v[11]*z+v[15];return[(v[1]*x+v[5]*y+v[9]*z+v[13])/w,w]};
  const y0=p.y||0,[a,wa]=f(p.x,y0,p.z),[b,wb]=f(p.x,y0+1.8,p.z);if(wa<=.05&&wb<=.05)return 0;if(wa<=.05||wb<=.05)return 1e4;return Math.abs(b-a)*C.height*.5*PXK}
function loadLod(a,k){a.lod=a.lod||{};if(a.lod[k]!==undefined||!a.gpu)return;a.lod[k]=null;
  fetch('chars/'+a.f+'_'+k+'.szc').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(buf=>{const m=parse(buf);if(m.nJ!==a.nJ)throw new Error('skeleton mismatch');if((k==='c5'||k==='k2')&&a.thr&&a.thr.length)m.extra=thrBake(a);/* the two smallest levels go without (a couple of pixels; drawn while firing) */const g=gpuMesh(m);g.k=k;g.merged=!!MERGED[k];g.thr=!!m.extra;a.lod[k]=g}).catch(e=>console.warn('character detail level',k,e))}
let LOD_FORCE=null,LOD_OLD=false;/* dev: SKC.lod='h'|'m'|'c5'|'c2'|'c1' draws everyone at that level */
function lodFor(a,p,shadow,s){const q=charQ();for(const k of['c5','k2','k1','k0'])loadLod(a,k);const L=a.lod||{};
  if(LOD_OLD){/* dev: the old rule (by distance: full mesh within 12 m, soldier+suit within 40, far soldier beyond; far shadows) */loadLod(a,'h');loadLod(a,'l');
    if(shadow)return L.l||a;const e=typeof camE!=='undefined'&&camE?camE:[p.x,p.y,p.z],d=Math.hypot(p.x-e[0],(p.y||0)-e[1],p.z-e[2]);const m=L.h&&d<12?L.h:d<40||!L.l?a:L.l;if(s)s.lod=m;return m}
  if(shadow){const st=ST.get(p),k=st&&st.lod&&(st.lod===a||st.lod.k==='h'||st.lod.k==='c5')?'k2':'k1';return L[k]||L.k2||L.c5||a}/* shadows: a rough mesh (a shadow's outline doesn't need more), a little finer for players close by */
  if(LOD_FORCE){loadLod(a,LOD_FORCE);const f=LOD_FORCE==='m'?a:L[LOD_FORCE];if(f)return f}
  const menu=typeof state!=='undefined'&&state!=='play',px=menu?1e4:screenPx(p),cur=s&&s.lod;
  /* hysteresis: stay on the current mesh until 8% past the switch, so a character on the line doesn't flicker */
  const over=(lim,key)=>px>lim*q.k*(cur&&cur.k===key||(key==='m'&&cur===a)?.92:1.08);let m;
  if(q.h&&(menu||over(LOD_PX.h,'h'))){loadLod(a,'h');m=L.h||a}
  else if(over(LOD_PX.m,'m'))m=a;else if(over(LOD_PX.c5,'c5'))m=L.c5||a;else if(over(LOD_PX.k2,'k2'))m=L.k2||L.c5||a;else if(over(LOD_PX.k1,'k1'))m=L.k1||L.k2||a;else m=L.k0||L.k1||a;
  if(s){if(cur&&cur!==m){s.lodPrev=cur;s.lodT=performance.now()}s.lod=m}return m}
function load(id){const f=FILES[id];if(!f||AS[id])return;AS[id]={ready:false};
  fetch('chars/'+f+'.szc').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(buf=>{const a=parse(buf);
    a.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,a.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a.idx,gl.STATIC_DRAW);a.n=a.idx.length;
    /* vertex template: position and normal are rewritten every frame; colour = atlas position, material 40 */
    a.tpl=new Float32Array(a.V*10);for(let v=0;v<a.V;v++){a.tpl[v*10+6]=a.uv[v*2];a.tpl[v*10+7]=a.uv[v*2+1];a.tpl[v*10+8]=headV(a,v);a.tpl[v*10+9]=60}
    /* graphics-card bending when the skeleton fits the shader's 24 bones: mesh uploaded once, bones sent per character */
    a.gpu=a.nJ<=24&&AJ>=0&&AW>=0;if(a.gpu){for(let v=0;v<a.V;v++){a.tpl.set(a.pos.subarray(v*3,v*3+3),v*10);a.tpl.set(a.nrm.subarray(v*3,v*3+3),v*10+3)}
      a.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a.vb);gl.bufferData(gl.ARRAY_BUFFER,a.tpl,gl.STATIC_DRAW);const jb=new Uint8Array(a.V*8);for(let v=0;v<a.V;v++){jb.set(a.ji.subarray(v*4,v*4+4),v*8);jb.set(a.jw.subarray(v*4,v*4+4),v*8+4)}
      a.jb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,a.jb);gl.bufferData(gl.ARRAY_BUFFER,jb,gl.STATIC_DRAW)}
    setup(a);a.f=f;const img=new Image();img.onload=()=>{gl.activeTexture(gl.TEXTURE0+CHU);a.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,a.tex);TEX5=a.tex;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
      gl.activeTexture(gl.TEXTURE0);Object.assign(AS[id],a,{ready:true});loadTex(AS[id],'nm')};img.src='chars/'+f+'_a.jpg'}).catch(e=>{console.warn('character model',id,e);AS[id]={ready:false,failed:true}})}
/* clips by role (missing ones fall back sensibly); movement sets are 8 directions each, all one loop length per set */
const ROLE={idle:'idle aiming',idleC:'idle crouching aiming',kneel:'Rifle_Stand_To_Kneel',toProne:'Rifle_Kneel_To_Prone',prone:'Prone_Firing_Rifle',jumpUp:'jump up',jumpLoop:'jump loop',jumpDown:'jump down',jump2:'Rifle_Jump',thrStand:'Grenade_Throw',thrRun:'Run_And_Throw_Grenade',thrCrouch:'Throw_Grenade_1',thrProne:'Throw_Grenade',rlStand:'Reload_Stand',rlCrouch:'Reload_Crouch',slide:'Running_Slide',crawlF:'Prone_Forward',crawlB:'Crawl_Backwards_In_Prone',pTurnL:'Prone_Left_Turn',pTurnR:'Prone_Right_Turn',pDie:'Prone_Death'};
const CRAWL={f:.245,b:.44};/* metres a second the crawl clips cover */
/* dive: the lying pose starts tipped head-up by tilt (radians, ~60 degrees: launching out of the run) and is flat after flat seconds */
const DIVE={tilt:.6,flat:.45,cam:.5};/* cam: seconds for the first-person camera to come down from standing height in a dive */
const UP={dur:.42};/* seconds to get up from prone */
/* foot pinning only below this speed (m/s, standing): starting, stopping and shuffling, where sliding shows most. Faster, pinning
   made the knees jerk (measured with SKC.jitter), so the animation plays as made */
const LOCK_MAX=1.2;
/* stairs: how much of a lower step the hips drop by (0.9 measured best: SKC.stairTest boot-to-step error) */
let STAIR_HIPS=.9;
/* turning on the spot: how far (radians) the aim can turn before the feet step round, and how quickly they catch up */
const TURN={start:.8,rate:9};
const CROUCH_WAIT=.25;/* seconds: the game's double-tap-crouch window for a dive is 0.3 s */
/* slide clip timing (seconds): drop in from, hold the low pose at, get up until */
const LUNGE=.16;/* seconds the slide pose takes to hand over to the dive */
/* the slide clip opens with a low forward plant (frames ~.04-.17) before leaning back into the slide. The plant plays
   first, straight away; it is also a dive's push-off, so a second tap inside it dives with no lean-back. Then the rest
   of the drop plays quickly: fully down ~0.27 s after the tap */
const SLIDE={from:.04,plant:.17,plantT:.18,low:.47,up:1.3,rate:3};
const slideF=t=>t<SLIDE.plantT?SLIDE.from+(SLIDE.plant-SLIDE.from)*t/SLIDE.plantT:Math.min(SLIDE.low,SLIDE.plant+(t-SLIDE.plantT)*SLIDE.rate);
/* throws: played on the upper body from just before the release, timed so the hand comes through as the grenade appears */
const THR_PRE=.15,THR_POST=.5,THR_RATE=1.25;
const DIRS=['forward','forward right','right','backward right','backward','backward left','left','forward left'];
/* stride: metres per loop of each set, from the clips' own travel (walk 1.94 m/s x 1 s, run 4.84 x .5, sprint 7.26 x .5, crouch 2.05 x 1) */
const SETS={walk:{pre:'walk ',v:1.94,stride:1.94},run:{pre:'run ',v:4.84,stride:2.42},sprint:{pre:'sprint ',v:7.26,stride:3.63},crouch:{pre:'walk crouching ',v:2.05,stride:2.05}};
const DEATHS=['death from the front','death from the back','death from right','death from front headshot','death from back headshot'],DEATH_C='death crouching headshot front';
const DOWN_RATE=2.2;const DIE_DOWN=.45;/* standing deaths start falling at once (the clips' opening stagger is skipped) and reach the ground in this many seconds *//* going prone is near-instant in the game: play that transition faster */
/* sample clip c at frame f (looped, or held on the last frame) into q (joint quaternions) and t (hips position) */
function sample(a,c,f,q,t,loop){const nJ=a.nJ,R=c.rot,k=1/32767;f=loop?((f%c.n)+c.n)%c.n:Math.max(0,Math.min(c.n-1.001,f));
  const f0=Math.floor(f),f1=loop?(f0+1)%c.n:Math.min(c.n-1,f0+1),ft=f-f0;
  for(let j=0;j<nJ;j++){const o0=(f0*nJ+j)*4,o1=(f1*nJ+j)*4,s=R[o0]*R[o1]+R[o0+1]*R[o1+1]+R[o0+2]*R[o1+2]+R[o0+3]*R[o1+3]<0?-1:1;
    for(let e=0;e<4;e++)q[j*4+e]=(R[o0+e]+(R[o1+e]*s-R[o0+e])*ft)*k}
  const H=c.hips;for(let e=0;e<3;e++)t[e]=H[f0*3+e]+(H[f1*3+e]-H[f0*3+e])*ft}
/* q,t += (q2,t2 - q,t) * w */
function blendIn(a,q,t,q2,t2,w){if(w<=0)return;if(w>=1){q.set(q2);t.set(t2);return}for(let j=0;j<a.nJ;j++){const o=j*4,s=q[o]*q2[o]+q[o+1]*q2[o+1]+q[o+2]*q2[o+2]+q[o+3]*q2[o+3]<0?-1:1;
  for(let e=0;e<4;e++)q[o+e]+=(q2[o+e]*s-q[o+e])*w}for(let e=0;e<3;e++)t[e]+=(t2[e]-t[e])*w}
function inv4(m){const o=new Float32Array(16),[a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33]=m;
  const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
  const d=1/(b00*b11-b01*b10+b02*b09+b03*b08-b04*b07+b05*b06);
  o[0]=(a11*b11-a12*b10+a13*b09)*d;o[1]=(a02*b10-a01*b11-a03*b09)*d;o[2]=(a31*b05-a32*b04+a33*b03)*d;o[3]=(a22*b04-a21*b05-a23*b03)*d;o[4]=(a12*b08-a10*b11-a13*b07)*d;o[5]=(a00*b11-a02*b08+a03*b07)*d;o[6]=(a32*b02-a30*b05-a33*b01)*d;o[7]=(a20*b05-a22*b02+a23*b01)*d;
  o[8]=(a10*b10-a11*b08+a13*b06)*d;o[9]=(a01*b08-a00*b10-a03*b06)*d;o[10]=(a30*b04-a31*b02+a33*b00)*d;o[11]=(a21*b02-a20*b04-a23*b00)*d;o[12]=(a11*b07-a10*b09-a12*b06)*d;o[13]=(a00*b09-a01*b07+a02*b06)*d;o[14]=(a31*b01-a30*b03-a32*b00)*d;o[15]=(a20*b03-a21*b01+a22*b00)*d;return o}
/* one-off: clips by role, and where the gun sits in the right hand (calibrated on the idle clip: the rifle runs from the
   right hand towards the left, which the animation already has on the fore-grip) */
const GRIP={fwd:.07,up:.075,side:-.02};
function setup(a){const J=a.J;for(const n of['Hips','Spine','Spine1','Spine2','Neck','RightHand','LeftHand','RightArm','LeftArm','RightForeArm','LeftForeArm'])if(J[n]==null)throw new Error('skeleton is missing '+n);
  const by=n=>a.clips.find(c=>c.name===n)||null;a.C={};for(const r in ROLE)a.C[r]=by(ROLE[r]);if(!a.C.idle)a.C.idle=by('Rifle_Idle')||a.clips[0];
  a.M={};for(const set in SETS){const D=DIRS.map(d=>by(SETS[set].pre+d));if(D.every(Boolean))a.M[set]=D}
  /* the clips' travel is for Mixamo's test body; this model is bigger, so each loop covers more ground: scale by hip height
     (the idle clip's hips in this model's metres vs the test body's 0.98 m) */
  {const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16);sample(a,a.C.idle,0,q,t,true);fk(a,W,q,t);a.strideK=W[J.Hips*16+13]/.98}
  a.stride={};for(const set in SETS)a.stride[set]=SETS[set].stride*a.strideK;
  /* distance matching: each movement clip's original hip travel (rebuilt from the in-place hips plus the removed drift), as
     the fraction of the loop's distance covered by each frame. Playing by distance instead of time keeps planted feet still,
     because the hips surge and slow within a stride while the player moves at a steady speed */
  for(const set in a.M)for(const c of a.M[set]){const n=c.n,H=c.hips,d=c.drift,R=a.root,P=[];
    for(let f=0;f<n;f++){const k=f/(n-1),x=H[f*3]+d[0]*k,y=H[f*3+1],z=H[f*3+2]+d[2]*k;P.push([R[0]*x+R[4]*y+R[8]*z,R[2]*x+R[6]*y+R[10]*z])}
    const tx=P[n-1][0]-P[0][0],tz=P[n-1][1]-P[0][1],D=Math.hypot(tx,tz);if(D<.05)continue;const u=new Float32Array(n);let mx=0;
    for(let f=0;f<n;f++){mx=Math.max(mx,((P[f][0]-P[0][0])*tx+(P[f][1]-P[0][1])*tz)/D);u[f]=mx/D}u[n-1]=1;c.dist=D;c.u=u}
  /* prone outline: where the head, hands, elbows, knees and feet sit when lying (x right, z back), for the turning limit */
  if(a.C.prone){const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16);sample(a,a.C.prone,0,q,t,false);fk(a,W,q,t);a.pr=[];
   for(const n of['Head','LeftHand','RightHand','LeftForeArm','RightForeArm','LeftLeg','RightLeg','LeftToeBase','RightToeBase'])if(J[n]!=null){const v=v3(W,J[n]*16);a.pr.push([v[0],n==='Head'?v[2]-.14:v[2]])}}
  /* exo-suit thrusters: two pods on the upper back and a vent on the outside of each calf, placed on the suit's real surface
     (measured on the idle pose) and fixed to the bones they sit on. Each has a frame whose -Y is the exhaust direction */
  {const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16),S=new Float32Array(a.nJ*16);sample(a,a.C.idle,0,q,t,true);fk(a,W,q,t);for(let j=0;j<a.nJ;j++)mulTo(S,j*16,W,j*16,a.ibm,j*16);
   const vp=(v)=>{let x=0,y=0,z=0;for(let k=0;k<4;k++){const w=a.jw[v*4+k]/255;if(!w)continue;const m=a.ji[v*4+k]*16,P=a.pos;x+=w*(S[m]*P[v*3]+S[m+4]*P[v*3+1]+S[m+8]*P[v*3+2]+S[m+12]);y+=w*(S[m+1]*P[v*3]+S[m+5]*P[v*3+1]+S[m+9]*P[v*3+2]+S[m+13]);z+=w*(S[m+2]*P[v*3]+S[m+6]*P[v*3+1]+S[m+10]*P[v*3+2]+S[m+14])}return[x,y,z]};
   const dom=v=>{let jd=0,wd=-1;for(let k=0;k<4;k++)if(a.jw[v*4+k]>wd){wd=a.jw[v*4+k];jd=a.ji[v*4+k]}return jd};
   const frame=(pos,ex)=>{const yv=nrm(scl(ex,-1)),ref=Math.abs(yv[2])<.9?[0,0,1]:[1,0,0],xv=nrm(crs(yv,ref)),zv=crs(xv,yv);return new Float32Array([...xv,0,...yv,0,...zv,0,...pos,1])};
   /* the back of the body right at a spot: the furthest-back point of the mesh within r of (x,y), from vertices on the given bones */
   const PV=[];for(let v=0;v<a.V;v++)PV.push(vp(v));const DV=[];for(let v=0;v<a.V;v++)DV.push(dom(v));
   const backAt=(x,y,r,bones)=>{let z=-1e9;for(let v=0;v<a.V;v++){if(!bones.includes(DV[v]))continue;const P=PV[v];if(Math.hypot(P[0]-x,P[1]-y)<r&&P[2]>z)z=P[2]}return z};
   /* frame for a thruster: -Y = exhaust, +Z = away from the body (so the mounting plate on -Z faces the body) */
   const frame2=(pos,ex,away)=>{const yv=nrm(scl(ex,-1));let zv=sub(away,scl(yv,dot(away,yv)));zv=nrm(zv);const xv=crs(yv,zv);return new Float32Array([...xv,0,...yv,0,...zv,0,...pos,1])};
   a.thr=[];
   /* back thrusters: one under each shoulder blade (half way out to the shoulder ball), flush on the armour, riding on the upper back */
   /* in the torso's own directions (the aiming pose twists it): across the shoulders, up the spine, out of the back */
   const LA=v3(W,J.LeftArm*16),RA=v3(W,J.RightArm*16),acr=nrm(sub(RA,LA)),upT=nrm(sub(v3(W,J.Neck*16),v3(W,J.Spine1*16))),bkT=nrm(crs(acr,upT)),sp2=v3(W,J.Spine2*16);
   const ctr=add(scl(add(LA,RA),.5),scl(upT,-.17));let hw=0;const tb=[J.Spine2,J.Spine1,J.LeftShoulder,J.RightShoulder].filter(k=>k!=null);
   for(let v=0;v<a.V;v++){if(!tb.includes(DV[v]))continue;const d=sub(PV[v],ctr);if(Math.abs(dot(d,upT))<.05&&dot(d,bkT)>0)hw=Math.max(hw,Math.abs(dot(d,acr)))}
   for(const sd of[-1,1]){const T0=add(ctr,scl(acr,sd*Math.max(.09,hw*.5)));let best=null,bv=-1e9;
     for(let v=0;v<a.V;v++){if(!tb.includes(DV[v]))continue;const d=sub(PV[v],T0);if(Math.abs(dot(d,acr))>.04||Math.abs(dot(d,upT))>.04)continue;const b=dot(d,bkT);if(b>bv){bv=b;best=PV[v]}}
     if(!best)continue;const D=frame2(add(best,scl(bkT,.03)),nrm(add(scl(upT,-1),scl(bkT,.3))),bkT);
     a.thr.push({j:J.Spine2,O:mul(inv4(W.slice(J.Spine2*16,J.Spine2*16+16)),D),kind:'pod',side:sd,surf:best})}
   /* calf thrusters: on the back of each calf (opposite the toes), part way up the shin, riding on the shin */
   for(const sd of['Left','Right']){const jk=J[sd+'Leg'],K=v3(W,jk*16),F=v3(W,J[sd+'Foot']*16),Tb=J[sd+'ToeBase']!=null?v3(W,J[sd+'ToeBase']*16):add(F,[0,0,-.1]);
     const up=nrm(sub(K,F)),toe=sub(Tb,F);let bk=scl(sub(toe,scl(up,dot(toe,up))),-1);if(len(bk)<1e-3)bk=[0,0,1];bk=nrm(bk);const sideV=crs(up,bk);
     const C=add(F,scl(sub(K,F),.62));let best=null,bv=-1e9;
     for(let v=0;v<a.V;v++){if(DV[v]!==jk)continue;const d=sub(PV[v],C);if(Math.abs(dot(d,up))>.035||Math.abs(dot(d,sideV))>.03)continue;const b=dot(d,bk);if(b>bv){bv=b;best=PV[v]}}
     if(!best)continue;const pos=add(best,scl(bk,.022)),D=frame2(pos,nrm(add(scl(up,-1),scl(bk,.4))),bk);
     a.thr.push({j:jk,O:mul(inv4(W.slice(jk*16,jk*16+16)),D),kind:'vent',side:sd==='Left'?-1:1,surf:best})}}
  /* foot locking: leg bone lengths and the ankle's height when standing */
  {const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16);sample(a,a.C.idle,0,q,t,true);fk(a,W,q,t);a.leg={};
   for(const sd of['Left','Right']){const U=v3(W,J[sd+'UpLeg']*16),K=v3(W,J[sd+'Leg']*16),F=v3(W,J[sd+'Foot']*16);a.leg[sd]={l1:len(sub(K,U)),l2:len(sub(F,K)),ank:F[1]}}}
  a.D=DEATHS.map(by).filter(Boolean);a.DC=by(DEATH_C);
  /* ground guard: for each bone, the mesh points that stick out furthest in 26 directions (in the bone's own space, so they move
     with it). Checking these each frame finds the body's lowest point almost exactly, for a few hundred points per character */
  {const D=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)if(x||y||z){const l=Math.hypot(x,y,z);D.push([x/l,y/l,z/l])}
   const best=new Map();for(let v=0;v<a.V;v++){let jd=0,wd=-1;for(let k=0;k<4;k++)if(a.jw[v*4+k]>wd){wd=a.jw[v*4+k];jd=a.ji[v*4+k]}
     const m=jd*16,I=a.ibm,px=a.pos[v*3],py=a.pos[v*3+1],pz=a.pos[v*3+2],lx=I[m]*px+I[m+4]*py+I[m+8]*pz+I[m+12],ly=I[m+1]*px+I[m+5]*py+I[m+9]*pz+I[m+13],lz=I[m+2]*px+I[m+6]*py+I[m+10]*pz+I[m+14];
     let b=best.get(jd);if(!b){b=D.map(()=>[-1e9,0,0,0]);best.set(jd,b)}for(let d=0;d<26;d++){const e=D[d][0]*lx+D[d][1]*ly+D[d][2]*lz;if(e>b[d][0])b[d]=[e,lx,ly,lz]}}
   /* margin per point: boot soles are found exactly (0.5 cm); armour and limbs share vertices between bones, so 2.5 cm */
   const feet=new Set(['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].map(n=>J[n]));
   a.footJ=feet;a.legJ=new Set(['LeftFoot','RightFoot','LeftToeBase','RightToeBase','LeftLeg','RightLeg','LeftUpLeg','RightUpLeg'].map(n=>J[n]));/* upright, the legs look after the ground themselves */
   const pts=[];for(const[jd,b]of best){const seen=new Set();for(const[,x,y,z]of b){const k=x+','+y+','+z;if(seen.has(k))continue;seen.add(k);pts.push(jd,x,y,z,feet.has(jd)?.022:.038)}}a.gnd=new Float32Array(pts);
   /* the same points grouped by joint, with how far the furthest sits from the joint (r): a joint whose origin is more than r
      above the floor can't be the lowest, so it isn't looked at (upright, that skips everything above the shins) */
   const G2=new Map();for(let i=0;i<pts.length;i+=5){const jd=pts[i];let g=G2.get(jd);if(!g){g=[];G2.set(jd,g)}g.push(pts[i+1],pts[i+2],pts[i+3],pts[i+4])}
   a.gj=[...G2].map(([j,q])=>{let r=0;for(let i=0;i<q.length;i+=4)r=Math.max(r,Math.hypot(q[i],q[i+1],q[i+2])+q[i+3]);return{j,m:j*16,P:new Float32Array(q),r,foot:feet.has(j),leg:a.legJ.has(j),name:a.h.joints[j]}})}
  for(const c of[...a.D,a.DC].filter(Boolean)){const H=c.hips;let lo=1e9;for(let f=0;f<c.n;f++)lo=Math.min(lo,H[f*3+1]);const top=H[1];let f=0;while(f<c.n-1&&H[f*3+1]>lo+(top-lo)*.1)f++;let f0=0;while(f0<f&&H[f0*3+1]>top-(top-lo)*.06)f0++;c.start=Math.max(0,f0-Math.round(c.fps*.06));c.rate=Math.max(1,Math.min(5,(f-c.start)/c.fps/DIE_DOWN))}
  a.up=new Uint8Array(a.nJ);for(let j=0;j<a.nJ;j++){let k=j;while(k>=0&&k!==J.Spine1)k=a.par[k];a.up[j]=k===J.Spine1?1:0}
  {const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16);for(const r of['thrStand','thrRun','thrCrouch','thrProne']){const c=a.C[r];if(!c)continue;let best=0,bv=-1e9,prev=null;
    for(let f=0;f<c.n;f++){sample(a,c,f,q,t,false);fk(a,W,q,t);const h=v3(W,J.RightHand*16),b=v3(W,J.Spine2*16),z=h[2]-b[2];if(prev!=null&&prev-z>bv){bv=prev-z;best=f}prev=z}c.rel=best}
    /* reloads: the part of the clip where the left hand leaves its rest spot (relative to the chest) and comes back.
       That stretch is what gets fitted to each gun's reload time */
    for(const r of['rlStand','rlCrouch']){const c=a.C[r];if(!c)continue;const P=[];for(let f=0;f<c.n;f++){sample(a,c,f,q,t,false);fk(a,W,q,t);P.push(sub(v3(W,J.LeftHand*16),v3(W,J.Spine2*16)))}
      const d=P.map(p=>Math.hypot(p[0]-P[0][0],p[1]-P[0][1],p[2]-P[0][2]));let i0=d.findIndex(v=>v>.05),i1=d.length-1;while(i1>0&&d[i1]<=.05)i1--;
      if(i0<0){i0=0;i1=c.n-1}c.ra=Math.max(0,i0-4);c.rb=Math.min(c.n-1.001,i1+4)}
    a.arm=new Uint8Array(a.nJ);for(const n in J)if(/Shoulder|Arm|Hand/.test(n))a.arm[J[n]]=1}
  const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16);sample(a,a.C.idle,0,q,t,true);fk(a,W,q,t);
  const H=W.slice(J.RightHand*16,J.RightHand*16+16),hp=v3(W,J.RightHand*16),lp=v3(W,J.LeftHand*16);
  /* barrel straight along the aim (the idle pose faces -Z with no aim pitch): the line between the hands angles across the body
     on a shouldered rifle, so it can't be used for direction */
  const f=[0,0,-1],r=[1,0,0],u=[0,1,0],o=add(hp,add(scl(f,GRIP.fwd),add(scl(u,GRIP.up),scl(r,GRIP.side))));void lp;
  /* gun frame: -Z along the rifle, +Y up, +X right */
  const D=new Float32Array([...r,0,...u,0,...scl(f,-1),0,...o,1]);a.gunO=mul(inv4(H),D);a.shY=(v3(W,J.RightArm*16)[1]+v3(W,J.LeftArm*16)[1])/2}
/* forward kinematics into W (model space) from joint quaternions q and hips position t; hook(j) may edit joint j's world matrix */
const Lm=new Float32Array(16);
function fk(a,W,q,t,hook){const hi=a.J.Hips;for(let j=0;j<a.nJ;j++){const o=j*4;let x=q[o],y=q[o+1],z=q[o+2],w=q[o+3];const l=Math.hypot(x,y,z,w)||1;
    if(j===hi)qt(Lm,x/l,y/l,z/l,w/l,t[0],t[1],t[2]);else qt(Lm,x/l,y/l,z/l,w/l,a.rt[j*3],a.rt[j*3+1],a.rt[j*3+2]);
    const p=a.par[j];mulTo(W,j*16,p<0?a.root:W,p<0?0:p*16,Lm,0);if(hook)hook(j)}}
/* ---- per-character state ---- */
const ST=new Map();let purgeAt=0;
function stateOf(p0,a){/* the lobby preview makes a new stand-in player every frame: give it one fixed slot */const p=typeof players!=='undefined'&&players.includes(p0)?p0:'preview';let s=ST.get(p);
  if(!s||s.a!==a){if(s&&s.vb)gl.deleteBuffer(s.vb);const n=a.nJ;s={a,vb:a.gpu?null:gl.createBuffer(),d:a.gpu?null:new Float32Array(a.tpl),B:new Float32Array(n*12),W:new Float32Array(n*16),S:new Float32Array(n*16),
    q:new Float32Array(n*4),t:new Float32Array(3),Q:[0,1,2,3,4,5].map(i=>new Float32Array(i%2?3:n*4)),ti:Math.random()*200,ph:Math.random(),ang:0,tw:1,trn:0,tsp:0,mv:0,wc:0,wa:0,at:0,lt:0,thr:-1,sl:-1,slo:-1,tcr:0,ttn:0,yaw0:null,up:-1,wasPn:false,by:null,turn:false,lift:0,dip:0,W1:null,lk:{Left:null,Right:null},dv:-1,dvA:0,lg:-1,lgF:0,crT:-1,crFast:false,wcr:0,wtn:0,thrC:null,vy0:0,dj:-1,dash:-1,dside:0,sp0:0,wp:0,pt:0,deadT:-1,dc:null,f:-1,t0:performance.now(),seen:0};
    if(s.vb){gl.bindBuffer(gl.ARRAY_BUFFER,s.vb);gl.bufferData(gl.ARRAY_BUFFER,s.d,gl.DYNAMIC_DRAW)}ST.set(p,s)}
  s.seen=SKF;if(SKF>purgeAt){purgeAt=SKF+300;for(const[k,v]of ST)if(SKF-v.seen>120){if(v.vb)gl.deleteBuffer(v.vb);ST.delete(k)}}return s}
/* distance fraction pd (0..1) through clip c -> time fraction (0..1), from its travel curve */
function timeOf(c,pd){const u=c.u;if(!u)return pd;let lo=0,hi=u.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(u[m]<=pd)lo=m;else hi=m}const du=u[hi]-u[lo];return(lo+(du>1e-6?(pd-u[lo])/du:0))/(u.length-1)}
/* one movement set at stride phase ph (0..1) for travel direction ang (radians, 0 forward, +pi/2 right): the two nearest directions blended */
function sampleSet(a,set,ang,ph,q,t,qb,tb){const D=a.M[set];if(!D)return false;let x=((ang/(Math.PI/4))%8+8)%8;const i0=Math.floor(x)%8,i1=(i0+1)%8,f=x-Math.floor(x);
  const c0=D[i0],c1=D[i1];sample(a,c0,ph*(c0.n-1),q,t,true);if(f>.01){sample(a,c1,ph*(c1.n-1),qb,tb,true);blendIn(a,q,t,qb,tb,f)}return true}
/* critically damped spring on s[key] toward target (w: stiffness, rad/s; settles in about 4/w seconds) */
function spr2(s,key,target,w,dt){const vk=key+'_v';let x=s[key],v=s[vk]||0;if(dt<=0)return;const n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;
  for(let i=0;i<n;i++){v+=(w*w*(target-x)-2*w*v)*h;x+=v*h}s[key]=x;s[vk]=v}
function pose(p,a,s){PROF&&PROF.mark(null);leftReach.a=a;const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-s.t0)/1000));s.t0=now;
  /* shots: a recoil kick through the chest (and a muzzle flash, drawn with the gun); hits: a flinch away from the shooter */
  if(s.fireT0===undefined)s.fireT0=p.fireT??null;else if(p.fireT!=null&&p.fireT!==s.fireT0){if(!p.dead){s.kick=1;if(!p.fireQ)s.flashT=T}s.fireT0=p.fireT}s.kick=(s.kick||0)*Math.exp(-dt*16);
  /* weapon swap: lower, change at the bottom, raise (s.sw: 0..SWAP_T). Melee: a quick rifle-butt strike (s.ml: 0..MELEE_T) */
  {let id=null;try{id=p.w?curW(p).id:null}catch(e){}if(s.wid===undefined)s.wid=id;else if(id!==s.wid){if(!p.dead){s.sw=0;s.swPrev=s.wid}s.wid=id}if(s.sw!=null){s.sw+=dt;if(s.sw>SWAP_T)s.sw=null}
   if(s.mc===undefined)s.mc=p.meleeCd??null;else if((p.meleeCd??null)!==s.mc){s.mc=p.meleeCd;if(!p.dead&&p.meleeCd>T)s.ml=0}if(s.ml!=null){s.ml+=dt;if(s.ml>MELEE_T)s.ml=null}}
  if(s.hitT0===undefined)s.hitT0=p.hitT??null;else if(p.hitT!=null&&p.hitT!==s.hitT0){if(!p.dead){s.fl=0;s.flA=p.hitA}s.hitT0=p.hitT}if(s.fl!=null){s.fl+=dt;if(s.fl>.6)s.fl=null}const C=a.C,J=a.J,W=s.W,Q=s.Q,k=Math.min(1,dt*10);
  const dead=!!p.dead,sp=dead?0:Math.hypot(p.vx||0,p.vz||0),pn=p.prone&&!dead;s.offT=p.ground===false?(s.offT||0)+dt:0;/* stairs and bumps can drop 'on the ground' for a frame or two */const air=!dead&&!pn&&p.ground===false&&(s.offT>.12||(p.vy||0)>1.5);
  /* crouching while running: keep the running pose through the double-tap window, so a double tap goes run -> dive -> prone
     without ever showing a crouch (a single tap's slide or crouch starts once the window has passed) */
  if(p.crouch&&!dead&&!pn){if(s.crT<0)s.crFast=sp>3;s.crT=Math.max(0,s.crT)+dt}else s.crT=-1;
  const crHold=s.crT>=0&&s.crFast&&s.crT<CROUCH_WAIT,cr=p.crouch&&!dead&&!pn&&!crHold;
  /* direction of travel relative to facing */
  /* body facing: standing still, the legs stay put while the upper body twists to follow the aim, until the twist passes
     TURN.start; then the feet step round to catch up. Moving, lying down or in the air, the body follows the aim straight away */
  if(s.by==null)s.by=p.yaw;{const d=wrapA(p.yaw-s.by);if(dead){}else if(sp<.4&&!pn&&!air&&s.dv<0){if(Math.abs(d)>TURN.start)s.turn=true;if(s.turn){s.by+=d*Math.min(1,dt*TURN.rate);if(Math.abs(d)<.06)s.turn=false}}
    else{s.turn=false;s.by+=d*Math.min(1,dt*14)}s.by=wrapA(s.by)}const by=s.by,tw=dead?0:wrapA(p.yaw-by),turnStep=s.turn&&sp<.4;
  const fw=-((p.vx||0)*Math.sin(by)+(p.vz||0)*Math.cos(by)),sd=(p.vx||0)*Math.cos(by)-(p.vz||0)*Math.sin(by);if(sp>.3)s.ang=Math.atan2(sd,fw);if(turnStep)s.ang=tw>0?-Math.PI/2:Math.PI/2;
  /* speed tier: walk -> run -> sprint by speed (sprinting players lean to the sprint set sooner) */
  const tR=Math.min(1,Math.max(0,(sp-2.2)/1.8)),tS=Math.min(1,Math.max(0,(sp-(p.sprint?3.8:5.2))/1.6));
  /* blend weights follow their targets on critically damped springs (ease in and out), not plain exponential easing, which
     starts at full speed the instant a target changes and shows as a kink (bots flick crouch and speed constantly) */
  spr2(s,'tw',1-tR,13,dt);spr2(s,'trn',tR*(1-tS),13,dt);spr2(s,'tsp',tS,13,dt);
  spr2(s,'mv',turnStep?.32:Math.min(1,Math.max(0,(sp-.25)/.9)),13,dt);spr2(s,'wc',cr?1:0,15,dt);
  /* distance matching: the loop advances by the distance actually moved, over the distance the clips cover per loop; the
     main clip's travel curve turns that into time, so the hips (and the planted foot) keep pace with the player */
  const di=Math.round(((s.ang/(Math.PI/4))%8+8)%8)%8,dset=cr?'crouch':s.tsp>s.trn&&s.tsp>s.tw?'sprint':s.trn>s.tw?'run':'walk',
    distOf=set=>{const D=a.M[set];if(!D)return SETS[set].stride*(a.strideK||1);let x=((s.ang/(Math.PI/4))%8+8)%8;const i0=Math.floor(x)%8,i1=(i0+1)%8,f=x-Math.floor(x);
      const d0=D[i0].dist||SETS[set].stride,d1=D[i1].dist||SETS[set].stride;return d0+(d1-d0)*f},
    loopD=cr?distOf('crouch'):distOf('walk')*s.tw+distOf('run')*s.trn+distOf('sprint')*s.tsp;
  s.pd=((s.pd||0)+dt*(turnStep?1.4:sp)/Math.max(.4,loopD))%1;const mc=a.M[dset]&&a.M[dset][di];s.ph=mc?timeOf(mc,s.pd):s.pd;
  /* standing: idle, then the speed tiers on top */
  s.ti+=dt*C.idle.fps;sample(a,C.idle,s.ti,s.q,s.t,true);
  if(s.mv>.01&&s.wc<.99){let tot=0;const mq=Q[0],mt=Q[1];let any=false;
    for(const[set,w]of[['walk',s.tw],['run',s.trn],['sprint',s.tsp]]){if(w<.02)continue;if(!sampleSet(a,set,s.ang,s.ph,Q[2],Q[3],Q[4],Q[5]))continue;tot+=w;
      if(!any){mq.set(Q[2]);mt.set(Q[3]);any=true}else blendIn(a,mq,mt,Q[2],Q[3],w/tot)}
    if(any)blendIn(a,s.q,s.t,mq,mt,s.mv)}
  /* crouched: crouch idle, crouch walk on top */
  if(s.wc>.01&&C.idleC){sample(a,C.idleC,s.ti,Q[0],Q[1],true);if(s.mv>.01&&sampleSet(a,'crouch',s.ang,s.ph,Q[2],Q[3],Q[4],Q[5]))blendIn(a,Q[0],Q[1],Q[2],Q[3],s.mv);blendIn(a,s.q,s.t,Q[0],Q[1],s.wc)}
  /* slide: drop in, hold low while the slide lasts, get up as it ends (online players: crouched and moving fast) */
  const sliding=!dead&&!pn&&(p.slideT>0||(p.crouch&&sp>4.5&&p.ground!==false));/* straight away: holding for a possible dive made slides feel late */
  /* a dive straight out of the slide's drop: no getting-up, the drop becomes the push-off (see the lunge below) */
  if(sliding){if(s.sl<0)s.sl=0;s.sl+=dt;s.slo=-1}else if(s.sl>=0){if(pn&&!dead){s.lg=0;s.lgF=slideF(s.sl);s.slo=-1}else s.slo=0;s.sl=-1}
  if(C.slide&&(s.sl>=0||s.slo>=0)){let f,w=1;if(s.sl>=0){f=slideF(s.sl);w=Math.min(1,s.sl*16)}else{s.slo+=dt;f=SLIDE.low+s.slo*1.8;w=1-(f-SLIDE.low)/(SLIDE.up-SLIDE.low);if(w<=0){s.slo=-1;w=0}}
    if(w>0){sample(a,C.slide,f*C.slide.fps,Q[0],Q[1],false);blendIn(a,s.q,s.t,Q[0],Q[1],w)}}
  /* jumping: up while rising, loop while falling, a short landing */
  if(air){s.at+=dt;s.lt=0}else if(s.at>0){s.lt=s.at>.25?.01:0;s.at=0}else if(s.lt>0)s.lt+=dt;
  s.wa+=((air?1:0)-s.wa)*Math.min(1,dt*12);
  /* double jump: a second upward kick while already in the air (works for online players too) */
  const vy=p.vy||0;if(air&&s.at>.12&&vy-s.vy0>2.5)s.dj=0;s.vy0=vy;if(s.dj>=0){s.dj+=dt;if(!air||s.dj>.55)s.dj=-1}
  /* dash: a sudden burst of speed (or the game's own dash marker on this player) */
  if((sp-s.sp0>3.5&&sp>6)||(p.dashT!=null&&p.dashT!==s.dashT0&&T-p.dashT<.1)){s.dash=0;s.dside=Math.max(-1,Math.min(1,sd/Math.max(sp,.1)))}s.dashT0=p.dashT;s.sp0=sp;if(s.dash>=0){s.dash+=dt;if(s.dash>.35)s.dash=-1}
  if(s.wa>.01&&C.jumpLoop){if((p.vy||0)>0&&C.jumpUp)sample(a,C.jumpUp,s.at*C.jumpUp.fps,Q[0],Q[1],false);else sample(a,C.jumpLoop,s.at*C.jumpLoop.fps,Q[0],Q[1],true);blendIn(a,s.q,s.t,Q[0],Q[1],s.wa)}
  if(s.dj>=0&&C.jump2){sample(a,C.jump2,(.12+s.dj*2.1)*C.jump2.fps,Q[0],Q[1],false);blendIn(a,s.q,s.t,Q[0],Q[1],Math.min(1,s.dj*30,(.55-s.dj)*8))}
  if(s.lt>0&&C.jumpDown){const f=s.lt*C.jumpDown.fps*1.5;if(f<C.jumpDown.n-1){sample(a,C.jumpDown,f,Q[0],Q[1],false);blendIn(a,s.q,s.t,Q[0],Q[1],(1-f/(C.jumpDown.n-1))*(1-s.mv*.7))}else s.lt=0}
  /* grenade throws: any new grenade from this player starts one (same for bots and online players) */
  if(typeof nades!=='undefined'&&!dead)for(const n of nades)if(n.from===p&&!n._skt&&n.kind!=='rocket'&&n.kind!=='bolt'){n._skt=1;s.thr=0;s.thrC=pn?C.thrProne:cr?C.thrCrouch:sp>3.5?C.thrRun:C.thrStand}
  if(s.thr>=0){s.thr+=dt;const L=THR_PRE+THR_POST;if(dead||!s.thrC||s.thr>L/THR_RATE)s.thr=-1;else{const c=s.thrC;sample(a,c,(c.rel/c.fps-THR_PRE+s.thr*THR_RATE)*c.fps,Q[0],Q[1],false);
    const w=Math.min(1,s.thr*14,(L/THR_RATE-s.thr)*7);for(let j=0;j<a.nJ;j++)if(a.up[j]){const o=j*4,sg=s.q[o]*Q[0][o]+s.q[o+1]*Q[0][o+1]+s.q[o+2]*Q[0][o+2]+s.q[o+3]*Q[0][o+3]<0?-1:1;for(let e=0;e<4;e++)s.q[o+e]+=(Q[0][o+e]*sg-s.q[o+e])*w}}}
  /* reload: upper body plays the reload, stretched to this gun's reload time (cancelling a reload ends it). Crouched uses
     the crouch reload; prone uses it on the arms only. Not during a throw */
  {const r=!dead&&s.thr<0?rlOf(p):null,c=r?(cr||pn)&&C.rlCrouch?C.rlCrouch:C.rlStand:null;
    if(c&&c.ra!=null){const u=Math.min(1,Math.max(0,1-r.left/r.dur)),w=Math.min(1,(r.dur-r.left)*7,r.left*7),M=pn?a.arm:a.up;sample(a,c,c.ra+u*(c.rb-c.ra),Q[0],Q[1],false);
      for(let j=0;j<a.nJ;j++)if(M[j]){const o=j*4,sg=s.q[o]*Q[0][o]+s.q[o+1]*Q[0][o+1]+s.q[o+2]*Q[0][o+2]+s.q[o+3]*Q[0][o+3]<0?-1:1;for(let e=0;e<4;e++)s.q[o+e]+=(Q[0][o+e]*sg-s.q[o+e])*w}}}
  /* prone: stand -> kneel -> prone, then hold */
  /* dive to prone (no clip for it): straight into the lying pose, tipped head-up, flattening out by the landing.
     The game marks dives with diveT; online players: went prone while in the air and moving fast */
  const diving=pn&&(p.ground===false&&(sp>3||(p.diveT!=null&&T-p.diveT<1.2)));
  if(diving){if(s.dv<0){s.dv=0;/* launch: no fade from the crouch the first tap made */s.wp=1;s.wc=0;s.wa=0;s.dvA=DIVE.tilt}s.dv+=dt;s.pt=99}else s.dv=-1;
  s.dvA+=((diving?DIVE.tilt*Math.max(0,1-s.dv/DIVE.flat):0)-s.dvA)*Math.min(1,dt*(diving?25:10));
  /* getting up from prone (no clip for it): the go-prone clip played backwards (push up to a kneel), quickly, fading into
     whatever the legs are doing (running, sprinting, standing) */
  if(s.wasPn&&!pn&&!dead&&C.toProne){s.up=0;s.wp=0}s.wasPn=pn;
  if(s.up>=0){s.up+=dt;const u=s.up/UP.dur;if(u>=1||pn||dead)s.up=-1;else{sample(a,C.toProne,(C.toProne.n-1)*(1-Math.min(1,u*1.2)),Q[0],Q[1],false);blendIn(a,s.q,s.t,Q[0],Q[1],u<.5?1:1-(u-.5)/.5)}}
  s.pt=pn?s.pt+dt:0;
  if(C.prone){s.wp+=((pn?1:0)-s.wp)*Math.min(1,dt*14);if(s.wp>.01){const f=s.pt*DOWN_RATE*C.prone.fps,nA=C.kneel?C.kneel.n-1:0,nB=C.toProne?C.toProne.n-1:0;
    const down=!(pn&&C.kneel&&f<nA)&&!(pn&&C.toProne&&f<nA+nB);
    if(!down&&pn&&C.kneel&&f<nA)sample(a,C.kneel,f,Q[0],Q[1],false);else if(!down)sample(a,C.toProne,f-nA,Q[0],Q[1],false);else sample(a,C.prone,0,Q[0],Q[1],false);
    /* lying down: crawl forwards/backwards, shuffle round when turning on the spot */
    if(down&&pn&&!diving){const yr=s.yaw0==null?0:wrapA(p.yaw-s.yaw0)/Math.max(dt,1e-3),crawl=sp>.15,back=fw<-.3;
      s.wcr+=((crawl?1:0)-s.wcr)*k;s.wtn+=((!crawl&&Math.abs(yr)>.4?1:0)-s.wtn)*k;
      const cc=back?C.crawlB:C.crawlF;if(cc&&s.wcr>.01){s.tcr+=dt*cc.fps*Math.min(3,Math.max(.6,sp/(back?CRAWL.b:CRAWL.f)));sample(a,cc,s.tcr,Q[2],Q[3],true);blendIn(a,Q[0],Q[1],Q[2],Q[3],s.wcr)}
      const tc=yr>0?C.pTurnL:C.pTurnR;if(tc&&s.wtn>.01){s.ttn+=dt*tc.fps*Math.min(2,Math.max(.6,Math.abs(yr)/1.2));sample(a,tc,s.ttn,Q[2],Q[3],true);blendIn(a,Q[0],Q[1],Q[2],Q[3],s.wtn)}}
    blendIn(a,s.q,s.t,Q[0],Q[1],s.wp)}}
  s.yaw0=p.yaw;
  /* death: a random fall (a crouching one if they were crouched), held on the ground */
  if(dead&&a.D.length){if(s.deadT<0){s.deadT=0;s.dc=(s.wp>.5&&C.pDie)?C.pDie:(s.wc>.5&&a.DC)?a.DC:a.D[Math.floor(Math.random()*a.D.length)]}s.deadT+=dt;
    sample(a,s.dc,(s.dc.start||0)+s.deadT*s.dc.fps*(s.dc.rate||1),Q[0],Q[1],false);blendIn(a,s.q,s.t,Q[0],Q[1],Math.min(1,s.deadT*12))}else if(!dead)s.deadT=-1;
  PROF&&PROF.mark('clips');
  /* aim: pitch spread up the spine (the arms and gun follow the chest), a little more in the neck */
  const pit=dead?0:(p.pitch||0)*(pn?.45:1),sp3=[J.Spine,J.Spine1,J.Spine2];
  /* dash lean: snaps in (~60 ms), then eases back over the rest of the dash */
  const lean=s.dash>=0?(s.dash<.06?Math.sin(s.dash/.06*Math.PI/2):Math.exp(-(s.dash-.06)*9))*.5:0;
  PROF&&PROF.mark('aim');
  /* foot locking: a foot that touches down is pinned to that spot on the ground and the leg bends to keep it there, until the
     animation lifts it (or it would have to stretch too far). First a plain pass to see where the animation puts the feet. */
  /* legs, while upright on the ground. Each foot: (1) pinned where it touched down until the animation lifts it (eased in and
     out, so the knee doesn't jerk), (2) raised if any part of the boot would dip below the floor, by bending that leg; the
     body itself is no longer lifted for the feet, so it doesn't bob. Knees bend the way the animation already bends them. */
  /* drawn height: steps snap the player's height up and down, so the body eases after it (a long drop or a respawn snaps) */
  if(s.ys==null||Math.abs(p.y-s.ys)>1.2||dead!==s.wasDead)s.ys=p.y;else s.ys+=(p.y-s.ys)*(1-Math.exp(-dt*16));s.wasDead=dead;
  /* push-off: the slide's lowered pose, fading out over a moment while the dive tips the body forward from it, so going
     run -> slide drop -> dive reads as one lunge with no snap */
  if(s.lg>=0&&C.slide){s.lg+=dt;const w=1-s.lg/LUNGE;if(w<=0||dead)s.lg=-1;else{sample(a,C.slide,s.lgF*C.slide.fps,Q[0],Q[1],false);blendIn(a,s.q,s.t,Q[0],Q[1],w*w*(3-2*w))}}
  /* past IK_FAR the feet aren't pinned or fitted to steps (a centimetre or two you can't see from there): one skeleton pass, not
     two. Hysteresis so a player hovering at the edge doesn't flip back and forth */
  {const ce=typeof camE!=='undefined'&&camE,cd=ce&&p!==me&&p.x!=null?Math.hypot(p.x-ce[0],p.z-ce[2]):0;s.far=s.far?cd>IK_FAR-3:cd>IK_FAR+3;/* also far: under ~110 px tall on screen (the cheapest meshes), where feet fitted to each step can't be seen */if(p!==me&&s.lod&&(s.lod.k==='k2'||s.lod.k==='k1'||s.lod.k==='k0'))s.far=true}
  const upright=!s.far&&!dead&&!pn&&!air&&s.up<0&&s.sl<0&&s.slo<0&&s.dv<0&&p.x!=null&&!!a.leg,lockable=upright&&!LOCK_OFF&&!turnStep&&!cr&&sp<LOCK_MAX,lift0=s.lift||0,base=s.ys+lift0;let ik=null;s.upr=upright;
  if(upright){if(!s.W1)s.W1=new Float32Array(a.nJ*16);PROF&&PROF.mark('feetPre');fkAim(s.W1);PROF&&PROF.mark('fk1');const W1=s.W1,cy=Math.cos(by),sy=Math.sin(by);
    const toW=v=>[p.x+cy*v[0]+sy*v[2],base+(s.hd||0)+v[1],p.z-sy*v[0]+cy*v[2]],toM=w=>{const dx=w[0]-p.x,dz=w[2]-p.z;return[cy*dx-sy*dz,w[1]-base-(s.hd||0),sy*dx+cy*dz]};
    let hdT=0;
    /* body travel in model space; a planted foot moves backwards against it, a swinging one forwards */
    const bv=[cy*(p.vx||0)-sy*(p.vz||0),0,sy*(p.vx||0)+cy*(p.vz||0)],bs=len(bv);if(!s.pF)s.pF={};
    ik={};for(const sd of['Left','Right']){const L=a.leg[sd],F=v3(W1,J[sd+'Foot']*16),pf=s.pF[sd]||F;s.pF[sd]=F;const fv=scl(sub(F,pf),1/Math.max(dt,1e-3));
      /* lowest point of this boot in the plain pose; the floor is at -lift in model space */
      let low=1e9;const fj=J[sd+'Foot'],tj=J[sd+'ToeBase'];for(const q of a.gj){if(q.j!==fj&&q.j!==tj)continue;const m=q.m,P=q.P;for(let i=0;i<P.length;i+=4){const y=W1[m+1]*P[i]+W1[m+5]*P[i+1]+W1[m+9]*P[i+2]+W1[m+13];if(y<low)low=y}}
      /* the step under this foot (model-space height); 0 = the player's own floor */
      const fw_=toW(F),gc=(s.gc||(s.gc={}))[sd],g=gc&&Math.abs(gc.x-fw_[0])<.02&&Math.abs(gc.z-fw_[2])<.02&&Math.abs(gc.b-base)<.01?gc.g:(s.gc[sd]={x:fw_[0],z:fw_[2],b:base,g:groundAt(fw_[0],fw_[2],base+.5,base-1.1)}).g,/* the floor under this foot, asked again only once the foot moves 2 cm (a planted foot doesn't) */floorRaw=g==null?-lift0:g-base,floorM=floorRaw-(s.hd||0)+lift0*0;
      const gf=Math.max(0,Math.min(1,1-(low+lift0)/.12));/* how planted this foot is in the animation (sole near its floor) */
      let dy=(floorM+lift0)*gf;if(low+dy<floorM+.015)dy=floorM+.015-low;dy=Math.max(-.45,Math.min(.45,dy));if(gf>.5)hdT=Math.min(hdT,floorRaw+lift0);
      let T=[F[0],F[1]+dy,F[2]],lk=s.lk[sd];
      if(lockable){const down=F[1]<L.ank+.05&&(bs<.3||dot(fv,bv)/bs<.25*bs);
        if(down){if(!lk)lk=s.lk[sd]={w:toW(F),k:0};const Pn=toM(lk.w);if(Math.hypot(Pn[0]-F[0],Pn[2]-F[2])>.4)lk.drop=true;lk.k=lk.drop?lk.k-dt*7:Math.min(1,lk.k+dt*12)}
        else if(lk)lk.k-=dt*(F[1]>L.ank+.09?10:7);
        if(lk&&lk.k<=0){s.lk[sd]=lk=null}
        if(lk){const Pn=toM(lk.w),e=lk.k*lk.k*(3-2*lk.k);T[0]+=(Pn[0]-F[0])*e;T[2]+=(Pn[2]-F[2])*e}}
      else s.lk[sd]=null;
      if(Math.abs(T[0]-F[0])+Math.abs(T[1]-F[1])+Math.abs(T[2]-F[2])<1e-4)continue;
      /* knee bend direction: where the animation's knee sits off the hip-ankle line (forwards if the leg is straight) */
      const A1=v3(W1,J[sd+'UpLeg']*16),K=v3(W1,J[sd+'Leg']*16),af=sub(F,A1),m=add(A1,scl(af,dot(sub(K,A1),af)/Math.max(1e-6,dot(af,af))));let kd=sub(K,m);kd=len(kd)<.01?[0,0,-1]:nrm(kd);
      ik[sd]={T,F,K,P:add(K,scl(kd,.4))}}
    /* hips drop when a planted foot is on a lower step, so the leg can reach it */
    s.hd=(s.hd||0)+(Math.max(-.3,hdT)*STAIR_HIPS-(s.hd||0))*Math.min(1,dt*10);s.legsLow=hdT<-.02||s.hd<-.02}
  else{s.lk={Left:null,Right:null};s.hd=(s.hd||0)*(1-Math.min(1,dt*12));s.legsLow=false}
  PROF&&PROF.mark('footIK');fkAim(W,ik);PROF&&PROF.mark('fk2');
  function chestFx(W,j){if((j===J.RightArm||j===J.LeftArm)&&s.sw!=null){const u=s.sw/SWAP_T,k=u<.45?Math.sin(u/.45*Math.PI/2):u<.55?1:Math.cos((u-.55)/.45*Math.PI/2);rotAx(W,j*16,[1,0,0],-.85*k);return}
    if(j!==J.Spine2&&j!==J.Neck)return;const i=j*16;
    if(s.ml!=null&&j===J.Spine2){const u=s.ml/MELEE_T,k=u<.3?Math.sin(u/.3*Math.PI/2):1-((u-.3)/.7)**2;rotAx(W,i,[0,1,0],.55*k);rotAx(W,i,[1,0,0],-.22*k)}
    if(s.kick>.01&&j===J.Spine2)rotAx(W,i,[1,0,0],s.kick*.07);/* rocks back with the shot */
    if(s.fl!=null){const f=(s.fl<.06?s.fl/.06:Math.exp(-(s.fl-.06)*8))*(j===J.Neck?.12:.2),wx=Math.sin(s.flA),wz=Math.cos(s.flA),yw=s.by??p.yaw??0,c=Math.cos(yw),sn=Math.sin(yw),hx=c*wx-sn*wz,hz=sn*wx+c*wz,ax=nrm([-hz,0,hx]);rotAx(W,i,ax,f)}}
  function fkAim(W,ik){fk(a,W,s.q,s.t,j=>{chestFx(W,j);if(j===J.Hips&&s.dvA>.005)rotAx(W,j*16,[1,0,0],s.dvA);if(j===J.Hips&&s.dj>=0){/* double jump: a quick tuck as the thrusters kick */const u=s.dj;rotAx(W,j*16,[1,0,0],-(u<.07?u/.07:Math.exp(-(u-.07)*7))*.32)}if(j===J.Hips&&lean)rotAx(W,j*16,s.dside?[0,0,1]:[1,0,0],s.dside?-s.dside*lean:-lean*.6);else if(sp3.includes(j)){if(tw)rotAx(W,j*16,[0,1,0],tw*.3);rotAx(W,j*16,[Math.cos(tw),0,-Math.sin(tw)],pit*.26)}else if(j===J.Neck){if(tw)rotAx(W,j*16,[0,1,0],tw*.1);rotAx(W,j*16,[Math.cos(tw),0,-Math.sin(tw)],pit*.12)}
    else if(ik&&(j===J.LeftUpLeg||j===J.RightUpLeg)){const sd=j===J.LeftUpLeg?'Left':'Right',c=ik[sd];if(!c)return;const L=a.leg[sd],A=v3(W,j*16),T=c.T;
      const E=ik2(A,T,L.l1,L.l2,c.P),kn=J[sd+'Leg'],o=[a.rt[kn*3],a.rt[kn*3+1],a.rt[kn*3+2]],i=j*16;c.Tb=T;
      rotTo(W,i,[W[i]*o[0]+W[i+4]*o[1]+W[i+8]*o[2],W[i+1]*o[0]+W[i+5]*o[1]+W[i+9]*o[2],W[i+2]*o[0]+W[i+6]*o[1]+W[i+10]*o[2]],sub(E,A))}
    else if(ik&&(j===J.LeftLeg||j===J.RightLeg)){const sd=j===J.LeftLeg?'Left':'Right',c=ik[sd];if(!c||!c.Tb)return;const ft=J[sd+'Foot'],o=[a.rt[ft*3],a.rt[ft*3+1],a.rt[ft*3+2]],i=j*16;
      rotTo(W,i,[W[i]*o[0]+W[i+4]*o[1]+W[i+8]*o[2],W[i+1]*o[0]+W[i+5]*o[1]+W[i+9]*o[2],W[i+2]*o[0]+W[i+6]*o[1]+W[i+10]*o[2]],sub(c.Tb,v3(W,i)))}
    else if(ik&&(j===J.LeftFoot||j===J.RightFoot)){const sd=j===J.LeftFoot?'Left':'Right';if(!ik[sd]||!s.W1)return;/* keep the foot's own angle from the animation */for(let e=0;e<12;e++)if(e%4!==3)W[j*16+e]=s.W1[j*16+e]}})}
  let G=mul(W.subarray(J.RightHand*16,J.RightHand*16+16),a.gunO);if(s.thr>=0&&s.thr>.03&&s.thr<(THR_PRE+THR_POST)/THR_RATE-.08)G=null;if(dead&&(s.drop||s.deadT>.5))G=null;
  PROF&&PROF.mark('feet');
  /* left hand on the gun's foregrip (new weapon art only): two-bone reach from the shoulder, eased in and out, and let go
     for reloads, throws and deaths so those animations play as made */
  {const w0=p.w&&curW(p),art=w0&&!WS(w0).akimbo?gunArt(w0.id):null,want=art&&art.lg&&G&&!dead&&s.thr<0&&s.sw==null&&s.ml==null&&!rlOf(p)?1:0;s.lw=(s.lw||0)+(want-(s.lw||0))*Math.min(1,dt*(want?10:14));
    if(s.lw>.01&&G&&art&&art.lg){const M=mul(G,art.off||I4),q=art.lg,T=[M[0]*q[0]+M[4]*q[1]+M[8]*q[2]+M[12],M[1]*q[0]+M[5]*q[1]+M[9]*q[2]+M[13],M[2]*q[0]+M[6]*q[1]+M[10]*q[2]+M[14]];leftReach(W,T,s.lw)}}
  PROF&&PROF.mark('lefthand');
  /* ground guard: lift the whole body if any part (or the gun's muzzle) would go under the floor */
  /* upright, the boots look after the ground themselves; knees and thighs too while a foot reaches down a step (else the
     guard and the leg would push each other: the 'stairs' feedback loop) */
  /* upright and near, the boots look after themselves (foot fitting); otherwise (far away, crouched, prone, airborne) they count */
  const bootsOwn=s.upr;
  let lo=0;const GJ=a.gj,ll=s.legsLow,gst=s.lod&&s.lod.k&&s.lod.k[0]==='k'?12:4;/* small on screen: every third point is plenty */for(let g=0;g<GJ.length;g++){const q=GJ[g];if(bootsOwn&&(ll&&s.upr?q.leg:q.foot))continue;const m=q.m;if(W[m+13]-q.r>=lo)continue;const P=q.P;
    for(let i=0;i<P.length;i+=gst){/* point is in bind-joint space: world = W x (point) since W x IBM x bind = W x local */
      const y=W[m+1]*P[i]+W[m+5]*P[i+1]+W[m+9]*P[i+2]+W[m+13]-P[i+3];if(y<lo){lo=y;s.dipBy=q.name}}}if(G){const g=Math.min(G[13]-.03,G[13]-G[9]*.55-.02);if(g<lo){lo=g;s.dipBy='gun'}}s.dip=-lo;{/* the lift eases up over ~40 ms and settles back down over ~0.2 s, rather than jumping up and sliding down; but it
     never lets anything sit more than 1.5 cm under the floor (prone, slides and dives need the full lift at once) */const l0=s.lift||0,tg=Math.max(0,-lo);s.lift=Math.max(l0+(tg-l0)*Math.min(1,dt*(tg>l0?25:6)),tg-.015)}
  PROF&&PROF.mark('guard');
  return G}
/* left arm reach: put the left hand at T (blend k). Swings the upper arm so the elbow lands where two-bone IK puts it, then the
   forearm so the hand reaches T; everything below turns with it, keeping the animation's own wrist angle */
function rotFT(a,b){a=nrm(a);b=nrm(b);const c=dot(a,b);let x=crs(a,b);const sn=len(x);if(sn<1e-6)return null;x=scl(x,1/sn);const an=Math.atan2(sn,c),C=Math.cos(an),S_=Math.sin(an),t=1-C,[X,Y,Z]=x;
  return[t*X*X+C,t*X*Y+S_*Z,t*X*Z-S_*Y,t*X*Y-S_*Z,t*Y*Y+C,t*Y*Z+S_*X,t*X*Z+S_*Y,t*Y*Z-S_*X,t*Z*Z+C]}
function rotJ(W,i,R,pv){for(let c=0;c<3;c++){const a0=W[i+c*4],a1=W[i+c*4+1],a2=W[i+c*4+2];W[i+c*4]=R[0]*a0+R[3]*a1+R[6]*a2;W[i+c*4+1]=R[1]*a0+R[4]*a1+R[7]*a2;W[i+c*4+2]=R[2]*a0+R[5]*a1+R[8]*a2}
  const p=[W[i+12]-pv[0],W[i+13]-pv[1],W[i+14]-pv[2]];W[i+12]=pv[0]+R[0]*p[0]+R[3]*p[1]+R[6]*p[2];W[i+13]=pv[1]+R[1]*p[0]+R[4]*p[1]+R[7]*p[2];W[i+14]=pv[2]+R[2]*p[0]+R[5]*p[1]+R[8]*p[2]}
const LCHAIN=['LeftArm','LeftForeArm','LeftHand'];
function leftReach(W,T,k){const a=leftReach.a;if(!a)return;const J=a.J,iA=J.LeftArm*16,iF=J.LeftForeArm*16,iH=J.LeftHand*16;if(J.LeftArm==null)return;
  const A=v3(W,iA),E0=v3(W,iF),H0=v3(W,iH),l1=len(sub(E0,A)),l2=len(sub(H0,E0)),Tk=add(H0,scl(sub(T,H0),k));
  const E=ik2(A,Tk,l1,l2,add(E0,[0,-.12,0]));let R=rotFT(sub(E0,A),sub(E,A));if(R)for(const n of LCHAIN)rotJ(W,J[n]*16,R,A);
  const F=v3(W,iF),H=v3(W,iH);R=rotFT(sub(H,F),sub(Tk,F));if(R)for(const n of LCHAIN.slice(1))rotJ(W,J[n]*16,R,F)}
/* bend the mesh: 4 influences per vertex, positions and normals into the vertex buffer */
function skin(a,s){const nJ=a.nJ,S=s.S,W=s.W,ib=a.ibm;for(let j=0;j<nJ;j++)mulTo(S,j*16,W,j*16,ib,j*16);
  const P=a.pos,N=a.nrm,JI=a.ji,JW=a.jw,d=s.d,V=a.V;
  for(let v=0;v<V;v++){const px=P[v*3],py=P[v*3+1],pz=P[v*3+2],nx=N[v*3],ny=N[v*3+1],nz=N[v*3+2];let ox=0,oy=0,oz=0,mx=0,my=0,mz=0;
    for(let k=0;k<4;k++){const w=JW[v*4+k];if(!w)continue;const ww=w/255,m=JI[v*4+k]*16;
      ox+=ww*(S[m]*px+S[m+4]*py+S[m+8]*pz+S[m+12]);oy+=ww*(S[m+1]*px+S[m+5]*py+S[m+9]*pz+S[m+13]);oz+=ww*(S[m+2]*px+S[m+6]*py+S[m+10]*pz+S[m+14]);
      mx+=ww*(S[m]*nx+S[m+4]*ny+S[m+8]*nz);my+=ww*(S[m+1]*nx+S[m+5]*ny+S[m+9]*nz);mz+=ww*(S[m+2]*nx+S[m+6]*ny+S[m+10]*nz)}
    const o=v*10;d[o]=ox;d[o+1]=oy;d[o+2]=oz;d[o+3]=mx;d[o+4]=my;d[o+5]=mz}
  gl.bindBuffer(gl.ARRAY_BUFFER,s.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,d)}
/* bone matrices for the shader: joint world x inverse bind, as three rows each */
function bones(a,s){const S=s.S,B=s.B;for(let j=0;j<a.nJ;j++){mulTo(S,j*16,s.W,j*16,a.ibm,j*16);const o=j*16,b=j*12;
  B[b]=S[o];B[b+1]=S[o+4];B[b+2]=S[o+8];B[b+3]=S[o+12];B[b+4]=S[o+1];B[b+5]=S[o+5];B[b+6]=S[o+9];B[b+7]=S[o+13];B[b+8]=S[o+2];B[b+9]=S[o+6];B[b+10]=S[o+10];B[b+11]=S[o+14]}}
let ANIM_FULL=false,ANIM_EVERY=0;/* ANIM_EVERY: dev, SKC.animEvery = n poses everyone every n frames (timing) *//* dev: SKC.animFull = true poses everyone every frame */
function lerpM(A,B,u){const M=new Float32Array(16);for(let i=0;i<16;i++)M[i]=A[i]+(B[i]-A[i])*u;return M}
let DEVPART=0;/* dev: SKC.part = 1 skips the body draw, 2 skips the gun and thrusters (to time each) */
function drawGPU(a,s){if(!U.uB||!U.uSkin||DEVPART===1)return;gl.uniform4fv(U.uB,s.BU||s.B);gl.uniform1f(U.uSkin,1);gl.bindBuffer(gl.ARRAY_BUFFER,a.jb);gl.enableVertexAttribArray(AJ);gl.enableVertexAttribArray(AW);
  gl.vertexAttribPointer(AJ,4,gl.UNSIGNED_BYTE,false,8,0);gl.vertexAttribPointer(AW,4,gl.UNSIGNED_BYTE,true,8,4);drawIdx(a.vb,a);gl.disableVertexAttribArray(AJ);gl.disableVertexAttribArray(AW);gl.uniform1f(U.uSkin,0)}
function drawIdx(vb,a){gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.vertexAttribPointer(A.P,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(A.N,3,gl.FLOAT,false,40,12);
  gl.vertexAttribPointer(A.C,3,gl.FLOAT,false,40,24);gl.vertexAttribPointer(A.M,1,gl.FLOAT,false,40,36);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,a.ib);gl.drawElements(gl.TRIANGLES,a.n,gl.UNSIGNED_SHORT,0)}
/* team-colour arm bands round each upper arm */
let BAND=null;
function bandM(Mw,s,sd){const A=v3(s.W,s.a.J[sd+'Arm']*16),E=v3(s.W,s.a.J[sd+'ForeArm']*16),y=nrm(sub(E,A)),p=add(A,scl(sub(E,A),.42));
  let x=nrm(crs(y,[0,0,1]));if(!isFinite(x[0]))x=[1,0,0];const z=crs(x,y);return mul(Mw,new Float32Array([...x,0,...y,0,...z,0,...p,1]))}
/* walls: a body lying down (prone, diving, dead) is long, but the player is a thin upright cylinder to the movement code, so
   the head or feet can end up inside a wall. The drawn body is slid along its own length (up to 0.9 m) until its head,
   hands, feet and gun muzzle are clear. Returns the shift along the facing direction (metres, + forwards). */
const WALL_PTS=['Head','LeftHand','RightHand','LeftToeBase','RightToeBase','LeftLeg','RightLeg','Hips'];
let WALL_OFF=false,LOCK_OFF=false;/* dev switch for before/after checks */
function wallShift(p,a,s,G,yaw,lift){if(WALL_OFF||typeof COLL==='undefined'||typeof cgRect!=='function')return 0;const J=a.J,W=s.W,cy=Math.cos(yaw),sy=Math.sin(yaw),fx=-sy,fz=-cy;
  const pts=[];for(const n of WALL_PTS)if(J[n]!=null)pts.push(v3(W,J[n]*16));if(J.Head!=null){const h=v3(W,J.Head*16);pts.push([h[0],h[1],h[2]-.14])}
  if(G)pts.push([G[12]-G[8]*.6,G[13]-G[9]*.6,G[14]-G[10]*.6]);
  const wp=pts.map(v=>[p.x+cy*v[0]+sy*v[2],p.y+lift+v[1],p.z-sy*v[0]+cy*v[2]]);
  const R=1.9,ids=cgRect(p.x-R,p.x+R,p.z-R,p.z+R,[]),bx=ids.map(k=>COLL[k]).filter(b=>!b.stair);
  const hits=d=>{let n=0;for(const q of wp){const x=q[0]+fx*d,z=q[2]+fz*d,y=q[1];for(const b of bx)if(x>b.x0+.02&&x<b.x1-.02&&z>b.z0+.02&&z<b.z1-.02&&y>b.y0+.02&&y<b.y1-.02){n++;break}}return n};
  if(!hits(0))return 0;let best=0,bn=1e9;for(let k=1;k<=9;k++)for(const d of[-k*.1,k*.1]){const n=hits(d);if(n<bn){bn=n;best=d}if(!n)return d}return bn<hits(0)?best:0}
/* ---- exo-suit thrusters firing: double jumps and dashes. The game marks the player's own (djT, dashT); bots and online players are
   spotted from their movement (a second upward kick in the air, a sudden sideways burst). Blue-white ion exhaust: glowing
   nozzles and jet cores on the suit, particles from the game's particle system, and a faint edge flash in first person. */
const THR={jump:.3,dash:.24,col:[1.5,2.1,3],core:[2.4,2.7,3],len:[.48,.3]/* flame length: back pods, calf vents (m) */,glow:[1.1,1.2,1.4]/* flame brightness */};
const TH=new WeakMap();let thrFlashEl=null,thrFlash=0,thrPrevT=null;
function thrOf(p){let t=TH.get(p);if(!t){t={djT:p.djT,dashT:p.dashT,pvx:p.vx||0,pvz:p.vz||0,pvy:p.vy||0,air:0,fire:null,sp:[]};TH.set(p,t)}return t}
function thrFire(p,t,kind,dir){t.fire={t0:T,kind,dir,dur:THR[kind]};if(p===me&&!(typeof SKC!=='undefined'&&streakView&&streakView()))thrFlash=1}
function thrTick(){if(!on||typeof players==='undefined')return;const now=performance.now(),dt=thrPrevT==null?0:Math.min(.1,(now-thrPrevT)/1000);thrPrevT=now;
  for(const p of players){if(!p||p.dead){if(p)TH.delete(p);continue}const t=thrOf(p),vx=p.vx||0,vz=p.vz||0,vy=p.vy||0;t.air=p.ground===false?t.air+dt:0;
    if(p.djT!=null&&p.djT!==t.djT)thrFire(p,t,'jump',null);
    else if(p.djT==null&&t.air>.12&&vy-t.pvy>2.5)thrFire(p,t,'jump',null);
    const dvx=vx-t.pvx,dvz=vz-t.pvz,dv=Math.hypot(dvx,dvz);
    if(p.dashT!=null&&p.dashT!==t.dashT){if(dv>.5)thrFire(p,t,'dash',[dvx/dv,dvz/dv])}
    else if(p.dashT==null&&dv>3.5&&Math.hypot(vx,vz)>5.5)thrFire(p,t,'dash',[dvx/dv,dvz/dv]);
    t.djT=p.djT;t.dashT=p.dashT;t.pvx=vx;t.pvz=vz;t.pvy=vy;
    if(t.fire&&T-t.fire.t0>t.fire.dur)t.fire=null;if(t.fire)thrEmit(p,t,dt);
    if(t.sp.length){const k=Math.max(0,1-dt*4);for(const q of t.sp){q.p[0]+=q.v[0]*dt;q.p[1]+=q.v[1]*dt;q.p[2]+=q.v[2]*dt;q.v[0]*=k;q.v[1]*=k;q.v[2]*=k;q.t-=dt}t.sp=t.sp.filter(q=>q.t>0)}}
  /* first-person flash at the screen edges */
  if(thrFlash>0){if(!thrFlashEl){thrFlashEl=document.createElement('div');thrFlashEl.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse at 50% 55%,rgba(0,0,0,0) 55%,rgba(110,190,255,.55) 100%);opacity:0';document.body.appendChild(thrFlashEl)}
    thrFlash=Math.max(0,thrFlash-dt/.28);thrFlashEl.style.opacity=(thrFlash*THR_FP).toFixed(3)}else if(thrFlashEl&&thrFlashEl.style.opacity!=='0')thrFlashEl.style.opacity='0'}
/* hitboxes on the skeleton: capsules down each bone from the pose this player was last drawn in (within the last few
   frames). Head, torso, upper and lower arms, thighs and shins. undefined = no recent pose, use the old boxes */
const HBX=[['Hips','Neck',.17,0],['Spine2','Neck',.19,0],['LeftArm','LeftForeArm',.065,0],['LeftForeArm','LeftHand',.055,0],['RightArm','RightForeArm',.065,0],['RightForeArm','RightHand',.055,0],
  ['LeftUpLeg','LeftLeg',.085,2],['LeftLeg','LeftFoot',.065,2],['RightUpLeg','RightLeg',.085,2],['RightLeg','RightFoot',.065,2]];
function rayCap(o,d,A,B,r,maxT){/* nearest t>=0 where the ray o+t*d (d unit) meets the capsule A-B of radius r */
  const ba=sub(B,A),oa=sub(o,A),baba=dot(ba,ba),bard=dot(ba,d),baoa=dot(ba,oa),rdoa=dot(d,oa),oaoa=dot(oa,oa);
  const a_=baba-bard*bard;let b_=baba*rdoa-baoa*bard,c_=baba*oaoa-baoa*baoa-r*r*baba,h=b_*b_-a_*c_;let best=-1;
  if(h>=0&&a_>1e-9){const t=(-b_-Math.sqrt(h))/a_,y=baoa+t*bard;if(y>0&&y<baba&&t>=0)best=t}
  for(const C of[A,B]){const oc=sub(o,C),b2=dot(oc,d),c2=dot(oc,oc)-r*r,h2=b2*b2-c2;if(h2>=0){const t=-b2-Math.sqrt(h2);if(t>=0&&(best<0||t<best))best=t}}
  return best>=0&&best<=maxT?best:-1}
/* HB_GEN: how much fatter than the body the capsules are (1 = tight to the model). 1.7 with a .19 head is about 60-77% of the old boxes (body and head) */
let HB_GEN=1.9,HEAD_R=.21;/* head capsule radius (not scaled by HB_GEN) */
function hitTest(o,d,q,maxT){if(!on)return undefined;const s=ST.get(q);if(!s||!s.W||!s.Mw||s.hf==null||SKF-s.hf>3)return undefined;const a=s.a,J=a.J,M=s.Mw,W=s.W;
  const wp=n=>{const i=J[n]*16,x=W[i+12],y=W[i+13],z=W[i+14];return[M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]]};
  const dl=Math.hypot(d[0],d[1],d[2])||1,du=[d[0]/dl,d[1]/dl,d[2]/dl],mt=maxT*dl;let best=null;
  const Hd=wp('Head'),Nk=wp('Neck'),up=nrm(sub(Hd,Nk)),top=add(Hd,scl(up,.17));
  let head=null;{const t=rayCap(o,du,add(Hd,scl(up,.01)),top,HEAD_R,mt);if(t>=0)head={t:t/dl,h:true,leg:false}}
  for(const[a0,b0,r,kind]of HBX){if(J[a0]==null||J[b0]==null)continue;const t=rayCap(o,du,wp(a0),wp(b0),r*HB_GEN,mt);if(t>=0&&(!best||t/dl<best.t))best={t:t/dl,h:false,leg:kind===2}}
  /* the head wins any shot that touches it (the widened chest overlaps it), unless the body is clearly in front */
  if(head&&(!best||head.t<best.t+.3/dl))return head;return best}
let FLASH_T=.05;const SWAP_T=.45,MELEE_T=.42;/* muzzle flash length (s) */
let THR_FP=.35,TEX5=null;/* which colour sheet is on the characters' texture unit (CHU) right now */
/* how far through a reload a player is: your own and local bots from the gun itself, online players from what they send */
function rlOf(p){if(p.remote){if(!(p.rlLeft>0))return null;const left=p.rlLeft-(T-p.rlAt);return left>0&&p.rlDur>0?{left,dur:p.rlDur}:null}
  if(!p.w||typeof curW!=='function')return null;let c=null;try{c=curW(p)}catch(e){}if(!c||!(c.rl>0))return null;const W=WS(c);return W&&W.rl>0?{left:c.rl,dur:W.rl}:null}/* first-person flash strength (0 = off) */
/* burst strength over its life: quick attack, short hold, fade */
/* ignition: flares past full almost at once (a bang), settles, then dies away */
const thrI=f=>{const u=(T-f.t0)/f.dur;return u<.06?u/.06*1.6:u<.2?1.6-(u-.06)/.14*.6:u<.4?1:Math.max(0,1-(u-.4)/.6)};
/* nozzle positions and exhaust directions in the world: from the drawn suit when there is one, else (your own body in first
   person) roughly where the back and calves are */
function thrNozzles(p){const st=ST.get(p),a=AS.vet;const out=[];
  if(st&&st.Mw&&a&&a.thr&&st.f>=SKF-2){for(const n of a.thr){const M=mul(st.Mw,mul(st.W.subarray(n.j*16,n.j*16+16),n.O));const Y=[M[4],M[5],M[6]],L=len(Y)||1;
    out.push({pos:[M[12]-Y[0]/L*.06,M[13]-Y[1]/L*.06,M[14]-Y[2]/L*.06],ex:[-Y[0]/L,-Y[1]/L,-Y[2]/L],M,kind:n.kind,side:n.side})}return out}
  const cy=Math.cos(p.yaw||0),sy=Math.sin(p.yaw||0),bx=sy,bz=cy,rx=cy,rz=-sy;
  for(const sx of[-1,1])out.push({pos:[p.x+bx*.22+rx*sx*.11,p.y+1.45,p.z+bz*.22+rz*sx*.11],ex:nrm([rx*sx*.15+bx*.35,-1,rz*sx*.15+bz*.35]),kind:'pod'});
  for(const sx of[-1,1])out.push({pos:[p.x+rx*sx*.16+bx*.05,p.y+.38,p.z+rz*sx*.16+bz*.05],ex:nrm([rx*sx*.75+bx*.3,-.55,rz*sx*.75+bz*.3]),kind:'vent',side:sx});return out}
let THR_SPARKS=false;/* the flying streaks were too busy; the flame carries it */
function thrEmit(p,t,dt){const f=t.fire,I=thrI(f);if(I<=0||!THR_SPARKS)return;const n=S.gfx==='low'?(Math.random()<.5?1:0):S.gfx==='medium'?1:2,pv=[p.vx||0,p.vy||0,p.vz||0];
  for(const z of thrNozzles(p)){/* jumps blast down from everything; dashes push out of the side away from the dash */
    let ex=z.ex;if(f.kind==='dash'&&f.dir){ex=nrm([-f.dir[0]*.85+ex[0]*.3,ex[1]*.35-.1,-f.dir[1]*.85+ex[2]*.3])}
    for(let i=0;i<n;i++){const sp=R(5,10)*I,life=R(.09,.2);if(t.sp.length>48)t.sp.shift();/* each spark is a draw: keep it cheap */
      t.sp.push({p:[z.pos[0]+R(-.02,.02),z.pos[1]+R(-.02,.02),z.pos[2]+R(-.02,.02)],v:[ex[0]*sp+pv[0]*.6+R(-.5,.5),ex[1]*sp+pv[1]*.12+R(-.5,.5),ex[2]*sp+pv[2]*.6+R(-.5,.5)],t:life,life,hot:i===0})}}}
/* the hardware, plus glowing nozzles and jet cores while firing */
let THR_MESH=null,THR_LO=null,THR_SEG=16;
/* the thrusters' meshes (built once): smooth for close up, 6 sides for smaller players; raw: their vertex lists, for baking into the
   merged body meshes (thrBake) */
function thrBuild(){
  if(!THR_MESH){const build=()=>{const DARK=[.15,.165,.19],MID=[.26,.28,.31],RIM=[.36,.38,.42];
    /* turned parts: a profile of [y, radius, colour] points spun round the thruster's axis (Y), smooth-shaded.
       Thrust axis is -Y; the body is on the -Z side */
    const lathe=(arr,P,seg=THR_SEG,inside=false)=>{for(let k=0;k<P.length-1;k++){const[y0,r0,c0]=P[k],[y1,r1,c1]=P[k+1],dy=y1-y0,dr=r1-r0,L=Math.hypot(dy,dr)||1,sg=inside?-1:1,nr=-dy/L*sg,ny=dr/L*sg;/* profiles run top to bottom: this is the outward side */
      for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2,V=(y,r,a,c)=>{const ca=Math.cos(a),sa=Math.sin(a);arr.push(ca*r,y,sa*r,ca*nr,ny,sa*nr,c[0],c[1],c[2],0)};
        if(inside){V(y0,r0,a0,c0);V(y1,r1,a1,c1);V(y1,r1,a0,c1);V(y0,r0,a0,c0);V(y0,r0,a1,c0);V(y1,r1,a1,c1)}
        else{V(y0,r0,a0,c0);V(y1,r1,a0,c1);V(y1,r1,a1,c1);V(y0,r0,a0,c0);V(y1,r1,a1,c1);V(y0,r0,a1,c0)}}}};
    const disc=(arr,y,r,c,seg=THR_SEG)=>{for(let i=0;i<seg;i++){const a0=i/seg*Math.PI*2,a1=(i+1)/seg*Math.PI*2;arr.push(0,y,0,0,-1,0,c[0],c[1],c[2],0,Math.cos(a1)*r,y,Math.sin(a1)*r,0,-1,0,c[0],c[1],c[2],0,Math.cos(a0)*r,y,Math.sin(a0)*r,0,-1,0,c[0],c[1],c[2],0)}};
    const DK=[.12,.13,.15],GM=[.24,.26,.29],ST=[.42,.44,.48],HOT=[.3,.24,.2];/* dark shell, gunmetal, bright steel edges, heat-tinted nozzle */
    /* one thruster, scaled by k: mounting plate and two struts against the body, domed cylinder with cooling fins,
       a steel collar, then a flared bell (outside and its darker throat) */
    const unit=(k)=>{const a=[],S=v=>v*k;
      box(a,0,S(-.1),S(-.041),S(.07),S(.15),S(.01),GM);box(a,0,S(.03),S(-.041),S(.05),S(.012),S(.012),ST);box(a,0,S(-.105),S(-.041),S(.05),S(.012),S(.012),ST);
      for(const x of[-.021,.021])box(a,S(x),S(-.075),S(-.033),S(.012),S(.095),S(.018),DK);
      const R=S(.03),fin=S(.036);
      lathe(a,[[S(.055),0,GM],[S(.052),S(.014),GM],[S(.045),S(.025),GM],[S(.035),R,GM],[S(.01),R,DK],
        [S(.01),fin,ST],[S(.003),fin,DK],[S(.003),R,DK],[S(-.012),R,DK],[S(-.012),fin,ST],[S(-.019),fin,DK],[S(-.019),R,DK],[S(-.034),R,DK],[S(-.034),fin,ST],[S(-.041),fin,DK],[S(-.041),R,DK],
        [S(-.07),R,DK],[S(-.072),S(.034),ST],[S(-.082),S(.034),ST],[S(-.084),S(.024),GM],[S(-.09),S(.02),GM],[S(-.13),S(.034),HOT],[S(-.134),S(.035),ST]]);
      lathe(a,[[S(-.134),S(.032),HOT],[S(-.094),S(.017),DK]],16,true);
      return a};
    const pod=unit(1),vent=unit(.68);
    const noz=[];disc(noz,-.096,.017,[1,1,1]);const vnoz=[];disc(vnoz,-.096*.68,.017*.68,[1,1,1]);
    const core=[];box(core,0,-1,0,1,1,1,[1,1,1]);
    /* flame: a tapered cone along -Y (0 at the nozzle to -1 at the tip), a slight bulge just past the nozzle; colour runs
       white-hot at the nozzle to deep blue at the tip */
    const fl=[],SEG=10,ring=[[0,.55,[.95,1,1.05]],[-.2,1,[.55,.75,1.1]],[-.55,.6,[.18,.32,.75]],[-1,0,[0,0,0]]];/* drawn added onto the scene: black at the tip = fades to nothing */
    const vtx=(y,r,a,c)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;fl.push(x,y,z,Math.cos(a),.3,Math.sin(a),c[0],c[1],c[2],0)};
    for(let k=0;k<ring.length-1;k++)for(let i=0;i<SEG;i++){const a0=i/SEG*Math.PI*2,a1=(i+1)/SEG*Math.PI*2,[y0,r0,c0]=ring[k],[y1,r1,c1]=ring[k+1];
      vtx(y0,r0,a0,c0);vtx(y1,r1,a0,c1);vtx(y1,r1,a1,c1);vtx(y0,r0,a0,c0);vtx(y1,r1,a1,c1);vtx(y0,r0,a1,c0)}
    for(let i=0;i<SEG;i++){const a0=i/SEG*Math.PI*2,a1=(i+1)/SEG*Math.PI*2;vtx(0,0,0,[.95,1,1.05]);vtx(0,.55,a1,[.95,1,1.05]);vtx(0,.55,a0,[.95,1,1.05])}
    return {pod:mkVBO(pod),noz:mkVBO(noz),core:mkVBO(core),vent:mkVBO(vent),vnoz:mkVBO(vnoz),flame:mkVBO(fl),raw:{pod,noz,vent,vnoz}}};
    /* two builds: smooth (16 sides) for close up, 6 sides for anyone under ~400 px tall (they're a few dozen pixels there) */THR_SEG=16;THR_MESH=build();THR_SEG=6;THR_LO=build();THR_SEG=16}}
/* the thrusters as part of a merged body mesh (6-sided version): each vertex taken to the skeleton's rest pose on the thruster's
   bone (rest-pose bone = inverse of its inverse bind matrix), so bending the mesh carries it exactly where thrDraw would draw it.
   Saves several draws per player; only a firing thruster's flame is drawn on its own */
function thrBake(a){thrBuild();const R=THR_LO.raw,P=[],N=[],Cc=[],J=[];
  for(const n of a.thr){const M=mul(inv4(a.ibm.subarray(n.j*16,n.j*16+16)),n.O),g=.3;
    for(const[arr,t]of[[n.kind==='pod'?R.pod:R.vent,[1,1,1]],[n.kind==='pod'?R.noz:R.vnoz,[.45*g,.75*g,1.1*g]]])
      for(let i=0;i<arr.length;i+=10){const x=arr[i],y=arr[i+1],z=arr[i+2],nx=arr[i+3],ny=arr[i+4],nz=arr[i+5];
        P.push(M[0]*x+M[4]*y+M[8]*z+M[12],M[1]*x+M[5]*y+M[9]*z+M[13],M[2]*x+M[6]*y+M[10]*z+M[14]);
        const qx=M[0]*nx+M[4]*ny+M[8]*nz,qy=M[1]*nx+M[5]*ny+M[9]*nz,qz=M[2]*nx+M[6]*ny+M[10]*nz,L=Math.hypot(qx,qy,qz)||1;N.push(qx/L,qy/L,qz/L);
        Cc.push(arr[i+6]*t[0],arr[i+7]*t[1],arr[i+8]*t[2]);J.push(n.j)}}
  return {n:J.length,pos:new Float32Array(P),nrm:new Float32Array(N),cc:new Float32Array(Cc),j:new Uint8Array(J)}}
function thrDraw(p,s,Mw){const a=s.a;if(!a.thr||!a.thr.length)return;s.Mw=Mw;
  thrBuild();
  const t=TH.get(p),f=t&&t.fire,I=f?thrI(f):0,W1=s.W,flames=[],shadowPass=typeof FX!=='undefined'&&FX.dU&&U.uM===FX.dU.uM;
    /* with the standard frame, shadows come from the body mesh (k2 has the thrusters baked in, k1 for small players goes without);
     on screen, the c5 and k2 meshes have them baked in, and the two smallest levels show them only while firing */
  const lk=s.lod&&s.lod.k,frame=exoOf(p)==='frame',baked=frame&&!!(lk&&MERGED[lk]&&s.lod.thr);
  if(frame&&shadowPass)return;if(I<=.02&&(baked||(p!==me&&(lk==='k1'||lk==='k0'))))return;
  const TM=p===me||!lk||lk==='h'?THR_MESH:THR_LO;
  for(const n of a.thr){const M=mul(Mw,mul(W1.subarray(n.j*16,n.j*16+16),n.O));if(!baked){gl.uniformMatrix4fv(U.uM,false,M);gl.uniform3fv(U.uTint,[1,1,1]);
    draw(n.kind==='pod'?TM.pod:TM.vent);
    /* nozzle: a dim blue glow at rest, bright while firing */
    const g=.3+I*1.5;gl.uniform3fv(U.uTint,[.45*g,.75*g,1.1*g]);draw(n.kind==='pod'?TM.noz:TM.vnoz)}/* baked: the body mesh has them (the nozzles at their resting glow) */
    if(I>.02&&!shadowPass){/* see-through blue flame, added onto the scene (like real exhaust): a longer faint outer flame and a short
         bright core, flickering a little in length. Not in the shadow pass */
      const ph=n.j*1.7+(n.side||0)*2.3,fk=1+.1*Math.sin(T*47+ph)+.06*Math.sin(T*83+ph*2),pod=n.kind==='pod',L=(pod?THR.len[0]:THR.len[1])*I*fk,w=(pod?.04:.028)*(.8+.2*I),o=pod?-.134:-.134*.68;
      flames.push([M,o,w,L,I])}}
  if(flames.length){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
    for(const[M,o,w,L,I]of flames){const B=mul(M,modelM(0,o,0,0,0));
      gl.uniformMatrix4fv(U.uM,false,mul(B,new Float32Array([w*1.25,0,0,0,0,L,0,0,0,0,w*1.25,0,0,0,0,1])));gl.uniform3fv(U.uTint,THR.glow.map(v=>v*.55*I));draw(THR_MESH.flame);
      gl.uniformMatrix4fv(U.uM,false,mul(B,new Float32Array([w*.6,0,0,0,0,L*.45,0,0,0,0,w*.6,0,0,0,0,1])));gl.uniform3fv(U.uTint,THR.glow.map(v=>v*I));draw(THR_MESH.flame)}
    gl.depthMask(true);gl.disable(gl.BLEND)}
  /* exhaust sparks: thin glowing streaks stretched along their travel, fading out */
  if(t&&t.sp.length)for(const q of t.sp){const sp=len(q.v);if(sp<.05)continue;const y=scl(q.v,-1/sp),ref=Math.abs(y[1])<.9?[0,1,0]:[1,0,0],x=nrm(crs(y,ref)),z=crs(x,y),k=q.t/q.life,L=Math.min(.3,Math.max(.04,sp*.03)),w=q.hot?.011:.016;
    gl.uniformMatrix4fv(U.uM,false,new Float32Array([x[0]*w,x[1]*w,x[2]*w,0,y[0]*L,y[1]*L,y[2]*L,0,z[0]*w,z[1]*w,z[2]*w,0,q.p[0],q.p[1],q.p[2],1]));
    gl.uniform3fv(U.uTint,(q.hot?THR.core:THR.col).map(v=>v*(.35+.65*k)));draw(THR_MESH.core)}}
/* draws operator p if it has a skinned model; returns false to fall back to the box-built one */
/* skins: recoloured atlases of the same model (chars/<file>_<t>.jpg). A player's equipped skin shows in every mode;
   anyone without one wears their team's default (team two: Dune), and free-for-all defaults to Urban Grey.
   Textures load the first time a skin is seen; Dune loads with the model so team colours are never late */
/* skins: the fabric recoloured in the shader with a 3-stop palette (dark, mid, light) and a curve, so every skin shares the
   one colour sheet: nothing extra to download or hold in memory, and team colours are never late.
   urban and dune are the two teams' defaults: never pickable, and ignored if anyone sends them */
const C255=v=>v.map(x=>x/255);
const SKINS={urban:{n:'Urban Grey',team:1},dune:{n:'Dune',team:1,p:[[22,40,62],[57,94,127],[92,148,192]].map(c=>C255(c.reverse())),g:.85},
  woodland:{n:'Woodland',r:'Common',p:[[26,30,18],[54,62,36],[98,94,66]].map(C255),g:.8},arctic:{n:'Arctic',r:'Common',p:[[104,110,120],[160,167,178],[206,211,219]].map(C255),g:.9},
  night:{n:'Night Ops',r:'Common',p:[[10,11,13],[30,32,36],[62,65,72]].map(C255),g:.9},
  /* Uncommon: their own pattern sheet (pat), coloured by p. Sheets from tools/chars/build_patterns.py */
  tiger:{n:'Tiger Stripe',r:'Uncommon',pat:'tiger',p:[[20,23,14],[56,64,34],[108,100,68]].map(C255),g:1,d:'Jungle stripes in olive and bark brown.'},
  digital:{n:'Digital Slate',r:'Uncommon',pat:'digital',p:[[34,40,50],[78,90,106],[140,150,164]].map(C255),g:1,d:'Blocky pixel camo in cold blue-grey.'},
  rust:{n:'Rust Yard',r:'Uncommon',pat:'rust',p:[[48,26,14],[122,64,30],[180,146,108]].map(C255),g:1,d:'Faded orange fatigues stained with grease and port grime.'},
  blood:{n:'Bloodline',r:'Uncommon',pat:'blood',p:[[12,12,14],[40,30,32],[120,18,22]].map(C255),g:1,d:'Black fatigues with blood-red panels.'},
  /* Rare: full skin sheets (rgb): shade, grime, and a paint mask in bc that can glow (be) and shine (bs). tools/chars/build_patterns.py */
  worn:{n:'Battle Worn',r:'Rare',pat:'worn',rgb:1,p:[[30,30,22],[74,72,52],[128,120,92]].map(C255),g:1,bc:C255([74,58,38]),be:0,bs:0,d:'Mud, scuffs and scorch marks from too many fights.'},
  chrome:{n:'Chrome Ops',r:'Rare',pat:'chrome',rgb:1,p:[[16,17,20],[38,40,46],[78,82,90]].map(C255),g:1,bc:C255([92,96,104]),be:0,bs:1,d:'Charcoal fatigues with polished chrome plates.'},
  neon:{n:'Neon Runner',r:'Rare',pat:'neon',rgb:1,p:[[6,7,9],[16,18,22],[34,38,44]].map(C255),g:1,bc:C255([40,225,255]),be:1.6,bs:.3,d:'Black suit with glowing cyan piping. Hard to miss.'},
  hazard:{n:'Hazard',r:'Rare',pat:'hazard',rgb:1,p:[[22,24,28],[50,54,60],[92,96,104]].map(C255),g:1,bc:C255([240,188,24]),be:0,bs:.15,d:'Industrial yellow-and-black chevrons on every plate.'}};
SKINS.woodland.d='Classic green and brown woodland camo.';SKINS.arctic.d='Snow and ice greys.';SKINS.night.d='Near-black fatigues for dark maps.';
/* the Armoury's teasers: shown locked until they're built (loot crates later). Not wearable, never sent online */
const SKIN_SOON=[['riot','Riot Cop','Epic'],['hazmat','Hazmat','Epic'],['ghillie','Ghillie','Epic'],['diver','Diver','Epic'],
  ['knight','Knight','Legendary'],['clown','Clown','Legendary'],['phantom','Phantom','Legendary'],['molten','Molten','Legendary']].map(([id,n,r])=>({id,n,r,soon:true}));
const SKIN_IDS=Object.keys(SKINS).filter(k=>!SKINS[k].team);
/* the skin this player wears: a random favourite (picked each match), or the one picked for their team, or the one for both teams.
   '' = Default (team colours) */
let RSK=null;
function mySkin(){const ok=k=>!!k&&SKIN_IDS.includes(k);if(typeof S==='undefined')return '';if(S.skinRand&&RSK)return RSK==='-'?'':ok(RSK)?RSK:'';
  const tm=typeof MODE!=='undefined'&&MODE&&MODE.team&&typeof me!=='undefined'&&me?me.team:null;
  if(tm!=null&&S.skinT&&S.skinT[tm]!=null)return ok(S.skinT[tm])?S.skinT[tm]:'';return ok(S.skin)?S.skin:''}
function rollSkin(){const f=(typeof S!=='undefined'&&S.skinFav||[]).filter(k=>k==='default'||SKIN_IDS.includes(k));RSK=f.length?f[Math.floor(Math.random()*f.length)]:null;if(RSK==='default')RSK='-'}
/* pattern sheets, loaded the first time anyone wears that skin */
const PAT={};
function patTex(id){if(typeof CHPU==='undefined'||CHPU<0)return null;if(PAT[id]!==undefined)return PAT[id];PAT[id]=null;const img=new Image();
  img.onload=()=>{gl.activeTexture(gl.TEXTURE0+CHPU);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const fm=SKINS[id]&&SKINS[id].rgb?gl.RGB:gl.LUMINANCE;gl.texImage2D(gl.TEXTURE_2D,0,fm,fm,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);PAT[id]=t};
  img.onerror=()=>console.warn('skin pattern',id);img.src='chars/pat_'+id+'.jpg';return null}
function skinFor(p){const sk=SKINS[p.skin]&&!SKINS[p.skin].team?SKINS[p.skin]:null;return sk||((typeof MODE!=='undefined'&&MODE.team&&p.team===1)?SKINS.dune:SKINS.urban)}
function setSkin(p){if(typeof FX!=='undefined'&&FX.dU&&U.uM===FX.dU.uM)return;/* shadow pass: different shader, no colour */const sk=skinFor(p);if(!sk.p){gl.uniform1f(U.uSkOn,0);gl.uniform1f(U.uSkPOn,0);return}gl.uniform1f(U.uSkOn,1);gl.uniform1f(U.uSkG,sk.g);gl.uniform3fv(U.uSk0,sk.p[0]);gl.uniform3fv(U.uSk1,sk.p[1]);gl.uniform3fv(U.uSk2,sk.p[2]);
  const pt=sk.pat&&patTex(sk.pat);if(pt){gl.activeTexture(gl.TEXTURE0+CHPU);gl.bindTexture(gl.TEXTURE_2D,pt);gl.activeTexture(gl.TEXTURE0);gl.uniform1f(U.uSkPOn,sk.rgb?2:1);if(sk.rgb){gl.uniform3fv(U.uSkBC,sk.bc);gl.uniform1f(U.uSkBE,sk.be);gl.uniform1f(U.uSkBS,sk.bs)}}else gl.uniform1f(U.uSkPOn,0)}
function texFor(a,p){return a.tex}
let FLATNM=null,NM_OFF=false;/* a flat 1x1 normal for while the bump sheet loads */
function flatNm(){if(!FLATNM){gl.activeTexture(gl.TEXTURE0+CHNU);FLATNM=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,FLATNM);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([128,128,0]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)}return FLATNM}
function loadTex(a,k){if(k==='nm'&&CHNU===CHU)return;/* no bump unit on this GPU */a.tx=a.tx||{};
  if(a.tx[k]===undefined){a.tx[k]=null;const img=new Image();img.onload=()=>{const u=k==='nm'?gl.TEXTURE0+CHNU:gl.TEXTURE0+CHU;gl.activeTexture(u);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(k!=='nm')TEX5=t;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);gl.activeTexture(gl.TEXTURE0);a.tx[k]=t};img.src='chars/'+a.f+'_'+k+'.jpg'}}
/* third-person guns from the new weapon art (tools/chars/build_gun.py): chars/gun_<id>.szw + .jpg, loaded the first time
   someone holds that gun. Drawn like the characters (material 40, own colour sheet); guns without new art keep the old model */
/* len: the gun's real overall length in m (first-person models are scaled up); drawn 12% bigger to match the characters */
/* lgrip: where the left hand holds, in the model's own units, for models without a Grip_L point */
const GUN_ART={snp2:{len:1.45,lgrip:[-.01,-.07,-.46]},smg4:{len:.5}};const GUNS={};
function gunArt(id){const cfg=GUN_ART[id];if(!cfg)return null;let g=GUNS[id];if(g)return g.ready?g:null;g=GUNS[id]={ready:false};
  fetch('chars/gun_'+id+'.szw').then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()}).then(buf=>{const dv=new DataView(buf);if(dv.getUint32(0,true)!==0x31575a53)throw new Error('not a gun file');
    const jl=dv.getUint32(4,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,jl))),b0=8+jl,TY={'<f4':Float32Array,'<u2':Uint16Array},arr=d=>new TY[d[1]](buf,b0+d[0],d[2].reduce((x,y)=>x*y,1));
    const P=arr(h.pos),N=arr(h.nrm),UV=arr(h.uv),I=arr(h.idx),tpl=new Float32Array(h.verts*10);
    for(let v=0;v<h.verts;v++){tpl.set(P.subarray(v*3,v*3+3),v*10);tpl.set(N.subarray(v*3,v*3+3),v*10+3);tpl[v*10+6]=UV[v*2];tpl[v*10+7]=UV[v*2+1];tpl[v*10+9]=60}
    g.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);gl.bufferData(gl.ARRAY_BUFFER,tpl,gl.STATIC_DRAW);g.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
    g.n=I.length;g.pts=h.points||{};g.bounds=h.bounds;g.lg=g.pts.Grip_L||cfg.lgrip||null;
    /* models with a right-hand grip point: move it onto the hand (the hand sits at (-side,-up,+fwd) in the gun frame) */
    const gr=g.pts.Grip_R||[0,0,0],k=cfg.len&&h.bounds?cfg.len*1.12/(h.bounds[1][2]-h.bounds[0][2]):1;
    g.off=mul(modelM(-GRIP.side,-GRIP.up,GRIP.fwd,0,0),mul(new Float32Array([k,0,0,0,0,k,0,0,0,0,k,0,0,0,0,1]),modelM(-gr[0],-gr[1],-gr[2],0,0)));
    if(!g.pts.Grip_R)g.off=mul(new Float32Array([k,0,0,0,0,k,0,0,0,0,k,0,0,0,0,1]),new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));/* no grip point: scale about the model's own origin, already at the grip */
    const img=new Image();img.onload=()=>{gl.activeTexture(gl.TEXTURE0+CHU);g.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,g.tex);TEX5=g.tex;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.activeTexture(gl.TEXTURE0);g.ready=true};img.src='chars/gun_'+id+'.jpg'})
  .catch(e=>{console.warn('third-person gun',id,e);GUN_ART[id]=null});return null}
/* quaternion helpers for the drop arc: from/to a rotation matrix, and slerp */
function mq(M){const t=M[0]+M[5]+M[10];let x,y,z,w;if(t>0){const s=.5/Math.sqrt(t+1);w=.25/s;x=(M[6]-M[9])*s;y=(M[8]-M[2])*s;z=(M[1]-M[4])*s}
  else if(M[0]>M[5]&&M[0]>M[10]){const s=2*Math.sqrt(1+M[0]-M[5]-M[10]);w=(M[6]-M[9])/s;x=.25*s;y=(M[4]+M[1])/s;z=(M[8]+M[2])/s}
  else if(M[5]>M[10]){const s=2*Math.sqrt(1+M[5]-M[0]-M[10]);w=(M[8]-M[2])/s;x=(M[4]+M[1])/s;y=.25*s;z=(M[9]+M[6])/s}else{const s=2*Math.sqrt(1+M[10]-M[0]-M[5]);w=(M[1]-M[4])/s;x=(M[8]+M[2])/s;y=(M[9]+M[6])/s;z=.25*s}
  const l=Math.hypot(x,y,z,w)||1;return[x/l,y/l,z/l,w/l]}
function qsl(a,b,t){let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(v=>-v);d=-d}if(d>.9995){const r=a.map((v,i)=>v+(b[i]-v)*t),l=Math.hypot(...r);return r.map(v=>v/l)}
  const th=Math.acos(d),s0=Math.sin((1-t)*th)/Math.sin(th),s1=Math.sin(t*th)/Math.sin(th);return a.map((v,i)=>v*s0+b[i]*s1)}
function qm(M,[x,y,z,w]){M[0]=1-2*(y*y+z*z);M[1]=2*(x*y+z*w);M[2]=2*(x*z-y*w);M[3]=0;M[4]=2*(x*y-z*w);M[5]=1-2*(x*x+z*z);M[6]=2*(y*z+x*w);M[7]=0;M[8]=2*(x*z+y*w);M[9]=2*(y*z-x*w);M[10]=1-2*(x*x+y*y);M[11]=0}
/* any gun at a world matrix: the new art where there is some, else the old model (used for weapon drops) */
function drawGunAt(w,M){const art=WS(w).akimbo?null:gunArt(w.id);gl.uniform3fv(U.uTint,[1,1,1]);if(art){drawGunArt(art,M,false);return}gl.uniformMatrix4fv(U.uM,false,M);draw(gunMeshFor(w));const mm=magMeshFor(w);if(mm)draw(mm);drawAtts(w,M)}
/* how far above the floor a gun lying on its side must sit so its lowest point just touches: lying on its side, the gun's
   own X axis points up, so it's the most negative X of its (scaled, grip-shifted) model. Old models: a fixed 6 cm */
const OLDLIFT={},OLDBOX={};
/* a gun's box in its own frame (scaled and grip-shifted like it's drawn): 8 corners */
function gunCorners(w){const art=w&&!WS(w).akimbo?gunArt(w.id):null;let b0,b1,O=I4;
  if(art&&art.bounds){[b0,b1]=art.bounds;O=art.off||I4}else{if(!w||!WEP[w.id])return null;if(!OLDBOX[w.id]){try{const g=[];gunGeo(g,w.id);const mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];for(let i=0;i<g.length;i+=10)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],g[i+k]);mx[k]=Math.max(mx[k],g[i+k])}OLDBOX[w.id]=[mn,mx]}catch(e){return null}}[b0,b1]=OLDBOX[w.id]}
  const C=[];for(const x of[b0[0],b1[0]])for(const y of[b0[1],b1[1]])for(const z of[b0[2],b1[2]])C.push([O[0]*x+O[4]*y+O[8]*z+O[12],O[1]*x+O[5]*y+O[9]*z+O[13],O[2]*x+O[6]*y+O[10]*z+O[14]]);return C}
/* keep the whole gun above the floor: lift M until its lowest corner touches. Returns true if it touched */
function gunAboveFloor(w,M){const C=gunCorners(w);if(!C)return false;let mn=1e9,lx=M[12],lz=M[14];for(const c of C){const y=M[1]*c[0]+M[5]*c[1]+M[9]*c[2]+M[13];if(y<mn){mn=y;lx=M[0]*c[0]+M[4]*c[1]+M[8]*c[2]+M[12];lz=M[2]*c[0]+M[6]*c[1]+M[10]*c[2]+M[14]}}
  const fy=typeof floorAt==='function'?Math.max(floorAt(lx,lz,.05,M[13]+.4),floorAt(M[12],M[14],.2,M[13]+.4)):0;if(mn<fy+.003){M[13]+=fy+.003-mn;return true}return false}
function gunLift(w){const art=w&&!WS(w).akimbo?gunArt(w.id):null;
  if(!art||!art.bounds){/* old model: measured from its own geometry once */if(!w||!WEP[w.id])return .06;if(OLDLIFT[w.id]==null){try{const g=[];gunGeo(g,w.id);let mn=0;for(let i=0;i<g.length;i+=10)mn=Math.min(mn,g[i]);OLDLIFT[w.id]=-mn+.004}catch(e){OLDLIFT[w.id]=.06}}return OLDLIFT[w.id]}if(art.lift!=null)return art.lift;const[b0,b1]=art.bounds,O=art.off||I4;let mn=1e9;
  for(const x of[b0[0],b1[0]])for(const y of[b0[1],b1[1]])for(const z of[b0[2],b1[2]])mn=Math.min(mn,O[0]*x+O[4]*y+O[8]*z+O[12]);return art.lift=-mn+.004}
function dropAnimating(key){for(const p of(typeof players!=='undefined'?players:[])){if(!p.dead||typeof dropKey!=='function'||dropKey(p)!==key)continue;const s=ST.get(p);return!!(s&&s.drop&&!s.drop.done)}return false}
function drawGunArt(g,gw,shp){gl.uniformMatrix4fv(U.uM,false,g.off?mul(gw,g.off):gw);if(!shp){if(TEX5!==g.tex){gl.activeTexture(gl.TEXTURE0+CHU);gl.bindTexture(gl.TEXTURE_2D,g.tex);TEX5=g.tex}if(CHNU!==CHU){gl.activeTexture(gl.TEXTURE0+CHNU);gl.bindTexture(gl.TEXTURE_2D,flatNm());gl.activeTexture(gl.TEXTURE0)}gl.uniform1f(U.uSkOn,0)}drawIdx(g.vb,g)}
/* drawn motion for everyone but you: the body follows the game's position along its own velocity (so a steady run has no lag)
   and eases out the rest (instant stops and starts, collision nudges, stair snaps sideways) over ~50 ms; facing and aim ease the
   same way, so bots don't snap round. Only the drawing moves: the game keeps the true position, and the hitboxes are built from
   the drawn skeleton, so what you see is what you hit. A teleport (respawn, more than 1.5 m off) snaps. */
const SMOOTH_T=.05,SMOOTH_A=.06,SMOOTH_V=.06;/* position, facing, and the velocity the position runs on */
let SKIP=false;/* dev: SKC.skip = true draws no skinned characters at all (to time what they cost) */
function drawSkinned(p){if(!on)return false;if(SKIP)return true;if(p===me||p.x==null||LEGACY)return drawSkinned0(p);
  const a=AS[opOf(p)];if(!a||!a.ready)return drawSkinned0(p);const s=stateOf(p,a),now=performance.now()/1000,dt=s.mt==null?0:Math.min(.1,now-s.mt);
  if(dt>0||s.mx==null){s.mt=now;
    if(s.mx==null||p.dead!==s.mDead||Math.hypot(p.x-s.mx,p.z-s.mz)>1.5){s.mx=p.x;s.mz=p.z;s.my=p.yaw||0;s.mp=p.pitch||0;s.mvx=p.vx||0;s.mvz=p.vz||0}
    else{const k=1-Math.exp(-dt/SMOOTH_T),ka=1-Math.exp(-dt/SMOOTH_A),kv=1-Math.exp(-dt/SMOOTH_V);
      s.mvx=(s.mvx??(p.vx||0))+((p.vx||0)-(s.mvx??(p.vx||0)))*kv;s.mvz=(s.mvz??(p.vz||0))+((p.vz||0)-(s.mvz??(p.vz||0)))*kv;
      const px=s.mx+s.mvx*dt,pz=s.mz+s.mvz*dt;s.mx=px+(p.x-px)*k;s.mz=pz+(p.z-pz)*k;s.my+=wrapA((p.yaw||0)-s.my)*ka;s.mp+=((p.pitch||0)-s.mp)*ka}s.mDead=p.dead}
  const ox=p.x,oz=p.z,oy=p.yaw,op=p.pitch;p.x=s.mx;p.z=s.mz;p.yaw=s.my;p.pitch=s.mp;
  try{return drawSkinned0(p)}finally{p.x=ox;p.z=oz;p.yaw=oy;p.pitch=op}}
function drawSkinned0(p){if(!on)return false;if(p===me)me.skin=mySkin()||undefined;if(p.op!=='vet')p.op='vet';/* the Veteran is the only operator now (players on an older build may still send another) */const id=opOf(p);if(!FILES[id])return false;load(id);const a=AS[id];if(!a||!a.ready)return false;
  const s=stateOf(p,a);let G=null;const ce=typeof camE!=='undefined'&&camE,cd=ce?Math.hypot(p.x-ce[0],p.z-ce[2]):0;
  /* animation detail: players big on screen re-pose every frame; small ones (by their mesh level, i.e. on-screen size) every 2nd,
     3rd or 4th frame, and in between their bones and gun blend from the previous pose to the newest (so they move smoothly, just
     one pose step behind: posing distant players less often without the blend made them step). Position and facing still
     update every frame (they're not part of the pose) */
  const lk=s.lod&&s.lod.k,every=LEGACY&&p!==me&&s.G?(cd>45?3:cd>25?2:1):ANIM_EVERY?ANIM_EVERY:s.off&&p!==me?8:/* off screen: an occasional pose (for its shadow) */p===me||!lk||ANIM_FULL?1:lk==='k2'?2:lk==='k1'?3:lk==='k0'?4:1;
  /* distant players re-pose every 2nd or 3rd frame, staggered by their own slot (s.slot: an integer; s.ph is the animation
     phase, a fraction, and keying the stagger off it froze them for good). Never staler than that: a player who was off screen
     or out of turn re-poses on the first frame they're drawn */
  if(s.slot==null)s.slot=(typeof players!=='undefined'?Math.max(0,players.indexOf(p)):0)%6;
  if(s.f!==SKF&&(every===1||(SKF+s.slot)%every===0||SKF-(s.f??-99)>=every)){const t0=PROF&&PROF.clk();
    if(every>1&&a.gpu&&s.B){/* keep the pose being left, to blend from */if(!s.Bp)s.Bp=new Float32Array(s.B.length);s.Bp.set(s.BU||s.B);s.Gp=s.Gd||s.G;s.bev=every}else s.bev=1;
    G=pose(p,a,s);const t1=PROF&&PROF.clk();if(a.gpu)bones(a,s);else skin(a,s);s.f=SKF;s.bf=SKF;s.G=G;if(s.bev>1){/* show the pose being left now, easing to the new one by the next pose */s.BU=s.Bp;s.Gd=s.Gp||G;G=s.Gd}else{s.BU=s.B;s.Gd=G}if(PROF){PROF.pose+=t1-t0;PROF.bones+=PROF.clk()-t1;PROF.n++}}
  else if(s.f!==SKF&&s.bev>1&&s.Bp&&a.gpu){/* between poses: blend */const u=Math.min(1,(SKF-s.bf)/s.bev);if(!s.Bd)s.Bd=new Float32Array(s.B.length);const Bd=s.Bd,B0=s.Bp,B1=s.B;for(let i=0;i<Bd.length;i++)Bd[i]=B0[i]+(B1[i]-B0[i])*u;s.BU=Bd;
    G=s.G&&s.Gp?lerpM(s.Gp,s.G,u):s.G;s.Gd=G;s.f=SKF;if(PROF)PROF.skip++}
  else{G=s.Gd||s.G;if(PROF)PROF.skip++}
  /* off screen (behind you or off to the side, with a generous margin): nothing to draw. Its hitboxes fall back to the plain boxes
     until it's drawn again (hitTest only trusts a pose from the last few frames), as for anyone you've never seen */
  if(!(typeof FX!=='undefined'&&FX.dU&&U.uM===FX.dU.uM)&&p!==me&&typeof state!=='undefined'&&state==='play'&&!LEGACY){s.off=!inView(p);if(s.off)return true}
  /* bump sheet on unit 4 (the post-processing passes use that unit too, so it's bound every time) */
  if(CHNU!==CHU&&!(typeof FX!=='undefined'&&FX.dU&&U.uM===FX.dU.uM)){gl.activeTexture(gl.TEXTURE0+CHNU);gl.bindTexture(gl.TEXTURE_2D,(!NM_OFF&&charQ().nm&&a.tx&&a.tx.nm)||flatNm());gl.activeTexture(gl.TEXTURE0)}setSkin(p);
  const dead=p.dead,x=p.x,y=p.y,z=p.z,yaw=s.by??p.yaw,pn=p.prone&&!dead;{const tx=texFor(a,p);if(tx!==TEX5){gl.activeTexture(gl.TEXTURE0+CHU);gl.bindTexture(gl.TEXTURE_2D,tx);gl.activeTexture(gl.TEXTURE0);TEX5=tx}}
  const hot=thermalPass&&me&&p!==me&&foe(me,p)&&!dead;const shp=typeof FX!=='undefined'&&FX.dU&&U.uM===FX.dU.uM;if(hot)gl.uniform1f(U.uEm,1);if(!shp)gl.uniform1f(U.uHot,hot?1:0);
  const pr=hot?9:!dead&&p.prot>T?1.35+.35*Math.sin(performance.now()/70):1,W1=[pr,pr,pr*1.15];gl.uniform3fv(U.uTint,W1);
  let Mw;if(pn&&!a.C.prone){const PR=mul(modelM(x-Math.sin(yaw)*-.85,y+.2,z-Math.cos(yaw)*-.85,yaw,-1.45,1),mul(modelM(0,0,0,-yaw,0,1),modelM(-x,-y,-z,0,0,1)));Mw=mul(PR,modelM(x,y,z,yaw,0))}
  else{/* lying down near a wall: slide the drawn body clear (eased, so it doesn't jump) */
    const lying=s.wp>.5||(dead&&s.deadT>.4)||s.dv>=0;const want=lying?wallShift(p,a,s,G,yaw,s.lift||0):0;s.ws=(s.ws||0)+(want-(s.ws||0))*Math.min(1,(1/60)*12);
    Mw=modelM(x-Math.sin(yaw)*s.ws,(s.ys??y)+(s.lift||0)+(s.hd||0),z-Math.cos(yaw)*s.ws,yaw,0)}
  s.Mw=Mw;if(!shp)s.hf=SKF;gl.uniformMatrix4fv(U.uM,false,Mw);
  if(a.gpu){const m=lodFor(a,p,shp,shp?null:s),dm=x=>{if(x&&x.merged){if(exoOf(p)==='frame'){drawGPU(x,s);return}x=(a.lod&&a.lod.l)||a}x&&x.jb?drawGPU(x,s):drawGPU(a,s);const e=exoMesh(a,p,x);if(e)drawGPU(e,s)};/* the soldier, then their exo suit at the same detail; merged meshes already wear the standard frame */
    /* level change: the new mesh dithers in over 0.35 s while the old one dithers out */
    const f=!shp&&s.lodPrev&&s.lodT?Math.min(1,(performance.now()-s.lodT)/350):1;
    if(f<1){gl.uniform1f(U.uChF,Math.max(.001,f));dm(m);gl.uniform1f(U.uChF,f-1);dm(s.lodPrev);gl.uniform1f(U.uChF,0)}else{if(!shp)s.lodPrev=null;dm(m)}}
  else drawIdx(s.vb,a);if(DEVPART===2)return true;thrDraw(p,s,Mw);gl.uniform3fv(U.uTint,W1);
  if(!BAND){const b=[];box(b,0,-.035,0,.115,.07,.115,[1,1,1]);BAND=mkVBO(b)}
  /* (team-colour arm bands removed: teams now have their own camo) */
  /* death: the gun leaves the hands a moment in and tumbles to the floor (world space), until respawn */
  if(!dead){s.drop=null;if(G){s.lastGW=mul(Mw,G);s.lastW=curW(p)}}else if(!s.drop&&s.deadT>.22&&s.lastGW){const M0=s.lastGW,yv=s.by??p.yaw;
    s.drop={M:new Float32Array(M0),v:[(p.vx||0)*.5-Math.sin(yv)*1.2,1.4,(p.vz||0)*.5-Math.cos(yv)*1.2],ax:nrm([Math.random()-.5,.3,Math.random()-.5]),av:7,w:s.lastW,t0:performance.now(),rest:false}}
  /* with a weapon drop for this player (d42_drops.js): the tumble arcs onto the drop's spot and hands over to it */
  if(s.drop&&dead&&!s.drop.arc&&typeof dropOf==='function'){const dd=dropOf(p);if(dd){s.drop.arc={dd,M0:new Float32Array(s.drop.M),t0:performance.now()}}}
  if(s.drop&&dead&&s.drop.arc){const A=s.drop.arc,u=Math.min(1,(performance.now()-A.t0)/550),e=u*u*(3-2*u),T1=dropMatrix(A.dd),M=new Float32Array(16);
    const q0=mq(A.M0),q1=mq(T1),q=qsl(q0,q1,e);qm(M,q);M[12]=A.M0[12]+(T1[12]-A.M0[12])*e;M[13]=A.M0[13]+(T1[13]-A.M0[13])*e+Math.sin(u*Math.PI)*.35;M[14]=A.M0[14]+(T1[14]-A.M0[14])*e;M[15]=1;
    gunAboveFloor(A.dd.w,M);s.drop.M=M;if(u>=1){s.drop.done=true;A.dd.anim=false}}
  if(s.drop&&dead&&!(s.drop.arc&&s.drop.done)){const D=s.drop,now=performance.now(),ddt=Math.min(.05,(now-(D.t1||now))/1000);D.t1=now;
    if(!D.rest&&ddt>0&&!D.arc){D.v[1]-=9.8*ddt;const M=D.M;M[12]+=D.v[0]*ddt;M[13]+=D.v[1]*ddt;M[14]+=D.v[2]*ddt;rotAx(M,0,D.ax,D.av*ddt);
      if(gunAboveFloor(D.w,M)&&D.v[1]<0){D.v=[D.v[0]*.35,-D.v[1]*.2,D.v[2]*.35];D.av*=.4;if(Math.abs(D.v[1])<.3&&Math.hypot(D.v[0],D.v[2])<.2)D.rest=true}}
    const dw=D.w,dart=dw&&!WS(dw).akimbo?gunArt(dw.id):null;if(dart)drawGunArt(dart,D.M,shp);else if(dw){gl.uniformMatrix4fv(U.uM,false,D.M);draw(gunMeshFor(dw));const mm=magMeshFor(dw);if(mm)draw(mm)}}
  if(G&&!shp&&s.flashT!=null&&T-s.flashT<FLASH_T&&THR_MESH){const w=curW(p),art=WS(w).akimbo?null:gunArt(w.id),mz=art&&art.pts.Muzzle?art.pts.Muzzle:[0,.02,-.72],B=mul(mul(Mw,G),art&&art.off&&art.pts.Muzzle?art.off:I4),
      fk=.8+.4*Math.random(),L=.32*fk,wd=.07*fk,F=mul(B,new Float32Array([wd,0,0,0, 0,0,L,0, 0,-wd,0,0, mz[0],mz[1],mz[2],1]));
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.uniformMatrix4fv(U.uM,false,F);gl.uniform3fv(U.uTint,[2.6,1.7,.7]);draw(THR_MESH.flame);
    gl.uniformMatrix4fv(U.uM,false,mul(F,new Float32Array([2.2,0,0,0,0,.25,0,0,0,0,2.2,0,0,0,0,1])));gl.uniform3fv(U.uTint,[1.6,1,.45]);draw(THR_MESH.flame);gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform3fv(U.uTint,W1)}
  if(G){const gw=mul(Mw,G),w=s.sw!=null&&s.sw<SWAP_T*.5&&s.swPrev&&WEP[s.swPrev]?{id:s.swPrev,att:{}}:curW(p),tiny=lk==='k1'||lk==='k0',art=WS(w).akimbo||tiny?null:gunArt(w.id);/* a few dozen pixels tall: the simple gun */if(art)drawGunArt(art,gw,shp);else{gl.uniformMatrix4fv(U.uM,false,gw);draw(gunMeshFor(w));if(!tiny){draw(magMeshFor(w));drawAtts(w,gw)}}
    if(WS(w).akimbo){const gw2=mul(gw,modelM(-.27,0,.02,0,0));gl.uniformMatrix4fv(U.uM,false,gw2);draw(gunMeshFor(w));const mm2=magMeshFor(w);if(mm2)draw(mm2)}}
  return true}
/* prone against a wall: you can't turn so far that your lying body would go into it. Turning comes from the mouse, pad, aim
   assist and recoil, so this checks once a frame: if the new facing puts more of the body in a wall than the last good one,
   the facing goes back to the last good one */
function proneHits(p,yaw,a){if(typeof COLL==='undefined'||typeof cgRect!=='function'||!a.pr)return 0;const cy=Math.cos(yaw),sy=Math.sin(yaw),R=1.6,bx=cgRect(p.x-R,p.x+R,p.z-R,p.z+R,[]).map(k=>COLL[k]).filter(b=>!b.stair);
  let n=0;const y=p.y+.22;for(const[mx,mz]of a.pr){const x=p.x+cy*mx+sy*mz,z=p.z-sy*mx+cy*mz;for(const b of bx)if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&y>b.y0&&y<b.y1){n++;break}}return n}
/* first-person camera height to match the body: while running, a crouch press keeps the camera up through the double-tap
   window (so a dive doesn't dip to crouch first); a dive follows an arc from standing height down to prone as you land.
   Returns [height, follow rate] or null for the game's normal camera */
let eyeC=null;
function eyeFor(p,normal){const sp=Math.hypot(p.vx||0,p.vz||0);
  if(p.prone&&p.diveT!=null&&T-p.diveT<.9&&!(p.ground&&T-p.diveT>.15)){if(!eyeC||eyeC.d!==p.diveT)eyeC={d:p.diveT,h0:p.eyeH||1.6};const t=(T-p.diveT)/DIVE.cam,k=t<=0?0:t>=1?1:t*t*(3-2*t);return[eyeC.h0-(eyeC.h0-normal)*k,30]}
  if(!p.prone)eyeC=null;
  return null}
let proneYaw=null;
function proneTurnLimit(){if(!on||!me||!me.prone||me.dead||state!=='play'){proneYaw=null;return}const a=AS.vet;if(!a||!a.ready||!a.pr)return;
  if(proneYaw==null){proneYaw=me.yaw;return}if(me.yaw===proneYaw)return;const nb=proneHits(me,me.yaw,a);if(nb>0&&nb>=proneHits(me,proneYaw,a))me.yaw=proneYaw;else proneYaw=me.yaw}
{const r0=render;render=function(){SKF++;try{proneTurnLimit()}catch(e){}try{thrTick()}catch(e){}return r0.apply(this,arguments)}}
/* testing aid: P toggles a third-person camera over your shoulder (dev only: turn on with ?tp=1, off with ?tp=0), so you can watch your own
   soldier run, slide, dive, throw and crawl. Uses the killstreak camera hook, which also draws your body and hides the gun in hand. */
let TP=false;const TPDEV=(()=>{try{const q=new URLSearchParams(location.search).get('tp');if(q==='1')localStorage.setItem('szTP','1');if(q==='0')localStorage.removeItem('szTP');return localStorage.getItem('szTP')==='1'}catch(e){return false}})();/* only with ?tp=1 */
addEventListener('keydown',e=>{if(on&&TPDEV&&e.code==='KeyP'&&!e.repeat&&!(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))&&state==='play')TP=!TP});
{const sv0=streakView;streakView=function(){const r=sv0.apply(this,arguments);if(r||!on||!TP||!me||me.dead||state!=='play')return r;
  const h=me.prone?.75:me.crouch?1.35:1.95,tg=[me.x,(me.visY??me.y)+h,me.z],cy=Math.cos(me.pitch),fw=[-Math.sin(me.yaw)*cy,Math.sin(me.pitch),-Math.cos(me.yaw)*cy],rt=[Math.cos(me.yaw),0,-Math.sin(me.yaw)];
  let d=3.2;const cam=k=>[tg[0]-fw[0]*k+rt[0]*.75,tg[1]-fw[1]*k+.25,tg[2]-fw[2]*k+rt[2]*.75];while(d>.8&&typeof los==='function'&&!los(tg,cam(d)))d-=.3;
  return{eye:cam(d),yaw:me.yaw,pitch:me.pitch,fov:S.fov*Math.PI/180}}}
{const dc=drawChar;drawChar=function(p){if(drawSkinned(p))return;return dc.apply(this,arguments)}}
/* dev: ms per character to pose and bend (CPU side of the cost) */
function bench(n=200,id='vet'){const a=AS[id];if(!a||!a.ready)return null;const p={x:0,y:0,z:0,yaw:0,pitch:.1,vx:3,vz:0},s=stateOf(p,a);const t0=performance.now();
  for(let i=0;i<n;i++){s.t0-=16;pose(p,a,s);if(a.gpu)bones(a,s);else skin(a,s)}return(performance.now()-t0)/n}
/* dev: play every state frame by frame; per state the deepest the mesh (every vertex) goes under the floor before and after the
   ground guard, in cm. SKC.sweep() in the console. */
function sweep(id='vet'){const a=AS[id];if(!a||!a.ready)return null;const out={};const V=a.V,P=a.pos,JI=a.ji,JW=a.jw;
  const meshLo=s=>{const S=s.S;for(let j=0;j<a.nJ;j++)mulTo(S,j*16,s.W,j*16,a.ibm,j*16);let lo=1e9;
    for(let v=0;v<V;v++){let y=0;for(let k=0;k<4;k++){const w=JW[v*4+k];if(!w)continue;const m=JI[v*4+k]*16;y+=w/255*(S[m+1]*P[v*3]+S[m+5]*P[v*3+1]+S[m+9]*P[v*3+2]+S[m+13])}if(y<lo)lo=y}return lo};
  const run=(name,secs,setup,each)=>{const p={x:0,y:0,z:0,yaw:0,pitch:0,vx:0,vz:0,vy:0,ground:true,crouch:false,prone:false,dead:false,op:id};setup&&setup(p);
    const s={a,...stateOf({},a)};ST.delete('preview');let before=0,after=0;const n=Math.round(secs*60);
    for(let i=0;i<n;i++){each&&each(p,i/60);s.t0=performance.now()-1000/60;pose(p,a,s);if(i%2)continue;const lo=meshLo(s);before=Math.max(before,-lo);after=Math.max(after,-(lo+s.lift))}
    out[name]=[+(before*100).toFixed(1),+(after*100).toFixed(1)]};
  const mv=(sp,ang)=>p=>{p.vx=Math.sin(ang)*sp;p.vz=-Math.cos(ang)*sp};/* ang 0 = forward (-Z) */
  run('idle',2.5);run('aim up',1,p=>p.pitch=1.2);run('aim down',1,p=>p.pitch=-1.2);
  for(const[nm,sp]of[['walk',1.9],['run',4.8],['sprint',7.2]])for(let d=0;d<8;d++)run(nm+' '+d*45,1.2,mv(sp,d*Math.PI/4));
  run('crouch idle',1.5,p=>{p.crouch=true});for(let d=0;d<8;d++)run('crouch walk '+d*45,1.2,p=>{p.crouch=true;mv(1.8,d*Math.PI/4)(p)});
  run('crouch aim down',1,p=>{p.crouch=true;p.pitch=-1.2});
  run('jump',1.2,null,(p,t)=>{p.ground=t>1;p.vy=3-t*6});run('double jump',1.2,null,(p,t)=>{p.ground=false;p.vy=t<.3?3-t*6:t<.32?5:5-(t-.32)*9});
  run('dash',.8,null,(p,t)=>{const sp=t<.1?2:t<.4?7.5:3;p.vx=sp;p.vz=0});
  run('slide',1.6,null,(p,t)=>{p.crouch=t<1.1;p.slideT=t<1?1-t:0;p.vx=0;p.vz=-Math.max(2,7-t*4)});
  run('go prone',2.5,p=>{p.prone=true;p.crouch=true});run('prone aim up',1,p=>{p.prone=true;p.pitch=.8});run('prone aim down',1,p=>{p.prone=true;p.pitch=-.8});
  run('crawl forward',2,p=>{p.prone=true;mv(.8,0)(p)});run('crawl back',2,p=>{p.prone=true;mv(.8,Math.PI)(p)});run('prone turn',2,p=>p.prone=true,(p,t)=>{p.yaw=t*2});
  run('dive',1.4,null,(p,t)=>{if(t<.3){mv(6,0)(p);p.crouch=t>.2}else{p.prone=true;p.crouch=true;p.ground=t>.85;p.vy=3.2-(t-.3)*9;p.diveT=p.diveT??T;if(t>.85){p.vx*=.9;p.vz*=.9}}});
  for(const[nm,f]of[['throw standing',null],['throw running',mv(5,0)],['throw crouched',p=>{p.crouch=true}],['throw prone',p=>{p.prone=true}]])
    run(nm,2.8,f,(p,t)=>{if(Math.abs(t-2)<.009&&typeof nades!=='undefined')nades.push({kind:'frag',from:p,x:0,y:0,z:0,vx:0,vy:0,vz:0,t:.01})});
  run('get up into a sprint',1.6,p=>{p.prone=true;p.crouch=true},(p,t)=>{if(t>.8){p.prone=false;p.crouch=false;p.sprint=true;p.vx=0;p.vz=-6.9}});
  for(let k=0;k<14;k++)run('death '+k,2.5,null,(p,t)=>{p.dead=t>.1});run('prone death',3,p=>p.prone=true,(p,t)=>{p.dead=t>2});
  return out}
/* dev: foot slip. Moves a soldier at a given speed and direction; for each frame the lower foot (if near the ground) is the
   planted one, and its speed over the ground is slip. Returns average slip in m/s per case. SKC.slip([[name,{state},speed,dirRad],...]) */
function trace(sp,dir,st,id='vet'){const a=AS[id],J=a.J,p=Object.assign({x:0,y:0,z:0,yaw:0,pitch:0,vx:0,vz:0,vy:0,ground:true,crouch:false,prone:false,dead:false,op:id},st||{});
  const s={a,...stateOf({},a)};ST.delete('preview');const dt=1/60,rows=[];let prev=null;
  for(let i=0;i<110;i++){p.vx=-Math.sin(dir)*sp;p.vz=-Math.cos(dir)*sp;p.x+=p.vx*dt;p.z+=p.vz*dt;s.t0=performance.now()-1000*dt;pose(p,a,s);
    const j=J.LeftFoot,W=s.W,w=[W[j*16+12]+p.x,W[j*16+13]+(s.lift||0),W[j*16+14]+p.z],an=s.W1?[s.W1[j*16+12],s.W1[j*16+13],s.W1[j*16+14]]:null;
    if(i>=70&&st&&st.feet){const R_=v3(W,J.RightFoot*16);rows.push(['pd '+(s.pd||0).toFixed(3),'ph '+s.ph.toFixed(3),'L y '+w[1].toFixed(3)+' z '+w[2].toFixed(3),'R y '+R_[1].toFixed(3)+' z '+(R_[2]+p.z).toFixed(3),'trn '+s.trn.toFixed(2)].join(' '));prev=w;continue}
    if(i>=70)rows.push([i,'lift='+(s.lift||0).toFixed(3)+' by '+(s.lift>0?s.dipBy:''),'y='+w[1].toFixed(3),'animY='+(an?an[1].toFixed(3):'-'),'lock='+(s.lk.Left?s.lk.Left.k.toFixed(2):'-'),'move='+(prev?(Math.hypot(w[0]-prev[0],w[2]-prev[2])/dt).toFixed(2):'-'),'ank='+a.leg.Left.ank.toFixed(3)].join(' '));prev=w}
  return rows}
/* dev: worst backwards knee (cm behind the hip-ankle line; 0 = never bent backwards) per case, same cases as slip() */
function knees(cases,id='vet'){const a=AS[id],J=a.J,out={};for(const[name,st,sp,dir]of cases){const p=Object.assign({x:0,y:0,z:0,yaw:0,pitch:0,vx:0,vz:0,vy:0,ground:true,crouch:false,prone:false,dead:false,op:id},st);
  const s={a,...stateOf({},a)};ST.delete('preview');let worst=0;for(let i=0;i<180;i++){p.vx=-Math.sin(dir)*sp;p.vz=-Math.cos(dir)*sp;p.x+=p.vx/60;p.z+=p.vz/60;s.t0=performance.now()-1000/60;pose(p,a,s);
    for(const sd of['Left','Right']){const A=v3(s.W,J[sd+'UpLeg']*16),K=v3(s.W,J[sd+'Leg']*16),F=v3(s.W,J[sd+'Foot']*16),m=add(A,scl(sub(F,A),dot(sub(K,A),sub(F,A))/Math.max(1e-6,dot(sub(F,A),sub(F,A)))));
      const back=K[2]-m[2];if(i>30)worst=Math.max(worst,back)}}out[name]=+(worst*100).toFixed(1)}return out}
/* height of the walkable surface under (x,z), from the map's collision boxes: the highest top at or below yMax (a step's
   reach above), or null over a drop */
function groundAt(x,z,yMax,yMin){if(typeof COLL==='undefined'||typeof cgRect!=='function')return null;let best=null;const ids=cgRect(x-.05,x+.05,z-.05,z+.05,[]);
  for(const k of ids){const b=COLL[k];if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.y1<=yMax&&b.y1>=yMin&&(best==null||b.y1>best))best=b.y1}return best}
/* dev: walk a soldier down (or up) a real staircase with the game's own movement; measures the drawn body's biggest jump
   in one frame (cm), frames showing the jump animation, and how far planted boots are from the step under them (cm) */
let TRACE_ST=null;
function stairTest(up=false,id='vet',trace=false){TRACE_ST=trace?[]:null;const a=AS[id],J=a.J;const st=COLL.filter(b=>b.stair);if(!st.length)return 'no stairs on this map';
  /* the longest run of stacked steps: group by overlapping footprints along x or z */
  const top=st.reduce((m,b)=>b.y1>m.y1?b:m),low=st.filter(b=>Math.hypot((b.x0+b.x1)/2-(top.x0+top.x1)/2,(b.z0+b.z1)/2-(top.z0+top.z1)/2)<8).reduce((m,b)=>b.y1<m.y1?b:m);
  let A=[(top.x0+top.x1)/2,top.y1,(top.z0+top.z1)/2],B=[(low.x0+low.x1)/2,low.y1,(low.z0+low.z1)/2];if(up)[A,B]=[B,A];
  const d=[B[0]-A[0],B[2]-A[2]],L=Math.hypot(d[0],d[1]),dir=[d[0]/L,d[1]/L];
  const p=mkPlayer('stairs',true,[1,1,1],PRIMS[0]);Object.assign(p,{dead:false,hp:100,crouch:false,prone:false,x:A[0]-dir[0]*.3,z:A[2]-dir[1]*.3,y:A[1]+.05,vx:0,vz:0,vy:0,ground:false,op:id,yaw:Math.atan2(-dir[0],-dir[1]),pitch:0});
  const s={a,...stateOf({},a)};ST.delete('preview');let maxJump=0,airF=0,n=0,prevY=null,footErr=0,fe=0;const errs=[];const dt=1/60;
  for(let i=0;i<Math.round((L+1.5)/3*60)+30;i++){moveBody(p,dt,dir[0],dir[1],3,false);s.t0=performance.now()-1000*dt;pose(p,a,s);const vy=(s.ys??p.y)+(s.lift||0)+(s.hd||0);
    if(prevY!=null)maxJump=Math.max(maxJump,Math.abs(vy-prevY));prevY=vy;if(s.wa>.15)airF++;n++;
    for(const sd of['Left','Right']){let low=1e9;const E=a.gnd;for(let k=0;k<E.length;k+=5){const jj=E[k];if(jj!==J[sd+'Foot']&&jj!==J[sd+'ToeBase'])continue;const m=jj*16,y=s.W[m+1]*E[k+1]+s.W[m+5]*E[k+2]+s.W[m+9]*E[k+3]+s.W[m+13];if(y<low)low=y}
      const F=v3(s.W,J[sd+'Foot']*16),cy=Math.cos(s.by),sy=Math.sin(s.by),wx=p.x+cy*F[0]+sy*F[2],wz=p.z-sy*F[0]+cy*F[2],g=groundAt(wx,wz,vy+low+.45,vy+low-2);
      if(g!=null&&F[1]<(a.leg[sd].ank+.04)){footErr=Math.max(footErr,Math.abs(vy+low-g));errs.push(Math.abs(vy+low-g));fe++}
      if(sd==='Left'&&TRACE_ST&&i%3===0)TRACE_ST.push(['f'+i,'py '+p.y.toFixed(2),'ys '+s.ys.toFixed(2),'hd '+(s.hd||0).toFixed(2),'soleW '+(vy+low).toFixed(2),'step '+(g==null?'-':g.toFixed(2)),'footY '+F[1].toFixed(2),'gnd '+p.ground,'lift '+(s.lift||0).toFixed(3)+' by '+s.dipBy,'sp '+Math.hypot(p.vx||0,p.vz||0).toFixed(2),'pd '+(s.pd||0).toFixed(2),'mv '+s.mv.toFixed(2),'wa '+s.wa.toFixed(2),'wc '+s.wc.toFixed(2),'wp '+s.wp.toFixed(2),'dv '+s.dv,'sl '+s.sl+'/'+s.slo,'up '+s.up,'thr '+s.thr,'lt '+s.lt.toFixed(2)].join(' '))}}
  if(trace)return TRACE_ST;
  return{steps:st.length,frames:n,biggestJump_cm:+(maxJump*100).toFixed(1),jumpAnimFrames:airF,worstBootOffStep_cm:+(footErr*100).toFixed(1),bootMean_cm:+(errs.reduce((x,y)=>x+y,0)/Math.max(1,errs.length)*100).toFixed(1),boot90_cm:+((errs.sort((x,y)=>x-y)[Math.floor(errs.length*.9)]||0)*100).toFixed(1)}}
/* dev: gap between each thruster's mounting plate and the body surface (cm), through every state of the sweep cases. 0-2 = touching */
function thrGap(id='vet'){const a=AS[id];if(!a||!a.thr)return null;const out={};const V=a.V,P=a.pos,JI=a.ji,JW=a.jw;
  const cases=[['idle',{},0],['run',{},4.8],['sprint',{sprint:true},6.9],['crouch walk',{crouch:true},2.9],['prone',{prone:true,crouch:true},0],['crawl',{prone:true,crouch:true},.8],['air',{ground:false,vy:-2},0],['aim up',{pitch:1.1},0]];
  for(const[nm,st,sp]of cases){const p=Object.assign({x:0,y:0,z:0,yaw:0,pitch:0,vx:0,vz:-sp,vy:0,ground:true,crouch:false,prone:false,dead:false,op:id},st);const s={a,...stateOf({},a)};ST.delete('preview');
    let worst=0;for(let i=0;i<90;i++){p.z+=p.vz/60;s.t0=performance.now()-1000/60;pose(p,a,s);if(i%15)continue;const S=s.S;for(let j=0;j<a.nJ;j++)mulTo(S,j*16,s.W,j*16,a.ibm,j*16);
      for(const n of a.thr){const M=mul(s.W.subarray(n.j*16,n.j*16+16),n.O);/* plate's body-side face centre: local (0,-.07,-.028) */
        const lp=[0,n.kind==='pod'?-.005:-.008,n.kind==='pod'?-.028:-.021],c=[M[0]*lp[0]+M[4]*lp[1]+M[8]*lp[2]+M[12],M[1]*lp[0]+M[5]*lp[1]+M[9]*lp[2]+M[13],M[2]*lp[0]+M[6]*lp[1]+M[10]*lp[2]+M[14]];
        let best=1e9;for(let v=0;v<V;v+=2){let x=0,y=0,z=0;for(let k=0;k<4;k++){const w=JW[v*4+k];if(!w)continue;const m=JI[v*4+k]*16,ww=w/255;x+=ww*(S[m]*P[v*3]+S[m+4]*P[v*3+1]+S[m+8]*P[v*3+2]+S[m+12]);y+=ww*(S[m+1]*P[v*3]+S[m+5]*P[v*3+1]+S[m+9]*P[v*3+2]+S[m+13]);z+=ww*(S[m+2]*P[v*3]+S[m+6]*P[v*3+1]+S[m+10]*P[v*3+2]+S[m+14])}
          const d=Math.hypot(x-c[0],y-c[1],z-c[2]);if(d<best)best=d}worst=Math.max(worst,best)}}out[nm]=+(worst*100).toFixed(1)}return out}
/* dev: smoothness per case: knee jerk (mean frame-to-frame change in knee velocity, m/s per frame) and lift jitter (mean change
   in the ground guard's lift per frame, mm) */
function jitter(cases,id='vet'){const a=AS[id],J=a.J,out={};for(const[name,st,sp,dir]of cases){const p=Object.assign({x:0,y:0,z:0,yaw:0,pitch:0,vx:0,vz:0,vy:0,ground:true,crouch:false,prone:false,dead:false,op:id},st);
  const s={a,...stateOf({},a)};ST.delete('preview');const K=[[],[]],L=[];for(let i=0;i<240;i++){p.vx=-Math.sin(dir)*sp;p.vz=-Math.cos(dir)*sp;p.x+=p.vx/60;p.z+=p.vz/60;s.t0=performance.now()-1000/60;pose(p,a,s);
    if(i<40)continue;['Left','Right'].forEach((sd,k)=>K[k].push(v3(s.W,J[sd+'Leg']*16)));L.push(s.lift||0)}
  let jk=0,n=0;for(const k of K)for(let i=2;i<k.length;i++){jk+=len(sub(sub(k[i],k[i-1]),sub(k[i-1],k[i-2])))*60;n++}
  let jl=0;for(let i=1;i<L.length;i++)jl+=Math.abs(L[i]-L[i-1]);out[name]=[+(jk/n).toFixed(3),+(jl/(L.length-1)*1000).toFixed(2)]}return out}
/* dev: does the clip itself plant its feet? Replays a movement clip with its original travel; returns, for the planted foot,
   its average backwards speed in the in-place pose vs the travel speed (ratio 1 = consistent) */
function clipCheck(name,id='vet'){const a=AS[id],J=a.J,c=a.clips.find(x=>x.name===name);if(!c)return null;const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16),R=a.root;
  const tr=f=>{const k=f/(c.n-1),x=c.drift[0]*k,z=c.drift[2]*k;return[R[0]*x+R[8]*z,R[2]*x+R[10]*z]};let foot=0,trav=0,n=0,prev=null;
  for(let f=0;f<c.n;f++){sample(a,c,f,q,t,false);fk(a,W,q,t);const L=v3(W,J.LeftFoot*16),Rt=v3(W,J.RightFoot*16),k=L[1]<Rt[1]?L:Rt,T=tr(f);
    if(prev&&prev.low===(L[1]<Rt[1])){foot+=Math.hypot(k[0]-prev.k[0],k[2]-prev.k[2]);trav+=Math.hypot(T[0]-prev.T[0],T[1]-prev.T[1]);n++}prev={low:L[1]<Rt[1],k,T}}
  return{footBack:+(foot/n*c.fps).toFixed(2),travel:+(trav/n*c.fps).toFixed(2),ratio:+(foot/trav).toFixed(2)}}
/* dev: slip of the clip in its own world (in-place pose + its original travel), same planted test as slip() */
function clipSlip(name,id='vet'){const a=AS[id],J=a.J,c=a.clips.find(x=>x.name===name);const q=new Float32Array(a.nJ*4),t=new Float32Array(3),W=new Float32Array(a.nJ*16),R=a.root;
  const tr=[[],[]];for(let f=0;f<c.n*3;f++){const ff=f%(c.n-1),loops=Math.floor(f/(c.n-1));sample(a,c,ff,q,t,true);fk(a,W,q,t);const k=(ff+loops*(c.n-1))/(c.n-1),x=c.drift[0]*k,z=c.drift[2]*k,ox=R[0]*x+R[8]*z,oz=R[2]*x+R[10]*z;
    ['LeftFoot','RightFoot'].forEach((n,i)=>{const v=v3(W,J[n]*16);tr[i].push([v[0]+ox,v[1],v[2]+oz])})}
  let tot=0,n=0;tr.forEach((T_,k)=>{const O=tr[1-k],lo=Math.min(...T_.map(v=>v[1]));for(let i=1;i<T_.length;i++)if(T_[i][1]<lo+.03&&T_[i-1][1]<lo+.03&&T_[i][1]<O[i][1]-.01&&T_[i-1][1]<O[i-1][1]-.01){tot+=Math.hypot(T_[i][0]-T_[i-1][0],T_[i][2]-T_[i-1][2])*c.fps;n++}});
  return n?+(tot/n).toFixed(2):null}
function slip(cases,id='vet'){const a=AS[id];if(!a||!a.ready)return null;const J=a.J,out={};
  for(const[name,st,sp,dir]of cases){const p=Object.assign({x:0,y:0,z:0,yaw:0,pitch:0,vx:0,vz:0,vy:0,ground:true,crouch:false,prone:false,dead:false,op:id},st);
    const s={a,...stateOf({},a)};ST.delete('preview');const dt=1/60,tr=[[],[]];
    for(let i=0;i<240;i++){p.vx=-Math.sin(dir)*sp;p.vz=-Math.cos(dir)*sp;p.x+=p.vx*dt;p.z+=p.vz*dt;s.t0=performance.now()-1000*dt;pose(p,a,s);
      if(i<60)continue;['LeftFoot','RightFoot'].forEach((n,k)=>{const j=J[n],W=s.W;tr[k].push([W[j*16+12]+p.x,W[j*16+13]+(s.lift||0),W[j*16+14]+p.z])})}
    /* planted = near its lowest and the lower of the two feet (a walking foot swings past close to the ground) */
    let tot=0,n=0;tr.forEach((T_,k)=>{const O=tr[1-k],lo=Math.min(...T_.map(v=>v[1]));for(let i=1;i<T_.length;i++)if(T_[i][1]<lo+.03&&T_[i-1][1]<lo+.03&&T_[i][1]<O[i][1]-.01&&T_[i-1][1]<O[i-1][1]-.01){tot+=Math.hypot(T_[i][0]-T_[i-1][0],T_[i][2]-T_[i-1][2])/dt;n++}});
    out[name]=n?+(tot/n).toFixed(2):null}
  return out}
/* the skinned models are built 12% bigger than the box operators (HEAD_Y in tools/chars/build_char.py); hitboxes follow */
const HB=1.12;
return{get on(){return on},set on(v){on=!!v},get frame(){return SKF},get prof(){return PROF},set legacy(v){LEGACY=!!v},set exo(v){EXO_ON=!!v},get exo(){return EXO_ON},set skip(v){SKIP=!!v},set lod(v){LOD_FORCE=v||null},set animFull(v){ANIM_FULL=!!v},set animEvery(v){ANIM_EVERY=v|0},set pxk(v){PXK=+v||1},set part(v){DEVPART=v|0},set lodOld(v){LOD_OLD=!!v},screenPx,mySkin,rollSkin,SKIN_SOON,EXO_FILES,set ikFar(v){IK_FAR=v},set prof(v){PROF=v?Object.assign({pose:0,bones:0,n:0,skip:0,clk:()=>performance.now(),sec:{},last:0,mark(n){const t=this.clk();if(n)this.sec[n]=(this.sec[n]||0)+t-this.last;this.last=t}},v):null},_draw:p=>drawSkinned(p),_tick:()=>{SKF++},_poseN(p,n){const a=AS.vet,s=stateOf(p,a);const t0=PROF?PROF.clk():performance.now();for(let i=0;i<n;i++){s.t0-=16.7;pose(p,a,s);bones(a,s)}return((PROF?PROF.clk():performance.now())-t0)/n},AS,ST,FILES,load,bench,sweep,slip,trace,knees,jitter,clipCheck,clipSlip,stairTest,eyeFor,HB,set wallOff(v){WALL_OFF=!!v},set thrFP(v){THR_FP=v},thrNozzles,thrGap,hitTest,drawGunAt,gunLift,gunCornersW(w,M){const C=gunCorners(w);return C&&C.map(c=>[M[0]*c[0]+M[4]*c[1]+M[8]*c[2]+M[12],M[1]*c[0]+M[5]*c[1]+M[9]*c[2]+M[13],M[2]*c[0]+M[6]*c[1]+M[10]*c[2]+M[14]])},dropAnimating,set flashT(v){FLASH_T=v},set hbGen(v){HB_GEN=v},set headR(v){HEAD_R=v},lodFor,gunArtOn(id,v){GUN_ART[id]=v?(GUN_ART['_'+id]||GUN_ART[id]):(GUN_ART['_'+id]=GUN_ART[id],null)},set nmOff(v){NM_OFF=!!v},set nmY(v){gl.useProgram(prog);gl.uniform1f(U.uChNY,v)},SKINS,SKIN_IDS,fpSkin:()=>{if(!me)return SKINS.urban;me.skin=mySkin()||undefined;return skinFor(me)},SLIDE,DIVE,rlOf,set stairHips(v){STAIR_HIPS=v},set lockOff(v){LOCK_OFF=!!v}}})();
