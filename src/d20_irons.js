/* d20: built-in iron sights for every non-sniper rifle, SMG and LMG.
   Open designs (thin aperture ring + slim front post with guard wings) so the target stays visible. */
const IRON_H=.034,IRON_K=[.1,.1,.105],IRON_DOT=[.5,2.6,.7];
function ironRing(a,cx,cy,z,r,w,n){for(let i=0;i<n;i++){const t0=i/n*6.2832,t1=(i+1)/n*6.2832;beam(a,[cx+Math.cos(t0)*r,cy+Math.sin(t0)*r,z],[cx+Math.cos(t1)*r,cy+Math.sin(t1)*r,z],w,IRON_K)}}
/* rear aperture: 'peep' = round ring, 'dia' = diamond; both sit between two protective wings */
function ironRear(a,R,z,st){const H=IRON_H,K=IRON_K,cy=R+H;
  cbox(a,0,R,z,.05,.009,.03,K,.003);
  for(const s of[-1,1])beam(a,[s*.021,R+.006,z],[s*.025,cy+.016,z],.0032,K,.003);
  if(st==='dia'){const d=.016,P=[[0,cy+d],[d,cy],[0,cy-d],[-d,cy]];for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4];beam(a,[p[0],p[1],z],[q[0],q[1],z],.0019,K)}
    box(a,0,R+.006,z,.003,H-d-.006+.001,.003,K);for(const s of[-1,1])beam(a,[s*d,cy,z],[s*.0225,cy,z],.0016,K)}
  else{const r=.0125;ironRing(a,0,cy,z,r,.0019,20);box(a,0,R+.006,z,.003,H-r-.006+.001,.003,K);for(const s of[-1,1])beam(a,[s*r,cy,z],[s*.0225,cy,z],.0016,K)}}
/* front post with guard wings; the post tip sits exactly on the aiming line */
function ironFront(a,R,z,drop){const H=IRON_H,K=IRON_K;drop=drop==null?.022:drop;
  box(a,0,R-drop,z,.014,drop+.006,.018,K);
  box(a,0,R+.004,z,.0064,H-.004,.005,K);box(a,0,R+H-.0045,z+.0028,.0048,.0045,.0008,IRON_DOT);
  for(const s of[-1,1])beam(a,[s*.009,R+.004,z],[s*.0135,R+H+.006,z],.0035,K,.003)}
/* irons replace the old built-in red dots; an optic still removes them (the 's' mesh) */
for(const B of['ar','smg','lmg']){const f=GUNB[B];if(!f)continue;
  GUNB[B]=function(a,o){if(o.noSight)return f(a,o);const m=f(a,Object.assign({},o,{noSight:true}));
    if(m&&m.rail){m.ironZ=m.rail[1]+.2;ironRear(a,m.rail[0],m.ironZ,B==='smg'?'dia':'peep');ironFront(a,m.rail[0],m.railF);m.sightY=m.rail[0]+IRON_H}return m}}
/* sniper iron-sight option uses the same open style */
ATT2.ironR=a=>ironRear(a,0,0,'peep');ATT2.ironF=a=>ironFront(a,0,0,.03);OPTIC_SIGHT.iron=[IRON_H,0,0];
/* irons are built in now: only snipers can pick them as an optic */
if(typeof COMPAT!=='undefined'&&COMPAT.optic)COMPAT.optic.iron='dmr';
/* no floating red dot when aiming down the built-in irons */
/* irons pull the gun in close so the rear aperture frames the target (ez = gun z offset when aiming) */
const IRON_EYE=.19;
{const _s=sightOfW;sightOfW=function(c){const s=_s(c);if(!c)return s;const op=attOn(c,'optic'),m=GUNM[c.id];
  if(!op&&m&&m.ironZ!=null)return Object.assign({},s,{ret:0,ez:-(IRON_EYE+.75*m.ironZ)});
  if(op==='iron'&&m&&m.rail)return Object.assign({},s,{ez:-(IRON_EYE+.75*(m.rail[1]+.2))});return s}}
