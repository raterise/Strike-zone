/* ================= Killcam ================= */
/* every frame we keep a snapshot of where everyone was; when you die we replay the last 5 s through your killer's eyes */
const KC={buf:[],active:false,on:false,wait:0,killer:null,frames:null,t0:0,dur:0,pt:0,saved:null,lastShot:-1};
let kcHide=null;
function kcRecord(){if(state!=='play'||KC.on)return;const fr={t:T,ps:players.map(p=>[p,p.x,p.y,p.z,p.yaw,p.pitch,p.crouch?1:0,curW(p).id,p.dead?1:0,p.vx,p.vz]),tr:[]};
  for(const t of tracers)if(!t._rec){t._rec=1;fr.tr.push([t.a,t.b])}KC.buf.push(fr);while(KC.buf.length&&KC.buf[0].t<T-6)KC.buf.shift()}
function kcStart(killer){if(!S.killcam||!killer||killer===me)return;const fr=KC.buf.filter(f=>f.t>=T-5.2);if(fr.length<20)return;
  Object.assign(KC,{active:true,on:false,wait:.9,killer,frames:fr,t0:fr[0].t,dur:T-fr[0].t,pt:0,lastShot:-1,src:null,cam:null});mouse.l=mouse.r=false}
function kcEnd(){KC.view=null;KC.cam=null;KC.src=null;if(!KC.active)return;KC.active=KC.on=false;KC.frames=null;$('kc').hidden=true;$('hud').classList.remove('kcm');if(me&&me.dead&&!MODE.snd)me.respT=Math.min(me.respT,0)}
function kcTick(rdt){if(!KC.active)return;if(state!=='play'){kcEnd();return}if(!KC.on){KC.wait-=rdt;if(KC.wait<=0){KC.on=true;$('kc').hidden=false;$('hud').classList.add('kcm');
    const k=KC.killer,wn=WEP[(KC.frames[KC.frames.length-1].ps.find(e=>e[0]===k)||[0,0,0,0,0,0,0,'ar'])[7]]||WEP.ar;$('kcBy').textContent=k.name;$('kcW').textContent=KC.src?KC.src.label:wn.n;$('kcHp').textContent=k.dead||KC.src?'':`${Math.max(1,Math.round(k.hp))} HP LEFT`}return}
  KC.pt+=rdt;$('kcBar').style.width=Math.min(100,KC.pt/(KC.dur+.6)*100)+'%';if(KC.pt>KC.dur+.6)kcEnd()}
/* swap the world to the replay moment for one render, then put it back */
function kcBegin(){if(!KC.on)return false;const F=KC.frames,tp=KC.t0+Math.min(KC.pt,KC.dur);let i=0;while(i<F.length-2&&F[i+1].t<tp)i++;const a=F[i],b=F[Math.min(i+1,F.length-1)],k=b.t>a.t?cl((tp-a.t)/(b.t-a.t),0,1):0;
  const saved={me,adsK,recoil,flashT,tracers,ps:players.map(p=>[p,p.x,p.y,p.z,p.yaw,p.pitch,p.crouch,p.dead,p.vx,p.vz,p.wi,p.w&&p.w[p.wi]&&p.w[p.wi].id])};KC.saved=saved;
  const bm=new Map(b.ps.map(e=>[e[0],e]));let kE=null,kB=null;
  for(const ea of a.ps){const p=ea[0],eb=bm.get(p)||ea;p.x=lerp(ea[1],eb[1],k);p.y=lerp(ea[2],eb[2],k);p.z=lerp(ea[3],eb[3],k);p.yaw=ea[4]+wrapA(eb[4]-ea[4])*k;p.pitch=lerp(ea[5],eb[5],k);p.crouch=!!ea[6];p.dead=!!ea[8];p.vx=ea[9];p.vz=ea[10];if(p.w&&p.w[p.wi])p.w[p.wi].id=ea[7];if(p===KC.killer){kE=ea;kB=eb}}
  const K2=KC.killer;if(!kE)return false;
  /* tracers fired in the last few frames */const tr=[];let shot=false;for(let j=Math.max(0,i-3);j<=i;j++)for(const[ta,tb]of F[j].tr){tr.push({a:ta,b:tb,t:.06});if(j===i&&Math.hypot(ta[0]-K2.x,ta[2]-K2.z)<2)shot=true}
  if(shot&&i!==KC.lastShot){KC.lastShot=i;KC.kick=T;flashT=.05;recoil=Math.min(.08,recoil+.02);if(ac)sfx('shot',kE[7])}
  if(KC.src){tracers=tr;adsK=0;kcHide=null;const v=saved.me;me=Object.assign({},v,{dead:true});KC.cam=kcSrcCam(v,KC.src);KC.view=null;return true}
  tracers=tr;adsK=kE[11]==null?0:lerp(kE[11],kB[11]??kE[11],k);kcHide=K2;/* their aim, reload and sprint come from the recording (d28) */
  me={x:K2.x,y:K2.y,z:K2.z,yaw:K2.yaw,pitch:K2.pitch,crouch:K2.crouch,eyeH:K2.crouch?1.05:1.6,vx:K2.vx,vz:K2.vz,vy:0,ground:true,sprint:!!kE[13]&&adsK<.3,shotT:KC.kick,dead:false,slideT:0,team:K2.team,nid:K2.nid,w:[Object.assign({},kE[14]||{},{id:kE[7],mag:1,res:0,cd:0,rl:kE[12]||0,visualKickAt:KC.kick})],wi:0,nades:0,name:K2.name};KC.view={m:me,a:adsK};return true}
function kcEndFrame(){const s=KC.saved;if(!s)return;for(const[p,x,y,z,yaw,pitch,cr,dead,vx,vz,wi,wid]of s.ps){p.x=x;p.y=y;p.z=z;p.yaw=yaw;p.pitch=pitch;p.crouch=cr;p.dead=dead;p.vx=vx;p.vz=vz;if(p.w&&p.w[wi]&&wid)p.w[wi].id=wid}
  me=s.me;adsK=s.adsK;tracers=s.tracers;kcHide=null;KC.saved=null}
