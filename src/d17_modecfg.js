/* ================= Game mode settings + online rooms that use the main menu ================= */
const ONOFF=[[1,'ON'],[0,'OFF']];
const MCFG={
  ffa:[{k:'lim',n:'KILL LIMIT',d:'Eliminations needed to win.',min:10,max:100,st:5,def:25},{k:'len',n:'TIME LIMIT',d:'Match length.',min:3,max:30,st:1,def:8,u:' MIN'},
    {k:'resp',n:'RESPAWN DELAY',d:'Seconds before you come back.',min:1,max:10,st:1,def:3,u:' S'},{k:'ks',n:'SCORESTREAKS',d:'Earn streaks from points.',o:ONOFF,def:1},{k:'nuke',n:'TACTICAL NUKE',d:'25 kills without dying ends the match.',o:ONOFF,def:1}],
  tdm:[{k:'lim',n:'SCORE LIMIT',d:'Team eliminations needed to win.',min:20,max:200,st:10,def:50},{k:'len',n:'TIME LIMIT',d:'Match length.',min:3,max:30,st:1,def:10,u:' MIN'},
    {k:'resp',n:'RESPAWN DELAY',d:'Seconds before you come back.',min:1,max:10,st:1,def:3,u:' S'},{k:'ks',n:'SCORESTREAKS',d:'Earn streaks from points.',o:ONOFF,def:1},{k:'nuke',n:'TACTICAL NUKE',d:'25 kills without dying ends the match.',o:ONOFF,def:1}],
  hp:[{k:'lim',n:'SCORE LIMIT',d:'Points needed to win. One point a second in the zone.',min:100,max:500,st:25,def:250},{k:'len',n:'TIME LIMIT',d:'Match length.',min:3,max:30,st:1,def:10,u:' MIN'},
    {k:'hill',n:'ZONE TIME',d:'How long each hardpoint stays before it moves.',min:30,max:120,st:15,def:60,u:' S'},{k:'resp',n:'RESPAWN DELAY',d:'Seconds before you come back.',min:1,max:10,st:1,def:4,u:' S'},
    {k:'ks',n:'SCORESTREAKS',d:'Earn streaks from points.',o:ONOFF,def:1},{k:'nuke',n:'TACTICAL NUKE',d:'25 kills without dying ends the match.',o:ONOFF,def:1}],
  snd:[{k:'lim',n:'ROUNDS TO WIN',d:'Sides swap after one fewer round than this.',min:2,max:10,st:1,def:4},{k:'rt',n:'ROUND TIME',d:'Time to plant or defend each round.',min:60,max:240,st:15,def:105,u:' S',fmt:v=>`${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`},
    {k:'bomb',n:'BOMB TIMER',d:'Seconds from plant to detonation.',min:20,max:60,st:5,def:40,u:' S'},{k:'plant',n:'PLANT TIME',d:'Seconds to plant the bomb.',min:2,max:8,st:1,def:4,u:' S'},{k:'defuse',n:'DEFUSE TIME',d:'Seconds to defuse it.',min:2,max:10,st:1,def:5,u:' S'},
    {k:'ks',n:'SCORESTREAKS',d:'Earn streaks from points.',o:ONOFF,def:1}],
  gun:[{k:'len',n:'TIME LIMIT',d:'Highest step wins if time runs out.',min:3,max:30,st:1,def:10,u:' MIN'},{k:'kpw',n:'KILLS PER WEAPON',d:'Kills needed with each gun to move up.',min:1,max:5,st:1,def:1},
    {k:'resp',n:'RESPAWN DELAY',d:'Seconds before you come back.',min:1,max:10,st:1,def:3,u:' S'},{k:'knife',n:'KNIFE SET-BACK',d:'Knife and melee kills drop the victim one weapon.',o:ONOFF,def:1},
    {k:'order',n:'WEAPON ORDER',d:'Classic ladder, or shuffled every match (knives stay last).',o:[['classic','CLASSIC'],['random','SHUFFLED']],def:'classic'}]};
