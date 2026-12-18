#!/usr/bin/env python3
"""Quick Play smoke test: the menu button starts a solo FFA against 7 bots with a short countdown,
the match runs, and 'play again' starts another Quick Play. Exit 1 on failure."""
import asyncio, os, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def serve():
    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class S(ThreadingHTTPServer):
        def handle_error(self, *a): pass
    srv = S(('127.0.0.1', 0), partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'


async def main():
    srv, url = serve(); fails = []
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(1500)
        vis = await pg.evaluate("(()=>{const b=document.getElementById('quickPlay');return !!b&&b.offsetParent!==null})()")
        if not vis: fails.append('Quick Play button not visible on the menu')
        # Quick Play rolls a random mode from the filter on a random map; it must never change the Custom match map
        rolls = await pg.evaluate("(()=>{const m={},seen={};for(let i=0;i<200;i++){const r=qpRoll();m[r.mode]=1;if(r.mode==='ctf'&&!ctfOk(r.map))return 'ctf on '+r.map;seen[r.map]=1}return Object.keys(m).length+'/'+Object.keys(seen).length})()")
        print('rolls (modes/maps):', rolls)
        if rolls != '6/7': fails.append(f'Quick Play rolls look wrong: {rolls}')
        # with the filter on FFA alone: the old Quick Play rules; a non-default mode/bot count on the menu must not leak in
        await pg.evaluate("__sz.S.qp=['ffa'];__sz.S.mode='snd';__sz.S.bots=2;__sz.S.map='mall'")
        await pg.click('#quickPlay')
        await pg.wait_for_timeout(300)
        st = await pg.evaluate("({state,mode:MODE.n,ffa:MODE===MODES.ffa,bots:players.filter(p=>p.isBot||p!==me).length,preT:+preT.toFixed(2),quick:quickMatch,lim:SCORE_LIM,len:MATCH_LEN,loadout:typeof loadoutOpen!=='undefined'&&loadoutOpen})")
        print('after click:', st)
        keep = await pg.evaluate("__sz.S.map")
        if keep != 'mall': fails.append(f'Quick Play changed the Custom match map to {keep}')
        if st['state'] != 'play': fails.append(f"state {st['state']} != play")
        if not st['ffa']: fails.append('mode is not FFA')
        if st['bots'] != 7: fails.append(f"{st['bots']} bots, expected 7")
        if not st['quick']: fails.append('quickMatch flag not set')
        if st['preT'] > 3.01: fails.append(f"countdown {st['preT']} s, expected <= 3 (no class pick)")
        if st['loadout']: fails.append('loadout screen opened')
        if st['lim'] != 15 or st['len'] != 300: fails.append(f"limits {st['lim']} kills / {st['len']} s, expected 15 / 300")
        r = await pg.evaluate("(()=>{for(let i=0;i<60*12;i++){update(1/60)}return {state,preT,alive:players.filter(p=>!p.dead).length,mt:Math.round(matchT)}})()")
        print('after 12 s:', r)
        if r['state'] != 'play' or r['preT'] > 0: fails.append(f'match not running after countdown: {r}')
        # end it and press play again
        # the match end now plays out (final killcam, best moment) before the results; step through it
        await pg.evaluate("matchT=0;for(let i=0;i<60*45&&state==='play';i++){update(1/60);kcTick(1/60)}")
        await pg.wait_for_timeout(300)
        over = await pg.evaluate("({state,over:!document.getElementById('over').hidden})")
        print('after time-out:', over)
        if not over['over']: fails.append('match-over screen did not show')
        else:
            await pg.click('#again'); await pg.wait_for_timeout(300)
            ag = await pg.evaluate("({state,ffa:MODE===MODES.ffa,quick:quickMatch,bots:players.length-1})")
            print('after play again:', ag)
            if ag['state'] != 'play' or not ag['ffa'] or not ag['quick'] or ag['bots'] != 7: fails.append(f'play again did not restart Quick Play: {ag}')
        if errs: fails.append('page errors: ' + '; '.join(errs[:3]))
        await br.close()
    srv.shutdown()
    print('quickplay:', 'FAIL\n  ' + '\n  '.join(fails) if fails else 'ok')
    sys.exit(1 if fails else 0)

asyncio.run(main())
