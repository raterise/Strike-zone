#!/usr/bin/env python3
"""Killcam / spectate point of view: replays and first-person spectating show the player's own aim (ADS),
weapon and attachments. Bots in a fight aim down sights; the killcam replays that, and so does S&D
first-person spectating. Saves screenshots to /tmp/pov when that folder exists. Exit 1 on failure."""
import asyncio, os, sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
def serve():
    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class S(ThreadingHTTPServer):
        def handle_error(self, *a): pass
    srv = S(('127.0.0.1', 0), partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'
from playwright.async_api import async_playwright
OUT = '/tmp/pov' if os.path.isdir('/tmp/pov') else None

async def main():
    srv, url = serve(); fails = []
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)+' @ '+(e.stack or '')[:600]))
        await pg.goto(url); await pg.wait_for_timeout(1500)
        # ---- killcam: get killed by a bot, then scan the replay for the killer aiming ----
        await pg.evaluate("__sz.S.killcam=1;__sz.S.mode='tdm';__sz.S.bots=5;__sz.S.map='ashfall';qpRoll=()=>({mode:'ffa',map:'ashfall'})")
        await pg.click('#quickPlay'); await pg.wait_for_timeout(200)
        r = await pg.evaluate("""(()=>{S.killcam=1;for(let i=0;i<60*90&&!KC.active;i++){update(1/60);kcRecord();if(me&&!me.dead){me.hp=Math.min(me.hp,40)}}
          if(!KC.active)return {ok:false};for(let i=0;i<60&&!KC.on;i++)kcTick(1/60);
          let mx=0,best=0,sw=null;for(let i=0;i<KC.dur*30;i++){KC.pt=i/30;if(kcBegin()){if(adsK>mx){mx=adsK;best=KC.pt;sw=me.w[0].id}kcEndFrame()}}
          KC.pt=best;paused=true;return {ok:true,mx,best,sw,killer:KC.killer.name}})()""")
        print('killcam:', r)
        if not r.get('ok'): fails.append('never got killed into a killcam')
        elif r['mx'] < .8: fails.append(f"killcam never showed the killer aiming (max {r['mx']:.2f})")
        if OUT and r.get('ok'): await pg.wait_for_timeout(400); await pg.screenshot(path=f'{OUT}/killcam_ads.png')
        await pg.evaluate("kcEnd();paused=false")
        # ---- S&D first-person spectating ----
        await pg.evaluate("state='menu';S.mode='snd';S.bots=7;S.map='ashfall';quickMatch=false;startMatch();preT=0")
        r = await pg.evaluate("""(()=>{me.hp=0;me.dead=true;me.respT=1e9;SPEC.mode='fp';SPEC.auto=false;let a=0,sv=null;
          for(let i=0;i<60*120&&state==='play';i++){update(1/60);if(!me.dead&&preT<=0){me.hp=0;me.dead=true;me.respT=1e9}const t=specOn()&&specTarget();if(t&&t.adsV>.95&&!t.dead){a=t.adsV;sv=t.name;break}}
          paused=true;return {a,sv,on:specOn(),mode:SPEC.mode}})()""")
        print('spectate:', r)
        if r['a'] < .95: fails.append('spectated team-mate never aimed down sights')
        await pg.wait_for_timeout(400)
        v = await pg.evaluate("({view:!!SPV.view,a:SPV.view&&SPV.view.a,meDead:me.dead,meIsProxy:me===SPV.px})")
        print('spectate view:', v)
        if not v['view'] or (v['a'] or 0) < .9: fails.append(f'first-person spectate is not using their aim: {v}')
        if v['meIsProxy'] or not v['meDead']: fails.append('stand-in player leaked out of the render')
        if OUT: await pg.screenshot(path=f'{OUT}/spectate_ads.png')
        await pg.evaluate("SPEC.mode='tp'"); await pg.wait_for_timeout(300)
        v2 = await pg.evaluate("({view:!!SPV.view})")
        if v2['view']: fails.append('third person should not use the stand-in')
        if errs: fails.append('page errors: ' + '; '.join(errs[:3]))
        await br.close()
    srv.shutdown()
    print('pov:', 'FAIL\n  ' + '\n  '.join(fails) if fails else 'ok')
    sys.exit(1 if fails else 0)

asyncio.run(main())
