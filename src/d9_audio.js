/* ================= Sound pass: layered gunfire with room reverb, and generative music ================= */
let rvbIn=null,musG=null,mus={trk:null,next:0,step:0,bar:0,fade:0};
function audioFx(){if(!ac||rvbIn)return;try{
  const len=Math.floor(ac.sampleRate*2.2),ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
  const cv=ac.createConvolver();cv.buffer=ir;rvbIn=ac.createGain();rvbIn.gain.value=.32;const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=180;rvbIn.connect(hp).connect(cv).connect(master);
  musG=ac.createGain();musG.gain.value=0;const mc=ac.createDynamicsCompressor();musG.connect(mc).connect(master)}catch(e){rvbIn=null}}
/* one-shot voices: noise or tone, optional delay, pan and reverb send */
function v_nz(t0,dur,vol,f,type,q,pan,wet,att){const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;fl.type=type||'lowpass';fl.frequency.value=f;if(q)fl.Q.value=q;
  g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(vol,t0+(att||.002));g.gain.exponentialRampToValueAtTime(.001,t0+dur);let n=s.connect(fl).connect(g);
  if(pan!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=cl(pan,-1,1);n=n.connect(p)}n.connect(master);if(wet&&rvbIn){const w=ac.createGain();w.gain.value=wet;n.connect(w).connect(rvbIn)}s.start(t0,Math.random()*.5);s.stop(t0+dur+.02)}
function v_tn(t0,f,dur,vol,type,slide,pan,wet,out){const o=ac.createOscillator(),g=ac.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t0+dur);
  g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(vol,t0+.004);g.gain.exponentialRampToValueAtTime(.001,t0+dur);let n=o.connect(g);
  if(pan!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=cl(pan,-1,1);n=n.connect(p)}n.connect(out||master);if(wet&&rvbIn){const w=ac.createGain();w.gain.value=wet;n.connect(w).connect(rvbIn)}o.start(t0);o.stop(t0+dur+.03)}
/* per-class gun voices: crack (transient), body (mid noise), thump (low tone), tail (reverb) */
const GUNSND={lmg:[.42,2000,85,.16,.42],rpg:[.55,700,55,.45,.6],ar:[.36,2400,95,.14,.35],smg:[.28,3200,120,.09,.25],sg:[.55,1300,62,.3,.5],dmr:[.55,1800,70,.26,.6],pis:[.3,2800,140,.1,.25],rev:[.5,1700,80,.22,.5],shorty:[.5,1400,70,.25,.45],snp2:[.7,1200,48,.4,.75],mpis:[.24,3600,150,.07,.2]};
function gunSnd(id){audioFx();const g=GUNSND[id]||GUNSND[BASE(id)]||GUNSND.ar,[vol,f,lo,body,wet]=g,t=ac.currentTime,j=1+(Math.random()-.5)*.08;
  v_nz(t,.035,vol*.9,6500*j,'highpass',0,null,wet*.4);v_nz(t,body,vol,f*j,'lowpass',0,null,wet);v_nz(t+.004,body*1.6,vol*.35,f*.45,'bandpass',1.4,null,wet*.8);
  v_tn(t,lo*j,body*1.3,vol*.9,'sine',.45,null,wet*.3);if(BASE(id)==='dmr'||id==='rev'){v_tn(t,lo*2.1,.06,vol*.3,'triangle',.6)}}
function qshotSnd(id){audioFx();const t=ac.currentTime;v_nz(t,.07,.16,1900,'bandpass',2.2,null,.12);v_nz(t,.04,.1,5200,'highpass');v_tn(t,180,.06,.08,'triangle',.5)}
function boomSnd(dist){audioFx();const v=cl(1-(dist||0)/120,.08,1),t=ac.currentTime;v_nz(t,.05,.7*v,5000,'highpass',0,null,.3);v_nz(t,1.4,.75*v,600,'lowpass',0,null,.6);v_nz(t+.05,2.2,.3*v,220,'lowpass',0,null,.5,.08);v_tn(t,58,.9,.6*v,'sine',.4,null,.3)}
function farSnd(id,dist,pan){audioFx();const v=cl(1-dist/90,.03,1)*.24,t=ac.currentTime,big=BASE(id)==='sg'||BASE(id)==='dmr';v_nz(t,.22,v,dist>40?800:1600,'lowpass',0,pan,.55);v_tn(t,big?60:80,.18,v*.7,'sine',.5,pan,.3);v_nz(t+.08+dist/340,.6,v*.25,500,'lowpass',0,pan,.6)}
function hitSnd(hs){const t=ac.currentTime;if(hs){v_tn(t,2200,.06,.12,'square',.9);v_tn(t+.015,3300,.09,.07,'sine')}else{v_tn(t,1500,.05,.11,'square',.8);v_nz(t,.03,.06,4000,'highpass')}}
function killSnd(hs){const t=ac.currentTime;v_tn(t,880,.09,.12,'square',1.2);v_tn(t+.07,1320,.14,.11,'square',1.15);if(hs)v_tn(t+.14,1980,.2,.08,'triangle',1.05);v_nz(t,.12,.08,3000,'bandpass',4)}

