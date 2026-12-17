/* ================= GUNFIGHT: 2v2, one life, same random loadout for everyone =================
   The rules live in d33_gf_rules.js (GFR). Offline, this file runs GFR itself against bots on its own clock.
   Online, the room server runs GFR and is the referee: this file sends the hits you (or the host's bots) land as
   claims, and draws whatever the server says (health, deaths, timers, the flag, results, score).
   Either way the game only ever changes health, deaths and round state through gfApply(), so offline and online
   behave the same.
   Reused as-is: movement, weapons, recoil, grenades, bots, the 3-2-1 countdown (preT), S&D spectating, the kill feed. */
MODES.gf={n:'GUNFIGHT',team:true,gf:true,lim:6,len:40,resp:1e9,noKs:true,noNuke:true,sub:'2v2 · One life · First to 6 rounds'};
MODE_NM.gf='GUNFIGHT';
MCFG.gf=[{k:'size',n:'TEAM SIZE',d:'2v2, or 1v1 duels.',o:[[2,'2V2'],[1,'1V1']],def:2},{k:'lim',n:'ROUNDS TO WIN',d:'First team to this many round wins takes the match.',min:3,max:8,st:1,def:6},
  {k:'rt',n:'ROUND TIME',d:'Seconds before overtime and the flag.',min:30,max:90,st:5,def:40,u:' S'},
  {k:'bots',n:'BOTS',d:'Online rooms: fill empty slots with bots so you can play with fewer than four people.',o:ONOFF,def:1}];
const gfVs=s=>s===1?'1V1':'2V2';
CARD_TXT.gf=c=>[`${c.size===1?'1v1 duel':'2v2'}. One life, no health regen. Everyone gets the same random loadout. First to ${c.lim} rounds.`,[gfVs(c.size),'NO RESPAWNS','SALTWORKS']];
const GF={on:false,online:false,st:null,clock:0,ids:[],hp:[],g:null,map:'saltworks',cfg:{win:6,roundT:40},li:0,side:0,round:0,res:null,card:null,
  ready:[],teams:[],rv:[],boom:false,gun:false,starting:false,final:null,sendT:0,rc:{n:0,t:0},cap:false};
const gfP=i=>byNid(GF.ids[i]),gfSlot=p=>p?GF.ids.indexOf(p.nid):-1,gfLoad=()=>GFR.POOL[GF.li]||GFR.POOL[0];
const gfLocal=p=>p===me||(p.bot&&(!NET.on||NET.host));
const gfMine=t=>me&&t===me.team;
const tcss=t=>TEAMS[t]?TEAMS[t].css:'#fff';
/* settings follow the menu (the server gets them with the start request) */
{const _ac=applyCfg;applyCfg=function(m,c){_ac(m,c);if(m!=='gf')return;c=Object.assign(cfgOf('gf'),c||{});const M=MODES.gf;M.lim=c.lim;M.len=c.rt;M.resp=1e9;M.noKs=true;M.noNuke=true;GF.size=c.size===1?1:2;M.sub=`${GF.size===1?'1v1':'2v2'} · One life · First to ${c.lim} rounds`;GF.cfg={win:c.lim,roundT:c.rt,size:GF.size};GF.bots=c.bots}}
/* the mode card in the menu; with Gunfight picked, the map cards and bot count step aside (it has its own map and is 2v2) */
{const _rm=renderMenu;renderMenu=function(){try{if(!MODE_CARDS.some(c=>c[0]==='gf'))MODE_CARDS.push(['gf','GUNFIGHT','2v2 or 1v1. One life, no health regen. Everyone gets the same random loadout. First to 6 rounds.',['2V2','NO RESPAWNS','SALTWORKS'],'#ff7a59','GF'])}catch(e){}
  const r=_rm.apply(this,arguments);try{const gf=S.mode==='gf';document.body.classList.toggle('gfpick',gf);
    let n=$('gfMapNote');const mc=$('mapCards');if(!n&&mc){n=document.createElement('div');n.id='gfMapNote';mc.parentNode.insertBefore(n,mc)}
    if(n){n.hidden=!gf;n.innerHTML=`<b>${GFR.MAPS[GF.map].n}</b><span>Gunfight has its own map: a compact salt works at dusk with three lanes and the overtime flag in the middle. The maps below are for the other modes.</span>`}
    const bc=$('bcount');if(bc&&bc.parentElement)bc.parentElement.hidden=gf&&!inRoom();
    const sm=$('mSum');if(sm&&gf){const df={easy:'EASY',normal:'NORMAL',hard:'HARD',mixed:'MIXED'}[S.diff]||'';const one=cfgOf('gf').size===1;sm.innerHTML=`<b>${GFR.MAPS[GF.map].n}</b> · GUNFIGHT · ${one?'1V1':'2V2'}`+(inRoom()?'':` · ${one?'1 '+df+' BOT':'3 '+df+' BOTS'}`)+(cfgCustom('gf')?' · <b>CUSTOM RULES</b>':'')}}catch(e){}return r}}
/* Gunfight always plays on a Gunfight map */
{const _g=genMapOnce;genMapOnce=function(id){if(GF.starting||MODE===MODES.gf&&state==='play')id=GF.map;return _g(id)}}
/* a test server can be picked with ?server= (Cloudflare workers.dev or this computer only) */
(function(){try{const q=new URLSearchParams(location.search).get('server');if(q&&/^(https:\/\/[\w-]+(\.[\w-]+)*\.workers\.dev|https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?)\/?$/.test(q))window.SZ_SERVER=q}catch(e){}})();

