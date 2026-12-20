/* ================= Audio ================= */
let ac=null,master,nbuf;
function audio(){try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=(S.vol==null?80:S.vol)/100;master.connect(ac.destination);nbuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;/* the 2.2 s reverb is built here, on the first click, instead of on the first gunshot */audioFx()}if(ac.state==='suspended')ac.resume()}catch(e){ac=null}}
function nz(dur,vol,f,type,pan,q){const t=ac.currentTime,s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;fl.type=type||'lowpass';fl.frequency.value=f;if(q)fl.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  let n=s.connect(fl).connect(g);if(pan!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=cl(pan,-1,1);n=n.connect(p)}n.connect(master);s.start(t,Math.random()*.5);s.stop(t+dur)}
function tn(f,dur,vol,type,slide,pan){const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  let n=o.connect(g);if(pan!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=cl(pan,-1,1);n=n.connect(p)}n.connect(master);o.start(t);o.stop(t+dur+.02)}
function sfx(k,id,dist,ang){if(!ac)return;try{const pan=ang!=null?-Math.sin(ang):null;
  if(k==='shot'){if(WEP[id]&&WEP[id].melee){nz(.12,.25,2500,'bandpass',null,3);return}gunSnd(id)}
  else if(k==='far')farSnd(id,dist,pan);
  else if(k==='hit')hitSnd(id==='hs');else if(k==='kill')killSnd(id==='hs');
  else if(k==='hurt'){tn(120,.2,.3,'sawtooth',.5);nz(.15,.25,500)}else if(k==='reload'){nz(.05,.2,3000,'bandpass',null,8);setTimeout(()=>nz(.06,.22,2200,'bandpass',null,8),420);setTimeout(()=>nz(.05,.25,3400,'bandpass',null,8),900)}
  else if(k==='boom')boomSnd(dist);else if(k==='ksready'){[660,880,1320].forEach((f,i)=>setTimeout(()=>tn(f,.12,.1,'square',1.01),i*85))}else if(k==='ksuse'){nz(.09,.12,2600,'bandpass',null,6);tn(1250,.06,.07,'square');setTimeout(()=>tn(950,.08,.07,'square'),90)}else if(k==='kswarn'){tn(440,.2,.12,'sawtooth');setTimeout(()=>tn(330,.28,.12,'sawtooth'),230)}else if(k==='emp'){tn(1600,.9,.14,'sawtooth',.08);nz(1.2,.3,1400,'lowpass')}else if(k==='beep'){const v=cl(1-(dist||0)/70,.06,1)*.22;tn(1750,.09,v,'square')}else if(k==='slide')nz(.6,.12,900,'lowpass');else if(k==='dry')nz(.03,.15,4000,'bandpass',null,10);else if(k==='swap')nz(.06,.15,2500,'bandpass',null,6);else if(k==='step')nz(.06,.08,500,'lowpass');else if(k==='estep'){const v=cl(1-(dist||0)/22,0,1)*.12;if(v>.005)nz(.05,v,420,'lowpass',pan)}else if(k==='qshot')qshotSnd(id);else if(k==='flash'){nz(.5,.6,6000,'highpass');tn(3200,1.2,.05,'sine')}}catch(e){}}
/* ================= Input ================= */
let noLock=false,wasLocked=false,lastMX=null,lastMY=null,lockTry=0,lockFails=0;
const isLocked=()=>document.pointerLockElement===C;
const playInputActive=()=>state==='play'&&!paused&&!loadoutOpen&&!bmapOpen&&!document.hidden;
function clearPlayInput(){
  keys={};mouse.l=mouse.r=mouse.fired=false;lastMX=lastMY=null;fwdTapT=-Infinity;
  $('board').hidden=true;
  if(!me)return;
  me.dsprint=me.sprintT=me.jumpReq=me.noJump=false;me.jbuf=0;
  if(me.ground&&!(me.slideT>0)&&!me.mantle)me.vx=me.vz=0;
}
function lockMouse(){if(isLocked())return;lockTry=performance.now();const plain=()=>{try{const r=C.requestPointerLock();if(r&&r.catch)r.catch(lockFailed)}catch(e){lockFailed()}};
  try{const r=C.requestPointerLock({unadjustedMovement:true});if(r&&r.catch)r.catch(plain);else if(!r)return}catch(e){plain()}}
let failTry=-1;function lockFailed(){if(failTry===lockTry)return;failTry=lockTry;setTimeout(()=>{if(isLocked())return;lockFails++;noLock=true;if(lockFails===1)lockHint();updLockUI()},450)}
function lockHint(){if(state==='play')msg('MOUSE NOT CAPTURED','Open the game in its own Chrome/Edge tab (not a preview window) so the mouse can be captured',4)}
function updLockUI(){document.body.classList.toggle('playing',state==='play'&&!paused);const el=$('clk');if(el)el.hidden=!(state==='play'&&!paused&&!isLocked()&&!PAD.on)}
document.addEventListener('pointerlockerror',lockFailed);
document.addEventListener('pointerlockchange',()=>{const L=isLocked();if(L){wasLocked=true;noLock=false;lockFails=0;lastMX=null;if($('msg').textContent==='MOUSE NOT CAPTURED')msgT=0}
  if(!L&&state==='play'&&wasLocked){clearPlayInput();if(!paused&&!loadoutOpen&&!bmapOpen&&!window.__noPause){paused=true;$('pause').hidden=false}}updLockUI()});
addEventListener('blur',()=>{if(state==='play'){clearPlayInput();if(!paused&&!window.__noPause){paused=true;$('pause').hidden=false;if(isLocked())document.exitPointerLock()}}updLockUI()});
addEventListener('mousemove',e=>{if(!playInputActive()||!me)return;const L=isLocked();let mx=e.movementX||0,my=e.movementY||0;
  if(!L){if(!noLock)return;if(lastMX==null){lastMX=e.clientX;lastMY=e.clientY;return}mx=(e.clientX-lastMX)*1.6;my=(e.clientY-lastMY)*1.6;lastMX=e.clientX;lastMY=e.clientY}
  mx=cl(mx,-250,250);my=cl(my,-250,250);const k=S.sens*.00028*lerp(1,S.adsSens,adsK)*(me.stunT>T?.35:1);if(streakMouse(mx,my,S.sens*.00028))return;me.yaw-=mx*k;me.pitch=cl(me.pitch-my*k*(S.invertY?-1:1),-1.45,1.45)});
addEventListener('mousedown',e=>{if(!playInputActive())return;if(KC.on){kcEnd();return}if(MODE.snd&&me&&me.dead&&isLocked()){snd.specI+=e.button===2?-1:1;return}if(!isLocked()){lockMouse();if(!noLock)return}if(me&&me.msl){if(e.button===0)me.msl.boost=true;return}if(me&&me.drone)return;if(e.button===0)mouse.l=true;if(e.button===2)mouse.r=S.adsMode==='toggle'?!mouse.r:true});
addEventListener('mouseup',e=>{if(e.button===0){mouse.l=false;mouse.fired=false}if(e.button===2&&S.adsMode!=='toggle')mouse.r=false});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(state==='play'&&me&&!paused&&!bmapOpen)swapW(me,(me.wi+(e.deltaY>0?1:me.w.length-1))%me.w.length)},{passive:true});
addEventListener('keydown',e=>{if(KC.on&&state==='play'&&(isK(e,'jump')||e.code==='Space'||e.code==='Enter')){e.preventDefault();kcEnd();return}if(bmapOpen){if(e.code==='Escape')closeBombMap(false);if(e.code==='KeyQ')bmapSel.a-=.15;if(e.code==='KeyE')bmapSel.a+=.15;if(e.code==='Enter')closeBombMap(true);e.preventDefault();return}
  if(loadoutOpen){if(e.code==='Escape'||e.code==='Enter')closeLoadout();return}if(state!=='play')return;if(e.code.startsWith('Arrow'))e.preventDefault();
  if(e.code==='Escape'&&!$('setM').hidden){$('setOk').click();return}if(e.code==='Escape'&&!isLocked()){if(e.repeat)return;paused=!paused;$('pause').hidden=!paused;clearPlayInput();if(!paused)lockMouse();updLockUI();return}
  // An already-held key may keep repeating after the match loses and regains focus.
  if(!me||!playInputActive()||(e.repeat&&!keys[e.code]))return;
  keys[e.code]=true;if(isK(e,'load')&&me.dead){openLoadout();return}if(isK(e,'score')){e.preventDefault();$('board').hidden=false;renderBoard()}if(isK(e,'map')&&state==='play'){FULLMAP=!FULLMAP}
  if(me.drone||me.msl){if(isK(e,'act')&&me.drone)endDrone();return}if(isK(e,'reload'))reload(me);if(isK(e,'w1'))swapW(me,0);if(isK(e,'w2'))swapW(me,1);if(isK(e,'w3'))swapW(me,2);if(isK(e,'s1'))useSlot(0);if(isK(e,'s2'))useSlot(1);if(isK(e,'s3'))useSlot(2);if(isK(e,'s4'))useBonus();if(isK(e,'crouch')&&!e.repeat){const tap2=T-(me.cDown??-9)<.3;me.cDown=T;me.pHold=false;const hs0=Math.hypot(me.vx,me.vz);
    /* double-tap crouch while moving: dive */
    if(tap2&&!me.prone&&!me.mantle&&hs0>3&&(me.ground||me.slideT>0)){goProne(me,true);me.cWasUp=true}
    else if(me.prone){if(canCrouchUp(me)){me.prone=false;me.crouch=true;me.cWasUp=true}}
    else if(me.sprint&&me.ground){startSlide(me);me.cWasUp=false}
    /* crouch just before landing, or just after, at speed: slide straight on (chaining) */
    else if(!me.ground&&hs0>5&&!(me.slideT>0)&&!me.mantle){me.slideBuf=T+.2;me.crouch=true;me.cWasUp=false}
    else if(me.ground&&hs0>5&&T-(me.landT||-9)<.15&&!(me.slideT>0)){startSlide(me,true);me.cWasUp=false}
    else if(!(me.slideT>0)){if(S.crouchMode==='hold'){me.crouch=true;me.cWasUp=false}else{me.crouch=!me.crouch;me.cWasUp=!me.crouch}}}if(isK(e,'melee'))melee(me);if(isK(e,'nade'))throwEquip(me,me.lethal||'frag');if(isK(e,'tac'))throwEquip(me,me.tac||'flash');if(isK(e,'ads')&&!e.repeat){mouse.r=!mouse.r}if(isK(e,'sprint')&&S.sprintMode==='toggle'&&!e.repeat)me.sprintT=!me.sprintT;if(isK(e,'prone')&&!e.repeat){if(me.prone){if(canCrouchUp(me)&&canStand(me)){me.prone=false;me.crouch=false}else if(canCrouchUp(me)){me.prone=false;me.crouch=true}}else if(me.ground){me.slideT=0;goProne(me)}}
  /* double-tap A or D: dash sideways. Once in the air until you land; on the ground every 0.6 s */
  /* mid-air, double-tap W or S dashes forward or back (sharing the one air dash); on the ground double-tap W is sprint */
  if((isK(e,'fwd')||isK(e,'back'))&&!e.repeat&&!me.ground&&!me.prone&&!me.mantle&&!(me.slideT>0)){const F=isK(e,'fwd'),k=F?'tf':'tb',now=T;
    if(now-(me[k]??-9)<.22&&tryDash(F?'f':'b'))me[k]=-9;else me[k]=now}
  if((isK(e,'left')||isK(e,'right'))&&!e.repeat){const L=isK(e,'left'),k=L?'tl':'tr',now=T;if(now-(me[k]??-9)<.22&&tryDash(L?'l':'r'))me[k]=-9;else me[k]=now}
  if(isK(e,'jump')){e.preventDefault();if(e.repeat)return;if(me.prone){me.jbuf=0;me.noJump=true;if(canCrouchUp(me)){me.prone=false;me.crouch=true}return}me.jbuf=T+.15;me.jPressT=T;if(me.slideT>0){me.slideT=0;me.crouch=false;me.jumpReq=true}else if(me.crouch&&me.ground&&canStand(me)){me.crouch=false;me.noJump=true}}});
/* Key releases are also caught early on the document, and matched by the key as well as its position: on some Windows
   setups (a text box still focused, an input-method tool) the release arrives oddly or not at the window, and a held W
   then never let go (reported on a work laptop, online only). A release with no usable code lets go of everything. */