const MODE_NM={ffa:'FREE FOR ALL',tdm:'TEAM DEATHMATCH',hp:'HARDPOINT',snd:'SEARCH & DESTROY',gun:'GUN GAME'};
function cfgOf(m){S.mcfg=S.mcfg||{};const c={},sv=S.mcfg[m]||{};for(const r of MCFG[m]||[])c[r.k]=sv[r.k]!=null?sv[r.k]:r.def;return c}
const cfgCustom=m=>(MCFG[m]||[]).some(r=>cfgOf(m)[r.k]!==r.def);
const cfgVal=(r,v)=>r.o?(r.o.find(o=>o[0]==v)||[0,v])[1]:r.fmt?r.fmt(v):v+(r.u||'');
/* push a mode's settings into the match rules */
const GG_BASE=GG.slice();let GG_KPW=1,GG_KNIFE=1;
function seeded(s){return()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648}}
function applyCfg(m,c){const M=MODES[m];if(!M)return;c=Object.assign(cfgOf(m),c||{});
  M.resp=c.resp;M.noKs=c.ks===0;M.noNuke=c.nuke===0;
  if(m==='snd'){M.lim=c.lim;M.len=c.rt;ROUND_T=c.rt;BOMB_T=c.bomb;PLANT_T=c.plant;DEFUSE_T=c.defuse;HALF=Math.max(1,c.lim-1);M.sub=`One life per round. First to ${c.lim} rounds`}
  else M.len=c.len*60;
  if(m==='ffa'){M.lim=c.lim;M.sub=`First to ${c.lim} eliminations`}
  if(m==='tdm'){M.lim=c.lim;M.sub=`First team to ${c.lim} eliminations`}
  if(m==='hp'){M.lim=c.lim;HILL_T=c.hill;M.sub=`Hold the hardpoint to score. First to ${c.lim}`}
  if(m==='gun'){GG_KPW=c.kpw;GG_KNIFE=c.knife;const L=GG_BASE.slice(0,-1);if(c.order==='random'){const r=seeded(c.seed||1);for(let i=L.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[L[i],L[j]]=[L[j],L[i]]}}
    GG.length=0;GG.push(...L,'kn');M.lim=GG.length;M.sub=GG_KPW>1?`${GG_KPW} kills with every weapon. First through the ladder wins`:'A kill with every weapon. First through the ladder wins'}}
function cfgForStart(m){const c=cfgOf(m);if(m==='gun'&&c.order==='random')c.seed=1+Math.floor(Math.random()*2e9);return c}
{const _sm=startMatch;startMatch=function(quick=false){if(inRoom())return hostStart();const mode=quick?(MODES[QP_MODE]?QP_MODE:'ffa'):S.mode;const cfg=cfgForStart(mode);if(quick&&mode==='ffa'){cfg.lim=15;cfg.len=5}applyCfg(mode,cfg);return _sm(quick)}}
{const _so=startOnline;startOnline=function(mode,R,sp,map){applyCfg(mode,NET.lobby.cfg);return _so(mode,R,sp,map)}}
{const _cs=clientStart;clientStart=function(m){if(m.cfg)NET.lobby.cfg=m.cfg;return _cs(m)}}
{const _hs=hostStart;hostStart=function(){if(!NET.host)return;const L=NET.lobby;L.cfg=cfgForStart(L.mode);return _hs()}}
{const _sc=streakCheck;streakCheck=function(p){if(MODE.noKs)return;return _sc(p)}}
{const _nc=nukeCheck;nukeCheck=function(p){if(MODE.noNuke)return;return _nc(p)}}
{const _ps=preStart;preStart=function(quick=false){document.body.classList.toggle('noks',!!(MODE.noKs||MODE.gun));return _ps(quick)}}

