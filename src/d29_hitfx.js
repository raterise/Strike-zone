/* ================= Hit feedback =================
   Easier to tell when you've hit someone:
   - the hitmarker is bigger, pops when it lands and is coloured: white for a hit, gold for a headshot, red for a kill
   - damage numbers float up beside where you hit them (off to one side, so they never sit on the crosshair) (white / gold headshot / red kill); hits that land close together
     on the same player add up into one number, so a shotgun blast reads as one total (setting: Damage numbers)
   - the player you hit flashes bright for a moment */
const HITFX={nums:[],hs:false,pop:0};
{const d0=damage;damage=function(q,dmg,from,hs){const mine=from===me&&q&&q!==me&&!q.dead&&dmg>0,hp0=q?q.hp:0;const r=d0.apply(this,arguments);
  if(mine&&(q.dead||q.hp<hp0||NET.on&&!NET.host)){const dealt=Math.round(NET.on&&!NET.host?dmg:Math.max(0,Math.min(hp0,dmg)));q.meHitT=T;HITFX.hs=!!hs;HITFX.pop=performance.now();
    let n=HITFX.nums.find(o=>o.q===q&&o.t<.35);if(!n){n={q,v:0,hs:false,kill:false,t:0,ox:R(30,44)*(Math.random()<.5?-1:1)};HITFX.nums.push(n);if(HITFX.nums.length>12)HITFX.nums.shift()}
    n.v+=dealt;n.hs=n.hs||!!hs;n.kill=n.kill||!!q.dead;n.t=0;n.x=q.x;n.z=q.z;n.y=q.y+(hs?1.75:1.25)}
  return r}}
/* a kill on the network arrives as a kill message rather than damage */
{const kf=killFx;killFx=function(q,from,hs){kf.apply(this,arguments);if(from===me&&q!==me){q.meHitT=T;const n=HITFX.nums.find(o=>o.q===q&&o.t<.5);if(n){n.kill=true;n.hs=n.hs||!!hs;n.t=0}}}}
{const dc=drawChar;drawChar=function(p){const f=T-(p.meHitT??-9);if(f>=0&&f<.08&&!p.dead&&!thermalPass){gl.uniform1f(U.uEm,.55);dc.apply(this,arguments);gl.uniform1f(U.uEm,0);return}return dc.apply(this,arguments)}}
{const hd=hud;hud=function(){const r=hd.apply(this,arguments);const hm=$('hitm');if(!hm)return r;const k=!!hitK,on=hitT>0;
  hm.classList.toggle('hs',on&&!k&&HITFX.hs);const age=(performance.now()-HITFX.pop)/1000,pop=on?Math.max(0,1-age/.12):0;hm.style.transform=`scale(${(1+pop*.45)*(k?1.25:1)})`;return r}}
{const ov=overlay;overlay=function(){const r=ov.apply(this,arguments);const dt=1/60;for(const n of HITFX.nums)n.t+=dt;HITFX.nums=HITFX.nums.filter(n=>n.t<1);
  if(S.dmgNums===0||S.dmgNums===false||state!=='play'||!VP||KC.on||(ES&&ES.on))return r;const dp=devicePixelRatio||1;ox.save();ox.textAlign='center';ox.textBaseline='middle';ox.lineJoin='round';
  for(const n of HITFX.nums){const s=project([n.x,n.y,n.z]);if(!s)continue;const a=n.t<.6?1:1-(n.t-.6)/.4,rise=n.t*34*dp,sc=n.t<.08?1.35-n.t/.08*.35:1,fs=(n.kill?23:n.hs?21:18)*dp*sc;
    ox.globalAlpha=Math.max(0,a);ox.font=`700 ${fs}px Rajdhani,sans-serif`;ox.lineWidth=3.5*dp;ox.strokeStyle='rgba(0,0,0,.85)';const x=s[0]+n.ox*dp,y=s[1]-22*dp-rise;
    ox.strokeText(String(n.v),x,y);ox.fillStyle=n.kill?'#ff5a46':n.hs?'#ffd23a':'#ffffff';ox.fillText(String(n.v),x,y)}
  ox.restore();return r}}
