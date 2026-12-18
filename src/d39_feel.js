/* ================= Kill feel: confirm line, medals and a kill flash =================
   Every kill you make shows a short confirm under the crosshair (ELIMINATED / HEADSHOT and who), the screen edges flash,
   and medals pop in above it: Double / Triple / Quad Kill and Rampage for kills chained within 4.5 s, Headshot, Longshot (40 m+),
   Point Blank, Melee, First Blood, Revenge (on whoever killed you last), Buzzkill (ending a streak of 3+), plus
   On a Roll / Unstoppable at 5 and 10 kills without dying. Visual only: no sounds were added or changed. */
const MED={lastT:-9,multi:0,fb:false,lastKiller:null,q:[]};
const MED_IC={/* small stroke icons, 24-unit box */
  multi:'<path d="M5 17l4-10 3 6 3-6 4 10"/>',hs:'<circle cx="12" cy="10" r="5"/><path d="M12 2v3M12 15v3M4 10h3M17 10h3"/>',
  long:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  close:'<path d="M5 12h9M10 7l5 5-5 5M18 6v12"/>',melee:'<path d="M6 18L18 6M14 6h4v4M6 14l4 4"/>',
  first:'<path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z"/>',rev:'<path d="M7 7h8a4 4 0 010 8H8M10 12l-3 3 3 3"/>',
  buzz:'<path d="M6 6l12 12M18 6L6 18"/><circle cx="12" cy="12" r="8"/>',roll:'<path d="M13 3L6 13h5l-1 8 7-10h-5z"/>'};
const FEEL_CSS=`#feelBox{position:absolute;left:50%;top:calc(50% + 46px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;z-index:3}
#feelMed{display:flex;gap:10px;min-height:0}
.med{display:flex;flex-direction:column;align-items:center;gap:4px;animation:medIn .32s cubic-bezier(.2,1.6,.4,1) both}
.med.out{animation:medOut .3s ease-in both}
.med i{width:46px;height:52px;display:grid;place-items:center;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:linear-gradient(180deg,#4fd6e8,#2a8ea0);box-shadow:0 0 18px rgba(79,214,232,.5)}
.med.g i{background:linear-gradient(180deg,#ffd76a,#d89a1e)}.med.r i{background:linear-gradient(180deg,#ff7a66,#c23a2a)}
.med svg{width:24px;height:24px;fill:none;stroke:#071018;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.med b{font:700 13px 'Chakra Petch',Arial,sans-serif;letter-spacing:1.5px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.8);white-space:nowrap}
#feelKill{font:700 17px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;color:#e6edf3;text-shadow:0 1px 4px rgba(0,0,0,.85);white-space:nowrap;opacity:0}
#feelKill.on{animation:kIn 1.6s ease-out both}#feelKill em{font-style:normal;color:#4fd6e8}#feelKill.hs em{color:#ffd23a}#feelKill span{color:#b4c2ce;font-weight:500;margin-left:8px}
#pops{top:calc(50% + 160px)!important}
#feelFlash{position:absolute;inset:0;pointer-events:none;opacity:0;box-shadow:inset 0 0 120px 30px rgba(79,214,232,.55);z-index:2}
#feelFlash.hs{box-shadow:inset 0 0 120px 30px rgba(255,210,58,.55)}#feelFlash.on{animation:kFl .35s ease-out both}
@keyframes medIn{from{transform:scale(2.2);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes medOut{to{transform:translateY(-10px);opacity:0}}
@keyframes kIn{0%{opacity:0;transform:scale(1.25)}12%{opacity:1;transform:scale(1)}75%{opacity:1}100%{opacity:0}}
@keyframes kFl{0%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){.med,.med.out,#feelKill.on{animation:none;opacity:1}#feelFlash.on{animation:none;opacity:0}}`;
{const st=document.createElement('style');st.textContent=FEEL_CSS;document.head.appendChild(st)}
function feelEls(){let b=$('feelBox');if(!b){b=document.createElement('div');b.id='feelBox';b.className='out';b.innerHTML='<div id="feelMed"></div><div id="feelKill"></div>';$('hud').appendChild(b);
    const f=document.createElement('div');f.id='feelFlash';$('hud').appendChild(f)}return b}
function medal(name,ic,tone){feelEls();const box=$('feelMed'),el=document.createElement('div');el.className='med'+(tone?' '+tone:'');
  el.innerHTML=`<i><svg viewBox="0 0 24 24" aria-hidden="true">${MED_IC[ic]||MED_IC.roll}</svg></i><b>${name}</b>`;box.appendChild(el);
  while(box.children.length>3)box.firstChild.remove();setTimeout(()=>el.classList.add('out'),1700);setTimeout(()=>el.remove(),2000)}
function killLine(q,hs){feelEls();const k=$('feelKill');k.className='';void k.offsetWidth;k.className='on'+(hs?' hs':'');
  k.innerHTML=`<em>${hs?'HEADSHOT':'ELIMINATED'}</em><span>${esc3(q.name||'')}</span>`;
  const f=$('feelFlash');f.className='';void f.offsetWidth;f.className='on'+(hs?' hs':'')}
{const kf=killFx;killFx=function(q,from,hs){const wasDead=q&&q.dead,fb0=MED.fb,vks=q&&q.ks||0,melee=!!KILL_MELEE,streak=!!STREAK_DMG;kf.apply(this,arguments);
  if(!q||wasDead)return;
  if(q===me&&from&&from!==me){MED.lastKiller=from.name;MED.multi=0}
  if(from!==me||q===me||!state||state!=='play')return;
  /* replace the big centre "ELIMINATED" with the confirm line under the crosshair */
  if(/^(HEADSHOT|ELIMINATED)$/.test($('msg').textContent)){$('msg').textContent='';$('sub').textContent='';msgT=0}
  killLine(q,hs);
  MED.multi=T-MED.lastT<4.5?MED.multi+1:1;MED.lastT=T;const d=Math.hypot(q.x-me.x,q.z-me.z);
  if(MED.multi>=2)medal(['','','DOUBLE KILL','TRIPLE KILL','QUAD KILL'][MED.multi]||'RAMPAGE','multi',MED.multi>=4?'r':'');
  if(!fb0){MED.fb=true;medal('FIRST BLOOD','first','r')}
  if(melee)medal('MELEE','melee');else if(!streak&&d>40)medal('LONGSHOT','long','g');else if(!streak&&d<2.5)medal('POINT BLANK','close');
  if(hs&&!melee)medal('HEADSHOT','hs','g');
  if(MED.lastKiller&&q.name===MED.lastKiller){medal('REVENGE','rev');MED.lastKiller=null}
  if(vks>=3)medal('BUZZKILL','buzz');
  if(me.ks===5)medal('ON A ROLL','roll','g');else if(me.ks===10)medal('UNSTOPPABLE','roll','r')}}
/* someone else drawing first blood counts too */
{const pf=pushFeed;pushFeed=function(from,q){if(from&&q&&from!==q)MED.fb=true;return pf.apply(this,arguments)}}
{const sm=startMatch;startMatch=function(){MED.lastT=-9;MED.multi=0;MED.fb=false;MED.lastKiller=null;return sm.apply(this,arguments)}}
{const so=startOnline;startOnline=function(){MED.lastT=-9;MED.multi=0;MED.fb=false;MED.lastKiller=null;return so.apply(this,arguments)}}