/* ---------- loadouts ---------- */
function gfArm(p){const L=gfLoad();p.perks=[];p.ghost=p.cold=p.silent=false;p.w=[mkWepL(L.p.id,L.p.att,[]),mkWepL(L.s.id,L.s.att,[]),mkWepL('kn',{},[])];p.wi=0;p.prim=L.p.id;
  p.lethal=L.l;p.nades=(LETHALS[L.l]||{c:1}).c;p.tac=L.t;p.tacs=(TACTICALS[L.t]||{c:1}).c;p.blindT=0;p.stunT=0;p.burstN=0;if(p===me)me.op=OPS[S.op]?S.op:'soldier'}
{const _al=applyLoadout;applyLoadout=function(p){if(MODE.gf&&GF.on){gfArm(p);return}return _al(p)}}
{const _ol=openLoadout;openLoadout=function(){if(MODE.gf)return;return _ol()}}
{const _da=dropAmmo;dropAmmo=function(q){if(MODE.gf)return;return _da(q)}}
{const _kc=kcStart;kcStart=function(k){if(MODE.gf)return;return _kc(k)}}
/* the match never ends on the normal score/time checks; the rules decide */
{const _em=endMatch;endMatch=function(){if(MODE.gf&&GF.on)return;return _em.apply(this,arguments)}}
/* no class pick and no 20 s wait: the round countdown is set by gfApply */
{const _ps=preStart;preStart=function(quick=false){if(!MODE.gf)return _ps(quick);preT=0;preSec=-1;preApplied=true;nuke=null;NUKE_WIN=null;mouse.l=mouse.r=false;document.body.classList.add('noks')}}
{const _po=preOverlay;preOverlay=function(g,W2,H2){if(MODE.gf&&preT>PRE_COUNT)return;return _po(g,W2,H2)}}

/* ---------- starting a match ---------- */
/* offline: the normal start with three bots (one team-mate, two enemies), or one enemy bot for 1v1, then Gunfight takes over */
{const _sm=startMatch;startMatch=function(quick=false){if(quick||S.mode!=='gf'||inRoom())return _sm.apply(this,arguments);
  const nb=S.bots;S.bots=cfgOf('gf').size===1?1:3;GF.starting=true;GF.on=false;try{_sm(false)}finally{S.bots=nb;GF.starting=false}gfBeginOffline()}}
function gfBeginOffline(){GF.online=false;GF.clock=0;players.forEach((p,i)=>{p.nid=p===me?'me':'b'+i});
  const R=players.map(p=>({id:p.nid,name:p===me?(S.name||'You'):p.name,team:p.team,bot:p!==me}));
  GF.st=GFR.create({roster:R,now:0,seed:(Math.random()*2147483647)|0,map:GF.map,cfg:GF.cfg});gfInit(R.map(r=>r.id));
  gfApply(GFR.snap(GF.st,0),[{e:'round',r:1,load:GF.st.loadI,newLoad:true,side:0}])}
function gfInit(ids){GF.on=true;GF.ids=ids.slice();GF.hp=ids.map(()=>100);GF.res=null;GF.final=null;GF.rv=[];GF.round=0;GF.hist=[];GF.side=0;GF.lastKey='';
  for(const p of players){p.respT=1e9;p.prot=0}document.body.classList.add('gfm');gfDom();$('gfEnd').hidden=true;$('gfRes').hidden=true}
function gfOff(){GF.on=false;GF.st=null;document.body.classList.remove('gfm');for(const id of['gfHud','gfLoad','gfRes','gfEnd']){const e=$(id);if(e)e.hidden=true}}
/* online: the host asks the server, which picks teams and starts everyone together */
{const _hs=hostStart;hostStart=function(){if(!NET.host)return;const L=NET.lobby;if(L.mode!=='gf'){gfOff();return _hs()}
  if(!NET.gfCap){pop('THIS SERVER CANNOT RUN GUNFIGHT YET','#ff5a46');lobbyMsg('This room server is an older version without Gunfight. See docs/gunfight/DEVLOG.md for the test server.');return}
  const c=cfgOf('gf');netSend({t:'gfreq',map:GF.map,size:c.size===1?1:2,bots:c.bots?1:0,win:c.lim,rt:c.rt});pop('STARTING GUNFIGHT…','#ff7a59')}}
function gfGo(m){const R=m.ro.map(([id,nm,tm,b])=>({n:id,nm:cleanName(nm),tm,b,pr:'ar'}));S.mode='gf';NET.lobby.mode='gf';NET.roster=R;S.diff=NET.lobby.diff||S.diff;applyCfg('gf',NET.lobby.cfg);
  GF.starting=true;GF.on=false;try{startOnline('gf',R,null,m.g.m)}finally{GF.starting=false}
  GF.online=true;gfInit(m.ro.map(r=>r[0]));gfApply(m.g,m.ev||[]);
  if(m.mid){for(let i=0;i<GF.ids.length;i++){const p=gfP(i);if(p&&!m.g.p[i][2]){p.dead=true;p.hp=0}}if(me.dead)me.killedBy='rejoined · back next round';preT=0}}

/* ---------- hits: every one goes to the referee ---------- */
{const _f=fire;fire=function(p){GF.gun=true;try{return _f.apply(this,arguments)}finally{GF.gun=false}}}
{const _x=explode;explode=function(n){GF.boom=true;try{return _x.apply(this,arguments)}finally{GF.boom=false}}}
{const _d=damage;damage=function(q,dmg,from,hs){if(!MODE.gf||!GF.on)return _d.apply(this,arguments);
  if(!q||q.dead||!from||from===q||!foe(from,q)||!(dmg>0))return false;
  if(!gfLocal(from))return false;/* the shooter's own game reports it (the host reports its bots) */
  const s=gfSlot(from),v=gfSlot(q);if(s<0||v<0)return false;
  const k=KILL_MELEE?'m':GF.gun&&!GF.boom?'g':'n',w=curW(from)?curW(from).id:'';
  if(q.bot&&!q.ai.tgt)q.ai.alert=from;
  if(!NET.on){const ev=GFR.hit(GF.st,GF.clock,{s,v,d:dmg,w,k,hs:hs?1:0});if(ev){ev.push(...GFR.step(GF.st,GF.clock));gfApply(GFR.snap(GF.st,GF.clock),ev)}}
  else netSend({t:'gh',v:q.nid,d:Math.round(dmg*10)/10,w,k,hs:hs?1:0,by:from.bot&&from!==me?from.nid:undefined});
  return false}}
/* remote players come back with spawn protection in other modes; never in Gunfight */
{const _np=netPlayerState;netPlayerState=function(m){_np(m);if(MODE.gf){const p=byNid(m.i);if(p)p.prot=0}}}
{const _nb=netBotState;netBotState=function(m){_nb(m);if(MODE.gf)for(const p of players)p.prot=0}}

