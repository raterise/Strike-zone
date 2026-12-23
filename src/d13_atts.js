/* ================= More attachments ================= */
Object.assign(ATTS.mag,{
  light:{n:'LIGHT MAG',d:'Cuts an LMG down to 30 rounds. Much faster to aim, move and reload.',only:['lmg'],fx:{magSet:30,adsMul:1.4,spd:1.1,rl:.5}},
  drum:{n:'DRUM MAG',d:'Twice the ammo. Heavier, slower to aim and reload.',only:['ar','smg'],fx:{mag:2,rl:1.45,adsMul:.86,spd:.97}}});
Object.assign(ATTS.muzzle,{
  flash:{n:'FLASH HIDER',d:'Hides your muzzle flash and trims a little recoil.',fx:{noflash:1,rec:.94}},
  hbar:{n:'HEAVY BARREL',d:'Bullets keep their damage much further. Slower to aim.',fx:{range:1.22,adsMul:.9,spd:.98}}});
Object.assign(ATTS.under,{
  bipod:{n:'BIPOD',d:'Huge recoil reduction while crouched.',fx:{bipod:1,spd:.98}},
  hstop:{n:'HANDSTOP',d:'Snappier aiming down sights.',fx:{adsMul:1.12}}});
Object.assign(ATTS.stock,{none:{n:'NO STOCK',d:'Fastest movement and aiming. Much more recoil.',fx:{spd:1.08,adsMul:1.1,rec:1.35}}});
Object.assign(ATTS.laser,{steady:{n:'STEADY LASER',d:'Tighter aim down sights instead of tighter hip fire.',fx:{adsSpr:.7}}});
Object.assign(ATTS.optic,{thermal:{n:'THERMAL SCOPE',d:'3.5× scope. The world turns cold blue and enemies show up bright red.',only:['ar','smg','lmg'],fx:{zoom:2.5,adsMul:.82,scope:1}}});
OPTIC_SIGHT.thermal=[.075,1,'cross'];
/* holo-scope: the holo sight with a 2x magnifier behind it; you still look through the 3D sight (no scope overlay) */
Object.assign(ATTS.optic,{holoscope:{n:'HOLO-SCOPE',d:'Holo sight with a 2× magnifier behind it. Same circle-and-dot reticle, more zoom, slower to aim.',only:['ar','smg','lmg'],fx:{zoom:1,adsMul:.9}}});
OPTIC_SIGHT.holoscope=[.064,0,'holo'];
ATT2.holoscope=a=>{ATT2.holo(a);cbox(a,0,0,.14,.04,.03,.05,GG1,.004);gcyl(a,[0,.064,.09],[0,.064,.2],.022,GG1);gcyl(a,[0,.064,.185],[0,.064,.215],.026,GG1)};
/* an attachment only fits where the gun has somewhere to put it */
{const _ok=attOk,MNT={optic:'rail',muzzle:'muzzle',under:'under',laser:'side',stock:'stock',mag:'mag'};
  attOk=(wid,slot,a)=>{if(!_ok(wid,slot,a))return false;const m=typeof GUNM!=='undefined'&&GUNM[wid];if(m&&MNT[slot]&&!m[MNT[slot]])return false;if(a==='drum'&&m&&m.drum)return false;return true}}
/* extra stat effects */
{const _d=deriveWS;deriveWS=function(id,att,perks){const o=_d(id,att,perks);if(!o||!att)return o;
  for(const[slot]of ATT_SLOTS){const a=att[slot];if(!a||!attOk(id,slot,a))continue;const f=ATTS[slot][a].fx;if(f.magSet){o.mag=f.magSet;o.res=f.magSet*4}if(f.noflash)o.noflash=1;if(f.bipod)o.bipod=1;if(f.adsSpr)o.ads*=f.adsSpr}
  if(att.optic==='thermal'&&attOk(id,'optic','thermal'))o.thermal=1;return o}}
/* models */
Object.assign(ATT2,{
  flash:a=>{ncyl(a,[0,0,0],[0,0,-.1],.022,.026,GG2,10);for(let k=0;k<4;k++){const an=k/4*6.283+.4;box(a,Math.cos(an)*.024,Math.sin(an)*.024-.005,-.06,.008,.01,.06,GK)}},
  hbar:a=>{ncyl(a,[0,0,.02],[0,0,-.2],.024,.024,GG1,12);for(let k=0;k<4;k++)ncyl(a,[0,0,-.03-k*.045],[0,0,-.045-k*.045],.027,.027,GK,12);ncyl(a,[0,0,-.2],[0,0,-.24],.03,.026,GG2,12)},
  bipod:a=>{box(a,0,-.016,0,.05,.016,.06,GG2);for(const s of[-1,1]){beam(a,[s*.014,-.02,.0],[s*.02,-.04,.18],.016,GK);box(a,s*.02,-.05,.18,.024,.016,.02,GG1)}},
  hstop:a=>{box(a,0,-.012,0,.046,.012,.05,GG2);beam(a,[0,-.012,.02],[0,-.055,-.01],.03,GG1,.022)},
  steady:a=>{cbox(a,.016,-.024,0,.032,.048,.1,GK,.008);box(a,.016,-.002,-.051,.016,.016,.003,[.3,2.4,.5]);box(a,0,-.02,0,.012,.03,.04,GG2);box(a,.016,-.034,-.02,.034,.008,.03,GG2)},
  thermal:a=>{for(const z of[-.06,.04])cbox(a,0,0,z,.03,.04,.028,GK,.006);cbox(a,0,.035,-.03,.07,.075,.22,[.2,.21,.2],.018);ncyl(a,[0,.072,-.14],[0,.072,-.2],.04,.044,GG1,12);box(a,0,.04,-.201,.07,.07,.002,[.15,.05,.25]);box(a,.036,.06,.02,.008,.03,.06,GG2);box(a,0,.11,0,.03,.01,.05,[.6,.1,.1])}});
