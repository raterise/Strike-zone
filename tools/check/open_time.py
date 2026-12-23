"""How long the game takes to open on a stand-in for a weak laptop (processor slowed 4x, 20 Mbit/s): menu on screen, longest freeze in the
12 s after, megabytes fetched by then, and how long starting a Mall match takes. Only compare numbers from the same machine.
  VERCEL_ENV=preview sh deploy.sh && python3 tools/check/open_time.py dist"""
import asyncio,sys,json,time
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
async def main(root):
  with ThreadingHTTPServer(("127.0.0.1",0),partial(Q,directory=root)) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
      b=await p.chromium.launch(args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
      ctx=await b.new_context(viewport={"width":1280,"height":720});pg=await ctx.new_page();cdp=await ctx.new_cdp_session(pg)
      by=[0];cdp.on('Network.dataReceived',lambda e:by.__setitem__(0,by[0]+max(e['encodedDataLength'],0)))
      await cdp.send('Network.enable')
      await cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':20,'downloadThroughput':20e6/8,'uploadThroughput':5e6/8})
      await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
      await pg.route("https://**/*",lambda r:r.abort());errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:100]))
      # two painted frames after the menu button exists = menu really on screen; then longest freeze in the next 12 s
      await pg.add_init_script("""(()=>{const t=()=>{if(document.getElementById('quickPlay')&&document.readyState!=='loading')requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__menu=performance.now();let l=performance.now(),m=0;const f=()=>{const n=performance.now();m=Math.max(m,n-l);l=n;window.__freeze=m;requestAnimationFrame(f)};f()}));else setTimeout(t,20)};t()})()""")
      await pg.goto(f"http://127.0.0.1:{s.server_port}/",wait_until='commit',timeout=200000)
      await pg.wait_for_function("window.__menu",timeout=200000,polling=100);mb=by[0]/1e6
      await pg.wait_for_timeout(12000)
      r=await pg.evaluate("()=>({menu_s:+(__menu/1000).toFixed(1),longestFreeze_s:+(__freeze/1000).toFixed(1)})");r['MB_at_menu']=round(mb,1)
      t=await pg.evaluate("async()=>{S.mode='ffa';S.map='mall';save();const t=performance.now();startMatch(false);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return +((performance.now()-t)/1000).toFixed(1)}");r['mallMatchStart_s']=t
      print(json.dumps(r),errs[:2]);await b.close()
asyncio.run(main(sys.argv[1]))
