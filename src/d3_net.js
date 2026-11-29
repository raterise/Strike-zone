/* names arrive over the relay: strip anything that is not a plain letter, digit, space or dash */
const cleanName=n=>String(n==null?'':n).replace(/[^\w \-]/g,'').slice(0,16)||'Player';
/* ================= Online play ================= */
/* The Cloudflare room relays messages. The host's browser runs bots and match rules;
   every player sends their own movement and reports their own hits (favour the shooter). */
const SERVER_URL='https://strike-zone-server.lachiejrobertson3.workers.dev';
const NET={ping:0,on:false,ws:null,id:null,host:false,hostId:null,code:'',peers:{},lobby:{mode:'tdm',diff:'normal',fill:8,map:'ashfall'},sendT:0,botT:0,gT:0,shots:[],last:null,inMatch:false};
/* Which relay this page talks to.
   - window.SZ_SERVER (set before the game loads) always wins: local tests and tools.
   - ?relay=<url> picks a relay on any page that is not production (manual preview testing).
   - Production pages use SERVER_URL.
   - Vercel previews of a branch use that branch's Cloudflare Worker Preview of the relay, so preview
     rooms never mix with production rooms. A preview URL that does not name a branch gets no relay.
   - Anything else (local file, localhost, other hosts) keeps the production relay, as before. */
const PROD_HOSTS=['strike-zone-delta.vercel.app'],VERCEL_BRANCH=/^strike-zone-git-([a-z0-9-]+)-corvea-os\.vercel\.app$/;
function relayInfo(){const h=location.hostname,bm=h.match(VERCEL_BRANCH),prod=PROD_HOSTS.includes(h)||!!(bm&&bm[1]==='main');
  if(window.SZ_SERVER)return{url:window.SZ_SERVER,kind:'custom'};
  let q=null;try{q=new URLSearchParams(location.search).get('relay')}catch(e){}
  if(q&&!prod&&/^(https|wss):\/\/[a-z0-9.-]+\/?$|^(http|ws):\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i.test(q))return{url:q,kind:'custom'};
  if(bm&&!prod)return{url:SERVER_URL.replace('://','://'+bm[1]+'-'),kind:'preview',branch:bm[1]};
  if(/\.vercel\.app$/.test(h)&&!prod)return{url:null,kind:'preview'};
  return{url:SERVER_URL,kind:'production'}}
const netEnabled=()=>!!relayInfo().url;
function netSend(o){if(NET.ws&&NET.ws.readyState===1)try{NET.ws.send(JSON.stringify(o))}catch(e){}}
const byNid=id=>players.find(p=>p.nid===id);
const r2=v=>Math.round(v*100)/100,r1=v=>Math.round(v*10)/10;
function roomCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<4;i++)s+=A[Math.floor(Math.random()*A.length)];return s}
/* non-production relays are checked first: if a preview relay is down we say so instead of falling back to production */
function netConnect(code){const R=relayInfo();if(!R.url){NET.creating=false;onMsg('Online play is not available on this preview link.');return}
  if(R.kind==='production')return netOpen(code,R.url);onMsg('Checking the test server…');
  const ctl=typeof AbortController!=='undefined'?new AbortController():null,tm=setTimeout(()=>ctl&&ctl.abort(),5000);
  fetch(R.url.replace(/^ws/,'http').replace(/\/$/,'')+'/health',{cache:'no-store',signal:ctl?ctl.signal:undefined}).then(r=>{clearTimeout(tm);if(!r.ok)throw 0;onMsg('');netOpen(code,R.url)})
    .catch(()=>{clearTimeout(tm);NET.creating=false;onMsg('The test server for this preview is not available. Production rooms are not used from previews.')})}
function netOpen(code,url){netLeave(true);const base=url.replace(/^http/,'ws').replace(/\/$/,'');NET.code=code.toUpperCase();
  const ws=new WebSocket(`${base}/room/${NET.code}?name=${encodeURIComponent(S.name||'Player')}`);NET.ws=ws;NET.on=true;NET.peers={};NET.inMatch=false;
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(er){return}netRecv(m)};
  ws.onclose=()=>{if(NET.ws!==ws)return;const was=NET.on;NET.on=false;NET.ws=null;if(was){if(state==='play')msg('DISCONNECTED','Lost connection to the room',3);lobbyMsg('Disconnected from the room.');renderLobby()}};
  ws.onerror=()=>lobbyMsg('Could not reach the game server.');showLobby()}
