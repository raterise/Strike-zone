#!/usr/bin/env python3
"""Which multiplayer relay does each kind of page use? Runs the real index.html under production,
preview and local hostnames (requests are answered locally by Playwright routing, nothing leaves the
machine) and records every health check and websocket the page attempts.

  python3 tests/net/relay_select.py     # exit 1 on any failure
"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HTML = open(os.path.join(ROOT, 'index.html'), 'rb').read()
PROD_RELAY = 'strike-zone-server.lachiejrobertson3.workers.dev'
PREVIEW_RELAY = 'perf-baseline-harness-strike-zone-server.lachiejrobertson3.workers.dev'
RESULTS = []


def check(name, ok, detail=''):
    RESULTS.append((name, ok)); print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail else ''), flush=True)


async def visit(br, url, health_ok=True, create=True):
    ctx = await br.new_context(); pg = await ctx.new_page(); seen = {'ws': [], 'health': [], 'errs': []}
    pg.on('pageerror', lambda e: seen['errs'].append(str(e)))

    async def serve(route):
        u = route.request.url
        if u.endswith('/health'):
            seen['health'].append(u)
            if health_ok: await route.fulfill(status=200, body='Strike Zone server OK', headers={'Access-Control-Allow-Origin': '*'})
            else: await route.abort()
        elif re.search(r'/(index\.html)?(\?.*)?$', u): await route.fulfill(status=200, body=HTML, headers={'Content-Type': 'text/html'})
        else: await route.fulfill(status=404, body='')
    await pg.route('**/*', serve)

    async def ws(route):  # never let a websocket leave the machine; just record where it was going
        seen['ws'].append(route.url); await route.close()
    await pg.route_web_socket(re.compile('.*'), ws)
    await pg.add_init_script('window.__noPause=1;')
    await pg.goto(url); await pg.wait_for_timeout(900)
    info = await pg.evaluate('relayInfo()'); enabled = await pg.evaluate('netEnabled()'); msg = await pg.evaluate("document.getElementById('onMsg').textContent")
    if create:
        await pg.evaluate("document.getElementById('openOnline').click()"); await pg.fill('#nmIn', 'Tester'); await pg.click('#mkRoom'); await pg.wait_for_timeout(1500)
        msg = await pg.evaluate("document.getElementById('onMsg').textContent")
    await ctx.close()
    return info, enabled, msg, seen


async def main():
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        prod_ws = lambda s: [u for u in s['ws'] if PROD_RELAY in u and PREVIEW_RELAY not in u]

        i, en, m, s = await visit(br, 'https://strike-zone-delta.vercel.app/')
        check('production site uses the production relay', i['kind'] == 'production' and len(prod_ws(s)) == 1 and not s['health'], (i, s['ws']))

        i, en, m, s = await visit(br, 'https://strike-zone-git-main-corvea-os.vercel.app/')
        check('main-branch alias uses the production relay', i['kind'] == 'production' and len(prod_ws(s)) == 1, (i, s['ws']))

        i, en, m, s = await visit(br, 'https://strike-zone-delta.vercel.app/?relay=https://evil.example.com')
        check('production ignores ?relay=', i['kind'] == 'production' and all('evil' not in u for u in s['ws']), (i, s['ws']))

        i, en, m, s = await visit(br, 'https://strike-zone-git-perf-baseline-harness-corvea-os.vercel.app/')
        check('branch preview uses its own Worker Preview relay', i['kind'] == 'preview' and PREVIEW_RELAY in i['url'] and any(PREVIEW_RELAY in u for u in s['ws']) and not prod_ws(s), (i, s['ws']))
        check('branch preview checks the relay health first', any(PREVIEW_RELAY in u for u in s['health']), s['health'])
        check('branch preview shows which server it uses', 'Test server' in (await visit(br, 'https://strike-zone-git-perf-baseline-harness-corvea-os.vercel.app/', create=False))[2])

        i, en, m, s = await visit(br, 'https://strike-zone-git-perf-baseline-harness-corvea-os.vercel.app/', health_ok=False)
        check('preview relay down: no websocket at all, clear message', not s['ws'] and 'not available' in m, (s['ws'], m))

        i, en, m, s = await visit(br, 'https://strike-zone-4k2j9x1ab-corvea-os.vercel.app/')
        check('preview URL without a branch: online disabled, never production', not en and not s['ws'], (i, en, s['ws'], m))

        i, en, m, s = await visit(br, 'https://strike-zone-git-perf-baseline-harness-corvea-os.vercel.app/?relay=ws://127.0.0.1:9999')
        check('?relay= override works on a preview', i['kind'] == 'custom' and any('127.0.0.1:9999' in u for u in s['ws']), (i, s['ws']))

        i, en, m, s = await visit(br, 'http://localhost:8000/')
        check('localhost keeps the previous default (production relay)', i['kind'] == 'production', i)

        errs = [e for r in RESULTS for e in []]
        await br.close()
    bad = [n for n, ok in RESULTS if not ok]
    print(f'\n{len(RESULTS) - len(bad)}/{len(RESULTS)} passed' + (f'; failed: {bad}' if bad else ''))
    sys.exit(1 if bad else 0)

asyncio.run(main())
