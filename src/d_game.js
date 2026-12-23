/* double jump and dash tuning. Double jump: was 6.2 m/s under normal gravity (1.07 m up in 0.34 s); now a harder kick
   with extra pull while rising: ~1.3 m up in ~0.28 s. Dash: was 7.5 m/s held for 0.2 s (1.75 m); now 9 m/s held for 0.17 s (~1.9 m, and most of it sooner) */
let DJ_V=8.7,DJ_G=27.5,DASH_V=9,DASH_HOLD=.17;
/* ================= Settings & save ================= */
const KEY='strikeZone1';let S={streaks:['uav','tur','bomb'],sens:7,fov:90,prim:'ar',diff:'normal',bots:7,best:0,gfx:'high',mode:'ffa',map:'ashfall',adsSens:.55,invertY:false,autoRl:true,adsMode:'hold',sprintMode:'hold',crouchMode:'both',killcam:true,xhair:'#ffffff',centerDot:0,vol:80,showFps:true,op:'soldier',binds:{}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)Object.assign(S,s)}catch(e){}if(!S.fpsOn){S.showFps=true;S.fpsOn=1}
const DEFB={prone:'KeyZ',fwd:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',jump:'Space',sprint:'ShiftLeft',crouch:'KeyC',reload:'KeyR',melee:'KeyV',nade:'KeyG',ads:'KeyF',act:'KeyE',w1:'Digit1',w2:'Digit2',tac:'KeyQ',w3:'Digit3',s1:'Digit4',s2:'Digit5',s3:'Digit6',s4:'Digit7',score:'Tab',load:'KeyL',map:'KeyM'};
const B=a=>(S.binds&&S.binds[a])||DEFB[a],K=a=>!!keys[B(a)],isK=(e,a)=>e.code===B(a);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
/* M2: players the old version moved to Low automatically get one more try on Medium; auto-low re-checks them */
if(!S.lowReset){if(S.gfx==='low'&&!S.gfxUser)S.gfx='medium';S.lowReset=1;save()}
/* ================= Weapons ================= */
const WEP={
  ar:{n:'M4',dmg:25,dr:[[28,25],[48,21],[1e9,18]],hs:1.4,rps:10,mag:30,res:120,rl:2.1,hip:.035,ads:.006,rec:.022,auto:1,range:28,pel:1,zoom:1.35,spd:1},
  smg:{n:'HORNET SMG',dmg:25,dr:[[12,25],[24,20],[1e9,15]],hs:1.3,rps:14,mag:32,res:128,rl:1.8,hip:.04,ads:.012,rec:.016,auto:1,range:12,pel:1,zoom:1.2,spd:1.06},
  sg:{n:'BREACHER SHOTGUN',dmg:30,dr:[[7,30],[14,18],[22,10],[1e9,4]],hs:1.15,rps:1.25,mag:6,res:30,rl:3,hip:.075,ads:.06,rec:.06,auto:0,range:9,pel:8,zoom:1.12,spd:1},
  dmr:{n:'LONGSHOT DMR',dmg:100,dr:[[1e9,100]],hs:1,limb:.5,rps:1.5,mag:6,res:30,rl:2.6,hip:.09,ads:.0012,rec:.07,auto:0,range:60,pel:1,zoom:3.2,spd:.93},
  ar2:{n:'RAKE-7 BATTLE RIFLE',base:'ar',dmg:34,dr:[[32,34],[55,28],[1e9,24]],hs:1.35,rps:7.2,mag:20,res:100,rl:2.4,hip:.04,ads:.005,rec:.034,auto:1,range:32,pel:1,zoom:1.4,spd:.96},
  ar3:{n:'TALON-4 BURST',base:'ar',dmg:34,dr:[[35,34],[60,29],[1e9,24]],hs:1.4,rps:13,burst:3,bcd:.32,mag:30,res:120,rl:2,hip:.035,ads:.004,rec:.018,auto:0,range:35,pel:1,zoom:1.4,spd:1},
  smg2:{n:'WASP-9 MACHINE PISTOL',base:'smg',dmg:21,dr:[[9,21],[18,17],[1e9,12]],hs:1.25,rps:18,mag:30,res:150,rl:1.6,hip:.045,ads:.016,rec:.012,auto:1,range:9,pel:1,zoom:1.15,spd:1.1},
  smg3:{n:'MAULER .45',base:'smg',dmg:34,dr:[[10,34],[20,25],[1e9,18]],hs:1.3,rps:9.5,mag:25,res:100,rl:2,hip:.04,ads:.01,rec:.02,auto:1,range:11,pel:1,zoom:1.2,spd:1.04},
  sg2:{n:'RIOT-12 AUTO',base:'sg',dmg:20,dr:[[6,20],[12,12],[20,6],[1e9,2]],hs:1.1,rps:3.4,mag:8,res:32,rl:2.6,hip:.085,ads:.07,rec:.05,auto:1,range:7,pel:8,zoom:1.1,spd:.98},
  sg3:{n:'SCATTER DOUBLE-BARREL',base:'sg',dmg:32,dr:[[8,32],[15,22],[24,10],[1e9,4]],hs:1.15,rps:5,mag:2,res:24,rl:2.4,hip:.08,ads:.065,rec:.08,auto:0,range:10,pel:10,zoom:1.1,spd:1.02},
  dmr2:{n:'VECTOR MARKSMAN',base:'dmr',dmg:75,dr:[[50,75],[1e9,60]],hs:2,limb:.75,rps:2.8,mag:10,res:40,rl:2.3,hip:.07,ads:.0016,rec:.045,auto:0,range:50,pel:1,zoom:2.6,spd:.97},
  snp2:{n:'HALBERD .50',base:'dmr',dmg:150,dr:[[1e9,150]],hs:1,limb:1,rps:.9,mag:5,res:20,rl:3.2,hip:.11,ads:.001,rec:.09,auto:0,range:70,pel:1,zoom:4.2,spd:.88},
  kn:{n:'COMBAT KNIFE',base:'kn',melee:1,dmg:0,dr:[[1e9,0]],hs:1,rps:2,mag:0,res:0,rl:0,hip:0,ads:0,rec:0,auto:1,range:2,pel:1,zoom:1,spd:1.12},
  pis:{n:'SIDEARM P9',dmg:34,dr:[[10,34],[20,25],[1e9,20]],hs:1.5,rps:6,mag:12,res:60,rl:1.4,hip:.03,ads:.01,rec:.03,auto:0,range:10,pel:1,zoom:1.15,spd:1.08}};
const BASE=id=>(WEP[id]&&WEP[id].base)||id,CLS={ar:'ar',smg:'smg',sg:'sg',dmr:'snp'},clsOf=id=>CLS[BASE(id)];
const PRIMS=['ar','ar2','ar3','smg','smg2','smg3','sg','sg2','sg3','dmr','dmr2','snp2'];
const DIFF0={easy:{react:.75,aim:.09,burst:.35,acc:.6,nade:.2},normal:{react:.45,aim:.05,burst:.55,acc:.85,nade:.4},hard:{react:.25,aim:.025,burst:.8,acc:1,nade:.6}};
/* each level made harder: easy +10%, normal +15%, hard +20% (faster reactions, tighter aim, longer bursts, quicker tracking, more grenades) */
const DIFF=Object.fromEntries(Object.entries(DIFF0).map(([k,d])=>{const p={easy:.1,normal:.15,hard:.2}[k];return[k,{react:d.react/(1+p),aim:d.aim/(1+p),burst:Math.min(1,d.burst*(1+p)),acc:d.acc*(1+p),nade:Math.min(1,d.nade*(1+p))}]}));
/* mixed: every bot rolls its own level */
const BOT_LV=['easy','normal','hard'];const diffOf=p=>DIFF[S.diff==='mixed'?(p&&(p.bdiff||(p.bdiff=BOT_LV[Math.floor(Math.random()*3)]))||'normal'):S.diff]||DIFF.normal;
const NAMES=['Rook','Vex','Havoc','Kestrel','Grim','Nova','Ash','Brick','Talon','Viper','Ghost','Sable'];
const COLS=[[.85,.25,.2],[.2,.5,.85],[.25,.7,.35],[.9,.7,.15],[.65,.3,.8],[.15,.75,.8],[.95,.5,.15],[.85,.85,.85],[.5,.35,.2],[.9,.4,.6],[.4,.45,.95]];
/* ================= Modes & teams ================= */
const MODES={ffa:{n:'FREE FOR ALL',team:false,lim:25,len:480,sub:'First to 25 eliminations'},tdm:{n:'TEAM DEATHMATCH',team:true,lim:50,len:600,sub:'First team to 50 eliminations'},
  hp:{n:'HARDPOINT',team:true,lim:250,len:600,sub:'Hold the hardpoint to score. First to 250'},
  snd:{n:'SEARCH & DESTROY',team:true,lim:4,len:105,snd:true,sub:'One life per round. First to 4 rounds'}};
const TEAMS=[{n:'RAVENS',c:[.22,.5,.95],css:'#4fa3ff'},{n:'VULTURES',c:[.9,.28,.2],css:'#ff5a46'}];
let MODE=MODES.ffa,tScore=[0,0],hill={i:0,t:60,own:-1,state:'neutral',contest:false},HILL_T=60;
const isTeam=()=>MODE.team,foe=(a,b)=>a!==b&&(!MODE.team||a.team!==b.team);
/* ================= State ================= */
let state='menu',keys={},mouse={l:false,r:false},paused=false,T=0,matchT=0,players=[],me=null,parts=[],tracers=[],feed=[],flashT=0,hitT=0,hitK=false,dmgT=0,dmgDir=[],bob=0,adsK=0,recoil=0,MATCH_LEN=480,SCORE_LIM=25;
function mkPlayer(name,isBot,col,prim){return{name,bot:isBot,perch:isBot&&Math.random()<.4,col,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:100,dead:true,respT:0,crouch:false,ground:true,
  w:[mkWep(prim),mkWep('pis'),mkWep('kn')],wi:0,k:0,d:0,lastHit:-9,regenT:0,
  ai:{t:0,path:null,pi:0,tgt:null,seeT:0,react:0,burst:0,strafe:1,strT:0,goal:null,aimE:[0,0],stuck:0,lx:0,lz:0}}}
function mkWep(id){const W=WEP[id];return{id,mag:W.mag,res:W.res,cd:0,rl:0}}
const curW=p=>p.w[p.wi],wd=p=>WS(curW(p));
function spawn(p,first){let best=null,bs=-1e9;
  for(const s of SPAWNS){let sc;
    if(isTeam()&&first){const side=MODE.snd?(p.team===snd.att?0:1):p.team;sc=(side?s[SPAWN_AX]:-s[SPAWN_AX])+R(0,14);for(const o of players)if(o!==p&&!o.dead&&Math.hypot(o.x-s[0],o.z-s[1])<3)sc-=40}
    else{let md=1e9,mt=1e9;for(const o of players)if(o!==p&&!o.dead){const d=Math.hypot(o.x-s[0],o.z-s[1]);if(foe(o,p))md=Math.min(md,d*(los([o.x,o.y+1.6,o.z],[s[0],(s[2]||0)+1.5,s[1]])?.5:1));else mt=Math.min(mt,d)}
      sc=Math.min(md,45)+R(0,8);if(isTeam()&&mt<1e9)sc-=Math.min(mt,60)*.25;if(MODE===MODES.hp&&HILLS[hill.i]){const h=HILLS[hill.i],dh=Math.hypot(h.x-s[0],h.z-s[1]);sc-=dh<16?25:dh*.22}}
    if(sc>bs){bs=sc;best=s}}
  p.L=(p.L||0)+1;p.x=best[0];p.z=best[1];p.y=best[2]||0;p.visY=p.y;p.vx=p.vy=p.vz=0;p.hp=100;p.dead=false;p.yaw=Math.atan2(p.x,p.z);p.pitch=0;applyLoadout(p);p.slideT=0;p.crouch=false;p.prone=false;p.djUsed=false;p.mantle=null;p.ks=0;p.ai.path=null;p.ai.tgt=null;p.regenT=0;p.prot=MODE.snd?0:T+SPAWN_PROT;streakSpawn(p)}
/* ================= Movement & collision ================= */
/* players (not bots): in the air you keep the direction and speed you jumped with; the keys only nudge it (a few m/s per
   second), so turning the mouse doesn't steer you. Landing gives a short window with no ground friction, so a well-timed
   jump or slide keeps the speed (bunny-hopping), and a dash gets the same for a moment. Capped at MAXHS. */
const MAXHS=13.5,AIRACC=3.2,HOPWIN=.1;
function moveBody(p,dt,wx,wz,speed,jump){const g0=p.ground,tx=wx*speed,tz=wz*speed,slow=tx*p.vx+tz*p.vz<p.vx*p.vx+p.vz*p.vz-.01,acc=p.ground?(slow?20:13):4,pl=!p.bot;
  if(pl&&!p.ground){if(wx||wz){/* steer toward where the keys push, but never past your current speed (or walking speed) */
      const hs=Math.hypot(p.vx,p.vz),lim=Math.max(hs,speed),dx=tx-p.vx,dz=tz-p.vz,dl=Math.hypot(dx,dz),a=Math.min(dl,AIRACC*dt);if(dl>0){p.vx+=dx/dl*a;p.vz+=dz/dl*a}
      /* nudges only turn you; pushing against your motion (back) is the one thing that slows you in the air */
      const h2=Math.hypot(p.vx,p.vz),fw=wx*p.vx+wz*p.vz>-.3*hs;if(h2>lim){p.vx*=lim/h2;p.vz*=lim/h2}else if(fw&&h2<hs&&h2>.01){p.vx*=hs/h2;p.vz*=hs/h2}}}
  else if(!(pl&&(T-(p.landT||-9)<HOPWIN||T-(p.dashT||-9)<DASH_HOLD)&&p.vx*p.vx+p.vz*p.vz>tx*tx+tz*tz)){p.vx+=(tx-p.vx)*Math.min(1,acc*dt);p.vz+=(tz-p.vz)*Math.min(1,acc*dt)}
  if(pl){const hs=Math.hypot(p.vx,p.vz);if(hs>MAXHS){p.vx*=MAXHS/hs;p.vz*=MAXHS/hs}}
  if(jump&&p.ground){p.vy=6.2;p.ground=false}p.vy-=(p.vy>0&&T-(p.djT??-9)<.6?DJ_G:18)*dt;const h=p.prone?.6:p.crouch?1.15:1.75,r=.35;
  const sx=p.x,sy=p.y,sz=p.z,inside0=bodyInBox(p,h,r-.02);
  for(const ax of[0,2]){const d=(ax?p.vz:p.vx)*dt;if(ax)p.z+=d;else p.x+=d;
    /* boxes near the body, in COLL order; after a push the list is refreshed for the new position (later boxes only), so
       this visits exactly the boxes a full scan would act on, in the same order */
    let C=cgRect(p.x-r,p.x+r,p.z-r,p.z+r,[]);for(let n=0;n<C.length;n++){const k=C[n],b=COLL[k];if(p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r&&b.y1>p.y+(p.bot&&b.stair?.8:.45)&&b.y0<p.y+h){
      /* only push back out of a box this step's move entered; never across a box we were already inside (that teleported players through walls) */
      const pen=ax?(d>0?p.z-(b.z0-r):(b.z1+r)-p.z):(d>0?p.x-(b.x0-r):(b.x1+r)-p.x);if(pen>Math.abs(d)+.02)continue;if(ax){p.z=d>0?b.z0-r:b.z1+r;p.vz=0}else{p.x=d>0?b.x0-r:b.x1+r;p.vx=0}
      C=cgRect(p.x-r,p.x+r,p.z-r,p.z+r,[]).filter(q=>q>k);n=-1}}}
  p.x=cl(p.x,-MAP+.5,MAP-.5);p.z=cl(p.z,-MAP+.5,MAP-.5);
  const f=floorAt(p.x,p.z,r*.9,p.y+(p.bot?.35:0));p.y+=p.vy*dt;if(p.y<=f){p.y=f;p.vy=0;p.ground=true}else if(g0&&!jump&&p.vy<=0&&p.y-f<.55){p.y=f;p.vy=0;p.ground=true}else if(p.y>f+.05)p.ground=false;if(!g0&&p.ground)p.landT=T;
  /* a step up the stairs must not put the head into a ceiling or slab: if it would, stay where we were */
  if(!inside0&&bodyInBox(p,h,r-.02)){p.x=sx;p.z=sz;if(p.y>sy){p.y=sy;p.vy=Math.min(p.vy,0)}else if(p.y<sy&&!bodyInBox(p,h,r-.02)===false){/* dropping off the edge of a knee-high box while still overlapping it would put the body inside it: stay on top */const y1=p.y;p.y=sy;if(bodyInBox(p,h,r-.02))p.y=y1;else{p.vy=0;p.ground=true}}p.vx*=.3;p.vz*=.3}
  if(p.vy>0){const C=cgRect(p.x-r,p.x+r,p.z-r,p.z+r,[]);for(let n=0;n<C.length;n++){const b=COLL[C[n]];if(p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r&&b.y0>p.y&&b.y0<p.y+h){p.vy=0;p.y=b.y0-h}}}
  /* safety net: never end a move inside something solid. A step or stair box you are inside means you dropped in
     between steps: stand on it. Anything else: out through the nearest side. (Map-edge volumes excepted.) */
  if(!p.bot){const rr=r-.05,C=cgRect(p.x-rr,p.x+rr,p.z-rr,p.z+rr,[]);for(let n=0;n<C.length;n++){const b=COLL[C[n]];if(b.nd&&b.y1>30)continue;
    if(!(p.x>b.x0-rr&&p.x<b.x1+rr&&p.z>b.z0-rr&&p.z<b.z1+rr&&b.y1>p.y+.45&&b.y0<p.y+h-.05))continue;
    if(b.stair&&b.y1-p.y<1.4){const y0=p.y;p.y=b.y1;if(bodyInBox(p,h,r-.02))p.y=y0;else{p.vy=Math.max(p.vy,0);p.ground=true;continue}}
    const L=[[p.x-(b.x0-r),0,-1],[(b.x1+r)-p.x,0,1],[p.z-(b.z0-r),2,-1],[(b.z1+r)-p.z,2,1]].sort((u,v)=>u[0]-v[0])[0];
    if(L[0]<1.2){if(L[1]===0)p.x=L[2]<0?b.x0-r:b.x1+r;else p.z=L[2]<0?b.z0-r:b.z1+r}}}}
function bodyInBox(p,h,r){const C=cgRect(p.x-r,p.x+r,p.z-r,p.z+r,[]);for(const k of C){const b=COLL[k];if(p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r&&b.y1>p.y+(p.bot&&b.stair?.8:.45)&&b.y0<p.y+h)return true}return false}
/* ================= Shooting ================= */
function eyeOf(p){return[p.x,p.y+(p.prone?.42:p.crouch?1.05:1.6),p.z]}
/* room to get up from prone to a crouch */
function canCrouchUp(p){return!blockedAt(p.x,p.z,.3,p.y+.6,p.y+1.15)}
function dirOf(yaw,pitch){const cp=Math.cos(pitch);return[-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp]}
/* CoD-style damage: flat steps by distance rather than a smooth fade */
function dmgAt(W,dist){for(const[r,d]of W.dr)if(dist<=r)return d;return W.dr[W.dr.length-1][1]}
function hitPlayer(o,d,q,maxT){/* skinned characters: capsules on the drawn skeleton (d39_chars.js); old boxes when there's no recent pose */if(typeof SKC!=='undefined'&&SKC.on){const r=SKC.hitTest(o,d,q,maxT);if(r!==undefined)return r}const rh=.38;let best=null;/* body box and head box */
  /* hitboxes grow with the larger skinned characters while they're being tested (?chars=new, d39_chars.js) */const K=typeof SKC!=='undefined'&&SKC.on?SKC.HB:1;
  const ch=q.crouch?.32*K:0,fx=-Math.sin(q.yaw||0),fz=-Math.cos(q.yaw||0),parts2=q.prone?/* lying down: a low, long body and the head out in front */
    [{x0:q.x-.5,x1:q.x+.5,y0:q.y,y1:q.y+.45,z0:q.z-.5,z1:q.z+.5,h:false},{x0:q.x+fx*.85-.17,x1:q.x+fx*.85+.17,y0:q.y+.12,y1:q.y+.5,z0:q.z+fz*.85-.17,z1:q.z+fz*.85+.17,h:true}]:
    [{x0:q.x-rh*K,x1:q.x+rh*K,y0:q.y,y1:q.y+1.42*K-ch,z0:q.z-rh*K,z1:q.z+rh*K,h:false},{x0:q.x-.2*K,x1:q.x+.2*K,y0:q.y+1.42*K-ch,y1:q.y+1.8*K-ch,z0:q.z-.2*K,z1:q.z+.2*K,h:true}];
  for(const b of parts2){const t=rayBox(o,d,b,maxT);if(t>=0&&(!best||t<best.t)){const hl=Math.hypot(d[0],d[2])||1,lat=Math.abs((d[0]*(q.z-o[2])-d[2]*(q.x-o[0]))/hl),hy=o[1]+d[1]*t;best={t,h:b.h,leg:!b.h&&(hy<q.y+(q.crouch?.42:.78)||lat>.24)}}}return best}
/* Pistols (not the Stubby), the Wasp-9 and the sniper rifles kick the viewmodel and settle back instead of moving the aim. */
const usesVisualOnlyRecoil=id=>(BASE(id)==='pis'&&id!=='shorty')||id==='smg2'||BASE(id)==='dmr';
/* Sniper rifles: a slow figure-8 drift while aiming (shots follow it, so the lens centre is always true) and a
   scope kick that snaps up and settles back to the same point instead of moving the aim. Local player only. */
const scopeSway=p=>{if(p!==me||!me||BASE(curW(me).id)!=='dmr'||adsK<=0)return[0,0];const k=adsK*adsK*(me.prone?.3:me.crouch?.6:1);return[Math.sin(T*.9)*.0032*k,Math.sin(T*1.8)*.0022*k]};
const scopeKick=()=>{if(!me||BASE(curW(me).id)!=='dmr')return 0;const c=curW(me),t=T-(c.visualKickAt??-9);if(t<0||t>.45)return 0;return WS(c).rec*.5*(t<.04?t/.04:(1-(t-.04)/.41)**2)};
function fire(p){const c=curW(p),W=WS(c);if(W.melee){if(c.cd>0||p.dead)return false;c.cd=1/W.rps;melee(p,true);return true}if(c.cd>0||c.rl>0||p.dead||(p===me&&(T<(p.sprintOut||0)||meleeT>0)))return false;if(c.mag<=0){reload(p);if(p===me)sfx('dry');return false}
  c.mag--;c.cd=1/W.rps;p.prot=0;const visualOnly=usesVisualOnlyRecoil(c.id),ads=p===me?adsK:(p.ai.tgt?1:0),moving=Math.hypot(p.vx,p.vz)>1,spr=lerp(W.hip,W.ads,ads)*(moving?1.5:1)*(p.ground?1:2)*(p.prone?.6:p.crouch?.8:1)+(p.bot?diffOf(p).aim*(1-p.ai.react*0):0)+(p===me&&!visualOnly?recoil*.4:0);
  if(W.akimbo&&p===me)akimboSide^=1;const o=eyeOf(p);let any=false,kill=false;if(W.proj)fireProj(p,W,o,spr);
  for(let k=0;k<(W.proj?0:W.pel);k++){const sw=scopeSway(p),yaw=p.yaw+sw[0]+(p.bot?p.ai.aimE[0]:0)+R(-spr,spr),pitch=p.pitch+sw[1]+(p.bot?p.ai.aimE[1]:0)+R(-spr,spr),d=dirOf(yaw,pitch),w=rayShot(o,d,200);let tB=w.t,who=null,hs=false,leg=false;const pierce=c.id==='snp2'||c.id==='dmr',thru=[];
    for(const q of players){if(q===p||q.dead||!foe(p,q))continue;const h=hitPlayer(o,d,q,pierce?w.t:tB);if(!h)continue;if(pierce)thru.push([h.t,q,h.h,h.leg]);else if(h.t<tB){tB=h.t;who=q;hs=h.h;leg=h.leg}}
    if(pierce&&thru.length){thru.sort((a,b)=>a[0]-b[0]);const lst=thru.pop();[tB,who,hs,leg]=lst}
    {const sk=rayStreaks(o,d,tB);if(sk){tB=sk.t;who=null;w.b=null;while(thru.length&&thru[thru.length-1][0]>tB)thru.pop();if(sk.h)damageHeli(sk.h,dmgAt(W,tB),p);else damageDrone(sk.dr,dmgAt(W,tB),p)}}
    for(const[t1,q1,hs1,leg1]of thru){const e1=[o[0]+d[0]*t1,o[1]+d[1]*t1,o[2]+d[2]*t1];if(q1.prot>T)continue;any=true;if(damage(q1,dmgAt(W,t1)*(hs1?W.hs:leg1?(W.limb||.85):1),p,hs1))kill=true;for(let i=0;i<4;i++)parts.push({x:e1[0],y:e1[1],z:e1[2],vx:R(-2,2),vy:R(0,3),vz:R(-2,2),t:.4,c:[.6,.05,.05],s:.12})}
    const end=[o[0]+d[0]*tB,o[1]+d[1]*tB,o[2]+d[2]*tB];if(w.gx)glassHits(w.gx,tB,d);/* glass rails in the way smash and let it through */
    if(k===0||W.pel<4){const mz=p===me?muzzleWorld(W.akimbo&&akimboSide):[o[0]+d[0]*.8,o[1]-.15+d[1]*.8,o[2]+d[2]*.8];tracers.push({a:mz,b:end,t:.06});recordShot(p,mz,end)}
    if(who&&who.prot>T){for(let i=0;i<3;i++)parts.push({x:end[0],y:end[1],z:end[2],vx:R(-1.5,1.5),vy:R(0,2),vz:R(-1.5,1.5),t:.3,c:[1.4,1.6,2],s:.08})}
    else if(who){const dmg=dmgAt(W,tB)*(hs?W.hs:leg?(W.limb||.85):1);any=true;if(damage(who,dmg,p,hs))kill=true;for(let i=0;i<4;i++)parts.push({x:end[0],y:end[1],z:end[2],vx:R(-2,2),vy:R(0,3),vz:R(-2,2),t:.4,c:[.6,.05,.05],s:.12})}
    else if(w.b){if(w.b.tur)damageTurret(w.b.tur,dmgAt(W,tB),p);decalHit(w.b,end);for(let i=0;i<3;i++)parts.push({x:end[0]-d[0]*.05,y:end[1]-d[1]*.05,z:end[2]-d[2]*.05,vx:R(-1.5,1.5),vy:R(.5,2.5),vz:R(-1.5,1.5),t:.5,c:[.55,.5,.42],s:.1})}}
  p.fireT=T;p.fireQ=!!(W.quiet||W.noflash);/* for third-person recoil and muzzle flash (d39_chars.js) */
  if(p===me){if(visualOnly)c.visualKickAt=T;else{const bk=W.bipod&&me.crouch?.4:me.prone?.75:1;recoil=Math.min(.12,recoil+W.rec*bk);me.pitch+=W.rec*bk*.55*(1-adsK*.35);me.yaw+=R(-W.rec,W.rec)*.25}flashT=W.quiet||W.noflash?0:.05;me.shotT=T;sfx(W.quiet?'qshot':'shot',c.id);if(any){hitT=.18;hitK=kill;sfx(kill?'kill':'hit')}}
  else{const d=Math.hypot(p.x-me.x,p.z-me.z);sfx('far',c.id,W.quiet?d*3:d,Math.atan2(p.x-me.x,p.z-me.z)-me.yaw);if(!W.quiet)p.lastShot=T}
  return true}
function damage(q,dmg,from,hs){if(q.dead)return false;if(q.prot>T&&from!==q)return false;if(from&&from!==q&&!STREAK_DMG)(q.hitBy||(q.hitBy=new Map())).set(from,T);
  if(NET.on&&NET.inMatch&&!NET.host){if(from===me)netSend({t:'h',v:q.nid,k:me.nid,d:Math.round(dmg),hs:hs?1:0,ml:KILL_MELEE?1:0});return false}
  q.hp-=dmg;q.lastHit=T;q.regenT=0;if(from&&from!==q){q.hitT=T;q.hitA=Math.atan2(from.x-q.x,from.z-q.z)}/* third-person flinch */if(q===me){dmgT=.5;if(from)dmgDir.push({a:Math.atan2(from.x-me.x,from.z-me.z),t:1.2});sfx('hurt')}
  if(q.bot&&!q.ai.tgt&&from)q.ai.alert=from;
  if(NET.on&&NET.host&&q.remote&&!q.isBot)netSend({t:'hp',i:q.nid,hp:Math.max(0,Math.round(q.hp)),f:from?from.nid:null});
  if(q.hp<=0){if(NET.on&&NET.host)netSend({t:'k',k:from?from.nid:null,v:q.nid,hs:hs?1:0,sk:STREAK_DMG||undefined,ml:KILL_MELEE?1:undefined});killFx(q,from,hs);return true}return false}
function killFx(q,from,hs){if(q===me&&from&&from!==me&&!STREAK_DMG)kcStart(from);q.dead=true;q.hp=0;q.killedBy=from&&from!==q?from.name:from?'yourself':'the bomb';q.respT=MODE.resp||(MODE===MODES.hp?4:3);q.d++;dropAmmo(q);if(from&&from!==q){from.k++;if(MODE===MODES.tdm)tScore[from.team]++;scoreKill(q,from,hs);if(!STREAK_DMG){from.ks=(from.ks||0)+1;nukeCheck(from)}if(hasPerk(from,'scav')&&from.w&&!from.dead){for(const w of from.w){const W=WS(w);if(!W||W.melee)continue;w.res=Math.min(W.res*2,w.res+Math.ceil(W.mag*1.5))}from.nades=Math.min((LETHALS[from.lethal]||{c:1}).c,(from.nades||0)+1);from.tacs=Math.min((TACTICALS[from.tac]||{c:1}).c,(from.tacs||0)+1);if(from===me)pop('+ SCAVENGER','#9fe06a')}}q.ks=0;q.sp=0;q.got={};q.mk=0;if(q===me){if(me.drone)endDrone(true);me.msl=null}pushFeed(from,q,hs);
  if(from===me){msg(hs?'HEADSHOT':'ELIMINATED','',1.1,true);hitK=true;hitT=.2}
  for(let i=0;i<14;i++)parts.push({x:q.x,y:q.y+1,z:q.z,vx:R(-3,3),vy:R(1,5),vz:R(-3,3),t:.8,c:[.5,.05,.05],s:.14})}
function reload(p){const c=curW(p),W=WS(c);if(W.melee||c.rl>0||c.mag>=W.mag||c.res<=0)return;c.rl=W.rl;if(p===me)sfx('reload')}
function tickWeapon(p,dt){const c=curW(p),W=WS(c);c.cd=Math.max(0,c.cd-dt);if(c.rl>0){c.rl-=dt;if(c.rl<=0){const n=Math.min(W.mag-c.mag,c.res);c.mag+=n;c.res-=n;c.rl=0}}}
function swapW(p,i){if(i===p.wi||p.dead||!p.w[i])return;curW(p).rl=0;p.wi=i;curW(p).cd=hasPerk(p,'fasthands')?.15:.35;if(p===me)sfx('swap')}
/* ================= Bots ================= */
function botThink(b,dt){const A=b.ai,D=diffOf(b);A.t-=dt;A.strT-=dt;
  if(A.t<=0){A.t=.18;let best=null,bd=1e9;const e=eyeOf(b);
    for(const o of players){if(o===b||o.dead||!foe(b,o)||o.prot>T||b.blindT>T)continue;const dx=o.x-b.x,dz=o.z-b.z,d=Math.hypot(dx,dz);if(d>70||A.perchGo&&d>12)continue;const ang=Math.abs(wrapA(Math.atan2(-dx,-dz)-b.yaw));
      if(ang>1.1&&d>8&&o!==A.alert)continue;if(!seeLos(e,[o.x,o.y+1.4,o.z]))continue;const sc=d+(o===A.tgt?-8:0);if(sc<bd){bd=sc;best=o}}
    if(best!==A.tgt){A.tgt=best;A.seeT=0;A.react=D.react*R(.8,1.25);A.aimE=[R(-.12,.12),R(-.06,.06)]}A.alert=null;
    if(A.tgt){b.wantAct=false;const t=A.tgt,dd=Math.hypot(t.x-b.x,t.z-b.z);if(dd>10&&dd<24&&A.seeT>1&&Math.hypot(t.vx,t.vz)<1.2&&Math.random()<diffOf(b).nade*(MODE===MODES.hp&&inHill(t,HILLS[hill.i])?.12:.04))botNade(b,t)}
    if(!A.tgt&&MODE.snd)sndBot(b,A);
    else if(!A.tgt&&MODE===MODES.hp&&b.obj){const h=HILLS[hill.i];if(A.hillI!==hill.i){A.hillI=hill.i;A.path=null}
      if(inHill(b,h)){if(!A.path||A.pi>=A.path.length){A.holdT=(A.holdT||0)-.18;if(A.holdT<=0){A.holdT=R(1.5,4);A.path=navToZone(b.x,b.z,h,b.y);A.pi=1;A.look=R(-3.14,3.14)}}}
      else if(!A.path||A.pi>=A.path.length){A.path=navToZone(b.x,b.z,h,b.y);A.pi=1}}
    if(!A.tgt&&!MODE.snd&&!(MODE===MODES.hp&&b.obj&&inHill(b,HILLS[hill.i]))&&(!A.path||A.pi>=A.path.length)&&b.y>2.5&&!A.upSet){A.upSet=1;A.upHold=T+R(3,7);A.look=Math.atan2(b.x,b.z)}if(b.y<1)A.upSet=0;if(b.y>2.5||!A.path||A.pi>=A.path.length)A.perchGo=0;
    if(!A.tgt&&!MODE.snd&&!(MODE===MODES.hp&&b.obj&&inHill(b,HILLS[hill.i]))&&(!A.path||A.pi>=A.path.length)&&T>=(A.upHold||0)&&(ROAMS.length||HILLS.length)&&Math.random()<(ROAMS.length?(b.perch?.9:.5):.35)){const L=ROAMS.length&&(b.perch||Math.random()<.6)?ROAMS:HILLS,z=L[Math.floor(Math.random()*L.length)];A.path=navToZone(b.x,b.z,z,b.y);A.pi=1;if(A.path&&L===ROAMS&&(z.y||0)>2.5&&b.perch){A.perchGo=1;A.tgt=null}}
    if(!A.tgt&&!MODE.snd&&!(MODE===MODES.hp&&b.obj&&inHill(b,HILLS[hill.i]))&&(!A.path||A.pi>=A.path.length)&&T>=(A.upHold||0)){const g=SPAWNS[Math.floor(Math.random()*SPAWNS.length)];A.path=navPath(b.x,b.z,g[0]+R(-3,3),g[1]+R(-3,3),b.y)||navPath(b.x,b.z,g[0],g[1],b.y);A.pi=1}}
  let mx=0,mz=0,sp=4.6;const t=A.tgt;
  if(t&&!t.dead){A.seeT+=dt;const dx=t.x-b.x,dz=t.z-b.z,d=Math.hypot(dx,dz),wantYaw=Math.atan2(-dx,-dz),e=eyeOf(b),wantP=Math.atan2(t.y+(t.prone?.3:t.crouch?.9:1.3)-e[1],d);
    b.yaw+=wrapA(wantYaw-b.yaw)*Math.min(1,dt*9);b.pitch+=(wantP-b.pitch)*Math.min(1,dt*9);A.aimE[0]*=Math.exp(-dt*2.2*D.acc);A.aimE[1]*=Math.exp(-dt*2.2*D.acc);
    if(A.strT<=0){A.strT=R(.5,1.4);A.strafe=Math.random()<.5?-1:1;b.crouch=Math.random()<.2&&d>15}
    const fx=-Math.sin(b.yaw),fz=-Math.cos(b.yaw),rx=Math.cos(b.yaw),rz=-Math.sin(b.yaw),W=wd(b);let fwd=d>W.range*.8?1:d<6?-.6:0;mx=fx*fwd+rx*A.strafe*.8;mz=fz*fwd+rz*A.strafe*.8;sp=b.crouch?2.4:3.6;
    if(curW(b).mag<=0)reload(b);
    if(A.seeT>A.react&&Math.abs(wrapA(wantYaw-b.yaw))<.18){if(W.auto||W.burst){if(Math.random()<D.burst*dt*8||A.burst>0){A.burst=A.burst>0?A.burst-dt:R(.2,.55);fire(b)}}else if(Math.random()<dt*2.2)fire(b)}
    if(A.seeT>1.5&&!losV(e,[t.x,t.y+1.4,t.z])){botNade(b,t);A.tgt=null;A.path=navPath(b.x,b.z,t.x,t.z,b.y,t.y);A.pi=1}}
  else{b.crouch=false;if(A.look!=null&&(!A.path||A.pi>=A.path.length)){b.yaw+=wrapA(A.look-b.yaw)*Math.min(1,dt*2.5)}if(A.path&&A.pi<A.path.length){const[px,pz,py]=A.path[A.pi],dx=px-b.x,dz=pz-b.z,d=Math.hypot(dx,dz),off=py!=null&&Math.abs(py-b.y)>.9;if(d<(off?.35:.9))A.pi++;else{mx=dx/d;mz=dz/d;b.yaw+=wrapA(Math.atan2(-mx,-mz)-b.yaw)*Math.min(1,dt*6);b.pitch*=.9}}
    if(curW(b).mag<WS(curW(b)).mag*.5)reload(b)}
  const mv=Math.hypot(b.x-A.lx,b.z-A.lz);A.lx=b.x;A.lz=b.z;if((mx||mz)&&mv<dt*.4){A.stuck+=dt;if(A.stuck>.8){A.path=null;A.pi=0;A.stuck=0;A.strafe*=-1}}else A.stuck=0;
  for(const n of nades){if(n.t>1.9)continue;const dx=b.x-n.x,dz=b.z-n.z,d=Math.hypot(dx,dz);if(d<5.5&&Math.abs(n.y-b.y)<3){b.wantAct=false;b.crouch=false;mx=dx/(d||1);mz=dz/(d||1);sp=5;A.path=null;break}}
  if(b.wantAct&&!A.tgt){mx=mz=0;b.crouch=true}
  const L=Math.hypot(mx,mz)||1;moveBody(b,dt,mx/L*(mx||mz?1:0),mz/L*(mx||mz?1:0),sp*WS(curW(b)).spd*(b.stunT>T?.45:1),false)}
/* ================= Match flow ================= */
let quickMatch=false,QP_MODE=null;/* QP_MODE: the mode Quick Play rolled (FFA when unset) */
function startMatch(quick=false){if(typeof SKC!=='undefined'&&SKC.rollSkin)SKC.rollSkin();/* random favourite skin for this match */quickMatch=quick;flashT=0;genMapOnce(S.map);navReady();clearDecals();nearReset();KC.buf=[];kcEnd();streakReset();MODE=quick?(MODES[QP_MODE]||MODES.ffa):(MODES[S.mode]||MODES.ffa);SCORE_LIM=MODE.lim;MATCH_LEN=MODE.len;tScore=[0,0];hill={i:0,t:HILL_T,own:-1,state:'neutral',contest:false,pt:0};
  players=[];me=mkPlayer('You',false,[.95,.7,.2],S.prim);me.prim=S.prim;me.team=0;players.push(me);const prims=PRIMS.slice().sort(()=>Math.random()-.5);
  const bots=quick?7:S.bots,mates=MODE.team?Math.floor(bots/2):0;
  for(let i=0;i<bots;i++){const b=mkPlayer(NAMES[i%NAMES.length],true,COLS[i%COLS.length],prims[i%prims.length]);b.prim=b.w[0].id;b.team=MODE.team?(i<mates?0:1):1;b.obj=i%4!==3;players.push(b)}
  if(MODE.team)for(const p of players)p.col=TEAMS[p.team].c;
  if(MODE.snd){matchT=MATCH_LEN;sndStart()}else for(const p of players)spawn(p,true);if(!MODE.snd)matchT=MATCH_LEN;for(const p of players){if(p.prot>T)p.prot-=T;if(p.meleeCd)p.meleeCd=0}T=0;parts=[];tracers=[];feed=[];nades=[];picks=[];renderFeed();state='play';$('menu').hidden=true;$('over').hidden=true;$('hud').hidden=false;setupHud();
  audio();preStart(quick)}
/* hardpoint scoring: one point a second for the team alone in the zone; rotates every minute */
function hillTick(dt){const h=HILLS[hill.i];hill.t-=dt;const inA=players.filter(p=>!p.dead&&inHill(p,h));const t0=inA.some(p=>p.team===0),t1=inA.some(p=>p.team===1);
  const prev=hill.state;hill.state=t0&&t1?'contested':t0?'ours':t1?'theirs':'neutral';
  if(prev!==hill.state){if(hill.state==='ours'&&inHill(me,h))pop('HARDPOINT SECURED','#4fa3ff');if(hill.state==='contested'&&inHill(me,h))pop('CONTESTED','#ffb02e')}
  if(hill.state==='ours'||hill.state==='theirs'){const tm=hill.state==='ours'?0:1;hill.pt+=dt;while(hill.pt>=1){hill.pt-=1;tScore[tm]++;for(const p of inA)if(p.team===tm)p.htime=(p.htime||0)+1;if(tm===me.team&&inHill(me,h)&&!me.dead&&tScore[tm]%5===0)pop('+50  HARDPOINT','#4fa3ff')}}else hill.pt=0;
  if(hill.t<=0){hill.i=(hill.i+1)%HILLS.length;hill.t=HILL_T;hill.pt=0;msg('HARDPOINT MOVED',HILLS[hill.i].n,2.2,true);sfx('swap')}else if(Math.abs(hill.t-10)<dt)msg('HARDPOINT MOVING IN 10','',1.6,true)}
/* Ashfall and Stackyard are now the three-lane rebuilds (v6); the menus, saved settings and online rooms keep the old names */
const MAP_ALIAS={ashfall:'ashfall6',yard:'yard6'};
/* menu backdrops are built lite (no detail pass, c9_detail.js DT_LITE): much quicker on big maps, and the menu doesn't need the
   detail. MAP_LITE = a map built that way; a match on it builds it again in full */
let MAP_LITE=null;
function genMapLite(id){DT_LITE=true;try{genMapOnce(id)}finally{DT_LITE=false}}
function genMapOnce(id){id=id||S.map||'ashfall';if(!window.__legacyMaps)id=MAP_ALIAS[id]||id;/* the parity tests replay movement on the old maps */if(MAPID!==id||(MAP_LITE===id&&!DT_LITE)){genMap(id);MAP_LITE=DT_LITE?id:null}}
function endMatch(){if(NET.on&&NET.host)netSend({t:'end',g:gameState()});state='over';document.exitPointerLock&&document.exitPointerLock();const L=players.slice().sort((a,b)=>(MODE.gun?(b.gg||0)-(a.gg||0):0)||b.k-a.k||a.d-b.d),pos=L.indexOf(me)+1;if(me.k>S.best){S.best=me.k;save()}
  if(NUKE_WIN){const won=MODE.team?NUKE_WIN.team===me.team:NUKE_WIN.by===me;$('oTitle').textContent=won?'VICTORY':'NUKED';$('oSub').textContent=`${NUKE_WIN.by===me?'You':NUKE_WIN.by.name} called in a tactical nuke`}else if(MODE.team){const w=tScore[0]>tScore[1]?0:tScore[1]>tScore[0]?1:-1;$('oTitle').textContent=w===0?'VICTORY':w===1?'DEFEAT':'DRAW';$('oSub').textContent=`${TEAMS[0].n} ${tScore[0]} – ${tScore[1]} ${TEAMS[1].n}${MODE.snd?' (rounds)':''}`}
  else if(!NUKE_WIN){$('oTitle').textContent=pos===1?'VICTORY':'MATCH OVER';$('oSub').textContent=MODE.gun&&(L[0].gg||0)>=GG.length?(pos===1?'You got a kill with every weapon.':`${L[0].name} finished the ladder. You reached ${Math.min(me.gg||0,GG.length-1)+1}/${GG.length}.`):pos===1?'You topped the lobby.':`You finished #${pos} of ${L.length}.`}
  const row=(p,i)=>`<tr class="${p===me?'me':''}"><td>${i+1}</td><td style="text-align:left;${MODE.team?'color:'+TEAMS[p.team].css:''}">${p.name}</td><td>${p.k} K</td><td>${p.d} D</td>${MODE.gun?`<td>${Math.min(p.gg||0,GG.length-1)+1}/${GG.length}</td>`:''}${MODE===MODES.hp?`<td>${p.htime||0}s</td>`:''}</tr>`;
  $('oTable').innerHTML='<table>'+(MODE.team?[0,1].map(t=>`<tr><td colspan="5" style="text-align:left;color:${TEAMS[t].css};padding-top:8px">${TEAMS[t].n} · ${tScore[t]}</td></tr>`+L.filter(p=>p.team===t).map(row).join('')).join(''):L.map(row).join(''))+'</table>';$('hud').hidden=true;$('over').hidden=false}
function pushFeed(k,v,hs){feed.unshift({w:STREAK_DMG||(k&&k!==v?WS(curW(k)).n.split(' ')[0]:''),k:k?k.name:'BOMB',v:v.name,hs,me:k===me||v===me,t:5,kc:k&&MODE.team?TEAMS[k.team].css:'',vc:MODE.team?TEAMS[v.team].css:''});feed=feed.slice(0,5);renderFeed()}
function renderFeed(){$('feed').innerHTML=feed.map(f=>`<div class="${f.me?'me':''}"><span style="color:${f.kc||'inherit'}">${f.k}</span> <em>${f.w||''}${f.hs?' · HEADSHOT':''}</em> <span style="color:${f.vc||'inherit'}">${f.v}</span></div>`).join('')}
let msgT=0;function msg(a,b,t,small){$('msg').textContent=a;$('msg').style.fontSize=small?'22px':'34px';$('sub').textContent=b||'';msgT=t}
/* ================= CoD-style extras: slide, melee, grenades, ammo drops, score popups ================= */
let nades=[],picks=[],pops=[],meleeT=0,shake=0;
function pop(txt,c){pops.unshift({txt,c:c||'#fff',t:1.6});pops=pops.slice(0,7)}
function startSlide(p,chain){const f=dirOf(p.yaw,0);p.slX=f[0];p.slZ=f[2];p.slideT=.9;p.slideV=Math.min(MAXHS,Math.max(9,Math.hypot(p.vx,p.vz)+(chain?1.6:2.2)));p.prone=false;p.vx=p.slX*p.slideV;p.vz=p.slZ*p.slideV;p.sprint=false;p.crouch=true;sfx('slide')}
function melee(p,knife){if(p.dead||(!knife&&p.meleeCd>T))return;const MW=knife?WEP[curW(p).id]||WEP.kn:null,reach=knife?(MW.reach||2.6):2.3,mdmg=knife?(MW.mdmg||150):150;p.prot=0;p.meleeCd=T+(knife?.9/(MW.rps||2):.8);if(p===me){meleeT=.35;sfx('swap')}const f=dirOf(p.yaw,0);
  for(const q of players){if(q===p||q.dead||!foe(p,q))continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<reach&&(dx*f[0]+dz*f[2])/Math.max(d,.01)>.55&&Math.abs(q.y-p.y)<1.2){KILL_MELEE=true;damage(q,mdmg,p,false);KILL_MELEE=false;if(p===me){hitT=.2;hitK=q.dead;sfx('hit')}break}}}
