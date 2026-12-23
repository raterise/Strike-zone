/* ================= New perks + melee weapons ================= */
Object.assign(PERKS[0],{flak:{n:'FLAK JACKET',d:'Take half damage from grenades, rockets, explosive bolts and your own explosives.'},quickfix:{n:'QUICK FIX',d:'Health starts coming back straight after a kill, and regenerates much faster.'}});
Object.assign(PERKS[1],{alert:{n:'HIGH ALERT',d:'The edge of your screen flashes toward enemies you can’t see who are aiming at you.'},spotter:{n:'SPOTTER',d:'Enemies you hit show up on your minimap for 4 seconds.'}});
Object.assign(PERKS[2],{steady:{n:'STEADY AIM',d:'35% tighter hip-fire spread.'},bandolier:{n:'BANDOLIER',d:'One extra lethal and one extra tactical, plus 50% more reserve ammo.'}});
{const _d=deriveWS;deriveWS=function(id,att,perks){const o=_d(id,att,perks);if(!o||!perks)return o;if(perks.includes('steady'))o.hip*=.65;if(perks.includes('bandolier')&&o.res)o.res=Math.round(o.res*1.5);return o}}
{const _al=applyLoadout;applyLoadout=function(p){_al(p);if(MODE.gun)return;if(hasPerk(p,'bandolier')){p.nades=(p.nades||0)+1;p.tacs=(p.tacs||0)+1}}}
/* quick fix: a kill restarts regen at once */
{const _kf=killFx;killFx=function(q,from,hs){_kf(q,from,hs);if(from&&from!==q&&hasPerk(from,'quickfix'))from.lastHit=-99}}
const regenDelay=p=>hasPerk(p,'quickfix')?1.5:4,regenRate=p=>hasPerk(p,'quickfix')?60:30;
/* spotter: anyone you hit is marked on your minimap */
{const _dm=damage;damage=function(q,dmg,from,hs,x){if(from&&from!==q&&!q.dead&&hasPerk(from,'spotter')){q.spotT=T+4;q.spotBy=from}return _dm(q,dmg,from,hs,x)}}
const spotted=p=>p.spotBy===me&&p.spotT>T;
/* high alert: hidden enemies aiming at you light up the screen edge */
let alertT=0;
function highAlert(W2,H2){if(!me||me.dead||!hasPerk(me,'alert'))return;const e=eyeOf(me),f=dirOf(me.yaw,0);
  for(const p of players){if(p===me||p.dead||!foe(me,p))continue;const dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz);if(d>60||d<2)continue;
    const pd=dirOf(p.yaw,p.pitch),aim=(pd[0]*dx+pd[2]*dz)/d;if(aim<.985)continue;
    const vis=(-dx*f[0]-dz*f[2])/d>Math.cos(.62)&&seeLos(e,[p.x,p.y+1.4,p.z]);if(vis)continue;if(!seeLos(eyeOf(p),[me.x,me.y+1.4,me.z]))continue;
    const ang=wrapA(Math.atan2(-dx,-dz)-me.yaw),pu=.55+.45*Math.sin(performance.now()/90);
    const cx=W2/2-Math.sin(ang)*W2*.5,cy=H2/2-Math.cos(ang)*H2*.5,g=ox.createRadialGradient(cx,cy,0,cx,cy,Math.min(W2,H2)*.45);
    g.addColorStop(0,`rgba(255,40,30,${.5*pu})`);g.addColorStop(1,'rgba(255,40,30,0)');ox.fillStyle=g;ox.fillRect(0,0,W2,H2)}}
{const _ov=overlay;overlay=function(){_ov();if(state==='play'&&VP&&!KC.on)highAlert(OV.width,OV.height)}}

