/* ================= Capture the Flag ================= */
/* Each team has a flag at its base. Take the enemy flag and bring it to your own base while your flag is home.
   A dropped flag goes home when a team-mate touches it, or by itself after FLAG_RET seconds.
   The host (or the offline game) runs the rules; clients get the flags and a short event list in the game state. */
MODES.ctf={n:'CAPTURE THE FLAG',team:true,ctf:true,lim:3,len:600,sub:'Take the enemy flag to your base. First to 3 captures'};
/* maps that have flag bases (menu ids); Meridian gets one when it's built */
const CTF_MAPS={ashfall:1,forest:1,mall:1,aegean:1,meridian:1};
/* base spots by built map id: [Ravens (west), Vultures (east)], [x, z]; checked open ground that bots can path to from both sides */
const CTF_BASES={ashfall6:[[-45,2],[45,2]],forest:[[-44,-6],[44,-6]],mall:[[-44,2],[44,2]],aegean:[[-58,2],[49,-1]],meridian:[[-48.4,0,3.4],[40,0,3.4]]};/* Meridian: aft deck (stern) and foredeck (bow), both open decks; a 3rd value is the base's deck height */
let FLAG_RET=30;
const CTF={f:[],ev:[],seq:0,seen:0};
const ctfOk=id=>!!CTF_MAPS[id];

/* bases for the loaded map; a map without set bases (shouldn't happen) uses the middle of each team's spawn end */
function ctfBases(){const B=CTF_BASES[MAPID];if(B)return B;const ax=SPAWN_AX,S2=SPAWNS.slice().sort((a,b)=>a[ax]-b[ax]),avg=L=>[L.reduce((s,p)=>s+p[0],0)/L.length,L.reduce((s,p)=>s+p[1],0)/L.length];return[avg(S2.slice(0,4)),avg(S2.slice(-4))]}
function ctfReset(){const B=ctfBases();CTF.f=B.map(([x,z,by],tm)=>{const y=floorAt(x,z,.3,(by||0)+1);return{tm,home:[x,y,z],st:0,car:null,x,y,z,dropT:0}});CTF.ev=[];CTF.seq=0;CTF.seen=0;CTF.synced=false;for(const p of players)p.caps=0}
const ctfHost=()=>!NET.on||!NET.inMatch||NET.host;
const ctfNear=(p,x,y,z,r)=>Math.hypot(p.x-x,p.z-z)<(r||1.5)&&p.y>y-1.2&&p.y<y+2.2;
function ctfHome(F){F.st=0;F.car=null;[F.x,F.y,F.z]=F.home;F.dropT=0}

/* ---------- rules (host / offline) ---------- */
function ctfEvent(k,fi,p){const e={i:++CTF.seq,k,f:fi,p};CTF.ev.push(e);if(CTF.ev.length>8)CTF.ev.shift();CTF.seen=e.i;ctfFx(k,fi,p)}
function ctfTick(dt){if(!CTF.f.length)return;
  for(const F of CTF.f){
    if(F.st===1){const c=F.car;if(!c||c.dead||!players.includes(c)){const x=c?c.x:F.x,z=c?c.z:F.z,y0=c?c.y:F.y,y=floorAt(x,z,.3,y0+.5);F.car=null;
        if(y0<-12||y0-y>4){ctfHome(F);ctfEvent('ret',F.tm,null)}else{F.st=2;F.x=x;F.y=y;F.z=z;F.dropT=FLAG_RET;ctfEvent('drop',F.tm,c)}}
      else{F.x=c.x;F.y=c.y;F.z=c.z}}
    if(F.st===2){F.dropT-=dt;if(F.dropT<=0){ctfHome(F);ctfEvent('ret',F.tm,null);continue}}
    if(F.st!==1)for(const p of players){if(p.dead||!ctfNear(p,F.x,F.y,F.z))continue;
      if(p.team!==F.tm){if(CTF.f.some(G=>G.car===p))continue;F.st=1;F.car=p;ctfEvent('take',F.tm,p);break}
      if(F.st===2){ctfHome(F);ctfEvent('ret',F.tm,p);break}}}
  /* capture: the enemy flag reaches your base while your own flag is home */
  for(const F of CTF.f){if(F.st!==1)continue;const c=F.car,own=CTF.f[c.team];if(!own||own.st!==0)continue;const[hx,hy,hz]=own.home;
    if(ctfNear(c,hx,hy,hz,1.8)){tScore[c.team]++;c.caps=(c.caps||0)+1;ctfHome(F);ctfEvent('cap',F.tm,c)}}}
{const _u=update;update=function(dt){_u(dt);if(MODE.ctf&&state==='play'&&ctfHost())ctfTick(dt)}}

