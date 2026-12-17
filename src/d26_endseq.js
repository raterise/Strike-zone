/* ================= End of match =================
   The match no longer cuts to the results the instant it's decided. The final shot plays out in slow motion, then
   everyone watches the final killcam (from the killer's view, even if that's you), then the best moment of the match,
   then the results: team split, MVP and awards, and your own summary. Click or SPACE skips a replay.
   Stats tracked here: headshots, best streak, longest kill, objective plays, kills per weapon, streaks called, and
   your accuracy. Online, the host sends the end of the match to everyone and each client plays its own replays from
   its own recording. */
const ES={on:false,ph:null,t:0,done:false,last:null,fk:null,hl:null,pend:null,chains:new Map(),best0:0};
const stOf=p=>p.st||(p.st={hs:0,bs:0,obj:0,lng:0,shots:0,hits:0,wk:{},sk:[]});
function esReset(){Object.assign(ES,{on:false,ph:null,t:0,done:false,last:null,fk:null,hl:null,pend:null,chains:new Map()});$('esBan').hidden=true}
{const sm=startMatch;startMatch=function(){esReset();const r=sm.apply(this,arguments);for(const p of players)p.st=null;return r}}
if(typeof startOnline==='function'){const so=startOnline;startOnline=function(){esReset();const r=so.apply(this,arguments);for(const p of players)p.st=null;return r}}
if(typeof clientStart==='function'){const cs=clientStart;clientStart=function(){esReset();const r=cs.apply(this,arguments);for(const p of players)p.st=null;return r}}

/* ---------- stats ---------- */
{const kf=killFx;killFx=function(q,from,hs){const sk=STREAK_DMG,ok=from&&from!==q,d=ok?Math.hypot(from.x-q.x,from.y-q.y,from.z-q.z):0,wid=ok&&!sk&&from.w?curW(from).id:null;
  const r=kf.apply(this,arguments);
  if(ok&&state==='play'&&!ES.on){const s=stOf(from);if(hs)s.hs++;s.bs=Math.max(s.bs,from.ks||0);if(!sk){s.lng=Math.max(s.lng,d);if(wid)s.wk[wid]=(s.wk[wid]||0)+1}
    ES.last={by:from,q,t:T,sk:!!sk,wid};if(!sk)hlKill(from,q,hs,d)}
  return r}}
{const f0=fire;fire=function(p){const h0=hitT,ok=f0.apply(this,arguments);if(ok&&p===me&&state==='play'){const s=stOf(me);s.shots++;if(hitT===.18&&h0!==.18)s.hits++}return ok}}
{const a0=activate;activate=function(p,id){const r=a0.apply(this,arguments);if(r&&p&&state==='play')stOf(p).sk.push(id);return r}}
{const sp=scorePlant;scorePlant=function(p){stOf(p).obj++;return sp.apply(this,arguments)}}
{const sd=scoreDefuse;scoreDefuse=function(p){stOf(p).obj++;return sd.apply(this,arguments)}}
/* the host is the authority for everyone's stats online */
{const gs=gameState;gameState=function(){const g=gs.apply(this,arguments);g.st=players.map(p=>{const s=stOf(p);return[p.nid,s.hs,s.bs,s.obj,Math.round(s.lng)]});return g}}
{const ag=applyGame;applyGame=function(g){const r=ag.apply(this,arguments);if(g&&g.st)for(const[n,hs,bs,obj,lng]of g.st){const p=byNid(n);if(p){const s=stOf(p);s.hs=hs;s.bs=bs;s.obj=obj;s.lng=Math.max(s.lng,lng)}}return r}}

/* ---------- best moment: score kill chains (kills less than 4.5 s apart in one life) ---------- */
const HL_N=['','KILL','DOUBLE KILL','TRIPLE KILL','QUAD KILL','PENTA KILL'];
function hlKill(p,q,hs,d){let c=ES.chains.get(p);if(!c||T-c.lt>4.5||c.L!==p.L){c={p,L:p.L,t0:T,lt:T,n:0,hs:0,long:0,col:0,clutch:0,sc:0};ES.chains.set(p,c)}
  if(c.n&&T-c.lt<.06)c.col++;c.n++;c.lt=T;if(hs)c.hs++;if(d>35)c.long=Math.max(c.long,d);
  if(MODE.snd&&alive(p.team).length===1)c.clutch++;
  c.sc=[0,10,26,46,70,100,140][Math.min(c.n,6)]+c.hs*3+(c.long?5:0)+c.col*10+c.clutch*7;
  const P=ES.pend;if(P&&P.c!==c&&P.c.sc>=c.sc)return;if(!ES.hl||c.sc>ES.hl.sc||ES.hl.c===c)ES.pend={c,at:T+1.4}}
