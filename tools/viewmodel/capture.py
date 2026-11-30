#!/usr/bin/env python3
"""Fixed in-game captures of the Three.js viewmodel for art review.

  VERCEL_ENV=preview sh deploy.sh
  python3 tools/viewmodel/capture.py OUT_PREFIX [--dist dist]

Same map (Ashfall), spot, camera, lighting and 1280x720 viewport every time. Writes:
  OUT_PREFIX-idle.png        hip/idle pose, full frame at gameplay size
  OUT_PREFIX-idle-crop.png   2x crop of the rifle area (same pixels, enlarged for review)
  OUT_PREFIX-ads.png         aiming down the iron sights
  OUT_PREFIX-reload-*.png    reload at 0, 15, 30, 50, 70, 90 % progress
and prints magazine/support-hand positions during reload.
"""
import argparse, asyncio, json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]
POSE = "me.x=-22;me.z=-3;me.y=0;me.visY=0;me.yaw=0.95;me.pitch=-0.06;me.vx=me.vz=0;me.hp=100;me.dead=false;me.prot=1e9;"


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--dist', default=str(ROOT / 'dist'))
    a = ap.parse_args(); out = Path(a.out); out.parent.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Q, directory=a.dist)) as srv:
        Thread(target=srv.serve_forever, daemon=True).start()
        async with async_playwright() as p:
            br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            pg = await br.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=1)
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.add_init_script("window.requestAnimationFrame=()=>0;window.__noPause=1;")
            await pg.route('https://**/*', lambda r: r.abort())
            await pg.goto(f'http://127.0.0.1:{srv.server_port}/?viewmodel=three')
            await pg.wait_for_selector('#sz-three-viewmodel', state='attached')
            await pg.evaluate("S.map='ashfall';S.gfx='high';S.gfxUser=true;resize()")
            await pg.click('#quickPlay')
            await pg.evaluate(f"preT=0;{POSE}msgT=0;$('msg').textContent='';$('sub').textContent='';"
                              "for(const p of players)if(p!==me){{p.dead=true;p.x=999;p.z=999}};adsK=0;mouse.r=false;")
            async def shot(name, js=''):
                await pg.evaluate(f"(()=>{{{POSE}{js};T=Math.floor(T);render();hud();overlay()}})()")
                await pg.screenshot(path=f'{out}-{name}.png')
            await shot('idle', 'adsK=0;curW(me).rl=0')
            await shot('ads', 'adsK=1;curW(me).rl=0')
            track = []
            for t in [0, .15, .3, .5, .7, .9]:
                await shot(f'reload-{int(t*100):02d}', f'adsK=0;curW(me).rl=WS(curW(me)).rl*(1-{t})||0')
                track.append(await pg.evaluate("""(()=>{const c=document.querySelector('#sz-three-viewmodel');return {vis:c.style.display}})()"""))
            await pg.evaluate("curW(me).rl=0;render()")
            from PIL import Image
            im = Image.open(f'{out}-idle.png'); w, h = im.size
            im.crop((w // 2, h // 2 - 40, w, h)).resize((w, h + 80), Image.LANCZOS).save(f'{out}-idle-crop.png')
            print(json.dumps({'errors': errs[:3], 'overlay': track}))
            await br.close()
        srv.shutdown()

asyncio.run(main())
