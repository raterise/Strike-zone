/* Offline A/B test, enabled by the preview build or a local development URL. */
const wardenBench = document.documentElement.hasAttribute('data-warden-benchmark')
  || (['localhost','127.0.0.1'].includes(location.hostname)
    && new URLSearchParams(location.search).get('wardenBench') === '1')
  ? {active:false, reports:[], rig:null} : null;

function hideBenchmarkWarden() {
  wardenBench?.rig?.hide();
}

function renderBenchmarkWarden(weapon, aspect, reloadProgress, flash, motion) {
  const run = wardenBench;
  if (!run?.active || !run.authored || weapon.id !== 'rev') {
    hideBenchmarkWarden();
    return false;
  }
  try {
    const stats = run.rig.render({aspect, reloadProgress, flash, motion, ads:adsK,
      loaded:weapon.mag>0, shotAge:T-(weapon.visualKickAt??-Infinity), now:T*1000});
    if (!stats) throw new Error('The Warden renderer lost its graphics context.');
    run.actions.add(stats.action);
    run.maxTriangles = Math.max(run.maxTriangles, stats.triangles);
    return true;
  } catch (error) {
    queueMicrotask(() => finishWardenBench(error.message));
    return false;
  }
}

function initWardenBench() {
  if (!wardenBench) return;
  if (!$('onM').hidden) $('onM').hidden = true;
  // The benchmark route is offline, even if the URL contains a room invite.
  netLeave();
  const panel = document.createElement('section');
  panel.id = 'warden-bench';
  panel.setAttribute('aria-label','Warden performance benchmark');
  const style = document.createElement('style');
  style.textContent = `
    #warden-bench {box-sizing:border-box;position:fixed;inset:50% auto auto 50%;
      transform:translate(-50%,-50%);z-index:2000;width:min(680px,calc(100% - 24px));
      max-height:calc(100% - 24px);overflow:auto;padding:24px;color:#eef4f7;
      background:#111b23;border:1px solid #425260;border-radius:12px;
      font:16px/1.45 system-ui,sans-serif;box-shadow:0 18px 55px #000a}
    #warden-bench.running {top:auto;bottom:16px;transform:translateX(-50%);padding:12px 20px}
    #warden-bench h2 {margin:0 0 6px;font-size:25px}
    #warden-bench p {margin:8px 0 16px}
    #warden-bench button,#warden-bench select {font:inherit;padding:7px 12px;margin-inline:4px;
      border:1px solid #6b879a;border-radius:5px;background:#213748;color:#fff}
    #warden-bench button {cursor:pointer}
    #warden-bench table {width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
    #warden-bench td,#warden-bench th {padding:6px 9px;text-align:right;border-bottom:1px solid #384854}
    #warden-bench td:first-child,#warden-bench th:first-child {text-align:left}
    #warden-bench .meta {font-size:14px;color:#b6c8d4}
    #warden-bench a {color:#9dd8ff}
  `;
  document.head.append(style);
  document.body.append(panel);
  wardenBench.panel = panel;
  showWardenBenchStart();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && wardenBench.active) finishWardenBench('Run interrupted when the tab was hidden. Keep it in front and try again.');
  });
  addEventListener('resize', () => {
    if (wardenBench.active) finishWardenBench('The window changed size. Start a new run at this size.');
  });
  for (const type of ['keydown','keyup','mousedown','mouseup','wheel']) {
    addEventListener(type,event => {
      if (wardenBench.active && !event.composedPath().includes(panel)) event.stopImmediatePropagation();
    },true);
  }
}

