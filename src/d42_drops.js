/* ================= Weapon drops =================
   When a player dies, the gun in their hands drops to the floor and anyone can swap it for the one they're holding
   (the use key, E by default). One dropped gun per player at most: it stays until that player dies again, when their new
   gun replaces it. Picking one up leaves your old gun in its place (still counted as theirs).
   Online, the host decides: it places each drop and confirms each swap, so everyone sees the same guns in the same spots.
   Off in Gunfight and Gun Game (fixed loadouts). */
const DROPS=new Map();let dropLastT=0,dropRound=null,dropActWas=false,dropReqT=-9;
const dropsOn=()=>typeof MODE!=='undefined'&&!MODE.gf&&!MODE.gun&&state==='play';
const dropAuth=()=>!(NET.on&&NET.inMatch)||NET.host;
const dropKey=q=>q.nid!=null?'n'+q.nid:'p'+players.indexOf(q);
const dropName=id=>{const n=(WEP[id]&&WEP[id].n)||id;return n.replace(/^[A-Z0-9-]+ /,s=>s).toUpperCase()};
/* where a dead player's gun comes to rest: a little in front of them, on the floor */
function dropSpot(q){const f=dirOf(q.yaw||0,0),x=q.x+f[0]*.75,z=q.z+f[2]*.75,y=floorAt(x,z,.25,(q.y||0)+.6);return[x,y,z]}
function dropOf(q){return DROPS.get(dropKey(q))}
function dropSet(m){DROPS.set(m.o,{key:m.o,w:{id:m.id,att:attFromCode(m.ac),mag:m.mg,res:m.rs},x:m.x,y:m.y,z:m.z,yaw:m.yw,born:T})}
/* a death: the authority places the drop (replacing that player's last one) and tells everyone */
{const _k=killFx;killFx=function(q,from,hs){const r=_k.apply(this,arguments);try{if(dropsOn()&&dropAuth()&&q&&q.w){const c=curW(q);
    if(c&&WEP[c.id]&&!WS(c).melee&&!WEP[c.id].streak){const[x,y,z]=dropSpot(q),m={t:'wd',o:dropKey(q),id:c.id,ac:attCode(c),mg:Math.max(0,c.mag|0),rs:Math.max(0,c.res|0),x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),yw:+((q.yaw||0)+(Math.random()-.5)*.8).toFixed(2)};
      dropSet(m);if(NET.on&&NET.host&&NET.inMatch)netSend(m)}}}catch(e){console.warn('weapon drop',e)}return r}}
/* a swap: the picker gets the drop's gun, the drop gets the picker's old one */
function dropSwap(p,key,give){const d=DROPS.get(key);if(!d)return null;const c=curW(p),old={id:c.id,att:Object.assign({},c.att||{}),mag:c.mag|0,res:c.res|0};
  const nw=mkWepL(give.id,give.att||{},p.perks||[]);nw.mag=give.mag;nw.res=give.res;p.w[p.wi]=nw;d.w=old;d.born=T;return old}
function dropApply(m){/* host's confirmation, on every client */const d=DROPS.get(m.o);if(!d)return;const p=byNid(m.by);
  if(p===me)dropSwap(me,m.o,{id:m.gid,att:attFromCode(m.gac),mag:m.gmg,res:m.grs});else{d.w={id:m.pid,att:attFromCode(m.pac),mag:m.pmg,res:m.prs};d.born=T}if(p&&p!==me&&p.w&&p.w[0])p.w[0].id=m.gid}
function dropReq(m){/* host: a client asks to swap; only if the drop still holds the gun they saw */const d=DROPS.get(m.o),p=byNid(m.by);if(!d||!p||p.dead||d.w.id!==m.want)return;
  if(Math.hypot(p.x-d.x,p.z-d.z)>2.6)return;const give=d.w;d.w={id:m.id,att:attFromCode(m.ac),mag:m.mg,res:m.rs};d.born=T;
  netSend({t:'wp',o:m.o,by:m.by,gid:give.id,gac:attCode(give),gmg:give.mag,grs:give.res,pid:m.id,pac:m.ac,pmg:m.mg,prs:m.rs})}
