/* ================= HOME (design G): the live map behind the menu, tabs along the top, one FIND A MATCH button =================
   FIND A MATCH is Quick Play: a random mode (from the modes ticked in the filter) on a random map that suits it, 7 bots.
   R opens the filter, C opens Custom match, Q / E move between the top tabs (no on-screen hint), Enter finds a match.
   Behind the home screen the menu camera circles each map in turn, fading through black between maps. */
const QP_ALL=['tdm','hp','snd','ctf','ffa','gun'];
const QP_NM={tdm:'Team Deathmatch',hp:'Hardpoint',snd:'Search & Destroy',ctf:'Capture the Flag',ffa:'Free for All',gun:'Gun Game'};
const QP_AB={tdm:'TDM',hp:'Hardpoint',snd:'S&D',ctf:'CTF',ffa:'FFA',gun:'Gun Game'};
function qpModes(){const L=Array.isArray(S.qp)?S.qp.filter(m=>QP_ALL.includes(m)):[];return L.length?L:QP_ALL.slice()}
let qpLast='';
function qpRoll(){const ms=qpModes();let mode,map,n=0;
  do{mode=ms[Math.floor(Math.random()*ms.length)];
    const maps=Object.keys(MAPS).filter(k=>!MAPS[k].local&&(mode!=='ctf'||typeof ctfOk!=='function'||ctfOk(k)));
    map=maps[Math.floor(Math.random()*maps.length)]}while(mode+map===qpLast&&++n<8);
  qpLast=mode+map;return{mode,map}}
/* Quick Play no longer changes the map and mode you picked for Custom match */
startQuickPlay=function(){if(NET.on||NET.creating)return;const r=qpRoll(),keep=S.map;QP_MODE=r.mode;S.map=r.map;
  try{startMatch(true)}finally{S.map=keep;save()}lockMouse()};
$('quickPlay').onclick=()=>startQuickPlay();