/* ---------- generative music: a moody menu bed and a driving match loop ---------- */
const NOTE=n=>440*Math.pow(2,(n-69)/12);
const TRK={lobby:{bpm:84,prog:[[57,60,64],[53,57,60],[48,52,55],[55,59,62]],root:[45,41,36,43],vol:.5},
  match:{bpm:118,prog:[[50,53,57],[46,50,53],[53,57,60],[48,52,55]],root:[38,34,41,36],vol:.32}};
function musVoice(t,f,dur,vol,type,cut,att,rel){const o=ac.createOscillator(),o2=ac.createOscillator(),fl=ac.createBiquadFilter(),g=ac.createGain();o.type=o2.type=type;o.frequency.value=f;o2.frequency.value=f*1.006;fl.type='lowpass';fl.frequency.value=cut;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.setValueAtTime(vol,t+Math.max(att,dur-rel));g.gain.linearRampToValueAtTime(.0001,t+dur);o.connect(fl);o2.connect(fl);fl.connect(g).connect(musG);o.start(t);o2.start(t);o.stop(t+dur+.05);o2.stop(t+dur+.05)}
function musDrum(t,k,v){if(k==='kick'){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.18);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(g).connect(musG);o.start(t);o.stop(t+.35)}
  else{const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;fl.type=k==='hat'?'highpass':'bandpass';fl.frequency.value=k==='hat'?7000:1800;fl.Q.value=k==='hat'?0:.8;const d=k==='hat'?.04:.16;
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(fl).connect(g).connect(musG);s.start(t,Math.random()*.5);s.stop(t+d+.02)}}
function musStep(T0,trk,st){const R=TRK[trk],s16=60/R.bpm/4,bar=Math.floor(st/16)%4,i=st%16,ch=R.prog[bar],rt=R.root[bar];
  if(trk==='lobby'){if(i===0)for(const n of ch)musVoice(T0,NOTE(n),s16*16+.2,.05,'sawtooth',700,1.2,1.4);if(i===0)musVoice(T0,NOTE(rt-12),s16*16,.09,'triangle',300,.3,.8);
    if(i%4===2&&Math.random()<.55)musVoice(T0,NOTE(ch[Math.floor(Math.random()*3)]+12),s16*3,.035,'triangle',2400,.01,.25);if(i===0||i===10)musDrum(T0,'kick',.25)}
  else{if(i===0)for(const n of ch)musVoice(T0,NOTE(n),s16*16,.025,'sawtooth',900,.6,.6);musVoice(T0,NOTE(rt-(i%8===6?0:12)),s16*.9,i%4===0?.08:.05,'sawtooth',420+120*Math.sin(st*.2),.005,.05);
    if(i%4===0)musDrum(T0,'kick',.35);if(i===4||i===12)musDrum(T0,'snare',.12);if(i%2===0)musDrum(T0,'hat',i%4===2?.05:.025)}}
function musicTick(){if(!ac||ac.state!=='running')return;audioFx();if(!musG)return;const want=(S.music==null?60:S.music)>0?(state==='play'?'match':'lobby'):null;
  const tgt=want?(S.music==null?60:S.music)/100*TRK[want].vol:0,now=ac.currentTime;
  if(want!==mus.trk){musG.gain.cancelScheduledValues(now);musG.gain.setValueAtTime(musG.gain.value,now);musG.gain.linearRampToValueAtTime(0,now+.6);mus.trk=want;mus.next=now+.7;mus.step=0;mus.fadeIn=now+.7;return}
  if(!want)return;if(mus.fadeIn&&now>=mus.fadeIn){musG.gain.cancelScheduledValues(now);musG.gain.setValueAtTime(0,now);musG.gain.linearRampToValueAtTime(tgt,now+2);mus.fadeIn=0;mus.tgt=tgt}
  else if(!mus.fadeIn&&Math.abs((mus.tgt||0)-tgt)>.001){musG.gain.setTargetAtTime(tgt,now,.2);mus.tgt=tgt}
  if(mus.next<now)mus.next=now+.05;const s16=60/TRK[want].bpm/4;while(mus.next<now+.2){musStep(mus.next,want,mus.step);mus.next+=s16;mus.step++}}
addEventListener('pointerdown',()=>{try{audio()}catch(e){}},{capture:true});