function netLeave(silent){const ws=NET.ws;NET.ws=null;NET.on=false;NET.host=false;NET.inMatch=false;NET.peers={};if(ws)try{ws.close()}catch(e){}if(!silent){location.hash=''}}
function amHost(){return NET.on&&NET.host}
/* ---------- receiving ---------- */
function netRecv(m){
  if(m.to&&m.to!==NET.id)return;
  switch(m.t){
  case 'welcome':NET.id=m.id;NET.hostId=m.host;NET.host=m.host===m.id;for(const p of m.peers)NET.peers[p.id]={name:cleanName(p.name)};lobbyMsg('');renderLobby();if(NET.host)hostLobbySync();break;
  case 'full':lobbyMsg('That room is full (12 players).');break;
  case 'join':m.name=cleanName(m.name);NET.peers[m.id]={name:m.name};renderLobby();if(NET.host){hostLobbySync();if(NET.inMatch)hostAddLate(m.id,m.name)}break;
  case 'leave':{const nm=NET.peers[m.id]?NET.peers[m.id].name:'A player';delete NET.peers[m.id];const was=NET.host;NET.hostId=m.host;NET.host=m.host===NET.id;
    if(NET.inMatch){const p=byNid(m.id);if(p){pushNote(`${nm} left`);if(NET.host)hostReplaceLeaver(p);else players=players.filter(q=>q!==p)}if(NET.host&&!was)becomeHost()}renderLobby();if(NET.host)hostLobbySync();break}
  case 'lobby':if(!NET.host){NET.lobby=m.l;renderLobby()}break;
  case 'start':if(!NET.host)clientStart(m);break;
  case 'add':if(!NET.host&&NET.inMatch)applyAdd(m);break;
  case 'p':netPlayerState(m);break;
  case 'b':if(!NET.host&&NET.inMatch)netBotState(m);break;
  case 'g':if(!NET.host&&NET.inMatch)netGameState(m);break;
  case 'h':if(NET.host&&NET.inMatch)hostHit(m);break;
  case 'hp':if(m.i===NET.id&&me&&!me.dead){const from=byNid(m.f);if(m.hp<me.hp){dmgT=.5;if(from)dmgDir.push({a:Math.atan2(from.x-me.x,from.z-me.z),t:1.2});sfx('hurt')}me.hp=m.hp;me.lastHit=T}break;
  case 'k':if(!NET.host&&NET.inMatch){const q=byNid(m.v),f=byNid(m.k);if(q&&!q.dead){q.hp=0;STREAK_DMG=m.sk||null;KILL_MELEE=!!m.ml;killFx(q,f,!!m.hs);KILL_MELEE=false;STREAK_DMG=null}}break;
  case 'ks':if(NET.inMatch)ksNet(m);break;
  case 'th':if(NET.host&&NET.inMatch){const t=turrets.find(t=>t.id===m.id),f=byNid(m.k);if(t&&f)damageTurret(t,Math.min(+m.d||0,150),f)}break;
  case 'pi':if(NET.host)netSend({t:'po',to:m.i,ts:m.ts});break;
  case 'po':NET.ping=Math.round(lerp(NET.ping||(performance.now()-m.ts),performance.now()-m.ts,.5));break;
  case 'n':if(NET.inMatch){const p=byNid(m.i);const k=m.k||'frag';if(p)nades.push({kind:k,x:m.a[0],y:m.a[1],z:m.a[2],vx:m.a[3],vy:m.a[4],vz:m.a[5],t:fuseT(k),from:p,remote:true,exp:m.e?1:0,small:k==='bolt'?1:0})}break;
  case 'act':if(NET.host&&NET.inMatch)hostAct(m);break;
  case 'round':if(!NET.host&&NET.inMatch)clientRound(m);break;
  case 'rend':if(!NET.host&&NET.inMatch)clientRoundEnd(m);break;
  case 'end':if(!NET.host&&NET.inMatch&&state==='play'){applyGame(m.g);endMatch()}break;
  }}
