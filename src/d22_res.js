/* ================= Automatic resolution =================
   Keeps frames near 60 fps by lowering the render resolution a step when frames run slow and raising it again when
   there is room. Scale is a fraction of the preset's base resolution, between DRS.min and 1. Steps are spaced out,
   and a rise that is followed straight away by a drop blocks further rises for a while, so it settles instead of
   pumping up and down. S.drs===false turns it off. */
const DRS={scale:1,min:.6,acc:0,n:0,cool:0,upBlock:0,lastUp:-1e9,beforeUp:1,ceil:1,ceilUntil:0};
function drsReset(){DRS.acc=DRS.n=0}
function drsTick(rawMs){
  if(S.drs===false||state!=='play'||paused||document.hidden){drsReset();return}
  DRS.acc+=Math.min(rawMs,100);DRS.n++;/* one long hitch should not swing a whole window */if(DRS.n<30&&DRS.acc<1000)return;
  const avg=DRS.acc/DRS.n,now=performance.now();drsReset();
  if(avg>19&&now>DRS.cool&&DRS.scale>DRS.min+.001){
    /* a rise that failed straight away marks a ceiling: stay at the last good scale for two minutes */
    if(now-DRS.lastUp<3000){DRS.ceil=DRS.beforeUp;DRS.ceilUntil=now+120000;DRS.scale=DRS.beforeUp;DRS.lastUp=-1e9}
    else DRS.scale=Math.max(DRS.min,DRS.scale*(avg>28?.8:.9));
    DRS.cool=now+900;DRS.upBlock=now+8000;resize()}
  else if(avg<17.4&&now>DRS.upBlock&&now>DRS.cool){
    const top=now<DRS.ceilUntil?DRS.ceil:1;if(DRS.scale>=top-.001)return;
    DRS.beforeUp=DRS.scale;DRS.scale=Math.min(top,DRS.scale*1.06);DRS.cool=now+2500;DRS.lastUp=now;resize()}}
