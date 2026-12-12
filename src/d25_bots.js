/* ================= Bot brain v2 =================
   Replaces botThink and sndBot. Bots hear gunfire and footsteps, remember where they last saw someone and push or
   pre-aim that spot, share sightings with their team after a short call-out delay, back off to cover when hurt,
   walk smoothed paths while checking ahead, keep spacing from team-mates, and use the movement system by
   difficulty (sprint, slides, jump-shots, dodges). Modes: FFA/TDM bots hunt where the action is with a role each
   (rusher, flanker, anchor); Hardpoint keeps its zone play; S&D plays as a team (bomb escorts, a flanker, a lurker,
   site anchors who rotate, retakes, and a late-round hunt). */
const BOTK={
  easy:  {fov:1.0, near:5, hear:30,step:7, mem:4, call:1.4,turn:6, strafe:.55,still:.85,slide:.02,jump:.01,dash:.05,cover:.3, sprint:.5,stop:.1},
  normal:{fov:1.15,near:7, hear:45,step:10,mem:7, call:.9, turn:9, strafe:.8, still:.5, slide:.1, jump:.05,dash:.25,cover:.55,sprint:.8,stop:.35},
  hard:  {fov:1.3, near:9, hear:60,step:13,mem:10,call:.5, turn:14,strafe:1,  still:.3, slide:.3, jump:.22,dash:.6, cover:.5, sprint:1, stop:.7}};
const bkOf=b=>{diffOf(b);return BOTK[S.diff==='mixed'?(b.bdiff||'normal'):S.diff]||BOTK.normal};
const BOT_ROLES=['rush','flank','rush','anchor','flank'];
let BNZ=[],BINT=[[],[]],BUAV=[0,0],BSND={round:-1,sp:[null,null]};

/* ---------- noise and team intel ---------- */
function botNoise(p,r){if(!p||p.dead||!players.some(q=>q.bot))return;BNZ.push({p,x:p.x,y:p.y,z:p.z,t:T,r});if(BNZ.length>64)BNZ.splice(0,BNZ.length-64)}
{const f0=fire;fire=function(p){const ok=f0.apply(this,arguments);if(ok&&p){const W=WS(curW(p));botNoise(p,W.melee?5:W.quiet?12:60)}return ok}}
{const ps=playShots;playShots=function(sh){if(sh&&NET.host)for(const s of sh){const p=byNid(s[0]);if(p&&p.remote)botNoise(p,s[7]?12:60)}return ps.apply(this,arguments)}}
{const d0=damage;damage=function(q,dmg,from){const r=d0.apply(this,arguments);if(q&&q.bot&&!q.dead&&from&&from!==q&&q.ai){const A=q.ai;A.hurtT=T;if(!A.tgt)A.lk={p:from,x:from.x,y:from.y,z:from.z,t:T,L:from.L};intelAdd(q,from)}return r}}
function intelAdd(b,o){if(!MODE.team)return;const L=BINT[b.team],e={p:o,x:o.x,y:o.y,z:o.z,t:T,L:o.L,by:b},i=L.findIndex(q=>q.p===o);if(i>=0)L[i]=e;else L.push(e)}
/* freshest usable report: own sightings at once, team-mates' after the call-out delay */
function intelFor(b,K,maxAge){if(!MODE.team)return null;let best=null,bs=1e9;for(const e of BINT[b.team]){const o=e.p,age=T-e.t;if(o.dead||o.L!==e.L||!foe(b,o)||age>(maxAge||12)||(e.by!==b&&age<K.call))continue;
    const s=Math.hypot(e.x-b.x,e.z-b.z)+age*4;if(s<bs){bs=s;best=e}}return best}
function botIntelTick(){for(const tm of[0,1]){BINT[tm]=BINT[tm].filter(e=>T-e.t<14&&!e.p.dead);
    /* a team UAV reports every enemy without Ghost every two seconds */
    if(T>BUAV[tm]){BUAV[tm]=T+2;const b=players.find(p=>p.bot&&!p.dead&&p.team===tm);if(b&&uavFor(b))for(const o of players)if(!o.dead&&foe(b,o)&&!o.ghost)intelAdd(b,o)}}
  BNZ=BNZ.filter(n=>T-n.t<16)}

/* ---------- movement helpers ---------- */
function botWalkable(b,x,z,y){const y0=b.y,dx=x-b.x,dz=z-b.z,L=Math.hypot(dx,dz);if(L<.05)return true;const px=-dz/L*.3,pz=dx/L*.3;
  for(const o of[-1,1]){if(!los([b.x+px*o,y0+.5,b.z+pz*o],[x+px*o,y+.5,z+pz*o]))return false}if(!los([b.x,y0+1.5,b.z],[x,y+1.5,z]))return false;
  const n=Math.ceil(L/1.1);for(let i=1;i<n;i++){const t=i/n,fy=floorAt(b.x+dx*t,b.z+dz*t,.3,y0+(y-y0)*t+.45);if(Math.abs(fy-(y0+(y-y0)*t))>.4)return false}return true}
