/* ======== Controller support (Gamepad API, standard mapping: Xbox / PlayStation pads, incl. the Xbox's Edge browser) ========
   In a match:  left stick move (click L3 to sprint; with the stick pushed sideways it dashes), right stick look (click R3 to melee),
                RT fire, LT aim, A jump, B crouch (hold: prone), X reload / use (hold for objectives), Y switch weapon,
                RB lethal, LB tactical (all of these can be moved in Settings › Controller), D-pad up/left/right streaks, D-pad down full map, View scoreboard, Menu pause.
   Menus:       D-pad or left stick moves between buttons, A presses, B goes back.
   Buttons are fed to the game as the player's bound keys, so everything that works on the keyboard works here. Aim assist
   (slowdown near a target, a gentle pull while you're both moving, and a nudge when you start aiming) is only for controllers. */
const PAD={on:false,f:0,s:0,prev:[],sprint:false,focus:null,navT:0,lastShot:0,lastHp:100,aimT:-9,mem:{},root:null,nav:[0,0],holdT:0};
const PBN={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,VIEW:8,MENU:9,L3:10,R3:11,UP:12,DOWN:13,LEFT:14,RIGHT:15};
const PBN_NAME=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','D-pad ↑','D-pad ↓','D-pad ←','D-pad →'];
/* actions you can move to another button (triggers, Menu and the sticks stay put) */
const PAD_ACTS=[['jump','Jump',0],['crouch','Crouch / slide',1],['reload','Reload · hold to plant / defuse',2],['swap','Switch weapon',3],['tac','Tactical',4],['nade','Lethal',5],
  ['sprint','Sprint · with the stick sideways: dash',10],['melee','Melee',11],['s1','Scorestreak 1',12],['map','Full map',13],['s2','Scorestreak 2',14],['s3','Scorestreak 3',15],['score','Scoreboard',8]];
const padBtn=a=>{const b=S.padBinds&&S.padBinds[a];if(b!=null)return b;const d=PAD_ACTS.find(x=>x[0]===a);return d?d[2]:-1};
const PAD_FIXED=[PBN.LT,PBN.RT,PBN.MENU];
const padKey=(a,down)=>{const code=B(a);dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code,bubbles:true,cancelable:true}))};
const padEsc=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true,cancelable:true}));
const dz=(v,d)=>{const a=Math.abs(v);return a<d?0:Math.sign(v)*(a-d)/(1-d)};
function padGet(){const L=navigator.getGamepads?navigator.getGamepads():[];for(const g of L)if(g&&g.connected&&g.mapping==='standard')return g;for(const g of L)if(g&&g.connected)return g;return null}
function padRumble(g,ms,weak,strong){try{const a=g&&g.vibrationActuator;if(a&&a.playEffect)a.playEffect('dual-rumble',{duration:ms,weakMagnitude:weak,strongMagnitude:strong})}catch(e){}}

/* ---- menus: move a highlight between the things you can press on the screen on top ---- */
/* the layer you're looking at: the open screen or dialog on top (settings over the pause screen, the pause screen over the match) */
function padRoot(){let best=null,bz=-1e9;for(const el of document.querySelectorAll('section.screen,[role=dialog],.modal')){if(el.hidden||el.closest('[hidden]'))continue;const st=getComputedStyle(el);if(st.display==='none'||st.visibility==='hidden')continue;
    const r=el.getBoundingClientRect();if(r.width<50||r.height<50)continue;const z=parseInt(st.zIndex)||0;if(z>=bz){bz=z;best=el}}
  /* the game settings drawer sits inside the menu screen but is a layer of its own */
  if(best&&best.id==='menu'&&typeof cfgOpen!=='undefined'&&cfgOpen){const mc=$('modeCfg');if(mc&&!mc.hidden)return mc}return best||document.body}
/* everything you can press there: real controls, plus anything drawn with a pointer cursor (map and mode cards), outermost only.
   Left out: the settings close cross (B does that) and the key-binding buttons (those need a keyboard). */
