/* ================= Lobby: PLAY / WEAPONS / OPERATORS / SETTINGS ================= */
let lobTab='play',wSel=null,wRot=.6,wDrag=null,opSel=null,opRot=0;
/* Weapons tab navigation: a stack of pages, each with a Back button */
let wNav=[{pg:'class'}],wHover=null,wToastT=0;
const ATT_MAX=5;
const esc2=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const attName=(slot,a)=>a&&ATTS[slot]&&ATTS[slot][a]?ATTS[slot][a].n:'—';
const perkOf=k=>{for(let t=0;t<PERKS.length;t++)if(PERKS[t][k])return PERKS[t][k];return null};
const perkName=k=>(perkOf(k)||{n:'—'}).n;
const clsAtts=C=>ATT_SLOTS.map(([s])=>C.att&&C.att[s]&&attOk(C.prim,s,C.att[s])?ATTS[s][C.att[s]].n:null).filter(Boolean);
const clsEditable=id=>id&&id[0]==='c';
const clsIds=()=>{classesInit();return S.classes.map((_,i)=>'c'+i).concat(['d0','d1','d2','d3','d4'])};
const WCLS={ar:'ASSAULT RIFLE',smg:'SMG',lmg:'LMG',sg:'SHOTGUN',snp:'SNIPER'};
const wKind=id=>SIDEARMS.includes(id)?'SECONDARY':WCLS[clsOf(id)]||'WEAPON';
const wDesc=id=>(typeof LO_INFO!=='undefined'&&LO_INFO[id])?LO_INFO[id][0]:({pis:'Reliable semi-auto sidearm.',rev:'Six heavy rounds. Two body shots up close.',mpis:'Full-auto machine pistol. Shreds at short range.',bpis:'Three-round burst. Kills fast if you land it.',shorty:'Two-shell sawn-off. One shot up close.'}[id]||'');

/* ---------- small summary card used in PLAY and the in-game loadout screen ---------- */
function classCard(id,cardCls,on){const C=classById(id),at=clsAtts(C);
  return `<div class="${cardCls} clc ${on?'on':''}" data-cl="${id}"><span class="cltag">${clsEditable(id)?'CUSTOM':'DEFAULT'}</span><h3>${esc2(C.n)}</h3>
    <p class="clw">${WEP[C.prim].n}</p><p class="cla">${at.length?at.join(' · '):'No attachments'}</p>
    <div class="clr"><span>${WEP[C.sec]?WEP[C.sec].n:'P9'}</span><span>${(LETHALS[C.lethal]||LETHALS.frag).s} · ${(TACTICALS[C.tac]||TACTICALS.flash).s}</span></div>
    <div class="clp">${(C.perks||[]).map(perkName).join(' · ')}</div><button class="cled" data-ed="${id}">EDIT ›</button></div>`}
function classGrid(sel,cardCls){return clsIds().map(id=>classCard(id,cardCls,id===sel)).join('')}

/* ---------- loadout icons: solid glyphs in a hex badge (perks, coloured by slot) or a dark tile (equipment) ---------- */
const GLY={
 fasthands:'<path d="M10 34V16q0-3 3-3t3 3v-8q0-3 3-3t3 3v6q0-3 3-3t3 3v3q0-3 3-3t3 3v12q0 9-9 9h-6q-6 0-9-6z"/><path d="M2 12h6v2H2zm0 6h6v2H2zm0 6h4v2H2z"/>',
 scav:'<path d="M6 14h28v20H6z"/><path d="M10 6h4v8h-4zm8 0h4v8h-4zm8 0h4v8h-4z"/><path d="M6 20h28v3H6z" fill="#000" stroke="none" opacity=".45"/>',
 light:'<path d="M34 4C18 6 8 16 7 33l3 1c2-6 6-11 12-15-5 5-8 9-10 15 13-2 22-13 22-30z"/>',
 flak:'<path d="M12 6 L17 6 Q20 11 23 6 L28 6 L33 11 L33 34 Q20 38 7 34 L7 11 Z"/><path d="M14 16h12v3H14zm0 7h12v3H14z" fill="#000" stroke="none" opacity=".45"/>',
 quickfix:'<path d="M16 5h8v11h11v8H24v11h-8V24H5v-8h11z"/>',
 ghost:'<path d="M20 4c-8 0-13 6-13 14v18l4-3 4 3 5-3 5 3 4-3 4 3V18C33 10 28 4 20 4z"/><circle cx="15" cy="17" r="3" fill="#000" stroke="none" opacity=".6"/><circle cx="25" cy="17" r="3" fill="#000" stroke="none" opacity=".6"/>',
 hardline:'<path d="M6 20L20 8l14 12-4 4-10-8-10 8z"/><path d="M6 32l14-12 14 12-4 4-10-8-10 8z"/>',
 cold:'<path d="M20 3v34M5 11.5l30 17M5 28.5l30-17M15 5l5 5 5-5M15 35l5-5 5 5" fill="none" stroke-width="3.5" stroke-linecap="round"/>',
 alert:'<path d="M2 20Q20 3 38 20Q20 37 2 20z"/><circle cx="20" cy="20" r="7" fill="#000" stroke="none" opacity=".55"/><rect x="18.5" y="14" width="3" height="8"/><rect x="18.5" y="24" width="3" height="3"/>',
 spotter:'<path d="M20 3c-7 0-12 5-12 12 0 9 12 22 12 22s12-13 12-22c0-7-5-12-12-12z"/><circle cx="20" cy="15" r="5" fill="#000" stroke="none" opacity=".5"/>',
 firesprint:'<circle cx="25" cy="6" r="4"/><path d="M14 13l9-3 5 8 6 1-1 3-8-2-3-4-3 7 6 5-2 10h-4l1-8-7-5-4 7H4l6-11z"/><path d="M1 15h8v2H1z"/>',
 tacres:'<path d="M20 3l14 6v10c0 10-6 16-14 19C12 35 6 29 6 19V9z"/><path d="M22 9l-7 12h5l-2 10 8-13h-5z" fill="#000" stroke="none" opacity=".5"/>',
 silence:'<path d="M5 15h7l10-8v26l-10-8H5z"/><path d="M27 14l9 12M36 14l-9 12" fill="none" stroke-width="3.5" stroke-linecap="round"/>',
 steady:'<path d="M19 3h2v10h-2zM19 27h2v10h-2zM3 19h10v2H3zM27 19h10v2H27z"/><circle cx="20" cy="20" r="9" fill="none" stroke-width="3"/><circle cx="20" cy="20" r="3"/>',
 bandolier:'<path d="M3 31L29 5l6 6L9 37z"/><g fill="#000" stroke="none" opacity=".5"><path d="M10 28l4-4 2 2-4 4zM16 22l4-4 2 2-4 4zM22 16l4-4 2 2-4 4z"/></g>',
 frag:'<ellipse cx="20" cy="24" rx="12" ry="13"/><rect x="15" y="7" width="10" height="6" rx="1"/><path d="M25 8q8-2 9 6" fill="none" stroke-width="2.5"/><circle cx="33" cy="16" r="3" fill="none" stroke-width="2"/><path d="M9 20h22M9 28h22M20 12v25" stroke="#000" stroke-width="1.6" opacity=".45"/>',
 semtex:'<rect x="6" y="11" width="28" height="20" rx="3"/><rect x="10" y="15" width="12" height="4" fill="#000" stroke="none" opacity=".45"/><circle cx="28" cy="17" r="3" fill="#ff5a46" stroke="none"/><path d="M14 31v4M26 31v4" stroke-width="3"/>',
 molotov:'<path d="M16 16h8v5l4 5v12H12V26l4-5z"/><path d="M20 2c4 4 5 7 2 11-1 1-3 1-4 0-3-4-1-7 2-11z" fill="#ff9a3c" stroke="none"/><rect x="17" y="12" width="6" height="4"/>',
 knife:'<path d="M4 36l7-7 3 3-7 7z"/><path d="M15 25L33 4l3 3c-4 10-9 16-17 22z"/>',
 flash:'<rect x="12" y="10" width="16" height="26" rx="3"/><rect x="15" y="5" width="10" height="5"/><path d="M27 6q7 0 6 8" fill="none" stroke-width="2.4"/><path d="M14 16h12v3H14zm0 6h12v3H14zm0 6h12v3H14z" fill="#000" stroke="none" opacity=".45"/>',
 smoke:'<rect x="13" y="20" width="14" height="18" rx="3"/><rect x="16" y="16" width="8" height="4"/><path d="M8 14a5 5 0 0 1 6-7 7 7 0 0 1 12 0 5 5 0 0 1 6 7z" opacity=".85"/>',
 stun:'<rect x="12" y="10" width="16" height="26" rx="3"/><rect x="15" y="5" width="10" height="5"/><path d="M22 14l-6 10h5l-3 9 8-12h-5z" fill="#000" stroke="none" opacity=".5"/>',
 ks:'<path d="M20 3l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>'};