/* ---------- applying the referee's word ---------- */
function gfSpawnOf(i){const g=GF.g,pseudo={map:GF.map,side:GF.side,slots:g.p.map(([id,tm],s)=>({s,team:tm}))};return GFR.spawnOf(pseudo,pseudo.slots[i])}
function gfApply(g,ev){if(!g)return;GF.g=g;tScore=g.sc.slice();matchT=g.tl;GF.li=g.li;GF.side=g.sd;
  g.p.forEach(([id,tm],i)=>{const p=byNid(id);if(p&&p.team!==tm){p.team=tm;p.col=TEAMS[tm].c}});
  for(const e of ev||[]){
    if(e.e==='round')gfRound(e,g);
    else if(e.e==='go'){if(preT>0)preT=Math.min(preT,.001)}
    else if(e.e==='ot'){ann('OVERTIME','Take the flag or finish them','#ffb02e');sfx('ksuse')}
    else if(e.e==='hp'){const p=gfP(e.s);GF.hp[e.s]=e.hp;if(!p||p.dead)continue;const drop=e.hp<p.hp-.01;p.hp=e.hp;if(!drop)continue;const from=e.f>=0?gfP(e.f):null;p.lastHit=T;p.regenT=0;
      if(from&&from!==p)(p.hitBy||(p.hitBy=new Map())).set(from,T);if(p===me){dmgT=.5;if(from)dmgDir.push({a:Math.atan2(from.x-me.x,from.z-me.z),t:1.2});sfx('hurt')}if(p.bot&&from&&!p.ai.tgt)p.ai.alert=from}
    else if(e.e==='kill'){const q=gfP(e.v),f=gfP(e.k);if(q&&!q.dead){q.hp=0;KILL_MELEE=!!e.ml;killFx(q,f,!!e.hs);KILL_MELEE=false;q.respT=1e9;if(f===me){hitK=true;hitT=.22}
        const left=g.p.filter(r=>r[1]===q.team&&r[2]).length;if(q.team!==me.team&&left===1&&!me.dead)pop('ONE LEFT','#ffb02e');if(q.team===me.team&&left===0&&!me.dead)pop('LAST ONE STANDING','#ff5a46')}}
    else if(e.e==='rend'){GF.hist.push(e.w);GF.res={w:e.w,why:e.why,sc:e.score.slice(),t:performance.now()};tScore=e.score.slice();sfx(e.w===me.team?'ksready':e.w<0?'swap':'hurt')}
    else if(e.e==='over')gfFinal(e)}
  /* deaths the referee knows about without a kill (a drop, joining mid-round) */
  g.p.forEach(([id,tm,al,hp,k,d,cn,dm],i)=>{const p=byNid(id);if(!p)return;p.k=k;p.d=d;p.gfConn=cn;p.gfDmg=dm;GF.hp[i]=hp;
    if(!al&&!p.dead){p.dead=true;p.hp=0;p.respT=1e9;p.killedBy=cn?'—':'disconnected'}else if(!p.dead)p.hp=hp});
  if(g.ph==='over'&&!GF.final)gfFinal({w:g.w,score:g.sc})}
function gfRound(e,g){const first=GF.round===0;GF.round=e.r;GF.li=e.load;const swapped=!first&&e.side!==GF.side;GF.side=e.side;GF.res=null;
  nades=[];picks=[];tracers=[];parts=[];if(typeof fires2!=='undefined')fires2=[];if(typeof smokes!=='undefined')smokes=[];
  for(let i=0;i<GF.ids.length;i++){const p=gfP(i);if(!p)continue;const sp=gfSpawnOf(i),al=!g.p[i]||g.p[i][2];
    p.x=sp[0];p.z=sp[1];p.y=0;p.visY=0;p.vx=p.vy=p.vz=0;p.yaw=sp[2];p.pitch=0;p.prot=0;p.slideT=0;p.crouch=false;p.prone=false;p.mantle=null;p.djUsed=false;p.ks=0;p.lastHit=-9;p.respT=1e9;p.hitBy=null;
    p.dead=!al;p.hp=al?100:0;GF.hp[i]=al?100:0;if(p.snaps)p.snaps=[];if(p.ai){p.ai.path=null;p.ai.tgt=null;p.ai.alert=null}gfArm(p);if(p===me){me.L=(me.L||0)+1;me.killedBy=''}}
  if(me&&!me.dead){me.wi=0;recoil=0;adsK=0}if(typeof snd!=='undefined')snd.specI=0;magKey='';
  preT=g.ph==='count'?Math.max(.05,g.tl):0;preSec=-1;preApplied=false;mouse.l=mouse.r=false;MODE.sub=`Round ${e.r}`;
  GF.card={t:performance.now(),nw:!!e.newLoad,r:e.r};if(loadoutOpen)closeLoadout();
  if(swapped)msg('SWITCHING SIDES','',2,true);$('gfRes').hidden=true}

/* ---------- the per-frame part ---------- */
{const _u=update;update=function(dt){if(!(MODE.gf&&GF.on&&state==='play'))return _u(dt);
  if(!GF.online&&GF.st){/* offline referee: positions in, events out */GF.clock+=dt;GF.st.slots.forEach((s,i)=>{const p=gfP(i);if(p&&!p.dead)GFR.setPos(GF.st,i,p.x,p.y,p.z)});
    const ev=GFR.step(GF.st,GF.clock);GF.sendT-=dt;if(ev.length||GF.sendT<=0){GF.sendT=.1;gfApply(GFR.snap(GF.st,GF.clock),ev)}}
  _u(dt);if(state!=='play'||!GF.on)return;
  /* no health regen, ever: the referee's health is the only health */
  GF.ids.forEach((id,i)=>{const p=gfP(i);if(p&&!p.dead&&GF.hp[i]!=null&&Math.abs(p.hp-GF.hp[i])>.01)p.hp=GF.hp[i]});
  /* overtime: bots go for the flag when they have nobody to fight */
  const g=GF.g;if(g&&g.ph==='ot'){const O=GFR.MAPS[GF.map].obj;for(const b of players){if(!b.bot||b.dead||!gfLocal(b)||b.ai.tgt)continue;const A=b.ai;A.gfT=(A.gfT||0)-dt;
    if(A.gfT<=0||!A.path||A.pi>=A.path.length){A.gfT=1.2;if(Math.hypot(b.x-O.x,b.z-O.z)>O.r*.6){A.path=navPath(b.x,b.z,O.x+R(-1,1),O.z+R(-1,1),b.y,O.y);A.pi=1}else{A.path=null;b.crouch=Math.random()<.5}}}}
  /* online: try to get back in if the connection drops mid-match */
  if(GF.online&&!NET.on&&NET.code&&GF.rc.n<6&&performance.now()-GF.rc.t>2500){GF.rc.n++;GF.rc.t=performance.now();msg('RECONNECTING…',`Attempt ${GF.rc.n} of 6`,2.2,true);netConnect(NET.code)}}}

