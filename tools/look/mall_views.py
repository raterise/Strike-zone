"""Fixed-camera pictures of Mall on chosen presets, for the Ultra work.
usage: python3 tools/look/mall_views.py OUTDIR [preset ...]   (default: ultra high; 960x540)
Views are (name, world x, z, eye-floor y, yaw, pitch). World = plan - (56,40)."""
import asyncio,sys,os,json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
OUT=sys.argv[1];PRESETS=sys.argv[2:] or ['ultra','high']
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.makedirs(OUT,exist_ok=True)
INIT="window.requestAnimationFrame=()=>0;performance.now=(()=>{let t=0;return()=>t+=16.7})();Math.random=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();"
P=3.14159
VIEWS=[
 ('atrium_floor',   0, 6, 0,  0,   -.02),
 ('atrium_up',      0, 5, 0,  P*.25, .9),
 ('atrium_low',    -6, 0, 0,  P*.5, .12),
 ('ring_balcony',   0,-11.5,4.5, P*.5,-.1),
 ('wing_west',    -38,-4, 0, -P*.5, -.03),
 ('wing_inner',   -20, 3, 0, -P*.5, -.03),
 ('store_void',   -22,-13,0,  P*.5,  .15),
 ('store_upper',  -22,-16,4.5,P*.5, -.08),
 ('carpark_deck', -20,-32,3.2, 0,   -.05),
 ('carpark_under',-20,-30,0,  P*.5, .05),
 ('lot_open',     -30,-36,0,  P*.5, -.02),
 ('puddle_low',    -8, 7, 0, -P*.5, .2),
 ('service',      -16,18, 0, -P*.5, -.02),
 ('dock',         -20,34, 0, -P*.5, -.03),
 ('wall_close',   -38,-10,0,  P,    -.02),
]
async def main():
  res={}
  with ThreadingHTTPServer(("127.0.0.1",0),partial(Q,directory=ROOT)) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
      b=await p.chromium.launch(args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
      pg=await b.new_page(viewport={"width":960,"height":540});await pg.add_init_script(INIT)
      errs=[];pg.on("pageerror",lambda e:errs.append(str(e)))
      await pg.route("https://**/*",lambda r:r.abort())
      await pg.goto(f"http://127.0.0.1:{s.server_port}/");await pg.wait_for_selector("#quickPlay")
      for ps in PRESETS:
        await pg.evaluate(f"S.map='mall';S.gfx='{ps}';S.drs=false;DRS.scale=1;startMatch(true);preT=0;players=[me];me.prot=1e9;$('hud').hidden=true;resize()")
        info=await pg.evaluate("({spawns:SPAWNS.length,coll:COLL.length,mapid:MAPID})");res[ps]=info
        ONLY=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
        for (nm,x,z,y,yaw,pit) in VIEWS:
          if ONLY and nm not in ONLY:continue
          d=await pg.evaluate(f"""()=>{{for(let j=0;j<24;j++){{me.x={x};me.z={z};if(j===0)me.y={y};me.vx=me.vz=0;me.yaw={yaw};me.pitch={pit};try{{update(1/60)}}catch(e){{}};me.yaw={yaw};me.pitch={pit};render()}};return document.querySelector('canvas').toDataURL('image/jpeg',.9)}}""")
          import base64;open(f"{OUT}/{ps}_{nm}.jpg",'wb').write(base64.b64decode(d.split(',')[1]))
      print(json.dumps(res),"errors",errs);await b.close()
asyncio.run(main())