const KEYMAP={w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',c:'KeyC',e:'KeyE',q:'KeyQ',r:'KeyR',v:'KeyV',g:'KeyG',f:'KeyF',l:'KeyL',' ':'Space',shift:'ShiftLeft',control:'ControlLeft'};
function releaseKey(e){if(e.code)keys[e.code]=false;const k=(e.key||'').toLowerCase();if(KEYMAP[k])keys[KEYMAP[k]]=false;if(k==='shift')keys.ShiftRight=false;if(!e.code||k==='process'||k==='unidentified'){for(const c in keys)keys[c]=false}}
document.addEventListener('keyup',releaseKey,true);
addEventListener('keyup',e=>{releaseKey(e);if(isK(e,'score'))$('board').hidden=true;if(!me)return;if(isK(e,'jump'))me.noJump=false;
  const forwardReleased=isK(e,'fwd');
  if(forwardReleased){me.dsprint=false;me.sprintT=false}
  const forwardAxis=forwardReleased||isK(e,'back'),strafeAxis=isK(e,'left')||isK(e,'right');
  /* releasing a key stops you dead on the ground, but not at bunny-hop speed or just after landing (key swaps mid-hop) */
  if((forwardAxis||strafeAxis)&&state==='play'&&!me.dead&&me.ground&&!(me.slideT>0)&&!me.mantle&&T-(me.landT||-9)>.2&&Math.hypot(me.vx,me.vz)<7.2){
    const forwardHeld=K('fwd')||K('back')||Math.abs(PAD.f)>.3,strafeHeld=K('left')||K('right')||Math.abs(PAD.s)>.3;
    if(!forwardHeld&&!strafeHeld){me.vx=0;me.vz=0}
    else if((forwardAxis&&!forwardHeld)||(strafeAxis&&!strafeHeld)){
      // Stop on the released axis while preserving any direction still held.
      const x=forwardAxis?-Math.sin(me.yaw):Math.cos(me.yaw);
      const z=forwardAxis?-Math.cos(me.yaw):-Math.sin(me.yaw);
      const speed=me.vx*x+me.vz*z;
      me.vx-=x*speed;me.vz-=z*speed;
    }
  }
  if(isK(e,'crouch'))me.pHold=false;
  if(isK(e,'crouch')&&S.crouchMode!=='toggle'&&(S.crouchMode==='hold'||T-(me.cDown||0)>.28)&&me.crouch&&!me.prone&&!(me.slideT>0)&&!me.cWasUp&&canStand(me))me.crouch=false});
/* dash: 'l'/'r' sideways (on the ground every 0.6 s, or once in the air), 'f'/'b' only in the air (sharing the one air dash).
   Keyboard: double-tap A/D (W/S in the air). Controller: click L3 with the stick pushed that way. Returns true if it dashed. */
function tryDash(dir){if(!me||me.prone||me.mantle||me.slideT>0)return false;const now=T;
  if(dir==='f'||dir==='b'){if(me.ground||me.dashAir)return false;const F=dir==='f',fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw),cur=me.vx*fx+me.vz*fz,want=F?Math.max(cur+3,DASH_V):-DASH_V,add=want-cur;me.vx+=fx*add;me.vz+=fz*add;me.dashAir=true;me.vy=Math.max(me.vy,.8)}
  else{if(!(me.ground?now-(me.dashT??-9)>.6:!me.dashAir))return false;const s=dir==='l'?-1:1,rx=Math.cos(me.yaw),rz=-Math.sin(me.yaw),side=me.vx*rx+me.vz*rz,add=s*DASH_V-side;me.vx+=rx*add;me.vz+=rz*add;if(!me.ground){me.dashAir=true;me.vy=Math.max(me.vy,.8)}}
  me.dashT=now;me.dashDir=dir;movePuff(me,5);sfx('slide');return true}
/* a small puff of dust at the feet for dashes, double jumps and dive landings */
function movePuff(p,n){for(let i=0;i<n;i++)parts.push({x:p.x+R(-.25,.25),y:p.y+.08,z:p.z+R(-.25,.25),vx:R(-1.2,1.2)-p.vx*.1,vy:R(.2,1),vz:R(-1.2,1.2)-p.vz*.1,t:.35,c:[.55,.52,.46],s:.09})}
/* prone: lie down on the spot, or dive forward when sprinting or sliding */
function goProne(p,dive){if(p.mantle||p.dead)return;if(dive){const f=dirOf(p.yaw,0),hs=Math.max(6.5,Math.hypot(p.vx,p.vz));p.vx=f[0]*hs;p.vz=f[2]*hs;p.vy=3.2;p.ground=false;p.slideT=0;p.diveT=T;sfx('slide')}else if(!p.ground)return;p.prone=true;p.crouch=true;p.sprint=false}
/* ================= Update ================= */
function update(dt){if(state!=='play')return;if(preT>0){preTick(dt);netTick(dt);return}nukeTick(dt);if(nuke&&nuke.t<=0)return;T+=dt;matchT-=dt;msgT-=dt;flashT-=dt;hitT-=dt;dmgT-=dt;meleeT-=dt;shake*=Math.exp(-dt*6);recoil*=Math.exp(-dt*7);
  const frozen=MODE.snd&&(snd.phase==='freeze'||snd.phase==='post'),busy=MODE.snd&&me&&me.plantP>0;
  if(me&&!me.dead&&(me.drone||me.msl)){moveBody(me,dt,0,0,0,false);tickWeapon(me,dt);adsK=0}
  else if(me&&!me.dead){const input=playInputActive(),ak=input?2.2*(1-adsK*.5)*dt*(S.sens/7):0;me.yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*ak;me.pitch=cl(me.pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*ak*.7,-1.45,1.45);
    const f=input?cl((K('fwd')?1:0)-(K('back')?1:0)+PAD.f,-1,1):0,s=input?cl((K('right')?1:0)-(K('left')?1:0)+PAD.s,-1,1):0;
    /* hold crouch ~0.4 s to go prone (after a slide: 0.4 s after it ends; slides are never cut short). Not in hold-to-crouch
       mode, which uses the prone key. Double-tap crouch while moving dives. Sprint gets you up */
    if(input&&!me.prone&&!me.pHold&&K('crouch')&&me.cDown!=null&&S.crouchMode!=='hold'&&T-Math.max(me.cDown,me.slideEndT||-9)>.4&&!me.mantle&&me.ground&&!(me.slideT>0)){me.pHold=true;goProne(me)}
    if(me.prone&&input&&f>0&&(K('sprint')||me.dsprint||S.sprintMode==='auto'&&!PAD.on)&&T-(me.diveT||-9)>.6&&canCrouchUp(me)&&canStand(me)){me.prone=false;me.crouch=false}
adsK+=((input&&mouse.r&&!(me.slideT>0)&&!WS(curW(me)).melee&&!WS(curW(me)).akimbo?1:0)-adsK)*Math.min(1,dt*11*(WS(curW(me)).adsMul||1));
    const wasSp=me.sprint,kbSp=PAD.on?'hold':S.sprintMode;me.sprint=(me.dsprint||kbSp==='auto'?true:kbSp==='toggle'?!!me.sprintT:(K('sprint')||(B('sprint')==='ShiftLeft'&&keys.ShiftRight)))&&f>0&&!mouse.r&&adsK<.2&&(!mouse.l||hasPerk(me,'firesprint'))&&curW(me).rl<=0&&!(me.slideT>0)&&!me.prone;
    if(me.sprint&&me.crouch){if(canStand(me))me.crouch=false;else me.sprint=false}if(wasSp&&!me.sprint)me.sprintOut=T+.12;if(f<=0){me.sprintT=false;me.dsprint=false}
    const fx=-Math.sin(me.yaw),fz=-Math.cos(me.yaw),rx=Math.cos(me.yaw),rz=-Math.sin(me.yaw);let wx=fx*f+rx*s,wz=fz*f+rz*s;const L=Math.hypot(wx,wz);if(L>0){wx/=L;wz/=L}
    const W=wd(me);let sp=(me.sprint?6.9:me.prone?1.3:me.crouch?2.9:4.8)*W.spd*(1-adsK*.38)*(me.stunT>T?.5:1);
    if(me.slideT>0){/* slide: carries momentum, slows with friction, can be steered a little */
      me.slideT-=dt;me.slideV=Math.max(0,me.slideV-dt*(me.ground?7.5:1.5));const k=Math.min(1,dt*1.6);me.slX=lerp(me.slX,fx,k);me.slZ=lerp(me.slZ,fz,k);const n=Math.hypot(me.slX,me.slZ)||1;me.slX/=n;me.slZ/=n;
      sp=me.slideV;wx=me.slX;wz=me.slZ;me.crouch=true;
      if(me.slideT<=0||me.slideV<3.4){me.slideT=0;me.slideEndT=T;/* come out of the slide standing if still pushing forward, crouched otherwise */if(f>0&&!K('crouch')&&canStand(me))me.crouch=false}}
    const jb=me.jumpReq||(me.jbuf>T&&!me.noJump);me.jumpReq=false;const wasG=me.ground,vy0=me.vy;
    /* mantle: jump at a ledge or low wall to climb it; holding jump in the air grabs ledges too */
    if(!me.mantle&&!me.prone&&!frozen&&!busy&&!(me.slideT>0)&&f>=0){if(jb)me.mantle=mantleTry(me,fx,fz,!me.ground);else if(K('jump')&&!me.ground&&f>0&&me.vy<2.5)me.mantle=mantleTry(me,fx,fz,true);if(me.mantle){me.jbuf=0;me.crouch=false;sfx('slide')}}
    /* jump: buffered presses and a short grace after running off a ledge */
    let jump=false;const fresh=me.jPressT!=null&&me.jPressT!==me.jUsedT&&T-me.jPressT<.06;
    if(jb&&!me.mantle&&!me.crouch&&!me.prone&&!(me.slideT>0)&&(me.ground||T-(me.lastG||-9)<.12)&&me.vy<=.5){jump=true;me.ground=true;me.jbuf=0;me.jUsedT=me.jPressT;
      /* a jump right as you land keeps your speed and adds a little (bunny-hop), up to the cap */
      if(T-(me.landT||-9)<HOPWIN+.02){const hs=Math.hypot(me.vx,me.vz);if(hs>5){const k=Math.min(MAXHS,hs*1.04)/hs;me.vx*=k;me.vz*=k}}}
    /* double jump: a full second jump, once per jump; firing still allowed. Not when about to land (that press is a buffered hop) */
    else if(fresh&&!me.ground&&!me.djUsed&&!me.mantle&&!me.prone&&!frozen&&!busy&&T-(me.lastG||-9)>.12&&!(me.vy<0&&me.y-floorAt(me.x,me.z,.3,me.y)<.7)){
      me.djUsed=true;me.jUsedT=me.jPressT;me.jbuf=0;me.vy=DJ_V;me.djT=T;movePuff(me,6);sfx('slide')}
    if(me.mantle){me.sprintOut=T+.15;me.sprint=true}
    if(frozen||busy){wx=wz=0;me.sprint=false}if(me.mantle)mantleTick(me,dt);else moveBody(me,dt,wx,wz,sp,jump&&!frozen&&!busy);if(me.ground){me.lastG=T;me.djUsed=false;me.dashAir=false}
    if(!wasG&&me.ground&&me.slideBuf>T&&!me.prone&&Math.hypot(me.vx,me.vz)>5){me.slideBuf=0;startSlide(me,true)}
    if(!wasG&&me.ground&&vy0<-3){landK=Math.min(1,-vy0/11);sfx('step')}if(!wasG&&me.ground&&me.prone&&T-(me.diveT??-9)<1.5){landK=Math.max(landK,.55);movePuff(me,8);sfx('step')}
    const v=Math.hypot(me.vx,me.vz);if(me.ground&&v>.5&&!(me.slideT>0)){const ob=bob;bob+=dt*v*1.55;if(Math.floor(ob/Math.PI)!==Math.floor(bob/Math.PI))sfx('step')}
    {const kT=Math.min(T-(me.dashT??-9),T-(me.djT??-9));/* dash/double jump: the FOV punches out almost at once, then eases back */fovK+=((kT<.14?3:me.slideT>0?1.5:me.sprint?1:0)-fovK)*Math.min(1,dt*(kT<.05?40:7))}landK*=Math.exp(-dt*7);
    tickWeapon(me,dt);if(S.autoRl&&curW(me).mag<=0&&curW(me).rl<=0&&!WS(curW(me)).melee)reload(me);if(me.burstN>0&&curW(me).cd<=0&&!frozen&&!busy){if(fire(me)){me.burstN--;if(me.burstN===0)curW(me).cd=W.bcd||.3}else me.burstN=0}
    if(mouse.l&&(!me.sprint||hasPerk(me,'firesprint'))&&!frozen&&!busy&&!(me.burstN>0)){if(W.auto||!mouse.fired){if(W.burst){if(curW(me).cd<=0&&curW(me).mag>0){me.burstN=W.burst;mouse.fired=true}else if(curW(me).mag<=0&&fire(me))mouse.fired=true}else if(fire(me))mouse.fired=true}}
    if(T-me.lastHit>regenDelay(me))me.hp=Math.min(100,me.hp+dt*regenRate(me))}
  for(const p of players){if(p.remote){if(NET.host&&!p.dead&&!p.isBot&&T-p.lastHit>regenDelay(p)+1)p.hp=Math.min(100,p.hp+dt*regenRate(p)*.85);continue}if(p.dead){if(MODE.snd)continue;p.respT-=dt;if(p.respT<=0&&matchT>0&&!(p===me&&(loadoutOpen||KC.active)))spawn(p);continue}if(p.bot){if(frozen){p.vx=p.vz=0;tickWeapon(p,dt);continue}botThink(p,dt);tickWeapon(p,dt);if(T-p.lastHit>5)p.hp=Math.min(100,p.hp+dt*25)}}
  nadeTick(dt);pickTick(dt);streakTick(dt);equipTick(dt);footTick(dt);for(const pp of pops)pp.t-=dt;pops=pops.filter(pp=>pp.t>0);
  for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vy-=9*dt;q.t-=dt}parts=parts.filter(q=>q.t>0).slice(-300);for(const t of tracers)t.t-=dt;tracers=tracers.filter(t=>t.t>0);
  for(const f of feed)f.t-=dt;if(feed.some(f=>f.t<=0)){feed=feed.filter(f=>f.t>0);renderFeed()}for(const d of dmgDir)d.t-=dt;dmgDir=dmgDir.filter(d=>d.t>0);
  netTick(dt);if(NET.on&&NET.inMatch&&!NET.host){if(MODE.snd)sndLocal(dt);return}if(MODE.snd){sndTick(dt);return}if(MODE===MODES.hp)hillTick(dt);const lead=MODE.team?Math.max(...tScore):MODE.gun?Math.max(...players.map(p=>p.gg||0)):Math.max(...players.map(p=>p.k));if(lead>=SCORE_LIM||matchT<=0)endMatch()}