/* ---------- what everyone sees and scores (runs once per event on every machine) ---------- */
function ctfFx(k,fi,p){if(!me)return;const ours=me.team===fi,nm=p?p.name.toUpperCase():'';
  if(k==='take'){if(p===me){ann('YOU HAVE THE FLAG','Bring it back to your base','#ffb02e');sfx('ksuse')}else if(ours){msg('YOUR FLAG WAS TAKEN',nm,2.2,true);sfx('kswarn')}else{msg('ENEMY FLAG TAKEN',nm,2.2,true);sfx('ksuse')}if(p)award(p,25,'FLAG TAKEN','#ffb02e')}
  else if(k==='drop'){msg(ours?'YOUR FLAG IS DOWN':'ENEMY FLAG DROPPED',ours?'Touch it to send it home':'',2,true)}
  else if(k==='ret'){msg(ours?'YOUR FLAG IS HOME':'ENEMY FLAG RETURNED',p?nm:'',2,true);sfx('swap');if(p)award(p,50,'FLAG RETURN','#4fa3ff')}
  else if(k==='cap'){const tm=p?p.team:1-fi;msg(`${TEAMS[tm].n} CAPTURED THE FLAG`,p?nm:'',2.8);sfx(tm===me.team?'ksready':'kswarn');if(p)award(p,300,'FLAG CAPTURE','#ffb02e')}}
/* kills on the flag carrier, and kills near your own flag */
{const _kf=killFx;killFx=function(q,from,hs){const car=MODE.ctf&&CTF.f.some(F=>F.st===1&&F.car===q),own=MODE.ctf&&from&&CTF.f[from.team];_kf(q,from,hs);
  if(!MODE.ctf||!from||from===q||STREAK_DMG||!foe(from,q))return;if(car)award(from,50,'CARRIER KILL','#ffb02e');else if(own&&Math.hypot(q.x-own.home[0],q.z-own.home[2])<12)award(from,25,'FLAG DEFENSE','#4fa3ff')}}

/* ---------- online sync ---------- */
{const _gs=gameState;gameState=function(){const g=_gs();if(MODE.ctf&&CTF.f.length)g.cf={f:CTF.f.map(F=>[F.st,F.car?F.car.nid:null,r2(F.x),r2(F.y),r2(F.z),r1(F.dropT)]),e:CTF.ev.map(e=>[e.i,e.k,e.f,e.p?e.p.nid:null]),c:players.filter(p=>p.caps).map(p=>[p.nid,p.caps])};return g}}
{const _ag=applyGame;applyGame=function(g){const r=_ag.apply(this,arguments);if(g&&g.cf&&MODE.ctf){if(!CTF.f.length)ctfReset();const c=g.cf;
    c.f.forEach(([st,cn,x,y,z,dt],i)=>{const F=CTF.f[i];if(!F)return;F.st=st;F.car=st===1?byNid(cn):null;F.x=x;F.y=y;F.z=z;F.dropT=dt});
    if(!CTF.synced){CTF.synced=true;for(const e of c.e)CTF.seen=Math.max(CTF.seen,e[0])}/* joined mid-match: don't replay old news */
    for(const[i,k,f,n]of c.e)if(i>CTF.seen){CTF.seen=i;ctfFx(k,f,n!=null?byNid(n):null)}
    for(const[n,v]of c.c||[]){const p=byNid(n);if(p)p.caps=v}}return r}}
{const _ps=preStart;preStart=function(quick=false){if(MODE.ctf)ctfReset();return _ps(quick)}}

/* spawn as close to your own flag as possible: only the CTF_NEAR spawn points nearest your flag are used, and the normal safety check
   picks among them (so you don't drop in on top of an enemy at your base) */