/* light and drum magazine meshes for every gun that has a mag */
function buildMagVariants(){for(const id in GUNM){const m=GUNM[id],G=GMESH[id];if(!m||!m.mag||!G)continue;const put=(b)=>{const out=[],tilt=m.magTilt?-.22:0,ct=Math.cos(tilt),st=Math.sin(tilt);for(let i=0;i<b.length;i+=10){const y=b[i+1],z=b[i+2],ny=b[i+4],nz=b[i+5];out.push(b[i]+m.mag[0],y*ct-z*st+m.mag[1],y*st+z*ct+m.mag[2],b[i+3],ny*ct-nz*st,ny*st+nz*ct,b[i+6],b[i+7],b[i+8],b[i+9])}return mkVBO(out)};
    {const b=[];curvedMag(b,.11,0,m.mg[2],Math.min(.09,m.mg[3]),GG1,3);G.ml=put(b)}
    {const b=[],r=.1;box(b,0,-.03,0,.05,.04,.06,GG1);ncyl(b,[-.05,-.03-r,-.0],[.05,-.03-r,-.0],r,r,GG1,16);ncyl(b,[-.052,-.03-r,0],[.052,-.03-r,0],.035,.035,GG2,10);G.md=put(b)}}}
{const _b=buildGuns2;buildGuns2=function(){_b();buildMagVariants()}}
{const _mm=magMeshFor;magMeshFor=function(c){const G=GMESH[c&&c.id],a=c&&attOn(c,'mag');if(G&&a==='light'&&G.ml)return G.ml;if(G&&a==='drum'&&G.md)return G.md;return _mm(c)}}
/* thermal: enemies drawn white-hot while you look through a thermal scope */
let thermalPass=false;

/* thermal scope: a wide rounded lens, false-colour world, hot targets in red, a fine reticle with range ticks */
const THERM_ASP=1.42;
function thermalOv(g,cx,cy,w,h,zoom,full){const W2=g.canvas.width,H2=g.canvas.height,rr=h*.16,dp=devicePixelRatio||1;
  const rect=()=>{g.moveTo(cx-w+rr,cy-h);g.arcTo(cx+w,cy-h,cx+w,cy+h,rr);g.arcTo(cx+w,cy+h,cx-w,cy+h,rr);g.arcTo(cx-w,cy+h,cx-w,cy-h,rr);g.arcTo(cx-w,cy-h,cx+w,cy-h,rr);g.closePath()};
  /* no blacked-out screen: just a scope housing round the lens, with a soft shadow */
  if(!full){g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=h*.12;g.strokeStyle='#18191c';g.lineWidth=h*.09;g.beginPath();rect();g.stroke();g.restore();
    g.strokeStyle='#2c2e33';g.lineWidth=h*.035;g.beginPath();rect();g.stroke()}
  /* soft dark edge inside the lens */
  g.save();g.beginPath();rect();g.clip();
  if(!full)for(const[s,a]of[[.05,.6],[.1,.25]]){g.strokeStyle=`rgba(0,4,20,${a})`;g.lineWidth=h*s;g.beginPath();rect();g.stroke()}
  /* scan lines */
  g.fillStyle='rgba(0,0,0,.08)';for(let y=cy-h;y<cy+h;y+=3*dp)g.fillRect(cx-w,y,2*w,dp);
  /* reticle: long thin lines, a red chevron, drop ticks below */
  g.strokeStyle='rgba(8,8,12,.85)';g.lineWidth=1.4*dp;g.beginPath();g.moveTo(cx-w,cy);g.lineTo(cx-h*.07,cy);g.moveTo(cx+h*.07,cy);g.lineTo(cx+w,cy);g.moveTo(cx,cy+h*.07);g.lineTo(cx,cy+h);g.stroke();
  g.lineWidth=3*dp;g.beginPath();g.moveTo(cx-w,cy);g.lineTo(cx-w*.55,cy);g.moveTo(cx+w*.55,cy);g.lineTo(cx+w,cy);g.moveTo(cx,cy+h*.55);g.lineTo(cx,cy+h);g.stroke();
  g.strokeStyle='#ff4030';g.lineWidth=1.6*dp;g.beginPath();g.moveTo(cx-h*.04,cy+h*.035);g.lineTo(cx,cy);g.lineTo(cx+h*.04,cy+h*.035);g.stroke();
  g.fillStyle='rgba(10,10,14,.85)';g.font=`${Math.round(h*.045)}px sans-serif`;g.textAlign='right';g.textBaseline='middle';
  [1,2,3,4].forEach(k=>{const y=cy+h*.1*k;g.fillRect(cx-h*.03,y-.7*dp,h*.06,1.4*dp);g.fillText(String(k*10),cx-h*.05,y)});
  g.textAlign='left';g.fillStyle='rgba(160,220,255,.55)';g.font=`600 ${Math.round(h*.055)}px sans-serif`;if(full){g.textAlign='center';g.fillText(`THERMAL · ${(zoom||3.5).toFixed(1)}×`,cx,cy-h*.8)}else g.fillText(`THERMAL · ${(zoom||3.5).toFixed(1)}×`,cx-w+h*.12,cy+h*.82);
  g.restore();
  if(!full){g.strokeStyle='rgba(60,120,200,.35)';g.lineWidth=2*dp;g.beginPath();rect();g.stroke()}}
{const _dc=drawChar;drawChar=function(...a){const r=_dc(...a);if(thermalPass)gl.uniform1f(U.uHot,0);return r}}
