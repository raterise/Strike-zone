"""Capture the first-person guns from the real game, for checking work before a push.

  python3 -I tools/viewmodel/shot.py <mode> <weapon[+optic]>... [options]

modes
  hip     first person, HUD hidden            ads     the same, aiming
  reload  first person at 6 points of the reload
  side    the gun and hands from outside: right, left, below (--rl 0.4 to freeze a reload there)
  menu    the loadout menu's own renderer (separate code from the in-match overlay: check both)
  arms    prints where each arm joint lands on screen; LeftForeArm y must stay under -1.05 or the cut sleeve end shows
  perf    prints draw calls, triangles and time per overlay frame (software GPU: compare ratios, not ms)

options
  --map yard   --gfx ultra   --yaw 0     same map, preset and facing for every shot, so before/after pairs compare
  --tune '{"smg":{"hip":[0,-0.07,0.02]}}'   live values for globalThis.__vmTune, no rebuild needed
  --out /tmp/shots   --no-build (reuse the last packaged build)

Each run writes one contact sheet, <out>/<mode>.jpg: read that, not the separate PNGs.
Weapons: ar (M4), smg (MP5/Hornet), smg4 (P90), rev (Warden), snp2 (Halberd), kn (knife).
"""
import argparse, base64, functools, http.server, json, os, shutil, subprocess, sys, threading, time
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('mode', choices=['hip', 'ads', 'reload', 'side', 'menu', 'arms', 'perf'])
ap.add_argument('weapons', nargs='+')
ap.add_argument('--map', default='yard'); ap.add_argument('--gfx', default='high'); ap.add_argument('--yaw', type=float, default=0)
ap.add_argument('--tune', default='{}'); ap.add_argument('--rl', type=float); ap.add_argument('--out', default='/tmp/shots')
ap.add_argument('--no-build', action='store_true')
a = ap.parse_args()
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = '/tmp/sz-site'
os.makedirs(a.out, exist_ok=True)

if not a.no_build or not os.path.isdir(SITE):
    run = lambda *c, **k: subprocess.run(c, cwd=ROOT, check=True, stdout=subprocess.DEVNULL, **k)
    run('sh', 'build.sh'); run('sh', 'deploy.sh', env={**os.environ, 'VERCEL_ENV': 'preview'})
    shutil.rmtree(SITE, ignore_errors=True); shutil.copytree(f'{ROOT}/dist', SITE)
    run('git', 'checkout', '-q', '--', 'dist')      # dist/ is partly tracked: leave the tree clean


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=SITE))
threading.Thread(target=srv.serve_forever, daemon=True).start()

HIDE_HUD = """()=>{const g=classViewmodel.debugRenderer().domElement;let s=document.getElementById('shotHide');if(!s){s=document.createElement('style');s.id='shotHide';document.head.append(s)}
  C.classList.add('shotKeep');g.classList.add('shotKeep');s.textContent='body *{visibility:hidden!important}canvas.shotKeep{visibility:visible!important}'}"""
HOLD_RELOAD = """t=>{window.__rlT=t;me.w[0].mag=0;if(window.__hold)return;window.__hold=true;
  const f=()=>{if(me&&me.w[0]&&window.__rlT!=null)me.w[0].rl=WS(me.w[0]).rl*(1-window.__rlT);requestAnimationFrame(f)};f()}"""
ORBIT = """v=>{const R=classViewmodel.debugRenderer(),S=classViewmodel.debugScene(),K=window.__cam,cam=K.clone();
  cam.fov=v[6];cam.updateProjectionMatrix();cam.position.copy(K.position);cam.quaternion.copy(K.quaternion);
  cam.translateX(v[0]);cam.translateY(v[1]);cam.translateZ(v[2]);cam.lookAt(K.localToWorld(K.position.clone().set(v[3],v[4],v[5])));cam.updateMatrixWorld();
  R.setClearColor(0x8899aa,1);R.render(S,cam);const u=R.domElement.toDataURL('image/png');R.setClearColor(0,0);return u}"""
ARMS = """()=>{const S=classViewmodel.debugScene(),K=window.__cam,o={};for(const n of ['LeftForeArm','LeftHand','RightForeArm','RightHand']){
  const b=S.getObjectByName(n);if(!b)continue;const p=b.getWorldPosition(new b.position.constructor()).project(K);o[n]=[+p.x.toFixed(2),+p.y.toFixed(2)]}return o}"""
PERF = """async()=>{const cv=classViewmodel,R=cv.debugRenderer(),gl=R.getContext(),px=new Uint8Array(4),o=cv.render,t=[];let info;
  const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
  cv.render=p=>{sync();const s=performance.now(),r=o.call(cv,p);sync();t.push(performance.now()-s);info={calls:R.info.render.calls,tris:R.info.render.triangles};return r};
  await new Promise(r=>setTimeout(r,5000));cv.render=o;t.sort((x,y)=>x-y);return {...info,ms:+t[t.length>>1].toFixed(1),frames:t.length}}"""