/* ================= HUD ================= */
let hudT=0,xk=0,fovK=0,landK=0,magKey='',loadoutOpen=false,loadoutPick=null;
function canStand(p){const C=cgRect(p.x-.35,p.x+.35,p.z-.35,p.z+.35);for(let n=0;n<C.length;n++){const b=COLL[C[n]];if(p.x>b.x0-.35&&p.x<b.x1+.35&&p.z>b.z0-.35&&p.z<b.z1+.35&&b.y0>p.y+1.1&&b.y0<p.y+1.8)return false}return true}
let fpsA=60,fpsT=0;
function hud(){updLockUI();if(state!=='play'||!me)return;{const now=performance.now(),d=now-(fpsT||now);fpsT=now;if(d>0)fpsA=lerp(fpsA,1000/d,.05);if(S.showFps&&Math.floor(now/250)!==Math.floor((now-d)/250))$('fps').textContent=Math.round(fpsA)+' FPS'+(NET.on&&NET.inMatch?' · '+(NET.host?'HOST':(NET.ping||0)+' ms'):'')}const c=curW(me),W=WS(c);
  {const pk=p=>MODE.gun?Math.min((p.gg||0)+1,GG.length):p.k,a=MODE.team?tScore[0]:pk(me),bb=MODE.team?tScore[1]:Math.max(...players.filter(p=>p!==me).map(pk),0);$('sMe').textContent=a;$('sLead').textContent=bb;$('sMeBar').style.width=Math.min(100,a/SCORE_LIM*100)+'%';$('sLeadBar').style.width=Math.min(100,bb/SCORE_LIM*100)+'%'}
  if(MODE.snd){const B=snd.bomb,el=$('hpS');el.hidden=false;const atk=me.team===snd.att,aA=alive(0).length,aB=alive(1).length;el.className='glass out '+(B&&B.planted?'theirs':'');
    el.innerHTML=`<b>ROUND ${snd.round} · ${atk?'ATTACKING':'DEFENDING'}</b><span style="color:${B&&B.planted?'#ff5a46':'#fff'}">${B&&B.planted?'BOMB PLANTED · SITE '+B.site.n:B&&B.carrier?(B.carrier===me?'YOU HAVE THE BOMB':(B.carrier.team===me.team?'BOMB CARRIED BY '+B.carrier.name.toUpperCase():'ENEMY HAS THE BOMB')):'BOMB DROPPED'}</span><em><span style="color:#4fa3ff">${'▮'.repeat(aA)}</span> ${aA} v ${aB} <span style="color:#ff5a46">${'▮'.repeat(aB)}</span></em>`}
  else if(MODE===MODES.hp){const h=HILLS[hill.i],st=hill.state,el=$('hpS');el.hidden=false;el.className='glass out '+st;el.innerHTML=`<b>HARDPOINT · ${h.n}</b><span>${st==='ours'?'HELD BY '+TEAMS[0].n:st==='theirs'?'HELD BY '+TEAMS[1].n:st==='contested'?'CONTESTED':'UNCLAIMED'}</span><em class="${hill.t<=15?'soon':''}">${hill.t<=15?'MOVING IN '+Math.ceil(hill.t):'MOVES IN '+Math.ceil(hill.t)+'s'}</em>`}else if(MODE.gun){const el=$('hpS');el.hidden=false;el.className='glass out '+((me.gg||0)>=GG.length-1?'theirs':'');el.innerHTML=ggHud()}else if(!MODE.ctf)$('hpS').hidden=true;const pl=MODE.snd&&snd.bomb&&snd.bomb.planted,mt=Math.max(0,MODE.snd&&snd.phase==='freeze'?snd.t:pl?snd.bomb.timer:matchT);$('sTime').textContent=MODE.snd&&snd.phase==='freeze'?'0:0'+Math.ceil(mt):`${Math.floor(mt/60)}:${String(Math.floor(mt%60)).padStart(2,'0')}`;$('sTime').style.color=pl?'#ff5a46':'';
  {const pr=$('prog');const v=MODE.snd&&me.plantP>0?me.plantP/(snd.bomb.planted?DEFUSE_T:PLANT_T):0;pr.hidden=!v;if(v){pr.firstChild.textContent=snd.bomb.planted?'DEFUSING':'PLANTING';pr.lastChild.firstChild.style.width=v*100+'%'}}
  if(W.melee){$('aMag').textContent='—';$('aRes').textContent=''}else{$('aMag').textContent=c.mag;$('aRes').textContent='/ '+c.res}$('wName').textContent=c.rl>0?'RELOADING…':W.n;$('aMag').style.color=c.mag<=W.mag*.25?'#ff6b5a':'#fff';
  {const key=c.id+':'+c.mag+':'+(c.rl>0);if(key!==magKey){magKey=key;const n=W.mag;$('magBar').innerHTML=Array.from({length:W.melee?0:n},(_,i)=>`<i class="${i<c.mag&&!(c.rl>0)?'':'e'}" style="width:${n>20?3:n>8?5:9}px"></i>`).join('')}}
  $('hpBar').style.width=Math.max(0,me.hp)+'%';$('hpBar').style.background=me.hp<35?'#ff4b3a':'linear-gradient(90deg,#d8d0c4,#fff)';$('hpN').textContent=Math.ceil(Math.max(0,me.hp));$('hpN').style.color=me.hp<35?'#ff6b5a':'#fff';
  const spr=lerp(W.hip,W.ads,adsK)*(Math.hypot(me.vx,me.vz)>1?1.5:1)+(usesVisualOnlyRecoil(c.id)?0:recoil*.4),g0=Math.max(3,spr/Math.tan(S.fov*Math.PI/360)*innerHeight*.5),hidden=me.dead||me.sprint;
  const xdt=Math.min(.1,(performance.now()-(window._xT||0))/1000);window._xT=performance.now();xk+=(adsK-xk)*Math.min(1,xdt*(adsK>xk?16:5));
  const L=Math.max(0,10*(1-xk)),g=g0*(1-xk),op=hidden?0:Math.min(1,(1-xk)*1.6);$('cdot').style.opacity=S.centerDot&&!me.dead?1:0;const d=$('c0');d.style.opacity=hidden||sightW(c).ret?0:Math.min(1,xk*1.6);
  const cs=[[0,-g-L,2,L],[0,g,2,L],[-g-L,0,L,2],[g,0,L,2]];['c1','c2','c3','c4'].forEach((id,i)=>{const e=$(id),[x,y,w,h]=cs[i];e.style.left=(x-w/2+(i>1?w/2:0))+'px';e.style.top=(y-h/2+(i<2?h/2:0))+'px';e.style.width=w+'px';e.style.height=h+'px';e.style.opacity=op});
  const hm=$('hitm');hm.style.opacity=hitT>0?Math.min(1,hitT*8):0;hm.classList.toggle('k',!!hitK);
  $('msg').style.opacity=msgT>0&&!me.dead?Math.min(1,msgT*2):0;$('sub').style.opacity=$('msg').style.opacity;$('pops').style.opacity=me.dead?0:1;
  $('dmg').style.boxShadow=me.dead?'inset 0 0 220px rgba(0,0,0,.75)':`inset 0 0 ${120+ (100-me.hp)*2}px rgba(150,0,0,${cl((100-me.hp)/100*.8+(dmgT>0?dmgT*.6:0),0,.85)})`;
  const h=$('hint');let ht='';if(me.dead||W.melee)ht='';else if(MODE.snd&&snd.phase==='live'&&me.plantP<=0&&sndHint())ht=sndHint();else if(c.mag===0&&c.res===0&&me.w.some((w,i)=>i!==me.wi&&!WS(w).melee&&w.mag+w.res>0))ht='NO AMMO · press 1 / 2 to switch';else if(c.mag===0&&c.res===0)ht='NO AMMO';else if(c.mag<=W.mag*.25&&c.rl<=0&&c.res>0)ht='RELOAD  [R]';
  {const sh=streakHint();if(sh)ht=sh}if(!ht&&!me.dead&&me.prot>T)ht='SPAWN PROTECTED · ends when you shoot';h.hidden=!ht;h.textContent=ht;$('nadeN').textContent=me.nades||0;$('tacN').textContent=me.tacs||0;$('eqLn').textContent=(LETHALS[me.lethal]||LETHALS.frag).s;$('eqTn').textContent=(TACTICALS[me.tac]||TACTICALS.flash).s;
  streakHud();
  if(me.dead&&bmapOpen)closeBombMap(false);
  const dp2=$('death');dp2.hidden=!me.dead;$('ammo').style.opacity=$('hp').style.opacity=me.dead?.3:1;if(me.dead){$('dBy').textContent=me.killedBy||'—';if(MODE.snd){const sp=specTarget();$('dTimer').textContent=loadoutOpen?'Choosing loadout…':sp?`Spectating ${sp.name} · click to switch`:'Your team is out';}else $('dTimer').textContent=loadoutOpen?'Choosing loadout…':me.respT>0?`Respawning in ${me.respT.toFixed(1)}`:'Respawning…'}
  $('pops').innerHTML=pops.map((p,i)=>`<div style="color:${p.c};opacity:${Math.min(1,p.t*2)}">${p.txt}</div>`).join('');
  if(!$('board').hidden&&T-hudT>.5){hudT=T;renderBoard()}}
function sndHint(){const B=snd.bomb;if(!B)return'';if(!B.planted&&B.carrier===me){const st=SITES.find(s=>Math.hypot(me.x-s.x,me.z-s.z)<s.r);return st?`HOLD  [E]  TO PLANT AT ${st.n}`:''}if(B.planted&&me.team!==snd.att&&Math.hypot(me.x-B.x,me.z-B.z)<1.7)return'HOLD  [E]  TO DEFUSE';return''}
function setupHud(){const t=MODE.team;$('sMeL').textContent=t?TEAMS[0].n:'YOU';$('sLeadL').textContent=t?TEAMS[1].n:'LEADER';$('sMeB').style.setProperty('--c',t?TEAMS[0].css:'#4fd6e8');$('sLeadB').style.setProperty('--c',t?TEAMS[1].css:'#d8d0c4');$('sLimL').textContent=MODE.snd?'S&D · FIRST TO 4':MODE.n;magKey=''}
function pingCell(p){if(!NET.on||!NET.inMatch)return'';if(p.isBot)return'<td class="pg">BOT</td>';if(p.nid===NET.hostId)return'<td class="pg" style="color:#4fd6e8">HOST</td>';const v=p===me?NET.ping:p.ping;if(v==null)return'<td class="pg">—</td>';if(v<0)return'<td class="pg" style="color:#ff5a46">LAG</td>';const c=v<80?'#7be07b':v<150?'#ffd24d':'#ff5a46',n=v<80?4:v<150?3:v<250?2:1;return`<td class="pg"><span class="bars" style="color:${c}">${[1,2,3,4].map(i=>`<i style="height:${3+i*3}px;opacity:${i<=n?1:.2}"></i>`).join('')}</span> ${v}ms</td>`}
const pingTh=()=>NET.on&&NET.inMatch?'<th>PING</th>':'';
function renderBoard(){if(MODE.team){const L=players.slice().sort((a,b)=>(b.score||0)-(a.score||0)||b.k-a.k||a.d-b.d),hp=MODE===MODES.hp,cf=!!MODE.ctf;
    $('board').innerHTML=[0,1].map(tm=>`<div class="tn" style="color:${TEAMS[tm].css}">${TEAMS[tm].n} · ${tScore[tm]}</div><table><tr><th>#</th><th>PLAYER</th><th>SCORE</th><th>K</th><th>D</th>${hp?'<th>HILL</th>':cf?'<th>CAPS</th>':'<th>K/D</th>'}${pingTh()}</tr>`+L.filter(p=>p.team===tm).map((p,i)=>`<tr class="${p===me?'me':''}"><td>${i+1}</td><td>${p.name}</td><td>${p.score||0}</td><td>${p.k}</td><td>${p.d}</td><td>${hp?(p.htime||0)+'s':cf?p.caps||0:(p.k/Math.max(1,p.d)).toFixed(2)}</td>${pingCell(p)}</tr>`).join('')+'</table>').join('');return}
  const gm=!!MODE.gun,L=players.slice().sort((a,b)=>(gm?(b.gg||0)-(a.gg||0):0)||b.k-a.k||a.d-b.d);$('board').innerHTML='<table><tr><th>#</th><th>PLAYER</th><th>'+(gm?'WEAPON':'SCORE')+'</th><th>KILLS</th><th>DEATHS</th><th>K/D</th>'+pingTh()+'</tr>'+L.map((p,i)=>`<tr class="${p===me?'me':''}"><td>${i+1}</td><td>${p.name}</td><td>${gm?`${Math.min(p.gg||0,GG.length-1)+1}/${GG.length} <small>${ggName(Math.min(p.gg||0,GG.length-1))}</small>`:p.score||0}</td><td>${p.k}</td><td>${p.d}</td><td>${(p.k/Math.max(1,p.d)).toFixed(2)}</td>${pingCell(p)}</tr>`).join('')+'</table>'}
