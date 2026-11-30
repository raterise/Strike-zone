#!/usr/bin/env python3
"""Rifle-only review renders (side, top, three-quarter) of a GLB.
  python3 tools/viewmodel/review.py prototype/assets/szd-kestrel-v6.glb OUT_PREFIX [views...]
Needs dist/viewmodel (VERCEL_ENV=preview sh deploy.sh) for the pinned Three.js modules."""
import asyncio, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[2]


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


async def main():
    glb, out = sys.argv[1], sys.argv[2]; views = sys.argv[3:] or ['side', 'top', 'rear34', 'front34']
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Q, directory=str(ROOT))) as srv:
        Thread(target=srv.serve_forever, daemon=True).start()
        async with async_playwright() as p:
            br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            pg = await br.new_page(viewport={'width': 1600, 'height': 900}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            for v in views:
                await pg.goto(f'http://127.0.0.1:{srv.server_port}/tools/viewmodel/review.html?glb=/{glb}&view={v}')
                await pg.wait_for_function('window.done', timeout=60000)
                await pg.screenshot(path=f'{out}-{v}.png')
            if errs: print(errs[:3])
            await br.close()
        srv.shutdown()

asyncio.run(main())
