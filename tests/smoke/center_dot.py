#!/usr/bin/env python3
"""Red centre dot setting: off by default, toggled from the Settings menu, saved, and always drawn while
alive in a match (while sprinting and while scoped included). Exit 1 on failure."""
import asyncio, os, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
POSE = "me.x=-22;me.z=-3;me.y=0;me.visY=0;me.yaw=0.95;me.pitch=-0.06;me.vx=me.vz=0;me.hp=100;me.dead=false;me.prot=1e9;"
SHOT = os.environ.get('DOT_SHOT_PREFIX')


def serve():
    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    srv = ThreadingHTTPServer(('127.0.0.1', 0), partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'


async def main():
    srv, url = serve(); fails = []
    def check(name, ok, detail=''):
        print(('PASS ' if ok else 'FAIL ') + name + (f'  {detail}' if detail != '' else '')); ok or fails.append(name)
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(1500)
        check('default is off', await pg.evaluate("!S.centerDot"))
        await pg.evaluate('openSettings(false)')
        label = await pg.evaluate("[...document.querySelectorAll('#setM .so span')].some(s=>s.textContent.startsWith('Red centre dot'))")
        check('setting is listed in Settings', label)
        await pg.click('#setTabs [data-st="game"]')
        await pg.click('#stDot button[data-v="1"]')
        check('turning it on from Settings is applied and saved', await pg.evaluate("S.centerDot===true&&JSON.parse(localStorage.getItem(KEY)).centerDot===true"))
        await pg.click('#setOk')
        await pg.add_init_script("window.__noPause=1;")
        await pg.click('#quickPlay'); await pg.wait_for_function("state==='play'")
        await pg.evaluate(f"preT=0;{POSE}for(const p of players)if(p!==me){{p.dead=true;p.x=999;p.z=999}}")
        async def dot(js=''):
            return await pg.evaluate(f"(()=>{{{POSE}{js};hud();const e=document.getElementById('cdot'),r=e.getBoundingClientRect();return {{sc:!!sightW(curW(me)).scope&&adsK>.82,o:+getComputedStyle(e).opacity,cx:Math.round(r.x+r.width/2),cy:Math.round(r.y+r.height/2),col:getComputedStyle(e).backgroundColor}}}})()")
        d = await dot('adsK=0;xk=0')
        check('on: dot drawn at screen centre, red', d['o']==1 and abs(d['cx']-640)<=1 and abs(d['cy']-360)<=1 and d['col']=='rgb(255, 43, 43)', d)
        if SHOT: await pg.screenshot(path=SHOT+'-hip.png')
        d = await dot("me.sprint=true"); check('on: still drawn while sprinting', d['o']==1, d); await pg.evaluate("me.sprint=false")
        await pg.evaluate("me.w[0]=mkWepL('dmr2',{},[]);me.wi=0")
        d = await dot('adsK=1;xk=1')
        check('on: still drawn while scoped (sniper ADS)', d['sc'] and d['o']==1, d)
        if SHOT: await pg.screenshot(path=SHOT+'-scoped.png')
        d = await dot('adsK=0;xk=0;me.dead=true'); check('hidden while dead', d['o']==0, d)
        await pg.evaluate("me.dead=false;adsK=0")
        await pg.evaluate("S.centerDot=false;save();applySettings()")
        d = await dot('adsK=0;xk=0'); check('off again: dot hidden', d['o']==0, d)
        await pg.reload(); await pg.wait_for_timeout(1000)
        check('saved choice survives a reload (off)', await pg.evaluate("S.centerDot===false||S.centerDot===0"))
        check('no page errors', not errs, errs[:2])
        await br.close()
    sys.exit(1 if fails else 0)

asyncio.run(main())
