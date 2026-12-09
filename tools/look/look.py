"""Fixed-camera pictures of every map for lighting work.
usage: python3 tools/look/look.py OUTDIR [index.html dir]   (High preset, 960x540, fixed views)"""
import asyncio,sys,os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
OUT=sys.argv[1];D=sys.argv[2] if len(sys.argv)>2 else os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.makedirs(OUT,exist_ok=True)
INIT="window.requestAnimationFrame=()=>0;performance.now=(()=>{let t=0;return()=>t+=16.7})();Math.random=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();"
INSIDE={'ashfall':[(-31,-23.5,0),(-22,-37,0),(20,-25,0),(20,17,0),(29,17,0),(44,14,0)],'neon':[(-18.4,-4,3.5),(18.4,4,3.5),(-24,0,3.5)]}
async def main():
  with ThreadingHTTPServer(("127.0.0.1",0),partial(Q,directory=D)) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
      b=await p.chromium.launch(args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
      pg=await b.new_page(viewport={"width":960,"height":540});await pg.add_init_script(INIT)
      errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
      await pg.route("https://**/*",lambda r:r.abort())
      await pg.goto(f"http://127.0.0.1:{s.server_port}/");await pg.wait_for_selector("#quickPlay")
      for mp in ['aegean','ashfall','yard','neon']:
        await pg.evaluate(f"S.map='{mp}';S.gfx='high';S.drs=false;DRS.scale=1;startMatch(true);preT=0;players=[me];me.prot=1e9;$('hud').hidden=true;resize()")
        n=await pg.evaluate("SPAWNS.length")
        for k,i in enumerate(sorted(set([0,n//3,(2*n)//3,n-1]))):
          for face in ['in','out']:
            await pg.evaluate(f"""()=>{{const sp=SPAWNS[{i}];const dx=-sp[0],dz=-sp[1],L=Math.hypot(dx,dz)||1;const s={'1' if face=='in' else '-1'};
              for(let j=0;j<20;j++){{me.x=sp[0];me.z=sp[1];me.vx=me.vz=0;me.yaw=Math.atan2(-dx*s/L,-dz*s/L);me.pitch=-.05;try{{update(1/60)}}catch(e){{}};render()}}}}""")
            await pg.screenshot(path=f"{OUT}/{mp}_{k}{face}.png")
        for k,(x,z,y) in enumerate(INSIDE.get(mp,[])):
          for face,yaw in [('a',0),('b',1.5708)]:
            await pg.evaluate(f"""()=>{{for(let j=0;j<20;j++){{me.x={x};me.z={z};if(j===0)me.y={y};me.vx=me.vz=0;me.yaw={yaw};me.pitch=-.05;try{{update(1/60)}}catch(e){{}};render()}}}}""")
            await pg.screenshot(path=f"{OUT}/{mp}_r{k}{face}.png")
      print("errors",errs);await b.close()
asyncio.run(main())
