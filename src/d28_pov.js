/* ================= Seeing it through their eyes =================
   The killcam and first-person spectating now show what that player was actually doing: aiming down sights (the
   sight picture or the scope, zoomed in like yours would be), reloading, sprinting, the gun kicking and the muzzle
   flash when they fire, and their real attachments. Every player carries a smoothed aim amount (adsV):
   yours is your own, bots aim when they have a target, other people send theirs over the network. */
const adsWant=p=>{if(p===me)return adsK;if(p.dead)return 0;const c=curW(p);if(!c||WS(c).melee||WS(c).akimbo||c.rl>0||p.slideT>0)return 0;
  if(!p.bot&&p.adsN!=null)return p.adsN;if(p.sprint)return 0;if(p.ai)return p.ai.tgt?1:0;return T-(p.shotT??-9)<.7?1:0};
{const u0=update;update=function(dt){u0.apply(this,arguments);if(state!=='play')return;
  for(const p of players){if(p===me){p.adsV=adsK;continue}const v=p.adsV||0,w=adsWant(p);p.adsV=v+cl(w-v,-dt*6,dt*6)}}}
{const f0=fire;fire=function(p){const r=f0.apply(this,arguments);if(r&&p){p.shotT=T;const c=curW(p);if(p!==me&&c&&usesVisualOnlyRecoil(c.id))c.visualKickAt=T}return r}}
/* other people's aim and sprint arrive in their position updates */
{const ps=pushSnap;pushSnap=function(p,s){ps.apply(this,arguments);p.adsN=s[9]!=null?+s[9]:null;p.sprint=!!s[8]}}

/* ---- the scope / sight overlay is drawn after the world, so it needs the same stand-in player ---- */
{const so=scopeOv;scopeOv=function(){const v=KC.on?KC.view:SPV.view;if(!v)return so.apply(this,arguments);const m0=me,a0=adsK;me=v.m;adsK=v.a;try{return so.apply(this,arguments)}finally{me=m0;adsK=a0}}}

/* ---- first-person spectating: render as if we were them ---- */
const SPV={tgt:null,px:null,view:null};
function specFpBegin(){SPV.view=null;if(!specOn()||SPEC.mode!=='fp')return null;const t=specTarget();if(!t||t.dead)return null;
  const now=performance.now(),dt=Math.min(.05,(now-SPEC.lt)/1000||0);SPEC.lt=now;
  if(t!==SPEC.tgt){SPEC.tgt=t;SPEC.sy=t.yaw;SPEC.sp=t.pitch}const k=1-Math.exp(-dt*14);SPEC.sy+=wrapA(t.yaw-SPEC.sy)*k;SPEC.sp+=(t.pitch-SPEC.sp)*k;
  if(SPV.tgt!==t||!SPV.px){SPV.tgt=t;SPV.px={eyeH:t.crouch?1.05:1.6,visY:t.y,sprintK:0}}
  const P=SPV.px,c=curW(t),ads=t.adsV||0,since=T-(t.shotT??-9);
  Object.assign(P,{x:t.x,y:t.y,z:t.z,yaw:SPEC.sy,pitch:SPEC.sp,crouch:t.crouch,prone:t.prone,vx:t.vx||0,vz:t.vz||0,vy:0,ground:t.ground!==false,
    sprint:!!t.sprint&&ads<.3,slideT:t.slideT||0,dead:false,team:t.team,nid:t.nid,w:t.w,wi:t.wi,nades:0,name:t.name,op:t.op,shotT:t.shotT});
  const saved={me,adsK,recoil,flashT,kcHide};me=P;adsK=ads;kcHide=t;
  if(since<.12&&!WS(c).melee){recoil=Math.max(recoil,Math.min(.08,WS(c).rec*.9)*(1-since/.12));if(since<.05)flashT=Math.max(flashT,.05-since)}
  SPV.view={m:P,a:ads};return saved}
function specFpEnd(s){me=s.me;adsK=s.adsK;recoil=s.recoil;flashT=s.flashT;kcHide=s.kcHide}
{const r0=render;render=function(){const s=specFpBegin();try{return r0.apply(this,arguments)}finally{if(s)specFpEnd(s)}}}

/* ---- killcam when a scorestreak killed you ----
   Gun streaks (turret, helicopter) replay from the gun, zoomed in on you. Explosions (bombing run, remote missile)
   replay from above: the missile one drops toward you like the missile did, the bombing run watches from behind. */
const STRK_SRC={gun:{},blast:null};
{const g0=gunShot;gunShot=function(eye,dd,range,owner,dmg,label){STRK_SRC.gun[label]={eye:eye.slice(),t:T,owner};return g0.apply(this,arguments)}}
{const b0=blast;blast=function(owner,bx,by,bz,R0,R1,dmg,label){STRK_SRC.blast={pos:[bx,by,bz],t:T,label,owner};return b0.apply(this,arguments)}}
{const kf=killFx;killFx=function(q,from,hs){const sk=STREAK_DMG,mine=q===me&&from&&from!==me&&sk;kf.apply(this,arguments);if(!mine)return;
  const g=STRK_SRC.gun[sk],b=STRK_SRC.blast;let src=null;
  if(g&&T-g.t<1)src={kind:'gun',eye:g.eye,label:sk};else if(b&&T-b.t<1.5)src={kind:b.label==='REMOTE MISSILE'?'missile':'bomb',pos:b.pos,label:sk};else src={kind:'bomb',pos:[q.x,q.y,q.z],label:sk};
  kcStart(from);if(KC.active&&KC.killer===from){KC.src=src;KC.vic=q}}}
function kcSrcCam(v,src){const c=[v.x,v.y+1.1,v.z],look=(eye,fov)=>{const dx=c[0]-eye[0],dy=c[1]-eye[1],dz=c[2]-eye[2],h=Math.hypot(dx,dz);return{eye,yaw:Math.atan2(-dx,-dz),pitch:Math.atan2(dy,Math.max(.01,h)),fov}};
  const f=cl(KC.pt/Math.max(.1,KC.dur),0,1);
  if(src.kind==='gun'){const d=Math.hypot(c[0]-src.eye[0],c[1]-src.eye[1],c[2]-src.eye[2]);return look(src.eye,cl(2*Math.atan(7/d),25*Math.PI/180,70*Math.PI/180))}
  const p=src.pos;if(src.kind==='missile'){const h=60-48*f;return{eye:[p[0]+2,p[1]+h,p[2]+3],yaw:0,pitch:-1.45,fov:(50-18*f)*Math.PI/180}}
  /* bombing run: a steep view from above, from the clearest of eight sides; head, chest and feet all have to be in view */
  const E=(a,r)=>[c[0]-Math.sin(a)*r*.45,c[1]+r,c[2]-Math.cos(a)*r*.45],clear=e=>los(c,e)&&los([c[0],c[1]+.6,c[2]],e)&&los([c[0],c[1]-.9,c[2]],e);
  if(KC.bombFor!==KC.t0){KC.bombFor=KC.t0;let best=0,bv=-1;for(let i=0;i<8;i++){const a=(v.yaw||0)+Math.PI+i*Math.PI/4;let r=4;while(r<16&&clear(E(a,r+1)))r++;if(r>bv){bv=r;best=a}}KC.bombA=best;KC.bombR=bv}
  return look(E(KC.bombA,KC.bombR),(KC.bombR<8?75:60)*Math.PI/180)}
{const sv0=streakView;streakView=function(){if(KC.on&&KC.cam)return KC.cam;return sv0.apply(this,arguments)}}
