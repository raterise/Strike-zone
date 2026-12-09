
/* ===== Night Grid main menu: home cards, sidebar player card, room host opens on the custom match ===== */
$('ngCustom').onclick=()=>{sfx('swap');goStep(1)};
function ngSide(){const n=(S.name||'').trim()||'Player';$('ngName').textContent=n;$('ngAv').textContent=n[0].toUpperCase();
  let c=null;try{c=curClass()}catch(e){}
  $('ngCls').textContent=c?(c.n||'')+(WEP[c.prim]?' · '+WEP[c.prim].n:''):'';
  $('ngStats').innerHTML=`<span>${Object.keys(MAPS).length} MAPS</span><span>${MODE_CARDS.length} MODES</span><span>${(S.classes||[]).length+DEF_CLASSES.length} CLASSES</span>`}
{const _rm=renderMenu;renderMenu=function(){_rm();ngSide()}}
{const _s=showRoomMenu;showRoomMenu=function(){_s();goStep(1)}}
