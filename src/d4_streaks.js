/* ================= Scorestreaks =================
   Points, not kills: kill 100, headshot +20, multikills, assists, objectives… Points reset when you die.
   Pick any 3 of 9 streaks; once all three are earned in one life the meter loops and you earn them again.
   Earned streaks are kept until used (keys 4, 5, 6). Care package rewards go to the bonus slot (key 7). */
const SK={
  uav:{n:'UAV',c:350,d:'Shows enemies on your minimap for 30 seconds.'},
  cuav:{n:'COUNTER-UAV',c:450,d:'Jams enemy minimaps and blocks their UAVs for 25 seconds.'},
  care:{n:'CARE PACKAGE',c:550,d:'Airdrops a crate with a random scorestreak where you aim. Enemies can steal it.'},
  drone:{n:'RECON DRONE',c:600,d:'Fly a drone for 25 seconds. Enemies it sees are marked for your team.'},
  sam:{n:'SAM TURRET',c:650,d:'Anti-air launcher. Shoots down enemy UAVs, helicopters, drones, bombers and missiles for 60 seconds.'},
  tur:{n:'SENTRY TURRET',c:700,d:'Automatic gun that guards a spot for 40 seconds.'},
  bomb:{n:'BOMBING RUN',c:900,d:'Pick a line on the map and a bomber carpets it.'},
  missile:{n:'REMOTE MISSILE',c:1000,d:'Steer a missile down from the sky. Click to boost.'},
  heli:{n:'ATTACK HELICOPTER',c:1200,d:'A gunship circles the map for 45 seconds hunting enemies.'},
  emp:{n:'EMP',c:1600,d:'Knocks out enemy HUDs for 25 seconds and destroys their streaks.'}};
const SK_IDS=Object.keys(SK),DEF_STREAKS=['uav','tur','bomb'],BOT_SK=['uav','cuav','care','sam','tur','bomb','missile','heli','emp'];
const CARE_LAND=9,CARE_DESC=4.5,SAM_T=60,SAM_R=120,SAM_CD=2.4,SAM_HP=300,UAV_T=30,CUAV_T=25,EMP_T=25,TUR_T=40,TUR_HP=260,TUR_R=40,HELI_T=45,HELI_HP=700,DRONE_T=25,DRONE_HP=60;
let samShots=[],uavs=[],cuavs=[],emps=[],turrets=[],runs=[],helis=[],crates=[],drones=[],bmsl=[],STREAK_DMG=null,bmapOpen=false,bmapSel={x:0,z:0,a:0},bmapUse=null,ksId=0,KILL_MELEE=false,firstBlood=false,empFlash=0,mslOut=0,ksHtml='';
const nid=p=>p&&(p.nid||p.name);
const newId=p=>(p.nid||'L')+'-'+(++ksId);
function pickStreaks(list){const L=[...new Set((list||[]).filter(id=>SK[id]))].slice(0,3);for(const d of DEF_STREAKS)if(L.length<3&&!L.includes(d))L.push(d);for(const d of SK_IDS)if(L.length<3&&!L.includes(d))L.push(d);return L.sort((a,b)=>SK[a].c-SK[b].c)}
function selOf(p){if(!p.sel)p.sel=p===me?pickStreaks(S.streaks):pickStreaks(BOT_SK.slice().sort(()=>Math.random()-.5).slice(0,3));return p.sel}
function streakReset(){if(typeof nuke!=='undefined'){nuke=null;NUKE_WIN=null}if(typeof fires2!=='undefined'){fires2=[];smokes=[]}firstBlood=false;objOwn=-1;objAcc=0;samShots=[];uavs=[];cuavs=[];emps=[];turrets=[];runs=[];helis=[];crates=[];drones=[];bmsl=[];COLL=COLL.filter(b=>!b.tur&&!b.crate);bmapOpen=false;if(me){me.drone=null;me.msl=null}}
/* new life: fresh streak points, current loadout picks; leftover streaks you no longer have picked move to the bonus slot */
function streakSpawn(p){p.sp=0;p.got={};p.mk=0;if(p===me)p.sel=null;const sel=selOf(p);p.inv=p.inv||{};p.bonus=p.bonus||[];for(const id in p.inv)if(!sel.includes(id))while(p.inv[id]>0){p.inv[id]--;p.bonus.push(id)}}
const jammed=pl=>cuavs.some(c=>foe(c.owner,pl)),empd=pl=>emps.some(e=>foe(e.owner,pl));
const uavFor=pl=>!jammed(pl)&&!empd(pl)&&uavs.some(u=>MODE.team?u.team===pl.team:u.owner===pl);
/* ---------- points ---------- */
function award(p,pts,label,col,noStreak){if(!p)return;const mine=p===me;if(!mine&&!(p.bot&&(!NET.on||NET.host)))return;p.score=(p.score||0)+pts;if(mine)pop(`+${pts}  ${label}`,col||'#fff');if(noStreak||p.dead||state!=='play')return;p.sp=(p.sp||0)+pts;streakCheck(p)}
function streakCheck(p){const sel=selOf(p);p.got=p.got||{};for(let loop=0;loop<6;loop++){for(const id of sel)if(!p.got[id]&&p.sp>=skCost(p,id)){p.got[id]=1;grant(p,id,false)}
    if(sel.every(id=>p.got[id])){p.sp-=skCost(p,sel[2]);p.got={};if(p===me)ann('STREAKS RESET','Keep going — earn them all again','#ffb02e');continue}break}}
function grant(p,id,bonus){if(bonus)(p.bonus=p.bonus||[]).push(id);else{p.inv=p.inv||{};p.inv[id]=(p.inv[id]||0)+1}
  if(p===me){const key=bonus?keyName(B('s4')):keyName(B('s'+(selOf(me).indexOf(id)+1)));ann(SK[id].n+' READY',`Press ${key} to use`,'#4fd6e8');sfx('ksready')}
  else if(p.bot&&(!NET.on||NET.host))botQueue(p,id,bonus,R(.7,2.6))}
function botQueue(p,id,bonus,d){(p.ksQ=p.ksQ||[]).push({id,bonus,t:T+d})}
/* every kill: called from killFx on every client; only you (and bots on the host) actually bank points */
function scoreKill(q,from,hs){
  if(!from||from===q)return;const streakKill=!!STREAK_DMG;
  const fb=!firstBlood&&!streakKill;if(fb)firstBlood=true;
  for(const[p,t]of(q.hitBy||new Map()))if(p!==from&&T-t<6&&!(MODE.team&&p.team===q.team))award(p,50,'ASSIST','#cfc6b8');q.hitBy=new Map();
  if(streakKill){if(from===me)pop(`${STREAK_DMG} KILL`,'#a89d8f');from.score=(from.score||0)+100;return}
  const lines=[[100,'KILL','#fff']];if(hs)lines.push([20,'HEADSHOT','#ffb02e']);if(KILL_MELEE)lines.push([20,'MELEE','#ffb02e']);
  if(fb)lines.push([50,'FIRST BLOOD','#ff6b5a']);
  const d=Math.hypot(q.x-from.x,q.z-from.z);if(d>=35&&!KILL_MELEE)lines.push([25,'LONGSHOT','#ffe2b8']);
  if(T-(from.colT??-9)<.06&&['snp2','dmr'].includes(curW(from).id)&&!KILL_MELEE)lines.push([50,'COLLATERAL','#ff6b5a']);from.colT=T;
  if(from.lastKiller===q)lines.push([25,'REVENGE','#ffe2b8']);if((q.ks||0)>=3)lines.push([25,'BUZZKILL','#ffe2b8']);
  from.mk=T-(from.mkT||-9)<4?(from.mk||0)+1:1;from.mkT=T;if(from.mk>=2){const mk=({2:[50,'DOUBLE KILL'],3:[75,'TRIPLE KILL'],4:[100,'FURY KILL']})[from.mk]||[150,'FRENZY KILL'];lines.push([mk[0],mk[1],'#ff6b5a'])}
  const ksN=(from.ks||0)+1;if(ksN%5===0)lines.push([50,ksN+' KILL STREAK','#ffb02e']);
  if(MODE===MODES.hp&&HILLS[hill.i]&&(inHill(from,HILLS[hill.i])||inHill(q,HILLS[hill.i])))lines.push([25,'OBJECTIVE KILL','#4fa3ff']);
  if(MODE.snd&&snd.bomb&&(snd.bomb.carrier===q||q.plantP>0))lines.push([q.plantP>0?50:25,q.plantP>0?'DENIED':'BOMB CARRIER','#4fa3ff']);
  for(const[pts,lab,col]of lines.reverse())award(from,pts,lab,col);q.lastKiller=from}
/* objective points for you: hardpoint time and captures (works for host and guests) */
let objAcc=0,objOwn=-1;
function scoreObjective(dt){if(!me||me.dead||state!=='play')return;
  if(MODE===MODES.hp&&HILLS[hill.i]){const own=hill.state==='ours'?0:hill.state==='theirs'?1:-1,inn=inHill(me,HILLS[hill.i]);
    if(inn&&own===me.team&&objOwn!==me.team)award(me,50,'HARDPOINT SECURED','#4fa3ff');objOwn=own;
    if(inn&&own===me.team){objAcc+=dt;if(objAcc>=2){objAcc-=2;award(me,10,'HARDPOINT','#4fa3ff')}}else objAcc=0}}