function dropNear(){if(!me||me.dead||me.drone||me.msl)return null;let best=null,bd=1.8;for(const d of DROPS.values()){if(T-d.born<.6&&d.anim!==false)continue;const h=Math.hypot(me.x-d.x,me.z-d.z);if(h<bd&&Math.abs(me.y-d.y)<1.6){bd=h;best=d}}return best}
/* the use key is shared with planting/defusing and care packages: only a pickup when none of those apply */
function dropBusy(){if(typeof crateNear==='function'&&crateNear())return true;if(MODE.snd&&snd.bomb){const B=snd.bomb;if(B.carrier===me&&SITES.some(s=>Math.hypot(me.x-s.x,me.z-s.z)<s.r))return true;if(B.planted&&Math.hypot(me.x-B.x,me.z-B.z)<1.7)return true}return false}
function dropTick(){/* matches (the clock starts again) and Search & Destroy rounds start fresh */const rd=MODE.snd&&typeof snd!=='undefined'?snd.round:null;if(T<dropLastT-.5||rd!==dropRound){DROPS.clear();dropRound=rd}dropLastT=T;if(!dropsOn()){dropActWas=false;return}
  const act=K('act');if(act&&!dropActWas){const d=dropNear();if(d&&!dropBusy()&&T-dropReqT>.4){dropReqT=T;const c=curW(me);
      if(dropAuth()){const old=dropSwap(me,d.key,d.w);if(old&&NET.on&&NET.host&&NET.inMatch)netSend({t:'wp',o:d.key,by:me.nid,gid:me.w[me.wi].id,gac:attCode(me.w[me.wi]),gmg:me.w[me.wi].mag,grs:me.w[me.wi].res,pid:old.id,pac:attCode(old),pmg:old.mag,prs:old.res});sfx('swap')}
      else{netSend({t:'wr',o:d.key,by:me.nid,want:d.w.id,id:c.id,ac:attCode(c),mg:c.mag|0,rs:c.res|0});sfx('swap')}}}
  dropActWas=act}
{const _sh=streakHint;streakHint=function(){const h=_sh();if(h||!dropsOn())return h;const d=dropNear();return d&&!dropBusy()?`${keyName(B('act'))} · SWAP FOR ${dropName(d.w.id)}`:''}}
/* drawing: each drop lies on its side on the floor; a fresh one is left to the dying player's tumble for a moment */
function dropMatrix(d){const c=Math.cos(d.yaw),s=Math.sin(d.yaw),lift=typeof SKC!=='undefined'&&SKC.on&&SKC.gunLift?SKC.gunLift(d.w):.06;/* lowest point of the gun on the floor */return new Float32Array([0,1,0,0,-c,0,s,0,s,0,c,0,d.x,d.y+lift,d.z,1])}
{const _wp=worldPass;worldPass=function(){_wp.apply(this,arguments);if(!DROPS.size||state!=='play')return;try{for(const d of DROPS.values()){
    if(d.anim!==false&&T-d.born<.7&&typeof SKC!=='undefined'&&SKC.on&&SKC.dropAnimating&&SKC.dropAnimating(d.key))continue;
    if(typeof SKC!=='undefined'&&SKC.on&&SKC.drawGunAt)SKC.drawGunAt(d.w,dropMatrix(d));else{const M=dropMatrix(d);gl.uniformMatrix4fv(U.uM,false,M);gl.uniform3fv(U.uTint,[1,1,1]);draw(gunMeshFor(d.w));const mm=magMeshFor(d.w);if(mm)draw(mm);drawAtts(d.w,M)}}}catch(e){console.warn('drops draw',e)}}}
{const _r=render;render=function(){try{dropTick()}catch(e){}return _r.apply(this,arguments)}}