const PAD_SKIP='#setX,#binds *,#ngBack,[data-pad] *';
let PTC={t:0,list:[]};
function padTargets(){const now=performance.now(),root=padRoot();if(now-PTC.t<150&&PTC.root===root)return PTC.list;const out=[];
  for(const el of root.querySelectorAll('*')){if(el.disabled||el.closest('[hidden]')||el.matches(PAD_SKIP))continue;const tag=el.tagName,ctl=el.hasAttribute('data-pad')||tag==='BUTTON'||tag==='SELECT'||tag==='INPUT'&&el.type!=='hidden'||tag==='A'&&el.hasAttribute('href');
    if(!ctl){const c=getComputedStyle(el).cursor;if(c!=='pointer')continue;const pe=el.parentElement;if(pe&&pe!==root&&getComputedStyle(pe).cursor==='pointer')continue}
    else{const pe=el.parentElement&&el.parentElement.closest('button,a[href]');if(pe&&root.contains(pe))continue}
    const r=el.getBoundingClientRect();if(r.width<4||r.height<4)continue;const st=getComputedStyle(el);if(st.visibility==='hidden'||+st.opacity===0)continue;out.push(el)}
  PTC={t:now,list:out,root};return out}
/* a name for a highlighted item that survives the menu being redrawn (picking a map or a chip rebuilds that row) */
function padKeyOf(el){const host=el.closest('[id]');const d=Object.entries(el.dataset||{}).map(([k,v])=>k+'='+v).join('&');return (host?host.id:'')+'|'+el.tagName+'|'+(el.id||d||(el.textContent||'').trim().slice(0,30))}
function padFocus(el,quiet){if(PAD.focus&&PAD.focus!==el)PAD.focus.classList.remove('padfocus');PAD.focus=el;if(!el)return;el.classList.add('padfocus');
  const r=el.getBoundingClientRect();PAD.fKey=padKeyOf(el);PAD.fPos=[r.left+r.width/2,r.top+r.height/2];const root=padRoot();PAD.mem[root.id||'body']=PAD.fKey;
  try{el.focus({preventScroll:true})}catch(e){}el.scrollIntoView&&el.scrollIntoView({block:'nearest',inline:'nearest'});
  {const sc=el.closest&&el.closest('#setM .setg');if(sc){const L=padTargets().filter(e=>sc.contains(e));if(L[L.length-1]===el)sc.scrollTop=sc.scrollHeight;else if(L[0]===el)sc.scrollTop=0}}
  if(el.closest&&el.closest('#setM .setp')&&typeof setDescShow==='function')setDescShow(el.closest('#setM .setp>label,#setM .setp>.so,#padBinds .bd'));
  /* settings: resting on a tab opens it, like a console menu */
  if(!quiet&&el.parentElement&&el.parentElement.id==='setTabs'&&el.dataset.st&&!el.classList.contains('on')){setTabGo(el.dataset.st);PTC.t=0}}
const padFind=key=>padTargets().find(e=>padKeyOf(e)===key);
/* where the highlight starts on a screen: what you used last time, else the obvious choice */
function padDefault(root){const T0=padTargets();if(!T0.length)return null;const id=root.id||'body';
  if(PAD.mem[id]){const e=padFind(PAD.mem[id]);if(e)return e}
  const pick=sel=>{for(const s of sel)for(const e of root.querySelectorAll(s))if(T0.includes(e))return e;return null};
  return pick({pause:['#resume'],setM:['#setTabs button.on'],modeCfg:['.cfr'],loadout:['#loGrid .it.on','#loOk'],over:['#again'],lobby:['#lbStart','#lbLeave']}[id]||['#mapCards .mc.on','#quickPlay','.mc.on','button.big'])||T0[0]}
/* nearest thing in the direction pushed, judged edge to edge: things lined up with you (overlapping across the move) win easily */
function padBest(cur,dx,dy,T0){const a=cur.getBoundingClientRect();let best=null,bs=1e9;
  for(const el of T0){if(el===cur)continue;const r=el.getBoundingClientRect();
    const gap=dx>0?r.left-a.right:dx<0?a.left-r.right:dy>0?r.top-a.bottom:a.top-r.bottom;
    const cAlong=dx?(r.left+r.width/2-(a.left+a.width/2))*dx:(r.top+r.height/2-(a.top+a.height/2))*dy;if(cAlong<=2||gap<-Math.min(dx?r.width:r.height,dx?a.width:a.height)*.5)continue;
    const ov=dx?Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top):Math.min(a.right,r.right)-Math.max(a.left,r.left);
    const perp=ov>0?0:-ov,s=Math.max(0,gap)+perp*2.5+(ov>0?0:60)+(dx?Math.abs(r.top-a.top)*.15:Math.abs(r.left-a.left)*.05);if(s<bs){bs=s;best=el}}
  return best}
