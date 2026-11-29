/* ================= New weapons: LMGs, Vandal, Stinger, Warhammer launcher, Nightshade crossbow ================= */
Object.assign(WEP,{
  lmg:{n:'BULWARK LMG',dmg:28,dr:[[35,28],[60,24],[1e9,20]],hs:1.3,rps:11,mag:100,res:200,rl:5.2,hip:.05,ads:.008,rec:.02,auto:1,range:35,pel:1,zoom:1.4,spd:.86,adsMul:.72},
  lmg2:{n:'HAILSTORM LMG',base:'lmg',dmg:24,dr:[[30,24],[50,20],[1e9,17]],hs:1.3,rps:14,mag:75,res:150,rl:4.2,hip:.045,ads:.009,rec:.019,auto:1,range:30,pel:1,zoom:1.38,spd:.9,adsMul:.8},
  ar4:{n:'VANDAL RIFLE',base:'ar',dmg:34,dr:[[25,34],[45,28],[1e9,22]],hs:1.4,rps:9,mag:30,res:120,rl:2.4,hip:.038,ads:.007,rec:.032,auto:1,range:25,pel:1,zoom:1.35,spd:.97},
  smg4:{n:'STINGER SMG',base:'smg',dmg:18,dr:[[10,18],[20,15],[1e9,12]],hs:1.3,rps:15,mag:50,res:150,rl:3,hip:.03,ads:.012,rec:.012,auto:1,range:10,pel:1,zoom:1.25,spd:1.02},
  xbow:{n:'NIGHTSHADE CROSSBOW',dmg:85,dr:[[1e9,85]],hs:2,rps:1.1,mag:1,res:12,rl:1.4,hip:.06,ads:.002,rec:.03,auto:0,range:60,pel:1,zoom:3.2,spd:.97,quiet:1,proj:'bolt',pspd:75},
  rpg:{n:'WARHAMMER LAUNCHER',dmg:150,dr:[[1e9,150]],hs:1,rps:1,mag:1,res:2,rl:3.2,hip:.03,ads:.004,rec:.09,auto:0,range:80,pel:1,zoom:1.3,spd:.92,proj:'rocket',pspd:46}});
CLS.lmg='lmg';CLS.xbow='snp';CLS.rpg='sec';
for(const id of['lmg','lmg2','ar4','smg4','xbow'])if(!PRIMS.includes(id))PRIMS.push(id);
if(!SIDEARMS.includes('rpg'))SIDEARMS.push('rpg');
Object.assign(SIGHT,{lmg:{y:.142},rpg:{y:.125},xbow:{y:.12,ret:1,scope:1}});
for(const k of Object.keys(ATTS.optic)){const o=ATTS.optic[k];if(o.only&&!o.only.includes('lmg'))o.only.push('lmg')}
/* the crossbow only takes a grip, a laser and a stock */
const _attOk=attOk;
attOk=(wid,slot,a)=>{const B=BASE(wid);if(B==='xbow'&&!['under','laser','stock'].includes(slot))return false;if(B==='rpg')return false;return _attOk(wid,slot,a)};

/* ---- projectiles: rockets and bolts fly through the world as real objects ---- */
function fireProj(p,W,o,spr){const yaw=p.yaw+(p.bot?p.ai.aimE[0]:0)+R(-spr,spr)*.5,pitch=p.pitch+(p.bot?p.ai.aimE[1]:0)+R(-spr,spr)*.5,d=dirOf(yaw,pitch),v=W.pspd||50;
  const n={kind:W.proj,x:o[0]+d[0]*.7,y:o[1]+d[1]*.7-.05,z:o[2]+d[2]*.7,vx:d[0]*v,vy:d[1]*v,vz:d[2]*v,t:W.proj==='rocket'?6:5,from:p,dmg:W.dmg,hsm:W.hs};nades.push(n);
  if(NET.on&&(p===me||NET.host&&p.isBot))netSend({t:'n',i:p.nid,k:W.proj,e:W.expl?1:0,a:[n.x,n.y,n.z,n.vx,n.vy,n.vz].map(r2)});
  if(W.proj==='rocket')for(let i=0;i<8;i++)parts.push({x:o[0]-d[0]*.6,y:o[1]-.1,z:o[2]-d[2]*.6,vx:-d[0]*R(2,6)+R(-1,1),vy:R(0,1.5),vz:-d[2]*R(2,6)+R(-1,1),t:R(.3,.6),c:[.55,.52,.48],s:R(.2,.35)})}
/* rockets hitting helicopters, drones, UAVs and other air streaks */
function rocketAir(n,px,py,pz){const dx=n.x-px,dy=n.y-py,dz=n.z-pz,L=Math.hypot(dx,dy,dz)||1e-4,d=[dx/L,dy/L,dz/L];
  const own=n.from===me||!NET.on||(NET.host&&!n.remote);if(!own)return false;
  const rs=rayStreaks([px,py,pz],d,L+.3);if(rs){if(rs.h)damageHeli(rs.h,900,n.from);else if(rs.dr)damageDrone(rs.dr,900,n.from);return true}
  for(const g of airTargets(n.from)){const q=g.pos();if(Math.hypot(q[0]-n.x,q[1]-n.y,q[2]-n.z)<5){if(!NET.on||NET.host){samKill(g.k,g.id,n.from);if(NET.on)netSend({t:'ks',k:'samkill',kk:g.k,id:g.id,f:n.from.nid})}else netSend({t:'ks',k:'akill',kk:g.k,id:g.id,f:me.nid});if(n.from===me)pop('STREAK DOWN','#ffb02e');return true}}
  return false}
let PJ_M=null;
function projMeshes(){if(PJ_M)return;const r=[],b=[];ncyl(r,[0,0,.2],[0,0,-.2],.045,.045,[.32,.36,.28],10);ncyl(r,[0,0,-.2],[0,0,-.34],.045,.005,[.36,.38,.3],10);for(let i=0;i<4;i++){const an=i/4*6.283;box(r,Math.cos(an)*.05,Math.sin(an)*.05-.01,.17,.012,.02,.07,[.22,.22,.2])}
  ncyl(b,[0,0,.16],[0,0,-.18],.006,.006,[.75,.4,.2],6);ncyl(b,[0,0,-.18],[0,0,-.22],.008,.001,[.6,.62,.65],6);for(const s of[-1,1])box(b,s*.008,-.002,.14,.004,.012,.04,[.9,.9,.85]);PJ_M={rocket:mkVBO(r),bolt:mkVBO(b)}}
function drawProj(n){projMeshes();const v=Math.hypot(n.vx,n.vy,n.vz),yaw=Math.atan2(-n.vx,-n.vz),pit=Math.atan2(n.vy,Math.hypot(n.vx,n.vz));const m=PJ_M[n.kind];if(!m)return false;
  gl.uniform3fv(U.uTint,[1,1,1]);gl.uniformMatrix4fv(U.uM,false,modelM(n.x,n.y,n.z,n.stuck?(n.sy||yaw):yaw,n.stuck?(n.sp||pit):pit));if(!n.stuck){n.sy=yaw;n.sp=pit}draw(m);
  if(n.kind==='rocket'&&!n.stuck){gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,[2.4,1.4,.5]);gl.uniformMatrix4fv(U.uM,false,mul(modelM(n.x,n.y,n.z,yaw,pit),modelM(0,-.03,.24,0,0,.07)));draw(M.cube);gl.uniform1f(U.uEm,0)}return true}