const SPAWN_PROT=2;
/* bot grenades: lob one at an enemy who just ducked behind cover, if no team-mate is near them */
function botNade(b,t){const A=b.ai,D=diffOf(b);if(!b.nades||(A.nadeT||0)>T||Math.random()>D.nade)return;A.nadeT=T+R(3,6);
  const dx=t.x-b.x,dz=t.z-b.z,d=Math.hypot(dx,dz);if(d<8||d>26)return;
  if(players.some(o=>o!==b&&!o.dead&&!foe(b,o)&&Math.hypot(o.x-t.x,o.z-t.z)<5))return;
  const yaw=Math.atan2(-dx,-dz),e=eyeOf(b);let bp=0,be=1e9;
  for(let pi=-.5;pi<=1.05;pi+=.05){const dd=dirOf(yaw,pi+.18),hz=Math.hypot(dd[0],dd[2])*15,vy=dd[1]*15+2,dy=e[1]-.2-(t.y+.15),tt=(vy+Math.sqrt(Math.max(0,vy*vy+32*dy)))/16,err=Math.abs(Math.min(tt,2.3)*hz-d);if(err<be){be=err;bp=pi}}
  if(be>2.5)return;const oy=b.yaw,op=b.pitch,ovx=b.vx,ovz=b.vz;b.yaw=yaw+R(-.04,.04);b.pitch=bp;b.vx=b.vz=0;throwNade(b);b.yaw=oy;b.pitch=op;b.vx=ovx;b.vz=ovz;A.nadeT=T+R(9,15)}