function scorePlant(p){award(p,150,'BOMB PLANTED','#ffb02e')}
function scoreDefuse(p){award(p,150,'BOMB DEFUSED','#4fa3ff')}
/* ---------- using streaks ---------- */
function useSlot(i){if(!me||me.dead)return;const id=selOf(me)[i];if(!id||!(me.inv&&me.inv[id]>0))return;activate(me,id,()=>{me.inv[id]--})}
function useBonus(){if(!me||me.dead||!me.bonus||!me.bonus.length)return;const id=me.bonus[0];activate(me,id,()=>{const k=me.bonus.indexOf(id);if(k>=0)me.bonus.splice(k,1)})}
function activate(p,id,consume){if(p.dead||state!=='play')return false;if(empd(p)){if(p===me)pop('SYSTEMS DOWN · ENEMY EMP','#ff6b5a');return false}if(p===me&&(me.drone||me.msl||bmapOpen))return false;
  if(MODE.snd&&snd.phase!=='live'){if(p===me)pop('WAIT FOR THE ROUND TO START','#ff6b5a');return false}
  if(id==='tur'||id==='sam'){const f=dirOf(p.yaw,0),x=p.x+f[0]*1.6,z=p.z+f[2]*1.6,y=floorAt(x,z,.4,p.y+.4);if(Math.abs(y-p.y)>.6||blockedAt(x,z,.5,y+.3,y+1.4)){if(p===me)pop('NO ROOM FOR THE TURRET','#ff6b5a');return false}consume();placeTurret(p,x,y,z,p.yaw,null,true,id);return true}
  if(id==='bomb'){if(p===me){bmapUse=consume;openBombMap();return true}consume();const en=players.filter(q=>!q.dead&&foe(p,q));if(!en.length)return true;const c=en[Math.floor(Math.random()*en.length)];callBombRun(p,c.x,c.z,R(0,6.283),null,true);return true}
  if(id==='uav'){consume();callUav(p,true);return true}
  if(id==='cuav'){consume();callCuav(p,true);return true}
  if(id==='emp'){consume();callEmp(p,true);return true}
  if(id==='heli'){consume();callHeli(p,null,null,true);return true}
  if(id==='care'){const pt=p===me?aimPoint(me,40):[p.x+R(-3,3),p.z+R(-3,3)];if(!pt){pop('NO SPOT FOR A DROP','#ff6b5a');return false}consume();callCare(p,pt[0],pt[1],null,null,true);return true}
  if(id==='drone'){if(p!==me){consume();callUav(p,true);return true}consume();startDrone();return true}
  if(id==='missile'){consume();if(p===me)startMissile();else botMissile(p);return true}
  return false}
/* where the player is looking, clamped to the open map */
function aimPoint(p,maxD){const o=eyeOf(p),d=dirOf(p.yaw,p.pitch),w=rayWorld(o,d,maxD);let x=o[0]+d[0]*Math.min(w.t,maxD),z=o[2]+d[2]*Math.min(w.t,maxD);if(w.b&&w.b!=='ground'){x-=d[0]*.8;z-=d[2]*.8}
  if(!w.b){const f=dirOf(p.yaw,0);x=p.x+f[0]*10;z=p.z+f[2]*10}x=cl(x,-MAP+3,MAP-3);z=cl(z,-MAP+3,MAP-3);if(blockedAt(x,z,.6,.2,1.2)&&blockedAt(p.x,p.z,.6,.2,1.2))return null;if(blockedAt(x,z,.6,.2,1.2)){x=p.x;z=p.z}return[x,z]}
/* big announcement banner */
let annT=0;function ann(t,s,c){const e=$('ksBan');if(!e)return;e.firstChild.textContent=t;e.lastChild.textContent=s||'';e.style.setProperty('--c',c||'#4fd6e8');e.hidden=false;e.classList.remove('go');void e.offsetWidth;e.classList.add('go');annT=2.6}
function annFor(p,mine,friend,enemy,sub){if(p===me)ann(mine,sub||'','#4fd6e8');else if(foe(me,p))ann(enemy,'','#ff5a46');else ann(friend,'','#4fa3ff');sfx(p===me?'ksuse':foe(me,p)?'kswarn':'ksuse')}
/* ---------- UAV / counter-UAV / EMP ---------- */
function callUav(p,local,id){const u={id:id||newId(p),team:p.team,owner:p,t:UAV_T,a0:local?R(0,6.28):1,age:0,air:'UAV'};uavs.push(u);if(local&&NET.on)netSend({t:'ks',k:'uav',i:p.nid,id:u.id});annFor(p,'UAV ONLINE',`${p.name.toUpperCase()}'S UAV ONLINE`,'ENEMY UAV OVERHEAD')}
function callCuav(p,local,id){const u={id:id||newId(p),team:p.team,owner:p,t:CUAV_T,a0:local?R(0,6.28):3,age:0,air:'COUNTER-UAV',cu:1};cuavs.push(u);if(local&&NET.on)netSend({t:'ks',k:'cuav',i:p.nid,id:u.id});annFor(p,'COUNTER-UAV ONLINE','FRIENDLY COUNTER-UAV','ENEMY COUNTER-UAV','')}
function callEmp(p,local){emps.push({owner:p,t:EMP_T});if(local&&NET.on)netSend({t:'ks',k:'emp',i:p.nid});
  uavs=uavs.filter(u=>!foe(u.owner,p));cuavs=cuavs.filter(c=>!foe(c.owner,p));
  if(!NET.on||NET.host){for(const t of turrets)if(t.alive&&foe(t.owner,p))killTurret(t,p);for(const h of helis)if(h.alive&&foe(h.owner,p))killHeli(h,p)}
  if(me&&foe(me,p)){if(me.drone)endDrone(true);if(me.msl)me.msl=null;empFlash=1.6}else empFlash=Math.max(empFlash,.35);
  annFor(p,'EMP DETONATED','FRIENDLY EMP','ENEMY EMP',foe(me,p)?'Your systems are down':'');sfx('emp')}
/* ---------- sentry turret ---------- */
function placeTurret(p,x,y,z,yaw,id,local,kind){const sam=kind==='sam',t={id:id||newId(p),kind:sam?'sam':'tur',owner:p,team:p.team,x,y,z,yaw,pitch:sam?.5:0,t:sam?SAM_T:TUR_T,hp:sam?SAM_HP:TUR_HP,cd:sam?1:0,tgt:null,scan:0,alive:true};
  t.box={x0:x-.4,x1:x+.4,y0:y,y1:y+.98,z0:z-.4,z1:z+.4,tur:t};COLL.push(t.box);turrets.push(t);
  if(local&&NET.on)netSend({t:'ks',k:'tur',i:p.nid,id:t.id,a:[r2(x),r2(y),r2(z),r2(yaw)],kd:t.kind});
  if(sam)annFor(p,'SAM TURRET ONLINE','FRIENDLY SAM TURRET','ENEMY SAM TURRET','Shoots down enemy air support');else if(p===me)pop('SENTRY TURRET DEPLOYED','#4fd6e8');else if(foe(me,p))pop('ENEMY SENTRY TURRET','#ff6b5a');sfx('swap')}
function killTurret(t,by){if(!t.alive)return;t.alive=false;COLL=COLL.filter(b=>b!==t.box);for(let i=0;i<24;i++)parts.push({x:t.x,y:t.y+1,z:t.z,vx:R(-4,4),vy:R(1,6),vz:R(-4,4),t:R(.4,.8),c:i%2?[.25,.25,.25]:[1.9,1.1,.4],s:R(.1,.25)});
  sfx('boom',null,Math.hypot(t.x-camE[0],t.z-camE[2]));if(by&&by!==t.owner&&foe(by,t.owner))award(by,100,t.kind==='sam'?'SAM DESTROYED':'TURRET DESTROYED','#ffb02e',false);if(NET.on&&NET.host)netSend({t:'ks',k:'turdead',id:t.id,f:by?by.nid:null})}
function damageTurret(t,d,from){if(!t.alive||!from||!foe(from,t.owner))return;if(NET.on&&!NET.host){if(from===me){netSend({t:'th',id:t.id,d:Math.round(d),k:me.nid});hitT=.18;hitK=false}return}
  t.hp-=d;if(from===me){hitT=.18;hitK=t.hp<=0}if(t.hp<=0)killTurret(t,from)}
function turretTick(t,dt){t.t-=dt;if(t.t<=0){killTurret(t,null);return}if(t.kind==='sam'){samTick(t,dt);return}t.cd-=dt;t.scan-=dt;const eye=[t.x,t.y+1.15,t.z];
  if(t.scan<=0){t.scan=.2;let best=null,bd=TUR_R;for(const q of players){if(q.dead||!foe(t.owner,q)||q.prot>T||q.cold)continue;const d=Math.hypot(q.x-t.x,q.z-t.z);if(d<bd&&los(eye,[q.x,q.y+1.2,q.z])){bd=d;best=q}}t.tgt=best}
  if(!t.tgt||t.tgt.dead){t.tgt=null;t.yaw+=dt*.6;t.pitch*=.9;return}
  const q=t.tgt,dx=q.x-t.x,dz=q.z-t.z,d=Math.hypot(dx,dz),wy=Math.atan2(-dx,-dz),wp=Math.atan2(q.y+1.1-eye[1],d),dy=wrapA(wy-t.yaw);
  t.yaw+=cl(dy,-dt*4,dt*4);t.pitch+=cl(wp-t.pitch,-dt*3,dt*3);
  if(Math.abs(dy)<.12&&t.cd<=0){t.cd=1/7;gunShot(eye,dirOf(t.yaw+R(-.035,.035),t.pitch+R(-.035,.035)),TUR_R+5,t.owner,18,'TURRET',.7,'smg')}}