let CTF_NEAR=5,CTF_CLEAR=30,CTF_PROT=.75;/* spawn protection in CTF: 0.75 s (2 s elsewhere), so attackers aren't shut out by a team respawning on its flag */
/* extra CTF-only spawn points [x, z, y] where a flag has too few nearby (Aegean east had 3 within 16 m) */
const CTF_SPAWNS={aegean:[[52,-7,0],[50,4,0],[56,0,0]]};
{const _sp=spawn;spawn=function(p,first){if(!MODE.ctf||p.team==null)return _sp(p,first);const B=ctfBases()[p.team];if(!B)return _sp(p,first);const H=[B[0],floorAt(B[0],B[1],.3,(B[2]||0)+1),B[1]],all=SPAWNS,
    dl=all.concat(CTF_SPAWNS[MAPID]||[]).map(s=>[Math.hypot(s[0]-H[0],s[1]-H[2])+Math.abs((s[2]||0)-H[1])*2,s]).sort((a,b)=>a[0]-b[0]),ord=dl.map(e=>e[1]),
    hot=s=>players.some(o=>o!==p&&!o.dead&&foe(o,p)&&Math.hypot(o.x-s[0],o.z-s[1])<CTF_CLEAR),safe=first?ord:dl.filter(e=>e[0]<35&&!hot(e[1])).map(e=>e[1]),
    near=(safe.length>=2?safe:ord).slice(0,CTF_NEAR);
  SPAWNS=near;try{return _sp(p,first)}finally{SPAWNS=all;if(!first&&p.prot>T)p.prot=Math.min(p.prot,T+CTF_PROT)}}}

/* ---------- bots ---------- */
Object.assign(BOT_SPREAD,{ctfdef:4,ctfesc:3,ctfatk:1.2,ctfrally:3.5});
function ctfRole(b){if(!b.ctfR){const mates=players.filter(p=>p.bot&&p.team===b.team),i=mates.indexOf(b);b.ctfR=!b.obj?'att':i%4===2?'def':'att'}return b.ctfR}
/* the n team bots nearest a point */
const ctfNearest=(b,x,z,n)=>players.filter(p=>p.bot&&!p.dead&&p.team===b.team).sort((p,q)=>Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z)).slice(0,n).includes(b);
/* per-team attack wave: off = gather at the rally point; on = everyone goes for the flag. It starts when 2+ attackers are at the rally point
   (or after 15 s of waiting) and lasts 20 s */
const CTF_WAVE={};
function ctfPush(tm){const W=CTF_WAVE[tm]||(CTF_WAVE[tm]={on:false,t:0,wait:0,rally:null,mid:null});
  if(W.mid!==MAPID+CTF.f.length){W.mid=MAPID+CTF.f.length;W.on=false;W.t=0;W.wait=T+15;const a=CTF.f[tm].home,e=CTF.f[1-tm].home,f=.58,x=a[0]+(e[0]-a[0])*f,z=a[2]+(e[2]-a[2])*f;W.rally=[x,floorAt(x,z,.3,Math.max(a[1],e[1])+1),z]}
  if(W.on){if(T>W.t){W.on=false;W.wait=T+15}return W}
  const att=players.filter(p=>p.bot&&!p.dead&&p.team===tm&&ctfRole(p)==='att'),at=att.filter(p=>Math.hypot(p.x-W.rally[0],p.z-W.rally[2])<9).length;
  if(at>=Math.min(2,att.length)&&att.length||T>W.wait){W.on=true;W.t=T+20}return W}
