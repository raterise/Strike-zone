/* ======== Controller support (Gamepad API, standard mapping: Xbox / PlayStation pads, incl. the Xbox's Edge browser) ========
   In a match:  left stick move (click L3 to sprint), right stick look (click R3 to melee),
                RT fire, LT aim, A jump, B crouch (hold: prone), X reload / use (hold for objectives), Y switch weapon,
                RB lethal, LB tactical, D-pad up/left/right streaks, D-pad down full map, View scoreboard, Menu pause.
   Menus:       D-pad or left stick moves between buttons, A presses, B goes back.
   Buttons are fed to the game as the player's bound keys, so everything that works on the keyboard works here. Aim assist
   (slowdown near a target, a gentle pull while you're both moving, and a nudge when you start aiming) is only for controllers. */
const PAD={on:false,f:0,s:0,prev:[],sprint:false,focus:null,navT:0,lastShot:0,lastHp:100,aimT:-9};
const PBN={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,VIEW:8,MENU:9,L3:10,R3:11,UP:12,DOWN:13,LEFT:14,RIGHT:15};
const padKey=(a,down)=>{const code=B(a);dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}))};
const padEsc=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true,cancelable:true}));
const dz=(v,d)=>{const a=Math.abs(v);return a<d?0:Math.sign(v)*(a-d)/(1-d)};
function padGet(){const L=navigator.getGamepads?navigator.getGamepads():[];for(const g of L)if(g&&g.connected&&g.mapping==='standard')return g;for(const g of L)if(g&&g.connected)return g;return null}
function padRumble(g,ms,weak,strong){try{const a=g&&g.vibrationActuator;if(a&&a.playEffect)a.playEffect('dual-rumble',{duration:ms,weakMagnitude:weak,strongMagnitude:strong})}catch(e){}}

/* ---- menus: move a highlight between the visible buttons, nearest in the direction pushed ---- */
/* the layer you're looking at: the open screen or dialog on top (settings over the menu, the pause screen over the match) */
function padRoot(){let best=null,bz=-1e9;for(const el of document.querySelectorAll('section.screen,[role=dialog],.modal')){if(el.hidden||el.closest('[hidden]'))continue;const st=getComputedStyle(el);if(st.display==='none'||st.visibility==='hidden')continue;
    const r=el.getBoundingClientRect();if(r.width<50||r.height<50)continue;const z=(parseInt(st.zIndex)||0)*1e4+[...document.querySelectorAll('*')].indexOf(el)*0;if(z>=bz){bz=z;best=el}}return best||document.body}
/* everything you can press there: real controls, plus anything drawn with a pointer cursor (map and mode cards), outermost only */
let PTC={t:0,list:[]};
function padTargets(){const now=performance.now();if(now-PTC.t<200&&PTC.root===padRoot())return PTC.list;const root=padRoot(),out=[];
  for(const el of root.querySelectorAll('*')){if(el.disabled||el.closest('[hidden]'))continue;const tag=el.tagName,ctl=tag==='BUTTON'||tag==='SELECT'||tag==='INPUT'&&el.type!=='hidden'||tag==='A'&&el.hasAttribute('href');
    if(!ctl){const c=getComputedStyle(el).cursor;if(c!=='pointer')continue;const pe=el.parentElement;if(pe&&pe!==root&&getComputedStyle(pe).cursor==='pointer')continue}
    else{const pe=el.parentElement&&el.parentElement.closest('button,a[href]');if(pe&&root.contains(pe))continue}
    const r=el.getBoundingClientRect();if(r.width<4||r.height<4)continue;const st=getComputedStyle(el);if(st.visibility==='hidden'||+st.opacity===0)continue;out.push(el)}
  PTC={t:now,list:out,root};return out}
function padFocus(el){if(PAD.focus)PAD.focus.classList.remove('padfocus');PAD.focus=el;if(el){el.classList.add('padfocus');try{el.focus({preventScroll:false})}catch(e){}el.scrollIntoView&&el.scrollIntoView({block:'nearest'})}}
function padMove(dx,dy){const T0=padTargets();if(!T0.length)return;const cur=PAD.focus&&T0.includes(PAD.focus)?PAD.focus:null;if(!cur){padFocus(T0[0]);return}
  const a=cur.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bs=1e9;
  for(const el of T0){if(el===cur)continue;const r=el.getBoundingClientRect(),x=r.left+r.width/2-ax,y=r.top+r.height/2-ay,along=x*dx+y*dy;if(along<4)continue;const across=Math.abs(x*dy-y*dx),s=along+across*2.2;if(s<bs){bs=s;best=el}}
  if(best)padFocus(best)}