/* ---------- the settings page (opens over the mode cards) ---------- */
let cfgOpen=null;
function cfgSet(m,k,v){S.mcfg=S.mcfg||{};S.mcfg[m]=Object.assign(S.mcfg[m]||{},{[k]:v});save();renderCfg();roomSync()}
function openCfg(m){S.mode=m;save();cfgOpen=m;renderMenu()}
function closeCfg(){cfgOpen=null;renderMenu()}
function renderCfg(){let el=$('modeCfg');if(!el){el=document.createElement('div');el.id='modeCfg';$('step0').insertBefore(el,$('modes').nextSibling)}
  const on=!!cfgOpen&&menuStep===1;el.hidden=!on;$('modes').hidden=on;document.body.classList.toggle('cfgon',on);if(!on)return;
  const m=cfgOpen,c=cfgOf(m),card=MODE_CARDS.find(x=>x[0]===m)||[];
  el.style.setProperty('--a',card[4]||'#ffb02e');
  el.innerHTML=`<div class="cfh"><div class="ico">${card[5]||''}</div><div><small>GAME SETTINGS</small><h2>${MODE_NM[m]}</h2></div><button class="ghost" data-a="reset" ${cfgCustom(m)?'':'disabled'}>RESET TO DEFAULT</button></div>
    <div class="cfg">${MCFG[m].map(r=>{const v=c[r.k],ch=v!==r.def;return `<div class="cfr ${ch?'ch':''}"><div><b>${r.n}</b><span>${r.d}${ch?` <em>Default ${cfgVal(r,r.def)}</em>`:''}</span></div>
      ${r.o?`<div class="chips">${r.o.map(([ov,t])=>`<button class="chip" data-k="${r.k}" data-v="${ov}" aria-pressed="${v==ov}">${t}</button>`).join('')}</div>`
        :`<div class="stp"><button data-k="${r.k}" data-d="-1" ${v<=r.min?'disabled':''}>‹</button><output>${cfgVal(r,v)}</output><button data-k="${r.k}" data-d="1" ${v>=r.max?'disabled':''}>›</button></div>`}</div>`}).join('')}</div>
    <div class="cff"><button class="ghost" data-a="back">‹ BACK TO MODES</button><button class="nextb" data-a="next">${inRoom()?'START MATCH ›':'NEXT ›'}</button></div>`;
  el.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const a=b.dataset.a;
    if(a==='back')return closeCfg();if(a==='next'){cfgOpen=null;return startMatch()}if(a==='reset'){S.mcfg[m]={};save();renderCfg();roomSync();return}
    const r=MCFG[m].find(x=>x.k===b.dataset.k);if(!r)return;if(r.o){const ov=r.o.find(o=>String(o[0])===b.dataset.v)[0];cfgSet(m,r.k,ov)}else cfgSet(m,r.k,cl(c[r.k]+r.st*+b.dataset.d,r.min,r.max));sfx('swap')}}
/* mode cards: NEXT and GAME SETTINGS on hover; card text follows the settings */
const CARD_TXT={ffa:c=>[`Everyone for themselves. First to ${c.lim} eliminations wins.`,['RESPAWNS',c.len+' MIN','SOLO']],
  tdm:c=>[`Ravens vs Vultures. First team to ${c.lim} eliminations.`,['RESPAWNS',c.len+' MIN','TEAMS']],
  hp:c=>[`Hold the moving zone to score. First to ${c.lim} points.`,['OBJECTIVE',c.hill+'S ZONES','TEAMS']],
  snd:c=>[`One life per round. Plant the bomb or defuse it. First to ${c.lim}.`,['NO RESPAWNS','BOMB',c.lim+' ROUNDS']],
  gun:c=>[`Every ${c.kpw>1?c.kpw+' kills give':'kill gives'} you the next gun. Get through all ${GG_BASE.length} to win.${c.knife?' Knife kills set people back.':''}`,['RESPAWNS',c.order==='random'?'SHUFFLED':'LADDER','SOLO']]};
{const _rm=renderMenu;renderMenu=function(){_rm();
  document.querySelectorAll('#modes .mc').forEach(card=>{const m=card.dataset.mode,c=cfgOf(m),[d,tags]=CARD_TXT[m]?CARD_TXT[m](c):[null,null];
    if(d){card.querySelector('p').textContent=d;card.querySelector('.tags').innerHTML=tags.map(t=>`<i>${t}</i>`).join('')+(cfgCustom(m)?'<i class="cus">CUSTOM</i>':'')}
    const nb=card.querySelector('.nextb');if(nb)nb.remove();
    const bx=document.createElement('div');bx.className='mcb';bx.innerHTML=`<button class="nextb" data-a="next">${inRoom()?'START ›':'NEXT ›'}</button><button class="cfgb" data-a="cfg">⚙ GAME SETTINGS</button>`;
    bx.onclick=e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;if(b.dataset.a==='cfg')openCfg(m);else{S.mode=m;save();startMatch()}};card.appendChild(bx)});
  renderCfg();roomBar();
  if(inRoom()){chips('bcount',[[0,'None'],[6,'Fill to 6'],[8,'Fill to 8'],[10,'Fill to 10'],[12,'Fill to 12']],'fill',roomSync);const h=$('bcount').previousElementSibling;if(h)h.textContent='FILL WITH BOTS';
    chips('diff',[['easy','Easy'],['normal','Normal'],['hard','Hard'],['mixed','Mixed']],'diff',roomSync);$('play').textContent='START MATCH ›';$('mHint').textContent=menuStep===1?'Pick a mode, then START MATCH · everyone picks a class once the match loads':'Pick a map for the room, then press NEXT'}
  else{const h=$('bcount').previousElementSibling;if(h)h.textContent='BOTS';$('play').textContent='DEPLOY ›'}
  roomSync()}}