function hlCapture(force){const P=ES.pend;if(!P||!force&&T<P.at)return;ES.pend=null;const c=P.c,t1=Math.min(T,c.lt+1.4),t0=Math.max(c.t0-3.2,t1-13);
  const fr=KC.buf.filter(f=>f.t>=t0&&f.t<=t1);if(fr.length<20)return;
  const tags=[];if(c.col)tags.push('COLLATERAL');if(c.hs)tags.push(c.hs>1?c.hs+' HEADSHOTS':'HEADSHOT');if(c.long)tags.push(`LONGSHOT ${Math.round(c.long)} M`);if(c.clutch&&c.n>1)tags.push('CLUTCH');
  ES.hl={c,sc:c.sc,p:c.p,frames:fr,label:(HL_N[c.n]||c.n+' KILLS'),tags}}
/* a longer recording than the death killcam needs, kept while a killcam plays too */
function kcRecord(){if(state!=='play'||ES.on&&ES.ph!=='slow')return;const fr={t:T,ps:players.map(p=>{const c=curW(p);return[p,p.x,p.y,p.z,p.yaw,p.pitch,p.crouch?1:0,c.id,p.dead?1:0,p.vx,p.vz,p.adsV||0,c.rl||0,p.sprint?1:0,c]}),tr:[]};
  for(const t of tracers)if(!t._rec){t._rec=1;fr.tr.push([t.a,t.b])}KC.buf.push(fr);while(KC.buf.length&&KC.buf[0].t<T-14)KC.buf.shift();hlCapture(false)}

/* ---------- the sequence ---------- */
{const em=endMatch;endMatch=function(){if(state!=='play')return;if(ES.done||window.__esSkip)return esFinish(em);if(ES.on)return;esStart(em)}}
function esStart(em){ES.on=true;ES.em=em;ES.t=0;ES.best0=S.best;kcEnd();mouse.l=mouse.r=false;
  if(NET.on&&NET.host)netSend({t:'endseq',g:gameState()});
  const L=ES.last;ES.fk=L&&!L.sk&&L.by&&T-L.t<7?L:null;ES.ph=ES.fk&&T-ES.fk.t<.8?'slow':'hold';
  const ban=$('esBan');ban.hidden=false;ban.classList.remove('go');void ban.offsetWidth;ban.classList.add('go');
  let t='MATCH OVER',s='';if(MODE.team){const w=tScore[0]>tScore[1]?0:tScore[1]>tScore[0]?1:-1;t=w<0?'DRAW':w===me.team?'VICTORY':'DEFEAT';s=`${TEAMS[0].n} ${tScore[0]} – ${tScore[1]} ${TEAMS[1].n}`}
  else{const top=players.slice().sort((a,b)=>(MODE.gun?(b.gg||0)-(a.gg||0):0)||b.k-a.k)[0];t=top===me?'VICTORY':'MATCH OVER';s=top?`${top===me?'You':top.name} won the match`:''}
  $('esT').textContent=t;$('esS').textContent=s;$('esBan').dataset.r=t==='VICTORY'?'w':t==='DEFEAT'?'l':''}
function esReplay(p,frames,title,line){if(!frames||frames.length<20||!p)return false;Object.assign(KC,{active:true,on:false,wait:.25,killer:p,frames,t0:frames[0].t,dur:frames[frames.length-1].t-frames[0].t,pt:0,lastShot:-1,es:{title,line}});return true}
function esTick(dt){ES.t+=dt;if(NET.on&&ES.ph!=="slow")netTick(dt);
  if(ES.ph==='slow'){update0(dt*.2);if(ES.t>1.6){ES.ph='hold';ES.t=.5}return}
  if(ES.ph==='hold'){if(ES.t>1.1){$('esBan').hidden=true;ES.ph='final';const f=ES.fk;ES.t=0;
      if(f){const fr=KC.buf.filter(x=>x.t>=f.t-4.6&&x.t<=f.t+1.1),wn=f.wid&&WEP[f.wid]?WEP[f.wid].n:'';
        if(!esReplay(f.by,fr,'FINAL KILLCAM',`<em>${esc(f.by.name)}</em> ▸ ${esc(f.q.name)}${wn?' · <i>'+wn+'</i>':''}`))ES.ph='best'}else ES.ph='best'}return}
  if(ES.ph==='final'){if(!KC.active||ES.t>14){kcEnd();ES.ph='best';ES.t=0;hlCapture(true);const h=ES.hl,f=ES.fk;
      /* skip the highlight when it's the very kill we just watched */
      const same=h&&f&&h.p===f.by&&h.c.n===1&&Math.abs(h.c.lt-f.t)<.01;
      if(!h||same||!esReplay(h.p,h.frames,'BEST MOMENT',`<em>${esc(h.p.name)}</em> · <span class="esl">${h.label}</span>${h.tags.length?' · '+h.tags.join(' · '):''}`))ES.ph='end'}return}
  if(ES.ph==='best'){if(!KC.active||ES.t>18){kcEnd();ES.ph='end'}return}
  if(ES.ph==='end')esFinish(ES.em)}
