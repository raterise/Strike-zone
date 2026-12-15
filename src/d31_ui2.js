/* ======== UI v2: the prompt bar, home cards, custom match summary, the game settings drawer, settings rows and the pause panel ========
   Works the same on mouse/keyboard and controller; the controller gets the amber highlight and button prompts (see d30_pad.js). */
const esc3=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mapNameOf=id=>{for(const k in MAPS)if(k===id||MAP_ALIAS[k]===id)return MAPS[k].n;return ''};
const modeIdOf=()=>Object.keys(MODES).find(k=>MODES[k]===MODE)||S.mode;

/* ---- home: map art on Custom match, your class and bots on Quick play, last match in the strip ---- */
{const _ns=ngSide;ngSide=function(){_ns();
  const qp=$('quickPlay');if(qp){let t=qp.querySelector('.qtags');if(!t){t=document.createElement('div');t.className='qtags';qp.insertBefore(t,qp.querySelector('em'))}
    let c=null;try{c=curClass()}catch(e){}const df={easy:'EASY',normal:'NORMAL',hard:'HARD',mixed:'MIXED'}[S.diff]||'';
    t.innerHTML=(c?`<i>${esc3((c.n||'').toUpperCase())}${WEP[c.prim]?' · '+esc3(WEP[c.prim].n):''}</i>`:'')+`<i>${S.bots} BOTS · ${df}</i>`}
  const cu=$('ngCustom');if(cu&&mapImgs[S.map])cu.style.backgroundImage=`url(${mapImgs[S.map]})`;
  const st=$('ngStats');if(st)st.innerHTML=`<span><b>${Object.keys(MAPS).length}</b> MAPS</span><span><b>${MODE_CARDS.length}</b> MODES</span><span><b>${(S.classes||[]).length+DEF_CLASSES.length}</b> CLASSES</span>`+(S.lastMatch?`<span>LAST MATCH · <b>${esc3(S.lastMatch)}</b></span>`:'')}}
{const _em=endMatch;endMatch=function(){const r=_em.apply(this,arguments);try{if(me){const mn=MODE.n,map=mapNameOf(MAPID);let res;
    if(MODE.team){const a=tScore[me.team],b=tScore[1-me.team];res=(a>b?'WON ':a<b?'LOST ':'DRAW ')+a+'–'+b}
    else{const L=players.slice().sort((x,y)=>(MODE.gun?(y.gg||0)-(x.gg||0):0)||y.k-x.k);res=L.indexOf(me)===0?'WON · '+me.k+' KILLS':'#'+(L.indexOf(me)+1)+' · '+me.k+' KILLS'}
    S.lastMatch=`${mn} ON ${map} · ${res}`;save()}}catch(e){}return r}}

/* home cards: a plain arrow on the two small cards */
{const a=document.querySelector('#ngCustom em'),b=document.querySelector('#openOnline em');if(a)a.textContent='›';if(b)b.textContent='›';const q=document.querySelector('#quickPlay em');if(q)q.textContent='GO ›'}
/* ---- custom match: section labels and a one-line summary over DEPLOY ---- */
{const h=document.querySelector('#step1 .nghead h2');if(h)h.textContent='Custom match';
  const mc=$('mapCards');if(mc&&!$('ulMap')){const l=document.createElement('div');l.className='ulab';l.id='ulMap';l.innerHTML='<span>01 · MAP</span><span id="ulMapN"></span>';mc.parentNode.insertBefore(l,mc)}
  const p=$('step0');if(p){const sm=p.querySelector(':scope>small');if(sm){sm.className='ulab';sm.innerHTML='<span>02 · MODE</span>'}}
  const pl=$('play');if(pl&&!$('mSum')){const d=document.createElement('div');d.className='msum';d.id='mSum';pl.parentNode.insertBefore(d,pl)}}
{const _rm=renderMenu;renderMenu=function(){_rm();try{
  const n=$('ulMapN');if(n)n.textContent=Object.keys(MAPS).length+' MAPS';
  const sm=$('mSum');if(sm){const df={easy:'EASY',normal:'NORMAL',hard:'HARD',mixed:'MIXED'}[S.diff]||'';
    sm.innerHTML=`<b>${esc3((MAPS[S.map]||{}).n||'')}</b> · ${MODE_NM[S.mode]||''}`+(inRoom()?'':` · ${S.bots} ${df} BOTS`)+(cfgCustom(S.mode)?' · <b>CUSTOM RULES</b>':'')}
  document.querySelectorAll('#modes .cfgb').forEach(b=>b.textContent='SETTINGS');
  ngSide()}catch(e){}}}