/* one bullet from a streak gun: tracer, sound, and damage on the host */
function gunShot(eye,dd,range,owner,dmg,label,muz,snd2){const w=rayShot(eye,dd,range);let tB=w.t,who=null;
  for(const o of players){if(o.dead||!foe(owner,o))continue;const h=hitPlayer(eye,dd,o,tB);if(h&&h.t<tB){tB=h.t;who=o}}
  if(w.gx)glassHits(w.gx,tB,dd);const end=[eye[0]+dd[0]*tB,eye[1]+dd[1]*tB,eye[2]+dd[2]*tB],mz=[eye[0]+dd[0]*muz,eye[1]+dd[1]*muz,eye[2]+dd[2]*muz];tracers.push({a:mz,b:end,t:.05});if(!who&&w.b)decalHit(w.b,end);
  if(me){const dm=Math.hypot(eye[0]-me.x,eye[2]-me.z);if(dm<80)sfx('far',snd2,dm*.7,Math.atan2(eye[0]-me.x,eye[2]-me.z)-me.yaw)}
  if(who&&(!NET.on||NET.host)){STREAK_DMG=label;damage(who,dmg,owner,false);STREAK_DMG=null}}
/* ---------- SAM turret: finds enemy air support and fires homing missiles at it ---------- */
function uavPos(u){const an=u.a0+u.age*.12,r=MAP*.6;return[Math.cos(an)*r,u.cu?58:64,Math.sin(an)*r,an]}
/* every enemy thing in the air this SAM could shoot, with how to read its position and how to kill it */
function airTargets(owner){const L=[];
  for(const u of uavs)if(foe(owner,u.owner))L.push({k:'uav',id:u.id,o:u,pos:()=>uavPos(u),alive:()=>uavs.includes(u)});
  for(const u of cuavs)if(foe(owner,u.owner))L.push({k:'cuav',id:u.id,o:u,pos:()=>uavPos(u),alive:()=>cuavs.includes(u)});
  for(const h of helis)if(h.alive&&h.x!=null&&h.age>2&&foe(owner,h.owner))L.push({k:'heli',id:h.id,o:h,pos:()=>[h.x,h.y,h.z],alive:()=>h.alive});
  for(const r of runs)if(!r.done&&!r.shot&&r.t>.6&&r.t<4.2&&foe(owner,r.owner))L.push({k:'bomb',id:r.id,o:r,pos:()=>planePos(r),alive:()=>!r.done&&!r.shot});
  for(const m of bmsl)if(!m.done&&!m.shot&&m.t<2.2&&foe(owner,m.owner))L.push({k:'bmsl',id:m.id,o:m,pos:()=>bmslPos(m),alive:()=>!m.done&&!m.shot});
  for(const d of drones)if(d.x!=null&&foe(owner,d.owner))L.push({k:'drone',id:d.id,o:d,pos:()=>[d.x,d.y,d.z],alive:()=>drones.includes(d)});
  if(me&&me.drone&&foe(owner,me))L.push({k:'mydrone',id:me.drone.id,o:me.drone,pos:()=>[me.drone.x,me.drone.y,me.drone.z],alive:()=>!!me.drone});
  if(me&&me.msl&&foe(owner,me)&&me.msl.y>12)L.push({k:'mymsl',id:'msl',o:me.msl,pos:()=>[me.msl.x,me.msl.y,me.msl.z],alive:()=>!!me.msl});
  return L}
function samTick(t,dt){t.cd-=dt;t.yaw+=dt*.4;const base=[t.x,t.y+1.5,t.z];const L=airTargets(t.owner).filter(a=>{const p=a.pos();return Math.hypot(p[0]-t.x,p[2]-t.z)<SAM_R&&!samShots.some(s=>s.tg.o===a.o)});
  if(!L.length)return;let best=null,bd=1e9;for(const a of L){const p=a.pos(),d=Math.hypot(p[0]-t.x,p[1]-t.y,p[2]-t.z);if(d<bd){bd=d;best=a}}
  const p=best.pos();t.yaw=Math.atan2(-(p[0]-t.x),-(p[2]-t.z));t.pitch=Math.atan2(p[1]-base[1],Math.hypot(p[0]-t.x,p[2]-t.z));
  if(t.cd>0)return;t.cd=SAM_CD;samShots.push({sam:t,owner:t.owner,tg:best,x:base[0],y:base[1],z:base[2],vx:0,vy:22,vz:0,t:0});
  if(me){const dm=Math.hypot(t.x-me.x,t.z-me.z);sfx('far','sg',dm*.5,Math.atan2(t.x-me.x,t.z-me.z)-me.yaw)}
  if(best.k==='mydrone'||best.k==='mymsl')pop('MISSILE LOCK · SAM','#ff5a46');else if(foe(me,t.owner)&&best.o&&best.o.owner===me)pop('YOUR '+best.k.toUpperCase()+' IS UNDER ATTACK','#ff5a46')}
/* rockets home in on the target; the host (or, for your own drone or missile, you) decides the kill */
function samShotTick(s,dt){s.t+=dt;if(!s.tg.alive()||s.t>7){s.dead=true;return}const p=s.tg.pos(),dx=p[0]-s.x,dy=p[1]-s.y,dz=p[2]-s.z,L=Math.hypot(dx,dy,dz),sp=Math.min(95,30+s.t*45);
  const k=Math.min(1,dt*4.5);s.vx=lerp(s.vx,dx/L*sp,k);s.vy=lerp(s.vy,dy/L*sp,k);s.vz=lerp(s.vz,dz/L*sp,k);s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
  if(Math.random()<.8)parts.push({x:s.x,y:s.y,z:s.z,vx:R(-.4,.4),vy:R(-.4,.4),vz:R(-.4,.4),t:R(.5,.9),c:[.6,.58,.55],s:R(.12,.22)});
  if(L<2.2){s.dead=true;airBoom(p);const g=s.tg;
    if(g.k==='mydrone'){endDrone(true);ann('DRONE SHOT DOWN','Enemy SAM turret','#ff5a46');if(NET.on)netSend({t:'ks',k:'dkill',id:g.id,f:s.owner.nid});return}
    if(g.k==='mymsl'){me.msl=null;mslOut=.5;ann('MISSILE SHOT DOWN','Enemy SAM turret','#ff5a46');return}
    if(g.k==='drone')return;/* the drone's owner decides */
    if(!NET.on||NET.host){samKill(g.k,g.id,s.owner);if(NET.on)netSend({t:'ks',k:'samkill',kk:g.k,id:g.id,f:s.owner.nid})}}}
function airBoom(p){for(let i=0;i<26;i++)parts.push({x:p[0],y:p[1],z:p[2],vx:R(-7,7),vy:R(-3,7),vz:R(-7,7),t:R(.5,1.1),c:i%3?[.3,.28,.26]:[2,1.2,.4],s:R(.2,.45)});if(me)sfx('boom',null,Math.hypot(p[0]-camE[0],p[2]-camE[2])*.5)}
const AIR_N={uav:'UAV',cuav:'COUNTER-UAV',heli:'HELICOPTER',bomb:'BOMBER',bmsl:'MISSILE'};
function samKill(k,id,by){let owner=null;
  if(k==='uav'||k==='cuav'){const A=k==='uav'?uavs:cuavs,u=A.find(u=>u.id===id);if(!u)return;owner=u.owner;airBoom(uavPos(u));if(k==='uav')uavs=uavs.filter(x=>x!==u);else cuavs=cuavs.filter(x=>x!==u)}
  else if(k==='heli'){const h=helis.find(h=>h.id===id);if(!h)return;killHeli(h,by);return}
  else if(k==='bomb'){const r=runs.find(r=>r.id===id);if(!r)return;owner=r.owner;airBoom(planePos(r));r.shot=true;for(const d of r.drops)d.hit=true;r.t=Math.max(r.t,5.9)}
  else if(k==='bmsl'){const m=bmsl.find(m=>m.id===id);if(!m)return;owner=m.owner;airBoom(bmslPos(m));m.shot=m.done=true;m.t=3.2}
  if(by&&owner&&foe(by,owner))award(by,100,(AIR_N[k]||'AIR SUPPORT')+' SHOT DOWN','#ffb02e');
  if(owner===me)ann('YOUR '+(AIR_N[k]||'STREAK')+' WAS SHOT DOWN','','#ff5a46')}
/* ---------- bombing run ---------- */
function callBombRun(p,x,z,a,id,local){const r={id:id||newId(p),owner:p,team:p.team,x,z,a,t:0,drops:[],done:false};
  for(let i=0;i<9;i++){const u=-28+i*7;r.drops.push({u,t:2.2+(u+28)/62,hit:false})}runs.push(r);
  if(local&&NET.on)netSend({t:'ks',k:'bomb',i:p.nid,id:r.id,a:[r2(x),r2(z),r2(a)]});
  annFor(p,'BOMBING RUN INBOUND',`${p.name.toUpperCase()}'S BOMBING RUN`,'ENEMY BOMBING RUN',foe(me,p)?'':'')}
