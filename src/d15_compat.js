/* ================= Attachment compatibility + class-specific attachments ================= */
/* new AMMO slot */
ATT_SLOTS.push(['ammo','AMMO']);
ATTS.ammo={
  ap:{n:'ARMOR-PIERCING ROUNDS',d:'Assault rifles only. 10% more damage at every range.',fx:{}},
  hp:{n:'HOLLOW POINTS',d:'SMGs only. Hits 15% harder up close, but damage drops off sooner.',fx:{}},
  hv:{n:'HIGH-VELOCITY ROUNDS',d:'LMGs only. Bullets keep full damage 30% further.',fx:{}},
  slug:{n:'SLUG ROUNDS',d:'Shotguns only. One heavy slug instead of pellets: accurate and deadly at range, weaker up close.',fx:{}},
  hcal:{n:'HIGH-CALIBER ROUNDS',d:'Snipers and marksman rifles only. Headshots do 30% more damage.',fx:{}},
  xexp:{n:'IMPACT BOLTS',d:'Crossbow only. Bolts blow up the instant they land instead of after a delay, with a bigger blast. Slower bolts and reload.',fx:{rl:1.2}}};
/* new class-only parts in the existing slots */
Object.assign(ATTS.muzzle,{
  boost:{n:'RECOIL BOOSTER',d:'Assault rifles only. Fires 15% faster but kicks harder.',fx:{rec:1.2}},
  choke:{n:'SHOTGUN CHOKE',d:'Shotguns only. Tighter pellet spread and a bit more range.',fx:{hip:.7,adsSpr:.7,range:1.2}}});
Object.assign(ATTS.stock,{wire:{n:'WIRE STOCK',d:'SMGs only. Skeleton stock: quicker movement and aiming, a little more kick.',fx:{spd:1.06,adsMul:1.15,rec:1.15}}});
Object.assign(ATTS.mag,{belt:{n:'150-ROUND BELT',d:'LMGs only. A huge box of ammo. Heavy, slow to aim and reload.',fx:{magSet:150,rl:1.3,spd:.95,adsMul:.88}}});

/* which weapon classes each attachment makes sense on (ar, smg, lmg, sg, dmr = snipers & marksman, xbow) */
const COMPAT={
  optic:{iron:'ar smg lmg sg dmr',reflex:'ar smg lmg sg',holo:'ar smg lmg sg',holoscope:'ar smg lmg',scope3:'ar lmg dmr',scope4:'ar lmg dmr',thermal:'ar lmg dmr'},
  muzzle:{supp:'ar smg lmg dmr',comp:'ar smg lmg',brake:'ar lmg dmr',flash:'ar smg lmg',hbar:'ar lmg dmr',boost:'ar',choke:'sg'},
  under:{grip:'ar smg lmg sg',angled:'ar smg',bipod:'lmg dmr',hstop:'ar smg lmg sg xbow'},
  mag:{ext:'ar smg lmg sg dmr',fast:'ar smg lmg sg dmr',light:'lmg',drum:'ar smg',belt:'lmg'},
  laser:{tac:'ar smg sg lmg xbow',steady:'ar smg sg lmg xbow'},
  stock:{light:'ar smg sg lmg xbow',heavy:'ar smg sg lmg dmr',none:'smg sg xbow',wire:'smg'},
  ammo:{ap:'ar',hp:'smg',hv:'lmg',slug:'sg',hcal:'dmr',xexp:'xbow'}};
{const _ok=attOk,MNT={optic:'rail',muzzle:'muzzle',under:'under',laser:'side',stock:'stock',mag:'mag'};
  attOk=(wid,slot,a)=>{const A=ATTS[slot]&&ATTS[slot][a],W=WEP[wid];if(!A||!W||W.melee)return false;
    if(a==='akimbo')return _ok(wid,slot,a);if(SIDEARMS.includes(wid))return false;
    const B=BASE(wid),L=COMPAT[slot]&&COMPAT[slot][a];if(!L||!L.split(' ').includes(B))return false;
    const m=typeof GUNM!=='undefined'&&GUNM[wid];if(m&&MNT[slot]&&!m[MNT[slot]])return false;
    if((a==='drum'||a==='belt')&&m&&m.drum)return false;return true}}

