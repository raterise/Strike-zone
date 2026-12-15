/* ================= Automatic resolution =================
   Keeps frames near 60 fps by lowering the render resolution a step when frames run slow and raising it again when
   there is room. Scale is a fraction of the preset's base resolution (High: up to 1.5x the screen's pixels on
   high-density screens), between DRS.min (60% of the screen's own resolution) and 1. The level a machine settles at
   is saved per preset, so the next match starts there instead of stepping down again. Steps are spaced out,
   and a rise that is followed straight away by a drop blocks further rises for a while, so it settles instead of
   pumping up and down. S.drs===false turns it off. */
const drsSaved=g=>{try{const v=+JSON.parse(localStorage.getItem('szd_drs2')||'{}')[g];return v>0&&v<=1?v:1}catch(e){return 1}};
const DRS={gfx:S.gfx,scale:drsSaved(S.gfx),min:.6,acc:0,n:0,win:[],cool:0,upBlock:0,lastUp:-1e9,beforeUp:1,ceil:1,ceilUntil:0};
function drsReset(){DRS.acc=DRS.n=0;DRS.win=[]}
/* switching preset picks up the level this machine settled at on that preset */
function drsPreset(){if(DRS.gfx===S.gfx)return;DRS.gfx=S.gfx;if(typeof FXH!=="undefined")FXH.lite=false;DRS.scale=drsSaved(S.gfx);DRS.ceil=1;DRS.ceilUntil=0;drsReset()}
function drsSave(){try{const o=JSON.parse(localStorage.getItem('szd_drs2')||'{}');o[S.gfx]=+DRS.scale.toFixed(3);localStorage.setItem('szd_drs2',JSON.stringify(o))}catch(e){}}
function drsTick(rawMs){
  if(S.drs===false||state!=='play'||paused||document.hidden){drsReset();return}
  /* the first seconds of a match (loading, shader warm-up) say nothing about how the machine runs the map */
  if(typeof T!=='undefined'&&T<4){drsReset();return}
  DRS.acc+=Math.min(rawMs,100);DRS.n++;DRS.win.push(rawMs);if(DRS.n<30&&DRS.acc<1000)return;
  /* judge a window by its typical frame (the median of its upper half), not its mean: a few hitches from a tab switch, a
     garbage collection or a resize used to pull the mean over the line, drop the resolution and save that drop for next time */
  const w=DRS.win.sort((a,b)=>a-b),avg=w[Math.min(w.length-1,Math.floor(w.length*.6))],now=performance.now();drsReset();
  /* High chosen on a machine that can't hold it: once the resolution is already at its floor and frames are still slow
     for a few windows running, drop High's screen-space extras (occlusion and sun rays) for this session. They cost the
     same per pixel however low the resolution goes, and a GPU-bound browser also queues frames, which is felt as input lag. */
  if(S.gfx==='high'&&typeof FXH!=='undefined'&&!FXH.lite){if(DRS.scale<=DRS.min+.001&&avg>22)DRS.slow=(DRS.slow||0)+1;else DRS.slow=0;
    if(DRS.slow>=3){FXH.lite=true;DRS.slow=0;if(typeof msg==='function')msg('HIGH EFFECTS EASED OFF','Your computer was struggling on High - Medium will run smoother',4,true)}}
  if(avg>19&&now>DRS.cool&&DRS.scale>DRS.min+.001){
    /* a rise that failed straight away marks a ceiling: stay at the last good scale for two minutes */
    if(now-DRS.lastUp<3000){DRS.ceil=DRS.beforeUp;DRS.ceilUntil=now+120000;DRS.scale=DRS.beforeUp;DRS.lastUp=-1e9}
    else DRS.scale=Math.max(DRS.min,DRS.scale*(avg>28?.8:.9));
    DRS.cool=now+900;DRS.upBlock=now+8000;resize();drsSave()}
  else if(avg<17.4&&now>DRS.upBlock&&now>DRS.cool){
    const top=now<DRS.ceilUntil?DRS.ceil:1;if(DRS.scale>=top-.001)return;
    DRS.beforeUp=DRS.scale;DRS.scale=Math.min(top,DRS.scale*1.06);DRS.cool=now+2500;DRS.lastUp=now;resize();drsSave()}}
