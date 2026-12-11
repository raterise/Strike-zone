#!/usr/bin/env python3
"""Bot-only match harness: the player is kept dead, bots play each other at a fixed step.

  python3 tools/bots/harness.py                      # all maps, tdm/ffa/snd, normal
  python3 tools/bots/harness.py --maps neon --modes snd --diff hard --secs 240
  python3 tools/bots/harness.py --out before.json    # save results for comparison
"""
import argparse, asyncio, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', '..', 'tests', 'parity'))
import parity  # reuses the static server and seeded page setup

RUN = r"""(async (cfg)=>{
 const M={};const st={kills:0,shots:0,botSec:0,stuck:0,idle:0,noContact:0,bunch:0,teamSec:0,rounds:[],ttk:[],lifeFirst:[],ms:0,ticks:0,
   jumps:0,slides:0,airSec:0,heard:0};
 S.map=cfg.map;S.mode=cfg.mode;S.bots=10;S.diff=cfg.diff;window.__noPause=1;window.__esSkip=1;
 const kill=()=>{me.dead=true;me.respT=1e9;me.x=me.z=9999;me.y=-50;me.hp=0};
 const oDmg=damage;window.damage=function(q,d,from,hs){const was=q.dead,r=oDmg.apply(this,arguments);if(!was&&q.dead&&q!==me&&from&&from!==q){st.kills++;
   if(q.__sp!=null)st.lifeFirst.push(T-q.__sp)}return r};
 const oFire=fire;window.fire=function(p){const c=curW(p),m0=c.mag;const r=oFire.apply(this,arguments);if(p.bot&&curW(p).mag<m0)st.shots++;return r};
 const oSp=spawn;window.spawn=function(p){const r=oSp.apply(this,arguments);p.__sp=T;if(p===me)kill();return r};
 let rS=0;const oEnd=window.sndEnd;if(oEnd)window.sndEnd=function(w,why){if(snd.phase!=='post'){st.rounds.push({why,len:+(ROUND_T-matchT).toFixed(1)})}return oEnd.apply(this,arguments)};
 const oRound=window.sndRound;if(oRound)window.sndRound=function(){const r=oRound.apply(this,arguments);kill();if(snd.bomb&&snd.bomb.carrier===me){const a=players.filter(p=>p.bot&&p.team===snd.att);const c=a[Math.floor(Math.random()*a.length)];snd.bomb.carrier=c;snd.bomb.x=c.x;snd.bomb.z=c.z}return r};
 const oPl=window.sndDoPlant;if(oPl)window.sndDoPlant=function(){st.plants=(st.plants||0)+1;return oPl.apply(this,arguments)};
 startMatch();preT=0;kill();
 const dt=1/60,N=Math.round(cfg.secs/dt);const last=new Map();
 for(let i=0;i<N&&state==='play';i++){const t0=performance.now();update(dt);st.ms+=performance.now()-t0;st.ticks++;
   if(MODE.snd&&cfg.rounds&&st.rounds.length>=cfg.rounds)break;
   if(MODE.snd&&snd.phase!=='live')continue;
   for(const b of players){if(!b.bot||b.dead)continue;const A=b.ai;st.botSec+=dt;const sp=Math.hypot(b.vx,b.vz);
     if(A.tgt)last.set(b,T);if(T-(last.get(b)??(b.__sp||0))>20)st.noContact+=dt;
     if(!b.ground)st.airSec+=dt;
     if(!A.tgt){if(A.path&&A.pi<A.path.length&&sp<.3&&!b.wantAct)st.stuck+=dt;if(sp<.3)st.idle+=dt}
     if(MODE.team){st.teamSec+=dt;let nd=1e9;for(const o of players)if(o!==b&&!o.dead&&o.bot&&o.team===b.team)nd=Math.min(nd,Math.hypot(o.x-b.x,o.z-b.z));if(nd<2.5){st.bunch+=dt;if(A.tgt)st.bunchF=(st.bunchF||0)+dt;else if(T-(b.__sp||0)<4)st.bunchS=(st.bunchS||0)+dt;else if(!A.path||A.pi>=A.path.length)st.bunchH=(st.bunchH||0)+dt}}}}
 const mins=st.botSec/60/10*1;const R=v=>Math.round(v*1000)/1000;
 const out={map:cfg.map,mode:cfg.mode,diff:cfg.diff,simSec:R(st.ticks*dt),kills:st.kills,
  killsPerMin:R(st.kills/(st.ticks*dt/60)),shotsPerKill:R(st.shots/Math.max(1,st.kills)),
  stuckPct:R(100*st.stuck/st.botSec),idlePct:R(100*st.idle/st.botSec),noContactPct:R(100*st.noContact/st.botSec),
  bunchPct:MODE.team?R(100*st.bunch/st.teamSec):null,airPct:R(100*st.airSec/st.botSec),
  lifeToFirstKillMed:st.lifeFirst.length?R(st.lifeFirst.sort((a,b)=>a-b)[st.lifeFirst.length>>1]):null,
  msPerTick:R(st.ms/st.ticks),bunchSplit:MODE.team?[st.bunchF||0,st.bunchS||0,st.bunchH||0].map(v=>R(100*v/st.teamSec)):null};
 if(MODE.snd){const w={};for(const r of st.rounds)w[r.why]=(w[r.why]||0)+1;out.rounds=st.rounds.length;out.plants=st.plants||0;out.roundEnds=w;out.avgRound=R(st.rounds.reduce((a,r)=>a+r.len,0)/Math.max(1,st.rounds.length))}
 return out})"""

async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--maps', default='ashfall,neon,aegean,yard')
    ap.add_argument('--modes', default='tdm,ffa,snd')
    ap.add_argument('--diff', default='normal')
    ap.add_argument('--secs', type=float, default=180)
    ap.add_argument('--rounds', type=int, default=8)
    ap.add_argument('--seed', type=int, default=4242)
    ap.add_argument('--out')
    a = ap.parse_args()
    parity.SEED = a.seed
    srv, url = parity.serve()
    from playwright.async_api import async_playwright
    res = []
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for mp in a.maps.split(','):
            for md in a.modes.split(','):
                ctx, pg, errs = await parity.page(br, url)
                secs = 1800 if md == 'snd' else a.secs
                r = await pg.evaluate(RUN + '(%s)' % json.dumps({'map': mp, 'mode': md, 'diff': a.diff, 'secs': secs, 'rounds': a.rounds}))
                if errs: r['errors'] = errs[:3]
                print(json.dumps(r), flush=True); res.append(r)
                await ctx.close()
        await br.close()
    srv.shutdown()
    if a.out: json.dump(res, open(a.out, 'w'), indent=1)

asyncio.run(main())
