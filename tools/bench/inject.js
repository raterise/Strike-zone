/* Strike Zone measurement shim. Injected before the game script (Playwright add_init_script).
   It never changes game logic; it only observes:
   - optional seeded Math.random (window.__SZ_SEED) so bots, rosters and spread repeat run to run
   - WebGL call counting (draw calls, triangles, buffer uploads) bucketed by render phase
   - first requestAnimationFrame time (end of startup)
   Phase wrappers are attached after load by szBench.attach(), because the game defines its
   functions as script globals and later files re-wrap them. */
(() => {
  const B = (window.__szBench = {
    t0: performance.now(), firstRaf: null, frame: null, phases: [], stack: [], sync: false,
    totals: { draws: 0, tris: 0, uploads: 0, uploadBytes: 0 },
  });
  if (window.__SZ_SEED != null) {
    let s = (window.__SZ_SEED >>> 0) || 1;
    Math.random = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  const rAF = window.requestAnimationFrame.bind(window);
  /* hold=true parks the game's own loop so the harness can drive update/render frame by frame */
  window.requestAnimationFrame = (cb) => rAF((t) => { if (B.firstRaf == null) B.firstRaf = performance.now(); if (B.hold) { B.parked = cb; return; } cb(t); });
  B.release = () => { B.hold = false; const cb = B.parked; B.parked = null; if (cb) rAF(cb); };

  /* ---- GL counting ---- */
  const bucket = () => (B.stack.length ? B.stack[B.stack.length - 1] : 'other');
  const count = (mode, n, gl) => {
    const tris = mode === gl.TRIANGLES ? n / 3 : mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN ? Math.max(0, n - 2) : 0;
    B.totals.draws++; B.totals.tris += tris;
    const f = B.frame; if (!f) return;
    const k = bucket(); const e = f.byPhase[k] || (f.byPhase[k] = { draws: 0, tris: 0, ms: 0, calls: 0 });
    e.draws++; e.tris += tris; f.draws++; f.tris += tris;
  };
  const wrapCtx = (gl) => {
    if (!gl || gl.__szWrapped) return gl; gl.__szWrapped = true;
    const da = gl.drawArrays.bind(gl), de = gl.drawElements.bind(gl), bd = gl.bufferData.bind(gl), bsd = gl.bufferSubData.bind(gl);
    gl.drawArrays = (m, f, n) => { count(m, n, gl); return da(m, f, n); };
    gl.drawElements = (m, n, t, o) => { count(m, n, gl); return de(m, n, t, o); };
    const up = (d) => { const bytes = d && d.byteLength != null ? d.byteLength : typeof d === 'number' ? d : 0; B.totals.uploads++; B.totals.uploadBytes += bytes; if (B.frame) { B.frame.uploads++; B.frame.uploadBytes += bytes; } };
    gl.bufferData = (t, d, u) => { up(d); return bd(t, d, u); };
    gl.bufferSubData = (t, o, d) => { up(d); return bsd(t, o, d); };
    return gl;
  };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    const c = gc.call(this, type, opts);
    if (type === 'webgl' || type === 'experimental-webgl' || type === 'webgl2') { wrapCtx(c); if (!B.gl && this.id === 'c') B.gl = c; }
    return c;
  };

  /* ---- phase timing ---- */
  const px = new Uint8Array(4);
  const finish = () => { if (B.gl) B.gl.readPixels(0, 0, 1, 1, B.gl.RGBA, B.gl.UNSIGNED_BYTE, px); };
  /* wrap a game global so its calls are counted, timed (exclusive time) and its draw calls bucketed */
  B.wrap = (name, phase, opts = {}) => {
    const orig = window[name]; if (typeof orig !== 'function' || orig.__szW) return false;
    const w = function () {
      const f = B.frame; let ph = phase; if (opts.nest && B.stack.length) ph = B.stack[B.stack.length - 1] + '/' + phase;
      if (opts.nth && f) { f.nth = f.nth || {}; const n = (f.nth[name] = (f.nth[name] || 0) + 1); ph = opts.nth[Math.min(n, opts.nth.length) - 1]; }
      if (!f) { return orig.apply(this, arguments); }
      if (B.sync) finish();
      const parent = B.stack[B.stack.length - 1]; const t = performance.now();
      if (parent && B.curT != null) { const e = f.byPhase[parent] || (f.byPhase[parent] = { draws: 0, tris: 0, ms: 0, calls: 0 }); e.ms += t - B.curT; }
      B.stack.push(ph); B.curT = t;
      try { return orig.apply(this, arguments); }
      finally {
        if (B.sync) finish();
        const t2 = performance.now(); const e = f.byPhase[ph] || (f.byPhase[ph] = { draws: 0, tris: 0, ms: 0, calls: 0 });
        e.ms += t2 - B.curT; e.calls++; B.stack.pop(); B.curT = B.stack.length ? t2 : null;
      }
    };
    w.__szW = true; window[name] = w; return true;
  };
  B.beginFrame = () => { B.frame = { draws: 0, tris: 0, uploads: 0, uploadBytes: 0, byPhase: {} }; B.stack = []; B.curT = null; };
  B.endFrame = () => { const f = B.frame; B.frame = null; return f; };
  B.finish = finish;
  B.attach = () => ({
    world: B.wrap('worldPass', 'world', { nth: ['world', 'scope'] }),
    shadow: B.wrap('fxDynShadow', 'shadowDyn'),
    shadowBake: B.wrap('fxBakeStatic', 'shadowBake'),
    aoBake: B.wrap('fxBakeAO', 'aoBake'),
    sky: B.wrap('fxSky', 'sky', { nth: ['sky', 'skyScope'] }),
    post: B.wrap('fxEnd', 'post'),
    particles: B.wrap('partPass', 'particles', { nest: true }),
    chars: B.wrap('drawChar', 'chars', { nest: true }),
    atts: B.wrap('drawAtts', 'atts', { nest: true }),
    akimbo: B.wrap('drawAkimboVM', 'akimboVM'),
    overlay: B.wrap('overlay', 'hud2d'),
    scopeOv: B.wrap('scopeOv', 'scope2d'),
  });
})();
