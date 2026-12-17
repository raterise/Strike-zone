/* ================= Gunfight rules engine (shared by the browser and the Cloudflare room server) =================
   Pure logic, no DOM and no game globals, so the same file runs in three places:
   - offline in the browser (the game drives it with its own clock),
   - on the room Durable Object for online matches (server/src/index.js imports it: the server is the referee),
   - in the Node tests (tests/gunfight).
   Times are in seconds on whatever clock the caller passes in as `now`.
   Team ids are 0 and 1. A slot is one player position in the match (a person or a bot). */
var GFR=(function(){
const CFG={size:2,win:6,roundT:40,otT:10,countT:3,revealT:2,postT:4.5,swapEvery:2,loadEvery:2,capT:3,capR:3.4,tradeT:.25,forfeitT:20};
/* Loadout pool: both teams always get the same one. p = primary {id, att}, s = sidearm {id, att}, l = lethal, t = tactical.
   Only attachments that change handling (never damage), so the server's damage caps hold for every entry. */
const POOL=[
  {n:'RIFLEMAN',p:{id:'ar',att:{optic:'reflex',under:'grip'}},s:{id:'pis',att:{}},l:'frag',t:'flash'},
  {n:'BATTLE LINE',p:{id:'ar2',att:{optic:'holo',muzzle:'comp'}},s:{id:'rev',att:{}},l:'semtex',t:'stun'},
  {n:'BURST',p:{id:'ar3',att:{optic:'reflex'}},s:{id:'pis',att:{}},l:'frag',t:'smoke'},
  {n:'VANDAL',p:{id:'ar4',att:{muzzle:'brake',under:'angled'}},s:{id:'bpis',att:{}},l:'molotov',t:'flash'},
  {n:'RUN & GUN',p:{id:'smg',att:{optic:'reflex',stock:'light'}},s:{id:'pis',att:{}},l:'semtex',t:'flash'},
  {n:'MAULER',p:{id:'smg3',att:{under:'grip'}},s:{id:'rev',att:{}},l:'frag',t:'stun'},
  {n:'STINGER',p:{id:'smg4',att:{optic:'holo'}},s:{id:'mpis',att:{}},l:'knife',t:'smoke'},
  {n:'BREACHER',p:{id:'sg',att:{}},s:{id:'pis',att:{}},l:'frag',t:'flash'},
  {n:'DOUBLE TAP',p:{id:'sg3',att:{}},s:{id:'rev',att:{}},l:'molotov',t:'stun'},
  {n:'MARKSMAN',p:{id:'dmr2',att:{}},s:{id:'mpis',att:{}},l:'semtex',t:'smoke'},
  {n:'HALBERD',p:{id:'snp2',att:{}},s:{id:'shorty',att:{}},l:'knife',t:'flash'},
  {n:'SUPPRESSION',p:{id:'lmg',att:{optic:'reflex'}},s:{id:'pis',att:{}},l:'frag',t:'smoke'},
  {n:'SIDEARMS ONLY',p:{id:'rev',att:{}},s:{id:'bpis',att:{}},l:'knife',t:'flash'}];
/* Most damage one hit can do (base damage x headshot multiplier, one pellet), pellets per shot and shots per second.
   tests/gunfight checks these against the game's weapon table so they can't drift apart. */
const CAP={ar:[35,1,10],ar2:[45.9,1,7.2],ar3:[47.6,1,13],ar4:[47.6,1,9],smg:[32.5,1,14],smg3:[44.2,1,9.5],smg4:[23.4,1,15],sg:[34.5,8,1.25],sg3:[36.8,10,5],
  dmr2:[150,1,2.8],snp2:[150,1,.9],lmg:[36.4,1,11],pis:[51,1,6],rev:[96,1,2.4],bpis:[45,1,14],mpis:[23.4,1,16],shorty:[28.6,8,3]};
const MELEE_MAX=150,EXPLOSIVE_BUDGET=320;
/* Gunfight maps: spawn points per side (side 0 is the north end, z < 0; yaw 0 faces -z, so the north side faces pi) and the overtime flag. Add a map here and in the
   client's map list to make it playable; the server only needs this data. */
const MAPS={saltworks:{n:'SALTWORKS',solo:[[0,-21.5,Math.PI],[0,21.5,0]],spawn:[[[-3,-21.5,Math.PI],[3,-21.5,Math.PI],[-6,-21,Math.PI],[6,-21,Math.PI]],[[3,21.5,0],[-3,21.5,0],[6,21,0],[-6,21,0]]],obj:{x:0,z:0,y:.3,r:CFG.capR}}};
const MAP_IDS=Object.keys(MAPS);
function rng(seed){let s=(seed>>>0)||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
const r1=v=>Math.round(v*10)/10;
/* roster: [{id, name, team, bot}] already split into teams (see assign) */
function create(o){const cfg=Object.assign({},CFG,o.cfg||{});const st={v:1,cfg,map:MAPS[o.map]?o.map:MAP_IDS[0],seed:(o.seed>>>0)||1,round:0,score:[0,0],phase:'count',t0:o.now,tEnd:o.now,
  loadI:-1,load:null,bag:[],side:0,obj:{on:false,team:-1,prog:0,contest:false},last:null,hist:[],winner:-1,
  slots:o.roster.map((r,i)=>({s:i,id:r.id,name:r.name,team:r.team,bot:!!r.bot,conn:true,dcAt:0,hp:100,alive:false,deadAt:-9,x:0,y:0,z:0,k:0,d:0,dmg:0,bucket:{},boom:0,mel:-9}))};
  st.rand=rng(st.seed);nextRound(st,o.now,[]);return st}
/* split people and bots into two teams of cfg.size: people alternate, bots fill the gaps */
function assign(people,size,botNames){const R=[],t=[0,0];people.slice(0,size*2).forEach((p,i)=>{const tm=t[0]<=t[1]?0:1;t[tm]++;R.push({id:p.id,name:p.name,team:tm,bot:false})});
  let b=0;for(const tm of[0,1])while(t[tm]<size){t[tm]++;R.push({id:'b'+b,name:(botNames&&botNames[b%botNames.length])||'Bot '+(b+1),team:tm,bot:true});b++}return R}
/* a shuffled bag so a match doesn't repeat a loadout until it has used most of them */
function drawLoad(st){if(!st.bag.length){st.bag=POOL.map((_,i)=>i);for(let i=st.bag.length-1;i>0;i--){const j=Math.floor(st.rand()*(i+1));[st.bag[i],st.bag[j]]=[st.bag[j],st.bag[i]]}
    if(st.bag[st.bag.length-1]===st.loadI&&st.bag.length>1){const k=st.bag.length-1;[st.bag[k],st.bag[0]]=[st.bag[0],st.bag[k]]}}return st.bag.pop()}
const teamSide=(st,team)=>team^st.side;
function spawnOf(st,slot){const M=MAPS[st.map],side=teamSide(st,slot.team),mates=st.slots.filter(q=>q.team===slot.team),k=mates.indexOf(slot),pts=M.spawn[side];if(mates.length===1&&M.solo)return M.solo[side];/* 1v1: the middle of the bay */return pts[k%pts.length]}
function nextRound(st,now,ev){st.round++;const changed=st.round===1||(st.round-1)%st.cfg.loadEvery===0;if(changed){st.loadI=drawLoad(st);st.load=POOL[st.loadI]}
  st.side=Math.floor((st.round-1)/st.cfg.swapEvery)%2;st.phase='count';st.t0=now;st.tEnd=now+st.cfg.countT+(changed?st.cfg.revealT:0);st.obj={on:false,team:-1,prog:0,contest:false};st.last=null;
  for(const s of st.slots){const sp=spawnOf(st,s);s.x=sp[0];s.z=sp[1];s.y=0;s.yaw=sp[2];s.hp=100;s.alive=s.conn||s.bot;s.deadAt=-9;s.bucket={};s.boom=0;s.mel=-9}
  ev.push({e:'round',r:st.round,load:st.loadI,newLoad:changed,side:st.side});return ev}
const aliveOn=(st,t)=>st.slots.filter(s=>s.team===t&&s.alive);
const hpOf=(st,t)=>aliveOn(st,t).reduce((a,s)=>a+Math.max(0,s.hp),0);
function endRound(st,now,w,why,ev){if(st.phase==='post'||st.phase==='over')return;st.phase='post';st.tEnd=now+st.cfg.postT;st.obj.on=false;if(w>=0)st.score[w]++;st.last={w,why,r:st.round};st.hist.push(st.last);
  ev.push({e:'rend',w,why,score:st.score.slice()});if(w>=0&&st.score[w]>=st.cfg.win){st.winner=w;st.matchAt=now}}
/* advance the clock. pos(slot) may update positions first. Returns events for the caller to send or show. */
function step(st,now){const ev=[];if(st.phase==='over')return ev;
  if(st.phase==='count'&&now>=st.tEnd){st.phase='live';st.t0=now;st.tEnd=now+st.cfg.roundT;ev.push({e:'go',r:st.round})}
  if(st.phase==='live'||st.phase==='ot'){checkElim(st,now,ev);if(st.phase==='post')return ev}
  if(st.phase==='live'&&now>=st.tEnd){st.phase='ot';st.t0=now;st.tEnd=now+st.cfg.otT;st.obj={on:true,team:-1,prog:0,contest:false};ev.push({e:'ot'})}
  else if(st.phase==='ot'){capTick(st,now,ev);if(st.phase==='ot'&&now>=st.tEnd){const h0=hpOf(st,0),h1=hpOf(st,1);
      if(h0===h1)endRound(st,now,-1,'Overtime ended level on health',ev);else endRound(st,now,h0>h1?0:1,'More health left when overtime ended',ev)}}
  else if(st.phase==='post'&&now>=st.tEnd){if(st.winner>=0){st.phase='over';ev.push({e:'over',w:st.winner,score:st.score.slice()})}else nextRound(st,now,ev)}
  /* nobody left on a side who could play: forfeit after a grace period */
  if(st.phase!=='over')for(const t of[0,1]){const on=st.slots.filter(s=>s.team===t&&(s.conn||s.bot));if(on.length)continue;const gone=Math.min(...st.slots.filter(s=>s.team===t).map(s=>s.dcAt||now));
    if(now-gone>=st.cfg.forfeitT){st.score[1-t]=Math.max(st.score[1-t],st.cfg.win);st.winner=1-t;st.phase='over';ev.push({e:'over',w:1-t,score:st.score.slice(),forfeit:1});break}}
  return ev}
function checkElim(st,now,ev){const a0=aliveOn(st,0).length,a1=aliveOn(st,1).length;if(a0&&a1)return;
  /* both teams out in the same exchange (a trade): a draw */
  if(!a0&&!a1)endRound(st,now,-1,'Both teams eliminated',ev);else endRound(st,now,a0?0:1,'Team eliminated',ev)}
function capTick(st,now,ev){const O=MAPS[st.map].obj,o=st.obj,dt=Math.min(.5,now-(o.lt||now));o.lt=now;const inZ=t=>aliveOn(st,t).some(s=>Math.hypot(s.x-O.x,s.z-O.z)<=O.r&&Math.abs(s.y-(O.y||0))<2);
  const z0=inZ(0),z1=inZ(1);o.contest=z0&&z1;
  if(o.contest)return;/* held where it was while an enemy stands in it */
  if(z0||z1){const t=z0?0:1;if(o.team!==t){o.team=t;o.prog=0}o.prog=Math.min(1,o.prog+dt/st.cfg.capT);if(o.prog>=1)endRound(st,now,t,'Captured the objective',ev)}
  else o.prog=Math.max(0,o.prog-dt/(st.cfg.capT*2))}
/* a hit reported by the shooter's game. kind: g gun, n explosive/fire, m melee. Returns events, or null if rejected. */
function hit(st,now,c){const S=st.slots[c.s],V=st.slots[c.v];if(!S||!V||S===V)return null;
  if(st.phase!=='live'&&st.phase!=='ot')return null;if(!V.alive)return null;
  if(!S.alive&&now-S.deadAt>st.cfg.tradeT)return null;/* a shot fired just before you died still counts: that is how trades happen */
  if(S.team===V.team)return null;/* no friendly fire */
  let d=+c.d;if(!(d>0))return null;const L=st.load,kind=c.k||'g';
  if(kind==='m'){if(d>MELEE_MAX||now-S.mel<.3)return null;S.mel=now}
  else if(kind==='n'){if(S.boom+d>EXPLOSIVE_BUDGET)return null;S.boom+=d}
  else{const w=c.w;if(!L||(w!==L.p.id&&w!==L.s.id))return null;const cap=CAP[w];if(!cap||d>cap[0]*1.02)return null;
    /* token bucket: refills at the weapon's top damage rate, holds two shots' worth */
    const B=S.bucket[w]||(S.bucket[w]={v:cap[0]*cap[1]*2,t:now}),rate=cap[0]*cap[1]*cap[2]*1.3,max=cap[0]*cap[1]*2.2;B.v=Math.min(max,B.v+(now-B.t)*rate);B.t=now;if(B.v<d)return null;B.v-=d}
  V.hp=Math.max(0,V.hp-d);S.dmg+=d;const ev=[{e:'hp',s:V.s,hp:r1(V.hp),f:S.s}];
  if(V.hp<=0){V.alive=false;V.deadAt=now;V.d++;S.k++;ev.push({e:'kill',k:S.s,v:V.s,hs:c.hs?1:0,ml:kind==='m'?1:0})}
  return ev}
function setPos(st,s,x,y,z){const S=st.slots[s];if(!S||!isFinite(x)||!isFinite(z))return;S.x=x;S.y=isFinite(y)?y:S.y;S.z=z}
/* a player dropped (or came back) */
function setConn(st,s,on,now){const S=st.slots[s];if(!S)return[];const ev=[];S.conn=on;if(!on){S.dcAt=now;if(S.alive&&(st.phase==='live'||st.phase==='ot'||st.phase==='count')){S.alive=false;S.hp=0;S.deadAt=now;ev.push({e:'hp',s:S.s,hp:0,f:-1,dc:1})}}else S.dcAt=0;return ev}
/* small state for the wire: what every client needs to draw the round */
function snap(st,now){const o=st.obj;return{v:st.v,m:st.map,r:st.round,ph:st.phase,tl:r1(Math.max(0,st.tEnd-now)),sc:st.score,li:st.loadI,sd:st.side,w:st.winner,
  o:o.on?[o.team,Math.round(o.prog*100)/100,o.contest?1:0]:0,ls:st.last,
  p:st.slots.map(s=>[s.id,s.team,s.alive?1:0,r1(s.hp),s.k,s.d,s.conn?1:0,Math.round(s.dmg)])}}
function restart(st,now){const R=st.slots.map(s=>({id:s.id,name:s.name,team:s.team,bot:s.bot}));const n=create({cfg:st.cfg,map:st.map,seed:(st.seed*7919+13)>>>0,roster:R,now});
  n.slots.forEach((s,i)=>{s.conn=st.slots[i].conn;s.alive=s.conn||s.bot;s.dcAt=st.slots[i].dcAt});return n}
return{CFG,POOL,CAP,MAPS,MAP_IDS,create,assign,step,hit,setPos,setConn,snap,spawnOf,restart,hpOf,aliveOn,rng};
})();
if(typeof globalThis!=='undefined')globalThis.GFR=GFR;
if(typeof module!=='undefined'&&module.exports)module.exports=GFR;
