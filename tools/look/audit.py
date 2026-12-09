"""Map audit: walk-through solids, invisible walls, flickering coplanar faces. usage: python3 tools/look/audit.py [map ...] [--json out.json]"""
import asyncio,sys,os,json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
args=[a for a in sys.argv[1:] if not a.startswith('--')];out=sys.argv[sys.argv.index('--json')+1] if '--json' in sys.argv else None
if out in args:args.remove(out)
maps=args or ['aegean','ashfall','neon','yard']
async def main():
  with ThreadingHTTPServer(("127.0.0.1",0),partial(Q,directory=ROOT)) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
      b=await p.chromium.launch(args=["--no-sandbox"]);pg=await b.new_page()
      await pg.route("https://**/*",lambda r:r.abort())
      await pg.goto(f"http://127.0.0.1:{s.server_port}/");await pg.wait_for_selector("#quickPlay")
      await pg.add_script_tag(path=os.path.join(ROOT,'tools','look','audit.js'))
      res={}
      for m in maps:
        r=await pg.evaluate(f"mapAudit('{m}')");res[m]=r
        print(f"{m:8s} boxes {r['boxes']:5d} colliders {r['colliders']:5d} | walk-through {len(r['walkThrough']):3d} | invisible {len(r['invisible']):3d} | flicker spots {len(r['zfight']):3d} (same-colour overlaps {r['zfightSameColour']})")
      if out:json.dump(res,open(out,'w'),indent=1)
      await b.close()
asyncio.run(main())