function padMove(dx,dy){const T0=padTargets();if(!T0.length)return;const cur=PAD.focus&&T0.includes(PAD.focus)?PAD.focus:null;if(!cur){padFocus(padDefault(padRoot()));return}
  const tabs=$('setTabs'),inTabs=tabs&&tabs.contains(cur),inSet=!inTabs&&cur.closest('#setM .setg');
  /* settings: tabs are one column, right goes into the page, left from the page goes back to its tab */
  if(inTabs&&dx>0){const pane=document.querySelector('#setM .setp:not([hidden])'),k=PAD.mem['pane:'+(pane&&pane.dataset.st)],first=(k&&padFind(k))||T0.find(e=>pane&&pane.contains(e));if(first)padFocus(first);return}
  if(inTabs&&dy){const L=[...tabs.querySelectorAll('button')].filter(e=>T0.includes(e)),i=L.indexOf(cur);if(L[i+dy])padFocus(L[i+dy]);return}
  /* inside a scrolling settings page, up/down stays on the page until its end (rows scrolled out of view still count) */
  let best=inSet&&dy?padBest(cur,dx,dy,T0.filter(e=>e.closest('#setM .setg'))):null;if(!best)best=padBest(cur,dx,dy,T0);
  if(inSet&&(!best||best.closest('#setTabs'))&&dx<0){const on=tabs.querySelector('button.on');if(on)best=on}
  if(best){if(inSet){const pane=cur.closest('.setp');if(pane)PAD.mem['pane:'+pane.dataset.st]=padKeyOf(cur)}padFocus(best);sfx&&sfx('swap')}}
function padPress(){const el=PAD.focus;if(!el||!document.contains(el))return;const T0=padTargets();
  /* settings: A on a setting (or a tab) sends the highlight on: a tab into its page, a setting to DONE */
  if(el.closest('#setTabs')){padMove(1,0);return}
  if(el.dataset&&el.dataset.pa){padBindWait(el.dataset.pa);return}
  if(el.closest('#setM .setg')){if(!(el.tagName==='INPUT'&&el.type==='range')&&el.tagName!=='SELECT'&&!el.hasAttribute('data-pad'))el.click();const ok=$('setOk');PTC.t=0;if(ok)padFocus(ok);return}
  /* class select in a match: A on a class picks it and readies up, like Enter */
  if(el.closest('#loGrid')&&el.dataset.cl){el.click();if(typeof closeLoadout==='function')closeLoadout();return}
  /* main menu: A on the class that's already picked deploys */
  if(el.closest('#loCards')&&el.dataset.cl&&el.classList.contains('on')){const nb=el.querySelector('.nextb');if(nb){nb.click();return}}
  /* game settings row: A steps a toggle along */
  if(el.classList.contains('cfr')){padRange(1,0);return}
  if(el.tagName==='INPUT'&&el.type==='range')return;el.click()}
function padRange(d,held){const el=PAD.focus;
  if(el&&el.hasAttribute&&el.hasAttribute('data-pad')){const inp=el.querySelector('input[type=range],select');if(inp){const f=PAD.focus;PAD.focus=inp;const r=padRange(d,held);PAD.focus=f;if(r&&typeof setDescShow==='function')setDescShow(el);return r}
    const sb=el.querySelector('.stp button[data-d="'+d+'"]');if(sb){if(sb.disabled)return true;sb.click();return true}
    const ch=[...el.querySelectorAll('.chips .chip,.chips button')];if(ch.length){const i=ch.findIndex(b=>b.getAttribute('aria-pressed')==='true'),n=ch[i+d];if(n){n.click();PTC.t=0;return true}return false}return false}if(el&&el.tagName==='SELECT'){const i=el.selectedIndex;el.selectedIndex=Math.max(0,Math.min(el.options.length-1,i+d));if(el.selectedIndex===i)return false;el.dispatchEvent(new Event('change',{bubbles:true}));return true}
  if(!el||el.tagName!=='INPUT'||el.type!=='range')return false;const st=+(el.step||1)||1,mn=+el.min||0,mx=el.max===''?100:+el.max,steps=(mx-mn)/st,v0=+el.value;
  /* long sliders speed up while you hold */
  const k=steps>40&&held>.8?5:1;el.value=Math.max(mn,Math.min(mx,v0+d*st*k));if(+el.value===v0)return false;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));return true}
