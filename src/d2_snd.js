/* ================= Search & Destroy ================= */
/* rounds, no respawns, one bomb; Ravens (team 0) attack first, sides swap at half time */
const FREEZE_T=4;let PLANT_T=4,DEFUSE_T=5,BOMB_T=40,ROUND_T=105,HALF=3;
let snd={round:0,att:0,phase:'freeze',t:0,post:0,bomb:null,target:0,specI:0,winMsg:''};
const isSnd=()=>MODE===MODES.snd;
function sndStart(){snd={round:0,att:0,phase:'freeze',t:0,post:0,bomb:null,target:0,specI:0};tScore=[0,0];sndRound()}
function sndRound(){snd.round++;if(snd.round===HALF+1){snd.att=1;msg('SWITCHING SIDES','',2.2,true)}snd.phase='freeze';snd.t=FREEZE_T;matchT=ROUND_T;snd.target=Math.random()<.5?0:1;
  nades=[];picks=[];parts=[];tracers=[];streakReset();
  for(const p of players){p.dead=true;p.respT=0}for(const p of players)spawn(p,true);
  for(const p of players){p.ai.path=null;p.ai.tgt=null;p.ai.look=null;p.plantP=0;p.site=p.bot?(players.indexOf(p)%2):0}
  const atk=players.filter(p=>p.team===snd.att),hum=atk.filter(p=>!p.isBot&&(p===me||p.remote));const pool=NET.on?(hum.length?hum:atk):null;const carrier=NET.on?pool[Math.floor(Math.random()*pool.length)]:(me.team===snd.att?me:atk[Math.floor(Math.random()*atk.length)]);
  snd.bomb={carrier,x:carrier.x,y:0,z:carrier.z,planted:false,site:null,timer:BOMB_T,defP:0,beep:0};
  if(NET.on&&NET.host)netSend({t:'round',r:snd.round,a:snd.att,tg:snd.target,sp:players.map(p=>[p.nid,r2(p.x),r2(p.z),r2(p.yaw),r2(p.y||0)])});
  msg(`ROUND ${snd.round}`,me.team===snd.att?'ATTACK · plant the bomb at A or B':'DEFEND · protect sites A and B',FREEZE_T,true);magKey=''}
function sndEnd(win,why){if(snd.phase==='post')return;snd.phase='post';snd.post=4.5;tScore[win]++;if(NET.on&&NET.host)netSend({t:'rend',w:win,why,ts:tScore,boom:why.includes('destroyed')?1:0});const mine=win===me.team;
  msg(mine?'ROUND WON':'ROUND LOST',why,4,false);sfx(mine?'kill':'hurt');for(const p of players)p.plantP=0}
function alive(t){return players.filter(p=>p.team===t&&!p.dead)}
function sndTick(dt){const B=snd.bomb;
  if(snd.phase==='freeze'){snd.t-=dt;matchT=ROUND_T;if(snd.t<=0){snd.phase='live';goT=performance.now()}return}
  if(snd.phase==='post'){snd.post-=dt;if(snd.post<=0){if(Math.max(...tScore)>=SCORE_LIM)endMatch();else sndRound()}return}
  /* bomb follows its carrier; dropped when the carrier dies; any attacker can pick it up */
  if(!B.planted){if(B.carrier){if(B.carrier.dead){B.x=B.carrier.x;B.y=B.carrier.y;B.z=B.carrier.z;B.carrier=null;if(me.team===snd.att)pop('BOMB DROPPED','#ffb02e')}else{B.x=B.carrier.x;B.y=B.carrier.y;B.z=B.carrier.z}}
    else for(const p of players)if(!p.dead&&p.team===snd.att&&Math.hypot(p.x-B.x,p.z-B.z)<1.3&&Math.abs(p.y-B.y)<1.5){B.carrier=p;if(p===me)pop('YOU HAVE THE BOMB','#ffb02e');break}}
  /* planting and defusing */
  for(const p of players){if(p.dead){p.plantP=0;continue}const act=p===me?(K('act')&&p.ground):p.wantAct;
    if(!B.planted&&B.carrier===p&&act){const st=SITES.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<s.r&&Math.abs(p.y-s.y)<1.5);if(st){p.plantP+=dt;if(p.plantP>=PLANT_T)sndDoPlant(p,st)}else p.plantP=0}
    else if(B.planted&&p.team!==snd.att&&act&&Math.hypot(p.x-B.x,p.z-B.z)<1.7&&Math.abs(p.y-B.y)<1.5){p.plantP+=dt;if(p.plantP>=DEFUSE_T){scoreDefuse(p);sndEnd(1-snd.att,'The bomb was defused');return}}
    else p.plantP=0}
  if(B.planted){B.timer-=dt;B.beep-=dt;if(B.beep<=0){B.beep=B.timer>20?1:B.timer>8?.5:.22;const d=Math.hypot(B.x-camE[0],B.z-camE[2]);sfx('beep',null,d)}
    if(B.timer<=0){sndExplode();sndEnd(snd.att,'The bomb destroyed the target');return}}
  else if(matchT<=0){sndEnd(1-snd.att,'Time ran out');return}
  const aA=alive(snd.att).length,aD=alive(1-snd.att).length;
  if(aD===0){sndEnd(snd.att,'All defenders eliminated');return}
  if(aA===0&&!B.planted){sndEnd(1-snd.att,'All attackers eliminated');return}}