function ctfBotPlan(b,A,K,urgentOnly){const my=CTF.f[b.team],en=CTF.f[1-b.team];if(!my||!en)return false;const role=ctfRole(b),H=my.home;
  const go=(x,z,y,why,sp)=>{if(botGo(b,A,x,z,y,why)){A.sprint=sp!=null?sp:true;return true}return false};
  if(en.car===b)return go(H[0],H[2],H[1],'ctfhome');
  if(my.st===2&&ctfNearest(b,my.x,my.z,2))return go(my.x,my.z,my.y,'ctfret');
  if(my.st===1&&my.car&&(role==='def'||ctfNearest(b,my.car.x,my.car.z,2))){const c=my.car;A.lookP=Math.hypot(c.x-b.x,c.z-b.z)<30?[c.x,c.y+1.3,c.z]:null;return go(c.x,c.z,c.y,'ctfchase')}
  if(urgentOnly)return false;
  if(role==='def'){const inZ=Math.hypot(b.x-H[0],b.z-H[2])<8;if(!inZ)return go(H[0],H[2],H[1],'ctfdef',Math.random()<K.sprint);
    if(pathDone(A)){A.crouchHold=Math.random()<.3;if(T>(A.scanN||0)){A.scanN=T+R(1.2,2.8);A.look=Math.atan2(-(en.home[0]-b.x),-(en.home[2]-b.z))+R(-1.2,1.2)}
      A.holdT=(A.holdT||0)-.18;if(A.holdT<=0){A.holdT=R(4,8);go(H[0]+R(-5,5),H[2]+R(-5,5),H[1],'ctfdef2',false)}}return true}
  if(role==='att'){if(en.st===1&&en.car){const c=en.car;if(Math.hypot(c.x-b.x,c.z-b.z)>6)return go(c.x,c.z,c.y,'ctfesc');return false}
    /* attack in waves: gather at a rally point part-way to the enemy flag, then push together; a dropped flag is grabbed straight away */
    if(en.st===0){const P=ctfPush(b.team,K),rp=P.rally;if(!P.on&&rp&&Math.hypot(b.x-rp[0],b.z-rp[2])>5){if(go(rp[0],rp[2],rp[1],'ctfrally'))return true}
      else if(!P.on&&rp){A.crouchHold=false;A.look=Math.atan2(-(en.x-b.x),-(en.z-b.z))+R(-.6,.6);return true}}
    return go(en.x,en.z,en.y,'ctfatk')}
  return false}
{const _bp=botPlan;botPlan=function(b,A,K){if(MODE.ctf&&!A.cover){if(ctfBotPlan(b,A,K,true))return;
    const role=ctfRole(b),near=v=>Math.hypot(v.x-b.x,v.z-b.z),busy=role==='att'?A.lk&&T-A.lk.t<2&&near(A.lk)<20||A.inv&&A.inv.near&&near(A.inv)<10:A.lk&&T-A.lk.t<4||A.inv&&T-A.inv.t<3;if(!busy&&ctfBotPlan(b,A,K,false))return}return _bp(b,A,K)}}
/* the carrier keeps running home while it fights (the same path-following bots use to fall back to cover) */
{const _bt=botThink;botThink=function(b,dt){const A=b.ai;if(MODE.ctf&&!b.dead&&CTF.f.length){const car=CTF.f[1-b.team].car===b;
    /* where to keep moving while fighting: the carrier heads home, an attacker in an active wave heads for the enemy flag */
    const en=CTF.f[1-b.team],dest=car?CTF.f[b.team].home:(A.tgt&&ctfRole(b)==='att'&&en.st!==1&&(en.st===2||CTF_WAVE[b.team]&&CTF_WAVE[b.team].on)&&Math.hypot(b.x-en.x,b.z-en.z)>2)?[en.x,en.y,en.z]:null;
    if(dest&&A.tgt){if(!A.cover||!A.cover.ctf||Math.hypot(A.cover.x-dest[0],A.cover.z-dest[2])>2){A.cover=null;if(botGo(b,A,dest[0],dest[2],dest[1],'cover'))A.cover={x:dest[0],z:dest[2],until:T+.6,th:A.tgt,ctf:1}}else A.cover.until=T+.6}
    else if(A.cover&&A.cover.ctf)A.cover=null}return _bt(b,dt)}}

/* ---------- drawing ---------- */
let CTFM=null;
function ctfMeshes(){if(CTFM)return CTFM;const pole=[],cloth=[],pad=[],cp=[],cc=[];
  box(pole,0,0,0,.07,2.5,.07,[.72,.73,.76]);box(pole,0,2.5,0,.15,.12,.15,[.95,.82,.45]);box(pole,0,0,0,.36,.08,.36,[.3,.3,.32]);
  for(let i=0;i<6;i++)box(cloth,.13+i*.17,1.82-i*.012,Math.sin(i*1.1)*.05,.17,.62,.025,[1,1,1]);
  for(let i=0;i<20;i++){const a=i/20*6.283,r=1.6;box(pad,Math.cos(a)*r,.02,Math.sin(a)*r,.42,.05,.11,[1,1,1],null,-a+Math.PI/2)}
  box(cp,0,0,0,.05,1.5,.05,[.72,.73,.76]);for(let i=0;i<4;i++)box(cc,.1+i*.14,1.08,Math.sin(i*1.2)*.04,.14,.42,.02,[1,1,1]);
  return CTFM={pole:mkVBO(pole),cloth:mkVBO(cloth),pad:mkVBO(pad),cp:mkVBO(cp),cc:mkVBO(cc)}}
