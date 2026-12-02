#!/usr/bin/env python3
"""Hornet SMG viewmodel checks (needs VERCEL_ENV=preview sh deploy.sh first): python3 tests/viewmodel/hornet.py [DIST]"""
import asyncio, sys, json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
POSE = "me.x=-22;me.z=-3;me.y=0;me.visY=0;me.yaw=0.95;me.pitch=-0.06;me.vx=me.vz=0;me.hp=100;me.dead=false;me.prot=1e9;"
R = []
PW = async_playwright()
def rec(n, ok, d=''):
    R.append(ok); print(('PASS ' if ok else 'FAIL ') + n + (f'  {d}' if d != '' else ''), flush=True)
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
# Count legacy gun/mag/akimbo draws and hand draws that happen AFTER the overlay call for the current frame.
HOOK = """(()=>{window.__c={frames:0,over:0,gunAfter:0,magAfter:0,handAfter:0,handLegacy:0,gunLegacy:0};let st=null;
 const orr=render; render=function(){st=null;return orr.apply(this,arguments)};
 const od=draw; draw=function(item){ try{ if(st!==null&&me&&state==='play'){ const c=curW(me);
   if(item===gunMeshFor(c)){ st?window.__c.gunAfter++:window.__c.gunLegacy++ }
   else if(item===magMeshFor(c)&&st)window.__c.magAfter++;
   else if(item===((opMesh(opOf(me))&&opMesh(opOf(me)).hand)||M.hand))st?window.__c.handAfter++:window.__c.handLegacy++ } }catch(e){} return od.apply(this,arguments) };
 const orv=renderThreeViewmodel; renderThreeViewmodel=function(){ const r=orv.apply(this,arguments); st=!!r; if(r)window.__c.over++; window.__c.frames++; return r };})()"""
async def run(dist, query, block=None, name=''):
    srv = ThreadingHTTPServer(('127.0.0.1', 0), partial(Q, directory=dist)); Thread(target=srv.serve_forever, daemon=True).start()
    if True:
        p = await PW.start()
        br = await p.chromium.launch(args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await br.new_page(viewport={'width':1280,'height':720})
        errs=[]; warns=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: warns.append(m.text) if m.type=='warning' else None)
        await pg.add_init_script("window.requestAnimationFrame=()=>0;window.__noPause=1;")
        async def route(r):
            u=r.request.url
            if block and block in u: return await r.abort()
            if '127.0.0.1' in u: return await r.continue_()
            await r.abort()
        await pg.route('**/*', route)
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/'+query)
        if 'three' in query:
            try: await pg.wait_for_selector('#sz-three-viewmodel', state='attached', timeout=15000)
            except Exception: pass
            await pg.wait_for_timeout(2500)
        await pg.evaluate("S.map='ashfall';S.gfx='high';S.gfxUser=true;resize()")
        await pg.click('#quickPlay'); await pg.wait_for_function("state==='play'")
        await pg.evaluate(f"preT=0;{POSE}for(const p of players)if(p!==me){{p.dead=true;p.x=999;p.z=999}};adsK=0;mouse.r=false;"+HOOK)
        async def frame(js='', n=3):
            await pg.evaluate("Object.assign(window.__c,{frames:0,over:0,gunAfter:0,magAfter:0,handAfter:0,handLegacy:0,gunLegacy:0})")
            for _ in range(n):
                await pg.evaluate(f"(()=>{{{POSE}curW(me).cd=0;{js};T=Math.floor(T)+1;render();hud();overlay()}})()")
            return await pg.evaluate("({...window.__c,w:curW(me).id,vis:(()=>{const c=document.querySelector('#sz-three-viewmodel');return !!c&&getComputedStyle(c).display!=='none'&&c.style.visibility!=='hidden'&&c.style.opacity!=='0'})()})")
        return pg, frame, errs, warns, br
async def equip(pg, wid, att=None):
    await pg.evaluate("(a)=>{me.w[0]=mkWepL(a[0],a[1],[]);me.wi=0}", [wid, att or {}])
