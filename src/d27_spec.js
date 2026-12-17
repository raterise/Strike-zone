/* ================= S&D spectating =================
   After you die in Search & Destroy: a panel shows who you're watching (their HP and weapon) and your team-mates
   still alive. Left/right click switches player. T cycles the view: first person (smoothed), third person (over the
   shoulder, pulled in when a wall is behind) and a free camera. Free camera moves with your movement keys, jump/crouch
   for up/down and sprint to go faster. When your whole team is out, it switches to the free camera on its own. */
const SPEC={mode:'fp',auto:false,tgt:null,sy:0,sp:0,x:0,y:0,z:0,yaw:0,pitch:0,lt:0,dead0:0};
const specOn=()=>state==='play'&&me&&me.dead&&(MODE.snd||MODE.gf)&&!KC.on&&!(ES&&ES.on);
function specCycle(){SPEC.auto=false;const order=['fp','tp','free'];let i=(order.indexOf(SPEC.mode)+1)%3;if(order[i]!=='free'&&!specTarget())i=2;specSet(order[i])}
function specSet(m){if(m==='free'&&SPEC.mode!=='free'){SPEC.x=camE[0];SPEC.y=camE[1];SPEC.z=camE[2];SPEC.yaw=camY;SPEC.pitch=camP}SPEC.mode=m}
addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat&&specOn()&&playInputActive()){e.preventDefault();specCycle()}});
addEventListener('mousedown',e=>{if(specOn()&&SPEC.mode==='free'&&specTarget()&&isLocked()){SPEC.auto=false;specSet(SPEC.prev||'fp')}},true);
{const sm=streakMouse;streakMouse=function(mx,my,k){if(specOn()&&SPEC.mode==='free'){SPEC.yaw-=mx*k;SPEC.pitch=cl(SPEC.pitch-my*k*(S.invertY?-1:1),-1.5,1.5);return true}return sm.apply(this,arguments)}}
function specFwd(yaw,pitch){return[-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)]}
/* the camera: streakView is how the renderer lets something else take over the view */
{const sv0=streakView;streakView=function(){const v=sv0.apply(this,arguments);if(v||!specOn())return v;
  const now=performance.now(),dt=Math.min(.05,(now-SPEC.lt)/1000||0);SPEC.lt=now;const fov=S.fov*Math.PI/180;
  let t=specTarget();if(!t&&SPEC.mode!=='free'){SPEC.prev=SPEC.mode;specSet('free');SPEC.auto=true}
  if(t&&SPEC.auto&&SPEC.mode==='free'){SPEC.auto=false;specSet(SPEC.prev||'fp')}
  if(SPEC.mode==='free'){const f=specFwd(SPEC.yaw,SPEC.pitch),r=[Math.cos(SPEC.yaw),0,-Math.sin(SPEC.yaw)],s=(K('sprint')?20:9)*dt;
    const mf=(K('fwd')?1:0)-(K('back')?1:0),mr=(K('right')?1:0)-(K('left')?1:0),mu=(K('jump')?1:0)-(K('crouch')?1:0);
    SPEC.x=cl(SPEC.x+(f[0]*mf+r[0]*mr)*s,-MAP*1.4,MAP*1.4);SPEC.y=cl(SPEC.y+(f[1]*mf+mu)*s,.4,70);SPEC.z=cl(SPEC.z+(f[2]*mf+r[2]*mr)*s,-MAP*1.4,MAP*1.4);
    specP=null;return{eye:[SPEC.x,SPEC.y,SPEC.z],yaw:SPEC.yaw,pitch:SPEC.pitch,fov}}
  if(t!==SPEC.tgt){SPEC.tgt=t;SPEC.sy=t.yaw;SPEC.sp=t.pitch}
  const k=1-Math.exp(-dt*14);SPEC.sy+=wrapA(t.yaw-SPEC.sy)*k;SPEC.sp+=(t.pitch-SPEC.sp)*k;
  const h=eyeOf(t);
  if(SPEC.mode==='fp'){specP=t;return{eye:[h[0],h[1]+.05,h[2]],yaw:SPEC.sy,pitch:SPEC.sp,fov}}
  /* third person: over the right shoulder, pulled in front of any wall */
  const f=specFwd(SPEC.sy,SPEC.sp*.6),r=[Math.cos(SPEC.sy),0,-Math.sin(SPEC.sy)],want=[h[0]-f[0]*3.1+r[0]*.6,h[1]-f[1]*3.1+.4,h[2]-f[2]*3.1+r[2]*.6];
  let lo=0,hi=1;if(!los(h,want)){for(let i=0;i<6;i++){const m=(lo+hi)/2;if(los(h,[h[0]+(want[0]-h[0])*m,h[1]+(want[1]-h[1])*m,h[2]+(want[2]-h[2])*m]))lo=m;else hi=m}}else lo=1;
  const u=Math.max(0,lo-.08);specP=null;return{eye:[h[0]+(want[0]-h[0])*u,h[1]+(want[1]-h[1])*u,h[2]+(want[2]-h[2])*u],yaw:SPEC.sy,pitch:SPEC.sp*.6,fov}}}
/* the panel */
{const hd=hud;hud=function(){const r=hd.apply(this,arguments);const el=$('spec');if(!el)return r;const on=specOn();
  $('hud').classList.toggle('specm',!!(on&&SPEC.dead0>0&&performance.now()-SPEC.dead0>=2200));
  if(!on){if(!el.hidden)el.hidden=true;if(me&&!me.dead)SPEC.dead0=0;return r}
  if(!SPEC.dead0)SPEC.dead0=performance.now();const early=performance.now()-SPEC.dead0<2200;
  if(!early)$('death').hidden=true;el.hidden=early;if(early)return r;
  const t=specTarget(),free=SPEC.mode==='free',mates=alive(me.team);
  const vn={fp:'FIRST PERSON',tp:'THIRD PERSON',free:'FREE CAMERA'}[SPEC.mode];
  el.innerHTML=(free?`<small>${t?'FREE CAMERA':'YOUR TEAM IS OUT · FREE CAMERA'}</small>`:`<small>SPECTATING</small><b style="color:${TEAMS[t.team].css}">${esc(t.name)}</b>
    <div class="sph"><i style="width:${Math.max(0,Math.min(100,t.hp))}%"></i></div><p>${Math.max(0,Math.round(t.hp))} HP · ${WEP[curW(t).id]?WEP[curW(t).id].n:''}${t.k?` · ${t.k} K`:''}</p>`)+
    (mates.length?`<div class="spm">${mates.map(p=>`<span class="${p===t&&!free?'on':''}"><em>${esc(p.name)}</em><i style="width:${Math.max(0,Math.min(100,p.hp))}%"></i></span>`).join('')}</div>`:'')+
    `<div class="spk">${t?`<kbd>LMB</kbd><kbd>RMB</kbd> switch · `:''}${vn} · <kbd>T</kbd> change view${free?` · <kbd>${keyName(B('fwd'))}${keyName(B('left'))}${keyName(B('back'))}${keyName(B('right'))}</kbd> move · <kbd>${keyName(B('jump'))}</kbd>/<kbd>${keyName(B('crouch'))}</kbd> up/down · <kbd>${keyName(B('sprint'))}</kbd> fast`:''}</div>`;
  return r}}