/* ---------- networking ---------- */
{const _nr=netRecv;netRecv=function(m){
  if(m.t==='welcome'){NET.gfCap=!!m.gf;GF.rc.n=0;GF.sentSize=null}
  if(m.t==='gfgo')return gfGo(m);
  if(m.t==='gfs'){if(GF.on&&GF.online)gfApply(m.g,m.ev);return}
  if(m.t==='gfrdy'){GF.ready=m.ids||[];GF.teams=m.tm||[];renderLobby();roomBar();return}
  if(m.t==='gfno'){pop(m.why.toUpperCase(),'#ff5a46');lobbyMsg(m.why);return}
  if(m.t==='gfrv'){GF.rv=m.ids||[];gfEndBtns();return}
  if(m.t==='gfrb'){const i=GF.ids.indexOf(m.o);if(i>=0)GF.ids[i]=m.n;const p=byNid(m.o);if(p){p.nid=m.n;pushNote(`${p.name} reconnected`)}if(NET.roster)for(const r of NET.roster)if(r.n===m.o)r.n=m.n;return}
  if(m.t==='gfend'){gfToLobby();return}
  if(MODE.gf&&GF.on&&NET.inMatch){
    if(m.t==='g'||m.t==='k'||m.t==='hp'||m.t==='h'||m.t==='start'||m.t==='end'||m.t==='round'||m.t==='rend')return;/* the referee owns all of these */
    if(m.t==='join'){NET.peers[m.id]={name:cleanName(m.name)};return}
    if(m.t==='leave'){const nm=NET.peers[m.id]?NET.peers[m.id].name:'A player';delete NET.peers[m.id];const was=NET.host;NET.hostId=m.host;NET.host=m.host===NET.id;
      const p=byNid(m.id);if(p){pushNote(`${nm} disconnected`);p.gfConn=0}if(NET.host&&!was)becomeHost();return}}
  return _nr(m)}}
/* the host keeps the server's team preview in step with the team size */
{const _rs=roomSync;roomSync=function(){_rs.apply(this,arguments);if(inRoom()&&S.mode==='gf'){const z=cfgOf('gf').size===1?1:2;if(GF.sentSize!==z){GF.sentSize=z;netSend({t:'gfcfg',size:z})}}}}
/* a token per browser tab, so a dropped player gets their slot back */
function gfTok(){try{let t=sessionStorage.getItem('szTok');if(!t){t=Math.random().toString(36).slice(2,12)+Date.now().toString(36);sessionStorage.setItem('szTok',t)}return t}catch(e){return''}}

/* ---------- lobby: teams and ready-up ---------- */
function gfTeamsHtml(){const T0=GF.teams||[],ps=lobbyPlayers(),nm=id=>{const p=ps.find(q=>q.id===id);return p?esc(p.name):'Player'};const lc=NET.lobby.cfg||cfgOf('gf'),fill=lc.bots!==0,sz=lc.size===1?1:2;
  return[0,1].map(t=>{const L=T0.filter(x=>x[1]===t).map(x=>`<i class="${GF.ready.includes(x[0])||x[0]===NET.hostId?'rd':''}">${nm(x[0])}${x[0]===NET.hostId?' ★':''}<em>${GF.ready.includes(x[0])?'READY':x[0]===NET.hostId?'HOST':'NOT READY'}</em></i>`);
    while(L.length<sz)L.push(`<i class="bot">${fill?'BOT':'OPEN'}</i>`);return`<div class="gft" style="--c:${tcss(t)}"><b>${TEAMS[t].n}</b>${L.join('')}</div>`}).join('')}
{const _rl=renderLobby;renderLobby=function(){_rl();if($('lobby').hidden)return;let el=$('lbGf');const on=NET.lobby.mode==='gf'&&!NET.inMatch,isGf=NET.lobby.mode==='gf';
  {const lm=$('lbMode');if(lm&&!lm.querySelector('[data-v=gf]')){const b=document.createElement('button');b.className='chip';b.dataset.v='gf';b.textContent='Gunfight';b.disabled=!NET.host;lm.appendChild(b)}
    const gb=lm&&lm.querySelector('[data-v=gf]');if(gb)gb.setAttribute('aria-pressed',String(isGf))}
  for(const id of['lbMap','lbFill']){const c=$(id);if(!c)continue;c.hidden=isGf;const h=c.previousElementSibling;if(h&&!h.id&&!h.classList.contains('chips'))h.hidden=isGf}
  {let mp=$('lbGfMap');if(!mp){mp=document.createElement('p');mp.id='lbGfMap';mp.className='tagl';const c=$('lbMap');if(c)c.after(mp)}mp.hidden=!isGf;mp.textContent=`MAP · ${GFR.MAPS[GF.map].n} (Gunfight map)`}
  if(isGf){const bt=document.querySelector('#lbPlayers .lbp.bot'),hum=lobbyPlayers().length,lc=NET.lobby.cfg||cfgOf('gf'),fill=lc.bots!==0,nb=fill?Math.max(0,(lc.size===1?2:4)-hum):0;if(bt){bt.hidden=!nb;bt.textContent=`+ ${nb} bot${nb===1?'':'s'}`}}
  if(!el){el=document.createElement('div');el.id='lbGf';$('lbPlayers').after(el)}el.hidden=!on;if(!on)return;const me0=GF.ready.includes(NET.id);
  el.innerHTML=`<div class="gfts">${gfTeamsHtml()}</div><button class="big gfrb ${me0?'on':''}" id="gfReady">${me0?'✓ READY':'READY UP'}</button><small>Teams are set by the server when the host starts. Everyone must be ready.</small>`;
  $('gfReady').onclick=()=>netSend({t:'gfready',on:me0?0:1})}}
{const _rb=roomBar;roomBar=function(){_rb();const el=$('roomBar');if(!el||el.hidden||S.mode!=='gf')return;const ps=lobbyPlayers(),need=ps.filter(p=>p.id!==NET.hostId),rd=need.filter(p=>GF.ready.includes(p.id)).length;
  const fill=cfgOf('gf').bots!==0,nb=fill?Math.max(0,(cfgOf('gf').size===1?2:4)-ps.length):0,bt=el.querySelector('.rbp .bot');if(bt){bt.hidden=!nb;bt.textContent=`+${nb} BOT${nb===1?'':'S'}`}
  const d=document.createElement('div');d.className='gfrbar';d.innerHTML=`<div class="gfts sm">${gfTeamsHtml()}</div><span>${need.length?`READY ${rd}/${need.length}`:'READY · just you and bots'}</span>`;el.appendChild(d)}}

