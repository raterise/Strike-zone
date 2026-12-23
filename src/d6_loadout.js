/* ================= Loadouts: classes, attachments, perks, equipment, sidearms ================= */
/* ---- extra sidearms (reuse the pistol model, recoloured, with their own parts) ---- */
Object.assign(WEP,{
  rev:{n:'WARDEN .44 REVOLVER',base:'pis',dmg:60,dr:[[14,60],[26,48],[1e9,38]],hs:1.6,rps:2.4,mag:6,res:30,rl:2.6,hip:.03,ads:.006,rec:.08,auto:0,range:14,pel:1,zoom:1.2,spd:1.05},
  mpis:{n:'HORNET MACHINE PISTOL',base:'pis',dmg:18,dr:[[8,18],[16,14],[1e9,10]],hs:1.3,rps:16,mag:20,res:100,rl:1.6,hip:.045,ads:.02,rec:.014,auto:1,range:8,pel:1,zoom:1.1,spd:1.08},
  bpis:{n:'TRIAD BURST PISTOL',base:'pis',dmg:30,dr:[[12,30],[22,24],[1e9,18]],hs:1.5,rps:14,burst:3,bcd:.3,mag:18,res:72,rl:1.5,hip:.032,ads:.008,rec:.025,auto:0,range:12,pel:1,zoom:1.15,spd:1.08},
  shorty:{n:'STUBBY SHOTGUN',base:'pis',dmg:26,dr:[[5,26],[10,14],[1e9,4]],hs:1.1,rps:3,mag:2,res:16,rl:2,hip:.08,ads:.07,rec:.07,auto:0,range:6,pel:8,zoom:1.05,spd:1.06}});
const SIDEARMS=['pis','rev','mpis','bpis','shorty'];
if(typeof VAR!=='undefined')Object.assign(VAR,{rev:[1.35,1.2,.95],mpis:[.85,.9,1.15],bpis:[1.1,1.1,1.1],shorty:[1.3,1.05,.8]});
const GUN_EXTRA={rev:a=>{box(a,0,.03,-.2,.05,.05,.12,[.3,.3,.28]);box(a,0,-.01,-.02,.07,.07,.08,[.28,.27,.26])},mpis:a=>{box(a,0,-.2,-.02,.035,.16,.05,[.12,.12,.13]);box(a,0,.03,-.22,.045,.045,.06,[.08,.08,.09])},bpis:a=>{box(a,0,.07,-.06,.02,.02,.14,[.55,.45,.2])},shorty:a=>{for(const x of[-.025,.025])box(a,x,.03,-.2,.045,.045,.22,[.2,.2,.21]);box(a,0,-.03,-.06,.06,.04,.12,[.42,.3,.18])}};
/* ---- attachments ---- */
const ATT_SLOTS=[['optic','OPTIC'],['muzzle','MUZZLE'],['under','UNDERBARREL'],['mag','MAGAZINE'],['laser','LASER'],['stock','STOCK']];
const ATTS={
  optic:{iron:{n:'TRITIUM IRONS',d:'Folding iron sights with glowing dots. Fastest to aim, no zoom.',only:['ar','smg'],fx:{adsMul:1.12}},
    reflex:{n:'REFLEX SIGHT',d:'Open frame with a small red dot. Clear view, no zoom.',only:['ar','smg'],fx:{adsMul:1.05}},
    holo:{n:'HOLO SIGHT',d:'Big square window with a circle-and-dot reticle. Slight zoom.',only:['ar','smg'],fx:{zoom:.5,adsMul:.97}},
    scope3:{n:'3× SCOPE',d:'Mid-range magnified scope with a chevron crosshair.',only:['ar','smg'],fx:{zoom:2,adsMul:.9,scope:1}},
    scope4:{n:'4× SCOPE',d:'Long-range magnified scope. Slowest to aim.',only:['ar','smg'],fx:{zoom:3,adsMul:.85,scope:1}}},
  muzzle:{supp:{n:'SUPPRESSOR',d:'Your shots no longer show you on the enemy minimap or compass. Slightly less range.',fx:{quiet:1,range:.88}},
    comp:{n:'COMPENSATOR',d:'Keeps the barrel down while firing.',fx:{rec:.78}},
    brake:{n:'MUZZLE BRAKE',d:'Extra range and a little less recoil.',fx:{range:1.12,rec:.9}}},
  under:{grip:{n:'VERTICAL GRIP',d:'Less recoil and a steadier aim.',fx:{rec:.85,hip:.92}},
    angled:{n:'ANGLED GRIP',d:'Faster to aim down sights.',fx:{adsMul:1.18}}},
  mag:{ext:{n:'EXTENDED MAG',d:'Half again as many rounds. Slower reload.',fx:{mag:1.5,rl:1.15}},
    fast:{n:'FAST MAG',d:'Much quicker reloads.',fx:{rl:.68}}},
  laser:{tac:{n:'TAC LASER',d:'Tighter hip-fire spread. The beam is visible to enemies.',fx:{hip:.7,beam:1}}},
  stock:{light:{n:'LIGHT STOCK',d:'Move faster with the gun up. A bit more recoil.',fx:{spd:1.05,rec:1.1}},
    heavy:{n:'HEAVY STOCK',d:'Rock-steady recoil. Slightly slower movement.',fx:{rec:.85,spd:.96}}}};
