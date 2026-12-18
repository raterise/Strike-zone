/* ================= ONLINE LOBBY: one screen for host and guests =================
   Ravens on the left, Vultures on the right, the vote in the middle. Everyone votes on a mode and a map from three
   choices each; the host can reroll the choices or switch to HOST PICKS and choose from every mode and map.
   Players pick their own team (6 a side). Guests send their picks to the host ({t:'lsel'}); the host keeps the
   lobby state in NET.lobby and sends it to everyone with the usual {t:'lobby'} message. */
const OL_MODES=['tdm','hp','snd','ctf','ffa','gun'];
const OL_PICK=['tdm','hp','snd','ctf','ffa','gun','gf'];
const OL_NM=m=>(typeof MODE_NM!=='undefined'&&MODE_NM[m])||(MODES[m]&&MODES[m].n)||String(m).toUpperCase();
const OL_SUB={tdm:'Team vs team',hp:'Hold the moving zone',snd:'One life · bomb sites',ctf:'Take their flag home',ffa:'Everyone alone',gun:'A kill moves you up',gf:'2v2 · one life'};
const OL_TEAMMAX=6;
const olImg=id=>`<img src="tex/thumb_${id}.jpg" alt="" onerror="this.onerror=null;this.src=mapImgs['${id}']||''">`;
const olMaps=()=>Object.keys(MAPS).filter(k=>!MAPS[k].local);
const olCtf=id=>typeof ctfOk!=='function'||ctfOk(id);
function olShuf(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function olIds(){return lobbyPlayers().map(p=>p.id)}
/* host: three new modes and three new maps; votes start again */
function olDeal(L){const prev=L.opts||{modes:[],maps:[]};
  const pickN=(all,old)=>{const fresh=olShuf(all.filter(x=>!old.includes(x)));return fresh.concat(olShuf(old)).slice(0,3)};
  const modes=pickN(OL_MODES,prev.modes),maps=pickN(olMaps(),prev.maps);
  if(modes.includes('ctf')&&!maps.some(olCtf)){const c=olShuf(olMaps().filter(olCtf));if(c.length)maps[2]=c[0]}
  L.opts={modes,maps};L.votes={};L.pick=0;olResolve(L)}
function olTally(L,k){const c={};for(const[id,v]of Object.entries(L.votes||{}))if(v&&v[k]&&olIds().includes(id))c[v[k]]=(c[v[k]]||0)+1;return c}
/* the leading choice wins; a tie goes to the one listed first */
function olResolve(L){if(L.pick||!L.opts)return;const best=(arr,c)=>arr.reduce((a,b)=>(c[b]||0)>(c[a]||0)?b:a,arr[0]);
  L.mode=best(L.opts.modes,olTally(L,'m'));let maps=L.opts.maps;
  if(L.mode==='ctf'){const ok=maps.filter(olCtf);maps=ok.length?ok:olMaps().filter(olCtf)}
  L.map=best(maps,olTally(L,'p'))}
/* host: every player has a team (newcomers go to the smaller side); people who left are forgotten */
function olEnsure(){const L=NET.lobby;L.teams=L.teams||{};L.ready=L.ready||{};L.votes=L.votes||{};
  const ids=olIds();for(const o of[L.teams,L.ready,L.votes])for(const k of Object.keys(o))if(!ids.includes(k))delete o[k];
  for(const id of ids)if(L.teams[id]!==0&&L.teams[id]!==1){const n0=ids.filter(i=>L.teams[i]===0).length,n1=ids.filter(i=>L.teams[i]===1).length;L.teams[id]=n0<=n1?0:1}
  olResolve(L)}
/* host: apply one player's pick */
function olApply(id,k,v){const L=NET.lobby;olEnsure();
  if(k==='m'||k==='p'){if(L.pick||!L.opts)return;const ok=k==='m'?L.opts.modes:L.opts.maps;if(!ok.includes(v))return;L.votes[id]=Object.assign({},L.votes[id],{[k]:v})}
  else if(k==='team'){v=v?1:0;if(olIds().filter(i=>i!==id&&L.teams[i]===v).length>=OL_TEAMMAX)return;L.teams[id]=v}
  else if(k==='ready')L.ready[id]=v?1:0;
  else return;
  olResolve(L);hostLobbySync()}
function olSend(k,v){if(!NET.on)return;if(k==='ready')netSend({t:'gfready',on:v?1:0});/* Gunfight's referee keeps its own ready list */
  if(NET.host)olApply(NET.id,k,v);else netSend({t:'lsel',i:NET.id,k,v})}
/* host-only controls */
function olHost(a,v){if(!NET.host)return;const L=NET.lobby;olEnsure();
  if(a==='deal')olDeal(L);
  else if(a==='setpick'){if(!!+v===!!L.pick)return;a='pick'}
  if(a==='pick'){L.pick=L.pick?0:1;if(!L.pick)olResolve(L);else if(!OL_PICK.includes(L.mode))L.mode='tdm'}
  else if(a==='pmode'&&L.pick&&OL_PICK.includes(v)){L.mode=v;if(v==='ctf'&&!olCtf(L.map))L.map=olMaps().filter(olCtf)[0]||L.map}
  else if(a==='pmap'&&L.pick&&MAPS[v]&&!(L.mode==='ctf'&&!olCtf(v)))L.map=v;
  else if(a==='fill')L.fill=+v;
  else if(a==='diff')L.diff=v;
  else if(a==='move'){const[id,t]=String(v).split('|'),tm=+t?1:0;if(!olIds().includes(id)||L.teams[id]===tm)return;
    if(olIds().filter(i=>i!==id&&L.teams[i]===tm).length>=OL_TEAMMAX){lobbyMsg((TEAMS[tm].n||'That team')+' is full');return}L.teams[id]=tm}
  S.mode=L.mode;S.map=L.map;S.fill=L.fill;S.diff=L.diff;save();hostLobbySync()}

/* ---------- networking hooks ---------- */
{const _nr=netRecv;netRecv=function(m){if(m&&m.t==='lsel'){if(NET.host&&!NET.inMatch&&m.i&&NET.peers[m.i])olApply(m.i,m.k,m.v);return}
  _nr(m);if(m&&(m.t==='welcome'||m.t==='join'||m.t==='leave'||m.t==='lobby')&&!NET.inMatch)olRender()}}
{const _hs=hostLobbySync;hostLobbySync=function(){if(NET.host)olEnsure();return _hs.apply(this,arguments)}}
{const _rl=renderLobby;renderLobby=function(){olRender();return _rl.apply(this,arguments)}}
{const _lm=lobbyMsg;lobbyMsg=function(t){_lm(t);const e=$('olMsg');if(e)e.textContent=t||''}}
/* the main menu no longer doubles as the host's lobby */
roomSync=function(){};
showRoomMenu=function(){olShow()};
_showLobbyPlain=function(){olShow()};
{const _sl=showLobby;showLobby=function(){if((NET.on||NET.creating)&&!NET.inMatch)return olShow();olHide();return _sl.apply(this,arguments)}}
/* teams: people play on the side they picked; bots fill the smaller side */
{const _br=buildRoster;buildRoster=function(){const L=NET.lobby,mode=MODES[L.mode];if(!mode||!mode.team)return _br.apply(this,arguments);
  const T=L.teams||{},hs=lobbyPlayers(),R=[],prims=PRIMS.slice().sort(()=>Math.random()-.5),cnt=t=>R.filter(r=>r.tm===t).length;
  for(const h of hs){let t=T[h.id];if(t!==0&&t!==1)t=cnt(0)<=cnt(1)?0:1;R.push({n:h.id,nm:h.name,tm:t,b:0})}
  const total=Math.max(hs.length,L.fill||0);let bi=0;while(R.length<total){R.push({n:'b'+bi,nm:NAMES[bi%NAMES.length],tm:cnt(0)<=cnt(1)?0:1,b:1,pr:prims[bi%prims.length]});bi++}
  return R}}
{const _so=startOnline;startOnline=function(){olHide();return _so.apply(this,arguments)}}
if(typeof gfGo==='function'){const _g=gfGo;gfGo=function(){olHide();return _g.apply(this,arguments)}}
/* after a match the host deals a fresh vote and everyone un-readies */
{const _hst=hostStart;hostStart=function(){if(NET.host){const L=NET.lobby;olEnsure();L.after=1}return _hst.apply(this,arguments)}}

/* ---------- the screen ---------- */
const OL_CSS=`#olb{position:fixed;inset:0;z-index:6;background:#080c11;color:#e6edf3;font-family:Inter,Arial,sans-serif;display:flex;flex-direction:column;gap:18px;padding:clamp(16px,3vh,32px) clamp(16px,3vw,44px);overflow:auto;box-sizing:border-box}
#olb[hidden]{display:none}#olb *{box-sizing:border-box}
#olb button{font-family:'Chakra Petch',Arial,sans-serif;cursor:pointer;border-radius:0}
#olb button:disabled{cursor:default}
.olh{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.olh h1{margin:0;font:700 clamp(30px,3.4vw,46px)/1 'Chakra Petch',Arial,sans-serif;letter-spacing:1px}
.olh .olt{display:flex;align-items:baseline;gap:18px;flex-wrap:wrap}.olh small{font:600 14px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;color:#8a9bab}.olh small b{color:#4fd6e8;font-size:18px;letter-spacing:3px}
.olbtn{padding:10px 16px;background:transparent;border:1px solid #2a3a48;color:#e6edf3;font-weight:600;font-size:14px;letter-spacing:1px}.olbtn:hover:not(:disabled){border-color:#4fd6e8}
.olbtn.red{border-color:rgba(255,90,70,.5);color:#ff8a7d}.olbtn.on{background:#12303a;border-color:#4fd6e8}
.olg{display:grid;grid-template-columns:minmax(220px,320px) minmax(0,1fr) minmax(220px,320px);gap:18px;flex:1 0 auto}
@media (max-width:980px){.olg{grid-template-columns:1fr 1fr}.olv{grid-column:1/-1;order:-1}}
.olteam{--tc:#4fa3ff;border:1px solid color-mix(in srgb,var(--tc) 40%,transparent);background:color-mix(in srgb,var(--tc) 6%,#0b1118);padding:14px;display:flex;flex-direction:column;gap:7px;min-height:0}
.olteam h2{margin:0;font:700 30px/1 'Chakra Petch',Arial,sans-serif;color:var(--tc);display:flex;justify-content:space-between;align-items:baseline}.olteam h2 span{font-size:14px;color:#8a9bab;font-weight:600}
.olteam.off{opacity:.55}
.olp{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 11px;background:rgba(255,255,255,.04);font-weight:600;font-size:16px;min-height:40px}
.olp.me{background:color-mix(in srgb,var(--tc) 22%,transparent)}.olp em{font-style:normal;font:600 11px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px;color:#4fd6e8;margin-left:6px}
.olp i{font-style:normal;font:600 12px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px;color:#8a9bab}.olp i.r{color:#7fd47a}
.olp.drag{cursor:grab}.olp.dragging{opacity:.4}.olteam.over{outline:2px dashed var(--tc);outline-offset:-2px}
.olsw{order:3;margin-left:4px;width:28px;height:28px;padding:0;background:transparent;border:1px solid #2a3a48;color:#9fb0c0;font-size:15px;line-height:1}.olsw:hover{border-color:#4fd6e8;color:#e6edf3}
.olp>span{flex:1}.olp>i{order:2}
.olp.bot{background:transparent;border:1px dashed #2a3a48;color:#8a9bab;font-weight:500;font-size:14px}
.olp.open{background:transparent;border:1px dashed #1f2c38;color:#5d6d7c;font-weight:500;font-size:14px}
.oljoin{margin-top:auto;padding:12px;border:1px solid var(--tc);background:var(--tc);color:#071018;font-weight:700;font-size:15px;letter-spacing:1px}
.oljoin:disabled{background:transparent;color:var(--tc)}
.olnote{font-size:13px;color:#8a9bab;margin:2px 0 0}
.olv{background:#0b1118;border:1px solid #1f2c38;padding:16px 18px;display:flex;flex-direction:column;gap:12px;min-width:0}
.ollab{display:flex;justify-content:space-between;align-items:baseline;font:600 13px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;color:#8a9bab;margin:0}.ollab b{color:#4fd6e8;letter-spacing:1px}
.olms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.olms.all{grid-template-columns:repeat(4,minmax(0,1fr))}.olms.all .olm{min-height:0;padding:9px 12px}.olms.all .olm span{display:none}
.olm{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:11px 40px 11px 12px;background:#0f1a22;border:1px solid #1f2c38;color:#e6edf3;text-align:left;position:relative;min-height:62px}
.olm b{font-size:17px;letter-spacing:.5px;line-height:1.1}.olm span{font:500 12px Inter,Arial,sans-serif;color:#8a9bab}
.olm .n{position:absolute;right:10px;top:9px;font:700 18px 'Chakra Petch',Arial,sans-serif;color:#e6edf3}
.olm.lead{border-color:#4fd6e8}.olm.mine{background:#12303a}.olm.mine:after{content:'YOUR VOTE';position:absolute;right:10px;bottom:8px;font:600 10px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px;color:#4fd6e8}
.olm:disabled{opacity:.4}.olm.sel{background:#12303a;border-color:#4fd6e8}
.olmaps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.olmaps.all{grid-template-columns:repeat(4,minmax(0,1fr))}
.olmap{padding:0;background:#0f1a22;border:1px solid #1f2c38;color:#e6edf3;text-align:left;display:flex;flex-direction:column;position:relative;overflow:hidden}
.olmap img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;background:#0a0e13}.olmaps.all .olmap img{aspect-ratio:16/7}.olmaps.all .olmap .t{font-size:14px;padding:6px 9px}
.olmap .t{display:flex;justify-content:space-between;align-items:baseline;padding:8px 10px 4px;font-weight:700;font-size:16px;letter-spacing:.5px}.olmap .t .n{font-size:18px}
.olmap .bar{height:4px;margin:0 10px 9px;background:#1f2c38}.olmap .bar i{display:block;height:4px;background:#4fd6e8}
.olmap.lead{border-color:#4fd6e8}.olmap.mine .t b:after{content:' · YOUR VOTE';font-size:10px;color:#4fd6e8;letter-spacing:1px}
.olmap:disabled{opacity:.35}.olm.sel:disabled,.olmap.sel:disabled{opacity:1}.olmap.bad{opacity:.45}.olmap .nf{position:absolute;left:8px;top:8px;background:#071018;color:#ff8a7d;font:600 11px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px;padding:3px 7px}.olmap.sel{border-color:#4fd6e8;background:#12303a}
.olseg{display:grid;grid-template-columns:1fr 1fr;border:1px solid #2a3a48}.olseg button{padding:11px;background:transparent;border:0;color:#8a9bab;font-weight:700;font-size:14px;letter-spacing:1.5px}.olseg button[aria-pressed=true]{background:#12303a;color:#e6edf3;box-shadow:inset 0 -2px 0 #4fd6e8}.olseg button:disabled{cursor:default}.olseg button:not([aria-pressed=true]):not(:disabled):hover{color:#e6edf3}
.olhost{margin-top:auto;border-top:1px solid #1f2c38;padding-top:12px;display:flex;flex-direction:column;gap:9px}
.olrow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.olrow>span{font:600 12px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;color:#8a9bab;min-width:92px}
.olrow .chip{border-radius:0;background:transparent;border:1px solid #2a3a48;color:#9fb0c0;font:600 13px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px;padding:6px 11px;min-height:34px}
.olrow .chip[aria-pressed=true]{background:#12303a;border-color:#4fd6e8;color:#e6edf3}
.olrules{font-size:12px;color:#8a9bab;line-height:1.5}
.olf{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.olnext{font-size:16px;color:#c9d4de}.olnext b{color:#4fd6e8}
.olgo{padding:14px 34px;background:#4fd6e8;border:0;color:#071018;font-weight:700;font-size:16px;letter-spacing:1.5px}.olgo:disabled{background:#1f2c38;color:#8a9bab}
.olrd{padding:13px 24px;background:transparent;border:1px solid #7fd47a;color:#7fd47a;font-weight:700;font-size:15px;letter-spacing:1px}.olrd.on{background:#7fd47a;color:#071018}
#olMsg{color:#ff8a7a;min-height:1em;margin:0;font-size:14px}`;
function olEl(){let el=$('olb');if(el)return el;const st=document.createElement('style');st.textContent=OL_CSS;document.head.appendChild(st);
  el=document.createElement('section');el.id='olb';el.hidden=true;document.body.appendChild(el);el.onclick=olClick;
  /* host: drag a name onto the other team */
  let dragId=null;
  el.addEventListener('dragstart',e=>{const r=e.target.closest&&e.target.closest('.olp.drag');if(!r||!NET.host)return;dragId=r.dataset.id;r.classList.add('dragging');e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',dragId)}catch(_){}});
  el.addEventListener('dragend',()=>{dragId=null;el.querySelectorAll('.dragging,.over').forEach(x=>x.classList.remove('dragging','over'))});
  el.addEventListener('dragover',e=>{const s=dragId&&e.target.closest('.olteam[data-t]');if(!s)return;e.preventDefault();el.querySelectorAll('.olteam.over').forEach(x=>x!==s&&x.classList.remove('over'));s.classList.add('over')});
  el.addEventListener('drop',e=>{const s=dragId&&e.target.closest('.olteam[data-t]');if(!s)return;e.preventDefault();const id=dragId;dragId=null;sfx('swap');olHost('move',id+'|'+s.dataset.t)});
  return el}
function olShow(){const el=olEl();for(const id of['menu','lobby','over','onM','setM','hud','loadout'])if($(id))$(id).hidden=true;
  state='lobby';try{document.exitPointerLock()}catch(e){}document.body.classList.remove('inroom');
  if(NET.host){const L=NET.lobby;if(L.after){L.after=0;olDeal(L);L.ready={}}if(!L.opts){L.mode=S.mode&&OL_PICK.includes(S.mode)?S.mode:L.mode;L.fill=S.fill==null?L.fill:S.fill;L.diff=S.diff||L.diff;olDeal(L)}hostLobbySync()}
  el.hidden=false;olRender()}
function olHide(){const el=$('olb');if(el)el.hidden=true}
const olOn=()=>{const el=$('olb');return el&&!el.hidden};
function olClick(e){const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,v=b.dataset.v;sfx('swap');
  if(a==='copy'){const u=location.origin+location.pathname+'#room='+NET.code;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>{b.textContent='COPIED';setTimeout(()=>{b.textContent='COPY INVITE'},1500)},()=>prompt('Invite link',u));return}
  if(a==='leave'){netLeave();olHide();state='menu';$('menu').hidden=false;if(typeof goStep==='function')goStep(0);else renderMenu();return}
  if(a==='team')return olSend('team',+v);
  if(a==='m'||a==='p')return olSend(a,v);
  if(a==='ready'){const L=NET.lobby;return olSend('ready',(L.ready&&L.ready[NET.id])?0:1)}
  if(a==='start'){if(NET.host){hostStart()}return}
  olHost(a,v)}
function olRender(){const el=$('olb');if(!el||el.hidden)return;const L=NET.lobby||{},host=NET.host,ps=lobbyPlayers(),T=L.teams||{},R=L.ready||{},V=L.votes||{};
  const mine=V[NET.id]||{},myT=T[NET.id],mode=MODES[L.mode],team=!!(mode&&mode.team)&&L.mode!=='gf';
  const tm=t=>ps.filter(p=>T[p.id]===t);
  /* the bots the host will add, split the way buildRoster splits them */
  const humans=[tm(0).length,tm(1).length],bots=[0,0];let left=Math.max(0,(L.fill||0)-ps.length);if(team)while(left-->0){const t=humans[0]+bots[0]<=humans[1]+bots[1]?0:1;bots[t]++}
  const col=t=>{const list=tm(t),full=list.length>=OL_TEAMMAX,isMe=myT===t,TN=TEAMS[t];
    const rows=list.map(p=>`<div class="olp ${p.me?'me':''} ${host?'drag':''}" data-id="${esc(p.id)}" ${host?'draggable="true"':''}>${host?`<button class="olsw" data-a="move" data-v="${esc(p.id)}|${1-t}" title="Move to ${TEAMS[1-t].n}" aria-label="Move ${esc(p.name)} to ${TEAMS[1-t].n}">${t?'‹':'›'}</button>`:''}<span>${esc(p.name)}${p.id===NET.hostId?'<em>HOST</em>':''}${p.me?'<em>YOU</em>':''}</span><i class="${R[p.id]?'r':''}">${R[p.id]||p.id===NET.hostId?'READY':'NOT READY'}</i></div>`);
    for(let i=0;i<bots[t];i++)rows.push(`<div class="olp bot">Bot</div>`);
    while(rows.length<OL_TEAMMAX)rows.push(`<div class="olp open">Open</div>`);
    return `<section class="olteam ${team?'':'off'}" data-t="${t}" style="--tc:${TN.css}"><h2>${TN.n}<span>${list.length+bots[t]} / ${OL_TEAMMAX}</span></h2>${rows.slice(0,OL_TEAMMAX).join('')}
      ${team?'':`<p class="olnote">${L.mode==='gf'?'Gunfight sets its own 2v2 teams.':'Free for all: teams are ignored this match.'}</p>`}
      <button class="oljoin" data-a="team" data-v="${t}" ${isMe||full&&!isMe?'disabled':''}>${isMe?`YOU'RE ON ${TN.n}`:full?`${TN.n} IS FULL`:`JOIN ${TN.n}`}</button></section>`};
  const mt=olTally(L,'m'),pt=olTally(L,'p'),nv=Object.values(V).filter(v=>v&&v.p).length||1;
  let modes,maps;
  if(L.pick){modes=`<div class="olms all">${OL_PICK.map(m=>`<button class="olm ${L.mode===m?'sel':''}" data-a="pmode" data-v="${m}" ${host?'':'disabled'}><b>${OL_NM(m)}</b><span>${OL_SUB[m]||''}</span></button>`).join('')}</div>`;
    maps=`<div class="olmaps all">${olMaps().map(id=>{const bad=L.mode==='ctf'&&!olCtf(id);return `<button class="olmap ${L.map===id?'sel':''}" data-a="pmap" data-v="${id}" ${host&&!bad&&L.mode!=='gf'?'':'disabled'}>${olImg(id)}<span class="t"><b>${MAPS[id].n}</b></span></button>`}).join('')}</div>`}
  else if(L.opts){modes=`<div class="olms">${L.opts.modes.map(m=>`<button class="olm ${L.mode===m?'lead':''} ${mine.m===m?'mine':''}" data-a="m" data-v="${m}"><b>${OL_NM(m)}</b><span>${OL_SUB[m]||''}</span><span class="n">${mt[m]||0}</span></button>`).join('')}</div>`;
    maps=`<div class="olmaps">${L.opts.maps.map(id=>{const c=pt[id]||0,bad=L.mode==='ctf'&&!olCtf(id);return `<button class="olmap ${L.map===id?'lead':''} ${mine.p===id?'mine':''} ${bad?'bad':''}" data-a="p" data-v="${id}" ${bad?'title="No flags on this map"':''}>${olImg(id)}${bad?'<span class="nf">NO FLAGS</span>':''}<span class="t"><b>${MAPS[id]?MAPS[id].n:id}</b><span class="n">${c}</span></span><span class="bar"><i style="width:${Math.round(100*c/nv)}%"></i></span></button>`}).join('')}</div>`}
  else{modes=maps='<p class="olnote">Waiting for the host…</p>'}
  const chip=(a,arr,cur)=>arr.map(([v,t])=>`<button class="chip" data-a="${a}" data-v="${v}" aria-pressed="${cur==v}">${t}</button>`).join('');
  const rules=(typeof MCFG!=='undefined'&&MCFG[L.mode])?(()=>{const c=Object.assign(cfgOf(L.mode),L.cfg&&!host?L.cfg:{});return MCFG[L.mode].map(r=>`${r.n} ${cfgVal(r,c[r.k])}`).join(' · ')})():'';
  const hostBox=host?`<div class="olrow"><span>BOTS</span>${chip('fill',[[0,'None'],[6,'Fill to 6'],[8,'Fill to 8'],[10,'Fill to 10'],[12,'Fill to 12']],L.fill||0)}</div>
      <div class="olrow"><span>DIFFICULTY</span>${chip('diff',[['easy','Easy'],['normal','Normal'],['hard','Hard'],['mixed','Mixed']],L.diff)}</div>
      ${L.pick?'':'<div class="olrow"><span>VOTE</span><button class="olbtn" data-a="deal">NEW OPTIONS</button></div>'}`
    :`<div class="olrow"><span>HOST SETTINGS</span><b style="font-weight:600;font-size:14px">${L.fill?'Bots fill to '+L.fill:'No bots'} · ${String(L.diff||'normal').replace(/^./,c=>c.toUpperCase())}</b></div>`;
  const nReady=ps.filter(p=>R[p.id]||p.id===NET.hostId).length,meReady=!!R[NET.id];
  const mapN=L.mode==='gf'?(typeof GFR!=='undefined'&&typeof GF!=='undefined'&&GFR.MAPS[GF.map]?GFR.MAPS[GF.map].n:'SALTWORKS'):(MAPS[L.map]?MAPS[L.map].n:'');
  el.innerHTML=`<div class="olh"><div class="olt"><h1>ONLINE LOBBY</h1><small>CODE <b>${esc(NET.code||'----')}</b> · ${ps.length} / 12 PLAYERS</small></div>
      <div class="olrow"><button class="olbtn" data-a="copy">COPY INVITE</button><button class="olbtn red" data-a="leave">LEAVE</button></div></div>
    <div class="olg">${col(0)}
      <section class="olv"><div class="olseg" role="group" aria-label="How the match is chosen"><button data-a="setpick" data-v="0" aria-pressed="${!L.pick}" ${host?'':'disabled'}>PLAYERS VOTE</button><button data-a="setpick" data-v="1" aria-pressed="${!!L.pick}" ${host?'':'disabled'}>HOST CHOOSES</button></div>
        <p class="ollab">${L.pick?'MODE':'VOTE · MODE'}<b>${L.pick?(host?'Pick any mode':'The host is choosing'):'Most votes wins · ties go left'}</b></p>${modes}
        <p class="ollab">${L.pick?'MAP':'VOTE · MAP'}${L.mode==='gf'?'<b>Gunfight has its own map</b>':''}</p>${maps}
        <div class="olhost">${hostBox}${rules?`<div class="olrules">${rules}</div>`:''}</div></section>
      ${col(1)}</div>
    <p id="olMsg"></p>
    <div class="olf">${host?`<span class="olnext">You're the host · everyone picks a class once the match loads</span>`:`<button class="olrd ${meReady?'on':''}" data-a="ready">${meReady?'✓ READY':'READY UP'}</button>`}
      <span class="olnext">Next: <b>${OL_NM(L.mode)}</b> on <b>${mapN}</b> · ${nReady} of ${ps.length} ready</span>
      ${host?`<button class="olgo" data-a="start">START MATCH</button>`:`<span class="olnext">${NET.on?'Waiting for the host to start…':'Connecting…'}</span>`}</div>`;
  const m=$('lbMsg');if(m&&m.textContent)$('olMsg').textContent=m.textContent}
