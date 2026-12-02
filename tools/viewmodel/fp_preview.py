#!/usr/bin/env python3
"""Render the remaining first-pass assets from the viewmodel camera, with arm proxies, for a visual fit check.

  python3 tools/viewmodel/fp_preview.py OUTDIR [weapon ids...]

For each weapon: the hip view from the game's viewmodel camera at rest, the same view in the reload state (moving
parts at their open angle, hidden props shown and the magazine pulled down), and a side view for clipping.
Arm proxies are a glove block on each Grip anchor, a straight forearm to the Elbow anchor and an upper arm.
Writes <id>_<view>_<state>.png and a contact sheet sheet_<batch>.png. Software rendering (SwiftShader) is fine.
Uses fp_preview.html, served from the repo root with three from node_modules. Not part of the game build.
"""
import asyncio
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from validate_assets import SPEC, MELEE
from playwright.async_api import async_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


async def main(out, ids):
    srv = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory='.'))
    Thread(target=srv.serve_forever, daemon=True).start()
    shots = []
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 720})
        errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        for wid in ids:
            file, _, kind, *_ = SPEC[wid]
            k = 'melee' if kind == MELEE else 'gun'
            long = wid in ('lmg', 'lmg2', 'xbow', 'rpg', 'bat', 'axe', 'katana')
            side = f'&dist={1.3 if long else .55}&cz={-.25 if long else 0}'
            for view, state, extra in (('fp', 'rest', ''), ('fp', 'reload', ''), ('side', 'rest', side), ('side', 'reload', side)):
                await pg.goto(f'http://127.0.0.1:{srv.server_port}/tools/viewmodel/fp_preview.html?file=prototype/assets/{file}&kind={k}&view={view}&state={state}{extra}')
                await pg.wait_for_function('window.__ready', timeout=30000)
                name = f'{out}/{wid}_{view}_{state}.png'
                await pg.screenshot(path=name)
                shots.append((wid, f'{view} {state}', name))
        await br.close()
    if errors:
        print('page errors:', errors)
    return shots


def sheet(shots, dst):
    from PIL import Image, ImageDraw
    ids = list(dict.fromkeys(w for w, _, _ in shots))
    cols, tw, th = 4, 512, 288
    img = Image.new('RGB', (cols * tw, len(ids) * th), (20, 20, 22))
    for r, wid in enumerate(ids):
        for c, (w, label, path) in enumerate([s for s in shots if s[0] == wid]):
            im = Image.open(path).convert('RGB')
            if label.startswith('fp'):
                im = im.crop((320, 180, 1280, 720))   # the viewmodel sits in the lower right of the hip view
            im = im.resize((tw, th))
            d = ImageDraw.Draw(im); d.rectangle((0, 0, 200, 16), fill=(0, 0, 0)); d.text((4, 2), f'{wid}  {label}', fill=(255, 255, 255))
            img.paste(im, (c * tw, r * th))
    img.save(dst)
    print(dst)


if __name__ == '__main__':
    out = sys.argv[1]
    ids = [a for a in sys.argv[2:] if a in SPEC] or list(SPEC)
    shots = asyncio.run(main(out, ids))
    sheet(shots, f'{out}/sheet_{"_".join(ids) if len(ids) < 4 else ids[0] + "-" + ids[-1]}.png')