const GH_CSS=`
#menu.ng{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
#menu.ng .ngside{flex-direction:row;align-items:center;gap:22px;padding:24px clamp(20px,3vw,44px) 14px;border-right:0;background:linear-gradient(180deg,rgba(8,12,17,.85),rgba(8,12,17,.35));min-height:0}
#menu.ng .nglogo{margin:0 10px 0 0;font-size:24px}
#menu.ng .ngnav{display:flex;align-items:center;gap:6px}
#menu.ng .ltabs{flex-direction:row;gap:4px}
#menu.ng .ltabs button{font-size:16px;letter-spacing:2px;padding:8px 14px;border:0;border-bottom:2px solid transparent;color:#b4c2ce}
#menu.ng .ltabs button.on{background:transparent;border-color:#4fd6e8;color:#e6edf3}#menu.ng .ltabs button.on:before{content:none}
#menu.ng .ngme{margin:0 0 0 auto;border:0;padding:6px 14px 6px 6px;background:rgba(8,12,17,.65);border:1px solid #1f2c38}
#menu.ng.ghome{background:linear-gradient(180deg,rgba(7,11,15,.35) 0%,rgba(7,11,15,0) 28%,rgba(7,11,15,0) 48%,rgba(7,11,15,.9) 100%)}
#menu.ng.ghome .ngside{background:transparent}
#menu.ng.ghome .ngmain{padding-bottom:clamp(24px,5vh,44px)}
#menu.ng #stepH{flex:1;display:flex;flex-direction:column;min-height:0}
#menu.ng #stepH>.nghero,#menu.ng #stepH>.ngcards,#menu.ng #stepH>.ngstats{display:none}
#gHome{flex:1;display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap}
.gst{width:min(580px,100%);display:flex;flex-direction:column;gap:8px}
.gst .glive{font:600 13px 'Chakra Petch',Arial,sans-serif;letter-spacing:3px;color:#4fd6e8;margin-bottom:4px;text-shadow:0 1px 4px rgba(0,0,0,.7)}
.gst button{font-family:'Chakra Petch',Arial,sans-serif;border-radius:0;cursor:pointer;text-align:left;color:#e6edf3}
#menu.ng #quickPlay.gfind{grid-area:auto;background:#4fd6e8;background-image:none;min-height:0}#menu.ng #quickPlay.gfind b{font-size:38px}
.gfind{display:flex;flex-direction:column;gap:6px;padding:24px 26px;background:#4fd6e8;border:0;color:#071018!important}
.gfind b{display:flex;justify-content:space-between;width:100%;font-size:30px;letter-spacing:1px;font-weight:700}.gfind b small{font-size:14px;align-self:center}
.gfind span{font:600 16px Inter,Arial,sans-serif}
.gfind:hover,.gfind:focus-visible{background:#7fe4f0}
.grow{display:flex;gap:8px}
.gsub{flex:1;padding:16px 18px;background:rgba(8,12,17,.8);border:1px solid #2a3a48;font-weight:600;font-size:17px;letter-spacing:1px}
.gsub em{font-style:normal;color:#4fd6e8;margin-right:4px}
.gsub:hover,.gsub:focus-visible,.gbig:hover,.gbig:focus-visible{border-color:#4fd6e8}
.gbig{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:20px 26px;background:rgba(8,12,17,.8);border:1px solid #2a3a48}
.gbig b{font-size:25px;letter-spacing:1px}.gbig span{font:500 15px Inter,Arial,sans-serif;color:#b4c2ce}
.gbig.on{border-left:3px solid #7fd47a}
.gcls{width:min(380px,100%);background:rgba(8,12,17,.86);border:1px solid #2a3a48;padding:18px 20px;display:flex;flex-direction:column;gap:10px}
.gcls .h{display:flex;justify-content:space-between;align-items:baseline;font:600 12px 'Chakra Petch',Arial,sans-serif;letter-spacing:3px;color:#8a9bab}
.gcls .h button{font:600 12px 'Chakra Petch',Arial,sans-serif;letter-spacing:1px;color:#4fd6e8;background:none;border:0;cursor:pointer;padding:4px 0}
.gcls>b{font:700 26px/1 'Chakra Petch',Arial,sans-serif}
.gcls dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:0}.gcls dt,.gcls dd{margin:0;padding:6px 0;border-bottom:1px solid #1f2c38;font-size:14px}.gcls dt{color:#8a9bab}.gcls dd{text-align:right;font-weight:600}
.gcls dl>:nth-last-child(-n+2){border-bottom:0}
#gBack{font:600 14px 'Chakra Petch',Arial,sans-serif;letter-spacing:2px;padding:9px 16px;background:rgba(8,12,17,.75);border:1px solid #2a3a48;color:#e6edf3;cursor:pointer;border-radius:0;margin-right:10px}#gBack:hover,#gBack:focus-visible{border-color:#4fd6e8}#gBack[hidden]{display:none}
#menu.ng .mtop{justify-content:flex-start}#menu.ng .mtop .mbtns{margin-left:auto}
#gFilt{position:fixed;inset:0;z-index:9;display:grid;place-items:center;background:rgba(4,7,10,.6)}#gFilt[hidden]{display:none}
#gFilt .p{width:min(380px,92vw);background:#0b1118;border:1px solid #2a3a48;padding:22px;display:flex;flex-direction:column;gap:8px;color:#e6edf3;font-family:Inter,Arial,sans-serif}
#gFilt h3{margin:0;font:700 20px 'Chakra Petch',Arial,sans-serif;display:flex;justify-content:space-between;align-items:baseline}#gFilt h3 span{font:500 12px Inter,Arial,sans-serif;color:#8a9bab}
#gFilt p{margin:0 0 6px;font-size:13px;color:#8a9bab}
#gFilt label{display:flex;align-items:center;gap:12px;padding:11px 12px;border:1px solid #1f2c38;font-weight:600;font-size:15px;cursor:pointer;color:#b4c2ce}
#gFilt label.on{background:#12303a;border-color:#4fd6e8;color:#e6edf3}#gFilt input{width:18px;height:18px;accent-color:#4fd6e8}
#gFilt .r{display:flex;gap:8px;margin-top:8px}#gFilt .r button{flex:1;padding:11px;background:transparent;border:1px solid #2a3a48;color:#e6edf3;font:600 13px 'Chakra Petch',Arial,sans-serif;cursor:pointer;border-radius:0}
#gFilt .r button.ok{background:#4fd6e8;border-color:#4fd6e8;color:#071018}
@media(max-width:760px){#menu.ng .ngside{flex-wrap:wrap}}`;
{const st=document.createElement('style');st.textContent=GH_CSS;document.head.appendChild(st)}

function ghInit(){if($('gHome'))return;const h=document.createElement('div');h.id='gHome';$('stepH').appendChild(h);
  h.addEventListener('click',e=>{const b=e.target.closest('button[data-g]:not(#quickPlay)');if(!b)return;sfx('swap');ghAct(b.dataset.g)});
  const f=document.createElement('div');f.id='gFilt';f.hidden=true;document.body.appendChild(f);
  f.addEventListener('click',e=>{if(e.target===f)return ghFilt(false);const b=e.target.closest('button[data-f]');if(!b)return;const a=b.dataset.f;
    if(a==='all')S.qp=QP_ALL.slice();else if(a==='one')S.qp=[];else return ghFilt(false);save();ghFiltRender()});
  f.addEventListener('change',e=>{const i=e.target.closest('input[data-m]');if(!i)return;let L=qpModes().filter(m=>m!==i.dataset.m);if(i.checked)L.push(i.dataset.m);
    if(!L.length){i.checked=true;return}S.qp=QP_ALL.filter(m=>L.includes(m));save();ghFiltRender()})}