function showWardenBenchStart() {
  const run = wardenBench;
  run.panel.classList.remove('running');
  run.panel.innerHTML = `<h2>Warden performance benchmark</h2>
    <p>Compare the original Warden and the new model, gloves, and reloads in the same offline Stackyard match. The test plays automatically.</p>
    <label>Graphics <select id="warden-bench-quality"><option value="low">Low</option>
      <option value="medium" selected>Medium</option><option value="high">High</option></select></label>
    <button id="warden-bench-start">Run comparison</button>
    <p class="meta">Keep this tab visible and the window the same size until the results appear.</p>
    <details class="meta"><summary>Asset credits</summary>
    Adapted from <a href="https://sketchfab.com/3d-models/desert-eagle-cabde59f5cf24effaf80536e35d04e95">ELIZION’s model</a>,
    <a href="https://sketchfab.com/3d-models/desert-eagle-first-person-animations-09a213d8510a42d1b747135e85712eff">1Matzh’s animations</a>
    and <a href="https://sketchfab.com/3d-models/m4-fps-weapon-animations-pack-v1-662fc74dda2646cfb48fc610705768ef">BarcodeGames’ gloves</a>,
    licensed under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</details>`;
  $('warden-bench-start').onclick = () => {
    run.saved = {...S};
    run.savedDrsScale = DRS.scale;
    run.noPause = window.__noPause;
    run.reports = [];
    run.active = true;
    run.loadMs = null;
    run.firstFrameMs = null;
    run.firstFramePending = false;
    Object.assign(S,{map:'yard', mode:'ffa', bots:0, gfx:$('warden-bench-quality').value,
      gfxUser:true, drs:false, autoRl:false, sprintMode:'hold'});
    run.quality = S.gfx;
    DRS.scale = 1;
    window.__noPause = true;
    run.panel.classList.add('running');
    run.panel.innerHTML = `<h2 id="warden-bench-status" aria-live="polite"></h2>
      <button id="warden-bench-stop">Cancel</button>`;
    $('warden-bench-stop').onclick = () => finishWardenBench('Run cancelled.');
    beginWardenBenchPass(false);
  };
}

function beginWardenBenchPass(authored) {
  const run = wardenBench;
  run.authored = authored;
  run.phase = -1;
  run.frames = {movement:[], fire:[], partial:[], empty:[]};
  run.actions = new Set();
  run.maxTriangles = 0;
  paused = false;
  clearPlayInput();
  startMatch();
  resize();
  me.w[me.wi] = mkWepL('rev',{},[]);
  const [x,z,y=0] = SPAWNS[0];
  Object.assign(me,{x,z,y,visY:y,vx:0,vy:0,vz:0, yaw:Math.atan2(x,z),pitch:0});
  adsK = recoil = bob = shake = flashT = landK = fovK = 0;
  preT = msgT = 0;
  run.phaseAt = T;
  run.shots = 0;
  run.canvas = [C.width,C.height];
  run.firstFramePending = authored;
  $('warden-bench-status').textContent = authored ? 'New Warden · warming up' : 'Original Warden · warming up';
}

const wardenBenchPhases = [
  {name:'movement', title:'walking and aiming', duration:6},
  {name:'fire', title:'firing', duration:3.2},
  {name:'partial', title:'partial reload', duration:3.1},
  {name:'empty', title:'empty reload', duration:3.1}
];

function tickWardenBench(rawMs) {
  const run = wardenBench;
  if (run.loading || state !== 'play' || !me) return;
  if (run.firstFramePending && run.actions.size) {
    run.firstFrameMs = rawMs;
    run.firstFramePending = false;
  }
  if (run.phase >= 0 && rawMs > 0) run.frames[wardenBenchPhases[run.phase].name].push(rawMs);
  let elapsed = T-run.phaseAt;
  if (elapsed >= (wardenBenchPhases[run.phase]?.duration ?? 1.5)) {
    run.phase++;
    if (run.phase === wardenBenchPhases.length) {
      recordWardenBenchPass();
      return;
    }
    run.phaseAt = T;
    elapsed = 0;
    clearPlayInput();
    const phase = wardenBenchPhases[run.phase];
    $('warden-bench-status').textContent = (run.authored?'New Warden':'Original Warden')+' · '+phase.title;
    if (phase.name === 'partial' || phase.name === 'empty') {
      if (phase.name === 'empty') curW(me).mag = 0;
      reload(me);
    }
  }
  const name = wardenBenchPhases[run.phase]?.name;
  if (name === 'movement') {
    keys[B('fwd')] = elapsed < 2;
    keys[B('back')] = elapsed >= 2 && elapsed < 4;
    mouse.r = elapsed >= 4;
  }
  if (name === 'fire' && run.shots < 4 && elapsed >= .35 + run.shots*.6 && fire(me)) {
    run.shots++;
  }
}