/* back / escape close the settings page first */
addEventListener('click',e=>{if(cfgOpen&&e.target.closest('#mBack')){e.stopImmediatePropagation();closeCfg()}},true);
addEventListener('keydown',e=>{if(!cfgOpen||state!=='menu'||$('menu').hidden)return;if(e.code==='Escape'){e.stopImmediatePropagation();closeCfg()}else if(e.code==='Enter'){e.stopImmediatePropagation();cfgOpen=null;startMatch()}},true);

/* ---------- online: the host builds the match from the main menu ---------- */
const inRoom=()=>NET.on&&NET.host&&!NET.inMatch&&!!NET.code;
function showRoomMenu(){$('lobby').hidden=true;$('over').hidden=true;$('onM').hidden=true;$('hud').hidden=true;$('menu').hidden=false;state='menu';if(S.fill==null)S.fill=NET.lobby.fill;if(menuStep==null)menuStep=0;goStep(menuStep||0)}
{const _sl=showLobby;showLobby=function(){if(NET.on&&(NET.host||NET.creating)&&!NET.inMatch)return showRoomMenu();return _sl()}}
{const _nr=netRecv;netRecv=function(m){_nr(m);if(m.t==='welcome'){NET.creating=false;if(NET.host)showRoomMenu();else if(!$('menu').hidden&&document.body.classList.contains('inroom'))_showLobbyPlain()}
  if(m.t==='leave'&&NET.host&&!NET.inMatch&&state!=='play'&&!$('lobby').hidden)showRoomMenu();if((m.t==='join'||m.t==='leave')&&inRoom())roomBar()}}
function _showLobbyPlain(){$('menu').hidden=true;$('lobby').hidden=false;renderLobby()}
let roomLast='';
function roomSync(){if(!inRoom())return;const L=NET.lobby;L.mode=S.mode;L.map=S.map;L.diff=S.diff;L.fill=S.fill==null?8:S.fill;L.cfg=cfgOf(S.mode);const k=JSON.stringify(L);if(k!==roomLast){roomLast=k;hostLobbySync()}roomBar()}
function roomBar(){let el=$('roomBar');const on=inRoom()&&state==='menu';document.body.classList.toggle('inroom',!!on);
  if(!el){el=document.createElement('div');el.id='roomBar';el.className='glass';document.querySelector('#menu .mtop').appendChild(el)}el.hidden=!on;if(!on)return;
  const ps=lobbyPlayers(),fill=NET.lobby.fill||0;
  el.innerHTML=`<div class="rbt"><span><i class="dot"></i>ONLINE ROOM</span><b>${NET.code}</b><button class="chip" data-a="copy">COPY INVITE</button><button class="chip" data-a="leave">LEAVE</button></div>
    <div class="rbp">${ps.map(p=>`<i class="${p.me?'me':''}">${esc(p.name)}${p.id===NET.hostId?' ★':''}</i>`).join('')}${fill>ps.length?`<i class="bot">+${fill-ps.length} BOTS</i>`:''}</div>`;
  el.onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;if(b.dataset.a==='copy'){const u=location.origin+location.pathname+'#room='+NET.code;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>pop('INVITE LINK COPIED','#9fe06a'),()=>prompt('Invite link',u))}
    else{netLeave();document.body.classList.remove('inroom');renderMenu()}}}
/* guests see the host's settings in the lobby */
{const _rl=renderLobby;renderLobby=function(){_rl();if($('lobby').hidden)return;const L=NET.lobby;let el=$('lbCfg');if(!el){el=document.createElement('p');el.id='lbCfg';el.className='tagl';$('lbMode').after(el)}
  const m=L.mode,c=Object.assign(cfgOf(m),L.cfg||{});el.textContent=(MCFG[m]||[]).map(r=>`${r.n} ${cfgVal(r,c[r.k])}`).join(' · ')}}