/* skip path nodes that can be walked to in a straight line */
function botSmooth(b,A){const P=A.path;if(!P||A.pi>=P.length-1)return;for(let k=Math.min(P.length-1,A.pi+6);k>A.pi;k--){const[x,z,y]=P[k],yy=y!=null?y:b.y;if(Math.abs(yy-b.y)>.45)continue;if(botWalkable(b,x,z,yy)){A.pi=k;return}}}
const BOT_SPREAD={intel:3.5,hunt:4,lk:1.5,inv:2.5,sweep:3,retake:0,push:3};
function botGo(b,A,x,z,y,why,re){const sp0=BOT_SPREAD[why];if(sp0){const a=(players.indexOf(b)*2.4)%6.283;x+=Math.sin(a)*sp0;z+=Math.cos(a)*sp0}const g=A.goal;if(!re&&g&&g.why===why&&Math.hypot(g.x-x,g.z-z)<(why==='esc'?4:2.5)&&A.path&&A.pi<A.path.length)return true;
  /* a goal height that has no nav layer there falls back to the nearest layer */
  if(A.failT>T-.6&&A.failK===why)return false;const p=navPath(b.x,b.z,x,z,b.y,y)||(y!=null?navPath(b.x,b.z,x,z,b.y):null)||navToZone(b.x,b.z,{x,z,w:5,d:5,y},b.y);if(!p){A.goal=null;A.failT=T;A.failK=why;return false}A.path=p;A.pi=1;A.goal={x,z,y,why};return true}
function botZone(b,A,h,why){if(A.goal&&A.goal.why===why&&A.path&&A.pi<A.path.length)return true;const p=navToZone(b.x,b.z,h,b.y);if(!p)return false;A.path=p;A.pi=1;const e=p[p.length-1];A.goal={x:e[0],z:e[1],y:e[2],why};return true}
const pathDone=A=>!A.path||A.pi>=A.path.length;
function botSlide(b,dx,dz){const L=Math.hypot(dx,dz)||1;b.slX=dx/L;b.slZ=dz/L;b.slideT=.75;b.slideV=Math.max(8.5,Math.hypot(b.vx,b.vz)+2);b.crouch=true;b.sprint=false;b.ai.trickT=T+R(2.5,4.5)}
/* a nearby spot the threat can't see, preferring ones away from it */
function botCover(b,th){const te=[th.x,th.y+1.5,th.z],bx=b.x,bz=b.z,ta=Math.atan2(th.x-bx,th.z-bz);let best=null,bs=1e9;
  for(const r of[2.5,4.5,6.5,9])for(let i=0;i<12;i++){const a=i/12*6.283,x=bx+Math.sin(a)*r,z=bz+Math.cos(a)*r,fy=floorAt(x,z,.3,b.y+.5);if(Math.abs(fy-b.y)>.5)continue;
    if(bodyInBox({x,y:fy,z},1.15,.33))continue;if(los(te,[x,fy+1.05,z])||los(te,[x,fy+.6,z]))continue;const toward=Math.cos(a-ta),s=r+toward*3;if(s<bs){bs=s;best={x,z,y:fy}}}return best}
function botSep(b){let sx=0,sz=0;for(const o of players){if(o===b||o.dead||foe(b,o))continue;const dx=b.x-o.x,dz=b.z-o.z,d=Math.hypot(dx,dz);if(d<2.4&&d>.01&&Math.abs(o.y-b.y)<1.5){sx+=dx/d*(2.4-d);sz+=dz/d*(2.4-d)}}return[sx,sz]}
function teamCentre(tm){let x=0,z=0,n=0;for(const p of players)if(!p.dead&&p.team===tm){x+=p.x;z+=p.z;n++}return n?{x:x/n,z:z/n}:{x:0,z:0}}