/* ---------- final screen ---------- */
function gfFinal(e){if(GF.final)return;GF.final=e;const won=e.w===me.team;state='over';try{document.exitPointerLock()}catch(er){}$('hud').hidden=true;$('gfRes').hidden=true;
  const el=$('gfEnd'),sc=e.score||tScore,mt=me.team,ot=1-mt,rows=t=>players.filter(p=>p.team===t).sort((a,b)=>b.k-a.k||(b.gfDmg||0)-(a.gfDmg||0)).map(p=>`<tr class="${p===me?'me':''}"><td>${esc(p.name)}${p.isBot||p.bot&&p!==me?' <small>BOT</small>':''}</td><td>${p.k}</td><td>${p.d}</td><td>${p.gfDmg||0}</td></tr>`).join('');
  el.innerHTML=`<div class="gfe"><small>GUNFIGHT · ${esc(GFR.MAPS[GF.map].n)}</small><h1 class="${won?'w':'l'}">${won?'VICTORY':'DEFEAT'}</h1>${e.forfeit?'<p>The other team left the match.</p>':''}
    <div class="gfsc"><span style="color:${tcss(mt)}">${sc[mt]}</span><em>–</em><span style="color:${tcss(ot)}">${sc[ot]}</span></div>
    <div class="gfhist">${GF.hist.map((w,i)=>`<i title="Round ${i+1}" style="--c:${w<0?'#6b7580':w===mt?tcss(mt):tcss(ot)}">${i+1}</i>`).join('')}</div>
    <div class="gfboards">${[mt,ot].map(t=>`<table style="--c:${tcss(t)}"><tr><th>${TEAMS[t].n}${t===mt?' · YOU':''}</th><th>K</th><th>D</th><th>DMG</th></tr>${rows(t)}</table>`).join('')}</div>
    <div class="gfeb" id="gfEndB"></div></div>`;el.hidden=false;gfEndBtns();sfx(won?'ksready':'hurt')}
function gfEndBtns(){const b=$('gfEndB');if(!b||!GF.final)return;const humans=players.filter(p=>!p.isBot&&!(p.bot&&p!==me)&&p.gfConn!==0),v=GF.rv.length,voted=NET.id&&GF.rv.includes(NET.id);
  b.innerHTML=`<button class="big" id="gfRe">${GF.online?(voted?`WAITING ${v}/${humans.length}`:'REMATCH'):'REMATCH'}</button><button class="ghost" id="gfLb">${GF.online?(NET.host?'RETURN TO LOBBY':'LEAVE TO LOBBY'):'MAIN MENU'}</button>`;
  $('gfRe').onclick=()=>{if(GF.online){if(!voted)netSend({t:'gfre'})}else{$('gfEnd').hidden=true;S.mode='gf';startMatch()}};
  $('gfLb').onclick=()=>{if(GF.online){if(NET.host)netSend({t:'gflobby'});gfToLobby()}else{gfOff();$('gfEnd').hidden=true;state='menu';$('hud').hidden=true;$('menu').hidden=false;goStep(0);renderMenu()}};
  if(typeof PAD!=='undefined'&&PAD&&PAD.on)setTimeout(()=>padFocus($('gfRe')),30)}
function gfToLobby(){gfOff();NET.inMatch=false;state='lobby';$('hud').hidden=true;$('over').hidden=true;try{document.exitPointerLock()}catch(e){}if(NET.on)showLobby();else{state='menu';$('menu').hidden=false;renderMenu()}}

/* ---------- HUD ---------- */
function gfDom(){if($('gfHud'))return;const mk=(id,cls,parent,tag)=>{const e=document.createElement(tag||'div');e.id=id;if(cls)e.className=cls;e.hidden=true;(parent||document.body).appendChild(e);return e};
  mk('gfHud','out',$('hud'));mk('gfLoad','glass out',$('hud'));mk('gfRes','out',$('hud'));const end=mk('gfEnd','screen',document.body,'section');end.setAttribute('role','dialog')}