let attOk=(wid,slot,a)=>{const A=ATTS[slot]&&ATTS[slot][a];if(!A)return false;if(WEP[wid].melee||SIDEARMS.includes(wid))return false;if(A.only&&!A.only.includes(BASE(wid)))return false;if(slot==='optic'&&BASE(wid)==='dmr')return false;return true};
/* ---- perks ---- */
const PERKS=[
  {fasthands:{n:'FAST HANDS',d:'Reload 30% faster and swap weapons twice as fast.'},scav:{n:'SCAVENGER',d:'Every kill refills a mag and a half of ammo for each gun, plus a lethal and a tactical.'},light:{n:'LIGHTWEIGHT',d:'Move 7% faster.'}},
  {ghost:{n:'GHOST',d:'Hidden from enemy UAVs and recon drones.'},hardline:{n:'HARDLINE',d:'Scorestreaks cost 15% fewer points.'},cold:{n:'COLD-BLOODED',d:'Enemy turrets and helicopters ignore you.'}},
  {firesprint:{n:'FIRE & SPRINT',d:'Shoot without breaking your sprint.'},tacres:{n:'TAC RESIST',d:'Flashbangs and stuns wear off much faster.'},silence:{n:'DEAD SILENCE',d:'Enemies can’t hear your footsteps.'},overkill:{n:'OVERKILL',d:'Carry a second primary weapon instead of a sidearm. It can take only one attachment.'}}];
const hasPerk=(p,k)=>!!(p&&p.perks&&p.perks.includes(k));
/* Overkill: a primary in the secondary slot, with at most OVERKILL_ATT attachment */
const OVERKILL_ATT=1;
const overkillOn=C=>!!(C&&C.perks&&C.perks.includes('overkill'));
function secOf(C){return SIDEARMS.includes(C.sec)||(overkillOn(C)&&PRIMS.includes(C.sec))?C.sec:'pis'}
function secAttOf(C){const id=secOf(C),a=C.secAtt||{};if(!PRIMS.includes(id))return a;const o={};let n=0;for(const[sl]of ATT_SLOTS){if(n>=OVERKILL_ATT)break;if(a[sl]&&attOk(id,sl,a[sl])){o[sl]=a[sl];n++}}return o}
/* ---- equipment ---- */
const LETHALS={frag:{s:'FRAG',n:'FRAG GRENADE',d:'Cooks for 2.3 seconds, bounces, big blast.',c:1},semtex:{s:'SEMTEX',n:'SEMTEX',d:'Sticks to whatever it hits. Short fuse.',c:1},molotov:{s:'MOLOTOV',n:'MOLOTOV',d:'Bursts into a pool of fire that burns for 5 seconds.',c:1},knife:{s:'KNIVES',n:'THROWING KNIFE',d:'One-hit kill if it lands. Flies fast and flat.',c:2}};
const TACTICALS={flash:{s:'FLASH',n:'FLASHBANG',d:'Blinds anyone looking at it.',c:2},smoke:{s:'SMOKE',n:'SMOKE',d:'A thick cloud nobody can see through for 12 seconds.',c:1},stun:{s:'STUN',n:'STUN',d:'Slows movement and aim of anyone caught in it.',c:2}};
/* ---- classes ---- */
const DEF_CLASSES=[
  {n:'ASSAULT',prim:'ar',att:{under:'grip',mag:'ext'},sec:'pis',lethal:'frag',tac:'flash',perks:['fasthands','hardline','firesprint']},
  {n:'CLOSE QUARTERS',mel:'mach',prim:'smg',att:{laser:'tac',stock:'light',mag:'fast'},sec:'mpis',lethal:'semtex',tac:'stun',perks:['light','ghost','silence']},
  {n:'MARKSMAN',prim:'dmr2',att:{muzzle:'brake',stock:'heavy'},sec:'rev',lethal:'knife',tac:'smoke',perks:['scav','ghost','tacres']},
  {n:'BREACHER',mel:'axe',prim:'sg',att:{under:'grip',muzzle:'choke'},sec:'shorty',lethal:'molotov',tac:'flash',perks:['fasthands','cold','firesprint']},
  {n:'STEALTH',mel:'katana',prim:'ar2',att:{muzzle:'supp',optic:'scope4',under:'angled'},sec:'bpis',lethal:'knife',tac:'smoke',perks:['scav','ghost','silence']}];