function throwNade(p){throwEquip(p,p.bot?'frag':(p.lethal||'frag'))}
function throwNadeOld(p){if(p.dead||!p.nades||p.nadeCd>T)return;p.nades--;p.prot=0;p.nadeCd=T+1;const e=eyeOf(p),d=dirOf(p.yaw,p.pitch+.18),v=15;const nn={x:e[0]+d[0]*.5,y:e[1]-.2,z:e[2]+d[2]*.5,vx:d[0]*v+p.vx*.5,vy:d[1]*v+2,vz:d[2]*v+p.vz*.5,t:2.3,from:p};nades.push(nn);if(NET.on&&(p===me||NET.host&&p.isBot))netSend({t:'n',i:p.nid,a:[nn.x,nn.y,nn.z,nn.vx,nn.vy,nn.vz].map(r2)});if(p===me)sfx('swap')}
function nadeTick(dt){for(const n of nades){n.t-=dt;if(!n.stuck){n.vy-=(n.kind==='knife'?4:n.kind==='bolt'?3:n.kind==='rocket'?0:16)*dt;const px=n.x,py=n.y,pz=n.z;for(const ax of['x','y','z']){const o=n[ax];n[ax]+=n['v'+ax]*dt;let hit=n.y<(GROUNDF?GROUNDF(n.x,n.z):0)+.08&&ax==='y';if(!hit)for(const b of COLL)if(n.x>b.x0&&n.x<b.x1&&n.y>b.y0&&n.y<b.y1&&n.z>b.z0&&n.z<b.z1&&!(b.gl!=null&&glassOpen(b,n.x,n.z))){hit=true;break}
      if(hit){n[ax]=o;const r=equipHit(n,ax);if(r==='done'){n.dead=1;break}if(r==='stop')break;n['v'+ax]*=-.38;if(ax==='y'){n.vx*=.7;n.vz*=.7}}}
      if(n.kind==='rocket'&&!n.dead){if(Math.random()<.9)parts.push({x:n.x,y:n.y,z:n.z,vx:R(-.4,.4),vy:R(0,.6),vz:R(-.4,.4),t:R(.4,.8),c:Math.random()<.3?[2,1.1,.4]:[.5,.48,.45],s:R(.12,.25)});if(rocketAir(n,px,py,pz)){explode(n);n.dead=1}}
      if((n.kind==='knife'||n.kind==='bolt'||n.kind==='rocket')&&!n.stuck&&!n.dead)for(const q of players){if(q.dead||q===n.from||!foe(n.from,q))continue;const sdx=n.x-px,sdz=n.z-pz,sl=sdx*sdx+sdz*sdz,st=sl>1e-8?cl(((q.x-px)*sdx+(q.z-pz)*sdz)/sl,0,1):1,hx=px+sdx*st,hz=pz+sdz*st,hy=py+(n.y-py)*st;if(Math.hypot(q.x-hx,q.z-hz)<(n.kind==='rocket'?.6:.5)&&hy>q.y&&hy<q.y+1.9){n.dead=1;n.x=hx;n.y=hy;n.z=hz;if(n.kind==='rocket'||n.exp){explode(n);break}const hs=hy>q.y+1.45;if(n.from===me||!NET.on||NET.host&&!n.remote){KILL_MELEE=n.kind==='knife';damage(q,n.kind==='bolt'?n.dmg*(hs?n.hsm:1):150,n.from,hs);KILL_MELEE=false}if(n.from===me){hitT=.2;hitK=q.dead;sfx('hit')}break}}}
    if(n.t<=0&&!n.dead){equipFuse(n);n.dead=1}}nades=nades.filter(n=>!n.dead)}
