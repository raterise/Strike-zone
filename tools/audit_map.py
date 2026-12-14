#!/usr/bin/env python3
"""Map geometry audit: things floating in the air, invisible walls you can't shoot through, and solid-looking
objects with no hitbox.

  python3 tools/audit_map.py forest mall          # any map ids, prints a report per map
  python3 tools/audit_map.py --json out.json mall

How it works: while the map is generated, every visual piece (box, cylinder, beam, sloped face, placed prop) is
logged with its bounds. Then:
  floating   a visual piece above the ground that touches nothing: no collider, no other piece, no floor
  invisible  a collider (blocks movement and bullets) with less than 60% of its volume drawn
  ghost      a body-height object (at least 0.4 x 0.4 m, covering 0.3 m to 1.4 m above where it stands) that you
             would expect to block, with nothing solid in it (bullets and players pass through)
Known intentional cases are labelled rather than hidden: map-edge walls, ramp steps under a sloped face."""
import asyncio, json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tests', 'parity')); import parity

JS = r"""(m)=>{
const LOG=[];let AARR=null;const SRC=()=>(new Error().stack||'').split(String.fromCharCode(10)).slice(5,8).map(x=>x.trim().replace(/^at /,'').replace(/https?:[^ )]*index.html:/,'L')).join(' < ');const keep=(o)=>{o.src=SRC();LOG.push(o)};
const b0=box,c0=ncyl,be0=beam,pf0=prismFaces,mk0=mkChunked,pl0=placeL,vb0=mkVBO;const MESH=[];
box=function(a,x,y,z,sx,sy,sz,c,ct,ry){const co=Math.abs(Math.cos(ry||0)),si=Math.abs(Math.sin(ry||0)),hx=(sx*co+sz*si)/2,hz=(sx*si+sz*co)/2;
  keep({t:'box',arr:a,x0:x-hx,x1:x+hx,y0:y,y1:y+sy,z0:z-hz,z1:z+hz,rot:!!(ry&&Math.abs(Math.sin(ry*2))>.05),col:c});return b0.apply(this,arguments)};
ncyl=function(a,p,q,r1,r2,c){const r=Math.max(r1,r2);keep({t:'cyl',arr:a,x0:Math.min(p[0],q[0])-r,x1:Math.max(p[0],q[0])+r,y0:Math.min(p[1],q[1])-(p[1]===q[1]?r:0),y1:Math.max(p[1],q[1])+(p[1]===q[1]?r:0),z0:Math.min(p[2],q[2])-r,z1:Math.max(p[2],q[2])+r,col:c,r});return c0.apply(this,arguments)};
beam=function(a,p,q,w,c){const r=w/2;keep({t:'beam',arr:a,x0:Math.min(p[0],q[0])-r,x1:Math.max(p[0],q[0])+r,y0:Math.min(p[1],q[1])-r,y1:Math.max(p[1],q[1])+r,z0:Math.min(p[2],q[2])-r,z1:Math.max(p[2],q[2])+r,col:c,r});return be0.apply(this,arguments)};
prismFaces=function(a,B,T){const P=[...B,...T];keep({t:'prism',arr:a,x0:Math.min(...P.map(p=>p[0])),x1:Math.max(...P.map(p=>p[0])),y0:Math.min(...P.map(p=>p[1])),y1:Math.max(...P.map(p=>p[1])),z0:Math.min(...P.map(p=>p[2])),z1:Math.max(...P.map(p=>p[2]))});return pf0.apply(this,arguments)};
placeL=function(a,L,x,y,z,ry){const co=Math.cos(ry||0),si=Math.sin(ry||0);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<L.length;i+=10){const u=L[i],v=L[i+1],w=L[i+2],px=x+u*co+w*si,pz=z-u*si+w*co,py=y+v;x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);z0=Math.min(z0,pz);z1=Math.max(z1,pz)}
  if(L.length)keep({t:'prop',arr:a,x0,x1,y0,y1,z0,z1});return pl0.apply(this,arguments)};
mkChunked=function(a){const r=mk0.apply(this,arguments);MESH.push([a,r]);return r};mkVBO=function(a){const r=vb0.apply(this,arguments);MESH.push([a,r]);return r};
window.__noPause=1;S.map=m;S.mode='tdm';S.bots=0;MAPID='';try{startMatch()}finally{box=b0;ncyl=c0;beam=be0;prismFaces=pf0;mkChunked=mk0;placeL=pl0;mkVBO=vb0}preT=0;
const SOLIDA=new Set(MESH.filter(([arr,r])=>r!==glowMesh).map(([arr])=>arr));const VIS=LOG.filter(o=>SOLIDA.has(o.arr)&&(o.x1-o.x0)<300&&(o.z1-o.z0)<300);
const near=(o,X,Z)=>Math.abs(X)<MAP+6&&Math.abs(Z)<MAP+6;
/* spatial hash over visuals + colliders */
const CS=2,H=new Map(),add=(o,kind)=>{for(let i=Math.floor(o.x0/CS);i<=Math.floor(o.x1/CS);i++)for(let j=Math.floor(o.z0/CS);j<=Math.floor(o.z1/CS);j++){const k=i*4096+j;let c=H.get(k);if(!c)H.set(k,c=[]);c.push([o,kind])}};
for(const o of VIS)add(o,'v');for(const b of COLL)add(b,'c');
const around=(o)=>{const s=new Set(),r=[];for(let i=Math.floor((o.x0-.1)/CS);i<=Math.floor((o.x1+.1)/CS);i++)for(let j=Math.floor((o.z0-.1)/CS);j<=Math.floor((o.z1+.1)/CS);j++){const c=H.get(i*4096+j);if(c)for(const e of c)if(!s.has(e[0])){s.add(e[0]);r.push(e)}}return r};
const touch=(a,b,e)=>a.x0<=b.x1+e&&a.x1>=b.x0-e&&a.y0<=b.y1+e&&a.y1>=b.y0-e&&a.z0<=b.z1+e&&a.z1>=b.z0-e;
const R=v=>+v.toFixed(2),box6=o=>[R(o.x0),R(o.x1),R(o.y0),R(o.y1),R(o.z0),R(o.z1)];
/* floating */
/* lights and other glowing pieces live in their own mesh: they can float too */
const GLOWA=new Set(MESH.filter(([arr,r])=>r===glowMesh).map(([arr])=>arr));const GVIS=LOG.filter(o=>GLOWA.has(o.arr)&&(o.x1-o.x0)<300&&(o.z1-o.z0)<300).map(o=>({...o,glow:1}));
for(const o of GVIS)add(o,'v');
const floating=[];for(const o of [...VIS,...GVIS]){if(o.y0<.06||!near(o,(o.x0+o.x1)/2,(o.z0+o.z1)/2))continue;if(Math.max(o.x1-o.x0,o.z1-o.z0,o.y1-o.y0)<.06)continue;
  const cx=(o.x0+o.x1)/2,cz=(o.z0+o.z1)/2,f=floorAt(cx,cz,Math.max(.05,Math.min(o.x1-o.x0,o.z1-o.z0)/2),o.y0+.06);if(Math.abs(f-o.y0)<.08)continue;
  let ok=false;for(const[q]of around(o)){if(q===o)continue;if(touch(o,q,.08)){ok=true;break}}if(!ok)floating.push({t:o.t,b:box6(o),gap:R(o.y0-f),src:o.src})}
/* invisible colliders */
const invisible=[];for(const b of COLL){const sx=b.x1-b.x0,sy=b.y1-b.y0,sz=b.z1-b.z0;if(sx<=0||sy<=0||sz<=0)continue;
  let tot=0,cov=0;const vs=around(b).filter(e=>e[1]==='v').map(e=>e[0]);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++){const p=[b.x0+sx*(.15+.35*i),b.y0+sy*(.15+.35*j),b.z0+sz*(.15+.35*k)];tot++;
    if(vs.some(v=>p[0]>=v.x0-.06&&p[0]<=v.x1+.06&&p[1]>=v.y0-.06&&p[1]<=v.y1+.06&&p[2]>=v.z0-.06&&p[2]<=v.z1+.06))cov++}
  if(cov/tot<.6){/* last check against the raw mesh: geometry written straight into the vertex array (cars) is not in the log */
    let nv=0;if(!b.nd)for(const arr of SOLIDA){for(let i=0;i<arr.length&&nv<12;i+=10){const x=arr[i],y=arr[i+1],z=arr[i+2];if(x>b.x0-.1&&x<b.x1+.1&&y>b.y0-.1&&y<b.y1+.1&&z>b.z0-.1&&z<b.z1+.1)nv++}}
    if(nv<12)invisible.push({b:box6(b),cov:R(cov/tot),edge:!!b.nd,stair:b.stair||0,h:R(sy)})}}
/* ghosts: body-height visuals with nothing solid inside, only where a player can actually get to (a cell of the main walkable area within 1 m) */
const RC={};for(let k=0;k<NAV.length;k++)if(!NAV[k])RC[NAVR[k]]=(RC[NAVR[k]]||0)+1;const R0=+Object.entries(RC).sort((p,q)=>q[1]-p[1])[0][0];
const inPlay=(x,z,y)=>{const[i,j]=cellOf(x,z);for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=NN||jj>=NN)continue;for(let l=0;l<NL;l++){const k=(ii*NN+jj)*NL+l;if(!NAV[k]&&NAVR[k]===R0&&Math.abs(NAVH[k]-y)<1.5)return true}}return false};
const ghosts=[];for(const o of VIS){if(o.t==='beam'||o.t==='cyl'&&o.r<.2)continue;const w=o.x1-o.x0,d=o.z1-o.z0;if(w<.4||d<.4||w>30||d>30)continue;
  const cx=(o.x0+o.x1)/2,cz=(o.z0+o.z1)/2,base=floorAt(cx,cz,.05,o.y0+.3);if(o.y0>base+.3||o.y1<base+1.4)continue;if(!near(o,cx,cz)||!inPlay(cx,cz,base))continue;if(o.col&&o.col[1]>o.col[0]*1.3&&o.col[1]>o.col[2]*1.2&&o.y1-base>3)continue;/* tree canopies */
  /* sample the body-height slab of its footprint */
  let tot=0,hit=0;for(let i=0;i<3;i++)for(let k=0;k<3;k++){const px=o.x0+w*(.2+.3*i),pz=o.z0+d*(.2+.3*k);tot++;if(blockedAt(px,pz,.02,base+.5,base+1.2))hit++}
  if(hit/tot<.34)ghosts.push({t:o.t,b:box6(o),solid:R(hit/tot),col:o.col?o.col.map(R):null})}
return JSON.stringify({visuals:VIS.length,colliders:COLL.length,floating,invisible,ghosts})}"""

async def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out = sys.argv[sys.argv.index('--json') + 1] if '--json' in sys.argv else None
    if out in args: args.remove(out)
    srv, url = parity.serve(); res = {}
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        br = await p.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for m in args:
            ctx, pg, errs = await parity.page(br, url)
            r = json.loads(await pg.evaluate(JS, m)); res[m] = r; await ctx.close()
            inv = [x for x in r['invisible'] if not x['edge']]
            print(f"\n== {m}: {r['visuals']} visual pieces, {r['colliders']} colliders")
            print(f"   floating: {len(r['floating'])}   invisible colliders: {len(inv)} (+{len(r['invisible'])-len(inv)} map-edge walls)   ghosts: {len(r['ghosts'])}")
            for k, lst in (('floating', r['floating']), ('invisible', inv), ('ghost', r['ghosts'])):
                for x in lst[:40]: print('  ', k, x)
    if out: json.dump(res, open(out, 'w'))
asyncio.run(main())
