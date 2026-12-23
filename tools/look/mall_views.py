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
ROOT=os.environ.get('ROOTDIR') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.makedirs(OUT,exist_ok=True)
INIT="window.requestAnimationFrame=()=>0;performance.now=(()=>{let t=0,fz=0;window.__T=v=>{t=v;fz=v>=1e6};return()=>fz?t:t+=16.7})();Math.random=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();"
P=3.14159
VIEWS=[
 ('a_concourse_w',  -32,-6, 0, -P*.5, -.03),
 ('b_shop_clothes', -38,-8, 0,  0,     .12),
 ('c_shop_closed',  -32,-7, 0,  0,     .05),
 ('d_pharmacy',     -38, 0, 0,  P,     .12),
 ('e_dept_front',  -21.5,3, 0,  0,     .1),
 ('f_dept_inside',  -19,-16,0,  P*.5,  .0),
 ('g_atrium',         0, 8, 0,  0,    -.02),
 ('h_ring',           0,-11.6,4.5,P,  -.12),
 ('i_ceiling',      -22,8.5,0, -P*.5,  .45),
 ('j_lot',          -36,-31,0, -P*.5, -.03),
 ('k_deck',         -20,-32,3.2,P,    -.05),
 ('l_under_deck',   -24,-31,0, -P*.5,  .02),
 ('m_bus',            0,-26,0,  0,     .1),
 ('n_facade',       -10,-30,0,  P,     .05),
 ('o_dock',         -30,34, 0, -P*.35,  .0),
 ('p_service',      -31,18, 0, -P*.5,  .0),
 ('q_entrance',     -51, 0, 0, -P*.5,  .05),
 ('r_exit_sign',    -34,-3, 0,  P*.5,  .15),
 ('s_floor_low',     -8, 7, 0, -P*.5, -.25),
 ('t_car_close',    -46.5,-32.5,0, P*.5, -.1),
 ('y_store_upper',  -22,-18,4.5, P,    -.05),
 ('z_wing_e',        30, 4, 0,  P*.5,  .0),
 ('h2_ring_down',     5,-10.9,4.5, P*.9, -.45),
 ('g2_atrium_wall',   -3, 5, 0,  -P*.3, .12),
 ('e2_stairs',       -12,-2, 0,  -P*.35, .0),
 ('n1_hole',       -11.5,8.5,4.5, -P*.5, -.35),
 ('n2_shelf',      -26.3,-14.6,0, 0, -.05),
 ('n3_dockdoors',  -20,29,0, 0, .1),
 ('n4_busfront',   -10,-29.5,0, -P*.5, .0),
 ('n5_backstairs',  22,16.5,4.5, P*.75, -.3),
 ('r1_wall',       -27,17.6,0, -P*.3, .05),
 ('r2_grass',      -5,6.5,0, -P*.3, -.38),
 ('r3_pillar',     -22.2,-30.2,0, -P*.3, -.05),
 ('r4_floor',      -24,2,0, -P*.5, -.4),
 ('t1_tree_up',     -7,7,0, -P*.25, .75),
 ('t2_tree_far',   -30,5,0, -P*.5, .22),
 ('gl1_ring_in',    11.4,0,4.5,  P*.5, -.18),
 ('gl2_ring_up',     0, 7.5, 0,  0,     .38),
 ('gl3_balcony',    -33,-5.5,0, 0,     .38),
 ('gl5_upper',      -34,-10.6,4.5, P*.5+.5, -.2),
 ('gl4_ring_along',  11.2,-2,4.5, P*.08, -.12),
 ('bx1_planter',    -13,5.5,0,  .69,  -.25),
 ('bx2_sign',       -19,6.2,0,  .82,  -.2),
 ('bx3_barrier',    -18,-30.5,3.2, 2.39, -.15),
 ('bx4_sports',     -22.5,9,0,  P,    .0),
 ('bx5_clothes',    -37.5,-13.5,0, -.5, -.15),
 ('fx1_stairhead',  -10,-5.6,4.5, 3.9, -.35),
 ('fx2_ramptop',    -37.5,2.6,4.5, -P*.5-.6, -.35),
 ('w1_wreck',       -41.2,-32.6,0, .494, -.3),
 ('w4_wreck_side',  -46.8,-32.2,0, 0, -.3),
 ('w2_wreck_in',    -45.6,-35.2,0, P*.5, -.25),
 ('w3_bus_in',      -3.5,-29.2,0, -.5, .0),
 ('gd1_lot',        -40,-30,0, .6, -.45),
 ('gd2_lot_far',    -52,-30,0, -P*.5, -.14),
 ('gd5_lot_low',    -30,-30,0, -P*.5+.3, -.3),
 ('gd6_dock_low',   10,30.5,0, P*.5, -.3),
 ('gd3_dock',       -40,33,0, -P*.5, -.2),
 ('gd4_mid',        8,-36,0, P*.5, -.2),
 ('cl1_wall',       -28,-38.2,0, -P*.5-.25, -.1),
 ('cl2_fence',      -30,38,0, -P*.5+.25, -.1),
 ('cl3_wall_e',     20,-37.5,0, P*.5+.3, -.1),
 ('dk1_doors',      -22,27,1.2, 0, .05),
 ('dk2_skip',       -26,36.5,0, .6, -.2),
 ('gf1_wall',       -20,-34,0, 0, -.02),
 ('gf2_wall',       30,-34,0, .5, -.02),
 ('u_car_side',     -48,-32, 0,  P*.23, -.12),
 ('v_car_burnt',    -30.5,-31,0, P*.25, -.12),
 ('w_sign_close',   -38,1.5, 0,  P,     .35),
 ('x_shutter_close',-32,-9.5,0,  0,     .3),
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
        await pg.evaluate(f"S.map='mall';S.gfx='{ps}';S.drs=false;DRS.scale=1;__T(1e6);startMatch(true);preT=0;players=[me];me.prot=1e9;$('hud').hidden=true;resize()")
        info=await pg.evaluate("({spawns:SPAWNS.length,coll:COLL.length,mapid:MAPID})");res[ps]=info
        ONLY=os.environ.get('ONLY','').split(',') if os.environ.get('ONLY') else None
        for (nm,x,z,y,yaw,pit) in VIEWS:
          if ONLY and nm not in ONLY:continue
          if os.environ.get('PREJS'):await pg.evaluate(os.environ['PREJS'])
          d=await pg.evaluate(f"""()=>{{__T(2e6);for(let j=0;j<(window.__NF||24);j++){{me.x={x};me.z={z};if(j===0)me.y={y};me.vx=me.vz=0;me.yaw={yaw};me.pitch={pit};try{{update(1/60)}}catch(e){{}};me.yaw={yaw};me.pitch={pit};render()}};return document.querySelector('canvas').toDataURL('image/jpeg',.9)}}""")
          import base64;open(f"{OUT}/{ps}_{nm}.jpg",'wb').write(base64.b64decode(d.split(',')[1]))
      print(json.dumps(res),"errors",errs);await b.close()
asyncio.run(main())