const CLS_MAX=10;
function classesInit(){if(!Array.isArray(S.classes)||!S.classes.length)S.classes=[0,1,2].map(i=>JSON.parse(JSON.stringify({...DEF_CLASSES[i],n:'CUSTOM '+(i+1),prim:i===0?(S.prim||'ar'):DEF_CLASSES[i].prim})));
  if(S.classes.length>CLS_MAX)S.classes.length=CLS_MAX;for(const c of S.classes){c.att=c.att||{};c.perks=c.perks||['fasthands','ghost','firesprint']}
  if(S.cls==null||(S.cls[0]==='c'&&!S.classes[+S.cls.slice(1)]))S.cls='c0'}
function classById(id){if(!id)id=S.cls;if(id&&id[0]==='d')return DEF_CLASSES[+id.slice(1)]||DEF_CLASSES[0];return(S.classes&&S.classes[+String(id).slice(1)])||DEF_CLASSES[0]}
function curClass(){classesInit();return classById(S.cls)}
/* effective stats for a weapon with attachments and its owner's perks */
function deriveWS(id,att,perks){const W=WEP[id];if(!W)return W;att=att||{};perks=perks||[];const o=Object.assign({},W),FX=[];
  for(const[slot]of ATT_SLOTS){const a=att[slot];if(a&&attOk(id,slot,a))FX.push(ATTS[slot][a].fx)}
  for(const f of FX){if(f.rec)o.rec*=f.rec;if(f.hip)o.hip*=f.hip;if(f.range){o.range*=f.range;o.dr=W.dr.map(([d,v])=>[d>=1e9?d:d*f.range,v])}if(f.mag){o.mag=Math.round(W.mag*f.mag);o.res=Math.round(W.res*f.mag)}if(f.rl)o.rl*=f.rl;if(f.spd)o.spd*=f.spd;if(f.zoom)o.zoom=Math.max(o.zoom,1+f.zoom);if(f.adsMul)o.adsMul=(o.adsMul||1)*f.adsMul;if(f.quiet)o.quiet=1;if(f.beam)o.beam=1;if(f.scope)o.scopeAtt=1}
  if(att.optic&&attOk(id,'optic',att.optic))o.optic=att.optic;
  if(perks.includes('fasthands'))o.rl*=.7;if(perks.includes('light'))o.spd*=1.07;return o}
const WS=c=>c?(c.ws&&c.wsId===c.id?c.ws:WEP[c.id]):WEP.ar;
function mkWepL(id,att,perks){const W=WEP[id];const ws=deriveWS(id,att,perks);return{id,att:att||{},ws,wsId:id,mag:ws.mag,res:ws.res,cd:0,rl:0}}
/* what a player spawns with */
function applyLoadout(p){let C;if(p.bot){if(!p.botCls)p.botCls={...DEF_CLASSES[Math.floor(Math.random()*DEF_CLASSES.length)],prim:p.prim||'ar'};C=p.botCls;if(p.prim)C.prim=p.prim}else if(p===me)C=curClass();else C=p.cls||DEF_CLASSES[0];
  p.perks=(C.perks||[]).slice();const pk=p.perks;p.w=[mkWepL(C.prim||'ar',C.att,pk),mkWepL(secOf(C),secAttOf(C),pk),mkWepL(melOf(C),{},pk)];p.wi=0;
  p.lethal=p.bot?'frag':LETHALS[C.lethal]?C.lethal:'frag';p.nades=LETHALS[p.lethal].c;p.tac=TACTICALS[C.tac]?C.tac:'flash';p.tacs=TACTICALS[p.tac].c;p.ghost=pk.includes('ghost');p.cold=pk.includes('cold');p.silent=pk.includes('silence');p.blindT=0;p.stunT=0;if(p===me){me.prim=C.prim;me.op=OPS[S.op]?S.op:'soldier'}}