function gfCss(){if($('gfCss'))return;const st=document.createElement('style');st.id='gfCss';st.textContent=GF_CSS;document.head.appendChild(st)}
const GF_CSS=`body.gfm #score,body.gfm #hpS,body.gfm #streaks{display:none!important}
#gfHud{position:absolute;left:50%;top:12px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none;font-family:var(--f)}
#gfHud .bar{display:flex;align-items:stretch;background:linear-gradient(180deg,rgba(14,16,20,.86),rgba(8,9,12,.78));border:1px solid rgba(255,255,255,.12);border-radius:4px;overflow:hidden;box-shadow:0 8px 22px rgba(0,0,0,.4)}
#gfHud .tm{display:flex;align-items:center;gap:8px;padding:5px 12px;min-width:150px;--c:#fff}#gfHud .tm.r{flex-direction:row-reverse}
#gfHud .tm b{font:400 30px 'Black Ops One',var(--f);color:var(--c);min-width:26px;text-align:center;text-shadow:0 0 14px color-mix(in srgb,var(--c) 55%,transparent)}
#gfHud .tm .nm{font-weight:700;font-size:12px;letter-spacing:2px;color:#cfd6de}#gfHud .pips{display:flex;gap:3px}#gfHud .pips i{width:9px;height:14px;border:1px solid var(--c);transform:skewX(-14deg);opacity:.75}#gfHud .pips i.on{background:var(--c);opacity:1;box-shadow:0 0 8px var(--c)}
#gfHud .mid{padding:4px 16px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(255,255,255,.04);border-left:1px solid rgba(255,255,255,.08);border-right:1px solid rgba(255,255,255,.08);min-width:98px}
#gfHud .mid small{font-size:10px;letter-spacing:2.5px;color:#9aa6b2;font-weight:700}#gfHud .mid b{font:700 26px var(--fn);letter-spacing:1px;line-height:1;color:#fff}#gfHud .mid b.low{color:#ff5a46}#gfHud .mid b.ot{color:#ffb02e;animation:gfp .8s ease-in-out infinite alternate}
@keyframes gfp{from{opacity:1}to{opacity:.55}}
#gfHud .alive{display:flex;gap:22px}#gfHud .alive .s{display:flex;gap:4px}#gfHud .alive .p{width:62px;font-size:10px;font-weight:700;letter-spacing:1px;color:#e6edf3;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#gfHud .alive .p i{display:block;height:4px;margin-top:2px;background:rgba(255,255,255,.12)}#gfHud .alive .p i u{display:block;height:100%;background:var(--c)}#gfHud .alive .p.dead{opacity:.38;text-decoration:line-through}#gfHud .alive .p.dc{opacity:.38}
#gfHud .obj{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;letter-spacing:2px;color:#ffb02e}#gfHud .obj i{width:180px;height:6px;background:rgba(255,255,255,.14);position:relative;overflow:hidden}#gfHud .obj i u{position:absolute;left:0;top:0;bottom:0;background:var(--c)}
#gfLoad{position:absolute;left:50%;top:58%;transform:translateX(-50%);min-width:min(520px,92vw);padding:12px 18px 14px;border-top:2px solid #ff7a59;text-align:left;animation:gfin .3s ease-out}
#gfLoad small{display:block;font-size:11px;letter-spacing:3px;color:#ff7a59;font-weight:700}#gfLoad h3{margin:2px 0 8px;font:700 22px var(--f);letter-spacing:2px}#gfLoad .g{display:grid;grid-template-columns:1fr 1fr;gap:8px 18px}
#gfLoad .g div{border-left:2px solid rgba(255,255,255,.16);padding-left:9px}#gfLoad .g em{display:block;font-style:normal;font-size:10px;letter-spacing:2px;color:#9aa6b2;font-weight:700}#gfLoad .g b{font-size:16px;letter-spacing:1px}#gfLoad .g span{display:block;font-size:11px;color:#b9c2cc}
@keyframes gfin{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
#gfRes{position:absolute;left:50%;top:26%;transform:translateX(-50%);text-align:center;pointer-events:none;animation:gfin .35s ease-out}
#gfRes h2{margin:0;font:400 64px 'Black Ops One',var(--f);letter-spacing:3px;color:var(--c);text-shadow:0 0 30px color-mix(in srgb,var(--c) 45%,transparent),0 3px 0 rgba(0,0,0,.7)}
#gfRes p{margin:4px 0 10px;font:700 16px var(--f);letter-spacing:2px;color:#e6edf3}#gfRes .sc{font:400 34px 'Black Ops One',var(--f)}#gfRes .sc em{font-style:normal;color:#8a95a1;margin:0 12px}
#gfEnd{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:radial-gradient(ellipse at center,rgba(10,14,18,.82),rgba(4,6,8,.95));color:#e6edf3;font-family:var(--f)}#gfEnd[hidden]{display:none}
#gfEnd .gfe{width:min(760px,94vw);text-align:center}#gfEnd small{letter-spacing:4px;color:#8a9bab;font-weight:700}#gfEnd h1{margin:6px 0 0;font:400 76px 'Black Ops One',var(--f);letter-spacing:4px}#gfEnd h1.w{color:#4fd6e8;text-shadow:0 0 36px rgba(79,214,232,.45)}#gfEnd h1.l{color:#ff5a46;text-shadow:0 0 36px rgba(255,90,70,.4)}
#gfEnd .gfsc{font:400 54px 'Black Ops One',var(--f);margin:2px 0 18px}#gfEnd .gfsc em{font-style:normal;color:#5d6873;margin:0 16px}
#gfEnd .gfhist{display:flex;gap:4px;justify-content:center;margin:-8px 0 18px}#gfEnd .gfhist i{font-style:normal;width:22px;height:22px;display:grid;place-items:center;font-size:11px;font-weight:700;background:color-mix(in srgb,var(--c) 30%,transparent);border-bottom:2px solid var(--c)}
#gfEnd .gfboards{display:grid;grid-template-columns:1fr 1fr;gap:16px;text-align:left}#gfEnd table{width:100%;border-collapse:collapse;border-top:2px solid var(--c);background:rgba(255,255,255,.03)}#gfEnd th{font-size:12px;letter-spacing:2px;color:var(--c);padding:8px 10px;text-align:left}#gfEnd th+th,#gfEnd td+td{text-align:right}
#gfEnd td{padding:7px 10px;border-top:1px solid rgba(255,255,255,.06);font-size:15px;font-weight:600}#gfEnd tr.me td{background:rgba(79,214,232,.1)}#gfEnd td small{color:#8a9bab;font-size:10px;letter-spacing:1px}
#gfEnd .gfeb{display:flex;gap:12px;justify-content:center;margin-top:24px}#gfEnd .big{font:700 16px var(--f);letter-spacing:3px;padding:12px 30px;background:#ff7a59;color:#160a06;border:0;cursor:pointer}#gfEnd .ghost{margin:0}
#gfEnd .big:hover,#gfEnd .big.padfocus,#gfEnd .ghost:hover,#gfEnd .ghost.padfocus{box-shadow:0 0 0 1px #f2feff,0 0 14px rgba(190,248,255,.75)}
.gfts{display:flex;gap:12px;margin:10px 0}.gft{flex:1;border-top:2px solid var(--c);background:rgba(255,255,255,.03);padding:6px 8px;display:flex;flex-direction:column;gap:4px}.gft b{color:var(--c);letter-spacing:2px;font-size:12px}
.gft i{font-style:normal;display:flex;justify-content:space-between;gap:8px;font-weight:600;font-size:14px}.gft i em{font-style:normal;font-size:10px;letter-spacing:1.5px;color:#8a9bab}.gft i.rd em{color:#7be07b}.gft i.bot{color:#8a9bab}
.gfts.sm .gft i{font-size:12px}.gfrbar{display:flex;flex-direction:column;gap:2px;margin-top:6px}.gfrbar>span{font-size:11px;letter-spacing:2px;color:#9fb0c0}
body.gfpick #mapCards{opacity:.35;filter:saturate(.3)}#gfMapNote{display:flex;flex-direction:column;gap:4px;border:1px solid #ff7a59;background:rgba(255,122,89,.08);padding:10px 14px;margin:0 0 10px}#gfMapNote b{font:700 18px 'Chakra Petch',var(--f);letter-spacing:2px;color:#ff7a59}#gfMapNote span{font-size:13px;color:#c3d0dc}#gfMapNote[hidden]{display:none}
#lbGf small{display:block;color:#8a9bab;margin-top:6px}#gfReady.on{background:#2a6b3a;color:#fff}
@media (max-width:700px){#gfHud .tm{min-width:110px}#gfHud .alive .p{width:48px}#gfEnd .gfboards{grid-template-columns:1fr}#gfEnd h1{font-size:52px}}`;
gfCss();
function gfAttNames(att){return Object.entries(att||{}).filter(([,v])=>v).map(([k,v])=>(ATTS[k]&&ATTS[k][v]?ATTS[k][v].n:v)).join(' · ')}
{const _h=hud;hud=function(){const r=_h.apply(this,arguments);if(!(MODE.gf&&GF.on&&state==='play'&&me&&GF.g))return r;const g=GF.g,mt=me.team,ot=1-mt;
  /* top bar: your team on the left */
  const tl=Math.max(0,g.ph==='count'?preT:matchT),sec=Math.ceil(tl),tt=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`,win=(GF.cfg&&GF.cfg.win)||6;
  const pips=(t)=>Array.from({length:win},(_,i)=>`<i class="${i<g.sc[t]?'on':''}"></i>`).join('');
  const side=t=>g.p.map((r,i)=>[r,i]).filter(([r])=>r[1]===t).map(([r,i])=>{const p=gfP(i),nm=p?esc(p===me?'YOU':p.name.toUpperCase()):'—',hpv=t===mt?Math.max(0,r[3]):(r[2]?100:0);return`<div class="p ${r[2]?'':'dead'} ${r[6]||p&&(p.isBot||p.bot)?'':'dc'}" style="--c:${tcss(t)}">${nm}<i><u style="width:${hpv}%"></u></i></div>`}).join('');
  const O=g.o,obj=O?`<div class="obj" style="--c:${O[0]<0?'#fff':tcss(O[0])}">${O[2]?'CONTESTED':O[0]<0?'FLAG · UNCLAIMED':O[0]===mt?'CAPTURING':'ENEMY CAPTURING'}<i><u style="width:${Math.round(O[1]*100)}%"></u></i></div>`:'';
  const ph=g.ph==='ot'?'OVERTIME':g.ph==='count'?`ROUND ${g.r}`:g.ph==='post'?'ROUND OVER':`ROUND ${g.r}`;
  const key=[tt,g.sc,g.ph,g.r,JSON.stringify(g.p.map(r=>[r[2],Math.round(r[3]),r[6]])),O?Math.round(O[1]*50)+'|'+O[0]+O[2]:0,mt].join('/');
  const el=$('gfHud');el.hidden=false;if(key!==GF.lastKey){GF.lastKey=key;
    el.innerHTML=`<div class="bar"><div class="tm" style="--c:${tcss(mt)}"><b>${g.sc[mt]}</b><div><div class="nm">${TEAMS[mt].n}</div><div class="pips">${pips(mt)}</div></div></div>
      <div class="mid"><small>${ph}</small><b class="${g.ph==='ot'?'ot':tl<=10&&g.ph==='live'?'low':''}">${g.ph==='post'?'—':tt}</b></div>
      <div class="tm r" style="--c:${tcss(ot)}"><b>${g.sc[ot]}</b><div style="text-align:right"><div class="nm">${TEAMS[ot].n}</div><div class="pips" style="justify-content:flex-end">${pips(ot)}</div></div></div></div>
      <div class="alive"><div class="s">${side(mt)}</div><div class="s">${side(ot)}</div></div>${obj}`}
  /* loadout card: through the countdown and a moment after GO */
  const lc=$('gfLoad'),cd=GF.card,showL=cd&&(g.ph==='count'||performance.now()-cd.t<1800&&g.ph==='live'&&performance.now()-goT<1500);lc.hidden=!showL||me.dead;
  if(showL&&lc.dataset.k!==cd.t+':'+GF.li){lc.dataset.k=cd.t+':'+GF.li;const L=gfLoad();
    lc.innerHTML=`<small>ROUND ${cd.r} · ${cd.nw?'NEW LOADOUT':'SAME LOADOUT'} · EVERYONE HAS THIS</small><h3>${L.n}</h3><div class="g">
      <div><em>PRIMARY</em><b>${WEP[L.p.id].n}</b><span>${gfAttNames(L.p.att)||'No attachments'}</span></div><div><em>SECONDARY</em><b>${WEP[L.s.id].n}</b><span>${gfAttNames(L.s.att)||'—'}</span></div>
      <div><em>LETHAL</em><b>${(LETHALS[L.l]||{n:L.l}).n}</b><span>× ${(LETHALS[L.l]||{c:1}).c}</span></div><div><em>TACTICAL</em><b>${(TACTICALS[L.t]||{n:L.t}).n}</b><span>× ${(TACTICALS[L.t]||{c:1}).c}</span></div></div>`}
  /* round result */
  const rs=$('gfRes'),R0=GF.res;rs.hidden=!R0;if(R0&&rs.dataset.k!==String(R0.t)){rs.dataset.k=R0.t;const won=R0.w===mt,dr=R0.w<0,c=dr?'#cfd6de':won?tcss(mt):'#ff5a46';
    rs.style.setProperty('--c',c);rs.innerHTML=`<h2>${dr?'ROUND DRAW':won?'ROUND WON':'ROUND LOST'}</h2><p>${esc(GF.ids.length===2?R0.why.replace('Team eliminated','Opponent eliminated').replace('Both teams eliminated','Both players down'):R0.why).toUpperCase()}</p><div class="sc"><span style="color:${tcss(mt)}">${R0.sc[mt]}</span><em>–</em><span style="color:${tcss(ot)}">${R0.sc[ot]}</span></div>`}
  /* the death panel speaks Gunfight */
  if(me.dead&&!$('death').hidden){const sp=specTarget();$('dTimer').textContent=sp?`Spectating ${sp.name} · click to switch`:'Your team is out · next round soon'}
  return r}}
/* hide the Gunfight HUD outside Gunfight */
{const _su=setupHud;setupHud=function(){_su.apply(this,arguments);if(!MODE.gf){gfOff()}else{const e=$('sLimL');if(e)e.textContent='GUNFIGHT'}}}
/* spectating: clicks cycle team-mates like in S&D */
addEventListener('mousedown',e=>{if(MODE.gf&&GF.on&&state==='play'&&me&&me.dead&&isLocked()&&!KC.on){snd.specI+=e.button===2?-1:1;e.stopImmediatePropagation()}},true);
/* the flag: a marker over it, its ring on the ground and a dot on the minimap */
{const _o=overlay;overlay=function(){_o.apply(this,arguments);if(!(MODE.gf&&GF.on&&state==='play'&&GF.g&&GF.g.o&&VP&&me))return;const W2=OV.width,H2=OV.height,dp=devicePixelRatio||1,O=GFR.MAPS[GF.map].obj,st=GF.g.o,m=VP;
  const col=st[2]?'#ffb02e':st[0]<0?'#ffffff':tcss(st[0]);
  const P2=(x,y,z)=>{const w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.05)return null;return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*W2,(1-((m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5+.5))*H2]};
  /* ring */
  ox.save();ox.strokeStyle=col;ox.globalAlpha=.75;ox.lineWidth=3*dp;ox.setLineDash([10*dp,7*dp]);ox.beginPath();let pen=false;for(let k=0;k<=40;k++){const a=k/40*6.2832,q=P2(O.x+Math.cos(a)*O.r,(O.y||0)+.05,O.z+Math.sin(a)*O.r);if(!q){pen=false;continue}if(pen)ox.lineTo(q[0],q[1]);else ox.moveTo(q[0],q[1]);pen=true}ox.stroke();ox.restore();
  /* marker (pinned to the screen edge when off-screen) */
  if(!me.dead||specOn()){const w=m[3]*O.x+m[7]*(O.y+2.2)+m[11]*O.z+m[15];let sx=(m[0]*O.x+m[4]*(O.y+2.2)+m[8]*O.z+m[12])/Math.abs(w),sy=(m[1]*O.x+m[5]*(O.y+2.2)+m[9]*O.z+m[13])/Math.abs(w);
    if(w<0){const bb=Math.atan2(O.x-me.x,-(O.z-me.z)),dd=wrapA(bb+me.yaw);sx=dd<0?-99:99;sy=0}const k=Math.max(Math.abs(sx)/.92,Math.abs(sy)/.86,1);sx/=k;sy/=k;const X=(sx*.5+.5)*W2,Y=(1-(sy*.5+.5))*H2;
    ox.save();ox.translate(X,Y);ox.fillStyle='rgba(0,0,0,.6)';ox.beginPath();ox.arc(0,0,17*dp,0,7);ox.fill();ox.strokeStyle='rgba(255,255,255,.25)';ox.lineWidth=3*dp;ox.beginPath();ox.arc(0,0,17*dp,0,7);ox.stroke();
    if(st[1]>0){ox.strokeStyle=st[0]<0?'#fff':tcss(st[0]);ox.lineWidth=3*dp;ox.beginPath();ox.arc(0,0,17*dp,-Math.PI/2,-Math.PI/2+st[1]*6.2832);ox.stroke()}
    ox.fillStyle=col;ox.beginPath();ox.moveTo(-5*dp,9*dp);ox.lineTo(-5*dp,-9*dp);ox.lineTo(8*dp,-4.5*dp);ox.lineTo(-3*dp,0);ox.lineTo(-3*dp,9*dp);ox.closePath();ox.fill();
    ox.font=`800 ${11*dp}px Arial,sans-serif`;ox.textAlign='center';ox.textBaseline='middle';ox.fillStyle='#fff';ox.fillText(Math.round(Math.hypot(O.x-me.x,O.z-me.z))+'m',0,28*dp);
    if(st[2]){ox.fillStyle='#ffb02e';ox.font=`800 ${10*dp}px Arial,sans-serif`;ox.fillText('CONTESTED',0,41*dp)}ox.restore()}
  /* minimap dot (the minimap turns with you) */
  if(!loadoutOpen){const R0=MMR*dp,cx=16*dp+R0,cy=16*dp+R0,sc=R0/(MAP<40?26:45),dx=(O.x-me.x)*sc,dz=(O.z-me.z)*sc,c=Math.cos(me.yaw),s=Math.sin(me.yaw);let mx=dx*c-dz*s,my=dx*s+dz*c;const L=Math.hypot(mx,my);if(L>R0-6*dp){mx*=(R0-6*dp)/L;my*=(R0-6*dp)/L}
    ox.fillStyle=col;ox.beginPath();ox.arc(cx+mx,cy+my,5*dp,0,7);ox.fill();ox.strokeStyle='rgba(0,0,0,.7)';ox.lineWidth=1.5*dp;ox.stroke()}}}