function ghAct(a){if(a==='find')startQuickPlay();else if(a==='filter')ghFilt(true);else if(a==='custom')goStep(1);else if(a==='online')$('openOnline').click();
  else if(a==='gf'){S.mode='gf';save();startMatch()}else if(a==='class')lobbyTab('weapons')}
function ghFilt(on){const f=$('gFilt');if(!f)return;f.hidden=!on;if(on){ghFiltRender();const i=f.querySelector('input');if(i)i.focus()}else renderMenu()}
function ghFiltRender(){const f=$('gFilt'),L=qpModes(),all=!(Array.isArray(S.qp)&&S.qp.length);
  f.innerHTML=`<div class="p" role="dialog" aria-label="Quick Play filter"><h3>QUICK PLAY FILTER<span>${L.length} of ${QP_ALL.length}</span></h3><p>Find a Match rolls one of the ticked modes on a random map.</p>
    ${QP_ALL.map(m=>`<label class="${L.includes(m)?'on':''}"><input type="checkbox" data-m="${m}" ${L.includes(m)?'checked':''}>${QP_NM[m]}</label>`).join('')}
    <div class="r"><button data-f="all" ${all?'disabled':''}>SELECT ALL</button><button class="ok" data-f="done">DONE</button></div></div>`}
function ghRender(){ghInit();const h=$('gHome');let c=null;try{c=curClass()}catch(e){}
  const L=qpModes(),modes=L.length===QP_ALL.length?'Random mode & map':L.map(m=>QP_AB[m]).join(', ')+' · random map';
  const wn=id=>WEP[id]?WEP[id].n:'—',sec=c&&typeof secOf==='function'?secOf(c):c&&c.sec,leth=c&&LETHALS[c.lethal]?LETHALS[c.lethal].s:'—';
  const sk=(S.streaks&&S.streaks.length?S.streaks:DEF_STREAKS).map(k=>SK[k]?SK[k].n:k).join(' · ');
  const live=typeof mapNameOf==='function'?mapNameOf(MAPID):'';
  const qp0=$('quickPlay');if(qp0&&h.contains(qp0))qp0.remove();
  h.innerHTML=`<div class="gst">${live?`<span class="glive">LIVE · ${esc3(live)}</span>`:''}
      <i id="gQP"></i>
      <div class="grow"><button class="gsub" data-g="filter"><em>R</em>· FILTER MODES</button><button class="gsub" data-g="custom"><em>C</em>· CUSTOM MATCH</button></div>
      <button class="gbig on" data-g="online"><b>PLAY WITH FRIENDS</b><span>Host or join a room</span></button>
      <button class="gbig" data-g="gf"><b>GUNFIGHT</b><span>2v2 · one life · vs bots</span></button></div>
    ${c?`<div class="gcls"><div class="h">ACTIVE CLASS<button data-g="class">CHANGE ›</button></div><b>${esc3(c.n||'')}</b>
      <dl><dt>Primary</dt><dd>${esc3(wn(c.prim))}</dd><dt>Secondary</dt><dd>${esc3(wn(sec))}</dd><dt>Lethal</dt><dd>${esc3(leth)}</dd><dt>Streaks</dt><dd>${esc3(sk)}</dd></dl></div>`:''}`;
  /* the Quick Play button keeps its id (and its click handler) and moves into the stack */
  const qp=qp0,slot=$('gQP');if(qp&&slot){slot.replaceWith(qp);qp.className='gfind';qp.removeAttribute('title');qp.style.backgroundImage='none';
    qp.innerHTML=`<b>FIND A MATCH<small>ENTER</small></b><span>Quick Play · ${esc3(modes)} · 7 bots</span>`}
  const home=typeof lobTab==='undefined'||lobTab==='play';$('menu').classList.toggle('ghome',home&&menuStep===0)}
