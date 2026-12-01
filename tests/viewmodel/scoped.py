#!/usr/bin/env python3
"""Scoped-rifle viewmodel checks (needs VERCEL_ENV=preview sh deploy.sh first): python3 tests/viewmodel/scoped.py [DIST] [WEAPON ...]

Covers, per weapon: the Three.js path at the hip and through ADS in both scope modes (picture-in-picture and full
screen), the hand-off to the legacy scoped presentation (model hidden, lens drawn, nothing leaking over it), fire /
reload / weapon switching around the scope transition, unsupported attachments, and a missing or malformed asset
(the other Three.js weapons must keep working)."""
import asyncio, sys, json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright

POSE = "me.x=-22;me.z=-3;me.y=0;me.visY=0;me.yaw=0.95;me.pitch=-0.06;me.vx=me.vz=0;me.hp=100;me.dead=false;me.prot=1e9;"
CFG = {  # weapon id -> asset and the legacy variants that must stay legacy
    'dmr': {'glb': 'szd-longshot-dmr.glb', 'warn': 'Longshot'},
    'dmr2': {'glb': 'szd-vector-marksman.glb', 'warn': 'Vector Marksman'},
    'snp2': {'glb': 'szd-halberd-50.glb', 'warn': 'Halberd'},
}
R = []
PW = async_playwright()
def rec(n, ok, d=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ') + n + (f'  {d}' if d != '' else ''), flush=True)
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
HOOK = """(()=>{window.__c={frames:0,over:0,gunAfter:0,magAfter:0,handAfter:0,handLegacy:0,gunLegacy:0,magLegacy:0};let st=null;
 const orr=render; render=function(){st=null;return orr.apply(this,arguments)};
 const od=draw; draw=function(item){ try{ if(st!==null&&me&&state==='play'){ const c=curW(me);
   if(item===gunMeshFor(c)){ st?window.__c.gunAfter++:window.__c.gunLegacy++ }
   else if(item===magMeshFor(c)){ st?window.__c.magAfter++:window.__c.magLegacy++ }
   else if(item===((opMesh(opOf(me))&&opMesh(opOf(me)).hand)||M.hand))st?window.__c.handAfter++:window.__c.handLegacy++ } }catch(e){} return od.apply(this,arguments) };
 const orv=renderThreeViewmodel; renderThreeViewmodel=function(){ const r=orv.apply(this,arguments); st=!!r; if(r)window.__c.over++; window.__c.frames++; return r };})()"""
async def run(dist, query, block=None, fake=None):
    srv = ThreadingHTTPServer(('127.0.0.1', 0), partial(Q, directory=dist)); Thread(target=srv.serve_forever, daemon=True).start()
    p = await PW.start()
    br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = await br.new_page(viewport={'width': 1280, 'height': 720})
    errs = []; warns = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: warns.append(m.text) if m.type == 'warning' else None)
    await pg.add_init_script("window.requestAnimationFrame=()=>0;window.__noPause=1;")
    async def route(r):
        u = r.request.url
        if block and block in u: return await r.abort()
        if fake and fake in u: return await r.fulfill(status=200, body=b'this is not a glb', content_type='model/gltf-binary')
        if '127.0.0.1' in u: return await r.continue_()
        await r.abort()
    await pg.route('**/*', route)
    await pg.goto(f'http://127.0.0.1:{srv.server_port}/' + query)
    if 'three' in query:
        try: await pg.wait_for_selector('#sz-three-viewmodel', state='attached', timeout=15000)
        except Exception: pass
        await pg.wait_for_timeout(2500)
    await pg.evaluate("S.map='ashfall';S.gfx='high';S.gfxUser=true;resize()")
    await pg.click('#quickPlay'); await pg.wait_for_function("state==='play'")
    await pg.evaluate(f"preT=0;{POSE}for(const p of players)if(p!==me){{p.dead=true;p.x=999;p.z=999}};adsK=0;mouse.r=false;" + HOOK)
    async def frame(js='', n=3):
        await pg.evaluate("Object.assign(window.__c,{frames:0,over:0,gunAfter:0,magAfter:0,handAfter:0,handLegacy:0,gunLegacy:0,magLegacy:0})")
        for _ in range(n):
            await pg.evaluate(f"(()=>{{{POSE}curW(me).cd=0;{js};T=Math.floor(T)+1;render();hud();overlay();scopeOv()}})()")
        return await pg.evaluate("""({...window.__c,w:curW(me).id,
          vis:(()=>{const c=document.querySelector('#sz-three-viewmodel');return !!c&&getComputedStyle(c).display!=='none'&&c.style.opacity!=='0'})(),
          op:(()=>{const c=document.querySelector('#sz-three-viewmodel');return c?c.style.opacity:null})(),
          lens:(()=>{const w=OV.width,d=ox.getImageData(0,Math.floor(OV.height/2),w,1).data;let n=0;for(let i=0;i<w;i++)if(d[i*4+3]>8)n++;return n})()})""")
    return pg, frame, errs, warns, br
