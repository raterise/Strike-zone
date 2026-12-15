/* ======== Placing scorestreaks: a hologram you move by aiming, then place ========
   Sentry turret, SAM turret and care package: press the streak button and a hologram follows where you look (cyan = it fits,
   red = no room). Press the streak button again, or fire (click / RT), to place it. Aim (right-click / LT) cancels.
   Bombing run on a controller: left stick moves the target, right stick or LB/RB turns the flight path, A or RT calls it in, B or LT cancels. */
const PLACE_IDS=['tur','sam','care'];
function placeStart(id,consume){me.placing={id,consume,x:me.x,y:me.y,z:me.z,ok:false,t0:T};mouse.l=false;mouse.r=false;placeHint();sfx&&sfx('swap')}
function placeCancel(){if(!me||!me.placing)return;me.placing=null;placeHint()}
function placeConfirm(){const P=me&&me.placing;if(!P)return;placeAim();if(!P.ok){pop(P.id==='care'?'NO SPOT FOR A DROP':'NO ROOM THERE','#ff6b5a');sfx&&sfx('kswarn');return}
  me.placing=null;placeHint();P.consume();if(P.id==='care')callCare(me,P.x,P.z,null,null,true);else placeTurret(me,P.x,P.y,P.z,me.yaw,null,true,P.id)}
/* where the hologram goes: where you're looking, a few metres out for turrets, further for a drop */
function placeAim(){const P=me.placing;if(!P)return;const care=P.id==='care',maxD=care?40:5.5,o=eyeOf(me),d=dirOf(me.yaw,Math.min(me.pitch,.25)),w=rayWorld(o,d,maxD);
  let t=Math.min(w.t,maxD);if(w.b&&w.b!=='ground')t=Math.max(0,t-.7);let x=o[0]+d[0]*t,z=o[2]+d[2]*t;
  if(!care){const hz=Math.hypot(x-me.x,z-me.z);if(hz<1.4){const f=dirOf(me.yaw,0);x=me.x+f[0]*1.6;z=me.z+f[2]*1.6}}
  x=cl(x,-MAP+2,MAP-2);z=cl(z,-MAP+2,MAP-2);
  if(care){const y=floorAt(x,z,.6,40);P.x=x;P.z=z;P.y=y;P.ok=!blockedAt(x,z,.6,y+.2,y+1.2);return}
  const y=floorAt(x,z,.4,Math.max(me.y,o[1]+d[1]*t)+.5);P.x=x;P.y=y;P.z=z;
  P.ok=Math.abs(y-me.y)<2.6&&!blockedAt(x,z,.5,y+.3,y+1.4)&&!(typeof TRAIN!=='undefined'&&TRAIN&&y<-1&&Math.abs(z-TRAIN.z)<2.2)}
/* the prompt under the crosshair while placing */
function placeHint(){let el=$('placeHint');if(!el){el=document.createElement('div');el.id='placeHint';document.body.appendChild(el)}
  const P=me&&me.placing;el.hidden=!P;if(!P)return;const n={tur:'SENTRY TURRET',sam:'SAM TURRET',care:'CARE PACKAGE'}[P.id];
  el.innerHTML=`<b>${n}</b>`+(PAD.on?`<span><i class="kpl">RT</i>Place</span><span><i class="kpl">LT</i>Cancel</span>`:`<span><i class="kc">CLICK</i>Place</span><span><i class="kc">RIGHT-CLICK</i>Cancel</span>`)}
{const st=document.createElement('style');st.textContent='#placeHint{position:fixed;left:50%;top:62%;transform:translateX(-50%);z-index:8;display:flex;gap:18px;align-items:center;padding:8px 16px;background:rgba(7,11,16,.72);font:600 13px Inter,Arial,sans-serif;color:#d9e6ef;letter-spacing:.5px;pointer-events:none}#placeHint[hidden]{display:none}#placeHint b{color:#4fd6e8;letter-spacing:2px;font-size:12px}#placeHint span{display:flex;align-items:center}';document.head.appendChild(st)}