/* ---------- perception ---------- */
function botPerceive(b,A,K){const e=eyeOf(b);let best=null,bd=1e9;
  if(b.blindT<=T)for(const o of players){if(o===b||o.dead||!foe(b,o)||o.prot>T)continue;const dx=o.x-b.x,dz=o.z-b.z,d=Math.hypot(dx,dz);if(d>75||A.perchGo&&d>12)continue;
    const ang=Math.abs(wrapA(Math.atan2(-dx,-dz)-b.yaw));if(ang>K.fov&&d>K.near&&o!==A.alert&&!(A.lk&&A.lk.p===o&&T-A.lk.t<1))continue;
    if(!seeLos(e,[o.x,o.y+(o.prone?.35:o.crouch?.95:1.45),o.z]))continue;const sc=d+ang*5-(o===A.tgt?10:0)-(o===A.alert?6:0);if(sc<bd){bd=sc;best=o}}
  if(best){if(best!==A.tgt){A.tgt=best;A.seeT=0;const D=diffOf(b);A.react=D.react*R(.8,1.25)*(A.lk&&A.lk.p===best&&T-A.lk.t<3?.55:1);A.aimE=[R(-.12,.12),R(-.06,.06)]}
    A.lk={p:best,x:best.x,y:best.y,z:best.z,t:T,L:best.L};A.seenT=T;if(T>(A.callT||0)){A.callT=T+.5;intelAdd(b,best)}}
  else if(A.tgt){/* lost sight: remember where, and push or hold that angle */const t=A.tgt;if(!t.dead)A.lk={p:t,x:t.x,y:t.y,z:t.z,t:T,L:t.L,lost:1};else A.lk=null;
    if(!t.dead&&A.seeT>1.5)botNade(b,t);A.tgt=null;A.path=null;A.goal=null}
  A.alert=null;
  /* hearing: footsteps (Dead Silence makes you silent) and gunfire */
  if(!A.tgt){let h=null,hd=1e9;for(const o of players){if(o.dead||!foe(b,o)||o.silent||!o.ground)continue;const sp=Math.hypot(o.vx,o.vz);if(sp<3.3)continue;const d=Math.hypot(o.x-b.x,o.z-b.z),R0=K.step*(o.sprint?1.4:1);if(d<R0&&d<hd){hd=d;h=o}}
    if(h)A.inv={x:h.x,y:h.y,z:h.z,t:T,p:h,near:1};
    for(const n of BNZ){if(n.t<=(A.heardT||0)||!foe(b,n.p))continue;const d=Math.hypot(n.x-b.x,n.z-b.z);if(d<Math.min(n.r,K.hear)&&(!A.inv||T-A.inv.t>1||d<Math.hypot(A.inv.x-b.x,A.inv.z-b.z))){const j=d*.08;A.inv={x:n.x+R(-j,j),y:n.y,z:n.z+R(-j,j),t:n.t,p:n.p}}}
    A.heardT=T}}