function sndDoPlant(p,st){const B=snd.bomb;B.planted=true;B.site=st;B.carrier=null;B.x=p.x;B.y=p.y;B.z=p.z;B.timer=BOMB_T;p.plantP=0;
  msg('BOMB PLANTED',`Site ${st.n}`,2.2,true);sfx('beep');scorePlant(p);for(const q of players)q.ai.path=null}
function sndBoomFx(){const B=snd.bomb;if(!B)return;sfx('boom',null,Math.hypot(B.x-camE[0],B.z-camE[2])*.4);shake=Math.max(shake,1.2);
  for(let i=0;i<90;i++)parts.push({x:B.x,y:B.y+.5,z:B.z,vx:R(-14,14),vy:R(3,18),vz:R(-14,14),t:R(.8,1.6),c:i%3?[.3,.28,.26]:[2,1.2,.4],s:R(.3,.8)})}
function sndExplode(){const B=snd.bomb;sndBoomFx();
  for(const p of players)if(!p.dead&&Math.hypot(p.x-B.x,p.z-B.z)<15)damage(p,300,null,false)}
/* who is the camera following while you are dead */
function specTarget(){const L=alive(me.team);if(!L.length)return null;return L[((snd.specI%L.length)+L.length)%L.length]}
/* bot objective play: returns true when it set a goal */
function sndBot(b,A){const B=snd.bomb;if(snd.phase!=='live')return true;const atk=b.team===snd.att,hold=(x,z,r,y)=>{const inR=Math.hypot(b.x-x,b.z-z)<r;
    if(inR){if(!A.path||A.pi>=A.path.length){A.holdT=(A.holdT||0)-.18;if(A.holdT<=0){A.holdT=R(2,5);A.path=navToZone(b.x,b.z,{x,z,w:r*1.3,d:r*1.3},b.y);A.pi=1;A.look=R(-3.14,3.14)}}}
    else if(!A.path||A.pi>=A.path.length){A.path=navToZone(b.x,b.z,{x,z,w:r,d:r},b.y);A.pi=1}};
  b.wantAct=false;
  if(atk){if(B.planted){const d=Math.hypot(b.x-B.x,b.z-B.z)||1;if(B.timer<10){if(d<18&&(!A.path||A.pi>=A.path.length||!A.flee)){A.flee=1;A.path=navToZone(b.x,b.z,{x:B.x+(b.x-B.x)/d*24,z:B.z+(b.z-B.z)/d*24,w:8,d:8},b.y);A.pi=1}return true}A.flee=0;hold(B.x,B.z,10);return true}
    if(B.carrier===b){const st=SITES[snd.target];if(Math.hypot(b.x-st.x,b.z-st.z)<st.r-1){A.path=null;b.wantAct=true;A.look=null}else if(!A.path||A.pi>=A.path.length){A.path=navToZone(b.x,b.z,{x:st.x,z:st.z,w:4,d:4},b.y);A.pi=1}return true}
    if(!B.carrier){const near=alive(snd.att).filter(p=>p.bot).sort((p,q)=>Math.hypot(p.x-B.x,p.z-B.z)-Math.hypot(q.x-B.x,q.z-B.z))[0];if(near===b){if(!A.path||A.pi>=A.path.length){A.path=navPath(b.x,b.z,B.x,B.z,b.y,B.y);A.pi=1}return true}}
    const st=SITES[snd.target];hold(st.x,st.z,10);return true}
  else{if(B.planted){const def=alive(b.team).filter(p=>p.bot).sort((p,q)=>Math.hypot(p.x-B.x,p.z-B.z)-Math.hypot(q.x-B.x,q.z-B.z))[0];
      if(def===b&&Math.hypot(b.x-B.x,b.z-B.z)<1.4){A.path=null;b.wantAct=true;return true}if(def===b){if(!A.path||A.pi>=A.path.length){A.path=navPath(b.x,b.z,B.x,B.z,b.y,B.y);A.pi=1}return true}hold(B.x,B.z,8);return true}
    const st=SITES[b.site||0];hold(st.x,st.z,9);return true}}