function esFinish(em){ES.on=false;ES.done=true;ES.ph=null;$('esBan').hidden=true;kcEnd();const best0=ES.best0||S.best;em();esResults(best0)}
const update0=update;update=function(dt){if(ES.on&&state==='play'){esTick(dt);return}return update0(dt)};
/* killcam overlay text for these replays */
{const kt=kcTick;kcTick=function(rdt){const was=KC.on;const r=kt.apply(this,arguments);const el=$('kc');
  if(KC.on&&!was){if(KC.es){$('kcTitle').textContent=KC.es.title;$('kcLine').innerHTML=KC.es.line;el.classList.add('es')}else{$('kcTitle').textContent='KILLCAM';el.classList.remove('es')}}return r}}
{const ke=kcEnd;kcEnd=function(){const r=ke.apply(this,arguments);if(KC.es){KC.es=null;$('kcLine').innerHTML='KILLED BY <em id="kcBy">—</em> · <i id="kcW"></i> <u id="kcHp"></u>';$('kc').classList.remove('es')}return r}}
/* online: the host's end of the match starts everyone's sequence */
{const nr=netRecv;netRecv=function(m){if(m&&m.t==='endseq'&&!NET.host&&NET.inMatch&&state==='play'&&(!m.to||m.to===NET.id)){if(m.g)applyGame(m.g);endMatch();return}return nr.apply(this,arguments)}}

/* ---------- results screen ---------- */
function esAwards(){const L=players.filter(p=>p.k||p.d||p.score),A=[];const top=(f,min)=>{let b=null,bv=-1;for(const p of L){const v=f(p);if(v>bv){bv=v;b=p}}return b&&bv>=min?[b,bv]:null};
  let w=null;if(MODE.team){const wt=tScore[0]>tScore[1]?0:tScore[1]>tScore[0]?1:-1;w=top(p=>(wt<0||p.team===wt?1:0)*1e6+(p.score||0)+p.k*10,0)}else w=top(p=>(MODE.gun?(p.gg||0)*1e4:0)+p.k*100-p.d,0);
  let x;
  if(x=top(p=>p.k,1))A.push({t:'MOST KILLS',p:x[0],v:x[1]+' kills',ic:'✕'});
  if(x=top(p=>stOf(p).hs,2))A.push({t:'SHARPSHOOTER',p:x[0],v:x[1]+' headshots',ic:'◎'});
  if(x=top(p=>stOf(p).bs,3))A.push({t:'UNSTOPPABLE',p:x[0],v:x[1]+' kill streak',ic:'▲'});
  if(MODE.snd&&(x=top(p=>stOf(p).obj,1)))A.push({t:'OBJECTIVE PLAYER',p:x[0],v:x[1]+(x[1]>1?' plants & defuses':' plant or defuse'),ic:'◆'});
  else if(MODE.ctf&&(x=top(p=>p.caps||0,1)))A.push({t:'OBJECTIVE PLAYER',p:x[0],v:x[1]+(x[1]>1?' flag captures':' flag capture'),ic:'◆'});
  else if(MODE===MODES.hp&&(x=top(p=>p.htime||0,10)))A.push({t:'OBJECTIVE PLAYER',p:x[0],v:x[1]+'s on the hardpoint',ic:'◆'});
  if(x=top(p=>stOf(p).lng,25))A.push({t:'LONG SHOT',p:x[0],v:Math.round(x[1])+' m kill',ic:'⟶'});
  if(MODE.team&&(x=top(p=>p.k>=3?100-p.d*10+p.k:-1,0)))A.push({t:'SURVIVOR',p:x[0],v:x[0].d+(x[0].d===1?' death':' deaths'),ic:'✚'});
  /* the MVP card already shows their kills */
  const mvp=w?w[0]:null;return{mvp,aw:A.filter(a=>!(a.t==='MOST KILLS'&&a.p===mvp)).slice(0,4)}}