function blast(owner,bx,by,bz,R0,R1,dmg,label){for(let i=0;i<30;i++)parts.push({x:bx,y:by+.4,z:bz,vx:R(-9,9),vy:R(3,13),vz:R(-9,9),t:R(.6,1.2),c:i%3?[.3,.28,.26]:[2,1.2,.4],s:R(.2,.55)});
  addDecal([bx,by+.004,bz],[0,1,0],1);if(me){const dm=Math.hypot(bx-camE[0],bz-camE[2]);sfx('boom',null,dm*.6);shake=Math.max(shake,cl(1-dm/40,0,1)*1.1)}
  if(!NET.on||NET.host){STREAK_DMG=label;for(const q of players){if(q.dead||!foe(owner,q))continue;const dist=Math.hypot(q.x-bx,q.z-bz,(q.y-by)*.5);if(dist<R1)damage(q,dist<R0?dmg:dmg*(1-(dist-R0)/(R1-R0)),owner,false)}
    for(const t of turrets)if(t.alive&&foe(owner,t.owner)&&Math.hypot(t.x-bx,t.z-bz)<R1-1)killTurret(t,owner);STREAK_DMG=null}}
function runTick(r,dt){r.t+=dt;const fx=Math.sin(r.a),fz=-Math.cos(r.a);
  for(const d of r.drops){if(d.hit||r.t<d.t)continue;d.hit=true;const bx=r.x+fx*d.u,bz=r.z+fz*d.u,by=floorAt(bx,bz,.3,60)||0;blast(r.owner,bx,by,bz,3,8,300,'BOMBING RUN')}
  if(r.t>6)r.done=true}
function planePos(r){const fx=Math.sin(r.a),fz=-Math.cos(r.a),u=(r.t-1.2)*62-28;return[r.x+fx*u,46,r.z+fz*u]}
/* ---------- care package ---------- */
function careContent(){const W=[['uav',24],['cuav',16],['drone',12],['tur',16],['bomb',11],['missile',10],['heli',7],['emp',3]];let s=W.reduce((a,b)=>a+b[1],0)*Math.random();for(const[id,w]of W){s-=w;if(s<=0)return id}return'uav'}
function callCare(p,x,z,content,id,local){const c={id:id||newId(p),owner:p,team:p.team,x,z,y:floorAt(x,z,.6,40),cont:content||careContent(),t:0,land:CARE_LAND,alive:true,life:60,capT:0,a:R(0,6.28)};crates.push(c);
  if(local&&NET.on)netSend({t:'ks',k:'care',i:p.nid,id:c.id,a:[r2(x),r2(z)],c:c.cont});annFor(p,'CARE PACKAGE INBOUND','FRIENDLY CARE PACKAGE','ENEMY CARE PACKAGE','Hold E on the crate when it lands')}
function careTick(c,dt){c.t+=dt;if(c.t<c.land){if(Math.random()<dt*14)parts.push({x:c.x+R(-.2,.2),y:c.y+.2,z:c.z+R(-.2,.2),vx:R(-.4,.4),vy:R(2,3.4),vz:R(-.4,.4),t:R(.8,1.4),c:[1.6,.45,.12],s:R(.14,.26)});return}
  if(!c.box){c.box={x0:c.x-.55,x1:c.x+.55,y0:c.y,y1:c.y+.8,z0:c.z-.55,z1:c.z+.55,crate:c};COLL.push(c.box);sfx('boom',null,Math.hypot(c.x-camE[0],c.z-camE[2])*1.8)}
  c.life-=dt;if(c.life<=0){removeCrate(c);return}
  if(c.owner.bot&&(!NET.on||NET.host)&&!c.owner.dead&&c.t>c.land+1.8){takeCrate(c,c.owner,true);return}
  if(me&&!me.dead&&!me.drone&&!me.msl){const near=Math.hypot(me.x-c.x,me.z-c.z)<1.8&&Math.abs(me.y-c.y)<1.4;if(near&&K('act')){c.capT+=dt;if(c.capT>=careNeed(c,me))takeCrate(c,me,true)}else c.capT=0}}
const careNeed=(c,p)=>foe(p,c.owner)?3:.6;
function removeCrate(c){c.alive=false;COLL=COLL.filter(b=>b!==c.box)}
function takeCrate(c,p,local){if(!c.alive)return;removeCrate(c);if(local&&NET.on)netSend({t:'ks',k:'careT',id:c.id,i:p.nid});
  let id=c.cont;if(id==='drone'&&p.bot)id='uav';if(p===me){if(foe(me,c.owner))award(me,50,'CARE PACKAGE STOLEN','#ffb02e',true);sfx('ksready')}grant(p,id,true)}
function crateNear(){if(!me||me.dead)return null;return crates.find(c=>c.alive&&c.t>=c.land&&Math.hypot(me.x-c.x,me.z-c.z)<1.8&&Math.abs(me.y-c.y)<1.4)}
/* ---------- attack helicopter ---------- */
function callHeli(p,id,a,local){const r0=MAP<40?17:36;a=a||[0,0,r0,R(0,6.28),Math.random()<.5?1:-1];const h={id:id||newId(p),owner:p,team:p.team,cx:a[0],cz:a[1],r:a[2],a0:a[3],dir:a[4],age:0,hp:HELI_HP,cd:0,scan:0,tgt:null,burst:0,alive:true,yaw:0,gy:0,gp:0};helis.push(h);
  if(local&&NET.on)netSend({t:'ks',k:'heli',i:p.nid,id:h.id,a:a.map(r2)});annFor(p,'ATTACK HELICOPTER INBOUND','FRIENDLY ATTACK HELICOPTER','ENEMY ATTACK HELICOPTER','')}
function heliPos(h){const k=Math.min(1,h.age/4),out=Math.max(0,(h.age-(HELI_T-4))/4),rr=h.r*(1+(1-k)*2.2+out*2.5),an=h.a0+h.dir*h.age*(7.5/h.r);return[h.cx+Math.cos(an)*rr,(MAP<40?17:25)+Math.sin(h.age*.8)*1.2,h.cz+Math.sin(an)*rr,an]}
function heliTick(h,dt){h.age+=dt;if(h.age>HELI_T+4){h.alive=false;return}const[x,y,z,an]=heliPos(h);h.x=x;h.y=y;h.z=z;h.yaw=Math.atan2(h.dir*Math.sin(an),-h.dir*Math.cos(an))+Math.PI;
  if(h.age<3||h.age>HELI_T)return;h.cd-=dt;h.scan-=dt;const gun=[x,y-1.1,z];
  if(h.scan<=0){h.scan=.35;let best=null,bd=75;for(const q of players){if(q.dead||!foe(h.owner,q)||q.prot>T||q.cold)continue;const d=Math.hypot(q.x-x,q.z-z,q.y-y);if(d<bd&&los(gun,[q.x,q.y+1.2,q.z])){bd=d;best=q}}if(best!==h.tgt){h.tgt=best;h.burst=0}}
  const q=h.tgt;if(!q||q.dead){h.tgt=null;return}const dx=q.x-x,dz=q.z-z,dh=Math.hypot(dx,dz);h.gy=Math.atan2(-dx,-dz);h.gp=Math.atan2(q.y+1.1-gun[1],dh);
  if(h.cd<=0){h.burst++;h.cd=h.burst%10===0?.9:.09;gunShot(gun,dirOf(h.gy+R(-.04,.04),h.gp+R(-.04,.04)),90,h.owner,20,'HELICOPTER',1,'ar')}}
function damageHeli(h,d,from){if(!h.alive||!from||!foe(from,h.owner))return;if(from===me){hitT=.18;hitK=false}if(NET.on&&!NET.host){if(from===me)netSend({t:'ks',k:'hh',id:h.id,d:Math.round(d),i:me.nid});return}
  h.hp-=d;if(h.hp<=0)killHeli(h,from)}
function killHeli(h,by){if(!h.alive)return;h.alive=false;const[x,y,z]=heliPos(h);for(let i=0;i<50;i++)parts.push({x,y,z,vx:R(-8,8),vy:R(-2,8),vz:R(-8,8),t:R(.7,1.4),c:i%3?[.25,.24,.22]:[2,1.1,.35],s:R(.25,.6)});
  if(me){const dm=Math.hypot(x-camE[0],z-camE[2]);sfx('boom',null,dm*.5);shake=Math.max(shake,cl(1-dm/50,0,1)*.6)}
  if(by&&foe(by,h.owner)){award(by,250,'HELICOPTER DESTROYED','#ffb02e');if(foe(me,h.owner))ann('ENEMY HELICOPTER DOWN','','#4fa3ff');else ann('HELICOPTER DESTROYED','','#ff5a46')}
  if(NET.on&&NET.host)netSend({t:'ks',k:'helidead',id:h.id,f:by?by.nid:null})}
