"""Fixed-camera pictures of Saltworks on chosen presets, for the Ultra work.
usage: python3 tools/look/saltworks_views.py OUTDIR [preset ...]   (default: ultra high; 960x540)
ONLY=a,b picks views; ROOTDIR points at another checkout; SIZE=WxH; EVAL=js runs once per preset after the map loads.
Views are (name, x, z, floor y, yaw, pitch); yaw 0 looks toward -z (the north bay)."""
import asyncio,sys,os,json,base64
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
OUT=sys.argv[1];PRESETS=sys.argv[2:] or ['ultra','high']
ROOT=os.environ.get('ROOTDIR') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W,H=map(int,os.environ.get('SIZE','960x540').split('x'))
os.makedirs(OUT,exist_ok=True)
INIT="window.requestAnimationFrame=()=>0;performance.now=(()=>{let t=0,fz=0;window.__T=v=>{t=v;fz=v>=1e6};return()=>fz?t:t+=16.7})();Math.random=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();"
P=3.14159
VIEWS=[
 ('a_spawn_n',      0,-21.5,0,  P,      .02),
 ('a_spawn_s',      0, 21.5,0,  0,      .02),
 ('b_bay_n',      -10,-20,  0,  P*1.35, .0),
 ('c_exit_n',      -7,-15,  0,  P*1.02, -.02),
 ('c_exit_s',      -7, 15,  0,  P*-.02, -.02),
 ('d_mid_n',        3,-10.6,0,  P*1.05, -.05),
 ('d_mid_s',        3, 10.6,0,  P*-.05, -.05),
 ('e_flag_w',      -8.5,2,  0,  P*1.55, -.08),
 ('f_flag_e',      11,-2.6, 0,  P*.45,  -.05),
 ('g_heap',        -4.2,6.4,0,  P*.25,  -.3),
 ('h_gantry_up',    2,-3,   0,  P*.85,  .55),
 ('i_ground',      -9,8.5,  0,  P*1.75, -.6),
 ('j_pump_out',    -9.5,-6, 0,  P*.62,  .05),
 ('k_pump_in',    -17,-7.6, 0,  P*.93,  -.02),
 ('l_pump_mach',  -17.6,2.6,0,  P*.42,  -.12),
 ('m_pump_win',   -19,-3.5, 0,  P*1.35, .0),
 ('n_tankrow',     15.5,-13,0,  P*1.15, .0),
 ('o_dock',        18.6,-6, 1.2,P*1.0,  -.1),
 ('p_tank_close',  18.9,13.6,0, P*1.62, .12),
 ('q_steps',       14.6,11.6,0, P*-.2,  -.15),
 ('r_fence_close', 23,-22.6,0,  P*1.3,  .05),
 ('s_silo_up',     -3.6,-9.4,0, P*1.88, .55),
 ('t_baffle',     -13,-17.0,0,  P*1.04, -.05),
 ('u_shelter_up',   3,-19.6,0,  P*.1,   .5),
 ('v_divider',     10.8,5,  0,  P*1.7,  -.05),
 ('w_barrel',      -8.8,-23,0,  P*.4,   -.25),
 ('x_bags',        -1.2,-10.3,0,P*.55,  -.4),
 ('y_dock_side',   14.4,3,  0,  P*1.6,  -.12),
 ('z_top',          0,30,  22,  0,      -.75),
]
async def main():
  res={}
  with ThreadingHTTPServer(("127.0.0.1",0),partial(Q,directory=ROOT)) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
      b=await p.chromium.launch(args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
      pg=await b.new_page(viewport={"width":W,"height":H});await pg.add_init_script(INIT)
      errs=[];pg.on("pageerror",lambda e:errs.append(str(e)));pg.on("console",lambda m:errs.append(m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'ERR_FAILED' not in m.text and '404' not in m.text else None)
      await pg.route("https://**/*",lambda r:r.abort())
      await pg.goto(f"http://127.0.0.1:{s.server_port}/");await pg.wait_for_selector("#quickPlay")
      for ps in PRESETS:
        res[ps]=await pg.evaluate(f"""async()=>{{S.map='saltworks';S.gfx='{ps}';S.drs=false;DRS.scale=1;__T(1e6);Math.random=(()=>{{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647}})();MAPID='';startMatch(true);if(MAPID!=='saltworks')genMapOnce('saltworks');preT=0;players=[me];me.prot=1e9;$('hud').hidden=true;resize();
          render();for(let i=0;i<60&&typeof TEXA!=='undefined'&&TEXMAPS[texKey(MAPID)]&&!TEXA.ready;i++)await new Promise(r=>setTimeout(r,100));for(let i=0;i<30&&S.gfx==='ultra'&&!(typeof SWD!=="undefined"?SWD.t:UDEC.t);i++)await new Promise(r=>setTimeout(r,100));
          return {{mapid:MAPID,coll:COLL.length,tris:staticMesh.n/3,glow:glowMesh.n/3}}}}""")
        if os.environ.get('EVAL'):print(ps,await pg.evaluate(os.environ['EVAL']))
        ONLY=os.environ['ONLY'].split(',') if os.environ.get('ONLY') else None
        for (nm,x,z,y,yaw,pit) in VIEWS:
          if ONLY and not any(nm==o or nm.split('_')[0]==o for o in ONLY):continue
          d=await pg.evaluate(f"""()=>{{__T(2e6);const hold=()=>{{me.x={x};me.z={z};me.y={y};me.vx=me.vy=me.vz=0;me.yaw={yaw};me.pitch={pit}}};for(let j=0;j<4;j++){{hold();if('{nm}'!=='z_top')try{{update(1/60)}}catch(e){{}};hold();if(j===3)render()}};return document.querySelector('canvas').toDataURL('image/jpeg',.92)}}""")
          open(f"{OUT}/{ps}_{nm}.jpg",'wb').write(base64.b64decode(d.split(',')[1]))
      print(json.dumps(res),"errors",errs[:6]);await b.close()
asyncio.run(main())