function overlay(){const W2=OV.width,H2=OV.height,dp=devicePixelRatio||1;ox.clearRect(0,0,W2,H2);if(state!=='play'||!VP||KC.on)return;
  
  if(!me.dead)for(const n of nades){if(n.kind==='rocket'||n.kind==='bolt'||n.kind==='knife'||n.from===me&&n.kind==='semtex'&&false)continue;const dx=n.x-me.x,dz=n.z-me.z,d=Math.hypot(dx,dz);if(d>8||Math.abs(n.y-me.y)>4)continue;const a=wrapA(Math.atan2(dx,dz)-me.yaw)+Math.PI,r=150*dp,gx=W2/2-Math.sin(a)*r,gy=H2/2-Math.cos(a)*r,al=.55+.45*Math.abs(Math.sin(performance.now()/90));
    ox.fillStyle=`rgba(20,16,12,${.7*al})`;ox.beginPath();ox.arc(gx,gy,17*dp,0,7);ox.fill();ox.strokeStyle=`rgba(255,${d<4?60:160},40,${al})`;ox.lineWidth=3*dp;ox.stroke();ox.fillStyle=`rgba(255,${d<4?90:190},60,${al})`;ox.font=`bold ${18*dp}px sans-serif`;ox.textAlign='center';ox.textBaseline='middle';ox.fillText('!',gx,gy+1*dp)}
  for(const d of dmgDir){const a=wrapA(d.a-me.yaw)+Math.PI;ox.strokeStyle=`rgba(230,30,20,${Math.min(1,d.t)})`;ox.lineWidth=9*dp;ox.beginPath();ox.arc(W2/2,H2/2,110*dp,-Math.PI/2-a-.25,-Math.PI/2-a+.25);ox.stroke()}
  /* minimap */
  const R0=MMR*dp,cx=loadoutOpen?-9999:16*dp+R0,cy=16*dp+R0,sc=R0/(MAP<40?26:45);ox.save();ox.beginPath();ox.arc(cx,cy,R0,0,7);const mg=ox.createRadialGradient(cx,cy,0,cx,cy,R0);mg.addColorStop(0,'rgba(26,23,20,.78)');mg.addColorStop(1,'rgba(10,9,8,.82)');ox.fillStyle=mg;ox.fill();ox.clip();
  ox.fillStyle='rgba(255,255,255,.06)';ox.beginPath();ox.moveTo(cx,cy);ox.arc(cx,cy,R0,-Math.PI/2-.62,-Math.PI/2+.62);ox.closePath();ox.fill();ox.translate(cx,cy);ox.rotate(me.yaw);ox.fillStyle='rgba(205,192,170,.42)';
  const ug=me.y<-1;/* underground (Ashfall v6 tunnels): show the walls at your level instead of the street's buildings */for(const b of COLL){if(ug?(b.y1<me.y+1.3||b.y0>me.y+2):b.y1<1.3)continue;const x=(b.x0-me.x)*sc,z=(b.z0-me.z)*sc;if(Math.abs(x)>R0*1.5||Math.abs(z)>R0*1.5)continue;ox.fillRect(x,z,(b.x1-b.x0)*sc,(b.z1-b.z0)*sc)}
  const uavOn=uavFor(me);for(const t of turrets){ox.fillStyle=foe(me,t.owner)?'#ff5a46':'#4fa3ff';ox.fillRect((t.x-me.x)*sc-3.5*dp,(t.z-me.z)*sc-3.5*dp,7*dp,7*dp)}
  for(const p of players){if(p===me||p.dead||!foe(me,p)||!(uavOn&&!p.ghost||markedFor(me,p)||spotted(p)||T-(p.lastShot||-9)<1.6&&!empd(me)))continue;ox.fillStyle='#ff3b2f';ox.beginPath();ox.arc((p.x-me.x)*sc,(p.z-me.z)*sc,4*dp,0,7);ox.fill()}
  ox.restore();ox.fillStyle='#ffb02e';ox.beginPath();ox.moveTo(cx,cy-7*dp);ox.lineTo(cx+5*dp,cy+6*dp);ox.lineTo(cx-5*dp,cy+6*dp);ox.closePath();ox.fill();ox.strokeStyle='rgba(255,255,255,.22)';ox.lineWidth=1.5*dp;ox.beginPath();ox.arc(cx,cy,R0,0,7);ox.stroke();
  if(uavFor(me)){ox.fillStyle='rgba(0,0,0,.6)';ox.fillRect(cx-22*dp,cy+R0-20*dp,44*dp,15*dp);ox.fillStyle='#4fa3ff';ox.font=`700 ${11*dp}px Rajdhani,Arial,sans-serif`;ox.textAlign='center';ox.textBaseline='middle';ox.fillText('UAV',cx,cy+R0-12*dp)}
  {const na=-Math.PI/2+me.yaw,nx=cx+Math.cos(na)*(R0-9*dp),ny=cy+Math.sin(na)*(R0-9*dp);ox.fillStyle='rgba(0,0,0,.6)';ox.beginPath();ox.arc(nx,ny,8*dp,0,7);ox.fill();ox.fillStyle='#ffb02e';ox.font=`700 ${11*dp}px Rajdhani,Arial,sans-serif`;ox.textAlign='center';ox.textBaseline='middle';ox.fillText('N',nx,ny+.5*dp)}
  if(FULLMAP&&state==='play'&&!loadoutOpen)drawFullMap(W2,H2,dp);
  /* compass strip (top centre) */
  {const cw=380*dp,x0=W2/2-cw/2,y0=12*dp,hd=-me.yaw*180/Math.PI,px=cw/150;ox.save();const cg=ox.createLinearGradient(x0,0,x0+cw,0);cg.addColorStop(0,'rgba(0,0,0,0)');cg.addColorStop(.2,'rgba(0,0,0,.42)');cg.addColorStop(.8,'rgba(0,0,0,.42)');cg.addColorStop(1,'rgba(0,0,0,0)');ox.fillStyle=cg;ox.fillRect(x0,y0,cw,24*dp);
    ox.beginPath();ox.rect(x0,y0,cw,30*dp);ox.clip();ox.textAlign='center';ox.textBaseline='middle';const L={0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SW',270:'W',315:'NW'};
    for(let a=0;a<360;a+=15){let d=((a-hd)%360+540)%360-180;if(Math.abs(d)>78)continue;const x=W2/2+d*px,f=1-Math.abs(d)/78;ox.globalAlpha=Math.min(1,f*1.6);
      if(L[a]){ox.fillStyle=a===0?'#ffb02e':'#fff';ox.font=`700 ${(a%90?11:14)*dp}px Rajdhani,Arial,sans-serif`;ox.fillText(L[a],x,y0+12*dp)}else{ox.fillStyle='rgba(255,255,255,.6)';ox.fillRect(x-.5*dp,y0+8*dp,1*dp,8*dp)}}
    ox.globalAlpha=1;
    if(MODE.snd){const B=snd.bomb,el=$('hpS');el.hidden=false;const atk=me.team===snd.att,aA=alive(0).length,aB=alive(1).length;el.className='glass out '+(B&&B.planted?'theirs':'');
    el.innerHTML=`<b>ROUND ${snd.round} · ${atk?'ATTACKING':'DEFENDING'}</b><span style="color:${B&&B.planted?'#ff5a46':'#fff'}">${B&&B.planted?'BOMB PLANTED · SITE '+B.site.n:B&&B.carrier?(B.carrier===me?'YOU HAVE THE BOMB':(B.carrier.team===me.team?'BOMB CARRIED BY '+B.carrier.name.toUpperCase():'ENEMY HAS THE BOMB')):'BOMB DROPPED'}</span><em><span style="color:#4fa3ff">${'▮'.repeat(aA)}</span> ${aA} v ${aB} <span style="color:#ff5a46">${'▮'.repeat(aB)}</span></em>`}
  else if(MODE===MODES.hp){const h=HILLS[hill.i],bb=Math.atan2(h.x-me.x,-(h.z-me.z))*180/Math.PI;let d=((bb-hd)%360+540)%360-180;d=cl(d,-75,75);const x=W2/2+d*px,col=hill.state==='ours'?'#4fa3ff':hill.state==='theirs'?'#ff5a46':hill.state==='contested'?'#ffb02e':'#fff';ox.fillStyle=col;ox.beginPath();ox.moveTo(x,y0+20*dp);ox.lineTo(x+4*dp,y0+24*dp);ox.lineTo(x,y0+28*dp);ox.lineTo(x-4*dp,y0+24*dp);ox.fill()}
    for(const dd of dmgDir){}
    ox.fillStyle='#ffb02e';ox.beginPath();ox.moveTo(W2/2,y0+24*dp);ox.lineTo(W2/2-4*dp,y0+29*dp);ox.lineTo(W2/2+4*dp,y0+29*dp);ox.fill();ox.restore()}
  /* team mates on the minimap, and the hardpoint */
  {ox.save();ox.beginPath();ox.arc(cx,cy,R0,0,7);ox.clip();ox.translate(cx,cy);ox.rotate(me.yaw);
    if(MODE.snd){const B=snd.bomb,el=$('hpS');el.hidden=false;const atk=me.team===snd.att,aA=alive(0).length,aB=alive(1).length;el.className='glass out '+(B&&B.planted?'theirs':'');
    el.innerHTML=`<b>ROUND ${snd.round} · ${atk?'ATTACKING':'DEFENDING'}</b><span style="color:${B&&B.planted?'#ff5a46':'#fff'}">${B&&B.planted?'BOMB PLANTED · SITE '+B.site.n:B&&B.carrier?(B.carrier===me?'YOU HAVE THE BOMB':(B.carrier.team===me.team?'BOMB CARRIED BY '+B.carrier.name.toUpperCase():'ENEMY HAS THE BOMB')):'BOMB DROPPED'}</span><em><span style="color:#4fa3ff">${'▮'.repeat(aA)}</span> ${aA} v ${aB} <span style="color:#ff5a46">${'▮'.repeat(aB)}</span></em>`}
  else if(MODE===MODES.hp){const h=HILLS[hill.i];ox.strokeStyle=hill.state==='ours'?'#4fa3ff':hill.state==='theirs'?'#ff5a46':hill.state==='contested'?'#ffb02e':'#fff';ox.lineWidth=2*dp;const hx=cl((h.x-me.x)*sc,-R0,R0),hz=cl((h.z-me.z)*sc,-R0,R0);ox.strokeRect(hx-h.w/2*sc,hz-h.d/2*sc,h.w*sc,h.d*sc)}
    if(MODE.ctf)ctfMini(sc,R0,dp);
    if(MODE.snd){ox.font=`800 ${12*dp}px Rajdhani,Arial,sans-serif`;ox.textAlign='center';ox.textBaseline='middle';for(const st of SITES){const x=cl((st.x-me.x)*sc,-R0,R0),z=cl((st.z-me.z)*sc,-R0,R0);ox.save();ox.translate(x,z);ox.rotate(-me.yaw);ox.fillStyle='rgba(0,0,0,.6)';ox.fillRect(-7*dp,-7*dp,14*dp,14*dp);ox.fillStyle='#ffb02e';ox.fillText(st.n,0,.5*dp);ox.restore()}
      const B=snd.bomb;if(B&&(B.planted||(!B.carrier&&me.team===snd.att)||(B.carrier&&B.carrier.team===me.team))){ox.fillStyle=B.planted?'#ff5a46':'#ffb02e';ox.fillRect((B.x-me.x)*sc-3*dp,(B.z-me.z)*sc-3*dp,6*dp,6*dp)}}
    if(MODE.team)for(const p of players){if(p===me||p.dead||p.team!==me.team)continue;ox.fillStyle='#4fa3ff';ox.beginPath();ox.arc((p.x-me.x)*sc,(p.z-me.z)*sc,3.5*dp,0,7);ox.fill()}ox.restore()}
  /* team mate name tags (visible through walls, like CoD) */
  if(MODE.team){ox.font=`800 ${11*dp}px Arial,sans-serif`;ox.textAlign='center';for(const p of players){if(p===me||p.dead||p.team!==me.team)continue;const d=Math.hypot(p.x-camE[0],p.z-camE[2]);if(d>70)continue;const s=project([p.x,p.y+2.15,p.z]);if(!s)continue;
    ox.globalAlpha=d<40?1:.6;ox.fillStyle='#4fa3ff';ox.beginPath();ox.moveTo(s[0]-5*dp,s[1]-6*dp);ox.lineTo(s[0]+5*dp,s[1]-6*dp);ox.lineTo(s[0],s[1]+1*dp);ox.fill();if(d<30){ox.fillStyle='#d8ebff';ox.fillText(p.name,s[0],s[1]-10*dp)}ox.globalAlpha=1}}
  /* hardpoint waypoint, clamped to the screen edge when off screen */
  if(MODE===MODES.hp&&!me.dead)hillXray(W2,H2,dp);
  if(MODE===MODES.hp&&!me.dead){const h=HILLS[hill.i],P=[h.x,h.y+1.9,h.z],m=VP,w=m[3]*P[0]+m[7]*P[1]+m[11]*P[2]+m[15];let sx=(m[0]*P[0]+m[4]*P[1]+m[8]*P[2]+m[12])/Math.abs(w),sy=(m[1]*P[0]+m[5]*P[1]+m[9]*P[2]+m[13])/Math.abs(w);
    if(w<0){const bb=Math.atan2(h.x-me.x,-(h.z-me.z)),dd=wrapA(bb+me.yaw);sx=dd<0?-99:99;sy=0}const k=Math.max(Math.abs(sx)/.92,Math.abs(sy)/.86,1);sx/=k;sy/=k;const X=(sx*.5+.5)*W2,Y=(1-(sy*.5+.5))*H2,inside=inHill(me,h);
    const col=hill.state==='ours'?'#4fa3ff':hill.state==='theirs'?'#ff5a46':hill.state==='contested'?'#ffb02e':'#ffffff';if(!inside){ox.save();ox.translate(X,Y);ox.globalAlpha=.92;ox.fillStyle='rgba(0,0,0,.55)';ox.beginPath();ox.moveTo(0,-15*dp);ox.lineTo(15*dp,0);ox.lineTo(0,15*dp);ox.lineTo(-15*dp,0);ox.closePath();ox.fill();ox.strokeStyle=col;ox.lineWidth=2.5*dp;ox.stroke();
      ox.fillStyle=col;ox.font=`900 ${10*dp}px Arial,sans-serif`;ox.textAlign='center';ox.textBaseline='middle';ox.fillText('HP',0,0);ox.font=`800 ${11*dp}px Arial,sans-serif`;ox.fillStyle='#fff';ox.fillText(Math.round(Math.hypot(h.x-me.x,h.z-me.z))+'m',0,25*dp);ox.font=`700 ${9*dp}px Arial,sans-serif`;ox.fillStyle=col;ox.fillText(h.n,0,37*dp);ox.restore()}}
  if(MODE.snd&&snd.bomb){const B=snd.bomb,wp=[];if(!B.planted)for(const st of SITES)wp.push([[st.x,1.9,st.z],st.n,me.team===snd.att?'#ffb02e':'#4fa3ff']);
    if(B.planted)wp.push([[B.x,B.y+1.2,B.z],'BOMB','#ff5a46']);else if(!B.carrier&&me.team===snd.att)wp.push([[B.x,B.y+1,B.z],'BOMB','#ffb02e']);
    const tgt=me.dead?specTarget():me;if(tgt)for(const[P,lab,col]of wp)drawWP(P,lab,col,Math.round(Math.hypot(P[0]-tgt.x,P[2]-tgt.z)),W2,H2,dp)}
  if(MODE.ctf)ctfWP(W2,H2,dp);
  /* fire glow flicker */
  for(const f of FIRES){const s=project(f);if(!s)continue;const d=Math.hypot(f[0]-camE[0],f[2]-camE[2]);if(d>60||!los(camE,[f[0],f[1]+.2,f[2]]))continue;const r=(40-d*.5)*dp*(1+Math.sin(T*19+f[0])*.1);if(r<4)continue;const gr=ox.createRadialGradient(s[0],s[1],0,s[0],s[1],r);gr.addColorStop(0,'rgba(255,170,60,.35)');gr.addColorStop(1,'rgba(255,120,30,0)');ox.fillStyle=gr;ox.fillRect(s[0]-r,s[1]-r,r*2,r*2)};{const R0=84*dp,cx=16*dp+R0,cy=16*dp+R0;if(jammed(me)||empd(me)){ox.save();ox.beginPath();ox.arc(cx,cy,R0,0,7);ox.clip();for(let i=0;i<260;i++){const g=Math.random()*200|0;ox.fillStyle=`rgba(${g},${g},${g},.55)`;ox.fillRect(cx-R0+Math.random()*2*R0,cy-R0+Math.random()*2*R0,3*dp,2*dp)}ox.fillStyle='#ff5a46';ox.font=`700 ${12*dp}px Rajdhani,sans-serif`;ox.textAlign='center';ox.fillText(empd(me)?'NO SIGNAL':'JAMMED',cx,cy);ox.restore()}}streakOverlay(W2,H2,dp)}
/* hardpoint x-ray: the zone's floor, corner posts, top edge and a light beam, drawn over walls so you can find it */
function hillXray(W2,H2,dp){const h=HILLS[hill.i];if(!h||inHill(me,h))return;
  /* faint, so you can still see into the zone through it: a little stronger from far away, where it's small */
  const ed=Math.hypot(Math.max(0,Math.abs(me.x-h.x)-h.w/2),Math.max(0,Math.abs(me.z-h.z)-h.d/2)),fade=.28+.17*cl((ed-8)/30,0,1);const m=VP,y0=(h.y||0)+.05,y1=y0+2.6,hw=h.w/2,hd=h.d/2;
  const cp=P=>[m[0]*P[0]+m[4]*P[1]+m[8]*P[2]+m[12],m[1]*P[0]+m[5]*P[1]+m[9]*P[2]+m[13],m[3]*P[0]+m[7]*P[1]+m[11]*P[2]+m[15]],N=.12;
  const scr=c=>[(c[0]/c[2]*.5+.5)*W2,(1-(c[1]/c[2]*.5+.5))*H2],lerpC=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  /* clip against the near plane so corners behind the camera don't flip */
  const poly=P=>{const C=P.map(cp),out=[];for(let i=0;i<C.length;i++){const a=C[i],b=C[(i+1)%C.length],ai=a[2]>=N,bi=b[2]>=N;if(ai)out.push(a);if(ai!==bi)out.push(lerpC(a,b,(N-a[2])/(b[2]-a[2])))}return out.map(scr)};
  const seg=(A,B)=>{let a=cp(A),b=cp(B);if(a[2]<N&&b[2]<N)return null;if(a[2]<N)a=lerpC(a,b,(N-a[2])/(b[2]-a[2]));else if(b[2]<N)b=lerpC(b,a,(N-b[2])/(a[2]-b[2]));return[scr(a),scr(b)]};
  const rgb=hill.state==='ours'?'79,163,255':hill.state==='theirs'?'255,90,70':hill.state==='contested'?'255,176,46':'255,255,255',pu=.8+.2*Math.sin(performance.now()/260);
  const C=(y)=>[[h.x-hw,y,h.z-hd],[h.x+hw,y,h.z-hd],[h.x+hw,y,h.z+hd],[h.x-hw,y,h.z+hd]],F=C(y0),Tp=C(y1);
  ox.save();ox.globalAlpha=fade;ox.lineJoin='round';
  const fl=poly(F);if(fl.length>2){ox.beginPath();fl.forEach(([x,y],i)=>i?ox.lineTo(x,y):ox.moveTo(x,y));ox.closePath();ox.fillStyle=`rgba(${rgb},${.07*pu})`;ox.fill();ox.strokeStyle='rgba(0,0,0,.18)';ox.lineWidth=4*dp;ox.stroke();ox.shadowColor=`rgba(${rgb},.9)`;ox.shadowBlur=10*dp;ox.strokeStyle=`rgba(${rgb},${.95*pu})`;ox.lineWidth=2.6*dp;ox.stroke();ox.shadowBlur=0}
  ox.strokeStyle=`rgba(${rgb},${.65*pu})`;ox.lineWidth=1.8*dp;ox.setLineDash([6*dp,5*dp]);ox.beginPath();
  for(let i=0;i<4;i++){for(const s2 of[seg(F[i],Tp[i]),seg(Tp[i],Tp[(i+1)%4])])if(s2){ox.moveTo(s2[0][0],s2[0][1]);ox.lineTo(s2[1][0],s2[1][1])}}ox.stroke();ox.setLineDash([]);
  /* beam: bright at the zone, fading upward */
  const b=seg([h.x,y0,h.z],[h.x,y0+34,h.z]);if(b){const g=ox.createLinearGradient(b[0][0],b[0][1],b[1][0],b[1][1]);g.addColorStop(0,`rgba(${rgb},${.8*pu})`);g.addColorStop(.6,`rgba(${rgb},${.3*pu})`);g.addColorStop(1,`rgba(${rgb},0)`);
    const d=Math.max(4,Math.hypot(h.x-camE[0],h.z-camE[2]));ox.strokeStyle=g;ox.lineWidth=Math.max(5,Math.min(16,120/d))*dp;ox.shadowColor=`rgba(${rgb},.8)`;ox.shadowBlur=14*dp;ox.lineCap='round';const lw=ox.lineWidth;const gd=ox.createLinearGradient(b[0][0],b[0][1],b[1][0],b[1][1]);gd.addColorStop(0,'rgba(0,0,0,.25)');gd.addColorStop(.7,'rgba(0,0,0,.1)');gd.addColorStop(1,'rgba(0,0,0,0)');ox.save();ox.shadowBlur=0;ox.strokeStyle=gd;ox.lineWidth=lw+6*dp;ox.beginPath();ox.moveTo(b[0][0],b[0][1]);ox.lineTo(b[1][0],b[1][1]);ox.stroke();ox.restore();ox.beginPath();ox.moveTo(b[0][0],b[0][1]);ox.lineTo(b[1][0],b[1][1]);ox.stroke()}
  ox.restore()}
/* screen-space waypoint, clamped to the screen edge (same style as the hardpoint marker) */
function drawWP(P,lab,col,dist,W2,H2,dp){const m=VP,w=m[3]*P[0]+m[7]*P[1]+m[11]*P[2]+m[15];let sx=(m[0]*P[0]+m[4]*P[1]+m[8]*P[2]+m[12])/Math.abs(w),sy=(m[1]*P[0]+m[5]*P[1]+m[9]*P[2]+m[13])/Math.abs(w);
  if(w<0){const bb=Math.atan2(P[0]-camE[0],-(P[2]-camE[2])),dd=wrapA(bb+camY);sx=dd<0?-99:99;sy=0}const k=Math.max(Math.abs(sx)/.92,Math.abs(sy)/.86,1);sx/=k;sy/=k;const X=(sx*.5+.5)*W2,Y=(1-(sy*.5+.5))*H2;
  ox.save();ox.translate(X,Y);ox.fillStyle='rgba(0,0,0,.55)';ox.beginPath();ox.moveTo(0,-15*dp);ox.lineTo(15*dp,0);ox.lineTo(0,15*dp);ox.lineTo(-15*dp,0);ox.closePath();ox.fill();ox.strokeStyle=col;ox.lineWidth=2.5*dp;ox.stroke();
  ox.fillStyle=col;ox.font=`800 ${(lab.length>1?9:13)*dp}px Rajdhani,Arial,sans-serif`;ox.textAlign='center';ox.textBaseline='middle';ox.fillText(lab,0,.5*dp);ox.font=`700 ${11*dp}px Rajdhani,Arial,sans-serif`;ox.fillStyle='#fff';ox.fillText(dist+'m',0,25*dp);ox.restore()}
/* ================= Loadout ================= */
const LO_INFO={lmg:['Belt-fed with 100 rounds. Slow to aim, never stops shooting.',[.6,.6,.8,.3]],lmg2:['Drum-fed LMG. Faster fire, lighter than the Bulwark.',[.5,.75,.7,.4]],ar4:['Hard-hitting rifle with a big kick. 3 shots up close.',[.72,.55,.65,.55]],smg4:['Bullpup with a 50-round top mag. Shreds up close.',[.45,.95,.25,.85]],xbow:['Silent bolts that drop over distance. One-shot headshots.',[.95,.1,.85,.55]],ar:['Reliable all-rounder. Wins mid-range fights.',[.55,.6,.7,.6]],ar2:['Hard-hitting battle rifle. 3 shots up close, heavy kick.',[.72,.42,.8,.48]],ar3:['3-round burst. One burst kills if every round lands.',[.7,.7,.75,.6]],
  smg:['Fast fire rate. Shreds up close, drops off quickly.',[.5,.82,.3,.85]],smg2:['Machine pistol. Insane fire rate, tiny range.',[.38,1,.18,.95]],smg3:['Slow, heavy-hitting SMG. 3 shots up close, suppressed.',[.68,.5,.35,.78]],
  sg:['Pump action. One-shot kills inside a room.',[1,.15,.12,.65]],sg2:['Semi-auto shotgun with a box mag. Fires fast, hits less hard.',[.75,.4,.1,.6]],sg3:['Two shells, both barrels fast. Brutal, then a long reload.',[1,.55,.15,.7]],
  dmr:['Bolt-action sniper. One shot to the body or head.',[1,.1,1,.35]],dmr2:['Semi-auto marksman rifle. 2 body shots, 1 headshot.',[.75,.35,.85,.5]],snp2:['Anti-materiel rifle. Kills anywhere it hits. Very slow.',[1,.05,1,.2]]};
const CLASSES=[['ar','ASSAULT RIFLES'],['smg','SMGS'],['sg','SHOTGUNS'],['snp','SNIPERS']];
function weaponCards(cur,cls,cardCls){if(cls==='ks')return streakCards(cardCls,(S.streaks||DEF_STREAKS));return PRIMS.filter(id=>clsOf(id)===cls).map(id=>{const W=WEP[id],[d,st]=LO_INFO[id];
  return `<div class="${cardCls} ${id===cur?'on':''}" data-id="${id}"><h3${cardCls==='mc'?' style="margin-top:0;font-size:24px"':''}>${W.n}</h3><p>${d}</p><div class="stb">${['DAMAGE','FIRE RATE','RANGE','MOBILITY'].map((n,i)=>`<div class="st"><span>${n}</span><i><u style="width:${st[i]*100}%"></u></i></div>`).join('')}</div><p style="margin-top:10px;font-size:13px">${stkText(id)}</p></div>`}).join('')}
function classTabs(cls,onPick){return CLASSES.concat([['ks','SCORESTREAKS']]).map(([c,n])=>`<button class="chip" data-cls="${c}" aria-pressed="${c===cls}">${n}</button>`).join('')}
let loCls=null;
const loTabsHtml=cls=>[['cl','CLASSES'],['ks','SCORESTREAKS']].map(([c,n])=>`<button class="chip" data-cls="${c}" aria-pressed="${c===cls}">${n}</button>`).join('');
/* in-game class select: a list down the left side */
function loDetail(C){const at=clsAtts(C),L=LETHALS[C.lethal]||LETHALS.frag,Tc=TACTICALS[C.tac]||TACTICALS.flash;
  return `<div class="det">${at.length?at.join(' · '):'No attachments'}<br>${C.secAtt&&C.secAtt.under==='akimbo'&&SIDEARMS.includes(C.sec)?'AKIMBO ':''}${WEP[secOf(C)].n} · <em>${L.s}</em> · <em>${Tc.s}</em><br>${WEP[melOf(C)].n}<div class="dpk">${(C.perks||[]).map(k=>`<span>${icon(k,'sm')}${perkName(k)}</span>`).join('')}</div></div>`}
function loCards(){const cur=loadoutPick||S.cls,ks=loCls==='ks';$('loKs').classList.toggle('on',ks);$('loTitle').innerHTML=ks?'SCORE<span>STREAKS</span>':'SELECT <span>CLASS</span>';
  if(ks){const sel=S.streaks||DEF_STREAKS;$('loNote').textContent=`PICK 3 · ${sel.length}/3 CHOSEN`;
    $('loGrid').innerHTML=SK_IDS.map(id=>`<div class="it ${sel.includes(id)?'on':''}" data-sk="${id}"><b>${SK[id].n}</b><i>${skCost(me,id)} POINTS</i></div>`).join('')}
  else{const ids=clsIds();$('loNote').textContent=`CLICK A CLASS OR PRESS 1–${Math.min(9,ids.length)}`;let h='',g0='';
    ids.forEach((id,i)=>{const C=classById(id),g=id[0]==='c'?'CUSTOM':'DEFAULT';if(g!==g0){g0=g;h+=`<p class="grp">${g}</p>`}const at=clsAtts(C).length,op=C.att&&C.att.optic&&attOk(C.prim,'optic',C.att.optic)?ATTS.optic[C.att.optic].n:null;
      h+=`<div class="it ${id===cur?'on':''}" data-cl="${id}"><b>${esc2(C.n)}</b><i>${WEP[C.prim].n}${at?` · ${op&&at===1?op:at+' ATTACHMENT'+(at>1?'S':'')}`:''}</i>${i<9?`<u>${i+1}</u>`:''}</div>`+(id===cur?loDetail(C):'')});
    $('loGrid').innerHTML=h;const on=$('loGrid').querySelector('.it.on');if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest'})}
  $('loGrid').onclick=e=>{const c=e.target.closest('.it');if(!c)return;sfx('swap');if(c.dataset.sk){toggleStreak(c.dataset.sk);loCards();return}loadoutPick=c.dataset.cl;loCards()};
  $('loKs').onclick=()=>{loCls=loCls==='ks'?'cl':'ks';sfx('swap');loCards()}}
addEventListener('keydown',e=>{if(!loadoutOpen)return;const k=e.code;
  if(k==='Enter'||k==='NumpadEnter'){e.preventDefault();e.stopImmediatePropagation();closeLoadout();return}
  if(k==='KeyK'){e.preventDefault();e.stopImmediatePropagation();loCls=loCls==='ks'?'cl':'ks';sfx('swap');loCards();return}
  const m=/^(?:Digit|Numpad)([1-9])$/.exec(k);if(m&&loCls!=='ks'){e.preventDefault();e.stopImmediatePropagation();const id=clsIds()[+m[1]-1];if(id){loadoutPick=id;sfx('swap');loCards()}}},true);
function openLoadout(){loadoutOpen=true;document.body.classList.add('loside');loadoutPick=S.cls;loCls='cl';$('loTm').hidden=!(preT>0);clearPlayInput();if(!(preT>0))$('loTitle').title=MODE.snd?'Applies next round':'Applies when you next spawn';loCards();$('loadout').hidden=false;try{if(isLocked())document.exitPointerLock()}catch(e){}}
function closeLoadout(){if(loadoutPick){S.cls=loadoutPick;S.prim=classById(loadoutPick).prim;save();renderMenu()}$('loadout').hidden=true;loadoutOpen=false;document.body.classList.remove('loside');if(state==='play'){if(preT>0){preConfirmed();lockMouse();return}if(me&&!me.dead)pop('LOADOUT SET · NEXT LIFE','#ffb02e');lockMouse()}}
$('loOk').onclick=closeLoadout;$('kcSkip').onclick=()=>kcEnd();bmapWire();$('dLoad').onclick=()=>{if(state==='play'&&me&&me.dead)openLoadout()};
$('pLoad').onclick=()=>{$('pause').hidden=true;paused=false;openLoadout()};
/* ================= Menu ================= */
function chips(el,opts,key,fn){$(el).innerHTML=opts.map(([v,t])=>`<button class="chip" data-v="${v}" aria-pressed="${S[key]==v}">${t}</button>`).join('');$(el).onclick=e=>{const b=e.target.closest('button');if(!b)return;S[key]=isNaN(+b.dataset.v)?b.dataset.v:+b.dataset.v;save();chips(el,opts,key,fn);fn&&fn()}}
function stkText(id){const W=WEP[id];if(W.melee)return'One hit kill up close';if(W.dr[0][1]>=100)return W.limb>=1?'One-shot kill anywhere on the body, at any range':'One-shot kill to the head or body at any range · 2 shots to arms and legs';if(W.hs>=2&&W.dr[0][1]*W.hs>=100)return Math.ceil(100/W.dr[0][1])+' shots to the body · headshots kill in one'+(W.dr.length>1?' · '+Math.ceil(100/W.dr[1][1])+' body shots past '+W.dr[0][0]+'m':'');if(W.burst)return'One burst kills up to '+W.dr[0][0]+'m · '+W.dr.map(([r,d])=>Math.ceil(100/d)).join('/')+' shots by range';if(W.pel>1)return'One-shot kill up to '+W.dr[0][0]+'m · two shots to '+W.dr[1][0]+'m · weak beyond '+W.dr[2][0]+'m';
  let lo=0;return W.dr.map(([r,d])=>{const t=Math.ceil(100/d)+' shots '+(r>1e8?lo+'m+':lo+'–'+r+'m');lo=r;return t}).join(' · ')}
/* ---------- main menu: mode › map › loadout ---------- */
const MODE_CARDS=[['ffa','FREE FOR ALL','Everyone for themselves. First to 25 eliminations wins.',['RESPAWNS','8 MIN','SOLO'],'#ffb02e','FFA'],
  ['gun','GUN GAME','Every kill gives you the next gun. Get a kill with all 20 to win. Knife kills set people back.',['RESPAWNS','LADDER','SOLO'],'#c78bff','GG'],
  ['tdm','TEAM DEATHMATCH','Ravens vs Vultures. First team to 50 eliminations.',['RESPAWNS','10 MIN','TEAMS'],'#4fa3ff','TDM'],
  ['hp','HARDPOINT','Hold the moving zone to score. First to 250 points.',['OBJECTIVE','ROTATING ZONE','TEAMS'],'#7be07b','HP'],
  ['ctf','CAPTURE THE FLAG','Take the enemy flag back to your base. First team to 3 captures.',['RESPAWNS','FLAGS','TEAMS'],'#4fd6e8','CTF'],
  ['snd','SEARCH & DESTROY','One life per round. Plant the bomb or defuse it. First to 4.',['NO RESPAWNS','BOMB','ROUNDS'],'#ff5a46','S&D']];
let menuStep=0;const mapImgs={};
/* top-down preview of a map, drawn once from its collision boxes */
/* The menu's map pictures only change when the game code changes, so they are saved after the first launch and keyed to
   a fingerprint of the page's script. A cache hit skips building three extra maps at startup (about 1 s). */
function mapPreviewKey(){let h=0;for(const sc of document.scripts){if(sc.src)continue;const t=sc.textContent;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0}return 'szd_maps_'+(h>>>0).toString(36)}
function mapPreviews(){const key=mapPreviewKey(),ids=Object.keys(MAPS);
  try{const c=JSON.parse(localStorage.getItem('szd_maps')||'null');if(c&&c.k===key&&ids.every(id=>c.img[id])){Object.assign(mapImgs,c.img);return}}catch(e){}
  mapPreviewsBuild();try{localStorage.setItem('szd_maps',JSON.stringify({k:key,img:Object.fromEntries(ids.map(id=>[id,mapImgs[id]]))}))}catch(e){}}
function mapPreviewsBuild(){const cur=MAPID;for(const id of Object.keys(MAPS)){genMap(MAP_ALIAS[id]||id);const c=document.createElement('canvas');c.width=480;c.height=300;const g=c.getContext('2d'),s=270/(2*MAP),ox2=240-MAP*s,oz=150-MAP*s,X=x=>ox2+(x+MAP)*s,Z=z=>oz+(z+MAP)*s;
    const gr=g.createLinearGradient(0,0,480,300);gr.addColorStop(0,'#111a22');gr.addColorStop(1,'#0a0e13');g.fillStyle=gr;g.fillRect(0,0,480,300);g.fillStyle='#16222c';if(MAPOL){g.beginPath();MAPOL.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.closePath();g.fill()}else g.fillRect(X(-MAP),Z(-MAP),2*MAP*s,2*MAP*s);
    if(id==='ashfall'&&!MAP_ALIAS.ashfall){g.fillStyle='#121c25';g.fillRect(X(-7),Z(-MAP),14*s,2*MAP*s);g.fillRect(X(-MAP),Z(-7),2*MAP*s,14*s)}
    for(const b of COLL){if(b.y1<1||b.x1-b.x0>2*MAP)continue;g.fillStyle=b.y1>3.5?'#8fb4c4':b.y1>2?'#5f7f8f':'#3a5260';g.fillRect(X(b.x0),Z(b.z0),Math.max(1,(b.x1-b.x0)*s),Math.max(1,(b.z1-b.z0)*s))}
    g.strokeStyle='rgba(79,214,232,.7)';g.lineWidth=2;if(MAPOL){g.beginPath();MAPOL.forEach(([x,z],i)=>i?g.lineTo(X(x),Z(z)):g.moveTo(X(x),Z(z)));g.closePath();g.stroke()}else g.strokeRect(X(-MAP),Z(-MAP),2*MAP*s,2*MAP*s);mapImgs[id]=c.toDataURL()}
  genMap(cur||MAP_ALIAS[S.map||'ashfall']||S.map)}
function nextBtn(fn){const b=document.createElement('button');b.className='nextb';b.textContent=menuStep===1?'DEPLOY ›':'NEXT ›';b.onclick=e=>{e.stopPropagation();fn()};return b}
function graphicsChips(){chips('gfx',[['ultra','Ultra'],['high','High detail'],['medium','Medium'],['low','Low (faster)']],'gfx',()=>{S.gfxUser=true;save();resize()});if(S.charQ==null)S.charQ='high';if($('charQRow'))$('charQRow').hidden=!(typeof SKC!=='undefined'&&SKC.on);if($('charQ'))chips('charQ',[['high','High'],['medium','Medium'],['low','Low (faster)']],'charQ')}
/* the PLAY tab: 0 = home (three ways to play), 1 = custom match (maps beside mode and bots) */
const STEP_EL=['stepH','stepC'];function goStep(n){n=Math.max(0,Math.min(n,1));menuStep=n;const play=typeof lobTab==='undefined'||lobTab==='play';if($('ltabs'))$('menu').classList.toggle('cmp',!play);
  for(const id of ['stepH','stepC','step2'])$(id).hidden=!play||id!==STEP_EL[n];$('mBack').hidden=n===0;
  document.querySelectorAll('#crumbs span').forEach(sp=>{const k=+sp.dataset.s;sp.className=k===n?'on':k<n?'done':'';sp.hidden=k>n});
  $('mHint').textContent=['','Pick a map and a mode, then DEPLOY · you choose your class once the match loads'][n];renderMenu()}
function renderMenu(){
  $('modes').innerHTML=MODE_CARDS.map(([id,n,d,tags,col,ic],i)=>`<div class="mc ${S.mode===id?'on':''}" data-mode="${id}" style="--a:${col}"><span class="num">0${i+1}</span><div class="ico">${ic}</div><h3>${n}</h3><p>${d}</p><div class="tags">${tags.map(t=>`<i>${t}</i>`).join('')}</div></div>`).join('');
  document.querySelectorAll('#modes .mc').forEach(c=>{c.onclick=()=>{S.mode=c.dataset.mode;save();renderMenu()};c.ondblclick=()=>startMatch();});
  $('mapCards').innerHTML=Object.entries(MAPS).map(([id,m])=>`<div class="mc ${S.map===id?'on':''}" data-map="${id}"><img src="${mapImgs[id]||''}" alt=""><h3>${m.n}</h3><p>${m.d}</p><div class="tags">${(m.tags||['150 × 150 M','ALL RANGES','ROOFTOPS']).map(t=>`<i>${t}</i>`).join('')}</div></div>`).join('');
  document.querySelectorAll('#mapCards .mc').forEach(c=>{c.onclick=()=>{S.map=c.dataset.map;save();renderMenu()};c.ondblclick=()=>startMatch()});
  {classesInit();const cls=S.loCls==='ks'?'ks':'cl';$('mTabs').innerHTML=loTabsHtml(cls);$('mTabs').onclick=e=>{const b=e.target.closest('[data-cls]');if(!b)return;S.loCls=b.dataset.cls;renderMenu()};
   $('loCards').className='cards '+(cls==='ks'?'c3':'c4 clg');$('loCards').innerHTML=cls==='ks'?streakCards('mc',(S.streaks||DEF_STREAKS)):classGrid(S.cls,'mc');
   document.querySelectorAll('#loCards .mc').forEach(c=>{c.onclick=e=>{if(e.target.closest('.cled')){wSel=c.dataset.cl;lobbyTab('weapons');return}if(c.dataset.sk){toggleStreak(c.dataset.sk);renderMenu();return}S.cls=c.dataset.cl;save();renderMenu()};if(c.dataset.cl===S.cls)c.appendChild(nextBtn(()=>startMatch()))})}
  chips('diff',[['easy','Easy'],['normal','Normal'],['hard','Hard'],['mixed','Mixed']],'diff');chips('bcount',[[3,'3'],[5,'5'],[7,'7'],[9,'9']],'bots');graphicsChips();
  $('sens').value=S.sens;$('sensV').textContent=S.sens;$('fov').value=S.fov;$('fovV').textContent=S.fov+'°'}
$('mBack').onclick=()=>goStep(Math.max(0,menuStep-1));document.querySelectorAll('#crumbs span').forEach(sp=>sp.onclick=()=>{if(+sp.dataset.s<=menuStep)goStep(+sp.dataset.s)});
const ACTIONS=[['map','Full map'],['fwd','Move forward'],['back','Move back'],['left','Move left'],['right','Move right'],['jump','Jump'],['sprint','Sprint'],['crouch','Crouch / slide'],['prone','Prone'],['reload','Reload'],['melee','Quick melee'],['nade','Grenade'],['ads','Toggle aim'],['act','Plant / defuse'],['w1','Primary'],['w2','Pistol'],['w3','Knife'],['tac','Tactical (flash / smoke / stun)'],['s1','Scorestreak 1'],['s2','Scorestreak 2'],['s3','Scorestreak 3'],['s4','Bonus streak (care package)'],['score','Scoreboard'],['load','Change loadout']];
const keyName=c=>c?c.replace(/^Key/,'').replace(/^Digit/,'').replace('ShiftLeft','L-Shift').replace('ShiftRight','R-Shift').replace('ControlLeft','L-Ctrl').replace('AltLeft','L-Alt').replace('Space','Space').replace('Arrow',''):'—';
let rebinding=null;
function renderSettings(){$('sens').value=S.sens;$('sensV').textContent=S.sens;$('fov').value=S.fov;$('fovV').textContent=S.fov+'°';$('adsS').value=Math.round(S.adsSens*100);$('adsSV').textContent=Math.round(S.adsSens*100)+'%';$('vol').value=S.vol;$('volV').textContent=S.vol+'%';$('mus').value=S.music==null?60:S.music;$('musV').textContent=(S.music==null?60:S.music)+'%';
  const tog=(id,key,opts)=>{chips(id,opts,key,()=>{save();renderSettings();applySettings()})};
  tog('stAds','adsMode',[['hold','Hold'],['toggle','Toggle']]);tog('stSprint','sprintMode',[['hold','Hold'],['toggle','Toggle'],['auto','Always sprint']]);tog('stCrouch','crouchMode',[['both','Tap or hold'],['toggle','Toggle'],['hold','Hold']]);
  tog('stInv','invertY',[[0,'Off'],[1,'On']]);tog('stAuto','autoRl',[[1,'On'],[0,'Off']]);tog('stKc','killcam',[[1,'On'],[0,'Off']]);if(S.dmgNums==null)S.dmgNums=1;tog('stDmg','dmgNums',[[1,'On'],[0,'Off']]);if(!S.scopeMode)S.scopeMode='pip';tog('stScope','scopeMode',[['pip','Zoomed lens'],['full','Full screen']]);tog('stFps','showFps',[[0,'Off'],[1,'On']]);
  tog('stDot','centerDot',[[0,'Off'],[1,'On']]);
  if(S.padInvert==null)S.padInvert=S.invertY?1:0;tog('stPInv','padInvert',[[0,'Off'],[1,'On']]);tog('stPSpr','padSprint',[['click','Click L3'],['auto','Auto']]);if(S.padSprint==null)S.padSprint='click';
  if(S.padRumble==null)S.padRumble=1;tog('stRum','padRumble',[[1,'On'],[0,'Off']]);padSetShow();
  tog('stX','xhair',[['#ffffff','White'],['#7cff6b','Green'],['#5be0ff','Cyan'],['#ffe14d','Yellow'],['#ff5a6e','Pink']]);
  graphicsChips();
  $('binds').innerHTML=ACTIONS.map(([a,n])=>`<div class="bd"><span>${n}</span><button class="chip ${rebinding===a?'wait':''}" data-a="${a}">${rebinding===a?'Press a key…':keyName(B(a))}</button></div>`).join('');
  $('binds').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;rebinding=b.dataset.a;renderSettings()}}
function applySettings(){S.invertY=!!+S.invertY;S.autoRl=!!+S.autoRl;S.killcam=!!+S.killcam;S.showFps=!!+S.showFps;S.centerDot=!!+S.centerDot;save();if(master)master.gain.value=S.vol/100;document.documentElement.style.setProperty('--xh',S.xhair);$('fps').hidden=!S.showFps}
/* key rebinding: capture the next key press */
addEventListener('keydown',e=>{if(e.code!=='Escape'||rebinding||state==='play')return;if(!$('setM').hidden){$('setOk').click();e.preventDefault()}else if(!$('onM').hidden){$('onM').hidden=true;e.preventDefault()}});
addEventListener('keydown',e=>{if(!rebinding)return;e.preventDefault();e.stopImmediatePropagation();if(e.code!=='Escape'){S.binds=S.binds||{};for(const k in S.binds)if(S.binds[k]===e.code&&k!==rebinding)delete S.binds[k];
    for(const[a]of ACTIONS)if(a!==rebinding&&B(a)===e.code)S.binds[a]=B(rebinding);S.binds[rebinding]=e.code;save()}rebinding=null;renderSettings()},true);
function openSettings(fromPause){setFromPause=fromPause;if(S.padSprint==null)S.padSprint='click';renderSettings();setTabGo(PAD.on?'pad':'mk');$('setM').hidden=false;if(fromPause)$('pause').hidden=true}
let setFromPause=false;
$('openSet').onclick=()=>openSettings(false);$('setOk').onclick=()=>{rebinding=null;$('setM').hidden=true;applySettings();if(setFromPause)$('pause').hidden=false};$('pSet').onclick=()=>openSettings(true);
$('openOnline').onclick=()=>{$('onM').hidden=false;$('nmIn').focus()};$('onX').onclick=()=>{$('onM').hidden=true};
$('stReset').onclick=()=>{S.binds={};save();renderSettings()};
$('adsS').oninput=e=>{S.adsSens=+e.target.value/100;$('adsSV').textContent=e.target.value+'%';save()};$('vol').oninput=e=>{S.vol=+e.target.value;$('volV').textContent=S.vol+'%';applySettings()};$('mus').oninput=e=>{S.music=+e.target.value;$('musV').textContent=S.music+'%';save()};
addEventListener('keydown',e=>{if(state!=='menu'||$('menu').hidden||!$('setM').hidden||!$('onM').hidden)return;if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){menuStep<1?goStep(1):startMatch()}if(e.code==='Escape'&&menuStep>0)goStep(menuStep-1)});
$('sens').oninput=e=>{S.sens=+e.target.value;$('sensV').textContent=S.sens;save()};$('fov').oninput=e=>{S.fov=+e.target.value;$('fovV').textContent=S.fov+'°';save()};
function startQuickPlay(){if(NET.on||NET.creating)return;startMatch(true);lockMouse()}
$('quickPlay').onclick=startQuickPlay;
$('play').onclick=()=>startMatch();$('again').onclick=()=>{if(NET.on){state='lobby';NET.inMatch=false;$('hud').hidden=true;showLobby()}else if(quickMatch)startQuickPlay();else startMatch()};
/* online menu */
function onMsg(t){$('onMsg').textContent=t||''}
function needName(){const n=($('nmIn').value||'').trim().replace(/[^\w \-]/g,'').slice(0,16);if(!n){onMsg('Type a name first.');$('nmIn').focus();return null}S.name=n;save();return n}
$('mkRoom').onclick=()=>{if(!netEnabled())return onMsg('Online play is not set up yet.');if(!needName())return;const c=roomCode();location.hash='room='+c;NET.creating=true;netConnect(c)};
$('joinRoom').onclick=()=>{if(!netEnabled())return onMsg('Online play is not set up yet.');if(!needName())return;const c=($('codeIn').value||'').trim().toUpperCase();if(!/^[A-Z0-9]{4,8}$/.test(c))return onMsg('Enter the 4-letter room code.');location.hash='room='+c;netConnect(c)};
$('lbStart').onclick=()=>hostStart();$('lbLeave').onclick=()=>{netLeave();$('lobby').hidden=true;$('menu').hidden=false};
$('lbCopy').onclick=()=>{const v=$('lbLink').value;try{navigator.clipboard.writeText(v);$('lbCopy').textContent='Copied!';setTimeout(()=>$('lbCopy').textContent='Copy invite link',1500)}catch(e){$('lbLink').select()}};
$('nmIn').value=S.name||'';{const m=location.hash.match(/room=([A-Za-z0-9]{4,8})/);if(m){$('codeIn').value=m[1].toUpperCase();$('onM').hidden=false;if(S.name&&netEnabled())setTimeout(()=>netConnect(m[1]),50);else onMsg('Type your name and press Join to enter room '+m[1].toUpperCase()+'.')}}
if(!netEnabled())$('online').classList.add('off');
$('toMenu').onclick=$('quit').onclick=()=>{if(NET.on)netLeave();state='menu';goStep(0);$('lobby').hidden=true;paused=false;$('pause').hidden=true;$('over').hidden=true;$('hud').hidden=true;$('menu').hidden=false;try{document.exitPointerLock()}catch(e){}};
$('resume').onclick=()=>{paused=false;$('pause').hidden=true;lockMouse();updLockUI()};
/* ================= Loop ================= */
function resize(){drsPreset();const dpr=devicePixelRatio||1,base=S.gfx==='low'?Math.min(dpr,1)*.8:S.gfx==='medium'?Math.min(dpr*.9,1):S.gfx==='ultra'?Math.min(dpr,2):Math.min(dpr,1.5);DRS.min=Math.min(.6,.6/base);const d=base*DRS.scale*(PERF?PERF.scale:1);
  C.width=Math.round(innerWidth*d);C.height=Math.round(innerHeight*d);OV.width=Math.round(innerWidth*dpr);OV.height=Math.round(innerHeight*dpr)}