/* ---------- lobby ---------- */
function lobbyPlayers(){return[{id:NET.id,name:S.name||'Player',me:true},...Object.entries(NET.peers).map(([id,p])=>({id,name:p.name}))]}
function hostLobbySync(){netSend({t:'lobby',l:NET.lobby});renderLobby()}
function showLobby(){$('menu').hidden=true;$('over').hidden=true;$('onM').hidden=true;$('setM').hidden=true;$('lobby').hidden=false;renderLobby()}
function lobbyMsg(t){const e=$('lbMsg');if(e)e.textContent=t||''}
function renderLobby(){if($('lobby').hidden)return;const L=NET.lobby,host=NET.host;$('lbCode').textContent=NET.code;
  $('lbLink').value=location.origin+location.pathname+'#room='+NET.code;
  const ps=lobbyPlayers();$('lbPlayers').innerHTML=ps.map(p=>`<div class="lbp ${p.me?'me':''}">${esc(p.name)}${p.id===NET.hostId?' <em>HOST</em>':''}${p.me?' <em>YOU</em>':''}</div>`).join('')+(L.fill>ps.length?`<div class="lbp bot">+ ${L.fill-ps.length} bots</div>`:'');
  const opt=(id,arr,key)=>{$(id).innerHTML=arr.map(([v,t])=>`<button class="chip" data-v="${v}" aria-pressed="${L[key]==v}" ${host?'':'disabled'}>${t}</button>`).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(!b||!host)return;L[key]=isNaN(+b.dataset.v)?b.dataset.v:+b.dataset.v;hostLobbySync()}};
  opt('lbMode',[['ffa','Free for All'],['tdm','Team Deathmatch'],['hp','Hardpoint'],['snd','Search & Destroy'],['gun','Gun Game']],'mode');
  opt('lbMap',Object.entries(MAPS).map(([k,m])=>[k,m.n.charAt(0)+m.n.slice(1).toLowerCase()]),'map');
  opt('lbFill',[[0,'No bots'],[6,'Fill to 6'],[8,'Fill to 8'],[10,'Fill to 10'],[12,'Fill to 12']],'fill');
  opt('lbDiff',[['easy','Easy'],['normal','Normal'],['hard','Hard'],['mixed','Mixed']],'diff');
  $('lbStart').hidden=!host;$('lbWait').hidden=host||!NET.on;$('lbWait').textContent=NET.inMatch?'Match in progress…':'Waiting for the host to start…'}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
/* ---------- match setup ---------- */
function buildRoster(){const L=NET.lobby,mode=MODES[L.mode],hs=lobbyPlayers(),R=[],prims=PRIMS.slice().sort(()=>Math.random()-.5);
  hs.forEach((h,i)=>R.push({n:h.id,nm:h.name,tm:mode.team?i%2:i,b:0}));
  const total=Math.max(hs.length,L.fill||0);let bi=0;while(R.length<total){const t0=R.filter(r=>r.tm===0).length,t1=R.filter(r=>r.tm===1).length;R.push({n:'b'+bi,nm:NAMES[bi%NAMES.length],tm:mode.team?(t0<=t1?0:1):R.length,b:1,pr:prims[bi%prims.length]});bi++}
  return R}
function makePlayers(R){players=[];for(const r of R){const isMe=r.n===NET.id,p=mkPlayer(isMe?(S.name||'You'):cleanName(r.nm),!!(r.b&&NET.host),COLS[players.length%COLS.length],r.b?r.pr:'ar');
    p.nid=r.n;p.team=MODE.team?r.tm:(isMe?0:1);p.ffaTeam=r.tm;p.isBot=!!r.b;p.remote=!isMe&&!(r.b&&NET.host);p.prim=r.b?r.pr:S.prim;p.L=0;p.snaps=[];p.obj=r.b?(players.length%4!==3):false;
    if(isMe){me=p;p.prim=S.prim;p.w=[mkWep(S.prim),mkWep('pis'),mkWep('kn')]}if(MODE.team)p.col=TEAMS[p.team].c;players.push(p)}
  if(!MODE.team)players.forEach((p,i)=>{p.team=i})}/* every player is their own team in FFA */
function hostStart(){if(!NET.host)return;const L=NET.lobby;S.diff=L.diff;S.mode=L.mode;const R=buildRoster();NET.roster=R;startOnline(L.mode,R,null,L.map);
  const sp=players.map(p=>[p.nid,r2(p.x),r2(p.z),r2(p.yaw)]);netSend({t:'start',mode:L.mode,map:L.map,diff:L.diff,roster:R,sp,mt:matchT,g:gameState()})}