/* ---------- recon drone (you fly it; your body stands still) ---------- */
function startDrone(){const id=newId(me);me.drone={id,x:me.x,y:me.y+2.4,z:me.z,yaw:me.yaw,pitch:-.25,t:DRONE_T,hp:DRONE_HP,mk:0,send:0,owner:me};mouse.l=mouse.r=false;adsK=0;if(NET.on)netSend({t:'ks',k:'drone',i:me.nid,id});ann('RECON DRONE','Fly with WASD · Space / crouch for height · E to exit','#ffb02e');sfx('ksuse')}
function endDrone(silent){const d=me.drone;if(!d)return;me.drone=null;if(NET.on)netSend({t:'ks',k:'dd',id:d.id});if(!silent)pop('DRONE OFFLINE','#a89d8f');mslOut=.35}
function droneTick(dt){const d=me.drone;d.t-=dt;if(d.t<=0||me.dead||d.hp<=0||empd(me)){endDrone();return}
  const f=(K('fwd')?1:0)-(K('back')?1:0),s=(K('right')?1:0)-(K('left')?1:0),u=(K('jump')?1:0)-(K('crouch')?1:0),fx=-Math.sin(d.yaw),fz=-Math.cos(d.yaw),rx=Math.cos(d.yaw),rz=-Math.sin(d.yaw),sp=(K('sprint')?16:11)*dt;
  const tryMv=(nx,ny,nz)=>{if(nx<-MAP+1||nx>MAP-1||nz<-MAP+1||nz>MAP-1||ny<.6||ny>30)return false;for(const b of COLL)if(nx>b.x0-.35&&nx<b.x1+.35&&nz>b.z0-.35&&nz<b.z1+.35&&ny>b.y0-.25&&ny<b.y1+.25)return false;return true};
  const nx=d.x+(fx*f+rx*s)*sp,nz=d.z+(fz*f+rz*s)*sp,ny=d.y+u*sp*.8;if(tryMv(nx,d.y,d.z))d.x=nx;if(tryMv(d.x,d.y,nz))d.z=nz;if(tryMv(d.x,ny,d.z))d.y=ny;
  d.mk-=dt;if(d.mk<=0){d.mk=.25;const fw=dirOf(d.yaw,d.pitch),seen=[];for(const q of players){if(q.dead||!foe(me,q)||q.ghost)continue;const v=[q.x-d.x,q.y+1.2-d.y,q.z-d.z],L=Math.hypot(...v);if(L>60)continue;if((v[0]*fw[0]+v[1]*fw[1]+v[2]*fw[2])/L<.72)continue;if(!los([d.x,d.y,d.z],[q.x,q.y+1.2,q.z]))continue;
      if(!(q.markT>T))sfx('hit');q.markT=T+4;q.markBy=me;seen.push(q.nid)}if(NET.on&&seen.length)netSend({t:'ks',k:'mark',i:me.nid,v:seen})}
  d.send-=dt;if(NET.on&&d.send<=0){d.send=.1;netSend({t:'ks',k:'dp',id:d.id,i:me.nid,a:[r2(d.x),r2(d.y),r2(d.z),r2(d.yaw)]})}}
const markedFor=(pl,q)=>q.markT>T&&q.markBy&&(q.markBy===pl||(MODE.team&&q.markBy.team===pl.team));
function damageDrone(dr,d,from){if(from!==me)return;hitT=.18;hitK=false;if(NET.on)netSend({t:'ks',k:'dh',id:dr.id,d:Math.round(d),i:me.nid})}
/* ---------- remote missile ---------- */
function startMissile(){me.msl={x:me.x*.35,y:110,z:me.z*.35+4,yaw:me.yaw,pitch:-1.25,t:0,boost:false};mouse.l=mouse.r=false;adsK=0;if(NET.on)netSend({t:'ks',k:'msl',i:me.nid});ann('REMOTE MISSILE','Steer with the mouse · click to boost','#ffb02e');sfx('ksuse')}
function missileTick(dt){const m=me.msl;m.t+=dt;if(me.dead){me.msl=null;mslOut=.4;return}const d=dirOf(m.yaw,m.pitch),v=(m.boost?78:30)*dt,o=[m.x,m.y,m.z];
  let boom=null;const w=rayWorld(o,d,v+.2);if(w.b||m.y+d[1]*v<=0)boom=[o[0]+d[0]*Math.min(w.t,v),Math.max(0,o[1]+d[1]*Math.min(w.t,v)),o[2]+d[2]*Math.min(w.t,v)];
  if(!boom)for(const q of players)if(!q.dead&&foe(me,q)&&Math.hypot(q.x-m.x,q.y+1-m.y,q.z-m.z)<2.4){boom=[m.x,m.y,m.z];break}
  if(!boom&&m.t>14)boom=[m.x,m.y,m.z];if(boom){me.msl=null;mslOut=.5;missileBoom(me,boom[0],boom[1],boom[2],true);return}
  m.x+=d[0]*v;m.y+=d[1]*v;m.z+=d[2]*v;if(Math.random()<.6)parts.push({x:m.x-d[0]*.6,y:m.y-d[1]*.6,z:m.z-d[2]*.6,vx:R(-.3,.3),vy:R(-.3,.3),vz:R(-.3,.3),t:.5,c:[1.5,.9,.4],s:.16})}
function missileBoom(owner,x,y,z,local){if(local&&NET.on)netSend({t:'ks',k:'mboom',i:owner.nid,a:[r2(x),r2(y),r2(z)]});blast(owner,x,y,z,3.5,9,320,'REMOTE MISSILE');for(let i=0;i<24;i++)parts.push({x,y:y+1,z,vx:R(-6,6),vy:R(4,12),vz:R(-6,6),t:R(.8,1.5),c:[.22,.21,.2],s:R(.4,.8)})}
/* bots: a missile that falls on an enemy (everyone sees it come down) */
function botMissile(p,a,local,id){if(!a){const en=players.filter(q=>!q.dead&&foe(p,q));if(!en.length)return;const c=en[Math.floor(Math.random()*en.length)];a=[c.x+R(-2,2),c.z+R(-2,2)]}
  const mid=id||newId(p);bmsl.push({id:mid,owner:p,tx:a[0],tz:a[1],t:0});if(local!==false&&NET.on&&(NET.host||p===me))netSend({t:'ks',k:'bmsl',i:p.nid,id:mid,a:a.map(r2)});annFor(p,'REMOTE MISSILE','FRIENDLY MISSILE INBOUND','ENEMY MISSILE INBOUND','')}
function bmslTick(m,dt){m.t+=dt;if(m.t>=2.6&&!m.done&&!m.shot){m.done=true;const y=floorAt(m.tx,m.tz,.2,60);blast(m.owner,m.tx,y,m.tz,3.5,9,320,'REMOTE MISSILE')}}
const bmslPos=m=>{const k=Math.min(1,m.t/2.6);return[m.tx+(1-k)*14,95*(1-k),m.tz+(1-k)*6]};
/* ---------- per frame ---------- */
function streakTick(dt){for(const u of uavs){u.t-=dt;u.age+=dt}uavs=uavs.filter(u=>u.t>0);for(const c of cuavs){c.t-=dt;c.age+=dt}cuavs=cuavs.filter(c=>c.t>0);for(const e of emps)e.t-=dt;emps=emps.filter(e=>e.t>0);
  for(const t of turrets)if(t.alive)turretTick(t,dt);turrets=turrets.filter(t=>t.alive);for(const r of runs)runTick(r,dt);runs=runs.filter(r=>!r.done);
  for(const h of helis)if(h.alive)heliTick(h,dt);helis=helis.filter(h=>h.alive);for(const c of crates)if(c.alive)careTick(c,dt);crates=crates.filter(c=>c.alive);
  for(const s of samShots)samShotTick(s,dt);samShots=samShots.filter(s=>!s.dead);
  for(const m of bmsl)bmslTick(m,dt);bmsl=bmsl.filter(m=>m.t<3.2);for(const d of drones)d.ttl-=dt;drones=drones.filter(d=>d.ttl>0);
  if(!NET.on||NET.host)for(const p of players){if(!p.bot||!p.ksQ||!p.ksQ.length||p.dead)continue;const due=p.ksQ.filter(q=>q.t<=T);if(!due.length)continue;p.ksQ=p.ksQ.filter(q=>q.t>T);for(const q of due)botUseStreak(p,q.id,q.bonus)}
  if(me&&me.drone)droneTick(dt);if(me&&me.msl)missileTick(dt);empFlash=Math.max(0,empFlash-dt);mslOut=Math.max(0,mslOut-dt);annT-=dt;if(annT<=0&&$('ksBan'))$('ksBan').hidden=true;scoreObjective(dt);nearTick()}
/* ---------- bots use their streaks soon after earning them ---------- */
function botUseStreak(b,id,bonus){if(state!=='play'||b.dead)return;if(bonus){const k=(b.bonus||[]).indexOf(id);if(k<0)return;if(!activate(b,id,()=>b.bonus.splice(b.bonus.indexOf(id),1)))botQueue(b,id,bonus,3);return}
  if(!b.inv||!(b.inv[id]>0))return;if(!activate(b,id,()=>{b.inv[id]--}))botQueue(b,id,false,3)}
