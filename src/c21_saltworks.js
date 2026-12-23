/* ================= SALTWORKS: the first Gunfight map (original layout) =================
   An abandoned salt works at dusk, 52 x 52 m. Mirror-symmetric across z = 0 so both teams get the same map:
   north spawn bay (z -26..-17.4) and south spawn bay (17.4..26), each closed off by a fence with three covered exits
   (behind the salt silo in the middle, and behind a baffle wall either side), so the bays can't see each other.
   Three lanes run between them:
     west  (x -24..-15): the PUMP HOUSE, a long building with doors at both ends and windows onto mid (close range)
     mid   (x -10..10):  the SALT YARD, open ground with low salt heaps and conveyor housings; the overtime flag sits on
                         a concrete pad in the middle, under a broken conveyor gantry
     east  (x 15..24):   TANK ROW, a raised loading dock (1.2 m, steps at both ends) beside the brine tanks (the only height)
   Connectors cross between the lanes near the middle and near each spawn, so no lane is a dead end.
   Lights are emissive boxes; lightsRecord bakes them into the map's light texture, so they cost nothing per frame. */
/* salt must stay under 2.5 in total: at 2.5 the shader takes a colour for a light, and [.86,.84,.8] sat exactly on it (striped, speckled salt) */
const SWC={salt:[.85,.83,.79],salt2:[.8,.78,.74],crust:[.72,.7,.66],brine:[.32,.47,.5],brine2:[.42,.58,.6],tank:[.62,.6,.56],tank2:[.5,.48,.45],
  rust:[.52,.29,.16],rust2:[.4,.24,.15],steel:[.38,.4,.42],dark:[.11,.1,.1],tin:[.46,.47,.46],tin2:[.38,.39,.38],brick:[.5,.36,.28],pad:[.6,.58,.54],
  stripe:[.85,.65,.12],belt:[.16,.15,.15],lampS:[2.3,1.45,.62],lampW:[1.9,1.85,1.7],lampR:[2.4,.5,.3],sky:[.3,.26,.32],/* each end's own paint (same brightness, so neither stands out more): north blue, south red-oxide */endN:[.16,.36,.58],endS:[.62,.26,.12],num:[.8,.78,.72],hill:[.48,.42,.42],hill2:[.4,.36,.38]};
(function(){for(const k of['salt2','crust','pad'])MATMAP.set(SWC[k],2);MATMAP.set(SWC.salt,4);for(const k of['brine','brine2'])MATMAP.set(SWC[k],8);for(const k of['rust','rust2','steel','tin','tin2','tank','tank2'])MATMAP.set(SWC[k],5);
  MATMAP.set(SWC.brick,1);for(const k of['hill','hill2'])MATMAP.set(SWC[k],9)})();
/* sandbag wall and burning barrel drawn without overlapping faces (the shared helpers stack two tops at one height) */
function swBags(a,x,z,len){const n=Math.round(len/1.1);for(let r=0;r<2;r++)for(let k=0;k<n+(r?0:0);k++){const u=-len/2+.55+k*1.1+(r?.28:0);if(u>len/2-.3)continue;box(a,x+u,r*.42,z,1.04,.42,.6,PAL.sand,PAL.sand.map(v=>v*1.08))}
  COLL.push({x0:x-len/2,x1:x+len/2,y0:0,y1:.84,z0:z-.3,z1:z+.3})}
function swBarrel(a,g,x,z){solid(a,x,0,z,.7,1,.7,SWC.rust,SWC.rust2);box(g,x,1,z,.5,.42,.5,[1.8,.9,.3]);box(g,x,1.42,z,.3,.45,.3,[1.9,1.4,.4]);FIRES.push([x,1.4,z])}
/* a bay number (1 north, 2 south) on a painted board: x,y = its centre, z = the wall face, f = the way it faces along z, h = board height */
const SW_BAY=s=>s<0?1:2,SW_PAINT=s=>s<0?SWC.endN:SWC.endS;
function swBoard(a,s,x,y,z,f,h){const n=SW_BAY(s),q=h*.13,P=(u,v,w,t)=>box(a,x+f*u*h,y+v*h-t*h/2,z+f*.05,w*h,t*h,.05,SWC.num);box(a,x,y-h/2,z+f*.02,h,h,.05,SW_PAINT(s));
  if(n===1){P(.02,0,.13,.66);P(-.09,.22,.12,.13)}else{P(0,.27,.44,.12);P(.16,.14,.12,.16);P(0,0,.44,.12);P(-.16,-.14,.12,.16);P(0,-.27,.44,.12)}}