function startOnline(mode,R,sp,map){genMapOnce(map||'ashfall');streakReset();MODE=MODES[mode];SCORE_LIM=MODE.lim;MATCH_LEN=MODE.len;tScore=[0,0];hill={i:0,t:HILL_T,own:-1,state:'neutral',contest:false,pt:0};
  makePlayers(R);matchT=MATCH_LEN;T=0;parts=[];tracers=[];feed=[];nades=[];picks=[];renderFeed();NET.inMatch=true;
  if(NET.host){if(MODE.snd)sndStart();else for(const p of players)spawn(p,true)}
  else if(sp)applySpawns(sp);
  state='play';$('lobby').hidden=true;$('menu').hidden=true;$('over').hidden=true;$('onM').hidden=true;$('setM').hidden=true;$('hud').hidden=false;setupHud();
  if(!MODE.snd)msg(MODE.n,MODE===MODES.hp?'Hardpoint: '+HILLS[0].n:MODE.sub,2.6);audio();preStart()}
function applySpawns(sp){for(const[n,x,z,yaw]of sp){const p=byNid(n);if(!p)continue;p.x=x;p.z=z;p.y=0;p.yaw=yaw;p.vx=p.vz=p.vy=0;p.snaps=[];if(p===me){me.dead=false;me.hp=100;me.L++;me.pitch=0;applyLoadout(me);me.slideT=0;me.crouch=false}else{p.dead=false;p.hp=100}}}
function clientStart(m){if(m.mid&&m.to!==NET.id)return;S.diff=m.diff;NET.roster=m.roster;startOnline(m.mode,m.roster,m.sp,m.map);if(m.mid)preT=0;if(m.mt!=null)matchT=m.mt;if(m.g)applyGame(m.g);
  if(MODE.snd&&!m.mid){snd.phase='freeze';snd.t=FREEZE_T;msg(`ROUND ${snd.round}`,me.team===snd.att?'ATTACK · plant the bomb at A or B':'DEFEND · protect sites A and B',FREEZE_T,true)}
  if(m.mid){for(const p of players)if(p!==me&&m.dead&&m.dead.includes(p.nid))p.dead=true;if(MODE.snd){me.dead=true;me.hp=0;me.killedBy='joined mid-round'}else{me.dead=true;me.respT=.5;me.killedBy='—'}}}
/* someone joined during a match: take over a bot slot if there is one, else add them */
function hostAddLate(id,name){const R=NET.roster;let slot=null;if(NET.lobby.fill){const tc=t=>players.filter(p=>p.team===t).length;const wantT=MODE.team?(tc(0)<=tc(1)?0:1):null;
    slot=players.find(p=>p.isBot&&(wantT==null||p.team===wantT))||players.find(p=>p.isBot)}
  const tm=slot?slot.team:MODE.team?(players.filter(p=>p.team===0).length<=players.filter(p=>p.team===1).length?0:1):players.length;
  const entry={n:id,nm:name,tm:MODE.team?tm:(slot?slot.ffaTeam:players.length),b:0};
  if(slot){players=players.filter(p=>p!==slot);NET.roster=R.filter(r=>r.n!==slot.nid)}NET.roster.push(entry);
  const p=mkPlayer(name,false,MODE.team?TEAMS[entry.tm].c:COLS[players.length%COLS.length],'ar');p.nid=id;p.team=MODE.team?entry.tm:players.length;p.remote=true;p.L=0;p.snaps=[];p.dead=true;players.push(p);
  netSend({t:'add',e:entry,rm:slot?slot.nid:null});
  netSend({t:'start',to:id,mid:1,mode:S.mode,map:MAPID,diff:S.diff,roster:NET.roster,sp:players.filter(q=>!q.dead).map(q=>[q.nid,r2(q.x),r2(q.z),r2(q.yaw)]),dead:players.filter(q=>q.dead).map(q=>q.nid),mt:matchT,g:gameState()})}
function applyAdd(m){if(m.rm)players=players.filter(p=>p.nid!==m.rm);if(byNid(m.e.n))return;const e=m.e,p=mkPlayer(e.nm,false,MODE.team?TEAMS[e.tm].c:COLS[players.length%COLS.length],'ar');p.nid=e.n;p.isBot=!!e.b;p.team=MODE.team?e.tm:players.length;p.remote=true;p.L=0;p.snaps=[];p.dead=true;players.push(p);if(!e.b)pushNote(`${e.nm} joined`)}
function hostReplaceLeaver(p){players=players.filter(q=>q!==p);NET.roster=NET.roster.filter(r=>r.n!==p.nid);if(!NET.lobby.fill)return;
  const bi=NET.roster.filter(r=>r.b).length+Math.floor(Math.random()*1000),e={n:'b'+bi,nm:NAMES[bi%NAMES.length],tm:p.team,b:1,pr:'ar'};NET.roster.push(e);
  const b=mkPlayer(e.nm,true,MODE.team?TEAMS[e.tm].c:COLS[players.length%COLS.length],'ar');b.nid=e.n;b.team=p.team;b.isBot=true;b.remote=false;b.prim='ar';b.obj=true;b.dead=true;b.respT=1;players.push(b);netSend({t:'add',e})}
