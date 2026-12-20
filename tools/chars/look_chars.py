"""Pictures of the skinned operators in a match, for checking the model, poses and gun hold.
usage: python3 tools/chars/look_chars.py OUTDIR [map] [op]     (needs playwright + chromium, like tools/look)"""
import asyncio, sys, os, json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
OUT = sys.argv[1]; MAP = sys.argv[2] if len(sys.argv) > 2 else 'yard'; OP = sys.argv[3] if len(sys.argv) > 3 else 'vet'; SUNLIT = 'sun' in sys.argv[4:]; MIX = 'mix' in sys.argv[4:]  # sun: look away from the sun; mix: every other one uses the old box model
os.makedirs(OUT, exist_ok=True)
INIT = "window.requestAnimationFrame=()=>0;performance.now=(()=>{let t=0;return()=>t+=16.7})();Math.random=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();localStorage.setItem('szChars','new');"
# (name, lateral offset, distance, facing (0 = towards camera, 1.57 = side on), state)
LINE = [('throw', -2.6, 5.0, .5, {'throws': True}), ('walk', -1.3, 5.4, .6, {'vx': 1.9}), ('run', 0, 5.0, 1.57, {'vx': 4.8}), ('sprint', 1.3, 5.4, -1.57, {'vx': 7, 'sprint': True}),
        ('crouchwalk', 2.6, 5.0, .4, {'crouch': True, 'side': 1.5}), ('dive', -2.0, 8.0, 1.57, {'vx': 6, 'prone': True, 'ground': False, 'vy': 1}), ('prone', 0, 8.5, 1.57, {'prone': True, 'vx': .5}), ('dead', 2.2, 8.0, 0, {'dead': True})]
async def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Q, directory=ROOT)) as s:
        Thread(target=s.serve_forever, daemon=True).start()
        async with async_playwright() as p:
            b = await p.chromium.launch(args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
            pg = await b.new_page(viewport={"width": 1280, "height": 720}); await pg.add_init_script(INIT)
            errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type in ('warning', 'error') and errs.append(m.text))
            await pg.route("https://**/*", lambda r: r.abort())
            await pg.goto(f"http://127.0.0.1:{s.server_port}/"); await pg.wait_for_selector("#quickPlay")
            for gfx in ['high', 'low']:
                await pg.evaluate(f"window.SPI={os.environ.get('SPI','0')}");await pg.evaluate(f"window.SUNLIT={'true' if SUNLIT else 'false'}");await pg.evaluate(f"S.map='{MAP}';S.gfx='{gfx}';S.drs=false;DRS.scale=1;startMatch(true);preT=0;me.prot=0;$('hud').hidden=true;resize()")
                await pg.evaluate("()=>{const sp=SPAWNS[+(window.SPI||0)%SPAWNS.length];for(let j=0;j<30;j++){me.x=sp[0];me.z=sp[1];me.vx=me.vz=0;const dx=SUNLIT?-SUN[0]:-sp[0],dz=SUNLIT?-SUN[2]:-sp[1],L=Math.hypot(dx,dz)||1;me.yaw=Math.atan2(-dx/L,-dz/L);me.pitch=-.08;try{update(1/60)}catch(e){};render()}}")
                line = json.dumps(LINE)
                await pg.evaluate(f"""()=>{{const L={line};const fw=[-Math.sin(me.yaw),-Math.cos(me.yaw)],rt=[-fw[1],fw[0]];
                  const others=players.filter(q=>q!==me);while(others.length<L.length){{const q=mkPlayer('b'+others.length,true,[1,.3,.25],PRIMS[0]);players.push(q);others.push(q)}}
                  players.length=0;players.push(me);
                  L.forEach(([nm,lat,dist,face,st],i)=>{{const q=others[i];Object.assign(q,{{x:me.x+fw[0]*dist+rt[0]*lat,z:me.z+fw[1]*dist+rt[1]*lat,y:me.y,vx:0,vz:0,vy:0,pitch:0,crouch:false,prone:false,dead:false,prot:0,respT:9,op:{'(i%2?"soldier":"'+OP+'")' if MIX else repr(OP)},col:i%2?[.3,.6,1]:[1,.35,.25]}},st);
                    q.yaw=me.yaw+Math.PI+face;if(st.vx){{q.vx=-Math.sin(q.yaw)*st.vx;q.vz=-Math.cos(q.yaw)*st.vx}}if(st.side){{q.vx=Math.cos(q.yaw)*st.side;q.vz=-Math.sin(q.yaw)*st.side}}players.push(q)}});window.__L=L}}""")
                for k in range(130):
                    if k == 128: await pg.evaluate("players.filter(q=>q.throws).forEach(q=>nades.push({kind:'frag',x:q.x,y:q.y+1.5,z:q.z,vx:0,vy:0,vz:0,t:9,from:q}))")
                    await pg.evaluate("render()")
                await pg.screenshot(path=f"{OUT}/{OP}_{MAP}_{gfx}.png")
                # close-up of the idle one and the runner
                for nm, idx in [('close_idle', 1), ('close_run', 3), ('close_dive', 6)]:
                    await pg.evaluate(f"()=>{{const q=players[{idx}];const fw=[-Math.sin(me.yaw),-Math.cos(me.yaw)];window.__s=[me.x,me.z];me.x=q.x-fw[0]*2.1;me.z=q.z-fw[1]*2.1;for(let k=0;k<6;k++)render();}}")
                    await pg.screenshot(path=f"{OUT}/{OP}_{MAP}_{gfx}_{nm}.png")
                    await pg.evaluate("()=>{me.x=__s[0];me.z=__s[1]}")
                if gfx == 'high':
                    t = await pg.evaluate("()=>{const t0=Date.now();for(let k=0;k<30;k++)render();return (Date.now()-t0)/30}")
                    print('render ms/frame (swiftshader, not a real GPU):', round(t, 1))
            print("errors", errs[:8]); await b.close()
asyncio.run(main())