function summarizeWardenBench(frames) {
  const sorted = [...frames].sort((a,b) => a-b);
  const n = sorted.length;
  const slow = sorted.slice(-Math.max(1,Math.ceil(n*.01)));
  const average = values => values.reduce((sum,value) => sum+value,0)/values.length;
  return {fps:1000/average(sorted), low:1000/average(slow),
    p95:sorted[Math.ceil(n*.95)-1], worst:sorted[n-1]};
}

async function recordWardenBenchPass() {
  const run = wardenBench;
  if (run.authored && !['Fire','Reload','Reload_Empty'].every(action => run.actions.has(action))) {
    finishWardenBench('The new model did not render every action. This comparison is invalid.');
    return;
  }
  run.reports.push({total:summarizeWardenBench(Object.values(run.frames).flat()),
    partial:summarizeWardenBench(run.frames.partial), empty:summarizeWardenBench(run.frames.empty)});
  if (run.authored) {
    finishWardenBench();
    return;
  }
  run.loading = true;
  paused = true;
  $('warden-bench-status').textContent = 'Loading the new model, gloves, and reloads';
  const start = performance.now();
  const session = run.saved;
  try {
    if (!run.rig) {
      const {loadBenchmarkWarden} = await import('./viewmodel/warden/benchmark-viewmodel.js');
      run.rig = await loadBenchmarkWarden(C);
      if (run.active && run.saved === session) run.loadMs = performance.now()-start;
    }
    if (!run.active || run.saved !== session) return;
    run.loading = false;
    beginWardenBenchPass(true);
  } catch (error) {
    if (run.active && run.saved === session) finishWardenBench('The new model could not load. '+error.message);
  }
}

function finishWardenBench(message) {
  const run = wardenBench;
  run.active = run.loading = false;
  hideBenchmarkWarden();
  Object.assign(S,run.saved);
  DRS.scale = run.savedDrsScale;
  window.__noPause = run.noPause;
  clearPlayInput();
  state = 'menu';
  paused = false;
  players = [];
  me = null;
  $('hud').hidden = true;
  $('pause').hidden = true;
  $('menu').hidden = false;
  resize();
  showWardenBenchStart();
  const detail = document.createElement('div');
  if (message) {
    detail.setAttribute('role','status');
    detail.textContent = message;
    run.panel.prepend(detail);
    return;
  }
  const [old,fresh] = run.reports;
  const row = (label,a,b,unit) => `<tr><td>${label}</td><td>${a.toFixed(1)} ${unit}</td><td>${b.toFixed(1)} ${unit}</td></tr>`;
  detail.innerHTML = `<table><thead><tr><th>Frame performance</th><th>Original</th><th>New</th></tr></thead><tbody>
    ${row('Average',old.total.fps,fresh.total.fps,'FPS')}
    ${row('1% low',old.total.low,fresh.total.low,'FPS')}
    ${row('95th percentile frame',old.total.p95,fresh.total.p95,'ms')}
    ${row('Worst frame',old.total.worst,fresh.total.worst,'ms')}
    ${row('Worst partial reload frame',old.partial.worst,fresh.partial.worst,'ms')}
    ${row('Worst empty reload frame',old.empty.worst,fresh.empty.worst,'ms')}
    </tbody></table><p class="meta">Stackyard · ${run.quality} · ${run.canvas.join(' × ')} render · fixed resolution · offline / 0 bots<br>
    New weapon load ${run.loadMs===null?'already loaded in this tab':Math.round(run.loadMs)+' ms including decode'} ·
    First rendered frame ${run.firstFrameMs?.toFixed(1)??'—'} ms ·
    Peak viewmodel triangles ${run.maxTriangles.toLocaleString()}</p>`;
  run.panel.insertBefore(detail,run.panel.querySelector('label'));
  $('warden-bench-start').textContent = 'Run again';
  const instruction = run.panel.querySelector('p');
  instruction.textContent = 'Comparison complete. Screenshot this panel.';
  $('warden-bench-quality').value = run.quality;
}