/* tabs with the bumpers: settings pages, and classes / scorestreaks on the class select */
function padTab(d){if(!$('setM').hidden){const L=[...document.querySelectorAll('#setTabs button')].filter(b=>b.offsetParent),i=L.findIndex(b=>b.classList.contains('on')),n=L[(i+d+L.length)%L.length];if(n){setTabGo(n.dataset.st);PTC.t=0;padFocus(n,true);sfx&&sfx('swap')}return true}
  if(typeof loadoutOpen!=='undefined'&&loadoutOpen){$('loKs').click();PTC.t=0;const e=padDefault($('loadout'));if(e)padFocus(e);return true}return false}
/* on-screen hints say A / B / LB instead of keys while the controller is in use */
function padHints(){document.body.classList.toggle('padon',PAD.on);const pt=$('pTip');if(pt)pt.textContent=PAD.on?'A to choose · B or Menu to resume':'Click resume to lock the mouse again.';
  const ok=$('loOk'),ks=$('loKs');if(ok&&ok.lastElementChild)ok.lastElementChild.textContent=PAD.on?'A':'ENTER';if(ks&&ks.lastElementChild)ks.lastElementChild.textContent=PAD.on?'LB RB':'K';
  const n=$('loNote');if(n&&PAD.on&&/^CLICK A CLASS/.test(n.textContent))n.textContent='A ON A CLASS TO PICK IT AND GO'}
function padSetOn(v){if(PAD.on===v)return;PAD.on=v;if(!v){padFocus(null);PAD.f=PAD.s=0}padHints();typeof updLockUI==='function'&&updLockUI()}
{const _lc=loCards;loCards=function(){_lc.apply(this,arguments);padHints()}}

/* ---- aim assist: the enemy nearest the crosshair that you can actually see ---- */
function padTarget(){if(!me||me.dead)return null;const fx=-Math.sin(me.yaw)*Math.cos(me.pitch),fy=Math.sin(me.pitch),fz=-Math.cos(me.yaw)*Math.cos(me.pitch),ey=me.y+(me.prone?.45:me.crouch?1.05:1.6);
  let best=null,ba=.14;for(const p of players){if(p===me||p.dead||!foe(me,p)||p.ghost&&false)continue;const tx=p.x-me.x,ty=p.y+1.25-ey,tz=p.z-me.z,d=Math.hypot(tx,ty,tz);if(d<1||d>60)continue;
    const c=(tx*fx+ty*fy+tz*fz)/d,ang=Math.acos(Math.min(1,c))*(1+d/120);if(ang>=ba)continue;const r=rayWorld([me.x,ey,me.z],[tx/d,ty/d,tz/d],d,1);if(r.t<d-.6)continue;ba=ang;best={p,d,yaw:Math.atan2(-tx,-tz),pitch:Math.atan2(ty,Math.hypot(tx,tz)),ang}}return best}
const angD=(a,b)=>{let d=a-b;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d};

