import os
#!/usr/bin/env python3
"""Strike Zone baseline benchmark.

Serves the repo's static frontend locally, injects tools/bench/inject.js (observation only),
then measures startup, map loading and a fixed matrix of play scenarios.

  python3 tools/bench/bench.py                 # full matrix -> tools/bench/results/<stamp>.{json,md}
  python3 tools/bench/bench.py --quick          # 1 map, fewer frames (smoke test)
  python3 tools/bench/bench.py --gpu            # use the machine's GPU instead of SwiftShader

Frame times are CPU wall time per driven frame: update x2 -> render -> overlay -> a 1-pixel
readPixels that waits for the GPU. With SwiftShader the GPU is emulated on the CPU, so absolute
numbers do not represent a real graphics card; compare runs on the same machine only.
"""
import argparse, asyncio, json, os, platform, statistics, subprocess, sys, threading, time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
INJECT = open(os.path.join(os.path.dirname(__file__), 'inject.js')).read()
SEED = 1337
MAPS = ['ashfall', 'yard', 'neon', 'aegean']
# fixed camera per map: x, z, yaw, pitch (a busy, representative view)
POSE = {'ashfall': (-20, -8, .6, -.08), 'yard': (-20, 0, 1.5708, -.08), 'neon': (0, 14, 3.14, -.08), 'aegean': (-9, 11, -.785, .0), 'forest': (-30, 0, 1.5708, -.08), 'mall': (-36, 0, 1.5708, -.08), 'ashfall6': (-20, -8, .6, -.08), 'yard6': (-20, 0, 1.5708, -.08), 'meridian': (-44, 0, -1.5708, -.05, 4.0)}
# scenario: (name, gfx, bots, weapon setup js, scope mode)
SCEN = [
    ('high_nobots_hip', 'high', 0, "mkWepL('ar',{},[])", None),
    ('high_bots_hip', 'high', 7, "mkWepL('ar',{},[])", None),
    ('medium_bots_hip', 'medium', 7, "mkWepL('ar',{},[])", None),
    ('low_bots_hip', 'low', 7, "mkWepL('ar',{},[])", None),
    ('high_bots_ads_iron', 'high', 7, "mkWepL('ar',{},[])", 'ads'),
    ('high_bots_scope_pip', 'high', 7, "mkWepL('snp2',{optic:'scope4'},[])", 'pip'),
    ('high_bots_thermal_pip', 'high', 7, "mkWepL('snp2',{optic:'thermal'},[])", 'pip'),
    ('high_bots_thermal_full', 'high', 7, "mkWepL('snp2',{optic:'thermal'},[])", 'full'),
]