GLY.melee=GLY.knife;
const PERK_COL=[['#2c5f9e','#0d1f36','#5aa6ff'],['#9e3226','#36100b','#ff6a55'],['#a8701a','#3a2508','#ffb02e']];
const perkTier=k=>PERKS.findIndex(t=>t[k]);
const IC_DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${PERK_COL.map(([a,b],i)=>`<linearGradient id="pkg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}<linearGradient id="eqg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b352d"/><stop offset="1" stop-color="#15120f"/></linearGradient></defs></svg>`;
const icDefs=()=>{if(document.body&&!document.getElementById('pkg0'))document.body.insertAdjacentHTML('afterbegin',IC_DEFS)};icDefs();addEventListener('DOMContentLoaded',icDefs);
const icon=(k,cl)=>{const g=GLY[k]||GLY.ks,t=perkTier(k);
  if(t>=0)return `<svg class="ic badge ${cl||''}" viewBox="0 0 84 92"><path d="M42 3 L80 24 L80 68 L42 89 L4 68 L4 24 Z" fill="url(#pkg${t})" stroke="${PERK_COL[t][2]}" stroke-width="3"/><path d="M42 9 L74 27 L74 32 L42 15 L10 32 L10 27Z" fill="#fff" opacity=".12"/><g transform="translate(15 20) scale(1.35)" fill="#fff" stroke="#fff" stroke-width=".5">${g}</g></svg>`;
  const eq=LETHALS[k]||TACTICALS[k],n=eq?eq.c:0;
  return `<svg class="ic tile ${cl||''}" viewBox="0 0 84 84"><rect x="2" y="2" width="80" height="80" rx="14" fill="url(#eqg)" stroke="#6b6258" stroke-width="2"/><g transform="translate(15 ${n?9:15}) scale(1.35)" fill="${k==='ks'?'#ffb02e':'#f2ece4'}" stroke="${k==='ks'?'#ffb02e':'#f2ece4'}" stroke-width=".5">${g}</g>${Array.from({length:n},(_,i)=>`<circle cx="${42+(i-(n-1)/2)*12}" cy="72" r="3.6" fill="#ffb02e"/>`).join('')}</svg>`};

/* ---------- gun pictures for cards (rendered once, cached) ---------- */
const SNAP={};
const snapKey=(id,att)=>id+'|'+(att?ATT_SLOTS.map(([s])=>att[s]&&attOk(id,s,att[s])?att[s]:'').join(','):'');
const gunImg=(id,att,cl)=>{const k=snapKey(id,att);return `<img class="snap ${cl||''}" data-g="${k}" ${SNAP[k]?`src="${SNAP[k]}"`:''} alt="">`};

/* ---------- tab bar ---------- */
function lobbyInit(){if($('ltabs'))return;
  const nav=document.createElement('nav');nav.id='ltabs';nav.className='ltabs';
  nav.innerHTML=[['play','PLAY'],['weapons','WEAPONS'],['operators',typeof SKC!=='undefined'&&SKC.on?'ARMOURY':'OPERATORS'],['settings','SETTINGS']].map(([k,n])=>`<button data-t="${k}">${n}</button>`).join('');
  $('ngNav').appendChild(nav);$('openSet').hidden=true;
  nav.onclick=e=>{const b=e.target.closest('button');if(!b)return;sfx('swap');lobbyTab(b.dataset.t)};
  const menu=$('menu');
  const wt=document.createElement('div');wt.id='wTab';wt.className='ltab';wt.hidden=true;menu.querySelector('.mfoot').parentNode.insertBefore(wt,menu.querySelector('.mfoot'));
  const ot=document.createElement('div');ot.id='oTab';ot.className='ltab';ot.hidden=true;
  if(typeof SKC!=='undefined'&&SKC.on){ot.classList.add('armt');ot.innerHTML=ARM_HTML}else ot.innerHTML=`<div class="ol" id="oList"></div><div class="om"><canvas id="oCv" width="560" height="620"></canvas><div class="oinfo"><h2 id="oName"></h2><p id="oDesc"></p><div class="oskins" id="oSkins"></div><button class="big" id="oUse">EQUIP</button><p class="whint">drag to turn · placeholder models</p></div></div>`;
  if(ot.classList.contains('armt'))ot.addEventListener('click',armClick);
  menu.querySelector('.mfoot').parentNode.insertBefore(ot,menu.querySelector('.mfoot'));
  const oc=$('oCv');oc.onpointerdown=e=>{wDrag={x:e.clientX,r:opRot};oc.setPointerCapture(e.pointerId)};oc.onpointermove=e=>{if(wDrag)opRot=wDrag.r+(e.clientX-wDrag.x)*.012};oc.onpointerup=()=>wDrag=null;
  if($('oUse'))$('oUse').onclick=()=>{S.op=opSel;save();sfx('swap');renderOps()};
  wt.addEventListener('click',wClick);wt.addEventListener('keydown',e=>{if(e.target.id==='wClsName'&&e.key==='Enter'){e.preventDefault();e.target.blur();wToast('Saved · '+classById(wSel).n)}});wt.addEventListener('mouseover',wOver);wt.addEventListener('input',wInput);
  wt.addEventListener('pointerdown',e=>{const cv=e.target.closest('canvas#wCv');if(!cv)return;wDrag={x:e.clientX,r:wRot};cv.setPointerCapture(e.pointerId)});
  wt.addEventListener('pointermove',e=>{if(wDrag&&e.target.id==='wCv')wRot=wDrag.r+(e.clientX-wDrag.x)*.012});wt.addEventListener('pointerup',()=>wDrag=null);
  addEventListener('keydown',e=>{if(e.code==='Escape'&&lobTab==='weapons'&&!$('menu').hidden&&$('setM').hidden&&wNav.length>1){e.preventDefault();e.stopPropagation();wBack()}},true);
  lobbyTab('play')}
function lobbyTab(t){if(t==='settings'){openSettings(false);return}lobTab=t;
  document.querySelectorAll('#ltabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const play=t==='play';$('crumbs').hidden=!play;document.querySelector('#menu .mfoot').style.visibility=play?'':'hidden';
  $('wTab').hidden=t!=='weapons';$('oTab').hidden=t!=='operators';goStep(menuStep);
  if(t==='weapons'){if(!wSel||(clsEditable(wSel)&&!S.classes[+wSel.slice(1)]))wSel=S.cls||'c0';wNav=[{pg:'class'}];wHover=null;renderWeapons()}if(t==='operators'){opSel=opSel||S.op||'soldier';if($('oTab').classList.contains('armt'))renderArmoury();else renderOps()}}

/* ================= WEAPONS ================= */
const wPage=()=>wNav[wNav.length-1];
function wGo(p){wNav.push(p);wHover=null;sfx('swap');renderWeapons()}
function wBack(){if(wNav.length>1){wNav.pop();wHover=null;sfx('swap');renderWeapons()}}
function wToast(t){wToastT=performance.now();const el=$('wToast');if(el){el.textContent=t;el.classList.add('on');setTimeout(()=>{const e2=$('wToast');if(e2&&performance.now()-wToastT>2400)e2.classList.remove('on')},2500)}}
/* editing a default class makes an editable copy first */
function wEditable(){if(clsEditable(wSel))return classById(wSel);if(S.classes.length>=CLS_MAX){wToast('All '+CLS_MAX+' custom slots are full · delete one first');return null}
  const c=JSON.parse(JSON.stringify(classById(wSel)));S.classes.push(c);wSel='c'+(S.classes.length-1);save();setTimeout(()=>wToast('Copied to a new custom class · '+c.n),0);return c}
function wNewClass(){if(S.classes.length>=CLS_MAX){wToast('You can have up to '+CLS_MAX+' custom classes');return}const c=JSON.parse(JSON.stringify(DEF_CLASSES[0]));c.n='CUSTOM '+(S.classes.length+1);S.classes.push(c);wSel='c'+(S.classes.length-1);save();wNav=[{pg:'class'}];sfx('swap');renderWeapons();renderMenu()}
function wDelete(){if(!clsEditable(wSel))return;if(S.classes.length<=1){wToast('Keep at least one custom class');return}const i=+wSel.slice(1);S.classes.splice(i,1);
  if(S.cls&&S.cls[0]==='c'){const j=+S.cls.slice(1);if(j===i)S.cls='c0';else if(j>i)S.cls='c'+(j-1)}wSel='c'+Math.max(0,i-1);save();sfx('swap');renderWeapons();renderMenu()}

function wTop(title,back){return `<div class="wbar">${back?`<button class="wback" data-a="back">‹ BACK <kbd>Esc</kbd></button>`:''}<h2 class="wtitle">${title}</h2><div class="wtoast" id="wToast"></div></div>`}
function wTabs(){const t=id=>{const C=classById(id),i=+id.slice(1);return `<button class="ctab ${id===wSel?'on':''}" data-cl="${id}">${id===S.cls?'<i>★</i>':''}${id[0]==='c'?`<u>${String(i+1).padStart(2,'0')}</u>`:''}<span>${esc2(C.n)}</span></button>`};
  return `<div class="ctabs">${S.classes.map((_,i)=>t('c'+i)).join('')}${S.classes.length<CLS_MAX?'<button class="ctab add" data-a="new" title="New custom class">+ NEW CLASS</button>':''}<span class="csep">DEFAULTS</span>${['d0','d1','d2','d3','d4'].map(t).join('')}</div>`}

function renderWeapons(){classesInit();const P=wPage(),el=$('wTab');el.className='ltab wpg-'+P.pg;
  if(P.pg==='class')el.innerHTML=pgClass();else if(P.pg==='pick')el.innerHTML=pgPick(P.slot);else if(P.pg==='smith')el.innerHTML=pgSmith();else if(P.pg==='att')el.innerHTML=pgAtt(P.slot);
  wInfo()}

/* ---- page 1: the class, CoD-style card grid ---- */
function pgClass(){const C=classById(wSel),ed=clsEditable(wSel),at=clsAtts(C),L=LETHALS[C.lethal]||LETHALS.frag,Tc=TACTICALS[C.tac]||TACTICALS.flash;
  const card=(k,lab,body,cl)=>`<button class="lcard ${cl||''}" data-k="${k}"><span class="lab">${lab}</span>${body}</button>`;
  return wTop('LOADOUTS')+wTabs()+`<div class="wbody"><div class="lgrid">
    ${card('prim',wKind(C.prim),`${gunImg(C.prim,C.att)}<b>${WEP[C.prim].n}</b><em>CHANGE ›</em>`,'w2 prim')}
    ${card('smith','GUNSMITH',`<div class="atl">${at.length?at.map(a=>`<i>${a}</i>`).join(''):'<i class="no">No attachments yet</i>'}</div><b>${at.length}/${ATT_MAX} ATTACHMENTS</b><em>CUSTOMISE ›</em>`,'smith')}
    ${card('sec',PRIMS.includes(secOf(C))?'SECONDARY · OVERKILL':'SECONDARY',`${gunImg(secOf(C),PRIMS.includes(secOf(C))?secAttOf(C):undefined)}<b>${C.secAtt&&C.secAtt.under==='akimbo'&&SIDEARMS.includes(C.sec)?'AKIMBO ':''}${WEP[secOf(C)].n}</b>${PRIMS.includes(secOf(C))?`<span class="okatt">${Object.entries(secAttOf(C)).map(([sl,v])=>ATTS[sl][v].n).join('')||'NO ATTACHMENT'} · 1 MAX</span>`:''}<em>CHANGE ›</em>`,'w2')}
    ${card('melee','MELEE',`${gunImg(melOf(C))}<b>${WEP[melOf(C)].n}</b><em>CHANGE ›</em>`,'melc')}
    ${card('tac','TACTICAL',`${icon(C.tac,'big')}<b>${Tc.n}</b>`)}
    ${card('lethal','LETHAL',`${icon(C.lethal,'big')}<b>${L.n}</b>`)}
    ${card('ks','SCORESTREAKS',`<div class="atl">${(S.streaks||DEF_STREAKS).map(k=>`<i>${SK[k].n}</i>`).join('')}</div><em>CHANGE ›</em>`,'ksc')}
    ${[0,1,2].map(t=>card('perk'+t,'PERK '+(t+1),`${icon(C.perks[t],'big perk')}<b>${perkName(C.perks[t])}</b>`,'perkc')).join('')}
  </div><div class="wside">${ed?`<div class="wnrow"><input id="wClsName" class="wcname" maxlength="18" spellcheck="false" value="${esc2(C.n)}" title="Type a name"><button class="wren" data-a="rename">✎ RENAME</button></div>`:`<h2 class="wcname">${esc2(C.n)}</h2><p class="wdef">Default class · changing anything makes an editable copy</p>`}
    <div class="wprev"><canvas id="wCv" width="640" height="230"></canvas><p class="whint">drag to turn</p></div><div class="winfo" id="wInfo"></div>
    <div class="wact">${S.cls===wSel?'<span class="weq">★ ACTIVE CLASS</span>':'<button class="mid wuse" data-a="use">USE THIS CLASS</button>'}
      <button class="mid" data-a="dup">DUPLICATE</button>${ed&&S.classes.length>1?'<button class="mid wdel" data-a="del">DELETE</button>':''}</div></div></div>`}

/* ---- page 2: choose something for a slot ---- */
function pickOpts(slot,C){if(slot==='prim'){const ord=['ar','smg','lmg','sg','snp'];return PRIMS.slice().sort((a,b)=>ord.indexOf(clsOf(a))-ord.indexOf(clsOf(b))||PRIMS.indexOf(a)-PRIMS.indexOf(b)).map(id=>({v:id,n:WEP[id].n,g:WCLS[clsOf(id)]+'S',img:gunImg(id),on:C.prim===id}))}
  if(slot==='mel')return MELEES.map(id=>({v:id,n:WEP[id].n,img:gunImg(id),on:melOf(C)===id}));
  if(slot==='sec'){const L=SIDEARMS.map(id=>({v:id,n:WEP[id].n,g:overkillOn(C)?'SIDEARMS':null,img:gunImg(id),on:secOf(C)===id}));
    if(overkillOn(C)){const ord=['ar','smg','lmg','sg','snp'];for(const id of PRIMS.slice().sort((a,b)=>ord.indexOf(clsOf(a))-ord.indexOf(clsOf(b))))L.push({v:id,n:WEP[id].n,g:'OVERKILL · '+WCLS[clsOf(id)]+'S',img:gunImg(id),on:secOf(C)===id})}return L}
  if(slot==='lethal')return Object.entries(LETHALS).map(([id,L])=>({v:id,n:L.n,img:icon(id,'big'),on:C.lethal===id}));
  if(slot==='tac')return Object.entries(TACTICALS).map(([id,L])=>({v:id,n:L.n,img:icon(id,'big'),on:C.tac===id}));
  if(slot.startsWith('perk')){const t=+slot[4];return Object.entries(PERKS[t]).map(([id,P])=>({v:id,n:P.n,img:icon(id,'big perk'),on:C.perks[t]===id}))}
  if(slot==='ks')return SK_IDS.map(id=>({v:id,n:SK[id].n,img:icon('ks','big'),on:(S.streaks||DEF_STREAKS).includes(id),cost:SK[id].c}));return[]}
const SLOT_T={prim:'PRIMARY WEAPON',sec:'SECONDARY',mel:'MELEE',lethal:'LETHAL',tac:'TACTICAL',perk0:'PERK 1',perk1:'PERK 2',perk2:'PERK 3',ks:'SCORESTREAKS · PICK 3'};
function pgPick(slot){const C=classById(wSel);let g0=null;
  return wTop(SLOT_T[slot]+` <small>${slot==='ks'?'ALL CLASSES':esc2(C.n)}</small>`,1)+`<div class="wbody"><div class="pgrid ${slot==='prim'||slot==='sec'||slot==='mel'?'guns':''}">`+pickOpts(slot,C).map(o=>{let h='';if(o.g&&o.g!==g0){g0=o.g;h=`<p class="wgrp">${o.g}</p>`}
    return h+`<button class="popt ${o.on?'on':''}" data-v="${o.v}">${o.img}<b>${o.n}</b>${o.cost?`<span class="pc">${o.cost} PTS</span>`:''}${o.on?'<i>✓</i>':''}</button>`}).join('')+
    `</div><div class="wside">${slot==='sec'&&PRIMS.includes(secOf(C))?`<button class="akt" data-a="secsmith">SECONDARY GUNSMITH ›<small>${WEP[secOf(C)].n} · one attachment (Overkill)</small></button>`:''}${slot==='sec'&&SIDEARMS.includes(C.sec)&&attOk(C.sec,'under','akimbo')?`<button class="akt ${C.secAtt&&C.secAtt.under==='akimbo'?'on':''}" data-a="akimbo">AKIMBO · ${C.secAtt&&C.secAtt.under==='akimbo'?'ON':'OFF'}<small>Two ${WEP[C.sec].n}s · hip fire only</small></button>`:''}${slot==='prim'||slot==='sec'||slot==='mel'?'<div class="wprev"><canvas id="wCv" width="640" height="280"></canvas></div>':''}<div class="winfo" id="wInfo"></div>${slot==='ks'?'<p class="wdef">They unlock in order of cost. Picking a fourth swaps out your oldest pick.</p>':''}</div></div>`}

/* ---- page 3: gunsmith — the gun big in the middle, slots around it ---- */
const SMITH_POS={optic:[50,4],laser:[22,4],muzzle:[3,44],under:[22,84],mag:[50,84],stock:[80,44],ammo:[78,84]};
/* which gun the gunsmith pages work on: the primary, or (Overkill) the secondary with a one-attachment limit */
function smithG(C,P){if(P&&P.w==='sec'){C.secAtt=C.secAtt||{};return{id:secOf(C),att:C.secAtt,max:OVERKILL_ATT,sec:1}}return{id:C.prim,att:C.att,max:ATT_MAX}}
function pgSmith(){const C0=classById(wSel),G=smithG(C0,wPage()),C={prim:G.id,att:G.att,n:C0.n},ATT_MAX=G.max,n=Object.entries(C.att).filter(([s,v])=>v&&attOk(C.prim,s,v)).length;
  return wTop(`GUNSMITH <small>${WEP[C.prim].n} · ${esc2(C.n)}</small>`,1)+`<div class="wbody smb"><div class="stage"><canvas id="wCv" width="1000" height="460"></canvas>
    ${ATT_SLOTS.filter(([s])=>Object.keys(ATTS[s]).some(a=>attOk(C.prim,s,a))).map(([s,nm])=>{const ok=Object.keys(ATTS[s]).some(a=>attOk(C.prim,s,a)),cur=C.att[s]&&attOk(C.prim,s,C.att[s])?ATTS[s][C.att[s]].n:null,[x,y]=SMITH_POS[s];
      return `<button class="sslot ${cur?'has':''} ${ok?'':'off'}" data-k="att:${s}" style="left:${x}%;top:${y}%"><span>${nm}</span><b>${ok?cur||'EMPTY':'NOT AVAILABLE'}</b></button>`}).join('')}
    <p class="scnt">${n}/${ATT_MAX} ATTACHMENT${ATT_MAX>1?'S':''}${G.sec?' · OVERKILL':''}</p><p class="whint">drag to turn</p></div><div class="wside"><div class="winfo" id="wInfo"></div></div></div>`}

/* ---- page 4: choose an attachment for one slot ---- */
function pgAtt(slot){const C0=classById(wSel),G=smithG(C0,wPage()),C={prim:G.id,att:G.att,n:C0.n},ATT_MAX=G.max,nm=ATT_SLOTS.find(([q])=>q===slot)[1],others=Object.entries(C.att).filter(([q,v])=>v&&q!==slot&&attOk(C.prim,q,v)).length,cur=C.att[slot]||'';
  const opts=[{v:'',n:'NONE',d:'Remove the attachment from this slot.'}].concat(Object.entries(ATTS[slot]).filter(([id])=>attOk(C.prim,slot,id)).map(([id,A])=>({v:id,n:A.n,d:A.d,off:others>=ATT_MAX&&cur!==id?(ATT_MAX===1?'Overkill allows one attachment · remove the other first':`Already ${ATT_MAX} attachments · remove one first`):''})));
  return wTop(`${nm} <small>${WEP[C.prim].n}</small>`,1)+`<div class="wbody smb att"><div class="alist">${opts.map(o=>`<button class="aopt ${cur===o.v?'on':''} ${o.off?'off':''}" data-v="${o.v}"><b>${o.n}${cur===o.v?' <i>✓ EQUIPPED</i>':''}</b><span>${o.off||o.d}</span></button>`).join('')}</div>
    <div class="stage"><canvas id="wCv" width="900" height="460"></canvas><p class="whint">hover to preview · drag to turn</p></div><div class="wside"><div class="winfo" id="wInfo"></div></div></div>`}

/* ---- the info panel: stats, descriptions, hover previews ---- */
function statRows(prim,att,perks,base){const W=WEP[prim],ws=deriveWS(prim,att,perks),b=base?deriveWS(prim,base.att,base.perks):ws,info=(typeof LO_INFO!=='undefined'&&LO_INFO[prim])?LO_INFO[prim][1]:[.5,.5,.5,.5],cl=v=>Math.max(.03,Math.min(1,v));
  const f=w=>[info[0],info[1],cl(info[2]*w.range/W.range),cl(info[3]*Math.pow(w.spd/W.spd,3)),cl(.5*Math.pow(W.rec/w.rec,1.4)*Math.pow(W.hip/w.hip,.4)),cl(.5*Math.pow(W.rl/w.rl,.9)*(w.adsMul||1))];
  const a=f(b),v=f(ws);return['DAMAGE','FIRE RATE','RANGE','MOBILITY','CONTROL','HANDLING'].map((n,i)=>[n,a[i],v[i]])}
function statsHtml(rows){return `<div class="wst">${rows.map(([n,b,v])=>{const lo=Math.min(b,v),d=v-b;return `<div class="wsr"><span>${n}</span><i><u style="width:${lo*100}%"></u>${Math.abs(d)>.004?`<em class="${d>0?'up':'dn'}" style="left:${lo*100}%;width:${Math.abs(d)*100}%"></em>`:''}</i></div>`}).join('')}</div>`}
function wPrevGun(){const P=wPage(),C=classById(wSel);if(P.pg==='class'){if(wHover==='sec')return{id:C.sec,att:{}};if(wHover==='melee')return{id:melOf(C),att:{}};return{id:C.prim,att:C.att}}
  if(P.pg==='pick'){if(P.slot==='mel')return{id:wHover||melOf(C),att:{}};if(P.slot==='prim'||P.slot==='sec'){const v=wHover||(P.slot==='prim'?C.prim:C.sec);return{id:v,att:P.slot==='prim'&&v===C.prim?C.att:{}}}return null}
  if(P.pg==='att'||P.pg==='smith'){const G=smithG(C,P),att=Object.assign({},G.att);if(P.pg==='att'&&wHover!=null){if(wHover)att[P.slot]=wHover;else delete att[P.slot]}return{id:G.id,att}}return{id:C.prim,att:C.att}}
function wInfo(){const el=$('wInfo');if(!el)return;const P=wPage(),C=classById(wSel);let h='';
  const gunInfo=(id,att,base)=>{const ws=deriveWS(id,att,C.perks);return `<p class="wk">${wKind(id)}</p><h3>${WEP[id].n}</h3><p class="wd">${wDesc(id)}</p>${SIDEARMS.includes(id)?`<p class="wd">${stkText(id)}</p>`:statsHtml(statRows(id,att,C.perks,base))}<p class="wm">${ws.mag} ROUNDS · ${ws.rl.toFixed(1)}s RELOAD${ws.quiet?' · SUPPRESSED':''}</p>`};
  const item=(k,n,d,icn)=>`<div class="wbigic">${icon(icn,'huge')}</div><p class="wk">${k}</p><h3>${n}</h3><p class="wd">${d}</p>`;
  if(P.pg==='class'){const k=wHover||'prim';
    if(k==='prim'||k==='smith')h=gunInfo(C.prim,C.att);else if(k==='sec')h=gunInfo(secOf(C),secAttOf(C));
    else if(k==='lethal'){const L=LETHALS[C.lethal];h=item('LETHAL',L.n,L.d+(L.c>1?` You carry ${L.c}.`:''),C.lethal)}else if(k==='tac'){const L=TACTICALS[C.tac];h=item('TACTICAL',L.n,L.d+(L.c>1?` You carry ${L.c}.`:''),C.tac)}
    else if(k.startsWith('perk')){const p=perkOf(C.perks[+k[4]]);h=item('PERK '+(+k[4]+1),p.n,p.d,C.perks[+k[4]])}else if(k==='melee')h=melInfo(melOf(C))
    else if(k==='ks')h=item('SCORESTREAKS',(S.streaks||DEF_STREAKS).map(id=>SK[id].n).join(' · '),'Shared by all your classes.','ks')}
  else if(P.pg==='pick'){const s=P.slot,v=wHover||null;
    if(s==='prim'||s==='sec'){const id=v||(s==='prim'?C.prim:C.sec);h=gunInfo(id,s==='prim'&&id===C.prim?C.att:s==='sec'&&C.secAtt&&attOk(id,'under',C.secAtt.under)?C.secAtt:{})}
    else if(s==='lethal'){const id=v||C.lethal,L=LETHALS[id];h=item('LETHAL',L.n,L.d+(L.c>1?` You carry ${L.c}.`:''),id)}else if(s==='tac'){const id=v||C.tac,L=TACTICALS[id];h=item('TACTICAL',L.n,L.d+(L.c>1?` You carry ${L.c}.`:''),id)}
    else if(s.startsWith('perk')){const id=v||C.perks[+s[4]],p=perkOf(id);h=item(SLOT_T[s],p.n,p.d,id)}
    else if(s==='mel')h=melInfo(v||melOf(C));
    else if(s==='ks'){const id=v||(S.streaks||DEF_STREAKS)[0],k=SK[id];h=item('SCORESTREAK · '+k.c+' POINTS',k.n,k.d||'','ks')}}
  else if(P.pg==='smith'){const G=smithG(C,P);h=gunInfo(G.id,G.att)+`<p class="wd">Click a slot around the gun to change or remove an attachment. Up to ${G.max} at once${G.sec?' (Overkill secondary)':''}.</p>`}
  else if(P.pg==='att'){const G=smithG(C,P),att=Object.assign({},G.att);let d='';if(wHover!=null){if(wHover){att[P.slot]=wHover;d=ATTS[P.slot][wHover].d}else{delete att[P.slot];d='Empty slot.'}}
    h=(d?`<p class="wk">PREVIEW · ${wHover?ATTS[P.slot][wHover].n:'NONE'}</p><p class="wd">${d}</p>`:'')+gunInfo(G.id,att,{att:G.att,perks:C.perks})}
  el.innerHTML=h}

function melInfo(id){const W=WEP[id],K=WEP.kn,bar=v=>Math.max(.05,Math.min(1,v));
  const rows=[['SWING SPEED',bar(W.rps/3.3)],['REACH',bar((W.reach-1.6)/2)],['MOBILITY',bar((W.spd-.9)/.3)],['DAMAGE',bar((W.mdmg||150)/150)]];
  return `<p class="wk">MELEE</p><h3>${W.n}</h3><p class="wd">${W.md||''}</p><div class="wst">${rows.map(([n,v])=>`<div class="wsr"><span>${n}</span><i><u style="width:${v*100}%"></u></i></div>`).join('')}</div><p class="wm">${(W.mdmg||150)>=100?'ONE-HIT KILL':'TWO HITS TO KILL'} · PRESS 3 TO EQUIP · V TO QUICK-MELEE</p>`}
/* ---- input ---- */
function wOver(e){const P=wPage();let k=null;
  if(P.pg==='class'){const b=e.target.closest('.lcard[data-k]');if(b)k=b.dataset.k}else{const b=e.target.closest('.popt[data-v],.aopt[data-v]');if(b&&!b.classList.contains('off'))k=b.dataset.v}
  if(k===wHover)return;wHover=k;wInfo()}
function wInput(e){if(e.target.id!=='wClsName'||!clsEditable(wSel))return;classById(wSel).n=e.target.value.toUpperCase().slice(0,18)||'CUSTOM';save();
  const t=document.querySelector('.ctab.on span');if(t)t.textContent=classById(wSel).n;renderMenu()}
function wClick(e){const P=wPage(),a=e.target.closest('[data-a]');
  if(a){const A=a.dataset.a;if(A==='back')wBack();else if(A==='new')wNewClass();else if(A==='del')wDelete();
    else if(A==='akimbo'){const C=wEditable();if(!C)return;C.secAtt=C.secAtt||{};if(C.secAtt.under==='akimbo')delete C.secAtt.under;else C.secAtt.under='akimbo';save();sfx('swap');renderWeapons();renderMenu()}
    else if(A==='secsmith'){wGo({pg:'smith',w:'sec'})}
    else if(A==='rename'){const i=$('wClsName');if(i){i.focus();i.select()}}
    else if(A==='use'){S.cls=wSel;save();sfx('swap');renderWeapons();renderMenu()}
    else if(A==='dup'){if(S.classes.length>=CLS_MAX){wToast('All '+CLS_MAX+' custom slots are full');return}const c=JSON.parse(JSON.stringify(classById(wSel)));c.n=(c.n+' 2').slice(0,18);S.classes.push(c);wSel='c'+(S.classes.length-1);save();sfx('swap');renderWeapons();renderMenu()}return}
  const tab=e.target.closest('.ctab[data-cl]');if(tab){wSel=tab.dataset.cl;wNav=[{pg:'class'}];sfx('swap');renderWeapons();return}
  if(P.pg==='class'){const c=e.target.closest('.lcard[data-k]');if(!c)return;const k=c.dataset.k==='melee'?'mel':c.dataset.k;
    if(k==='ks'){wGo({pg:'pick',slot:'ks'});return}if(!wEditable())return;
    if(k==='smith')wGo({pg:'smith'});else wGo({pg:'pick',slot:k});return}
  if(P.pg==='pick'){const o=e.target.closest('.popt[data-v]');if(!o)return;const v=o.dataset.v,s=P.slot;
    if(s==='ks'){toggleStreak(v);sfx('swap');renderWeapons();renderMenu();return}
    const C=wEditable();if(!C)return;
    if(s==='prim'){if(C.prim!==v){C.prim=v;for(const[q]of ATT_SLOTS)if(C.att[q]&&!attOk(v,q,C.att[q]))delete C.att[q]}}else if(s==='sec'){if(C.sec!==v){C.sec=v;C.secAtt={}}}else if(s==='mel')C.mel=v;else if(s==='lethal')C.lethal=v;else if(s==='tac')C.tac=v;else if(s.startsWith('perk')){C.perks[+s[4]]=v;/* dropping Overkill sends a primary secondary back to a pistol */if(!overkillOn(C)&&!SIDEARMS.includes(C.sec)){C.sec='pis';C.secAtt={}}}
    save();renderMenu();wBack();return}
  if(P.pg==='smith'){const sl=e.target.closest('.sslot[data-k]');if(!sl||sl.classList.contains('off'))return;wGo({pg:'att',slot:sl.dataset.k.slice(4),w:P.w});return}
  if(P.pg==='att'){const o=e.target.closest('.aopt[data-v]');if(!o||o.classList.contains('off'))return;const C=wEditable();if(!C)return;const v=o.dataset.v,G=smithG(C,P),A=G.att;const clash=G.sec?null:akimboClash(A,P.slot,v);if(v)A[P.slot]=v;else delete A[P.slot];save();renderMenu();wBack();if(clash)setTimeout(()=>wToast(clash),0)}}

/* ---------- OPERATORS ---------- */
let skSel=null;/* skin highlighted in the operators tab */
function renderOps(){$('oList').innerHTML=OP_IDS.map(id=>`<button class="orow ${id===opSel?'on':''}" data-op="${id}"><b>${OPS[id].n}</b>${id===S.op?'<i>EQUIPPED</i>':''}</button>`).join('');
  $('oList').onclick=e=>{const b=e.target.closest('[data-op]');if(!b)return;opSel=b.dataset.op;sfx('swap');renderOps()};
  {const has=typeof SKC!=='undefined'&&SKC.on&&opSel==='vet',el=$('oSkins');el.hidden=!has;if(has){const cur=SKC.SKIN_IDS.includes(S.skin)?S.skin:'default';skSel=skSel||cur;
    /* the picker: the unlockable skins, then Default (your team's colours) */
    el.innerHTML='<b>SKIN</b>'+[...SKC.SKIN_IDS,'default'].map(k=>{const d=k==='default',sk=SKC.SKINS[d?'urban':k],pal=(sk.p||[[.2,.21,.24],[.38,.4,.44],[.62,.64,.68]]).map(c=>`rgb(${c.map(v=>Math.round(v*255)).join(',')})`);return `<button class="osk ${k===skSel?'on':''}" data-sk="${k}"><i style="background:repeating-linear-gradient(90deg,${pal[1]} 0 7px,${pal[0]} 7px 11px,${pal[2]} 11px 15px,${pal[1]} 15px 22px),${pal[1]};background-blend-mode:normal"></i><span>${d?'Default':sk.n}</span><em>${cur===k?'EQUIPPED':d?'Team colours':sk.r}</em></button>`}).join('');
    el.onclick=e=>{const b=e.target.closest('[data-sk]');if(!b)return;skSel=b.dataset.sk;S.skin=skSel==='default'?'':skSel;save();sfx('swap');renderOps()}}}
  $('oName').textContent=OPS[opSel].n;$('oDesc').textContent=OP_DESC[opSel]||'';$('oUse').textContent=S.op===opSel?'EQUIPPED':'EQUIP';$('oUse').disabled=S.op===opSel}

/* ---------- ARMOURY (the skinned characters): showroom layout. Everything it lists comes from ARM below, so a new skin,
   exo suit, thruster or knife is one more entry (skins themselves live in d39_chars.js SKINS). soon: shown locked, not usable yet.
   Saved: S.skin (both teams), S.skinT[team] (per team), S.skinFav, S.skinRand, S.exo, S.thr, S.knifeSkin, S.armSeen ---------- */
const TIERS=['Common','Uncommon','Rare','Epic','Legendary'],TIER_C={Common:'#a9b2bd',Uncommon:'#5fd06c',Rare:'#4aa3ff',Epic:'#b36bff',Legendary:'#ffb63a'};
const ARM={
  skins:{n:'SKINS',list:()=>[{id:'default',n:'Default',r:'Common',d:"Your team's colours: urban grey, or dune on the second team."},
    ...SKC.SKIN_IDS.map(id=>({id,n:SKC.SKINS[id].n,r:SKC.SKINS[id].r||'Common',d:SKC.SKINS[id].d||''})),...SKC.SKIN_SOON]},
  exo:{n:'EXO SUITS',key:'exo',def:'frame',list:()=>[{id:'frame',n:'Exo Frame',r:'Common',d:'Standard-issue frame: arm rings, spine and leg struts. Powers the double jump and dashes.'},
    {id:'carbon',n:'Carbon Frame',r:'Rare',soon:1},{id:'gilded',n:'Gilded Frame',r:'Legendary',soon:1}],ic:'⛨'},
  thr:{n:'THRUSTERS',key:'thr',def:'std',list:()=>[{id:'std',n:'Standard',r:'Common',d:'Standard thruster burn for jumps and dashes.'},
    {id:'blue',n:'Blue Flame',r:'Rare',soon:1},{id:'plasma',n:'Plasma Trail',r:'Epic',soon:1}],ic:'✦'},
  knife:{n:'KNIVES',key:'knifeSkin',def:'knife',list:()=>[{id:'knife',n:'Combat Knife',r:'Common',d:'The one knife everyone carries. Knife skins are on the way.'},
    {id:'damascus',n:'Damascus',r:'Rare',soon:1},{id:'obsidian',n:'Obsidian',r:'Epic',soon:1}],ic:'⚔'}};
const ARM_HTML=`<div class="arm"><div class="armL"><div class="armTabs" id="armTabs"></div><div class="armTier" id="armTier"></div><h2 class="armName" id="armName"></h2>
  <p class="armDesc" id="armDesc"></p><div class="armSlots" id="armSlots"></div><div class="armAct"><button class="big" id="armEq">EQUIP</button><button class="armFav" id="armFav" title="Favourite">★</button></div></div>
  <div class="armM"><canvas id="oCv" width="560" height="720"></canvas><div class="armRot">◀ DRAG TO ROTATE ▶</div></div>
  <div class="armR"><h5>COLLECTION</h5><div id="armColl"></div><h5>WEAR ON</h5><div class="armTeam" id="armTeam"></div><h5>EACH MATCH</h5><button class="armRand" id="armRand"></button></div>
  <div class="armStrip" id="armStrip"></div></div>`;
let armCat='skins',armTeam='both';const armSel={};
const armItems=c=>ARM[c].list().slice().sort((a,b)=>TIERS.indexOf(a.r)-TIERS.indexOf(b.r));
/* what's worn for the current choice: skins per team scope, the rest one each */
function armWorn(c){if(c!=='skins')return S[ARM[c].key]||ARM[c].def;const t=armTeam==='both'?null:armTeam,k=t!=null&&S.skinT&&S.skinT[t]!=null?S.skinT[t]:S.skin;return k&&SKC.SKIN_IDS.includes(k)?k:'default'}
function armSeen(){if(!S.armSeen){S.armSeen=['default','woodland','arctic','night','frame','std','knife'];save()}return S.armSeen}
function renderArmoury(){const items=armItems(armCat),seen=armSeen(),worn=armWorn(armCat);if(!armSel[armCat]||!items.some(i=>i.id===armSel[armCat]))armSel[armCat]=worn;
  const sel=items.find(i=>i.id===armSel[armCat])||items[0],fav=S.skinFav||[];if(armCat==='skins'&&!sel.soon)skSel=sel.id;else if(!skSel)skSel=armWorn('skins');
  {const cv=$('oCv'),h=Math.max(360,Math.min(720,Math.floor(innerHeight*.64),C.height||720)),w=Math.round(h*.78);if(cv.height!==h){cv.height=h;cv.width=w}}
  $('armTabs').innerHTML=Object.keys(ARM).map(c=>`<button data-cat="${c}" class="${c===armCat?'on':''}">${ARM[c].n}</button>`).join('');
  $('armTier').innerHTML=`◆ ${sel.r.toUpperCase()}`;$('armTier').style.color=TIER_C[sel.r];
  $('armName').innerHTML=sel.n.toUpperCase().split(' ').join('<br>');$('armDesc').textContent=sel.soon?'Locked. Comes in loot crates, coming soon.':sel.d;
  const nm=(c)=>{const it=ARM[c].list().find(i=>i.id===(S[ARM[c].key]||ARM[c].def));return it?it.n:''};
  $('armSlots').innerHTML=armCat==='skins'?[['exo','EXO SUIT'],['thr','THRUSTERS']].map(([c,l])=>`<button data-cat="${c}"><small>${l}</small><b>${nm(c)}</b></button>`).join('')
    :`<button data-cat="skins"><small>SKIN</small><b>${(armItems('skins').find(i=>i.id===armWorn('skins'))||{}).n||''}</b></button>`;
  const eq=$('armEq'),on=sel.id===worn;eq.disabled=!!sel.soon||on;eq.textContent=sel.soon?'🔒 LOCKED':on?'EQUIPPED':armCat==='skins'&&armTeam!=='both'?`EQUIP · TEAM ${armTeam+1}`:'EQUIP';
  const fv=$('armFav');fv.hidden=armCat!=='skins';fv.disabled=!!sel.soon;fv.classList.toggle('on',fav.includes(sel.id));
  /* collection: owned / all, per tier (skins) */
  const sk=armItems('skins');$('armColl').innerHTML=TIERS.map(t=>{const a=sk.filter(i=>i.r===t),o=a.filter(i=>!i.soon).length;return a.length?`<div class="armBar"><span>${t} ${o}/${a.length}</span><i><b style="width:${Math.max(3,o/a.length*100)}%;background:${TIER_C[t]}"></b></i></div>`:''}).join('');
  $('armTeam').innerHTML=[['both','BOTH TEAMS'],[0,'TEAM 1'],[1,'TEAM 2']].map(([k,l])=>`<button data-team="${k}" class="${k===armTeam?'on':''}">${l}</button>`).join('');
  $('armRand').innerHTML=`Random favourite <b>${S.skinRand?'ON':'OFF'}</b>`;$('armRand').classList.toggle('on',!!S.skinRand);$('armRand').title=fav.length?'':'Star some skins first';
  /* the strip: every item, grouped by tier */
  $('armStrip').innerHTML=TIERS.map(t=>{const a=items.filter(i=>i.r===t);if(!a.length)return'';return `<div class="armGrp"><small style="color:${TIER_C[t]}">${t.toUpperCase()}</small><div>${a.map(i=>{
    const pic=armCat==='skins'?`<img src="chars/thumbs/${i.soon?'locked':i.id}.jpg" alt="">`:`<em>${ARM[armCat].ic}</em>`;
    return `<button class="armCard${i.id===sel.id?' sel':''}${i.soon?' lock':''}" data-id="${i.id}" style="--t:${TIER_C[i.r]}">${pic}${i.soon?'<span class="lk">🔒</span>':''}${!i.soon&&!seen.includes(i.id)?'<span class="nw">NEW</span>':''}${i.id===worn?'<span class="eqd">EQUIPPED</span>':''}${armCat==='skins'&&fav.includes(i.id)?'<span class="st">★</span>':''}<b>${i.n}</b></button>`}).join('')}</div></div>`}).join('<i class="armSep"></i>')}
function armClick(e){const b=e.target.closest('button');if(!b)return;
  if(b.dataset.cat){armCat=b.dataset.cat;sfx('swap');renderArmoury();return}
  if(b.dataset.team!=null){armTeam=b.dataset.team==='both'?'both':+b.dataset.team;sfx('swap');renderArmoury();return}
  if(b.dataset.id){armSel[armCat]=b.dataset.id;const sn=armSeen();if(!sn.includes(b.dataset.id)&&!b.classList.contains('lock')){sn.push(b.dataset.id);save()}sfx('swap');renderArmoury();return}
  const sel=armSel[armCat],it=armItems(armCat).find(i=>i.id===sel);if(!it)return;
  if(b.id==='armEq'&&!it.soon){if(armCat==='skins'){const k=sel==='default'?'':sel;if(armTeam==='both'){S.skin=k;delete S.skinT}else{S.skinT=S.skinT||{};S.skinT[armTeam]=k}}else S[ARM[armCat].key]=sel;save();sfx('swap');renderArmoury();return}
  if(b.id==='armFav'&&!it.soon){const f=S.skinFav=S.skinFav||[],i=f.indexOf(sel);if(i<0)f.push(sel);else f.splice(i,1);if(!f.length)S.skinRand=false;save();sfx('swap');renderArmoury();return}
  if(b.id==='armRand'){if(!(S.skinFav||[]).length){S.skinRand=false;renderArmoury();return}S.skinRand=!S.skinRand;save();sfx('swap');renderArmoury();return}}

/* ---------- live 3D previews and card pictures, drawn before the main render each frame ---------- */
const PV_BG=[.055,.094,.125];
function pvBegin(w,h){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,w,h);gl.clearColor(PV_BG[0],PV_BG[1],PV_BG[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.SCISSOR_TEST);
  gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(U.uShOn,0);gl.uniform1f(U.uAOOn,0);gl.uniform1f(U.uHF,0);gl.uniform1f(U.uFireOn,0);gl.uniform1f(U.uLTOn,0)}
function pvEnd(cv,ss=1){const g=cv.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(C,0,C.height-cv.height*ss,cv.width*ss,cv.height*ss,0,0,cv.width,cv.height)}
/* operator preview backdrop: a spot in the current map. Tries each spawn, putting the camera 4.1 m towards the middle of the
   map looking back at the operator, and keeps the spot with open ground in front and something solid 3-14 m behind. The
   picture is drawn once (per map and canvas size) into a texture */
let OPBG=null;
function opSpot(){const inBox=(x,y,z)=>COLL.some(b=>x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&y>(b.y0??-9)&&y<b.y1);let best=null,bs=-1e9;
  for(const sp of SPAWNS||[]){const P=[sp[0],sp[1]],l=Math.hypot(P[0],P[1])||1,d=[-P[0]/l,-P[1]/l],fy=sp[2]!=null?sp[2]:floorAt(P[0],P[1],.3,1.5),cam=[P[0]+d[0]*4.1,P[1]+d[1]*4.1];if(inBox(P[0],fy+1,P[1])||inBox(cam[0],fy+1.15,cam[1]))continue;/* spawn's own floor, not the roof above it */
    if(Math.abs(floorAt(cam[0],cam[1],.3,40)-fy)>.35)continue;let ok=true;for(let k=0;k<=10&&ok;k++){const t=k/10;for(const hy of[.3,1.2,1.9])if(inBox(cam[0]+(P[0]-cam[0])*t,fy+hy,cam[1]+(P[1]-cam[1])*t))ok=false}if(!ok)continue;
    let back=99;for(let r=1.2;r<16;r+=.4){if(inBox(P[0]-d[0]*r,fy+1.4,P[1]-d[1]*r)){back=r;break}}
    const sc=(back>=3&&back<=14?10:0)-Math.abs(back-6)*.3;if(sc>bs){bs=sc;best={P,fy,cam,d}}}
  return best}
function opBackdrop(W,H){if(!(typeof FX!=='undefined'&&FX.ok&&FX.blur)||!staticMesh)return null;if(OPBG&&OPBG.mesh===staticMesh&&OPBG.W===W&&OPBG.H===H)return OPBG.ok?OPBG:null;
  const sp=opSpot();OPBG={mesh:staticMesh,W,H,ok:false,tex:OPBG&&OPBG.tex};if(!sp)return null;
  const eye=[sp.cam[0],sp.fy+1.15,sp.cam[1]],dx=sp.P[0]-sp.cam[0],dz=sp.P[1]-sp.cam[1],yaw=Math.atan2(-dx,-dz),vp=mul(persp(.62,W/H,.05,420),viewM(eye,yaw,-.07));
  gl.viewport(0,0,W,H);gl.clearColor(SKY[0],SKY[1],SKY[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);worldPass(vp,eye,yaw,-.07,null);
  const t=OPBG.tex||gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGB,0,0,W,H,0);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  Object.assign(OPBG,{ok:true,tex:t,vp,eye,P:sp.P,fy:sp.fy,face:Math.atan2(-(sp.cam[0]-sp.P[0]),-(sp.cam[1]-sp.P[1]))});
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return OPBG}
/* operator preview set: a dark concrete floor, a back wall of panels with thin cyan light strips (the menu's accent), and a soft
   contact shadow under the feet. Built once */
let STUDIO=null;
function studio(){if(STUDIO)return STUDIO;const W=[],G=[],F=[[.1,.105,.12],[.075,.08,.095]];
  box(W,0,-.06,-1,16,.06,14,[.085,.09,.1]);/* floor */
  for(let i=-4;i<=4;i++){box(W,i*1.25,0,-2.7,1.16,4.2,.14,F[(i+8)%2]);box(W,i*1.25,.9,-2.6,.9,.05,.06,[.22,.23,.26])}/* wall panels and a ledge on each */
  box(W,0,0,-2.62,16,.12,.12,[.08,.085,.1]);/* skirting */
  for(let i=-4;i<=3;i++)box(G,i*1.25+.625,.15,-2.66,.025,3.4,.02,[1,1,1]);/* light strips between panels */
  const sh=[];const V=(x,z,u,v)=>sh.push(x,.012,z,0,1,0,u,v,.6,0);V(-.8,-.8,0,0);V(-.8,.8,0,1);V(.8,.8,1,1);V(-.8,-.8,0,0);V(.8,.8,1,1);V(.8,-.8,1,0);
  return STUDIO={w:mkVBO(W),g:mkVBO(G),sh:mkVBO(sh)}}
function drawStudio(){const S0=studio();gl.uniformMatrix4fv(U.uM,false,I4);gl.uniform3fv(U.uTint,[1,1,1]);draw(S0.w);
  gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,[.3,.85,.95]);draw(S0.g);gl.uniform1f(U.uEm,0);gl.uniform3fv(U.uTint,[1,1,1]);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.uMode,1);gl.uniform3fv(U.uPC,[0,0,0]);draw(S0.sh);gl.uniform1f(U.uMode,0);gl.depthMask(true);gl.disable(gl.BLEND)}
function pvGun(id,att,w,h,ry,pitch,zm){const bb=gunBB(id)||{zf:-.75,zb:.35};const len=bb.zb-bb.zf,cz=(bb.zf+bb.zb)/2,asp=w/h,d=len*.5/(Math.tan(.25)*Math.min(asp,2.4))*(asp>1.9?1.55:1.2)*(zm||1)+.25;const eye=[d,.1,0];
  const vp=mul(persp(.5,asp,.05,20),viewM(eye,Math.atan2(eye[0],eye[2]),pitch==null?-.08:pitch));setWorld(vp,eye);gl.uniform1f(U.uDetail,0);gl.uniform3fv(U.uTint,[1.3,1.3,1.3]);
  const gm=mul(modelM(0,0,0,ry,0),modelM(0,.03+(WEP[id].melee?(id==='knux'?.12:.05):0),-cz,0,0));gl.uniformMatrix4fv(U.uM,false,gm);const cw={id,att:att||{}};draw(gunMeshFor(cw));const mm=magMeshFor(cw);if(mm)draw(mm);
  if(att)drawAtts({id,att,ws:deriveWS(id,att,[]),wsId:id},gm)}
/* the preview operator is judged from the preview camera, not the menu's flyover camera (which can be 50+ m away and moving):
   full detail, every frame animated, no detail-level fade */
function pvChar(p,eye){const ce=camE;camE=eye;try{drawChar(p)}finally{camE=ce}}
let snapCv=null;
function lobbyPreview(){if(state!=='menu'&&state!=='over'||$('menu').hidden||!staticMesh)return;try{
  if(lobTab==='weapons'&&!$('wTab').hidden){
    /* card pictures: a few per frame, background made transparent */
    let n=0;for(const img of document.querySelectorAll('#wTab img.snap:not([src])')){const k=img.dataset.g;if(!SNAP[k]){if(n++>=3)break;const[id,ac2]=k.split('|'),att={};(ac2||'').split(',').forEach((v,i)=>{if(v)att[ATT_SLOTS[i][0]]=v});
        const w=320,h=130;if(C.width<w||C.height<h)break;if(!snapCv){snapCv=document.createElement('canvas');snapCv.getContext('2d',{willReadFrequently:true})}snapCv.width=w;snapCv.height=h;pvBegin(w,h);pvGun(id,att,w,h,0,-.02,.62);pvEnd(snapCv);
        const g=snapCv.getContext('2d'),im=g.getImageData(0,0,w,h),d=im.data,bg=PV_BG.map(v=>Math.round(v*255));for(let i=0;i<d.length;i+=4)if(Math.abs(d[i]-bg[0])<4&&Math.abs(d[i+1]-bg[1])<4&&Math.abs(d[i+2]-bg[2])<4)d[i+3]=0;g.putImageData(im,0,0);SNAP[k]=snapCv.toDataURL()}
      img.src=SNAP[k]}
    const cv=$('wCv');if(cv){const w=cv.width,h=cv.height;if(C.width<w||C.height<h)return;const G=wPrevGun();if(!wDrag)wRot+=.004;pvBegin(w,h);if(G)pvGun(G.id,G.att,w,h,wRot);pvEnd(cv)}}
  if(lobTab==='operators'&&!$('oTab').hidden){const cv=$('oCv'),w=cv.width,h=cv.height;if(C.width<w||C.height<h)return;if(!wDrag)opRot+=.006;/* drawn up to 2x larger and scaled down: smoother edges */const ss=Math.max(1,Math.min(2,Math.floor(C.width/w),Math.floor(C.height/h)));pvBegin(w*ss,h*ss);
    const fake={skin:opSel==='vet'&&skSel!=='default'?(skSel||S.skin):undefined,x:0,y:0,z:0,yaw:Math.PI+opRot,vx:0,vz:0,pitch:0,col:[1,.69,.18],dead:false,crouch:false,prot:0,op:opSel,w:[{id:'ar',att:{}}],wi:0};
    const bg=opBackdrop(w*ss,h*ss);
    if(bg){/* standing in the map behind the menu: the backdrop is drawn once per map and kept; only the operator is drawn each frame, in the map's own light */
      gl.disable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bg.tex);gl.useProgram(FX.blur);gl.uniform1i(FX.blU.uT,0);gl.uniform2f(FX.blU.uD,0,0);fxQuad(FX.blur);
      gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);setWorld(bg.vp,bg.eye);gl.uniform1f(U.uDetail,0);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.uMode,1);gl.uniform3fv(U.uPC,[0,0,0]);gl.uniformMatrix4fv(U.uM,false,modelM(bg.P[0],bg.fy,bg.P[1],0,0));draw(studio().sh);gl.uniform1f(U.uMode,0);gl.depthMask(true);gl.disable(gl.BLEND);
      Object.assign(fake,{x:bg.P[0],y:bg.fy,z:bg.P[1],yaw:bg.face+opRot});pvChar(fake,bg.eye)}
    else{const eye=[0,1.15,3.6];const vp=mul(persp(.62,w/h,.05,30),viewM(eye,0,-.04));
      setWorld(vp,eye);gl.uniform1f(U.uDetail,0);gl.uniform3fv(U.uAmb,[.24,.26,.3]);gl.uniform3fv(U.uSunC,[.82,.74,.64]);{const k=[-.55,.62,.56],l=Math.hypot(...k);gl.uniform3fv(U.uSun,k.map(v=>v/l))}drawStudio();pvChar(fake,eye)}
    pvEnd(cv,ss);{/* vignette: the edges fall away into the dark */const g=cv.getContext('2d'),vg=g.createRadialGradient(w/2,h*.5,Math.min(w,h)*.3,w/2,h*.5,Math.max(w,h)*.72);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(4,8,12,.6)');g.fillStyle=vg;g.fillRect(0,0,w,h)}}
  }catch(e){console.warn('preview',e)}}