let padLastT=performance.now();
function padTick(){requestAnimationFrame(padTick);const now=performance.now(),dt=Math.min(.05,(now-padLastT)/1000);padLastT=now;const g=padGet();
  if(!g){if(PAD.on)padSetOn(false);return}
  const bt=g.buttons.map(b=>b&&(b.pressed||b.value>.5)),val=i=>g.buttons[i]?g.buttons[i].value:0,was=i=>!!PAD.prev[i],dn=i=>bt[i]&&!was(i),up=i=>!bt[i]&&was(i);
  const dzL=(S.padDz??18)/100,dzR=Math.max(.04,dzL*.7);
  const ax=g.axes,lx=dz(ax[0]||0,dzL),ly=dz(ax[1]||0,dzL),rx=dz(ax[2]||0,dzR),ry=dz(ax[3]||0,dzR);
  const any=bt.some(Boolean)||Math.abs(lx)+Math.abs(ly)+Math.abs(rx)+Math.abs(ry)>0;if(any&&!PAD.on)padSetOn(true);
  if(!PAD.on){PAD.prev=bt;return}
  const rumble=(ms,w,st)=>{if(S.padRumble!==0)padRumble(g,ms,w,st)};
  const inMatch=state==='play'&&!paused&&!loadoutOpen&&!bmapOpen&&$('setM').hidden;
  if(state==='play'&&!paused&&bmapOpen&&me&&typeof padBombMap==='function'){padFocus(null);padBombMap(g,bt,dn,dt,lx,ly,rx);PAD.prev=bt;return}
  if(inMatch&&me){if(PAD.focus)padFocus(null);PAD.root=null;
    /* kill cam / spectating: A skips, like Space */
    if((dn(PBN.A)||dn(padBtn('jump')))&&typeof KC!=='undefined'&&KC.on){kcEnd();PAD.prev=bt;return}
    PAD.f=-ly;PAD.s=lx;
    /* sprint: click L3 (or, on Auto, push the stick all the way forward); stays on while you keep moving */
    const autoSp=S.padSprint==='auto'&&ly<-.85&&Math.abs(lx)<.6;
    /* L3 with the stick pushed sideways dashes that way (like double-tapping A/D); in the air, forward or back works too */
    const SPB=padBtn('sprint');let dashed=false;if(dn(SPB)){const side=Math.abs(lx)>.45&&Math.abs(lx)>Math.abs(ly)*1.1;dashed=side?tryDash(lx<0?'l':'r'):!me.ground&&Math.abs(ly)>.45?tryDash(ly<0?'f':'b'):false;if(side&&!dashed)dashed=true}
    if(!dashed&&dn(SPB)||autoSp&&!PAD.sprint){if(!PAD.sprint){PAD.sprint=true;PAD.spT=T;padKey('sprint',true)}me.dsprint=true}
    if(PAD.sprint){if(Math.hypot(lx,ly)>=.25||PAD.f>0)PAD.spT=T;if(T-PAD.spT>.6||PAD.f<-.3){PAD.sprint=false;me.dsprint=false;padKey('sprint',false)}}
    for(const a of ['jump','crouch','nade','tac','melee','s1','s2','s3','map','score']){const i=padBtn(a);if(dn(i))padKey(a,true);if(up(i))padKey(a,false)}
    {const i=padBtn('reload');if(dn(i)){padKey('reload',true);padKey('act',true)}if(up(i)){padKey('reload',false);padKey('act',false)}}
    if(dn(padBtn('swap'))&&me.w&&me.w.length)swapW(me,(me.wi+1)%me.w.length);
    /* triggers */
    const rt=val(PBN.RT)>.35,lt=val(PBN.LT)>.35;
    if(me.placing){if(rt&&!PAD.rt)placeConfirm();if(lt&&!PAD.lt)placeCancel();PAD.rt=rt;PAD.lt=lt}else{
    if(rt&&!PAD.rt){if(me.msl)me.msl.boost=true;else mouse.l=true}if(!rt&&PAD.rt){mouse.l=false;mouse.fired=false}PAD.rt=rt;
    if(lt!==PAD.lt){if(S.adsMode==='toggle'){if(lt)mouse.r=!mouse.r}else mouse.r=lt;if(lt)PAD.aimT=T}PAD.lt=lt;
    }
    if(dn(PBN.MENU)){paused=true;$('pause').hidden=false;clearPlayInput();PAD.f=PAD.s=0;updLockUI();PAD.prev=bt;return}
    /* look: squared response, faster at full tilt; its own speed while aiming down sights */
    const hip=S.padSens||5,adsS=S.padAdsSens??padAdsDef(),sens=lerp(hip,adsS,adsK)*.55,stun=me.stunT>T?.35:1,inv=+(S.padInvert??S.invertY)?-1:1;
    let vx=Math.sign(rx)*rx*rx*(Math.abs(rx)>.92?1.35:1),vy=Math.sign(ry)*ry*ry;
    const aa=(S.aimAssist??70)/100,tg=aa>0&&!me.drone&&!me.msl?padTarget():null;
    if(tg){const near=1-Math.min(1,tg.ang/.14);vx*=1-.45*aa*near;vy*=1-.45*aa*near;
      /* pull: while you or they are moving, or right after you start aiming */
      const mv=Math.hypot(me.vx||0,me.vz||0)>1||Math.hypot(tg.p.vx||0,tg.p.vz||0)>1,snap=T-PAD.aimT<.35&&adsK>.15;
      const k=(snap?10:mv?4:1.2)*aa*near*(.5+.5*adsK);me.yaw-=angD(me.yaw,tg.yaw)*Math.min(1,k*dt);me.pitch-=angD(me.pitch,tg.pitch)*Math.min(1,k*dt)}
    if(!(typeof streakMouse==='function'&&streakMouse(vx*900*dt,vy*900*dt*(S.invertY?-1:1)*inv,.00028*S.sens))){me.yaw-=vx*sens*stun*dt;me.pitch=cl(me.pitch-vy*sens*.62*stun*dt*inv,-1.45,1.45)}
    /* rumble when you fire and when you're hit */
    if((me.lastShot||0)!==PAD.lastShot){PAD.lastShot=me.lastShot||0;rumble(40,.25,.05)}if(me.hp<PAD.lastHp-1)rumble(160,.3,.6);PAD.lastHp=me.hp}
  else{PAD.f=PAD.s=0;if(PAD.rt||PAD.lt){mouse.l=false;mouse.r=false;PAD.rt=PAD.lt=false}if(PAD.sprint){PAD.sprint=false;padKey('sprint',false)}
    /* menus */
    if(PAD.capture){const i=bt.findIndex((b,j)=>b&&!was(j));if(i>=0){if(i!==PBN.MENU&&!PAD_FIXED.includes(i))padBindSet(PAD.capture,i);PAD.capture=null;padBindsShow();sfx&&sfx('swap')}PAD.prev=bt;return}
    /* right stick scrolls the page you're on */
    if(Math.abs(ry)>.2){const sc=!$('setM').hidden?document.querySelector('#setM .setp:not([hidden])')&&document.querySelector('#setM .setg'):(PAD.focus&&PAD.focus.closest('#modeCfg,.ngmain,#pause .pz'))||null;if(sc)sc.scrollTop+=ry*900*dt}
    if(dn(PBN.MENU)){if(state==='play'&&paused&&$('setM').hidden){paused=false;$('pause').hidden=true;updLockUI();PAD.prev=bt;return}
      if(state!=='play'&&$('setM').hidden&&!$('menu').hidden&&(typeof cfgOpen!=='undefined'&&cfgOpen||menuStep===1&&!$('stepC').hidden)&&typeof uiDeploy==='function'){uiDeploy();PAD.prev=bt;return}
      if(state!=='play'&&$('setM').hidden&&typeof openSettings==='function'){openSettings(false);PAD.prev=bt;return}}
    if(dn(PBN.Y)&&!$('setM').hidden&&typeof setResetSection==='function'){setResetSection();PAD.prev=bt;return}
    if(dn(PBN.X)&&typeof cfgOpen!=='undefined'&&cfgOpen){const rb=$('modeCfg').querySelector('[data-a=reset]');if(rb&&!rb.disabled)rb.click();PAD.prev=bt;return}
    if(dn(PBN.VIEW)&&state==='play'&&paused&&!$('pause').hidden&&typeof pauseBoard==='function'){pauseBoard();PAD.prev=bt;return}
    if(dn(PBN.LB)&&padTab(-1)||dn(PBN.RB)&&padTab(1)){PAD.prev=bt;return}
    /* a new screen came up: start on its obvious choice (or wherever you were last time) */
    const root=padRoot();if(root!==PAD.root){PAD.root=root;PTC.t=0;const e=padDefault(root);if(e)padFocus(e,true)}
    /* the screen was redrawn under the highlight (picking a map, a chip): find the same item again, or the nearest one */
    if(!PAD.focus||!document.contains(PAD.focus)||!padTargets().includes(PAD.focus)){PTC.t=0;const T0=padTargets();let e=PAD.fKey&&padFind(PAD.fKey);
      if(!e)e=padDefault(root);if(!e&&PAD.fPos&&T0.length){let bd=1e9;for(const t of T0){const r=t.getBoundingClientRect(),d=Math.hypot(r.left+r.width/2-PAD.fPos[0],r.top+r.height/2-PAD.fPos[1]);if(d<bd){bd=d;e=t}}}
      if(e)padFocus(e,true)}
    /* one direction at a time (the stronger stick axis), a firm push to start, then repeats while held */
    const sa=Math.abs(lx)>Math.abs(ly)?[Math.sign(lx),0,Math.abs(lx)]:[0,Math.sign(ly),Math.abs(ly)],th=PAD.nav[0]||PAD.nav[1]?.35:.55;
    let d=bt[PBN.LEFT]?[-1,0]:bt[PBN.RIGHT]?[1,0]:bt[PBN.UP]?[0,-1]:bt[PBN.DOWN]?[0,1]:sa[2]>th?[sa[0],sa[1]]:[0,0];
    if(d[0]||d[1]){const same=d[0]===PAD.nav[0]&&d[1]===PAD.nav[1];if(!same){PAD.nav=d;PAD.holdT=now;PAD.navT=0}
      if(now>=PAD.navT){const held=(now-PAD.holdT)/1000;if(!(d[0]&&padRange(d[0],held)))padMove(d[0],d[1]);PAD.navT=now+(same?(held>1?70:120):340)}}
    else PAD.nav=[0,0];
    if(dn(PBN.A))padPress();if(dn(PBN.B))padEsc();
    /* Y on a mode card opens its game settings */
    if(dn(PBN.Y)&&PAD.focus){const c=PAD.focus.querySelector&&PAD.focus.querySelector('.cfgb');if(c)c.click()}}
  PAD.prev=bt}
