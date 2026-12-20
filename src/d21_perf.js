/* ================= Performance overlay (?perf=1, Vercel previews and localhost only) =================
   Frame time, the GPU time of each render pass, draw calls and render resolution, plus live switches to see what
   helps on a given machine: Alt+1 render scale, Alt+2 post-processing, Alt+3 sky, Alt+4 detail preset, Alt+5 automatic resolution, Alt+8 occlusion and sun rays (High),
   Alt+G per-pass timing by waiting on the GPU (when the browser has no GPU timer), Alt+C copy a report. */
PERF=(()=>{const h=location.hostname,q=new URLSearchParams(location.search);
  /* allowlist: only Vercel previews and localhost, never the live aliases or any other host (custom domains, portals) */
  const devHost=h==='localhost'||h==='127.0.0.1'||(h.startsWith('strike-zone-')&&h.endsWith('.vercel.app')&&h!=='strike-zone-delta.vercel.app'&&h!=='strike-zone-git-main-corvea-os.vercel.app');
  if((q.get('perf')!=='1'&&q.get('bench')!=='1')||!devHost)return null;
  const P={skyFirst:q.get('skyfirst')==='1',noPrepass:q.get('prepass')==='0',noCull:q.get('cull')==='0',scale:1,noFx:false,noSky:false,finish:false,draws:0,frames:[],pass:{},cur:null,t0:0,msg:'',msgT:0};
  const tq=gl.getExtension('EXT_disjoint_timer_query'),pending=[];P.gpuTimer=!!tq;
  const dE=gl.drawElements.bind(gl),dA=gl.drawArrays.bind(gl);gl.drawElements=(...a)=>{P.draws++;dE(...a)};gl.drawArrays=(...a)=>{P.draws++;dA(...a)};
  const el=document.createElement('div');el.style.cssText='position:fixed;left:8px;top:120px;z-index:99;font:11px/1.4 monospace;color:#fff;background:rgba(0,0,0,.62);padding:6px 8px;pointer-events:none;white-space:pre';document.body.appendChild(el);
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,keep=(k,v)=>{(P.pass[k]=P.pass[k]||[]).push(v);if(P.pass[k].length>90)P.pass[k].shift()};
  let qset=null;
  /* a frame is a sequence of named passes; mark() closes the previous pass and opens the next */
  P.begin=()=>{P.draws=0;CHUNKS_DRAWN=0;P.cur=null;P.acc={};if(P.whole){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1);P.w0=performance.now()}else P.w0=undefined;if(tq&&!P.finish){qset=[];}else qset=null;P.t0=performance.now()};
  const px1=new Uint8Array(4);P.whole=false;/* reading back one pixel forces the GPU to finish everything queued (gl.finish alone may return early) */
  P.mark=name=>{if(P.whole)return;if(P.finish){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1);const t=performance.now();if(P.cur)P.acc[P.cur]=(P.acc[P.cur]||0)+t-P.t0;P.t0=t}
    else if(qset){if(P.cur)tq.endQueryEXT(tq.TIME_ELAPSED_EXT);if(name){const qq=tq.createQueryEXT();tq.beginQueryEXT(tq.TIME_ELAPSED_EXT,qq);qset.push([name,qq])}}
    P.cur=name};
  P.end=(cpu)=>{if(P.whole){if(P.w0===undefined){P.cur=null;return}gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1);keep('frameGpu',performance.now()-P.w0);P.w0=undefined;keep('cpu',cpu);return}P.mark(null);for(const k in P.acc)keep(k,P.acc[k]);if(qset&&qset.length){pending.push(qset)}qset=null;
    while(pending.length){const s=pending[0],last=s[s.length-1][1];if(!tq.getQueryObjectEXT(last,tq.QUERY_RESULT_AVAILABLE_EXT))break;pending.shift();
      const dis=gl.getParameter(tq.GPU_DISJOINT_EXT),sum={};for(const[n,qq]of s){if(!dis)sum[n]=(sum[n]||0)+tq.getQueryObjectEXT(qq,tq.QUERY_RESULT_EXT)/1e6;tq.deleteQueryEXT(qq)}for(const n in sum)keep(n,sum[n])}
    if(pending.length>8)pending.splice(0,pending.length-8);keep('cpu',cpu);keep('draws',P.draws)};
  P.frame=ms=>{P.frames.push(ms);if(P.frames.length>180)P.frames.shift()};
  P.report=()=>{const f=P.frames,sorted=[...f].sort((a,b)=>b-a),out={};for(const k in P.pass)out[k]=+avg(P.pass[k]).toFixed(2);
    let gpu='?';try{const x=gl.getExtension('WEBGL_debug_renderer_info');if(x)gpu=gl.getParameter(x.UNMASKED_RENDERER_WEBGL)}catch(e){}
    return{ua:navigator.userAgent,gpu,aoRays:typeof FXH!=='undefined'&&FXH.on&&!FXH.lite?1:0,gfx:S.gfx,dpr:devicePixelRatio,window:[innerWidth,innerHeight],canvas:[C.width,C.height],mpix:+(C.width*C.height/1e6).toFixed(2),scale:P.scale,fx:FX.on?1:0,sky:P.noSky?0:1,
      map:MAPID,auto:S.drs===false?0:+DRS.scale.toFixed(2),timer:P.gpuTimer?(P.finish?'finish':'gpu'):(P.finish?'finish':'none'),fps:+(1000/Math.max(1,avg(f))).toFixed(1),frameMs:+avg(f).toFixed(1),worst1pc:+(sorted[Math.floor(f.length*.01)]||0).toFixed(1),pass:out}};
  P.show=()=>{const r=P.report(),pa=r.pass,gpuK=['shadow','sky','world','scope','gun','post'].filter(k=>pa[k]!==undefined),gpuSum=gpuK.reduce((s,k)=>s+pa[k],0);
    const tm=r.timer==='none'?'no GPU timer (Alt+G: time passes by waiting on the GPU)':r.timer==='finish'?'timing by waiting on the GPU (Alt+G off)':'GPU timer';
    el.textContent=`PERF  ${r.fps} fps  frame ${r.frameMs} ms  worst 1% ${r.worst1pc} ms\n`+
      `canvas ${r.canvas[0]}x${r.canvas[1]} (${r.mpix} MP)  ${r.gfx}  dpr ${r.dpr}  test scale ${Math.round(r.scale*100)}%  auto ${S.drs===false?'off':Math.round(DRS.scale*100)+'%'}\n`+
      `game code ${pa.cpu??0} ms  draw calls ${Math.round(pa.draws||0)}  map squares ${CHUNKS_DRAWN}  ${tm}\n`+
      (gpuK.length?gpuK.map(k=>`  ${k.padEnd(6)} ${String(pa[k]).padStart(6)} ms`).join('\n')+`\n  total  ${gpuSum.toFixed(2).padStart(6)} ms\n`:'')+
      `Alt+1 scale  Alt+2 post ${FX.on?'on':'off'}  Alt+3 sky ${P.noSky?'off':'on'}  Alt+4 preset  Alt+5 auto res  Alt+6 prepass ${P.noPrepass?'off':'on'}  Alt+7 cull ${P.noCull?'off':'on'}  Alt+C copy`+(P.msg&&performance.now()-P.msgT<3000?`\n${P.msg}`:'')};
  const say=m=>{P.msg=m;P.msgT=performance.now()};
  addEventListener('keydown',e=>{if(!e.altKey)return;const k=e.code;let hit=true;
    if(k==='Digit1'){P.scale=P.scale>.9?.75:P.scale>.6?.5:1;resize();say('render scale '+Math.round(P.scale*100)+'%')}
    else if(k==='Digit2'){P.noFx=!P.noFx;say('post-processing '+(P.noFx?'off':'on'))}
    else if(k==='Digit3'){P.noSky=!P.noSky;say('sky '+(P.noSky?'off':'on'))}
    else if(k==='Digit4'){S.gfx=S.gfx==='ultra'?'high':S.gfx==='high'?'medium':S.gfx==='medium'?'low':'ultra';resize();say('preset '+S.gfx+' (not saved)')}
    else if(k==='Digit5'){S.drs=S.drs===false?true:false;DRS.scale=1;resize();say('automatic resolution '+(S.drs===false?'off':'on')+' (not saved)')}
    else if(k==='Digit6'){P.noPrepass=!P.noPrepass;say('depth prepass '+(P.noPrepass?'off':'on'))}
    else if(k==='Digit7'){P.noCull=!P.noCull;say('map culling '+(P.noCull?'off':'on'))}
    else if(k==='Digit8'&&typeof FXH!=='undefined'){FXH.lite=!FXH.lite;say('occlusion + sun rays '+(FXH.lite?'off':'on'))}
    else if(k==='KeyG'){P.finish=!P.finish;P.pass={};say(P.finish?'timing passes by waiting on the GPU':'GPU wait timing off')}
    else if(k==='KeyC'){const txt=JSON.stringify(P.report());(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>say('report copied'),()=>{console.log(txt);say('clipboard blocked: report in console')})}
    else hit=false;if(hit){e.preventDefault();e.stopPropagation();P.pass={};P.frames=[]}},true);
  return P})();
