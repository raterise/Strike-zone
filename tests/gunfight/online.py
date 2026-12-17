#!/usr/bin/env python3
"""Online Gunfight, end to end: two browser windows play through the real room server code (tests/gunfight/dev_server.mjs).
   python3 tests/gunfight/online.py [--shots DIR]
Checks: ready-up and team preview, the server-picked teams and loadout matching on both screens, synced round clock,
hits going through the referee (and a cheating claim being dropped), round results and score on both screens,
a dropped connection coming back into the same slot, the final screen, rematch voting and returning to the lobby."""
import asyncio, os, sys, subprocess, time
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None

async def main():
    srv = subprocess.Popen(['node', os.path.join(ROOT, 'tests', 'gunfight', 'dev_server.mjs')], stdout=subprocess.PIPE, text=True)
    port = int(srv.stdout.readline().split()[1]); base = f'http://127.0.0.1:{port}'
    url = f'{base}/index.html?server={base}'
    fails = []
    def check(c, m):
        if not c: fails.append(m); print('  FAIL', m)
        else: print('  ok', m)
    try:
        async with async_playwright() as p:
            br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            errs = []
            async def page(name):
                ctx = await br.new_context(viewport={'width': 1100, 'height': 640}); pg = await ctx.new_page()
                pg.on('pageerror', lambda e: errs.append(f'{name}: {e}'))
                await pg.goto(url); await pg.wait_for_timeout(1200)
                await pg.evaluate(f"S.name='{name}'; S.gfx='low'")
                return pg
            A = await page('Alpha'); await A.evaluate("netConnect('GFT1')"); await A.wait_for_timeout(800)
            Bp = await page('Bravo'); await Bp.evaluate("netConnect('GFT1')"); await Bp.wait_for_timeout(800)
            check(await A.evaluate("NET.host") and not await Bp.evaluate("NET.host"), 'Alpha hosts, Bravo is a guest')
            check(await A.evaluate("NET.gfCap") and await Bp.evaluate("NET.gfCap"), 'server says it can referee Gunfight')
            # host picks Gunfight (first to 3 to keep the test short)
            await A.evaluate("S.mode='gf'; S.mcfg=S.mcfg||{}; S.mcfg.gf={lim:3,rt:30,bots:1}; renderMenu(); roomSync()")
            await Bp.wait_for_timeout(600)
            check(await Bp.evaluate("NET.lobby.mode") == 'gf', 'guest sees Gunfight picked')
            check(await Bp.evaluate("!!document.getElementById('gfReady') && !document.getElementById('lbGf').hidden"), 'guest gets a READY button')
            tm = await Bp.evaluate("GF.teams"); check(len(tm) == 2 and tm[0][1] != tm[1][1], f'team preview splits the two people: {tm}')
            # starting before Bravo is ready is refused
            await A.evaluate("startMatch()"); await A.wait_for_timeout(500)
            check(await A.evaluate("state") != 'play', 'cannot start until everyone is ready')
            await Bp.evaluate("document.getElementById('gfReady').click()"); await A.wait_for_timeout(500)
            check(await A.evaluate("GF.ready.length") == 1, 'host sees Bravo ready')
            if SHOTS: os.makedirs(SHOTS, exist_ok=True); await Bp.screenshot(path=os.path.join(SHOTS, 'on_01_lobby.png'))
            await A.evaluate("startMatch()"); await A.wait_for_timeout(1200)
            sa = await A.evaluate("({state,mode:MODE.n,n:players.length,li:GF.li,ids:GF.ids,team:me.team,teams:players.map(p=>[p.nid,p.team]).sort(),bots:players.filter(p=>p.isBot).length,w:players.map(p=>p.w[0].id)})")
            sb = await Bp.evaluate("({state,mode:MODE.n,n:players.length,li:GF.li,ids:GF.ids,team:me.team,teams:players.map(p=>[p.nid,p.team]).sort(),bots:players.filter(p=>p.isBot).length,w:players.map(p=>p.w[0].id)})")
            print('host:', sa); print('guest:', sb)
            check(sa['state'] == 'play' and sb['state'] == 'play' and sa['mode'] == 'GUNFIGHT', 'both are in the match')
            check(sa['n'] == 4 and sa['bots'] == 2, '2 people + 2 bots')
            check(sa['team'] != sb['team'], 'the two people are on opposite teams')
            check(sa['teams'] == sb['teams'] and sa['ids'] == sb['ids'], 'both screens agree on the teams')
            check(sa['li'] == sb['li'] and len(set(sa['w'] + sb['w'])) == 1, 'identical loadout for all four on both screens')
            pa = await A.evaluate("preT"); pb = await Bp.evaluate("preT")
            check(abs(pa - pb) < .8 and pa > 1, f'countdowns in step ({pa:.2f} / {pb:.2f})')
            if SHOTS: await Bp.screenshot(path=os.path.join(SHOTS, 'on_02_countdown.png'))
            # keep the bots out of it (they're run by the host's game)
            calm = "for(const b of players)if(b.bot){b.ai.tgt=null;b.blindT=T+999;b.ai.path=null}"
            await A.evaluate(f"window.__calm=setInterval(()=>{{{calm}}},100)")
            await A.wait_for_timeout(5600)
            check(await A.evaluate("GF.g.ph") == 'live' and await Bp.evaluate("GF.g.ph") == 'live', 'round 1 live on both')
            # Bravo shoots Alpha: the server applies it and both screens agree
            shoot = "((to,d)=>{const q=players.find(p=>p.nid===to);GF.gun=true;try{damage(q,d,me,false)}finally{GF.gun=false}})"
            aid = await A.evaluate("me.nid"); bid = await Bp.evaluate("me.nid")
            cap = await Bp.evaluate("GFR.CAP[curW(me).id][0]")
            await Bp.evaluate(f"{shoot}('{aid}',{min(cap, 20)})"); await A.wait_for_timeout(500)
            ha = await A.evaluate("me.hp"); hb = await Bp.evaluate(f"players.find(p=>p.nid==='{aid}').hp")
            check(ha < 100 and abs(ha - hb) < .01, f'hit applied by the server, both see Alpha on {ha}')
            # a cheating claim: way over the weapon's damage
            await Bp.evaluate(f"netSend({{t:'gh',v:'{aid}',d:500,w:curW(me).id,k:'g'}})"); await A.wait_for_timeout(400)
            check(abs(await A.evaluate("me.hp") - ha) < .01, 'an impossible hit is dropped by the server')
            # and health does not come back
            await A.wait_for_timeout(5000)
            check(abs(await A.evaluate("me.hp") - ha) < .01, 'no regen online either')
            if SHOTS: await A.screenshot(path=os.path.join(SHOTS, 'on_03_host_hurt.png'))
            # Bravo wins round 1: kill Alpha and Alpha's bot
            kill_all = f"""(async()=>{{const foes=players.filter(p=>p.team!==me.team);for(const q of foes){{let n=0;while(!q.dead&&n<30){{GF.gun=true;try{{damage(q,Math.min(GFR.CAP[curW(me).id][0],60),me,false)}}finally{{GF.gun=false}};await new Promise(r=>setTimeout(r,700));n++}}}}return foes.every(q=>q.dead)}})()"""
            check(await Bp.evaluate(kill_all), 'Bravo eliminates both')
            await A.wait_for_timeout(600)
            ra = await A.evaluate("[GF.g.ph, GF.g.sc, me.team, me.dead]"); rb = await Bp.evaluate("[GF.g.ph, GF.g.sc, me.team, !document.getElementById('gfRes').hidden]")
            print('round 1:', ra, rb)
            check(ra[0] == 'post' and rb[0] == 'post' and ra[1] == rb[1] and rb[1][rb[2]] == 1, 'round result and score agree on both screens')
            check(ra[3], 'Alpha is dead on his own screen')
            if SHOTS: await Bp.screenshot(path=os.path.join(SHOTS, 'on_04_round_won.png')); await A.screenshot(path=os.path.join(SHOTS, 'on_05_round_lost.png'))
            # Bravo's connection drops during the next countdown; the game reconnects into the same slot
            await A.wait_for_timeout(4800)
            check(await A.evaluate("GF.g.r") == 2, 'round 2 started')
            await Bp.evaluate("NET.ws.close()")
            await A.wait_for_timeout(150)
            check(await A.evaluate(f"(()=>{{const i=GF.ids.indexOf('{bid}');return i<0||!GF.g.p[i][6]}})()"), 'host sees Bravo drop')
            await Bp.wait_for_timeout(4500)
            nb = await Bp.evaluate("[NET.on, state, NET.id, GF.on, me&&me.nid]"); print('after reconnect:', nb)
            check(nb[0] and nb[1] == 'play' and nb[3], 'Bravo is back in the match')
            ids_a = await A.evaluate("GF.ids")
            check(nb[2] in ids_a and bid not in ids_a, 'the server gave Bravo his slot back under the new connection')
            # play on to the end: Bravo's team takes the remaining rounds
            for r in range(6):
                if await Bp.evaluate("!!GF.final"): break
                await Bp.wait_for_function("GF.g&&GF.g.ph==='live'||!!GF.final", timeout=20000)
                if await Bp.evaluate("!!GF.final"): break
                await Bp.evaluate(kill_all); await Bp.wait_for_timeout(5200)
            fa = await A.evaluate("[!!GF.final, state, !document.getElementById('gfEnd').hidden, GF.g.sc]"); fb = await Bp.evaluate("[!!GF.final, state, document.querySelector('#gfEnd h1')&&document.querySelector('#gfEnd h1').textContent, GF.g.sc]")
            print('final:', fa, fb)
            check(fa[0] and fb[0] and fa[2], 'final screen on both')
            check(fb[2] == 'VICTORY', 'Bravo sees VICTORY')
            if SHOTS: await A.screenshot(path=os.path.join(SHOTS, 'on_06_final_defeat.png'))
            # rematch: both vote
            await A.evaluate("document.getElementById('gfRe').click()"); await A.wait_for_timeout(500)
            check('WAITING' in await A.evaluate("document.getElementById('gfRe').textContent"), 'rematch waits for the other vote')
            await Bp.evaluate("document.getElementById('gfRe').click()"); await A.wait_for_timeout(1200)
            check(await A.evaluate("state==='play' && GF.g.r===1 && GF.g.sc[0]===0") and await Bp.evaluate("state==='play' && GF.g.r===1"), 'rematch starts for both')
            # host takes everyone back to the room
            await A.evaluate("GF.final={w:0,score:[0,0]}; GF.online=true; gfEndBtns(); document.getElementById('gfLb').click()"); await A.wait_for_timeout(900)
            check(await A.evaluate("state") in ('menu', 'lobby') and await Bp.evaluate("state") == 'lobby', 'back to the room for both')
            check(await A.evaluate("NET.on") and await Bp.evaluate("NET.on"), 'still connected to the room')
            await A.evaluate("clearInterval(window.__calm)")
            if errs: fails.append('page errors: ' + '; '.join(errs[:4]))
            await br.close()
    finally:
        srv.terminate()
    print('gunfight online:', 'ok' if not fails else f'{len(fails)} FAILED'); sys.exit(1 if fails else 0)

asyncio.run(main())