/* ---------- online ---------- */
function ksNet(m){const p=byNid(m.i);if(m.k==='nuke'){if(p)startNuke(p);return}
  switch(m.k){
    case'turdead':{const t=turrets.find(t=>t.id===m.id);if(t)killTurret(t,byNid(m.f));break}
    case'helidead':{const h=helis.find(h=>h.id===m.id);if(h)killHeli(h,byNid(m.f));break}
    case'hh':if(NET.host){const h=helis.find(h=>h.id===m.id);if(h&&p)damageHeli(h,Math.min(+m.d||0,200),p)}break;
    case'careT':{const c=crates.find(c=>c.id===m.id);if(c&&p)takeCrate(c,p,false);break}
    case'dp':{let d=drones.find(d=>d.id===m.id);if(!d){d={id:m.id,owner:p,hp:DRONE_HP};drones.push(d)}[d.x,d.y,d.z,d.yaw]=m.a;d.ttl=.6;break}
    case'dd':drones=drones.filter(d=>d.id!==m.id);break;
    case'dh':if(me&&me.drone&&me.drone.id===m.id){me.drone.hp-=+m.d||0;if(me.drone.hp<=0){netSend({t:'ks',k:'dkill',id:m.id,f:m.i});endDrone(true);pop('DRONE SHOT DOWN','#ff6b5a')}}break;
    case'dkill':drones=drones.filter(d=>d.id!==m.id);if(m.f===me.nid)award(me,100,'DRONE DESTROYED','#ffb02e');break;
    case'mark':if(p)for(const n of m.v||[]){const q=byNid(n);if(q){q.markT=T+4;q.markBy=p}}break;
    case'samkill':samKill(m.kk,m.id,byNid(m.f));break;
    case'akill':if(NET.host){samKill(m.kk,m.id,byNid(m.f));netSend({t:'ks',k:'samkill',kk:m.kk,id:m.id,f:m.f})}break;
    case'mboom':if(p)missileBoom(p,m.a[0],m.a[1],m.a[2],false);break;
    default:if(!p)break;
      if(m.k==='uav')callUav(p,false,m.id);else if(m.k==='cuav')callCuav(p,false,m.id);else if(m.k==='emp')callEmp(p,false);
      else if(m.k==='tur')placeTurret(p,m.a[0],m.a[1],m.a[2],m.a[3],m.id,false,m.kd);else if(m.k==='bomb')callBombRun(p,m.a[0],m.a[1],m.a[2],m.id,false);
      else if(m.k==='heli')callHeli(p,m.id,m.a,false);else if(m.k==='care')callCare(p,m.a[0],m.a[1],m.c,m.id,false);
      else if(m.k==='bmsl')botMissile(p,m.a,false,m.id);else if(m.k==='msl')annFor(p,'','FRIENDLY REMOTE MISSILE','ENEMY REMOTE MISSILE INBOUND','');
      else if(m.k==='drone'){drones.push({id:m.id,owner:p,x:p.x,y:p.y+2.4,z:p.z,yaw:p.yaw,hp:DRONE_HP,ttl:1});if(foe(me,p))ann('ENEMY RECON DRONE','Shoot it down','#ff5a46')}}}
/* ---------- shooting streaks: called from fire() for each bullet ---------- */
function rayStreaks(o,d,tB){let best=null,bt=tB;const sph=(c,r)=>{const v=[c[0]-o[0],c[1]-o[1],c[2]-o[2]],t=v[0]*d[0]+v[1]*d[1]+v[2]*d[2];if(t<0)return-1;const q=[v[0]-d[0]*t,v[1]-d[1]*t,v[2]-d[2]*t];return q[0]*q[0]+q[1]*q[1]+q[2]*q[2]<r*r?t:-1};
  for(const h of helis){if(!h.alive||h.x==null)continue;const t=sph([h.x,h.y,h.z],2.3);if(t>=0&&t<bt){bt=t;best={h}}}
  for(const dr of drones){if(dr.x==null)continue;const t=sph([dr.x,dr.y,dr.z],.5);if(t>=0&&t<bt){bt=t;best={dr}}}
  return best?{t:bt,...best}:null}
/* ---------- HUD ---------- */
function streakHud(){if(!me)return;const sel=selOf(me),inv=me.inv||{},got=me.got||{},sp=Math.max(0,Math.round(me.sp||0)),off=empd(me);
  const row=(key,id,cnt,pr,earned,tag)=>`<div class="sk ${cnt>0&&!off?'rdy':''} ${earned?'got':''}"><kbd>${key}</kbd><span>${SK[id].n}</span><i><u style="width:${Math.round(pr*100)}%"></u></i><b>${off?'JAMMED':cnt>0?'READY'+(cnt>1?' ×'+cnt:''):tag}</b></div>`;
  let h=`<div class="skh"><span>SCORESTREAK</span><b>${sp}</b></div>`+sel.map((id,i)=>row(keyName(B('s'+(i+1))),id,inv[id]||0,got[id]?1:Math.min(1,sp/skCost(me,id)),got[id],skCost(me,id))).join('');
  if(me.bonus&&me.bonus.length)h+=row(keyName(B('s4')),me.bonus[0],me.bonus.length,1,false,'BONUS').replace('class="sk','class="sk bonus');
  if(h!==ksHtml){ksHtml=h;$('streaks').innerHTML=h}
  const c=crateNear(),pr=$('prog');if(c&&K('act')&&c.capT>0){pr.hidden=false;pr.firstChild.textContent=foe(me,c.owner)?'STEALING':'CAPTURING';pr.lastChild.firstChild.style.width=Math.min(100,c.capT/careNeed(c,me)*100)+'%'}}
function streakHint(){if(!me||me.dead)return'';if(me.drone)return`RECON DRONE · ${Math.ceil(me.drone.t)}s · ${keyName(B('act'))} TO EXIT`;if(me.msl)return me.msl.boost?'BOOSTING':'CLICK TO BOOST';const c=crateNear();if(c)return`HOLD  [${keyName(B('act'))}]  TO ${foe(me,c.owner)?'STEAL':'CAPTURE'} · ${SK[c.cont].n}`;return''}
/* camera while flying a drone or a missile */
function streakView(){if(!me||state!=='play')return null;if(me.drone){const d=me.drone;return{eye:[d.x,d.y,d.z],yaw:d.yaw,pitch:d.pitch,fov:80*Math.PI/180}}if(me.msl){const m=me.msl;return{eye:[m.x,m.y,m.z],yaw:m.yaw,pitch:m.pitch,fov:(m.boost?78:62)*Math.PI/180}}return null}
function streakMouse(mx,my,k){if(me.drone){me.drone.yaw-=mx*k;me.drone.pitch=cl(me.drone.pitch-my*k*(S.invertY?-1:1),-1.4,1.2);return true}if(me.msl){me.msl.yaw-=mx*k*.7;me.msl.pitch=cl(me.msl.pitch-my*k*.7*(S.invertY?-1:1),-1.5,-.55);return true}return false}
/* ---------- drawing ---------- */
let HELI_M=null,DRONE_M=null,CRATE_M=null,MSL_M=null,SAM_M=null;
function ksMeshes(){if(HELI_M)return;const mm=MAT;MAT=0;let a=[];const O=[.24,.27,.2],O2=[.17,.19,.15],G=[.12,.16,.2],K2=[.08,.08,.08];
  box(a,0,-.8,0,1.5,1.4,3.8,O);box(a,0,-.5,-2.1,1.2,1,.7,G);box(a,0,-.15,1.4,1,.5,1.2,O2);box(a,0,-.45,4,.45,.45,4.4,O);box(a,0,-.45,6.1,.12,1.4,.8,O2);box(a,0,-.35,6,1.6,.1,.5,O2);
  for(const s of[-1,1]){box(a,s*1.25,-.55,-.2,1.1,.12,.6,O2);box(a,s*1.7,-.75,-.2,.35,.35,1.4,K2);box(a,s*.75,-1.35,0,.1,.1,3.2,K2);box(a,s*.75,-1.25,-.9,.08,.3,.08,K2);box(a,s*.75,-1.25,.9,.08,.3,.08,K2)}
  box(a,0,-1.25,-1.6,.3,.3,.5,K2);box(a,0,.35,0,.18,.3,.18,K2);HELI_M=mkVBO(a);
  a=[];box(a,0,0,0,.42,.16,.42,[.16,.17,.18]);for(const[x,z]of[[-.32,-.32],[.32,-.32],[-.32,.32],[.32,.32]]){box(a,x,.04,z,.06,.05,.06,K2);box(a,x,.1,z,.34,.015,.06,[.3,.3,.3]);box(a,x,.1,z,.06,.015,.34,[.3,.3,.3])}box(a,0,-.12,-.18,.12,.1,.1,K2);DRONE_M=mkVBO(a);
  a=[];box(a,0,0,0,1.1,.8,1.1,[.3,.32,.24]);box(a,0,.3,0,1.14,.12,1.14,[.75,.6,.15]);box(a,0,0,0,1.14,.8,.12,[.18,.19,.15]);box(a,0,0,0,.12,.8,1.14,[.18,.19,.15]);CRATE_M=mkVBO(a);
  a=[];box(a,0,-.15,-.9,.3,.3,1.8,[.6,.6,.58]);box(a,0,-.15,-1.15,.2,.2,.3,[.9,.3,.1]);MSL_M=mkVBO(a);
  a=[];box(a,0,-.25,.05,.9,.35,.5,[.22,.24,.2]);for(const x of[-.22,.22])for(const y of[0,.26])box(a,x,y-.05,-.15,.22,.22,1.1,[.3,.33,.27]);for(const x of[-.22,.22])for(const y of[0,.26])box(a,x,y-.01,-.71,.14,.14,.02,[.06,.06,.06]);box(a,.48,-.1,.1,.12,.4,.3,[.15,.16,.14]);SAM_M=mkVBO(a);MAT=mm}