const attCode=w=>w&&w.att?Object.entries(w.att).filter(([,v])=>v).map(([k,v])=>ATT_SLOTS.findIndex(([q])=>q===k)+v).join('.'):'';
function attFromCode(code){const o={};if(!code)return o;for(const s of String(code).split('.')){const slot=ATT_SLOTS[+s[0]];if(slot&&ATTS[slot[0]][s.slice(1)])o[slot[0]]=s.slice(1)}return o}
/* ---- throwing equipment ---- */
function throwEquip(p,kind){if(p.dead)return;const tac=!!TACTICALS[kind];if(tac?!p.tacs:!p.nades)return;if(p.nadeCd>T)return;if(tac)p.tacs--;else p.nades--;p.nadeCd=T+.8;p.prot=0;
  const e=eyeOf(p),knife=kind==='knife',d=dirOf(p.yaw,p.pitch+(knife?.02:.18)),v=knife?34:15;
  const nn={kind,x:e[0]+d[0]*.5,y:e[1]-.2,z:e[2]+d[2]*.5,vx:d[0]*v+p.vx*.5,vy:d[1]*v+(knife?.5:2),vz:d[2]*v+p.vz*.5,t:kind==='frag'?2.3:kind==='semtex'?1.6:kind==='flash'||kind==='stun'?1.3:kind==='smoke'?1.5:8,from:p};nades.push(nn);
  if(NET.on&&(p===me||NET.host&&p.isBot))netSend({t:'n',i:p.nid,k:kind,a:[nn.x,nn.y,nn.z,nn.vx,nn.vy,nn.vz].map(r2)});if(p===me)sfx('swap')}
/* special behaviour on contact and on the fuse; returns true when the projectile is done */
function equipHit(n,ax){if(n.kind==='rocket'){explode(n);return 'done'}if(n.kind==='bolt'){n.vx=n.vy=n.vz=0;n.t=Math.min(n.t,3);n.stuck=1;return 'stop'}if(n.kind==='semtex'&&!n.stuck){n.stuck=1;n.vx=n.vy=n.vz=0;sfx('beep',null,Math.hypot(n.x-camE[0],n.z-camE[2]));return 'stop'}
  if(n.kind==='molotov'){fireAt(n.x,floorAt(n.x,n.z,.1,n.y+.3),n.z,n.from);return 'done'}
  if(n.kind==='knife'){n.vx=n.vy=n.vz=0;n.t=Math.min(n.t,1.2);n.stuck=1;return 'stop'}return null}
function equipFuse(n){const c=[n.x,n.y+.3,n.z];
  if(n.kind==='flash'||n.kind==='stun'){for(let i=0;i<18;i++)parts.push({x:n.x,y:n.y+.3,z:n.z,vx:R(-5,5),vy:R(1,5),vz:R(-5,5),t:R(.2,.4),c:n.kind==='flash'?[3,3,3]:[1.4,1.8,2.6],s:R(.1,.25)});
    if(me)sfx(n.kind==='flash'?'flash':'boom',null,Math.hypot(n.x-camE[0],n.z-camE[2])*(n.kind==='flash'?.5:1.5));
    for(const q of players){if(q.dead||(q!==n.from&&!foe(n.from,q)&&q!==me))continue;if(q!==me&&!(q.bot&&(!NET.on||NET.host)))continue;const e=eyeOf(q),dd=Math.hypot(q.x-n.x,q.y-n.y,q.z-n.z);if(dd>(n.kind==='flash'?16:8)||!los(c,e))continue;
      const res=hasPerk(q,'tacres')?.4:1;if(n.kind==='flash'){const f=dirOf(q.yaw,q.pitch),v=[n.x-e[0],n.y-e[1],n.z-e[2]],L=Math.hypot(...v)||1,face=(v[0]*f[0]+v[1]*f[1]+v[2]*f[2])/L;q.blindT=T+(face>.3?3:1.4)*(1-dd/20)*res;q.blindK=1}else q.stunT=T+3*res}return}
  if(n.kind==='smoke'){smokes.push({x:n.x,y:n.y,z:n.z,t:12,r:.5});return}
  if(n.kind==='knife'||n.kind==='bolt')return;explode(n)}