/* ---------- the brain ---------- */
function botThink(b,dt){const A=b.ai,D=diffOf(b),K=bkOf(b);A.t-=dt;A.strT-=dt;if(!A.role)A.role=BOT_ROLES[players.indexOf(b)%BOT_ROLES.length];
  if(b.ground&&b.y<1)A.upSet=0;
  if(A.t<=0){A.t=.16+Math.random()*.04;A.lookP=null;A.sprint=false;A.crouchHold=false;botPerceive(b,A,K);
    const tgt=A.tgt;
    if(tgt){b.wantAct=false;const dd=Math.hypot(tgt.x-b.x,tgt.z-b.z);if(dd>10&&dd<24&&A.seeT>1&&Math.hypot(tgt.vx,tgt.vz)<1.2&&Math.random()<D.nade*(MODE===MODES.hp&&inHill(tgt,HILLS[hill.i])?.12:.04))botNade(b,tgt);
      /* hurt and losing the trade: back off to cover, reload, come back */
      if(!A.cover&&b.hp<55&&(tgt.hp>40||curW(b).mag<=0)&&T-(A.hurtT||-9)<.6&&T>(A.coverCd||0)){A.coverCd=T+5;if(Math.random()<K.cover){const c=botCover(b,tgt);if(c&&botGo(b,A,c.x,c.z,c.y,'cover',1)){A.cover={x:c.x,z:c.z,until:T+R(3,5),th:tgt}}}}
      else if(!A.cover&&curW(b).mag<=0&&dd>9&&T>(A.coverCd||0)&&Math.random()<K.cover){A.coverCd=T+4;const c=botCover(b,tgt);if(c&&botGo(b,A,c.x,c.z,c.y,'cover',1))A.cover={x:c.x,z:c.z,until:T+2.2,th:tgt}}}
    else botPlan(b,A,K);
    if(A.cover&&(T>A.cover.until||b.hp>88&&curW(b).rl<=0)){A.cover=null;if(A.goal&&A.goal.why==='cover'){A.path=null;A.goal=null}}
    if(!pathDone(A)&&!(A.goal&&A.goal.why==='cover'&&tgt))botSmooth(b,A);
    A.sep=botSep(b)}
  /* ---------- per-frame movement and shooting ---------- */
  let mx=0,mz=0,sp=4.6,jump=false;const t=A.tgt;b.sprint=false;
  if(b.slideT>0){b.slideT-=dt;b.slideV=Math.max(0,b.slideV-dt*7);mx=b.slX;mz=b.slZ;sp=b.slideV;if(b.slideT<=0)b.crouch=false}
  if(t&&!t.dead){A.seeT+=dt;const dx=t.x-b.x,dz=t.z-b.z,d=Math.hypot(dx,dz),wantYaw=Math.atan2(-dx,-dz),e=eyeOf(b),wantP=Math.atan2(t.y+(t.prone?.3:t.crouch?.9:1.3)-e[1],d),W=wd(b);
    b.yaw+=wrapA(wantYaw-b.yaw)*Math.min(1,dt*K.turn);b.pitch+=(wantP-b.pitch)*Math.min(1,dt*K.turn);A.aimE[0]*=Math.exp(-dt*2.2*D.acc);A.aimE[1]*=Math.exp(-dt*2.2*D.acc);
    if(!(b.slideT>0)){
      if(A.strT<=0){A.strT=R(.4,1.2);A.strafe=Math.random()<K.stop*.35?0:Math.random()<.5?-1:1;b.crouch=!A.cover&&Math.random()<.18&&d>15}
      const fx=-Math.sin(b.yaw),fz=-Math.cos(b.yaw),rx=Math.cos(b.yaw),rz=-Math.sin(b.yaw),want=W.range*(W.pel>1?.45:.7),weak=t.hp<45;
      let fwd=d>want||weak&&d>4?1:d<(W.pel>1?2.5:6)?-.6:0;
      if(A.cover&&!pathDone(A)){const[px,pz]=A.path[A.pi];const ddx=px-b.x,ddz=pz-b.z,dl=Math.hypot(ddx,ddz)||1;if(dl<.6)A.pi++;mx=ddx/dl;mz=ddz/dl;sp=4.4;b.crouch=false}
      else if(A.cover){mx=mz=0;b.crouch=true}
      else{mx=fx*fwd+rx*A.strafe*K.strafe;mz=fz*fwd+rz*A.strafe*K.strafe;sp=b.crouch?2.4:3.6;
        /* movement tricks, more of them on harder bots */
        if(b.ground&&T>(A.trickT||0)){const r=Math.random(),p=dt*2.5;
          if(fwd>0&&d>5&&d<16&&!b.crouch&&r<K.slide*p){botSlide(b,dx+rx*A.strafe*3,dz+rz*A.strafe*3)}
          else if(d<22&&r<K.jump*p){jump=true;A.trickT=T+R(1.4,3)}
          else if(T-(A.hurtT||-9)<.35&&r<K.dash*dt*8){A.dash={x:rx*(A.strafe||1),z:rz*(A.strafe||1),until:T+.2};A.trickT=T+R(1.5,3);A.strafe=-(A.strafe||1)}}}
      /* in a fight, drift away from a team-mate who's too close and strafe away from them */
      if(A.sep&&!A.cover){const sl=Math.hypot(A.sep[0],A.sep[1]);if(sl>.2){mx+=A.sep[0]*1.2;mz+=A.sep[1]*1.2;const side=A.sep[0]*Math.cos(b.yaw)-A.sep[1]*Math.sin(b.yaw);if(A.strafe&&Math.sign(side)!==A.strafe&&Math.abs(side)>.3)A.strafe=Math.sign(side)}}
      if(A.dash&&T<A.dash.until){mx=A.dash.x;mz=A.dash.z;sp=8.5}else A.dash=null}
    if(curW(b).mag<=0)reload(b);
    if(A.seeT>A.react&&Math.abs(wrapA(wantYaw-b.yaw))<.18){if(W.auto||W.burst){if(Math.random()<D.burst*dt*8||A.burst>0){A.burst=A.burst>0?A.burst-dt:R(.2,.55);fire(b);if(!(b.slideT>0)&&!A.dash)sp*=K.still}}else if(Math.random()<dt*2.2){fire(b);if(!(b.slideT>0))sp*=K.still}}}
  else if(!(b.slideT>0)){b.crouch=A.crouchHold;
    const look=A.lookP;let lookYaw=null;
    if(!pathDone(A)){const[px,pz,py]=A.path[A.pi],dx=px-b.x,dz=pz-b.z,d=Math.hypot(dx,dz),off=py!=null&&Math.abs(py-b.y)>.9;
      if(d<(off?.35:.9))A.pi++;else{mx=dx/d;mz=dz/d;if(!look){const q=A.path[Math.min(A.path.length-1,A.pi+3)];lookYaw=Math.atan2(-(q[0]-b.x),-(q[1]-b.z));if(Math.hypot(q[0]-b.x,q[1]-b.z)<1)lookYaw=Math.atan2(-mx,-mz)}}
      sp=A.sprint?6.6:b.crouch?2.4:4.6;b.sprint=A.sprint&&!b.crouch}
    else if(A.look!=null)lookYaw=A.look;
    if(look){const dx=look[0]-b.x,dz=look[2]-b.z,d=Math.hypot(dx,dz);if(d>.5){lookYaw=Math.atan2(-dx,-dz);b.pitch+=(Math.atan2(look[1]-eyeOf(b)[1],d)-b.pitch)*Math.min(1,dt*6)}}
    else b.pitch*=.9;
    if(lookYaw!=null)b.yaw+=wrapA(lookYaw-b.yaw)*Math.min(1,dt*(look?K.turn*.7:5));
    /* walking backwards or sideways while holding an angle is slower */
    if(mx||mz){const fa=Math.cos(Math.atan2(-mx,-mz)-b.yaw);if(fa<.3){sp=Math.min(sp,fa<-.3?3:3.8);b.sprint=false}}
    if(curW(b).mag<WS(curW(b)).mag*.5)reload(b)}
  /* spacing from team-mates, stuck recovery, grenade dodging */
  if(A.sep&&!t&&!b.wantAct&&!(b.slideT>0)){const sl=Math.hypot(A.sep[0],A.sep[1]);if(mx||mz){/* only the sideways part, so it never stalls progress along a narrow alley */const d0=A.sep[0]*mx+A.sep[1]*mz,px=A.sep[0]-mx*d0,pz=A.sep[1]-mz*d0;mx+=px*.6;mz+=pz*.6}else if(sl>.9){mx=A.sep[0];mz=A.sep[1];sp=2.4}}
  /* feelers: if the step ahead runs into something (a door jamb, a table corner), turn the step a little either way
     until it's clear, preferring the side the path bends toward. Stops bots grinding on corners. */
  if((mx||mz)&&b.ground&&!(b.slideT>0)){const ml=Math.hypot(mx,mz)||1,ux=mx/ml,uz=mz/ml,y0=b.y+.5,y1=b.y+1.6;
    if(blockedAt(b.x+ux*.5,b.z+uz*.5,.28,y0,y1)){let pref=1;if(!pathDone(A)){const q=A.path[Math.min(A.path.length-1,A.pi+1)];pref=(ux*(q[1]-b.z)-uz*(q[0]-b.x))>0?1:-1}
      feel:for(const ang of[.6,1.1,1.6])for(const sg of[pref,-pref]){const c=Math.cos(ang*sg),si=Math.sin(ang*sg),vx=ux*c-uz*si,vz=ux*si+uz*c;
        if(!blockedAt(b.x+vx*.5,b.z+vz*.5,.28,y0,y1)){mx=vx*ml;mz=vz*ml;break feel}}}}
  const mv=Math.hypot(b.x-A.lx,b.z-A.lz);A.lx=b.x;A.lz=b.z;if((mx||mz)&&mv<dt*.4){A.stuck+=dt;if(A.stuck>.5&&!A.unstuck&&b.ground){A.unstuck=1;jump=true}if(A.stuck>.9){A.path=null;A.pi=0;A.goal=null;A.stuck=0;A.unstuck=0;A.strafe=-(A.strafe||1);A.lk=A.lk&&A.lk.lost?null:A.lk}}else{A.stuck=0;A.unstuck=0}
  for(const n of nades){if(n.t>1.9)continue;const dx=b.x-n.x,dz=b.z-n.z,d=Math.hypot(dx,dz);if(d<5.5&&Math.abs(n.y-b.y)<3){b.wantAct=false;b.crouch=false;mx=dx/(d||1);mz=dz/(d||1);sp=5.5;A.path=null;A.goal=null;break}}
  if(b.wantAct&&!t){mx=mz=0;b.crouch=true}
  const L=Math.hypot(mx,mz)||1;moveBody(b,dt,mx/L*(mx||mz?1:0),mz/L*(mx||mz?1:0),sp*WS(curW(b)).spd*(b.stunT>T?.45:1),jump)}