/* solid for bullets, grenades and bodies, but not a place to stand: overhead pipes, roofs and the gantry. `clip` puts a player-only
   column above it (the same trick as Aegean's rooftops) so nobody climbs onto a perch the map was never balanced for */
function swSolid(x0,x1,y0,y1,z0,z1,clip){COLL.push({x0,x1,y0,y1,z0,z1,...(clip?{noMantle:1}:{})});if(clip)COLL.push({x0,x1,y0:y1-.01,y1:y1+40,z0,z1,pc:1,nd:1})}
function genSaltworks(){MAP=26;seed=5150;MAT=2;COLL=[];SPAWNS=[];FIRES=[];SMOKE=[];SITES=[];const a=[],g=[];
  /* place a piece at z and its mirror at -z (sz>0 pieces only; centred pieces go in once) */
  const both=(fn,z)=>{fn(z,1);if(Math.abs(z)>.01)fn(-z,-1)};
  /* ---------- ground: salt crust over concrete, brine channels outside the fence ---------- */
  flat(a,-170,-170,170,170,-.02,SWC.crust);flat(a,-MAP,-MAP,MAP,MAP,0,SWC.salt2);
  for(let k=0;k<70;k++){const x=RS(-MAP+1,MAP-1),z=RS(-MAP+1,MAP-1),r=RS(.5,2.4);flat(a,x-r,z-r*.5,x+r,z+r*.5,.01+k*.0001,k%3?SWC.salt:SWC.crust)}
  /* painted walkway lines down each lane */
  for(const x of[-19.5,0,19.5])for(let z=-14;z<=14;z+=4)flat(a,x-.07,z,x+.07,z+2.2,.014,SWC.stripe);
  /* evaporation pans outside the fence: flat brine with low concrete lips, out to the hills */
  for(let i=-3;i<=3;i++)for(const s of[-1,1]){const cx=s*(MAP+14+Math.abs(i)%2*2),cz=i*16;flat(a,cx-6,cz-6.5,cx+6,cz+6.5,-.01,SWC.brine);box(a,cx,0,cz-6.7,12.4,.35,.4,SWC.pad);box(a,cx,0,cz+6.7,12.4,.35,.4,SWC.pad)}
  for(let k=0;k<44;k++){const t=k/44*6.283,r=RS(95,140),x=Math.cos(t)*r,z=Math.sin(t)*r,w=RS(22,40);box(a,x,-1,z,w,RS(8,26),w*RS(.6,1),k%2?SWC.hill:SWC.hill2)}
  /* ---------- perimeter: corrugated fence on posts ---------- */
  for(const s of[-1,1]){solid(a,0,0,s*(MAP+.3),2*MAP+1.2,4,.5,SWC.tin2,SWC.tin);solid(a,s*(MAP+.3),0,0,.5,4,2*MAP+1.2,SWC.tin2,SWC.tin)}
  /* the outer wall is the map's edge: no climbing onto it (or onto its posts) from anywhere */
  for(const b of COLL.slice(-4))b.noMantle=1;for(const s of[-1,1]){const e=s>0?[MAP-.3,MAP+.7]:[-MAP-.7,-MAP+.3];COLL.push({x0:-MAP-.7,x1:MAP+.7,y0:3.99,y1:44,z0:e[0],z1:e[1],pc:1,nd:1},{x0:e[0],x1:e[1],y0:3.99,y1:44,z0:-MAP-.7,z1:MAP+.7,pc:1,nd:1})}
  for(let u=-MAP;u<=MAP;u+=3)for(const s of[-1,1]){box(a,u,0,s*(MAP-.05),.2,4.3,.2,SWC.rust2);box(a,s*(MAP-.05),0,u,.2,4.3,.2,SWC.rust2)}
  /* ---------- spawn bays (protected): back shelter, silo in front, blast barriers ---------- */
  both((z,s)=>{const zb=z;/* z is +22 (south) or -22 (north) */
    /* lean-to shelter roof over the back of the bay (visual), on posts */
    box(a,0,3.4,zb+s*2.6,16,.18,4,SWC.tin,SWC.tin2);swSolid(-8,8,3.4,3.58,...(s>0?[zb+.6,zb+4]:[zb-4,zb-.6]),1);for(const x of[-7.6,7.6])solid(a,x,0,zb+s*1,.25,3.4,.25,SWC.rust);
    /* salt silo: covers the middle exit of the bay */
    solid(a,0,0,s*13.5,5.2,6.5,4,SWC.tank,SWC.tank2);box(a,0,6.5,s*13.5,4.2,1.2,3,SWC.tank2);box(a,0,7.7,s*13.5,1,2.5,1,SWC.rust);swSolid(-2.1,2.1,6.5,7.7,s*13.5-1.5,s*13.5+1.5);swSolid(-.5,.5,7.7,10.2,s*13.5-.5,s*13.5+.5,1);
    for(const x of[-2.7,2.7])box(a,x,.3,s*13.5,.12,5.6,.12,SWC.rust2);/* ladder rails (decor) */
    box(a,0,5.6,s*(13.5-2.05),1.4,.5,.1,SW_PAINT(s));/* the side's marker band */
    /* bay numbers on the silo, toward the yard and toward the bay, and on the baffle walls facing the lanes: the two ends are the same shape, so paint tells them apart */
    swBoard(a,s,0,4.1,s*11.5,-s,1.7);swBoard(a,s,0,4.1,s*15.5,s,1.7);
    /* the bay fence: closes the bay off from the rest of the map, three exits (behind the silo, and one either side
       behind a baffle wall), so nobody can see into a bay from the other one */
    for(const[x0,x1]of[[-24.9,-14.6],[-11.4,-1.6],[1.6,11.4],[14.6,24.9]]){solid(a,(x0+x1)/2,0,s*17.4,x1-x0,3,.4,SWC.tin2,SWC.tin);for(let x=x0+.1;x<x1;x+=2.4)box(a,x,0,s*(17.4-s*.25),.18,3.15,.12,SWC.rust2);box(a,(x0+x1)/2,2.4,s*(17.4-s*.22),x1-x0,.12,.04,SW_PAINT(s))}
    for(const x of[-13,13]){solid(a,x,0,s*15.3,7,2.6,.5,SWC.pad,SWC.crust);box(a,x,2.6,s*15.3,7.2,.15,.6,SWC.rust2);swSolid(x-3.6,x+3.6,2.6,2.75,s*15.3-.3,s*15.3+.3);swBoard(a,s,x,1.55,s*15.05,-s,1.2)}
    /* blast barriers: cover just outside the middle exit */
    for(const x of[-6.5,6.5])barrier(a,x,s*11,0);
    /* a burning barrel in each bay corner and a sodium floodlight on the shelter */
    swBarrel(a,g,-10.5,zb+s*2.5);swBarrel(a,g,10.5,zb+s*2.5);box(g,0,3.25,zb+s*.6,3.2,.1,.25,SWC.lampS);
    /* low crates to break up the bay */
    crate2(a,-4.5,zb+s*3,1.1);crate2(a,4.5,zb+s*3,1.1)},22);
  /* ---------- WEST: the pump house (x -23.5..-15, z -9..9) ---------- */
  {const x0=-23.5,x1=-15,z0=-9,z1=9,h=4.2,cx=(x0+x1)/2,t=.4;
    /* outer wall (against the fence): solid */
    solid(a,x0+t/2,0,0,t,h,z1-z0,SWC.brick,SWC.brick);
    /* mid-facing wall: windows at chest height in the middle third, doors near each end */
    for(const[za,zb2,kind]of[[-9,-7.2,'s'],[-7.2,-5.4,'d'],[-5.4,-3,'s'],[-3,3,'w'],[3,5.4,'s'],[5.4,7.2,'d'],[7.2,9,'s']]){const zc=(za+zb2)/2,L=zb2-za;
      if(kind==='s')solid(a,x1-t/2,0,zc,t,h,L,SWC.brick,SWC.brick);
      else if(kind==='d')solid(a,x1-t/2,2.4,zc,t,h-2.4,L,SWC.brick,SWC.brick);
      else{solid(a,x1-t/2,0,zc,t,1.1,L,SWC.brick,SWC.brick);solid(a,x1-t/2,2.2,zc,t,h-2.2,L,SWC.brick,SWC.brick);for(const z of[-1.5,0,1.5])solid(a,x1-t/2,1.1,z,t,1.1,.2,SWC.rust2)}}
    /* end walls with a wide doorway each (the lane runs through the building) */
    both((z,s)=>{const ze=s*9;solid(a,x0+1.6,0,ze,3.2,h,t,SWC.brick,SWC.brick);solid(a,x1-1.3,0,ze,2.6,h,t,SWC.brick,SWC.brick);solid(a,cx-.3,2.6,ze,2.8,h-2.6,t,SWC.brick,SWC.brick)},9);
    /* roof (no collision needed above head height, but keep it solid so grenades don't fall in from the sky) */
    solid(a,cx,h,0,x1-x0,.25,z1-z0+.4,SWC.tin2,SWC.tin);
    /* inside: concrete floor, a big pump in the middle, valve stands and pipe racks as cover */
    flat(a,x0+t,z0,x1-t,z1,.012,SWC.pad);
    solid(a,-20.6,0,0,2.6,1.6,3.4,SWC.steel,SWC.steel);box(a,-20.6,1.6,0,1.4,1.1,1.6,SWC.rust);beam(a,[-20.6,2.7,0],[-20.6,h,0],.35,SWC.rust2);swSolid(-21.3,-19.9,1.6,2.7,-.8,.8,1);swSolid(-20.78,-20.42,2.7,h,-.18,.18);
    both((z,s)=>{solid(a,-21.6,0,s*5.2,1.2,1.1,1.6,SWC.rust,SWC.rust2);solid(a,-17.2,0,s*3.4,.9,1.2,.9,SWC.steel);beam(a,[-23,2.9,s*6.6],[-15.4,2.9,s*6.6],.28,SWC.rust2);swSolid(-23.1,-15.4,2.76,3.04,s*6.6-.14,s*6.6+.14,1)},5.2);
    /* fluorescent strips under the roof */
    for(const z of[-6,-2,2,6])box(g,cx,h-.12,z,.18,.06,2.2,SWC.lampW)}
  /* ---------- MID: the salt yard ---------- */
  /* the flag pad (overtime objective): low concrete disc-ish octagon with yellow edge */
  {const r=GFR.MAPS.saltworks.obj.r;for(let k=0;k<8;k++){const an=k/8*6.283;box(a,Math.cos(an)*r*.55,0,Math.sin(an)*r*.55,r*.9,.3,r*.9,SWC.pad,SWC.pad,an)}
    COLL.push({x0:-r*.95,x1:r*.95,y0:0,y1:.3,z0:-r*.95,z1:r*.95,stair:1});for(let k=0;k<16;k++){const an=k/16*6.283;box(a,Math.cos(an)*(r-.05),.3,Math.sin(an)*(r-.05),.5,.02,.12,SWC.stripe,null,an+1.57)}}
  /* broken conveyor gantry crossing over mid at 3.6 m: legs are thin cover, the belt is overhead */
  for(const x of[-9,-4.5,4.5,9])for(const z of[-.9,.9])solid(a,x,0,z,.3,3.6,.3,SWC.rust2);
  box(a,-1.2,3.6,0,17,.35,1.6,SWC.rust,SWC.rust2);box(a,-1.2,3.95,0,17,.12,1.2,SWC.belt);for(const z of[-.45,.45])beam(a,[7.35,3.78,z],[9.4,2.44,z],.36,SWC.rust);
  /* the bridge is solid; its hanging end in five steps that follow the slope (you can walk under it) */
  swSolid(-9.7,7.3,3.6,3.95,-.8,.8,1);for(let k=0;k<5;k++){const x=7.3+k*.42,y=3.6-(k+1)*.29;swSolid(x,x+.42,y,y+.62,-.8,.8,1)}
  box(g,-6,3.5,0,.5,.08,.5,SWC.lampS);box(g,3,3.5,0,.5,.08,.5,SWC.lampS);
  /* salt heaps (low, you can crouch behind) and conveyor housings */
  both((z,s)=>{for(const[x,w,d,hh]of[[-6.5,3,2.2,1.05],[6.5,3,2.2,1.05]]){solid(a,x,0,z,w,hh,d,SWC.salt,SWC.salt);box(a,x,hh,z,w*.7,.25,d*.7,SWC.salt);swSolid(x-w*.35,x+w*.35,hh,hh+.25,z-d*.35,z+d*.35)}
    solid(a,0,0,s*7.5,4.5,1.15,1.1,SWC.steel,SWC.tin);box(a,0,1.15,s*7.5,4.3,.1,.9,SWC.belt);swSolid(-2.15,2.15,1.15,1.25,s*7.5-.45,s*7.5+.45);
    swBags(a,-3.4,s*9.9,2.2);swBags(a,3.4,s*9.9,2.2)},4.2);
  /* floodlight towers at the corners of mid */
  both((z,s)=>{for(const x of[-11,11]){solid(a,x,0,z,.35,7,.35,SWC.steel);box(a,x,7,z,1.6,.5,.6,SWC.dark);swSolid(x-.8,x+.8,7,7.5,z-.3,z+.3);box(g,x,6.95,z-s*.32,1.4,.35,.06,SWC.lampS)}},11.5);
  /* ---------- lane dividers with connectors ---------- */
  /* west/mid: the pump house wall is the divider; low walls close the gaps near the spawns */
  both((z,s)=>{solid(a,-13,0,s*12.5,.5,2.2,3,SWC.pad,SWC.crust)},12.5);
  /* mid/east: fence runs at x 12.5 with a gap in the centre (z -3..3) and near each spawn (|z| > 12) */
  both((z,s)=>{solid(a,12.6,0,s*7.5,.3,2.6,9,SWC.tin2,SWC.tin);for(let u=3.2;u<12;u+=2.2)box(a,12.6,0,s*u,.18,2.8,.18,SWC.rust2)},7.5);
  /* ---------- EAST: tank row ---------- */
  /* the raised dock (1.2 m) from z -7 to 7 with three steps at each end */
  solid(a,19.5,0,0,5,1.2,14,SWC.pad,SWC.pad);COLL[COLL.length-1].stair=1;/* stair-marked so bots path up and down the steps */box(a,17,1.2,0,.08,.03,14,SWC.stripe);
  both((z,s)=>{for(let k=0;k<3;k++){const zz=s*(7.35+k*.7),hh=1.2-(k+1)*.3;solid(a,19.5,0,zz,5,hh,.7,SWC.pad,SWC.pad);COLL[COLL.length-1].stair=1}
    /* low parapet along the tank side, gaps to drop off */
    solid(a,21.85,1.2,s*3.8,.3,.6,5.2,SWC.rust,SWC.rust2)},1);/* any z > 0: only s is used, and both() mirrors it */
  /* crates on the dock and a tipped container at its foot */
  MAT=6;solid(a,18.3,1.2,-1.6,1.2,1.2,1.2,PAL.wood,PAL.wood.map(v=>v*1.12));solid(a,18.3,1.2,1.6,1.2,1.2,1.2,PAL.wood,PAL.wood.map(v=>v*1.12));MAT=2;
  /* brine tanks against the fence: big cover between the dock and the spawns */
  both((z,s)=>{solid(a,22.6,0,s*11.5,4.2,4.4,4.2,SWC.tank,SWC.tank2);COLL[COLL.length-1].noMantle=1;COLL.push({x0:20.5,x1:24.7,y0:4.39,y1:44,z0:s*11.5-2.1,z1:s*11.5+2.1,pc:1,nd:1});box(a,22.6,4.4,s*11.5,3.4,.5,3.4,SWC.tank2);swSolid(20.9,24.3,4.4,4.9,s*11.5-1.7,s*11.5+1.7,1);
    /* outlet main: overhead (clear to run and jump under) and down to the ground at the chamber. At waist height it looked like a barrier and wasn't one */
    beam(a,[20.5,2.95,s*11.5],[17,2.95,s*11.5],.4,SWC.rust);beam(a,[17.2,0,s*11.5],[17.2,2.75,s*11.5],.4,SWC.rust);swSolid(17,20.5,2.75,3.15,s*11.5-.2,s*11.5+.2,1);swSolid(17,17.4,0,2.75,s*11.5-.2,s*11.5+.2);
    solid(a,16.5,0,s*10.2,1.3,1.1,1.3,SWC.rust,SWC.rust2);/* valve housing: cover at the bottom of the steps */
    box(g,22.6,3.9,s*(11.5-2.13),.6,.25,.05,SWC.lampR)},11.5);
  /* a salt cart left on its rails halfway along the lane beside the dock: crouch-high cover in what was 30 m of nothing.
     Centred on z = 0, so it's the same for both teams, with 1.35 m or more to pass on either side */
  solid(a,14.9,0,0,1.5,1.1,2,SWC.rust,SWC.rust2);box(a,14.9,1.1,0,1.3,.12,1.8,SWC.salt);swSolid(14.25,15.55,1.1,1.22,-.9,.9);for(const x of[-.78,.78])for(const z of[-.6,.6])box(a,14.9+x*.9,.05,z,.16,.36,.36,SWC.dark);
  for(const x of[-.3,.3])flat(a,14.87+x,-12.5,14.93+x,12.5,.022,SWC.rust2);
  /* pipe run along the fence (decor, above head height) */
  beam(a,[25.2,3.1,-24],[25.2,3.1,24],.45,SWC.rust2);beam(a,[24.6,3.6,-24],[24.6,3.6,24],.3,SWC.steel);swSolid(24.97,25.43,2.87,3.33,-24,24,1);swSolid(24.45,24.75,3.45,3.75,-24,24,1);for(let z=-21;z<=21;z+=6)box(a,25.3,2.85,z,1.6,.9,.12,SWC.rust);/* brackets off the fence */
  /* ---------- atmosphere ---------- */
  for(const f of FIRES)SMOKE.push({x:f[0],y:f[1]+.2,z:f[2],h:7,s:1.2,n:6,r:.1});
  for(const[x,z]of[[-120,-60],[110,40],[-40,130]])SMOKE.push({x,y:0,z,h:70,s:16,n:10,r:.03});
  /* ---------- spawns, points of interest, nav ---------- */
  for(const side of GFR.MAPS.saltworks.spawn)for(const[x,z]of side)SPAWNS.push([x,z]);
  for(const c of[[-17.6,0],[-19.5,-7],[-19.5,7],[19.5,0,1.2],[0,4],[0,-4],[-8,0],[8,0],[13.3,0],[-11,-14],[-11,14],[11,-14],[11,14]])SPAWNS.push(c);
  MAT=0;buildHills([{n:'FLAG',x:0,z:0,w:6,d:6,y:.3},{n:'PUMP HOUSE',x:-19.5,z:0,w:5,d:6,y:0},{n:'TANK ROW',x:19.5,z:0,w:4,d:8,y:1.2},{n:'NORTH YARD',x:0,z:-9,w:6,d:3,y:0},{n:'SOUTH YARD',x:0,z:9,w:6,d:3,y:0}]);
  /* Ultra: every collider, spawn and light above stays as it is; only what gets drawn is replaced (c24_saltworks_ultra.js) */
  if(gUltra()){const ua=[],ug=[];if(BVQ)BVQ=BVQ.filter(q=>q.a!==a&&q.a!==g);swUltra(ua,ug);staticMesh=mkChunked(ua);glowMesh=mkVBO(ug);buildNav();return}
  staticMesh=mkChunked(a);glowMesh=mkVBO(g);buildNav()}
{const pe=protoEnvs;protoEnvs=function(){pe();if(!ENVS.saltworks)ENVS.saltworks={sky:[.8,.56,.46],zen:[.3,.3,.52],fog:[.72,.56,.5],sun:[1.5,1.02,.66],/* due east at the usual height: from behind the south bay it shone straight in the north team's eyes */sunDir:[.784,.621,0],amb:[.44,.43,.52],fd:.0055,halo:[1,.74,.5],bloom:.22,bounce:.4,shaft:.5}}}
genSaltworks=lightsRecord(genSaltworks);PROTO_MAPS.saltworks=genSaltworks;