async def equip(pg, wid, att=None):
    await pg.evaluate("(a)=>{me.w[0]=mkWepL(a[0],a[1],[]);me.wi=0}", [wid, att or {}])
def on_three(f, w): return f['w'] == w and f['over'] == f['frames'] and f['gunLegacy'] == 0 and f['gunAfter'] == 0 and f['magLegacy'] == 0 and f['magAfter'] == 0 and f['handLegacy'] == 0 and f['handAfter'] == 0 and f['vis']
def legacy_scoped(f, w):  # the existing presentation: overlay hidden, legacy gun/mag/hands intentionally not drawn, lens drawn
    return f['w'] == w and f['over'] == 0 and not f['vis'] and f['gunLegacy'] == 0 and f['gunAfter'] == 0 and f['magLegacy'] == 0 and f['magAfter'] == 0 and f['handLegacy'] == 0 and f['handAfter'] == 0 and f['lens'] > 0

async def weapon_suite(dist, w):
    cfg = CFG[w]
    for mode in ('pip', 'full'):
        pg, frame, errs, warns, br = await run(dist, '?viewmodel=three')
        await pg.evaluate(f"S.scopeMode='{mode}'")
        await equip(pg, w)
        f = await frame('adsK=0')
        rec(f'{w}/{mode} hip: drawn once via Three, no legacy gun, magazine or hands', on_three(f, w) and f['lens'] == 0, f)
        for att in ({'mag': 'ext'}, {'mag': 'fast'}):
            await equip(pg, w, att); f = await frame('adsK=0')
            rec(f'{w}/{mode} {json.dumps(att)}: Three', on_three(f, w), f)
        await equip(pg, w)
        # aim in: Three the whole way until the scope takes over; the model fades under the full-screen overlay
        for ads in (.2, .5, .69, .75, .81):
            f = await frame(f'adsK={ads}')
            ok = on_three(f, w) and (f['op'] in ('', None) if (mode == 'pip' or ads < .7) else 0 <= float(f['op'] or 1) < 1)
            rec(f'{w}/{mode} aim-in ads {ads}: Three draws{"" if mode == "pip" or ads < .7 else " faded"}', ok, f)
        for ads in (.83, .9, 1):
            f = await frame(f'adsK={ads}')
            rec(f'{w}/{mode} scoped ads {ads}: overlay hidden, legacy scoped presentation, lens drawn', legacy_scoped(f, w), f)
        # aim out: every step back is Three again and the lens is gone
        for ads in (.83, .81, .75, .5, 0):
            f = await frame(f'adsK={ads}')
            ok = legacy_scoped(f, w) if ads > .82 else on_three(f, w) and (ads >= .7 or f['lens'] == 0) and (mode == 'full' or f['lens'] == 0)
            rec(f'{w}/{mode} aim-out ads {ads}', ok, f)
        f = await frame('adsK=0')
        rec(f'{w}/{mode} after aim-out: model fully visible, no leftover fade or lens', on_three(f, w) and f['op'] in ('', None) and f['lens'] == 0, f)
        # firing while scoped and while aiming in
        f = await frame('adsK=1;flashT=1;recoil=.04')
        rec(f'{w}/{mode} firing scoped: model and muzzle flash stay hidden, lens drawn', legacy_scoped(f, w), f)
        f = await frame('adsK=.5;flashT=1;recoil=.04')
        rec(f'{w}/{mode} firing mid aim-in: Three draws with its flash, no legacy gun', on_three(f, w), f)
        await frame('recoil=0;flashT=0', 1)
        # reload around the scope transition
        half = 'curW(me).mag=2;curW(me).rl=WS(curW(me)).rl*0.5'
        f = await frame(f'adsK=1;{half}')
        rec(f'{w}/{mode} reload while scoped: nothing drawn over the lens', legacy_scoped(f, w), f)
        f = await frame(f'adsK=.5;{half}')
        rec(f'{w}/{mode} reload at ads .5: Three draws, no legacy magazine or hands', on_three(f, w), f)
        for p in (.9, .6, .3, .1):
            f = await frame(f'adsK=0;curW(me).mag=2;curW(me).rl=WS(curW(me)).rl*{p}')
            rec(f'{w}/{mode} reload progress {1-p:.1f}: Three', on_three(f, w), f)
        f = await frame('adsK=1;curW(me).rl=0;curW(me).mag=WS(curW(me)).mag')
        rec(f'{w}/{mode} reload finished and aiming in again: scoped presentation', legacy_scoped(f, w), f)
        # weapon switching around the scope
        await pg.evaluate("swapW(me,1)")
        f = await frame('adsK=1')
        rec(f'{w}/{mode} switch to sidearm while fully aimed: Three sidearm, no lens or overlay left behind', f['w'] == 'pis' and f['over'] == f['frames'] and f['vis'] and f['lens'] == 0 and f['gunLegacy'] == 0, f)
        await pg.evaluate("swapW(me,0)")
        f = await frame('adsK=.9')
        rec(f'{w}/{mode} switch back mid-ADS: scoped presentation, overlay stays hidden', legacy_scoped(f, w), f)
        await pg.evaluate("swapW(me,1)")
        f = await frame('adsK=0')
        await pg.evaluate("swapW(me,0)")
        f = await frame('adsK=0')
        rec(f'{w}/{mode} switch away and back at the hip: Three again', on_three(f, w) and f['lens'] == 0, f)
        # unsupported attachments keep the legacy model
        for att in ({'optic': 'scope3'}, {'optic': 'scope4'}, {'optic': 'thermal'}, {'optic': 'iron'}, {'muzzle': 'supp'}, {'muzzle': 'brake'},
                    {'under': 'bipod'}, {'stock': 'heavy'}, {'muzzle': 'supp', 'mag': 'ext'}):
            await equip(pg, w, att); f = await frame('adsK=0')
            rec(f'{w}/{mode} {json.dumps(att)}: legacy', f['over'] == 0 and f['gunLegacy'] > 0 and f['handLegacy'] == 2 * f['frames'], f)
        rec(f'{w}/{mode} no page errors, no {cfg["warn"]} warnings', not errs and not any(cfg['warn'] in x for x in warns), (errs[:2], warns[:2]))
        await br.close()
    # flag off
    pg, frame, errs, warns, br = await run(dist, '')
    await equip(pg, w); f = await frame('adsK=0')
    rec(f'{w} flag off: legacy gun and both hands, no overlay element', f['w'] == w and f['over'] == 0 and f['gunLegacy'] > 0 and f['handLegacy'] == 2 * f['frames'] and not await pg.evaluate("!!document.querySelector('#sz-three-viewmodel')"), f)
    f = await frame('adsK=1')
    rec(f'{w} flag off: scoped presentation unchanged (legacy hides the gun, lens drawn)', f['over'] == 0 and f['gunLegacy'] == 0 and f['lens'] > 0, f)
    await br.close()
    # missing and malformed assets: legacy weapon, the other Three weapons keep working
    for label, kw in (('blocked', {'block': cfg['glb']}), ('malformed', {'fake': cfg['glb']})):
        pg, frame, errs, warns, br = await run(dist, '?viewmodel=three', **kw)
        await equip(pg, w); f = await frame('adsK=0')
        rec(f'{w} asset {label}: legacy weapon drawn, overlay not used for it', f['w'] == w and f['over'] == 0 and f['gunLegacy'] > 0 and f['handLegacy'] == 2 * f['frames'], f)
        f = await frame('adsK=1')
        rec(f'{w} asset {label}: legacy scope still works', f['over'] == 0 and f['lens'] > 0 and f['gunLegacy'] == 0, f)
        await equip(pg, 'ar', {'under': 'grip', 'mag': 'ext'}); f = await frame('adsK=0')
        rec(f'{w} asset {label}: VK-12 still renders via Three', f['w'] == 'ar' and f['over'] == f['frames'] and f['gunLegacy'] == 0, f)
        await equip(pg, 'smg'); f = await frame('adsK=0')
        rec(f'{w} asset {label}: Hornet still renders via Three', f['w'] == 'smg' and f['over'] == f['frames'] and f['gunLegacy'] == 0, f)
        await equip(pg, 'sg'); f = await frame('adsK=0')
        rec(f'{w} asset {label}: Breacher still renders via Three', f['w'] == 'sg' and f['over'] == f['frames'] and f['gunLegacy'] == 0, f)
        await pg.evaluate("me.w[1]=mkWepL('pis',{},[]);me.wi=1")
        f = await frame('adsK=0')
        rec(f'{w} asset {label}: P9 still renders via Three', f['w'] == 'pis' and f['over'] == f['frames'] and f['gunLegacy'] == 0, f)
        rec(f'{w} asset {label}: warning logged, no page errors', any(cfg['warn'] in x for x in warns) and not errs, (warns[:3], errs[:2]))
        await br.close()

async def main():
    args = sys.argv[1:]
    dist = args[0] if args and '/' in args[0] or args and args[0] == 'dist' else 'dist'
    weapons = [a for a in args if a in CFG] or list(CFG)
    for w in weapons: await weapon_suite(dist, w)
    print('ALL PASS' if all(R) else 'SOME FAILED')
    sys.exit(0 if all(R) else 1)
asyncio.run(main())