/* the streak button: starts placing, or places if you're already holding that one */
{const _act=activate;activate=function(p,id,consume){
  if(p===me&&PLACE_IDS.includes(id)&&state==='play'&&!me.dead){
    if(me.placing&&me.placing.id===id){placeConfirm();return true}
    if(empd(me)){pop('SYSTEMS DOWN · ENEMY EMP','#ff6b5a');return false}if(me.drone||me.msl||bmapOpen)return false;
    if(MODE.snd&&snd.phase!=='live'){pop('WAIT FOR THE ROUND TO START','#ff6b5a');return false}
    placeStart(id,consume);return true}
  if(p===me&&me.placing)placeCancel();return _act.apply(this,arguments)}}
/* mouse: click places, right-click cancels, and neither shoots or aims while placing */
addEventListener('mousedown',e=>{if(!me||!me.placing||state!=='play'||paused)return;e.stopImmediatePropagation();e.preventDefault();if(e.button===0)placeConfirm();else if(e.button===2)placeCancel()},true);
addEventListener('mouseup',e=>{if(me&&me.placing){mouse.l=false;mouse.r=false}},true);
/* each frame: follow the aim; dying, a kill cam or the end of the match drops it */
{const _up=update;update=function(dt){_up(dt);if(!me||!me.placing)return;if(me.dead||state!=='play'||me.drone||me.msl){placeCancel();return}mouse.l=false;mouse.r=false;placeAim()}}
{const _sm=startMatch;startMatch=function(){if(me)me.placing=null;placeHint();return _sm.apply(this,arguments)}}

/* the hologram: the turret (or a crate and a beam) drawn as glowing light, with a ring on the ground */
function placeDraw(){const P=me&&me.placing;if(!P||state!=='play')return;const pu=.85+.15*Math.sin(performance.now()/140),c=P.ok?[.9*pu,3.4*pu,4.2*pu]:[4.4*pu,.7*pu,.5*pu];
  gl.enable(gl.BLEND);gl.blendColor(0,0,0,.55);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);gl.depthMask(false);gl.uniform1f(U.uEm,1);gl.uniform3fv(U.uTint,c);
  if(P.id==='care'){gl.uniformMatrix4fv(U.uM,false,modelM(P.x,P.y+.5,P.z,me.yaw,0,.9));draw(M.cube);
    for(let k=0;k<10;k++){gl.uniformMatrix4fv(U.uM,false,modelM(P.x,P.y+1.4+k*1.6,P.z,T*2,0,.12));draw(M.cube)}}
  else{gl.uniformMatrix4fv(U.uM,false,modelM(P.x,P.y,P.z,0,0));draw(M.turBase);gl.uniformMatrix4fv(U.uM,false,modelM(P.x,P.y+1.15,P.z,me.yaw,P.id==='sam'?.5:0));draw(P.id==='sam'&&typeof SAM_M!=='undefined'&&SAM_M?SAM_M:M.turGun)}
  const r=P.id==='care'?1.1:.75;for(let k=0;k<16;k++){const a=k/16*6.2832+T*.6;gl.uniformMatrix4fv(U.uM,false,modelM(P.x+Math.cos(a)*r,P.y+.04,P.z+Math.sin(a)*r,-a,0,.09));draw(M.cube)}
  gl.uniform1f(U.uEm,0);gl.uniform3fv(U.uTint,[1,1,1]);gl.depthMask(true);gl.disable(gl.BLEND)}

/* ---- bombing run map on a controller ---- */
function padBombMap(g,bt,dn,dt,lx,ly,rx){const S2=MAP*.9;bmapSel.x=cl(bmapSel.x+lx*S2*dt,-MAP+4,MAP-4);bmapSel.z=cl(bmapSel.z+ly*S2*dt,-MAP+4,MAP-4);
  bmapSel.a+=rx*2.4*dt;if(bt[PBN.LB])bmapSel.a-=2*dt;if(bt[PBN.RB])bmapSel.a+=2*dt;
  const fire=g.buttons[PBN.RT]&&g.buttons[PBN.RT].value>.35;
  if(dn(PBN.A)||fire&&!PAD.bmRT){PAD.bmRT=true;closeBombMap(true);return}PAD.bmRT=fire;
  if(dn(PBN.B)||g.buttons[PBN.LT]&&g.buttons[PBN.LT].value>.35)closeBombMap(false)}