function becomeHost(){pop('YOU ARE NOW THE HOST','#ffb02e');for(const p of players){if(p.isBot){p.bot=true;p.remote=false;p.ai.path=null;p.ai.tgt=null;if(!p.w||!p.w[0])p.w=[mkWep(p.prim||'ar'),mkWep('pis'),mkWep('kn')]}}}
/* ---------- per-frame networking ---------- */
function netTick(dt){if(!NET.on||!NET.inMatch||state!=='play')return;NET.sendT-=dt;NET.pingT=(NET.pingT||0)-dt;if(NET.pingT<=0&&!NET.host){NET.pingT=2;netSend({t:'pi',i:me.nid,ts:performance.now()})}NET.botT-=dt;NET.gT-=dt;
  if(NET.sendT<=0&&me){NET.sendT=1/15;const c=curW(me);netSend({t:'p',i:me.nid,L:me.L,pg:NET.ping||0,sc:me.score||0,at:attCode(me.w&&me.w[0]),at2:attCode(me.w&&me.w[1]),pk:(me.perks||[]).join(','),op:S.op||'soldier',s:[r2(me.x),r2(me.y),r2(me.z),r2(me.yaw),r2(me.pitch),me.crouch?1:0,c.id,me.dead?1:0,me.sprint?1:0],sh:takeShots(me.nid)})}
  if(NET.host){if(NET.botT<=0){NET.botT=1/12;const B=players.filter(p=>p.isBot).map(p=>[p.nid,r2(p.x),r2(p.y),r2(p.z),r2(p.yaw),r2(p.pitch),p.crouch?1:0,curW(p).id,p.dead?1:0]);netSend({t:'b',b:B,sh:takeShots(null)})}
    if(NET.gT<=0){NET.gT=.25;netSend({t:'g',g:gameState()})}}
  for(const p of players)if(p.remote)interp(p)}
function takeShots(nid){const out=[],keep=[];for(const s of NET.shots){if(nid?s[0]===nid:s[0]!==me.nid)out.push(s);else keep.push(s)}NET.shots=keep;return out.length?out:undefined}
function recordShot(p,a,b){if(!NET.on)return;if(p===me||(NET.host&&p.isBot))NET.shots.push([p.nid,r1(a[0]),r1(a[1]),r1(a[2]),r1(b[0]),r1(b[1]),r1(b[2]),WS(curW(p)).quiet?1:0])}
function playShots(sh){if(!sh)return;for(const[n,ax,ay,az,bx,by,bz,qt]of sh){const p=byNid(n);if(!p||p===me)continue;tracers.push({a:[ax,ay,az],b:[bx,by,bz],t:.06});if(!qt)p.lastShot=T;{const d=[bx-ax,by-ay,bz-az],L=Math.hypot(...d);if(L>.3&&L<199){const w=rayWorld([ax,ay,az],d.map(v=>v/L),L+.08);if(w.b&&w.t>L-.15)decalHit(w.b,[bx,by,bz])}}if(me){const d=Math.hypot(p.x-me.x,p.z-me.z);sfx('far',curW(p).id,d,Math.atan2(p.x-me.x,p.z-me.z)-me.yaw)}}}
function pushSnap(p,s){const now=performance.now();p.snaps.push({t:now,x:s[0],y:s[1],z:s[2],yaw:s[3],pitch:s[4]});if(p.snaps.length>12)p.snaps.shift();p.crouch=!!s[5];if(p.w&&p.w[0]&&WEP[s[6]]){p.wi=0;p.w[0].id=s[6]}}
function netPlayerState(m){if(!NET.inMatch)return;const p=byNid(m.i);if(!p||p===me)return;p.ping=m.pg;p.lastMsg=performance.now();if(m.sc!=null)p.score=m.sc;if(m.op)p.op=m.op;if(m.at2!=null&&p.w&&p.w[1]&&m.at2!==p.atc2){p.atc2=m.at2;p.w[1].att=attFromCode(m.at2);p.w[1].ws=deriveWS(p.w[1].id,p.w[1].att,[]);p.w[1].wsId=p.w[1].id}if(m.at!=null&&p.w&&p.w[0]&&m.at!==p.atc){p.atc=m.at;p.w[0].att=attFromCode(m.at);p.w[0].ws=deriveWS(p.w[0].id,p.w[0].att,[]);p.w[0].wsId=p.w[0].id}if(m.pk!=null){p.perks=m.pk?m.pk.split(','):[];p.ghost=p.perks.includes('ghost');p.cold=p.perks.includes('cold');p.silent=p.perks.includes('silence')}
  if(m.L>p.L){p.L=m.L;if(p.dead||NET.host){p.dead=false;p.hp=100;p.snaps=[];p.prot=MODE.snd?0:T+SPAWN_PROT}}if(m.sh&&m.sh.length)p.prot=0;if(!p.dead)pushSnap(p,m.s);playShots(m.sh)}