MENU = """([w,att])=>{const c=document.createElement('canvas');c.width=900;c.height=360;const g=c.getContext('2d');g.fillStyle='#2a3138';g.fillRect(0,0,900,360);
  window.__pv=c;pvGun(w,att,900,360,.5,-.15,1);pvEnd(c)}"""
VIEWS = {'right': [.55, .05, -.25, 0, -.3, -.55, 50], 'left': [-.5, 0, -.4, .12, -.2, -.6, 60], 'below': [-.3, -.55, -.5, .1, -.2, -.65, 55]}

shots, errors = [], []


def keep(label, png=None, url=None):
    path = f"{a.out}/{a.mode}_{label.replace(' ', '_').replace('+', '-')}.png"
    if url: open(path, 'wb').write(base64.b64decode(url.split(',')[1]))
    else: png.screenshot(path=path)
    shots.append((label, path))


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),
                          args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1217, 'height': 562}, device_scale_factor=1 if a.mode == 'perf' else 2)
    pg.on('pageerror', lambda e: errors.append(str(e)[:300]))
    # same random numbers every run, so the spawn point repeats
    pg.add_init_script("{let s=7;Math.random=()=>(s=s*16807%2147483647)/2147483647}")
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html', wait_until='domcontentloaded')
    pg.wait_for_function("typeof classViewmodel!=='undefined'&&!!classViewmodel&&typeof startMatch==='function'", timeout=90000)
    if a.mode != 'menu':
        pg.evaluate("([m,g])=>{S.map=m;S.gfx=g;window.__noPause=true;startMatch(true);preT=0;paused=false}", [a.map, a.gfx])
        pg.evaluate("()=>{const R=classViewmodel.debugRenderer(),r=R.render.bind(R);R.render=(s,c)=>{window.__cam=c;return r(s,c)}}")
        pg.wait_for_timeout(6000); pg.evaluate(HIDE_HUD)
        # one fixed spot and facing for the whole run; the first click only captures the mouse
        pg.mouse.click(600, 280); pg.wait_for_timeout(500)
        pg.evaluate("y=>{window.__spot=[me.x,me.y,me.z,y,0]}", a.yaw)
    pg.evaluate("t=>{window.__vmTune=t}", json.loads(a.tune))
    for spec in a.weapons:
        w, _, optic = spec.partition('+'); att = {'optic': optic} if optic else {}
        if a.mode == 'menu':
            pg.evaluate(MENU, [w, att]); keep(spec, url=pg.evaluate("window.__pv.toDataURL('image/png')")); continue
        pg.evaluate("""([w,att])=>{window.__rlT=null;preT=0;if(w==='kn')me.wi=2;else{me.w[0]=mkWepL(w,att,[]);me.wi=0}
          me.dead=false;me.hp=1e6;me.prot=1e9;[me.x,me.y,me.z,me.yaw,me.pitch]=window.__spot}""", [w, att])
        pg.wait_for_timeout(2500)
        if a.mode == 'ads': pg.mouse.down(button='right'); pg.wait_for_timeout(1600)
        if a.mode in ('hip', 'ads'): keep(spec, png=pg)
        elif a.mode == 'arms': print(spec, json.dumps(pg.evaluate(ARMS)))
        elif a.mode == 'perf': print(spec, json.dumps(pg.evaluate(PERF)))
        elif a.mode == 'reload':
            for t in (.1, .25, .4, .55, .7, .85):
                pg.evaluate(HOLD_RELOAD, t); pg.wait_for_timeout(1000); keep(f'{spec} {t}', png=pg)
        elif a.mode == 'side':
            if a.rl is not None: pg.evaluate(HOLD_RELOAD, a.rl); pg.wait_for_timeout(1000)
            for n, v in VIEWS.items(): keep(f'{spec} {n}', url=pg.evaluate(ORBIT, v))
        if a.mode == 'ads': pg.mouse.up(button='right'); pg.wait_for_timeout(400)
    b.close()

if shots:
    cols = {'side': 3, 'reload': 3}.get(a.mode, min(2, len(shots))); W = 1500 // cols; tiles = []
    for label, path in shots:
        im = Image.open(path).convert('RGB')
        if a.mode in ('hip', 'ads', 'reload'):      # the part of the screen the gun is in
            x0 = .25; im = im.crop((int(im.width * x0), int(im.height * .2), im.width, im.height))
        im = im.resize((W, round(W * im.height / im.width))); ImageDraw.Draw(im).text((8, 6), label, fill='white'); tiles.append(im)
    H = tiles[0].height; rows = -(-len(tiles) // cols)
    sheet = Image.new('RGB', (W * cols, H * rows))
    for i, im in enumerate(tiles): sheet.paste(im, (i % cols * W, i // cols * H))
    sheet.save(f'{a.out}/{a.mode}.jpg', quality=88); print(f'{a.out}/{a.mode}.jpg')
for e in errors: print('PAGE ERROR', e)
sys.exit(1 if errors else 0)