function streakDraw(){ksMeshes();const now=performance.now()/1000,lt=(on,c)=>{gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,c)};
  for(const u of uavs.concat(cuavs)){const p=uavPos(u);gl.uniform3fv(U.uTint,u.cu?[.55,.6,.5]:[.8,.8,.8]);gl.uniformMatrix4fv(U.uM,false,modelM(p[0],p[1],p[2],-p[3],0,.55));draw(M.plane)}
  for(const s of samShots){gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(s.x,s.y,s.z,Math.atan2(-s.vx,-s.vz),Math.atan2(s.vy,Math.hypot(s.vx,s.vz)),.5));draw(MSL_M);gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,[2.2,1.3,.5]);gl.uniformMatrix4fv(U.uM,false,modelM(s.x,s.y,s.z,0,0,.12));draw(M.cube);gl.uniform1f(U.uEm,0)}
  for(const h of helis){if(h.x==null)continue;gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(h.x,h.y,h.z,h.yaw,.08));draw(HELI_M);
    gl.uniform3fv(U.uTint,[.15,.15,.15]);for(const k of[0,1.5708]){gl.uniformMatrix4fv(U.uM,false,mul(modelM(h.x,h.y+.5,h.z,now*22+k,0),new Float32Array([7,0,0,0,0,.05,0,0,0,0,.35,0,0,0,0,1])));draw(M.cube)}
    gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,foe(me,h.owner)?[2.2,.3,.25]:[.4,1,2.2]);if(Math.floor(now*2)%2){gl.uniformMatrix4fv(U.uM,false,modelM(h.x,h.y-1.4,h.z,0,0,.08));draw(M.cube)}gl.uniform1f(U.uEm,0)}
  for(const c of crates){if(!c.alive)continue;let y=c.y;if(c.t<c.land){const k=(c.t-(c.land-CARE_DESC))/CARE_DESC;if(k<0){const fx=Math.sin(c.a),fz=-Math.cos(c.a),u=(c.t-(c.land-CARE_DESC-.6))*55;gl.uniform3fv(U.uTint,[.85,.85,.8]);gl.uniformMatrix4fv(U.uM,false,modelM(c.x+fx*u,40,c.z+fz*u,-c.a,0,1.1));draw(M.plane);continue}y=c.y+(1-k)*(1-k*.35)*38}
    gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(c.x,y,c.z,c.a,0));draw(CRATE_M);
    if(c.t<c.land){gl.uniform3fv(U.uTint,[.85,.82,.75]);gl.uniformMatrix4fv(U.uM,false,mul(modelM(c.x,y+2.4,c.z,c.a,0),new Float32Array([2.4,0,0,0,0,.12,0,0,0,0,2.4,0,0,0,0,1])));draw(M.cube)}
    else{gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,foe(me,c.owner)?[2,.4,.3]:[.4,1.2,2.2]);gl.uniformMatrix4fv(U.uM,false,modelM(c.x,c.y+.95,c.z,now,0,.08));draw(M.cube);gl.uniform1f(U.uEm,0)}}
  for(const d of drones){if(d.x==null)continue;gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(d.x,d.y,d.z,d.yaw,0));draw(DRONE_M);gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,foe(me,d.owner)?[2.2,.3,.2]:[.4,1,2.2]);if(Math.floor(now*3)%2){gl.uniformMatrix4fv(U.uM,false,modelM(d.x,d.y-.1,d.z,0,0,.05));draw(M.cube)}gl.uniform1f(U.uEm,0)}
  for(const m of bmsl){const p=bmslPos(m);gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(p[0],p[1],p[2],0,-1.35,1.4));draw(MSL_M);if(Math.random()<.5)parts.push({x:p[0],y:p[1]+1,z:p[2],vx:0,vy:0,vz:0,t:.6,c:[1.4,.8,.35],s:.3})}
  gl.uniform3fv(U.uTint,[1,1,1])}
/* care packages: an icon you can see through walls anywhere on the map, and on the minimap */
function crateIcons(W2,H2,dp){const R0=MMR*dp,cx=16*dp+R0,cy=16*dp+R0,sc=R0/(MAP<40?26:45),now=performance.now();
  for(const c of crates){if(!c.alive)continue;const fr=!foe(me,c.owner),col=fr?'79,163,255':'255,90,70',landed=c.t>=c.land;
    const k=landed?0:Math.max(0,(c.t-(c.land-CARE_DESC))/CARE_DESC),y=landed?c.y:(c.t<c.land-CARE_DESC?c.y:c.y+(1-k)*(1-k*.35)*38);
    const sp=project([c.x,y+(landed?1.5:1),c.z]);if(sp){const d=Math.hypot(c.x-me.x,c.z-me.z),s=(d<8?15:12)*dp,al=landed?1:.6+.4*Math.sin(now/140);
      ox.fillStyle=`rgba(14,12,10,${.75*al})`;ox.strokeStyle=`rgba(${col},${al})`;ox.lineWidth=2*dp;ox.beginPath();ox.rect(sp[0]-s,sp[1]-s,2*s,2*s);ox.fill();ox.stroke();
      ox.fillStyle=`rgba(${col},${al})`;ox.fillRect(sp[0]-s*.55,sp[1]-s*.38,s*1.1,s*.85);ox.fillStyle=`rgba(14,12,10,${al})`;ox.fillRect(sp[0]-s*.08,sp[1]-s*.38,s*.16,s*.85);ox.fillRect(sp[0]-s*.55,sp[1]-s*.05,s*1.1,s*.12);
      ox.font=`700 ${11*dp}px Rajdhani,sans-serif`;ox.textAlign='center';ox.textBaseline='top';ox.fillStyle=`rgba(255,255,255,${al})`;ox.fillText(landed?Math.round(d)+'m':'INBOUND',sp[0],sp[1]+s+3*dp)}
    let mx=(c.x-me.x)*sc,mz=(c.z-me.z)*sc;const co=Math.cos(me.yaw),si=Math.sin(me.yaw);let rx=mx*co-mz*si,rz=mx*si+mz*co;const L=Math.hypot(rx,rz),lim=R0-8*dp;if(L>lim){rx*=lim/L;rz*=lim/L}
    ox.fillStyle=`rgb(${col})`;ox.strokeStyle='#111';ox.lineWidth=1.5*dp;ox.beginPath();ox.rect(cx+rx-5*dp,cy+rz-5*dp,10*dp,10*dp);ox.fill();ox.stroke()}}
/* overlay bits drawn on the 2D canvas: marked enemies, drone / missile screens, EMP static */
function streakOverlay(W2,H2,dp){nukeOverlay(ox,W2,H2);preOverlay(ox,W2,H2);const sv=streakView();if(me.blindT>T){ox.fillStyle=`rgba(255,255,255,${Math.min(1,(me.blindT-T)/1.2)})`;ox.fillRect(0,0,W2,H2)}if(me.stunT>T){ox.fillStyle=`rgba(120,170,255,${Math.min(.25,(me.stunT-T)*.1)})`;ox.fillRect(0,0,W2,H2)}compassShots(W2,dp);hillNext(W2,H2,dp);if(!empd(me))crateIcons(W2,H2,dp);
  for(const q of players){if(q.dead||!foe(me,q)||!markedFor(me,q))continue;const s=project([q.x,q.y+2.1,q.z]);if(!s)continue;const r=7*dp,al=.6+.4*Math.sin(performance.now()/120);ox.fillStyle=`rgba(255,70,50,${al})`;ox.beginPath();ox.moveTo(s[0],s[1]-r);ox.lineTo(s[0]+r,s[1]);ox.lineTo(s[0],s[1]+r);ox.lineTo(s[0]-r,s[1]);ox.fill()}
  if(me.msl){ox.fillStyle='rgba(10,14,12,.28)';ox.fillRect(0,0,W2,H2);for(const q of players){if(q.dead)continue;const s=project([q.x,q.y+1,q.z]);if(!s)continue;const r=16*dp;ox.strokeStyle=foe(me,q)?'rgba(255,60,40,.95)':'rgba(80,170,255,.8)';ox.lineWidth=2*dp;ox.strokeRect(s[0]-r,s[1]-r,2*r,2*r)}}
  if(sv&&(me.drone||me.msl)){ox.strokeStyle='rgba(255,255,255,.7)';ox.lineWidth=2*dp;const m=Math.min(W2,H2)*.2,L=40*dp;for(const[x,y,sx,sy]of[[m,m,1,1],[W2-m,m,-1,1],[m,H2-m,1,-1],[W2-m,H2-m,-1,-1]]){ox.beginPath();ox.moveTo(x,y+sy*L);ox.lineTo(x,y);ox.lineTo(x+sx*L,y);ox.stroke()}
    ox.beginPath();ox.arc(W2/2,H2/2,22*dp,0,7);ox.moveTo(W2/2-40*dp,H2/2);ox.lineTo(W2/2-26*dp,H2/2);ox.moveTo(W2/2+26*dp,H2/2);ox.lineTo(W2/2+40*dp,H2/2);ox.stroke();
    ox.font=`700 ${15*dp}px Rajdhani,sans-serif`;ox.fillStyle='rgba(255,255,255,.85)';ox.textAlign='center';ox.textBaseline='top';
    if(me.drone)ox.fillText(`RECON DRONE   ${Math.ceil(me.drone.t)}s   HP ${Math.max(0,Math.round(me.drone.hp/DRONE_HP*100))}%`,W2/2,H2-m+10*dp);else ox.fillText(`REMOTE MISSILE   ALT ${Math.round(me.msl.y)}m`,W2/2,H2-m+10*dp);
    for(let i=0;i<40;i++){ox.fillStyle=`rgba(255,255,255,${Math.random()*.05})`;ox.fillRect(0,Math.random()*H2,W2,1.5*dp)}}
  const st=Math.max(mslOut*2,empFlash>1?(empFlash-1)*1.6:0);if(st>0){for(let i=0;i<120;i++){const g=Math.random()*255|0;ox.fillStyle=`rgba(${g},${g},${g},${Math.min(.9,st)})`;ox.fillRect(Math.random()*W2,Math.random()*H2,Math.random()*120*dp,2*dp+Math.random()*6*dp)}}
  if(empd(me)){if(Math.random()<.06){ox.fillStyle='rgba(255,255,255,.12)';ox.fillRect(0,Math.random()*H2,W2,(4+Math.random()*30)*dp)}ox.font=`700 ${14*dp}px Rajdhani,sans-serif`;ox.fillStyle=`rgba(255,90,70,${.6+.4*Math.sin(performance.now()/150)})`;ox.textAlign='center';ox.textBaseline='top';ox.fillText('SYSTEMS OFFLINE · ENEMY EMP',W2/2,44*dp)}}