function netBotState(m){for(const b of m.b){const p=byNid(b[0]);if(!p)continue;const dead=!!b[8];if(p.dead&&!dead){p.snaps=[];p.prot=MODE.snd?0:T+SPAWN_PROT}p.dead=dead;if(!dead){p.hp=100;pushSnap(p,b.slice(1))}}playShots(m.sh)}
/* render remote players ~110 ms in the past, blending between the two snapshots around that time */
function interp(p){const S2=p.snaps;if(!S2.length)return;const rt=performance.now()-110;let a=S2[0],b=S2[S2.length-1];
  for(let i=S2.length-1;i>0;i--)if(S2[i-1].t<=rt){a=S2[i-1];b=S2[i];break}
  const k=b.t>a.t?cl((rt-a.t)/(b.t-a.t),0,1.2):1,ox2=p.x,oz=p.z;p.x=a.x+(b.x-a.x)*k;p.y=a.y+(b.y-a.y)*k;p.z=a.z+(b.z-a.z)*k;p.yaw=a.yaw+wrapA(b.yaw-a.yaw)*k;p.pitch=a.pitch+(b.pitch-a.pitch)*k;
  const fd=1/60;p.vx=lerp(p.vx,(p.x-ox2)/fd,.3);p.vz=lerp(p.vz,(p.z-oz)/fd,.3);p.ground=true}
/* ---------- host authority ---------- */
function hostHit(m){const q=byNid(m.v),from=byNid(m.k);if(!q||!from||q.dead||from.dead&&!m.nade)return;KILL_MELEE=!!m.ml;damage(q,Math.min(+m.d||0,300),from,!!m.hs,true);KILL_MELEE=false}
function hostAct(m){const p=byNid(m.i),B=snd.bomb;if(!p||p.dead||!MODE.snd||snd.phase!=='live'||!B)return;
  if(m.k==='plant'&&!B.planted&&B.carrier===p){const st=SITES.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.r+1.5);if(st)sndDoPlant(p,st)}
  else if(m.k==='defuse'&&B.planted&&p.team!==snd.att&&Math.hypot(p.x-B.x,p.z-B.z)<2.6){if(p===me||true)scoreDefuse(p);sndEnd(1-snd.att,'The bomb was defused')}}
function pop2(p,t){if(p===me)pop(t,'#4fa3ff')}
function gameState(){const B=snd.bomb;return{ts:tScore,mt:r1(matchT),kd:players.map(p=>[p.nid,p.k,p.d,p.htime||0,p.isBot?null:p===me?0:(performance.now()-(p.lastMsg||0)>2500?-1:(p.ping|0)),p.score||0,MODE.gun?p.gg||0:undefined]),
  h:MODE===MODES.hp?[hill.i,r1(hill.t),hill.state]:undefined,
  s:MODE.snd?{r:snd.round,a:snd.att,ph:snd.phase,t:r1(snd.t),tg:snd.target,b:B?[B.carrier?B.carrier.nid:null,r2(B.x),r2(B.y),r2(B.z),B.planted?1:0,B.site?SITES.indexOf(B.site):-1,r1(B.timer)]:null}:undefined}}