function ctfDraw(){if(!CTF.f.length)return;const M2=ctfMeshes(),t=performance.now()/1000;
  for(const F of CTF.f){const tc=TEAMS[F.tm].c,glow=tc.map(v=>v*1.5),[hx,hy,hz]=F.home;
    gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,F.st===0?glow:tc.map(v=>v*(.7+.3*Math.sin(t*6))));gl.uniformMatrix4fv(U.uM,false,modelM(hx,hy,hz,0,0));draw(M2.pad);
    if(F.st===1){const c=F.car;if(!c||c===me&&!KC.on||c===specP)continue;const ry=c.yaw,x=c.x+Math.sin(ry)*.28,z=c.z+Math.cos(ry)*.28,y=c.y+(c.prone?.2:c.crouch?.55:.85);
      gl.uniform1f(U.uEm,0);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(x,y,z,ry+Math.PI/2,0));draw(M2.cp);gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,glow);draw(M2.cc);continue}
    const ry=t*.6+F.tm*2,sw=Math.sin(t*2.3+F.tm)*.06;gl.uniform1f(U.uEm,0);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(F.x,F.y,F.z,ry,sw));draw(M2.pole);
    gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,glow);draw(M2.cloth)}
  gl.uniform1f(U.uEm,0);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,I4)}
/* where each flag is, for markers */
function ctfPos(F){if(F.st===1&&F.car)return[F.car.x,F.car.y,F.car.z];return[F.x,F.y,F.z]}
function ctfWP(W2,H2,dp){if(!CTF.f.length)return;const tgt=me.dead?specTarget():me;if(!tgt)return;const tm=tgt.team,my=CTF.f[tm],en=CTF.f[1-tm],L=[];
  const add=(P,lab,col,h)=>L.push([[P[0],P[1]+(h||2.9),P[2]],lab,col]);
  const carrying=en.st===1&&en.car===tgt;if(my.st===0){if(!carrying)add(my.home,'DEFEND','#4fa3ff')}else if(my.st===2)add(ctfPos(my),'RETURN','#4fa3ff',1.4);else add(ctfPos(my),'KILL','#ff5a46',2.4);
  if(carrying)add(my.home,my.st===0?'CAPTURE':'YOUR FLAG IS GONE','#ffb02e');
  else if(en.st===1)add(ctfPos(en),'ESCORT','#4fa3ff',2.4);else add(ctfPos(en),'TAKE','#ff5a46',en.st===2?1.4:2.9);
  for(const[P,lab,col]of L)drawWP(P,lab,col,Math.round(Math.hypot(P[0]-tgt.x,P[2]-tgt.z)),W2,H2,dp)}
function ctfFlagIcon(x,y,col,dp,s){s=(s||1)*dp;ox.fillStyle='rgba(0,0,0,.6)';ox.fillRect(x-1.5*s,y-8*s,2*s,13*s);ox.fillStyle='#ddd';ox.fillRect(x-1*s,y-8*s,1.4*s,13*s);ox.fillStyle=col;ox.beginPath();ox.moveTo(x,y-8*s);ox.lineTo(x+9*s,y-5*s);ox.lineTo(x,y-1.5*s);ox.closePath();ox.fill()}
/* minimap: called inside the rotated minimap (origin = me); the full map: called with its projection */
function ctfMini(sc,R0,dp){for(const F of CTF.f){const[x,,z]=ctfPos(F),px=cl((x-me.x)*sc,-R0,R0),pz=cl((z-me.z)*sc,-R0,R0);ox.save();ox.translate(px,pz);ox.rotate(-me.yaw);ctfFlagIcon(0,2*dp,TEAMS[F.tm].css,dp);ox.restore()}}
function ctfBig(X,Z,dp){for(const F of CTF.f){const col=TEAMS[F.tm].css,[hx,,hz]=F.home;ox.strokeStyle=col;ox.lineWidth=2*dp;ox.beginPath();ox.arc(X(hx),Z(hz),7*dp,0,7);ox.stroke();const[x,,z]=ctfPos(F);ctfFlagIcon(X(x),Z(z),col,dp,1.4)}}
function ctfHud(){const el=$('hpS');el.hidden=false;const tm=me.team,my=CTF.f[tm],en=CTF.f[1-tm];if(!my)return;
  const st=(F,own)=>F.st===0?'AT BASE':F.st===2?`DROPPED · ${Math.ceil(F.dropT)}s`:F.car===me?'YOU HAVE IT':own?'TAKEN':(F.car&&F.car.team===tm?'WE HAVE IT':'TAKEN');
  el.className='glass out '+(my.st!==0?'theirs':en.st===1?'ours':'');
  el.innerHTML=`<b>CAPTURE THE FLAG</b><span><i style="color:${TEAMS[tm].css};font-style:normal">YOUR FLAG</i> · ${st(my,true)}</span><em><i style="color:${TEAMS[1-tm].css};font-style:normal">ENEMY FLAG</i> · ${st(en,false)}</em>`}
{const _h=hud;hud=function(){_h();if(state==='play'&&me&&MODE.ctf)ctfHud()}}

