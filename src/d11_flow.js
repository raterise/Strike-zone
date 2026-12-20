/* ================= Match flow: class pick before the match, and the tactical nuke ================= */
const PRE_PICK=20,PRE_COUNT=3,NUKE_KS=25,NUKE_T=10;
let preT=0,preSec=-1,preApplied=false,nuke=null,NUKE_WIN=null,goT=0;
/* every match starts with 20 s to pick a class, then 3-2-1 */
function preStart(quick=false){if(window.__noPause&&!window.__pre){preT=0;nuke=null;NUKE_WIN=null;if(!MODE.snd)msg(MODE.n,MODE===MODES.hp?'Hardpoint: '+HILLS[0].n:MODE.sub,2.6);return}preT=(quick?0:PRE_PICK)+PRE_COUNT;preSec=-1;preApplied=false;nuke=null;NUKE_WIN=null;mouse.l=mouse.r=false;
  setTimeout(()=>{if(preT>PRE_COUNT&&state==='play'&&!loadoutOpen)openLoadout()},50)}
function preTick(dt){preT-=dt;msgT-=dt;if(me){me.vx=me.vz=0;adsK=0}
  if(preT>PRE_COUNT){const n=Math.ceil(preT-PRE_COUNT);if(loadoutOpen&&$('loSec'))$('loSec').textContent=n;return}
  if(!preApplied){preApplied=true;if(loadoutOpen)closeLoadout();if(me&&!me.dead){applyLoadout(me);me.wi=0}}
  const s=Math.ceil(preT);if(s!==preSec&&s>0){preSec=s;sfx('ksuse')}
  if(preT<=0){preT=0;goT=performance.now();sfx('ksready');if(MODE.snd&&snd.phase==='freeze'){snd.phase='live';snd.t=0}/* S&D round 1: the big countdown is the freeze, so the round starts on GO */if(!MODE.snd)setTimeout(()=>msg(MODE.n,MODE===MODES.hp?'Hardpoint: '+HILLS[0].n:MODE.sub,2.6),700);if(!isLocked()&&!NET.on)lockMouse()}}
/* picking early skips the wait when playing offline */
function preConfirmed(){if(preT>PRE_COUNT&&!NET.on)preT=PRE_COUNT+.01;if(me&&!me.dead){applyLoadout(me);me.wi=0}}

/* ---- tactical nuke: 25 kills without dying ends the match ---- */
function nukeCheck(p){if(nuke||NUKE_WIN||!p||(p.ks||0)<NUKE_KS||(NET.on&&!NET.host))return;startNuke(p);if(NET.on&&NET.host)netSend({t:'ks',k:'nuke',i:p.nid})}
function startNuke(p){if(nuke)return;nuke={by:p,team:p.team,t:NUKE_T,beep:0,boom:0};NUKE_WIN={by:p,team:p.team};
  const mine=p===me||(MODE.team&&p.team===me.team);ann('TACTICAL NUKE',mine?`${p===me?'You':p.name} called it in · the match ends in ${NUKE_T}`:`${p.name} called in a nuke · ${NUKE_T} seconds`,mine?'#ffb02e':'#ff4b3a');
  feed.unshift({k:p.name,v:'',w:'☢ TACTICAL NUKE',me:p===me,t:8,kc:MODE.team?TEAMS[p.team].css:''});renderFeed()}
function nukeTick(dt){if(!nuke)return;if(nuke.t>0){nuke.t-=dt;nuke.beep-=dt;if(nuke.beep<=0){nuke.beep=1;if(ac){tn(880,.35,.14,'sawtooth',.6);setTimeout(()=>tn(660,.35,.12,'sawtooth',.6),380)}}
    if(nuke.t<=0){nuke.boom=2.2;shake=1.2;sfx('boom',null,0);sfx('boom',null,10)}return}
  nuke.boom-=dt;shake=Math.max(shake,.4);if(nuke.boom<=0){nuke.boom=0;if(!NET.on||NET.host){if(MODE.team){tScore[nuke.team]=Math.max(tScore[nuke.team],tScore[1-nuke.team]+1)}endMatch()}nuke=null}}
function nukeOverlay(g,W2,H2){if(!nuke)return;if(nuke.t>0){const s=Math.ceil(nuke.t),bl=(nuke.t%1)>.5;g.save();g.textAlign='center';g.font=`400 ${Math.round(H2*.05)}px 'Black Ops One',sans-serif`;g.fillStyle=bl?'#ff4b3a':'#ffb02e';g.shadowColor='rgba(0,0,0,.7)';g.shadowBlur=12;
    g.fillText('☢ TACTICAL NUKE ☢',W2/2,H2*.16);g.font=`400 ${Math.round(H2*.09)}px 'Black Ops One',sans-serif`;g.fillText(String(s),W2/2,H2*.27);g.restore();return}
  const k=Math.min(1,nuke.boom/1.2);g.fillStyle=`rgba(255,${Math.round(230*k)},${Math.round(170*k)},${Math.min(1,.4+k)})`;g.fillRect(0,0,W2,H2)}
/* the big pre-match countdown */
function preOverlay(g,W2,H2){const big=(t,sz,c,a)=>{g.save();g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle';g.font=`400 ${Math.round(H2*sz)}px 'Black Ops One',sans-serif`;g.fillStyle=c;g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=18;g.fillText(t,W2/2,H2*.42);g.restore()};
  if(preT>PRE_COUNT){if(!loadoutOpen){g.save();g.textAlign='center';g.font=`700 ${Math.round(H2*.03)}px Rajdhani,sans-serif`;g.fillStyle='#efe6da';g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=8;g.fillText(`MATCH STARTS IN ${Math.ceil(preT-PRE_COUNT)} · press L to change class`,W2/2,H2*.3);g.restore()}return}
  if(preT>0){const s=Math.ceil(preT),f=preT-Math.floor(preT);big(String(s),.2+.06*f,'#4fd6e8',Math.min(1,.4+f));return}
  if(MODE.snd&&snd.phase==='freeze'&&snd.t>0&&snd.t<=PRE_COUNT){const s=Math.ceil(snd.t),f=snd.t-Math.floor(snd.t);big(String(s),.2+.06*f,'#4fd6e8',Math.min(1,.4+f));return}/* later S&D rounds count down the end of the freeze the same way */
  const k=(performance.now()-goT)/900;if(goT&&k<1)big('GO',.18+.05*k,'#7be07b',1-k)}