/* ---------- what to do with no enemy in sight ---------- */
function botPlan(b,A,K){
  if(A.cover){A.crouchHold=true;if(A.lk)A.lookP=[A.lk.x,A.lk.y+1.3,A.lk.z];return}
  if(MODE.snd){if(sndBotUrgent(b,A,K))return}
  else if(MODE===MODES.hp&&b.obj&&inHill(b,HILLS[hill.i])){botHoldHill(b,A,K);return}
  /* chase or hold the last place we saw a target */
  const lk=A.lk;if(lk&&(lk.p.dead||lk.p.L!==lk.L||T-lk.t>K.mem))A.lk=null;
  if(A.lk){const d=Math.hypot(lk.x-b.x,lk.z-b.z);A.lookP=[lk.x,lk.y+1.35,lk.z];
    if(d<2.2||T-lk.t>K.mem*.75&&pathDone(A)){A.lk=null;A.inv=null;A.scanT=T+R(1,2);A.look=b.yaw+R(-2,2)}
    else if(!(MODE.snd&&b.snRole==='anchor'&&d>14)){if(botGo(b,A,lk.x,lk.z,lk.y,'lk'))return}else return}
  if(T<(A.scanT||0)){if(T>(A.scanN||0)){A.scanN=T+R(.5,1);A.look=b.yaw+R(-1.6,1.6)}return}
  /* investigate what we heard */
  if(A.inv&&T-A.inv.t<6){const v=A.inv,d=Math.hypot(v.x-b.x,v.z-b.z);A.lookP=[v.x,v.y+1.35,v.z];
    const go=MODE.snd?(b.snRole!=='anchor'||d<16):(A.role!=='anchor'||d<20||v.near);
    if(d<3){A.inv=null}else if(go&&botGo(b,A,v.x,v.z,v.y,'inv'))return;else if(!go)return}
  if(MODE.snd){sndBotPlan(b,A,K);return}
  if(MODE===MODES.hp&&b.obj){const h=HILLS[hill.i];if(A.hillI!==hill.i){A.hillI=hill.i;A.path=null;A.goal=null}A.sprint=true;if(botZone(b,A,h,'hill'))return}
  /* hunt: team intel first, then where the shooting is */
  const it=intelFor(b,K);if(it){const d=Math.hypot(it.x-b.x,it.z-b.z);A.lookP=d<30?[it.x,it.y+1.35,it.z]:null;
    if(A.role==='anchor'&&d>25){botHoldSpot(b,A,K,it);return}
    if(A.role==='flank'&&d>16&&(!A.goal||A.goal.why!=='flank'&&A.goal.why!=='intel')){const mx=(b.x+it.x)/2,mz=(b.z+it.z)/2,px=-(it.z-b.z)/d,pz=(it.x-b.x)/d,s=A.flankS||(A.flankS=Math.random()<.5?-1:1);
      for(const k of[s,-s])if(botGo(b,A,mx+px*k*11,mz+pz*k*11,null,'flank')){A.sprint=Math.random()<K.sprint;return}}
    if(A.goal&&A.goal.why==='flank'&&!pathDone(A)){A.sprint=Math.random()<K.sprint;return}
    if(botGo(b,A,it.x,it.z,it.y,'intel')){A.sprint=d>14&&Math.random()<K.sprint;return}}
  if(!pathDone(A)&&A.goal&&A.goal.why==='hunt'){A.sprint=A.sprintRoam;return}
  if(A.role==='anchor'&&T<(A.holdUntil||0)){if(T>(A.scanN||0)){A.scanN=T+R(1.2,2.5);A.look=A.holdYaw+R(-.7,.7)}return}
  const P=botHuntPoint(b);if(P&&botGo(b,A,P.x,P.z,P.y,'hunt',1)){A.sprintRoam=Math.random()<K.sprint;A.sprint=A.sprintRoam;if(A.role==='anchor'){A.holdUntil=T+R(4,9)+Math.hypot(P.x-b.x,P.z-b.z)/4;A.holdYaw=Math.atan2(-(P.ax-P.x),-(P.az-P.z))}}}

