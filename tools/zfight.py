#!/usr/bin/env python3
"""Z-fighting check: surfaces drawn on top of each other that the depth buffer can't separate, so they flicker or
show stripes of each other ("textures glitching with each other").

  python3 tools/zfight.py forest mall          # any map ids; built on the High preset (--gfx medium to change)
  python3 tools/zfight.py --json out.json neon

Every triangle of the map's static, glow and spinner meshes is captured while the map is built, with the builder
call that made it. Two triangles fight when they face the same way, lie within 3 mm of the same plane, overlap by
more than a few square centimetres, and differ in colour or material. (3 mm: the 24-bit depth buffer with a 0.12 m
near plane can't separate less than ~1.5 mm at 60 m.) Back-to-back faces don't fight because back faces are culled.
Hits are grouped by the pair of builder calls, largest overlap first, with a point to look at."""
import asyncio, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tests', 'parity')); import parity

JS = r"""([m,gfx])=>{
const NL=String.fromCharCode(10),LIB=/^(box|solid|quad|tri|tri2|ncyl|beam|flat|placeL|propL|V|S|SL|ST|RAIL|ROOM|prismFaces|window\.|rec|Object\.|Array\.|eval|<anonymous>|new Promise)/,
  SRC=()=>{const fr=(new Error().stack||'').split(NL).slice(2).map(x=>x.trim().replace(/^at /,'')).filter(x=>/index.html:/.test(x)).map(x=>x.replace(/ \(?https?:[^ )]*index.html:/,' @').replace(/\)$/,''));
    const own=fr.filter(x=>!LIB.test(x));return (own.slice(0,2).join(' < ')||fr.slice(0,2).join(' < '))};
const RANGES=[];const wrap=(name)=>{const f=window[name];window[name]=function(a){const i0=a&&a.length;const r=f.apply(this,arguments);if(a&&a.length>i0)RANGES.push({a,i0,i1:a.length,src:name+' @ '+SRC()});return r};return()=>{window[name]=f}};
const undo=['box','ncyl','beam','prismFaces','flat','quad','tri','placeL','log','gable','pine','hqTuft','hqFern','hqBlob','tri2'].filter(n=>typeof window[n]==='function').map(wrap);
const MESH=[];const mk0=mkChunked,vb0=mkVBO;mkChunked=function(a){MESH.push(a);return mk0.apply(this,arguments)};mkVBO=function(a){if(a&&a.length)MESH.push(a);return vb0.apply(this,arguments)};
window.__noPause=1;S.gfx=gfx;S.map=m;S.mode='tdm';S.bots=0;MAPID='';try{startMatch()}finally{for(const u of undo)u();mkChunked=mk0;mkVBO=vb0}
/* where a triangle came from: the smallest recorded call range holding it */
const srcOf=(a,i)=>{let best=null;for(const r of RANGES)if(r.a===a&&i>=r.i0&&i<r.i1&&(!best||r.i1-r.i0<best.i1-best.i0))best=r;return best?best.src:'?'};
const T=[];for(const a of MESH){const glow=a===MESH[MESH.length-1]&&false;for(let t=0;t+29<a.length;t+=30){const P=[0,1,2].map(v=>[a[t+v*10],a[t+v*10+1],a[t+v*10+2]]);
    if(Math.abs(P[0][0])>MAP+40||Math.abs(P[0][2])>MAP+40)continue;const e1=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],e2=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];
    const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],L=Math.hypot(...n);if(L<4e-4)continue;n[0]/=L;n[1]/=L;n[2]/=L;
    /* faces nobody can see: undersides on the ground, and faces pressed against or inside something solid */
    const cx=(P[0][0]+P[1][0]+P[2][0])/3,cy=(P[0][1]+P[1][1]+P[2][1])/3,cz=(P[0][2]+P[1][2]+P[2][2])/3;if(n[1]<-.9&&cy<.03)continue;
    const ox=cx+n[0]*.03,oy=cy+n[1]*.03,oz=cz+n[2]*.03;if(COLL.some(b=>ox>b.x0+.005&&ox<b.x1-.005&&oy>b.y0+.005&&oy<b.y1-.005&&oz>b.z0+.005&&oz<b.z1-.005&&!b.nd))continue;if(oy<-.01&&n[1]<.5)continue;
    T.push({a,t,P,n,d:n[0]*P[0][0]+n[1]*P[0][1]+n[2]*P[0][2],ar:L/2,c:[a[t+6],a[t+7],a[t+8]],m:a[t+9]})}}
/* bucket by facing and plane offset (1 mm steps); compare each bucket with its neighbours up to 3 mm away */
const key=(n,d)=>Math.round(n[0]*40)+','+Math.round(n[1]*40)+','+Math.round(n[2]*40)+'|'+Math.round(d*1000);const B=new Map();for(const q of T){const k=key(q.n,q.d);if(!B.has(k))B.set(k,[]);B.get(k).push(q)}
const ax=n=>{const x=Math.abs(n[0]),y=Math.abs(n[1]),z=Math.abs(n[2]);return y>=x&&y>=z?[0,2]:x>=z?[1,2]:[0,1]};
const clip=(S,A,B2)=>{const out=[];const side=p=>(B2[0]-A[0])*(p[1]-A[1])-(B2[1]-A[1])*(p[0]-A[0]);for(let i=0;i<S.length;i++){const p=S[i],q=S[(i+1)%S.length],sp=side(p),sq=side(q);if(sp>=0)out.push(p);if((sp>=0)!==(sq>=0)){const t=sp/(sp-sq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return out};
const area2=S=>{let s=0;for(let i=0;i<S.length;i++){const p=S[i],q=S[(i+1)%S.length];s+=p[0]*q[1]-q[0]*p[1]}return s/2};
const ovl=(p,q,u,v)=>{let A=p.P.map(x=>[x[u],x[v]]),Q=q.P.map(x=>[x[u],x[v]]);if(area2(A)<0)A.reverse();if(area2(Q)<0)Q.reverse();let S=A;for(let i=0;i<3&&S.length;i++)S=clip(S,Q[i],Q[(i+1)%3]);return S.length>2?Math.abs(area2(S)):0};
const bb=q=>{const xs=q.P.map(p=>p[0]),ys=q.P.map(p=>p[1]),zs=q.P.map(p=>p[2]);return[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys),Math.min(...zs),Math.max(...zs)]};
const same=(p,q)=>Math.abs(p.c[0]-q.c[0])<.004&&Math.abs(p.c[1]-q.c[1])<.004&&Math.abs(p.c[2]-q.c[2])<.004&&Math.abs(p.m-q.m)<.01;
const G=new Map();let pairs=0;
for(const[k,L]of B){const[nk,dk]=k.split('|');const cand=[];for(let o=0;o<=3;o++){const L2=B.get(nk+'|'+(+dk+o));if(L2)cand.push([L2,o])}
  for(const[L2,o]of cand){/* grid the second list for speed */const grid=new Map(),cs=2;for(const q of L2){q.bb=q.bb||bb(q);for(let i=Math.floor(q.bb[0]/cs);i<=Math.floor(q.bb[1]/cs);i++)for(let j=Math.floor(q.bb[4]/cs);j<=Math.floor(q.bb[5]/cs);j++)for(let h=Math.floor(q.bb[2]/cs);h<=Math.floor(q.bb[3]/cs);h++){const kk=i+','+j+','+h;if(!grid.has(kk))grid.set(kk,[]);grid.get(kk).push(q)}}
    for(const p of L){p.bb=p.bb||bb(p);const seen=new Set();const[u,v]=ax(p.n);for(let i=Math.floor(p.bb[0]/cs);i<=Math.floor(p.bb[1]/cs);i++)for(let j=Math.floor(p.bb[4]/cs);j<=Math.floor(p.bb[5]/cs);j++)for(let h=Math.floor(p.bb[2]/cs);h<=Math.floor(p.bb[3]/cs);h++){const l=grid.get(i+','+j+','+h);if(!l)continue;
        for(const q of l){if(q===p||seen.has(q)||(o===0&&(q.a===p.a?q.t<=p.t:false)))continue;seen.add(q);if(Math.abs(q.d-p.d)>.003||p.n[0]*q.n[0]+p.n[1]*q.n[1]+p.n[2]*q.n[2]<.999)continue;if(same(p,q))continue;
          if(p.bb[1]<q.bb[0]||q.bb[1]<p.bb[0]||p.bb[3]<q.bb[2]||q.bb[3]<p.bb[2]||p.bb[5]<q.bb[4]||q.bb[5]<p.bb[4])continue;const ar=ovl(p,q,u,v);if(ar<.003)continue;pairs++;
          const s1=srcOf(p.a,p.t),s2=srcOf(q.a,q.t),gk=[s1,s2].sort().join('  vs  ');let g=G.get(gk);if(!g)G.set(gk,g={src:gk,area:0,n:0,at:null,gap:0});g.area+=ar;g.n++;
          if(!g.at||ar>g.big){g.big=ar;g.at=[0,1,2].map(i=>+((p.P[0][i]+p.P[1][i]+p.P[2][i])/3).toFixed(2));g.gap=+(Math.abs(q.d-p.d)*1000).toFixed(1);g.tp=[p,q].map(o=>({P:o.P.map(v=>v.map(x=>+x.toFixed(3))),n:o.n.map(x=>+x.toFixed(3))}));g.cols=[p.c,q.c].map(c=>c.map(x=>+x.toFixed(2)).join('/'))}}}}}}
const out=[...G.values()].sort((a,b)=>b.area-a.area).map(g=>({src:g.src,area:+g.area.toFixed(2),tris:g.n,at:g.at,gap_mm:g.gap,cols:g.cols,tp:g.tp}));
return JSON.stringify({tris:T.length,pairs,groups:out})}"""