async def main():
    dist = sys.argv[1] if len(sys.argv) > 1 else 'dist'
    AR = {'under': 'grip', 'mag': 'ext'}
    # 1. flag on: VK-12 -> Hornet -> P9 -> VK-12
    pg, frame, errs, warns, br = await run(dist, '?viewmodel=three')
    await equip(pg, 'ar', AR); a1 = await frame('adsK=0')
    await equip(pg, 'smg'); h = await frame('adsK=0')
    await pg.evaluate("swapW(me,1)"); p = await frame('adsK=0')
    await pg.evaluate("me.w[0]=mkWepL('ar',{under:'grip',mag:'ext'},[]);swapW(me,0)"); a2 = await frame('adsK=0')
    rec('flag on: VK-12 draws once via Three', a1['w']=='ar' and a1['over']==a1['frames'] and a1['gunAfter']==0 and a1['gunLegacy']==0 and a1['handAfter']==0, a1)
    rec('flag on: Hornet draws once via Three with no legacy gun, magazine or hands', h['w']=='smg' and h['over']==h['frames'] and h['gunAfter']==0 and h['magAfter']==0 and h['gunLegacy']==0 and h['handAfter']==0, h)
    rec('flag on: P9 draws once via Three with its single right hand', p['w']=='pis' and p['over']==p['frames'] and p['gunAfter']==0 and p['magAfter']==0 and p['gunLegacy']==0 and p['handAfter']==p['frames'], p)
    rec('flag on: back to VK-12 draws once via Three', a2['w']=='ar' and a2['over']==a2['frames'] and a2['gunAfter']==0 and a2['gunLegacy']==0 and a2['handAfter']==0, a2)
    # hip, ADS, flash, reload on the Hornet
    await equip(pg, 'smg')
    ads = await frame('adsK=1')
    rec('Hornet ADS: drawn by Three without legacy gun or hands', ads['over']==ads['frames'] and ads['gunAfter']==0 and ads['gunLegacy']==0 and ads['handAfter']==0, ads)
    rec('Hornet irons display without the default white dot', await pg.evaluate("$('c0').style.opacity==='0'"))
    movement = await pg.evaluate("""() => {
        const original = threeViewmodel.render;
        const positions = [];
        threeViewmodel.render = function(pose) {
            const m = pose.matrix;
            const sightY = .116;
            const yAdjust = .75 * (pose.legacySightY - sightY);
            const screenY = z => (m[5]*sightY + m[9]*z + m[13] + yAdjust)
                / -(m[6]*sightY + m[10]*z + m[14]);
            positions.push([screenY(.14), screenY(-.389)]);
            return original.call(this, pose);
        };
        try {
            recoil = 0; render();
            recoil = .04; render();
            return positions[1].map((value, index) => value - positions[0][index]);
        } finally {
            recoil = 0;
            threeViewmodel.render = original;
        }
    }""")
    rec('Hornet ADS recoil moves rear and front sights up together',
        min(movement) > .01 and max(movement) < min(movement) * 1.5, movement)
    fl = await frame('adsK=0;flashT=1;')
    rec('Hornet flash frame: drawn by Three, legacy gun not drawn', fl['over']==fl['frames'] and fl['gunAfter']==0 and fl['gunLegacy']==0, fl)
    rl = await frame('adsK=0;curW(me).mag=10;curW(me).rl=WS(curW(me)).rl*0.5')
    rec('Hornet mid-reload: Three draws without legacy magazine, gun or hands', rl['over']==rl['frames'] and rl['magAfter']==0 and rl['gunAfter']==0 and rl['handAfter']==0, rl)
    # attachments: magazine-slot attachments stay on Three; every other attachment keeps the legacy Hornet
    for att, three in (({'mag': 'ext'}, True), ({'mag': 'fast'}, True), ({'laser': 'tac'}, False), ({'stock': 'light'}, False),
                       ({'optic': 'reflex'}, False), ({'muzzle': 'supp'}, False), ({'under': 'grip'}, False), ({'laser': 'tac', 'stock': 'light', 'mag': 'fast'}, False)):
        await equip(pg, 'smg', att); f = await frame('adsK=0')
        ok = (f['over']==f['frames'] and f['gunLegacy']==0 and f['gunAfter']==0) if three else (f['over']==0 and f['gunLegacy']>0 and f['handLegacy']==2*f['frames'])
        rec(f'Hornet {json.dumps(att)}: {"Three" if three else "legacy"}', ok, f)
    for variant in ('smg2', 'smg3', 'smg4'):
        await equip(pg, variant); f = await frame('adsK=0')
        rec(f'{variant}: base SMG draws once via Three with its own rig',
            f['over']==f['frames'] and f['gunLegacy']==0 and f['gunAfter']==0 and f['handAfter']==0, f)
    rec('no page errors (flag on)', not errs, errs[:2])
    rec('no Hornet warnings (flag on)', not any('Hornet' in w for w in warns), warns[:2])
    await br.close()
    # 2. flag off
    pg, frame, errs, warns, br = await run(dist, '')
    await equip(pg, 'smg'); f = await frame('adsK=0')
    rec('flag off: Hornet uses the legacy gun and both hands, no overlay', f['w']=='smg' and f['over']==0 and f['gunLegacy']>0 and f['handLegacy']==2*f['frames'] and not await pg.evaluate("!!document.querySelector('#sz-three-viewmodel')"), f)
    await br.close()
    # 3. Hornet asset fails to load: legacy Hornet; VK-12 and P9 still use Three
    pg, frame, errs, warns, br = await run(dist, '?viewmodel=three', block='szd-hornet-smg.glb')
    await equip(pg, 'smg'); f = await frame('adsK=0')
    rec('Hornet asset blocked: legacy Hornet drawn, overlay not used for it', f['w']=='smg' and f['over']==0 and f['gunLegacy']>0 and f['handAfter']==0 and f['handLegacy']==2*f['frames'], f)
    await equip(pg, 'ar', AR); f = await frame('adsK=0')
    rec('Hornet asset blocked: VK-12 still renders via Three once', f['w']=='ar' and f['over']==f['frames'] and f['gunLegacy']==0 and f['gunAfter']==0, f)
    await pg.evaluate("swapW(me,1)"); f = await frame('adsK=0')
    rec('Hornet asset blocked: P9 still renders via Three once', f['w']=='pis' and f['over']==f['frames'] and f['gunLegacy']==0 and f['gunAfter']==0 and f['handAfter']==f['frames'], f)
    rec('Hornet asset blocked: warning logged, no page errors', any('Hornet unavailable' in w for w in warns) and not errs, (warns[:2], errs[:2]))
    await br.close()
    print('ALL PASS' if all(R) else 'SOME FAILED')
    sys.exit(0 if all(R) else 1)
asyncio.run(main())