/* candidate spots: zones, roofs and spawns, scored by distance to recent enemy activity */
function botHuntPoint(b){/* on maps that mark overwatch spots, anchors and some others go and hold one near the fighting */
  const PR2=ROAMS.filter(h=>h.pull);if(PR2.length&&Math.random()<(b.ai.role==='anchor'?.7:.25)){let best=null,bs=1e9;const acts=[];for(const n of BNZ)if(foe(b,n.p))acts.push(n);
    for(const h of PR2){let da=40;for(const a of acts)da=Math.min(da,Math.hypot(a.x-h.x,a.z-h.z));const sc=da+Math.hypot(h.x-b.x,h.z-b.z)*.3-h.pull+R(0,20);if(sc<bs){bs=sc;best=h}}
    if(best&&Math.hypot(best.x-b.x,best.z-b.z)>6){const x=best.x+R(-best.w/3,best.w/3),z=best.z+R(-best.d/3,best.d/3),a0=acts[0];return{x,z,y:best.y,ax:a0?a0.x:x+R(-10,10),az:a0?a0.z:z+R(-10,10)}}}
  const C=[];for(const h of HILLS)C.push({x:h.x+R(-h.w/3,h.w/3),z:h.z+R(-h.d/3,h.d/3),y:h.y||0});for(const h of ROAMS)if(A_roof(b))C.push({x:h.x+R(-h.w/3,h.w/3),z:h.z+R(-h.d/3,h.d/3),y:h.y||0,pull:h.pull||0});
  for(const s of SPAWNS)C.push({x:s[0]+R(-3,3),z:s[1]+R(-3,3),y:null});if(!C.length)return null;
  const acts=[];for(const n of BNZ)if(foe(b,n.p)&&n.r>20)acts.push(n);const it=MODE.team?BINT[b.team]:[];for(const e of it)if(foe(b,e.p))acts.push(e);
  let best=null,bs=1e9;for(const c of C){const db=Math.hypot(c.x-b.x,c.z-b.z);if(db<8)continue;let da=60,ax=c.x+R(-10,10),az=c.z+R(-10,10);for(const a of acts){const d=Math.hypot(a.x-c.x,a.z-c.z);if(d<da){da=d;ax=a.x;az=a.z}}
    const s=da+db*.22+R(0,18)-(c.pull||0);/* pull: map-set draw of an overwatch spot (0 on live maps) */if(s<bs){bs=s;best={x:c.x,z:c.z,y:c.y,ax,az}}}return best}
function A_roof(b){return Math.random()<(b.ai.role==='anchor'?.6:.3)}
function botHoldSpot(b,A,K,it){if(pathDone(A)){if(T>(A.scanN||0)){A.scanN=T+R(1,2.2);A.look=Math.atan2(-(it.x-b.x),-(it.z-b.z))+R(-.5,.5)}}A.crouchHold=Math.random()<.3}
function botHoldHill(b,A,K){const h=HILLS[hill.i];if(pathDone(A)){A.holdT=(A.holdT||0)-.18;if(A.holdT<=0){A.holdT=R(1.5,4);const p=navToZone(b.x,b.z,h,b.y);if(p){A.path=p;A.pi=1;A.goal={x:p[p.length-1][0],z:p[p.length-1][1],why:'hz'}}
      const it=intelFor(b,bkOf(b),6);A.look=it?Math.atan2(-(it.x-b.x),-(it.z-b.z)):R(-3.14,3.14)}}
  else if(A.look!=null)A.lookP=null}