/* stats the base system doesn't know about */
const SNP_OPT={iron:[1.45,1.4],scope3:[3,1.15],scope4:[4,1],thermal:[3.5,.95]};
{const _d=deriveWS;deriveWS=function(id,att,perks){const o=_d(id,att,perks);if(!o||!att)return o;
  const on=s=>att[s]&&attOk(id,s,att[s])?att[s]:null,am=on('ammo'),op=on('optic');
  if(on('muzzle')==='boost')o.rps*=1.15;
  if(am==='ap'){o.dmg*=1.1;o.dr=o.dr.map(([d,v])=>[d,v*1.1])}
  if(am==='hp'){o.dr=o.dr.map(([d,v],i)=>[d>=1e9?d:d*.85,i===0?v*1.15:v]);o.range*=.85}
  if(am==='hv'){o.dr=o.dr.map(([d,v])=>[d>=1e9?d:d*1.3,v]);o.range*=1.3}
  if(am==='slug'){o.pel=1;o.dmg=75;o.dr=[[22,75],[45,55],[1e9,40]];o.hip*=.6;o.ads=Math.min(o.ads,.008);o.range=Math.max(o.range,30);o.hs=1.4;o.slug=1}
  if(am==='hcal')o.hs*=1.3;
  if(am==='xexp'){o.expl=1;o.pspd=(o.pspd||75)*.85}
  /* a sniper's own scope swapped for a different one: that scope's zoom, faster or slower to aim */
  if(op&&BASE(id)==='dmr'&&SNP_OPT[op]){const[z,ads]=SNP_OPT[op],f=ATTS.optic[op].fx;o.zoom=z;o.adsMul=(o.adsMul||1)/(f.adsMul||1)*ads}
  return o}}

/* explosive bolts */
{const _fp=fireProj;fireProj=function(p,W,o,spr){const n0=nades.length;_fp(p,W,o,spr);const n=nades[n0];if(n&&n.kind==='bolt'){n.small=1;if(W.expl)n.exp=1}}}
{const _eh=equipHit;equipHit=function(n,ax){const v=[n.vx,n.vy,n.vz],r=_eh(n,ax);if(n.kind==='bolt'&&n.stuck&&!n.backed){n.backed=1;n.boom=1;n.t=Math.min(n.t,n.exp?.04:1.5);if(!n.exp)sfx('beep',null,Math.hypot(n.x-camE[0],n.z-camE[2]));const L=Math.hypot(...v)||1;n.x-=v[0]/L*.3;n.y-=v[1]/L*.3;n.z-=v[2]/L*.3}return r}}
{const _ef=equipFuse;equipFuse=function(n){if(n.kind==='bolt'&&n.boom){explode(n);return}return _ef(n)}}

/* models */
Object.assign(ATT2,{
  boost:a=>{ncyl(a,[0,0,.01],[0,0,-.05],.02,.024,GG2,12);ncyl(a,[0,0,-.05],[0,0,-.1],.028,.028,GK,12);for(let k=0;k<6;k++){const an=k/6*6.283;box(a,Math.cos(an)*.027,Math.sin(an)*.027-.004,-.075,.008,.008,.03,GG1)}ncyl(a,[0,0,-.1],[0,0,-.12],.024,.02,GG2,12)},
  choke:a=>{ncyl(a,[0,0,.01],[0,0,-.06],.026,.026,GG2,12);ncyl(a,[0,0,-.06],[0,0,-.1],.026,.021,GG2,12);for(let k=0;k<3;k++)ncyl(a,[0,0,-.012-k*.016],[0,0,-.018-k*.016],.029,.029,GK,12)},
  wire:a=>{for(const sx of[-1,1])beam(a,[sx*.018,.0,0],[sx*.018,-.03,.2],.01,GG1);beam(a,[0,-.07,.02],[0,-.09,.2],.01,GG1);cbox(a,0,-.1,.2,.055,.115,.014,GK,.004)}});
/* belt box: a big ammo can under the gun */
{const _bm=buildMagVariants;buildMagVariants=function(){_bm();for(const id in GUNM){const m=GUNM[id],G=GMESH[id];if(!m||!m.mag||!G||BASE(id)!=='lmg')continue;
  const b=[];cbox(b,0,-.2,-.01,.11,.2,.18,[.24,.27,.2],.014);box(b,0,-.12,-.01,.115,.012,.185,GK);cbox(b,.058,-.16,-.01,.006,.05,.06,GG2,.003);for(let k=0;k<5;k++)box(b,-.04,.0-k*.004,-.07+k*.03,.03,.016,.02,[1,.78,.3]);
  G.mb=mkVBO(b.map((v,i)=>{const j=i%10;return j===0?v+m.mag[0]:j===1?v+m.mag[1]:j===2?v+m.mag[2]:v}))}}}
{const _mm=magMeshFor;magMeshFor=function(c){const G=GMESH[c&&c.id];if(G&&G.mb&&attOn(c,'mag')==='belt')return G.mb;return _mm(c)}}
/* armed bolts blink red until they go off */
{const _nt=nadeTick;nadeTick=function(dt){_nt(dt);for(const n of nades)if(n.kind==='bolt'&&n.boom&&!n.dead&&Math.random()<dt*14)parts.push({x:n.x,y:n.y,z:n.z,vx:R(-.3,.3),vy:R(.2,.8),vz:R(-.3,.3),t:.18,c:[2.6,.3,.2],s:.07})}}
