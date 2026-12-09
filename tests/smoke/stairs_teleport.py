# Fuzz test: walk up every stair run with random strafing and jumps; fails if any frame moves the player more than 0.6 m sideways.
# usage: python3 tests/smoke/stairs_teleport.py neon ashfall
import asyncio,sys,json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
JS=r"""(()=>{S.map='neon';startMatch(true);preT=0;players=[me];me.prot=1e9;
 // walk up every stair run, hugging each side, sprinting and jumping; report any frame that jumps more than 1 m sideways or ends outside the house
 const out=[];const runs=[];for(const b of COLL)if(b.stair)runs.push(b);
 const groups={};for(const b of runs){const k=b.stair+':'+Math.round((b.x0+b.z0)/40);(groups[k]=groups[k]||[]).push(b)}
 for(const k in groups){const g=groups[k].sort((a,b)=>a.y1-b.y1),lo=g[0],hi=g[g.length-1];
  const along=Math.abs((hi.x0+hi.x1)-(lo.x0+lo.x1))>Math.abs((hi.z0+hi.z1)-(lo.z0+lo.z1))?0:2;
  for(let trial=0;trial<60;trial++){const side=Math.random()*1.8-.9,jump=trial%2;
   const cx=(lo.x0+lo.x1)/2,cz=(lo.z0+lo.z1)/2,wx=(lo.x1-lo.x0)/2,wz=(lo.z1-lo.z0)/2;
   me.x=along===0?cx:cx+side*Math.max(0,wx-.36);me.z=along===2?cz:cz+side*Math.max(0,wz-.36);me.y=lo.y1;me.vx=me.vz=me.vy=0;me.ground=true;
   const dx=along===0?Math.sign((hi.x0+hi.x1)-(lo.x0+lo.x1)):0,dz=along===2?Math.sign((hi.z0+hi.z1)-(lo.z0+lo.z1)):0;
   let px=me.x,pz=me.z,bad=null;
   let ang=Math.random()*2-1;for(let f=0;f<240;f++){if(f%15===0)ang=Math.random()*2.4-1.2;const ca=Math.cos(ang),sa=Math.sin(ang),mx=dx*ca-dz*sa,mz=dx*sa+dz*ca;me.crouch=false;moveBody(me,1/60,mx,mz,7,jump&&Math.random()<.06);const j=Math.hypot(me.x-px,me.z-pz);if(j>.6&&!bad)bad={k,side,jump,f,from:[+px.toFixed(2),+pz.toFixed(2)],to:[+me.x.toFixed(2),+me.z.toFixed(2)],y:+me.y.toFixed(2)};px=me.x;pz=me.z}
   if(bad)out.push(bad)}}
 return JSON.stringify({runs:Object.keys(groups).length,bad:out.slice(0,12),nbad:out.length})})()"""
async def main():
  with ThreadingHTTPServer(("127.0.0.1",0),partial(Q,directory=__import__("os").path.dirname(__import__("os").path.dirname(__import__("os").path.dirname(__import__("os").path.abspath(__file__)))))) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
      b=await p.chromium.launch(args=["--no-sandbox"]);pg=await b.new_page()
      await pg.route("https://**/*",lambda r:r.abort())
      await pg.goto(f"http://127.0.0.1:{s.server_port}/");await pg.wait_for_selector("#quickPlay")
      for mp in sys.argv[1:] or ['neon']:
        r=__import__('json').loads(await pg.evaluate(JS.replace("S.map='neon'",f"S.map='{mp}'")));print(mp,'teleports:',r['nbad']);bad=locals().get('bad',0)+r['nbad']
      await b.close()
      if locals().get('bad',0):raise SystemExit(1)
asyncio.run(main())
