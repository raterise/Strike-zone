
/* ===== Night Grid main menu: home cards, sidebar player card, room host opens on the custom match ===== */
$('ngCustom').onclick=()=>{sfx('swap');goStep(1)};
function ngSide(){const n=(S.name||'').trim()||'Player';$('ngName').textContent=n;$('ngAv').textContent=n[0].toUpperCase();
  let c=null;try{c=curClass()}catch(e){}
  $('ngCls').textContent=c?(c.n||'')+(WEP[c.prim]?' · '+WEP[c.prim].n:''):'';
  $('ngStats').innerHTML=`<span>${Object.keys(MAPS).length} MAPS</span><span>${MODE_CARDS.length} MODES</span><span>${(S.classes||[]).length+DEF_CLASSES.length} CLASSES</span>`}
{const _rm=renderMenu;renderMenu=function(){_rm();ngSide()}}
{const _s=showRoomMenu;showRoomMenu=function(){_s();goStep(1)}}
/* settings: one tab at a time */
function setTabGo(t){document.querySelectorAll('#setTabs button').forEach(b=>b.classList.toggle('on',b.dataset.st===t));document.querySelectorAll('#setM .setp').forEach(p=>p.hidden=p.dataset.st!==t)}
$('setTabs').onclick=e=>{const b=e.target.closest('[data-st]');if(b){sfx('swap');setTabGo(b.dataset.st)}};
$('setX').onclick=()=>$('setOk').click();
/* class picker: the selected class's summary sits above the row of classes */
{const _ld=loDetail;loDetail=function(C){return _ld(C).replace('<div class="det">',`<div class="det"><small>SELECTED CLASS</small><h3>${esc2(C.n)}</h3><b>${WEP[C.prim]?WEP[C.prim].n:''}</b>`)}}
$('ngBack').onclick=()=>{sfx('swap');goStep(0)};
