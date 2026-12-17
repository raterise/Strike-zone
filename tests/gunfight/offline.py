#!/usr/bin/env python3
"""Gunfight offline (vs bots) in a real browser: python3 tests/gunfight/offline.py [--shots DIR]
Plays whole matches by stepping the game: countdown freeze, identical loadouts, no regen, no respawns, round wins,
loadout rotation, side swaps, overtime capture and contesting, health tie-breaks, draws, spectating, the final screen,
rematch, three matches back to back (memory), and that the other modes still start normally afterwards."""
import asyncio, os, sys, threading, json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else None

def serve():
    class Q(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class S(ThreadingHTTPServer):
        def handle_error(self, *a): pass
    srv = S(('127.0.0.1', 0), partial(Q, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'

HELP = r"""
window.T_ = {
  step(s){ for(let i=0;i<Math.round(s*60);i++) update(1/60) },
  slots(){ return GF.ids.map((id,i)=>{const p=gfP(i);return {i,id,team:p.team,me:p===me,dead:p.dead,hp:p.hp,x:+p.x.toFixed(1),z:+p.z.toFixed(1),w:p.w.map(w=>w.id),lethal:p.lethal,tac:p.tac}}) },
  enemies(){ return players.filter(p=>p.team!==me.team) }, mates(){ return players.filter(p=>p.team===me.team&&p!==me) },
  // shoot someone the way fire() would report it: one hit at the loadout's per-hit cap, spaced so the rate limit holds
  shoot(from,to,dmg){ GF.gun=true; try{ damage(to, dmg==null?Math.min(GFR.CAP[curW(from).id][0],100):dmg, from, false) } finally { GF.gun=false } },
  kill(from,to){ let n=0; while(!to.dead && n<40){ T_.shoot(from,to); T_.step(.7); n++ } return to.dead },
  // keep bots from settling the round themselves while the test drives it
  calm(){ for(const b of players) if(b.bot){ b.ai.tgt=null; b.blindT=T+999 } },
  g(){ const g=GF.g; return {ph:g.ph,r:g.r,sc:g.sc,tl:g.tl,o:g.o,li:g.li,sd:g.sd} },
  // hold players somewhere for a while (bots head for the flag in overtime)
  park(list,fn,secs){ for(let i=0;i<secs*10;i++){ T_.calm(); list.forEach((p,k)=>{const q=fn(p,k);p.x=q[0];p.z=q[1];p.y=0;if(p.ai)p.ai.path=null}); T_.step(.1); if(GF.g.ph==='post')break } },
  untilPhase(ph,max){ for(let i=0;i<(max||60)*10 && GF.g.ph!==ph;i++){ T_.calm(); T_.step(.1) } return GF.g.ph },
};
"""

async def main():
    srv, url = serve(); fails = []
    def check(c, m):
        if not c: fails.append(m); print('  FAIL', m)
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'])
        pg = await br.new_page(viewport={'width': 1280, 'height': 720}); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(url); await pg.wait_for_timeout(1500)
        await pg.evaluate(HELP)
        ev = pg.evaluate
        async def shot(name):
            if SHOTS:
                os.makedirs(SHOTS, exist_ok=True); await pg.wait_for_timeout(250); await pg.screenshot(path=os.path.join(SHOTS, name + '.png'))

        # --- menu card
        await ev("renderMenu()")
        check(await ev("!!document.querySelector('#modes .mc[data-mode=gf]')"), 'Gunfight card on the mode menu')
        # --- start
        await ev("S.mode='gf'; S.bots=7; startMatch(); __sz.pz=true")
        st = await ev("({state, mode:MODE.n, map:MAPID, n:players.length, preT:+preT.toFixed(2), lo:loadoutOpen, bots:S.bots, teams:[0,1].map(t=>players.filter(p=>p.team===t).length)})")
        print('start:', st)
        check(st['state'] == 'play' and st['mode'] == 'GUNFIGHT', 'match running in Gunfight')
        check(st['map'] == 'saltworks', 'plays on Saltworks')
        check(st['teams'] == [2, 2], '2v2')
        check(4.5 <= st['preT'] <= 5.01, 'countdown with loadout reveal (5 s) before round 1')
        check(not st['lo'], 'no class picker')
        check(st['bots'] == 7, "the menu's bot count is left alone")
        # protected spawns: no line of sight from anywhere in one spawn bay into the other (eye height)
        vis = await ev("(()=>{const pts=[];for(let x=-11;x<=11;x++)for(let z=18;z<=25;z++)if(!blockedAt(x,z,.3,0,1.7))pts.push([x,z]);let v=0;for(const[a,b]of pts)for(const[c,d]of pts)if(los([a,1.6,-b],[c,1.6,d]))v++;return [v,pts.length]})()")
        check(vis[0] == 0 and vis[1] > 100, f'spawn bays cannot see each other ({vis[0]} sightlines over {vis[1]}x{vis[1]} points)')
        sl = await ev("T_.slots()")
        check(len({json.dumps(s['w']) for s in sl}) == 1, 'everyone has the same weapons')
        check(len({(s['lethal'], s['tac']) for s in sl}) == 1, 'everyone has the same equipment')
        z_me = [s['z'] for s in sl if s['me']][0]; z_en = [s['z'] for s in sl if not s['me'] and s['team'] != [q for q in sl if q['me']][0]['team']]
        check(all(z * z_me < 0 for z in z_en), 'enemies spawn at the other end')
        await ev("__sz.pz=false"); await shot('01_countdown_loadout'); await ev("__sz.pz=true")
        # countdown: nobody moves, nobody shoots
        await ev("__sz.key(B('fwd'),true)")
        pos0 = await ev("[me.x,me.z]"); await ev("T_.step(2)"); pos1 = await ev("[me.x,me.z]")
        check(pos0 == pos1, 'frozen during the countdown')
        mag0 = await ev("curW(me).mag"); await ev("__sz.mouse.l=true; T_.step(1); __sz.mouse.l=false")
        check(await ev("curW(me).mag") == mag0, 'cannot fire during the countdown')
        await ev("__sz.key(B('fwd'),false)")
        await ev("T_.step(3.2)")
        check(await ev("preT") == 0 and await ev("GF.g.ph") == 'live', 'round goes live after the countdown')
        await ev("__sz.pz=false"); await shot('02_live_hud'); await ev("__sz.pz=true")
        # --- no regen
        await ev("T_.calm(); const e=T_.enemies()[0]; T_.shoot(e, me, 18)")
        hp = await ev("me.hp"); await ev("T_.calm(); T_.step(8)")
        check(abs(await ev("me.hp") - hp) < .01 and hp < 100, f'no health regeneration ({hp} -> {await ev("me.hp")})')
        # --- eliminating both enemies wins the round
        r = await ev("(()=>{const [a,b]=T_.enemies(); return [T_.kill(me,a), T_.kill(me,b)]})()")
        check(r == [True, True], 'kills register through the referee')
        await ev("T_.step(.2)")
        g = await ev("T_.g()"); print('after the kills:', g)
        mt = await ev("me.team")
        check(g['ph'] == 'post' and g['sc'][mt] == 1, 'round won when both enemies are down')
        check(await ev("!document.getElementById('gfRes').hidden"), 'round result overlay shows')
        await ev("__sz.pz=false"); await shot('03_round_won'); await ev("__sz.pz=true")
        check(await ev("T_.enemies().every(p=>p.dead && p.respT>1e8)"), 'nobody respawns mid-round')
        li1 = g['li']
        await ev("T_.untilPhase('count',10)")
        g = await ev("T_.g()")
        check(g['r'] == 2 and g['li'] == li1, 'round 2 keeps the loadout')
        check(await ev("players.every(p=>!p.dead && p.hp===100)"), 'everyone back on full health for round 2')
        check(await ev("players.every(p=>p.w[0].mag===WS(p.w[0]).mag && p.nades===(LETHALS[p.lethal]||{c:1}).c)"), 'full ammo and equipment each round')
        # --- round 2: let time run out into overtime, then capture the flag
        await ev("T_.untilPhase('live',10)")
        await ev("T_.untilPhase('ot',50)")
        check(await ev("GF.g.ph") == 'ot', 'overtime starts when time runs out')
        check(await ev("Math.round(matchT)") in (9, 10), 'overtime is 10 s')
        await ev("me.x=-6;me.z=-1;me.y=0;T_.step(.1)")
        await ev("__sz.pz=false"); await shot('04_overtime_flag'); await ev("__sz.pz=true")
        # contested: an enemy on the flag too
        await ev("const e=T_.enemies()[0]; e.x=1; e.z=.5; me.x=-.5; me.z=0; for(let i=0;i<15;i++){T_.calm(); e.x=1; e.z=.5; me.x=-.5; me.z=0; T_.step(.1)}")
        o = await ev("GF.g.o"); print('contested:', o)
        check(o and o[2] == 1, 'contested when both teams are on the flag')
        await ev("__sz.pz=false"); await shot('05_contested'); await ev("__sz.pz=true")
        await ev("T_.park([me,...T_.enemies()],(p,k)=>p===me?[0,0]:[15,k*3],4)")
        g = await ev("T_.g()"); print('after the capture:', g, await ev("GF.res&&GF.res.why"))
        check(g['ph'] == 'post' and g['sc'][mt] == 2, 'capturing the flag wins the round')
        # --- round 3: new loadout, sides swapped
        await ev("T_.untilPhase('count',10)")
        g = await ev("T_.g()"); sl3 = await ev("T_.slots()")
        check(g['r'] == 3 and g['li'] != li1, 'loadout changes on round 3')
        check(g['sd'] == 1, 'sides swap on round 3')
        z3 = [s['z'] for s in sl3 if s['me']][0]; check(z3 * z_me < 0, 'you start at the other end after the swap')
        check(len({json.dumps(s['w']) for s in sl3}) == 1, 'round 3 loadout is the same for everyone')
        # --- round 3: overtime runs out, more health wins (the enemy is hurt)
        await ev("T_.untilPhase('live',10); T_.untilPhase('ot',50)")
        await ev("T_.shoot(me, T_.enemies()[0], 20)")
        await ev("T_.park(players,(p,k)=>[-20+k*12,-20],15)")
        print('health tie-break:', await ev("[GF.res.w, GF.res.why, GF.g.sc]"))
        check(await ev("GF.res.w===me.team && /health/.test(GF.res.why)"), 'more health left wins when overtime runs out')
        # --- round 4: overtime runs out level: draw
        # everyone stays off the flag (bots head for it in overtime) so the clock runs out level
        await ev("T_.untilPhase('count',10); T_.untilPhase('live',10); T_.untilPhase('ot',50)")
        await ev("players.forEach((p,i)=>{p.x=-20+i*12;p.z=-20});for(let i=0;i<150&&GF.g.ph==='ot';i++){T_.calm();players.forEach((p,i)=>{p.x=-20+i*12;p.z=-20;p.ai&&(p.ai.path=null)});T_.step(.1)}")
        print('level:', await ev("[GF.res.w, GF.res.why, GF.g.sc]"))
        check(await ev("GF.res.w===-1"), 'level health at the end of overtime is a draw')
        # --- round 5: you die, you spectate your team-mate
        await ev("T_.untilPhase('count',10); T_.untilPhase('live',10)")
        await ev("T_.kill(T_.enemies()[0], me)")
        check(await ev("me.dead && specOn()"), 'dead players spectate')
        check(await ev("!!specTarget() && specTarget().team===me.team"), 'spectating a team-mate')
        await ev("__sz.pz=false"); await pg.wait_for_timeout(2600); await shot('06_spectating'); await ev("__sz.pz=true")
        check(await ev("!document.getElementById('spec').hidden"), 'spectator panel shows')
        # team-mate wins it; then win the rest
        await ev("(()=>{const m=T_.mates()[0];for(const e of T_.enemies())T_.kill(m,e)})(); T_.step(.2)")
        for _ in range(6):
            if await ev("GF.g.ph==='over'||!!GF.final"): break
            await ev("T_.untilPhase('live',15); (()=>{for(const e of T_.enemies())if(!e.dead)T_.kill(me,e)})(); T_.step(.3); T_.untilPhase('over',6)")
        print('final:', await ev("[state, GF.g.sc, !!GF.final]"))
        check(await ev("state==='over' && !document.getElementById('gfEnd').hidden"), 'final screen after six round wins')
        check(await ev("GF.g.sc[me.team]===6"), 'first to six')
        check(await ev("document.querySelectorAll('#gfEnd table').length===2 && !!document.getElementById('gfRe') && !!document.getElementById('gfLb')"), 'final scoreboard with rematch and leave buttons')
        check(await ev("padRoot().id==='gfEnd'"), 'controller navigation targets the final screen')
        await shot('07_final')
        # --- rematch, then two more full matches back to back (memory, leaks)
        heap0 = await ev("performance.memory?performance.memory.usedJSHeapSize:0")
        coll0 = await ev("COLL.length")
        for k in range(3):
            await ev("document.getElementById('gfRe').click(); __sz.pz=true")
            check(await ev("state==='play' && GF.g.sc[0]===0 && GF.g.sc[1]===0 && GF.g.r===1"), f'rematch {k+1} starts fresh')
            await ev("for(let r=0;r<8&&!GF.final;r++){T_.untilPhase('live',15);for(const e of T_.enemies())if(!e.dead)T_.kill(me,e);T_.step(.3);T_.untilPhase('count',8)}")
            check(await ev("!!GF.final"), f'match {k+2} finishes')
        await ev("if(window.gc)gc()")
        heap1 = await ev("performance.memory?performance.memory.usedJSHeapSize:0")
        print(f'heap {heap0/1e6:.1f} MB -> {heap1/1e6:.1f} MB; COLL {coll0} -> {await ev("COLL.length")}; parts {await ev("parts.length")}; decals {await ev("typeof DEC!=="+"\'undefined\'&&DEC.length||0")}')
        check(await ev("COLL.length") == coll0, 'map is not rebuilt between matches')
        check(heap1 < heap0 * 1.5 + 20e6, 'memory stays flat across matches')
        # --- 1v1 against one bot
        await ev("S.mcfg=S.mcfg||{}; S.mcfg.gf={size:1}; S.mode='gf'; goStep(1); renderMenu()")
        check('1V1' in await ev("document.getElementById('mSum').textContent"), 'menu summary says 1v1')
        await ev("startMatch(); __sz.pz=true")
        d = await ev("({n:players.length,teams:players.map(p=>p.team).sort(),x:me.x,bots:S.bots,ids:GF.ids.length})"); print('1v1:', d)
        check(d['n'] == 2 and d['teams'] == [0, 1] and d['ids'] == 2, '1v1 is you against one bot')
        check(d['x'] == 0, 'solo spawn in the middle of the bay')
        check(d['bots'] == 7, "the menu's bot count is left alone (1v1)")
        await ev("T_.untilPhase('live',10); T_.kill(me, T_.enemies()[0]); T_.step(.2)")
        check(await ev("GF.g.ph==='post' && GF.g.sc[me.team]===1"), '1v1: the kill wins the round')
        await ev("__sz.pz=false"); await shot('08_1v1_round'); await ev("__sz.pz=true")
        await ev("T_.untilPhase('count',10); T_.untilPhase('live',10); T_.kill(T_.enemies()[0], me); T_.step(.2)")
        check(await ev("GF.g.ph==='post' && GF.g.sc[1-me.team]===1 && specOn()"), '1v1: dying loses the round, free camera (no team-mate)')
        await ev("S.mcfg.gf={}; state='menu'")
        # --- the other modes still work
        await ev("document.getElementById('gfLb').click()")
        check(await ev("state==='menu' && !document.body.classList.contains('gfm')"), 'back to the menu cleanly')
        for mode in ['ffa', 'tdm', 'snd', 'gun', 'hp']:
            r = await ev(f"(()=>{{S.mode='{mode}';startMatch();__sz.pz=true;T_.step(25);return {{state,mode:MODE===MODES['{mode}'],map:MAPID,gf:document.body.classList.contains('gfm'),hud:!document.getElementById('gfHud').hidden,n:players.length}}}})()")
            check(r['state'] == 'play' and r['mode'] and not r['gf'] and not r['hud'] and r['map'] != 'saltworks', f'{mode} still starts normally: {r}')
            await ev("state='menu'")
        await ev("S.mode='ffa'")
        if errs: fails.append('page errors: ' + '; '.join(errs[:4]))
        await br.close()
    srv.shutdown()
    print('gunfight offline:', 'ok' if not fails else f'{len(fails)} FAILED'); sys.exit(1 if fails else 0)

asyncio.run(main())