/* ---------- melee weapons ---------- */
Object.assign(WEP.kn,{reach:2.6,mdmg:150,md:'Fast and light. The classic.'});
const MELEE_NEW={
  mach:{n:'BRUSH MACHETE',rps:1.6,reach:2.95,spd:1.1,md:'A bit slower than the knife, with a longer reach.'},
  bat:{n:'SLUGGER BAT',rps:1.15,reach:3.25,spd:1.08,md:'Slow, heavy swings that reach a long way.'},
  axe:{n:'FIRE AXE',rps:.95,reach:3.45,spd:1.05,md:'The slowest swing, with the longest reach.'},
  katana:{n:'RONIN BLADE',rps:1.9,reach:3.1,spd:1.0,md:'Quick and long, but you move a little slower carrying it.'},
  knux:{n:'IRON KNUCKLES',rps:3.2,reach:2.05,spd:1.18,mdmg:55,md:'Fastest swings and fastest movement. Takes two hits.'}};
for(const[id,o]of Object.entries(MELEE_NEW))WEP[id]=Object.assign({base:'kn',melee:1,dmg:0,dr:[[1e9,0]],hs:1,mag:0,res:0,rl:0,hip:0,ads:0,rec:0,auto:1,range:2,pel:1,zoom:1,mdmg:150},o);
const MELEES=['kn','mach','bat','axe','katana','knux'];
const MG={steel:[.72,.74,.78],edge:[.9,.92,.95],grip:[.1,.09,.08],wood:[.5,.33,.18],red:[.62,.1,.08],brass:[.7,.55,.25],dark:[.2,.2,.22]};
const MELEE_GEO={
  mach:a=>{cbox(a,0,-.06,.05,.034,.05,.14,MG.grip,.01);box(a,0,-.07,-.03,.04,.08,.016,MG.dark);
    box(a,0,-.065,-.25,.01,.06,.42,MG.steel);box(a,0,-.06,-.47,.01,.075,.06,MG.steel);box(a,0,-.005,-.25,.006,.01,.42,MG.edge)},
  bat:a=>{ncyl(a,[0,-.03,.12],[0,-.03,.1],.03,.03,MG.dark,10);ncyl(a,[0,-.03,.1],[0,-.03,-.05],.02,.022,MG.grip,10);ncyl(a,[0,-.03,-.05],[0,-.03,-.42],.022,.042,MG.wood,12);ncyl(a,[0,-.03,-.42],[0,-.03,-.66],.042,.044,MG.wood,12);ncyl(a,[0,-.03,-.66],[0,-.03,-.68],.044,.03,MG.wood,12)},
  axe:a=>{ncyl(a,[0,-.03,.12],[0,-.03,-.62],.022,.022,MG.wood,10);ncyl(a,[0,-.03,.12],[0,-.03,.02],.026,.026,MG.grip,10);
    box(a,0,-.06,-.58,.04,.08,.09,MG.red);for(let k=0;k<4;k++)box(a,0,-.08-k*.025,-.58,.034-k*.003,.026,.1+k*.035,MG.red);box(a,0,-.19,-.58,.02,.022,.24,MG.edge);
    box(a,0,.02,-.58,.03,.05,.05,MG.red);box(a,0,.07,-.58,.02,.02,.03,MG.dark)},
  katana:a=>{cbox(a,0,-.05,.06,.03,.04,.2,MG.grip,.008);for(let k=0;k<5;k++)box(a,0,-.05,.0+k*.035,.032,.042,.008,[.35,.3,.22]);ncyl(a,[-.03,-.03,-.045],[.03,-.03,-.045],.045,.045,MG.brass,14);
    box(a,0,-.045,-.32,.008,.032,.5,MG.steel);box(a,0,-.06,-.32,.005,.006,.5,MG.edge);beam(a,[0,-.045,-.57],[0,-.035,-.7],.016,MG.steel,.004)},
  knux:a=>{for(let k=0;k<4;k++){const z=-.06+k*.04;ncyl(a,[-.018,-.03,z],[.018,-.03,z],.022,.022,MG.brass,12);ncyl(a,[-.02,-.03,z],[.02,-.03,z],.012,.012,MG.dark,8)}box(a,0,-.062,-.0,.036,.016,.18,MG.brass);cbox(a,0,-.11,0,.03,.05,.11,MG.brass,.012)}};
// Melee choice removed: every class carries the combat knife (the other melee weapons stay defined but unpickable)
const melOf=C=>'kn';
