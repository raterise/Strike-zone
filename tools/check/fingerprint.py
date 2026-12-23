"""Fingerprints every map: proves a clean-up or speed change left them alone, and catches clashes between maps.

  VERCEL_ENV=preview sh deploy.sh && cp -r dist /tmp/before        (before your change)
  python3 tools/check/fingerprint.py /tmp/before /tmp/fp_before ultra
  ...change, deploy.sh again...
  python3 tools/check/fingerprint.py dist /tmp/fp_after ultra --against /tmp/fp_before

All maps are built one after another in one page, and some twice, so anything one map leaves behind (a texture slot, a shader value) shows
in the next. Per map: a hash of its meshes, colliders and spawns, and a picture from its first spawn (look at them). Small picture
differences on Stackyard and Neon are rain and lightning. Needs playwright; about 3 minutes on Ultra. gfx: low, medium, high, ultra."""
import asyncio,sys,json,os,base64
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.async_api import async_playwright
ROOT,OUT,GFX=sys.argv[1:4];os.makedirs(OUT,exist_ok=True)
AGAINST=sys.argv[sys.argv.index('--against')+1] if '--against' in sys.argv else None
MAPS=sys.argv[4].split(',') if len(sys.argv)>4 and not sys.argv[4].startswith('--') else ['yard','saltworks','mall','yard','ashfall','aegean','forest','neon','meridian','saltworks','mall']
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
JS="""async(id)=>{let h=2166136261>>>0,n=0;const mix=v=>{h=Math.imul(h^v,16777619)>>>0};
 const of=gl.bufferData;gl.bufferData=function(t,d,u){if(d&&d.byteLength>4000&&(d instanceof Float32Array||ArrayBuffer.isView(d))){const x=new Uint32Array(d.buffer,d.byteOffset&~3,d.byteLength>>2);for(let i=0;i<x.length;i+=3)mix(x[i]);n+=x.length}return of.apply(gl,arguments)};
 let s=4242;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;MAPID=null;
 try{genMapOnce(id)}finally{gl.bufferData=of}
 let ch=2166136261>>>0;const m2=v=>{ch=Math.imul(ch^Math.round((v||0)*1000),16777619)>>>0};for(const b of COLL){m2(b.x0);m2(b.x1);m2(b.y0);m2(b.y1);m2(b.z0);m2(b.z1)}
 const sp=SPAWNS.map(q=>q.map(v=>+(+v).toFixed(2)).join()).join(';');let sh=0;for(const c of sp)sh=(sh*31+c.charCodeAt(0))|0;
 return {id:MAPID,mesh:h,words:n,coll:COLL.length+':'+ch,spawns:SPAWNS.length+':'+sh}}"""
SHOT="""async()=>{const q=SPAWNS[0]||[0,0,0];window.__pn=window.__pn||performance.now.bind(performance);performance.now=()=>50000;T=50;
 Object.assign(me,{x:q[0],z:q[1],y:floorAt(q[0],q[1],.4,q[2]!=null?q[2]+.5:60)});me.pitch=-.05;me.yaw=Math.atan2(q[0],q[1]);me.dead=false;for(const p of players)if(p!==me)p.dead=true,p.x=9999;
 const t0=__pn();for(let i=0;i<3;i++){render();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));await new Promise(r=>setTimeout(r,250))}
 for(let i=0;i<40&&typeof ULS!=='undefined'&&ULS.mesh&&ULS.groups.some(g=>!g.p.ready&&!g.p.bad);i++){render();await new Promise(r=>setTimeout(r,300))}
 render();const u=C.toDataURL('image/jpeg',.9);performance.now=__pn;return [u,gl.getError(),typeof ULS!=='undefined'?ULS.groups.filter(g=>g.p.bad).length:-1,typeof ULS!=='undefined'&&ULS.mesh?ULS.groups.length:0]}"""
async def main():
  with ThreadingHTTPServer(("127.0.0.1",0),partial(Q,directory=ROOT)) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    async with async_playwright() as p:
      b=await p.chromium.launch(args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
      pg=await b.new_page(viewport={"width":640,"height":360});errs=[];pg.on("pageerror",lambda e:errs.append('ERR '+str(e)[:200]))
      pg.on("console",lambda m:errs.append(m.text[:220]) if m.type in('error','warning') and 'ERR_FAILED' not in m.text and 'Failed to load' not in m.text else None)
      await pg.route("https://**/*",lambda r:r.abort());pg.set_default_timeout(300000)
      await pg.goto(f"http://127.0.0.1:{s.server_port}/");await pg.wait_for_selector("#quickPlay")
      await pg.evaluate(f"()=>{{S.gfx='{GFX}';S.gfxUser=true;S.mode='ffa';S.map='yard';save();resize();startMatch(false);window.requestAnimationFrame=()=>0}}");await pg.wait_for_timeout(4000)
      res={}
      for i,m in enumerate(MAPS):
        try:
          r=await pg.evaluate(JS,m);await pg.wait_for_timeout(1500);u,e,bad,grp=await pg.evaluate(SHOT)
          open(f'{OUT}/{i:02d}_{m}.jpg','wb').write(base64.b64decode(u.split(',')[1]));r.update(gl=e,badCopies=bad,copies=grp)
        except Exception as x:r={'FAIL':str(x)[:200]}
        res[f'{i:02d}_{m}']=r;print(i,m,json.dumps(r),flush=True)
      json.dump(res,open(OUT+'/fp.json','w'),indent=1);print('messages',sorted(set(errs))[:12]);await b.close()
asyncio.run(main())
if AGAINST:
    a,b=json.load(open(AGAINST+'/fp.json')),json.load(open(OUT+'/fp.json'));bad=0
    for k in b:
        diff=[q for q in('mesh','words','coll','spawns','badCopies') if a.get(k,{}).get(q)!=b[k].get(q)];bad+=bool(diff);print(k,'DIFFERENT: '+', '.join(diff) if diff else 'identical')
    sys.exit(1 if bad else 0)