function applyGame(g){if(!g)return;tScore=g.ts.slice();matchT=g.mt;for(const[n,k,d,ht,pg,sc,gg]of g.kd){const p=byNid(n);if(p){ggSync(p,gg);p.k=k;p.d=d;p.htime=ht;if(p!==me){p.ping=pg;if(sc!=null&&!p.remote||p.isBot)p.score=sc}}}
  if(g.h){const[i,t,st]=g.h;if(i!==hill.i&&state==='play'){msg('HARDPOINT MOVED',HILLS[i].n,2.2,true);sfx('swap')}if(st!==hill.state&&inHill(me,HILLS[i])){if(st==='contested')pop('CONTESTED','#ffb02e');else if((st==='ours'&&me.team===0)||(st==='theirs'&&me.team===1))pop('HARDPOINT SECURED','#4fa3ff')}hill.i=i;hill.t=t;hill.state=st}
  if(g.s){const s=g.s;snd.round=s.r;snd.att=s.a;snd.phase=s.ph;snd.t=s.t;snd.target=s.tg;if(s.b){const[c,x,y,z,pl,si,tm]=s.b,B=snd.bomb||(snd.bomb={});const wasPl=B.planted,carr=c?byNid(c):null;if(!wasPl&&pl&&B.carrier===me)scorePlant(me);
      if(B.carrier!==carr){if(carr===me)pop('YOU HAVE THE BOMB','#ffb02e');else if(!carr&&B.carrier&&!pl&&me.team===snd.att)pop('BOMB DROPPED','#ffb02e')}
      B.carrier=carr;if(!carr){B.x=x;B.y=y;B.z=z}B.planted=!!pl;B.site=si>=0?SITES[si]:null;B.timer=tm;B.defP=0;if(B.planted&&!wasPl){msg('BOMB PLANTED',`Site ${B.site.n}`,2.2,true);sfx('beep')}}}}
function netGameState(m){applyGame(m.g)}
/* hardpoint team ids: hill.state is from team 0's point of view ('ours' = Ravens) */
/* ---------- S&D client side ---------- */
function clientRound(m){snd.round=m.r;snd.att=m.a;snd.phase='freeze';snd.t=FREEZE_T;snd.target=m.tg;nades=[];picks=[];parts=[];tracers=[];
  for(const p of players){p.dead=true;p.plantP=0}applySpawns(m.sp);if(m.r===HALF+1)msg('SWITCHING SIDES','',2.2,true);
  msg(`ROUND ${m.r}`,me.team===snd.att?'ATTACK · plant the bomb at A or B':'DEFEND · protect sites A and B',FREEZE_T,true);magKey='';matchT=ROUND_T}
function clientRoundEnd(m){if(m.why&&m.why.includes('defused')&&me&&!me.dead&&me.team!==snd.att&&snd.bomb&&Math.hypot(me.x-snd.bomb.x,me.z-snd.bomb.z)<2.8)scoreDefuse(me);snd.phase='post';const mine=m.w===me.team;tScore=m.ts;msg(mine?'ROUND WON':'ROUND LOST',m.why,4,false);sfx(mine?'kill':'hurt');if(m.boom)sndBoomFx()}
/* plant / defuse progress for your own player on a client; the host confirms */
function sndLocal(dt){const B=snd.bomb;if(!B||me.dead||snd.phase!=='live'){if(me)me.plantP=0;return}const act=K('act')&&me.ground;
  if(!B.planted&&B.carrier===me&&act&&SITES.find(s=>Math.hypot(me.x-s.x,me.z-s.z)<s.r&&Math.abs(me.y-s.y)<1.5)){me.plantP+=dt;if(me.plantP>=PLANT_T){me.plantP=0;netSend({t:'act',i:me.nid,k:'plant'})}}
  else if(B.planted&&me.team!==snd.att&&act&&Math.hypot(me.x-B.x,me.z-B.z)<1.7){me.plantP+=dt;if(me.plantP>=DEFUSE_T){me.plantP=0;pop('+50  DEFUSE','#4fa3ff');netSend({t:'act',i:me.nid,k:'defuse'})}}
  else me.plantP=0;
  if(B.planted){B.beep=(B.beep||0)-dt;if(B.beep<=0){B.beep=B.timer>20?1:B.timer>8?.5:.22;sfx('beep',null,Math.hypot(B.x-camE[0],B.z-camE[2]))}B.timer-=dt}}
function pushNote(t){feed.unshift({w:'',k:t,v:'',hs:false,me:false,t:5,kc:'#cdbfae',vc:''});feed=feed.slice(0,5);renderFeed()}