requestAnimationFrame(padTick);
addEventListener('gamepadconnected',()=>padSetOn(true));
addEventListener('gamepaddisconnected',()=>{if(!padGet())padSetOn(false)});
/* the mouse or keyboard takes over again as soon as they're used */
addEventListener('mousemove',e=>{if(PAD.on&&(Math.abs(e.movementX)>2||Math.abs(e.movementY)>2))padSetOn(false)});
addEventListener('keydown',e=>{if(e.isTrusted&&PAD.on)padSetOn(false)},true);
{const st=document.createElement('style');st.textContent='.padfocus{outline:3px solid #ffb02e!important;outline-offset:2px;box-shadow:0 0 0 6px rgba(255,176,46,.25)!important;transition:outline-offset .08s}input[type=range].padfocus{outline-offset:6px}';document.head.appendChild(st)}
/* controller ADS look speed, first time: about what it was before it had its own setting */
function padAdsDef(){return Math.max(1,Math.min(10,Math.round((S.padSens||5)*(S.adsSens||.55)*.75*2)/2))}
/* settings sliders: look sensitivity, ADS look sensitivity (1-10), aim assist (0-100%), stick deadzone */
function padSetShow(){
  $('padS').value=S.padSens||5;$('padSV').textContent=S.padSens||5;const ad=S.padAdsSens??padAdsDef();$('padAS').value=ad;$('padASV').textContent=ad;
  $('aaS').value=S.aimAssist??70;$('aaV').textContent=(S.aimAssist??70)+'%';$('dzS').value=S.padDz??18;$('dzV').textContent=(S.padDz??18)+'%'}
