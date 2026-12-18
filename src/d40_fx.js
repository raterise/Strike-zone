/* ================= Effects: impacts, hits, muzzle flashes, explosions =================
   Soft camera-facing puffs drawn in the particle pass (e_render.js partPass asks fxFill for them):
   - bullets hitting the world kick up a dust puff along the surface and a few sparks, with a tiny flash on impact
   - hitting a player gives a red mist (blue sparks if they're spawn protected); a kill gives a bigger burst
   - other players' shots get a muzzle flash and a wisp of smoke at the barrel (your own gun's flash is the viewmodel's)
   - grenades and rockets: a fireball, sparks and smoke that hangs for a few seconds
   Low graphics spawns fewer puffs; everything is capped so a firefight can't pile them up. Visual only. */
const FXC={dustL:[.66,.6,.52],dustD:[.3,.28,.26],spark:[6,3.6,1.3],flash:[7,4.8,2.1],mist:[1.5,.14,.11],shield:[1.6,2.6,3.6],fire:[6.5,2.7,.7],smoke:[.36,.35,.34]};
let FXP=[],fxLast=0;
const fxLo=()=>S.gfx==='low',fxMax=()=>fxLo()?160:420;
function fxAdd(k,x,y,z,vx,vy,vz,life,s0,s1,a0,g){if(FXP.length>=fxMax())FXP.shift();FXP.push({k,x,y,z,vx,vy,vz,t:0,L:life,s0,s1,a0,g:g||0,ang:Math.random()*6.28,sp:R(-2,2)})}
const fxN=n=>fxLo()?Math.ceil(n/2):n;

/* bullet into the world (also called for other players' shots online) */
{const dh=decalHit;decalHit=function(b,end){const r=dh.apply(this,arguments);if(!b||b.nd||!end)return r;
  let n=[0,1,0];try{if(b!=='ground')n=boxNormal(b,end)||n}catch(e){}
  const x=end[0]+n[0]*.04,y=end[1]+n[1]*.04,z=end[2]+n[2]*.04,dark=Math.random()<.35;
  for(let i=0;i<fxN(3);i++){const v=R(.6,2);fxAdd(dark?'dustD':'dustL',x,y,z,n[0]*v+R(-.35,.35),n[1]*v+R(.2,.8),n[2]*v+R(-.35,.35),R(.5,.9),.08,R(.45,.7),.75)}
  if(Math.random()<.75)for(let i=0;i<fxN(3);i++){const v=R(2.5,6);fxAdd('spark',x,y,z,n[0]*v+R(-2,2),n[1]*v+R(0,2.5),n[2]*v+R(-2,2),R(.12,.26),.035,.012,1,14)}
  fxAdd('flash',x,y,z,0,0,0,.06,.22,.06,1);return r}}

/* hits on players */
{const d0=damage;damage=function(q,dmg,from,hs){const live=q&&!q.dead&&dmg>0,prot=live&&q.prot>T&&from!==q,r=d0.apply(this,arguments);
  if(live&&from&&from!==q&&!STREAK_DMG){const hy=q.y+(hs?1.68:q.crouch?.85:1.2),dx=q.x-from.x,dz=q.z-from.z,dl=Math.hypot(dx,dz)||1,ux=dx/dl,uz=dz/dl;
    if(prot){for(let i=0;i<fxN(4);i++)fxAdd('shield',q.x-ux*.3,hy,q.z-uz*.3,-ux*R(1,3)+R(-1,1),R(0,2),-uz*R(1,3)+R(-1,1),R(.15,.3),.05,.02,1,6)}
    else{for(let i=0;i<fxN(hs?3:2);i++)fxAdd('mist',q.x+ux*.15,hy,q.z+uz*.15,ux*R(.6,1.6)+R(-.3,.3),R(-.1,.5),uz*R(.6,1.6)+R(-.3,.3),R(.3,.5),.08,R(.35,.55),.7,1.2)}}
  return r}}
{const kf=killFx;killFx=function(q,from,hs){const was=q&&!q.dead;kf.apply(this,arguments);if(!was||!from||from===q||STREAK_DMG)return;
  for(let i=0;i<fxN(5);i++)fxAdd('mist',q.x+R(-.2,.2),q.y+R(.8,1.5),q.z+R(-.2,.2),R(-1,1),R(0,1.2),R(-1,1),R(.5,.8),.12,R(.6,.9),.65,1.5)}}

/* explosions */
{const ex=explode;explode=function(n){const r=ex.apply(this,arguments);if(!n)return r;const y=n.y+.4;
  for(let i=0;i<fxN(7);i++)fxAdd('fire',n.x+R(-.4,.4),y+R(0,.5),n.z+R(-.4,.4),R(-2.5,2.5),R(1,4),R(-2.5,2.5),R(.25,.45),.4,R(1.4,2.2),1,-1)
  for(let i=0;i<fxN(10);i++)fxAdd('smoke',n.x+R(-.6,.6),y+R(0,.8),n.z+R(-.6,.6),R(-1.2,1.2),R(.6,1.8),R(-1.2,1.2),R(2.2,3.6),.6,R(2.4,3.4),.55,-.15)
  for(let i=0;i<fxN(14);i++)fxAdd('spark',n.x,y,n.z,R(-9,9),R(3,10),R(-9,9),R(.35,.7),.06,.02,1,14);return r}}

/* called from the particle pass each frame: move the puffs, spot new shots for muzzle flashes, and fill one buffer per colour */
function fxFill(put,pbGet,eye){const now=performance.now()/1000,dt=Math.min(.05,fxLast?now-fxLast:0);fxLast=now;
  if(state==='play'&&!paused)for(const t of tracers){if(t._fx)continue;t._fx=1;const a=t.a,dx=a[0]-eye[0],dy=a[1]-eye[1],dz=a[2]-eye[2];
    if(dx*dx+dy*dy+dz*dz<6.25)continue;/* your own barrel is right by the camera: the viewmodel draws that flash */
    const d=[t.b[0]-a[0],t.b[1]-a[1],t.b[2]-a[2]],L=Math.hypot(...d)||1;
    fxAdd('flash',a[0]+d[0]/L*.1,a[1]+d[1]/L*.1,a[2]+d[2]/L*.1,0,0,0,.055,.34,.18,1);if(!fxLo())fxAdd('smoke',a[0],a[1],a[2],d[0]/L*.5,.25,d[2]/L*.5,R(.5,.8),.08,.32,.22,-.1)}
  const B={},out=[];
  for(const p of FXP){p.t+=dt;if(p.t>=p.L)continue;p.vy-=p.g*dt;const drag=p.k==='spark'?1:Math.max(0,1-2.2*dt);p.vx*=drag;p.vz*=drag;if(p.k!=='spark')p.vy*=drag;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const k=p.t/p.L,s=p.s0+(p.s1-p.s0)*(p.k==='spark'||p.k==='flash'?k:1-(1-k)*(1-k)),al=p.a0*(p.k==='fire'?(1-k)*(1-k):p.k==='spark'?1-k*k:(1-k));
    const b=B[p.k]||(B[p.k]=pbGet('fx_'+p.k));put(b,p.x,p.y,p.z,s,Math.max(0,al),p.ang+p.sp*p.t)}
  FXP=FXP.filter(p=>p.t<p.L);
  for(const k of['smoke','dustD','dustL','mist','shield','fire','spark','flash'])if(B[k]&&B[k].n)out.push([B[k],FXC[k]]);
  return out}
/* a new map or match starts clean */
{const sm=startMatch;startMatch=function(){FXP=[];return sm.apply(this,arguments)}}