function padPress(){const el=PAD.focus;if(!el||!document.contains(el))return;if(el.tagName==='INPUT'&&el.type==='range')return;el.click()}
function padRange(d){const el=PAD.focus;if(el&&el.tagName==='SELECT'){el.selectedIndex=Math.max(0,Math.min(el.options.length-1,el.selectedIndex+d));el.dispatchEvent(new Event('change',{bubbles:true}));return true}if(!el||el.tagName!=='INPUT'||el.type!=='range')return false;const st=+(el.step||1)||1;el.value=+el.value+d*st;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true}

/* ---- aim assist: the enemy nearest the crosshair that you can actually see ---- */
function padTarget(){if(!me||me.dead)return null;const fx=-Math.sin(me.yaw)*Math.cos(me.pitch),fy=Math.sin(me.pitch),fz=-Math.cos(me.yaw)*Math.cos(me.pitch),ey=me.y+(me.prone?.45:me.crouch?1.05:1.6);
  let best=null,ba=.14;for(const p of players){if(p===me||p.dead||!foe(me,p)||p.ghost&&false)continue;const tx=p.x-me.x,ty=p.y+1.25-ey,tz=p.z-me.z,d=Math.hypot(tx,ty,tz);if(d<1||d>60)continue;
    const c=(tx*fx+ty*fy+tz*fz)/d,ang=Math.acos(Math.min(1,c))*(1+d/120);if(ang>=ba)continue;const r=rayWorld([me.x,ey,me.z],[tx/d,ty/d,tz/d],d);if(r.t<d-.6)continue;ba=ang;best={p,d,yaw:Math.atan2(-tx,-tz),pitch:Math.atan2(ty,Math.hypot(tx,tz)),ang}}return best}
const angD=(a,b)=>{let d=a-b;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d};