padSetShow();
$('padS').oninput=e=>{S.padSens=+e.target.value;padSetShow();save()};$('padAS').oninput=e=>{S.padAdsSens=+e.target.value;padSetShow();save()};
$('aaS').oninput=e=>{S.aimAssist=+e.target.value;padSetShow();save()};$('dzS').oninput=e=>{S.padDz=+e.target.value;padSetShow();save()};

/* ---- controller button remapping (Settings › Controller › Buttons) ---- */
function padBindSet(a,i){S.padBinds=Object.assign({},S.padBinds||{});const old=padBtn(a);for(const[x]of PAD_ACTS)if(x!==a&&padBtn(x)===i)S.padBinds[x]=old;S.padBinds[a]=i;
  for(const[x,,d]of PAD_ACTS)if(S.padBinds[x]===d)delete S.padBinds[x];save()}
function padBindWait(a){PAD.capture=a;padBindsShow()}
function padBindsShow(){const el=$('padBinds');if(!el)return;
  el.innerHTML=PAD_ACTS.map(([a,n])=>`<div class="bd ${PAD.capture===a?'wait':''}" data-pad data-pa="${a}"><span>${n}</span><button class="chip" type="button">${PAD.capture===a?'Press a button…':PBN_NAME[padBtn(a)]}</button></div>`).join('');
  el.onclick=e=>{const r=e.target.closest('[data-pa]');if(r)padBindWait(r.dataset.pa)};PTC.t=0}
padBindsShow();