async def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
    gfx = sys.argv[sys.argv.index('--gfx') + 1] if '--gfx' in sys.argv else 'high'
    for v in (out, gfx):
        if v in args: args.remove(v)
    global HTML; HTML = open(os.path.join(os.path.dirname(__file__), '..', 'index.html')).read().split('\n')
    srv, url = parity.serve(); res = {}
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for m in args:
            ctx, pg, errs = await parity.page(br, url)
            r = json.loads(await pg.evaluate(JS, [m, gfx])); res[m] = r; await ctx.close()
            print(f"\n== {m} ({gfx}): {r['tris']} triangles, {r['pairs']} fighting pairs in {len(r['groups'])} groups")
            for g in r['groups'][:60]:
                print(f"   {g['area']:7.2f} m2  {g['tris']:5d} tris  gap {g['gap_mm']}mm  at {g['at']}  {g['cols']}")
                for side in g['src'].split('  vs  '):
                    import re; mm = re.search(r'@(\d+):(\d+)', side); snip = ''
                    if mm:
                        ln, col = int(mm.group(1)), int(mm.group(2)); line = HTML[ln - 1] if ln - 1 < len(HTML) else ''
                        snip = line[max(0, col - 70):col + 50].strip()
                    print(f"        {side[:90]}\n            {snip}")
        await br.close()
    srv.shutdown()
    if out: json.dump(res, open(out, 'w'), indent=1)

if __name__ == '__main__': asyncio.run(main())