/* ================= Search & Destroy ================= */
function sndRoles(){BSND.round=snd.round;for(const tm of[0,1])BSND.sp[tm]=teamCentre(tm);
  for(const tm of[0,1]){const bots=players.filter(p=>p.bot&&p.team===tm);const atk=tm===snd.att;
    bots.forEach((b,i)=>{b.ai.lk=null;b.ai.inv=null;b.ai.cover=null;b.ai.goal=null;b.ai.flankDone=0;
      b.snRole=atk?['escort','flank','escort','lurk','escort'][i%5]:(bots.length>=4&&i===bots.length-1?'roam':'anchor');if(!atk&&b.snRole==='anchor')b.site=i%2})}}
const sndLate=()=>matchT<35;
/* jobs that beat chasing a sound: carrying and planting, defusing, picking up the bomb, clearing out before it blows */
function sndBotUrgent(b,A,K){if(snd.phase!=='live')return true;if(BSND.round!==snd.round)sndRoles();const B=snd.bomb,atk=b.team===snd.att;b.wantAct=false;
  if(atk){if(B.planted&&B.timer<9){const d=Math.hypot(b.x-B.x,b.z-B.z)||1;if(d<20&&(!A.goal||A.goal.why!=='flee'))botGo(b,A,B.x+(b.x-B.x)/d*24,B.z+(b.z-B.z)/d*24,null,'flee');A.sprint=true;return true}
    if(B.carrier===b){const st=SITES[snd.target];if(Math.hypot(b.x-st.x,b.z-st.z)<st.r-1&&Math.abs(b.y-(st.y||0))<1.4){A.path=null;A.goal=null;b.wantAct=true;A.look=null;return true}
      botGo(b,A,st.x,st.z,st.y,'site');A.sprint=sndLate()||!players.some(p=>!p.dead&&p.team===b.team&&p!==b&&Math.hypot(p.x-b.x,p.z-b.z)<9);return true}
    if(!B.carrier&&!B.planted){const near=alive(snd.att).filter(p=>p.bot).sort((p,q)=>Math.hypot(p.x-B.x,p.z-B.z)-Math.hypot(q.x-B.x,q.z-B.z))[0];if(near===b){botGo(b,A,B.x,B.z,B.y,'bomb');A.sprint=true;return true}}
    return false}
  if(B.planted){const def=alive(b.team).filter(p=>p.bot).sort((p,q)=>Math.hypot(p.x-B.x,p.z-B.z)-Math.hypot(q.x-B.x,q.z-B.z))[0];
    if(def===b){const d=Math.hypot(b.x-B.x,b.z-B.z);if(d<1.4){A.path=null;A.goal=null;b.wantAct=true;return true}
      /* defuse unless an attacker was seen near the bomb moments ago and there's time to clear first */
      const it=intelFor(b,K,3);if(it&&B.timer>DEFUSE_T+8&&Math.hypot(it.x-B.x,it.z-B.z)<12&&!A.lk){A.lk={p:it.p,x:it.x,y:it.y,z:it.z,t:it.t,L:it.L}}else{botGo(b,A,B.x,B.z,B.y,'defuse');A.sprint=d>10;A.lookP=[B.x,B.y+1,B.z];return true}}
    return false}
  return false}