function explode(n){const c=[n.x,n.y+.3,n.z];if(n.y<4.5){const fy=floorAt(n.x,n.z,.05,n.y+.3);if(n.y-fy<.6)addDecal([n.x,fy+.004,n.z],[0,1,0],1)}for(let i=0;i<34;i++)parts.push({x:n.x,y:n.y+.3,z:n.z,vx:R(-7,7),vy:R(2,9),vz:R(-7,7),t:R(.5,.9),c:i%3?[.35,.32,.3]:[1.9,1.1,.4],s:R(.15,.35)});
  if(me){const d=Math.hypot(n.x-me.x,n.z-me.z);shake=Math.max(shake,cl(1-d/25,0,1)*.6);if(ac)sfx('boom',null,d,Math.atan2(n.x-me.x,n.z-me.z)-me.yaw)}
  for(const t of turrets)if(t.alive&&Math.hypot(t.x-n.x,t.z-n.z)<5)damageTurret(t,150,n.from);
  if(n.remote&&NET.host)return;
  for(const q of players){if(q.dead||(q!==n.from&&!foe(n.from,q)))continue;const d=Math.hypot(q.x-n.x,q.y+.9-n.y,q.z-n.z);const RM=n.small?(n.exp?5:3.5):7,R0=n.small?(n.exp?1.6:1.2):2.2,DM=n.small?(n.exp?130:110):150;if(d>RM)continue;if(!los(c,[q.x,q.y+1,q.z]))continue;const dm=d<R0?DM:DM*(1-(d-R0)/(RM-R0));if(damage(q,dm*(hasPerk(q,'flak')?.5:1),n.from,false)&&n.from===me&&q!==me)pop('GRENADE KILL','#ffb02e');if(n.from===me&&q!==me){hitT=.2;hitK=q.dead}}}
function dropAmmo(q){}
function pickTick(dt){for(const k of picks){k.t-=dt;if(!me||me.dead)continue;if(Math.hypot(k.x-me.x,k.z-me.z)<1.4&&Math.abs(k.y-me.y)<1.5){let got=false;for(const w of me.w){const W=WS(w);if(w.res<W.res){w.res=Math.min(W.res,w.res+Math.ceil(W.res*.5));got=true}}if(me.nades<(LETHALS[me.lethal]||{c:1}).c){me.nades++;got=true}if(got){k.t=0;pop('+ AMMO','#9fe06a');sfx('reload')}}}picks=picks.filter(k=>k.t>0)}
