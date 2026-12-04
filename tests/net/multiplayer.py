#!/usr/bin/env python3
"""Two-or-more client multiplayer checks against the local relay stand-in (tests/net/mock_relay.py).
Pages are opened with ?relay=ws://127.0.0.1:<port>, the same switch used for manual preview testing.

  python3 tests/net/multiplayer.py      # exit 1 on any failure

Covers: create a room, join from a second client, movement sync, shooting and hit registration both
ways, leaving, reconnecting mid-match, host departure (the guest takes over), room isolation, and the
12-player room cap.
"""
import asyncio, base64, json, os, struct, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(__file__))
import mock_relay

RESULTS = []


def check(name, ok, detail=''):
    RESULTS.append((name, bool(ok), detail)); print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail else ''), flush=True)


async def page(br, base, port, name):
    ctx = await br.new_context(viewport={'width': 960, 'height': 540})
    await ctx.add_init_script("window.__noPause=1;try{localStorage.setItem('strikeZone1',JSON.stringify({killcam:false}))}catch(e){}")
    pg = await ctx.new_page(); errs = []; wss = []
    pg.on('pageerror', lambda e: errs.append(f'{name}: {e}'))
    pg.on('websocket', lambda ws: wss.append(ws.url))
    await pg.goto(f'{base}/index.html?relay=ws://127.0.0.1:{port}'); await pg.wait_for_timeout(1200)
    return pg, errs, wss


async def make_room(pg, nm):
    await pg.click('#openOnline'); await pg.fill('#nmIn', nm); await pg.click('#mkRoom')
    await pg.wait_for_function('NET.on&&NET.id', timeout=10000); return await pg.evaluate('NET.code')


async def join_room(pg, nm, code):
    await pg.click('#openOnline'); await pg.fill('#nmIn', nm); await pg.fill('#codeIn', code); await pg.click('#joinRoom')
    await pg.wait_for_function('NET.on&&NET.id', timeout=10000)


async def raw_ws(port, code, name):
    """minimal websocket client: returns (reader, writer, first message)"""
    r, w = await asyncio.open_connection('127.0.0.1', port)
    key = base64.b64encode(os.urandom(16)).decode()
    w.write(f'GET /room/{code}?name={name} HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n'.encode())
    await w.drain(); await r.readuntil(b'\r\n\r\n')
    h = await r.readexactly(2); n = h[1] & 127
    if n == 126: n = struct.unpack('>H', await r.readexactly(2))[0]
    return r, w, json.loads(await r.readexactly(n))