addEventListener('resize',resize);
let last=performance.now();
function scopeOv(){if(window.__noScope||state!=='play'||!me||me.dead||streakView())return;const sw=sightW(curW(me)),W2=OV.width,H2=OV.height,cx=W2/2,cy=H2/2,u=Math.min(W2,H2)/100;
  if(!sw.scope){if(sw.ret&&adsK>.6)drawReticle(ox,sw.ret,cx,cy,u*.9,Math.min(1,(adsK-.6)/.3));return}
  if(adsK<.7)return;const a=Math.min(1,(adsK-.7)/.25);ox.save();ox.globalAlpha=a;
  if(WS(curW(me)).thermal){if(adsK<.82&&(S.scopeMode||'pip')==='pip'){ox.restore();return}const pip=(S.scopeMode||'pip')==='pip',hh=pip?H2*.34:H2/2,ww=pip?hh*THERM_ASP:W2/2;thermalOv(ox,cx,cy,ww,hh,WS(curW(me)).zoom,!pip);ox.restore();return}
  if((S.scopeMode||'pip')==='pip'){if(adsK<.82){ox.restore();return}const r=H2*.34;
    /* scope body around the lens: a thick dark ring with a lit edge and soft shading outside */
    const sh=ox.createRadialGradient(cx,cy,r*1.25,cx,cy,r*2.1);sh.addColorStop(0,'rgba(0,0,0,.45)');sh.addColorStop(1,'rgba(0,0,0,0)');ox.fillStyle=sh;ox.beginPath();ox.arc(cx,cy,r*2.1,0,6.283);ox.moveTo(cx+r*1.25,cy);ox.arc(cx,cy,r*1.25,0,Math.PI*2);ox.fill('evenodd');
    const rg=ox.createRadialGradient(cx,cy,r,cx,cy,r*1.42);rg.addColorStop(0,'#050505');rg.addColorStop(.25,'#1b1b1c');rg.addColorStop(.7,'#2c2c2e');rg.addColorStop(.88,'#46464a');rg.addColorStop(1,'#151516');ox.fillStyle=rg;ox.beginPath();ox.arc(cx,cy,r*1.42,0,6.283);ox.moveTo(cx+r,cy);ox.arc(cx,cy,r,0,Math.PI*2);ox.fill('evenodd');
    const lg=ox.createRadialGradient(cx,cy,r*.8,cx,cy,r);lg.addColorStop(0,'rgba(0,0,0,0)');lg.addColorStop(1,'rgba(0,0,0,.55)');ox.fillStyle=lg;ox.beginPath();ox.arc(cx,cy,r,0,6.283);ox.fill();
    ox.save();ox.beginPath();ox.arc(cx,cy,r,0,6.283);ox.clip();if(WS(curW(me)).thermal){ox.fillStyle='rgba(6,14,34,.62)';ox.fillRect(cx-r,cy-r,2*r,2*r)}drawReticle(ox,sw.ret||'cross',cx,cy,r/14,1);ox.restore()}
  else{const g=ox.createRadialGradient(cx,cy,Math.min(W2,H2)*.38,cx,cy,Math.max(W2,H2)*.62);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.42)');ox.fillStyle=g;ox.fillRect(0,0,W2,H2);drawReticle(ox,sw.ret||'cross',cx,cy,Math.min(W2,H2)*.44/14,1)}
  ox.restore()}