/* ---- game settings drawer: one row per rule (left/right or the arrows change it), a close cross, changed-count note ---- */
{const _rc=renderCfg;renderCfg=function(){_rc();const el=$('modeCfg');if(!el||el.hidden||!cfgOpen)return;const m=cfgOpen;
  el.querySelectorAll('.cfr').forEach((r,i)=>{const k=MCFG[m][i]&&MCFG[m][i].k;if(k)r.dataset.k=k;r.setAttribute('data-pad','')});
  const h=el.querySelector('.cfh');if(h&&!h.querySelector('.cfx')){const x=document.createElement('button');x.className='cfx';x.type='button';x.dataset.a='back';x.setAttribute('aria-label','Close game settings');x.textContent='×';h.appendChild(x)}
  const f=el.querySelector('.cff');if(f&&!f.querySelector('.cfn')){const n=document.createElement('span');n.className='cfn';f.insertBefore(n,f.firstChild)}
  const ch=MCFG[m].filter(r=>cfgOf(m)[r.k]!==r.def).length,n=el.querySelector('.cfn');if(n)n.innerHTML='Changes save automatically.'+(ch?` <b>${ch} rule${ch>1?'s':''} changed</b> from default.`:'');
  const nb=el.querySelector('.cff .nextb');if(nb)nb.textContent=inRoom()?'START MATCH ›':'DEPLOY ›'}}
/* clicking outside the drawer closes it */
addEventListener('mousedown',e=>{if(!cfgOpen)return;const el=$('modeCfg');if(el&&!el.hidden&&!el.contains(e.target)&&!e.target.closest('.cfgb')&&$('setM').hidden){closeCfg()}},true);
/* Esc / B: close the drawer, or go back from the custom match to home. Enter / START deploys from the custom match. */
addEventListener('keydown',e=>{if(state==='play'||typeof rebinding!=='undefined'&&rebinding||!$('setM').hidden||!$('onM').hidden||$('menu').hidden)return;
  const typing=e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&e.target.type!=='range';
  if(e.code==='Escape'){if(cfgOpen){e.preventDefault();e.stopImmediatePropagation();closeCfg();return}
    if(menuStep===1&&(typeof lobTab==='undefined'||lobTab==='play')&&!inRoom()){e.preventDefault();e.stopImmediatePropagation();goStep(0);return}}
  if((e.code==='Enter'||e.code==='NumpadEnter')&&!typing&&!e.repeat&&menuStep===1&&(typeof lobTab==='undefined'||lobTab==='play')){e.preventDefault();e.stopImmediatePropagation();uiDeploy()}},true);
function uiDeploy(){if(cfgOpen){const nb=$('modeCfg').querySelector('.cff .nextb');if(nb){nb.click();return}}const p=$('play');if(p&&!$('stepC').hidden)p.click()}