function sndBotPlan(b,A,K){const B=snd.bomb,atk=b.team===snd.att,eSp=BSND.sp[1-b.team]||{x:0,z:0};
  const aA=alive(snd.att).length,aD=alive(1-snd.att).length;
  const hold=(x,z,r,y,face,why)=>{const inR=Math.hypot(b.x-x,b.z-z)<r+1.5;
    if(!inR||!A.goal||A.goal.why!==why){if(botZone(b,A,{x,z,w:r*1.4,d:r*1.4,y},why)){A.sprint=Math.hypot(b.x-x,b.z-z)>14&&Math.random()<K.sprint;return}}
    if(pathDone(A)){A.crouchHold=Math.random()<.4;if(T>(A.scanN||0)){A.scanN=T+R(1.2,3);A.look=face!=null?face+R(-.6,.6):R(-3.14,3.14)}
      A.holdT=(A.holdT||0)-.18;if(A.holdT<=0){A.holdT=R(5,9);A.goal=null}}};
  const faceTo=(x,z)=>Math.atan2(-(x-b.x),-(z-b.z));
  /* late round or few left: hunt with what we know */
  const hunt=!B.planted&&(atk?sndLate()||aD<=1:aA<=2&&matchT<60||aA===1);
  if(hunt){const it=intelFor(b,K,10);if(it&&botGo(b,A,it.x,it.z,it.y,'intel')){A.sprint=true;A.lookP=Math.hypot(it.x-b.x,it.z-b.z)<25?[it.x,it.y+1.35,it.z]:null;return}
    if(atk){const st=SITES[snd.target];hold(st.x,st.z,6,st.y,null,'push');A.sprint=true;return}
    if(!A.goal||A.goal.why!=='sweep'||pathDone(A)){const L=[...SITES.map(s=>({x:s.x,z:s.z,y:s.y})),{x:eSp.x,z:eSp.z,y:null},...HILLS.map(h=>({x:h.x,z:h.z,y:h.y}))];const c=L[Math.floor(Math.random()*L.length)];botGo(b,A,c.x+R(-4,4),c.z+R(-4,4),c.y,'sweep',1)}A.sprint=Math.random()<K.sprint;return}
  if(atk){const st=SITES[snd.target],other=SITES[1-snd.target];
    if(B.planted){/* post-plant: spread around the bomb watching it */const a=(players.indexOf(b)*2.4)%6.283;hold(B.x+Math.sin(a)*9,B.z+Math.cos(a)*9,3,B.y,faceTo(B.x,B.z),'post');if(pathDone(A))A.lookP=[B.x,B.y+1,B.z];return}
    const c=B.carrier;
    if(b.snRole==='escort'&&c&&!c.dead){/* stay a few metres ahead of the carrier towards the site */const dx=st.x-c.x,dz=st.z-c.z,d=Math.hypot(dx,dz)||1;if(d>9){const ix=players.indexOf(b),lat=((ix%3)-1)*4.5,ah=4+(ix%2)*4,ex=c.x+dx/d*ah+lat*dz/d,ez=c.z+dz/d*ah-lat*dx/d;if(botGo(b,A,ex,ez,null,'esc')){A.sprint=Math.hypot(ex-b.x,ez-b.z)>7;A.lookP=null;return}}
      hold(st.x,st.z,7,st.y,null,'siteh');return}
    if(b.snRole==='flank'&&!A.flankDone){const sx=BSND.sp[b.team],mx=(sx.x+st.x)/2,mz=(sx.z+st.z)/2,dx=st.x-sx.x,dz=st.z-sx.z,d=Math.hypot(dx,dz)||1,s=A.flankS||(A.flankS=Math.random()<.5?-1:1);
      if(!A.goal||A.goal.why!=='flank'){let ok=false;for(const k of[s,-s])if(botGo(b,A,mx-dz/d*k*14,mz+dx/d*k*14,null,'flank')){ok=true;break}if(!ok)A.flankDone=1}
      else if(pathDone(A))A.flankDone=1;A.sprint=Math.random()<K.sprint;return}
    if(b.snRole==='lurk'&&matchT>55){hold(other.x,other.z,9,other.y,faceTo(other.x,other.z),'lurk');return}
    hold(st.x,st.z,8,st.y,null,'siteh');return}
  /* defenders */
  if(B.planted){/* retake: converge on the bomb, watching it */hold(B.x,B.z,7,B.y,faceTo(B.x,B.z),'retake');A.sprint=Math.hypot(B.x-b.x,B.z-b.z)>12;return}
  /* rotate to a site where the attackers were just seen */
  const it=intelFor(b,K,6);if(it){const hot=SITES.findIndex(s=>Math.hypot(it.x-s.x,it.z-s.z)<20);if(hot>=0&&hot!==b.site&&b.snRole==='anchor'){const mates=alive(b.team).filter(p=>p.bot&&p.site===b.site&&p.snRole==='anchor');if(mates.length>1&&mates[0]!==b)b.site=hot}}
  if(b.snRole==='roam'){if(!A.goal||A.goal.why!=='mid'||pathDone(A)&&T>(A.holdUntil||0)){const s0=SITES[0],s1=SITES[1],cx=(s0.x+s1.x)/2,cz=(s0.z+s1.z)/2,k=R(.25,.55);if(botGo(b,A,cx+(eSp.x-cx)*k+R(-5,5),cz+(eSp.z-cz)*k+R(-5,5),null,'mid',1))A.holdUntil=T+R(6,12)}
    if(pathDone(A)&&T>(A.scanN||0)){A.scanN=T+R(1,2.5);A.look=faceTo(eSp.x,eSp.z)+R(-.8,.8)}return}
  const st=SITES[b.site||0],dx=eSp.x-st.x,dz=eSp.z-st.z,d=Math.hypot(dx,dz)||1,back=R(2,5),side=R(-4,4);
  /* anchors sit just behind the site and watch the way the attackers come from */
  if(!A.goal||A.goal.why!=='anchor'||A.anchorSite!==b.site){A.anchorSite=b.site;botZone(b,A,{x:st.x-dx/d*back+dz/d*side,z:st.z-dz/d*back-dx/d*side,w:3,d:3,y:st.y},'anchor')}
  if(pathDone(A)){A.crouchHold=b.ai.role!=='rush';if(T>(A.scanN||0)){A.scanN=T+R(1.5,3.5);A.look=faceTo(st.x+dx/d*10,st.z+dz/d*10)+R(-.7,.7)}}}

/* reset shared state each match */
{const sm=startMatch;startMatch=function(){BNZ=[];BINT=[[],[]];BUAV=[0,0];BSND={round:-1,sp:[null,null]};return sm.apply(this,arguments)}}
{const so=typeof startOnline==='function'?startOnline:null;if(so)startOnline=function(){BNZ=[];BINT=[[],[]];BUAV=[0,0];BSND={round:-1,sp:[null,null]};return so.apply(this,arguments)}}
{const bt=botThink;let last=-1;botThink=function(b,dt){if(T!==last){last=T;botIntelTick()}return bt(b,dt)}}