def serve():
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class Srv(ThreadingHTTPServer):
        def handle_error(self, *a): pass
    srv = Srv(('127.0.0.1', 0), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'


def pct(v, p):
    v = sorted(v)
    if not v: return None
    k = (len(v) - 1) * p / 100
    f = int(k); c = min(f + 1, len(v) - 1)
    return v[f] + (v[c] - v[f]) * (k - f)


def summ(v):
    return {'median': round(statistics.median(v), 3), 'p95': round(pct(v, 95), 3), 'min': round(min(v), 3), 'max': round(max(v), 3), 'n': len(v)} if v else None


def host_info():
    cpu = platform.processor() or ''
    try:
        for l in open('/proc/cpuinfo'):
            if l.startswith('model name'): cpu = l.split(':', 1)[1].strip(); break
    except OSError: pass
    mem = None
    try:
        for l in open('/proc/meminfo'):
            if l.startswith('MemTotal'): mem = round(int(l.split()[1]) / 1048576, 1); break
    except OSError: pass
    return {'os': platform.platform(), 'cpu': cpu, 'cores': os.cpu_count(), 'mem_gb': mem, 'python': platform.python_version()}


STARTUP_FNS = ['buildMeshes', 'buildGuns2', 'mapPreviews', 'genMap', 'genAshfall2', 'genYard', 'genNeon', 'genAegean', 'buildNav',
               'mkVBO', 'fxBakeStatic', 'fxBakeAO', 'lobbyInit', 'applySettings', 'resize']


def profile_inclusive(prof, names):
    """inclusive sampled time (ms) per function name from a CDP CPU profile; recursion counted once"""
    nodes = {n['id']: n for n in prof['nodes']}
    parent = {}
    for n in prof['nodes']:
        for c in n.get('children', []): parent[c] = n['id']
    dt = {}
    samples, deltas = prof.get('samples', []), prof.get('timeDeltas', [])
    for s, d in zip(samples, deltas): dt[s] = dt.get(s, 0) + d
    out = {k: 0.0 for k in names}
    for nid, us in dt.items():
        seen = set(); cur = nid
        while cur is not None:
            fn = nodes[cur]['callFrame']['functionName']
            if fn in out and fn not in seen: out[fn] += us / 1000; seen.add(fn)
            cur = parent.get(cur)
    return {k: round(v, 1) for k, v in out.items()}


async def new_page(br, url, w, h, seed=True):
    ctx = await br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
    if seed: await ctx.add_init_script(f'window.__SZ_SEED={SEED};')
    await ctx.add_init_script(INJECT)
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    return ctx, pg, errs


async def startup(br, url, w, h, runs):
    res = []
    for i in range(runs):
        ctx, pg, errs = await new_page(br, url, w, h)
        cdp = await ctx.new_cdp_session(pg)
        await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', {'interval': 200}); await cdp.send('Profiler.start')
        t = time.time()
        await pg.goto(url)
        await pg.wait_for_function('window.__szBench && window.__szBench.firstRaf!=null', timeout=120000)
        wall = (time.time() - t) * 1000
        prof = (await cdp.send('Profiler.stop'))['profile']
        nav = await pg.evaluate("""(()=>{const n=performance.getEntriesByType('navigation')[0]||{};const B=window.__szBench;
          return {responseEnd:n.responseEnd,domContentLoaded:n.domContentLoadedEventEnd,load:n.loadEventEnd,firstRaf:B.firstRaf,
            transferKB:n.transferSize!=null?Math.round(n.transferSize/1024):null,decodedKB:n.decodedBodySize!=null?Math.round(n.decodedBodySize/1024):null,
            uploadsAtStart:B.totals.uploads,uploadMBAtStart:+(B.totals.uploadBytes/1048576).toFixed(1)}})()""")
        nav['wallToFirstRafMs'] = round(wall, 1)
        nav['sampledInclusiveMs'] = profile_inclusive(prof, STARTUP_FNS)
        nav['errors'] = errs[:3]
        res.append(nav)
        await ctx.close()
    return res


async def env_info(pg):
    return await pg.evaluate("""(()=>{const g=document.getElementById('c').getContext('webgl');const e=g.getExtension('WEBGL_debug_renderer_info');
      let gl2=false;try{gl2=!!document.createElement('canvas').getContext('webgl2')}catch(x){}
      return {ua:navigator.userAgent,vendor:e?g.getParameter(e.UNMASKED_VENDOR_WEBGL):g.getParameter(g.VENDOR),renderer:e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER),
        webgl2:gl2,maxTex:g.getParameter(g.MAX_TEXTURE_SIZE),dpr:devicePixelRatio,canvas:[g.drawingBufferWidth,g.drawingBufferHeight],
        derivatives:!!g.getExtension('OES_standard_derivatives')}})()""")


async def map_loads(pg, maps, runs):
    out = {}
    for m in maps:
        r = await pg.evaluate(f"""(()=>{{const B=window.__szBench,o={{gen:[],shadowBake:[],aoBake:[],startMatch:[]}};S.gfxUser=true;S.gfx='high';
          for(let i=0;i<{runs};i++){{MAPID='';let t=performance.now();genMap('{m}');o.gen.push(performance.now()-t);
            t=performance.now();FX.bakedFor=null;fxBakeStatic();B.finish();o.shadowBake.push(performance.now()-t);
            t=performance.now();fxBakeAO();o.aoBake.push(performance.now()-t);
            MAPID='';S.map='{m}';S.mode='tdm';S.bots=7;window.__noPause=1;t=performance.now();startMatch();o.startMatch.push(performance.now()-t)}}
          o.coll=COLL.length;o.staticVerts=staticMesh.n;o.staticTris=staticMesh.n/3;o.glowVerts=glowMesh?glowMesh.n:0;return o}})()""")
        out[m] = {k: (summ(v) if isinstance(v, list) else v) for k, v in r.items()}
    return out


SETUP = """(()=>{{const B=window.__szBench;S.gfxUser=true;S.gfx='{gfx}';S.scopeMode='{smode}';resize();
  S.map='{map}';S.mode='tdm';S.bots={bots};window.__noPause=1;startMatch();preT=0;
  me.w[0]={wep};me.wi=0;me.prot=1e9;
  const P=[{x},{z},{yaw},{pitch}];me.x=P[0];me.z=P[1];me.y=floorAt(P[0],P[1],.3,{ylim});me.visY=me.y;me.yaw=P[2];me.pitch=P[3];
  mouse.r={ads};adsK={adsk};msgT=0;return {{players:players.length,gfx:S.gfx,fx:typeof FX!=='undefined'&&FX.ok}}}})()"""

FRAMES = """(async()=>{{const B=window.__szBench,out=[];const P=[{x},{z},{yaw},{pitch}];
  for(let i=0;i<{n};i++){{me.hp=100;me.dead=false;me.x=P[0];me.z=P[1];me.yaw=P[2]+Math.sin(i*.05)*.15;me.pitch=P[3];me.vx=me.vz=0;mouse.r={ads};if({ads})adsK=1;
    B.beginFrame();const t0=performance.now();update(1/120);update(1/120);const t1=performance.now();
    kcRecord();kcTick(1/60);const kc=kcBegin();render();if(kc)kcEndFrame();B.finish();const t2=performance.now();
    hud();overlay();scopeOv();const t3=performance.now();const f=B.endFrame();
    {{let w=0;for(const k in f.byPhase)if(k.indexOf('/')<0&&k!=='hud2d'&&k!=='scope2d')w+=f.byPhase[k].ms;const u=f.byPhase.unwrapped||(f.byPhase.unwrapped={{draws:0,tris:0,ms:0,calls:1}});u.ms=Math.max(0,t2-t1-w);if(f.byPhase.other){{u.draws+=f.byPhase.other.draws;u.tris+=f.byPhase.other.tris;delete f.byPhase.other}}}}
    if(i>={warm})out.push({{sim:t1-t0,render:t2-t1,hud:t3-t2,total:t3-t0,draws:f.draws,tris:f.tris,uploads:f.uploads,uploadKB:f.uploadBytes/1024,byPhase:f.byPhase}});
    if(i%10===9)await new Promise(r=>setTimeout(r,0))}}
  return out}})()"""


def agg_frames(fr):
    o = {k: summ([f[k] for f in fr]) for k in ['total', 'sim', 'render', 'hud', 'draws', 'tris', 'uploads', 'uploadKB']}
    ph = {}
    for f in fr:
        for k, e in f['byPhase'].items():
            d = ph.setdefault(k, {'ms': [], 'draws': [], 'tris': []})
            d['ms'].append(e['ms']); d['draws'].append(e['draws']); d['tris'].append(e['tris'])
    o['phases'] = {k: {'ms_median': round(statistics.median(v['ms']), 3), 'draws_median': statistics.median(v['draws']), 'tris_median': statistics.median(v['tris'])} for k, v in sorted(ph.items())}
    return o


async def scenarios(pg, maps, frames, warm, sync):
    await pg.evaluate(f"window.__szBench.sync={'true' if sync else 'false'}")
    res = {}
    for m in maps:
        x, z, yaw, pitch = POSE[m][:4]; ylim = POSE[m][4] if len(POSE[m]) > 4 else .4
        for name, gfx, bots, wep, smode in SCEN:
            if os.environ.get('BENCH_SCEN') and name not in os.environ['BENCH_SCEN'].split(','): continue
            ads = 'true' if smode else 'false'
            info = await pg.evaluate(SETUP.format(gfx=gfx, smode=smode if smode in ('pip', 'full') else 'pip', map=m, bots=bots, wep=wep, x=x, z=z, yaw=yaw, pitch=pitch, ylim=ylim, ads=ads, adsk=1 if smode else 0))
            fr = await pg.evaluate(FRAMES.format(n=frames + warm, warm=warm, x=x, z=z, yaw=yaw, pitch=pitch, ads=ads))
            r = agg_frames(fr); r['setup'] = info
            res[f'{m}/{name}'] = r
            print(f'  {m:8s} {name:24s} total med {r["total"]["median"]:7.1f} ms  p95 {r["total"]["p95"]:7.1f}  draws {r["draws"]["median"]:5.0f}  tris {r["tris"]["median"]:8.0f}', flush=True)
    return res


def write_md(R, path):
    L = ['# Strike Zone baseline', '', f"Generated {R['when']} from commit `{R['commit']}`.", '',
         '## Environment', '']
    e = R['env']
    for k, v in [('Browser', R['browser']), ('User agent', e['ua']), ('WebGL renderer', f"{e['vendor']} / {e['renderer']}"), ('WebGL 2 available', e['webgl2']),
                 ('Canvas (resolution)', f"{e['canvas'][0]}x{e['canvas'][1]} at DPR {e['dpr']}"), ('CPU', f"{R['host']['cpu']} ({R['host']['cores']} threads)"), ('Memory', f"{R['host']['mem_gb']} GB"),
                 ('OS', R['host']['os']), ('GPU mode', R['gpu_mode'])]:
        L.append(f'- **{k}:** {v}')
    L += ['', '## Startup (cold, per run)', '', '| run | first frame (ms) | DOMContentLoaded | load | page KB | GPU uploads at start (MB) | buildMeshes | mapPreviews | genMap (all) | fxBakeStatic | fxBakeAO |', '|---|---|---|---|---|---|---|---|---|---|---|']
    for i, s in enumerate(R['startup']):
        p = s['sampledInclusiveMs']
        L.append(f"| {i+1} | {s['firstRaf']:.0f} | {s['domContentLoaded']:.0f} | {s['load']:.0f} | {s['decodedKB']} | {s['uploadMBAtStart']} | {p['buildMeshes']} | {p['mapPreviews']} | {p['genMap']} | {p['fxBakeStatic']} | {p['fxBakeAO']} |")
    L += ['', 'Function columns are sampled CPU-profile inclusive times (200 µs sampling), so they are approximate.', '',
          '## Map load (warm, median of runs, ms)', '', '| map | genMap | shadow bake | AO bake | startMatch | colliders | static triangles |', '|---|---|---|---|---|---|---|']
    for m, v in R['mapLoad'].items():
        L.append(f"| {m} | {v['gen']['median']} | {v['shadowBake']['median']} | {v['aoBake']['median']} | {v['startMatch']['median']} | {v['coll']} | {v['staticTris']:.0f} |")
    L += ['', '## Frames (driven, after warm-up)', '', 'Total = sim + render (with a GPU sync) + 2D HUD.', '',
          '| scenario | total median | total p95 | sim median | render median | draws | triangles | buffer uploads/frame | upload KB/frame |', '|---|---|---|---|---|---|---|---|---|']
    for k, v in R['frames'].items():
        L.append(f"| {k} | {v['total']['median']} | {v['total']['p95']} | {v['sim']['median']} | {v['render']['median']} | {v['draws']['median']:.0f} | {v['tris']['median']:.0f} | {v['uploads']['median']:.0f} | {v['uploadKB']['median']:.0f} |")
    if R.get('phases'):
        L += ['', '## Per-pass breakdown (separate run with a GPU sync at every pass boundary)', '',
              'Exclusive median ms per frame, with draw calls / triangles. `a/b` = b nested inside a. `unwrapped` = render() time and draws outside the named passes: mostly the viewmodel gun, hands and muzzle flash. `atts` at top level = viewmodel attachments. Nested timings include the cost of the forced syncs, so they add up to more than the plain run.', '']
        for k, v in R['phases'].items():
            parts = ', '.join(f"{p} {d['ms_median']:.1f} ms / {d['draws_median']:.0f} dc / {d['tris_median']:.0f} tri" for p, d in v['phases'].items())
            L.append(f'- **{k}:** {parts}')
    L += ['', '## Not measured here', ''] + [f'- {x}' for x in R['unverified']]
    open(path, 'w').write('\n'.join(L) + '\n')


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quick', action='store_true'); ap.add_argument('--gpu', action='store_true')
    ap.add_argument('--frames', type=int, default=90); ap.add_argument('--warm', type=int, default=15)
    ap.add_argument('--res', default='1280x720'); ap.add_argument('--maps', default=','.join(MAPS))
    ap.add_argument('--startup-runs', type=int, default=3); ap.add_argument('--no-phases', action='store_true')
    ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), 'results'))
    a = ap.parse_args()
    w, h = map(int, a.res.split('x'))
    maps = a.maps.split(',')
    if a.quick: maps, a.frames, a.warm, a.startup_runs = maps[:1], 20, 5, 1
    srv, url = serve()
    args = ['--no-sandbox'] + ([] if a.gpu else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=exe, args=args)
        R = {'when': time.strftime('%Y-%m-%d %H:%M:%S %z'), 'browser': f'Chrome {br.version}', 'host': host_info(), 'gpu_mode': 'hardware GPU requested' if a.gpu else 'software rendering requested (SwiftShader/ANGLE flags)',
             'seed': SEED, 'resolution': a.res, 'frames': {}, 'phases': {}}
        try: R['commit'] = subprocess.check_output(['git', '-C', ROOT, 'rev-parse', 'HEAD']).decode().strip()
        except Exception: R['commit'] = 'unknown'
        print('startup...', flush=True)
        R['startup'] = await startup(br, url, w, h, a.startup_runs)
        ctx, pg, errs = await new_page(br, url, w, h)
        await pg.goto(url); await pg.wait_for_function('window.__szBench && window.__szBench.firstRaf!=null', timeout=120000)
        R['env'] = await env_info(pg)
        await pg.evaluate('window.__szBench.hold=true'); await pg.wait_for_timeout(100)
        R['attached'] = await pg.evaluate('window.__szBench.attach()')
        print('map loads...', flush=True)
        R['mapLoad'] = await map_loads(pg, maps, 3)
        print('frames...', flush=True)
        R['frames'] = await scenarios(pg, maps, a.frames, a.warm, False)
        if not a.no_phases:
            print('per-pass breakdown...', flush=True)
            R['phases'] = await scenarios(pg, maps, max(20, a.frames // 3), a.warm, True)
        R['errors'] = errs[:5]
        R['unverified'] = [
            'Real-GPU frame times: this run used ' + R['gpu_mode'] + '; rerun with --gpu on a machine with a graphics card.',
            'Present/compositor latency and vsync pacing: frames are driven manually and synced with readPixels, not timed from requestAnimationFrame.',
            'GPU memory use: WebGL does not expose it.',
            'Network play and real input latency: measured in the online tests, not here.',
            'Audio cost: music/sound ticks are skipped in driven frames.',
        ]
        await ctx.close(); await br.close()
    srv.shutdown()
    os.makedirs(a.out, exist_ok=True)
    stamp = time.strftime('%Y%m%d-%H%M%S')
    tag = R['commit'][:7] if R['commit'] != 'unknown' else 'nocommit'
    jp = os.path.join(a.out, f'baseline-{tag}-{stamp}.json'); mp = os.path.join(a.out, f'baseline-{tag}-{stamp}.md')
    json.dump(R, open(jp, 'w'), indent=1)
    write_md(R, mp)
    print('wrote', jp, mp)

if __name__ == '__main__':
    asyncio.run(main())