/* ---- settings: icons on the sections, rows you adjust in place, a line describing the highlighted setting, reset section ---- */
const SET_ICO={mk:'<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="17" rx="5"/><path d="M12 3v6"/></svg>',pad:'<svg viewBox="0 0 24 24"><path d="M6 8h12a4 4 0 0 1 4 4l-1 5a2 2 0 0 1-3.6 1L15 15H9l-2.4 3A2 2 0 0 1 3 17l-1-5a4 4 0 0 1 4-4z"/><path d="M7 11v3M5.5 12.5h3"/></svg>',
  game:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>',audio:'<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  gfx:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="12" rx="1"/><path d="M8 21h8M12 17v4"/></svg>'};
document.querySelectorAll('#setTabs button').forEach(b=>{if(SET_ICO[b.dataset.st]&&!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',SET_ICO[b.dataset.st])});
const SET_DESC={sens:'How fast the view turns with the mouse.',adsS:'Mouse speed while aiming down sights, as a share of your normal sensitivity.',stInv:'Moving the mouse up looks down.',
  stSprint:'Hold the sprint key, tap it to switch sprint on and off, or always sprint when moving forward.',padS:'How fast you turn with the right stick when you are not aiming.',
  padAS:'How fast you turn while aiming down sights. Separate from your normal look speed, so you can stay quick moving around and steady when aiming. Lower is steadier.',
  aaS:'Slows your aim near an enemy and gently pulls onto them while you or they are moving. Controllers only.',stPInv:'Pushing the right stick up looks down.',
  dzS:'How far the sticks move before anything happens. Raise it if your view drifts on its own.',stPSpr:'Click L3 to sprint, or Auto to sprint whenever the left stick is pushed fully forward. L3 with the stick pushed sideways dashes.',
  stRum:'Rumble when you fire and when you are hit.',fov:'How much you can see. Wider shows more around you but makes things look smaller.',stAds:'Hold the aim button to aim, or tap it to switch aiming on and off.',
  stCrouch:'Tap to switch crouch on and off, hold to crouch, or either.',stAuto:'Reload by itself when the magazine runs dry.',stX:'Colour of the crosshair.',stDot:'A small red dot in the middle of the screen, always on, even when scoped.',
  stKc:'After you die, see how it happened from the other player’s view.',stDmg:'Show the damage of each hit.',stScope:'Sniper scopes as a zoomed lens, or filling the whole screen.',
  vol:'Overall loudness: guns, footsteps, callouts and music.',mus:'Loudness of the music.',gfx:'Higher detail looks better. Resolution adjusts itself to keep the game smooth.',stFps:'Show frame rate and ping in the corner.'};
const SEC_DESC={mk:'Mouse speed and your keyboard keys.',pad:'Look speed, aim assist and buttons for controllers.',game:'How aiming, crouching, the crosshair and killcam work.',audio:'Volume.',gfx:'Detail level and the FPS counter.'};
function setRowId(r){if(!r)return null;if(r.tagName==='LABEL'){const i=r.querySelector('input,select');return i&&i.id}const c=r.querySelector('.chips');return c&&c.id}
function setDescShow(row){const d=$('setDesc');if(!d)return;const id=setRowId(row),tab=(document.querySelector('#setTabs button.on')||{}).dataset||{};
  let t,p;if(id&&SET_DESC[id]){t=row.tagName==='LABEL'?row.firstChild.textContent.trim():(row.querySelector(':scope>span')||row).textContent.trim();p=SET_DESC[id]}
  else if(row&&row.closest&&row.closest('#binds')){t='Keys';p='Click a key, then press the new one. Esc cancels.'}
  else if(row&&row.dataset&&row.dataset.pa){t=row.querySelector('span').textContent;p='Press A (or click), then press the button you want for this. If another action is on that button, the two swap. Menu cancels.'}
  else{const b=document.querySelector('#setTabs button.on');t=b?b.textContent.trim():'';p=SEC_DESC[tab.st]||''}
  d.querySelector('b').textContent=t;d.querySelector('p').textContent=p}
function setRowsMark(){document.querySelectorAll('#setM .setp>label,#setM .setp>.so').forEach(r=>r.setAttribute('data-pad',''))}
setRowsMark();
$('setM').addEventListener('mouseover',e=>{const r=e.target.closest('#setM .setp>label,#setM .setp>.so,#binds .bd,#padBinds .bd');if(r)setDescShow(r)});
$('setM').addEventListener('mouseleave',()=>setDescShow(null));
{const _tg=setTabGo;setTabGo=function(t){_tg(t);setDescShow(null)}}
{const _rs=renderSettings;renderSettings=function(){_rs();setRowsMark();setDescShow(PAD.on&&PAD.focus&&PAD.focus.closest&&PAD.focus.closest('#setM .setp>label,#setM .setp>.so'))}}
/* reset the section that's open back to its defaults */
function setResetSection(){const t=(document.querySelector('#setTabs button.on')||{dataset:{}}).dataset.st;
  const D={mk:{sens:7,adsSens:.55,invertY:false,sprintMode:'hold',binds:{}},pad:{padSens:5,padAdsSens:null,aimAssist:70,padDz:18,padInvert:0,padSprint:'click',padRumble:1,padBinds:{}},
    game:{fov:90,adsMode:'hold',crouchMode:'both',autoRl:true,xhair:'#ffffff',centerDot:false,killcam:true,dmgNums:1,scopeMode:'pip'},audio:{vol:80,music:60},gfx:{gfx:'high',showFps:false}}[t];
  if(!D)return;for(const k in D){if(D[k]===null)delete S[k];else S[k]=typeof D[k]==='object'?{}:D[k]}if(t==='pad')S.padAdsSens=padAdsDef();
  save();renderSettings();applySettings();padSetShow();padBindsShow();if(t==='gfx'&&typeof resize==='function')resize();sfx('swap')}
$('setRst').onclick=setResetSection;
{const _os=openSettings;openSettings=function(){PAD.capture=null;_os.apply(this,arguments);setRowsMark();setDescShow(null);padBindsShow()}}

/* ---- pause: the match so far, and the scoreboard button ---- */
function pauseCard(){const c=$('pCard'),sub=$('pSub');if(!c)return;if(state!=='play'||!me){c.innerHTML='';sub.textContent='';return}
  sub.textContent=`${MODE.n} · ${mapNameOf(MAPID)}`;const tl=Math.max(0,Math.ceil(matchT||0)),tt=MODE.snd?`ROUND ${(snd&&snd.round)||1}`:`${Math.floor(tl/60)}:${String(tl%60).padStart(2,'0')} LEFT`;
  let mid;if(MODE.team){const a=me.team,b=1-me.team,lim=SCORE_LIM||1;
    mid=`<div class="pcs"><div style="color:${TEAMS[a].css}">${tScore[a]}<small>${TEAMS[a].n} · YOU</small></div><div style="text-align:right;color:${TEAMS[b].css}">${tScore[b]}<small>${TEAMS[b].n}</small></div></div>
      <div class="pcb"><u style="width:${Math.min(50,tScore[a]/lim*50)}%;background:${TEAMS[a].css}"></u><s style="width:${Math.min(50,tScore[b]/lim*50)}%;background:${TEAMS[b].css}"></s></div>`}
  else{const L=players.slice().sort((x,y)=>(MODE.gun?(y.gg||0)-(x.gg||0):0)||y.k-x.k),pos=L.indexOf(me)+1,top=L[0];
    mid=`<div class="pcs"><div>#${pos}<small>YOUR PLACE · OF ${L.length}</small></div><div style="text-align:right">${MODE.gun?(top.gg||0):top.k}<small>${top===me?'YOU LEAD':'LEADER · '+esc3(top.name||'')}</small></div></div>`}
  c.innerHTML=`<div class="pct"><span>${tt}</span><span>${MODE.snd?'FIRST TO '+SCORE_LIM:MODE.gun?'GUN GAME':'FIRST TO '+SCORE_LIM}</span></div>${mid}
    <div class="pcm"><span><b>${me.k||0}</b>KILLS</span><span><b>${me.d||0}</b>DEATHS</span><span><b>${(me.score||0).toLocaleString()}</b>SCORE</span></div>`}
new MutationObserver(()=>{if(!$('pause').hidden){pauseCard()}else{if(document.body.classList.contains('pboard')){document.body.classList.remove('pboard');$('board').hidden=true}}}).observe($('pause'),{attributes:true,attributeFilter:['hidden']});
function pauseBoard(){const on=!document.body.classList.contains('pboard');document.body.classList.toggle('pboard',on);$('board').hidden=!on;if(on)renderBoard()}
$('pScore').onclick=pauseBoard;

/* ---- the prompt bar: what the buttons (or keys) do on the screen you're on ---- */
const PB_GLYPH=k=>/^[ABXY]$/.test(k)?`<i class="kp ${k}">${k}</i>`:`<i class="kpl">${k}</i>`;
let PB_LAST='';
function pbarCtx(){const sv=!$('setM').hidden,pz=state==='play'&&paused&&!$('pause').hidden,men=!$('menu').hidden&&state!=='play';
  if(sv)return PAD.capture?[['MENU','Cancel']]:PAD.on?[['◀ ▶','Adjust'],['Y','Reset section'],['LB','RB'],['B','Back']]:null;
  if(state==='play'&&typeof bmapOpen!=='undefined'&&bmapOpen)return PAD.on?[['L-STICK','Move'],['LB','Turn'],['A','Call it in'],['B','Cancel']]:null;
  if(pz)return PAD.on?[['A','Select'],['B','Resume'],['VIEW','Scoreboard']]:[['ESC','Resume']];
  if(state==='play'&&typeof loadoutOpen!=='undefined'&&loadoutOpen)return PAD.on?[['A','Pick and go'],['LB/RB','Classes / streaks']]:null;
  if(!men||!$('onM').hidden||!$('lobby').hidden)return PAD.on&&(!$('onM').hidden||!$('lobby').hidden)?[['A','Select'],['B','Back']]:null;
  const play=typeof lobTab==='undefined'||lobTab==='play';
  if(cfgOpen)return PAD.on?[['◀ ▶','Change'],['X','Reset to default'],['B','Done'],['START','Deploy']]:[['ESC','Close'],['ENTER','Deploy']];
  if(play&&menuStep===1)return PAD.on?[['A','Select'],['Y','Game settings'],['B','Back'],['START','Deploy']]:[['ESC','Back'],['ENTER','Deploy']];
  if(play)return PAD.on?[['A','Select'],['START','Settings']]:null;
  return PAD.on?[['A','Select'],['B','Back']]:null}
function pbarTick(){const c=pbarCtx(),b=$('pbar');if(!b)return;
  const h=c?c.map(x=>x.length===2&&x[0]==='LB'&&x[1]==='RB'?`<span>${PB_GLYPH('LB')}${PB_GLYPH('RB')}Section</span>`:`<span>${PAD.on?(x[0]==='◀ ▶'?PB_GLYPH('◀ ▶'):PB_GLYPH(x[0])):`<i class="kc">${x[0]}</i>`}${x[1]}</span>`).join(''):'';
  if(h!==PB_LAST){PB_LAST=h;b.innerHTML=h;b.hidden=!h}}
setInterval(pbarTick,200);