/* ---------- loadout cards for streaks ---------- */
function streakCards(cardCls,sel){return `<p class="skpick" style="grid-column:1/-1;margin:0 0 4px;color:var(--dim);font-size:13px;letter-spacing:1px">PICK 3 · ${sel.length}/3 CHOSEN · they unlock in order of cost</p>`+SK_IDS.map(id=>{const s=SK[id],on=sel.includes(id);
  return `<div class="${cardCls} skc ${on?'on':''}" data-sk="${id}"><h3>${s.n}</h3><p style="margin:2px 0 6px;color:var(--y);font-weight:700;letter-spacing:1px">${s.c} POINTS</p><p>${s.d}</p>${on?`<p class="skn" style="color:var(--y);font-weight:700">✓ KEY ${keyName(B('s'+(pickStreaks(sel).indexOf(id)+1)))}</p>`:''}</div>`}).join('')}
function toggleStreak(id){let L=(S.streaks&&S.streaks.length?S.streaks:DEF_STREAKS).slice();if(L.includes(id))L=L.filter(x=>x!==id);else{if(L.length>=3)L.shift();L.push(id)}S.streaks=L;save()}
/* ---------- bombing run map: aim with the mouse, rotate with the wheel or Q/E, click to call it in ---------- */
function openBombMap(){bmapOpen=true;clearPlayInput();bmapSel={x:me.x,z:me.z,a:me.yaw*-1};$('bmap').hidden=false;try{if(isLocked())document.exitPointerLock()}catch(e){}drawBombMap()}
function closeBombMap(fire){$('bmap').hidden=true;bmapOpen=false;if(fire&&bmapUse&&!me.dead){bmapUse();callBombRun(me,bmapSel.x,bmapSel.z,bmapSel.a,null,true)}bmapUse=null;lockMouse()}
function bmapXY(e){const c=$('bmapC'),r=c.getBoundingClientRect(),s=r.width/(2*MAP);return{x:(e.clientX-r.left)/s-MAP,z:(e.clientY-r.top)/s-MAP}}
function drawBombMap(){if(!bmapOpen)return;const c=$('bmapC'),sz=Math.min(innerWidth*.7,innerHeight*.72)|0,dp=devicePixelRatio||1;if(c.width!==sz*dp){c.width=c.height=sz*dp;c.style.width=c.style.height=sz+'px'}
  const g=c.getContext('2d'),W=c.width,s=W/(2*MAP),X=x=>(x+MAP)*s,Z=z=>(z+MAP)*s;g.fillStyle='#2b241d';g.fillRect(0,0,W,W);
  g.fillStyle='#3a332b';g.fillRect(X(-7),0,14*s,W);g.fillRect(0,Z(-7),W,14*s);g.strokeStyle='rgba(255,255,255,.05)';for(let i=-MAP;i<=MAP;i+=15){g.beginPath();g.moveTo(X(i),0);g.lineTo(X(i),W);g.moveTo(0,Z(i));g.lineTo(W,Z(i));g.stroke()}
  for(const b of COLL){if(b.y1<1.2||b.x1-b.x0>60||b.z1-b.z0>60)continue;g.fillStyle=b.y1>3?'#77695a':'#5a5046';g.fillRect(X(b.x0),Z(b.z0),(b.x1-b.x0)*s,(b.z1-b.z0)*s)}
  const seeAll=uavFor(me);for(const p of players){if(p.dead)continue;const mine=p===me,fr=!foe(me,p);if(!mine&&!fr&&!(seeAll&&!p.ghost)&&!markedFor(me,p))continue;g.fillStyle=mine?'#4fd6e8':fr?'#4fa3ff':'#ff5a46';g.beginPath();g.arc(X(p.x),Z(p.z),(mine?6:4.5)*dp,0,7);g.fill()}
  const fx=Math.sin(bmapSel.a),fz=-Math.cos(bmapSel.a),L=28;g.strokeStyle='rgba(255,80,60,.9)';g.lineWidth=14*s;g.lineCap='round';g.globalAlpha=.35;g.beginPath();g.moveTo(X(bmapSel.x-fx*L),Z(bmapSel.z-fz*L));g.lineTo(X(bmapSel.x+fx*L),Z(bmapSel.z+fz*L));g.stroke();g.globalAlpha=1;
  g.lineWidth=2.5*dp;g.strokeStyle='#ff5a46';g.beginPath();g.moveTo(X(bmapSel.x-fx*(L+14)),Z(bmapSel.z-fz*(L+14)));g.lineTo(X(bmapSel.x+fx*(L+10)),Z(bmapSel.z+fz*(L+10)));g.stroke();
  const ax=X(bmapSel.x+fx*(L+14)),az=Z(bmapSel.z+fz*(L+14));g.fillStyle='#ff5a46';g.beginPath();g.moveTo(ax,az);g.lineTo(ax-fx*14*dp-fz*8*dp,az-fz*14*dp+fx*8*dp);g.lineTo(ax-fx*14*dp+fz*8*dp,az-fz*14*dp-fx*8*dp);g.fill();
  g.strokeStyle='#fff';g.lineWidth=1.5*dp;g.beginPath();g.arc(X(bmapSel.x),Z(bmapSel.z),9*dp,0,7);g.stroke();requestAnimationFrame(drawBombMap)}
function bmapWire(){const c=$('bmapC');c.onmousemove=e=>{const p=bmapXY(e);bmapSel.x=cl(p.x,-MAP+4,MAP-4);bmapSel.z=cl(p.z,-MAP+4,MAP-4)};
  c.onwheel=e=>{e.preventDefault();bmapSel.a+=e.deltaY>0?.15:-.15};c.onclick=()=>closeBombMap(true);$('bmapX').onclick=()=>closeBombMap(false);c.oncontextmenu=e=>{e.preventDefault();closeBombMap(false)}}

/* ================= HUD extras: near-win callouts, next hardpoint marker, shots on the compass ================= */
const NEAR={ffa:[5,1],tdm:[10,1],hp:[50,10],snd:[1]};let nearSaid={};
function nearReset(){nearSaid={}}
function nearTick(){if(!me||state!=='play')return;const key=Object.keys(MODES).find(k=>MODES[k]===MODE),th=NEAR[key];if(!th)return;
  const unit=MODE.snd?'ROUND':MODE===MODES.hp?'POINTS':'KILL';
  const sides=MODE.team?[0,1].map(t=>({id:'t'+t,score:tScore[t],mine:t===me.team,name:TEAMS[t].n})):players.map(p=>({id:'p'+nid(p),score:p.k,mine:p===me,name:p.name.toUpperCase()}));
  for(const s of sides){const left=SCORE_LIM-s.score;for(const n of th){if(left!==n)continue;const k=s.id+'_'+n;if(nearSaid[k])continue;nearSaid[k]=1;
      const txt=MODE.snd?'MATCH POINT':`${n} ${unit}${n>1&&unit!=='POINTS'?'S':''} TO WIN`;
      if(s.mine)ann(MODE.team?(MODE.snd?'MATCH POINT':`YOUR TEAM · ${txt}`):txt,'','#4fa3ff');else ann(MODE.team?`ENEMY ${MODE.snd?'MATCH POINT':txt}`:`${s.name} · ${txt}`,'','#ff5a46');sfx(s.mine?'ksready':'kswarn')}}}
/* compass: a red tick for every enemy who fired recently, in the direction of the shot */
function compassShots(W2,dp){if(!me||me.dead||empd(me))return;const cw=380*dp,y0=12*dp,hd=-me.yaw*180/Math.PI,px=cw/150;
  for(const p of players){if(p.dead||!foe(me,p)||p.quiet)continue;const age=T-(p.lastShot||-9);if(age>1.6)continue;const a=-Math.atan2(-(p.x-me.x),-(p.z-me.z))*180/Math.PI;let d=((a-hd)%360+540)%360-180;d=cl(d,-75,75);
    const x=W2/2+d*px,al=Math.min(1,(1.6-age)*1.4);ox.fillStyle=`rgba(255,60,45,${al})`;ox.beginPath();ox.arc(x,y0+27*dp,4.5*dp,0,7);ox.fill()}}
/* next hardpoint: shown in the world through walls during the last 15 seconds */
function hillNext(W2,H2,dp){if(MODE!==MODES.hp||!HILLS.length||hill.t>15||!me)return;const n=HILLS[(hill.i+1)%HILLS.length],s=project([n.x,(n.y||0)+2.4,n.z]);if(!s)return;
  const al=.6+.4*Math.sin(performance.now()/160);ox.strokeStyle=`rgba(255,176,46,${al})`;ox.lineWidth=2*dp;ox.beginPath();ox.moveTo(s[0],s[1]-13*dp);ox.lineTo(s[0]+11*dp,s[1]);ox.lineTo(s[0],s[1]+13*dp);ox.lineTo(s[0]-11*dp,s[1]);ox.closePath();ox.stroke();
  ox.font=`700 ${12*dp}px Rajdhani,sans-serif`;ox.fillStyle=`rgba(255,226,184,${al})`;ox.textAlign='center';ox.textBaseline='top';ox.fillText(`NEXT · ${Math.round(Math.hypot(n.x-me.x,n.z-me.z))}m`,s[0],s[1]+16*dp)}