let padLastT=performance.now();
function padTick(){requestAnimationFrame(padTick);const now=performance.now(),dt=Math.min(.05,(now-padLastT)/1000);padLastT=now;const g=padGet();
  if(!g){if(PAD.on){PAD.on=false;PAD.f=PAD.s=0;padFocus(null)}return}
  const bt=g.buttons.map(b=>b&&(b.pressed||b.value>.5)),val=i=>g.buttons[i]?g.buttons[i].value:0,was=i=>!!PAD.prev[i],dn=i=>bt[i]&&!was(i),up=i=>!bt[i]&&was(i);
  const ax=g.axes,lx=dz(ax[0]||0,.18),ly=dz(ax[1]||0,.18),rx=dz(ax[2]||0,.12),ry=dz(ax[3]||0,.12);
  const any=bt.some(Boolean)||Math.abs(lx)+Math.abs(ly)+Math.abs(rx)+Math.abs(ry)>0;if(any&&!PAD.on){PAD.on=true;typeof updLockUI==='function'&&updLockUI()}
  if(!PAD.on){PAD.prev=bt;return}
  const inMatch=state==='play'&&!paused&&!loadoutOpen&&!bmapOpen&&$('setM').hidden;
  if(inMatch&&me){padFocus(null);
    /* kill cam / spectating: A skips, like Space */
    if(dn(PBN.A)&&typeof KC!=='undefined'&&KC.on){kcEnd();PAD.prev=bt;return}
    PAD.f=-ly;PAD.s=lx;
    /* sprint: click L3, stays on while the stick is pushed */
    if(dn(PBN.L3)){if(!PAD.sprint){PAD.sprint=true;PAD.spT=T;padKey('sprint',true)}me.dsprint=true}
    if(PAD.sprint){if(Math.hypot(lx,ly)>=.25||PAD.f>0)PAD.spT=T;if(T-PAD.spT>.6||PAD.f<-.3){PAD.sprint=false;me.dsprint=false;padKey('sprint',false)}}
    const binds=[[PBN.A,'jump'],[PBN.B,'crouch'],[PBN.RB,'nade'],[PBN.LB,'tac'],[PBN.R3,'melee'],[PBN.UP,'s1'],[PBN.LEFT,'s2'],[PBN.RIGHT,'s3'],[PBN.DOWN,'map'],[PBN.VIEW,'score']];
    for(const[i,a]of binds){if(dn(i))padKey(a,true);if(up(i))padKey(a,false)}
    if(dn(PBN.X)){padKey('reload',true);padKey('act',true)}if(up(PBN.X)){padKey('reload',false);padKey('act',false)}
    if(dn(PBN.Y)&&me.w&&me.w.length)swapW(me,(me.wi+1)%me.w.length);
    /* triggers */
    const rt=val(PBN.RT)>.35,lt=val(PBN.LT)>.35;
    if(rt&&!PAD.rt){if(me.msl)me.msl.boost=true;else mouse.l=true}if(!rt&&PAD.rt){mouse.l=false;mouse.fired=false}PAD.rt=rt;
    if(lt!==PAD.lt){if(S.adsMode==='toggle'){if(lt)mouse.r=!mouse.r}else mouse.r=lt;if(lt)PAD.aimT=T}PAD.lt=lt;
    if(dn(PBN.MENU)){paused=true;$('pause').hidden=false;clearPlayInput();PAD.f=PAD.s=0;updLockUI();PAD.prev=bt;return}
    /* look: squared response, faster at full tilt; slower aiming down sights */
    const sens=(S.padSens||5)*.55,adsMul=lerp(1,S.adsSens,adsK)*(1-.25*adsK),stun=me.stunT>T?.35:1;
    let vx=Math.sign(rx)*rx*rx*(Math.abs(rx)>.92?1.35:1),vy=Math.sign(ry)*ry*ry;
    const aa=(S.aimAssist??70)/100,tg=aa>0&&!me.drone&&!me.msl?padTarget():null;
    if(tg){const near=1-Math.min(1,tg.ang/.14);vx*=1-.45*aa*near;vy*=1-.45*aa*near;
      /* pull: while you or they are moving, or right after you start aiming */
      const mv=Math.hypot(me.vx||0,me.vz||0)>1||Math.hypot(tg.p.vx||0,tg.p.vz||0)>1,snap=T-PAD.aimT<.35&&adsK>.15;
      const k=(snap?10:mv?4:1.2)*aa*near*(.5+.5*adsK);me.yaw-=angD(me.yaw,tg.yaw)*Math.min(1,k*dt);me.pitch-=angD(me.pitch,tg.pitch)*Math.min(1,k*dt)}
    if(!(typeof streakMouse==='function'&&streakMouse(vx*900*dt,vy*900*dt,.00028*S.sens))){me.yaw-=vx*sens*adsMul*stun*dt;me.pitch=cl(me.pitch-vy*sens*.62*adsMul*stun*dt*(S.invertY?-1:1),-1.45,1.45)}
    /* rumble when you fire and when you're hit */
    if((me.lastShot||0)!==PAD.lastShot){PAD.lastShot=me.lastShot||0;padRumble(g,40,.25,.05)}if(me.hp<PAD.lastHp-1)padRumble(g,160,.3,.6);PAD.lastHp=me.hp}
  else{PAD.f=PAD.s=0;if(PAD.rt||PAD.lt){mouse.l=false;mouse.r=false;PAD.rt=PAD.lt=false}if(PAD.sprint){PAD.sprint=false;padKey('sprint',false)}
    /* menus */
    if(dn(PBN.MENU)&&state==='play'&&paused&&$('setM').hidden){paused=false;$('pause').hidden=true;updLockUI();PAD.prev=bt;return}
    const sx=Math.abs(lx)>.5?Math.sign(lx):0,sy=Math.abs(ly)>.5?Math.sign(ly):0;let mxv=bt[PBN.LEFT]?-1:bt[PBN.RIGHT]?1:sx,myv=bt[PBN.UP]?-1:bt[PBN.DOWN]?1:sy;
    if(mxv||myv){if(now>PAD.navT){if(!(mxv&&!myv&&padRange(mxv)))padMove(mxv,myv);PAD.navT=now+(PAD.held?110:260);PAD.held=true}}else{PAD.held=false;PAD.navT=0}
    if(!PAD.focus||!document.contains(PAD.focus)||!padTargets().includes(PAD.focus)){const t=padTargets();if(t.length)padFocus(t[0])}
    if(dn(PBN.A))padPress();if(dn(PBN.B))padEsc()}
  PAD.prev=bt}
requestAnimationFrame(padTick);
addEventListener('gamepadconnected',()=>{PAD.on=true;typeof updLockUI==='function'&&updLockUI()});
addEventListener('gamepaddisconnected',()=>{if(!padGet()){PAD.on=false;PAD.f=PAD.s=0}});
/* the mouse or keyboard takes over again as soon as they're used */
addEventListener('mousemove',e=>{if(PAD.on&&(Math.abs(e.movementX)>2||Math.abs(e.movementY)>2)){PAD.on=false;padFocus(null);PAD.f=PAD.s=0}});
addEventListener('keydown',e=>{if(e.isTrusted&&PAD.on){PAD.on=false;padFocus(null);PAD.f=PAD.s=0}},true);
{const st=document.createElement('style');st.textContent='.padfocus{outline:3px solid #ffb02e!important;outline-offset:2px;box-shadow:0 0 0 6px rgba(255,176,46,.25)!important}';document.head.appendChild(st)}
/* settings: controller look sensitivity (1-10) and aim assist strength (0-100%) */
{const ps=$('padS'),aa=$('aaS'),sh=()=>{ps.value=S.padSens||5;$('padSV').textContent=S.padSens||5;aa.value=S.aimAssist??70;$('aaV').textContent=(S.aimAssist??70)+'%'};sh();
  ps.oninput=e=>{S.padSens=+e.target.value;sh();save()};aa.oninput=e=>{S.aimAssist=+e.target.value;sh();save()};$('setTabs')&&$('setTabs').addEventListener('click',sh)}