/* a BACK button on the Custom match screen */
function ghBack(){let b=$('gBack');if(!b){const top=document.querySelector('#menu .mtop');if(!top)return;b=document.createElement('button');b.id='gBack';b.type='button';b.textContent='‹ BACK';
  b.onclick=()=>{sfx('swap');goStep(0)};top.prepend(b)}b.hidden=!(menuStep>0)}
{const _rm=renderMenu;renderMenu=function(){const r=_rm.apply(this,arguments);try{ghBack();ghRender()}catch(e){console.warn(e)}return r}}
{const _gs=goStep;goStep=function(n){const r=_gs.apply(this,arguments);try{ghBack();$('menu').classList.toggle('ghome',(typeof lobTab==='undefined'||lobTab==='play')&&menuStep===0)}catch(e){}return r}}
{const _lt=lobbyTab;lobbyTab=function(t){const r=_lt.apply(this,arguments);try{$('menu').classList.toggle('ghome',t==='play'&&menuStep===0)}catch(e){}return r}}
/* keys on the home screen */
addEventListener('keydown',e=>{if(state!=='menu'||$('menu').hidden||!$('setM').hidden||!$('onM').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=e.target;if(t&&(t.tagName==='INPUT'&&t.type!=='checkbox'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
  const filt=$('gFilt')&&!$('gFilt').hidden;
  if(filt){if(e.code==='Escape'||e.code==='KeyR'){e.preventDefault();e.stopImmediatePropagation();ghFilt(false)}return}
  if(typeof rebinding!=='undefined'&&rebinding)return;
  const tabs=['play','weapons','operators'],cur=typeof lobTab==='undefined'?'play':lobTab;
  if((e.code==='KeyQ'||e.code==='KeyE')&&tabs.includes(cur)&&!(cur==='weapons'&&typeof wNav!=='undefined'&&wNav.length>1)){e.preventDefault();e.stopImmediatePropagation();
    const i=tabs.indexOf(cur)+(e.code==='KeyE'?1:-1);if(i>=0&&i<tabs.length){sfx('swap');lobbyTab(tabs[i])}return}
  if(cur!=='play'||menuStep!==0)return;
  if(e.code==='Enter'&&(!t||t.tagName!=='BUTTON')){e.preventDefault();e.stopImmediatePropagation();startQuickPlay()}
  else if(e.code==='KeyR'){e.preventDefault();e.stopImmediatePropagation();sfx('swap');ghFilt(true)}
  else if(e.code==='KeyC'){e.preventDefault();e.stopImmediatePropagation();sfx('swap');goStep(1)}},true);

/* ---------- the map behind the home screen: a slow high circle around each map, then the next map ---------- */
const GH_ROT=16;/* seconds per map */
const GH={t0:0,fade:0,next:null,list:null};
/* per-map tweaks: c = the point to circle, r = distance, h = height (the yacht sits off the world centre) */
const GH_CAM={meridian:{c:[-38,3,-6],r:42,h:17},ashfall:{h:28},mall:{h:26}};
function ghMaps(){return Object.keys(MAPS).filter(k=>!MAPS[k].local)}
function ghFadeEl(){let f=$('gFade');if(!f){f=document.createElement('div');f.id='gFade';f.style.cssText='position:fixed;inset:0;background:#05080b;opacity:0;pointer-events:none;z-index:4;transition:opacity .7s';document.body.appendChild(f)}return f}
function ghHomeOn(){return state==='menu'&&!$('menu').hidden&&$('menu').classList.contains('ghome')&&!(NET.on||NET.creating)}
function menuCam(){if(!ghHomeOn()){if(GH.fade){GH.fade=0;ghFadeEl().style.opacity=0}return null}
  const now=performance.now()/1000;if(!GH.t0)GH.t0=now;const age=now-GH.t0;
  if(age>GH_ROT&&!GH.fade){GH.fade=now;ghFadeEl().style.opacity=1}
  if(GH.fade&&now-GH.fade>.75&&GH.fade>0){const L=ghMaps(),cur=L.findIndex(k=>(MAP_ALIAS[k]||k)===MAPID);const nx=L[(cur+1)%L.length];
    try{genMapLite(nx)}catch(e){console.warn(e)}/* lite: no detail pass, so the menu doesn't stall at each change */GH.t0=now;GH.fade=-1;ghFadeEl().style.opacity=0;try{ghRender()}catch(e){}}
  if(GH.fade===-1&&now-GH.t0>.8)GH.fade=0;
  const id=ghMaps().find(k=>(MAP_ALIAS[k]||k)===MAPID)||MAPID,o=GH_CAM[id]||{},c=o.c||[0,1,0];
  const a=.6+age*.055,r=o.r||Math.min(58,Math.max(24,MAP*.78)),h=o.h||Math.min(30,Math.max(15,MAP*.34)),eye=[c[0]+Math.cos(a)*r,h,c[2]+Math.sin(a)*r];
  /* yaw 0 looks down -z: face the centre point */
  return{eye,yaw:Math.atan2(eye[0]-c[0],eye[2]-c[2]),pitch:-Math.atan2(h-c[1],r)*.8}}