function esResults(best0){const tc=p=>MODE.team?TEAMS[p.team].css:'var(--y)',kd=p=>(p.k/Math.max(1,p.d)).toFixed(2);
  const modeCol=MODE.gun?['LVL',p=>`${Math.min(p.gg||0,GG.length-1)+1}/${GG.length}`]:MODE===MODES.hp?['TIME',p=>(p.htime||0)+'s']:MODE.ctf?['CAPS',p=>p.caps||0]:MODE.snd?['OBJ',p=>stOf(p).obj]:null;
  const head=`<tr><th></th><th class="l">PLAYER</th><th>SCORE</th><th>K</th><th>D</th><th>K/D</th><th>HS</th>${modeCol?`<th>${modeCol[0]}</th>`:''}</tr>`;
  const row=(p,i)=>`<tr class="${p===me?'me':''}"><td class="pos">${i+1}</td><td class="l nm">${esc(p.name)}${p.bot?'':' <small>●</small>'}</td><td>${p.score||0}</td><td>${p.k}</td><td>${p.d}</td><td>${kd(p)}</td><td>${stOf(p).hs}</td>${modeCol?`<td>${modeCol[1](p)}</td>`:''}</tr>`;
  const sortP=a=>a.slice().sort((a,b)=>(MODE.gun?(b.gg||0)-(a.gg||0):0)||(b.score||0)-(a.score||0)||b.k-a.k||a.d-b.d);
  let tab;
  if(MODE.team){const wt=tScore[0]>tScore[1]?0:tScore[1]>tScore[0]?1:-1;
    tab=`<div class="osplit">${[0,1].map(t=>`<div class="oteam${wt===t?' win':wt<0?'':' lose'}" style="--tc:${TEAMS[t].css}"><div class="oth"><b>${TEAMS[t].n}</b><span>${wt===t?'WINNER':wt<0?'DRAW':''}</span><em>${tScore[t]}</em></div><table>${head}${sortP(players.filter(p=>p.team===t)).map(row).join('')}</table></div>`).join('')}</div>`}
  else tab=`<div class="oteam solo"><table>${head}${sortP(players).map(row).join('')}</table></div>`;
  $('oTable').innerHTML=tab;
  const{mvp,aw}=esAwards();
  $('oAwards').innerHTML=(mvp?`<div class="omvp" style="--tc:${tc(mvp)}"><small>MVP</small><b>${esc(mvp.name)}</b><span>${mvp.k} K · ${mvp.d} D · ${mvp.score||0} PTS</span></div>`:'')+
    aw.map(a=>`<div class="oaw1" style="--tc:${tc(a.p)}"><i>${a.ic}</i><small>${a.t}</small><b>${esc(a.p.name)}</b><span>${a.v}</span></div>`).join('');
  const s=stOf(me),acc=s.shots?Math.round(100*s.hits/s.shots)+'%':'—',wk=Object.entries(s.wk).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const nb=me.k>best0&&me.k>0;
  $('oMe').innerHTML=`<h3>YOUR MATCH</h3><div class="omg">${[['KILLS',me.k],['DEATHS',me.d],['K/D',kd(me)],['SCORE',me.score||0],['ACCURACY',acc],['HEADSHOTS',s.hs],['BEST STREAK',s.bs],['LONGEST KILL',s.lng?Math.round(s.lng)+' m':'—']].map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>
    <p class="opb">${nb?`<b>NEW PERSONAL BEST</b> · ${me.k} kills (was ${best0})`:`Personal best: ${Math.max(best0,me.k)} kills`}</p>
    ${wk.length?`<h4>WEAPONS</h4>${wk.map(([id,n])=>`<div class="owk"><span>${WEP[id]?WEP[id].n:id}</span><i style="width:${Math.round(100*n/Math.max(1,wk[0][1]))}%"></i><b>${n}</b></div>`).join('')}`:''}
    ${s.sk.length?`<h4>STREAKS CALLED</h4><p class="osk">${s.sk.map(id=>SK[id]?SK[id].n:id).join(' · ')}</p>`:''}`}