async def main():
    rel, port, stop = mock_relay.start()
    base = f'http://127.0.0.1:{port}'
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        A, ea, wa = await page(br, base, port, 'host'); B, eb, wb = await page(br, base, port, 'guest')
        R = await A.evaluate('relayInfo()')
        check('relay switch: ?relay= picks the local relay', R['kind'] == 'custom' and str(port) in R['url'], R)

        # 1 create + 2 join
        code = await make_room(A, 'Host')
        check('create room', bool(code) and await A.evaluate('NET.host'), code)
        await join_room(B, 'Guest', code); await A.wait_for_timeout(500)
        pa = await A.evaluate('Object.values(NET.peers).map(p=>p.name)'); pb = await B.evaluate('[NET.host,Object.values(NET.peers).map(p=>p.name)]')
        check('join from a second client', pa == ['Guest'] and pb[0] is False and pb[1] == ['Host'], f'host sees {pa}, guest {pb}')
        check('only the local relay was contacted', all(f'127.0.0.1:{port}' in u for u in wa + wb), wa + wb)

        # start a TDM with no bots on Ashfall
        await A.evaluate("S.map='ashfall';S.mode='tdm';roomSync();S.fill=0;roomSync()"); await A.wait_for_timeout(300)
        await A.evaluate('hostStart()'); await B.wait_for_function("state==='play'", timeout=10000); await A.wait_for_timeout(800)
        st = await B.evaluate("[state,MODE.n,players.map(p=>p.name).sort().join(',')]")
        check('match start reaches the guest', st[0] == 'play' and 'Host' in st[2] and 'Guest' in st[2], st)

        # 3 movement sync: move the host, guest should see it within ~1 s
        await A.evaluate("(()=>{me.x=-38;me.z=.5;me.y=0;me.yaw=-Math.PI/2})()")
        await B.evaluate("(()=>{me.x=-30;me.z=.5;me.y=0;me.yaw=Math.PI/2})()")
        # remote players are drawn from interpolated snapshots, so allow up to 3 s to converge
        for pg, nm, x in ((B, 'Host', -38), (A, 'Guest', -30)):
            try: await pg.wait_for_function(f"(()=>{{const h=players.find(p=>p.name==='{nm}');return h&&Math.abs(h.x-({x}))<.6&&Math.abs(h.z-.5)<.6}})()", timeout=3000)
            except Exception: pass
        seen = await B.evaluate("(()=>{const h=players.find(p=>p.name==='Host');return [Math.round(h.x*10)/10,Math.round(h.z*10)/10]})()")
        check('movement sync (host -> guest)', abs(seen[0] + 38) < .6 and abs(seen[1] - .5) < .6, seen)
        seen2 = await A.evaluate("(()=>{const g=players.find(p=>p.name==='Guest');return [Math.round(g.x*10)/10,Math.round(g.z*10)/10]})()")
        check('movement sync (guest -> host)', abs(seen2[0] + 30) < .6 and abs(seen2[1] - .5) < .6, seen2)

        # 4 shooting: guest shoots the host with a marksman rifle, then the host shoots the guest
        await A.evaluate("me.hp=100;me.prot=0"); await B.evaluate("me.hp=100;me.prot=0")
        await B.evaluate("(()=>{me.w[0]=mkWepL('dmr',{},[]);me.wi=0;me.pitch=Math.atan2(1.1-1.6,8);adsK=1;recoil=0;fire(me)})()")
        await A.wait_for_timeout(1300)
        hv = await A.evaluate("[me.hp,me.dead]")
        check('hit registration: guest shot damages host', hv[1] or hv[0] < 100, hv)
        await A.evaluate("__sz.step(60*5)"); await A.wait_for_timeout(500)
        await A.evaluate("(()=>{me.dead=false;me.hp=100;me.x=-38;me.z=.5;me.y=0;me.yaw=-Math.PI/2})()")
        await B.evaluate("(()=>{me.x=-30;me.z=.5;me.y=0;me.hp=100;me.prot=0})()"); await A.wait_for_timeout(1300)
        await A.evaluate("(()=>{me.w[0]=mkWepL('dmr',{},[]);me.wi=0;me.prot=0;me.pitch=Math.atan2(1.1-1.6,8);adsK=1;recoil=0;fire(me)})()")
        await B.wait_for_timeout(1300)
        gv = await B.evaluate("[me.hp,me.dead]")
        check('hit registration: host shot damages guest', gv[1] or gv[0] < 100, gv)

        # 5 room isolation: a separate room on the same relay sees nobody from this one
        C, ec, wc = await page(br, base, port, 'other')
        code2 = await make_room(C, 'Other'); await C.wait_for_timeout(500)
        iso = await C.evaluate('Object.keys(NET.peers).length'); ia = await A.evaluate('Object.values(NET.peers).map(p=>p.name)')
        check('room isolation', code2 != code and iso == 0 and ia == ['Guest'], f'{code2} peers={iso}; host room peers {ia}')
        await C.close()

        # 6 leave and reconnect: the guest leaves, then rejoins mid-match
        await B.close(); await A.wait_for_timeout(800)
        left = await A.evaluate("Object.values(NET.peers).map(p=>p.name)")
        check('leave is seen by the host', left == [], left)
        B2, eb2, wb2 = await page(br, base, port, 'guest2'); await join_room(B2, 'Guest', code)
        await B2.wait_for_function("state==='play'", timeout=10000); await B2.wait_for_timeout(800)
        rj = await B2.evaluate("[state,MODE.n,players.some(p=>p.name==='Host'),NET.host]")
        check('reconnect mid-match (late join)', rj[0] == 'play' and rj[2] and rj[3] is False, rj)

        # 7 host departure: the remaining player becomes host and the match keeps running
        await A.close(); await B2.wait_for_timeout(1200)
        hd = await B2.evaluate("[NET.host,state]")
        await B2.evaluate("__sz.step(120)")
        check('host departure: guest takes over', hd[0] is True and hd[1] == 'play', hd)

        # 8 room capacity: 12 players fit, the 13th is turned away
        socks = []
        for i in range(12):
            r, w, m = await raw_ws(port, 'CAPA', f'P{i}'); socks.append(w)
        r13, w13, m13 = await raw_ws(port, 'CAPA', 'P12')
        check('room capacity: 13th player gets "full"', m13.get('t') == 'full', m13)
        for w in socks + [w13]: w.close()

        errs = ea + eb + eb2 + ec
        check('no page errors', not errs, errs[:3])
        await br.close()
    stop()
    bad = [n for n, ok, _ in RESULTS if not ok]
    print(f'\n{len(RESULTS) - len(bad)}/{len(RESULTS)} passed' + (f'; failed: {bad}' if bad else ''))
    sys.exit(1 if bad else 0)

asyncio.run(main())
