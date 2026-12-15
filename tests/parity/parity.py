#!/usr/bin/env python3
"""Gameplay parity fixtures.

Runs the static frontend with a seeded Math.random and records results that later patches must
not change: movement, collision and navigation, weapon timing, and the room start state that a
host sends and a client applies.

  python3 tests/parity/parity.py            # compare with tests/parity/golden/*.json
  python3 tests/parity/parity.py --update   # record new goldens (only when a change is intended)
  python3 tests/parity/parity.py --only movement,weapons
"""
import argparse, asyncio, hashlib, json, os, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
GOLD = os.path.join(os.path.dirname(__file__), 'golden')
INJECT = open(os.path.join(ROOT, 'tools', 'bench', 'inject.js')).read()
SEED = 4242


def serve():
    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class S(ThreadingHTTPServer):
        def handle_error(self, *a): pass  # a closing tab may drop a connection mid-response
    srv = S(('127.0.0.1', 0), partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'


async def page(br, url):
    ctx = await br.new_context(viewport={'width': 960, 'height': 540})
    await ctx.add_init_script(f'window.__SZ_SEED={SEED};')
    await ctx.add_init_script(INJECT)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(url)
    await pg.wait_for_function('window.__szBench && window.__szBench.firstRaf!=null', timeout=120000)
    await pg.evaluate('window.__szBench.hold=true'); await pg.wait_for_timeout(50)
    return ctx, pg, errs


# ---------------------------------------------------------------- movement
MOVE = """(()=>{const out={};const R=v=>Math.round(v*1e4)/1e4;
 const runs={'%(name)s':%(steps)s};
 for(const[name,steps]of Object.entries(runs)){
  window.__legacyMaps=1;S.map='%(map)s';S.mode='tdm';S.bots=0;window.__noPause=1;startMatch();preT=0;me.prot=1e9;
  me.x=%(x)s;me.z=%(z)s;me.y=floorAt(me.x,me.z,.3,.4);me.visY=me.y;me.yaw=%(yaw)s;me.pitch=0;me.vx=me.vy=me.vz=0;
  for(const k in keys)keys[k]=false;const tr=[];let f=0;
  for(const[hold,n]of steps){for(const k in keys)keys[k]=false;for(const k of hold)keys[k]=true;
   for(let i=0;i<n;i++){update(1/120);update(1/120);f++;if(f%%10===0)tr.push([f,R(me.x),R(me.y),R(me.z),R(me.vx),R(me.vy),R(me.vz),me.ground?1:0,me.crouch?1:0,me.slideT>0?1:0])}}
  for(const k in keys)keys[k]=false;out[name]=tr}
 return out})()"""
MOVES = [
    ('walk_fwd_strafe', 'ashfall', 0, 0, 3.1416, "[[['KeyW'],60],[['KeyA'],30],[['KeyD','KeyW'],30],[[],20]]"),
    ('sprint_jump', 'ashfall', 0, 0, 3.1416, "[[['KeyW','ShiftLeft'],40],[['KeyW','ShiftLeft','Space'],5],[['KeyW','ShiftLeft'],40],[[],20]]"),
    ('crouch_slide', 'ashfall', 0, 0, 3.1416, "[[['KeyW','ShiftLeft'],40],[['KeyW','ShiftLeft','KeyC'],40],[['KeyC'],20],[[],20]]"),
    ('wall_stop', 'ashfall', -30, -9, 3.1416, "[[['KeyW'],120],[['KeyW','KeyA'],60]]"),
    ('stairs_up', 'ashfall', -37, -25.7, -1.5708, "[[['KeyW'],150]]"),
    ('aegean_street', 'aegean', -40, 0, -1.5708, "[[['KeyW','ShiftLeft'],120],[['KeyW','KeyD'],60]]"),
]


async def movement(pg):
    out = {}
    for name, m, x, z, yaw, steps in MOVES:
        r = await pg.evaluate(MOVE % {'name': name, 'steps': steps, 'map': m, 'x': x, 'z': z, 'yaw': yaw})
        out.update(r)
    return out


# ---------------------------------------------------------------- collision + navigation
COLL = """(()=>{const id='%(map)s';window.__legacyMaps=1;S.map=id;S.mode='tdm';S.bots=0;window.__noPause=1;startMatch();
 const R=v=>Math.round(v*1000)/1000;const boxes=COLL.map(b=>[R(b.x0),R(b.x1),R(b.y0),R(b.y1),R(b.z0),R(b.z1),b.stair||0]).map(a=>a.join(',')).sort();
 let fl=[],bl=0,cells=0;for(let x=-MAP+.5;x<MAP;x+=1)for(let z=-MAP+.5;z<MAP;z+=1){cells++;const f=floorAt(x,z,.3,20);fl.push(R(f));if(blockedAt(x,z,.35,.45,1.6))bl++}
 const pairs=[],sp=SPAWNS.slice(0,8);for(let i=0;i<sp.length;i++)for(let j=i+1;j<sp.length;j+=3){const p=navPath(sp[i][0],sp[i][1],sp[j][0],sp[j][1],sp[i][2]||0,sp[j][2]||0);
   let L=0;if(p)for(let k=1;k<p.length;k++)L+=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1]);pairs.push([i,j,p?p.length:-1,R(L)])}
 return {map:id,MAP,coll:COLL.length,boxes,floor:fl,blocked:bl,cells,spawns:SPAWNS.map(s=>[R(s[0]),R(s[1]),R(s[2]||0)]),sites:SITES.map(s=>[s.n,s.x,s.z]),hills:HILLS.map(h=>[h.n,h.x,h.z,h.y]),nav:pairs}})()"""


async def collision(pg):
    out = {}
    for m in ['ashfall', 'yard', 'neon', 'aegean']:
        r = await pg.evaluate(COLL % {'map': m})
        h = lambda v: hashlib.sha256(json.dumps(v).encode()).hexdigest()[:16]
        out[m] = {'MAP': r['MAP'], 'colliders': r['coll'], 'collidersHash': h(r['boxes']), 'floorHash': h(r['floor']), 'blockedCells': r['blocked'], 'cells': r['cells'],
                  'spawns': r['spawns'], 'sites': r['sites'], 'hills': r['hills'], 'nav': r['nav']}
    return out


# ---------------------------------------------------------------- weapon timing
WEAP = """(()=>{const out={};S.map='ashfall';S.mode='tdm';S.bots=0;window.__noPause=1;startMatch();preT=0;
 const ids=Object.keys(WEP).filter(id=>!WEP[id].melee&&!WEP[id].noPick);
 for(const id of ids){me.dead=false;me.hp=100;me.prot=1e9;me.x=0;me.z=0;me.y=0;me.yaw=3.1416;me.pitch=0;me.sprint=false;me.sprintOut=0;
  me.w[0]=mkWepL(id,{},[]);me.wi=0;const c=me.w[0],W=WS(c);const mag0=c.mag,res0=c.res;const shots=[];let f=0;mouse.l=true;
  mouse.fired=false;me.burstN=0;/* semi-auto: release and press the trigger every frame (fastest clicking) */
  for(;f<240&&c.mag>0;f++){const m=c.mag;if(!W.auto)mouse.fired=false;update(1/120);update(1/120);if(c.mag<m)shots.push(f)}
  mouse.l=false;for(let i=0;i<30;i++){update(1/120);update(1/120)}
  reload(me);let rf=0;while(c.rl>0&&rf<1200){update(1/120);update(1/120);rf++}
  out[id]={auto:!!W.auto,burst:W.burst||0,mag:mag0,res:res0,rps:W.rps,dmg:W.dmg,rl:W.rl,shots:shots.length,firstShot:shots[0],gaps:shots.slice(1).map((s,i)=>s-shots[i]).slice(0,12),
    reloadFrames:rf,magAfter:c.mag,resAfter:c.res}}
 return out})()"""


async def weapons(pg):
    return await pg.evaluate(WEAP)


# ---------------------------------------------------------------- room start state (host -> client)
HOST = """(()=>{const sent=[];const ns=netSend;netSend=o=>{sent.push(JSON.parse(JSON.stringify(o)))};
 NET.id='H1';NET.host=true;NET.hostId='H1';NET.on=true;NET.peers={C1:{name:'Bob'},C2:{name:'Cat'}};NET.lobby=%(lobby)s;S.name='Host';
 hostStart();netSend=ns;NET.on=false;const st=sent.find(m=>m.t==='start');
 const R=v=>Math.round(v*100)/100;
 return {msg:st,host:players.map(p=>({nid:p.nid,team:p.team,bot:!!p.isBot,x:R(p.x),y:R(p.y),z:R(p.z),hp:p.hp,dead:!!p.dead,prim:p.prim})),mode:MODE.n,map:MAPID,matchT:R(matchT),state}})()"""
CLIENT = """((m)=>{NET.id='C1';NET.host=false;NET.hostId='H1';NET.on=true;NET.peers={H1:{name:'Host'},C2:{name:'Cat'}};S.name='Bob';
 clientStart(m);NET.on=false;const R=v=>Math.round(v*100)/100;
 return {client:players.map(p=>({nid:p.nid,team:p.team,bot:!!p.isBot,x:R(p.x),y:R(p.y),z:R(p.z),hp:p.hp,dead:!!p.dead,remote:!!p.remote})),mode:MODE.n,map:MAPID,matchT:R(matchT),me:me&&me.nid,state}})"""
LOBBIES = {'tdm_aegean': "{mode:'tdm',diff:'normal',fill:8,map:'aegean'}", 'snd_ashfall': "{mode:'snd',diff:'hard',fill:6,map:'ashfall'}",
           'ffa_neon': "{mode:'ffa',diff:'easy',fill:5,map:'neon'}", 'gun_yard': "{mode:'gun',diff:'mixed',fill:6,map:'yard'}"}


async def room_start(br, url):
    out = {}
    for name, lobby in LOBBIES.items():
        ch, ph, eh = await page(br, url)
        h = await ph.evaluate(HOST % {'lobby': lobby})
        cc, pc, ec = await page(br, url)
        c = await pc.evaluate(CLIENT, h['msg'])
        hm = {p['nid']: p for p in h['host']}
        mism = [p['nid'] for p in c['client'] if not p['dead'] and p['nid'] in hm and (abs(p['x'] - hm[p['nid']]['x']) > .01 or abs(p['z'] - hm[p['nid']]['z']) > .01 or p['team'] != hm[p['nid']]['team'])]
        msg = h['msg'] or {}
        out[name] = {'msgKeys': sorted(msg.keys()), 'mode': msg.get('mode'), 'map': msg.get('map'), 'roster': msg.get('roster'), 'sp': msg.get('sp'),
                     'gKeys': sorted((msg.get('g') or {}).keys()), 'hostPlayers': h['host'], 'clientPlayers': c['client'], 'clientMe': c['me'],
                     'hostState': h['state'], 'clientState': c['state'], 'clientMismatch': mism, 'errors': (eh + ec)[:3]}
        await ch.close(); await cc.close()
    return out


def diff(a, b, path=''):
    if type(a) != type(b): return [f'{path}: type {type(a).__name__} != {type(b).__name__}']
    if isinstance(a, dict):
        d = []
        for k in sorted(set(a) | set(b)):
            if k not in a: d.append(f'{path}/{k}: missing in golden')
            elif k not in b: d.append(f'{path}/{k}: missing in run')
            else: d += diff(a[k], b[k], f'{path}/{k}')
        return d
    if isinstance(a, list):
        if len(a) != len(b): return [f'{path}: length {len(a)} != {len(b)}']
        d = []
        for i, (x, y) in enumerate(zip(a, b)): d += diff(x, y, f'{path}[{i}]')
        return d
    if isinstance(a, float) or isinstance(b, float):
        return [] if abs(a - b) <= 1e-6 else [f'{path}: {a} != {b}']
    return [] if a == b else [f'{path}: {a!r} != {b!r}']


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--update', action='store_true'); ap.add_argument('--only', default='movement,collision,weapons,room_start')
    a = ap.parse_args(); want = a.only.split(',')
    srv, url = serve()
    exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
    fails = 0
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=exe, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for name in want:
            if name == 'room_start':
                res = await room_start(br, url)
            else:
                ctx, pg, errs = await page(br, url)
                res = await {'movement': movement, 'collision': collision, 'weapons': weapons}[name](pg)
                if errs: res['_pageErrors'] = errs[:3]
                await ctx.close()
            gp = os.path.join(GOLD, f'{name}.json')
            if a.update or not os.path.exists(gp):
                os.makedirs(GOLD, exist_ok=True); json.dump(res, open(gp, 'w'), indent=1, sort_keys=True)
                print(f'{name}: golden written ({gp})')
                continue
            d = diff(json.load(open(gp)), json.loads(json.dumps(res)))
            if d: fails += 1; print(f'{name}: FAIL ({len(d)} differences)'); [print('   ', x) for x in d[:15]]
            else: print(f'{name}: ok')
        await br.close()
    srv.shutdown()
    sys.exit(1 if fails else 0)

if __name__ == '__main__':
    asyncio.run(main())