/* ---- molotov fire pools ---- */
let fires2=[],smokes=[];
function fireAt(x,y,z,from){fires2.push({x,y,z,t:5,r:3,from,tick:0});if(me)sfx('boom',null,Math.hypot(x-camE[0],z-camE[2])*2)}
function equipTick(dt){for(const f of fires2){f.t-=dt;f.tick-=dt;if(Math.random()<dt*40)parts.push({x:f.x+R(-f.r,f.r)*.8,y:f.y+.1,z:f.z+R(-f.r,f.r)*.8,vx:R(-.3,.3),vy:R(1.5,3),vz:R(-.3,.3),t:R(.4,.8),c:Math.random()<.6?[2.2,1,.25]:[.25,.22,.2],s:R(.15,.35)});
    if(f.tick<=0){f.tick=.25;for(const q of players){if(q.dead||!(q===f.from||foe(f.from,q)))continue;if(Math.hypot(q.x-f.x,q.z-f.z)<f.r&&Math.abs(q.y-f.y)<1.5){if(q===me||!NET.on||NET.host||f.from===me){STREAK_DMG=null;if(f.from===me||!NET.on||NET.host)damage(q,10,f.from,false)}}}}}
  fires2=fires2.filter(f=>f.t>0);for(const s of smokes){s.t-=dt;s.r=Math.min(4.8,s.r+dt*5)}smokes=smokes.filter(s=>s.t>0);
  for(const p of players){if(p.dead)continue;if(p.blindT>T&&p.bot){p.ai.tgt=null}}}
/* smoke blocks line of sight */
function smokeBlocks(a,b){for(const s of smokes){if(s.t<.5)continue;const c=[s.x,s.y+1.2,s.z],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);if(L<.01)continue;const u=d.map(v=>v/L),w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],t=cl(w[0]*u[0]+w[1]*u[1]+w[2]*u[2],0,L),q=[a[0]+u[0]*t-c[0],a[1]+u[1]*t-c[1],a[2]+u[2]*t-c[2]];if(q[0]*q[0]+q[1]*q[1]*.6+q[2]*q[2]<s.r*s.r*.8)return true}return false}
function smokeFill(put,arr,rt){for(const s of smokes){const fade=Math.min(1,s.t/2);for(let i=0;i<26;i++){const an=i*2.4,rr=s.r*(.25+.75*((i*.37)%1));put(arr,s.x+Math.cos(an+rt*.05)*rr,s.y+.6+((i*.61)%1)*2.2,s.z+Math.sin(an+rt*.05)*rr,1.6+((i*.29)%1)*1.2,.55*fade,i+rt*.03)}}}
/* ---- other players' footsteps ---- */
function footTick(dt){if(!me||me.dead)return;for(const p of players){if(p===me||p.dead||p.silent||!p.ground)continue;const sp=Math.hypot(p.vx,p.vz);if(sp<2.2)continue;const d=Math.hypot(p.x-me.x,p.z-me.z);if(d>22)continue;
    p.stepAcc=(p.stepAcc||0)+sp*dt;if(p.stepAcc>(p.sprint?2.4:2)){p.stepAcc=0;sfx('estep',null,d,Math.atan2(p.x-me.x,p.z-me.z)-me.yaw)}}}
function gunBB(id){return(window.GBB&&GBB[id])||{zf:-.75,yt:.08,zb:.35}}
let VM_GM=null;

const sightW=c=>sightOfW(c);
const seeLos=(a,b)=>losV(a,b)&&!smokeBlocks(a,b);
const fuseT=k=>k==='rocket'?6:k==='bolt'?5:k==='frag'?2.3:k==='semtex'?1.6:k==='flash'||k==='stun'?1.3:k==='smoke'?1.5:8;
const skCost=(p,id)=>Math.round(SK[id].c*(hasPerk(p,'hardline')?.85:1));
