#!/usr/bin/env python3
"""Hitbox audit: gaps you can't fit through, and ways to end up inside walls, stairs or objects.

  python3 tools/hitbox_audit.py mall forest            # any map ids
  python3 tools/hitbox_audit.py --json out.json mall

1. Tight gaps. Pairs of colliders that stand at body height on the same floor with a gap between them of 0.15 to
   0.72 m (the player is 0.7 m wide). A gap like that looks like a way through but isn't: either close it or widen
   it. Reported with the visual gap (what the drawn pieces leave open), which is what the player judges by.
2. Glitches. Many simulated players run the real movement code (moveBody) with hostile input: sprinting into
   things, strafing along walls, jumping, crouching and standing up under low things, stair sides, frame hitches
   (long frames). Any frame where a body ends up inside a solid box (not a step it is standing on), or crosses a box
   it never touched, is logged with the box and where it was built.
(The floating / invisible / ghost checks for visuals vs colliders are in tools/audit_map.py.)"""
import asyncio, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tests', 'parity')); import parity

JS = r"""([m,secs])=>{
const NL=String.fromCharCode(10),SRC=()=>(new Error().stack||'').split(NL).slice(2).map(x=>x.trim().replace(/^at /,'')).filter(x=>/index.html:/.test(x)&&!/^(solid|S |S2|box|rotColl|rotSolid|window|Object)/.test(x)).slice(0,2).map(x=>x.replace(/ \(?https?:[^ )]*index.html:/,' @').replace(/\)$/,'')).join(' < ');
/* remember where every collider came from */
const CS=[];const push0=Array.prototype.push;let watching=true;
const LOGV=[];const b0=box;box=function(a,x,y,z,sx,sy,sz,c,ct,ry){const co=Math.abs(Math.cos(ry||0)),si=Math.abs(Math.sin(ry||0)),hx=(sx*co+sz*si)/2,hz=(sx*si+sz*co)/2;LOGV.push({x0:x-hx,x1:x+hx,y0:y,y1:y+sy,z0:z-hz,z1:z+hz,arr:a});return b0.apply(this,arguments)};
window.__noPause=1;S.map=m;S.mode='tdm';S.bots=0;S.gfx='high';MAPID='';
const C0=Object.getOwnPropertyDescriptor(window,'COLL');
const SRCS=new Map();const ap=Array.prototype.push;Array.prototype.push=function(...v){if(v.length===1&&v[0]&&typeof v[0]==='object'&&'x0'in v[0]&&'y1'in v[0]&&!Array.isArray(v[0]))SRCS.set(v[0],SRC());return ap.apply(this,v)};
try{startMatch()}finally{Array.prototype.push=ap;box=b0}preT=0;const srcOf=b=>SRCS.get(b)||'?';
/* ---------- 1. tight gaps ---------- */
const body=(b,f)=>b.y0<f+1.6&&b.y1>f+.45&&!b.nd;const gaps=[];const R=v=>+v.toFixed(2);
const G=new Map(),cell=3,key=(i,j)=>i*4096+j;COLL.forEach((b,k)=>{if(b.y1-b.y0<.3||b.x1-b.x0>60||b.z1-b.z0>60)return;for(let i=Math.floor(b.x0/cell);i<=Math.floor(b.x1/cell);i++)for(let j=Math.floor(b.z0/cell);j<=Math.floor(b.z1/cell);j++){const kk=key(i,j);if(!G.has(kk))G.set(kk,[]);G.get(kk).push(k)}});
const near=(x0,x1,z0,z1)=>{const s=new Set();for(let i=Math.floor(x0/cell);i<=Math.floor(x1/cell);i++)for(let j=Math.floor(z0/cell);j<=Math.floor(z1/cell);j++)for(const k of G.get(key(i,j))||[])s.add(k);return[...s]};
const seen=new Set();
for(let ia=0;ia<COLL.length;ia++){const A=COLL[ia];if(A.nd||A.x1-A.x0>60||A.z1-A.z0>60)continue;
  for(const ib of near(A.x0-.8,A.x1+.8,A.z0-.8,A.z1+.8)){if(ib<=ia)continue;const B=COLL[ib];if(B.nd)continue;
    for(const ax of[0,1]){const a0=ax?A.z0:A.x0,a1=ax?A.z1:A.x1,b0_=ax?B.z0:B.x0,b1=ax?B.z1:B.x1,o0=Math.max(ax?A.x0:A.z0,ax?B.x0:B.z0),o1=Math.min(ax?A.x1:A.z1,ax?B.x1:B.z1);
      let g0,g1;if(a1<=b0_){g0=a1;g1=b0_}else if(b1<=a0){g0=b1;g1=a0}else continue;const gw=g1-g0;if(gw<.15||gw>=.72||o1-o0<.4)continue;
      const mid=(g0+g1)/2,mo=(o0+o1)/2,px=ax?mo:mid,pz=ax?mid:mo,f=floorAt(px,pz,.05,Math.max(A.y0,B.y0)+.5);if(!body(A,f)||!body(B,f))continue;
      /* is the gap itself clear, and is there floor on both sides of it (somewhere to go)? */
      if(blockedAt(px,pz,Math.min(.06,gw/2-.01),f+.45,f+1.6))continue;
      const s1=ax?[mo-.9,mid]:[mid,mo-.9],s2=ax?[mo+.9,mid]:[mid,mo+.9];const ok=([x,z])=>Math.abs(floorAt(x,z,.2,f+.5)-f)<.5&&!blockedAt(x,z,.3,f+.45,f+1.6);if(!(ok(s1)&&ok(s2)))continue;
      const k2=[R(px),R(pz)].join();if(seen.has(k2))continue;seen.add(k2);
      /* the drawn gap: shrink to whatever visual pieces stand in it at body height */
      let v0=g0,v1=g1;for(const v of LOGV){if(v.y1<f+.45||v.y0>f+1.6)continue;const vo0=ax?v.x0:v.z0,vo1=ax?v.x1:v.z1;if(vo1<o0||vo0>o1)continue;const va=ax?v.z0:v.x0,vb=ax?v.z1:v.x1;
        if(vb<=mid&&vb>v0)v0=vb;if(va>=mid&&va<v1)v1=va;if(va<mid&&vb>mid){v0=v1=mid}}
      gaps.push({sa:srcOf(A),sb:srcOf(B),at:[R(px),R(f),R(pz)],gap:R(gw),drawn:R(Math.max(0,v1-v0)),axis:ax?'z':'x',a:[A.x0,A.x1,A.y0,A.y1,A.z0,A.z1].map(R),b:[B.x0,B.x1,B.y0,B.y1,B.z0,B.z1].map(R)})}}}
/* ---------- 2. glitch hunt ---------- */
let SEED=1234;const rnd=()=>(SEED=(SEED*16807)%2147483647)/2147483647;
const pts=[];for(let k=0;k<4000&&pts.length<60;k++){const x=(rnd()*2-1)*(MAP-2),z=(rnd()*2-1)*(MAP-2);const f=floorAt(x,z,.4,60);if(f<-1||f>30)continue;if(blockedAt(x,z,.4,f+.05,f+1.8))continue;pts.push([x,f,z])}
const insideBox=(p,h,r)=>{const L=[];for(let k=0;k<COLL.length;k++){const b=COLL[k];if(p.x>b.x0-r&&p.x<b.x1+r&&p.z>b.z0-r&&p.z<b.z1+r&&b.y1>p.y+.46&&b.y0<p.y+h-.05)L.push(k)}return L};
const events=new Map();const players=pts.map(([x,y,z],i)=>{const p=mkPlayer('g'+i,false,[1,1,1],'ar');Object.assign(p,{x,y,z,vx:0,vy:0,vz:0,dead:false,ground:true,crouch:false,prone:false});p.tx=x;p.tz=z;p.mode=0;return p});
const steps=Math.round(secs*60);let tunnels=0;
for(let s=0;s<steps;s++)for(const p of players){
  if(s%90===0||Math.hypot(p.tx-p.x,p.tz-p.z)<1){const q=pts[Math.floor(rnd()*pts.length)];p.tx=q[0]+(rnd()-.5)*6;p.tz=q[2]+(rnd()-.5)*6;p.mode=Math.floor(rnd()*5)}
  let dx=p.tx-p.x,dz=p.tz-p.z;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;if(p.mode===1){const t=dx;dx=-dz;dz=t}/* strafe along */if(p.mode===2&&s%20<10){dx=-dx;dz=-dz}
  const wasC=p.crouch,wasP=p.prone;if(p.mode===3){p.crouch=(s%40)<20}else p.crouch=false;p.prone=p.mode===4&&(s%120)<50;
  const h=p.prone?.6:p.crouch?1.15:1.75;
  /* standing back up under something: the game stops this, so do we (that is what a player would see) */
  if((wasC&&!p.crouch||wasP&&!p.prone)&&bodyInBox(p,1.75,.33)){p.crouch=wasC;p.prone=wasP}
  const dt=s%97===0?.05:1/60,jump=rnd()<.03,sp=p.crouch?3.2:p.prone?1.6:(rnd()<.6?7.6:5.6);
  const ox=p.x,oy=p.y,oz=p.z,in0=insideBox(p,p.prone?.6:p.crouch?1.15:1.75,.3);
  moveBody(p,dt,dx,dz,sp,jump);
  if(p.y<-20){p.x=ox;p.y=oy;p.z=oz;p.vy=0}
  const h2=p.prone?.6:p.crouch?1.15:1.75,in1=insideBox(p,h2,.3).filter(k=>!in0.includes(k));
  for(const k of in1){const b=COLL[k];const key2=k;const e=events.get(key2)||{src:srcOf(b),n:0,box:[b.x0,b.x1,b.y0,b.y1,b.z0,b.z1].map(R),stair:b.stair||0,at:[R(p.x),R(p.y),R(p.z)],h:h2,from:[R(ox),R(oy),R(oz)]};e.n++;events.set(key2,e)}
  /* crossing a box it never touched: the segment from the old to the new position passes through a box */
  const mx=Math.min(ox,p.x),Mx=Math.max(ox,p.x),mz=Math.min(oz,p.z),Mz=Math.max(oz,p.z);
  if(Mx-mx>.25||Mz-mz>.25)for(let k=0;k<COLL.length;k++){const b=COLL[k];if(b.nd||b.y1<=p.y+.46||b.y0>=p.y+1.5)continue;if(b.x0>mx&&b.x1<Mx&&b.z1>mz&&b.z0<Mz||b.z0>mz&&b.z1<Mz&&b.x1>mx&&b.x0<Mx){tunnels++;const e=events.get('t'+k)||{n:0,tunnel:1,box:[b.x0,b.x1,b.y0,b.y1,b.z0,b.z1].map(R),at:[R(p.x),R(p.y),R(p.z)]};e.n++;events.set('t'+k,e)}}}
return JSON.stringify({pts:pts.length,gaps:gaps.sort((p,q)=>q.drawn-p.drawn),glitch:[...events.values()].sort((p,q)=>q.n-p.n),tunnels})}"""

async def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
    secs_raw = sys.argv[sys.argv.index('--secs') + 1] if '--secs' in sys.argv else '40'; secs = float(secs_raw)
    for v in (out, secs_raw):
        if v in args: args.remove(v)
    srv, url = parity.serve(); res = {}
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for m in args:
            ctx, pg, errs = await parity.page(br, url)
            r = json.loads(await pg.evaluate(JS, [m, secs])); res[m] = r; await ctx.close()
            print(f"\n== {m}: {len(r['gaps'])} tight gaps, {len(r['glitch'])} glitch spots ({r['tunnels']} tunnel frames), {r['pts']} runners")
            for g in r['gaps'][:40]: print('   gap', g)
            for g in r['glitch'][:40]: print('   glitch', g)
        await br.close()
    srv.shutdown()
    if out: json.dump(res, open(out, 'w'), indent=1)

if __name__ == '__main__': asyncio.run(main())