/* browsers stop requestAnimationFrame in hidden tabs; keep an online match ticking (bots, rules, network) while you are tabbed out */
let bgW=null,bgLast=0;
function bgTick(){if(!document.hidden||!(NET.on&&NET.inMatch)||state!=='play')return;const now=performance.now();let r=Math.min(.5,(now-bgLast)/1000);bgLast=now;while(r>1e-4){const s=Math.min(.025,r);update(s);r-=s}last=now}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=performance.now();return}if(state==='play')clearPlayInput();bgLast=performance.now();
  if(!bgW){try{bgW=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'})));bgW.onmessage=bgTick}catch(e){bgW={};setInterval(bgTick,50)}}});
let perfN=0,perfS=0;function loop(now){const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;const pf0=PERF&&performance.now();if(PERF){PERF.frame(raw*1000);PERF.begin()}
  drsTick(raw*1000);if(BENCH)benchTick(raw*1000);if(state==='play'&&!paused&&T>6&&T<12&&S.gfx!=='low'&&!S.gfxUser&&!(BENCH&&BENCH.on)&&(S.drs===false||DRS.scale<=DRS.min+.001)){perfN++;perfS+=raw;if(perfN>=60){if(perfS/perfN>.03){S.gfx='low';save();resize();renderMenu();msg('GRAPHICS SET TO LOW','Your computer was struggling - change it on the main menu',3,true)}perfN=-1e9}}if(!paused||(NET.on&&NET.inMatch)){update(dt/2);update(dt/2)}/* the muzzle flash timer only runs down inside a live update: in the end replay, the pre-match countdown or a pause it stayed lit and flickered every frame */if(paused&&!(NET.on&&NET.inMatch)||state!=='play'||preT>0||(typeof ES!=='undefined'&&ES.on))flashT=Math.max(0,flashT-Math.min(.1,raw));kcRecord();kcTick(Math.min(.1,raw));{const kc=kcBegin();lobbyPreview();try{musicTick()}catch(e){}render();if(PERF)PERF.end(performance.now()-pf0);if(kc)kcEndFrame()}hud();overlay();scopeOv();if(PERF&&(PERF.n=(PERF.n||0)+1)%15===0)PERF.show();requestAnimationFrame(loop)}
/* ---- full map (M): the whole map north-up, at your level (the tunnels when you're underground), objectives, your team, and
   enemies only where the minimap would show them ---- */
let FULLMAP=false;
function drawFullMap(W2,H2,dp){const S2=Math.min(W2,H2)*.82,ox0=(W2-S2)/2,oy0=(H2-S2)/2;
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const b of COLL){if(b.y1<1.3&&!(b.y1<0))continue;if(Math.abs(b.x0)>MAP+8||Math.abs(b.z0)>MAP+8)continue;x0=Math.min(x0,b.x0);x1=Math.max(x1,b.x1);z0=Math.min(z0,b.z0);z1=Math.max(z1,b.z1)}
  if(MAPOL)for(const[x,z]of MAPOL){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  if(!(x1>x0)){x0=z0=-MAP;x1=z1=MAP}x0=Math.max(x0,-MAP-4);x1=Math.min(x1,MAP+4);z0=Math.max(z0,-MAP-4);z1=Math.min(z1,MAP+4);
  const sc=S2/Math.max(x1-x0,z1-z0),cx=ox0+S2/2-(x0+x1)/2*sc,cz=oy0+S2/2-(z0+z1)/2*sc,X=x=>cx+x*sc,Z=z=>cz+z*sc;
  ox.save();ox.fillStyle='rgba(8,10,12,.82)';ox.fillRect(ox0-14*dp,oy0-14*dp,S2+28*dp,S2+28*dp);ox.strokeStyle='rgba(79,214,232,.35)';ox.lineWidth=1.5*dp;ox.strokeRect(ox0-14*dp,oy0-14*dp,S2+28*dp,S2+28*dp);
  if(MAPOL){ox.fillStyle='rgba(30,36,40,.9)';ox.beginPath();MAPOL.forEach(([x,z],i)=>i?ox.lineTo(X(x),Z(z)):ox.moveTo(X(x),Z(z)));ox.closePath();ox.fill()}
  const ug=me.y<-1;
  /* the other level, faint: the tunnels under the street, or the street above the tunnels */
  if(GROUNDF){ox.fillStyle='rgba(205,192,170,.12)';for(const b of COLL){if(ug?!(b.y1>=1.3&&b.y0<2):!(b.y1<0&&b.y1-b.y0>1.5))continue;ox.fillRect(X(b.x0),Z(b.z0),(b.x1-b.x0)*sc,(b.z1-b.z0)*sc)}}
  ox.fillStyle='rgba(205,192,170,.55)';for(const b of COLL){if(ug?(b.y1<me.y+1.3||b.y0>me.y+2):b.y1<1.3)continue;ox.fillRect(X(b.x0),Z(b.z0),(b.x1-b.x0)*sc,(b.z1-b.z0)*sc)}
  ox.textAlign='center';ox.textBaseline='middle';
  if(MODE.snd)for(const st of SITES){ox.strokeStyle='#ffb02e';ox.lineWidth=2*dp;ox.beginPath();ox.arc(X(st.x),Z(st.z),Math.max(8*dp,st.r*sc),0,7);ox.stroke();ox.fillStyle='#ffb02e';ox.font=`800 ${16*dp}px Rajdhani,Arial,sans-serif`;ox.fillText(st.n,X(st.x),Z(st.z))}
  if(MODE===MODES.hp&&HILLS[hill.i]){const h=HILLS[hill.i],col=hill.state==='ours'?'#4fa3ff':hill.state==='theirs'?'#ff5a46':hill.state==='contested'?'#ffb02e':'#fff';ox.strokeStyle=col;ox.lineWidth=2.5*dp;ox.strokeRect(X(h.x-h.w/2),Z(h.z-h.d/2),h.w*sc,h.d*sc);ox.fillStyle=col;ox.font=`700 ${12*dp}px Rajdhani,Arial,sans-serif`;ox.fillText(h.n,X(h.x),Z(h.z-h.d/2)-9*dp)}
  if(MODE.ctf)ctfBig(X,Z,dp);
  const uavOn=uavFor(me);
  for(const p of players){if(p===me||p.dead)continue;const f=foe(me,p);if(f&&!(uavOn&&!p.ghost||markedFor(me,p)||spotted(p)||T-(p.lastShot||-9)<1.6&&!empd(me)))continue;ox.fillStyle=f?'#ff3b2f':'#4fa3ff';ox.beginPath();ox.arc(X(p.x),Z(p.z),(f?4.5:4)*dp,0,7);ox.fill()}
  if(!me.dead){ox.save();ox.translate(X(me.x),Z(me.z));ox.rotate(-me.yaw);ox.fillStyle='#4fd6e8';ox.strokeStyle='rgba(0,0,0,.6)';ox.lineWidth=1.5*dp;ox.beginPath();ox.moveTo(0,-9*dp);ox.lineTo(6*dp,7*dp);ox.lineTo(0,3*dp);ox.lineTo(-6*dp,7*dp);ox.closePath();ox.fill();ox.stroke();ox.restore()}
  ox.fillStyle='#ffb02e';ox.font=`700 ${13*dp}px Rajdhani,Arial,sans-serif`;ox.fillText('N',ox0+S2/2,oy0-4*dp);
  ox.fillStyle='rgba(255,255,255,.6)';ox.font=`600 ${12*dp}px Rajdhani,Arial,sans-serif`;ox.fillText((MAPS[S.map]?MAPS[S.map].n:'')+(ug?' · UNDERGROUND':'')+'   ·   M to close',ox0+S2/2,oy0+S2+4*dp);ox.restore()}
resize();buildMeshes();mapPreviews();genMapOnce(S.map);applySettings();goStep(0);lobbyInit();initThreeViewmodel();initClassViewmodel();requestAnimationFrame(loop);
window.__sz={get st(){return state},get me(){return me},get P(){return players},step(n){for(let i=0;i<n;i++)update(1/60)},key(k,v){keys[k]=v},mouse,get COLL(){return COLL},start:startMatch,set pz(v){paused=v},fire:()=>fire(me),melee:()=>melee(me),nade:()=>throwNade(me),get nades(){return nades},get spawns(){return SPAWNS},S};
</script>
</body>
</html>