/* ---------- menus and settings ---------- */
MCFG.ctf=[{k:'lim',n:'CAPTURE LIMIT',d:'Captures needed to win.',min:1,max:10,st:1,def:3},{k:'len',n:'TIME LIMIT',d:'Match length.',min:3,max:30,st:1,def:10,u:' MIN'},
  {k:'ret',n:'FLAG RETURN TIME',d:'How long a dropped flag stays down before it goes home.',min:10,max:60,st:5,def:30,u:' S'},{k:'resp',n:'RESPAWN DELAY',d:'Seconds before you come back.',min:1,max:10,st:1,def:4,u:' S'},
  {k:'ks',n:'SCORESTREAKS',d:'Earn streaks from points.',o:ONOFF,def:1},{k:'nuke',n:'TACTICAL NUKE',d:'25 kills without dying ends the match.',o:ONOFF,def:1}];
MODE_NM.ctf='CAPTURE THE FLAG';
CARD_TXT.ctf=c=>[`Take the enemy flag back to your base. First team to ${c.lim} captures.`,['RESPAWNS','FLAGS','TEAMS']];
{const _ac=applyCfg;applyCfg=function(m,c){_ac(m,c);if(m==='ctf'){const M=MODES.ctf;c=Object.assign(cfgOf(m),c||{});M.lim=c.lim;FLAG_RET=c.ret;M.sub=`Take the enemy flag to your base. First to ${c.lim} capture${c.lim>1?'s':''}`}}}
{const _sm=startMatch;startMatch=function(quick){if(!quick&&S.mode==='ctf'&&!ctfOk(S.map)){S.mode='tdm';save()}return _sm.apply(this,arguments)}}
{const _rm=renderMenu;renderMenu=function(){if(S.mode==='ctf'&&!ctfOk(S.map)){S.mode='tdm';save()}_rm();const card=document.querySelector('#modes .mc[data-mode="ctf"]');if(!card||ctfOk(S.map))return;
  card.classList.add('na');card.classList.remove('on');const bx=card.querySelector('.mcb');if(bx)bx.remove();
  card.querySelector('p').textContent='Played on '+Object.keys(CTF_MAPS).filter(k=>MAPS[k]).map(k=>MAPS[k].n.replace(/\b\w+/g,w=>w[0]+w.slice(1).toLowerCase())).join(', ')+'. Pick one of those maps first.';
  card.querySelector('.tags').innerHTML=`<i>NOT ON ${MAPS[S.map]?MAPS[S.map].n:'THIS MAP'}</i>`;card.onclick=card.ondblclick=e=>{e.stopPropagation();sfx('dry')}}}
{const st=document.createElement('style');st.textContent='#modes .mc.na{opacity:.4;filter:grayscale(1);cursor:not-allowed}#modes .mc.na:hover{transform:none}';document.head.appendChild(st)}
/* the top objective panel (Hardpoint, S&D, Gun Game, CTF) was rewritten every frame, which costs a style and layout pass each frame;
   only touch the page when its text or class actually changes */
{const el=document.getElementById('hpS');if(el){const pH=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML'),pC=Object.getOwnPropertyDescriptor(Element.prototype,'className');let h=null,c=null;
  Object.defineProperty(el,'innerHTML',{get(){return pH.get.call(this)},set(v){if(v!==h){h=v;pH.set.call(this,v)}}});
  Object.defineProperty(el,'className',{get(){return pC.get.call(this)},set(v){if(v!==c){c=v;pC.set.call(this,v)}}})}}
