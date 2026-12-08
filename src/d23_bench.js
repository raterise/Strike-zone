/* ================= Benchmark (?bench=1, previews and localhost only) =================
   A fixed tour: on each map a normal bot match starts, then the camera stands at each spawn point in turn and turns
   slowly, BENCH_SEC seconds per map for frame rate, then BENCH_PASS more seconds timing each render pass by waiting
   for the GPU to finish it, after BENCH_WHOLE seconds timing the whole frame with no stops in between (the honest
   number for comparing builds: on GPUs that batch, every forced stop between passes adds a save and reload of the
   image, so the per-pass times add up to more than the real frame). Waiting slows those seconds down but gives honest per-pass times on GPUs that batch their
   work (Apple's, phones), where timer queries around passes leak cost from one pass into the next. Automatic
   resolution is off for the run, so it measures the preset itself.
   Ends on a results screen meant to be photographed; Alt+C copies the same numbers. */
const BENCH_SEC=16,BENCH_WARM=1.5,BENCH_WHOLE=4,BENCH_PASS=5;
const BENCH=PERF&&new URLSearchParams(location.search).get('bench')==='1'?{maps:Object.keys(MAPS),i:-1,t:0,res:[],on:false,savedDrs:undefined}:null;
function benchStart(){if(!BENCH)return;BENCH.on=true;BENCH.i=-1;BENCH.res=[];BENCH.savedDrs=S.drs;S.drs=false;DRS.scale=1;window.__noPause=true;benchNext()}
function benchNext(){BENCH.i++;if(BENCH.i>=BENCH.maps.length)return benchFinish();
  S.map=BENCH.maps[BENCH.i];startMatch(true);preT=0;paused=false;$('pause').hidden=true;if(typeof loadoutOpen!=='undefined'&&loadoutOpen)closeLoadout();
  resize();BENCH.t=0;BENCH.frames=[];PERF.pass={};BENCH.spawn=0}
function benchTick(rawMs){if(!BENCH||!BENCH.on||state!=='play'||!me)return;const dt=rawMs/1000;BENCH.t+=dt;
  me.prot=1e9;me.hp=100;me.dead=false;keys={};mouse.l=mouse.r=false;paused=false;
  const sp=SPAWNS.length?SPAWNS[Math.floor(BENCH.t/2)%SPAWNS.length]:null;
  if(sp){me.x=sp[0];me.z=sp[1];me.vx=me.vz=0}
  me.yaw=BENCH.i*1.3+BENCH.t*.9;me.pitch=-.06+Math.sin(BENCH.t*.7)*.08;
  if(BENCH.t<BENCH_WARM){PERF.pass={};return}
  if(BENCH.t<BENCH_SEC){BENCH.frames.push(rawMs);return}
  if(!BENCH.ph){BENCH.ph=1;PERF.whole=true;PERF.pass={};BENCH.tp=BENCH.t;return}
  if(BENCH.ph===1){if(BENCH.t-BENCH.tp<BENCH_WHOLE)return;const fg=PERF.pass.frameGpu||[];BENCH.whole=fg.length?fg.reduce((a,b)=>a+b,0)/fg.length:0;
    PERF.whole=false;PERF.finish=true;PERF.pass={};BENCH.tp=BENCH.t;BENCH.ph=2;return}
  if(BENCH.t-BENCH.tp<BENCH_PASS)return;
  PERF.finish=false;BENCH.ph=0;const f=BENCH.frames,s=[...f].sort((a,b)=>b-a),avg=f.reduce((a,b)=>a+b,0)/f.length,pa={};
  for(const k in PERF.pass)if(k!=='cpu'&&k!=='draws')pa[k]=+(PERF.pass[k].reduce((a,b)=>a+b,0)/PERF.pass[k].length).toFixed(2);
  BENCH.res.push({map:MAPID,fps:+(1000/avg).toFixed(1),low1:+(1000/(s[Math.floor(f.length*.01)]||avg)).toFixed(1),frameMs:+avg.toFixed(1),gpuFrame:+BENCH.whole.toFixed(2),gpu:pa,canvas:[C.width,C.height]});
  benchNext()}
function benchFinish(){BENCH.on=false;S.drs=BENCH.savedDrs;window.__noPause=false;state='menu';players=[];me=null;$('hud').hidden=true;$('menu').hidden=false;
  const R=BENCH.res;R.forEach(r=>r.gpuTotal=+Object.values(r.gpu).reduce((a,b)=>a+b,0).toFixed(2));const score=Math.round(R.reduce((a,r)=>a+r.fps,0)/R.length),gk=['world','post','gun','shadow','sky','scope'];
  const rep={ua:navigator.userAgent,gfx:S.gfx,dpr:devicePixelRatio,window:[innerWidth,innerHeight],timer:'finish',score,maps:R};BENCH.report=rep;
  const el=document.createElement('div');el.id='benchOut';el.style.cssText='position:fixed;inset:0;z-index:100;background:rgba(8,10,14,.94);color:#fff;font:18px/1.45 monospace;padding:32px 40px;overflow:auto';
  const row=r=>`<tr><td>${r.map}</td><td>${r.fps}</td><td>${r.low1}</td><td>${r.frameMs}</td>${gk.map(k=>`<td>${r.gpu[k]??'-'}</td>`).join('')}<td>${r.gpuTotal}</td><td><b>${r.gpuFrame}</b></td></tr>`;
  el.innerHTML=`<div style="font-size:34px;font-weight:700">BENCHMARK  ${score} fps</div>
    <div style="margin:6px 0 18px;color:#bbb">preset ${S.gfx}${PERF.skyFirst?' - SKY FIRST (old order)':''}${PERF.noPrepass?' - NO DEPTH PREPASS':''}${PERF.noCull?' - NO MAP CULLING':''} - ${R[0]?R[0].canvas.join('x'):''} render - screen scale ${devicePixelRatio} - pass times measured by waiting on the GPU - ${new Date().toLocaleString()}</div>
    <table style="border-collapse:collapse" cellpadding="6"><tr style="color:#9cf"><td>map</td><td>fps</td><td>1% low</td><td>frame ms</td>${gk.map(k=>`<td>${k} ms</td>`).join('')}<td>pass sum</td><td><b>GPU frame</b></td></tr>${R.map(row).join('')}</table>
    <div style="margin-top:20px;color:#bbb">GPU frame = the whole frame timed with no stops in between: compare builds on this column. Pass sum includes the cost of stopping between passes.<br>Take a photo of this screen. Alt+C copies the numbers. Reload to run again.</div>`;
  document.body.appendChild(el)}
addEventListener('keydown',e=>{if(BENCH&&BENCH.report&&e.altKey&&e.code==='KeyC'){e.preventDefault();navigator.clipboard&&navigator.clipboard.writeText(JSON.stringify(BENCH.report))}},true);
if(BENCH)addEventListener('load',()=>setTimeout(()=>{const b=document.createElement('button');b.textContent='START BENCHMARK';b.style.cssText='position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:100;font:700 28px monospace;padding:18px 34px;background:#ffb02e;border:0;cursor:pointer';
  b.onclick=()=>{b.remove();benchStart()};document.body.appendChild(b)},300));
